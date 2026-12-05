const parentRubrique = {
  'cours-du-jour':'Actualité', 'la-cour-se-leve':'Actualité',
  'l-expose':'Dossiers', 'le-banc-des-jures':'Comprendre',
  'delibere':'Comprendre', 'le-greffe':'Culture',
};
export function sectionActive(entree, pathname, rubriqueActive) {
  if (rubriqueActive && parentRubrique[rubriqueActive] === entree.titre) return true;
  const routes = [entree.href, ...entree.liens.map(lien => lien.href)];
  return routes.some(href => {
    const chemin = href.split('#')[0];
    return chemin !== '/' && (pathname === chemin || (chemin.endsWith('/') && pathname.startsWith(chemin)));
  });
}
