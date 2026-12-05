// N'utiliser que le résumé disponible dans le fonds, sans inventer de texte.
export function chapeauArticle(data) {
  if (data.verificationEnCours === true) return '';
  const extrait = String(data.extrait ?? '').trim();
  return extrait && extrait !== String(data.titre ?? '').trim() ? extrait : '';
}

// Repérer uniquement les titres de sources déjà présents ; conserver leurs liens.
export function signalerSources(html) {
  return html.replace(/<(h[2-6])\b([^>]*)>(\s*Sources\b[^<]*<\/\1>)/giu,
    (bloc, niveau, attributs, titre) => /\bdata-section\s*=/iu.test(attributs)
      ? bloc : `<${niveau}${attributs} data-section="sources">${titre}`);
}
