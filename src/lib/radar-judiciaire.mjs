// Radar A2.2 : notation explicable, sans publication ni accès réseau.
export const POIDS = Object.freeze({imminence:25,demandeGoogle:20,couverture:15,retentissement:10,suivi:10,historique:10,originalite:10});
export function noterAffaire(affaire) {
  if (!affaire || typeof affaire.id !== 'string' || !affaire.id.trim()) throw new TypeError('Identifiant affaire requis');
  const criteres = affaire.criteres ?? {};
  const details = {}, manquants = [];
  let total = 0, couvertureDonnees = 0;
  for (const [cle, poids] of Object.entries(POIDS)) {
    const valeur = criteres[cle];
    if (valeur == null) { manquants.push(cle); details[cle] = null; continue; }
    if (typeof valeur !== 'number' || !Number.isFinite(valeur) || valeur < 0 || valeur > 1) throw new RangeError('Critère invalide : '+cle);
    details[cle] = valeur * poids;
    total += details[cle]; couvertureDonnees += poids;
  }
  const score = Math.round(total*100)/100;
  const priorite = score >= 80 ? 'P1' : score >= 60 ? 'P2' : score >= 40 ? 'P3' : 'P4';
  const admissible = affaire.perimetreConfirme === true && affaire.sourcesVerifiees === true;
  return {id:affaire.id,score,scoreMaximumPossible:Math.round((total+100-couvertureDonnees)*100)/100,couvertureDonnees,details,manquants,priorite:admissible && couvertureDonnees >= 60 ? priorite : null,validationEditoriale:true,admissible};
}
export function classerAffaires(affaires) {
  if (!Array.isArray(affaires)) throw new TypeError('Liste attendue');
  const ids = new Set();
  return affaires.map(a=>{const r=noterAffaire(a);if(ids.has(r.id))throw new Error('Identifiant dupliqué : '+r.id);ids.add(r.id);return r;})
    .sort((a,b)=>Number(b.priorite!==null)-Number(a.priorite!==null)||b.score-a.score||b.couvertureDonnees-a.couvertureDonnees||a.id.localeCompare(b.id,'fr'));
}
// Un titre de presse ou une modification de rôle ne confirme jamais une date.
export function noterImminence(dateConfirmee, dateReference) {
  if (dateConfirmee == null) return null;
  const parse = s => {if(typeof s!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(s))throw new TypeError('Date ISO requise');const t=Date.parse(s);if(!Number.isFinite(t)||new Date(t).toISOString().slice(0,10)!==s)throw new RangeError('Date invalide');return t;};
  const jours=(parse(dateConfirmee)-parse(dateReference))/86400000;
  return jours<0?0:jours<=2?1:jours<=7?0.8:jours<=14?0.6:jours<=30?0.3:0.1;
}
