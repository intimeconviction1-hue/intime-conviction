import test from 'node:test';
import assert from 'node:assert/strict';
import { dateDeReecriture } from '../src/lib/reecriture.mjs';
import { corpsAffiche } from '../src/lib/corps-article.mjs';

const base = { auteur: 'Rédaction d’Intime Conviction', date: new Date('2009-06-29'), dateMiseAJour: new Date('2026-12-27') };
const lien = '<a href="https://www.europe1.fr/a">x</a>';

test('une archive réécrite est datée et garde les liens directs de ses sources', () => {
  const reprise = dateDeReecriture(base);
  assert.equal(reprise.toISOString().slice(0, 10), '2026-12-27');
  assert.equal(corpsAffiche(lien, reprise ?? base.date), lien);
});
test('archives d’origine et corrections récentes : rien ne change', () => {
  assert.equal(dateDeReecriture({ ...base, dateMiseAJour: undefined }), null);
  assert.equal(dateDeReecriture({ ...base, auteur: 'Intime Conviction' }), null);
  assert.equal(dateDeReecriture({ ...base, date: new Date('2026-12-01') }), null);
  assert.match(corpsAffiche(lien, base.date), /web\.archive\.org\/web\/20090629/);
});
test('le contrôle de l’édition du jour lit la date d’origine d’une archive réécrite', async () => {
  const { datePublicationArticle } = await import('../scripts/controle-publication.mjs');
  const page = meta => `<article class="article"><p class="meta">${meta}</p></article>`;
  const t = (d, attr = '') => `<time${attr} datetime="${d}T00:00:00.000Z">x</time>`;
  assert.equal(datePublicationArticle(page(t('2026-12-27') + t('2009-06-29', ' data-origine'))), '2009-06-29');
  assert.equal(datePublicationArticle(page(t('2026-12-27'))), '2026-12-27');
});
