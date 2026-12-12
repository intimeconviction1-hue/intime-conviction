import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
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
export function verifier(repo, baseline, manifeste) {
  if (!/^[a-f0-9]{40}$/.test(baseline ?? '')) throw Error('SHA de référence approuvé obligatoire');
  const git=(...args)=>execFileSync('git',['-C',repo,...args],{maxBuffer:32*1024*1024}).toString('utf8');
  git('merge-base','--is-ancestor',baseline,'HEAD');
  const paths=attendus(inventaire(repo,baseline),inventaire(repo,'HEAD'));
  const bytes=readFileSync(manifeste);
  const cle=process.env.IC_V8_PUBLIC_KEY;
  if (!cle || !verifierSignature(bytes,readFileSync(manifeste+'.sig','utf8').trim(),cle)) throw Error('Signature V8 invalide');
  const lot=JSON.parse(bytes.toString('utf8'));
  verifierCouverture(paths,lot);
  const charte=chargerCharte(repo);
  for (const p of paths) {
    // Lire le blob Git exact, pas une version éventuellement modifiée sur disque.
    const a=JSON.parse(git('show','HEAD:articles/'+p));
    verifierCharte(lot[p],charte);
    const r=verifierPremium(a,lot[p]);
    if(!r.autorise) throw Error('Article V8 refusé : '+r.erreurs.join('; '));
  }
  return paths.length;
}
if(process.argv[2]) {
  try { console.log('Articles V8 validés : '+verifier(resolve(process.argv[2]),process.env.IC_V8_BASELINE,resolve(process.argv[3]))); }
  catch(e) { console.error('Contrôle V8 bloquant : '+e.message); process.exitCode=1; }
}
