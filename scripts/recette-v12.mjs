import { chromium } from 'playwright';
import AxeBuilder from '@axe-core/playwright';
import { mkdir, writeFile } from 'node:fs/promises';
const base='http://127.0.0.1:4321';
const results=[];
const check=(name,ok,details)=>results.push({name,ok:!!ok,details});
await mkdir('recette-v12',{recursive:true});
const browser=await chromium.launch({args:['--no-sandbox']});
try {
 for(const width of [360,390,768,1024,1440,1920]){
  const context=await browser.newContext({viewport:{width,height:900}});
  const page=await context.newPage();
  for(const path of ['/','/agenda/','/carte/','/app/']){
   const response=await page.goto(base+path,{waitUntil:'load'});
   check(width+path+' HTTP',response?.ok());
   check(width+path+' overflow',await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
   try {
   const axe=await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa']).analyze();
   check(width+path+' axe',!axe.violations.length,axe.violations.map(v=>({id:v.id,impact:v.impact,targets:v.nodes.map(n=>n.target)})));
   } catch(error) { check(width+path+' axe',false,String(error)); }
   await page.keyboard.press('Tab');
   check(width+path+' clavier',await page.evaluate(()=>document.activeElement!==document.body));
   if(path==='/agenda/'){
    await page.locator('#filtre-nature').selectOption('session');
    check(width+' agenda filtre',await page.locator('[data-agenda-ligne][data-nature="role"]:visible').count()===0);
   }
   if(path==='/carte/'){
    check(width+' carte répertoire',await page.locator('#geo-list [data-geo-id]').count()>0);
    check(width+' carte statut',await page.locator('#geo-map-status').count()===1);
   }
   if(path==='/'){
    check(width+' canonical',await page.locator('link[rel=canonical]').count()===1);
    check(width+' images alt',await page.locator('img:not([alt])').count()===0);
   }
  }
  await context.close();
 }
 for(const path of ['/robots.txt','/sitemap.xml','/news-sitemap.xml']){
  const r=await fetch(base+path);
  const body=await r.text();
  check(path,r.ok && (path.endsWith('.xml')? /<(urlset|sitemapindex)\b/.test(body):/User-agent:/i.test(body)));
 }
} finally {
 await browser.close();
 await writeFile('recette-v12/resultats.json',JSON.stringify(results,null,2));
}
if(results.some(r=>!r.ok)) process.exitCode=1;
