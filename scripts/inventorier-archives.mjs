#!/usr/bin/env node
// Inventaire documentaire non destructif. Les indices ne sont pas des faits vérifiés.
import { readdir, readFile, mkdir, writeFile } from 'node:fs/promises';
import { join, relative, dirname } from 'node:path';
const root=process.env.IC_ARTICLES ?? 'articles-prives/articles';
const output=process.env.IC_INVENTORY_OUTPUT ?? 'rapports-prives/inventaire-archives.json';
const rows=[], errors=[];
async function walk(dir){
 for(const e of (await readdir(dir,{withFileTypes:true})).sort((a,b)=>a.name.localeCompare(b.name))){
  const p=join(dir,e.name);
  if(e.isDirectory()) await walk(p);
  else if(e.isFile() && p.endsWith('.json')){
   try{
    const a=JSON.parse(await readFile(p,'utf8'));
    if(!a || typeof a!=='object' || Array.isArray(a)) throw Error('Objet article attendu');
    const title=typeof a.titre==='string'?a.titre.trim():'';
    const html=typeof a.html==='string'?a.html:'';
    const date=String(a.date??'');
    const year=/^\d{4}(?=-|$)/.test(date)?Number(date.slice(0,4)):null;
    const words=html.replace(/<[^>]*>/g,' ').replace(/&[a-z#0-9]+;/gi,' ').trim().split(/\s+/).filter(Boolean).length;
    const flags=[];
    if(!title) flags.push('titre_absent');
    if(!year) flags.push('date_a_verifier');
    if(!a.chemin) flags.push('url_absente');
    if(words<100) flags.push('contenu_court');
    if(/\[\/?(?:caption|gallery|embed)\b|<!--\s*wp:/i.test(html)) flags.push('residu_wordpress_possible');
    rows.push({fichier:relative(root,p),url:a.chemin??null,titre:title,date,annee:year,decennie:year?Math.floor(year/10)*10:null,motsEstimes:words,auteur:a.auteur??null,signalements:flags,validationDocumentaire:'a_verifier'});
   }catch(e){errors.push({fichier:relative(root,p),message:e.message});}
  }
 }
}
await walk(root);
if(!rows.length) throw Error('Inventaire vide : vérifier le fonds source');
const counts={}, urls=new Map();
for(const r of rows){
 const key=r.annee??'inconnue'; counts[key]=(counts[key]??0)+1;
 if(r.url){const list=urls.get(r.url)??[];list.push(r.fichier);urls.set(r.url,list);}
}
const duplicates=[...urls].filter(([,v])=>v.length>1).map(([url,fichiers])=>({url,fichiers}));
await mkdir(dirname(output),{recursive:true});
await writeFile(output,JSON.stringify({total:rows.length,repartitionParAnnee:counts,urlsDupliquees:duplicates,erreurs:errors,articles:rows},null,2)+'\n');
console.log(JSON.stringify({total:rows.length,repartitionParAnnee:counts,urlsDupliquees:duplicates.length,erreurs:errors.length},null,2));
if(errors.length) process.exitCode=1;
