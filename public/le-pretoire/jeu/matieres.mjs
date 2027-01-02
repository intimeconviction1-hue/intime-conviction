// Matières de la salle, calculées par la carte graphique au chargement : aucun fichier image.
import * as T from '../vendor/three.js';

const COMMUN=`
precision highp float; varying vec2 vUv;
float h21(vec2 p){p=fract(p*vec2(234.34,435.345));p+=dot(p,p+34.23);return fract(p.x*p.y);}
// bruit périodique de période n, pour des textures sans raccord
float n2(vec2 p,vec2 n){vec2 i=floor(p),f=fract(p);f=f*f*f*(f*(f*6.-15.)+10.);vec2 a=mod(i,n),b=mod(i+1.,n);return mix(mix(h21(a),h21(vec2(b.x,a.y)),f.x),mix(h21(vec2(a.x,b.y)),h21(b),f.x),f.y);}
float f2(vec2 p,vec2 n){return n2(p,n)*.5+n2(p*2.,n*2.)*.25+n2(p*4.,n*4.)*.13+n2(p*8.,n*8.)*.07+n2(p*16.,n*16.)*.05;}
`;
// chaque recette rend : couleur (linéaire), hauteur, rugosité
const RECETTES={
 chene:`void mat(vec2 u,out vec3 c,out float h,out float r){
  vec2 w=vec2(u.x+ (f2(u*vec2(3.,2.),vec2(3.,2.))-.5)*.10,u.y);
  float veine=f2(w*vec2(22.,2.),vec2(22.,2.)), cerne=.5+.5*sin((w.x*9.+f2(u*vec2(2.,1.),vec2(2.,1.))*2.6)*6.2831);
  float pore=smoothstep(.62,.86,n2(u*vec2(300.,10.),vec2(300.,10.)))*smoothstep(.35,.8,cerne);
  float maille=smoothstep(.70,.9,n2(u*vec2(46.,7.)+veine,vec2(46.,7.)));
  float t=veine*.55+cerne*.35; c=mix(vec3(.078,.031,.012),vec3(.205,.090,.036),t); c=mix(c,c*1.35,maille*.35); c*=1.-.55*pore; c*=.82+.36*f2(u*vec2(2.,3.)+.3,vec2(2.,3.));
  h=.5+.18*veine-.5*pore+.1*cerne; r=.36+.20*veine+.25*pore; }`,
 parquet:`void mat(vec2 u,out vec3 c,out float h,out float r){
  // point de Hongrie : lames en chevrons
  float N=4., L=14.; vec2 p=u*vec2(N,L); float col=floor(p.x), s=mod(col,2.)*2.-1.; float fx=fract(p.x); float y=p.y+s*(fx-.5)*3.2; float lame=floor(y), fy=fract(y);
  float id=h21(vec2(col,mod(lame,L))+3.1); vec2 g=vec2(fx*.5+id*7.,fy*.25+id*3.); float veine=f2(vec2(fract(g.y*1.)*18.,fract(g.x)*2.),vec2(18.,2.));
  c=mix(vec3(.070,.030,.012),vec3(.190,.092,.040),veine*.7+.25*id); c*=.72+.5*id; float jx=min(fx,1.-fx)*L/N*.32, jy=min(fy,1.-fy); float j=smoothstep(.0,.05,min(jx,jy));
  c*=mix(.25,1.,j); float us=f2(u*vec2(3.),vec2(3.)); h=.5*j+.1*veine; r=.27+.16*veine+.28*smoothstep(.45,.7,us)+.3*(1.-j); }`,
 platre:`void mat(vec2 u,out vec3 c,out float h,out float r){ float a=f2(u*4.,vec2(4.)),b=f2(u*26.,vec2(26.)); c=vec3(.52,.455,.355)*(.80+.28*a+.10*b); c=mix(c,c*vec3(.72,.66,.58),smoothstep(.55,.85,f2(u*vec2(7.,2.),vec2(7.,2.)))*.5); h=.5+.25*b+.2*a; r=.92; }`,
 cuir:`void mat(vec2 u,out vec3 c,out float h,out float r){ vec2 p=u*96.; float m=9.; vec2 i=floor(p); for(int a=-1;a<=1;a++)for(int b=-1;b<=1;b++){vec2 k=i+vec2(a,b),q=mod(k,96.);vec2 o=vec2(h21(q),h21(q+9.7));m=min(m,length(k+o-p));} float g=smoothstep(.05,.55,m); c=vec3(.060,.010,.014)*(.65+.5*f2(u*5.,vec2(5.))); c*=1.25-.45*g; h=1.-g*.9; r=.40+.2*g; }`,
 marbre:`void mat(vec2 u,out vec3 c,out float h,out float r){ float a=f2(u*3.,vec2(3.)); float v=pow(1.-abs(sin((u.x*2.+u.y*1.+a*2.4)*6.2831*.5)),14.); float v2=pow(1.-abs(sin((u.y*3.+a*3.)*6.2831*.5)),24.); c=mix(vec3(.45,.42,.38),vec3(.62,.59,.54),a); c=mix(c,vec3(.17,.15,.14),v*.6+v2*.35); h=.5; r=.16+.1*a; }`,
 velours:`void mat(vec2 u,out vec3 c,out float h,out float r){ float a=f2(u*40.,vec2(40.)),b=f2(u*3.,vec2(3.)); c=vec3(.085,.007,.012)*(.6+.6*b+.3*a); h=a; r=.95; }`,
};
export function fabriquer(rendu,nom,taille=1024,relief=1.6){
 const cam=new T.OrthographicCamera(-1,1,1,-1,0,1), quad=new T.Mesh(new T.PlaneGeometry(2,2)), sc=new T.Scene(); sc.add(quad);
 const passe=(corps,type=T.UnsignedByteType,uni={})=>{ const rt=new T.WebGLRenderTarget(taille,taille,{depthBuffer:false,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter,magFilter:T.LinearFilter,wrapS:T.RepeatWrapping,wrapT:T.RepeatWrapping,anisotropy:rendu.capabilities.getMaxAnisotropy(),type});
  quad.material=new T.ShaderMaterial({uniforms:uni,vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:COMMUN+(uni.tH?'':RECETTES[nom])+corps,toneMapped:false}); rendu.setRenderTarget(rt); rendu.render(sc,cam); rendu.setRenderTarget(null); quad.material.dispose(); return rt.texture };
 const couleur=passe('void main(){vec3 c;float h,r;mat(vUv,c,h,r);gl_FragColor=vec4(sqrt(clamp(c,0.,1.)),1.);}');
 const brut=passe('void main(){vec3 c;float h,r;mat(vUv,c,h,r);gl_FragColor=vec4(h,r,0.,1.);}',T.HalfFloatType);
 const orm=passe('uniform sampler2D tH;void main(){gl_FragColor=vec4(1.,texture2D(tH,vUv).g,0.,1.);}',undefined,{tH:{value:brut}});
 const normale=passe(`uniform sampler2D tH;void main(){vec2 p=vec2(1./${taille}.,0.);float a=texture2D(tH,vUv+p.xy).r,b=texture2D(tH,vUv-p.xy).r,d=texture2D(tH,vUv+p.yx).r,e=texture2D(tH,vUv-p.yx).r;gl_FragColor=vec4(normalize(vec3((b-a)*${relief.toFixed(2)},(e-d)*${relief.toFixed(2)},1.))*.5+.5,1.);}`,undefined,{tH:{value:brut}});
 return {couleur,orm,normale};
}
// Matière physique dont les textures suivent les coordonnées du monde : aucun étirement sur les moulures.
export function monde(tex,{ech=1,couleur='#ffffff',rug=1,relief=1,vernis=0,sens='v',env=1}={}){
 const m=vernis?new T.MeshPhysicalMaterial({clearcoat:vernis,clearcoatRoughness:.16}):new T.MeshStandardMaterial(); m.color.set(couleur); m.envMapIntensity=env;
 const u={tC:{value:tex.couleur},tR:{value:tex.orm},tN:{value:tex.normale},uE:{value:ech},uK:{value:rug},uB:{value:relief}};
 m.onBeforeCompile=s=>{ Object.assign(s.uniforms,u);
  s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vM,vNM; varying float vAlea;').replace('#include <begin_vertex>',`#include <begin_vertex>
   vec4 pm=vec4(position,1.); vec3 nm=normal;
   #ifdef USE_INSTANCING
    pm=instanceMatrix*pm; nm=mat3(instanceMatrix)*nm; vAlea=fract(sin(dot(instanceMatrix[3].xyz,vec3(12.9,78.2,37.7)))*437.5);
   #else
    vAlea=fract(sin(dot(modelMatrix[3].xyz,vec3(12.9,78.2,37.7)))*437.5);
   #endif
   vM=(modelMatrix*pm).xyz; vNM=normalize(mat3(modelMatrix)*nm);`);
  s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
   varying vec3 vM,vNM; varying float vAlea; uniform sampler2D tC,tR,tN; uniform float uE,uK,uB; vec2 gU; vec3 gT,gB2;`)
   .replace('#include <map_fragment>',`{ vec3 a=abs(vNM); vec2 uv; ${sens==='v'
     ?'if(a.y>.72){uv=vM.zx;gT=vec3(0,0,1);gB2=vec3(1,0,0);}else if(a.x>a.z){uv=vM.zy;gT=vec3(0,0,1);gB2=vec3(0,1,0);}else{uv=vM.xy;gT=vec3(1,0,0);gB2=vec3(0,1,0);}'
     :'if(a.y>.72){uv=vM.zx;gT=vec3(0,0,1);gB2=vec3(1,0,0);}else if(a.x>a.z){uv=vM.yz;gT=vec3(0,1,0);gB2=vec3(0,0,1);}else{uv=vM.yx;gT=vec3(0,1,0);gB2=vec3(1,0,0);}'}
     gU=uv*uE+vec2(vAlea*3.7,vAlea*1.3); vec3 c=texture2D(tC,gU).rgb; diffuseColor.rgb*=c*c; }`)
   .replace('#include <roughnessmap_fragment>','float roughnessFactor=clamp(texture2D(tR,gU).g*uK,.04,1.);')
   .replace('#include <normal_fragment_maps>','{ vec3 n=texture2D(tN,gU).xyz*2.-1.; n.xy*=uB; vec3 tv=(viewMatrix*vec4(gT,0.)).xyz, bv=(viewMatrix*vec4(gB2,0.)).xyz; normal=normalize(normal*n.z+tv*n.x+bv*n.y); }');
 };
 m.customProgramCacheKey=()=>'monde'+sens+(vernis?1:0); return m;
}
