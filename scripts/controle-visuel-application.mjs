import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { chromium } from 'playwright';
const base=process.env.IC_VISUAL_BASE_URL||'http://127.0.0.1:4321';
const dir='controle-visuel-application';
await mkdir(dir,{recursive:true});
const report=[];
const browser=await chromium.launch();
try{
 for(const [width,height] of [[320,568],[390,844],[430,932],[768,1024],[1024,768],[1440,900]]){
  for(const theme of ['clair','sombre']){
   const context=await browser.newContext({viewport:{width,height},reducedMotion:'reduce',colorScheme:theme==='sombre'?'dark':'light'});
   const page=await context.newPage();
   const errors=[];
   page.on('pageerror',e=>errors.push(e.message));
   try{
    await page.goto(base+'/app/');
    await page.waitForFunction(t=>document.documentElement.dataset.icTheme===t,theme);
    await page.evaluate(t=>localStorage.setItem('ic-theme-v1',t),theme);
    await page.reload();
    await page.waitForFunction(t=>document.documentElement.dataset.icTheme===t,theme);
    async function check(screen,selector){
     await page.locator(selector).waitFor({state:'visible'});
     await page.evaluate(()=>document.fonts.ready);
     const metrics=await page.evaluate(()=>{
      const nav=document.querySelector('nav[aria-label="Navigation principale"]');
      const items=[...nav.querySelectorAll('a')].map(a=>{const r=a.getBoundingClientRect();return {label:a.textContent.trim(),width:r.width,height:r.height,inside:r.left>=-1&&r.right<=innerWidth+1&&r.bottom<=innerHeight+1};});
      const visiblePanels=[...document.querySelectorAll('main>section')].filter(s=>!s.hidden).map(s=>s.id);
      return {viewport:innerWidth,scrollWidth:document.documentElement.scrollWidth,items,visiblePanels,active:nav.querySelectorAll('[aria-current="page"]').length};
     });
     const failures=[];
     if(metrics.scrollWidth>metrics.viewport+1)failures.push('Débordement horizontal');
     if(metrics.items.some(i=>i.width<44||i.height<44||!i.inside))failures.push('Cible de navigation trop petite ou hors écran');
     if(metrics.active!==1||metrics.visiblePanels.length!==1||metrics.visiblePanels[0]!==selector.slice(1))failures.push('État actif ou écran incohérent');
     await page.screenshot({path:dir+'/'+width+'-'+theme+'-'+screen+'.png',animations:'disabled'});
     report.push({width,height,theme,screen,metrics,failures});
    }
    await check('une','#actualites');
    const duplicates=await page.locator('#actualites article:visible').evaluateAll(cards=>cards.filter(c=>c.dataset.vedette==='true').length);
    assert.equal(duplicates,0,'Vedettes répétées dans le fil');
    const next=page.locator('#suivant-app');
    if(await next.isEnabled()){
     await next.click();
     await page.waitForFunction(()=>document.querySelector('[data-slide-cible="1"]')?.getAttribute('aria-current')==='true');
    }
    await page.locator('#nav-rubriques').click();await check('rubriques','#rubriques-app');
    await page.locator('a[href="#juridictions-app"]').first().click();await check('juridictions','#juridictions-app');
    await page.locator('#q-juridictions-app').fill('Paris');
    await page.waitForFunction(()=>[...document.querySelectorAll('[data-juridiction-app]')].some(x=>!x.hidden&&x.textContent.includes('Paris')));
    await page.locator('#nav-audiences').click();await check('audiences','#audiences-app');
    await page.locator('#nav-recherche').click();await check('recherche','#recherche-app');
    await page.locator('#q-app').fill('assises');
    await page.waitForFunction(()=>document.querySelector('#liste-recherche-app li')||document.querySelector('#statut-recherche-app')?.textContent.includes('Aucun article trouvé'),{},{timeout:20000});
    await page.locator('#nav-favoris').click();await check('mon-journal','#favoris');
    await page.locator('nav a[href="/app/"]').click();
    await page.locator('#actualites').waitFor();
    await page.locator('.reglages summary').click();
    await page.locator('#taille-lecture').selectOption('tres-grande');
    await page.waitForFunction(()=>document.documentElement.dataset.lecture==='tres-grande');
    await check('texte-agrandi','#actualites');
   }catch(e){report.push({width,height,theme,failures:[String(e)]});}
   if(errors.length)report.push({width,height,theme,failures:errors});
   await context.close();
  }
 }
}finally{await browser.close();await writeFile(dir+'/rapport.json',JSON.stringify(report,null,2));}
const failures=report.filter(r=>r.failures.length);
console.log(JSON.stringify({scenarios:report.length,anomalies:failures},null,2));
assert.equal(failures.length,0,'Anomalies UI/UX : consulter le rapport et les captures');
