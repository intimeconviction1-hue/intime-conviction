// Diagnostic en lecture seule : aucun message créé.
import { canauxLinkedin, choisirPage } from './buffer-linkedin.mjs';
const canaux = await canauxLinkedin(process.env.BUFFER_API_KEY);
console.log('Canaux LinkedIn : ' + JSON.stringify(canaux));
choisirPage(canaux, process.env.LINKEDIN_CHANNEL_ID);
console.log('VALIDÉ : page LinkedIn Intime Conviction reconnue. Aucun message créé.');
