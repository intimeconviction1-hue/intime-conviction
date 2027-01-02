// La salle d'assises : architecture, mobilier, lumière du jour. Unités en mètres.
// La cour siège au fond (-z) et regarde le public (+z). Fenêtres à gauche, box de l'accusé à droite.
import * as T from '../vendor/three.js';
import {fabriquer, monde} from './matieres.mjs';
import {alleger} from './meches.mjs';

const V=(x,y,z)=>new T.Vector3(x,y,z);

// Accumule des volumes dans un seul maillage par matière.
class Bati{
 constructor(){this.p=[];this.n=[];this.m=new T.Matrix4()}
 repere(x=0,y=0,z=0,ry=0){this.m.makeRotationY(ry).setPosition(x,y,z);return this}
 tri(a,b,c,na,nb,nc){ const M=this.m,N=new T.Matrix3().setFromMatrix4(M); const pa=a.clone().applyMatrix4(M),pb=b.clone().applyMatrix4(M),pc=c.clone().applyMatrix4(M); this.p.push(...pa,...pb,...pc); if(!na){const f=pb.clone().sub(pa).cross(pc.clone().sub(pa)).normalize();this.n.push(...f,...f,...f)}else this.n.push(...na.clone().applyMatrix3(N).normalize(),...nb.clone().applyMatrix3(N).normalize(),...nc.clone().applyMatrix3(N).normalize()) }
 quad(a,b,c,d){this.tri(a,b,c);this.tri(a,c,d)}
 geo(g,mat){ const q=g.index?g.toNonIndexed():g, P=q.attributes.position,N=q.attributes.normal, M=mat?this.m.clone().multiply(mat):this.m, K=new T.Matrix3().getNormalMatrix(M), v=new T.Vector3(); for(let i=0;i<P.count;i++){v.fromBufferAttribute(P,i).applyMatrix4(M);this.p.push(v.x,v.y,v.z);v.fromBufferAttribute(N,i).applyMatrix3(K).normalize();this.n.push(v.x,v.y,v.z)} return this }
 // boîte aux arêtes adoucies, centrée en x/z, posée sur y
 boite(x,y,z,l,h,p,ch=.006){ const a=l/2,b=h,c=p/2,k=Math.min(ch,l/3,h/3,p/3); const P=(sx,sy,sz,ax)=>V(x+sx*(a-(ax===0?0:k)),y+(sy>0?b-(ax===1?0:k):(ax===1?0:k)),z+sz*(c-(ax===2?0:k)));
  const f=(ax,s)=>{ const q=ax===0?[[s,-1,-1],[s,1,-1],[s,1,1],[s,-1,1]]:ax===1?[[-1,s,-1],[-1,s,1],[1,s,1],[1,s,-1]]:[[-1,-1,s],[1,-1,s],[1,1,s],[-1,1,s]]; const v=q.map(t=>P(...t,ax)); (ax===0?s<0:ax===1?s<0:s<0)?this.quad(v[3],v[2],v[1],v[0]):this.quad(v[0],v[1],v[2],v[3]) };
  for(const ax of [0,1,2])for(const s of [-1,1])f(ax,s);
  if(k>.0005){ const ar=(a1,a2,s1,s2,t)=>{ const mk=(ax,w)=>{const s=[0,0,0];s[a1]=s1;s[a2]=s2;s[t]=w;return P(...s,ax)}; const A=mk(a1,-1),B=mk(a1,1),C=mk(a2,1),D=mk(a2,-1); const n=V(0,0,0);n.setComponent(a1,s1);n.setComponent(a2,s2); const g=B.clone().sub(A).cross(D.clone().sub(A)); g.dot(n)>0?this.quad(A,B,C,D):this.quad(D,C,B,A) };
   for(const s of [-1,1])for(const r of [-1,1]){ar(0,1,s,r,2);ar(1,2,s,r,0);ar(0,2,s,r,1)} }
  return this }
 // panneau mouluré : rectangles concentriques (décalage, saillie), face vers +z
 cadre(x,y,z,l,h,prof=PANNEAU){ let avant=null; for(const [d,s] of prof){ const a=l/2-d,b=h/2-d; if(a<=.005||b<=.005)break; const r=[V(x-a,y+h/2-b,z+s),V(x+a,y+h/2-b,z+s),V(x+a,y+h/2+b,z+s),V(x-a,y+h/2+b,z+s)]; if(avant)for(let i=0;i<4;i++){const j=(i+1)%4;this.quad(avant[i],avant[j],r[j],r[i])} avant=r } if(avant)this.quad(...avant); return this }
 // corniche : profil (saillie z, hauteur y) filé le long de x
 file(x,y,z,l,prof){ for(let i=0;i<prof.length-1;i++){const [s0,h0]=prof[i],[s1,h1]=prof[i+1];this.quad(V(x-l/2,y+h0,z+s0),V(x+l/2,y+h0,z+s0),V(x+l/2,y+h1,z+s1),V(x-l/2,y+h1,z+s1))} return this }
 tourne(x,y,z,prof,n=24){ return this.geo(new T.LatheGeometry(prof.map(a=>new T.Vector2(...a)),n),new T.Matrix4().makeTranslation(x,y,z)) }
 tube(pts,r,n=32,c=10){ return this.geo(new T.TubeGeometry(new T.CatmullRomCurve3(pts),n,r,c)) }
 maille(m,ombre=true){ const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(this.p,3));g.setAttribute('normal',new T.Float32BufferAttribute(this.n,3)); this.p=this.n=null; alleger(g); const o=new T.Mesh(g,m);o.castShadow=ombre;o.receiveShadow=true;return o }
}
const PANNEAU=[[0,0],[.012,.020],[.030,.024],[.044,.010],[.058,.0],[.070,-.016],[.150,-.016],[.175,.002],[.205,.006]];
const GROS=[[0,0],[.02,.035],[.05,.045],[.075,.02],[.10,0],[.12,-.03],[.24,-.03],[.28,.0],[.33,.010]];
const CORNICHE=[[0,0],[.03,.0],[.04,.03],[.03,.06],[.07,.09],[.11,.16],[.17,.19],[.18,.23],[.22,.24],[.22,.30],[0,.30]];
const PLINTHE=[[.035,0],[.035,.16],[.022,.19],[.012,.215],[0,.22]];
const CIMAISE=[[0,0],[.02,.005],[.035,.03],[.055,.045],[.055,.075],[.03,.085],[0,.09]];
const BALUSTRE=[[.0,0],[.034,0],[.034,.03],[.022,.05],[.019,.09],[.03,.16],[.036,.24],[.028,.34],[.017,.46],[.015,.56],[.024,.61],[.018,.64],[.032,.67],[.032,.70],[0,.70]];

export const L=7.5, Z0=-9, Z1=13, H=9.4, FENETRES=[-6.1,-1.9,2.3,6.5,10.4];
export const SIEGES=[...Array(9)].map((_,i)=>{const x=(i-4)*.98;return {x,z:-6.55+.034*x*x,a:-x*.07}});   // jurés 0-2, assesseur 3, président 4, assesseur 5, jurés 6-8
export const PLACES={
 cour:i=>({p:V(SIEGES[i].x,1.69,SIEGES[i].z),a:SIEGES[i].a}),
 'avocat-general':{p:V(-5.55,1.87,-4.05),a:.95}, greffier:{p:V(5.45,1.54,-4.75),a:-.7},
 defense:{p:V(4.55,1.46,.15),a:-1.95}, accuse:{p:V(6.15,1.72,.3),a:-1.78}, temoin:{p:V(0,1.43,-.74),a:Math.PI},
};

export function construire(rendu,scene,q){
 const t=q.texture, M={};
 const chene=fabriquer(rendu,'chene',t,2.2), parquet=fabriquer(rendu,'parquet',t,2.4), platre=fabriquer(rendu,'platre',t/2,1.2), cuir=fabriquer(rendu,'cuir',t/2,2.6), marbre=fabriquer(rendu,'marbre',t/2,.2), velours=fabriquer(rendu,'velours',t/2,1);
 M.chene=monde(chene,{ech:.62,vernis:q.vernis?.35:0,rug:1.05}); M.cheneH=monde(chene,{ech:.62,vernis:q.vernis?.55:0,rug:.92,sens:'h'}); M.sombre=monde(chene,{ech:.5,couleur:'#8a7468',rug:1.25}); M.plafond=monde(chene,{ech:.45,couleur:'#9a8676',rug:1.35});
 M.parquet=monde(parquet,{ech:.55,vernis:q.vernis?.3:0}); M.platre=monde(platre,{ech:.28}); M.cuir=monde(cuir,{ech:2.2,relief:.55}); M.marbre=monde(marbre,{ech:.4}); M.velours=monde(velours,{ech:.9});
 M.laiton=new T.MeshStandardMaterial({color:'#9c7434',metalness:1,roughness:.27,envMapIntensity:1.5}); M.noir=new T.MeshStandardMaterial({color:'#0b0b0c',roughness:.45,metalness:.3}); M.papier=new T.MeshStandardMaterial({color:'#cfc6b2',roughness:.9}); M.rouge=new T.MeshStandardMaterial({color:'#5e0b12',roughness:.55}); M.chemise=new T.MeshStandardMaterial({color:'#8d6b3a',roughness:.85});
 M.verre=new T.MeshPhysicalMaterial({color:'#ffffff',transparent:true,opacity:.18,roughness:.02,envMapIntensity:2.4,depthWrite:false});
 const B={}; for(const k of Object.keys(M))B[k]=new Bati(); const b=(k,x=0,y=0,z=0,r=0)=>B[k].repere(x,y,z,r);

 // --- sol, estrades
 b('parquet').boite(0,-.1,(Z0+Z1)/2,2*L,.1,Z1-Z0,0);
 b('cheneH').boite(0,0,-6.85,2*L,.18,5.1,.01).boite(0,.18,-7.05,2*L-.8,.20,4.7,.01).boite(0,.38,-7.25,2*L-1.6,.22,4.3,.01);
 b('velours').boite(0,.6,-7.3,10.4,.012,3.6,0).boite(0,0,5.6,1.55,.012,14.6,0);

 // --- murs
 const mur=(nom,longueur,r,x,z,ouvertures=[])=>{ // repère : x le long du mur, face vers +z local
  const pans=[]; { let a=-longueur/2; for(const [o,f] of ouvertures){pans.push([(a+o)/2,o-a]);a=f} pans.push([(a+longueur/2)/2,longueur/2-a]) }
  b('sombre',x,0,z,r); for(const [u,l] of pans)B.sombre.boite(u,0,-.10,l,3.35,.16,0);
  const nb=Math.round(longueur/1.32),pas=longueur/nb; b('chene',x,0,z,r); for(let i=0;i<nb;i++){const u=-longueur/2+(i+.5)*pas; if(ouvertures.some(([a,c])=>u>a-.3&&u<c+.3))continue; B.chene.cadre(u,.30,0,pas-.20,.78).cadre(u,1.25,0,pas-.20,1.72); } for(let i=0;i<=nb;i++){const u=-longueur/2+i*pas;if(ouvertures.some(([a,c])=>u>a-.05&&u<c+.05))continue;B.chene.boite(u,.2,.008,.15,2.95,.045,.008)}
  B.cheneH.repere(x,0,z,r); for(const [u,l] of pans){ B.chene.boite(u,1.10,-.005,l,.13,.03,.004).boite(u,3.0,-.005,l,.17,.03,.004); B.cheneH.file(u,0,0,l,PLINTHE).file(u,3.10,0,l,CORNICHE).file(u,1.10,.01,l,CIMAISE) }
  b('platre',x,0,z,r).file(0,H-.62,0,longueur,CORNICHE.map(([s,h])=>[s*1.9,h*2])); };
 // gauche : ébrasements des fenêtres
 { const s=new T.Shape(); s.moveTo(Z0,3.35);s.lineTo(Z1,3.35);s.lineTo(Z1,H);s.lineTo(Z0,H);s.closePath(); for(const z of FENETRES){const h=new T.Path();h.moveTo(z-.95,3.75);h.lineTo(z-.95,7.15);h.absarc(z,7.15,.95,Math.PI,0,true);h.lineTo(z+.95,3.75);h.closePath();s.holes.push(h)}
  const g=new T.ExtrudeGeometry(s,{depth:.55,bevelEnabled:false,curveSegments:20}); b('platre').geo(g,new T.Matrix4().makeBasis(V(0,0,1),V(0,1,0),V(-1,0,0)).setPosition(-L,0,0));
  for(const z of FENETRES){ b('sombre'); for(const d of [-.90,-.30,.30,.90])B.sombre.boite(-L-.42,3.75,z+d,.07,Math.abs(d)>.5?3.5:4.25,Math.abs(d)>.5?.09:.05,.008); for(const y of [3.75,4.6,5.45,6.3,7.12])B.sombre.boite(-L-.42,y,z,.07,y===3.75||y===7.12?.10:.045,1.86,.008);
   for(let i=-3;i<=3;i++){const a=i*Math.PI/7+Math.PI/2; if(Math.abs(i)===3)continue; const g=new T.BoxGeometry(.05,.92,.04); B.sombre.geo(g,new T.Matrix4().makeTranslation(-L-.42,7.15+Math.sin(a)*.46,z+Math.cos(a)*.46).multiply(new T.Matrix4().makeRotationX(Math.PI/2-a)))}
   const arc=[...Array(21)].map((_,i)=>{const a=Math.PI*i/20;return V(-L+.02,7.15+Math.sin(a)*1.02,z+Math.cos(a)*1.02)}); b('platre').tube([V(-L+.02,3.75,z+1.02),V(-L+.02,5.5,z+1.02),...arc,V(-L+.02,5.5,z-1.02),V(-L+.02,3.75,z-1.02)],.07,70,8); B.platre.boite(-L+.04,3.6,z,.28,.13,2.3,.02);
   // lourds rideaux grenat
   b('velours'); for(const c of [-1,1]){ const pts=[];for(let i=0;i<=26;i++)pts.push([i/26]); const n=26,hh=5.35,zz=z+c*1.22; for(let i=0;i<n;i++)for(let j=0;j<10;j++){ const P=(i,j)=>{const u=i/n,v=j/10; const serre=1-.34*Math.exp(-Math.pow((v-.42)/.2,2)); return V(-L+.14+.075*Math.sin(u*31+v*.8)*(1-.3*v)+.05*Math.sin(u*9),2.95+(1-v)*hh,zz+c*((u-.5)*.62*serre+.10*(1-serre)))}; c>0?B.velours.quad(P(i,j),P(i,j+1),P(i+1,j+1),P(i+1,j)):B.velours.quad(P(i+1,j),P(i+1,j+1),P(i,j+1),P(i,j)) } }
   b('laiton').tube([V(-L+.17,8.34,z-1.75),V(-L+.17,8.34,z+1.75)],.022,2,10); }
 }
 mur('gauche',Z1-Z0,Math.PI/2,-L,(Z0+Z1)/2);
 mur('droite',Z1-Z0,-Math.PI/2,L,(Z0+Z1)/2); b('platre').boite(L+.1,3.35,(Z0+Z1)/2,.2,H-3.35,Z1-Z0,0);
 mur('fond',2*L,0,0,Z0,[[-2.2,2.2]]); b('platre').boite(0,3.35,Z0-.1,2*L,H-3.35,.2,0);
 mur('public',2*L,Math.PI,0,Z1,[[-1.5,1.5]]); b('platre').boite(0,3.35,Z1+.1,2*L,H-3.35,.2,0);
 // pilastres du mur droit et grandes tables de plâtre
 b('platre',L,0,(Z0+Z1)/2,-Math.PI/2); for(const z of FENETRES){const u=z-(Z0+Z1)/2;B.platre.cadre(u,3.8,0,2.5,4.2,GROS)} for(const z of [-8.2,-4,.2,4.4,8.5,12.3])B.platre.boite(z-(Z0+Z1)/2,3.42,.05,.52,5.4,.14,.02).boite(z-(Z0+Z1)/2,8.45,.08,.68,.2,.22,.02);
 b('platre',-L,0,0,Math.PI/2); for(const z of [-8.2,-4,.2,4.4,8.5,12.3])B.platre.boite(-z,3.42,.05,.52,5.4,.14,.02).boite(-z,8.45,.08,.68,.2,.22,.02);

 // --- plafond à caissons
 b('plafond').boite(0,H+.02,(Z0+Z1)/2,2*L,.1,Z1-Z0,0); { const nx=6,nz=9,px=2*L/nx,pz=(Z1-Z0)/nz; for(let i=0;i<=nx;i++)B.plafond.boite(-L+i*px,H-.30,(Z0+Z1)/2,.26,.34,Z1-Z0,.02); for(let j=0;j<=nz;j++)B.plafond.boite(0,H-.28,Z0+j*pz,2*L,.32,.26,.02);
  for(let i=0;i<nx;i++)for(let j=0;j<nz;j++){ const g=new Bati();g.cadre(0,-(pz-.28)/2,0,px-.28,pz-.28,[[0,0],[.05,-.03],[.12,-.05],[.16,-.11],[.26,-.13],[.34,-.10],[.42,-.13]]); const o=new T.BufferGeometry();o.setAttribute('position',new T.Float32BufferAttribute(g.p,3));o.setAttribute('normal',new T.Float32BufferAttribute(g.n,3)); B.plafond.geo(o,new T.Matrix4().makeRotationX(Math.PI/2).setPosition(-L+(i+.5)*px,H-.1,Z0+(j+.5)*pz)); b('laiton').tourne(-L+(i+.5)*px,H-.07,Z0+(j+.5)*pz,[[0,-.05],[.05,-.045],[.07,-.01],[.11,.0],[.11,.03]],12) } }

 // --- grand retable derrière la cour
 b('chene',0,0,Z0+.02,0); B.chene.boite(0,.6,.08,5.3,5.9,.20,.01); for(const x of [-2.35,-1.15,1.15,2.35])B.chene.boite(x,.6,.24,.30,5.1,.18,.02).boite(x,5.68,.26,.44,.16,.28,.02).boite(x,.6,.26,.42,.28,.26,.02);
 B.chene.cadre(0,2.5,.185,1.9,2.9,GROS).cadre(-1.75,2.5,.185,.82,2.9).cadre(1.75,2.5,.185,.82,2.9); B.cheneH.repere(0,0,Z0+.2,0).file(0,5.84,.12,5.7,CORNICHE.map(([s,h])=>[s*1.4,h*1.5])); { const f=new T.Shape();f.moveTo(-2.9,0);f.lineTo(2.9,0);f.lineTo(0,1.05);f.closePath(); B.chene.repere(0,0,0,0).geo(new T.ExtrudeGeometry(f,{depth:.28,bevelEnabled:true,bevelSize:.05,bevelThickness:.05,bevelSegments:2}),new T.Matrix4().makeTranslation(0,6.32,Z0+.08)) }
 { const d=b('laiton',0,0,Z0+.34,0); d.boite(0,3.05,0,.045,1.55,.045,.01).tourne(0,2.98,0,[[0,0],[.20,0],[.19,.03],[.09,.05],[.05,.10],[.022,.13]]).tourne(0,4.58,0,[[0,0],[.045,.02],[.05,.06],[.03,.11],[0,.15]]); d.tube([V(-.58,4.30,0),V(-.3,4.42,0),V(0,4.47,0),V(.3,4.42,0),V(.58,4.30,0)],.017,40,8); for(const s of [-1,1]){ for(const a of [0,2.1,4.2])d.tube([V(.58*s,4.30,0),V(.58*s+Math.cos(a)*.20,3.72,Math.sin(a)*.10)],.004,2,5); d.tourne(.58*s,3.66,0,[[0,0],[.12,.008],[.19,.035],[.225,.07],[.215,.07],[.17,.04],[0,.015]],28) } }

 // --- porte du public
 { // le vestibule et le portail, vus avant d'entrer
  const F=Z1+.36; b('platre',0,0,0,0).boite(-4.55,0,Z1+.26,6.1,7,.2,0).boite(4.55,0,Z1+.26,6.1,7,.2,0).boite(0,3.42,Z1+.26,3.02,3.6,.2,0); b('marbre',0,0,0,0).boite(0,-.1,Z1+6,16,.1,12,0);
  b('chene',0,0,F,0); for(const k of [-1,1]){ for(let n=0;n<4;n++)B.chene.boite(k*(2.95+n*1.3),0,.0,1.27,1.5,.05,.004).cadre(k*(2.95+n*1.3),.22,.026,1.10,1.12); B.chene.boite(k*1.72,0,.06,.50,3.42,.22,.015).cadre(k*1.72,.34,.171,.36,2.8) }
  B.chene.boite(0,3.42,.07,4.15,.62,.26,.01); B.cheneH.repere(0,0,F,0).file(-4.9,1.5,.02,5.9,CIMAISE).file(4.9,1.5,.02,5.9,CIMAISE).file(0,4.03,.20,4.35,CORNICHE).file(0,3.40,.20,4.15,CIMAISE).file(-1.72,0,.17,.56,PLINTHE).file(1.72,0,.17,.56,PLINTHE);
 }
 b('chene',0,0,Z1,Math.PI).boite(-1.32,0,.06,.24,3.4,.24,.02).boite(1.32,0,.06,.24,3.4,.24,.02).boite(0,3.25,.08,2.95,.30,.28,.02);

 // --- le siège de la cour : long bureau courbe
 const arcZ=x=>-5.62+.034*x*x; { const n=14,l=9.9; for(let i=0;i<n;i++){const x=(i+.5)/n*l-l/2,w=l/n/Math.cos(x*.068)+.012,a=-x*.068; b('chene',x,.38,arcZ(x)+.36,a).boite(0,0,-.03,w,.97,.05,0).cadre(0,.17,.0,w-.09,.66).boite(w/2,.0,.012,.085,.96,.05,.008); B.cheneH.repere(x,.38,arcZ(x)+.36,a).file(0,0,0,w,PLINTHE).file(0,.86,.0,w,CIMAISE); B.cheneH.repere(x,1.315,arcZ(x),a).boite(0,0,.0,w,.045,.80,.008).boite(0,.045,.385,w,.13,.045,.01); b('cuir',x,1.361,arcZ(x),a).boite(0,0,-.10,w,.004,.50,0) } for(const s of [-1,1])b('chene',s*(l/2+.03),.38,arcZ(l/2)+.0,-s*.33).boite(0,0,0,.09,.98,.86,.01).boite(0,.98,0,.13,.16,.9,.02) }
 // fauteuils à haut dossier
 SIEGES.forEach((s,i)=>{ const h=i===4?1.50:i===3||i===5?1.34:1.20, d=new T.Shape(); d.moveTo(-.29,0);d.lineTo(-.30,h-.22);d.quadraticCurveTo(-.27,h-.03,0,h);d.quadraticCurveTo(.27,h-.03,.30,h-.22);d.lineTo(.29,0);d.closePath(); const e=(k,ep,ech)=>new T.ExtrudeGeometry(k,{depth:ep,bevelEnabled:true,bevelSize:.018*ech,bevelThickness:.018*ech,bevelSegments:3,curveSegments:10}); b('chene',s.x,.62,s.z-.40,s.a).geo(e(d,.05,1)); const c=new T.Shape(); c.moveTo(-.235,.42);c.lineTo(-.24,h-.24);c.quadraticCurveTo(-.21,h-.09,0,h-.06);c.quadraticCurveTo(.21,h-.09,.24,h-.24);c.lineTo(.235,.42);c.closePath(); b('cuir',s.x,.62,s.z-.33,s.a).geo(e(c,.03,1.7)).boite(0,.42,.27,.56,.10,.54,.03); });

 // --- pupitres
 const pupitre=(x,y,z,a,l,h,inc=true)=>{ b('chene',x,y,z,a).boite(0,0,-.02,l,h-.03,.05,0).cadre(0,.16,.005,l-.16,h-.34).boite(-l/2,0,-.28,.05,h-.02,.58,.008).boite(l/2,0,-.28,.05,h-.02,.58,.008); B.cheneH.repere(x,y,z,a).file(0,0,.005,l,PLINTHE).file(0,h-.10,.005,l,CIMAISE).boite(0,h-.03,-.27,l+.08,.04,.66,.01); if(inc)b('cuir',x,y+h+.011,z,a).boite(0,0,-.27,l-.14,.004,.46,0) };
 { const P=PLACES['avocat-general']; b('cheneH',-5.9,0,-3.9,.95).boite(0,0,0,2.5,.45,2.0,.01); pupitre(P.p.x+Math.sin(P.a)*.52,.45,P.p.z+Math.cos(P.a)*.52,P.a,1.9,1.03); }
 { const P=PLACES.greffier; pupitre(P.p.x+Math.sin(P.a)*.50,.38,P.p.z+Math.cos(P.a)*.50,P.a,1.7,.81); }
 { const P=PLACES.defense; pupitre(P.p.x+Math.sin(P.a)*.52,0,P.p.z+Math.cos(P.a)*.52,P.a,2.5,1.03); pupitre(-4.0,0,1.2,1.35,2.5,1.0); }
 // box
 { const x=5.42,l=4.0; b('cheneH').boite(6.45,0,.3,2.1,.42,4.1,.01); b('chene',x,0,.3,-Math.PI/2).boite(0,0,-.03,l,1.42,.06,0); for(let i=0;i<4;i++)B.chene.cadre(-l/2+(i+.5)*l/4,.22,.0,l/4-.12,1.02); for(let i=0;i<=4;i++)B.chene.boite(-l/2+i*l/4,0,.012,.09,1.42,.05,.008); B.cheneH.repere(x,0,.3,-Math.PI/2).file(0,0,0,l,PLINTHE).file(0,1.30,0,l,CIMAISE).boite(0,1.40,-.02,l+.06,.05,.17,.012); b('laiton').tube([V(x,1.56,-1.65),V(x,1.56,2.25)],.019,2,12); for(const z of [-1.6,-.3,1,2.2])B.laiton.boite(x,1.45,z,.02,.11,.02,.003); b('chene',0,0,0,0).boite(6.45,0,-1.72,2.1,1.42,.07,.01).boite(6.45,0,2.32,2.1,1.42,.07,.01).boite(6.55,.80,.3,.5,.06,3.9,.01).boite(6.84,.42,.3,.07,1.15,3.9,.01) }
 // barre des témoins
 { const r=.66,cz=-.55, rail=[...Array(25)].map((_,i)=>{const a=Math.PI*(i/24);return V(Math.cos(a)*r,1.045,cz-Math.sin(a)*r*.82)}); rail.unshift(V(r,1.045,cz+.42)); rail.push(V(-r,1.045,cz+.42)); b('cheneH').tube(rail,.036,80,14); b('laiton').tube(rail.map(p=>p.clone().setY(1.088)),.013,80,10).tube(rail.map(p=>p.clone().setY(.10)),.02,80,10); b('chene'); for(let i=0;i<=16;i++){const a=Math.PI*(i/16);B.chene.tourne(Math.cos(a)*r,.11,cz-Math.sin(a)*r*.82,[[0,0],...BALUSTRE.slice(1,-1).map(([x,y])=>[x*.8,y*1.28]),[0,.90]],12)} for(const s of [-1,1])for(const z of [.14,.40])B.chene.tourne(s*r,.0,cz+z,[[0,0],...BALUSTRE.slice(1,-1).map(([x,y])=>[x*1.05,y*1.46]),[0,1.03]],14); b('cheneH').boite(0,0,cz+.05,1.7,.07,1.5,.015) }
 // balustrade du public et bancs
 b('cheneH'); for(const s of [-1,1]){ B.cheneH.repere(0,0,0).boite(s*4.15,.93,3.25,6.5,.07,.13,.015).boite(s*4.15,.02,3.25,6.5,.08,.11,.01); b('chene'); for(let i=0;i<30;i++)B.chene.tourne(s*(1.05+i*.212),.10,3.25,BALUSTRE.map(([x,y])=>[x*1.05,y*1.19]),12); B.chene.boite(s*.93,0,3.25,.14,1.08,.14,.01).tourne(s*.93,1.08,3.25,[[0,0],[.07,0],[.05,.03],[.065,.08],[.05,.13],[0,.15]],18) }
 for(let r=0;r<6;r++)for(const s of [-1,1]){ const z=4.7+r*1.18; b('chene',s*4.0,0,z,Math.PI).boite(0,.42,.02,5.6,.045,.42,.01).boite(0,.46,-.23,5.6,.52,.045,.01).cadre(0,.52,-.205,5.5,.38,[[0,0],[.012,.012],[.03,.012],[.05,0]]).boite(-2.8,0,-.02,.06,.98,.56,.012).boite(2.8,0,-.02,.06,.98,.56,.012); B.cheneH.repere(s*4.0,0,z,Math.PI).boite(0,.97,-.24,5.7,.045,.11,.012) }

 // --- objets : micros, dossiers, codes, carafes, lampes
 const micro=(x,y,z,a,h=.34)=>{ b('noir',x,y,z,a).tourne(0,0,0,[[0,0],[.055,0],[.05,.018],[.012,.026],[0,.026]],18).tube([V(0,.02,0),V(0,h*.6,0),V(0,h*.93,-.06),V(0,h,-.15)],.0045,18,7).geo(new T.CapsuleGeometry(.0125,.035,5,12),new T.Matrix4().makeRotationX(1.15).setPosition(0,h+.01,-.175)) };
 const dossier=(x,y,z,a,n=1,coul='chemise')=>{ let h=y; for(let i=0;i<n;i++){ const e=.018+.02*((i*7+Math.round(x*10))%3)/2, r=a+.13*Math.sin(i*5+x*9); b('papier',x,h,z,r).boite(.004,.002,.003,.21,e,.298,0); b(coul,x,h+e,z,r).boite(0,0,0,.235,.004,.315,0); h+=e+.006 } };
 const livre=(x,y,z,a)=>{ b('rouge',x,y,z,a).boite(0,0,0,.135,.062,.20,.008); b('papier',x,y+.008,z,a).boite(.006,0,0,.130,.046,.194,0) };
 const carafe=(x,y,z)=>{ b('verre',x,y,z).tourne(0,0,0,[[0,0],[.045,0],[.05,.02],[.048,.11],[.022,.165],[.022,.20],[.032,.225]],24).tourne(.13,0,.03,[[0,0],[.026,0],[.032,.09]],20) };
 const pupY=1.366; SIEGES.forEach((s,i)=>{ const f=(dx,dz)=>[s.x+dx*Math.cos(s.a)+dz*Math.sin(s.a),s.z-dx*Math.sin(s.a)+dz*Math.cos(s.a)]; let [x,z]=f(.30,.95); micro(x,pupY,z,s.a,.30); [x,z]=f(-.26,.86); if(i===4){dossier(x-.02,pupY,z,s.a,4);livre(...f(.42,.80).flatMap((v,k)=>k?[pupY,v]:[v]),s.a+.2)} else if(i===3||i===5)dossier(x,pupY,z,s.a+.1,2); else {const [a,c]=f(-.22,.84);b('papier',a,pupY,c,s.a+.12).boite(0,0,0,.20,.006,.27,0)} if(i%2)carafe(...f(-.44,1.02).flatMap((v,k)=>k?[pupY,v]:[v])) });
 { const P=PLACES['avocat-general'], x=P.p.x+Math.sin(P.a)*.68,z=P.p.z+Math.cos(P.a)*.68; micro(x+.25,1.50,z-.35,P.a,.34); dossier(x-.42,1.495,z+.62,P.a,5); livre(x+.44,1.495,z-.62,P.a+.3) }
 { const P=PLACES.defense, x=P.p.x+Math.sin(P.a)*.66,z=P.p.z+Math.cos(P.a)*.66; micro(x-.02,1.05,z-.42,P.a,.32); dossier(x+.04,1.045,z+.78,P.a,3); livre(x+.1,1.045,z-.85,P.a+.4) }
 { const P=PLACES.greffier,x=P.p.x+Math.sin(P.a)*.6,z=P.p.z+Math.cos(P.a)*.6; dossier(x+.4,1.20,z+.45,P.a,6); micro(x-.3,1.2,z-.3,P.a,.28) }
 micro(.17,1.09,-1.03,Math.PI,.27);
 // table des pièces à conviction
 b('cheneH',-1.9,0,-3.0,.0).boite(0,.74,0,1.5,.045,.75,.01); b('chene',-1.9,0,-3.0); for(const [x,z] of [[-.66,-.3],[.66,-.3],[-.66,.3],[.66,.3]])B.chene.boite(x,0,z,.06,.74,.06,.008); B.chene.boite(0,.62,0,1.4,.11,.66,.006); dossier(-2.35,.79,-3.05,.2,3); b('chemise',-1.5,.786,-2.9,-.3).boite(0,0,0,.30,.10,.22,.006);

 const salle=new T.Group(); scene.add(salle); for(const k of Object.keys(B)){ if(!B[k].p.length)continue; const o=B[k].maille(M[k],k!=='verre'&&k!=='plafond'); salle.add(o) }

 // --- battants de la porte
 const battants=[-1,1].map(s=>{const g=new T.Group(),h=new Bati();h.boite(-s*.60,0,0,1.19,3.24,.07,.01);for(const f of [0,Math.PI]){h.repere(0,0,0,f);const k=f?s:-s;h.cadre(k*.60,.18,.035,.98,.9).cadre(k*.60,1.22,.035,.98,1.85)} g.add(h.maille(M.chene)); const p=new Bati();p.tourne(-s*1.08,1.15,.06,[[0,0],[.03,.01],[.035,.04],[0,.07]],14).tourne(-s*1.08,1.15,-.09,[[0,0],[.03,.01],[.035,.04],[0,.07]],14);g.add(p.maille(M.laiton)); g.position.set(s*1.2,0,Z1-.02);g.scale.x=1; salle.add(g);return {g,s}});
 // le jour de la salle filtre sous la porte et entre les battants
 const jour=new T.Group(), mj=new T.MeshBasicMaterial({color:new T.Color(5.5,3.5,1.6)}); for(const [l,h,x,y] of [[2.3,.014,0,.007],[.008,3.2,0,1.62]]){const m=new T.Mesh(new T.PlaneGeometry(l,h),mj);m.position.set(x,y,Z1+.03);jour.add(m)} salle.add(jour);
 // lettres de laiton au fronton
 { const c=document.createElement('canvas');c.width=1536;c.height=192;const g=c.getContext('2d');g.fillStyle='#000';g.fillRect(0,0,1536,192);g.fillStyle='#fff';g.font='500 124px Newsreader, Georgia, serif';g.textAlign='center';g.textBaseline='middle';try{g.letterSpacing='18px'}catch{} g.fillText('COUR D’ASSISES',777,104); const x=new T.CanvasTexture(c);x.anisotropy=8; const m=new T.Mesh(new T.PlaneGeometry(3.5,.4375),new T.MeshStandardMaterial({color:'#d9a94f',metalness:.6,roughness:.55,alphaMap:x,transparent:true,envMapIntensity:2})); m.position.set(0,3.735,Z1+.36+.205);salle.add(m) }
 const porte=v=>{battants.forEach(({g,s})=>g.rotation.y=s*v*1.5);jour.visible=v<.03};

 // --- verrières, ciel
 const ciel=new T.ShaderMaterial({uniforms:{uHaut:{value:new T.Color()},uBas:{value:new T.Color()},uF:{value:1}},vertexShader:'varying vec3 vM;void main(){vM=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(vM,1.);}',fragmentShader:`uniform vec3 uHaut,uBas;uniform float uF;varying vec3 vM;float h(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
  void main(){ float y=(vM.y-3.6)/4.6; vec3 v=normalize(vM-cameraPosition); float pl=vM.z*.5+v.z*6.; float toits=2.0+.8*n(vec2(pl*1.3,2.))+.35*step(.72,n(vec2(pl*5.,7.))); float haut=vM.y-3.6+v.y*7.; vec3 c=mix(uBas,uHaut,smoothstep(0.,1.,y+v.y)); c*=.86+.22*n(vec2(vM.z*3.+v.z*2.,vM.y*2.)); c=mix(c,c*.34,smoothstep(.15,-.15,haut-toits*.5)); c*=.94+.1*n(vec2(vM.z*34.,vM.y*9.)); gl_FragColor=vec4(c*uF,1.); }`});
 for(const z of FENETRES){ const s=new T.Shape();s.moveTo(-.95,3.75);s.lineTo(-.95,7.15);s.absarc(0,7.15,.95,Math.PI,0,true);s.lineTo(.95,3.75);s.closePath(); const g=new T.Mesh(new T.ShapeGeometry(s,20),ciel); g.rotation.y=Math.PI/2; g.position.set(-L-.5,0,z); salle.add(g) }

 // --- horloge de la salle
 const horloge=new T.Group(); { const c=document.createElement('canvas');c.width=c.height=512;const g=c.getContext('2d');g.fillStyle='#e6dcc4';g.fillRect(0,0,512,512);const o=g.createRadialGradient(256,256,90,256,256,256);o.addColorStop(0,'rgba(120,90,40,0)');o.addColorStop(1,'rgba(90,60,25,.35)');g.fillStyle=o;g.fillRect(0,0,512,512);g.translate(256,256);g.fillStyle='#17110c';g.textAlign='center';g.textBaseline='middle';g.font='600 50px Newsreader,Georgia,serif';['XII','I','II','III','IV','V','VI','VII','VIII','IX','X','XI'].forEach((n,i)=>{g.save();g.rotate(i*Math.PI/6);g.fillText(n,0,-186);g.restore()});for(let i=0;i<60;i++){g.save();g.rotate(i*Math.PI/30);g.fillRect(-(i%5?1:2.5),-236,i%5?2:5,i%5?10:16);g.restore()}
  const x=new T.CanvasTexture(c);x.colorSpace=T.SRGBColorSpace;x.anisotropy=8; const cad=new T.Mesh(new T.CircleGeometry(.36,48),new T.MeshStandardMaterial({map:x,roughness:.6}));cad.receiveShadow=true;horloge.add(cad); const an=new T.Mesh(new T.TorusGeometry(.375,.032,14,64),M.laiton);an.castShadow=true;horloge.add(an); const ai=(l,e)=>{const s=new T.Shape();s.moveTo(-e,-.05);s.lineTo(-e*.5,l);s.lineTo(0,l+.02);s.lineTo(e*.5,l);s.lineTo(e,-.05);s.closePath();const m=new T.Mesh(new T.ShapeGeometry(s),M.noir);m.position.z=.012;horloge.add(m);return m}; horloge.petite=ai(.19,.011);horloge.grande=ai(.29,.008);horloge.grande.position.z=.018; horloge.position.set(0,5.28,Z0+.33); horloge.scale.setScalar(.86); salle.add(horloge) }
 const heure=h=>{horloge.grande.rotation.z=-(h%1)*Math.PI*2;horloge.petite.rotation.z=-(h%12)/12*Math.PI*2};

 // --- lustres et lampes
 const globe=new T.MeshStandardMaterial({color:'#efe3cc',emissive:'#ffb565',emissiveIntensity:0,roughness:.35}); const points=[], lustres=new Bati(), globes=[];
 for(const z of [-5.2,1.2,7.6]){ const y=5.9; lustres.repere(0,0,0).tube([V(0,H-.3,z),V(0,y+.35,z)],.016,2,8).tourne(0,y-.05,z,[[0,-.12],[.03,-.10],[.06,-.03],[.045,.05],[.08,.10],[.05,.16],[.02,.4],[0,.42]],20); const r=1.0; lustres.tube([...Array(33)].map((_,i)=>V(Math.cos(i/32*6.2832)*r,y,z+Math.sin(i/32*6.2832)*r)),.016,80,8); for(let i=0;i<8;i++){const a=i/8*6.2832+.2,c=Math.cos(a),s=Math.sin(a); lustres.tube([V(0,y+.02,z),V(c*.5,y-.10,z+s*.5),V(c*r,y,z+s*r)],.011,14,7).tourne(c*r,y,z+s*r,[[0,-.03],[.03,-.02],[.055,.02],[.06,.035],[0,.035]],14); globes.push(V(c*r,y+.125,z+s*r))} const p=new T.PointLight('#ffb770',0,16,1.7);p.position.set(0,y-.25,z);scene.add(p);points.push(p) }
 for(const [x,z] of [[-2.0,-5.55],[2.0,-5.55]]){ lustres.repere(x,1.366,z+.15).tourne(0,0,0,[[0,0],[.08,0],[.075,.015],[.02,.03],[.011,.05],[.011,.34],[0,.34]],20); globes.push(V(x,1.366+.40,z+.15)); const p=new T.PointLight('#ffb060',0,4.5,1.9);p.position.set(x,1.86,z+.1);p.faible=true;scene.add(p);points.push(p) }
 salle.add(lustres.maille(M.laiton)); const ig=new T.InstancedMesh(new T.SphereGeometry(.095,24,18),globe,globes.length);globes.forEach((p,i)=>ig.setMatrixAt(i,new T.Matrix4().makeTranslation(...p)));salle.add(ig);

 // --- soleil
 const soleil=new T.DirectionalLight('#fff',0); soleil.castShadow=true; soleil.shadow.mapSize.set(q.ombre,q.ombre); const c=soleil.shadow.camera; c.left=-11.6;c.right=11.6;c.top=7.5;c.bottom=-7.5;c.near=1;c.far=40; soleil.shadow.bias=-.0006; soleil.shadow.normalBias=.018; soleil.shadow.radius=2.2; scene.add(soleil,soleil.target); soleil.target.position.set(0,2.4,2);
 const ambiance=new T.HemisphereLight('#fff','#fff',0); scene.add(ambiance);
 // lumière renvoyée par le parquet vers la cour
 const renvoi=new T.SpotLight('#ffe9cf',0,16,.95,1,1.2); renvoi.position.set(.6,5.2,1.6); renvoi.target.position.set(0,1.5,-6.6); scene.add(renvoi,renvoi.target);
 // le vestibule : une lanterne devant la porte, et le jour de la salle qui passe dessous
 const lanterne=new T.PointLight('#ffc27a',34,10,1.5); lanterne.position.set(1.4,4.6,16.2); scene.add(lanterne); const rasant=new T.SpotLight('#ffd9a8',46,6,.9,1,1.4); rasant.position.set(-2.6,3.6,16.4); rasant.target.position.set(.5,1.2,13); scene.add(rasant,rasant.target);
 const vestibule=v=>{lanterne.intensity=34*v;rasant.intensity=46*v};
 return {M,salle,porte,heure,ciel,globe,points,soleil,ambiance,renvoi,vestibule};
}

// Les heures du procès. az : azimut du soleil (rad, depuis -x vers +z), el : hauteur.
export const HEURES={
 matin:{h:9.63,az:-.42,el:.60,sol:'#ffe7c6',si:9.5,haut:'#a9c6e8',bas:'#f1ece0',ciel:5.2,lampe:0,amb:.95,env:1.7,exp:1.24,brume:.36,teinte:[1.01,1.0,.985]},
 midi:{h:11.75,az:.10,el:.74,sol:'#fff0d8',si:10,haut:'#b4cdea',bas:'#f4f0e6',ciel:5.8,lampe:0,amb:.95,env:1.7,exp:1.18,brume:.25,teinte:[1.0,1.0,1.0]},
 apresmidi:{h:15.2,az:.34,el:.47,sol:'#ffd9a2',si:11,haut:'#a8c0dc',bas:'#f6e7c8',ciel:4.6,lampe:.12,amb:1.05,env:1.7,exp:1.2,brume:.42,teinte:[1.03,1.0,.95]},
 soir:{h:17.9,az:.46,el:.20,sol:'#ff9a4c',si:12,haut:'#5d6f9c',bas:'#f2a25a',ciel:2.3,lampe:.55,amb:.62,env:1.7,exp:1.28,brume:.62,teinte:[1.06,.99,.90]},
 nuit:{h:21.35,az:.3,el:.5,sol:'#7f9fe0',si:.34,haut:'#0c1530',bas:'#1a2440',ciel:.42,lampe:1,amb:.34,env:1.7,exp:1.35,brume:.4,teinte:[1.04,1.0,.94]},
};
