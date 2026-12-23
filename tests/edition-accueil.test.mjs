import test from 'node:test';
import assert from 'node:assert/strict';
import { debutDerniereSemaineEditoriale } from '../src/lib/edition-accueil.mjs';
const date = value => new Date(value);
const maintenant = Date.parse('2026-12-23T20:00:00Z');

test('conserve la dernière semaine éditoriale si aucune nouvelle édition n’a paru', () => {
  assert.equal(debutDerniereSemaineEditoriale([
    date('2026-12-14'), date('2026-12-16'), date('2026-12-15')
  ], maintenant), '2026-12-10');
});

test('la semaine ordinaire reste calée sur la parution du jour', () => {
  assert.equal(debutDerniereSemaineEditoriale([date('2026-12-16'), date('2026-12-23')], maintenant), '2026-12-17');
});

test('les dates futures ou invalides ne peuvent pas avancer la limite', () => {
  assert.equal(debutDerniereSemaineEditoriale([date('2026-12-24'), date('2026-12-16'), date('invalid'), null], maintenant), '2026-12-10');
});

test('aucune date exploitable : repli sûr sur le jour courant', () => {
  assert.equal(debutDerniereSemaineEditoriale([], maintenant), '2026-12-17');
});

test('respecte le jour de Paris au changement de mois', () => {
  assert.equal(debutDerniereSemaineEditoriale([date('2026-12-31T23:30:00Z')], Date.parse('2027-01-03T08:00:00Z')), '2026-12-26');
});
