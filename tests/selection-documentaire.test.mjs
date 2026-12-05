import test from 'node:test';
import assert from 'node:assert/strict';
import {choisirPhotos} from '../src/lib/selection-documentaire.mjs';
const catalogue=['a','b','c','d'].map(image=>({image,statut:'unique'}));
const droit={statut:'verifie',usageEditorial:true,portee:'generique',sansPersonneIdentifiable:true,auteur:'Auteur',licence:'CC BY',source:'https://example.org/photo',lienLicence:'https://example.org/licence',legende:'Archives'};
const droits={a:droit,b:droit,c:{...droit,portee:'juridiction',juridictions:['Douai']},d:{...droit,statut:'a_verifier'}};
const article=(chemin,juridiction='')=>({chemin,date:'2026-12-02',juridiction});
test('la juridiction exacte prime sur la fréquence',()=>assert.equal(choisirPhotos([article('/1/','Douai')],catalogue,droits,{'/old/':{image:'c'}}).selections['/1/'].image,'c'));
test('la rotation équilibre les illustrations de même pertinence',()=>{const r=choisirPhotos([article('/1/'),article('/2/'),article('/3/')],catalogue,droits);assert.equal(r.selections['/1/'].image,'a');assert.equal(r.selections['/2/'].image,'b');assert.equal(r.selections['/3/'].image,'a');});
test('conserve les affectations déjà valides',()=>assert.equal(choisirPhotos([article('/1/')],catalogue,droits,{'/1/':{image:'b'}}).selections['/1/'].image,'b'));
test('exclut les droits non vérifiés et les images réservées',()=>assert.deepEqual(choisirPhotos([article('/1/')],catalogue,droits,{},['a','b']).manquants,['/1/']));
test('une photo de juridiction ne sert pas à une affaire située ailleurs',()=>assert.deepEqual(choisirPhotos([article('/1/','Paris')],catalogue,{c:droits.c}).manquants,['/1/']));

test('évite une utilisation récente à pertinence égale même si le total historique est inférieur',()=>{
 const h={'/recent/':{image:'a',date:'2026-11-25'},'/ancien1/':{image:'b',date:'2025-01-01'},'/ancien2/':{image:'b',date:'2025-02-01'}};
 assert.equal(choisirPhotos([article('/1/')],catalogue,droits,h).selections['/1/'].image,'b');
});
test('la pertinence exacte demeure prioritaire malgré une utilisation récente',()=>{
 assert.equal(choisirPhotos([article('/1/','Douai')],catalogue,droits,{'/recent/':{image:'c',date:'2026-11-25'}}).selections['/1/'].image,'c');
});
test('diversifie les catégories à pertinence et fréquence égales',()=>{
 const photos=[{image:'a',statut:'unique',categorie:'frontons'},{image:'b',statut:'unique',categorie:'frontons'},{image:'e',statut:'unique',categorie:'architecture'}];
 const r=choisirPhotos([article('/1/'),article('/2/')],photos,{a:droit,b:droit,e:droit});
 assert.equal(r.selections['/1/'].image,'a');
 assert.equal(r.selections['/2/'].image,'e');
});
test('préserve une attribution explicite déjà admissible malgré la rotation',()=>{
 const h={'/1/':{image:'a',date:'2026-11-25'}};
 assert.equal(choisirPhotos([article('/1/')],catalogue,droits,h).selections['/1/'].image,'a');
});
