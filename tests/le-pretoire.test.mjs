import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { anomalies } from '../scripts/controle-publication.mjs';

// Le jeu vient du dépôt privé le-pretoire. Il est servi tel quel sous /le-pretoire/.
const RACINE = 'public/le-pretoire';
const fichiers = readdirSync(RACINE, { recursive: true }).map(f => join(RACINE, f)).filter(f => statSync(f).isFile());
const page = readFileSync(join(RACINE, 'index.html'), 'utf8');

// Tant que la procédure n'a pas été relue par un juriste, le jeu reste joignable
// par son adresse, mais ni indexé ni annoncé. Retirer ce test le jour de l'annonce.
test('Le Prétoire : page hors de l’index de recherche', () => {
  assert.match(page, /<meta name="robots" content="noindex">/);
});

// Les voix d'essai sont issues d'une base réservée à la recherche.
test('Le Prétoire : aucun enregistrement de voix publié', () => {
  assert.deepEqual(fichiers.filter(f => /\.(?:mp3|wav|ogg|m4a|onnx)$/i.test(f)), []);
});

test('Le Prétoire : tous les fichiers appelés existent, sans adresse absolue', () => {
  const appels = [...page.matchAll(/(?:src|href)="([^"]+)"/g)].map(m => [RACINE, m[1]]);
  for (const f of fichiers.filter(f => /\.(?:mjs|css)$/.test(f))) {
    const texte = readFileSync(f, 'utf8');
    for (const m of texte.matchAll(/(?:from\s*|import\(\s*|import\s*)["'](\.{0,2}\/[^"']+)["']/g)) appels.push([dirname(f), m[1]]);
    if (f.endsWith('.css')) for (const m of texte.matchAll(/url\(["']?([^"')]+)["']?\)/g)) appels.push([dirname(f), m[1]]);
  }
  const locaux = appels.filter(([, cible]) => !cible.startsWith('data:'));
  assert.ok(locaux.length > 10);
  for (const [base, cible] of locaux) {
    assert.doesNotMatch(cible, /^(?:\/|https?:)/, cible);
    assert.ok(existsSync(resolve(base, cible)), cible);
  }
});

test('Le Prétoire : texte public conforme', () => {
  assert.deepEqual(anomalies(page), []);
});
