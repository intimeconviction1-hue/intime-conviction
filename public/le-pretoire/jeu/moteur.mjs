// Le moteur : déroule l'audience, retient qui a dit quoi, compte les voix. Aucune dépendance à l'écran.
// Une partie est une suite de réponses : la rejouer redonne exactement la même audience.
import {FAITS, ROLES, PIECES, QUESTIONS} from './dossier.mjs';
import {audience, SEQUENCES} from './audience.mjs';

export const VERSION=2, NIVEAUX=['decouverte','audience','immersion'];
const plat=s=>String(s??'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[’']/g,' ').replace(/\s+/g,' ');

// Neuf votants, neuf grilles écrites. Chacun regarde séparément présence, geste et intention.
// seuil : ce qu'il lui faut pour dire oui. d : poids qu'il donne au doute sur chaque question.
export const VOTANTS=[
 {id:'president',seuil:1.25,d:{presence:.62,geste:.9,intention:.8}},{id:'assesseur1',seuil:1.0,d:{presence:.6,geste:.72,intention:.7}},{id:'assesseur2',seuil:1.1,d:{presence:.55,geste:.8,intention:1.05}},
 {id:'jure0',seuil:.9,d:{presence:.6,geste:.9,intention:.5}},{id:'jure1',seuil:1.1,d:{presence:.58,geste:1.0,intention:.6}},{id:'jure2',seuil:1.0,d:{presence:.6,geste:.75,intention:.7}},
 {id:'jure6',seuil:.55,d:{presence:.52,geste:.5,intention:.45}},{id:'jure7',seuil:1.0,d:{presence:.72,geste:.8,intention:.7}},{id:'jure8',seuil:.95,d:{presence:.55,geste:.7,intention:.95}},
];
export const MAJORITE=7;

export class Partie{
 constructor(role,niveau='audience',reponses=[]){
  if(!ROLES.some(r=>r.id===role))throw Error('Rôle inconnu'); if(!NIVEAUX.includes(niveau))throw Error('Niveau inconnu');
  this.role=role; this.niveau=niveau; this.reponses=[]; this.journal=[]; this.su=new Map(); this.args=[]; this.marques=new Set(); this.pieces=new Set(); this.convictions=[]; this.epingles=new Set(); this.notes={crois:'',manque:''}; this.temps=0; this.seq=null; this.fini=false; this.attend=null; this.depart=null; this.vote=null; this.etat={heure:'matin',barre:null,mode:'salle',carton:null,question:null}; this.croquis=[];
  const moi=this; this.gen=audience({role,a:f=>moi.su.has(f),faits:()=>[...moi.su.keys()],marque:m=>moi.marques.add(m),argument:(f,s,k=0)=>moi.args.push({f,s,k}),pointFaible:s=>moi.pointFaible(s),scrutin:()=>moi.scrutin()});
  this.file=reponses.map(String);
 }
 // Avance d'un temps. Renvoie le temps à montrer, ou null si une réponse est attendue.
 suivant(){ if(this.fini)return null; if(this.attend)return null; const x=this.gen.next(this.retour); this.retour=undefined; return this.recoit(x) }
 recoit({value:b,done}){
  if(done||!b){this.fini=true;return {t:'fin'}} this.temps++; b={...b,n:this.temps};
  if(b.t==='carton'){this.seq=b.titre;this.etat.carton=b;this.etat.question=null} if(b.t==='heure')this.etat.heure=b.nom; if(b.t==='barre')this.etat.barre=b.nom; if(['deliberer','vide','salle'].includes(b.t))this.etat.mode=b.t; if(b.t==='question')this.etat.question=b.texte; if(b.t==='croquis')this.croquis.push({nom:b.nom,legende:b.legende,heure:this.etat.heure});
  if(b.t==='dit'||b.t==='recit'||b.t==='prive'){ b.cle='r'+this.journal.length; this.journal.push({cle:b.cle,t:b.t,qui:b.qui,texte:b.texte,seq:this.seq,fait:b.fait,piece:b.piece,moi:!!b.moi,prive:b.t==='prive',rectifie:!!b.rectifie}); }
  if(b.fait||b.t==='note'){ if(!this.su.has(b.fait))this.su.set(b.fait,b.cle??'n'+this.temps); const p=FAITS[b.fait].p; if(p)this.pieces.add(p) }
  if(b.t==='piece'){this.pieces.add(b.id);b.piece=PIECES[b.id]}
  if(b.t==='depouillement')Object.assign(b,this.scrutin());
  if(['choix','elements','bulletin','conviction'].includes(b.t)){ if(b.depart)this.depart=this.reponses.length; if(b.t==='elements')b.options=this.elements(b.sens); this.attend=b }
  return b;
 }
 elements(sens){ return [...this.su.keys()].filter(f=>FAITS[f].sens===sens).map(f=>({id:f,...FAITS[f]})) }
 // Répond au choix en cours
 repondre(v){ const b=this.attend; if(!b)throw Error('Aucune réponse attendue'); v=String(v);
  if(b.t==='choix'&&!b.options.some(o=>o.id===v))throw Error('Choix inconnu : '+v);
  if(b.t==='elements'){const l=[...new Set(v.split(',').filter(Boolean))];if(l.length>2||l.some(x=>!b.options.some(o=>o.id===x)))throw Error('Élément jamais entendu')}
  if(b.t==='bulletin'){if(!['oui','non','blanc'].includes(v))throw Error('Bulletin invalide');this.vote=v}
  if(b.t==='conviction'){if(!/^[0-4]$/.test(v))throw Error('Position invalide');this.convictions.push({moment:b.moment,v:+v,fait:[...this.su.keys()].at(-1)??null})}
  this.reponses.push(v); this.attend=null; this.retour=v; return this }
 // Texte libre : rapproché d'une intention déjà prévue, sinon une réponse d'incertitude
 comprendre(texte){ const b=this.attend, t=' '+plat(texte)+' '; if(!b?.sequence||t.trim().length<2)return {genre:'vide',texte:'Formulez une question.'};
  if(/couleur|visage|habille|vetement|portait/.test(t)&&/palier|escalier|manteau|homme|silhouette/.test(t)&&b.sequence==='voix')return {genre:'limite',qui:'vignal',texte:'Je n’ai rien vu sur le palier. La porte était devant.'};
  const S=SEQUENCES[b.sequence]; let mieux=null,score=0; for(const o of b.options){ const n=S[o.id]; if(!n)continue; let s=0; for(const m of n.mots)if(t.includes(' '+m)||(m.length>4&&t.includes(m)))s+=m.length>5?2:1; if(s>score){score=s;mieux=o.id} }
  if(mieux)return {genre:'choix',id:mieux}; const qui={voix:'vignal',porte:'greffier',escalier:'experte'}[b.sequence];
  if(/colette/.test(t))return {genre:'limite',qui,texte:b.sequence==='voix'?'Colette ? Précisez votre question.':'De qui parlez-vous ?'};
  return {genre:'limite',qui,texte:{vignal:'Je ne sais pas. Je ne peux vous dire que ce que j’ai entendu.',greffier:'Le dossier ne le dit pas.',experte:'Mes constatations ne permettent pas de répondre.'}[qui]} }
 // La question la moins bien défendue du côté choisi
 pointFaible(sens){ const s={presence:0,geste:0,intention:0}; for(const f of this.su.keys()){const x=FAITS[f];if(x.sens===-sens)s[x.q]+=x.f} return Object.entries(s).sort((a,b)=>b[1]-a[1])[0][0] }
 // Un témoignage répété garde une seule origine : chaque fait ne compte qu'une fois
 grille(v){ let charge=0; const doute={presence:0,geste:0,intention:0}, c={presence:0,geste:0,intention:0}; for(const f of this.su.keys()){const x=FAITS[f]; if(x.sens>0)c[x.q]+=x.f; else if(x.sens<0)doute[x.q]+=x.f}
  const vus=new Set(); for(const {f,s,k} of this.args){ const cle=f+s; if(vus.has(cle))continue; vus.add(cle); const g=(k?.62:.4)*(.5+FAITS[f].f*.5); if(s>0)c[FAITS[f].q]+=g; else doute[FAITS[f].q]+=g }
  for(const m of this.marques)if(m.startsWith('ouvert:'))doute[m.slice(7)]+=.35; else if(m.startsWith('limite:'))doute[m.slice(7)]*=.9; if(this.marques.has('req:acquitter'))for(const k in doute)doute[k]+=.45;
  const r={}; for(const q of Object.keys(doute)){r[q]=c[q]-doute[q]*v.d[q]; charge+=r[q]} return {total:charge,...r} }
 scrutin(){ const lui=this.role==='jure'?'jure2':this.role==='president'?'president':null; let oui=0; for(const v of VOTANTS){ if(v.id===lui&&this.vote!==null){oui+=this.vote==='oui'?1:0;continue} const g=this.grille(v); if(g.total>=v.seuil)oui++ } return {oui,non:9-oui,coupable:oui>=MAJORITE} }
 // Le bilan ne révèle aucune vérité cachée, et jamais le vote des autres
 bilan(){ const s=this.scrutin(), d=this.elements(-1).sort((a,b)=>b.f-a.f), p=this.elements(1).sort((a,b)=>b.f-a.f); const cles=Object.keys(FAITS).filter(f=>!this.su.has(f)&&FAITS[f].sens!==0&&f!=='SILENCE').sort((a,b)=>FAITS[b].f-FAITS[a].f);
  const marquant=[...this.args].map(a=>a.f)[0]??(s.coupable?p[0]?.id:d[0]?.id)??'DIXSEPT'; const effet={COL_MOTS:'Vous avez fait entendre les mots de Colette. Vous ne savez toujours pas à quel instant Mme Vignal a pensé à Simon.',OUIE:'Vous avez séparé l’ouïe de la vue. La reconnaissance du pas est restée en débat.',SENS:'La porte s’est ouverte. De quel côté était Simon ? Le registre ne le dira jamais.',GESTE:'L’experte a montré où s’arrêtait son savoir. Le reste appartenait à la cour.',INACHEVE:'Une phrase sans fin. Chacun, dans la salle, l’avait déjà terminée.',GRINCE:'Le bois grince pour tout le monde. Le souvenir, lui, avait un nom.',CHAMP:'Une porte entre un regard et un palier. Elle n’a pas bougé de tout le procès.',POUSSEE:'« Compatible, elle aussi. » Le mot a pesé, sans rien établir.',DIXSEPT:'Dix-sept ans côte à côte. Assez pour reconnaître un pas, ou pour croire le reconnaître.',MESSAGE:'Une menace interrompue. Ce qui manquait a compté autant que ce qui était dit.',BADGE:'Une heure, un badge, une porte. Il manquait un visage.',SANS_TEMOIN:'Personne n’a vu Simon sortir. Personne ne l’a vu rester.',PAS:'Un arrêt entre deux marches. Deux inconnus en ont fait autant.',EQUILIBRE:'Il a pu tomber seul. Rien ne permettait de l’exclure, ni de l’affirmer.'}[marquant]??FAITS[marquant].t;
  return {...(s.coupable?{decision:'condamnation',titre:'Coupable'}:{decision:'acquittement',titre:'Acquitté'}),vote:this.vote,marquant:{id:marquant,...FAITS[marquant],cle:this.su.get(marquant),effet},retenus:(s.coupable?p:d).slice(0,4),objection:(s.coupable?d:p)[0]??null,ignores:cles.slice(0,3).map(f=>({id:f,...FAITS[f]})),convictions:this.convictions,questions:QUESTIONS} }
 epingler(cle){ this.epingles.has(cle)?this.epingles.delete(cle):this.epingles.add(cle); return this.epingles.has(cle) }
 sauver(){ return {version:VERSION,role:this.role,niveau:this.niveau,reponses:[...this.reponses],temps:this.temps,epingles:[...this.epingles],notes:{...this.notes},le:Date.now()} }
 static restaurer(s){ if(!s||s.version!==VERSION||!Array.isArray(s.reponses)||s.reponses.length>60)throw Error('Sauvegarde illisible'); const p=new Partie(s.role,s.niveau); const file=s.reponses.map(String); let garde=0;
  while(p.temps<s.temps||file.length){ if(++garde>900)throw Error('Sauvegarde illisible'); if(p.attend){ if(!file.length)break; p.repondre(file.shift()); continue } if(p.temps>=s.temps&&!file.length)break; const b=p.suivant(); if(!b||p.fini)break }
  for(const e of s.epingles??[])if(p.journal.some(j=>j.cle===e))p.epingles.add(e); p.notes={crois:String(s.notes?.crois??'').slice(0,4000),manque:String(s.notes?.manque??'').slice(0,4000)}; return p }
 // Copie séparée, reprise juste avant la première question à Mme Vignal
 depuisLaBarre(){ if(this.depart===null)return null; const p=new Partie(this.role,this.niveau), f=this.reponses.slice(0,this.depart); let g=0; while(g++<900){ if(p.attend){if(p.attend.depart)return p;p.repondre(f.shift()??'2');continue} if(!p.suivant()||p.fini)break } return p.attend?.depart?p:null }
}
