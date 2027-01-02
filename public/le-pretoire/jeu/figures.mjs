// Personnages : chargement des sculptures, peau, cheveux, étoffes, regard, parole.
import * as T from '../vendor/three.js';
import {semer, matiereMeches} from './meches.mjs';
import {MeshoptDecoder as Meshopt} from '../vendor/meshopt_decoder.mjs';

const BRUIT=`
float h31(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.x+p.y)*p.z);}
float br(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fbm(vec3 p){return br(p)*.5+br(p*2.03+7.1)*.27+br(p*4.1+3.7)*.15+br(p*8.3)*.08;}
`;
const SOMMET_TETE=`
 float ex=abs(transformed.x)-3.15, dem=uFente*(1.-pow(min(abs(ex*.97)/1.36,1.),2.2));
 if(transformed.z>6. && abs(ex)<1.5 && transformed.y>dem-.12 && transformed.y<1.25){
  float t=clamp((transformed.y-dem)/(1.25-dem),0.,1.), y2=mix(-dem*.86,1.25,t), y3=mix(transformed.y,y2,uCligne*smoothstep(1.5,1.15,abs(ex)));
  float a=max(2.05-ex*ex-transformed.y*transformed.y,0.), b=max(2.05-ex*ex-y3*y3,0.); transformed.z+=(sqrt(b)-sqrt(a))*(1.-t*.8); transformed.y=y3; }
 float mj=aDetail.z; transformed.y-=mj*uParole*.95; transformed.z-=mj*uParole*.3;
 transformed.x*=1.-.05*uParole*smoothstep(-5.,-6.5,position.y)*smoothstep(6.,8.,position.z);
 float coin=smoothstep(1.2,2.9,abs(position.x))*smoothstep(4.2,3.1,abs(position.x))*smoothstep(-5.2,-6.5,position.y)*smoothstep(-8.4,-7.,position.y)*smoothstep(5.,7.,position.z); transformed.y+=coin*uHumeur*.35;
`;
const COULEUR=`
 vec3 P=vP; float X=abs(P.x), R=.85, duvet=0.; int M=int(vMat*255.+.5); if(uTete>.5){ float az0=atan(P.x,P.z+2.5), fl=br(vec3(az0*26.,P.y*1.1,P.z*1.1))-.5, f2=br(vec3(P.x*9.,P.y*2.2,P.z*9.))-.5; float hc=vDetail.w+fl*.34, hb=vDetail.y+f2*.22; M=hc>.55?1:hb>.5?8:0; } vec3 C=vec3(.5); float relief=0., frel=1.;
 float px=length(fwidth(P));
 if(M==0){
  C=uPeau; float vis=uTete;
  float rouge=.55*exp(-(pow((X-4.7)/1.9,2.)+pow((P.y+3.0)/1.9,2.)))+.6*exp(-(pow(X/1.5,2.)+pow((P.y+3.3)/1.1,2.)))*smoothstep(8.,10.,P.z)+.55*smoothstep(6.6,7.6,X)*smoothstep(-5.,-3.,P.y)+.25*exp(-(X*X*.3+pow((P.y+10.)/1.2,2.)));
  C=mix(C,C*vec3(1.12,.70,.62),rouge*vis*.5);
  C*=.90+.2*fbm(P*.55+uGraine); C=mix(C,C*vec3(.93,.80,.72),smoothstep(.56,.78,fbm(P*2.6+uGraine*3.))*(.25+.5*uAge));
  if(vis>.5){
   C=mix(C,C*vec3(.80,.66,.66),(.35+.5*uAge)*exp(-(pow((X-3.1)/1.5,2.)+pow((P.y+1.25)/.62,2.)))*smoothstep(5.,7.,P.z));
   float up=mix(-5.72,-6.72,pow(min(X/2.55,1.),1.8))-.14*exp(-X*X*9.), dn=mix(-7.82,-6.86,pow(min(X/2.45,1.),2.3));
   float lev=smoothstep(0.,.22,up-P.y)*smoothstep(0.,.25,P.y-dn)*smoothstep(7.,7.8,P.z)*step(X,2.6);
   C=mix(C,uLevres*(.82+.3*br(vec3(P.x*7.,P.y*1.2,1.))),lev*.72); R=mix(.53-.10*smoothstep(3.,0.,X)*smoothstep(-5.,2.,P.y),.36,lev);
   float fente=exp(-pow((P.y+6.67+.02*X*X)/(.075),2.))*smoothstep(2.6,2.2,X)*smoothstep(7.5,8.,P.z); C*=1.-.82*fente*(.7+.3*uParole);
   // sourcils, poil à poil
   float u=(X-1.15)/4.25, yb=2.32+.52*sin(clamp(u,0.,1.)*2.35)-.25*u, ep=mix(.52,.20,smoothstep(.1,1.,u))*uSourcil;
   float bord=abs(P.y-yb)/ep, poil=br(vec3((X*1.0+(P.y-yb)*(.9-1.3*u))*11.,(P.y-yb)*1.5,uGraine)); 
   float sb=smoothstep(1.2,.35,bord+(.5-poil)*.55)*smoothstep(-.05,.1,u)*smoothstep(1.08,.8,u)*smoothstep(4.,5.2,P.z); C=mix(C,uCheveux*.75,sb*.86);
   // ras des cils
   float e2=X-3.15, dm=uFente*(1.-pow(min(abs(e2*.97)/1.36,1.),2.2)); float cu=smoothstep(.24,.03,abs(P.y-dm-.03))*step(abs(e2),1.42)*step(6.2,P.z), cd=smoothstep(.12,.0,abs(P.y+dm*.84+.02))*step(abs(e2),1.36)*step(6.2,P.z);
   C=mix(C,vec3(.035,.022,.018),cu*.88); C=mix(C,C*vec3(.55,.38,.36),cd*.7);
   // ombre de barbe
   float zb=smoothstep(-3.9,-5.6,P.y+.28*X*step(2.2,X))*smoothstep(-.5,1.5,P.z)*smoothstep(-14.5,-11.5,P.y)*(1.-lev); C=mix(C,C*vec3(.60,.60,.64),zb*uBarbe*(.55+.45*smoothstep(.3,.7,br(P*11.))));
   frel=smoothstep(.11,.02,px); relief=(br(P*9.)*.5+br(P*17.)*.5)*.011*frel+br(P*3.2)*.012;
   relief+=uAge*.012*br(vec3(P.x*1.2,P.y*7.,P.z*1.2));
  } else { R=.55; relief=br(P*8.)*.008*smoothstep(.11,.02,px); C*=vec3(1.02,.93,.90); }
 } else if(M==1||M==8){
  float az=atan(P.x,P.z+2.5); vec3 q=M==8?vec3(P.x*9.,P.y*1.6,P.z*9.):vec3(az*52.,length(P.xz)*1.1,P.y*.6);
  if(uChignon>.5&&M==1)q=vec3(P.x*6.5,P.y*.7+atan(P.y-2.6,P.x)*2.*step(P.z,-10.),P.z*.5);
  float m=br(q)*.6+br(q*vec3(2.7,1.3,1.3))*.4; C=uCheveux*(.45+1.0*m); C=mix(C,uMeches*(.55+.6*m),uGris*(.35+.65*smoothstep(.35,.7,br(q*vec3(1.7,.6,.6)+5.)))); R=.60+.2*m; float gm=br(vec3(az*13.,length(P.xz)*.5,P.y*.28+uGraine)); C*=.62+.72*gm; relief=m*.05*smoothstep(.35,.06,px)+.12*gm; duvet=.03; C*=.62;
  if(M==8){ float de=smoothstep(.46,.92,vDetail.y)*(.42+.5*br(vec3(P.x*13.,P.y*5.,P.z*13.))); C=mix(uPeau*vec3(.66,.60,.58),uCheveux*(.9+1.1*m)+.012,clamp(de,0.,.86)); relief=m*.03*smoothstep(.35,.06,px); R=.72; duvet=0.; }
 } else if(M==2){ C=vec3(.0135,.0125,.0135); R=.86; duvet=.055; }
 else if(M==3){ C=vec3(.150,.0065,.0125); R=.84; duvet=.08; }
 else if(M==4){ C=vec3(.66,.63,.57); R=.8; duvet=.04; }
 else if(M==5){ C=vec3(.010,.010,.012); R=.33; }
 else if(M==6){ C=uTissuA; R=.9; duvet=.05; C*=.82+.36*br(vec3(P.xy*5.,P.z*5.)); }
 else if(M==7){ C=uTissuB; R=.86; duvet=.05; C*=.9+.2*br(P*6.); }
 else { C=vec3(.45,.33,.14); R=.35; }
 if(M>=2&&M!=8&&M!=9){ float f=smoothstep(.16,.03,px); relief=(sin((P.x+P.y*.5)*19.)*sin((P.y-P.z*.6)*19.)*.006+br(P*7.)*.01)*f+br(P*vec3(.9,.35,.9))*.10; }
 diffuseColor.rgb=C;
`;

let tampons=null, table=null;
export async function charger(base, avance=()=>{}){
 const [j,r]=await Promise.all([fetch(new URL('figures.json',base)).then(r=>r.json()),fetch(new URL('figures.bin',base))]);
 table=j; const total=+r.headers.get('content-length')||Object.values(j).reduce((a,v)=>Math.max(a,v.ix[0]+v.ix[1]),0);
 if(!r.ok)throw Error('Personnages introuvables');
 if(r.body?.getReader){ const l=r.body.getReader(),m=[];let n=0;for(;;){const {done,value}=await l.read();if(done)break;m.push(value);n+=value.length;avance(Math.min(1,n/total))} const u=new Uint8Array(n);let o=0;for(const x of m){u.set(x,o);o+=x.length} tampons=u.buffer }
 else tampons=await r.arrayBuffer();
 await Meshopt.ready;
}
const geos=new Map();
function geo(cle){
 if(geos.has(cle))return geos.get(cle);
 const d=table[cle], g=new T.BufferGeometry(), P=new Float32Array(d.n*3), lire=(c,pas,index)=>{const r=new Uint8Array(pas*(index?d.i:d.n));Meshopt[index?'decodeIndexBuffer':'decodeVertexBuffer'](r,index?d.i:d.n,pas,new Uint8Array(tampons,c[0],c[1]));return r.buffer}, q=new Uint16Array(lire(d.q,8));
 for(let i=0;i<d.n;i++)for(let a=0;a<3;a++)P[i*3+a]=d.mn[a]+q[i*4+a]/65535*(d.mx[a]-d.mn[a]);
 g.setAttribute('position',new T.BufferAttribute(P,3));
 g.setAttribute('normal',new T.BufferAttribute(new Int8Array(lire(d.no,4)),4,true));
 g.setAttribute('aDetail',new T.BufferAttribute(new Uint8Array(lire(d.a,4)),4,true));
 g.setIndex(new T.BufferAttribute(new Uint32Array(lire(d.ix,4,true)),1)); g.computeBoundingSphere();g.computeBoundingBox();
 g.computeBoundingSphere(); geos.set(cle,g); return g;
}
const coul=(h)=>new T.Color(h);
function matiere(o,tete){
 const m=new T.MeshStandardMaterial({color:0xffffff,roughness:.6,metalness:0,envMapIntensity:1});
 const u=m.userData.u={uPeau:{value:coul(o.peau??'#c99a80')},uLevres:{value:coul(o.levresC??'#9c5a52')},uCheveux:{value:coul(o.cheveux??'#2a1c14')},uMeches:{value:coul('#a9a49c')},uGris:{value:o.gris??0},uTissuA:{value:coul(o.tissuA??'#2b2f38')},uTissuB:{value:coul(o.tissuB??'#7b7468')},
  uAge:{value:o.age??.4},uBarbe:{value:o.ombre??0},uSourcil:{value:o.sourcil??1},uGraine:{value:o.graine??1},uTete:{value:tete?1:0},uChignon:{value:o.chignon?1:0},uFente:{value:.47*(o.ouverture??1)},uParole:{value:0},uCligne:{value:0},uHumeur:{value:o.humeur??0}};
 m.onBeforeCompile=s=>{
  Object.assign(s.uniforms,u);
  s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute vec4 aDetail; varying vec4 vDetail; flat varying float vMat; varying vec3 vP; uniform float uFente,uParole,uCligne,uHumeur;')
   .replace('#include <begin_vertex>','#include <begin_vertex>\n vDetail=aDetail; vMat=aDetail.y; vP=position;'+(tete?SOMMET_TETE:''));
  s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec4 vDetail; flat varying float vMat; varying vec3 vP; uniform vec3 uPeau,uLevres,uCheveux,uMeches,uTissuA,uTissuB; uniform float uGris,uAge,uBarbe,uSourcil,uGraine,uTete,uChignon,uFente,uParole;'+BRUIT)
   .replace('#include <map_fragment>',COULEUR)
   .replace('#include <roughnessmap_fragment>','float roughnessFactor=R;')
   .replace('#include <normal_fragment_maps>',`{ vec3 dx=dFdx(-vViewPosition), dy=dFdy(-vViewPosition); float hx=dFdx(relief)*.01, hy=dFdy(relief)*.01; vec3 r1=cross(dy,normal), r2=cross(normal,dx); float det=dot(dx,r1); vec3 g=sign(det)*(hx*r1+hy*r2); float lg=length(g), mx=.75*abs(det); if(abs(det)>1e-14){ if(lg>mx)g*=mx/lg; normal=normalize(abs(det)*normal-g); } }`)
   .replace('#include <lights_physical_pars_fragment>',T.ShaderChunk.lights_physical_pars_fragment.replace('vec3 irradiance = dotNL * directLight.color;',
     `vec3 irradiance = dotNL * directLight.color; if(gPeau>.5){ vec3 w=vec3(.34,.13,.07); float nl=dot(geometryNormal,directLight.direction); vec3 sup=max(pow(clamp((vec3(nl)+w)/(1.+w),0.,1.),vec3(1.25))-vec3(max(nl,0.)),0.)*min(directLight.color,vec3(4.))*smoothstep(-.22,.2,nl); irradiance+=sup; }`))
   .replace('#include <opaque_fragment>','outgoingLight=clamp(outgoingLight,vec3(0.),vec3(9.)); outgoingLight/=1.+.30*max(dot(outgoingLight,vec3(.3,.6,.1))-.45,0.); if(!(dot(outgoingLight,vec3(1.))>=0.))outgoingLight=vec3(0.);\n#include <opaque_fragment>').replace('void main() {','float gPeau=0.;\nvoid main() {').replace('#include <lights_fragment_begin>','gPeau=(M==0)?1.:0.;\n#include <lights_fragment_begin>')
   .replace('#include <aomap_fragment>',`{ float ao=clamp(vDetail.x,0.,1.); ao=pow(ao,1.35); reflectedLight.indirectDiffuse*=mix(vec3(ao),vec3(pow(ao,.72),ao,ao),gPeau); reflectedLight.indirectSpecular*=ao*ao; reflectedLight.directDiffuse*=mix(.45,1.,smoothstep(.15,.75,vDetail.x)); reflectedLight.directSpecular*=smoothstep(.2,.8,vDetail.x); { float nv=dot(normalize(vNormal),normalize(vViewPosition)), bs=smoothstep(.02,.34,nv); reflectedLight.directSpecular=min(reflectedLight.directSpecular*mix(.04,1.,bs),vec3(2.2)); reflectedLight.indirectSpecular*=mix(.25,1.,bs); if(gPeau>.5)reflectedLight.directDiffuse*=mix(.45,1.,smoothstep(-.02,.2,nv)); }
      float fr=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),3.5); reflectedLight.indirectDiffuse+=duvet*fr*ao*(C*1.5+.02)*4.*(reflectedLight.indirectDiffuse/max(diffuseColor.rgb,vec3(.01))); }`);
  // la fonction de lumière est déclarée avant main : gPeau doit l'être aussi
  s.fragmentShader=s.fragmentShader.replace('float gPeau=0.;\nvoid main() {','void main() {').replace('#include <common>','#include <common>\nfloat gPeau=0.;');
 };
 m.customProgramCacheKey=()=>tete?'tete':'corps';
 return m;
}
let texOeil={};
function oeil(iris){
 if(texOeil[iris])return texOeil[iris];
 const c=document.createElement('canvas');c.width=256;c.height=256;const g=c.getContext('2d'), a=29/180*256;
 const f=g.createLinearGradient(0,0,0,256); f.addColorStop(0,'#cfc6bd');f.addColorStop(.3,'#cdbfb4');f.addColorStop(.55,'#b98f84');f.addColorStop(1,'#8a5448');g.fillStyle=f;g.fillRect(0,0,256,256);
 g.strokeStyle='rgba(150,50,40,.20)';for(let i=0;i<46;i++){let x=Math.random()*256,y=150;g.beginPath();g.moveTo(x,y);while(y>62){x+=(Math.random()-.5)*9;y-=9;g.lineTo(x,y)}g.lineWidth=.6;g.stroke()}
 const t=new T.Color(iris), h=k=>`rgb(${[t.r,t.g,t.b].map(v=>Math.round(Math.pow(Math.min(1,v*k),1/2.2)*255)).join()})`;
 g.fillStyle=h(1);g.fillRect(0,0,256,a);for(let i=0;i<230;i++){g.strokeStyle=Math.random()<.5?h(2.0):h(.35);g.globalAlpha=.35;g.lineWidth=.8+Math.random();const x=Math.random()*256;g.beginPath();g.moveTo(x,12);g.lineTo(x+(Math.random()-.5)*4,a-2);g.stroke()} g.globalAlpha=1;
 let b=g.createLinearGradient(0,a-10,0,a+3);b.addColorStop(0,'rgba(10,8,8,0)');b.addColorStop(.6,'rgba(10,8,8,.85)');b.addColorStop(1,'rgba(10,8,8,0)');g.fillStyle=b;g.fillRect(0,a-10,256,13);
 g.fillStyle='#050404';g.fillRect(0,0,256,13);
 const x=new T.CanvasTexture(c);x.colorSpace=T.SRGBColorSpace;x.anisotropy=8;x.wrapS=T.RepeatWrapping;return texOeil[iris]=x;
}
let gOeil;
function lunettes(ton='#15110f'){ const g=new T.Group(), m=new T.MeshStandardMaterial({color:ton,roughness:.3,metalness:.5}); const v=new T.MeshPhysicalMaterial({color:0xffffff,transparent:true,opacity:.10,roughness:.03,metalness:0,envMapIntensity:2.2,depthWrite:false});
 for(const s of [-1,1]){ const f=new T.Shape(); f.absellipse(0,0,2.25,1.75,0,Math.PI*2); const pts=f.getPoints(40).map(p=>new T.Vector3(p.x*(1+.06*Math.sign(p.y)),p.y,0)); const t=new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts.slice(0,-1),true),48,.13,8,true),m); t.position.set(3.2*s,-.25,9.6);t.rotation.y=.12*s;g.add(t); const l=new T.Mesh(new T.ShapeGeometry(f,24),v);l.position.copy(t.position);l.rotation.copy(t.rotation);g.add(l);
  const b=new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3([[5.35*s,.35,9.3],[7.3*s,.5,6.5],[7.75*s,.5,0],[7.6*s,-.6,-2.2]].map(a=>new T.Vector3(...a))),20,.12,6),m);g.add(b) }
 const p=new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3([[-1,.15,9.75],[0,.6,10.1],[1,.15,9.75]].map(a=>new T.Vector3(...a))),10,.12,6),m);g.add(p);return g }

// o : {tete, corps, ...couleurs}. L'origine est la base du cou, en mètres.
export class Figure extends T.Group{
 constructor(o){
  super(); this.o=o; this.nom=o.nom; const k=o.taille??1; this.dedans=new T.Group(); this.dedans.scale.setScalar(.01*k); this.add(this.dedans);
  this.mCorps=matiere(o,false); this.mTete=matiere(o,true);
  const b=new T.Mesh(geo('corps:'+o.corps),this.mCorps); b.castShadow=b.receiveShadow=true; this.buste=b; this.dedans.add(b);
  this.cou=new T.Group(); this.cou.position.set(0,-2,-2.4); this.dedans.add(this.cou);
  this.crane=new T.Group(); this.crane.position.set(0,17.6,2.6); this.cou.add(this.crane);
  const t=new T.Mesh(geo('tete:'+o.tete),this.mTete); t.castShadow=t.receiveShadow=true; this.crane.add(t);
  if(o.meches){ const p=new T.Mesh(semer(o.tete,geo('tete:'+o.tete),o.meches),matiereMeches(this.mTete.userData.u)); p.receiveShadow=true; this.crane.add(p) }
  // ombres portées : même déformation inutile, la géométrie suffit
  gOeil??=new T.SphereGeometry(1.2,32,24).rotateX(Math.PI/2); this.yeux=[];
  const me=new T.MeshPhysicalMaterial({map:oeil(o.iris??'#4a3220'),roughness:.3,clearcoat:1,clearcoatRoughness:.05,envMapIntensity:1,color:0xb9aea4}); const fe=.47*(o.ouverture??1);
  me.onBeforeCompile=s=>{s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vO;').replace('#include <begin_vertex>','#include <begin_vertex>\nvO=mat3(modelMatrix)*position;').replace('#include <project_vertex>','#include <project_vertex>\n mvPosition.z-=.0008; gl_Position=projectionMatrix*mvPosition;'); s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vO;').replace('#include <opaque_fragment>',`float oy=vO.y*100.; outgoingLight*=mix(.16,1.,smoothstep(${fe.toFixed(2)},${(fe*.2).toFixed(2)},oy))*mix(.5,1.,smoothstep(-${fe.toFixed(2)},-${(fe*.45).toFixed(2)},oy));\n#include <opaque_fragment>`)};
  for(const s of [-1,1]){const y=new T.Mesh(gOeil,me);y.position.set(3.15*s,0,6.74);this.crane.add(y);this.yeux.push(y)}
  if(o.lunettes)this.crane.add(lunettes(o.lunettes));
  this.cible=new T.Vector3(0,0,10); this.aCible=false; this.parle=0; this.voix=0; this.graine=Math.random()*100; this.clin=1+Math.random()*4; this.regard=new T.Vector2(); this.sac=new T.Vector2(); this.sacT=0; this.penche=0;this.pencheC=0;this.clos=0;this.closC=0; this.leve=0; this.levee=0; this.base=null; this.lent=o.lent??1;
  this.rot=new T.Vector2(o.repos?.[0]??0,o.repos?.[1]??0); this.repos=this.rot.clone();
 }
 get yeuxMonde(){return this.crane.localToWorld(new T.Vector3(0,0,8))}
 regarder(v){ if(v){this.cible.copy(v);this.aCible=true}else this.aCible=false }
 maj(dt,t,reduit=false){
  const g=this.graine, u=this.mTete.userData.u; if(!this.base)this.base=this.position.clone();
  // se lever, se rasseoir
  this.levee+=(this.leve-this.levee)*(1-Math.exp(-dt*2.2)); this.position.y=this.base.y+this.levee*(this.o.hauteurLevee??.36); this.position.z=this.base.z; 
  const pe=1-Math.exp(-dt*1.5); this.penche+=(this.pencheC-this.penche)*pe; this.clos+=(this.closC-this.clos)*Math.min(1,dt*5);
  const souffle=reduit?0:Math.sin(t*1.25+g); this.buste.scale.set(1+.0035*souffle,1+.0025*souffle,1+.008*souffle); this.cou.position.y=-2+.10*souffle;
  // regard : d'abord les yeux, puis la tête
  let ty=this.repos.x,tp=this.repos.y;
  if(this.aCible){ const l=this.worldToLocal(this.cible.clone()); l.y-=.155*(this.o.taille??1); ty=Math.atan2(l.x,l.z); tp=-Math.atan2(l.y,Math.hypot(l.x,l.z)); }
  const my=T.MathUtils.clamp(ty,-1.05,1.05), mp=T.MathUtils.clamp(tp,-.42,.5), v=1-Math.exp(-dt*2.4/this.lent);
  this.rot.x+=(my*.86-this.rot.x)*v; this.rot.y+=(mp*.85-this.rot.y)*v;
  const fl=reduit?0:1, p=this.parle; 
  this.cou.rotation.set(this.rot.y*.5+this.penche*.26+fl*(.012*Math.sin(t*.43+g)+p*.028*Math.sin(t*2.1+g)),this.rot.x*.55*(1-.5*Math.abs(this.penche))+fl*.014*Math.sin(t*.31+g*2),fl*(.012*Math.sin(t*.27+g)+p*.02*Math.sin(t*1.3)),'YXZ');
  this.crane.rotation.set(this.rot.y*.5+this.penche*.2,this.rot.x*.45,(this.o.incline??0)+fl*.01*Math.sin(t*.37+g),'YXZ');
  this.sacT-=dt; if(this.sacT<0){this.sacT=.5+Math.random()*2.4;this.sac.set((Math.random()-.5)*.10,(Math.random()-.5)*.06)}
  const gx=T.MathUtils.clamp(ty-this.rot.x,-.5,.5)+this.sac.x*fl, gy=T.MathUtils.clamp(tp-this.rot.y,-.3,.35)+this.sac.y*fl; this.regard.x+=(gx-this.regard.x)*Math.min(1,dt*22); this.regard.y+=(gy-this.regard.y)*Math.min(1,dt*22);
  for(const y of this.yeux)y.rotation.set(this.regard.y,this.regard.x,0,'YXZ');
  // clignement
  this.clin-=dt; let c=0; if(this.clin<.16){c=Math.sin(Math.PI*T.MathUtils.clamp(1-this.clin/.16,0,1)); if(this.clin<0)this.clin=1.8+Math.random()*4.5} u.uCligne.value=Math.max(c,this.clos,T.MathUtils.clamp(this.regard.y*.9,0,.45));
  // parole
  const syl=p*Math.max(0,.45+.55*Math.sin(t*13.1+g)*Math.sin(t*7.3)+.3*Math.sin(t*21.7)); this.voix+=(syl-this.voix)*Math.min(1,dt*20); u.uParole.value=this.voix*.62;
 }
}
