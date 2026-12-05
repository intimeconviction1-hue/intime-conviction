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
   check(width+path+' axe',!axe.violations.length,axe.violations.map(v=>({id:v.id,impact:v.impact,targets:v.nodes.map(n=>n.target),nodes:v.nodes.map(n=>({html:n.html,any:n.any,all:n.all,none:n.none,failureSummary:n.failureSummary}))})));
   } catch(error) { check(width+path+' axe',false,String(error)); }
   await page.keyboard.press('Tab');
   check(width+path+' clavier',await page.evaluate(()=>document.activeElement!==document.body));
   check(width+path+' focus visible',await page.evaluate(()=>{const e=document.activeElement;return !!e && e!==document.body && e.getBoundingClientRect().width>0;}));
   if(path==='/agenda/'){
    await page.locator('#filtre-nature').selectOption('session');
    check(width+' agenda filtre',await page.locator('[data-agenda-ligne][data-nature="role"]:visible').count()===0);
   }
   if(path==='/carte/'){
    const session=await context.newCDPSession(page);
    const tree=await session.send('Accessibility.getFullAXTree');
    const points=await page.locator('.map-point').evaluateAll(es=>es.map(e=>({html:e.outerHTML,text:e.textContent,aria:e.getAttribute('aria-label'),labels:[...e.querySelectorAll('text')].map(t=>t.textContent)})));
    await writeFile('recette-v12/axe-svg-'+width+'.json',JSON.stringify({points,links:tree.nodes.filter(n=>n.role?.value==='link').map(n=>({name:n.name,backendDOMNodeId:n.backendDOMNodeId}))},null,2));
    await session.detach();
    check(width+' carte répertoire',await page.locator('#geo-list [data-geo-id]').count()>0);
    check(width+' carte statut',await page.locator('#geo-map-status').count()===1);
    const region=page.locator('.geo-controls select').first();
    const options=await region.locator('option').evaluateAll(os=>os.map(o=>o.value).filter(Boolean));
    if(options.length){await region.selectOption(options[0]);check(width+' filtre territorial',await page.locator('#geo-list [data-geo-id]:visible').count()>0);await region.selectOption('');}else check(width+' filtre territorial',false);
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
 const news=await fetch(base+'/news-sitemap.xml');
 const xml=await news.text();
 const urls=[...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m=>m[1]);
 check('Google Actualités URLs',news.ok && urls.length>0);
 const page=await browser.newPage();
 for(const url of urls.slice(0,5)){
  await page.goto(base+new URL(url).pathname);
  const data=await page.locator('script[type="application/ld+json"]').allTextContents();
  const nodes=data.flatMap(t=>{try{const x=JSON.parse(t);return x['@graph']||[x];}catch{return [];}});
  check('NewsArticle '+new URL(url).pathname,nodes.some(n=>[n['@type']].flat().includes('NewsArticle')&&n.headline&&n.datePublished&&n.image));
 }
 await page.close();
 const headers=(await fetch(base)).headers;
 results.push({name:'En-têtes sécurité preview (informatif)',ok:true,details:Object.fromEntries(['content-security-policy','x-content-type-options','referrer-policy','strict-transport-security','permissions-policy'].map(k=>[k,headers.get(k)]))});
} finally {
 await browser.close();
 await writeFile('recette-v12/resultats.json',JSON.stringify(results,null,2));
}
if(results.some(r=>!r.ok)) process.exitCode=1;
