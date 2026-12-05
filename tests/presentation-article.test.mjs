import test from 'node:test';
import assert from 'node:assert/strict';
import { chapeauArticle, signalerSources } from '../src/lib/presentation-article.mjs';

test('chapeau réel, sans duplication du titre ni archive en vérification', () => {
  assert.equal(chapeauArticle({titre:'Titre',extrait:'  Résumé réel  '}), 'Résumé réel');
  assert.equal(chapeauArticle({titre:'Titre',extrait:'Titre'}), '');
  assert.equal(chapeauArticle({extrait:'Résumé',verificationEnCours:true}), '');
  assert.equal(chapeauArticle({}), '');
});
test('sources identifiées sans changer leurs liens ni créer une source fictive', () => {
  const html='<h2>Sources</h2><ul><li><a href="https://example.org/">Document</a></li></ul>';
  const resultat=signalerSources(html);
  assert.equal(resultat,html.replace('<h2>','<h2 data-section="sources">'));
  assert.equal(signalerSources(resultat),resultat);
  assert.equal(signalerSources('<p>Sans source.</p>'),'<p>Sans source.</p>');
});
