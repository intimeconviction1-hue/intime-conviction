import { createHash } from 'node:crypto';

export const CRITERES = Object.freeze({
  exactitude:15, presomption:15, sources:15, angle:10,
  droit:10, contradiction:10, style:10, profondeur:5,
  originalite:5, titreChapeau:5
});
const CONTROLES = ['sourcesDirectes','faitsEtCitationsVerifies',
  'presomptionRespectee','absenceDoublon','photoValidee','presenceAudienceHonnete'];
export function empreinte(article) {
  return createHash('sha256').update(JSON.stringify([
    article.titre,article.extrait,article.html,article.slug,article.date
  ])).digest('hex');
}
// La fiche doit provenir d'une validation éditoriale indépendante et fiable.
// Ne jamais accepter une fiche auto-déclarée par le générateur du texte.
export function verifierPremium(article, fiche) {
  const erreurs = [];
  if (!article || typeof article !== 'object' ||
      ['titre','extrait','html','slug','date'].some(k=>typeof article[k]!=='string'||!article[k].trim()))
    return {autorise:false,note:0,erreurs:['Article incomplet']};
  if (!fiche || fiche.version !== 8 || fiche.empreinte !== empreinte(article))
    return {autorise:false,note:0,erreurs:['Validation V8 absente ou périmée']};
  if (typeof fiche.validateur !== 'string' || !fiche.validateur.trim())
    erreurs.push('Validateur non identifié');
  for (const k of CONTROLES)
    if(fiche.controles?.[k] !== true) erreurs.push('Contrôle bloquant : '+k);
  if (!Array.isArray(fiche.sources) || !fiche.sources.length ||
      fiche.sources.some(s=>{try{return new URL(s).protocol!=='https:'}catch{return true}}))
    erreurs.push('Sources directes HTTPS manquantes ou invalides');
  let note=0;
  for (const [k,max] of Object.entries(CRITERES)) {
    const evaluation=fiche.notes?.[k];
    if (!Number.isInteger(evaluation?.points) || evaluation.points<0 ||
        evaluation.points>max || typeof evaluation.justification!=='string' ||
        !evaluation.justification.trim()) erreurs.push('Évaluation invalide : '+k);
    else note+=evaluation.points;
  }
  if(note<85) erreurs.push('Seuil éditorial insuffisant');
  return {autorise:erreurs.length===0,note,erreurs};
}
// Insertion proposée : dans verifierFonds, après verifierArticle,
// pour chaque article appartenant explicitement au lot nouvellement publié.
// Une fiche indépendante est requise pour chaque article du lot.
// Toute erreur est ajoutée au tableau erreurs existant (exitCode=1).
// Ne pas filtrer le lot par date seule : un rattrapage peut être antidaté.
