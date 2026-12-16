// Le lieu d’une illustration générée reprend souvent la mention de son auteur
// (« Code de procédure pénale · Illustration générée pour Intime Conviction »)
// et la légende l’écrivait juste après : mesuré le 16 décembre 2026, 2 473
// pages d’articles affichaient « Illustration générée pour Intime Conviction ·
// Illustration générée pour Intime Conviction ». La légende ne garde du lieu que
// ce que l’auteur et la licence ne disent pas déjà. Le texte alternatif de
// l’image, lui, reste le lieu complet.

const segments = texte => String(texte ?? '').split(/\s*·\s*/).map(s => s.trim()).filter(Boolean);
const cle = segment => segment.replace(/\.$/, '').toLocaleLowerCase('fr');

export function lieuSansRedite(lieu, ...mentions) {
  const deja = new Set(mentions.flatMap(segments).map(cle));
  return segments(lieu).filter(segment => {
    const k = cle(segment);
    if (deja.has(k)) return false;
    deja.add(k);
    return true;
  }).join(' · ');
}

// Crédit en texte seul, pour un attribut title ou une petite ligne de légende.
export function creditPhoto({ lieu, auteur, licence } = {}) {
  return lieuSansRedite([lieu, auteur, licence].filter(Boolean).join(' · '));
}
