import {createHash} from 'node:crypto';
import {noterAffaire} from './radar-judiciaire.mjs';
export const normaliser = s => String(s??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/\bkoenig\b/g,'konig').replace(/[^a-z0-9]+/g,' ').trim();
export function regrouper(flux, {reference, alias=[]}={}) {
  const fin=Date.parse(reference+'T23:59:59Z'), debut=fin-7*86400000;
  if(!Number.isFinite(fin))throw Error('Date de référence requise');
  const groupes=new Map(), liens=new Set();
  for(const a of flux.flat()) {
    if(typeof a.titre!=='string'||!a.titre.trim()||typeof a.source!=='string'||!a.source.trim())continue;
    const date=Date.parse(a.date??a.dateAlerte);
    if(!Number.isFinite(date)||date<debut||date>fin)continue;
    let u;try{u=new URL(a.lien);}catch{continue;}
    if(!['http:','https:'].includes(u.protocol)||u.username||u.password)continue;
    u.hash='';for(const k of [...u.searchParams.keys()])if(/^(utm_|fbclid|gclid)/i.test(k))u.searchParams.delete(k);
    if(liens.has(u.href))continue;liens.add(u.href);
    const titre=normaliser(a.titre);
    const correspondances=alias.filter(x=>x.termes.some(t=>{const n=normaliser(t);return n.length>=8&&(' '+titre+' ').includes(' '+n+' ');}));
    const certain=correspondances.length===1;
    const id=certain?correspondances[0].id:'piste-'+createHash('sha256').update(titre).digest('hex').slice(0,20);
    const g=groupes.get(id)??{id,titre:certain?correspondances[0].titre:a.titre,rapprochement:certain?'alias':'titre exact',references:[]};
    g.references.push({titre:a.titre,source:a.source,lien:u.href,date:new Date(date).toISOString()});groupes.set(id,g);
  }
  return [...groupes.values()].map(g=>{
    const medias=new Set(g.references.map(a=>normaliser(a.source).replace(/ /g,'')));
    const n=medias.size;
    const score=noterAffaire({id:g.id,criteres:{couverture:Math.min(n/5,1)},perimetreConfirme:false,sourcesVerifiees:false});
    return {...g,medias:n,...score};
  }).sort((a,b)=>b.score-a.score||b.medias-a.medias||a.id.localeCompare(b.id,'fr'));
}
