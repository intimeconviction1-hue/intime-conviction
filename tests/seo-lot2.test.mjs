import test from 'node:test';
import assert from 'node:assert/strict';
import {seoLot2,seoLocal} from '../src/lib/seo-lot2.mjs';
import {DEPARTEMENTS_ASSISES} from '../src/lib/guide-assises.mjs';
test('30 URL et métadonnées uniques et bornées',()=>{const v=Object.values(seoLot2);assert.equal(v.length,30);assert.equal(new Set(v.map(x=>x.titre)).size,30);for(const [url,x] of Object.entries(seoLot2)){assert.match(url,/^\/[^/]+\/\d{2}\/2026\/$/);assert.ok(x.titre.length<=70&&x.description.length<=200);assert.ok(x.departement===null||DEPARTEMENTS_ASSISES.some(d=>d.code===x.departement));}});
test('aucun effet sur les autres articles',()=>assert.equal(seoLocal('/autre/'),null));
