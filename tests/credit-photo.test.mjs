import { test } from 'node:test';
import assert from 'node:assert/strict';
import { creditPhoto, lieuSansRedite } from '../src/lib/credit-photo.mjs';

const genere = 'Illustration générée pour Intime Conviction';

test('le lieu ne répète pas la mention de l’auteur qui le suit', () => {
  assert.equal(lieuSansRedite(`Code de procédure pénale · ${genere}`, genere, 'Visuel créé pour Intime Conviction'), 'Code de procédure pénale');
});

test('un lieu qui ne dit que l’auteur disparaît de la légende', () => {
  assert.equal(lieuSansRedite(`${genere}.`, genere), '');
});

test('un lieu sans redite reste entier', () => {
  const lieu = 'Page de titre du Code pénal de 1810, édition de Bruxelles · Illustration d’archives';
  assert.equal(lieuSansRedite(lieu, 'Gambier', 'Numérisation Google via Wikimedia Commons'), lieu);
});

test('le crédit en texte seul garde chaque mention une fois, dans l’ordre', () => {
  assert.equal(
    creditPhoto({ lieu: `Code de procédure pénale · ${genere}`, auteur: genere, licence: 'Visuel créé pour Intime Conviction' }),
    `Code de procédure pénale · ${genere} · Visuel créé pour Intime Conviction`
  );
  assert.equal(creditPhoto({ lieu: 'Palais de justice d’Agen', auteur: 'MOSSOT', licence: 'CC BY-SA 4.0' }), 'Palais de justice d’Agen · MOSSOT · CC BY-SA 4.0');
});
