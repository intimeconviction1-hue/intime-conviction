import test from 'node:test';
import assert from 'node:assert/strict';
import { FLUX_PRESSE, ETAT_COLLECTE, fusionnerAlertes, rapprocherPistes, articlesCouvrants } from '../src/lib/veille-presse.mjs';

const art = (titre, source, lien, date = '2026-12-16T08:00:00.000Z') => ({ titre, source, lien, date, rubrique: 'cours-du-jour', requete: '"cour d\'assises"' });

test('les flux interrogent Google Actualités en français, pour la France', () => {
  for (const f of FLUX_PRESSE) {
    const u = new URL(f.url);
    assert.equal(u.hostname, 'news.google.com');
    assert.equal(u.searchParams.get('hl'), 'fr');
    assert.equal(u.searchParams.get('gl'), 'FR');
    assert.equal(u.searchParams.get('q'), f.requete);
  }
  assert.ok(FLUX_PRESSE.some((f) => f.requete === '"cour d\'assises"'));
});

test('dédoublonne par lien et par couple média + titre', () => {
  const existants = [{ titre: 'Jean Dupont jugé à Toulon', source: 'Var-Matin', lien: 'https://news.google.com/rss/articles/A', dateAlerte: '2026-12-15' }];
  const { ajouts, articles } = fusionnerAlertes(existants, [
    art('Jean Dupont jugé à Toulon', 'Var-Matin', 'https://news.google.com/rss/articles/B'),
    art('Autre titre', 'Le Monde', 'https://news.google.com/rss/articles/A'),
    art('Un nouveau procès à Rennes', 'Ouest-France', 'https://news.google.com/rss/articles/C'),
    art('Un nouveau procès à Rennes', 'Ouest-France', 'https://news.google.com/rss/articles/D'),
  ]);
  assert.equal(ajouts.length, 1);
  assert.equal(ajouts[0].etat, ETAT_COLLECTE);
  assert.equal(ajouts[0].dateAlerte, '2026-12-16');
  assert.equal(articles.length, 2);
  const autre = fusionnerAlertes([], [art('Un nouveau procès à Rennes', 'Ouest-France', 'https://news.google.com/rss/articles/C')], [{ titre: 'Un nouveau procès à Rennes', source: 'Ouest-France', lien: 'https://news.google.com/rss/articles/Z' }]);
  assert.equal(autre.ajouts.length, 0);
  assert.equal(autre.articles.length, 0);
});

test('rapproche deux titres de la même affaire sans toucher aux alias', () => {
  const g = (id, titre, rapprochement = 'titre exact') => ({ id, titre, rapprochement, references: [{ titre, source: id, lien: 'https://x/' + id, date: '2026-12-16T08:00:00Z' }] });
  const out = rapprocherPistes([
    g('a', 'Procès de Jean Dupontel à Toulon : la défense plaide'),
    g('b', 'Jean Dupontel jugé à Toulon pour la mort de son voisin'),
    g('c', 'Assises de la Sarthe : un octogénaire jugé'),
    g('d', 'Émilie König', 'alias'),
  ]);
  assert.equal(out.length, 3);
  assert.equal(out[0].references.length, 2);
  assert.match(out[0].rapprochement, /à confirmer/);
});

test('une affaire est couverte seulement par un sujet explicite de la rédaction', () => {
  const fonds = [
    { titre: 'A', chemin: '/a/12/2026/', date: '2026-12-10', auteur: 'Rédaction d’Intime Conviction', sujetsPresse: ['Dupontel'] },
    { titre: 'B', chemin: '/b/12/2026/', date: '2026-12-10', auteur: 'Rédaction d’Intime Conviction', sujetsPresse: ['procès'] },
    { titre: 'C', chemin: '/c/12/2026/', date: '2026-12-10', auteur: 'Intime Conviction', sujetsPresse: ['Dupontel'] },
  ];
  assert.deepEqual(articlesCouvrants(['Jean Dupontel jugé à Toulon'], fonds).map((a) => a.chemin), ['/a/12/2026/']);
});
