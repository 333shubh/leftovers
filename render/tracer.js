// A small path tracer. Light leaves the lamps, bounces around the room and
// lands on the picture, thousands of times per pixel, until it looks true.
import { pack } from './geo.js';

// kind, roughness, shine at a glance, parameter
export const MATS = {};
const list = [];
const mat = (name, kind, rough = 1, f0 = 0, p = 0) => { MATS[name] = list.length; list.push([kind, rough, f0, p]); };
mat('paint', 0, .8, .03); mat('plaster', 1, .95, .02); mat('sprig', 1, .95, .02, 1); mat('stars', 1, .95, .02, 2);
mat('woodX', 2, .42, .04, 0); mat('woodY', 2, .42, .04, 1); mat('woodZ', 2, .42, .04, 2); mat('floor', 3, .36, .04); mat('brick', 4, .95, .02);
mat('cord', 5, 1, 0, 1); mat('velvet', 5, 1, 0, 0); mat('linen', 6, 1, 0); mat('knit', 7, 1, 0); mat('rug', 8, 1, 0); mat('check', 6, 1, 0, 1);
mat('ceramic', 0, .16, .05); mat('gloss', 0, .06, .07); mat('brass', 9, .28, 1); mat('iron', 9, .5, .3); mat('mirror', 9, .02, 1); mat('bauble', 9, .12, .8);
mat('glow', 10, 1, 0, 1); mat('flame', 10, 1, 0, 2); mat('ember', 10, 1, 0, 3); mat('sky', 10, 1, 0, 4); mat('bulb', 10, 1, 0, 5);
mat('shade', 11, 1, 0); mat('needle', 0, .55, .04); mat('book', 12, .6, .04); mat('tile', 13, .14, .05); mat('hex', 14, .3, .05); mat('snow', 0, .9, .02); mat('leather', 15, .4, .05); mat('paper', 0, .9, .02);
mat('glass', 16, .02, .05); mat('brickFar', 4, .95, .02, 3.4); mat('window', 10, 1, 0, 6); mat('drape', 10, 1, 0, 7); mat('flame2', 10, 1, 0, 1); // outside

const FS = `#version 300 es
precision highp float; precision highp int; precision highp sampler2D;
uniform sampler2D tri, bvh, prev; uniform vec4 L[96], C[96]; uniform vec4 M[48]; uniform int nL, frame, mask; uniform vec2 res; uniform vec4 view; uniform vec3 fill; uniform float lens, focus, flames;
out vec4 o_; uint s_;
float R(){ s_=s_*747796405u+2891336453u; uint w=((s_>>((s_>>28u)+4u))^s_)*277803737u; return float((w>>22u)^w)/4294967296.; }
float h(vec3 p){ p=fract(p*.1031); p+=dot(p,p.zyx+31.32); return fract((p.x+p.y)*p.z); }
float n3(vec3 p){ vec3 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y),f.z); }
float fbm(vec3 p){ return .5*n3(p)+.25*n3(p*2.03+7.)+.125*n3(p*4.1+3.)+.0625*n3(p*8.3); }
vec4 T(int i){ return texelFetch(tri,ivec2(i&2047,i>>11),0); } vec4 B(int i){ return texelFetch(bvh,ivec2(i&2047,i>>11),0); }
float slab(vec3 a,vec3 b,vec3 o,vec3 q,float m){ vec3 t0=(a-o)*q,t1=(b-o)*q,l=min(t0,t1),u=max(t0,t1); float n=max(max(l.x,l.y),max(l.z,0.)),f=min(min(u.x,u.y),min(u.z,m)); return n<=f?n:1e9; }
struct Hit{ float t; int i; vec2 b; };
// shadow: light passes flames, and a lampshade lets some through
bool trace(vec3 o,vec3 d,float m,bool shadow,out Hit H,out vec3 pass){
  H.t=m; H.i=-1; pass=vec3(1); vec3 q=1./(d+vec3(equal(d,vec3(0)))*1e-7); int st[44]; int sp=0,n=0; 
  for(int g=0;g<700;g++){ vec4 a=B(n*2),b=B(n*2+1); int c=int(b.w),f=int(a.w);
    if(c>0){ for(int k=0;k<c;k++){ int j=(f+k)*6; vec4 v0=T(j),e1=T(j+1),e2=T(j+2); vec3 p=cross(d,e2.xyz); float det=dot(e1.xyz,p); if(abs(det)<1e-9)continue; float iv=1./det; vec3 s=o-v0.xyz; float u=dot(s,p)*iv; if(u<0.||u>1.)continue; vec3 w=cross(s,e1.xyz); float v=dot(d,w)*iv; if(v<0.||u+v>1.)continue; float t=dot(e2.xyz,w)*iv; if(t>.004&&t<H.t){ if(shadow){ float kd=M[int(v0.w)].x; if(kd==10.||kd==16.)continue; if(kd==11.){ pass*=vec3(.42,.3,.17); continue; } H.i=j; return true; } H.t=t; H.i=j; H.b=vec2(u,v); } } }
    else { vec4 a0=B(f*2),b0=B(f*2+1),a1=B(f*2+2),b1=B(f*2+3); float x=slab(a0.xyz,b0.xyz,o,q,H.t),y=slab(a1.xyz,b1.xyz,o,q,H.t); if(x<1e9||y<1e9){ if(x<1e9&&y<1e9){ bool l=x<y; st[sp++]=l?f+1:f; n=l?f:f+1; } else n=x<1e9?f:f+1; continue; } }
    if(sp==0)break; n=st[--sp]; }
  return H.i>=0; }
float lum(vec3 c){ return dot(c,vec3(.3,.6,.1)); }
void basis(vec3 n,out vec3 a,out vec3 b){ a=normalize(abs(n.y)<.9?cross(n,vec3(0,1,0)):cross(n,vec3(1,0,0))); b=cross(n,a); }
float wood(vec3 p,int ax){ vec3 q=ax==0?p.yzx:ax==1?p.xzy:p.xyz; q.z*=.05; float r=length(q.xy*.09+vec2(3.*n3(q*.12),2.*n3(q*.1+5.))); return .5+.5*sin(r*26.+fbm(q*.5)*9.)*.55+(fbm(vec3(q.xy*2.4,q.z*2.))-.5)*.9; }
float bump(int k,float par,vec3 p,vec3 n){
  vec2 uv=abs(n.y)>.6?p.xz:abs(n.x)>.6?p.zy:p.xy;
  if(k==1)return fbm(p*.35)*.5; if(k==5)return par>.5?abs(sin((abs(n.x)>.6?p.z:p.x)*4.2))*.16+n3(p*2.)*.1:n3(p*3.)*.12;
  if(k==6){ vec2 w=uv*7.; return (sin(w.x)*sin(w.y)+.6*sin(w.x*.5+n3(p)*3.))*.045+fbm(p*.9)*.35; }
  if(k==7){ vec2 w=uv*vec2(1.7,2.1); float c=fract(w.x)-.5; return (1.-smoothstep(0.,.3,abs(abs(c)-.2)))*(.6+.4*sin((w.y+abs(c)*2.)*6.283))*.34; }
  if(k==8)return n3(p*3.5)*.35+.12*sin(p.x*7.)*sin(p.z*7.); if(k==4)return 0.; if(k==15)return fbm(p*1.6)*.3; return 0.; }
void surface(int k,float par,vec3 p,inout vec3 n,inout vec3 c,inout float rough,inout float f0){
  if(k==1||(k>=5&&k<=8)||k==15){ vec3 a,b; basis(n,a,b); float e=.06,h0=bump(k,par,p,n); n=normalize(n-(a*(bump(k,par,p+a*e,n)-h0)+b*(bump(k,par,p+b*e,n)-h0))/e*.8); }
  if(k==0)c*=.94+.1*n3(p*.5);
  if(k==1){ c*=.86+.26*fbm(p*.03); vec2 u=abs(n.x)>.6?p.zy:p.xy; if(par==1.){ float r=floor(u.y/21.); u.x+=mod(r,2.)*13.; vec2 q=mod(u,vec2(26,21))-vec2(13,10); float d=min(abs(q.x)+max(0.,abs(q.y)-5.)*9.,abs(abs(q.x)-(q.y-0.)*.75)+max(0.,abs(q.y-2.)-2.5)*9.); c=mix(c,c*vec3(1.6,1.45,1.15)+.02,1.-smoothstep(.35,.9,d)); }
    if(par==2.){ float r=floor(u.y/23.); u.x+=mod(r,2.)*14.; vec2 q=mod(u,vec2(28,23))-vec2(14,11); float a=atan(q.y,q.x),l=length(q); c=mix(c,vec3(.75,.5,.2),1.-smoothstep(-.3,.3,l-2.2-1.3*cos(a*5.))); } }
  if(k==2){ float g=wood(p+c.r*70.,int(par)); c*=mix(vec3(.52,.46,.4),vec3(1.24,1.16,1.05),g); rough+=.12*g; }
  if(k==3){ float w=15.,id=floor(p.x/w),z=p.z+h(vec3(id,3,1))*170.,b=floor(z/120.); float t=h(vec3(id,b,7)); c*=.66+.6*t; float g=wood(vec3(p.x+t*90.,p.y+t*31.,p.z+t*300.),2); c*=mix(vec3(.6,.52,.46),vec3(1.18,1.1,1.),g); float ex=min(mod(p.x,w),w-mod(p.x,w)),ez=min(mod(z,120.),120.-mod(z,120.)); c*=.25+.75*smoothstep(.05,.45,min(ex,ez)); rough+=.16*g+.1*fbm(p*.05); }
  if(k==4){ if(par>0.)p*=par; vec2 u=abs(n.x)>.6?p.zy:abs(n.y)>.6?p.xz:p.xy; float r=floor(u.y/7.6); u.x+=mod(r,2.)*11.; vec2 id=vec2(floor(u.x/22.),r),q=vec2(mod(u.x,22.),mod(u.y,7.6)),e=min(q,vec2(22,7.6)-q); float m=smoothstep(.3,.75,min(e.x,e.y)+.4*n3(p*1.2)-.2); c=mix(vec3(.36,.3,.25)*(.6+.5*fbm(p)),c*(.55+.8*h(vec3(id,2)))*(.75+.5*fbm(p*.9)),m); }
  if(k==5)c*=par>.5?.62+.5*abs(sin((abs(n.x)>.6?p.z:p.x)*4.2)):.85+.25*fbm(p*.2);
  if(k==6){ if(par>.5){ vec2 u=abs(n.y)>.6?p.xz:abs(n.x)>.6?p.zy:p.xy; vec2 q=step(.5,fract(u/9.)); c*=mix(vec3(1),vec3(.42,.25,.2),.5*(q.x+q.y)); } c*=.88+.2*n3(p*6.); }
  if(k==7)c*=.8+.3*n3(p*1.4);
  if(k==8){ vec2 u=p.xz; vec2 q=abs(fract(u/vec2(34,30))-.5); float d=q.x+q.y; vec3 a=vec3(.62,.44,.27),b=vec3(.34,.07,.04),e=vec3(.05,.08,.09); vec3 z=d<.16?b:d<.24?a:d<.34?e:d<.40?a:b*1.1; float x=c.r; c=mix(z,vec3(.62,.46,.3),.12)*(.7+.5*n3(p*1.6)); if(x>.5)c=vec3(.6,.45,.28)*(.8+.3*n3(p*2.)); }
  if(k==12){ float a=fract(p.y*.09); c*=.8+.25*n3(p*vec3(3,.4,3)); }
  if(k==13){ vec2 u=abs(n.x)>.6?p.zy:p.xy; vec2 g=floor(u/11.),q=mod(u,11.),e=min(q,11.-q); float m=smoothstep(.22,.42,min(e.x,e.y)),t=h(vec3(g,5)); if(m<.5){ c=vec3(.42,.38,.32); rough=.95; f0=.02; } else { c*=.68+.5*t; n=normalize(n+vec3(h(vec3(g,1))-.5,h(vec3(g,2))-.5,0)*.07+.05*vec3(n3(p*.5)-.5,n3(p*.5+9.)-.5,0)); } }
  if(k==14){ vec2 u=p.xz/8.; vec2 g=floor(u); float t=mod(g.x+g.y,2.); vec2 q=fract(u),e=min(q,1.-q); c=mix(vec3(.62,.55,.44),vec3(.09,.1,.09),t)*(.8+.3*h(vec3(g,1))); if(min(e.x,e.y)<.03){ c=vec3(.3,.26,.21); rough=.9; } }
  if(k==15)c*=.7+.5*fbm(p*.5);
  if(k==5||k==7||k==6||k==15)f0=0.; }
vec3 emit(float par,vec3 p,vec3 c,vec3 n,vec3 d){
  if(par==1.)return c; if(par==5.)return c*(.55+.9*pow(abs(dot(n,d)),1.5));
  if(par==2.){ float k=fbm(vec3(p.xy*.2,p.z*.2)); return c*flames*mix(vec3(1.,.42,.09)*2.3,vec3(1.,.17,.02)*1.3,clamp(1.3-abs(dot(n,d))*1.5+k*.4,0.,1.)); }
  if(par==3.)return c*(vec3(1.,.2,.03)*3.4*pow(fbm(p*.55)*1.55,5.)*(.4+flames*.6)+.0);
  if(par==6.)return c*(.7+.5*fbm(p*.06))*(.75+.4*smoothstep(-20.,20.,mod(p.y,62.)-20.)); if(par==7.)return c*(.65+.45*sin(p.x*2.6+sin(p.y*.05)));
  // night sky: town glow low down, thin cloud lit by the moon, a few stars
  vec2 u=p.xy; float up=clamp((u.y-300.)/2600.,0.,1.); vec3 sky=mix(vec3(.05,.066,.115),vec3(.010,.018,.046),pow(up,.6))+vec3(.05,.026,.01)*exp(-max(0.,u.y-250.)/420.);
  float cl=smoothstep(.36,.66,fbm(vec3(u.x*.0011,u.y*.0026,3.))+.25*(fbm(vec3(u*.006,8.))-.45)); sky=mix(sky,vec3(.085,.105,.16),cl*.6); vec2 q=floor(u/46.),r=(fract(u/46.)-.5)*46.-(vec2(h(vec3(q,2)),h(vec3(q,5)))-.5)*30.; sky+=vec3(.8,.87,1.)*step(.9,h(vec3(q,9)))*exp(-dot(r,r)*.05)*.6*(1.-cl);
  return sky*c; }
void main(){
  ivec2 px=ivec2(gl_FragCoord.xy); s_=uint(px.x)*1973u+uint(px.y)*9277u+uint(frame)*26699u+1u; R(); R();
  vec2 j=gl_FragCoord.xy+vec2(R()+R()-1.,R()+R()-1.)*.75; vec2 s=view.xy+j/res*view.zw; vec3 E=vec3(0,125,700); vec3 F=E+(vec3(s,0)-E)*((700.-focus)/700.); float a=R()*6.2832,r=sqrt(R())*lens; vec3 o=E+vec3(cos(a),sin(a),0)*r,d=normalize(F-o);
  vec3 w=vec3(1),sum=vec3(0); bool sharp=true; 
  for(int b=0;b<6;b++){ Hit H; vec3 ps; if(!trace(o,d,1e8,false,H,ps)){ sum+=w*(o.z<-170.?vec3(.022,.036,.075):b>0&&sharp?vec3(.34,.2,.1)*(.35+.65*smoothstep(-.3,.5,d.y+.2)):fill*(d.z>0.?1.:.4)); break; }
    vec4 t0=T(H.i); vec4 m=M[int(t0.w)]; int k=int(m.x); float q=T(H.i+1).w; vec3 c=vec3(mod(q,256.),mod(floor(q/256.),256.),floor(q/65536.))/255.; c*=c; vec3 p=o+d*H.t; vec3 n=normalize(T(H.i+3).xyz*(1.-H.b.x-H.b.y)+T(H.i+4).xyz*H.b.x+T(H.i+5).xyz*H.b.y); vec3 gn=normalize(cross(T(H.i+1).xyz,T(H.i+2).xyz)); if(dot(gn,d)>0.)gn=-gn; if(dot(n,gn)<0.)n=-n;
    int part=b==0?int(T(H.i+2).w):0; if(mask==2||mask==3){ int q=part-(mask==2?0:3); o_=texelFetch(prev,px,0)+vec4(q==1?1.:0.,q==2?1.:0.,q==3?1.:0.,1); return; } // just the maps
    if(k==10){ if(sharp)sum+=w*emit(m.w,p,c,n,d); if(m.w==4.||b>3)break; if(m.w==2.||m.w==1.||m.w>=5.){ if(m.w!=2.)break; o=p+d*.05; continue; } }
    if(k==16){ // window glass: mostly clear, a little mirror, frost creeping in from the edges
      if(mask==1){ o=p+d*.02; continue; } float U=H.b.x+H.b.y,V=c.r>.5?H.b.y:H.b.x; if(c.r<.5){ float s=U; U=V; V=s; } float e=min(min(U,1.-U),min(V*1.5,1.-V)),fz=smoothstep(.13,-.05,e+(fbm(p*.22)-.44)*.34)*(.3+.7*fbm(p*1.3));
      if(b<4&&R()<fz*.5){ k=0; c=vec3(.62,.7,.82); } else { vec3 g2=normalize(gn+.012*vec3(n3(p*.09)-.5,n3(p*.09+9.)-.5,0)); if(R()<.045+.6*pow(1.-abs(dot(g2,d)),5.)){ d=reflect(d,g2); o=p+gn*.03; } else o=p+d*.02; continue; } }
    if(mask==1){ o_=texelFetch(prev,px,0)+vec4(vec3(p.z<-170.?1.:0.),1); return; }
    // cold air between here and there, and the bloom around the streetlamps
    if(sharp&&p.z<-170.&&o.z>-170.){ float t1=(-170.-o.z)/d.z; for(int i=0;i<nL;i++)if(C[i].w<-.5){ vec3 v=L[i].xyz-o; float tc=dot(v,d); if(tc<H.t+3.){ float q=length(v-d*tc); sum+=w*C[i].rgb*(1.5e-4/(1.+q*q*.03)+3.2e-6*exp(-q*.03)); } } if(!(k==10&&m.w==4.)){ float f=1.-exp(-(H.t-t1)*.00017); sum+=w*vec3(.022,.031,.058)*f; w*=1.-f; } }
    if(k==10&&!sharp&&m.w==4.){ sum+=w*vec3(.022,.036,.075); break; }
    float rough=m.y,f0=m.z; if(mask==4&&part>0){ bool own=k==8; c=vec3(own?0.:.7); surface(k,m.w,p,n,c,rough,f0); c=vec3(own?min(.8,lum(c)*1.5+.16):lum(c)); } else surface(k,m.w,p,n,c,rough,f0); if(k==10){ c=vec3(.02); }
    float nv=max(.02,-dot(n,d)); if(k==5)c+=c*pow(1.-nv,3.)*1.3+.03*pow(1.-nv,4.); bool metal=k==9; float fr=metal?1.:f0+(1.-f0)*pow(1.-nv,5.)*(1.-rough)*.9; if(rough>.9&&!metal)fr=0.;
    float al=max(.0004,rough*rough); vec3 diff=metal?vec3(0):c, spec=metal?mix(c,vec3(1),pow(1.-nv,5.)*.6):vec3(1);
    // one lamp, picked by how much it matters from here
    float tw=0.; int pick=-1; float pw=0.; for(int i=0;i<nL;i++){ vec3 v=L[i].xyz-p; float dd=dot(v,v); float g=C[i].w>.5?max(.05,-v.z/sqrt(dd)*C[i].w):1.; float x=lum(C[i].rgb)*g/(dd+60.); if(k!=11&&dot(v,gn)<-L[i].w)x*=.02; if((p.z<-150.)!=(L[i].z<-171.))x*=.01; tw+=x; if(R()*tw<x){ pick=i; pw=x; } }
    if(pick>=0){ vec3 u; do{ u=vec3(R(),R(),R())*2.-1.; }while(dot(u,u)>1.); if(C[pick].w>.5)u.z=0.; vec3 v=L[pick].xyz+u*L[pick].w-p; float dd=max(dot(v,v),30.),dl=length(v); v/=dl; float cs=dot(n,v); float em=C[pick].w>.5?max(0.,-v.z*C[pick].w):1.; 
      if(k==11)cs=abs(cs)*.75; if(cs>0.&&em>0.&&(k==11||dot(gn,v)>0.)){ Hit S; if(!trace(p+gn*(dot(gn,v)>0.?.03:-.03),v,dl-.06,true,S,ps)){ vec3 e=C[pick].rgb*ps*em/dd*(tw/pw); vec3 f=diff/3.1416*(1.-fr); if(rough>.1&&(f0>0.||metal)){ vec3 hv=normalize(v-d); float nh=max(0.,dot(n,hv)),a2=al*al,dn=nh*nh*(a2-1.)+1.; f+=spec*(metal?1.:fr)*min(a2/(3.1416*dn*dn),40.)*.25/max(.1,max(cs,nv)); } vec3 add_=w*e*cs*f; if(b>0)add_=min(add_,vec3(1.6)); sum+=add_; } } }
    if(b>=5)break; bool sp=metal||R()<fr; 
    if(sp){ float x=R(),y=R()*6.2832,ct=sqrt((1.-x)/(1.+(al*al-1.)*x)),sn=sqrt(1.-ct*ct); vec3 ta,tb; basis(n,ta,tb); vec3 hv=normalize(ta*cos(y)*sn+tb*sin(y)*sn+n*ct); d=reflect(d,hv); if(dot(d,gn)<=0.)break; w*=spec; sharp=rough<=.1; o=p+gn*.03; }
    else { if(k==11&&R()<.45){ n=-n; gn=-gn; } float x=R()*6.2832,y=R(); vec3 ta,tb; basis(n,ta,tb); d=normalize((ta*cos(x)+tb*sin(x))*sqrt(y)+n*sqrt(1.-y)); if(dot(d,gn)<=0.)break; w*=diff; sharp=false; o=p+gn*.03; }
    if(b>1){ float z=clamp(max(w.x,max(w.y,w.z)),.05,.95); if(R()>z)break; w/=z; } }
  if(any(isnan(sum))||any(isinf(sum)))sum=vec3(0); sum=min(sum,vec3(14)); vec4 old=texelFetch(prev,px,0); o_=old+vec4(sum,1); }`;
const SHOW = `#version 300 es
precision highp float; uniform sampler2D prev; uniform float expo; uniform int mask; out vec4 o_;
vec3 film(vec3 c){ c*=expo; c=mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777)*c; vec3 a=c*(c+.0245786)-.000090537,b=c*(.983729*c+.4329510)+.238081; return clamp(mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602)*(a/b),0.,1.); }
void main(){ ivec2 p=ivec2(gl_FragCoord.xy); vec4 t=texelFetch(prev,p,0); vec3 c=t.rgb/t.a; if(mask==1){ o_=vec4(c.r); return; } if(mask==2||mask==3){ o_=vec4(c,1); return; }
  // calm what speckle is left, without softening edges
  vec3 s=vec3(0); float w=0.; float n=clamp(260./t.a,0.,1.); for(int y=-2;y<=2;y++)for(int x=-2;x<=2;x++){ vec4 q=texelFetch(prev,clamp(p+ivec2(x,y),ivec2(0),textureSize(prev,0)-1),0); vec3 v=q.rgb/q.a; float d=length(log(v+.02)-log(c+.02)); float k=exp(-float(x*x+y*y)*.35-d*d/(.004+.05*n)); s+=v*k; w+=k; } c=mix(c,s/w,.85);
  c=film(c); o_=vec4(pow(c,vec3(1./2.2)),1); }`;

export class Tracer {
  constructor(w, h) {
    const c = this.canvas = document.createElement('canvas'); c.width = w; c.height = h; const g = this.g = c.getContext('webgl2', { powerPreference: 'high-performance', preserveDrawingBuffer: true, antialias: false }); g.getExtension('EXT_color_buffer_float'); this.w = w; this.h = h;
    const sh = (t, s) => { const x = g.createShader(t); g.shaderSource(x, s); g.compileShader(x); if (!g.getShaderParameter(x, g.COMPILE_STATUS)) throw Error(g.getShaderInfoLog(x)); return x; }, VS = '#version 300 es\nvoid main(){ gl_Position=vec4(vec2(gl_VertexID&1,gl_VertexID>>1)*4.-1.,0,1); }';
    const pg = f => { const p = g.createProgram(); g.attachShader(p, sh(g.VERTEX_SHADER, VS)); g.attachShader(p, sh(g.FRAGMENT_SHADER, f)); g.linkProgram(p); if (!g.getProgramParameter(p, g.LINK_STATUS)) throw Error(g.getProgramInfoLog(p)); return p; };
    this.P = pg(FS); this.S = pg(SHOW); this.acc = [0, 1].map(() => { const t = this._tex(w, h, null), f = g.createFramebuffer(); g.bindFramebuffer(g.FRAMEBUFFER, f); g.framebufferTexture2D(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0, g.TEXTURE_2D, t, 0); return { t, f }; }); g.bindVertexArray(g.createVertexArray());
  }
  _tex(w, h, d) { const g = this.g, t = g.createTexture(); g.bindTexture(g.TEXTURE_2D, t); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA32F, w, h, 0, g.RGBA, g.FLOAT, d); for (const k of [g.TEXTURE_MIN_FILTER, g.TEXTURE_MAG_FILTER]) g.texParameteri(g.TEXTURE_2D, k, g.NEAREST); for (const k of [g.TEXTURE_WRAP_S, g.TEXTURE_WRAP_T]) g.texParameteri(g.TEXTURE_2D, k, g.CLAMP_TO_EDGE); return t; }
  load(mesh, parts) { const p = this.info = pack(mesh, parts); this.mesh = mesh; this.tri = this._tex(p.tt.w, p.tt.h, p.tt.d); this.bvh = this._tex(p.bt.w, p.bt.h, p.bt.d); return p; }
  // mood: how bright each group of lamps is
  mood({ levels = {}, fill = [.03, .022, .014], expo = 1, view, lens = 1.6, focus = 0, flames = 1, mask = 0 }) {
    this.o = { fill, expo, view, lens, focus, flames, mask }; this.n = 0; this.li = this.mesh.lights.map(l => ({ ...l, color: l.color.map(c => c * (levels[l.group] ?? 1)) })).filter(l => Math.max(...l.color) > .01).slice(0, 96); const g = this.g; for (const a of this.acc) { g.bindFramebuffer(g.FRAMEBUFFER, a.f); g.clearColor(0, 0, 0, 0); g.clear(g.COLOR_BUFFER_BIT); }
  }
  step() {
    const g = this.g, P = this.P, u = n => g.getUniformLocation(P, n), o = this.o, [a, b] = this.n % 2 ? [this.acc[1], this.acc[0]] : this.acc; g.useProgram(P); g.viewport(0, 0, this.w, this.h); g.bindFramebuffer(g.FRAMEBUFFER, b.f);
    [[this.tri, 'tri'], [this.bvh, 'bvh'], [a.t, 'prev']].forEach(([t, n], i) => { g.activeTexture(g.TEXTURE0 + i); g.bindTexture(g.TEXTURE_2D, t); g.uniform1i(u(n), i); });
    if (!this.n) { const l = new Float32Array(384), c = new Float32Array(384), m = new Float32Array(192); this.li.forEach((q, i) => { l.set([...q.p, q.r], i * 4); c.set([...q.color, q.disc], i * 4); }); list.forEach((q, i) => m.set(q, i * 4)); g.uniform4fv(u('L'), l); g.uniform4fv(u('C'), c); g.uniform4fv(u('M'), m); g.uniform1i(u('nL'), this.li.length); g.uniform2f(u('res'), this.w, this.h); g.uniform4f(u('view'), ...o.view); g.uniform3f(u('fill'), ...o.fill); g.uniform1f(u('lens'), o.lens); g.uniform1f(u('focus'), o.focus); g.uniform1f(u('flames'), o.flames); g.uniform1i(u('mask'), o.mask); }
    g.uniform1i(u('frame'), this.n); g.drawArrays(g.TRIANGLES, 0, 3); this.n++; this.last = b;
  }
  show() { const g = this.g; g.bindFramebuffer(g.FRAMEBUFFER, null); g.useProgram(this.S); g.activeTexture(g.TEXTURE0); g.bindTexture(g.TEXTURE_2D, this.last.t); g.uniform1i(g.getUniformLocation(this.S, 'prev'), 0); g.uniform1f(g.getUniformLocation(this.S, 'expo'), this.o.expo); g.uniform1i(g.getUniformLocation(this.S, 'mask'), this.o.mask); g.drawArrays(g.TRIANGLES, 0, 3); }
  async run(spp, onStep) { const g = this.g, px = new Float32Array(4); while (this.n < spp) { this.step(); if (this.n % 4 === 0 || this.n === spp) { g.bindFramebuffer(g.FRAMEBUFFER, this.last.f); g.readPixels(0, 0, 1, 1, g.RGBA, g.FLOAT, px); onStep?.(this.n); await new Promise(r => setTimeout(r)); } } this.show(); }
}
