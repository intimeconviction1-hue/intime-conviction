// Titres de recherche distincts pour les articles qui partagent un titre.
// Des séries d'archives reprennent le même intitulé d'un article à l'autre
// (« Spéciale Belgique » onze fois, « Acteurs judiciaires » sept fois) :
// les moteurs de recherche ne peuvent pas les distinguer. Pour ces seuls
// articles, la date de publication complète le titre de recherche. Le titre
// affiché dans la page et les titres de partage ne changent pas.

const FORMAT_DATE = new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Europe/Paris' });
const FORMAT_HEURE = new Intl.DateTimeFormat('fr-FR', { hour: 'numeric', minute: '2-digit', hourCycle: 'h23', timeZone: 'Europe/Paris' });
// « 20 h 52 », selon l'usage typographique français.
const heureDe = (date) => { const p = Object.fromEntries(FORMAT_HEURE.formatToParts(date).map(x => [x.type, x.value])); return `${Number(p.hour)} h ${p.minute}`; };
const jourDe = (date) => FORMAT_DATE.format(date);
const cle = (titre) => String(titre ?? '').normalize('NFKC').toLocaleLowerCase('fr').replace(/\s+/g, ' ').trim();
const memo = new WeakMap();

// Titres portés par au moins deux articles distincts et publiés. Les titres
// encore identiques après ajout du jour (deux publications le même jour)
// sont repérés à part : ils reçoivent aussi l'heure.
export function titresPartages(articles) {
  if (memo.has(articles)) return memo.get(articles);
  const parTitre = new Map(), parJour = new Map();
  const ajouter = (index, k, chemin) => { if (!index.has(k)) index.set(k, new Set()); index.get(k).add(chemin); };
  for (const { data } of articles) {
    if (data.verificationEnCours === true) continue;
    const k = cle(data.titre);
    if (!k) continue;
    ajouter(parTitre, k, data.chemin);
    const date = new Date(data.date);
    if (!Number.isNaN(date.getTime())) ajouter(parJour, k + '|' + jourDe(date), data.chemin);
  }
  const doublons = (index) => new Set([...index].filter(([, c]) => c.size > 1).map(([k]) => k));
  const partages = Object.assign(doublons(parTitre), { memeJour: doublons(parJour) });
  memo.set(articles, partages);
  return partages;
}

export function titreDistinct(titre, date, partages) {
  const jour = new Date(date);
  if (!titre || !partages.has(cle(titre)) || Number.isNaN(jour.getTime())) return titre;
  const suffixe = partages.memeJour?.has(cle(titre) + '|' + jourDe(jour)) ? `${jourDe(jour)} à ${heureDe(jour)}` : jourDe(jour);
  return `${titre}, ${suffixe}`;
}
