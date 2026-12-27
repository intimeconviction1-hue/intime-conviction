import { signatureRedaction } from './signature.mjs';

// Une archive réécrite garde son adresse et sa date d'origine, mais son texte et
// ses sources sont récents. Une simple correction (moins d'un an après la
// publication) n'est pas une réécriture et n'ajoute aucune date à la page.
export function dateDeReecriture(data) {
  if (!data?.dateMiseAJour || !signatureRedaction(String(data.auteur ?? '').trim())) return null;
  const origine = new Date(data.date), reprise = new Date(data.dateMiseAJour);
  return reprise.getTime() - origine.getTime() > 365 * 86400000 ? reprise : null;
}
