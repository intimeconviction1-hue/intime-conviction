// Une entrée par ligne, '/ancienne/': '/cible/', : publier.yml relit ce fichier
// avec une expression régulière pour écarter ces adresses des éditions.
//
// Huit articles de 2008, 2009 et 2019 avaient été publiés deux fois, sous deux
// adresses (la seconde suffixée « -2 ») au texte identique à quelques
// caractères près. Mesuré le 16 décembre 2026 : similarité de 0,987 à 1,000,
// contre 0,36 au plus entre deux chroniques distinctes du même titre. On garde
// la copie quand elle corrige une faute visible de l'original (titre en
// minuscule, résumé amputé de sa première lettre, accord fautif, reste de
// mise en page « publicité » ou « Plus »), sinon la première parue.
export const REDIRECTIONS_EDITORIALES = Object.freeze({
  '/poitiers-jaylann-enfant-deces-assises-decembre-2026/12/2026/': '/poitiers-jaylann-verdict-decembre-2026/12/2026/',
  '/agen-aiguillon-bebe-deces-assises-decembre-2026/12/2026/': '/agen-verdict-acquittement-decembre-2026/12/2026/',
  '/dordogne-dimitri-camey-ouverture-assises/11/2026/': '/dimitri-camey-perigueux-photo-radar-preuves/11/2026/',
  '/narbonne-la-double-comptabilite-a-la-barre-du-proces-de-la-maison-rieux-2/12/2009/': '/narbonne-la-double-comptabilite-a-la-barre-du-proces-de-la-maison-rieux/12/2009/',
  '/la-justice-en-quelques-principes/02/2008/': '/la-justice-en-quelques-principes-2/06/2008/',
  '/le-proces-du-chef-religieux-maintenu-a-huis-clos-mais-en-dernier-role/08/2009/': '/le-proces-du-chef-religieux-maintenu-a-huis-clos-mais-en-dernier-role-2/08/2009/',
  '/perou-la-justice-examine-en-appel-une-condamnation-de-fujimori-a-25-ans/11/2009/': '/perou-la-justice-examine-en-appel-une-condamnation-de-fujimori-a-25-ans-2/11/2009/',
  '/abbeville-audience-tendue-au-tribunal/10/2009/': '/abbeville-audience-tendue-au-tribunal-2/11/2009/',
  '/deux-temoins-aux-assises-2/06/2009/': '/deux-temoins-aux-assises/05/2009/',
  '/cour-dassises-sans-jures-une-bonne-ou-une-mauvaise-reforme-2/06/2019/': '/cour-dassises-sans-jures-une-bonne-ou-une-mauvaise-reforme/05/2019/',
  '/un-malien-en-france-depuis-30-ans-menace-dune-double-peine-2/06/2009/': '/un-malien-en-france-depuis-30-ans-menace-dune-double-peine/06/2009/',
});

// Les liens et le sitemap gardent le chemin WordPress. Astro attend le slug
// décodé pour écrire le dossier que GitHub Pages cherchera sur le disque.
export function routesArticles(articles) {
  const routes = new Map();
  const redirections = new Map();

  for (const article of articles) {
    const { chemin } = article.data;
    const [, slugEncode, mois, annee] = chemin.split('/');
    const slug = decodeURIComponent(slugEncode);
    if (!slug || /[/%\\?#]/u.test(slug) || slug === '.' || slug === '..') {
      throw new Error(`Slug d’article incompatible avec la publication : ${chemin}`);
    }

    const cheminGenere = `/${slug.normalize()}/${mois}/${annee}/`;
    if (routes.has(cheminGenere)) {
      throw new Error(`Collision d’adresses d’articles : ${routes.get(cheminGenere).article.data.chemin} et ${chemin}`);
    }
    routes.set(cheminGenere, { params: { slug, mois, annee }, article });

    // Les anciens dossiers au slug littéral ont été accessibles en encodant
    // les signes % une seconde fois. Garder ces entrées comme redirections.
    if (slugEncode !== slug && slugEncode.includes('%')) {
      redirections.set(chemin, { params: { slug: slugEncode, mois, annee }, redirection: chemin });
    }
  }

  for (const [ancien, cible] of Object.entries(REDIRECTIONS_EDITORIALES)) {
    if (!articles.some(a => a.data.chemin === cible)) continue;
    const [,slug,mois,annee] = ancien.split('/');
    if (!routes.has(ancien)) redirections.set(ancien, {params:{slug,mois,annee},redirection:cible});
  }
  return [...routes.values(), ...redirections.values()];
}
