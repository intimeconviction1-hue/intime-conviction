import { chromium, firefox, webkit } from 'playwright';
import { mkdir, writeFile } from 'node:fs/promises';
const base = process.env.IC_VISUAL_BASE_URL ?? 'http://127.0.0.1:4321';
const dir = 'controle-inter-navigateurs';
await mkdir(dir,{recursive:true});
const resultats=[], erreurs=[];
for (const [nom,moteur] of Object.entries({chromium,firefox,webkit})) {
  const browser=await moteur.launch({headless:true});
  try {
    for (const width of [375,768,1440]) {
      for(const route of ['/','/carte/','/annuaire/','/assister/','/agenda/','/archives/','/recherche/','/dossiers/','/archives/presse/']) {
          const label=nom+'-'+width+'-'+(route.replaceAll('/','-').replace(/^-|-$/g,'')||'accueil');
          // Un contexte neuf par URL empêche un plantage de contaminer les tests suivants.
          const page=await browser.newPage({viewport:{width,height:900},reducedMotion:'reduce'});
          const exceptions=[];
          page.on('crash',()=>exceptions.push('Page crashed'));
          const listener=e=>exceptions.push(e.message);
          page.on('pageerror',listener);
          try {
            const response=await page.goto(new URL(route,base).href,{waitUntil:'load',timeout:45000});
            if(!response?.ok()) throw Error('HTTP '+response?.status());
            const refus=page.getByRole('button',{name:'Tout refuser'});
            if(await refus.isVisible()) await refus.click();
            await page.evaluate(()=>document.fonts.ready);
            const dimensions=await page.evaluate(()=>({client:document.documentElement.clientWidth,scroll:document.documentElement.scrollWidth}));
            if(dimensions.scroll>dimensions.client+2) throw Error('Débordement horizontal');
            const menu=page.locator('.navigation-bouton-rubriques');
            if(await menu.isVisible()){
              await menu.focus();
              await page.keyboard.press('Enter');
              if(await menu.getAttribute('aria-expanded')!=='true') throw Error('Menu clavier inactif');
              await page.keyboard.press('Escape');
              if(await menu.getAttribute('aria-expanded')!=='false') throw Error('Menu clavier non refermé');
            }
            // Contrôle de contraste des surfaces unies sur mobile (WCAG AA).
            // L'ancienne manchette claire sur papier passait les seuls tests de géométrie.
            const contrastes = width<=640 ? await page.evaluate((accueil)=>{
              const selectors=[
                ...(accueil?['.barre-services .edition-date','.barre-services .reseaux-entete a','.barre-services .recherche-entete input','.barre-services .recherche-entete button']:['.identite-journal .marque a','.identite-journal .marque-conviction','.identite-journal .signature','.identite-meta .edition-date','.identite-meta .reseaux-entete a','.barre .recherche-entete input','.barre .recherche-entete button']),
                '.navigation-bouton-rubriques','.navigation-acces-mobile','.journal-mobile-tabs a'
              ];
              const rgb=value=>{const parts=value.match(/[\d.]+/g);return parts?.slice(0,3).map(Number)??[];};
              const luminance=channels=>channels.map(c=>{const s=c/255;return s<=.04045?s/12.92:((s+.055)/1.055)**2.4;}).reduce((sum,c,i)=>sum+c*[.2126,.7152,.0722][i],0);
              const measure=(el,selector,pseudo=null)=>{
                const fg=getComputedStyle(el,pseudo).color;
                let bg='rgb(255,255,255)';
                for(let p=el;p;p=p.parentElement){const c=getComputedStyle(p).backgroundColor;if(c!=='transparent'&&!/^rgba\([^)]*,\s*0\)$/.test(c)){bg=c;break;}}
                const a=luminance(rgb(fg)),b=luminance(rgb(bg));
                return {selector:selector+(pseudo||''),texte:el.textContent?.trim().slice(0,70)||el.getAttribute('aria-label')||'',fg,bg,ratio:(Math.max(a,b)+.05)/(Math.min(a,b)+.05)};
              };
              const rows=selectors.flatMap(selector=>[...document.querySelectorAll(selector)].filter(el=>el.getBoundingClientRect().width>0).flatMap(el=>[measure(el,selector),...(el.matches('input')?[measure(el,selector,'::placeholder')]:[])]));
              return rows;
            },route==='/') : [];
            const mauvais=contrastes.filter(c=>!Number.isFinite(c.ratio)||c.ratio<4.5);
            await page.screenshot({path:dir+'/'+label+'.png',animations:'disabled'});
            if(width<=640&&(!contrastes.length||mauvais.length)) throw Error('Contraste AA mobile : '+JSON.stringify(mauvais));
            if(exceptions.length) throw Error(exceptions.join('; '));
            resultats.push({label,ok:true,...dimensions,contrastes});
          }catch(e){erreurs.push(label+': '+e.message);resultats.push({label,ok:false});}
          finally{await page.close().catch(()=>{});}
      }
    }
  }finally{await browser.close();}
}
// Diagnostic indépendant : ne dispense jamais du test normal.
if(erreurs.some(e=>e.startsWith('webkit-375-annuaire:'))){
  const diagnostics=[];
  for(const variante of ['normal','sans-js','sans-css','sans-polices','sans-images']){
    const moteur=await webkit.launch({headless:true});
    try{
      const page=await moteur.newPage({viewport:{width:375,height:900},reducedMotion:'reduce',javaScriptEnabled:variante!=='sans-js'});
      if(variante.startsWith('sans-')&&variante!=='sans-js'){
        const type={'sans-css':'stylesheet','sans-polices':'font','sans-images':'image'}[variante];
        await page.route('**/*',route=>route.request().resourceType()===type?route.abort():route.continue());
      }
      try{
        const rep=await page.goto(new URL('/annuaire/',base).href,{waitUntil:'load',timeout:45000});
        await page.screenshot({path:dir+'/diagnostic-'+variante+'.png'});
        diagnostics.push({variante,ok:rep?.ok()??false});
      }catch(e){diagnostics.push({variante,ok:false,erreur:e.message});}
    }finally{await moteur.close().catch(()=>{});}
  }
  // Isoler chaque feuille externe, sans modifier les fichiers du site.
  const html=await (await fetch(new URL('/annuaire/',base))).text();
  const feuilles=[...new Set([...html.matchAll(/<link\b[^>]*>/gi)].map(m=>m[0]).filter(t=>/\brel=["']stylesheet["']/i.test(t)).map(t=>t.match(/\bhref=["']([^"']+)["']/i)?.[1]).filter(Boolean).map(h=>new URL(h,base).href))];
  for(const feuille of feuilles){
    const moteur=await webkit.launch({headless:true});
    try{
      const page=await moteur.newPage({viewport:{width:375,height:900},reducedMotion:'reduce'});
      await page.route('**/*',route=>route.request().url()===feuille?route.abort():route.continue());
      try{
        const rep=await page.goto(new URL('/annuaire/',base).href,{waitUntil:'load',timeout:45000});
        await page.screenshot({path:dir+'/diagnostic-css-'+feuilles.indexOf(feuille)+'.png'});
        diagnostics.push({variante:'sans-feuille',feuille,ok:rep?.ok()??false});
      }catch(e){diagnostics.push({variante:'sans-feuille',feuille,ok:false,erreur:e.message});}
    }finally{await moteur.close().catch(()=>{});}
  }
  console.log('Diagnostic annuaire WebKit : '+JSON.stringify(diagnostics));
  await writeFile(dir+'/diagnostic-annuaire.json',JSON.stringify(diagnostics,null,2));
}
await writeFile(dir+'/rapport.json',JSON.stringify({resultats,erreurs},null,2));
console.log(JSON.stringify({total:resultats.length,erreurs},null,2));
if(erreurs.length)process.exitCode=1;

