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
  // Trace distincte du profil CPU : mesurer le rendu et les déplacements au scroll.
  const events = [];
  cdp.on('Tracing.dataCollected', ({value}) => events.push(...value));
  await page.addInitScript(() => {
    window.__icShifts = [];
    new PerformanceObserver(list => {
      for (const e of list.getEntries()) if (!e.hadRecentInput)
        window.__icShifts.push({value:e.value,startTime:e.startTime});
    }).observe({type:'layout-shift',buffered:true});
  });
  await cdp.send('Tracing.start',{categories:'devtools.timeline,blink.user_timing',transferMode:'ReportEvents'});
  await page.reload({waitUntil:'load'});
  for(let i=0;i<30;i++){
    const end=await page.evaluate(()=>{window.scrollBy(0,600);return scrollY+innerHeight>=document.documentElement.scrollHeight-2;});
    await page.waitForTimeout(150);
    if(end) break;
  }
  await page.waitForTimeout(500);
  const shifts=await page.evaluate(()=>window.__icShifts);
  let cls=0, sum=0, start=-Infinity, last=-Infinity;
  for(const e of shifts){
    if(e.startTime-last>=1000||e.startTime-start>=5000){sum=0;start=e.startTime;}
    sum+=e.value;last=e.startTime;cls=Math.max(cls,sum);
  }
  const done=new Promise(resolve=>cdp.once('Tracing.tracingComplete',resolve));
  await cdp.send('Tracing.end');await done;
  const layout=events.filter(e=>['Layout','RecalculateStyles','UpdateLayoutTree'].includes(e.name)&&e.ph==='X');
  await writeFile(dir+'/layout-trace.json',JSON.stringify(layout));
  await writeFile(dir+'/scroll-cls.json',JSON.stringify({cls,shifts,layoutMs:layout.reduce((s,e)=>s+(e.dur||0)/1000,0)}));
  if(cls>0.05) throw new Error('CLS au défilement supérieur à 0.05: '+cls);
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
