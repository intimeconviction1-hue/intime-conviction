import test from 'node:test';
import assert from 'node:assert/strict';
import {prioritesSEO} from '../src/lib/priorites-seo.mjs';
import {seoLot2} from '../src/lib/seo-lot2.mjs';
import {readFileSync} from 'node:fs';
test('les deux lots totalisent 60 articles distincts',()=>{const slugs=[...Object.keys(prioritesSEO),...Object.keys(seoLot2).map(p=>p.split('/')[1])];assert.equal(slugs.length,60);assert.equal(new Set(slugs).size,60);});
test('les deux lots sont raccordés aux métadonnées et au maillage',()=>{const base=readFileSync(new URL('../src/layouts/Base.astro',import.meta.url),'utf8');const article=readFileSync(new URL('../src/pages/[slug]/[mois]/[annee]/index.astro',import.meta.url),'utf8');assert.ok(base.includes('prioriteSEO?.titre || prioriteLot2?.titre'));assert.ok(base.includes('return prioriteLot2.description'));assert.ok(article.includes('liensRepere(data.slug).map'));assert.ok(article.includes('agendaSEO ?'));});
