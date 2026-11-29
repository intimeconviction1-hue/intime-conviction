import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const preparation = readFileSync(fileURLToPath(new URL('../scripts/preparer-illustrations.mjs', import.meta.url)), 'utf8');

test('la photothèque accepte une année historique explicite et conserve 2026 par défaut', () => {
  assert.match(preparation, /attribution\.annee === undefined \? '2026' : String\(attribution\.annee\)/);
  assert.match(preparation, /const cheminArticle = join\(contenu, annee, slug \+ '\.json'\)/);
  assert.match(preparation, /Attribution à un article inexistant/);
  assert.doesNotMatch(preparation, /const cheminArticle = join\(contenu, '2026', slug/);
});

test('la publication n’importe que les images validées dans le catalogue privé', () => {
  assert.match(preparation, /inventaire\.images\.filter\(x => x\.statut === 'unique'\)/);
  assert.match(preparation, /const details = index\.get\(fichier\)/);
  assert.match(preparation, /copyFile\(join\(dossier, 'images', fichier\)/);
});
