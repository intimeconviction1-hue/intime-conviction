// Veille de presse horaire (workflow « Veille presse assises »).
// Lit les flux RSS Google Actualités et écrit, dans le dossier de sortie
// (branche veille-presse du dépôt public) : veille-alertes-ajouts.json, registre
// des titres collectés, et veille-presse.json, regroupé par affaire, pour
// l'édition quotidienne. Rien n'est publié sur le site par ce script.
// Le dépôt privé n'est que lu : analyseur du flux, registre existant (pour ne
// pas recompter un titre déjà connu) et articles déjà publiés.
import { readFile, writeFile, readdir, mkdir } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { regrouper } from '../src/lib/radar-flux.mjs';
import { recommander } from '../src/lib/radar-recommandations.mjs';
import { FLUX_PRESSE, ETAT_COLLECTE, fusionnerAlertes, rapprocherPistes, articlesCouvrants } from '../src/lib/veille-presse.mjs';

const depot = resolve(process.env.IC_DEPOT_ARTICLES ?? 'articles-prives');
const sortie = resolve(process.env.IC_VEILLE_SORTIE ?? 'veille-sortie');
const apercu = process.env.IC_VEILLE_APERCU === '1';
const { analyserFlux } = await import(pathToFileURL(join(depot, 'outils/actualites.mjs')).href);
const maintenant = new Date();

const etatFlux = [], collectes = [];
for (const f of FLUX_PRESSE) {
  let erreur;
  for (let essai = 0; essai < 2; essai++) {
    try {
      const r = await fetch(f.url, { signal: AbortSignal.timeout(20_000), headers: { Accept: 'application/rss+xml, application/xml' } });
      if (!r.ok) throw Error(`HTTP ${r.status}`);
      const articles = analyserFlux(await r.text(), maintenant).map((a) => ({ ...a, requete: f.requete }));
      collectes.push(...articles);
      etatFlux.push({ requete: f.requete, url: f.url, statut: 'ok', nombre: articles.length });
      erreur = null; break;
    } catch (e) { erreur = e; }
  }
  if (erreur) etatFlux.push({ requete: f.requete, url: f.url, statut: 'indisponible', raison: String(erreur.message).slice(0, 120) });
}
if (!collectes.length) {
  console.error(JSON.stringify({ erreur: 'Aucun flux exploitable, registre inchangé', flux: etatFlux.map(({ url, ...x }) => x) }));
  process.exit(1);
}

const lireJson = async (p, defaut) => { try { return JSON.parse(await readFile(p, 'utf8')); } catch (e) { if (e.code === 'ENOENT') return defaut; throw e; } };
await mkdir(sortie, { recursive: true });
const cheminAjouts = join(sortie, 'veille-alertes-ajouts.json');
const registre = await lireJson(cheminAjouts, { articles: [] });
const prive = await lireJson(join(depot, 'veille-alertes-ajouts.json'), { articles: [] });
if (!Array.isArray(registre.articles) || !Array.isArray(prive.articles)) throw Error('Registre invalide');
const { articles, ajouts } = fusionnerAlertes(registre.articles, collectes, prive.articles);
registre.articles = articles;
registre.releveLe = maintenant.toISOString();
if (ajouts.length) registre.importeLe = maintenant.toISOString();
await writeFile(cheminAjouts, JSON.stringify(registre, null, 2) + '\n');

// Regroupement par affaire sur sept jours, avec le moteur du radar existant.
async function lireFonds(dir) {
  const out = [];
  for (const e of await readdir(dir, { withFileTypes: true })) {
    const p = join(dir, e.name);
    if (e.isDirectory()) out.push(...await lireFonds(p));
    else if (e.isFile() && p.endsWith('.json')) out.push(JSON.parse(await readFile(p, 'utf8')));
  }
  return out;
}
// Seuls les articles déjà publiés servent au rapprochement : la sortie est publique.
const fonds = (await lireFonds(join(depot, 'articles'))).filter((a) => a.verificationEnCours !== true && a.brouillon !== true && a.draft !== true && Date.parse(a.date) <= maintenant.getTime());
const alias = JSON.parse(await readFile('src/lib/radar-alias.json', 'utf8'));
const reference = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Paris' }).format(maintenant);
const presse = [...articles, ...prive.articles].filter((a) => a.etat === ETAT_COLLECTE).map((a) => ({ ...a, date: a.publieLe ?? a.dateAlerte + 'T12:00:00Z' }));
const groupes = recommander(rapprocherPistes(regrouper([presse], { reference, alias })), { alias, articles: fonds, reference });
const nouveaux = new Set(ajouts.map((a) => a.lien));
const affaires = groupes.map((g) => {
  const refs = [...g.references].sort((a, b) => b.date.localeCompare(a.date));
  const couverture = articlesCouvrants(refs.map((r) => r.titre), fonds);
  return {
    id: g.id, titre: g.titre, rapprochement: g.rapprochement,
    medias: new Set(refs.map((r) => r.source)).size,
    derniereReference: refs[0].date, premiereReference: refs.at(-1).date,
    nouvellesReferences: refs.filter((r) => nouveaux.has(r.lien)).length,
    actionRadar: g.action, motifRadar: g.motif,
    articleCible: g.cible ? { titre: g.cible.titre, chemin: g.cible.chemin } : null,
    articlesCouvrants: couverture,
    references: refs.map(({ titre, source, lien, date }) => ({ titre, source, lien, date })),
  };
}).sort((a, b) => b.derniereReference.localeCompare(a.derniereReference));

await writeFile(join(sortie, 'veille-presse.json'), JSON.stringify({
  releveLe: maintenant.toISOString(), reference, fenetreJours: 7,
  avertissement: 'Titres de presse non vérifiés. Ne jamais republier un article de presse : appliquer redaction/selection-2026-11-07.md et redaction/charte-ecriture-judiciaire.md.',
  flux: etatFlux, nouveauxArticles: ajouts.length, affaires,
}, null, 2) + '\n');

console.log(JSON.stringify({ releveLe: maintenant.toISOString(), flux: etatFlux.map(({ url, ...x }) => x), nouveauxArticles: ajouts.length, affairesSurSeptJours: affaires.length }));
if (apercu) for (const a of [...collectes].sort((x, y) => y.date.localeCompare(x.date)).slice(0, 8)) console.log(`${a.date.slice(0, 16)}  ${a.source}  ${a.titre}`);
