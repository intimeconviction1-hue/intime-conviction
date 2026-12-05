import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {archivesSEO,liensArchivesSEO} from '../src/lib/seo-lot3.mjs';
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
