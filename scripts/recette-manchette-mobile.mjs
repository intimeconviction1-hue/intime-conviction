import { chromium } from 'playwright';
import { mkdir, writeFile } from 'node:fs/promises';
await mkdir('recette-manchette',{recursive:true});
const browser=await chromium.launch();
const result=[];
try{
 for(const width of [320,375,390,412,430,1440]){
  const page=await browser.newPage({viewport:{width,height:900},deviceScaleFactor:1,reducedMotion:'reduce'});
  await page.route(/google-analytics|googletagmanager/,r=>r.abort());
  await page.goto('http://127.0.0.1:4321/',{waitUntil:'domcontentloaded'});
  await page.evaluate(()=>document.fonts.ready);
  await page.screenshot({path:'recette-manchette/'+width+'.png'});
  const data=await page.evaluate(()=>{
   const el=document.querySelector('.manchette-identite .marque a');
   const rect=el?.getBoundingClientRect();
   const credit=document.querySelector('.manchette-credit');
   const cr=credit?.getBoundingClientRect();
   const inView=r=>!!r&&r.width>0&&r.height>0&&r.left>=-1&&r.right<=innerWidth+1&&r.top>=-1&&r.bottom<=innerHeight+1;
   return {overflow:document.documentElement.scrollWidth>innerWidth+1,titre:el?.textContent?.trim(),titreVisible:inView(rect),creditVisible:!credit||inView(cr),photo:getComputedStyle(document.querySelector('.manchette-accueil'),'::before').backgroundImage!=='none'};
  });
  result.push({width,...data});await page.close();
 }
}finally{await browser.close();await writeFile('recette-manchette/rapport.json',JSON.stringify(result,null,2));}
console.log(JSON.stringify(result));
if(result.some(r=>r.overflow||!r.titreVisible||!r.creditVisible||!r.photo))throw Error('Manchette non conforme');
