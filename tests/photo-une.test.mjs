import test from 'node:test';
import assert from 'node:assert/strict';
import { choisirPhotoUne, estPhotoUneDocumentaire } from '../src/lib/photo-une.mjs';
const photo = (src, extra = {}) => ({image:{src}, lieu:'Palais de justice, photographie d’archives', auteur:'Photographe', source:'https://example.com/photo', licence:'CC BY-SA 4.0', lienLicence:'https://creativecommons.org/licenses/by-sa/4.0/', ...extra});
test('retient la photographie locale attribuée plutôt que le croquis généré', () => {
  const croquis = photo('/croquis.webp',{croquis:true});
  const vraie = photo('/palais.webp');
  assert.equal(choisirPhotoUne([croquis,vraie]), vraie);
});
test('refuse une illustration générée même si elle n’est pas marquée croquis', () => {
  assert.equal(estPhotoUneDocumentaire(photo('/a.webp',{auteur:'Illustration générée pour Intime Conviction'})),false);
});
test('refuse la photo externe et le visuel sans crédit', () => {
  assert.equal(estPhotoUneDocumentaire(photo('https://example.com/photo.webp')),false);
  assert.equal(estPhotoUneDocumentaire(photo('/a.webp',{auteur:''})),false);
});
test('écarte les doublons et les reproductions de documents', () => {
  const a = photo('/a.webp'), b = photo('/b.webp'), code = photo('/code.webp',{lieu:'Page de titre du Code pénal de 1810'});
  assert.equal(choisirPhotoUne([a,code,b],new Set(['/a.webp'])),b);
  assert.equal(choisirPhotoUne([a,code],new Set(['/a.webp'])),null);
});
