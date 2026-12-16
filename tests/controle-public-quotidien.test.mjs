import { test } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { spawn } from 'node:child_process';
import { mkdtempSync, writeFileSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const SCRIPT = new URL('../scripts/controle-public-quotidien.py', import.meta.url).pathname;
const CHEMIN = '/affaire-test-16-decembre-2026/12/2026/';
const PNG = Buffer.from('89504e470d0a1a0a', 'hex');

// Faux site public. `etat` décrit la panne à simuler ; `retard` fait répondre 404
// aux premières requêtes sur l'article, comme un cache qui sert encore l'ancienne version.
function site(etat = {}) {
  let vuesArticle = 0;
  const serveur = http.createServer((req, res) => {
    const base = `http://127.0.0.1:${serveur.address().port}`;
    const envoyer = (code, type, corps) => { res.writeHead(code, { 'Content-Type': type }); res.end(corps); };
    const maintenant = new Date().toISOString();
    if (req.url === '/sitemap-index.xml') {
      return envoyer(200, 'application/xml', `<?xml version="1.0"?><sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><sitemap><loc>${base}/sitemap-0.xml</loc></sitemap></sitemapindex>`);
    }
    if (req.url === '/sitemap-0.xml') {
      const loc = etat.horsSitemap ? `${base}/autre/` : `${base}${CHEMIN}`;
      return envoyer(200, 'application/xml', `<?xml version="1.0"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>${loc}</loc></url></urlset>`);
    }
    if (req.url === '/news-sitemap.xml') {
      const entree = etat.horsNews ? '' : `<url><loc>${base}${CHEMIN}</loc><news:news><news:publication_date>${maintenant}</news:publication_date></news:news></url>`;
      return envoyer(200, 'application/xml', `<?xml version="1.0"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:news="http://www.google.com/schemas/sitemap-news/0.9">${entree}</urlset>`);
    }
    if (req.url === '/') {
      const lien = etat.horsAccueil ? '/autre/' : CHEMIN;
      return envoyer(200, 'text/html', `<html><body><a href="${lien}">Article</a></body></html>`);
    }
    if (req.url === CHEMIN) {
      vuesArticle += 1;
      if (etat.casse || vuesArticle <= (etat.retard ?? 0)) return envoyer(404, 'text/html', '<title>Introuvable</title>');
      const canonical = etat.canonicalFaux ? `${base}/autre-adresse/` : `${base}${CHEMIN}`;
      const image = etat.sansImage ? '' : '<meta property="og:image" content="/image.png">';
      return envoyer(200, 'text/html', `<html><head><title>Affaire test</title><link rel="canonical" href="${canonical}">${image}</head><body></body></html>`);
    }
    if (req.url === '/image.png') return envoyer(200, 'image/png', PNG);
    return envoyer(404, 'text/html', 'introuvable');
  });
  return new Promise((ok) => serveur.listen(0, '127.0.0.1', () => ok(serveur)));
}

async function controler(etat, options = []) {
  const serveur = await site(etat);
  const dossier = mkdtempSync(join(tmpdir(), 'controle-public-'));
  const manifest = join(dossier, 'manifest.json');
  const sortie = join(dossier, 'rapport.json');
  writeFileSync(manifest, JSON.stringify({ date: '2026-12-16', paths: [CHEMIN], priorityPaths: [CHEMIN], newsPaths: [CHEMIN] }));
  const args = [SCRIPT, '--base', `http://127.0.0.1:${serveur.address().port}`, '--manifest', manifest, '--sortie', sortie,
    '--attente-initiale', '0', '--intervalle', '0.2', '--delai-max', '1.5', ...options];
  const resultat = await new Promise((ok) => {
    const p = spawn('python3', args, { env: { ...process.env, GITHUB_STEP_SUMMARY: '' } });
    let journal = '';
    p.stdout.on('data', (d) => { journal += d; });
    p.stderr.on('data', (d) => { journal += d; });
    p.on('close', (code) => ok({ code, journal }));
  });
  serveur.close();
  return { ...resultat, rapport: JSON.parse(readFileSync(sortie, 'utf8')) };
}

test('une publication saine passe malgré un objectif quotidien non atteint (1/5)', async () => {
  const { code, journal, rapport } = await controler({});
  assert.equal(code, 0, journal);
  assert.match(journal, /::warning::Objectif rédactionnel quotidien non atteint : 1\/5/);
  assert.doesNotMatch(journal, /::error::/);
  assert.equal(rapport.articles[0].ok, true);
});

test('un article encore servi en 404 par le cache passe dès que la nouvelle version arrive', async () => {
  const { code, journal, rapport } = await controler({ retard: 2 });
  assert.equal(code, 0, journal);
  assert.equal(rapport.tentatives, 3);
  assert.match(journal, /HTTP 404/);
});

const pannes = [
  ['page en erreur', { casse: true }, /HTTP 404/],
  ['canonical faux', { canonicalFaux: true }, /canonical faux/],
  ['article absent du sitemap', { horsSitemap: true }, /absent du sitemap/],
  ["article absent de l'accueil", { horsAccueil: true }, /absent de l'accueil/],
  ['article absent du news sitemap', { horsNews: true }, /absent du news sitemap/],
  ['article sans image', { sansImage: true }, /image absente ou illisible/],
];

for (const [nom, etat, motif] of pannes) {
  test(`échec persistant : ${nom}`, async () => {
    const { code, journal, rapport } = await controler(etat);
    assert.equal(code, 1, journal);
    assert.match(journal, new RegExp('::error::.*' + motif.source));
    assert.ok(rapport.tentatives > 1, 'le contrôle doit avoir réessayé avant de conclure');
    assert.ok(rapport.defauts.length > 0);
  });
}
