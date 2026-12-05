// Sélection des archives par demande organique, sans données privées ni réécriture des faits.
export const archivesSEO = Object.freeze([
  "/25-ans-de-reclusion-pour-rabah-cherchour/10/2009/",
  "/18-ans-de-reclusion-criminelle-pour-le-meurtre-dun-assureur-parisien/03/2009/",
  "/le-gang-la-brise-de-mer-se-meurt/08/2009/",
  "/les-ex-amants-du-cap-canaille-saccusent-mutuellement/09/2009/",
  "/6-ans-de-prison-pour-lex-compagnon-daurelie/10/2009/",
  "/drogue-coke-connection-le-proces/09/2009/",
  "/dijon-condamne-a-20-ans-pour-assassinat-un-homme-est-acquitte-en-appel/12/2009/",
  "/le-tueur-du-lion-de-camelias-passe-en-jugement/03/2010/",
  "/du-cyanure-dans-la-josacine/08/2009/",
  "/assises-renvoi-surprise-pour-cause-de-tentative-de-meurtre/05/2009/",
  "/roger-toutin-la-fin-dun-parrain-lillois/07/2009/",
  "/nadir-mansouri/01/2009/",
  "/ladoix-serrigny-le-meurtrier-ecope-de-25-ans/09/2009/",
  "/le-verdict-conteste/12/2009/",
  "/le-second-proces-de-la-disparition-de-nadia/02/2009/",
  "/douze-ans-pour-les-deux-sdf/11/2009/",
  "/arconcey-21-le-mari-devant-les-assises/10/2009/",
  "/prison-ferme-requise-contre-kery-james/11/2009/",
  "/tour-des-cours-semaine-du-6-fevrier-2023/02/2023/",
  "/assassinat-de-lord-shaftesbury-jamila-mbarek-condamnee-en-appel-a-20-ans/02/2009/",
  "/20-ans-pour-le-meurtre-de-son-pere/02/2025/",
  "/braquage-a-geneve-deux-accuses-acquittes-par-la-cour-dassises/10/2009/",
  "/incendie-mortel-le-trio-condamne/06/2009/",
  "/assises-du-jura-aujourdhui-souvre-le-proces-de-la-mort-daurelie/10/2009/",
  "/les-meurtriers-de-lepiciere-a-nouveau-juges/11/2009/",
  "/un-contexte-de-separation-difficile-mais-aucun-mobile/01/2010/",
  "/la-famille-devos-peut-se-gratter-pour-etre-indemnisee/06/2009/",
  "/sept-accuses-aux-assises-pour-le-crime-de-jaulnay/02/2010/",
  "/un-enseignant-condamne-pour-viol-puis-acquitte-fait-condamner-letat/05/2009/",
  "/dix-sept-ans-de-reclusion-pour-le-crime-de-deraison/11/2009/",
  "/assassinat-sur-fond-dheroine-un-chalonnais-rejuge-a-troyes/11/2009/",
  "/assassinat-reclusion-de-vingt-cinq-ans-confirmee/11/2009/",
  "/condamne-a-cinq-ans-de-prison-pour-avoir-porte-un-coup-mortel-a-son-frere/12/2009/",
  "/magistrats-installes-au-tribunal-et-a-la-cour/09/2009/",
  "/meurtre-dun-gerant-de-supermarche-du-vaucluse-le-fils-disculpe-sa-mere/02/2009/",
  "/jean-paul-gournier-chirurgien-accuse-davoir-empoisonne-ses-parents-acquitte-en-appel/06/2009/",
  "/mars-1982-une-enfant-disparait-a-laluque/08/2009/",
  "/vingt-ans-de-reclusion-criminelle-pour-un-crime-passionnel/10/2009/",
  "/proces-des-braquages-30-ans-requis-contre-boulahfa-il-en-ecope-de-la-moitie/05/2009/",
  "/le-jeune-homme-de-bonne-famille-juge-pour-assassinat/04/2009/"
]);
import lot4 from './seo-lot4-metadonnees.json' with { type: 'json' };
const selection = new Set([...archivesSEO,...lot4.map(r=>r.path)]);
export function liensArchivesSEO(path) {
  if (!selection.has(path)) return [];
  return [{href:'/comprendre/',label:'Comprendre la justice criminelle aujourd’hui'},{href:'/jurisprudence/',label:'Consulter les repères de jurisprudence'}];
}

import rows from './seo-lot3-metadonnees.json' with { type: 'json' };
const metadata = new Map([...rows,...lot4].map(row=>[row.path,row]));
export const seoArchive = path => metadata.get(path) ?? null;
