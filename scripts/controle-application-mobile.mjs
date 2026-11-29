import assert from 'node:assert/strict';
import { chromium, webkit, devices } from 'playwright';
const base = process.env.IC_VISUAL_BASE_URL || 'http://127.0.0.1:4321';
for (const [name, engine, device] of [['Android', chromium, 'Pixel 7'], ['iPhone', webkit, 'iPhone 13']]) {
  const browser = await engine.launch();
  try {
    const context = await browser.newContext({...devices[device], serviceWorkers:'allow'});
    const page = await context.newPage();
    await page.goto(base + '/app/');
    await page.locator('.favori').first().waitFor();
    assert.equal(await page.locator('link[rel=manifest]').getAttribute('href'), '/app.webmanifest');
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), 'Débordement horizontal');
    const title = await page.locator('.favori').first().getAttribute('data-title');
    await page.locator('.favori').first().click();
    await page.locator('#nav-favoris').click();
    await page.locator('#liste-favoris li').first().waitFor();
    assert.equal(await page.locator('#liste-favoris li a').first().textContent(), title);
    await page.reload();
    await page.locator('#liste-favoris li').first().waitFor();
    if (await page.locator('.reglages summary').count()) await page.locator('.reglages summary').click();
    await page.locator('#taille-lecture').selectOption('tres-grande');
    await page.waitForFunction(() => localStorage.getItem('ic-taille-lecture-v1') === 'tres-grande');
    await page.locator('#liste-favoris li a').first().click();
    await page.locator('#mode-lecture').waitFor();
    await page.waitForFunction(() => document.querySelector('#taille-texte')?.value === 'tres-grande');
    assert.equal(await page.locator('#taille-texte').inputValue(), 'tres-grande');
    assert.equal(await page.locator('#mode-lecture').getAttribute('aria-pressed'), 'true');
    await page.locator('#telecharger-article').click();
    await page.waitForFunction(() => document.querySelector('#statut-hors-ligne')?.textContent?.includes('enregistrée'));
    await page.goto(base + '/app/hors-connexion.html');
    await page.locator('#copies li').first().waitFor();
    await page.locator('#copies li button').first().click();
    assert.ok((await page.locator('#texte').textContent()).includes(title));
    if (name === 'Android') {
      await page.goto(base + '/app/');
      await page.evaluate(async () => { await navigator.serviceWorker.ready; });
      await page.reload();
      await page.waitForFunction(() => !!navigator.serviceWorker.controller);
      await context.setOffline(true);
      await page.goto(base + '/app/');
      await page.locator('#copies li').first().waitFor();
      await page.locator('#copies li button').first().click();
      assert.ok((await page.locator('#texte').textContent()).includes(title));
      await context.setOffline(false);
    }
    await page.locator('#copies li button').nth(1).click();
    assert.equal(await page.locator('#copies li').count(), 0);
    console.log(name + ' : parcours PWA validé');
    await context.close();
  } finally { await browser.close(); }
}
