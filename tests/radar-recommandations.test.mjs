import test from 'node:test';
import assert from 'node:assert/strict';
import {recommander} from '../src/lib/radar-recommandations.mjs';
const alias=[{id:'a',termes:['Affaire Exemple']}];
const groupes=[{id:'a',medias:2,references:[{date:'2026-11-29',lien:'https://example.com/nouveau'}]}];
const opts={alias,reference:'2026-11-30'};
const article={titre:'Affaire Exemple',chemin:'/affaire-exemple/11/2026/',date:'2026-11-25',auteur:'Rédaction d’Intime Conviction',html:''};
test('création uniquement si fonds disponible',()=>{assert.equal(recommander(groupes,{...opts,articles:[]})[0].action,'creation');assert.equal(recommander(groupes,opts)[0].action,'verification');});
test('enrichissement et suivi',()=>{assert.equal(recommander(groupes,{...opts,articles:[article]})[0].action,'enrichissement');assert.equal(recommander(groupes,{...opts,articles:[{...article,html:'https://example.com/nouveau'}]})[0].action,'suivi');});
test('brouillons et articles futurs exclus',()=>{assert.equal(recommander(groupes,{...opts,articles:[{...article,brouillon:true},{...article,date:'2026-12-01'}]})[0].action,'creation');});
test('données Google et absence distinctes',()=>{const r=recommander(groupes,{...opts,articles:[],gsc:{startDate:'2026-11-01',endDate:'2026-11-27',rows:[{keys:['affaire exemple procès'],impressions:100,clicks:5},{keys:['autre sujet'],impressions:1000,clicks:100}]}})[0];assert.equal(r.score,26);assert.equal(r.google.clics,5);assert.equal(r.priorite,null);assert.equal(recommander(groupes,opts)[0].details.demandeGoogle,null);});
test('archive ancienne orientée vers le suivi',()=>{assert.equal(recommander(groupes,{...opts,articles:[{...article,date:'2009-01-01'}]})[0].action,'suivi');});

test('article commun à deux affaires : pas de création ni enrichissement automatiques',()=>{const r=recommander(groupes,{...opts,alias:[...alias,{id:'b',termes:['Autre Affaire']}],articles:[{...article,titre:'Affaire Exemple et Autre Affaire'}]})[0];assert.equal(r.action,'verification');assert.equal(r.cible,null);});
