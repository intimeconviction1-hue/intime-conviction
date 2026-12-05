import { chromium } from 'playwright';
import { mkdir, writeFile } from 'node:fs/promises';
const dir = 'recette-lighthouse';
await mkdir(dir,{recursive:true});
const browser = await chromium.launch({args:['--no-sandbox']});
try {
  const context = await browser.newContext({viewport:{width:375,height:812},isMobile:true,deviceScaleFactor:2,hasTouch:true});
  const page = await context.newPage();
  const cdp = await context.newCDPSession(page);
  await cdp.send('Emulation.setCPUThrottlingRate',{rate:4});
  await cdp.send('Profiler.enable');
  await cdp.send('Profiler.start');
  await page.goto('http://127.0.0.1:4321/',{waitUntil:'load'});
  await page.waitForTimeout(3000);
  const {profile} = await cdp.send('Profiler.stop');
  await writeFile(dir+'/mobile.cpuprofile',JSON.stringify(profile));
  const totals = new Map();
  for(let i=0;i<(profile.samples||[]).length;i++){
    const id=profile.samples[i];
    totals.set(id,(totals.get(id)||0)+(profile.timeDeltas?.[i]||0));
  }
  const top=profile.nodes.map(n=>({...n.callFrame,selfMs:(totals.get(n.id)||0)/1000})).filter(n=>n.selfMs>0).sort((a,b)=>b.selfMs-a.selfMs).slice(0,20);
  await writeFile(dir+'/cpu-top20.json',JSON.stringify(top,null,2));
  await page.goto('http://127.0.0.1:4321/app/',{waitUntil:'load'});
  await page.evaluate(async()=>{await navigator.serviceWorker.register('/app-sw.js');});
  await page.waitForFunction(()=>navigator.serviceWorker.ready.then(r=>!!r.active),{},{timeout:20000});
  await page.reload();
  await page.waitForFunction(()=>!!navigator.serviceWorker.controller);
  await context.setOffline(true);
  await page.reload({waitUntil:'domcontentloaded'});
  const body=await page.locator('body').innerText();
  if(!/connexion/i.test(body)) throw new Error('Page hors connexion absente');
  await writeFile(dir+'/pwa.json',JSON.stringify({offline:true,serviceWorker:true}));
} finally { await browser.close(); }
