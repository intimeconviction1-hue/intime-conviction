import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const css=readFileSync(new URL('../src/styles/global.css',import.meta.url),'utf8');
test('palette graphique de référence',()=>{
 for(const [name,value] of Object.entries({'papier-journal':'F7F3ED','anthracite-journal':'17171A','encre-journal':'291C20','rouge-journal':'801D32','pierre-journal':'C6B89F'})) assert.match(css,new RegExp('--'+name+':\\s*#'+value+';','i'));
});
test('familles éditoriales sans inversion serif et sans-serif',()=>{
 for(const match of css.matchAll(/--serif:\s*([^;]+);/g)) assert.match(match[1],/Newsreader Variable/);
 for(const match of css.matchAll(/--sans:\s*([^;]+);/g)) assert.match(match[1],/Libre Franklin Variable/);
});
