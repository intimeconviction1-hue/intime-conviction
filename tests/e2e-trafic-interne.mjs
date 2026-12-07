import assert from 'node:assert/strict';
import { chromium } from 'playwright';

const url = new URL(process.env.TEST_SITE_URL || 'http://localhost:4321/');
const GA = 'G-LBH06QWG2R';
const key = 'ic:analytics:internal:v1';
const consent = 'ic:analytics:consent:v1';
const browser = await chromium.launch({headless:true});
async function scenario(viewport, automate, run) {
  const context = await browser.newContext({viewport});
  const requests = [];
  try {
    await context.route(/(googletagmanager\.com|google-analytics\.com|analytics\.google\.com)/, async route => {
      requests.push(route.request().url());
      await route.fulfill({status:200,contentType:'application/javascript',body:'// test hors collecte'});
    });
    if (!automate) await context.addInitScript(() => Object.defineProperty(navigator,'webdriver',{get:()=>false}));
    const page = await context.newPage();
    await run(page, requests);
  } finally { await context.close(); }
}
async function assertExcluded(page, requests) {
  await page.waitForFunction(id => window['ga-disable-'+id] === true, GA);
  assert.equal(await page.locator('script[src*="googletagmanager.com"]').count(),0);
  assert.equal(requests.length,0);
  assert.equal(await page.evaluate(()=> (window.dataLayer||[]).length),0);
}
try {
  for (const viewport of [{width:1440,height:900},{width:390,height:844}]) {
    // David : même un consentement préexistant ne doit jamais déclencher GA.
    await scenario(viewport,false,async(page,requests)=>{
      await page.addInitScript(({consent})=>localStorage.setItem(consent,JSON.stringify({value:'accepter',at:Date.now()})),{consent});
      const activate=new URL(url); activate.searchParams.set('ic-mode-interne','1');
      await page.goto(activate.href);
      await assertExcluded(page,requests);
      assert.equal(await page.evaluate(k=>localStorage.getItem(k),key),'1');
      assert(!new URL(page.url()).searchParams.has('ic-mode-interne'));
      await page.reload();
      await assertExcluded(page,requests);
      await page.goto(new URL('/agenda/',url).href);
      await assertExcluded(page,requests);
      // Le cookie de secours doit protéger lorsque localStorage a été effacé.
      await page.evaluate(k=>localStorage.removeItem(k),key);
      await page.reload();
      await assertExcluded(page,requests);
      await page.locator('#gestion-confidentialite').click();
      await page.getByRole('button',{name:'Tout accepter'}).click();
      await assertExcluded(page,requests);
    });
    // Robot non modifié : aucun chargement même avec consentement.
    await scenario(viewport,true,async(page,requests)=>{
      await page.addInitScript(({consent})=>localStorage.setItem(consent,JSON.stringify({value:'accepter',at:Date.now()})),{consent});
      await page.goto(url.href);
      await assertExcluded(page,requests);
    });
    if (process.env.TEST_EXISTING_PRODUCTION !== '1') {
      // Audit : même si webdriver est masqué, la collecte est neutralisée.
      await scenario(viewport,false,async(page,requests)=>{
        await page.addInitScript(({consent})=>localStorage.setItem(consent,JSON.stringify({value:'accepter',at:Date.now()})),{consent});
        const activate = new URL(url); activate.searchParams.set('ic-mode-audit','1');
        await page.goto(activate.href);
        await assertExcluded(page,requests);
        assert(!new URL(page.url()).searchParams.has('ic-mode-audit'));
        assert.equal(await page.evaluate(()=>sessionStorage.getItem('ic:analytics:audit:v1')),'1');
        assert.equal(await page.evaluate(k=>localStorage.getItem(k),key),null,'Un audit ne doit pas rendre le navigateur interne durablement');
        await page.reload();
        await assertExcluded(page,requests);
        await page.goto(new URL('/agenda/',url).href);
        await assertExcluded(page,requests);
        await page.evaluate(()=>sessionStorage.removeItem('ic:analytics:audit:v1'));
        await page.reload();
        await page.waitForFunction(()=>!!document.querySelector('script[src*="googletagmanager.com/gtag/js"]'));
        assert.notEqual(await page.evaluate(id=>window['ga-disable-'+id],GA),true,'Le mode audit doit être réversible en fin de session');
      });
      // Aperçu Vercel synthétique : aucun réseau vers l'hôte fictif ni vers GA.
      await scenario(viewport,false,async(page,requests)=>{
        await page.addInitScript(({consent})=>localStorage.setItem(consent,JSON.stringify({value:'accepter',at:Date.now()})),{consent});
        const preview = 'https://ic-audience-preview.vercel.app';
        await page.context().route(preview+'/**',async route=>{
          const u = new URL(route.request().url());
          const local = new URL(u.pathname+u.search,url);
          const response = await route.fetch({url:local.href});
          await route.fulfill({response});
        });
        await page.goto(preview+'/');
        await assertExcluded(page,requests);
        assert.equal(await page.evaluate(k=>localStorage.getItem(k),key),null);
      });
      console.log('OK '+viewport.width+' : audit explicite réversible, persistance de session, aperçu Vercel exclu.');
    }
    // Lecteur ordinaire : le consentement est toujours nécessaire et fonctionne.
    await scenario(viewport,false,async(page,requests)=>{
      await page.goto(url.href);
      await page.locator('#consentement-editorial').waitFor({state:'visible'});
      assert.equal(requests.length,0);
      await page.getByRole('button',{name:'Tout accepter'}).click();
      await page.waitForFunction(()=>!!document.querySelector('script[src*="googletagmanager.com/gtag/js"]'));
      await page.waitForFunction(()=> (window.dataLayer||[]).some(e=>e[0]==='event'&&e[1]==='page_view'));
      assert.notEqual(await page.evaluate(id=>window['ga-disable-'+id],GA),true);
      assert.equal(await page.evaluate(k=>localStorage.getItem(k),key),null);
    });
    console.log('OK '+viewport.width+' : appareil interne, persistance, cookie de secours, robot, lecteur ordinaire.');
  }
} finally { await browser.close(); }
