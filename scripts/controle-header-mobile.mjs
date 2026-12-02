import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { chromium, webkit, devices } from 'playwright';
const base=process.env.IC_VISUAL_BASE_URL || 'http://127.0.0.1:4321';
const dir='controle-header-mobile';
await mkdir(dir,{recursive:true});
const results=[];
const profiles=[... [320,375,411,1440].map(width=>({name:'chromium-'+width,engine:chromium,options:{viewport:{width,height:900},deviceScaleFactor:1}})),{name:'pixel-7',engine:chromium,options:devices['Pixel 7']},{name:'iphone-13',engine:webkit,options:devices['iPhone 13']}];
for(const profile of profiles){
 const browser=await profile.engine.launch();
 try{
  for(const path of ['/','/app/']){
   const context=await browser.newContext({...profile.options,reducedMotion:'no-preference',serviceWorkers:'block'});
   const page=await context.newPage();
   const name=profile.name+(path==='/'?'-site':'-app');
   const row={name,errors:[]};results.push(row);
   try{
    const id=path==='/'?'ouverture-journal':'intro-app';
    await page.addInitScript(id=>{
      window.__introEvents=[];
      new MutationObserver(records=>{for(const r of records){if(r.type==='attributes'&&r.target.id===id)window.__introEvents.push({hidden:r.target.hidden,t:performance.now()});}}).observe(document,{subtree:true,attributes:true,attributeFilter:['hidden']});
    },id);
    await page.goto(base+path,{waitUntil:'domcontentloaded'});
    await page.waitForFunction(()=>window.__introEvents.some(e=>!e.hidden),{},{timeout:5000});
    row.intro=await page.locator('#'+id).evaluate(el=>({pointerEvents:getComputedStyle(el).pointerEvents,duration:parseFloat(getComputedStyle(el).animationDuration),visible:!el.hidden}));
    assert.equal(row.intro.pointerEvents,'none');
    const mobile=await page.evaluate(()=>matchMedia('(max-width:40rem)').matches);
    assert.ok(row.intro.duration<=(mobile||path==='/app/'?1.8:2.7)+.01,'Durée excessive');
    await page.screenshot({path:dir+'/'+name+'-intro.png',animations:'allow'});
    await page.locator('#'+id).waitFor({state:'hidden',timeout:4500});
    row.events=await page.evaluate(()=>window.__introEvents);
    const start=row.events.find(e=>!e.hidden),end=row.events.find(e=>e.hidden&&e.t>=start.t);
    assert.ok(end&&end.t-start.t<=(mobile||path==='/app/'?2200:3100),'Introduction trop longue');
    await page.evaluate(()=>document.fonts.ready);
    row.layout=await page.evaluate(({path,mobile})=>{
      const selectors=path==='/'?['header','.manchette-identite','.marque a','.signature','.manchette-promesse','.services-edition','.edition-date','.reseaux-entete','.liens-entete','.recherche-entete','.espace-entete','.bande-navigation-interieur',...(mobile?['.journal-mobile-tabs']:[])]:['header','.brand','header p',...(mobile?['.app-manchette-photo']:[]),'main','nav[aria-label="Navigation principale"]'];
      const boxes=selectors.map(s=>{const el=document.querySelector(s);if(!el)return {s,missing:true};const r=el.getBoundingClientRect();return {s,x:r.x,right:r.right,width:r.width,height:r.height,scroll:el.scrollWidth,client:el.clientWidth};});
      const photo=document.querySelector(path==='/'?'.manchette-accueil':'.app-manchette-photo');
      return {viewport:innerWidth,document:document.documentElement.scrollWidth,body:document.body.scrollWidth,boxes,photo:photo?getComputedStyle(photo,path==='/'?'::before':null).backgroundImage:null};
    },{path,mobile});
    await page.screenshot({path:dir+'/'+name+'-header.png',animations:'disabled'});
    assert.ok(row.layout.document<=row.layout.viewport+1&&row.layout.body<=row.layout.viewport+1,'Débordement horizontal de la page');
    for(const box of row.layout.boxes){assert.ok(!box.missing&&box.width>0&&box.height>0,box.s+' absent ou invisible');assert.ok(box.x>=-1&&box.right<=row.layout.viewport+1,box.s+' hors écran');assert.ok(box.scroll<=box.client+2,box.s+' contenu débordant');}
    if(mobile){assert.ok(row.layout.photo&&row.layout.photo.includes('url('),'Photo absente');const url=row.layout.photo.match(/url\(["']?(.*?)["']?\)/)?.[1];assert.ok(url);assert.ok(await page.evaluate(async url=>{const img=new Image();img.src=url;try{await img.decode();return img.naturalWidth>0}catch{return false}},url),'Photo non chargée');}
    await page.reload({waitUntil:'load'});
    await page.waitForTimeout(1000);
    assert.equal(await page.evaluate(()=>window.__introEvents.some(e=>!e.hidden)),false,'Introduction répétée dans la session');
    const reduced=await browser.newContext({...profile.options,reducedMotion:'reduce',serviceWorkers:'block'});
    try{const p=await reduced.newPage();await p.goto(base+path,{waitUntil:'load'});await p.waitForTimeout(1000);assert.equal(await p.locator('#'+id).isVisible(),false,'Mouvement réduit ignoré');assert.equal(await p.evaluate(()=>sessionStorage.getItem('ic-ouverture-v1')),null);}finally{await reduced.close()}
   }catch(e){row.errors.push(String(e));await page.screenshot({path:dir+'/'+name+'-echec.png'}).catch(()=>{});}
   finally{await context.close();await writeFile(dir+'/rapport.json',JSON.stringify(results,null,2));}
  }
 }finally{await browser.close()}
}
console.log(JSON.stringify(results,null,2));
assert.equal(results.filter(r=>r.errors.length).length,0,'Échecs de recette mobile');
