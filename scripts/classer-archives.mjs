#!/usr/bin/env node
import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {dirname,resolve,relative} from 'node:path';
import assert from 'node:assert/strict';
const axes=['affaire','juridiction','qualification','etape'];
const normalize=s=>String(s??'').normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().replace(/[’']/g,' ');
const rules={
 juridiction:[['cour_assises',/\bcour(?:s)? d assises\b/],['cour_criminelle_departementale',/\bcour(?:s)? criminelle(?:s)? departementale(?:s)?\b/]],
 qualification:[['assassinat',/\bassassinat(?:s)?\b/],['meurtre',/\bmeurtre(?:s)?\b/],['viol',/\bviol(?:s)?\b/],['tentative',/\btentative(?:s)?\b/],['violences_mortelles',/\bviolences? (?:volontaires? )?ayant entraine la mort\b/],['vol_arme',/\bvol(?:s)? a main armee\b/]],
 etape:[['ouverture',/\b(?:ouverture|debut) (?:du|des) (?:proces|debats)\b/],['debats',/\b(?:audition|temoignage|interrogatoire)\b/],['requisitions',/\brequisitions?\b/],['plaidoiries',/\bplaidoiries?\b/],['verdict',/\bverdict\b/],['appel',/\b(?:proces en appel|cour d assises d appel|interjeter appel)\b/],['cassation',/\bcour de cassation\b/]]
};
export function classify(a){
 const title=normalize(a.titre), body=normalize(String(a.html??'').replace(/<[^>]*>/g,' '));
 const result={affaire:[],juridiction:[],qualification:[],etape:[]};
 // Only explicit structured identifiers can propose a case grouping.
 if(typeof a.affaire_id==='string' && /^[a-zA-Z0-9_-]{1,120}$/.test(a.affaire_id))result.affaire.push({valeur:a.affaire_id,source:'champ_affaire_id'});
 for(const [axis,patterns] of Object.entries(rules))for(const [valeur,re] of patterns){
  if(re.test(title))result[axis].push({valeur,source:'titre'});
  else if(re.test(body))result[axis].push({valeur,source:'corps'});
 }
 const motifs=[];
 for(const axis of axes){
  if(!result[axis].length)motifs.push(axis+'_absent');
  else if(result[axis].length>1)motifs.push(axis+'_multiple');
 }
 if(result.qualification.length)motifs.push('qualification_et_statut_procedural_a_confirmer');
 if(result.juridiction.length)motifs.push('implantation_juridiction_a_confirmer');
 if(result.etape.length)motifs.push('chronologie_a_confirmer');
 return {indices:result,validation:'a_verifier',motifs};
}
if(process.argv.includes('--self-test')){
 const a=classify({titre:'Ouverture du procès pour viol devant la cour d’assises',affaire_id:'abc'});
 assert.equal(a.indices.affaire[0].valeur,'abc');
 assert.equal(a.indices.qualification[0].valeur,'viol');
 assert.equal(a.indices.juridiction[0].valeur,'cour_assises');
 assert.equal(a.indices.etape[0].valeur,'ouverture');
 assert.equal(a.validation,'a_verifier');
 assert.equal(classify({titre:'Violences et violon'}).indices.qualification.length,0);
 assert.equal(classify({titre:'Affaire Dupont'}).indices.affaire.length,0);
 console.log('Tests synthétiques réussis');
}else{
 const root=resolve(process.env.IC_ARTICLES??'articles-prives/articles');
 const inventory=process.env.IC_INVENTORY_OUTPUT??'rapports-prives/inventaire-archives.json';
 const output=resolve(process.env.IC_CLASSIFICATION_OUTPUT??'rapports-prives/classification-archives.json');
 const summary=resolve(process.env.IC_CLASSIFICATION_SUMMARY??'synthese-classification.json');
 for(const p of [output,summary]){const rel=relative(root,p);if(!rel||(!rel.startsWith('../')&&rel!=='..'))throw Error('Sortie interdite dans le fonds source');}
 const inv=JSON.parse(await readFile(inventory,'utf8'));
 const rows=[],errors=[];
 for(const r of inv.articles){
  try{
   const p=resolve(root,r.fichier),rel=relative(root,p);
   if(!rel||rel.startsWith('../')||rel==='..')throw Error('Chemin hors fonds');
   const a=JSON.parse(await readFile(p,'utf8'));
   rows.push({fichier:r.fichier,...classify(a)});
  }catch{errors.push({fichier:r.fichier,motif:'lecture_impossible'});}
 }
 const total=inv.total;
 const coverage=Object.fromEntries(axes.map(axis=>{
  const n=rows.filter(r=>r.indices[axis].length>0).length;
  return [axis,{avec_indices:n,sans_indices:total-n,pourcentage:total?Number((100*n/total).toFixed(2)):0}];
 }));
 const complete=rows.filter(r=>axes.every(axis=>r.indices[axis].length)).length;
 const stats={total,analyses:rows.length,erreurs:errors.length,couverture_indices:coverage,quatre_axes:complete,a_valider:rows.length,valides:0};
 await mkdir(dirname(output),{recursive:true});
 await mkdir(dirname(summary),{recursive:true});
 await writeFile(output,JSON.stringify({stats,articles:rows,erreurs:errors,file_validation:rows.map(r=>({fichier:r.fichier,motifs:r.motifs}))},null,2)+'\n');
 await writeFile(summary,JSON.stringify(stats,null,2)+'\n');
 console.log(JSON.stringify(stats,null,2));
 if(errors.length||!total)process.exitCode=1;
}
