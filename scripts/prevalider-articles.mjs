import { readdir, readFile } from 'node:fs/promises';
import { resolve, join, relative } from 'node:path';
import { pathToFileURL } from 'node:url';
import { RUBRIQUES } from '../src/lib/rubriques.mjs';

export function verifierArticle(a) {
  const erreurs = [];
  if (!a || typeof a !== 'object' || Array.isArray(a)) return ['objet JSON attendu'];
  for (const k of ['titre','slug','chemin','rubrique','auteur','extrait','html']) {
    if (typeof a[k] !== 'string') erreurs.push(k + ': chaîne obligatoire');
  }
  for (const [k,max] of [['titreSeo',70],['descriptionSeo',200]]) {
    if (a[k] !== undefined && (typeof a[k] !== 'string' || a[k].length < 1 || a[k].length > max)) erreurs.push(k + ': longueur de 1 à ' + max + ' caractères');
  }
  for (const k of ['date','dateMiseAJour']) {
    if (k === 'dateMiseAJour' && a[k] === undefined) continue;
    if (typeof a[k] !== 'string' || !Number.isFinite(Date.parse(a[k]))) erreurs.push(k + ': date invalide');
    else if (/^\d{4}-\d{2}-\d{2}$/.test(a[k]) && new Date(a[k]).toISOString().slice(0,10) !== a[k]) erreurs.push(k + ': date civile impossible');
  }
  if (typeof a.slug === 'string' && (!a.slug.trim() || /[\s/\\?#]/.test(a.slug))) erreurs.push('slug invalide');
  if (typeof a.chemin === 'string' && (!a.chemin.startsWith('/') || !a.chemin.endsWith('/'))) erreurs.push('chemin invalide');
  if (!RUBRIQUES.some(r => r.slug === a.rubrique)) erreurs.push('rubrique inconnue');
  if (!Array.isArray(a.anciennesCategories) || a.anciennesCategories.some(x=>typeof x !== 'string')) erreurs.push('anciennesCategories: tableau de chaînes attendu');
  if (typeof a.mots !== 'number' || !Number.isFinite(a.mots)) erreurs.push('mots: nombre obligatoire');
  if (a.verificationEnCours !== undefined && typeof a.verificationEnCours !== 'boolean') erreurs.push('verificationEnCours: booléen attendu');
  return erreurs;
}
export async function verifierFonds(base) {
  const erreurs = [], slugs = new Map(), chemins = new Map();
  let nombre = 0;
  async function parcourir(dir) {
    for (const e of (await readdir(dir,{withFileTypes:true})).sort((a,b)=>a.name.localeCompare(b.name))) {
      const p=join(dir,e.name);
      if(e.isDirectory()) await parcourir(p);
      else if(e.isFile() && e.name.endsWith('.json')) {
        nombre++;
        const fichier=relative(base,p);
        let a;
        try {a=JSON.parse(await readFile(p,'utf8'));} catch { erreurs.push({fichier,message:'JSON illisible'}); continue; }
        for(const message of verifierArticle(a)) erreurs.push({fichier,message});
        for(const [k,index] of [['slug',slugs],['chemin',chemins]]) {
          if(typeof a?.[k]!=='string') continue;
          if(index.has(a[k])) erreurs.push({fichier,message:k+' dupliqué avec '+index.get(a[k])});
          else index.set(a[k],fichier);
        }
      }
    }
  }
  await parcourir(base);
  if (!nombre) erreurs.push({fichier:'.',message:'fonds vide'});
  return {nombre,erreurs};
}
if(process.argv[1] && import.meta.url===pathToFileURL(resolve(process.argv[1])).href) {
  const base=resolve(process.argv[2]??process.env.IC_ARTICLES??'../intime-conviction-articles/articles');
  try {
    const r=await verifierFonds(base);
    console.log(JSON.stringify(r,null,2));
    if(r.erreurs.length) process.exitCode=1;
  } catch(e) {console.error('Prévalidation impossible : '+e.message);process.exitCode=1;}
}
