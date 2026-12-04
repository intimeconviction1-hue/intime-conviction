import {readFile,readdir,mkdir,writeFile} from 'node:fs/promises';
import {join,resolve,basename} from 'node:path';
import {createHash} from 'node:crypto';
const depot=resolve(process.env.IC_PRIVATE??'articles-prives');
const inv=JSON.parse(await readFile(join(depot,'phototheque/inventaire.json'),'utf8'));
const att=JSON.parse(await readFile(join(depot,'phototheque/attributions.json'),'utf8')).attributions;
const presse=JSON.parse(await readFile(join(depot,'phototheque/selection-presse.json'),'utf8')).images;
const uniques=inv.images.filter(x=>x.statut==='unique');
const usages=new Map();
for(const [slug,a] of Object.entries(att)){const k=a.image;const v=usages.get(k)??[];v.push({type:'article',slug});usages.set(k,v);}
for(const k of presse){const v=usages.get(k)??[];v.push({type:'presse'});usages.set(k,v);}
const categories={};
for(const x of uniques){const a=categories[x.categorie]??={total:0,attribuees:0,droitsDocumentes:0};a.total++;if(usages.has(x.image))a.attribuees++;if(x.auteur&&x.licence&&x.source)a.droitsDocumentes++;}
const groupes=new Map();
const pages=[];
async function walk(dir){for(const e of await readdir(dir,{withFileTypes:true})){const p=join(dir,e.name);if(e.isDirectory())await walk(p);else if(e.name==='index.html'){const h=await readFile(p,'utf8');const m=h.match(/<figure class="photo-article"[^>]*>\s*<img\b[^>]*\bsrc="(\/[^"]+)"/);if(m&&/<article class="article"(?: |>)/.test(h))pages.push({page:p,image:m[1]});}}}
await walk(resolve(process.argv[2]??'dist'));
if(!pages.length)throw Error('Aucun article construit détecté');
const hashCache=new Map(),absentes=[];
for(const p of pages){let hash=hashCache.get(p.image);if(!hash){try{const bytes=await readFile(join(resolve(process.argv[2]??'dist'),p.image));hash=createHash('sha256').update(bytes).digest('hex');hashCache.set(p.image,hash);}catch{absentes.push(p);continue;}}const g=groupes.get(hash)??{images:new Set(),pages:[]};g.images.add(p.image);g.pages.push(p.page);groupes.set(hash,g);}
const repetitions=[...groupes.values()].filter(g=>g.pages.length>1).map(g=>({images:[...g.images],pages:g.pages})).sort((a,b)=>b.pages.length-a.pages.length);
const rapport={inventaire:inv.images.length,uniques:uniques.length,attributions:Object.keys(att).length,presse:presse.length,categories,articlesConstruits:pages.length,visuelsDistincts:groupes.size,absentes,repetitions,nonAttribuees:uniques.filter(x=>!usages.has(x.image)).map(x=>({image:x.image,categorie:x.categorie,usage:x.usage_recommande})),limite:'Empreintes exactes uniquement ; droits et pertinence à vérifier humainement.'};
await mkdir('.cache',{recursive:true});await writeFile('.cache/audit-phototheque-global.json',JSON.stringify(rapport,null,2),{mode:0o600});
console.log(JSON.stringify({inventaire:rapport.inventaire,uniques:rapport.uniques,attributions:rapport.attributions,presse:rapport.presse,articlesConstruits:rapport.articlesConstruits,visuelsDistincts:rapport.visuelsDistincts,imagesAbsentes:absentes.length,groupesRepetes:repetitions.length,categories}));
if(absentes.length)process.exitCode=1;
