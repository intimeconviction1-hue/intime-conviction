import {readFile,mkdir,writeFile,readdir} from 'node:fs/promises';
import {join} from 'node:path';
import {recommander} from '../src/lib/radar-recommandations.mjs';
import {verifierDecisions} from '../src/lib/registre-redactionnel.mjs';
import {regrouper} from '../src/lib/radar-flux.mjs';
const chemins=[process.env.IC_VEILLE??'articles-prives/veille-alertes.json',process.env.IC_VEILLE_AJOUTS??'articles-prives/veille-alertes-ajouts.json','.cache/actualites.json','src/lib/actualites-verifiees.json'];
const flux=[], etat=[];
for(const chemin of chemins){try{const d=JSON.parse(await readFile(chemin,'utf8'));const a=Array.isArray(d)?d:d.articles;if(!Array.isArray(a))throw Error('Liste absente');flux.push(a);etat.push({chemin,nombre:a.length});}catch(e){etat.push({chemin,indisponible:true,raison:e.code??'format invalide'});}}
if(!flux.length)throw Error('Aucun flux accessible');
const alias=JSON.parse(await readFile(process.env.IC_RADAR_ALIAS??'src/lib/radar-alias.json','utf8'));
const reference=process.env.IC_RADAR_DATE??new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Paris'}).format(new Date());
async function lireFonds(dir){const articles=[];for(const e of await readdir(dir,{withFileTypes:true})){const p=join(dir,e.name);if(e.isDirectory())articles.push(...await lireFonds(p));else if(e.isFile()&&p.endsWith('.json'))articles.push(JSON.parse(await readFile(p,'utf8')));}return articles;}
let articles=null,gsc=null;
try{articles=await lireFonds(process.env.IC_ARTICLES??'articles-prives/articles');if(!articles.length)throw Error('Fonds vide');etat.push({flux:'fonds',nombre:articles.length});}catch{articles=null;etat.push({flux:'fonds',indisponible:true});}
try{const d=JSON.parse(await readFile(process.env.IC_RADAR_GSC??'.cache/radar-gsc.json','utf8'));if(!Array.isArray(d.rows)||!Array.isArray(d.dimensions)||d.dimensions.length!==1||d.dimensions[0]!=='query'||!d.startDate||!d.endDate||d.endDate>reference)throw Error('Export invalide');gsc=d;etat.push({flux:'gsc',nombre:d.rows.length,debut:d.startDate,fin:d.endDate});}catch{etat.push({flux:'gsc',indisponible:true});}
let validation={};
if(process.env.IC_RADAR_VALIDATION){validation=JSON.parse(await readFile(process.env.IC_RADAR_VALIDATION,'utf8'));if(!validation||typeof validation!=='object'||Array.isArray(validation))throw Error('Validation invalide');}
const affaires=recommander(regrouper(flux,{reference,alias}),{alias,articles,gsc,validation,reference});
let registre={statut:'absent',decisions:[]};
if(process.env.IC_REGISTRE_REDACTIONNEL){
 const decisions=JSON.parse(await readFile(process.env.IC_REGISTRE_REDACTIONNEL,'utf8'));
 registre={statut:'controle',decisions:verifierDecisions(decisions,affaires)};
}
const doublons=flux.map((liste,i)=>{
 const liens=liste.map(a=>String(a.lien??'').trim().split('#')[0]).filter(l=>/^https?:[/][/]/i.test(l));
 const cles=liste.filter(a=>a.source&&a.titre).map(a=>[a.source,a.titre].map(s=>String(s).normalize('NFKC').toLowerCase().trim().replace(/\s+/g,' ')).join('|'));
 return {flux:i,references:liste.length,liens:liens.length,doublonsLiens:liens.length-new Set(liens).size,doublonsSourceTitre:cles.length-new Set(cles).size};
});
await mkdir('.cache',{recursive:true});
await writeFile('.cache/radar-judiciaire.json',JSON.stringify({reference,etat,affaires,registre,doublons},null,2),{mode:0o600});
console.log(JSON.stringify({reference,fluxDisponibles:flux.length,groupes:affaires.length,prioritesValidees:affaires.filter(a=>a.priorite).length}));
