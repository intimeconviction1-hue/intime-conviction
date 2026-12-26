import test from 'node:test';
import assert from 'node:assert/strict';
import { articleKey, contentFingerprint, publicationCandidates, markQueued } from './x-publication-state.mjs';
import { dansLesHoraires } from './x-horaires.mjs';
const now = Date.parse('2026-11-20T10:00:00Z');
const article = (changes = {}) => {
  const a = { url: 'https://www.intimeconviction.fr/caro/11/2026/', title: 'Caro : le verdict', excerpt: 'Douze ans, décision susceptible d’appel.', time: Date.parse('2026-11-19T17:00:00Z'), updatedTime: Date.parse('2026-11-20T08:00:00Z'), html: '<p>Le verdict vérifié.</p>', ...changes };
  a.fingerprint = contentFingerprint(a); return a;
};
const vide = () => ({ version: 2, initializedAt: new Date(now).toISOString(), seen: {} });

test('Un article transmis ne repart jamais, même modifié', () => {
  const a = article(), state = vide();
  assert.equal(publicationCandidates([a], state, now).length, 1);
  markQueued(state, a, 'confirmed', now);
  const modifie = article({ updatedTime: now + 2000, html: '<p>Un appel est désormais confirmé.</p>' });
  assert.equal(publicationCandidates([a, modifie], state, now + 3000).length, 0);
});

test('Une archive écartée ne part pas, même modifiée', () => {
  const a = article(), state = vide();
  state.seen[articleKey(a.url)] = { baseline: true };
  assert.equal(publicationCandidates([a], state, now).length, 0);
});

test('Ignore les articles de plus de quatorze jours', () => {
  assert.equal(publicationCandidates([article({ time: now - 15 * 86400000 })], vide(), now).length, 0);
});

test('Chaîne complète : attendre la page publique, conserver un échec, envoyer une fois dans les horaires, ignorer la modification', async () => {
  const { mkdtempSync, mkdirSync, writeFileSync, readFileSync, rmSync } = await import('node:fs');
  const { tmpdir } = await import('node:os');
  const { join } = await import('node:path');
  const { spawnSync } = await import('node:child_process');
  const dir = mkdtempSync(join(tmpdir(), 'ic-x-update-'));
  try {
    const root = join(dir, 'articles'); mkdirSync(root);
    const statePath = join(dir, 'state.json'), callsPath = join(dir, 'calls.jsonl');
    const update = new Date(Date.now() - 60000).toISOString();
    const publication = new Date(Date.now() - 86400000).toISOString();
    const url = 'https://www.intimeconviction.fr/caro/11/2026/';
    writeFileSync(join(root, 'caro.json'), JSON.stringify({ auteur: 'Rédaction d’Intime Conviction', titre: 'Caro : douze ans de réclusion', extrait: 'Une décision susceptible d’appel.', accrocheX: 'Caro, un geste de défense ? Les jurés ont tranché. #CourAssises', chemin: '/caro/11/2026/', date: publication, dateMiseAJour: update, html: '<p>Le verdict vérifié.</p>' }));
    writeFileSync(statePath, JSON.stringify({ version: 2, initializedAt: publication, seen: {} }));
    const mockPath = join(dir, 'mock.mjs');
    writeFileSync(mockPath, `import fs from 'node:fs';
      globalThis.fetch = async (url, options) => {
        if (String(url) === 'https://api.buffer.com') {
          fs.appendFileSync(process.env.CALLS, options.body + '\\n');
          return process.env.MODE === 'failure'
            ? new Response('Unavailable', { status: 503 })
            : Response.json({ data: { createPost: { post: { id: 'confirmed' } } } });
        }
        return process.env.MODE === 'absente' ? new Response('', { status: 404 }) : new Response('<html></html>');
      };`);
    const run = mode => spawnSync(process.execPath, ['--import', mockPath, new URL('./diffuser-x.mjs', import.meta.url).pathname], { encoding: 'utf8', env: { ...process.env, IC_ARTICLES: root, X_PUBLICATION_STATE: statePath, BUFFER_API_KEY: 'test-only', BUFFER_CHANNEL_ID: 'test-only', CALLS: callsPath, MODE: mode } });
    assert.equal(run('absente').status, 0);
    assert.equal(JSON.parse(readFileSync(statePath)).seen[articleKey(url)], undefined);
    assert.equal(run('failure').status, 1);
    assert.equal(JSON.parse(readFileSync(statePath)).seen[articleKey(url)], undefined);
    assert.equal(run('success').status, 0);
    const saved = JSON.parse(readFileSync(statePath)).seen[articleKey(url)];
    assert.equal(saved.bufferPostId, 'confirmed');
    const article = JSON.parse(readFileSync(join(root, 'caro.json')));
    writeFileSync(join(root, 'caro.json'), JSON.stringify({ ...article, html: '<p>Appel confirmé.</p>', dateMiseAJour: new Date().toISOString() }));
    assert.equal(run('success').status, 0);
    const calls = readFileSync(callsPath, 'utf8').trim().split('\n').map(JSON.parse);
    assert.equal(calls.length, 2); // Un échec, un succès, aucune republication.
    assert.match(calls[1].variables.input.text, /^Caro, un geste/);
    assert.ok(dansLesHoraires(Date.parse(calls[1].variables.input.dueAt)));
  } finally { rmSync(dir, { recursive: true, force: true }); }
});
