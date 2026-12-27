// Articles validés pour LinkedIn → Buffer → page Intime Conviction.
// Indépendant de X : son message, sa case, sa liste anti-doublons, ses créneaux.
import fs from 'node:fs';
import path from 'node:path';
import { articleKey, contentFingerprint, publicationCandidates, markQueued } from '../x/x-publication-state.mjs';
import { prochainCreneau } from '../x/x-horaires.mjs';
import { composerLinkedin, imagePartage } from './linkedin-copy.mjs';
import { buffer, canauxLinkedin, choisirPage } from './buffer-linkedin.mjs';

const root = process.env.IC_ARTICLES || 'articles-prives/articles';
const statePath = process.env.LINKEDIN_STATE || '.linkedin-publications.json';
const channelId = process.env.LINKEDIN_CHANNEL_ID;
const key = process.env.BUFFER_API_KEY;
const dryRun = process.env.LINKEDIN_DRY_RUN === 'true';
const maxPerRun = Number(process.env.LINKEDIN_MAX_PER_RUN || 5);
const site = 'https://www.intimeconviction.fr';
const enregistrer = state => fs.writeFileSync(statePath, JSON.stringify(state, null, 2) + '\n');

function collect(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap(item => {
    const file = path.join(dir, item.name);
    if (item.isDirectory()) return collect(file);
    if (!item.isFile() || !item.name.endsWith('.json')) return [];
    let a;
    try { a = JSON.parse(fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, '')); }
    catch (error) { throw new Error('Article illisible ' + file + ' : ' + error.message); }
    if (!/^Rédaction d.Intime Conviction/i.test(a.auteur || '')) return [];
    if (!a.titre || !a.date || !/^\/[^?#]+\/$/.test(a.chemin || '')) return [];
    const time = Date.parse(a.date);
    if (!Number.isFinite(time) || time > Date.now() + 300000) return [];
    const article = { url: new URL(a.chemin, site).href, title: a.titre.trim(), excerpt: (a.extrait || '').trim(),
      message: (a.messageLinkedin || '').trim(), time, updatedTime: Date.parse(a.dateMiseAJour), html: a.html };
    article.fingerprint = contentFingerprint(article);
    return [article];
  });
}

// Renvoie le code de la page si elle est en ligne et indexable, sinon null.
async function pagePublique(url) {
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(18000), headers: { 'User-Agent': 'IntimeConviction-LinkedIn-Publisher/1.0' } });
    if (!res.ok) return null;
    const html = await res.text();
    return /<html[\s>]/i.test(html) && !/<meta[^>]+name=["']robots["'][^>]+noindex/i.test(html) ? html : null;
  } catch { return null; }
}

async function programmer(contenu, dueAt) {
  const data = await buffer(key, `mutation CreatePost($input: CreatePostInput!) {
    createPost(input: $input) {
      ... on PostActionSuccess { post { id text dueAt } }
      ... on MutationError { message }
    }
  }`, { input: { ...contenu, channelId, schedulingType: 'automatic', mode: 'customScheduled', dueAt } });
  const r = data?.createPost;
  if (!r?.post?.id) throw new Error('Buffer : ' + (r?.message || 'création non confirmée'));
  return r.post;
}

const articles = collect(root).sort((a, b) => a.time - b.time || a.url.localeCompare(b.url));
if (!fs.existsSync(statePath)) {
  enregistrer({ version: 2, initializedAt: new Date().toISOString(),
    seen: Object.fromEntries(articles.map(a => [articleKey(a.url), { baseline: true, fingerprint: a.fingerprint }])) });
  console.log('Initialisation : ' + articles.length + ' articles existants exclus de LinkedIn.');
} else {
  const state = JSON.parse(fs.readFileSync(statePath, 'utf8'));
  if (state.version !== 2 || !state.seen || typeof state.seen !== 'object') throw new Error('Liste LinkedIn invalide : arrêt par sécurité.');
  const candidats = publicationCandidates(articles, state).filter(a => a.message);
  if (candidats.length && !dryRun) choisirPage(await canauxLinkedin(key), channelId);
  let count = 0;
  for (const a of candidats.slice(0, maxPerRun)) {
    const html = await pagePublique(a.url);
    if (!html) { console.log('Page non accessible, report : ' + a.url); continue; }
    try {
      const contenu = composerLinkedin(a, imagePartage(html));
      const dueAt = prochainCreneau(Date.now(), state.dernierCreneau);
      if (dryRun) {
        state.dernierCreneau = dueAt;
        console.log('Simulation : ' + a.url + ' ; prévu ' + dueAt + '\n' + JSON.stringify(contenu, null, 2));
        continue;
      }
      const post = await programmer(contenu, dueAt);
      markQueued(state, a, post.id);
      state.dernierCreneau = dueAt;
      enregistrer(state);
      count++;
      console.log('Programmé : ' + a.url + ' ; Buffer post ' + post.id + ' ; prévu ' + dueAt);
    } catch (error) {
      console.error('Échec LinkedIn pour ' + a.url + ' : ' + error.message);
      process.exitCode = 1;
      break;
    }
  }
  console.log('Bilan LinkedIn : ' + count + ' message(s) programmé(s), ' + candidats.length + ' validé(s) en attente au départ.');
}
