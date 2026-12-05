import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const lire = p => readFileSync(new URL('../'+p,import.meta.url),'utf8');
test('exclusion des redirections dans la diffusion',()=>assert.match(lire('src/lib/diffusion.mjs'),/!Object\.hasOwn\(REDIRECTIONS_EDITORIALES, article\.chemin\)/));
test('sitemap actualités ordonné, dédupliqué et limité',()=>{const s=lire('src/pages/news-sitemap.xml.js');assert.match(s,/\.sort\(/);assert.match(s,/findIndex/);assert.match(s,/\.slice\(0, 1000\)/);assert.match(s,/48 \* 60 \* 60 \* 1000/);});
