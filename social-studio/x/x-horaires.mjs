// Créneaux d'envoi : de 9 h (inclus) à 19 h (exclu), heure de Paris, tous les jours.
export const DELAI = 8 * 60_000;
export const ECART = 30 * 60_000;
const MINUTE = 60_000;
const paris = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Paris', hour: '2-digit', hourCycle: 'h23' });

export function dansLesHoraires(time) {
  const heure = Number(paris.format(new Date(time)));
  return heure >= 9 && heure < 19;
}

// `dernier` : dernier créneau déjà réservé, pour espacer aussi d'un passage à l'autre.
export function prochainCreneau(now, dernier) {
  const precedent = Date.parse(dernier);
  let time = Math.max(now + DELAI, Number.isFinite(precedent) ? precedent + ECART : 0);
  while (!dansLesHoraires(time)) time = (Math.floor(time / MINUTE) + 1) * MINUTE;
  return new Date(time).toISOString();
}
