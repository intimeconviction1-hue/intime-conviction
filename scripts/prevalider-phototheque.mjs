import { readFile, stat, realpath } from 'node:fs/promises';
import { resolve, join, dirname, basename, sep } from 'node:path';
import { pathToFileURL } from 'node:url';
import { execFileSync } from 'node:child_process';
const texte = x => typeof x === 'string' && x.trim().length > 0;
export function verifierRegistres({attributions, selection, inventaire, droits, editions = {}}) {
  const erreurs=[], lignes=[], vus=new Map();
  const index=new Map(inventaire.images.filter(x=>x.statut==='unique').map(x=>[x.image,x]));
  for(const [slug,a] of [...Object.entries(attributions.attributions).filter(([,a])=>a.publicationProtegee!==true),...selection.images.map((image,i)=>['presse:'+i,{image}])]){
    const f=a?.image;
    const signaler=message=>erreurs.push({slug,image:f,message});
    if(typeof f!=='string'||!/^[a-z0-9._-]+\.webp$/.test(f)||basename(f)!==f){signaler('nom de fichier invalide');continue;}
    const precedents=vus.get(f)??[];
    const edition=editions[slug];
    for(const precedent of precedents){
      const autre=editions[precedent];
      if(droits.images[f]?.contexteGeneriqueAutorise!==true || droits.images[f]?.portee!=='generique' ||
         !/^\d{4}-\d{2}-\d{2}$/.test(edition??'') || !/^\d{4}-\d{2}-\d{2}$/.test(autre??'') || edition===autre)
        signaler('image déjà réservée à '+precedent);
    }
    vus.set(f,[...precedents,slug]);
    const i=index.get(f),d=droits.images[f];
    if(!i)signaler('image absente du catalogue unique');
    if(d?.usageEditorial!==true)signaler('usage éditorial non autorisé');
    if(!texte(a.auteur)&&!texte(d?.auteur)&&!texte(d?.creditCatalogue))signaler('crédit absent');
    if(!texte(d?.licence)&&!texte(d?.autorisation))signaler('justificatif de droits absent');
    if(i&&(!Number.isInteger(i.largeur_origine)||i.largeur_origine<=0||!Number.isInteger(i.hauteur_origine)||i.hauteur_origine<=0))signaler('dimensions catalogue invalides');
    if(!slug.startsWith('presse:')&&!texte(a.legende))signaler('légende absente');
    lignes.push({slug,image:f});
  }
  return {nombre:lignes.length,erreurs,lignes};
}
export async function verifierPhototheque(base,{decoder=true}={}){
  const lire=async f=>JSON.parse(await readFile(join(base,f+'.json'),'utf8'));
  const [attributions,selection,inventaire,droits]=await Promise.all(['attributions','selection-presse','inventaire','droits'].map(lire));
  const editions={};
  for(const [slug,a] of Object.entries(attributions.attributions)){
    if(a.publicationProtegee===true)continue;
    const annee=String(a.annee??2026);
    if(!/^[a-z0-9-]+$/.test(slug)||!/^\d{4}$/.test(annee))continue;
    try{const article=JSON.parse(await readFile(join(base,'..','articles',annee,slug+'.json'),'utf8'));
      editions[slug]=String(article.date??'').slice(0,10);
    }catch{}
  }
  const rapport=verifierRegistres({attributions,selection,inventaire,droits,editions});
  const racine=await realpath(join(base,'images'));
  const visites=new Set();
  for(const ligne of rapport.lignes){
    if(visites.has(ligne.image))continue;visites.add(ligne.image);
    try{
      const p=await realpath(join(racine,ligne.image));
      if(!p.startsWith(racine+sep))throw Error('chemin hors photothèque');
      const s=await stat(p);if(!s.isFile()||s.size<12)throw Error('fichier absent ou vide');
      if(decoder){
        const dim=execFileSync('identify',['-format','%m %w %h',p],{encoding:'utf8',timeout:30000}).trim();
        if(!/^WEBP [1-9]\d* [1-9]\d*$/.test(dim))throw Error('format ou dimensions réels invalides');
        execFileSync('convert',[p,'null:'],{timeout:30000,stdio:'ignore'});
      }
    }catch(e){rapport.erreurs.push({...ligne,message:'fichier non publiable : '+e.message});}
  }
  return {nombre:rapport.nombre,erreurs:rapport.erreurs};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href){
  try{const base=process.argv[2]??join(dirname(resolve(process.env.IC_ARTICLES??'../intime-conviction-articles/articles')),'phototheque');const r=await verifierPhototheque(base);console.log(JSON.stringify(r,null,2));if(r.erreurs.length)process.exitCode=1;}
  catch(e){console.error('Prévalidation photographique impossible : '+e.message);process.exitCode=1;}
}
