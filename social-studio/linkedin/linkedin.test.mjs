import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, rmSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { composerLinkedin, imagePartage } from './linkedin-copy.mjs';
import { choisirPage } from './buffer-linkedin.mjs';
import { articleKey } from '../x/x-publication-state.mjs';
import { dansLesHoraires } from '../x/x-horaires.mjs';

const page = { id: 'p', name: 'intime-conviction', displayName: 'Intime Conviction', service: 'linkedin', type: 'page', isDisconnected: false, isLocked: false };
const url = 'https://www.intimeconviction.fr/essai/12/2026/';

test('le texte validé part tel quel, le lien en aperçu', () => {
  const r = composerLinkedin({ url, title: 'Titre', excerpt: 'Chapeau', message: 'Un.\n\nDeux.' }, 'https://www.intimeconviction.fr/a.webp');
  assert.equal(r.text, 'Un.\n\nDeux.');
  const l = r.metadata.linkedin.linkAttachment;
  assert.match(l.url, /utm_source=linkedin/); assert.equal(l.title, 'Titre'); assert.equal(l.thumbnail.url, 'https://www.intimeconviction.fr/a.webp');
  assert.throws(() => composerLinkedin({ url, title: 'T', message: ' ' }), /absent/);
  assert.throws(() => composerLinkedin({ url: 'https://autre.fr/', title: 'T', message: 'x' }), /domaine/);
  assert.throws(() => composerLinkedin({ url, title: 'T', message: 'x'.repeat(901) }), /trop long/);
});
test('photo de partage', () => {
  assert.equal(imagePartage('<meta property="og:image" content="https://a.fr/i.jpg?a=1&amp;b=2">'), 'https://a.fr/i.jpg?a=1&b=2');
  assert.equal(imagePartage('<meta content="https://a.fr/i.jpg" property="og:image"/>'), 'https://a.fr/i.jpg');
  assert.equal(imagePartage('<html></html>'), null);
});
test('seule la page Intime Conviction est acceptée', () => {
  assert.equal(choisirPage([page], 'p').id, 'p');
  for (const m of [{ type: 'profile' }, { displayName: 'David Castel' }, { isDisconnected: true }, { isLocked: true }, { id: 'q' }])
    assert.throws(() => choisirPage([{ ...page, ...m }], 'p'));
});
test('chaîne complète : case, page en ligne, échec, envoi unique dans les horaires', () => {
  const dir = mkdtempSync(join(tmpdir(), 'ic-li-'));
  try {
    const root = join(dir, 'articles'), statePath = join(dir, 'state.json'), calls = join(dir, 'calls'), mock = join(dir, 'mock.mjs');
    mkdirSync(root);
    const ecrire = plus => writeFileSync(join(root, 'essai.json'), JSON.stringify({ auteur: 'Rédaction d’Intime Conviction', titre: 'Titre', extrait: 'Chapeau', chemin: '/essai/12/2026/', date: new Date(Date.now() - 86400000).toISOString(), html: '<p>Texte</p>', accrocheX: 'Une accroche pour X.', ...plus }));
    writeFileSync(mock, `import fs from 'node:fs';
      const page = ${JSON.stringify(page)};
      globalThis.fetch = async (url, o) => {
        if (String(url) !== 'https://api.buffer.com') return process.env.MODE === 'absente' ? new Response('', { status: 404 }) : new Response('<html><meta property="og:image" content="https://www.intimeconviction.fr/i.webp"></html>');
        const b = JSON.parse(o.body);
        if (b.query.includes('organizations')) return Response.json({ data: { account: { organizations: [{ id: 'o' }] } } });
        if (b.query.includes('channels(')) return Response.json({ data: { channels: [process.env.MODE === 'profil' ? { ...page, type: 'profile' } : page] } });
        fs.appendFileSync(process.env.CALLS, o.body + '\\n');
        return process.env.MODE === 'panne' ? new Response('', { status: 503 }) : Response.json({ data: { createPost: { post: { id: 'ok' } } } });
      };`);
    const run = MODE => spawnSync(process.execPath, ['--import', mock, new URL('./diffuser-linkedin.mjs', import.meta.url).pathname], { encoding: 'utf8', env: { ...process.env, IC_ARTICLES: root, LINKEDIN_STATE: statePath, LINKEDIN_CHANNEL_ID: 'p', BUFFER_API_KEY: 'essai', CALLS: calls, MODE } }).status;
    const vu = () => JSON.parse(readFileSync(statePath)).seen[articleKey(url)];
    const vide = () => writeFileSync(statePath, JSON.stringify({ version: 2, seen: {} }));
    // Premier passage : l'existant est écarté, même avec un message.
    ecrire({ messageLinkedin: 'Un message.' });
    assert.equal(run('ok'), 0); assert.equal(vu().baseline, true); assert.ok(!existsSync(calls));
    // Case LinkedIn vide : rien, même avec une accroche X validée.
    vide(); ecrire({}); assert.equal(run('ok'), 0); assert.ok(!existsSync(calls));
    ecrire({ messageLinkedin: 'Un message.' });
    assert.equal(run('absente'), 0); assert.equal(run('profil'), 1); assert.ok(!existsSync(calls));
    assert.equal(run('panne'), 1); assert.equal(vu(), undefined);
    assert.equal(run('ok'), 0); assert.equal(vu().bufferPostId, 'ok');
    ecrire({ messageLinkedin: 'Un message retouché.', html: '<p>Modifié</p>' }); assert.equal(run('ok'), 0);
    const envois = readFileSync(calls, 'utf8').trim().split('\n').map(JSON.parse);
    assert.equal(envois.length, 2); // une panne, un succès, aucun renvoi
    const i = envois[1].variables.input;
    assert.equal(i.text, 'Un message.'); assert.equal(i.channelId, 'p'); assert.ok(dansLesHoraires(Date.parse(i.dueAt)));
    assert.equal(i.metadata.linkedin.linkAttachment.thumbnail.url, 'https://www.intimeconviction.fr/i.webp');
  } finally { rmSync(dir, { recursive: true, force: true }); }
});
