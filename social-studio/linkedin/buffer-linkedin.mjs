// Accès à Buffer pour la page LinkedIn. Ne jamais afficher la clé.
export async function buffer(key, query, variables) {
  if (!key) throw new Error('BUFFER_API_KEY manquant.');
  const response = await fetch('https://api.buffer.com', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + key },
    body: JSON.stringify({ query, variables }),
    signal: AbortSignal.timeout(20000),
  });
  if (!response.ok) throw new Error('Buffer HTTP ' + response.status);
  const result = await response.json();
  if (result.errors?.length) throw new Error('Buffer GraphQL : ' + result.errors.map(e => e.message).join('; '));
  return result.data;
}

export async function canauxLinkedin(key) {
  const data = await buffer(key, 'query { account { organizations { id } } }');
  const canaux = [];
  for (const { id } of data?.account?.organizations || []) {
    const r = await buffer(key, 'query { channels(input: { organizationId: ' + JSON.stringify(id) + ' }) { id name displayName service type isDisconnected isLocked } }');
    canaux.push(...(r?.channels || []));
  }
  return canaux.filter(c => c.service === 'linkedin');
}

// Seule la page du journal est acceptée : jamais un profil personnel.
export function choisirPage(canaux, attendu) {
  const c = canaux.find(x => x.id === attendu);
  if (!c) throw new Error('Canal LinkedIn attendu introuvable dans Buffer.');
  if (c.type !== 'page' || !/^intime conviction$/i.test(String(c.displayName || c.name).trim()))
    throw new Error('Le canal n’est pas la page Intime Conviction : envoi bloqué.');
  if (c.isDisconnected || c.isLocked) throw new Error('Page LinkedIn déconnectée ou verrouillée dans Buffer.');
  return c;
}
