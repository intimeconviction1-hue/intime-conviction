import { jourDeParis } from './dates-paris.mjs';

// Les dates passées sont celles des articles déjà filtrés par articleVisible.
// Une semaine glissante ancrée à la dernière parution réelle conserve une Une
// lisible les jours sans édition, sans changer les dates ni inventer d'actualité.
export function debutDerniereSemaineEditoriale(dates, maintenant = Date.now()) {
  const aujourdHui = jourDeParis(new Date(maintenant));
  let derniere = '';
  for (const date of dates) {
    if (!(date instanceof Date) || !Number.isFinite(date.getTime()) || date.getTime() > maintenant) continue;
    const jour = jourDeParis(date);
    if (jour > derniere && jour <= aujourdHui) derniere = jour;
  }
  const debut = new Date((derniere || aujourdHui) + 'T00:00:00Z');
  debut.setUTCDate(debut.getUTCDate() - 6);
  return debut.toISOString().slice(0, 10);
}
