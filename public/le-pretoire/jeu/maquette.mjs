// La maquette du cinéma, pièce P2. Mesures en mètres. La porte ne bouge jamais.
import * as T from '../vendor/three.js';
const V=(x,y,z)=>new T.Vector3(x,y,z), cl=T.MathUtils.clamp;

// Plan au sol : murs pleins vus de dessus. La porte du palier est fermée, elle compte comme un mur.
export const MURS=[[-6,-4,6,-4],[6,-4,6,4],[6,4,-6,4],[-6,4,-6,-4],[3,-1.6,3,2],[3,2,6,2],[-3,-4,-3,-1.6],[-3,-1.6,3,-1.6]];
export const PALIER=[3.1,.75,5.9,1.9], COMPTOIR=[.9,4.9,3.45];   // palier : x0,z0,x1,z1 ; comptoir : x mini, x maxi, z de Mme Vignal
// Ce que l'on voit depuis un point : premier mur rencontré dans chaque direction.
export function champ(x,z,n=220){ const r=[]; for(let i=0;i<=n;i++){ const a=Math.PI+Math.PI*i/n, dx=Math.cos(a),dz=Math.sin(a); let m=99; for(const [ax,az,bx,bz] of MURS){const ex=bx-ax,ez=bz-az,d=dx*ez-dz*ex;if(Math.abs(d)<1e-9)continue;const t=((ax-x)*ez-(az-z)*ex)/d,u=((ax-x)*dz-(az-z)*dx)/d;if(t>1e-4&&u>=-1e-6&&u<=1+1e-6&&t<m)m=t} r.push([x+dx*m,z+dz*m]) } return r }
export const voitPalier=(x,z)=>champ(x,z).some(([a,b])=>a>PALIER[0]&&a<PALIER[2]&&b>PALIER[1]&&b<PALIER[3]);

export class Maquette{
 constructor(env){
  const s=this.scene=new T.Scene(); s.background=new T.Color('#0b0806'); s.environment=env; s.environmentIntensity=.55; this.cam=new T.PerspectiveCamera(30,1,.1,80); this.az=.95;this.po=.5;this.dist=27;this.c={az:.38,po:.86,dist:26}; this.foyer=20;this.ouverture=1.7; this.yeux=0;this.yeuxC=0; this.vx=3.1; this.pasJoues=new Set();
  const L=this.soleil=new T.DirectionalLight('#ffe3bd',3.4); L.position.set(-8,13,7);L.castShadow=true;L.shadow.mapSize.set(2048,2048);Object.assign(L.shadow.camera,{left:-10,right:10,top:10,bottom:-10,near:1,far:34});L.shadow.bias=-.0005;L.shadow.normalBias=.03;L.shadow.radius=4;s.add(L,L.target); const R=new T.DirectionalLight('#9db8e8',.7);R.position.set(9,5,-8);s.add(R);
  const m=(c,r=.8,o={})=>new T.MeshStandardMaterial({color:c,roughness:r,...o}), carte=m('#cdbfa4',.92), bord=m('#a8946f',.9), bois=m('#8a6238',.7), grenat=m('#7c1f2c',.62), sol=m('#b9a987',.95), fonce=m('#2b1c12',.8), laiton=m('#b98c3e',.35,{metalness:.85}), vert=m('#2f4a40',.6), ivoire=m('#e9dfc9',.55);
  const B=(x,y,z,l,h,p,mat,ry=0)=>{const g=new T.Mesh(new T.BoxGeometry(l,h,p),mat);g.position.set(x,y+h/2,z);g.rotation.y=ry;g.castShadow=g.receiveShadow=true;s.add(g);return g};
  B(0,-1.2,0,60,.6,60,fonce); B(0,-.6,0,13.4,.45,9.4,bois); B(0,-.15,0,12.4,.15,8.4,sol); B(4.5,0,1.3,2.9,.02,1.3,m('#a58f68',.95));
  const mur=(x0,z0,x1,z1,h,mat=carte,e=.10)=>{const dx=x1-x0,dz=z1-z0,l=Math.hypot(dx,dz),a=-Math.atan2(dz,dx);B((x0+x1)/2,0,(z0+z1)/2,l+e,h,e,mat,a);B((x0+x1)/2,h,(z0+z1)/2,l+e+.03,.05,e+.03,bord,a)};
  mur(-6,-4,6,-4,3.9);mur(-6,-4,-6,4,1.0);mur(6,-4,6,.9,1.6);mur(6,1.85,6,4,1.0);mur(-6,4,-1.4,4,.45);mur(1.4,4,6,4,.45);mur(3,-1.6,3,2,1.95);mur(3,2,3.5,2,1.95);mur(4.5,2,6,2,1.95);mur(-3,-1.6,3,-1.6,2.55);mur(-3,-4,-3,-1.6,2.55);mur(3,-4,3,-1.6,2.55);
  B(4,0,2,1.0,1.9,.09,grenat);B(4,1.9,2,1.06,.08,.14,bord);{const p=new T.Mesh(new T.SphereGeometry(.05,16,12),laiton);p.position.set(4.38,.95,2.08);s.add(p)} B(6,0,1.38,.09,1.75,.9,grenat); B(6.02,1.05,.82,.08,.18,.12,laiton);
  // cabine et projecteur
  B(0,2.6,-2.8,6.1,.16,2.5,sol); for(const x of [-2.9,2.9])B(x,2.76,-1.62,.06,.75,.06,bord); B(0,3.46,-1.62,5.86,.05,.06,bord); B(-.6,2.76,-2.9,.5,.85,.5,fonce);B(-.6,3.6,-2.8,.42,.5,.9,m('#3a3d40',.45,{metalness:.6}));for(const [y,z] of [[4.25,-3.05],[3.55,-3.5]]){const d=new T.Mesh(new T.CylinderGeometry(.34,.34,.08,32),laiton);d.rotation.z=Math.PI/2;d.position.set(-.6,y,z);d.castShadow=true;s.add(d)} B(1.6,2.76,-3.2,1.3,.7,.55,bois);
  // deux escaliers : quatorze marches chacun, les trois dernières du fond sont marquées
  this.marches=[[],[]]; for(const [k,x] of [[0,-3.9],[1,3.9]]){ B(x+(k?-.15:.15),2.6,-3.45,1.7,.16,1.1,sol); for(let i=0;i<14;i++){const y=2.6-(i+1)*.186,z=-2.75+i*.25,g=B(x,0,z,1.25,Math.max(.05,y),.25,k&&i>=11?grenat.clone():carte);B(x,Math.max(.05,y),z,1.29,.035,.28,k&&i>=11?grenat:bois);this.marches[k].push(V(x,Math.max(.05,y)+.04,z))} this.marches[k].push(V(x,.03,.85+(k?.35:.2))) }
  for(let i=0;i<14;i+=1)for(const x of [-3.24,3.24]){const y=2.6-(i+1)*.186,z=-2.75+i*.25;B(x,y,z,.03,.75,.03,laiton)}
  // vestiaire
  B(2.9,0,2.95,4.2,.78,.42,bois);B(2.9,.78,2.95,4.3,.05,.5,bord); for(let i=0;i<8;i++){const x=1+i*.52;B(x,1.5,3.9,.04,.04,.16,laiton);if(i!==3)B(x,.72,3.84,.30,.8,.12,[vert,fonce,m('#4b4038'),vert,m('#5a3a34'),fonce,m('#394252'),vert][i])}
  // pions
  const pion=mat=>{const g=new T.Mesh(new T.LatheGeometry([[0,0],[.24,0],[.25,.05],[.2,.12],[.11,.3],[.09,.62],[.13,.78],[.15,.84],[.09,.88],[.14,.98],[.17,1.10],[.13,1.23],[0,1.29]].map(p=>new T.Vector2(...p)),40),mat);g.castShadow=g.receiveShadow=true;g.scale.setScalar(1.15);s.add(g);return g}; this.vignal=pion(vert);this.vignal.position.set(this.vx,0,COMPTOIR[2]); this.marcheur=pion(ivoire);this.marcheur.visible=false;
  this.cone=new T.Mesh(new T.BufferGeometry(),new T.MeshBasicMaterial({color:'#ffc24d',transparent:true,opacity:.5,depthWrite:false,side:T.DoubleSide})); this.cone.visible=false; s.add(this.cone); this.tracer();
  this.etiquettes=[['Cabine',0,4.1,-2.2],['Grand escalier',-4,2.1,-.6],['Escalier du fond',4.1,2.5,-1.2],['Palier',4.6,.35,1.3],['Porte fermée',4,2.25,2.05],['Porte de service',6.1,2.05,1.38],['Vestiaire',2.1,1.15,3.1],['Hall',-2,.2,1.4]].map(([nom,...p])=>({nom,p:V(...p)}));
 }
 tracer(){ const P=champ(this.vx,COMPTOIR[2]), a=[]; for(let i=0;i<P.length-1;i++)a.push(this.vx,.035,COMPTOIR[2],P[i+1][0],.035,P[i+1][1],P[i][0],.035,P[i][1]); this.cone.geometry.dispose();this.cone.geometry=new T.BufferGeometry();this.cone.geometry.setAttribute('position',new T.Float32BufferAttribute(a,3)) }
 placer(t){ this.vx=T.MathUtils.lerp(COMPTOIR[0],COMPTOIR[1],cl(t,0,1)); this.vignal.position.x=this.vx; this.tracer(); return voitPalier(this.vx,COMPTOIR[2]) }
 montrer({cone=false}={}){ this.cone.visible=cone }
 tourner(dx,dy){ this.c.az=cl(this.c.az-dx*.006,-1.1,1.25); this.c.po=cl(this.c.po+dy*.005,.25,1.25) }
 descendre(k,pas=()=>{}){ this.marche={k,t:0,pas,i:-1}; this.marcheur.visible=true; this.marcheur.position.copy(this.marches[k][0]); return new Promise(r=>this.marche.fin=r) }
 maj(dt){ const e=1-Math.exp(-dt*3.2), C=this.c; this.az+=(C.az-this.az)*e;this.po+=(C.po-this.po)*e;this.dist+=(C.dist-this.dist)*e;this.yeux+=(this.yeuxC-this.yeux)*(1-Math.exp(-dt*2.6));
  if(this.marche){const m=this.marche,M=this.marches[m.k];m.t+=dt/.44;const i=Math.min(M.length-1,Math.floor(m.t)),f=cl((m.t-i)*1.7,0,1);if(i>m.i){m.i=i;if(i)m.pas(i,m.k===1&&i>=11&&i<14)}const a=M[i],b=M[Math.min(M.length-1,i+1)];this.marcheur.position.lerpVectors(a,b,f*f*(3-2*f));this.marcheur.position.y+=Math.sin(f*Math.PI)*.09;if(m.t>=M.length-.2){this.marche=null;m.fin()}}
  const r=this.dist*(this.cam.aspect<.9?1.5:1), t=V(.2,.5,-.2), p=V(Math.sin(this.az)*Math.cos(this.po),Math.sin(this.po),Math.cos(this.az)*Math.cos(this.po)).multiplyScalar(r).add(t), k=this.yeux*this.yeux*(3-2*this.yeux);
  const o=V(this.vx,1.55,COMPTOIR[2]-.1), vise=V(3.8,1.2,1.9); p.lerp(o,k);t.lerp(vise,k); this.cam.position.copy(p);this.cam.lookAt(t);this.cam.fov=T.MathUtils.lerp(30,76,k); { const W=1000*this.cam.aspect; this.cam.setViewOffset(W,1000,0,(this.cam.aspect<.9?150:165)*(1-k*.6),W,1000) }this.cam.updateProjectionMatrix();this.cam.updateMatrixWorld();this.vignal.visible=k<.6; this.cone.material.opacity=.5*(1-k); this.foyer=p.distanceTo(t); this.ouverture=T.MathUtils.lerp(2.6,.5,k) }
 projeter(l,h){ return this.etiquettes.map(e=>{const v=e.p.clone().project(this.cam);return {nom:e.nom,x:(v.x*.5+.5)*l,y:(-v.y*.5+.5)*h,vu:v.z<1&&this.yeux<.3}}) }
}
