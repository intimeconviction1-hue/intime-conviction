import test from 'node:test';
import assert from 'node:assert/strict';
import {regrouper} from '../src/lib/radar-flux.mjs';
const a={titre:'Procès Émilie König',source:'A',date:'2026-11-29',lien:'https://example.com/a'};
const opts={reference:'2026-11-30',alias:[{id:'a',titre:'Affaire König',termes:['Emilie König']}]};
test('alias, accents, variantes et doublons',()=>{const r=regrouper([[a,{...a,lien:a.lien+'?utm_source=x'},{...a,titre:'Audience Emilie Koenig',source:'B',lien:'https://example.org/b'}]],opts);assert.equal(r.length,1);assert.equal(r[0].references.length,2);assert.equal(r[0].medias,2);assert.equal(r[0].score,6);assert.equal(r[0].priorite,null);});
test('pistes distinctes et ancienneté',()=>{const r=regrouper([[a,{...a,titre:'Autre procès',lien:'https://example.org/c'},{...a,date:'2026-11-01',lien:'https://example.org/d'}]],opts);assert.equal(r.length,2);});
test('alias ambigus non fusionnés',()=>{const r=regrouper([[a]],{...opts,alias:[...opts.alias,{id:'b',titre:'B',termes:['Emilie König']}]});assert.match(r[0].id,/^piste-/);});
