import {createHash,createPublicKey,verify} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
const sha=b=>createHash('sha256').update(b).digest('hex');
const CONTROLES=['sourcesDirectes','faitsEtCitationsVerifies','presomptionRespectee','absenceDoublon','photoValidee','presenceAudienceHonnete'];
const GRILLE={exactitude:15,presomption:15,sources:15,angle:10,droit:10,contradiction:10,style:10,profondeur:5,originalite:5,titreChapeau:5};
const direct=s=>{try{const u=new URL(s);return u.protocol==='https:'&&!u.username&&!u.password&&!/(^|\.)(google\.[a-z.]+|bing\.com|yahoo\.com|duckduckgo\.com)$/.test(u.hostname)&&u.pathname!=='/';}catch{return false;}};
export function verifierVisa(brut,visa,cle){
 const a=JSON.parse(brut.toString('utf8'));
 if(!cle||!visa)throw Error('Visa Ed25519 ou clé publique manquante');
 const key=createPublicKey({key:Buffer.from(cle.trim(),'base64'),format:'der',type:'spki'});
 const bytes=Buffer.from(visa.manifestBase64,'base64'),sig=Buffer.from(visa.signatureBase64,'base64');
 if(key.asymmetricKeyType!=='ed25519'||sig.length!==64||!verify(null,bytes,key,sig))throw Error('Signature V8 invalide');
 const m=JSON.parse(bytes.toString('utf8'));
 const h=sha(JSON.stringify([a.titre,a.extrait,a.html,a.slug,a.date]));
 if(m.version!==8||m.empreinteArticle!==h||m.empreinteBlobArticle!==sha(brut)||!(/^[a-f0-9]{64}$/.test(m.empreintePaquet??''))||
   !(/^[a-f0-9]{64}$/.test(m.photoSha256??''))||!m.validateur||!Number.isSafeInteger(m.validateurId)||!Number.isFinite(Date.parse(m.dateValidation))||
   m.independanceAttestee!==true||CONTROLES.some(k=>m.controles?.[k]!==true)||
   !Array.isArray(m.sources)||!m.sources.length||m.sources.some(s=>!direct(s)))throw Error('Preuves V8 incomplètes ou version modifiée');
 let score=0;
 for(const [k,max] of Object.entries(GRILLE)){
  const n=m.notes?.[k];
  if(!Number.isInteger(n?.points)||n.points<0||n.points>max||typeof n.justification!=='string'||!n.justification.trim())throw Error('Évaluation V8 invalide');
  score+=n.points;
 }
 if(score<85||m.score!==score)throw Error('Seuil V8 non atteint');
 return m;
}
export function cheminsModifies(avant,apres){return [...apres].filter(([p,h])=>avant.get(p)!==h).map(([p])=>p).sort();}
function git(repo,...args){return execFileSync('git',['-C',repo,...args],{maxBuffer:32*1024*1024});}
function inventaire(repo,ref){
 const r=new Map();
 for(const ligne of git(repo,'ls-tree','-r','-z',ref,'--','articles/').toString('utf8').split('\0').filter(Boolean)){
  const tab=ligne.indexOf('\t'),[mode,type,hash]=ligne.slice(0,tab).split(' '),p=ligne.slice(tab+1);
  if(!p.endsWith('.json'))continue;
  if(mode!=='100644'||type!=='blob')throw Error('Article non régulier');
  r.set(p,hash);
 }return r;
}
export function verifierFondsNouveau(repo,baseline,cle){
 if(!/^[a-f0-9]{40}$/.test(baseline??''))throw Error('Référence éditoriale fixe invalide');
 const avant=inventaire(repo,baseline),apres=inventaire(repo,'HEAD'),changements=cheminsModifies(avant,apres);
 let n=0;
 for(const p of changements){
  const brut=git(repo,'show','HEAD:'+p),a=JSON.parse(brut.toString('utf8'));
  // Les corrections d'archives historiques non rédactionnelles restent autorisées.
  // Une addition, même antidatée ou d'auteur différent, exige un visa V8.
  if(avant.has(p)&&!/^rédaction d[’']intime conviction$/i.test(String(a.auteur??'').trim())){
   const ancien=JSON.parse(git(repo,'show',baseline+':'+p).toString('utf8'));
   if(!/^rédaction d[’']intime conviction$/i.test(String(ancien.auteur??'').trim()))continue;
  }
  if(a.brouillon===true||a.verificationEnCours===true)throw Error('Brouillon dans le fonds public : '+p);
  if(!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(a.slug))throw Error('Slug invalide : '+p);
  let visa;
  try{visa=JSON.parse(git(repo,'show','HEAD:redaction/visas/'+a.slug+'.json').toString('utf8'));}
  catch{throw Error('Visa V8 absent : '+p);}
  try{
   const m=verifierVisa(brut,visa,cle);
   const attrib=JSON.parse(git(repo,'show','HEAD:phototheque/attributions.json').toString('utf8')).attributions?.[a.slug];
   if(!/^[a-z0-9._-]+\.webp$/.test(attrib?.image??''))throw Error('Attribution photo absente');
   if(sha(git(repo,'show','HEAD:phototheque/images/'+attrib.image))!==m.photoSha256)throw Error('Photo différente du visa');
  }catch(e){throw Error(p+' : '+e.message);}
  n++;
 }return n;
}
if(process.argv[1]&&pathToFileURL(resolve(process.argv[1])).href===import.meta.url){
 try{console.log('Nouvelles versions d’articles contrôlées V8 : '+verifierFondsNouveau(resolve(process.argv[2]),process.env.IC_V8_BASELINE,process.env.IC_V8_PUBLIC_KEY || "MCowBQYDK2VwAyEANEy/zdDhPIiqrnkDVSFBxO/yNm5jSQ/+RM+94ATz3Jg="));}
 catch(e){console.error('Publication V8 refusée : '+e.message);process.exitCode=1;}
}
