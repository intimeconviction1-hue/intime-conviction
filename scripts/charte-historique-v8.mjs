import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
export const CHARTE_PATH = 'redaction/charte-ecriture-judiciaire.md';
export function chargerCharte(repo) {
  const contenu = execFileSync('git',['-C',repo,'show','HEAD:'+CHARTE_PATH]);
  const texte=contenu.toString('utf8');
  if(!texte.includes('Les six filiations stylistiques')) throw Error('Charte historique absente ou incomplète');
  return {texte,empreinte:createHash('sha256').update(contenu).digest('hex')};
}
export function consigneRedaction(repo) {
  const {texte,empreinte}=chargerCharte(repo);
  return 'Charte historique obligatoire — SHA256 '+empreinte+'\n'+texte+'\nAppliquer intégralement la charte au texte et documenter les dix contrôles avant validation. Ne jamais inventer de preuve ni de présence.';
}
export function verifierCharte(fiche, charte) {
  const c=fiche?.charteHistorique;
  if(c?.empreinte!==charte.empreinte) throw Error('Charte historique non attestée ou modifiée');
  if(!Array.isArray(c.controles)||c.controles.length!==10||c.controles.some(x=>x?.conforme!==true||typeof x.justification!=='string'||!x.justification.trim())) throw Error('Dix contrôles historiques non justifiés');
  if(typeof c.filiations!=='string'||!c.filiations.trim()) throw Error('Application stylistique non expliquée');
}
if(process.argv[1] && import.meta.url===pathToFileURL(resolve(process.argv[1])).href) console.log(consigneRedaction(resolve(process.argv[2])));
