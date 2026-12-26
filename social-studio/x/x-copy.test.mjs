import test from 'node:test';
import assert from 'node:assert/strict';
import { composeXPost } from './x-copy.mjs';
const url = 'https://www.intimeconviction.fr/test/11/2026/';
const accroche = 'Deux versions, une seule vérité. Aux jurés de la trouver. #CourAssises';

test('Diffuse l’accroche validée et un lien mesurable, sans recopier le titre', () => {
  const texte = composeXPost({ title: 'Titre de l’article', excerpt: 'Chapeau.', accroche, url });
  assert.ok(texte.startsWith(accroche + '\n\nhttps://'));
  assert.ok(!texte.includes('Titre de l’article'));
  for (const x of [/utm_source=x/, /utm_medium=social/, /utm_campaign=articles_redaction/]) assert.match(texte, x);
});
test('Refuse un article sans accroche, une adresse externe et un texte trop long', () => {
  assert.throws(() => composeXPost({ title: 'Titre', url }), /Accroche validée absente/);
  assert.throws(() => composeXPost({ title: 'Faux', accroche, url: 'https://example.com/article' }), /hors du domaine/);
  assert.throws(() => composeXPost({ title: 'Titre', accroche: 'x'.repeat(300), url }), /trop long/);
});
test('Identifie une mise à jour', () => {
  assert.match(composeXPost({ title: 'Titre', accroche, url, isUpdate: true }), /^Mise à jour · Deux versions/);
});
test('Une accroche de longueur maximale tient dans un message X', () => {
  assert.ok(composeXPost({ title: 'Titre', accroche: 'x'.repeat(200), url, isUpdate: true }));
});
