import {normaliser} from './radar-flux.mjs';
import {noterAffaire,noterImminence} from './radar-judiciaire.mjs';
const match=(s,termes)=>termes.some(t=>{const n=normaliser(t);return n.length>=8&&(' '+normaliser(s)+' ').includes(' '+n+' ');});
export function recommander(groupes,{alias=[],articles=null,gsc=null,validation={},reference}={}){
 const limite=Date.parse(reference+'T23:59:59Z');
 if(!Number.isFinite(limite))throw Error('Date de référence invalide');
 const index=new Map(alias.map(a=>[a.id,a.termes]));
 const valides=(articles??[]).map(a=>a.data??a).filter(a=>a.verificationEnCours!==true&&a.brouillon!==true&&a.draft!==true&&typeof a.chemin==='string'&&Number.isFinite(Date.parse(a.date))&&Date.parse(a.date)<=limite);
 return groupes.map(g=>{
  const termes=index.get(g.id)??[];
  const candidats=valides.filter(a=>{const texte=[a.titre,a.chemin,...(Array.isArray(a.sujetsPresse)?a.sujetsPresse:[])].join(' ');return match(texte,termes)&&alias.filter(x=>match(texte,x.termes)).length===1;}).sort((a,b)=>Date.parse(b.date)-Date.parse(a.date));
  const editorial=candidats.filter(a=>/^rédaction d[’']intime conviction$/iu.test(String(a.auteur??'').trim()));
  const cible=editorial[0]??candidats[0];
  const lignes=(gsc?.rows??[]).filter(r=>typeof r.keys?.[0]==='string'&&match(r.keys[0],termes)&&alias.filter(a=>match(r.keys[0],a.termes)).length===1&&Number.isFinite(r.impressions)&&r.impressions>=0&&Number.isFinite(r.clicks)&&r.clicks>=0);
  const impressions=lignes.reduce((s,r)=>s+r.impressions,0),clics=lignes.reduce((s,r)=>s+r.clicks,0);
  const demande=lignes.length?Math.min(1,Math.log1p(impressions)/Math.log1p(100)):null;
  const v=Object.hasOwn(validation,g.id)?validation[g.id]:{};
  const criteres={couverture:Math.min(g.medias/5,1),demandeGoogle:demande,
   imminence:v.dateAudienceConfirmee&&v.sourceAudience?noterImminence(v.dateAudienceConfirmee,reference):null,
   retentissement:v.justificationRetentissement?v.retentissement:null,
   suivi:v.justificationSuivi?v.suivi:null,
   historique:v.justificationHistorique?v.historique:null,
   originalite:v.justificationOriginalite?v.originalite:null};
  const score=noterAffaire({id:g.id,criteres,perimetreConfirme:v.perimetreConfirme===true,sourcesVerifiees:v.sourcesVerifiees===true});
  const dernier=Math.max(...g.references.map(r=>Date.parse(r.date)));
  const dateCible=cible?Date.parse(cible.date):null;
  const liensConnus=new Set((String(cible?.html??'').match(/https?:\/\/[^\s"'<>]+/g)??[]).map(x=>x.replace(/&amp;/g,'&')));
  const nouvelles=g.references.filter(r=>!liensConnus.has(r.lien)&&dateCible!==null&&Date.parse(r.date)>dateCible);
  let action='verification',motif='Alias non confirmé ou fonds incomplet';
  if(termes.length&&articles!==null){
   if(!cible){const ambigu=valides.some(a=>match([a.titre,a.chemin,...(Array.isArray(a.sujetsPresse)?a.sujetsPresse:[])].join(' '),termes));action=ambigu?'verification':'creation';motif=ambigu?'Rapprochement ambigu entre plusieurs affaires':'Aucun rapprochement nominal dans le fonds fourni';}
   else if(!editorial.length||limite-dateCible>90*86400000){action='suivi';motif='Archive à réexaminer avant toute réactivation';}
   else if(nouvelles.length){action='enrichissement';motif='Références plus récentes à vérifier, nouveauté factuelle non établie';}
   else {action='suivi';motif='Pas de référence postérieure distincte détectée';}
  }
  return {...g,...score,action,motif,cible:cible?{titre:cible.titre,chemin:cible.chemin,date:cible.date}:null,candidats:candidats.length,google:lignes.length?{impressions,clics,requetes:lignes.length,debut:gsc.startDate,fin:gsc.endDate}:null,derniereReference:Number.isFinite(dernier)?new Date(dernier).toISOString():null};
 }).sort((a,b)=>b.score-a.score||b.medias-a.medias||a.id.localeCompare(b.id,'fr'));
}
