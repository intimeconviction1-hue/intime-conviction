import { chromium } from 'playwright';
import { mkdir, writeFile, readFile } from 'node:fs/promises';
import { setTimeout as attendre } from 'node:timers/promises';

const base = process.env.IC_VISUAL_BASE_URL ?? 'https://www.intimeconviction.fr';
const folder = 'controle-mobile-accueil';
const resultats = [];
const erreurs = [];
const attendus = process.env.IC_PUBLICATION_MANIFEST ? JSON.parse(await readFile(process.env.IC_PUBLICATION_MANIFEST, 'utf8')).paths : null;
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
    if (response?.ok() && await page.locator('.une-reportages > article:not([hidden])').count() === 3) return;
    await attendre(5_000);
  } while (Date.now() < fin);
  throw new Error('La nouvelle une n’est pas disponible sur le site public.');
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
  if (Math.abs(image.width - couverture.width) > 2 || lien.x < -2 || lien.right > largeurAttendue + 2) {
    erreurs.push(`${nom}: image ou titre mal aligné`);
  }
  if (Math.abs(image.width / image.height - 16 / 10) > .04 || lien.y < image.bottom - 2) {
    erreurs.push(`${nom}: dimensions de la photo ou position du titre inattendues`);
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
    await page.evaluate(() => document.fonts.ready);
    const articles = page.locator('.une-reportages > article');
    const nombre = await articles.count();
    if (nombre !== 3) erreurs.push(`Viewport ${largeur}: ${nombre} articles au lieu de trois`);
    const photos = await articles.locator('img').evaluateAll(images => images.map(image => image.getAttribute('src')));
    if (new Set(photos).size !== nombre) erreurs.push(`Viewport ${largeur}: visuels répétés à la une`);
    for (let i = 0; i < nombre; i++) {
      const article = articles.nth(i);
      await article.waitFor();
      await article.locator('img').evaluate(image => image.decode());
      await mesurer(article, `une-${largeur}-${i + 1}`, largeur);
    }
    await page.screenshot({ path: `${folder}/une-${largeur}.png` });

    const recentes = page.locator('.dernieres-publications .articles-illustres > li');
    const nombreRecentes = await recentes.count();
    if (!nombreRecentes) erreurs.push(`Accueil ${largeur}px : aucune publication récente`);
    const cartes = await recentes.evaluateAll(async elements => {
      await Promise.allSettled(elements.map(el => el.querySelector('img')?.decode()));
      return elements.map(el => {
        const image = el.querySelector('img'), lien = el.querySelector('h3 a');
        return { rect: image?.getBoundingClientRect().toJSON(), chargee: image?.naturalWidth > 0,
          src: image?.currentSrc, chemin: lien ? new URL(lien.href).pathname : null };
      });
    });
    const liensUne = await articles.locator('h3 a').evaluateAll(els => els.map(a => new URL(a.href).pathname));
    const chemins = [...liensUne, ...cartes.map(c => c.chemin)];
    const manquants = (attendus ?? []).filter(p => !chemins.includes(p));
    if (manquants.length) erreurs.push(`Accueil ${largeur}px : articles du manifeste absents : ${manquants.join(', ')}`);
    if (new Set(chemins).size !== chemins.length || chemins.some(p => !p)) erreurs.push(`Accueil ${largeur}px : liens absents ou répétés`);
    for (const [i,c] of cartes.entries()) {
      if (!c.chargee || !c.rect || c.rect.x < -2 || c.rect.right > largeur + 2 || Math.abs(c.rect.width / c.rect.height - 16/9) > .05)
        erreurs.push(`Accueil ${largeur}px : illustration récente ${i+1} non chargée ou mal dimensionnée`);
    }
    resultats.push({nom:`recentes-${largeur}`, cartes, liensUne, manquants});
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
    await page.close();
  }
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
