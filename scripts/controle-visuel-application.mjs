import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { chromium } from 'playwright';
const base=process.env.IC_VISUAL_BASE_URL||'http://127.0.0.1:4321';
const dir='controle-visuel-application';
await mkdir(dir,{recursive:true});
const report=[];
const browser=await chromium.launch();
try{
 for(const [width,height] of [[320,568],[360,800],[375,812],[390,844],[411,891],[430,932],[768,1024],[1024,768],[1440,900]]){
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
    // La Une de l'application est documentaire, locale et créditée,
    // comme celle du site. Éviter la régression des illustrations générées.
    const vedettes=await page.locator('.carrousel-slide').evaluateAll(slides=>slides.map(slide=>{
      const img=slide.querySelector('img'), credit=slide.querySelector('.credit')?.textContent?.trim()||'';
      return {src:img?.getAttribute('src')||'',alt:img?.alt||'',credit};
    }));
    assert.equal(vedettes.length,3,'Trois vedettes attendues');
    assert.equal(new Set(vedettes.map(x=>x.src)).size,3,'Photos de Une dupliquées');
    assert.ok(vedettes.every(x=>x.src.startsWith('/')&&!x.src.startsWith('//')&&x.alt&&x.credit&&!/g[ée]n[ée]r[ée]|visuel cr[ée][ée]|croquis|dessin|tableau historique|page de titre|num[ée]risation|illustration graphique/iu.test(x.alt+' '+x.credit)),'Une de l’application non documentaire ou crédit absent');
    assert.ok(await page.locator('.carrousel-slide img').first().evaluate(async img=>{try{await img.decode();return img.complete&&img.naturalWidth>0}catch{return false}}),'Photo principale non décodée');
    if(width<=640){
     const contrastes=await page.locator('nav[aria-label="Navigation principale"] a').evaluateAll(nodes=>{
      const rgb=value=>value.match(/[\d.]+/g).slice(0,3).map(Number);
      const luminance=channels=>channels.map(c=>{const s=c/255;return s<=.04045?s/12.92:((s+.055)/1.055)**2.4;}).reduce((sum,c,i)=>sum+c*[.2126,.7152,.0722][i],0);
      return nodes.map(el=>{
       const fg=getComputedStyle(el).color;
       let bg='rgb(255,255,255)';
       for(let p=el;p;p=p.parentElement){const c=getComputedStyle(p).backgroundColor;if(c!=='transparent'&&!/^rgba\([^)]*,\s*0\)$/.test(c)){bg=c;break;}}
       const a=luminance(rgb(fg)),b=luminance(rgb(bg));
       return {texte:el.textContent.trim(),fg,bg,ratio:(Math.max(a,b)+.05)/(Math.min(a,b)+.05)};
      });
     });
     report.at(-1).contrastesNavigation=contrastes;
     if(contrastes.some(x=>!Number.isFinite(x.ratio)||x.ratio<4.5))report.at(-1).failures.push('Contraste AA de la navigation mobile insuffisant');
    }
    const duplicates=await page.locator('#actualites article:visible').evaluateAll(cards=>cards.filter(c=>c.dataset.vedette==='true').length);
    assert.equal(duplicates,0,'Vedettes répétées dans le fil');
    const next=page.locator('#suivant-app');
    if(await next.isEnabled()){
     await next.click();
     await page.waitForFunction(()=>document.querySelector('[data-slide-cible="1"]')?.getAttribute('aria-current')==='true');
    }
    await page.locator('#nav-rubriques').click();
    await check('rubriques','#rubriques-app');
    const contrastes=await page.locator('#rubriques-app .explorer a strong').evaluateAll(nodes=>{
      const rgb=value=>value.match(/[\d.]+/g).slice(0,3).map(Number);
      const luminance=channels=>channels.map(c=>{const s=c/255;return s<=.04045?s/12.92:((s+.055)/1.055)**2.4;}).reduce((sum,c,i)=>sum+c*[.2126,.7152,.0722][i],0);
      return nodes.map(el=>{
        const fg=getComputedStyle(el).color;
        let bg='rgb(255,255,255)';
        for(let p=el;p;p=p.parentElement){const c=getComputedStyle(p).backgroundColor;if(c!=='transparent'&&!/^rgba\([^)]*,\s*0\)$/.test(c)){bg=c;break;}}
        const a=luminance(rgb(fg)),b=luminance(rgb(bg));
        return {titre:el.textContent,fg,bg,ratio:(Math.max(a,b)+.05)/(Math.min(a,b)+.05)};
      });
    });
    const scenario=report.at(-1);
    scenario.contrastes=contrastes;
    if(!contrastes.length||contrastes.some(c=>c.ratio<4.5))scenario.failures.push('Contraste des titres de rubrique inférieur à 4,5:1');
    await page.locator('a[href="#juridictions-app"]').first().click();await check('juridictions','#juridictions-app');
    await page.locator('#q-juridictions-app').fill('Paris');
    await page.waitForFunction(()=>[...document.querySelectorAll('[data-juridiction-app]')].some(x=>!x.hidden&&x.textContent.includes('Paris')));
    await page.locator('#nav-audiences').click();await check('audiences','#audiences-app');
    await page.locator('#nav-recherche').click();await check('recherche','#recherche-app');
    await page.locator('#q-app').fill('assises');
    await page.waitForFunction(()=>document.querySelector('#liste-recherche-app li')||document.querySelector('#statut-recherche-app')?.textContent.includes('Aucun article trouvé'),{},{timeout:20000});
    await page.locator('#nav-favoris').click();await check('mon-journal','#favoris');
    await page.locator('#favoris .reglages summary').click();
    await page.locator('#taille-lecture').selectOption('tres-grande');
    await page.waitForFunction(()=>document.documentElement.dataset.lecture==='tres-grande');
    await page.locator('nav a[href="/app/"]').click();
    await page.locator('#actualites').waitFor();
    await page.waitForFunction(()=>window.scrollY<=1 &&
      document.querySelector('header').getBoundingClientRect().top>=-1 &&
      document.querySelector('nav a[href="/app/"]').getAttribute('aria-current')==='page');
    if(width<=350){
     const textes=await page.locator('#nav-rubriques,#nav-audiences,#nav-recherche').evaluateAll(liens=>liens.map(lien=>{
      const texte=[...lien.childNodes].find(n=>n.nodeType===Node.TEXT_NODE&&n.textContent.trim());
      const mesure=document.createRange();
      mesure.selectNodeContents(texte);
      return mesure.getClientRects().length;
     }));
     assert.deepEqual(textes,[1,1,1],'Libellés de navigation coupés au milieu d’un mot');
    }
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

