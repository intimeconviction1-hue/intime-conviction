import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {regrouper} from '../src/lib/radar-flux.mjs';
const chemins=[process.env.IC_VEILLE??'articles-prives/veille-alertes.json',process.env.IC_VEILLE_AJOUTS??'articles-prives/veille-alertes-ajouts.json','.cache/actualites.json','src/lib/actualites-verifiees.json'];
const flux=[], etat=[];
for(const chemin of chemins){try{const d=JSON.parse(await readFile(chemin,'utf8'));const a=Array.isArray(d)?d:d.articles;if(!Array.isArray(a))throw Error('Liste absente');flux.push(a);etat.push({chemin,nombre:a.length});}catch(e){etat.push({chemin,indisponible:true,raison:e.code??'format invalide'});}}
if(!flux.length)throw Error('Aucun flux accessible');
const alias=process.env.IC_RADAR_ALIAS?JSON.parse(await readFile(process.env.IC_RADAR_ALIAS,'utf8')):[];
const reference=process.env.IC_RADAR_DATE??new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Paris'}).format(new Date());
const affaires=regrouper(flux,{reference,alias});
await mkdir('.cache',{recursive:true});
await writeFile('.cache/radar-judiciaire.json',JSON.stringify({reference,etat,affaires},null,2),{mode:0o600});
console.log(JSON.stringify({reference,fluxDisponibles:flux.length,groupes:affaires.length,prioritesValidees:affaires.filter(a=>a.priorite).length}));
