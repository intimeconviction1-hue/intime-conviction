import test from 'node:test';
import assert from 'node:assert/strict';
import {generateKeyPairSync,sign,createHash} from 'node:crypto';
import {verifierVisa,cheminsModifies} from '../scripts/verifier-visas-editoriaux.mjs';
const sha=s=>createHash('sha256').update(s).digest('hex');
const a={titre:'Fictif',extrait:'Fictif',html:'<p>Fictif</p>',slug:'fictif',date:'2026-12-24'};
const brut=Buffer.from(JSON.stringify(a)),key=generateKeyPairSync('ed25519'),pub=key.publicKey.export({format:'der',type:'spki'}).toString('base64');
const grille={exactitude:15,presomption:15,sources:15,angle:10,droit:10,contradiction:10,style:10,profondeur:5,originalite:5,titreChapeau:5};
const m={version:8,validateur:'test',validateurId:1,dateValidation:'2026-12-24T05:30:00Z',independanceAttestee:true,empreinteArticle:sha(JSON.stringify([a.titre,a.extrait,a.html,a.slug,a.date])),empreintePaquet:'0'.repeat(64),empreinteBlobArticle:sha(brut),photoSha256:'1'.repeat(64),sources:['https://journal-fictif.fr/article'],controles:Object.fromEntries(['sourcesDirectes','faitsEtCitationsVerifies','presomptionRespectee','absenceDoublon','photoValidee','presenceAudienceHonnete'].map(k=>[k,true])),notes:Object.fromEntries(Object.entries(grille).map(([k,max])=>[k,{points:max-1,justification:'Test fictif'}])),score:90};
const visa=x=>{const b=Buffer.from(JSON.stringify(x));return {manifestBase64:b.toString('base64'),signatureBase64:sign(null,b,key.privateKey).toString('base64')};};
test('article et visa V8 exacts',()=>assert.equal(verifierVisa(brut,visa(m),pub).score,90));
test('article modifié, clé manquante, signature altérée refusés',()=>{
 assert.throws(()=>verifierVisa(Buffer.concat([brut,Buffer.from(' ')]),visa(m),pub));
 assert.throws(()=>verifierVisa(brut,visa(m),''));
 let v=visa(m);v.signatureBase64='A'.repeat(88);assert.throws(()=>verifierVisa(brut,v,pub));
});
test('photo, indépendance, contrôles et score insuffisants bloquent même signés',()=>{
 for(const delta of [{photoSha256:null},{independanceAttestee:false},{controles:{...m.controles,photoValidee:false}},{score:100},{sources:['https://news.google.com/rss/piste']}])assert.throws(()=>verifierVisa(brut,visa({...m,...delta}),pub));
});
test('repère ajouts et modifications, y compris antidatés',()=>{
 assert.deepEqual(cheminsModifies(new Map([['articles/2009/a.json','a'],['articles/2026/b.json','b']]),new Map([['articles/2009/a.json','b'],['articles/2026/b.json','b'],['articles/2024/c.json','c']])),['articles/2009/a.json','articles/2024/c.json']);
});
