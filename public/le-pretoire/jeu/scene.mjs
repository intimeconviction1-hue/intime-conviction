// Le metteur en scène : place les personnages, règle la lumière de chaque plan, conduit la caméra.
import * as T from '../vendor/three.js';
import {construire, HEURES, PLACES} from './salle.mjs';
import {charger, Figure} from './figures.mjs';
import {Objectif, QUALITES} from './objectif.mjs';
import {PIX} from './meches.mjs';

const V=(x,y,z)=>new T.Vector3(x,y,z), cl=T.MathUtils.clamp, lerp=T.MathUtils.lerp;
const doux=t=>t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2;

export const DISTRIBUTION={
 vignal:{tete:'vignal',corps:'temoin',peau:'#c7a594',cheveux:'#8b8680',gris:.5,age:.9,ouverture:.95,tissuA:'#33413c',tissuB:'#8d8468',iris:'#4c5a5e',sourcil:.75,humeur:-.15,taille:.955},
 simon:{tete:'simon',corps:'accuse',peau:'#b99580',cheveux:'#2a1c14',gris:.08,age:.5,ombre:.8,ouverture:.9,tissuA:'#23262b',tissuB:'#4a5058',iris:'#3b4a38',humeur:-.3},
 president:{tete:'presidente',corps:'robeRougeAssise',peau:'#cbab9a',cheveux:'#6d5a48',gris:.3,age:.6,ouverture:.98,iris:'#3c4c5c',lunettes:'#2a1a12',sourcil:.8,taille:.97},
 'avocat-general':{tete:'avocatGeneral',corps:'robeRougeDebout',peau:'#bd9482',cheveux:'#4b4440',gris:.8,age:.66,ombre:.55,ouverture:.84,iris:'#43351f',humeur:-.1},
 defense:{tete:'defense',corps:'robeDebout',peau:'#7d5848',levresC:'#74413c',cheveux:'#120c0a',age:.2,ouverture:1.06,iris:'#22140c',sourcil:.8,taille:.965},
 colette:{tete:'colette',corps:'temoinJeune',peau:'#d0ac9b',cheveux:'#5b2f1a',age:.15,ouverture:1.06,tissuA:'#46586c',tissuB:'#d9cfbd',iris:'#3f5a44',levresC:'#a4524e',sourcil:.7,humeur:-.1,taille:.96},
 experte:{tete:'experte',corps:'experte',peau:'#6b4431',levresC:'#6a3a36',cheveux:'#171312',gris:.25,age:.4,ouverture:.95,tissuA:'#39404e',tissuB:'#c9c4b8',iris:'#1e120b',sourcil:.8,taille:.97},
 assesseur1:{tete:'h1',corps:'robeAssise',peau:'#c99e8b',cheveux:'#5b5048',gris:.6,age:.5,ombre:.35,ouverture:.9,lunettes:'#1a1a1c'},
 assesseur2:{tete:'f1',corps:'robeAssise',peau:'#d3ae9a',cheveux:'#3a2618',age:.35,taille:.96},
 greffier:{tete:'h2',corps:'robeAssise',peau:'#b08566',cheveux:'#1d1512',age:.25,ombre:.4},
 jure0:{tete:'f2',corps:'jureB',peau:'#cba48f',cheveux:'#a19a92',gris:.6,age:.85,tissuA:'#4d5142',ouverture:.88,taille:.95},
 jure1:{tete:'h2',corps:'jureA',peau:'#9a6a4b',cheveux:'#15100d',age:.25,ombre:.5,tissuA:'#2a3a42'},
 jure2:{tete:'f1',corps:'jureB',peau:'#d6b19d',cheveux:'#8a6336',age:.3,tissuA:'#5a262b',taille:.96},
 jure6:{tete:'h1',corps:'jureA',peau:'#c1917a',cheveux:'#8b837a',gris:.9,age:.7,ombre:.5,ouverture:.9,tissuA:'#45392c'},
 jure7:{tete:'colette',corps:'jureB',peau:'#8c6049',levresC:'#7d4440',cheveux:'#1a110d',age:.15,ouverture:1.06,tissuA:'#6a5530',taille:.95},
 jure8:{tete:'simon',corps:'jureA',peau:'#cba893',cheveux:'#6b4b2d',gris:.1,age:.3,ombre:.2,ouverture:.9,tissuA:'#36433a',lunettes:'#3a2a1c'},
 gendarme1:{tete:'h2',corps:'gendarme',peau:'#c39a82',cheveux:'#2a1d14',age:.25,ombre:.4,tissuA:'#10151f',tissuB:'#0c1018',lent:3},
 gendarme2:{tete:'f2',corps:'gendarme',peau:'#c9a28e',cheveux:'#3b2a1e',gris:0,age:.3,ouverture:.88,tissuA:'#10151f',tissuB:'#0c1018',lent:3,taille:.96},
};
const PUBLIC=[['h1',-3.2,4.55],['f1',-2.1,4.6],['f2',2.3,4.55],['h2',4.3,4.6],['colette',-4.6,5.75],['simon',1.4,5.75],['presidente',3.3,5.8],['h1',-1.5,6.95]];
const ROLE_CORPS={jure:'jure2',president:'president',temoin:'vignal',accuse:'simon',defense:'defense','avocat-general':'avocat-general'};
export const PLAN_LIBRE={
 porte:{p:[0,1.62,19.9],c:[0,2.08,13],f:37,foyer:6.6,o:.7}, allee:{p:[0,1.66,9.2],c:[0,2.15,-9],f:40,foyer:13,o:.5},
 large:{p:[-3.9,2.5,7.4],c:[1.2,1.75,-5.2],f:42,foyer:11,o:.45}, haut:{p:[5.9,6.4,9.6],c:[-.8,.9,-4],f:38,foyer:12,o:.4}, cour:{p:[0,2.0,1.9],c:[0,1.95,-9],f:44,foyer:8.3,o:.7},
 fenetres:{p:[5.2,1.75,5.4],c:[-5.2,2.9,-3.4],f:40,foyer:9,o:.5}, pieces:{p:[-.7,1.62,-1.7],c:[-1.9,.78,-3.0],f:30,foyer:1.9,o:1.6}, vide:{p:[-2.7,1.75,5.4],c:[4.2,1.6,-3.2],f:36,foyer:9,o:.6},
};

export class Scene{
 constructor(toile,{qualite='haute',reduit=false}={}){
  this.q=QUALITES[qualite]; this.qualite=qualite; this.reduit=reduit; this.toile=toile;
  const r=this.rendu=new T.WebGLRenderer({canvas:toile,antialias:false,powerPreference:'high-performance',preserveDrawingBuffer:false}); r.toneMapping=T.NoToneMapping; r.outputColorSpace=T.LinearSRGBColorSpace; r.shadowMap.enabled=true; r.shadowMap.type=T.PCFShadowMap; r.info.autoReset=false;
  this.scene=new T.Scene(); this.scene.background=new T.Color(0x020202); this.cam=new T.PerspectiveCamera(38,1,.08,60); this.objectif=new Objectif(r,this.q); this.t=0; this.F={}; this.souris=new T.Vector2(); this.vise=new T.Vector2(); this.parleur=null; this.role=null; this.souffle=1; this.images=0;
  this.decale=new T.Vector2(); this.decaleC=new T.Vector2(); this.vue={p:V(0,1.6,15),c:V(0,2,-9),f:38,foyer:9,o:.6}; this.de=null; this.vers=null; this.tp=1; this.dur=1;
 }
 async preparer(avance=()=>{}){ const T0=performance.now(), top=n=>(this.temps??={})[n]=Math.round(performance.now()-T0);
  await Promise.race([document.fonts?.load?.('500 124px Newsreader'),new Promise(r=>setTimeout(r,1500))]).catch(()=>{}); this.salle=construire(this.rendu,this.scene,this.q); top('salle'); avance(.25); await new Promise(r=>setTimeout(r));
  await charger(new URL('./',import.meta.url),p=>avance(.25+.5*p));
  top('fichiers'); const poser=(nom,P,o={})=>{const f=new Figure({nom,meches:this.q.meches[/^(jure|assesseur|gendarme|greffier)/.test(nom)?1:0],...DISTRIBUTION[nom],...o});f.position.copy(P.p);f.rotation.y=P.a;this.scene.add(f);this.F[nom]=f;return f};
  ['jure0','jure1','jure2','assesseur1','president','assesseur2','jure6','jure7','jure8'].forEach((n,i)=>poser(n,PLACES.cour(i))); poser('greffier',PLACES.greffier);
  for(const n of ['avocat-general','defense'])poser(n,PLACES[n],{hauteurLevee:.2}).base=PLACES[n].p.clone().setY(PLACES[n].p.y-.2); for(const n of ['avocat-general','defense'])this.F[n].position.y-=.2;
  poser('simon',PLACES.accuse,{hauteurLevee:.34}); for(const n of ['vignal','colette','experte']){poser(n,PLACES.temoin);this.F[n].visible=false}
  poser('gendarme1',{p:V(6.95,1.94,1.9),a:-1.7}); poser('gendarme2',{p:V(1.35,1.49,12.3),a:Math.PI+.15}); if(!this.q.foule)this.F.gendarme2.visible=false;
  this.public=[]; if(this.q.foule)PUBLIC.forEach(([h,x,z],i)=>{const D=Object.values(DISTRIBUTION).find(d=>d.tete===h); const f=new Figure({...D,meches:this.q.meches[2],nom:'public'+i,corps:i%2?'jureB':'jureA',tissuA:['#2d3440','#553a33','#3c4438','#4a4550','#2f2a26','#45505a','#5a4a34','#33302f'][i],peau:['#b98e78','#d3ae9a','#c9a28e','#7c523e','#c39a82','#d6b19d','#a87a5e','#c1917a'][i],lunettes:undefined}); f.position.set(x,1.10,z);f.rotation.y=Math.PI;f.leger=true;this.scene.add(f);this.public.push(f)});
  const k=this.cle=new T.SpotLight('#ffe2bf',0,14,.34,.7,1.6); k.castShadow=true;k.shadow.mapSize.set(this.q.cle,this.q.cle);k.shadow.bias=-.0006;k.shadow.normalBias=.008;k.shadow.radius=3;k.shadow.camera.near=.4;k.shadow.camera.far=14;this.scene.add(k,k.target); const c=this.contre=new T.SpotLight('#a9c4ff',0,12,.4,.8,1.6);this.scene.add(c,c.target);
  const n=this.q.foule?900:350,P=new Float32Array(n*3),g=new T.BufferGeometry();for(let i=0;i<n;i++)P.set([-7+Math.random()*13,Math.random()*7,-8+Math.random()*19],i*3);g.setAttribute('position',new T.BufferAttribute(P,3)); this.poussiere=new T.Points(g,new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:{t:{value:0},c:{value:new T.Color()},h:{value:800}},vertexShader:'uniform float t,h;varying float a;void main(){vec3 p=position;p+=vec3(sin(t*.05+p.y*3.),sin(t*.037+p.x*2.)*.8-mod(t*.012+p.z,1.)*.4,cos(t*.043+p.x))*.35;vec4 m=viewMatrix*vec4(p,1.);gl_Position=projectionMatrix*m;gl_PointSize=clamp(h*.0026/-m.z,1.,7.);float r=smoothstep(7.5,-5.,p.x)*smoothstep(6.8,2.,p.y);a=(.35+.65*sin(t*.7+position.x*40.))*r*smoothstep(.6,1.6,-m.z);}',fragmentShader:'uniform vec3 c;varying float a;void main(){vec2 q=gl_PointCoord-.5;gl_FragColor=vec4(c*max(a,0.)*smoothstep(.5,.05,length(q)),1.);}'})); this.poussiere.frustumCulled=false; this.scene.add(this.poussiere);
  top('figures'); this.pmrem=new T.PMREMGenerator(this.rendu); { const v=new T.Scene();v.background=new T.Color('#3a3026');this.env=this.pmrem.fromScene(v,0,.1,10,{size:this.qualite==='basse'?128:256});this.scene.environment=this.env.texture }
  this.salle.soleil.intensity=1;this.cle.intensity=this.contre.intensity=.01; await Promise.all([this.rendu.compileAsync(this.scene,this.cam),this.objectif.compiler()]); top('matières'); this.heure('matin',true); top('lumière'); avance(.85); this.taille(); this.poser('porte'); this.image(0); this.rendu.getContext().finish(); top('image'); avance(1);
 }
 // --- lumière
 heure(nom,net=false){ this.hNom=nom; const h=HEURES[nom]; if(net||!this.h){this.h={...h,sol:new T.Color(h.sol),haut:new T.Color(h.haut),bas:new T.Color(h.bas),teinte:[...h.teinte]};this.hCible=null;this.eclairer();this.environnement()} else {this.hDe={...this.h,sol:this.h.sol.clone(),haut:this.h.haut.clone(),bas:this.h.bas.clone(),teinte:[...this.h.teinte]};this.hCible=h;this.hT=0} }
 eclairer(){ const h=this.h,S=this.salle; const d=V(-Math.cos(h.el)*Math.cos(h.az),Math.sin(h.el),Math.cos(h.el)*Math.sin(h.az)); S.soleil.position.copy(S.soleil.target.position).addScaledVector(d,20); S.soleil.color.copy(h.sol);S.soleil.intensity=h.si; S.ciel.uniforms.uHaut.value.copy(h.haut);S.ciel.uniforms.uBas.value.copy(h.bas);S.ciel.uniforms.uF.value=h.ciel; S.ambiance.color.copy(h.haut).lerp(new T.Color('#fff'),.5);S.ambiance.groundColor.set('#4a2f1c');S.ambiance.intensity=h.amb*.5; S.renvoi.intensity=5+h.amb*15; S.renvoi.color.copy(h.sol).lerp(new T.Color('#fff'),.45); S.globe.emissiveIntensity=h.lampe*5.5; for(const p of S.points)p.intensity=h.lampe*(p.faible?3.2:34); S.heure(h.h); const r=this.objectif.reg;r.exposition=h.exp;r.teinte.set(...h.teinte);r.brume=h.brume; this.poussiere.material.uniforms.c.value.copy(h.sol).multiplyScalar(.10+h.si*.07); this.scene.environmentIntensity=h.env }
 environnement(){ const vis=[this.poussiere]; for(const o of Object.values(this.F).concat(this.public))if(o.visible)vis.push(o); vis.forEach(o=>o.visible=false);  const ck=this.cle.intensity,cc=this.contre.intensity;this.cle.intensity=this.contre.intensity=0; const a=this.salle.ambiance.intensity;
  const passe=()=>{const x=this.pmrem.fromScene(this.scene,0,.1,60,{position:V(0,3.0,-1),size:this.qualite==='basse'?128:256});this.env?.dispose();this.env=x;this.scene.environment=x.texture}; this.salle.ambiance.intensity=a*2.2; passe(); this.scene.environmentIntensity=1; this.salle.ambiance.intensity=a; passe(); this.scene.environmentIntensity=this.h.env; this.cle.intensity=ck;this.contre.intensity=cc; vis.forEach(o=>o.visible=true); this.ombres=2 }
 // --- plans
 taille(){ const l=this.toile.clientWidth||innerWidth,h=this.toile.clientHeight||innerHeight, d=Math.min(devicePixelRatio||1,this.q.ratio)*(this.ech??1); this.rendu.setPixelRatio(1); const w=Math.round(l*d),g=Math.round(h*d); this.rendu.setSize(w,g,false); this.objectif.taille(w,g); this.cam.aspect=l/h; this.etroit=l/h<.8; this.poussiere.material.uniforms.h.value=g; this.ombres=2 }
 qui(n){return this.F[n==='temoin'?'vignal':n==='accuse'?'simon':n]}
 // plan vu de la place du joueur
 planVers(nom,{serre=1}={}){
  const f=this.qui(nom); if(!f)return this.libre('large'); const cible=f.position.clone().add(V(0,.145+(f.leve-f.levee)*(f.o.hauteurLevee??.36),0)); const moi=this.role&&this.qui(ROLE_CORPS[this.role]); let p;
  if(moi&&moi!==f){ p=(moi.base??moi.position).clone(); p.y+=.19+(moi.leve?(moi.o.hauteurLevee??0):0); const d=cible.clone().sub(p).setY(0).normalize(); const av=this.role==='jure'||this.role==='president'?.50:this.role==='accuse'?.34:.16; const face=V(Math.sin(moi.rotation.y),0,Math.cos(moi.rotation.y)); p.addScaledVector(face,av).addScaledVector(d,.10); if((this.role==='jure'||this.role==='president')&&Math.abs(cible.z-p.z)<2.4){p.addScaledVector(face,.62);p.y+=.10} if(this.role==='temoin')p.y+=.02; }
  else { const a=f.rotation.y, c=f===moi?.62:.45; p=cible.clone().add(V(Math.sin(a+c)*2.5,.06,Math.cos(a+c)*2.5)) }
  const dist=p.distanceTo(cible), h=(this.etroit?.92:.76)/serre; let fov=cl(2*Math.atan(h/2/dist)*57.3,9,46); const droite=V().subVectors(cible,p).cross(V(0,1,0)).normalize(); const c=cible.clone().add(V(0,(this.etroit?-.27:-.07)/serre,0)); if(!this.etroit)c.addScaledVector(droite,.13*h/.76);
  return {p,c,f:fov,foyer:dist,o:cl(5.2*dist/10,1.1,3.0),sujet:f}
 }
 libre(n){const a=PLAN_LIBRE[n];return {p:V(...a.p),c:V(...a.c),f:a.f*(this.etroit?(n==='porte'?1.5:1.32):1),foyer:a.foyer,o:a.o,libre:n}}
 poser(plan,duree=0){ const v=typeof plan==='string'?this.libre(plan):plan; if(!duree||this.reduit){this.vue={...v,p:v.p.clone(),c:v.c.clone()};this.tp=1;this.vers=null} else {this.de={...this.vue,p:this.vue.p.clone(),c:this.vue.c.clone()};this.vers=v;this.tp=0;this.dur=duree; const ang=this.de.c.clone().sub(this.de.p).angleTo(v.c.clone().sub(v.p)); this.elan=cl(ang*26,0,26)*cl(1-(this.de.f+v.f)/84,0,1)} this.sujet=v.sujet??null; this.cadrer(v) ; return new Promise(r=>setTimeout(r,this.reduit?0:duree*1000)) }
 // lumière de cinéma : clé à trois quarts côté fenêtres, contre-jour à l'opposé
 cadrer(v){ const f=v.sujet; if(!f){this.kI=0;this.cI=0;return} const c=f.position.clone().add(V(0,.12,0)), cam=v.p.clone().sub(c).setY(0).normalize(), dr=V(-cam.z,0,cam.x), cote=dr.x<0?1:-1; const nuit=this.hNom==='nuit'||this.hNom==='soir'; this.cle.target.position.copy(c); this.cle.position.copy(c).addScaledVector(cam,1.9).addScaledVector(dr,2.5*cote).add(V(0,1.75,0)); this.contre.target.position.copy(c); this.contre.position.copy(c).addScaledVector(cam,-1.8).addScaledVector(dr,-1.7*cote).add(V(0,1.5,0)); this.cle.color.set(nuit?'#ffc187':'#fff0dc'); this.contre.color.set(nuit?'#7f9cd8':'#cfe0ff'); this.kI=nuit?17:24; this.cI=nuit?16:22 }
 asseoir(role){ this.role=role; for(const f of Object.values(this.F))f.cache=false; const m=this.qui(ROLE_CORPS[role]); if(m)m.cache=true; this.souffle=1 }
 barre(nom){ for(const n of ['vignal','colette','experte'])this.F[n].visible=n===nom; this.auBarreau=nom; this.ombres=2 }
 parler(nom,force=1){ for(const f of Object.values(this.F))f.parle=0; const f=nom&&this.qui(nom); this.parleur=f||null; if(f)f.parle=force;
  for(const n of ['avocat-general','defense'])this.F[n].leve=f===this.F[n]||this.debout?1:0;
  for(const g of Object.values(this.F)){ if(g===f||g.nom?.startsWith('gendarme'))continue; if(f)g.regarder(f.position.clone().add(V(0,.16,0)));else g.regarder(null) } for(const g of this.public)f?g.regarder(f.position.clone().add(V(0,.16,0))):g.regarder(null) }
 regarde(nom,cible){ const f=this.qui(nom); if(!f)return; if(cible==='joueur')f.regarder((this.vers??this.vue).p);else if(cible==='sol'){f.regarder(f.position.clone().add(V(Math.sin(f.rotation.y)*1.2,-.9,Math.cos(f.rotation.y)*1.2)))} else if(!cible)f.regarder(null); else{const c=this.qui(cible);c&&f.regarder(c.position.clone().add(V(0,.16,0)))} }
 // ce que la décision fait à un homme
 reagir(coupable){ const f=this.F.simon; if(coupable===null){f.pencheC=0;f.closC=0;return} f.pencheC=coupable?.55:1; f.closC=coupable?.34:1; f.clin=9 }
 lever(tous){ this.debout=tous; for(const [n,f] of Object.entries(this.F))if(n==='simon'||n==='defense'||n==='avocat-general')f.leve=tous?1:0 }
 // la finesse de l'image baisse d'elle-même si la machine peine
 mesurer(ms){ if(ms>250||this.vers||this.hCible)return; this.ms=(this.ms??ms)*.94+ms*.06; this.nb=(this.nb??0)+1; if(this.nb<70)return; if(this.ms>24&&(this.ech??1)>.55){this.ech=Math.max(.55,(this.ech??1)*.84);this.nb=0;this.ms=null;this.taille()} else this.nb=40 }
 // salle : tout le monde. deliberer : la cour seule. vide : la cour s'est retirée.
 mode(m){ this.modeNom=m; const cour=n=>/^(jure|assesseur|president)/.test(n); for(const [n,f] of Object.entries(this.F)){ if(['vignal','colette','experte'].includes(n)){f.visible=m==='salle'&&this.auBarreau===n;continue} f.visible=m==='salle'?(n!=='gendarme2'||this.q.foule):m==='deliberer'?cour(n):!cour(n) } for(const f of this.public)f.visible=m!=='deliberer'; if(m==='vide'&&this.role==='temoin'){this.F.colette.visible=true} this.ombres=2 }
 // --- image
 avancer(dt){
  this.t+=dt; const t=this.t; this.images++; if(this.autre){this.autre.maj(dt,t);return}
  if(this.hCible){this.hT=Math.min(1,this.hT+dt/(this.reduit?.01:5));const k=doux(this.hT),a=this.hDe,b=this.hCible,h=this.h;for(const c of ['h','az','el','si','ciel','lampe','amb','env','exp','brume'])h[c]=lerp(a[c],b[c],k);for(const c of ['sol','haut','bas'])h[c].copy(a[c]).lerp(new T.Color(b[c]),k);h.teinte=a.teinte.map((v,i)=>lerp(v,b.teinte[i],k));this.eclairer();this.ombres=2;const p=Math.floor(this.hT*4);if(p!==this.hP){this.hP=p;this.environnement()}if(this.hT>=1)this.hCible=null}
  if(this.vers){ this.tp=Math.min(1,this.tp+dt/this.dur); const k=doux(this.tp),a=this.de,b=this.vers,v=this.vue; v.p.lerpVectors(a.p,b.p,k); const da=a.c.clone().sub(a.p),db=b.c.clone().sub(b.p),la=da.length(),lb=db.length(); da.normalize();db.normalize(); const q=new T.Quaternion().setFromUnitVectors(da,db); const d=da.applyQuaternion(new T.Quaternion().slerp(q,k)).multiplyScalar(lerp(la,lb,k)); v.c.copy(v.p).add(d); v.f=lerp(a.f,b.f,k)+Math.sin(Math.PI*k)*(this.elan??0); v.foyer=lerp(a.foyer,b.foyer,doux(cl(this.tp*1.25-.1,0,1))); v.o=lerp(a.o,b.o,k); if(this.tp>=1)this.vers=null }
  for(const f of Object.values(this.F))if(f.visible&&!f.cache)f.maj(dt,t,this.reduit); if(this.images%2===0)for(const f of this.public)f.maj(dt*2,t,this.reduit);
  const v=this.vue,c=this.cam,m=this.reduit?0:1; this.souris.lerp(this.vise,1-Math.exp(-dt*3)); const d=v.p.distanceTo(v.c), dr=V().subVectors(v.c,v.p).cross(V(0,1,0)).normalize(); const fl=m*this.souffle*(.4+v.f/60);
  c.position.copy(v.p).addScaledVector(dr,this.souris.x*.085*m+fl*.007*Math.sin(t*.61)).add(V(0,-this.souris.y*.05*m+fl*.006*Math.sin(t*.83+1),0)); const k=v.c.clone().addScaledVector(dr,fl*(.0045*Math.sin(t*.47+2)+.002*Math.sin(t*1.7))*d+this.souris.x*.012*d*m).add(V(0,fl*(.0035*Math.sin(t*.39)+.0016*Math.sin(t*1.9))*d-this.souris.y*.007*d*m,0)); c.up.set(.0035*Math.sin(t*.33)*fl,1,0); c.lookAt(k); c.fov=v.f; PIX.value=2*Math.tan(v.f/114.6)/this.toile.height; { this.decale.lerp(this.decaleC,1-Math.exp(-dt*(this.reduit?60:3.4))); const W=1000*c.aspect; if(this.decale.lengthSq()>1e-6)c.setViewOffset(W,1000,-this.decale.x*W,this.decale.y*1000,W,1000);else c.clearViewOffset() } c.updateProjectionMatrix(); c.updateMatrixWorld();
  const suit=1-Math.exp(-dt*(this.reduit?50:3)); this.cle.intensity+=((this.kI??0)-this.cle.intensity)*suit; this.contre.intensity+=((this.cI??0)-this.contre.intensity)*suit;
  this.salle.vestibule(cl((c.position.z-12)/2.2,0,1)); const r=this.objectif.reg; r.foyer=v.foyer; r.ouverture=v.o; this.poussiere.material.uniforms.t.value=t;
 }
 image(dt=1/60,cible=null){ this.avancer(dt); this.dessiner(cible) }
 dessiner(cible=null){ if(this.autre){const A=this.autre,r=this.objectif.reg,sv=[r.foyer,r.ouverture,r.brume,r.exposition,r.teinte.clone()];r.foyer=A.foyer;r.ouverture=A.ouverture;r.brume=0;r.exposition=1.12;r.teinte.set(1.02,1,.96);this.rendu.info.reset();this.objectif.rendre(A.scene,A.cam,A.soleil,this.t,cible);[r.foyer,r.ouverture,r.brume,r.exposition]=sv;r.teinte.copy(sv[4]);this.ombres=2;return} { const m=this.role&&this.qui(ROLE_CORPS[this.role]); this.dehors=!!m&&this.cam.position.distanceTo(m.position)>1.45 }
  for(const f of Object.values(this.F))if(f.cache!==undefined)f.dedans.visible=!f.cache||!!this.montrerMoi||this.dehors; const S=this.salle.soleil.shadow; S.autoUpdate=false; this.cle.shadow.autoUpdate=this.images%2===0||this.ombres>0; if(this.images%3===0||this.ombres>0)S.needsUpdate=true; if(this.ombres>0)this.ombres--; this.rendu.info.reset(); this.objectif.rendre(this.scene,this.cam,this.salle.soleil,this.t,cible) }
 // croquis d'audience : l'image du moment passée au fusain, rendue dans un fichier en mémoire
 croquis(nom,l=880,h=600){ const g=this.vue,sv={p:g.p.clone(),c:g.c.clone(),f:g.f,foyer:g.foyer,o:g.o}, asp=this.cam.aspect,et=this.etroit; this.etroit=false; const vers=this.vers,dec=this.decale.clone(),decC=this.decaleC.clone(); this.vers=null;this.decale.set(0,0);this.decaleC.set(0,0); const plan=nom?this.planVers(nom,{serre:.86}):null; if(plan)Object.assign(this.vue,{p:plan.p,c:plan.c,f:plan.f*1.12,foyer:plan.foyer,o:.2}); const w0=this.toile.width,h0=this.toile.height, ks=this.kI,cs=this.cI; if(plan)this.cadrer(plan); this.cle.intensity=this.kI;this.contre.intensity=this.cI; this.montrerMoi=!!(nom&&this.role&&this.qui(ROLE_CORPS[this.role])===this.qui(nom)); this.rendu.setSize(l,h,false);this.objectif.taille(l,h);this.cam.aspect=l/h; const r=this.objectif.reg,x=r.croquis,n=r.noir;const ex=r.exposition; r.exposition=ex*({soir:1.5,nuit:2.9}[this.hNom]??1); r.croquis=1;r.noir=0;this.ombres=2; this.image(0); const u=this.toile.toDataURL('image/jpeg',.84); r.croquis=x;r.noir=n;r.exposition=ex;this.montrerMoi=false;Object.assign(this.vue,sv);this.vers=vers;this.decale.copy(dec);this.decaleC.copy(decC);this.kI=ks;this.cI=cs;this.rendu.setSize(w0,h0,false);this.objectif.taille(w0,h0);this.cam.aspect=asp;this.etroit=et;this.ombres=2;this.image(0); return u }
}
