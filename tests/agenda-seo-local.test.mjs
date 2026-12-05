import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
test('agenda territorial : canonical explicite, titre local et dates à reconfirmer',()=>{const s=readFileSync(new URL('../src/pages/agenda/[code].astro',import.meta.url),'utf8');assert.ok(s.includes('titreSeo={titreLocal}'));assert.ok(s.includes('cheminCanonique={'));assert.ok(s.includes('Vérifiez auprès du greffe'));assert.ok(s.includes('Leur maintien n’a pas été reconfirmé'));});
