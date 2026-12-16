import { test } from 'node:test';
import assert from 'node:assert/strict';
import { lireDateArticle, jourDeParis, anneeDeParis } from '../src/lib/dates-paris.mjs';

test('une date-heure WordPress sans fuseau se lit à l’heure de Paris', () => {
  assert.equal(lireDateArticle('2019-02-09T23:14:36').toISOString(), '2019-02-09T22:14:36.000Z');
  assert.equal(lireDateArticle('2009-07-04T23:30:00').toISOString(), '2009-07-04T21:30:00.000Z');
  assert.equal(jourDeParis(lireDateArticle('2019-02-09T23:14:36')), '2019-02-09');
});

test('une date avec fuseau ou une date seule ne change pas', () => {
  assert.equal(lireDateArticle('2026-11-12T15:05:00+01:00'), '2026-11-12T15:05:00+01:00');
  assert.equal(lireDateArticle('2026-12-07'), '2026-12-07');
  assert.equal(lireDateArticle('2026-12-14T08:00:00Z'), '2026-12-14T08:00:00Z');
  const date = new Date('2020-01-01T00:00:00Z');
  assert.equal(lireDateArticle(date), date);
});

test('le premier janvier après minuit reste dans son année', () => {
  const date = lireDateArticle('2011-01-01T00:30:00');
  assert.equal(date.toISOString(), '2010-12-31T23:30:00.000Z');
  assert.equal(anneeDeParis(date), 2011);
  assert.equal(jourDeParis(date), '2011-01-01');
});

test('les changements d’heure gardent l’heure murale', () => {
  assert.equal(lireDateArticle('2019-03-31T03:30:00').toISOString(), '2019-03-31T01:30:00.000Z');
  assert.equal(lireDateArticle('2019-03-30T23:30:00').toISOString(), '2019-03-30T22:30:00.000Z');
  assert.equal(lireDateArticle('2019-10-27T12:00:00').toISOString(), '2019-10-27T11:00:00.000Z');
  assert.equal(lireDateArticle('2019-10-26T12:00:00').toISOString(), '2019-10-26T10:00:00.000Z');
});
