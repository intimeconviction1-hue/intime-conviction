import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { VIDEOS } from '../src/lib/videos-culture.mjs';

test('la vidéothèque conserve une seule entrée par vidéo et une source', () => {
  assert.equal(VIDEOS[0].videoId, 'MonksDTGyB4');
  assert.equal(new Set(VIDEOS.map(v => v.videoId)).size, VIDEOS.length);
  for (const video of VIDEOS) {
    assert.match(video.videoId, /^[A-Za-z0-9_-]{11}$/);
    assert.ok(video.titre && video.presentation && video.source);
  }
});

test('la vidéo vedette est accessible depuis Culture et chargée à la demande', () => {
  const page = readFileSync(new URL('../src/pages/culture/videos.astro', import.meta.url), 'utf8');
  const vedette = readFileSync(new URL('../src/components/CultureVedette.astro', import.meta.url), 'utf8');
  const rubrique = readFileSync(new URL('../src/pages/rubrique/[rubrique]/[...page].astro', import.meta.url), 'utf8');
  assert.match(rubrique, /<CultureVedette \/>/);
  assert.match(vedette, /\/culture\/videos\/#video-MonksDTGyB4/);
  assert.match(vedette, /data-lancer-video=/);
  assert.match(page, /createElement\('iframe'\)/);
  assert.match(page, /CollectionPage/);
});
