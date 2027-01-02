// Tous les sons sont fabriqués ici, sans aucun fichier. Chacun a sa description écrite.
export const LEGENDES={sonnette:'Une sonnette.',porte:'Les deux battants s’ouvrent.',papier:'Un papier que l’on déplie.',ticket:'Un ticket froissé.',pas:'Des pas sur le parquet.',plume:'Un stylo sur le papier.',urne:'Un bulletin tombe dans l’urne.',assis:'La salle s’assoit.'};

// La phrase du répondeur, syllabe par syllabe : voyelle et instant.
const VOIX=[['i',1.35],['y',1.58],['i',1.84],['e',2.10],['in',2.30],['e',2.92],['e',3.10],['y',3.32],['e',3.62],['e',3.84]], FORMANTS={i:[290,2150],y:[280,1800],e:[500,1480],in:[640,1650]};
export const BANDE={duree:8.2,mots:[['Si tu signes demain,',1.3],['je te jure que je…',2.9],['[La sonnerie de fin de séance couvre la suite.]',4.15]],sonnerie:4.0};

// Deux passages dans l'escalier : des inconnus. Les trois dernières marches grincent pour tous.
export const PASSAGES=[{nom:'Premier passage',pas:[0,.50,1.01,1.53,2.05,3.02,3.52,4.05,4.60],arret:5},{nom:'Second passage',pas:[0,.58,1.14,1.74,2.31,3.38,3.93,4.52,5.12],arret:5}];

export class Sons{
 constructor(volume=.8){this.volume=volume;this.ctx=null}
 ouvrir(ctx){ if(this.ctx){this.ctx.resume?.();return} const C=ctx??(globalThis.AudioContext?new AudioContext():null); if(!C)return; this.ctx=C;
  this.maitre=C.createGain(); this.maitre.gain.value=this.volume; const k=C.createDynamicsCompressor(); k.threshold.value=-14;k.ratio.value=5;k.attack.value=.004;k.release.value=.22; this.maitre.connect(k); k.connect(C.destination);
  const n=C.sampleRate*3, b=this.souffle=C.createBuffer(1,n,C.sampleRate), d=b.getChannelData(0); let g=7; const r=()=>{g=(g*16807)%2147483647;return g/2147483647*2-1}; for(let i=0;i<n;i++)d[i]=r();
  const br=this.brun=C.createBuffer(1,n,C.sampleRate), e=br.getChannelData(0); let v=0; for(let i=0;i<n;i++){v=(v+.02*r())/1.02;e[i]=v*3.5} for(let i=0;i<4000;i++){const q=i/4000;e[i]=e[i]*q+e[n-4000+i]*(1-q)}
  const L=C.sampleRate*2.4, h=C.createBuffer(2,L,C.sampleRate); for(let c=0;c<2;c++){const x=h.getChannelData(c);let p=0;for(let i=0;i<L;i++){const t=i/C.sampleRate,f=Math.exp(-t*1.1)*.72+.03;p+=f*(r()-p);x[i]=p*Math.exp(-t*2.7)*(t<.012?t/.012:1)}} const rv=this.salle=C.createConvolver(); rv.buffer=h; const s=C.createGain(); s.gain.value=.55; rv.connect(s); s.connect(this.maitre);
  this.fond=C.createGain();this.fond.gain.value=1;this.fond.connect(this.maitre); this.nappe=null; }
 regler(v){this.volume=v;if(this.ctx)this.maitre.gain.setTargetAtTime(v,this.ctx.currentTime,.08)}
 get t(){return this.ctx.currentTime+.02}
 sortie(v,salle=.5){const g=this.ctx.createGain();g.gain.value=v;g.connect(this.maitre);const s=this.ctx.createGain();s.gain.value=salle;g.connect(s);s.connect(this.salle);return g}
 bruit(t,d,{type='bandpass',f=1000,q=1,v=.3,a=.002,salle=.5,brun=false,f2}={}){const C=this.ctx,s=C.createBufferSource();s.buffer=brun?this.brun:this.souffle;s.loop=true;const b=C.createBiquadFilter();b.type=type;b.frequency.setValueAtTime(f,t);if(f2)b.frequency.exponentialRampToValueAtTime(f2,t+d);b.Q.value=q;const g=C.createGain();g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+a);g.gain.exponentialRampToValueAtTime(.0001,t+d);s.connect(b);b.connect(g);g.connect(this.sortie(1,salle));s.start(t,(t*.37)%2.5);s.stop(t+d+.05);return s}
 ton(t,d,{type='sine',f=200,f2,v=.2,a=.004,salle=.5}={}){const C=this.ctx,o=C.createOscillator();o.type=type;o.frequency.setValueAtTime(f,t);if(f2)o.frequency.exponentialRampToValueAtTime(f2,t+d);const g=C.createGain();g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+a);g.gain.exponentialRampToValueAtTime(.0001,t+d);o.connect(g);g.connect(this.sortie(1,salle));o.start(t);o.stop(t+d+.05);return o}
 // un pas : le talon, la planche, et parfois la marche qui se plaint
 pas(t,{grince=0,v=1,f=1}={}){ this.ton(t,.16,{f:105*f,f2:52,v:.42*v}); this.bruit(t,.06,{f:1150*f,q:.9,v:.30*v}); this.bruit(t+.075,.05,{f:1900*f,q:1.1,v:.10*v});
  if(grince){ const C=this.ctx,o=C.createOscillator(),b=C.createBiquadFilter(),g=C.createGain(),m=C.createOscillator(),mg=C.createGain(); o.type='sawtooth';o.frequency.setValueAtTime(150*grince,t+.03);o.frequency.linearRampToValueAtTime(265*grince,t+.17);o.frequency.linearRampToValueAtTime(205*grince,t+.33); m.frequency.value=31;mg.gain.value=24;m.connect(mg);mg.connect(o.frequency); b.type='bandpass';b.frequency.value=1250*grince;b.Q.value=5; g.gain.setValueAtTime(0,t+.03);g.gain.linearRampToValueAtTime(.34*v,t+.09);g.gain.linearRampToValueAtTime(.16*v,t+.2);g.gain.exponentialRampToValueAtTime(.0001,t+.38); o.connect(b);b.connect(g);g.connect(this.sortie(1,.7));o.start(t);m.start(t);o.stop(t+.42);m.stop(t+.42)} }
 cloche(t,d,v=.2,f=1760){ for(let i=0;i*.052<d;i++)for(const [k,a] of [[1,1],[2.01,.5],[2.74,.55],[4.15,.22]])this.ton(t+i*.052,.42,{f:f*k,v:v*a*(i?.55:1),a:.001,salle:.35}) }
 jouer(nom){ if(!this.ctx||!this.volume)return; const t=this.t; ({
  sonnette:()=>this.cloche(t,1.0,.055),
  porte:()=>{this.bruit(t,.09,{f:2400,q:3,v:.3});this.ton(t+.05,.2,{f:140,f2:60,v:.4});for(let i=0;i<5;i++)this.ton(t+.35+i*.29,.34,{type:'sawtooth',f:84+i*9,f2:118+i*6,v:.022,a:.1,salle:1});this.bruit(t+.25,2.1,{type:'lowpass',f:260,f2:700,v:.20,a:.9,brun:true,salle:1});this.ton(t+2.1,.5,{f:70,f2:38,v:.5,salle:1})},
  papier:()=>{for(let i=0;i<9;i++)this.bruit(t+i*.045+Math.random()*.03,.05+Math.random()*.06,{f:2600+Math.random()*3600,q:.8,v:.13+Math.random()*.20,salle:.25})},
  ticket:()=>{for(let i=0;i<7;i++)this.bruit(t+i*.07+Math.random()*.05,.03,{f:4200+Math.random()*3000,q:1.6,v:.18+Math.random()*.24,salle:.3})},
  pas:()=>{for(let i=0;i<4;i++)this.pas(t+i*.52,{v:.34+i*.05})},
  plume:()=>{for(let i=0;i<8;i++)this.bruit(t+i*.11,.08,{f:5200+Math.random()*1500,q:2,v:.12,a:.02,salle:.15})},
  urne:()=>{this.bruit(t,.10,{f:3200,q:.7,v:.14});this.ton(t+.13,.14,{f:210,f2:120,v:.26});this.bruit(t+.13,.05,{f:800,q:1,v:.2})},
  assis:()=>{for(let i=0;i<14;i++){const d=Math.random()*1.1;this.bruit(t+d,.13,{type:'lowpass',f:320+Math.random()*300,v:.11,salle:.9});if(i%3===0)this.ton(t+d,.15,{f:90+Math.random()*50,f2:55,v:.12,salle:.9})}},
  note:()=>this.bruit(t,.04,{f:3000,q:2,v:.07,salle:.1}),
  choix:()=>{this.ton(t,.08,{f:180,f2:120,v:.11,salle:.2});this.bruit(t,.03,{f:1600,q:2,v:.06,salle:.2})},
  grave:()=>{for(const [f,v] of [[49,.34],[73.5,.15],[98,.09]])this.ton(t,4.6,{f,v,a:.5,salle:1})},
  choc:()=>{this.ton(t,.9,{f:62,f2:30,v:.75,salle:1});this.bruit(t,.18,{type:'lowpass',f:300,v:.4,salle:1})},
 })[nom]?.() }
 passage(i){ if(!this.ctx)return; const p=PASSAGES[i],t=this.t; p.pas.forEach((x,k)=>this.pas(t+x,{f:i?.9:1.08,v:i?.95:.85,grince:k>=p.pas.length-3?(i?.86:1.1)+(k%3)*.07:0})) }
 // le répondeur : souffle de bande, voix étouffée, puis la sonnerie par-dessus
 bande(){ if(!this.ctx)return()=>{}; const C=this.ctx,t=this.t,D=BANDE.duree, g=C.createGain(); g.gain.value=.24;g.connect(this.maitre); const lie=[];
  const s=C.createBufferSource();s.buffer=this.souffle;s.loop=true;const f=C.createBiquadFilter();f.type='bandpass';f.frequency.value=2600;f.Q.value=.35;const sg=C.createGain();sg.gain.value=.022;s.connect(f);f.connect(sg);sg.connect(g);s.start(t);s.stop(t+D);lie.push(s);
  const bip=C.createOscillator(),bg=C.createGain();bip.frequency.value=980;bg.gain.setValueAtTime(0,t+.35);bg.gain.linearRampToValueAtTime(.07,t+.37);bg.gain.setValueAtTime(.07,t+.72);bg.gain.linearRampToValueAtTime(0,t+.75);bip.connect(bg);bg.connect(g);bip.start(t);bip.stop(t+1);lie.push(bip);
  const tel=C.createBiquadFilter();tel.type='lowpass';tel.frequency.value=2500;const te2=C.createBiquadFilter();te2.type='highpass';te2.frequency.value=320;tel.connect(te2);const vg=C.createGain();vg.gain.value=1.5;te2.connect(vg);vg.connect(g);
  VOIX.forEach(([vo,x],i)=>{const o=C.createOscillator();o.type='sawtooth';const h=[128,132,140,126,122,124,128,146,134,130][i];o.frequency.setValueAtTime(h*1.04,t+x);o.frequency.linearRampToValueAtTime(h*.95,t+x+.2);const e=C.createGain(),d=vo==='in'?.34:.20;e.gain.setValueAtTime(0,t+x);e.gain.linearRampToValueAtTime(.20,t+x+.035);e.gain.setValueAtTime(.20,t+x+d*.55);e.gain.linearRampToValueAtTime(0,t+x+d);for(const [k,F] of FORMANTS[vo].entries()){const b=C.createBiquadFilter();b.type='bandpass';b.frequency.value=F;b.Q.value=k?9:5;o.connect(b);b.connect(e)}e.connect(tel);o.start(t+x);o.stop(t+x+.5);lie.push(o);
   const c=C.createBufferSource();c.buffer=this.souffle;const cf=C.createBiquadFilter();cf.type='bandpass';cf.frequency.value=i%3?3200:4600;const cg=C.createGain();cg.gain.setValueAtTime(0,t+x-.06);cg.gain.linearRampToValueAtTime(.06,t+x-.03);cg.gain.linearRampToValueAtTime(0,t+x+.02);c.connect(cf);cf.connect(cg);cg.connect(tel);c.start(t+x-.06,i*.2);c.stop(t+x+.05);lie.push(c)});
  const k=this.maitre; this.maitre=g; this.cloche(t+BANDE.sonnerie,3.1,.032,1320); this.maitre=k;
  return ()=>{g.gain.setTargetAtTime(0,C.currentTime,.05);setTimeout(()=>g.disconnect(),400)} }
 // --- fonds sonores continus
 ambiance(nom){ if(!this.ctx||this.amb===nom)return; this.amb=nom; const C=this.ctx,t=C.currentTime; if(this.boucle){const b=this.boucle;b.g.gain.setTargetAtTime(0,t,.9);clearInterval(b.h);setTimeout(()=>{b.l.forEach(x=>{try{x.stop()}catch{}});b.g.disconnect()},4500)} this.boucle=null; if(!nom)return;
  const g=C.createGain();g.gain.value=0;g.gain.setTargetAtTime(1,t,1.2);g.connect(this.fond);const l=[]; const nappe=(buf,type,f,q,v,lfo)=>{const s=C.createBufferSource();s.buffer=buf;s.loop=true;const b=C.createBiquadFilter();b.type=type;b.frequency.value=f;b.Q.value=q;const a=C.createGain();a.gain.value=v;s.connect(b);b.connect(a);a.connect(g);if(lfo){const o=C.createOscillator(),m=C.createGain();o.frequency.value=lfo;m.gain.value=v*.6;o.connect(m);m.connect(a.gain);o.start();l.push(o)}s.start(0,Math.random()*2);l.push(s)};
  nappe(this.brun,'lowpass',180,.5,.16); nappe(this.souffle,'bandpass',900,.3,.0035); let h=null;
  if(nom==='foule')for(const [f,q,o] of [[320,3,.9],[480,4,1.4],[640,4,.7],[820,5,1.9],[1150,5,1.1]])nappe(this.souffle,'bandpass',f,q,.030,o);
  if(nom==='nuit'||nom==='delibere'){ nappe(this.brun,'lowpass',90,.7,.20); h=setInterval(()=>{if(C.state==='running'&&!document.hidden){const x=this.t;this.bruit(x,.02,{f:2300,q:6,v:nom==='nuit'?.05:.035,salle:.6});this.bruit(x+.5,.02,{f:1900,q:6,v:nom==='nuit'?.04:.028,salle:.6})}},1000) }
  this.boucle={g,l,h} }
}
