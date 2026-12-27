// Message LinkedIn : le texte validé avec l'article, tel quel. Le lien part en aperçu joint, pas dans le texte.
const SITE = 'https://www.intimeconviction.fr';
export const MAX = 900;

export function adresseSuivie(adresse) {
  const url = new URL(adresse);
  if (url.origin !== SITE) throw new Error('Adresse hors du domaine Intime Conviction.');
  url.searchParams.set('utm_source', 'linkedin');
  url.searchParams.set('utm_medium', 'social');
  url.searchParams.set('utm_campaign', 'articles_redaction');
  return url.href;
}

export function composerLinkedin(article, image) {
  if (!article?.title || !article?.url) throw new Error('Titre ou adresse de l’article absent.');
  const text = String(article.message || '').trim();
  if (!text) throw new Error('Message LinkedIn validé absent.');
  if (text.length > MAX) throw new Error('Texte trop long pour LinkedIn : ' + text.length);
  return { text, metadata: { linkedin: { linkAttachment: {
    url: adresseSuivie(article.url), title: article.title,
    ...(article.excerpt ? { description: article.excerpt } : {}),
    ...(image ? { thumbnail: { url: image } } : {}),
  } } } };
}

// Photo de l'article, lue sur sa page publique.
export function imagePartage(html) {
  for (const [balise] of String(html).matchAll(/<meta\b[^>]*>/gi)) {
    if (!/property=["']og:image["']/i.test(balise)) continue;
    const contenu = balise.match(/content=(?:"([^"]*)"|'([^']*)')/i);
    try {
      const url = new URL((contenu?.[1] ?? contenu?.[2] ?? '').replace(/&amp;/g, '&'));
      if (url.protocol === 'https:') return url.href;
    } catch { /* balise inutilisable */ }
  }
  return null;
}
