import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {archivesSEO,liensArchivesSEO,seoArchive} from '../src/lib/seo-lot3.mjs';
import {REDIRECTIONS_EDITORIALES} from '../src/lib/adresses-articles.mjs';
test('40 archives uniques, hors des deux lots précédents',()=>{
 const old=JSON.parse(readFileSync(new URL('../scripts/seo-public-60.json',import.meta.url),'utf8'));
 assert.equal(archivesSEO.length,40);assert.equal(new Set(archivesSEO).size,40);
 for(const p of archivesSEO){assert.match(p,/^\/[^/]+\/\d{2}\/\d{4}\/$/);assert.ok(!old.some(r=>r.path===p));assert.equal(liensArchivesSEO(p).length,2);}
 assert.deepEqual(liensArchivesSEO('/'),[]);
});
test('recette SEO avant mémorisation de la publication',()=>{
 const y=readFileSync(new URL('../.github/workflows/publier.yml',import.meta.url),'utf8');
 assert.ok(y.indexOf('Auditer les 60 URL SEO après publication')>y.indexOf('Vérifier les publications du jour sur le domaine public'));
 assert.ok(y.indexOf('Auditer les 60 URL SEO après publication')<y.indexOf('Mémoriser uniquement une publication intégralement vérifiée'));
});

test('40 métadonnées uniques et bornées, aucune date historique modifiée',()=>{
 const titles=new Set();for(const path of archivesSEO){const m=seoArchive(path);assert.ok(m);assert.ok(m.titre.length<=70);assert.ok(m.description.length<=200);assert.ok(!titles.has(m.titre));titles.add(m.titre);assert.equal(m.path,path);}
 assert.equal(seoArchive('/'),null);
});

test('50 nouvelles archives distinctes, métadonnées et liens vérifiés',()=>{
 const rows=JSON.parse(readFileSync(new URL('../src/lib/seo-lot4-metadonnees.json',import.meta.url),'utf8'));
 const old=JSON.parse(readFileSync(new URL('../scripts/seo-public-60.json',import.meta.url),'utf8'));
 const paths=new Set([...archivesSEO,...old.map(r=>r.path)]);assert.equal(paths.size,100);assert.equal(rows.length,50);
 const titles=new Set();for(const r of rows){assert.equal(r.lot,4);assert.ok(!paths.has(r.path));paths.add(r.path);assert.ok(r.titre.length>0&&r.titre.length<=70);assert.ok(r.description.length>0&&r.description.length<=200);assert.ok(!titles.has(r.titre));titles.add(r.titre);assert.deepEqual(seoArchive(r.path),r);assert.equal(liensArchivesSEO(r.path).length,2);}assert.equal(paths.size,150);
});

// Un article redirigé vers son doublon ne produit plus de page : ses
// métadonnées SEO ne s'affichent nulle part et l'audit des 150 URL échoue.
// « La justice en quelques principes » de février 2008 figurait au lot 4
// alors que son texte est celui de juin 2008, également au lot 4.
test('aucune URL des lots SEO n’est une adresse redirigée vers un doublon',()=>{
 const redirigees=Object.keys(REDIRECTIONS_EDITORIALES);
 assert.ok(redirigees.length>0);
 for(const p of redirigees)assert.match(p,/^\/[^/]+\/\d{2}\/\d{4}\/$/);
 const old=JSON.parse(readFileSync(new URL('../scripts/seo-public-60.json',import.meta.url),'utf8'));
 const lot4=JSON.parse(readFileSync(new URL('../src/lib/seo-lot4-metadonnees.json',import.meta.url),'utf8'));
 const lots=[...old.map(r=>r.path),...archivesSEO,...lot4.map(r=>r.path)];
 assert.equal(lots.length,150);
 for(const p of lots)assert.ok(!Object.hasOwn(REDIRECTIONS_EDITORIALES,p),'URL redirigée dans un lot SEO : '+p);
});
