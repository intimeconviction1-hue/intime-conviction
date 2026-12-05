import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const yaml=readFileSync(new URL('../.github/workflows/publier.yml',import.meta.url),'utf8');
test('publication sérialisée et contrôle périodique',()=>{assert.match(yaml,/cancel-in-progress: false/);assert.match(yaml,/7,22,37,52/);});
test('version éditoriale figée pour la construction',()=>assert.ok(yaml.includes('ref: ${{ needs.version.outputs.editorial }}')));
test('déduplication exacte et reprise des échecs',()=>{assert.match(yaml,/lookup-only: true/);assert.ok(yaml.includes("if: needs.version.outputs.deja_publie != 'true'"));assert.ok(yaml.indexOf('actions/cache/save@v4')>yaml.indexOf('Vérifier les publications du jour sur le domaine public'));assert.ok(!yaml.slice(yaml.indexOf('Mémoriser uniquement'),yaml.indexOf('\n  bilan:')).includes('always()'));});
