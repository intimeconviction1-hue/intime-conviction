import { chromium } from 'playwright';
import { mkdir, writeFile, readFile } from 'node:fs/promises';
import { setTimeout as attendre } from 'node:timers/promises';

const base = process.env.IC_VISUAL_BASE_URL ?? 'https://www.intimeconviction.fr';
const folder = 'controle-mobile-accueil';
const resultats = [];
const selecteurUne = '.une-reportages .article-redaction-une';
const erreurs = [];
const manifeste = process.env.IC_PUBLICATION_MANIFEST ? JSON.parse(await readFile(process.env.IC_PUBLICATION_MANIFEST, 'utf8')) : null;
const attendus = manifeste?.priorityPaths ?? manifeste?.paths ?? null;
if (attendus && !Array.isArray(attendus)) throw new Error('Manifeste invalide');

await mkdir(folder, { recursive: true });
const browser = await chromium.launch({ headless: true });

async function ouvrirAccueil(page) {
  // Le contrôle et la publication démarrent en parallèle. Attendre que la
  // nouvelle une soit disponible avant de contrôler le site public.
  const fin = Date.now() + 180_000;
  do {
    const url = new URL(base);
    url.searchParams.set('controle-visuel', String(Date.now()));
    const response = await page.goto(url.href, { waitUntil: 'domcontentloaded', timeout: 30_000 });
    const nombre = await page.locator(selecteurUne + ':visible').count();
    if (response?.ok() && nombre === 3) {
      const chemins = await page.locator(`${selecteurUne} h3 a, .dernieres-publications .articles-illustres > li h3 a`).evaluateAll(els => els.map(a => new URL(a.href).pathname));
      if (!attendus?.length || attendus.every(p => chemins.includes(p))) return;
    }
    // Un aperçu statique local ne va pas changer après sa compilation : échec
    // immédiat et diagnostic explicite, sans attendre trois minutes.
    if (['localhost', '127.0.0.1'].includes(url.hostname))
      throw new Error(`Aperçu local : ${nombre} articles visibles en Une au lieu de 3 (HTTP ${response?.status() ?? 'inconnu'}).`);
    await attendre(5_000);
  } while (Date.now() < fin);
  throw new Error('La nouvelle une n’est pas disponible sur le site public.');
}

// Le défilement déclenche le lazy loading sans changer le comportement du site.
// Chaque image possède une échéance propre ; une erreur n'empêche pas les autres contrôles.
async function chargerImage(carte, nom) {
  const img = carte.locator('img').first();
  let src = null;
  try {
    if (!(await img.count())) throw new Error('élément img absent');
    src = await img.getAttribute('src', {timeout: 2000});
    await img.scrollIntoViewIfNeeded({timeout: 5000});
    const diagnostic = await img.evaluate(async image => {
      const debut = performance.now();
      let timer;
      try {
        await Promise.race([
          image.decode(),
          new Promise((_, reject) => {timer = setTimeout(() => reject(new Error('décodage > 8 s')), 8000);})
        ]);
        if (!image.complete || !image.naturalWidth) throw new Error('image vide ou incomplète');
        return {ok:true, src:image.currentSrc || image.src, dureeMs:Math.round(performance.now()-debut)};
      } catch (e) {
        return {ok:false, src:image.currentSrc || image.src, erreur:String(e.message || e), dureeMs:Math.round(performance.now()-debut)};
      } finally {clearTimeout(timer);}
    }, undefined, {timeout: 10000});
    resultats.push({nom, type:'chargement-image', ...diagnostic});
    if (!diagnostic.ok) erreurs.push(`${nom}: ${diagnostic.src} : ${diagnostic.erreur}`);
    console.log(JSON.stringify({nom, ...diagnostic}));
    return diagnostic.ok;
  } catch (e) {
    const diagnostic = {nom, type:'chargement-image', ok:false, src, erreur:String(e.message || e)};
    resultats.push(diagnostic);
    erreurs.push(`${nom}: ${src ?? 'URL absente'} : ${diagnostic.erreur}`);
    console.error(JSON.stringify(diagnostic));
    return false;
  }
}

async function mesurer(article, nom, largeurAttendue) {
  const diagnostic = await article.evaluate(article => {
    const image = article?.querySelector('.une-couverture img');
    const rect = el => el?.getBoundingClientRect().toJSON() ?? null;
    return {
      largeur: document.documentElement.clientWidth,
      scrollWidth: document.documentElement.scrollWidth,
      titre: article?.querySelector('h3')?.innerText ?? null,
      image: rect(image),
      couverture: rect(article?.querySelector('.une-couverture')),
      lien: rect(article?.querySelector('.une-edito h3 a')),
      photoChargee: Boolean(image?.complete && image.naturalWidth > 0),
    };
  });
  resultats.push({ nom, ...diagnostic });
  const { largeur, scrollWidth, image, couverture, lien, photoChargee } = diagnostic;

  if (largeur !== largeurAttendue || scrollWidth > largeurAttendue + 2) {
    erreurs.push(`${nom}: viewport ${largeur}px, document ${scrollWidth}px, largeur attendue ${largeurAttendue}px`);
  }
  if (!photoChargee) erreurs.push(`${nom}: image principale non chargée`);
  if (!image || !couverture || !lien) {
    erreurs.push(`${nom}: image, couverture ou lien absent`);
    return;
  }
  const mobile = largeurAttendue <= 640;
  const principale = nom.endsWith('-1');
  const contient = (parent, enfant) => enfant.left >= parent.left - 2 && enfant.right <= parent.right + 2 && enfant.top >= parent.top - 2 && enfant.bottom <= parent.bottom + 2;
  if (lien.x < -2 || lien.right > largeurAttendue + 2 || !contient(couverture, lien) || !contient(couverture, image) || image.width <= 0 || image.height <= 0) {
    erreurs.push(`${nom}: image ou titre hors de la couverture`);
  }
  // La PR #130 place le titre à côté de la manchette sur ordinateur,
  // sous l'image sur mobile ; les deux secondaires sont des cartes latérales.
  const ratio = image.width / image.height;
  const proche = (observé, attendu, tolérance=.04) => Math.abs(observé-attendu) <= tolérance;
  if (principale && mobile) {
    if (!proche(image.width / couverture.width, 1, .02) || !proche(ratio, 16/10) ||
        lien.top < image.bottom - 2 || image.height < 130)
      erreurs.push(`${nom}: manchette mobile, photo pleine largeur ou titre sous la photo incorrect`);
  } else if (principale) {
    if (!proche(image.width / couverture.width, .46, .025) || Math.abs(image.height-couverture.height)>3 ||
        lien.left < image.right - 2 || couverture.height < 230)
      erreurs.push(`${nom}: manchette desktop, photo latérale ou titre à droite incorrect`);
  } else {
    if (!proche(ratio, 4/3, .06) || !proche(image.width / couverture.width, .32, .03) ||
        lien.left < image.right - 2)
      erreurs.push(`${nom}: vignette secondaire 4/3 ou titre latéral incorrect`);
  }
}

try {
  for (const largeur of [375, 1440]) {
    const mobile = largeur === 375;
    const page = await browser.newPage({
      viewport: { width: largeur, height: 920 }, deviceScaleFactor: 1,
      isMobile: mobile, hasTouch: mobile, reducedMotion: 'reduce',
    });
    await ouvrirAccueil(page);
    const refus = page.getByRole('button', { name: 'Tout refuser' });
    if (await refus.isVisible()) await refus.click();
    await page.evaluate(() => Promise.race([document.fonts.ready, new Promise(resolve => setTimeout(resolve, 5000))]));
    if (!(await page.evaluate(() => document.fonts.status === 'loaded'))) erreurs.push(`Viewport ${largeur}: polices non chargées après 5 s`);
    const articles = page.locator(selecteurUne + ':visible');
    const nombre = await articles.count();
    if (nombre !== 3) erreurs.push(`Viewport ${largeur}: ${nombre} articles au lieu de trois`);
    const photos = await articles.locator('img').evaluateAll(images => images.map(image => image.getAttribute('src')));
    if (new Set(photos).size !== nombre) erreurs.push(`Viewport ${largeur}: visuels répétés à la une`);
    for (let i = 0; i < nombre; i++) {
      const article = articles.nth(i);
      await article.waitFor();
      await chargerImage(article, `une-${largeur}-${i + 1}`);
      await mesurer(article, `une-${largeur}-${i + 1}`, largeur);
    }
    // Vérifier le contraste réel de chaque libellé, pas seulement la géométrie.
    const rubriques = await articles.locator('.une-rubrique').evaluateAll(elements => {
      const luminance = rgb => {
        const c = rgb.match(/[\d.]+/g).slice(0,3).map(v => Number(v)/255).map(v => v <= .04045 ? v/12.92 : ((v+.055)/1.055)**2.4);
        return .2126*c[0]+.7152*c[1]+.0722*c[2];
      };
      return elements.map(el => {
        const style = getComputedStyle(el), a=luminance(style.color), b=luminance(style.backgroundColor);
        return {texte:el.textContent.trim(), couleur:style.color, fond:style.backgroundColor, contraste:(Math.max(a,b)+.05)/(Math.min(a,b)+.05)};
      });
    });
    resultats.push({nom:`rubriques-${largeur}`, rubriques});
    if (rubriques.length !== nombre || rubriques.some(r => !r.texte || r.contraste < 4.5)) erreurs.push(`Accueil ${largeur}px : rubrique absente ou contraste inférieur à 4,5`);
    await articles.first().scrollIntoViewIfNeeded({timeout:5000});
    await page.screenshot({ path: `${folder}/une-${largeur}.png`, timeout:15000 });

    const recentes = page.locator('.dernieres-publications .articles-illustres > li');
    const nombreRecentes = await recentes.count();
    if (!nombreRecentes) erreurs.push(`Accueil ${largeur}px : aucune publication récente`);
    for (let i=0; i<nombreRecentes; i++) {
      await chargerImage(recentes.nth(i), `recentes-${largeur}-${i+1}`);
    }
    const cartes = await recentes.evaluateAll(elements => {
      return elements.map(el => {
        const image = el.querySelector('img'), lien = el.querySelector('h3 a');
        return { rect: image?.getBoundingClientRect().toJSON(), chargee: image?.naturalWidth > 0,
          src: image?.currentSrc, chemin: lien ? new URL(lien.href).pathname : null };
      });
    });
    const liensUne = await articles.locator('h3 a').evaluateAll(els => els.map(a => new URL(a.href).pathname));
    const chemins = [...liensUne, ...cartes.map(c => c.chemin)];
    const manquants = (attendus ?? []).filter(p => !chemins.includes(p));
    const horsPriorite = attendus?.length ? chemins.slice(0, attendus.length).filter(p => !attendus.includes(p)) : [];
    if (horsPriorite.length) erreurs.push(`Accueil ${largeur}px : articles hors dernière édition dans les premiers emplacements : ${horsPriorite.join(', ')}`);
    if (manquants.length) erreurs.push(`Accueil ${largeur}px : articles du manifeste absents : ${manquants.join(', ')}`);
    if (new Set(chemins).size !== chemins.length || chemins.some(p => !p)) erreurs.push(`Accueil ${largeur}px : liens absents ou répétés`);
    for (const [i,c] of cartes.entries()) {
      if (!c.chargee || !c.rect || c.rect.x < -2 || c.rect.right > largeur + 2 || Math.abs(c.rect.width / c.rect.height - 16/9) > .05)
        erreurs.push(`Accueil ${largeur}px : illustration récente ${i+1} non chargée ou mal dimensionnée`);
    }
    resultats.push({nom:`recentes-${largeur}`, cartes, liensUne, manquants, horsPriorite});
    if (nombreRecentes) await recentes.first().scrollIntoViewIfNeeded();
    await page.screenshot({path:`${folder}/recentes-${largeur}.png`});
    const lienPresse = page.locator('a[href="/revue-de-presse/"]').first();
    if (!(await lienPresse.count())) erreurs.push(`Accueil ${largeur}px : lien revue de presse absent`);
    const response = await page.goto(new URL('/revue-de-presse/', base).href, {waitUntil:'domcontentloaded'});
    if (!response?.ok()) erreurs.push(`Presse ${largeur}px : réponse HTTP invalide`);
    const presse = page.locator('#actualites');
    await presse.waitFor({state:'visible'});
    const items = await presse.locator('.nouvelles > li').evaluateAll(els => els.map(el => ({
      titre: el.querySelector('h3 a')?.innerText, lien: el.querySelector('h3 a')?.href,
      source: el.querySelector('.source')?.innerText, rect: el.getBoundingClientRect().toJSON()
    })));
    if (!items.length && !(await presse.locator('a.secours').isVisible())) erreurs.push(`Presse ${largeur}px : ni références ni état vide explicite`);
    if (items.some(c => !c.titre || !c.source || !c.lien || c.rect.x < -2 || c.rect.right > largeur+2)) erreurs.push(`Presse ${largeur}px : carte incomplète ou débordante`);
    if (new Set(items.map(c=>c.lien)).size !== items.length) erreurs.push(`Presse ${largeur}px : liens dupliqués`);
    if (await page.evaluate(() => document.documentElement.scrollWidth) > largeur+2) erreurs.push(`Presse ${largeur}px : débordement horizontal`);
    resultats.push({nom:`presse-${largeur}`, items});
    await page.screenshot({path:`${folder}/presse-${largeur}.png`});
    const cibleCamey = '/dimitri-camey-perigueux-photo-radar-preuves/11/2026/';
    await page.goto(new URL('/dordogne-dimitri-camey-ouverture-assises/11/2026/',base).href,{waitUntil:'domcontentloaded'});
    try {
      await page.waitForURL(u => u.pathname === cibleCamey,{timeout:10000});
      await page.locator('h1').first().waitFor({state:'visible',timeout:10000});
      resultats.push({nom:`redirection-camey-${largeur}`,ok:true,url:page.url()});
    } catch (e) {
      erreurs.push(`Redirection Camey ${largeur}px : ${page.url()}`);
      resultats.push({nom:`redirection-camey-${largeur}`,ok:false,url:page.url()});
    }
    await page.close();
  }
} catch (e) {
  erreurs.push(`Recette interrompue : ${String(e.stack || e)}`);
  console.error(e);
} finally {
  await browser.close();
  await writeFile(`${folder}/rapport.json`, JSON.stringify({ resultats, erreurs }, null, 2) + '\n');
}
if (erreurs.length) {
  console.error(erreurs.join('\n'));
  process.exitCode = 1;
} else {
  console.log('Accueil vérifié à 375 et 1 440 px : trois articles en Une, publications récentes et revue de presse.');
}
