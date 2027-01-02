// Chevelures : des milliers de mèches posées sur la sculpture, coiffées selon la coupe, orientées vers l'œil par la carte graphique.
import * as T from '../vendor/three.js';

const COUPES={vignal:'carre',presidente:'carre',colette:'carre',defense:'long',f1:'long',simon:'court',experte:'ras',h2:'court',f2:'court',avocatGeneral:'degarni',h1:'degarni'};
const LONG={court:[2.9,1.5],ras:[.9,.6],degarni:[2.3,1.1],chauve:[1.2,1.0],carre:[6.2,5.2],long:[7.5,7.5],barbe:[.75,.75]};
const ss=(a,b,x)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t)};
const alea=g=>()=>{g|=0;g=g+0x6D2B79F5|0;let t=Math.imul(g^g>>>15,1|g);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
// bruit doux bon marché pour grouper les mèches
const onde=(x,y,z)=>Math.sin(x*1.7+Math.sin(y*1.3)*1.4)*Math.sin(z*1.5+x*.6)+.5*Math.sin(y*2.9+z*2.1+x);

// Sens du peigne au point donné (avant projection sur le crâne)
function peigne(c,x,y,z){ const X=Math.abs(x), s=Math.sign(x)||1;
 if(c==='barbe')return [x*.05,-1,.1];
 if(c==='carre'){ const av=ss(0,4,z)*ss(2.5,5.5,y), r=x<1.4?-1:1; return [x*.16+r*(.35*ss(4,9,y)+1.9*av),-1+.35*av,(z+2)*.12*(1-av)-.2*av] }
 if(c==='long')return [s*(.25+.8*ss(2,7,z)*ss(1,6,y)),-1,-.35*ss(-2,6,z)];
 const cote=ss(4.6,6.6,X); if(y<-1&&z<0)return [x*.05,-1,-.1];
 return [(1-cote)*(.45-.05*x),-.75*cote-.6*ss(-4,-9,z),-1+.35*cote]; }

const memo=new Map();
export function semer(cle,g,n){ const k=cle+n; if(memo.has(k))return memo.get(k);
 const coupe=COUPES[cle]??'court', P=g.attributes.position.array, N=g.attributes.normal.array, A=g.attributes.aDetail.array, I=g.index.array, r=alea(cle.length*977+cle.charCodeAt(0)*131), cum=[], tri=[]; let s=0;
 for(let t=0;t<I.length;t+=3){ const a=I[t],b=I[t+1],c=I[t+2], hc=(A[a*4+3]+A[b*4+3]+A[c*4+3])/765, hb=(A[a*4+1]+A[b*4+1]+A[c*4+1])/765; if(hc<.46&&hb<.55)continue;
  const u=[P[b*3]-P[a*3],P[b*3+1]-P[a*3+1],P[b*3+2]-P[a*3+2]],v=[P[c*3]-P[a*3],P[c*3+1]-P[a*3+1],P[c*3+2]-P[a*3+2]], ar=Math.hypot(u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]); const y=P[a*3+1],z=P[a*3+2], bas=(N[a*4+1]<-95); if(bas&&hc>.46)continue;
  // plus serré à la lisière du front, là où l'œil se pose
  const lis=hc>.46&&hc<.8&&z>0?3.2:1; s+=ar*(hc>.46?lis*(z>-4?1.25:.8):.30); cum.push(s); tri.push(t) }
 const SEG=5, V=SEG+1, pos=new Float32Array(n*V*6), nor=new Int8Array(n*V*8), tan=new Float32Array(n*V*8), inf=new Uint8Array(n*V*8), idx=new Uint32Array(n*SEG*6); let q=0;
 for(let m=0;m<n;m++){ const w=r()*s; let lo=0,hi=cum.length-1; while(lo<hi){const k=lo+hi>>1;cum[k]<w?lo=k+1:hi=k} const t=tri[lo]; let a=r(),b=r(); if(a+b>1){a=1-a;b=1-b} const J=[I[t],I[t+1],I[t+2]], W=[1-a-b,a,b], mix=(T,p,o)=>T[J[0]*p+o]*W[0]+T[J[1]*p+o]*W[1]+T[J[2]*p+o]*W[2];
  let x=mix(P,3,0),y=mix(P,3,1),z=mix(P,3,2); let n0=[mix(N,4,0),mix(N,4,1),mix(N,4,2)]; {const l=Math.hypot(...n0)||1;n0=n0.map(v=>v/l)} const hc=mix(A,4,3)/255, ao=mix(A,4,0)/255, jaw=mix(A,4,2)/255, poil=hc<.46, c=poil?'barbe':coupe;
  const gr=onde(x*.55,y*.35,z*.55), L0=LONG[c], cote=ss(4.6,6.6,Math.abs(x)), L=(L0[0]*(1-cote)+L0[1]*cote)*(.55+.75*r())*(c==='carre'||c==='long'?1-.45*ss(-3,-9,y):1), vol=r()<.035, lev=poil?.16:(c==='ras'?.05:vol?.5:.10+.16*r()), pas=L/SEG, angle=gr*.20+(r()-.5)*(vol?.9:.30), teinte=Math.min(255,Math.max(0,(poil?170:128)+gr*46+(r()-.5)*130)), larg=(poil?.045:.062+.06*r());
  x-=n0[0]*.05;y-=n0[1]*.05;z-=n0[2]*.05; let nn=n0; const pts=[]; let fige=false;
  for(let i=0;i<V;i++){ const u=i/SEG; let f=peigne(c,x,y,z); const pr=f[0]*nn[0]+f[1]*nn[1]+f[2]*nn[2]; f=f.map((v,o)=>v-nn[o]*pr); let l=Math.hypot(...f)||1; f=f.map(v=>v/l); const g2=[nn[1]*f[2]-nn[2]*f[1],nn[2]*f[0]-nn[0]*f[2],nn[0]*f[1]-nn[1]*f[0]], ca=Math.cos(angle*(.4+u)),sa=Math.sin(angle*(.4+u)); let d=f.map((v,o)=>v*ca+g2[o]*sa+nn[o]*lev*(i<2?1:.25-.5*u)); l=Math.hypot(...d)||1; d=d.map(v=>v/l); pts.push([x,y,z,d,nn]); if(!poil&&z>4.2&&Math.abs(x)<5.5&&y<(coupe==='carre'||coupe==='long'?4.3:5.2)+gr*.35)fige=true; if(!fige){x+=d[0]*pas;y+=d[1]*pas;z+=d[2]*pas}
   // la normale suit la courbe du crâne ; sous les oreilles la mèche tombe droit
   const cy=y>2?y-3:0, e=[x/54,cy/74,(z+1.5)/88], le=Math.hypot(...e)||1, k=poil?0:.55; nn=nn.map((v,o)=>v*(1-k)+e[o]/le*k); l=Math.hypot(...nn)||1; nn=nn.map(v=>v/l) }
  for(let i=0;i<V;i++){ const [X,Y,Z,d,e]=pts[i],u=i/SEG,lw=larg*(1-.82*u*u); for(const c2 of [-1,1]){ const j=q*3,h=q*4; pos[j]=X;pos[j+1]=Y;pos[j+2]=Z; for(let o=0;o<3;o++){nor[h+o]=e[o]*127;tan[h+o]=d[o]} tan[h+3]=c2*lw; inf[h]=teinte;inf[h+1]=u*255;inf[h+2]=ao*255;inf[h+3]=jaw*255; q++ } }
  const B=m*V*2; for(let i=0;i<SEG;i++){const o=(m*SEG+i)*6,v=B+i*2;idx[o]=v;idx[o+1]=v+1;idx[o+2]=v+2;idx[o+3]=v+1;idx[o+4]=v+3;idx[o+5]=v+2} }
 const G=new T.BufferGeometry(); G.setAttribute('position',new T.BufferAttribute(pos,3));G.setAttribute('normal',new T.BufferAttribute(nor,4,true));G.setAttribute('aT',new T.BufferAttribute(tan,4));G.setAttribute('aM',new T.BufferAttribute(inf,4,true));G.setIndex(new T.BufferAttribute(idx,1));G.boundingSphere=new T.Sphere(new T.Vector3(0,0,0),26); alleger(G); memo.set(k,G); return G }
// une fois dans la carte graphique, la copie en mémoire vive ne sert plus
export const alleger=g=>{ if(!g.boundingSphere)g.computeBoundingSphere(); for(const a of [...Object.values(g.attributes),g.index])a?.onUpload(function(){this.array=null}) };

export const PIX={value:.0005};   // largeur d'un pixel à un mètre
export function matiereMeches(u){ const m=new T.MeshStandardMaterial({color:0xffffff,roughness:.46,metalness:0,side:T.DoubleSide});
 m.onBeforeCompile=s=>{ Object.assign(s.uniforms,{uCheveux:u.uCheveux,uMeches:u.uMeches,uGris:u.uGris,uParole:u.uParole,uPix:PIX});
  s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute vec4 aT,aM; varying vec4 vM; varying vec3 vTg; uniform float uParole,uPix;').replace('#include <begin_vertex>','#include <begin_vertex>\n vM=aM; transformed.y-=aM.w*uParole*.95; transformed.z-=aM.w*uParole*.3;')
   .replace('#include <project_vertex>','vec4 mvPosition=modelViewMatrix*vec4(transformed,1.); vec3 tv=normalize(mat3(modelViewMatrix)*aT.xyz), cv=cross(tv,normalize(mvPosition.xyz)); vTg=tv; mvPosition.xyz+=cv/max(length(cv),.02)*sign(aT.w)*max(abs(aT.w)*.01,-mvPosition.z*uPix*.40); gl_Position=projectionMatrix*mvPosition;');
  s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec4 vM; varying vec3 vTg; uniform vec3 uCheveux,uMeches; uniform float uGris;')
   .replace('#include <map_fragment>',' float tm=vM.x; vec3 C=uCheveux*(.50+1.05*tm); C=mix(C,uMeches*(.62+.62*tm),clamp(uGris*(.12+1.1*smoothstep(.30,.80,fract(tm*7.13))),0.,1.)); C*=mix(.50,1.14,smoothstep(0.,.55,vM.y)); diffuseColor.rgb=C;')
   .replace('#include <normal_fragment_maps>','normal=normalize(normalize(vNormal)+normalize(vTg)*((fract(vM.x*13.7)-.5)*.55+.10));')
   .replace('#include <aomap_fragment>','{ float ao=mix(.35,1.,smoothstep(.1,.9,vM.z))*mix(.55,1.,vM.y); reflectedLight.indirectDiffuse*=ao; reflectedLight.indirectSpecular*=ao*.30; reflectedLight.directSpecular*=vec3(.42)+1.6*C; reflectedLight.directDiffuse*=mix(.55,1.,vM.y); }')
   .replace('#include <opaque_fragment>','outgoingLight=clamp(outgoingLight,vec3(0.),vec3(6.)); outgoingLight/=1.+.16*max(dot(outgoingLight,vec3(.3,.6,.1))-.5,0.);\n#include <opaque_fragment>') };
 m.customProgramCacheKey=()=>'meches'; return m }
