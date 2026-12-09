import { getCollection } from 'astro:content';
import { articlesNonProgrammes, articleVisible } from './article-visible.mjs';
import { REDIRECTIONS_EDITORIALES } from './adresses-articles.mjs';

let cache;

// Tous les articles, du plus récent au plus ancien. Lu une fois par
// construction : 3 436 pages qui relisent chacune la collection, c'est 3 436
// fois le même tri.
export async function articlesAvecArchives() {
  // Garde les publications futures exclusivement dans le dépôt privé,
  // sans routes publiques, recherche, archives, index ni sitemap.
  cache ??= articlesNonProgrammes(await getCollection('articles')).filter(a => !Object.hasOwn(REDIRECTIONS_EDITORIALES, a.data.chemin)).sort((a, b) => b.data.date - a.data.date);
  return cache;
}

// Les listes publiques ne doivent jamais pointer vers une destination noindex.
export async function tousLesArticles() {
  return (await articlesAvecArchives()).filter(a => articleVisible(a.data));
}

const FORMAT_DATE = new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Europe/Paris' });
export const dateLongue = (d) => FORMAT_DATE.format(d);

// « 17.01.2025 » : la date comme le greffe la tape en tête d'un procès-verbal.
const FORMAT_GREFFE = new Intl.DateTimeFormat('fr-FR', { day: '2-digit', month: '2-digit', year: 'numeric', timeZone: 'Europe/Paris' });
export const dateGreffe = (d) => FORMAT_GREFFE.format(d).replaceAll('/', '.');

const FORMAT_MOIS = new Intl.DateTimeFormat('fr-FR', { month: 'long', timeZone: 'Europe/Paris' });
export const nomDuMois = (d) => FORMAT_MOIS.format(d);

// 230 mots par minute, la vitesse de lecture courante d'un adulte en français.
export const minutesDeLecture = (mots) => Math.max(1, Math.round(mots / 230));
