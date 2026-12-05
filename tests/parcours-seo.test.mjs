import test from 'node:test';
import assert from 'node:assert/strict';
import {prioritesSEO} from '../src/lib/priorites-seo.mjs';
import {parcoursSEO,liensRepere} from '../src/lib/parcours-seo.mjs';
test('repères pour les 30 articles SEO',()=>{assert.deepEqual(Object.keys(parcoursSEO).sort(),Object.keys(prioritesSEO).sort());for(const slug of Object.keys(prioritesSEO)){assert.ok(liensRepere(slug).length);for(const l of liensRepere(slug)){assert.ok(l.href.startsWith('/'));assert.ok(l.label);}}});
test('articles non sélectionnés inchangés',()=>assert.deepEqual(liensRepere('autre'),[]));
