// Registre privé : décisions explicites, sans publication automatique.
export function verifierDecisions(decisions, affaires) {
  if (!Array.isArray(decisions) || !Array.isArray(affaires)) throw new TypeError('Listes requises');
  const index = new Map(affaires.map(a => [a.id,a]));
  const vus = new Set(), chemins = new Set();
  return decisions.map(d => {
    if (!d || typeof d.affaireId !== 'string' || !index.has(d.affaireId) || vus.has(d.affaireId)) throw Error('Affaire inconnue ou dupliquée');
    vus.add(d.affaireId);
    if (!['creation','enrichissement','suivi','verification'].includes(d.action)) throw Error('Action invalide');
    if (!['a_verifier','valide','rejete'].includes(d.statut)) throw Error('Statut invalide');
    const a = index.get(d.affaireId);
    if (d.statut === 'valide' && ['creation','enrichissement'].includes(d.action)) {
      if (a.action !== d.action) throw Error('Action incompatible avec le radar');
      if (typeof d.validateur !== 'string' || !d.validateur.trim() || !Number.isFinite(Date.parse(d.valideLe)) || typeof d.justification !== 'string' || !d.justification.trim()) throw Error('Validation non documentée');
      const refs = new Set((a.references ?? []).map(r=>r.lien));
      if (!Array.isArray(d.references) || !d.references.length || d.references.some(r=>!refs.has(r))) throw Error('Références non rapprochées');
      if (typeof d.chemin !== 'string' || !new RegExp('^/[^/]+/[0-9]{2}/[0-9]{4}/
      if (d.action === 'enrichissement' && d.chemin !== a.cible?.chemin) throw Error('Cible différente du radar');
      if (chemins.has(d.chemin)) throw Error('Cible dupliquée');
      chemins.add(d.chemin);
    }
    return {...d};
  });
}
      if (typeof d.chemin !== 'string' || !new RegExp('^/[^/]+/[0-9]{2}/[0-9]{4}/$').test(d.chemin)) throw Error('Chemin invalide');
      if (d.action === 'enrichissement' && d.chemin !== a.cible?.chemin) throw Error('Cible différente du radar');
      if (chemins.has(d.chemin)) throw Error('Cible dupliquée');
      chemins.add(d.chemin);
    }
    return {...d};
  });
}
