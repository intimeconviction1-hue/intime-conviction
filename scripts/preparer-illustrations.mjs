/**
 * Sélection privée des photos retenues pour les articles publiés.
 * Lit uniquement les attributions explicites du dépôt privé.
 * Copie uniquement ces fichiers dans l'artefact public du site.
 * Sans dépôt privé : aucune copie et maintien des photos historiques existantes.
 */
import { readFile, copyFile, mkdir, writeFile, rm, readdir } from 'node:fs/promises';
import { resolve, join, basename } from 'node:path';
import { existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { choisirPhotos } from '../src/lib/selection-documentaire.mjs';

const contenu = resolve(process.env.IC_ARTICLES ?? 'articles-prives/articles');
const depot = resolve(contenu, '..');
const dossier = join(depot, 'phototheque');
const source = join(dossier, 'attributions.json');
const destination = resolve('public/illustrations-articles');
const cache = resolve('.cache/photos-publiees.json');

await rm(destination, { recursive: true, force: true });
await mkdir(destination, { recursive: true });
await mkdir(resolve('.cache'), { recursive: true });

const resultat = {};
if (existsSync(source)) {
  const { attributions = {} } = JSON.parse(await readFile(source, 'utf8'));
  const inventaire = JSON.parse(await readFile(join(dossier, 'inventaire.json'), 'utf8'));
  const index = new Map(inventaire.images.filter(x => x.statut === 'unique').map(x => [x.image, x]));
  const utilisees = new Map();
  for (const [slug, attribution] of Object.entries(attributions)) {
    if (!/^[a-z0-9-]+$/.test(slug)) throw new Error('Slug image invalide : ' + slug);
    const fichier = attribution.image;
    if (!/^[a-z0-9._-]+\.webp$/.test(fichier) || basename(fichier) !== fichier) throw new Error('Nom image invalide : ' + fichier);
    const details = index.get(fichier);
    if (!details) throw new Error('Illustration absente du catalogue : ' + fichier);
    if (utilisees.has(fichier)) throw new Error('Illustration déjà attribuée à ' + utilisees.get(fichier) + ' : ' + slug);
    utilisees.set(fichier, slug);
    // Attributions historiques : l'année est explicite et vérifiée.
    // Les entrées existantes sans année continuent de viser 2026.
    const annee = attribution.annee === undefined ? '2026' : String(attribution.annee);
    if (!/^(?:19|20)\d{2}$/.test(annee)) throw new Error('Année d’attribution invalide : ' + slug);
    const cheminArticle = join(contenu, annee, slug + '.json');
    if (!existsSync(cheminArticle)) throw new Error('Attribution à un article inexistant : ' + annee + '/' + slug);
    const article = JSON.parse(await readFile(cheminArticle, 'utf8'));
    if (article.verificationEnCours === true || new Date(article.date) > new Date()) continue;
    // Ne pas rendre publique une image non sélectionnée, même si elle se trouve
    // dans le dépôt privé. Le choix est figé dans attributions.json.
    await copyFile(join(dossier, 'images', fichier), join(destination, fichier));
    resultat[article.chemin] = {
      image: {
        src: '/illustrations-articles/' + fichier,
        width: details.largeur_origine,
        height: details.hauteur_origine
      },
      lieu: attribution.legende || 'Illustration d’archives, sans lien avec cette audience',
      // Posséder le fichier ne signifie pas en être l’auteur ni connaître sa licence.
      auteur: attribution.auteur || (annee === '2026' ? 'Photothèque Intime Conviction' : 'Auteur du visuel non identifié'),
      source: '/illustrations-articles/' + fichier,
      licence: attribution.licence || (annee === '2026' ? 'Image de la photothèque du journal' : 'Statut des droits non documenté'),
      lienLicence: '/ligne-editoriale/',
      croquis: false
    };
  }
}
// Réserver aussi les quelques photos choisies pour les cartes de presse.
// Le reste de la photothèque demeure privé et ne passe jamais dans dist/.
const selectionPresse = join(dossier, 'selection-presse.json');
const visuelsPresse = [];
if (existsSync(selectionPresse)) {
  const { images = [] } = JSON.parse(await readFile(selectionPresse, 'utf8'));
  const inventaire = JSON.parse(await readFile(join(dossier, 'inventaire.json'), 'utf8'));
  const index = new Map(inventaire.images.filter(x => x.statut === 'unique').map(x => [x.image, x]));
  const imagesRedaction = new Set(Object.values(resultat).map(x => basename(x.image.src)));
  const dejaVues = new Set();
  for (const fichier of images) {
    if (typeof fichier !== 'string' || !/^[a-z0-9._-]+$/.test(fichier) || !fichier.endsWith('.webp') || basename(fichier) !== fichier)
      throw new Error('Nom de visuel presse invalide : ' + fichier);
    const details = index.get(fichier);
    if (!details) throw new Error('Image presse absente du catalogue : ' + fichier);
    if (imagesRedaction.has(fichier)) throw new Error('Photo presse déjà attribuée à la rédaction : ' + fichier);
    if (dejaVues.has(fichier)) throw new Error('Photo presse répétée dans la sélection : ' + fichier);
    dejaVues.add(fichier);
    await copyFile(join(dossier, 'images', fichier), join(destination, fichier));
    visuelsPresse.push({
      image: {src:'/illustrations-articles/' + fichier, width:details.largeur_origine, height:details.hauteur_origine},
      lieu:'Illustration judiciaire d’archives · Ne représente pas les faits ou l’audience rapportés',
      auteur:'Photothèque Intime Conviction',
      source:'/illustrations-articles/' + fichier
    });
  }
}
await writeFile(resolve('.cache/photos-presse.json'), JSON.stringify(visuelsPresse, null, 2) + '\n');

// Visuel institutionnel choisi dans la photothèque, indépendant des articles.
const fichierManchette = 'photos_assises-img-5317-3964923-caebef1a3.webp';
if (existsSync(join(dossier, 'images', fichierManchette))) {
  await copyFile(join(dossier, 'images', fichierManchette), join(destination, 'manchette-accueil.webp'));
}

const fichierManchetteMobile = 'frontons-b9717694022z-1-20181122201218-000-g63cfpq87-1-0-a29834138.webp';
const registreDroits = join(dossier, 'droits.json');
if (existsSync(registreDroits)) {
  const { images } = JSON.parse(await readFile(registreDroits, 'utf8'));
  const droits = images?.[fichierManchetteMobile];
  if (droits?.usageEditorial === true && droits.contexteGeneriqueAutorise === true &&
      droits.creditCatalogue === 'Photothèque Intime Conviction') {
    // Recadrer sur la voûte, le fronton et les colonnes, au-dessus du passage.
    execFileSync('convert', [
      join(dossier, 'images', fichierManchetteMobile),
      '-crop', '1350x460+0+15', '+repage', '-resize', '1080x>', '-strip', '-quality', '82',
      join(destination, 'manchette-mobile-assises.webp'),
    ], {timeout: 30000});
    console.log('Manchette mobile préparée avec les droits de la photothèque.');
  }
}

/** Photographies documentaires Commons : téléchargement local, jamais de hotlink.
 * En cas d'indisponibilité, conserver le repli neutre existant.
 */
const documentaires = [
  {"slug":"lyon-duchere-intention-homicide-decembre-2026","fichier":"Palais de justice historique (Lyon, 2026, de nuit).jpg","nom":"lyon-palais-historique-nuit-eustacchi-2026","lieu":"Palais de justice historique de Lyon, photographie hors audience du 6 novembre 2026","auteur":"Corentin Eustacchi","licence":"CC BY-SA 4.0","lienLicence":"https://creativecommons.org/licenses/by-sa/4.0/"},
  {"slug":"perigueux-acquittement-1997-retrospective","fichier":"Périgueux palais Justice (1).JPG","nom":"perigueux-palais-justice-2010","lieu":"Façade principale du palais de justice de Périgueux, photographiée en 2010","auteur":"Père Igor","licence":"CC BY-SA 3.0","lienLicence":"https://creativecommons.org/licenses/by-sa/3.0/"},
  {"slug":"agen-aiguillon-bebe-deces-assises-decembre-2026","fichier":"Palais de justice d'Agen -2.JPG","nom":"agen-palais-justice","lieu":"Palais de justice d’Agen","auteur":"MOSSOT","licence":"CC BY-SA 4.0","lienLicence":"https://creativecommons.org/licenses/by-sa/4.0/"},
  {"slug":"besancon-pontarlier-osteopathe-cour-criminelle-decembre-2026","fichier":"Besançon, le Palais de Justice.jpg","nom":"besancon-palais-justice-2026","lieu":"Palais de justice de Besançon","auteur":"Wikipedro","licence":"CC BY-SA 4.0","lienLicence":"https://creativecommons.org/licenses/by-sa/4.0/"},
  {"slug":"poitiers-jaylann-enfant-deces-assises-decembre-2026","fichier":"Poitiers, Lycée des Feuillants 15 rue de Feuillants.JPG","nom":"poitiers-feuillants-2012","lieu":"Bâtiment des Feuillants à Poitiers en 2012, avant sa transformation en palais de justice en 2019","auteur":"Georg.04","licence":"CC BY-SA 3.0","lienLicence":"https://creativecommons.org/licenses/by-sa/3.0/"},
  {"slug":"saint-brieuc-tregueux-rond-point-tentatives-meurtre-assises","fichier":"Saint-Brieuc - Promenades et palais de justice - AD22 - 16FI4908.jpg","nom":"saint-brieuc-palais-archives","lieu":"Palais de justice de Saint-Brieuc aux Promenades, carte postale de 1904–1907","auteur":"Archives départementales des Côtes-d’Armor, auteur non identifié","licence":"Licence Ouverte 1.0","lienLicence":"https://www.etalab.gouv.fr/licence-ouverte-open-licence"},
  {"slug":"nimes-gard-accusations-violences-sexuelles-famille-assises","fichier":"Palais de Justice in Nimes 01.jpg","nom":"nimes-palais-justice-01","lieu":"Palais de justice de Nîmes","auteur":"Krzysztof Golik","licence":"CC BY-SA 4.0","lienLicence":"https://creativecommons.org/licenses/by-sa/4.0/"},
  {"slug":"colmar-saint-louis-renvoi-assises-mai-2027","fichier":"Cour d'appel de Colmar.jpg","nom":"colmar-cour-appel-2010","lieu":"Cour d’appel de Colmar, avenue Raymond-Poincaré","auteur":"francois","licence":"CC BY 2.0","lienLicence":"https://creativecommons.org/licenses/by/2.0/"},
  {"slug":"paris-attentat-basilique-nice-appel-decembre-2026","fichier":"South facade of Palais de justice de Paris, 26 October 2016.jpg","nom":"paris-palais-cite-2016","lieu":"Façade sud du palais de justice de Paris, île de la Cité","auteur":"Guilhem Vellut","licence":"CC BY 2.0","lienLicence":"https://creativecommons.org/licenses/by/2.0/"},
  {"slug":"strasbourg-bischheim-requalification-verdict-decembre-2026","fichier":"Palais de Justice de Strasbourg front view.jpg","nom":"strasbourg-palais-facade","lieu":"Façade du palais de justice de Strasbourg","auteur":"Pedro Jesus Pacheco","licence":"CC BY-SA 4.0","lienLicence":"https://creativecommons.org/licenses/by-sa/4.0/"},
  {"slug":"toulouse-beauzelle-meurtre-recidive-verdict-decembre-2026","fichier":"Palais de Justice de Toulouse.jpg","nom":"toulouse-palais-2011","lieu":"Palais de justice de Toulouse","auteur":"Léna","licence":"CC BY-SA 3.0","lienLicence":"https://creativecommons.org/licenses/by-sa/3.0/"},
  {"slug":"toulouse-boussens-extorsion-faux-policiers-assises","fichier":"Cujas - Palais de Justice de Toulouse.jpg","nom":"toulouse-palais-cujas","lieu":"Statue de Cujas au palais de justice de Toulouse","auteur":"Didier Descouens","licence":"CC BY-SA 4.0","lienLicence":"https://creativecommons.org/licenses/by-sa/4.0/"},
  {"slug":"douai-sonia-intention-homicide-assises","fichier":"Douai parlement.jpg","nom":"douai-palais-scarpe","lieu":"Façade sur la Scarpe du palais de justice de Douai (2011)","auteur":"Velvet","licence":"CC BY-SA 3.0","lienLicence":"https://creativecommons.org/licenses/by-sa/3.0/"},
  {"slug":"haute-savoie-archamps-ouvrier-proces-assises","fichier":"Palais de l'Isle (Annecy) (1).jpg","nom":"annecy-palais-isle-historique","lieu":"Palais de l’Île à Annecy, ancien tribunal (2012) ; ce bâtiment n’est pas le siège actuel de la cour d’assises","auteur":"Gzen92","licence":"CC BY-SA 4.0","lienLicence":"https://creativecommons.org/licenses/by-sa/4.0/"},
  {"slug":"isere-pont-eveque-janson-verdict-discernement","fichier":"Fr Grenoble Ancien palais de justice Facade in morning light.jpg","nom":"grenoble-ancien-palais-justice-2013","lieu":"Ancien palais de justice de Grenoble, palais du parlement du Dauphiné (2013) ; ce n’est pas le siège actuel de la cour","auteur":"Pethrus","licence":"CC BY-SA 3.0","lienLicence":"https://creativecommons.org/licenses/by-sa/3.0/"},
  {"slug":"le-mans-tentative-feminicide-proces-assises-decembre-2026","fichier":"Façade de la chapelle de la Visitation du Mans.jpg","nom":"le-mans-visitation-ancienne-justice","lieu":"Chapelle de la Visitation au Mans (2025), ancien ensemble conventuel ayant abrité le palais de justice ; hors juridiction actuelle","auteur":"Remiforall","licence":"CC BY-SA 4.0","lienLicence":"https://creativecommons.org/licenses/by-sa/4.0/"},
  {"slug":"romain-schlick-metz-verdict-appel-strasbourg","fichier":"Strasbourg palais de Justice salle de la Cour d'Assises.jpg","nom":"assises-strasbourg","lieu":"Salle de la cour d’assises de Strasbourg, archive du 22 mars 2013, avant rénovation du palais","auteur":"Claude Truong-Ngoc","licence":"CC BY-SA 3.0","lienLicence":"https://creativecommons.org/licenses/by-sa/3.0/"},
  {"slug":"colmar-mulhouse-viol-reunion-proces-renvoye","fichier":"Cour d'appel - Colmar.jpg","nom":"cour-appel-colmar","lieu":"Cour d’appel de Colmar, siège de la cour d’assises du Haut-Rhin","auteur":"Sev wanderer","licence":"CC BY-SA 4.0","lienLicence":"https://creativecommons.org/licenses/by-sa/4.0/"},
  {"slug":"jean-paul-benjamin-bobigny-images-legitime-defense","fichier":"Bobigny - Entree du Tribunal de Grande Instance.jpg","nom":"palais-bobigny","lieu":"Entrée du tribunal de grande instance de Bobigny en avril 2007","auteur":"Clicsouris","licence":"CC BY-SA 2.5","lienLicence":"https://creativecommons.org/licenses/by-sa/2.5/"},
  {"slug":"versailles-sadhana-verdict-assises","fichier":"Cour d'assises de Versailles.jpg","nom":"assises-versailles","lieu":"Salle de la cour d’assises de Versailles, Journées du patrimoine 2019","auteur":"Tiraden","licence":"CC BY-SA 4.0","lienLicence":"https://creativecommons.org/licenses/by-sa/4.0/"},
  {"slug":"charente-assises-romain-runel-ouverture-proces","fichier":"Angoulême.Palais de Justice et Hôtel du Palais.jpg","nom":"palais-angouleme-historique","lieu":"Palais de justice d’Angoulême, carte postale vers 1910","auteur":"Anonyme, collection de cartes postales","licence":"Domaine public","lienLicence":"https://creativecommons.org/publicdomain/mark/1.0/"},
  { slug: 'roubaix-square-bousquet-tir-mehdi-proces-douai', fichier: 'Douai - Palais de justice - 1.jpg', nom: 'palais-douai', lieu: 'Palais de justice de Douai', auteur: 'Peter Potrowl', licence: 'CC BY-SA 4.0', lienLicence: 'https://creativecommons.org/licenses/by-sa/4.0/' },
  { slug: 'carine-charpentier-aisne-leroux-verdict-perles', fichier: 'Palais de Justice et remparts Laon.JPG', nom: 'palais-laon', lieu: 'Palais de justice de Laon et remparts', auteur: 'Rémih', licence: 'Domaine public', lienLicence: 'https://creativecommons.org/publicdomain/mark/1.0/' },
  { slug: 'grenoble-henry-duffourd-tentative-meurtre-quatre-condamnations', fichier: 'Palais de Justice Grenoble.JPG', nom: 'palais-grenoble', lieu: 'Palais de justice de Grenoble', auteur: 'Rémih', licence: 'CC BY-SA 3.0', lienLicence: 'https://creativecommons.org/licenses/by-sa/3.0/' }
];
const { createHash } = await import('node:crypto');
const { mkdtemp } = await import('node:fs/promises');
const { tmpdir } = await import('node:os');
for (const photo of documentaires) {
  const temporaire = await mkdtemp(join(tmpdir(), 'ic-photo-'));
  const cible = join(destination, photo.nom + '.webp');
  try {
    const article = JSON.parse(await readFile(join(contenu, '2026', photo.slug + '.json'), 'utf8'));
    if (article.verificationEnCours === true || new Date(article.date) > new Date()) continue;
    const nom = photo.fichier.replace(/ /g, '_');
    const hash = createHash('md5').update(nom).digest('hex');
    const url = 'https://upload.wikimedia.org/wikipedia/commons/' + hash[0] + '/' + hash.slice(0, 2) + '/' + encodeURIComponent(nom);
    const reponse = await fetch(url, { headers: { 'User-Agent': 'IntimeConviction/1.0 (https://www.intimeconviction.fr/)' }, signal: AbortSignal.timeout(25000) });
    if (!reponse.ok || !reponse.headers.get('content-type')?.startsWith('image/')) throw new Error('HTTP ' + reponse.status);
    const octets = Buffer.from(await reponse.arrayBuffer());
    if (octets.length > 30000000 || octets.length < 1000) throw new Error('Taille image invalide');
    const original = join(temporaire, 'original.jpg');
    await writeFile(original, octets);
    execFileSync('convert', [original, '-auto-orient', '-resize', '1400x1400>', '-strip', '-quality', '83', cible], {timeout: 30000});
    const [width, height] = execFileSync('identify', ['-format', '%w %h', cible], {encoding:'utf8'}).trim().split(/\s+/).map(Number);
    if (!width || !height) throw new Error('Dimensions invalides');
    resultat[article.chemin] = {
      image: { src: '/illustrations-articles/' + photo.nom + '.webp', width, height },
      lieu: photo.lieu + ' · Photographie d’archives, hors audience, redimensionnée',
      auteur: photo.auteur, source: 'https://commons.wikimedia.org/wiki/File:' + encodeURIComponent(nom),
      licence: photo.licence, lienLicence: photo.lienLicence, croquis: false
    };
    console.log('Photo documentaire locale : ' + photo.nom + ' (' + width + 'x' + height + ')');
  } catch (erreur) {
    await rm(cible, {force:true});
    console.warn('Photo documentaire indisponible : ' + photo.nom + ' ; repli existant conservé : ' + erreur.message);
  } finally { await rm(temporaire, {recursive:true, force:true}); }
}

// Sélection automatique sur le catalogue vérifié. Les attributions existantes
// restent des exceptions conservées jusqu'à la recette de migration.
const registreHistorique = join(dossier, 'historique-usages.json');
if (existsSync(registreDroits) && existsSync(registreHistorique)) {
  const {images: droits}=JSON.parse(await readFile(registreDroits,'utf8'));
  const {affectations: ancien}=JSON.parse(await readFile(registreHistorique,'utf8'));
  const {images: catalogue}=JSON.parse(await readFile(join(dossier,'inventaire.json'),'utf8'));
  const articles=[];
  async function parcourir(dir){
    for(const e of await readdir(dir,{withFileTypes:true})){
      const p=join(dir,e.name);
      if(e.isDirectory())await parcourir(p);
      else if(e.isFile()&&e.name.endsWith('.json')){
        const a=JSON.parse(await readFile(p,'utf8'));
        if(typeof a.chemin==='string'&&a.date&&Number.isFinite(Date.parse(a.date))&&new Date(a.date)<=new Date()&&a.verificationEnCours!==true&&a.brouillon!==true&&a.draft!==true)articles.push(a);
      }
    }
  }
  await parcourir(contenu);
  const historique={...ancien};
  for(const a of articles){
    const cle=String(a.date).slice(0,4)+'/'+a.slug;
    if(ancien[cle]&&!historique[a.chemin]){historique[a.chemin]=ancien[cle];delete historique[cle];}
  }
  const reserves=[...Object.values(resultat).map(x=>basename(x.image.src)),...visuelsPresse.map(x=>basename(x.image.src)),fichierManchette,fichierManchetteMobile];
  // Vérifier une seule fois les originaux candidats avant toute affectation.
  // Une entrée autorisée peut néanmoins être tronquée ou absente.
  const catalogueLisible = catalogue.filter(x => {
    const d = droits[x.image];
    if (x.statut !== 'unique' || d?.usageEditorial !== true || reserves.includes(x.image)) return false;
    if (typeof x.image !== 'string' || !/^[a-z0-9._-]+\.webp$/.test(x.image) || basename(x.image) !== x.image) return false;
    try {
      const fichier = join(dossier, 'images', x.image);
      execFileSync('convert', [fichier, 'null:'], {timeout: 30000, stdio: 'ignore'});
      const [largeur, hauteur] = execFileSync('identify', ['-format', '%w %h', fichier], {timeout: 30000, encoding: 'utf8'}).trim().split(/\s+/).map(Number);
      if (!(largeur > 0 && hauteur > 0)) return false;
      x.largeur_origine = largeur; x.hauteur_origine = hauteur;
      return true;
    } catch {
      console.warn('Candidat documentaire illisible, exclu de la sélection : ' + x.image);
      return false;
    }
  });
  const selection=choisirPhotos(articles.filter(a=>!resultat[a.chemin]&&(!a.image||/croquis|code-penal|code-procedure|delibere/.test(a.image))),catalogueLisible,droits,historique,reserves);
  const index=new Map(catalogue.map(x=>[x.image,x]));
  for(const [chemin,s] of Object.entries(selection.selections)){
    if(!/^[a-z0-9._-]+\.webp$/.test(s.image)||basename(s.image)!==s.image)throw Error('Nom image invalide');
    const d=index.get(s.image);
    await copyFile(join(dossier,'images',s.image),join(destination,s.image));
    resultat[chemin]={image:{src:'/illustrations-articles/'+s.image,width:d.largeur_origine,height:d.hauteur_origine},lieu:s.legende,auteur:s.auteur,source:s.source,licence:s.licence,lienLicence:s.lienLicence,croquis:false};
    if(historique[chemin]?.image!==s.image)historique[chemin]={image:s.image,origine:'selection documentaire',date:new Date().toISOString()};
  }
  // Le workflow de publication ne doit jamais écrire ce registre privé dans le dépôt public.
  await writeFile(resolve('.cache/historique-usages-propose.json'),JSON.stringify({version:1,affectations:historique},null,2),{mode:0o600});
  console.log(JSON.stringify({selectionDocumentaire:Object.keys(selection.selections).length,articlesSansCandidat:selection.manquants.length}));
} else console.warn('Registres documentaires privés absents : sélection automatique non activée.');


// Variantes locales des seules photos éditoriales déjà autorisées à la publication.
// Le fichier original et ses crédits restent inchangés.
const variantesParFichier = new Map();
for (const photo of Object.values(resultat)) {
  const image = photo.image;
  const fichier = basename(image.src);
  if (variantesParFichier.has(fichier)) {
    const variantes = variantesParFichier.get(fichier);
    if (variantes.length) image.variants = [...variantes, {src:image.src, width:image.width}];
    continue;
  }
  const original = join(destination, fichier);
  const variantes = [];
  for (const width of [360, 480, 640, 768, 960, 1200]) {
    if (width >= image.width) continue;
    const nom = fichier.replace(/\.webp$/, '-ic-' + width + 'w.webp');
    const cible = join(destination, nom);
    try {
      execFileSync('convert', [original, '-resize', width + 'x>', '-strip', '-quality', '82', cible], {timeout: 30000});
      const largeur = Number(execFileSync('identify', ['-format', '%w', cible], {encoding:'utf8'}));
      if (largeur !== width) throw new Error('Largeur inattendue');
      variantes.push({src:'/illustrations-articles/' + nom, width});
    } catch (erreur) {
      await rm(cible, {force:true});
      console.warn('Variante indisponible : ' + nom + ' : ' + erreur.message);
    }
  }
  variantesParFichier.set(fichier, variantes);
  if (variantes.length) image.variants = [...variantes, {src:image.src, width:image.width}];
}
await writeFile(cache, JSON.stringify(resultat, null, 2) + '\n');
console.log('Images retenues publiées : ' + Object.keys(resultat).length + ' ; autres images privées : non copiées.');
