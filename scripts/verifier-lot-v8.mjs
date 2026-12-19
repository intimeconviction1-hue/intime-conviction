import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
import { verifierSignature } from './signature-v8.mjs';
import { chargerCharte, verifierCharte } from './charte-historique-v8.mjs';
import { verifierPremium } from './premium-v8.mjs';

export function inventaire(repo, ref) {
  const raw = execFileSync('git',['-C',repo,'ls-tree','-r','-z',ref,'--','articles/'],{maxBuffer:32*1024*1024}).toString('utf8');
  const map = new Map();
  for (const row of raw.split('\0').filter(Boolean)) {
    const tab = row.indexOf('\t');
    const [mode,type,sha] = row.slice(0,tab).split(' ');
    const path = row.slice(tab+1);
    if (!path.endsWith('.json')) continue;
    if (type !== 'blob' || !['100644','100755'].includes(mode)) throw Error('Article non régulier');
    map.set(path.slice('articles/'.length),sha);
  }
  return map;
}
export function attendus(avant, apres) {
  return [...apres].filter(([p,sha])=>avant.get(p)!==sha).map(([p])=>p).sort();
}
export function verifierCouverture(paths, lot) {
  if (!lot || typeof lot !== 'object' || Array.isArray(lot)) throw Error('Lot invalide');
  const keys = Object.keys(lot).sort();
  if (JSON.stringify(keys)!==JSON.stringify(paths)) throw Error('Lot V8 incomplet ou surnuméraire');
}
export const MANIFESTE = 'validation-premium-v8.json';
export const empreinteBlob = bytes => createHash('sha256').update(bytes).digest('hex');
export function verifier(repo, baseline, manifeste, cle=process.env.IC_V8_PUBLIC_KEY) {
  if (!/^[a-f0-9]{40}$/.test(baseline ?? '')) throw Error('SHA de référence approuvé obligatoire');
  const git=(...args)=>execFileSync('git',['-C',repo,...args],{maxBuffer:32*1024*1024}).toString('utf8');
  git('merge-base','--is-ancestor',baseline,'HEAD');
  const paths=attendus(inventaire(repo,baseline),inventaire(repo,'HEAD'));
  if(resolve(manifeste)!==resolve(repo,MANIFESTE)) throw Error('Chemin du manifeste V8 non autorise');
  if(git('status','--porcelain','--untracked-files=all','--','articles/',MANIFESTE,MANIFESTE+'.sig','redaction/charte-ecriture-judiciaire.md').trim()) throw Error('Fonds ou preuves modifies hors commit');
  // La signature et les preuves sont lues dans le meme commit prive que les articles.
  const blob = p=>execFileSync('git',['-C',repo,'show','HEAD:'+p],{maxBuffer:32*1024*1024});
  const bytes=blob(MANIFESTE);
  if (!cle || !verifierSignature(bytes,blob(MANIFESTE+'.sig').toString('utf8').trim(),cle)) throw Error('Signature V8 invalide');
  const lot=JSON.parse(bytes.toString('utf8'));
  verifierCouverture(paths,lot);
  const charte=chargerCharte(repo);
  for (const p of paths) {
    // Lire le blob Git exact, pas une version éventuellement modifiée sur disque.
    const brut=blob('articles/'+p);
    if(lot[p]?.empreinteBlob!==empreinteBlob(brut)) throw Error('Blob article V8 non couvert : '+p);
    const a=JSON.parse(brut.toString('utf8'));
    verifierCharte(lot[p],charte);
    const r=verifierPremium(a,lot[p]);
    if(!r.autorise) throw Error('Article V8 refusé : '+r.erreurs.join('; '));
  }
  return paths.length;
}
if(process.argv[1] && import.meta.url===pathToFileURL(resolve(process.argv[1])).href) {
  try { console.log('Articles V8 validés : '+verifier(resolve(process.argv[2]),process.env.IC_V8_BASELINE,resolve(process.argv[3]))); }
  catch(e) { console.error('Contrôle V8 bloquant : '+e.message); process.exitCode=1; }
}
