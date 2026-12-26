// Texte de publication : l'accroche signée par la rédaction avec l'article.
// Les liens de suivi permettent d'identifier les visites provenant de X.
const SITE = 'https://www.intimeconviction.fr';

export function composeXPost(article) {
  if (!article?.title || !article?.url) throw new Error('Titre ou adresse de l’article absent.');
  const original = new URL(article.url);
  if (original.origin !== SITE) throw new Error('Adresse hors du domaine Intime Conviction.');
  const url = new URL(original);
  url.searchParams.set('utm_source', 'x');
  url.searchParams.set('utm_medium', 'social');
  url.searchParams.set('utm_campaign', 'articles_redaction');
  // Seule l'accroche validée avec l'article est diffusée : jamais de texte fabriqué à l'envoi.
  const accroche = String(article.accroche || '').trim();
  if (!accroche) throw new Error('Accroche validée absente.');
  const publication = (article.isUpdate ? 'Mise à jour · ' : '') + accroche + '\n\n' + url.href;
  // X ramène les URL à 23 caractères environ, quelle que soit leur longueur réelle.
  const longueurX = publication.replace(/https?:\/\/[^\s]+/g, 'x'.repeat(23)).length;
  if (longueurX > 280) throw new Error('Texte trop long pour X : ' + longueurX);
  return publication;
}
