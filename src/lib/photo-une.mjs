// Réserver la Une aux photographies documentaires déjà locales et attribuées.
// Les illustrations historiques restent dans le fonds ; jamais dans la Une.
export function estPhotoUneDocumentaire(photo) {
  const src = photo?.image?.src;
  if (typeof src !== 'string' || !src.startsWith('/') || src.startsWith('//')) return false;
  if (!photo.auteur || !photo.source || !photo.licence || !photo.lienLicence || !photo.lieu || photo.croquis) return false;
  return !/g[ée]n[ée]r[ée]|visuel cr[ée][ée]|croquis|dessin|tableau historique|page de titre|num[ée]risation|illustration graphique/iu.test([photo.lieu,photo.auteur,photo.licence].join(' '));
}

export function choisirPhotoUne(candidats, imagesDejaVues = new Set()) {
  return candidats.find(photo => estPhotoUneDocumentaire(photo) && !imagesDejaVues.has(photo.image.src)) ?? null;
}
