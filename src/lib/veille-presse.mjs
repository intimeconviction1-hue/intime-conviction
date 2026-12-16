// Veille de presse horaire : fusion des alertes Google Actualités dans le
// registre privé et regroupement par affaire. Aucune donnée n'est inventée :
// chaque entrée garde le titre, le média, le lien et la date fournis par le flux.
import { normaliser } from './radar-flux.mjs';

const rss = (q) => `https://news.google.com/rss/search?q=${encodeURIComponent(q)}&hl=fr&gl=FR&ceid=FR:fr`;
export const FLUX_PRESSE = [
  { requete: '"cour d\'assises"', url: rss('"cour d\'assises"') },
  { requete: '"cour criminelle départementale"', url: rss('"cour criminelle départementale"') },
];
export const ETAT_COLLECTE = 'Collecte RSS : source originale à vérifier';

// Un même papier peut revenir avec deux liens Google différents : on compare
// aussi le couple média + titre normalisé.
export const cleArticle = (a) => normaliser(a.source) + '|' + normaliser(a.titre);

export function fusionnerAlertes(existants, collectes, connus = []) {
  const liens = new Set([...existants, ...connus].map((a) => a.lien));
  const cles = new Set([...existants, ...connus].map(cleArticle));
  const ajouts = [];
  for (const a of collectes) {
    const cle = cleArticle(a);
    if (liens.has(a.lien) || cles.has(cle)) continue;
    liens.add(a.lien); cles.add(cle);
    ajouts.push({
      titre: a.titre, source: a.source, lien: a.lien,
      dateAlerte: a.date.slice(0, 10), publieLe: a.date,
      rubrique: a.rubrique, requete: a.requete, etat: ETAT_COLLECTE,
    });
  }
  ajouts.sort((a, b) => b.publieLe.localeCompare(a.publieLe));
  return { articles: [...ajouts, ...existants], ajouts };
}

const VIDES = new Set(('cour assises criminelle departementale proces accuse accusee accuses jugee juge juges jugement '
  + 'verdict appel reclusion condamne condamnee annees prison perpetuite meurtre assassinat viol viols '
  + 'mort tuee tue femme homme enfant pere mere avec dans pour apres avant contre leur leurs etait sont '
  + 'deux trois quatre cinq plus moins cette aussi entre depuis sous sans fait faits jour jours affaire '
  + 'audience parquet avocat avocate avocats general victime victimes famille ouvre souvre debut premier '
  + 'premiere requis requiert ans').split(' '));
const jetons = (titre) => new Set(normaliser(titre).split(' ').filter((m) => m.length >= 4 && !VIDES.has(m)));
function jaccard(a, b) {
  let n = 0; for (const x of a) if (b.has(x)) n++;
  return n / (a.size + b.size - n || 1);
}

// Les groupes issus d'un alias restent tels quels. Les pistes « titre exact »
// sont rapprochées entre elles quand leurs titres partagent assez de termes
// distinctifs (noms, lieux). Le rapprochement est signalé comme à confirmer.
export function rapprocherPistes(groupes, seuil = 0.34) {
  const sortie = [];
  for (const g of groupes) {
    if (g.rapprochement === 'alias') { sortie.push({ ...g }); continue; }
    const j = jetons(g.titre);
    const cible = j.size >= 2 && sortie.find((s) => s.rapprochement !== 'alias'
      && s.references.some((r) => { const k = jetons(r.titre); let n = 0; for (const x of j) if (k.has(x)) n++; return n >= 2 && jaccard(j, k) >= seuil; }));
    if (cible) { cible.references.push(...g.references); cible.rapprochement = 'similarité de titres, à confirmer'; }
    else sortie.push({ ...g, references: [...g.references] });
  }
  return sortie;
}

// Même règle que la revue publique : une affaire n'est couverte que si un
// article de la rédaction porte explicitement le sujet dans « sujetsPresse ».
export function articlesCouvrants(titres, fonds) {
  const termesGeneriques = new Set(['proces', 'assises', 'justice', 'verdict', 'appel', 'audience', 'meurtre', 'crime', 'police']);
  const textes = titres.map((t) => ' ' + normaliser(t) + ' ');
  return fonds.filter((a) => a.verificationEnCours !== true && /^rédaction d[’']intime conviction$/iu.test(String(a.auteur ?? '').trim())
    && (a.sujetsPresse ?? []).some((s) => { const c = normaliser(s); return c.length >= 5 && !termesGeneriques.has(c) && textes.some((t) => t.includes(' ' + c + ' ')); }))
    .map((a) => ({ titre: a.titre, chemin: a.chemin, date: a.date }));
}
