import test from 'node:test';
import assert from 'node:assert/strict';
import { prochainCreneau, dansLesHoraires } from './x-horaires.mjs';
const creneau = (now, dernier) => prochainCreneau(Date.parse(now), dernier);

test('En journée : huit minutes après', () => {
  assert.equal(creneau('2026-12-28T10:00:00Z'), '2026-12-28T10:08:00.000Z');
});
test('Le soir, la nuit et le week-end : 9 h, heure de Paris', () => {
  assert.equal(creneau('2026-12-28T17:51:00Z'), '2026-12-28T17:59:00.000Z');
  assert.equal(creneau('2026-12-28T17:52:00Z'), '2026-12-29T08:00:00.000Z');
  assert.equal(creneau('2026-12-28T02:13:27Z'), '2026-12-28T08:00:00.000Z');
  assert.equal(creneau('2026-12-26T22:00:00Z'), '2026-12-27T08:00:00.000Z');
});
test('Heure d’été et nuits de changement d’heure', () => {
  assert.equal(creneau('2027-07-01T18:00:00Z'), '2027-07-02T07:00:00.000Z');
  assert.equal(creneau('2027-03-27T20:00:00Z'), '2027-03-28T07:00:00.000Z');
  assert.equal(creneau('2027-10-30T20:00:00Z'), '2027-10-31T08:00:00.000Z');
});
test('Espace les messages d’une demi-heure, même d’un passage ou d’un jour à l’autre', () => {
  assert.equal(creneau('2026-12-28T02:00:00Z', '2026-12-28T08:00:00.000Z'), '2026-12-28T08:30:00.000Z');
  assert.equal(creneau('2026-12-28T17:00:00Z', '2026-12-28T17:45:00.000Z'), '2026-12-29T08:00:00.000Z');
  assert.equal(creneau('2026-12-28T10:00:00Z', '2026-12-20T08:00:00.000Z'), '2026-12-28T10:08:00.000Z');
});
test('Aucun créneau hors horaires sur une année entière', () => {
  for (let t = Date.parse('2027-01-01T00:00:00Z'); t < Date.parse('2028-01-01T00:00:00Z'); t += 37 * 60_000)
    assert.ok(dansLesHoraires(Date.parse(prochainCreneau(t))));
});
