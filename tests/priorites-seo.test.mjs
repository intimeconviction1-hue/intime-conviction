import test from 'node:test';
import assert from 'node:assert/strict';
import {prioritesSEO} from '../src/lib/priorites-seo.mjs';
test('30 métadonnées uniques et bornées',()=>{const v=Object.values(prioritesSEO);assert.equal(v.length,30);assert.equal(new Set(v.map(x=>x.titre)).size,30);assert.equal(new Set(v.map(x=>x.description)).size,30);for(const x of v){assert.ok(x.titre.length<=70&&x.titre.length>20);assert.ok(x.description.length<=200&&x.description.length>50);}});
