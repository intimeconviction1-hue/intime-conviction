// L'objectif : profondeur de champ, lumière dans la poussière, halo, grain, et le croquis d'audience.
import * as T from '../vendor/three.js';

const VS='varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}';
const TETE=`precision highp float; varying vec2 vUv;
float ha(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float ign(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
float no(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(ha(i),ha(i+vec2(1,0)),f.x),mix(ha(i+vec2(0,1)),ha(i+1.),f.x),f.y);}
`;
const PROF=`uniform sampler2D tP; uniform float uN,uL; float lin(float d){return uN*uL/(uL-d*(uL-uN));}`;
const passe=(u,f,o={})=>new T.ShaderMaterial({uniforms:u,vertexShader:VS,fragmentShader:TETE+f,depthTest:false,depthWrite:false,toneMapped:false,...o});

export class Objectif{
 constructor(rendu,q){
  this.r=rendu; this.q=q; this.cam=new T.OrthographicCamera(-1,1,1,-1,0,1); this.quad=new T.Mesh(new T.PlaneGeometry(2,2)); this.sc=new T.Scene(); this.sc.add(this.quad); this.quad.frustumCulled=false;
  this.reg={foyer:5,ouverture:1,exposition:1,teinte:new T.Vector3(1,1,1),vignette:1,voile:0,croquis:0,brume:1,halo:1,noir:0};
  const u=v=>({value:v}), px=u(new T.Vector2()), P={tP:u(null),uN:u(.1),uL:u(60)}; this.P=P; this.px=px;
  this.mAO=passe({...P,px,uProj:u(new T.Matrix4()),uInv:u(new T.Matrix4())},PROF+`uniform vec2 px; uniform mat4 uProj,uInv;
   vec3 pos(vec2 u){float d=textureLod(tP,u,0.).r;vec4 p=uInv*vec4(vec3(u,d)*2.-1.,1.);return p.xyz/p.w;}
   void main(){ vec3 p=pos(vUv); if(-p.z>40.){gl_FragColor=vec4(1);return;} vec2 e=px; vec3 a=pos(vUv+vec2(e.x,0))-p,b=p-pos(vUv-vec2(e.x,0)),c=pos(vUv+vec2(0,e.y))-p,d=p-pos(vUv-vec2(0,e.y)); vec3 n=normalize(cross(abs(a.z)<abs(b.z)?a:b,abs(c.z)<abs(d.z)?c:d));
    float o=0.,w=0.,r0=ign(gl_FragCoord.xy); for(int i=0;i<14;i++){ float k=(float(i)+r0)/14., an=(float(i)+r0*6.28)*2.399963, R=mix(.03,.55,k*k); vec2 of=vec2(cos(an),sin(an))*R*uProj[1][1]*.5/max(-p.z,.3); of.x*=px.x/px.y; vec3 v=pos(vUv+of)-p; float l=length(v); o+=max(dot(n,v)/(l+.0001)-.06,0.)*smoothstep(.75,.1,l); w+=1.; }
    gl_FragColor=vec4(vec3(clamp(1.-1.75*o/w,0.,1.)),1.); }`);
  this.mBrume=passe({...P,tO:u(null),uOn:u(0),uCM:u(new T.Matrix4()),uInv:u(new T.Matrix4()),uOM:u(new T.Matrix4()),uCP:u(new T.Vector3()),uSol:u(new T.Vector3()),uC:u(new T.Color()),uK:u(1),uT:u(0)},`uniform sampler2D tP; uniform highp sampler2DShadow tO; uniform float uOn,uK,uT; uniform mat4 uCM,uInv,uOM; uniform vec3 uCP,uSol,uC;
   float n3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);float n=i.x+i.y*57.+113.*i.z;vec4 a=fract(sin(vec4(n,n+1.,n+57.,n+58.))*43758.5),b=fract(sin(vec4(n,n+1.,n+57.,n+58.)+113.)*43758.5);vec4 m=mix(a,b,f.z);return mix(mix(m.x,m.y,f.x),mix(m.z,m.w,f.x),f.y);}
   void main(){ float d=textureLod(tP,vUv,0.).r; vec4 h=uInv*vec4(vec3(vUv,d)*2.-1.,1.); vec3 w=(uCM*vec4(h.xyz/h.w,1.)).xyz, v=w-uCP; float L=min(length(v),24.); v=normalize(v); const int N=${q.brume}; float st=L/float(N), t=st*ign(gl_FragCoord.xy+uT*37.), s=0.;
    if(uOn>.5)for(int i=0;i<N;i++){ vec3 p=uCP+v*t; if(p.x>-7.5&&p.x<7.5){ vec4 o=uOM*vec4(p,1.); o.xyz/=o.w; float l=texture(tO,vec3(o.xy,o.z)); float f=.55+.9*n3(p*.55+vec3(uT*.05,uT*.02,0.)); s+=l*f*st; } t+=st; }
    float c=dot(v,-uSol), ph=.35+1.25*pow(max(.5+.5*-c,0.),4.); gl_FragColor=vec4(uC*s*uK*.0105*ph,1.); }`);
  this.mFlou=passe({tD:u(null),px,uD:u(new T.Vector2())},`uniform sampler2D tD;uniform vec2 px,uD;void main(){vec4 c=vec4(0.);float w=0.;for(int i=-3;i<=3;i++){float k=exp(-float(i*i)*.14);c+=textureLod(tD,vUv+uD*px*float(i)*1.5,0.)*k;w+=k;}gl_FragColor=c/w;}`);
  this.mMele=passe({tD:u(null),tA:u(null),tB:u(null)},`uniform sampler2D tD,tA,tB;void main(){vec3 c=textureLod(tD,vUv,0.).rgb;float a=textureLod(tA,vUv,0.).r;float l=dot(c,vec3(.3,.6,.1));c*=mix(a,1.,smoothstep(.35,2.2,l)*.65);c+=textureLod(tB,vUv,0.).rgb;gl_FragColor=vec4(min(c,vec3(60.)),1.);}`);
  // flou optique : disque en spirale dorée, le net ne bave pas sur le flou
  this.mBokeh=passe({...P,tD:u(null),px,uF:u(5),uO:u(1)},PROF+`uniform sampler2D tD;uniform vec2 px;uniform float uF,uO; float coc(float z){return clamp((z-uF)/z*uO,-1.,1.);}
   void main(){ float z=lin(textureLod(tP,vUv,0.).r), c=coc(z), R=12.*${q.flou.toFixed(2)}; vec3 s=textureLod(tD,vUv,0.).rgb; float w=1.,m=abs(c); s*=w; float a0=ign(gl_FragCoord.xy)*6.28; for(int i=1;i<${q.bokeh};i++){ float k=sqrt(float(i)/float(${q.bokeh})); float a=float(i)*2.399963+a0; vec2 o=vec2(cos(a),sin(a))*k*R*px; float zz=lin(textureLod(tP,vUv+o,0.).r), cc=abs(coc(zz)); if(zz>z+.15)cc=min(cc,abs(c)*1.6); float g=smoothstep(k-.14,k+.06,cc); vec3 t=min(textureLod(tD,vUv+o,0.).rgb,vec3(14.)); g*=1.+.35*dot(t,vec3(.2)); s+=t*g; w+=g; m=max(m,cc*g); } gl_FragColor=vec4(s/w,clamp(m,0.,1.)); }`);
  this.mBas=passe({tD:u(null),px,uS:u(0)},`uniform sampler2D tD;uniform vec2 px;uniform float uS;void main(){vec3 c=textureLod(tD,vUv,0.).rgb*4.;vec2 h=px*.5;c+=textureLod(tD,vUv+h,0.).rgb+textureLod(tD,vUv-h,0.).rgb+textureLod(tD,vUv+vec2(h.x,-h.y),0.).rgb+textureLod(tD,vUv+vec2(-h.x,h.y),0.).rgb;c/=8.;if(uS>0.){float l=max(max(c.r,c.g),c.b);c*=smoothstep(uS,uS*2.6,l);c=min(c,vec3(16.));}gl_FragColor=vec4(c,1.);}`);
  this.mHaut=passe({tD:u(null),px},`uniform sampler2D tD;uniform vec2 px;void main(){vec2 h=px;vec3 c=textureLod(tD,vUv+vec2(-h.x*2.,0),0.).rgb+textureLod(tD,vUv+vec2(h.x*2.,0),0.).rgb+textureLod(tD,vUv+vec2(0,h.y*2.),0.).rgb+textureLod(tD,vUv-vec2(0,h.y*2.),0.).rgb+2.*(textureLod(tD,vUv+h,0.).rgb+textureLod(tD,vUv-h,0.).rgb+textureLod(tD,vUv+vec2(h.x,-h.y),0.).rgb+textureLod(tD,vUv+vec2(-h.x,h.y),0.).rgb);gl_FragColor=vec4(c/12.,1.);}`,{blending:T.AdditiveBlending,transparent:true});
  this.mFin=passe({...P,tD:u(null),tF:u(null),tH:u(null),px,uE:u(1),uTe:u(new T.Vector3(1,1,1)),uV:u(1),uVo:u(0),uC:u(0),uT:u(0),uHa:u(1),uNo:u(0)},PROF+`uniform sampler2D tD,tF,tH;uniform vec2 px;uniform float uE,uV,uVo,uC,uT,uHa,uNo;uniform vec3 uTe;
   vec3 aces(vec3 c){c=mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777)*c;vec3 a=c*(c+.0245786)-.000090537,b=c*(.983729*c+.432951)+.238081;c=a/b;return clamp(mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602)*c,0.,1.);}
   vec3 scene(vec2 u){vec2 b=px*1.35;vec4 f=textureLod(tF,u,0.)*.28+.18*(textureLod(tF,u+b,0.)+textureLod(tF,u-b,0.)+textureLod(tF,u+vec2(b.x,-b.y),0.)+textureLod(tF,u+vec2(-b.x,b.y),0.));vec3 n=textureLod(tD,u,0.).rgb;vec3 c=mix(n,f.rgb,smoothstep(.06,.22,f.a));return c+textureLod(tH,u,0.).rgb*.085*uHa;}
   vec3 dev(vec3 c){c=aces(c*uE*1.05);c=pow(c,vec3(1./2.2));float l=dot(c,vec3(.3,.59,.11));c=mix(vec3(l),c,1.04);c=mix(c*vec3(.965,.99,1.05),c*uTe,smoothstep(0.,.55,l));c=mix(c,c*c*(3.-2.*c),.28);return c;}
   float lu(vec2 u){return dot(dev(scene(u)),vec3(.33,.56,.11));}
   void main(){ vec2 q=vUv-.5; vec3 c; float ab=dot(q,q)*.0028; c=vec3(scene(vUv+q*ab).r,scene(vUv).g,scene(vUv-q*ab).b); c=dev(c);
    if(uC>.001){ // croquis d'audience : fusain et pastel sur papier
     vec2 g=gl_FragCoord.xy*(900./ (1./px.y)) ; float t1=no(g*.35),t2=no(g*1.7); vec2 tr=vec2(no(g*.02)-.5,no(g*.02+9.)-.5)*.010; vec2 u=vUv+tr; vec2 e=px*(1./px.y)/720.; float s=1.5;
     float a=lu(u+e*vec2(-s,0)),b=lu(u+e*vec2(s,0)),d=lu(u+e*vec2(0,-s)),f=lu(u+e*vec2(0,s)),m=lu(u); float z=lin(textureLod(tP,u,0.).r), zz=abs(lin(textureLod(tP,u+e*vec2(s,0),0.).r)-lin(textureLod(tP,u-e*vec2(s,0),0.).r))+abs(lin(textureLod(tP,u+e*vec2(0,s),0.).r)-lin(textureLod(tP,u-e*vec2(0,s),0.).r));
     float tx=length(vec2(a-b,d-f)); float bord=smoothstep(.05,.24,tx)+.9*smoothstep(.04,.3,zz/z*2.); bord*=.55+.75*t2;
     float l=pow(clamp(m,0.,1.),.72); float h1=smoothstep(.35,.75,no(vec2((g.x+g.y)*.42,(g.x-g.y)*.035))), h2=smoothstep(.3,.8,no(vec2((g.x-g.y*.7)*.5,(g.x*.7+g.y)*.04+4.)));
     float fus=smoothstep(.62,.20,l)*h1*.62+smoothstep(.34,.06,l)*h2*.85+smoothstep(.16,.0,l)*.35; vec3 pa=vec3(.90,.855,.765)*(.94+.09*t1+.05*t2)*(1.-.07*no(g*.008)); vec3 co=dev(scene(u+tr)); float lc=dot(co,vec3(.33)); vec3 pig=clamp(mix(vec3(lc),co,1.9)+.12,0.,1.); float grain=smoothstep(.22,.72,no(vec2((g.x+g.y*.4)*.30,(g.y-g.x*.4)*.045))*.7+t2*.35);
     vec3 k=mix(pa,pa*(pig*.85+.28),grain*.80); k=mix(k,vec3(.10,.085,.08),clamp(fus+bord*.8,0.,1.)*.92); k=mix(k,vec3(.97,.94,.87),smoothstep(.80,.96,m)*grain*.6); float cad=smoothstep(.5,.40+.05*t1,max(abs(q.x),abs(q.y)))*1.; k=mix(pa,k,clamp(cad,0.,1.)); c=mix(c,k,uC); }
    float v=smoothstep(.92,.22,length(q*vec2(.92,1.06))*uV); c*=mix(mix(.26,1.,v),1.,uC); c+=(ha(gl_FragCoord.xy*.731+uT)-.5)*mix(.030,.0,uC)*(1.-.6*dot(c,vec3(.33)));
    c=mix(c,vec3(.0),uNo); c=mix(c,vec3(.93,.89,.80),uVo); gl_FragColor=vec4(c,1.); }`);
 }
 compiler(){ const s=new T.Scene(); for(const m of Object.values(this))if(m?.isMaterial)s.add(new T.Mesh(this.quad.geometry,m)); const rt=new T.WebGLRenderTarget(4,4,{type:T.HalfFloatType,depthBuffer:false}); this.r.setRenderTarget(rt); const p=this.r.compileAsync(s,this.cam); this.r.setRenderTarget(null); return p.then(()=>rt.dispose()) }
 taille(w,h){ const d=o=>{o?.depthTexture?.dispose();o?.dispose()}; [this.a,this.m,this.ao,this.ao2,this.br,this.br2,this.bk,...(this.h??[])].forEach(d); const hf=T.HalfFloatType, rt=(w,h,o={})=>new T.WebGLRenderTarget(Math.max(1,w|0),Math.max(1,h|0),{type:hf,depthBuffer:false,...o}); this.w=w;this.ht=h;
  this.a=rt(w,h,{depthBuffer:true,samples:this.q.msaa,depthTexture:new T.DepthTexture(w,h,T.UnsignedIntType)}); this.m=rt(w,h); this.ao=rt(w/2,h/2,{type:T.UnsignedByteType});this.ao2=rt(w/2,h/2,{type:T.UnsignedByteType}); const k=this.q.brumeEch; this.br=rt(w*k,h*k);this.br2=rt(w*k,h*k); this.bk=rt(w*this.q.flouEch,h*this.q.flouEch); this.h=[1,2,3,4,5,6].map(i=>rt(w/2**i,h/2**i)); }
 joue(m,cible){this.quad.material=m;this.r.setRenderTarget(cible);this.r.render(this.sc,this.cam)}
 rendre(scene,cam,soleil,t,cible=null){ const R=this.r,g=this.reg,q=this.q, auto=R.autoClear; R.setRenderTarget(this.a);R.clear();R.render(scene,cam); R.autoClear=false; this.P.tP.value=this.a.depthTexture;this.P.uN.value=cam.near;this.P.uL.value=cam.far; const px=(a)=>this.px.value.set(1/a.width,1/a.height);
  if(q.ao){px(this.a);this.mAO.uniforms.uProj.value.copy(cam.projectionMatrix);this.mAO.uniforms.uInv.value.copy(cam.projectionMatrixInverse);this.joue(this.mAO,this.ao);px(this.ao);const f=this.mFlou.uniforms;f.tD.value=this.ao.texture;f.uD.value.set(1,0);this.joue(this.mFlou,this.ao2);f.tD.value=this.ao2.texture;f.uD.value.set(0,1);this.joue(this.mFlou,this.ao)} else {R.setRenderTarget(this.ao);R.setClearColor(0xffffff,1);R.clear();R.setClearColor(0,1)}
  const b=this.mBrume.uniforms, om=soleil.shadow.map; b.uOn.value=om?.depthTexture&&g.brume>0?1:0; if(om?.depthTexture)b.tO.value=om.depthTexture; b.uCM.value.copy(cam.matrixWorld);b.uInv.value.copy(cam.projectionMatrixInverse);b.uOM.value.copy(soleil.shadow.matrix);b.uCP.value.setFromMatrixPosition(cam.matrixWorld);b.uSol.value.copy(soleil.position).sub(soleil.target.position).normalize();b.uC.value.copy(soleil.color).multiplyScalar(soleil.intensity);b.uK.value=g.brume;b.uT.value=t%1000; this.joue(this.mBrume,this.br); { px(this.br);const f=this.mFlou.uniforms;f.tD.value=this.br.texture;f.uD.value.set(1,0);this.joue(this.mFlou,this.br2);f.tD.value=this.br2.texture;f.uD.value.set(0,1);this.joue(this.mFlou,this.br) }
  const m=this.mMele.uniforms;m.tD.value=this.a.texture;m.tA.value=this.ao.texture;m.tB.value=this.br.texture;this.joue(this.mMele,this.m);
  px(this.bk);const k=this.mBokeh.uniforms;k.tD.value=this.m.texture;k.uF.value=g.foyer;k.uO.value=g.ouverture;this.joue(this.mBokeh,this.bk);
  let s=this.bk; const d=this.mBas.uniforms; this.h.forEach((c,i)=>{px(s);d.tD.value=s.texture;d.uS.value=i?0:.85;this.joue(this.mBas,c);s=c}); for(let i=this.h.length-1;i>0;i--){px(this.h[i]);this.mHaut.uniforms.tD.value=this.h[i].texture;this.joue(this.mHaut,this.h[i-1])}
  const f=this.mFin.uniforms;f.tD.value=this.m.texture;f.tF.value=this.bk.texture;f.tH.value=this.h[0].texture;px(this.a);f.uE.value=g.exposition;f.uTe.value.copy(g.teinte);f.uV.value=g.vignette;f.uVo.value=g.voile;f.uC.value=g.croquis;f.uT.value=t%97;f.uHa.value=g.halo;f.uNo.value=g.noir; this.joue(this.mFin,cible); R.autoClear=auto; }
}
export const QUALITES={
 haute:{texture:2048,ombre:4096,msaa:4,ao:true,brume:30,brumeEch:.5,bokeh:44,flou:1,flouEch:.75,vernis:true,ratio:1.5,foule:true,cle:2048,meches:[7000,3000,1300]},
 moyenne:{texture:1024,ombre:2048,msaa:2,ao:true,brume:18,brumeEch:.34,bokeh:26,flou:.8,flouEch:.5,vernis:false,ratio:1.1,foule:true,cle:1024,meches:[4200,1600,0]},
 basse:{texture:512,ombre:1024,msaa:0,ao:false,brume:10,brumeEch:.25,bokeh:14,flou:.6,flouEch:.5,vernis:false,ratio:.85,foule:false,cle:512,meches:[2200,700,0]},
};
