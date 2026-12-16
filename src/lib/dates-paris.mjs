// WordPress a exporté ses dates en heure de Paris, sans fuseau
// (« 2019-02-09T23:14:36 »). Lues comme de l’heure UTC, elles avançaient d’une
// ou deux heures : mesuré le 16 décembre 2026, 175 articles d’archives
// affichaient le lendemain de leur parution, dont 5 un autre mois que celui de
// leur adresse. Une date-heure sans fuseau se lit donc à l’heure de Paris ; une
// date avec fuseau ou une date seule ne change pas.
// Ce module est pur : il sert au schéma des articles et aux pages qui rangent
// les articles par année ou par jour, sans dépendre du fuseau de la machine
// qui construit le site.

const SANS_FUSEAU = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2})(?:\.\d+)?)?$/;

const PARTIES = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Europe/Paris', hourCycle: 'h23',
  year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit'
});

const heureMurale = instant => {
  const p = Object.fromEntries(PARTIES.formatToParts(new Date(instant)).map(({ type, value }) => [type, value]));
  return Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour, +p.minute, +p.second);
};

export function lireDateArticle(valeur) {
  if (typeof valeur !== 'string') return valeur;
  const m = SANS_FUSEAU.exec(valeur.trim());
  if (!m) return valeur;
  const [, a, mo, j, h, mi, s = '0'] = m;
  const voulu = Date.UTC(+a, +mo - 1, +j, +h, +mi, +s);
  // Deux passes : la première estime le décalage, la seconde le corrige
  // autour des changements d’heure.
  let instant = voulu - (heureMurale(voulu) - voulu);
  instant = voulu - (heureMurale(instant) - instant);
  return new Date(instant);
}

const JOUR = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Paris', year: 'numeric', month: '2-digit', day: '2-digit' });

// « 2019-02-09 » : le jour de Paris, celui de l’adresse de l’article.
export const jourDeParis = date => JOUR.format(date);
export const anneeDeParis = date => Number(jourDeParis(date).slice(0, 4));
