import { readFile, mkdir, writeFile, appendFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
export function consolider({production=null,publications=null,manifest=null,etapes={},date}){
  const jour=production?.jours?.find(j=>j.date===date);
  const attendus=new Set(manifest?.date===date?manifest.paths:[]);
  const rows=(publications?.date===date?publications.articles??[]:[]).filter(r=>{try{return attendus.has(new URL(r.url).pathname);}catch{return false;}});
  const uniques=new Map(rows.map(r=>[new URL(r.url).pathname,r]));
  const controles=['canonical_ok','image_ok','sitemap','accueil'];
  const valides=[...uniques.values()].filter(r=>r.ok===true&&r.http===200&&controles.every(k=>r[k]===true)).length;
  const anomalies=[];
  for(const [etape,etat] of Object.entries(etapes))if(['failure','cancelled'].includes(etat))anomalies.push({code:'etape_'+etat,etape});
  if(!jour)anomalies.push({code:'production_non_mesuree'});
  if(!manifest||manifest.date!==date)anomalies.push({code:'manifeste_non_disponible'});
  if(!publications||publications.date!==date)anomalies.push({code:'controle_public_non_disponible'});
  if(jour&&jour.nombre<5)anomalies.push({code:'objectif_provisoire',manque:5-jour.nombre});
  if(manifest?.date===date&&publications?.date===date)for(const path of attendus){
    const r=uniques.get(path);
    if(!r){anomalies.push({code:'article_non_controle'});continue;}
    if(r.http!==200)anomalies.push({code:'http_invalide'});
    for(const k of controles)if(r[k]!==true)anomalies.push({code:k+'_invalide'});
    if(r.ok!==true)anomalies.push({code:'recette_article_echouee'});
  }
  return {date,objectif:5,declares:jour?.nombre??null,attendus:manifest?.date===date?attendus.size:null,controles:publications?.date===date?uniques.size:null,publiesVerifies:publications?.date===date&&manifest?.date===date?valides:null,etapes,anomalies,objectifConfirme:valides>=5,notes:'Comptages agrégés uniquement. Une URL vérifiée ne prouve pas une indexation Google ni une vérification indépendante des sources.'};
}
async function lire(p){try{return JSON.parse(await readFile(p,'utf8'));}catch(e){if(e.code==='ENOENT')return null;throw e;}}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href){
  const date=new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Paris',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
  const r=consolider({date,production:await lire('audit-production/rapport.json'),manifest:await lire('controle-quotidien/manifest.json'),publications:await lire('controle-public/rapport.json'),etapes:JSON.parse(process.env.IC_ETAPES??'{}')});
  const dest='bilan-quotidien/rapport.json';await mkdir(dirname(dest),{recursive:true});await writeFile(dest,JSON.stringify(r,null,2)+'\n');
  const texte='## Tableau de bord rédactionnel · '+date+'\n\n| Indicateur | Résultat |\n|---|---|\n| Objectif | 5 |\n| Articles déclarés | '+(r.declares??'Non mesuré')+' |\n| Publications vérifiées | '+(r.publiesVerifies??'Non mesuré')+' |\n\nDiagnostics : '+(r.anomalies.map(a=>a.code+(a.etape?' ('+a.etape+')':'')).join(', ')||'aucune anomalie mesurée')+'.\n';
  if(process.env.GITHUB_STEP_SUMMARY)await appendFile(process.env.GITHUB_STEP_SUMMARY,texte);
  console.log(texte);
}
