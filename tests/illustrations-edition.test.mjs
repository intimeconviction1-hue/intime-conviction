import test from 'node:test';
import assert from 'node:assert/strict';
import { doublonsEdition, datePublicationArticle } from '../scripts/controle-publication.mjs';

const jour = '2026-12-01';
const article = (chemin, image, empreinte, date = jour) => ({ chemin, image, empreinte, date });

test('refuse la même illustration entre deux articles de la dernière édition', () => {
  const r = doublonsEdition([article('/douai/', '/croquis.webp'), article('/isere/', '/croquis.webp')], jour);
  assert.equal(r.doublons.length, 1);
  assert.equal(r.doublons[0].premier, '/douai/');
  assert.equal(r.doublons[0].second, '/isere/');
});

test('refuse deux fichiers identiques renommés', () => {
  const r = doublonsEdition([article('/a/', '/a.webp', 'identique'), article('/b/', '/b.webp', 'identique')], jour);
  assert.equal(r.doublons.length, 1);
});

test('accepte cinq images distinctes sans altérer les archives historiques', () => {
  const articles = [1,2,3,4,5].map(i => article('/a'+i+'/', '/photo'+i+'.webp', String(i)));
  articles.push(article('/archives1/', '/ancienne.webp', 'x','2026-11-30'), article('/archives2/', '/ancienne.webp','x','2026-11-30'));
  articles.push(article('/future/', '/photo1.webp', '1','2026-12-02'));
  assert.deepEqual(doublonsEdition(articles, jour), {date: jour, doublons: []});
});

test('contrôle la dernière édition même un jour sans nouvelle publication', () => {
  const r = doublonsEdition([article('/a/', '/meme.webp', 'x','2026-11-30'), article('/b/', '/meme.webp','x','2026-11-30')],jour);
  assert.equal(r.date, '2026-11-30');
  assert.equal(r.doublons.length, 1);
});


test('la date d’édition en manchette ne transforme pas les archives en publications du jour', () => {
  const html = '<header><time datetime="2026-12-01T10:00:00Z">Aujourd’hui</time></header><article class="article"><p class="meta"><time datetime="2009-07-12T12:00:00Z">12 juillet 2009</time></p></article>';
  assert.equal(datePublicationArticle(html), '2009-07-12');
  assert.equal(datePublicationArticle('<header><time datetime="2026-12-01T10:00:00Z"></time></header>'), null);
});
