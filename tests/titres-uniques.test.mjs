import { test } from 'node:test';
import assert from 'node:assert/strict';
import { titresPartages, titreDistinct } from '../src/lib/titres-uniques.mjs';

const article = (titre, chemin, extra = {}) => ({ data: { titre, chemin, ...extra } });

test('un titre porté par deux articles distincts reçoit la date de publication', () => {
  const partages = titresPartages([article('Spéciale Belgique', '/a/03/2012/'), article('Spéciale  belgique', '/b/04/2012/'), article('Unique', '/c/05/2012/')]);
  assert.equal(titreDistinct('Spéciale Belgique', '2012-03-14T10:00:00Z', partages), 'Spéciale Belgique, 14 mars 2012');
  assert.equal(titreDistinct('Unique', '2012-05-01T10:00:00Z', partages), 'Unique');
});

test('le même article servi à deux adresses, ou en cours de vérification, ne crée pas de doublon', () => {
  const partages = titresPartages([article('Moitié moins', '/x/06/2009/'), article('Moitié moins', '/x/06/2009/'), article('Brouillon', '/y/01/2026/'), article('Brouillon', '/z/01/2026/', { verificationEnCours: true })]);
  assert.equal(partages.size, 0);
});

test('une date invalide laisse le titre intact', () => {
  const partages = titresPartages([article('Série', '/a/'), article('Série', '/b/')]);
  assert.equal(titreDistinct('Série', 'pas une date', partages), 'Série');
});

test('deux articles au même titre publiés le même jour reçoivent aussi l’heure', () => {
  const articles = [
    article('Spéciale Belgique', '/speciale-belgique-10/02/2020/', { date: '2020-02-17T19:52:22Z' }),
    article('Spéciale Belgique', '/speciale-belgique-11/02/2020/', { date: '2020-02-17T12:38:29Z' }),
    article('Spéciale Belgique', '/speciale-belgique-3/03/2012/', { date: '2012-03-14T10:00:00Z' }),
  ];
  const partages = titresPartages(articles);
  assert.equal(titreDistinct('Spéciale Belgique', '2020-02-17T19:52:22Z', partages), 'Spéciale Belgique, 17 février 2020 à 20 h 52');
  assert.equal(titreDistinct('Spéciale Belgique', '2020-02-17T12:38:29Z', partages), 'Spéciale Belgique, 17 février 2020 à 13 h 38');
  assert.equal(titreDistinct('Spéciale Belgique', '2012-03-14T10:00:00Z', partages), 'Spéciale Belgique, 14 mars 2012');
});
