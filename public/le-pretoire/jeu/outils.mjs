// Petites fabriques d'éléments, réglages et mémoire de l'appareil.
import {LEXIQUE} from './dossier.mjs';

export const h=(t,a={},...e)=>{ const n=document.createElement(t); for(const [k,v] of Object.entries(a??{})){ if(v==null||v===false)continue; if(k.startsWith('on'))n.addEventListener(k.slice(2),v); else if(k==='class')n.className=v; else if(k==='style')n.style.cssText=v; else n.setAttribute(k,v===true?'':v) } n.append(...e.flat(3).filter(x=>x!=null&&x!==false)); return n };
export const attendre=ms=>new Promise(r=>setTimeout(r,ms));

const lire=k=>{try{return JSON.parse(localStorage.getItem(k))}catch{return null}}, ecrire=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v));return true}catch{return false}};
const R='le-pretoire-reglages', P='le-pretoire-partie-v2', C='le-pretoire-croquis-v2';
export const DEFAUT={texte:1,volume:.8,sons:true,voix:false,defile:false,image:'auto',reduit:false,niveau:'audience'};
export const reglages={...DEFAUT,...(lire(R)??{})};
export const garder=()=>ecrire(R,reglages);
export const memoire={partie:()=>lire(P),sauver:s=>ecrire(P,s),croquis:()=>{const c=lire(C);return Array.isArray(c)?c:[]},sauverCroquis:c=>ecrire(C,c),oublier(){try{localStorage.removeItem(P);localStorage.removeItem(C)}catch{}}};
export const reduit=()=>reglages.reduit||matchMedia('(prefers-reduced-motion:reduce)').matches;

// Mots du tribunal expliqués au survol et au clavier, une fois par phrase
const TERMES=Object.keys(LEXIQUE).sort((a,b)=>b.length-a.length);
export function avecLexique(texte){ const bas=texte.toLowerCase(); for(const t of TERMES){ const i=bas.indexOf(t); if(i<0||/[a-zà-ÿ]/i.test(texte[i-1]??'')||/[a-zà-ÿ]/i.test(texte[i+t.length]??''))continue; return [texte.slice(0,i),h('abbr',{class:'terme',title:LEXIQUE[t],tabindex:'0'},texte.slice(i,i+t.length)),texte.slice(i+t.length)] } return [texte] }

// Phrase qui s'écrit mot à mot
export const mots=texte=>texte.split(/(?<=[\s\u00a0])/).map((m,i)=>h('span',{style:'--i:'+i},m));

export function qualite(){ if(reglages.image!=='auto')return reglages.image; const tactile=matchMedia('(pointer:coarse)').matches, petit=Math.min(innerWidth,innerHeight)<600, c=navigator.hardwareConcurrency??4, m=navigator.deviceMemory??8; if(tactile&&petit)return c>=8&&m>=6?'moyenne':'basse'; if(tactile||c<6||m<6)return 'moyenne'; return 'haute' }

// Lecture par la voix de l'appareil : seules les voix installées sur l'appareil sont utilisées, rien ne part sur internet
const TIMBRES={president:[1.02,.94],'avocat-general':[.72,.98],defense:[1.12,1.02],vignal:[.92,.86],simon:[.85,.9],colette:[1.25,1],experte:[1,.98],greffier:[.9,1.05]};
export const voix={ choisie(){ try{const v=speechSynthesis.getVoices().filter(x=>x.localService&&/^fr/i.test(x.lang));return v.find(x=>/fr.FR/i.test(x.lang))??v[0]??null}catch{return null} },
 dire(qui,texte){ this.taire(); if(!reglages.voix)return; const v=this.choisie(); if(!v)return; const u=new SpeechSynthesisUtterance(texte.replace(/[«»]/g,'')); u.voice=v;u.lang=v.lang;[u.pitch,u.rate]=TIMBRES[qui]??[1,1];u.volume=reglages.volume; speechSynthesis.speak(u) },
 taire(){ try{speechSynthesis.cancel()}catch{} } };
