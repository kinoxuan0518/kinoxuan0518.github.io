/* What is on the tapes: sixteen shots, each a small scene with its own light, lens and weather, worked out picture by picture
   as it plays. Nothing here is a still or a clip from a film. av.js puts them through the tape and the tube. */
const TAPE=(()=>{
'use strict';
const HEAD=AV.LIB+`
uniform float uT,uF;uniform vec2 uJ,uRes;uniform sampler2D tA;
#define PI 3.14159265
vec3 look(vec2 p,vec3 ro,vec3 ta,float f,float roll){vec3 w=normalize(ta-ro),u=normalize(cross(vec3(sin(roll),cos(roll),0.),w)),q=cross(w,u);return normalize(u*p.x+q*p.y+w*f);}
/* where a point of the scene falls in the picture; z is how far away it is */
vec3 spot(vec3 P,vec3 ro,vec3 ta,float f){vec3 w=normalize(ta-ro),u=normalize(cross(vec3(0.,1.,0.),w)),q=cross(w,u),d=P-ro;float z=dot(d,w);return vec3(vec2(dot(d,u),dot(d,q))/z*f,z);}
float seg(vec2 p,vec2 a,vec2 b,float r){vec2 q=p-a,d=b-a;return length(q-d*clamp(dot(q,d)/dot(d,d),0.,1.))-r;}
/* a tapering limb */
float limb(vec2 p,vec2 a,vec2 b,float r0,float r1){vec2 q=p-a,d=b-a;float h=clamp(dot(q,d)/dot(d,d),0.,1.);return length(q-d*h)-mix(r0,r1,h);}
/* somebody, one unit tall, feet at the origin, facing +x; w is the stride */
float man(vec2 p,float w,float swing){
 float s=sin(w)*swing,c=cos(w)*swing;vec2 hip=vec2(0.,.49+.012*abs(c));
 vec2 k1=hip+vec2(.02+.13*s,-.235),f1=k1+vec2(-.03+.13*s-.05*max(-c,0.),-.235+.05*max(c,0.)),k2=hip+vec2(.02-.13*s,-.235),f2=k2+vec2(-.03-.13*s-.05*max(c,0.),-.235+.05*max(-c,0.));
 float d=min(limb(p,hip,k1,.062,.044),limb(p,k1,f1,.043,.028));d=min(d,min(limb(p,hip,k2,.062,.044),limb(p,k2,f2,.043,.028)));
 d=min(d,min(limb(p,f1,f1+vec2(.055,-.004),.022,.016),limb(p,f2,f2+vec2(.055,-.004),.022,.016)));
 vec2 sh=hip+vec2(.015,.30);d=smin(d,limb(p,hip,sh,.072,.085),.05);
 vec2 e1=sh+vec2(-.02-.11*s,-.16),h1=e1+vec2(.05-.09*s,-.13),e2=sh+vec2(-.02+.11*s,-.16),h2=e2+vec2(.05+.09*s,-.13);
 d=min(d,min(limb(p,sh,e1,.040,.030),limb(p,e1,h1,.030,.022)));d=min(d,min(limb(p,sh,e2,.040,.030),limb(p,e2,h2,.030,.022)));
 d=smin(d,limb(p,sh,sh+vec2(.015,.09),.034,.03),.03);d=min(d,length((p-sh-vec2(.025,.145))*vec2(1.12,1.))-.062);return d;}
vec3 bb(float t){return t<.5?mix(vec3(1.,.36,.08),vec3(1.,.66,.34),t*2.):mix(vec3(1.,.66,.34),vec3(1.,.93,.84),t*2.-1.);}
`;
const TAIL=`
void main(){vec2 p=(gl_FragCoord.xy+uJ-.5*uRes)/uRes.y*2.;vec3 c=max(shot(p,uT),0.);c*=1.-.15*dot(p,p);
 float g=h3(vec3(floor(gl_FragCoord.xy),mod(uF,61.)))-.5;c*=1.+g*.10;o=vec4(film(c),1.);}`;
const S={

/* a planet that is all shallow water, and what looked like mountains */
tess:`
float H;
vec3 far(vec3 d,float t){
 float az=atan(d.x,d.z),el=d.y/length(d.xz);
 float cl=fbm(vec2(az*2.6+t*.008,el*7.-.4*az)+3.),c2=n2(vec2(az*7.,el*19.)+cl*2.)*.6+.2;
 vec3 c=mix(vec3(.50,.555,.60),vec3(.115,.165,.225),S(-.02,.75,el+.22*(cl-.5)));c*=.78+.5*cl*c2+.14*cl;
 c+=vec3(1.,.93,.80)*.34*exp(-pow((az+.42)*1.7,2.)-pow((el-.16)*4.2,2.));
 float top=H*(.86+.30*fbm(vec2(az*1.7+4.,t*.012))-.42*az*az)+.012*n2(vec2(az*34.,t*.6));
 float q=el/top,e=S(.004,-.004,el-top);
 vec3 fog=mix(vec3(.44,.495,.53),vec3(.26,.33,.39),S(0.,.5,el));
 if(q<1.12){
  /* water climbing a wall a kilometre high: long streaks, drawn up and leaning with the crest */
  vec2 u=vec2(az*7.+q*q*.5,q*1.5-t*.05);float w=fbm(u*vec2(1.,.8)),st=fbm(vec2(u.x*4.6+w*3.,u.y*2.1)),fi=fbm(vec2(u.x*17.+w*4.,u.y*3.4-t*.05));
  vec3 a=mix(vec3(.020,.052,.066),vec3(.075,.165,.185),clamp(q*.9+.7*(st-.5),0.,1.));
  a=mix(a,vec3(.30,.47,.47),S(.70,1.02,q+.20*(st-.5))*.8);
  a+=vec3(.55,.62,.64)*S(.60,.86,fi*.62+st*.42+.10*q)*(.16+.55*q);
  a+=vec3(.75,.80,.81)*S(.93,1.,q)*S(.35,.7,fi);
  a=mix(a,fog,.10+.62*exp(-q*6.5));
  c=mix(c,a,e);
  /* spume torn off the top */
  float sp=fbm(vec2(az*15.-t*.10,el*24.-t*.16));c=mix(c,vec3(.80,.84,.85),S(.13,.0,abs(el-top)/H)*S(.42,.78,sp)*.65);}
 return c;}
vec3 shot(vec2 p,float t){
 float T=mod(t,34.),k=T/34.;H=mix(.16,.92,k*k*.55+.45*k);
 vec3 ro=vec3(.0,1.25+.05*sin(t*.9),0.),ta=ro+vec3(.03*sin(t*.23),.235+.10*k,1.),rd=look(p,ro,ta,1.55,.0);
 vec3 c=far(rd,t);
 if(rd.y<-.001){float s=-ro.y/rd.y;vec3 P=ro+rd*s;vec2 g=P.xz+vec2(0.,t*.9);float f=exp(-s*.035);
  vec2 n=vec2(0.);float a=1.;vec2 q=g*.55;for(int i=0;i<4;i++){n+=(vec2(n2(q+vec2(.12,0.)+t*.35),n2(q+vec2(0.,.12)+t*.35))-n2(q+t*.35))*a;q=mat2(1.5,1.1,-1.1,1.5)*q+2.7;a*=.72;}
  vec3 N=normalize(vec3(-n.x*2.6*f,1.,-n.y*3.6*f));vec3 r=reflect(rd,N);r.y=abs(r.y);float F=.03+.97*pow(1.-max(dot(N,-rd),0.),5.);
  vec3 b=mix(vec3(.060,.075,.076),vec3(.13,.155,.155),fbm(g*.35));c=mix(b,far(r,t),clamp(F*1.15,0.,1.));
  float fo=fbm(vec2(g.x*.5,g.y*.16)+fbm(g*.22)*2.4);c+=vec3(.50,.53,.54)*S(.60,.74,fo)*S(.40,.75,n2(g*vec2(9.,5.)))*.55*exp(-s*.02);
  c=mix(c,vec3(.52,.58,.61),1.-exp(-s*.010));}
 /* someone is standing out there, with a lamp */
 vec3 sp=spot(vec3(2.55-.4*k,-.06,8.2+k*1.5),ro,ta,1.55);vec2 q=(p-sp.xy)/(1.95/sp.z*1.55);q.x=-q.x;
 for(int i=0;i<2;i++){vec2 m=q;float al=1.;if(i==0){m.y=-m.y*1.05;m.x+=.05*(n2(vec2(q.y*13.,t*2.6))-.5);al=.42*S(-.9,-.02,q.y)*step(q.y,0.);}
  if(i==1&&m.y<.045)continue;float d=man(m,t*1.5,.36);d=min(d,rrect(m-vec2(-.088,.70),vec2(.052,.115),.02));d=min(d,length(m-vec2(.03,.935))-.078);
  float e=S(.012,-.006,d);vec3 s=mix(vec3(.050,.055,.060),vec3(.34,.345,.34),S(-.10,.08,-m.x+(m.y-.6)*.25))*(.8+.4*n2(m*vec2(22.,34.)));s=mix(s,vec3(.05,.05,.055),S(.052,.045,length((m-vec2(.062,.935))*vec2(1.,1.15))));c=mix(c,s*.75,e*al);}
 float L=length((q-vec2(.04,.86))*vec2(1.,1.));c+=vec3(1.,.86,.62)*(.006/(L*L+.0015))*.42*(.85+.15*sin(t*13.));
 c=mix(c,c*c*1.7,.35);return c*1.22*S(0.,1.4,T)*S(34.,33.2,T);}`,

/* moon, earth and sun in one line, and something black that has no business there */
mono:`
float craters(vec2 g){float h=0.,a=1.;for(int i=0;i<5;i++){vec2 c=floor(g),f=fract(g);for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec2 o=vec2(x,y),r=vec2(h2(c+o),h2(c+o+7.7));float R=.16+.30*h2(c+o+3.1),d=length(f-o-r*.8)/R;if(d<1.5)h+=a*R*(d<1.?d*d-.75:.25*S(1.5,1.,d))*step(.45,h2(c+o+1.3));}g=g*2.17+5.3;a*=.47;}return h;}
vec3 shot(vec2 p,float t){
 float T=mod(t,40.),k=T/40.;vec3 rd=look(p,vec3(0.),vec3(0.,.185,1.),2.05,.0),c=vec3(0.);
 {vec2 q=rd.xy/rd.z*190.;vec2 i=floor(q),f=fract(q)-.5;float h=h2(i);if(h>.985)c+=mix(vec3(1.,.8,.6),vec3(.7,.85,1.),h1(h*991.))*S(.34,.0,length(f-(vec2(h1(h*77.),h1(h*31.))-.5)*.5))*pow(h1(h*313.),3.)*1.6;}
 /* the sun comes up over the earth, the earth over the moon */
 float sy=.185+.090*S(.02,.8,k);vec2 u=rd.xy/rd.z;
 vec2 e=u-vec2(0.,.335+.035*k);float R=.093,er=length(e);
 vec2 s=u-vec2(0.,sy+.19);float sr=length(s),hid=S(.0,.05,sy+.19-(.335+.035*k)-R+.022);
 vec3 sun=vec3(1.,.95,.86)*(S(.0275,.0245,sr)*26.+.0011/(sr*sr+.0010)+.0018/(sr+.03))*mix(.25,1.,hid);
 sun+=vec3(1.,.82,.6)*exp(-abs(s.y)*230.)*exp(-abs(s.x)*6.)*.22*hid;
 if(er<R){float z=sqrt(R*R-er*er);vec3 n=vec3(e,-z)/R;vec3 l=normalize(vec3(0.,.86,.50));float d=dot(n,l);
  vec2 g=vec2(atan(n.x,-n.z)+t*.004,n.y)*2.2;float cl=fbm(g*2.4+fbm(g*3.)*1.6),ld=fbm(g*1.5+9.);
  vec3 a=mix(vec3(.018,.055,.15),vec3(.12,.11,.07),S(.52,.60,ld));a=mix(a,vec3(.82,.86,.90),S(.45,.74,cl));
  c=a*S(-.04,.40,d)*2.3;c+=vec3(.22,.50,1.)*pow(1.-z/R,3.2)*S(-.32,.35,d)*2.6;c+=vec3(1.,.45,.15)*pow(1.-z/R,6.)*S(-.25,.02,d)*S(.25,.0,d)*2.;}
 else{c+=sun;float a=er-R;c+=vec3(.25,.52,1.)*exp(-a*230.)*S(-.35,.8,e.y/er)*1.1;}
 /* a plain on the moon, and standing on it, four metres of nothing: one by four by nine */
 vec3 ro=vec3(0.,1.35,-9.6+1.4*k),B=vec3(.95,2.14,.237)*1.0,L=normalize(vec3(0.,.19,1.));float a=.20+.016*(t-20.);mat2 m=rot(a);
 vec3 o=ro-vec3(0.,B.y-.05,0.),d2=rd;o.xz=m*o.xz;d2.xz=m*d2.xz;vec3 iv=1./d2,n1=iv*o,kk=abs(iv)*B,t1=-n1-kk,t2=-n1+kk;float tn=max(max(t1.x,t1.y),t1.z),tf=min(min(t2.x,t2.y),t2.z);bool slab=tn<tf&&tf>0.;
 float tg=1e4,x=0.;if(rd.y<.03){tg=2.;for(int i=0;i<48;i++){vec3 q=ro+rd*tg;float h=q.y-(craters(q.xz*.17)*.55+craters(q.xz*.031+4.)*2.4-.25+.0016*q.z*q.z*.12);if(h<.002*tg)break;tg+=h*.6;if(tg>160.){tg=1e4;break;}}}
 if(tg<1e3&&!(slab&&tn<tg)){vec3 q=ro+rd*tg;float e=.012+.004*tg;vec2 z=q.xz;
  #define MH(z) (craters((z)*.17)*.55+craters((z)*.031+4.)*2.4+.020*n2((z)*7.)+.010*n2((z)*19.))
  float h0=MH(z);vec3 n=normalize(vec3(h0-MH(z+vec2(e,0.)),e,h0-MH(z+vec2(0.,e))));float d=max(dot(n,L),0.);
  /* the slab's own shadow comes straight at us */
  vec2 w=(m*vec2(z.x,z.y));float sd=S(.12,-.12,abs(w.x)-B.x*.98)*S(.1,-.3,z.y)*S(-24.,-6.,z.y);
  c=vec3(.40,.38,.36)*(.70+.5*n2(z*1.3)+.25*(n2(z*23.)-.5))*(pow(d,.8)*vec3(1.,.95,.88)*3.6*mix(.12,1.,hid)*(1.-.93*sd)+vec3(.006,.010,.020)*(1.+n.y));}
 if(slab&&tn<tg){vec3 n=-sign(d2)*step(t1.yzx,t1.xyz)*step(t1.zxy,t1.xyz);n.xz=n.xz*m;vec3 r=reflect(rd,n);float g=pow(1.-abs(dot(n,rd)),4.);
  vec3 q=(o+d2*tn)/B,aq=abs(q);c=vec3(.0012)+vec3(.030,.034,.046)*S(.2,-1.,q.y)*.5+vec3(1.,.93,.82)*pow(max(dot(r,L),0.),18.)*.9*mix(.2,1.,hid);
  float ed=max(max(min(aq.x,aq.y),min(aq.y,aq.z)),min(aq.x,aq.z));c+=vec3(1.,.88,.72)*S(.972,1.,ed)*S(-.6,1.,q.y)*.55*mix(.15,1.,hid);}
 return c*S(0.,2.2,T)*S(40.,39.,T);}`,

/* evening on the sand; far off, the ground itself is on its way */
dune:`
float WX;
float dn(vec2 p){p.x+=5.*sin(p.y*.031)+3.*n2(p*.05);float a=n2(p*vec2(.021,.030)+3.)*13.*S(-10.,46.,p.y);float s=p.x*.052+1.6*n2(p*.017),f=fract(s);float r=f<.72?S(0.,.72,f):S(1.,.72,f);
 return a+r*r*7.5*(.45+.75*n2(p*.02+8.));}
float ht(vec2 p){float w=length((p-vec2(WX,118.))*vec2(.34,1.)/7.);float tail=S(0.,60.,WX-p.x)*S(150.,20.,WX-p.x)*exp(-pow((p.y-118.-2.*sin(p.x*.08))/4.6,2.));
 return dn(p)+11.*exp(-w*w)+2.6*tail*step(p.x,WX)*(.7+.6*n2(p*.5));}
vec3 SL=normalize(vec3(-.62,.155,.74));
vec3 air(vec3 d){float s=max(dot(d,SL),0.);vec3 c=mix(vec3(.86,.47,.22),vec3(.30,.235,.24),S(-.02,.42,d.y));c+=vec3(1.,.62,.28)*(pow(s,9.)*.55+pow(s,90.)*1.1+S(.99915,.9995,s)*13.);
 c*=.90+.22*fbm(vec2(d.x*2.+d.z,d.y*13.));return c;}
vec3 shot(vec2 p,float t){
 float T=mod(t,32.);WX=-78.+T*5.1;vec3 ro=vec3(6.+t*.35,0.,-6.+T*.9);ro.y=20.5;
 vec3 rd=look(p,ro,ro+vec3(-.06+.05*sin(t*.07),-.135,1.),1.85,.0);vec3 c=air(rd);float s=1.,h=0.;bool hit=false;
 for(int i=0;i<120;i++){vec3 q=ro+rd*s;h=q.y-ht(q.xz);if(h<.004*s){hit=true;break;}if(s>420.||q.y>40.)break;s+=h*.42;}if(!hit&&rd.y<.0){hit=true;}
 if(hit){vec3 q=ro+rd*s;float e=.05+.004*s;vec3 n=normalize(vec3(ht(q.xz-vec2(e,0.))-ht(q.xz+vec2(e,0.)),2.*e,ht(q.xz-vec2(0.,e))-ht(q.xz+vec2(0.,e))));
  /* the wind has combed it */
  float fd=exp(-s*.020),rp=sin(dot(q.xz,vec2(4.6,1.3))+3.*n2(q.xz*.6)+2.*n2(q.xz*1.7));n=normalize(n+vec3(.20,0.,.05)*rp*fd);
  float sh=1.,k=.8;for(int i=0;i<26;i++){vec3 z=q+SL*k;float d=z.y-ht(z.xz);sh=min(sh,.5+.5*d/(.045*k));if(sh<0.)break;k+=max(d*.7,.5);if(k>90.)break;}sh=clamp(sh,0.,1.);sh=sh*sh*(3.-2.*sh);
  float d=max(dot(n,SL),0.);vec3 a=mix(vec3(.40,.205,.090),vec3(.56,.325,.160),n2(q.xz*.3))*(.90+.2*n2(q.xz*17.));
  c=a*(vec3(1.,.58,.28)*3.2*d*sh+vec3(.17,.125,.165)*(.55+.45*n.y)*.62+vec3(.42,.20,.09)*.35*max(dot(n,normalize(vec3(.5,.2,-.7))),0.));
  float gl=step(.9975,h2(floor(q.xz*34.)))*fd;c+=vec3(1.,.75,.45)*gl*sh*1.4;
  c+=vec3(1.,.60,.30)*pow(max(dot(reflect(rd,n),SL),0.),7.)*.20*sh;
  c=mix(c,air(normalize(vec3(rd.x,.012,rd.z)))*.86,1.-exp(-pow(s*.0040,1.5)));}
 /* sand smoking off the crests, and off the back of the thing */
 for(int i=0;i<9;i++){float z=24.+float(i)*13.+6.*h1(float(i));float k=(z-ro.z)/rd.z;if(k<0.||(hit&&k>s))continue;vec3 q=ro+rd*k;float a=q.y-ht(q.xz);
  float m=fbm(vec2(q.x*.12-t*.9,q.y*.55+z));c=mix(c,vec3(.95,.60,.33),S(3.2,.0,a)*S(.46,.80,m)*.26);}
 {float k=(118.-ro.z)/rd.z;vec3 q=ro+rd*k;if(!hit||k<s+9.){float x=q.x-WX,b=q.y-dn(vec2(q.x,118.));float en=S(9.,-2.,x)*S(-95.,-4.,x);float hh=6.+ 27.*en*(.6+.4*n2(vec2(q.x*.05+t*.3,1.)));
  float m=fbm(vec2(q.x*.085+t*.35,b*.12-t*.55))*.62+.38*fbm(vec2(q.x*.3+t*.7,b*.4-t*1.5));float D=S(hh,0.,b)*S(-2.,1.5,b)*en*S(.26,.68,m+.12);vec3 l=mix(vec3(.46,.27,.17),vec3(1.12,.70,.37),S(-3.,26.,b+m*15.-5.));c=mix(c,l,D*.88);}}
 return c*.98*S(0.,1.3,T)*S(32.,31.,T);}`,

/* the end of the sea turns out to be a wall, with a stair and a door in it */
dome:`
const vec3 SL=normalize(vec3(-.45,.75,-.55));
float wallZ(float x){return 14.-.010*x*x;}
vec3 paint(vec3 q){ /* a sky, by a scene painter: soft, a little too good */
 float el=q.y/15.;vec2 u=vec2(q.x*.085,q.y*.17);vec3 c=mix(vec3(.60,.77,.90),vec3(.145,.36,.72),S(-.05,.95,el));
 float w=fbm(u*1.1+vec2(4.,1.)),b=fbm(u*2.2+w*1.3+9.);float m=S(.50,.70,b+.12*S(.8,.1,el)-.05);vec3 cl=mix(vec3(.70,.73,.80),vec3(1.02,.97,.90),S(.35,.75,fbm(u*2.6+vec2(-.12,.16)+w*1.3+9.)));
 c=mix(c,cl,m*.86);c*=.97+.05*n2(q.xy*vec2(1.,16.));
 vec2 s=vec2(abs(fract(q.x/3.2)-.5)*3.2,abs(fract(q.y/3.9+.12)-.5)*3.9);float sm=max(S(1.588,1.6,s.x),S(1.938,1.95,s.y));c*=1.-.075*sm;return c;}
/* 15 treads going up to the right */
float stp(vec3 q){float n=clamp(floor((q.x+4.6)/.52),0.,14.);float r=1e3;for(float j=-1.;j<=1.;j++){float k=clamp(n+j,0.,14.);vec3 b=q-vec3(-4.6+.52*(k+.5),(.26*(k+1.))*.5-.3,0.);r=min(r,rbox(b,vec3(.27,(.26*(k+1.))*.5+.3,.75),.015));}
 r=min(r,rbox(q-vec3(.4,-.2,0.),vec3(5.0,.42,.75),.01));return min(r,rbox(q-vec3(4.32,1.8,0.),vec3(1.12,2.1,.75),.015));}
vec2 map(vec3 p){float wz=wallZ(p.x);vec2 r=vec2((wz-p.z)*.97,1.);vec3 q=p-vec3(.6,0.,wz-.72);r=U(r,vec2(stp(q),2.));return r;}
vec3 world(vec3 ro,vec3 rd,float t,int n,out float T){
 T=0.;vec2 h=vec2(1.);for(int i=0;i<n;i++){h=map(ro+rd*T);if(h.x<.002*T+.001||T>70.)break;T+=h.x*.9;}
 vec3 p=ro+rd*T;if(T>70.)return paint(p);vec2 e=vec2(.004,-.004);vec3 N=normalize(e.xyy*map(p+e.xyy).x+e.yyx*map(p+e.yyx).x+e.yxy*map(p+e.yxy).x+e.xxx*map(p+e.xxx).x);
 vec3 c;if(h.y<1.5){c=paint(p);vec2 d=p.xy-vec2(5.15,5.02);float dr=rrect(d,vec2(.56,1.12),.02);
   c*=1.-.35*S(.05,.0,abs(dr))*step(0.,dr);if(dr<0.){c=vec3(.004,.005,.007);float op=S(-.56,-.44,d.x);c=mix(vec3(.33,.45,.58)*.5,c,op);}
   /* the stair keeps the light off the wall */
   vec3 q=p-vec3(0.,0.,.03);float sh=1.,k=.05;for(int i=0;i<18;i++){float D=map(q+SL*k+vec3(0.,0.,-.02)).x;vec3 z=q+SL*k-vec3(.6,0.,wallZ(p.x)-.72);D=stp(z);sh=min(sh,.5+.5*D/(.10*k));if(sh<0.)break;k+=clamp(D,.04,.4);}sh=S(0.,1.,sh);c*=mix(vec3(.50,.58,.72),vec3(1.),sh);}
 else{float d=max(dot(N,SL),0.);vec3 a=vec3(.80,.82,.83)*(.93+.1*fbm(p.xy*3.));c=a*(vec3(1.,.95,.86)*1.05*d+vec3(.40,.52,.66)*(.55+.25*N.y));c*=.86+.14*S(0.,.35,p.y);}
 return c*1.02;}
vec3 shot(vec2 p,float t){
 float T=mod(t,30.),k=S(0.,1.,T/30.);vec3 ro=vec3(-3.4+1.5*k,1.75+.03*sin(t*.8),-5.2+3.2*k),ta=vec3(2.3+.9*k,3.3+.5*k,14.),rd=look(p,ro,ta,2.05,.0);
 float s;vec3 c;
 if(rd.y<0.&&-ro.y/rd.y*rd.z+ro.z<wallZ(ro.x-ro.y/rd.y*rd.x)){float w=-ro.y/rd.y;vec3 P=ro+rd*w;vec2 g=P.xz;vec2 n=vec2(n2(g*2.1+t*.5)-n2(g*2.1+vec2(.2,0.)+t*.5),n2(g*2.1+t*.5)-n2(g*2.1+vec2(0.,.2)+t*.5))+.5*vec2(n2(g*5.3-t*.7)-n2(g*5.3+vec2(.2,0.)-t*.7),n2(g*5.3-t*.7)-n2(g*5.3+vec2(0.,.2)-t*.7));
  vec3 N=normalize(vec3(n.x*.55,1.,n.y*.75)),r=reflect(rd,N);r.y=abs(r.y)+.002;float F=.035+.965*pow(1.-max(dot(N,-rd),0.),5.);vec3 rc=world(P+vec3(0.,.01,0.),r,t,46,s);
  c=mix(vec3(.030,.115,.175)+vec3(.02,.05,.05)*n2(g*.7),rc,F);c+=vec3(1.,.95,.85)*pow(max(dot(r,normalize(vec3(-.25,.42,.86))),0.),260.)*.6;
  float wz=wallZ(P.x)-P.z;c=mix(c,vec3(.75,.80,.83),S(.22,.0,wz-.10*n2(vec2(P.x*3.,t)))*.35);s=w;}
 else c=world(ro,rd,t,90,s);
 /* one man in a dark jacket, on his way up */
 float a=clamp((T-2.)*.55,0.,15.4),fx=-4.6+.6+.52*(a+.35),fy=.26*min(floor(a)+S(.0,.55,fract(a)),15.);if(a>14.9)fy=3.9;
 vec3 sp=spot(vec3(fx,fy,wallZ(fx)-1.0),ro,ta,2.05);vec2 q=(p-sp.xy)/(1.85/sp.z*2.05);float wk=a<15.2?a*PI:0.;float m=man(q,wk,a<15.2&&a>0.?.62:.0);float e=S(.012,-.004,m);
 vec3 su=mix(vec3(.060,.062,.075),vec3(.20,.20,.215),S(.05,-.07,q.x+.3*(q.y-.7)));su=mix(su,vec3(.62,.44,.34),S(.86,.88,q.y));su=mix(su,vec3(.10,.07,.05),S(.945,.96,q.y+.3*max(-q.x,0.)));su=mix(su,vec3(.36,.33,.28)*.7,S(.47,.45,q.y));c=mix(c,su,e);
 return c*.80*S(0.,.9,T)*S(30.,29.,T);}`,

/* open sea, a fair wind */
sea:`
const vec3 SL=normalize(vec3(-.80,.50,.16));
float TT;
float wv(vec2 p,int n){float h=0.,a=1.,f=.115;vec2 d=vec2(.8,.6);float sm=0.;for(int i=0;i<n;i++){float x=dot(p,d)*f+TT*sqrt(f)*2.1;float w=exp(sin(x)-1.);vec2 q=d*w*cos(x)*-a;p+=q*.09/f;h+=w*a;sm+=a;a*=.815;f*=1.24;d=mat2(.36,-.933,.933,.36)*d;}return h/sm*5.6-1.6;}
vec3 sky(vec3 d){float s=max(dot(d,SL),0.);vec3 c=mix(vec3(.60,.76,.88),vec3(.075,.23,.56),pow(max(d.y,0.),.52));c+=vec3(1.,.86,.62)*(pow(s,1800.)*14.+pow(s,10.)*.16);
 if(d.y>.0){vec2 u=vec2(atan(d.x,d.z)*2.4+TT*.004,d.y*4.3);float b=fbm(u*1.7+2.),q=fbm(u*3.6+b*1.7),hh=.55+1.5*fbm(vec2(u.x*.9+1.,3.));float m=S(.0,.16,(b*.6+q*.52)-.31-.46*S(0.,hh,u.y));
  float li=fbm(u*3.6+b*1.7+vec2(.10,.13));vec3 cl=mix(vec3(.44,.53,.67),vec3(1.12,1.05,.96),clamp(.52+(q-li)*3.4+.42*S(0.,1.,u.y),0.,1.));c=mix(c,cl,m*S(0.,.05,d.y));}
 return c;}
mat3 sm;vec3 so;
float sail(vec3 p,vec3 c,float w,float h,float tp){vec3 q=p-c;q.z-=.42*w*(1.-pow(q.x/w,2.))*(1.-pow(q.y/h,2.));float k=mix(w,w*tp,(q.y/h)*.5+.5);return max(max(abs(q.z)-.02,abs(q.x)-k),abs(q.y)-h)*.72;}
vec2 ship(vec3 p){ /* bow to +z */
 float bb0=length(p-vec3(0.,4.,0.))-9.5;if(bb0>1.)return vec2(bb0,0.);
 float zz=p.z/4.6,sh=.55*zz*zz+(zz<-.55?.55:0.);float w=1.28*sqrt(max(1.-pow(abs(zz),2.7),.0))*S(-1.6,.6,p.y+.4);vec2 r=vec2(max(max(abs(p.x)-w,p.y-.95-sh),max(-p.y-1.6,abs(p.z)-4.6))*.62,1.);
 r=U(r,vec2(cap(p,vec3(0.,1.3,4.2),vec3(0.,2.7,7.2),.09),2.));
 for(int i=0;i<3;i++){float z=i==0?2.35:i==1?-.25:-2.7,H=i==1?9.2:i==0?7.9:6.4;r=U(r,vec2(cap(p,vec3(0.,.5,z),vec3(0.,H,z),.075),2.));
  float a=H*.40,b=H*.70;r=U(r,vec2(sail(p,vec3(0.,a-.10,z+.05),H*.235,H*.155,.86),3.));r=U(r,vec2(sail(p,vec3(0.,b+.02,z+.05),H*.195,H*.125,.80),3.));if(i<2)r=U(r,vec2(sail(p,vec3(0.,H*.89,z+.05),H*.145,H*.055,.8),3.));
  r=U(r,vec2(cap(p,vec3(-H*.24,a+H*.06,z),vec3(H*.24,a+H*.06,z),.05),2.));r=U(r,vec2(cap(p,vec3(-H*.2,b+H*.15,z),vec3(H*.2,b+H*.15,z),.045),2.));}
 {vec3 q=p-vec3(0.,3.,5.0);q.yz=rot(-.62)*q.yz;float j=max(abs(q.x)-.02,max(q.y-1.6+ q.z*1.3,max(-q.y-1.5,-q.z-1.1)));r=U(r,vec2(j*.7,3.));}
 {vec3 q=p-vec3(0.,9.55,-.25);q.z+=.10*sin(q.z*5.+TT*7.);r=U(r,vec2(max(abs(q.x-.05*sin(q.z*4.-TT*8.))-.015,max(abs(q.y)-.24,abs(q.z+.55)-.55))*.7,4.));}
 return r;}
vec3 shot(vec2 p,float t){TT=t;
 float T=mod(t,36.);vec3 ro=vec3(-9.+T*.12,2.9+.45*sin(t*.55),-1.+T*.14);vec3 C=vec3(2.6,.0,17.);
 vec3 rd=look(p,ro,vec3(1.9,4.6,17.),1.62,.030*sin(t*.47));
 float a=wv(C.xz,5),b=wv(C.xz+vec2(0.,3.),5),c1=wv(C.xz+vec2(1.6,0.),5);so=vec3(C.x,a*.8-.05,C.z);float yaw=-2.05,pt=(b-a)*.12,rl=.06+(c1-a)*.10+.035*sin(t*.6);
 mat3 my=mat3(cos(yaw),0.,-sin(yaw),0.,1.,0.,sin(yaw),0.,cos(yaw)),mx=mat3(1.,0.,0.,0.,cos(pt),-sin(pt),0.,sin(pt),cos(pt)),mz=mat3(cos(rl),-sin(rl),0.,sin(rl),cos(rl),0.,0.,0.,1.);sm=mz*mx*my;
 vec3 c=sky(rd);
 /* water */
 float tw=1e4;if(rd.y<.06){float s=.5;for(int i=0;i<70;i++){vec3 q=ro+rd*s;float h=q.y-wv(q.xz,8);if(h<.003*s){tw=s;break;}s+=h*.62;if(s>260.)break;}}
 /* ship */
 float ts=1e4,id=0.;{vec3 o1=sm*(ro-so),d1=sm*rd;float s=0.;for(int i=0;i<80;i++){vec2 h=ship(o1+d1*s);if(h.x<.0012*s){ts=s;id=h.y;break;}s+=h.x;if(s>60.)break;}
  if(ts<tw){vec3 q=o1+d1*ts;vec2 e=vec2(.01,-.01);vec3 n=normalize(e.xyy*ship(q+e.xyy).x+e.yyx*ship(q+e.yyx).x+e.yxy*ship(q+e.yxy).x+e.xxx*ship(q+e.xxx).x);vec3 l=sm*SL;float d=dot(n,l);
   float sh=1.,k=.15;for(int i=0;i<20;i++){float D=ship(q+l*k).x;sh=min(sh,.5+.5*D/(.06*k));if(sh<0.)break;k+=clamp(D,.05,.8);}sh=S(0.,1.,sh);
   if(id<1.5){float pl=S(.06,.0,abs(fract(q.y*3.6)-.5)-.44);vec3 A=mix(vec3(.17,.085,.040),vec3(.25,.135,.066),n2(vec2(q.z*3.,q.y*24.)))*(.62+.38*pl);float zz=q.z/4.6,rim=q.y-.95-.55*zz*zz;if(abs(rim+.34)<.09)A=vec3(.62,.50,.27);if(q.y<-.05)A*=.45;float gp=S(.13,.11,max(abs(fract(q.z*.82)-.5)*1.2,abs(q.y-.12)));if(abs(q.z)<3.3)A=mix(A,vec3(.015),gp);
    c=A*(vec3(1.,.90,.74)*2.7*max(d,0.)*sh+vec3(.34,.48,.66)*(.6+.4*n.y));c+=sky(reflect(rd,normalize(SL)))*0.;}
   else if(id<2.5)c=vec3(.15,.085,.045)*(vec3(1.,.9,.74)*2.6*max(d,0.)*sh+vec3(.34,.48,.66)*.7);
   else if(id<3.5){vec3 A=vec3(.80,.745,.62)*(.93+.10*fbm(q.xy*2.));float seam=S(.03,.0,abs(fract(q.x*1.35)-.5)*.74);A*=1.-.13*seam;c=A*(vec3(1.,.90,.74)*(1.75*max(d,0.)*sh+.78*max(-d,0.))+vec3(.34,.46,.62)*.62);}
   else c=vec3(.42,.05,.04)*(1.4*abs(d)+.4);
   c=mix(c,vec3(.60,.76,.88),1.-exp(-ts*.0045));}}
 if(tw<ts){vec3 q=ro+rd*tw;float e=.010+.0016*tw;float h0=wv(q.xz,24),hx=wv(q.xz+vec2(e,0.),24),hz=wv(q.xz+vec2(0.,e),24);vec3 n=normalize(vec3(h0-hx,e,h0-hz));n=normalize(mix(n,vec3(0.,1.,0.),1.-exp(-tw*.0045)));
  float F=.022+.978*pow(1.-max(dot(n,-rd),0.),5.);vec3 r=reflect(rd,n);r.y=abs(r.y);vec3 rf=sky(r);
  /* the ship lies in the water beside itself */
  vec3 o1=sm*(q-so),d1=sm*r;float s=.2;for(int i=0;i<26;i++){vec2 h=ship(o1+d1*s);if(h.x<.03){rf=h.y>2.5?vec3(.50,.47,.42):vec3(.055,.035,.022);break;}s+=h.x;if(s>26.)break;}
  float th=S(-.6,1.5,h0);vec3 b=vec3(.006,.050,.078)+vec3(.012,.135,.125)*th*(.45+.55*pow(max(dot(rd,SL),0.),2.))*1.3;c=mix(b,rf,F);
  float fm=fbm(q.xz*.9+vec2(TT*.2,0.));c+=vec3(.82,.88,.92)*S(.95,1.6,h0+.8*(fm-.5))*S(.42,.72,fbm(q.xz*3.2))*.85*exp(-tw*.012);
  vec3 z=sm*(vec3(q.x,so.y,q.z)-so);float wk=S(.75,.0,abs(abs(z.x)-1.15-.22*max(3.8-z.z,0.)*.5)-.12*max(3.8-z.z,0.)*.4)*S(4.9,3.6,z.z)*S(-16.,-1.,z.z);c+=vec3(.82,.88,.92)*wk*S(.34,.72,fbm(q.xz*2.4+vec2(0.,TT*.4)))*.8;
  c=mix(c,vec3(.58,.74,.86),1.-exp(-pow(tw*.0085,1.6)));}
 return c*.78*S(0.,1.,T)*S(36.,35.2,T);}`,

/* a ship in orbit; then nobody in orbit */
warp:`
const vec3 SL=normalize(vec3(.62,.62,-.30));
float J,RT;
float hull(vec3 p,out float id){id=1.;
 float bb0=length(p*vec3(1.,1.,.72))-2.0;if(bb0>.6)return bb0;
 /* a long spine, a wheel people live in, four engines on struts */
 float d=ell(p-vec3(0.,0.,1.75),vec3(.20,.17,.62));d=smin(d,cap(p,vec3(0.,0.,1.5),vec3(0.,0.,-1.7),.105),.16);
 vec3 b=p;b.z=mod(p.z+.13,.42)-.21;if(p.z<.55&&p.z>-1.5)d=min(d,max(length(p.xy)-.165,abs(b.z)-.075)-.012);
 vec3 w=p-vec3(0.,0.,.62);w.xy=rot(RT*.22)*w.xy;float R=length(w.xy);vec2 to=vec2(R-1.42,w.z);float ri=rrect(to,vec2(.085,.20),.05);if(ri<d){d=ri;id=3.;}
 vec2 sp=abs(w.xy);float st=max(min(sp.x,sp.y)-.030,max(R-1.36,abs(w.z)-.045));d=min(d,st);
 vec3 m=vec3(abs(p.x),abs(p.y),p.z);d=min(d,cap(m,vec3(.08,.08,-1.25),vec3(.46,.34,-1.5),.032));
 float n=ell(m-vec3(.50,.37,-1.55),vec3(.125,.125,.72));n=max(n,-(p.z+2.14));if(n<d){d=n;id=2.;}return d*.9;}
vec3 stars(vec3 d,float t,float w){vec3 c=vec3(0.);float a=atan(d.y,d.x),r=length(d.xy)/max(d.z,.001);
 if(w<.5){for(int i=0;i<2;i++){vec2 q=vec2(atan(d.x,d.z),d.y)*(i==0?70.:38.);vec2 k=floor(q),f=fract(q)-.5;float h=h2(k+float(i)*17.);if(h>.90)c+=mix(vec3(1.,.82,.66),vec3(.72,.86,1.),h1(h*97.))*S(.17,.0,length(f-(vec2(h1(h*7.),h1(h*13.))-.5)*.6))*pow(h1(h*1213.),2.5)*2.2;}}
 return c;}
vec3 tunnel(vec2 p,float t){vec3 c=vec3(0.);float a=atan(p.y,p.x),r=length(p)+.0001;for(int i=0;i<4;i++){float fi=float(i),n=46.+fi*30.,k=floor((a/6.2832+.5)*n+fi*.37),f=fract((a/6.2832+.5)*n+fi*.37)-.5,h=h1(k+fi*91.);
   float z=fract(h1(k*3.7+fi)+t*(.55+.8*h)),R=z*z*2.6+.03,L=.10+z*.85;float s=S(R,R-.02,r)*S(R-L*z-.02,R,r);float w=S(.5*min(1.,.022*n/(6.2832*r)*.9+.05),0.,abs(f));c+=mix(vec3(.52,.72,1.),vec3(1.,.90,.78),h)*s*w*(.35+1.9*z)*S(0.,.12,z);}
  c+=vec3(.36,.55,1.)*(.020/(r*r+.02))*.7;c+=vec3(.10,.16,.36)*fbm(vec2(a*3.,log(r)*2.-t*3.))*S(0.,.5,r);return c;}
vec3 shot(vec2 p,float t){
 float T=mod(t,24.);RT=t;J=S(11.6,12.7,T);float gone=step(12.62,T);vec3 c;
 if(gone>.5){float k=T-12.62;vec2 q=p+vec2(.012*sin(t*31.),.010*sin(t*27.))*exp(-k*.7);c=tunnel(q,t)*S(0.,.35,k)+vec3(.75,.88,1.)*exp(-k*4.)*4.;return c*S(24.,23.2,T);}
 vec3 C=vec3(0.,0.,0.);float a=.62+T*.020;vec3 ro=vec3(sin(a)*5.2,1.25+.02*T,-cos(a)*5.2),ta=vec3(-.35,.02,.25);vec3 rd=look(p,ro,ta,1.72,.12);c=stars(rd,t,0.);
 /* the planet under it */
 {vec3 o=vec3(3.5,-31.,17.)-ro;float R=30.,b=dot(o,rd),q=dot(o,o)-b*b;if(q<R*R&&b>0.){float s=b-sqrt(R*R-q);vec3 P=ro+rd*s,n=normalize(P-ro-o);float d=dot(n,SL);vec3 g=n*6.+vec3(t*.003,0.,0.);float w=fbm3(g*.8),cl=fbm3(g*vec3(2.,4.4,2.)+w*3.4)*.66+fbm3(g*vec3(9.,17.,9.)+w*7.)*.34,ld=fbm3(g*.8+5.)*.8+fbm3(g*7.)*.2;
    vec3 A=mix(vec3(.02,.07,.15),vec3(.20,.13,.075),S(.48,.60,ld));A=mix(A,vec3(.82,.84,.88),S(.47,.75,cl));float fr=pow(1.-max(dot(n,-rd),0.),3.);c=A*S(-.05,.5,d)*2.0+vec3(.25,.52,1.)*fr*S(-.25,.3,d)*1.5;c+=vec3(1.,.72,.36)*step(d,.02)*S(.60,.8,n3(g*26.))*S(.5,.62,ld)*.12;}
  else c+=vec3(.25,.52,1.)*exp(-(sqrt(q)-R)*2.6)*S(-.25,.4,dot(normalize(ro+rd*b-ro-o),SL))*.9;}
 float st=J*J*J;vec3 o1=ro,d1=rd;o1.z=(o1.z-26.*st*0.)/(1.+st*9.)-.0;d1.z/=(1.+st*9.);float dl=length(d1);d1/=dl;float s=0.,id=0.,g=0.;bool hit=false;for(int i=0;i<80;i++){vec3 q=o1+d1*s;float h=hull(q,id);if(h<.0012*s){hit=true;break;}vec3 m=vec3(abs(q.x)-.50,abs(q.y)-.37,q.z+2.16);g+=.0011/(dot(m,m)+.003);s+=h*.85;if(s>14.)break;}
 if(hit){vec3 q=o1+d1*s;vec2 e=vec2(.0025,-.0025);float z;vec3 n=normalize(e.xyy*hull(q+e.xyy,z)+e.yyx*hull(q+e.yyx,z)+e.yxy*hull(q+e.yxy,z)+e.xxx*hull(q+e.xxx,z));float d=max(dot(n,SL),0.);
  float sh=1.,k=.03;for(int i=0;i<18;i++){float D=hull(q+SL*k,z);sh=min(sh,.5+.5*D/(.05*k));if(sh<0.)break;k+=clamp(D,.02,.3);}sh=S(0.,1.,sh);
  vec3 r0=q-vec3(0.,0.,.62);r0.xy=rot(RT*.22)*r0.xy;float R=length(r0.xy),A0=atan(r0.y,r0.x);vec2 u=id>2.5?vec2(A0*9.55,r0.z*9.+R*7.):vec2(q.z*8.,atan(q.y,q.x)*3.82);float pn=h2(floor(u)),ln=max(S(.455,.5,abs(fract(u.x)-.5)),S(.455,.5,abs(fract(u.y)-.5)));
  vec3 A=vec3(.27,.285,.30)*(.66+.50*pn)*(1.-.45*ln);if(id<1.5&&abs(q.z-1.02)<.05)A=vec3(.62,.24,.06);c=A*(vec3(1.,.95,.88)*2.7*d*sh+vec3(.022,.028,.040)+vec3(.09,.19,.34)*max(-n.y,0.)*.9);c+=vec3(1.,.95,.9)*pow(max(dot(reflect(d1,n),SL),0.),40.)*.6*sh;
  if(id>2.5){float ww=S(.075,.055,abs(r0.z))*step(.38,h1(floor(A0*30.)))*S(.12,.2,fract(A0*30.))*S(.88,.8,fract(A0*30.));c+=vec3(1.,.80,.50)*ww*1.9;}
  else if(id<1.5&&q.z>1.6){float ww=S(.016,.010,abs(q.y-.045))*step(.3,fract(q.z*21.));c+=vec3(1.,.86,.60)*ww*1.8;}
  if(id>1.5&&id<2.5){float gl=S(.030,.0,abs(abs(fract(atan(q.y-.37*sign(q.y),q.x-.5*sign(q.x))/1.0472)-.5)-.0))*S(-2.,-1.9,q.z)*S(-1.0,-1.2,q.z);c+=vec3(.22,.55,1.)*gl*(1.1+6.*J);if(q.z<-2.10)c=vec3(.45,.72,1.)*(1.8+9.*J);}}
 c+=vec3(.36,.62,1.)*g*(.55+9.*J);c=mix(c,vec3(.80,.92,1.)*4.,S(.93,1.,J));
 return c*S(0.,.8,T);}`,
/* a train on the grassland, with horses where the engine should be */
rail:`
/* side view, one unit from hoof to withers; ph is where it is in its stride */
float horse(vec2 p,float ph){
 float b=.045*sin(ph*2.);p.y-=b;p=rot(.05*cos(ph*2.))*p;float d=ell(vec3(p-vec2(.0,.74),0.),vec3(.47,.185,1.));d=smin(d,length((p-vec2(.36,.80))*vec2(1.,1.))-.165,.10);d=smin(d,length((p-vec2(-.36,.80))*vec2(1.,1.))-.180,.10);
 float n=.05*sin(ph*2.+.6);d=smin(d,limb(p,vec2(.42,.88),vec2(.70+n,1.22+n),.125,.070),.07);d=smin(d,limb(p,vec2(.68+n,1.24+n),vec2(.93+n,1.05+n*.6),.078,.036),.03);d=min(d,limb(p,vec2(.665+n,1.29+n),vec2(.685+n,1.40+n),.022,.006));
 for(int i=0;i<4;i++){float f=float(i),fr=i<2?1.:-1.;float a=ph+f*.55+(i<2?0.:2.5),s=sin(a),c=cos(a);vec2 h=vec2(.36*fr,.66);float u=.62*s+.10*fr;vec2 k=h+.33*vec2(sin(u),-cos(u));float bd=(i<2?-1.:1.)*(.25+.95*max(c,0.));float w=u+(i<2?bd:-bd*.8);if(i>1)w=u-.35-.85*max(c,0.);vec2 g=k+.34*vec2(sin(w),-cos(w));d=smin(d,limb(p,h,k,.085,.040),.03);d=min(d,limb(p,k,g,.036,.022));d=min(d,limb(p,g,g+vec2(.045,-.035),.026,.030));}
 vec2 t=vec2(-.50,.86);for(int i=0;i<4;i++){float f=float(i)/3.;d=min(d,limb(p,t+vec2(-.16*f*1.6,.05*sin(ph*2.-f*3.)-.09*f*f),t+vec2(-.16*(f+.33)*1.6,.05*sin(ph*2.-(f+.33)*3.)-.09*(f+.33)*(f+.33)),.045-.02*f,.03-.02*f));}
 for(int i=0;i<4;i++){float f=float(i)/3.;vec2 m=mix(vec2(.40,1.00),vec2(.62+n,1.34+n),f);d=min(d,limb(p,m,m+vec2(-.13,.035+.04*sin(ph*2.-f*2.)),.035,.008));}
 return d;}
float car(vec2 p,out float win){ /* a wooden coach, 5.6 long */
 win=0.;float d=rrect(p-vec2(0.,1.42),vec2(2.8,.72),.05);d=min(d,max(length((p-vec2(0.,1.25))*vec2(.32,1.))-1.03,max(-(p.y-2.06),abs(p.x)-2.95)));d=min(d,rrect(p-vec2(0.,.62),vec2(2.7,.085),.02));
 for(int i=0;i<4;i++){float x=float(i)*1.0-(i<2?2.2:.80);vec2 q=p-vec2(x,.34);float l=length(q),a=atan(q.y,q.x);d=min(d,abs(l-.31)-.032);d=min(d,l-.06);}
 vec2 q=p-vec2(0.,1.56);q.x=mod(q.x+.45,.9)-.45;if(abs(p.x)<2.62)win=S(.02,-.02,rrect(q,vec2(.29,.30),.05));return d;}
vec3 shot(vec2 p,float t){
 float T=mod(t,28.);p.y+=.010*sin(t*7.)+.006*sin(t*13.);float X=t*6.2;vec2 sn=vec2(.38-.012*T,.055+.004*T);float r=length(p-sn);
 vec3 c=mix(vec3(1.05,.40,.115),vec3(.26,.095,.085),S(-.25,1.,p.y));c=mix(c,vec3(.115,.075,.13),S(.35,1.25,p.y+.15*p.x));
 float cl=fbm(vec2(p.x*1.1+t*.01,p.y*6.));c=mix(c,vec3(1.15,.42,.15),S(.48,.72,cl)*.5*S(1.1,.1,p.y));c=mix(c,vec3(.17,.075,.085),S(.52,.80,fbm(vec2(p.x*.9+5.,p.y*8.+2.)))*.6*S(-.1,.5,p.y));
 /* a long lens makes a small sun enormous */
 vec2 sp=p-sn;sp.x+=.006*sin(p.y*60.+t*5.)*S(.2,-.3,sp.y);float sr=length(sp);vec3 sun=mix(vec3(1.,.22,.035),vec3(1.,.56,.17),S(-.45,.40,sp.y))*2.9;c=mix(c,sun,S(.462,.452,sr));c+=vec3(1.,.42,.12)*(.30*exp(-max(sr-.45,0.)*3.2));
 /* hills, three deep, each with more dust before it */
 for(int i=0;i<3;i++){float f=float(i),y=-.17-.10*f+.13*(fbm(vec2(p.x*(.9+.5*f)+X*(.006+.012*f)+f*9.,f))-.5)*(1.5-.2*f)+.05;c=mix(c,mix(vec3(.62,.215,.075),vec3(.26,.080,.035),f*.5),S(.004,-.004,p.y-y)*(.62+.14*f));}
 float gy=-.405,sc=.235;
 /* dust they have raised, lit from behind */
 float du=fbm(vec2(p.x*2.+t*1.1,p.y*3.5+t*.12)),e2=fbm(vec2(p.x*4.6+t*1.9,p.y*7.-t*.3)+du*1.5);float dd=S(.34,.86,du*.6+e2*.5)*S(.30,-.42,p.y)*S(1.35,-.6,p.x+.0);c=mix(c,vec3(1.18,.47,.145),dd*.60);
 /* the train itself: ink against the sun */
 float d=1e3,w=0.,wi=0.;vec2 q=(p-vec2(0.,gy))/sc;q.x+=.35*sin(t*.31);
 float hx=q.x-1.55;for(int i=0;i<4;i++){float f=float(i);d=min(d,horse((q-vec2(.75+f*1.38+.10*sin(t*.8+f*2.),.02+.02*f))/1.12,t*9.2+f*1.7)*1.12);d=min(d,horse((q-vec2(1.15+f*1.38+.12*sin(t*.7+f*3.),.10))/1.05,t*9.2+f*2.3+2.)*1.05);}
 d=min(d,seg(q,vec2(-.6,.86),vec2(5.8,.98+.03*sin(t*9.)),.014));
 {vec2 z=q-vec2(-3.55,.03*sin(t*11.)*.6);d=min(d,car(z,wi));w=max(w,wi);z.x+=6.25;z.y+=.02*sin(t*10.);d=min(d,car(z,wi));w=max(w,wi);d=min(d,seg(q,vec2(-6.9,.66),vec2(-6.2,.66),.05));
  vec2 m=q-vec2(-1.35,2.27);d=min(d,man(m/1.08,.6,.35)*1.08);m=q-vec2(-3.7,2.28);d=min(d,man(m/1.04,2.,.2)*1.04);m=q-vec2(-.55,1.15);d=min(d,limb(m,vec2(-.1,.0),vec2(.0,.55),.16,.13));d=min(d,length(m-vec2(.04,.76))-.12);d=min(d,limb(m,vec2(0.,.45),vec2(.55,.30+.05*sin(t*9.)),.05,.035));}
 float e=S(.02,-.014,d);vec3 ink=vec3(.018,.0085,.0075)+vec3(.16,.050,.016)*S(.5,-.1,q.y);
 /* light coming through the far windows */
 vec3 th=c*.80+vec3(1.,.55,.2)*.10;ink=mix(ink,th,w*.86);ink+=vec3(1.,.42,.12)*.55*S(-.05,-.002,d)*S(.0,.8,1.2-sr)*.35;c=mix(c,ink,e);
 /* rails, sleepers, grass going past */
 float gg=gy-.012;if(p.y<gg+.02){float D=1./(gg+.075-p.y);vec2 u=vec2(p.x*D*.35+X*.55,D);float gr=fbm(vec2(u.x*3.6,D*1.2));vec3 g=mix(vec3(.050,.022,.013),vec3(.34,.12,.040),S(.40,.80,gr)*S(.55,0.,gg-p.y));c=mix(c,g,S(.004,-.010,p.y-gg));c=mix(c,vec3(.95,.42,.14),S(.0045,.0015,abs(p.y-gg-.002))*.75);}
 for(int i=0;i<3;i++){float f=float(i),z=1.+f*.8;float bl=.10+.06*f;float x=p.x*(2.1-f*.3)+X*(.42+.30*f);float gh=-.66-.13*f+.20*fbm(vec2(x*2.2,f*7.))+.075*n2(vec2(x*17.+p.y*5.,f))+.05*n2(vec2(x*41.+p.y*11.,f));c=mix(c,mix(vec3(.050,.018,.010),vec3(.012,.005,.004),f*.5),S(bl*.35,-.01,p.y-gh));}
 c=mix(c,vec3(1.08,.40,.12),.05+.06*S(.5,-.5,p.y)*du);
 return c*.92*S(0.,1.,T)*S(28.,27.,T);}`,

/* somebody is trying to say something, and the lights are all they have */
bulbs:`
float lamp(float i,float t,out float hot){ /* K . I . N . O . and then all of them */
 float T=mod(t,18.),w=0.;int k[4];k[0]=10;k[1]=8;k[2]=13;k[3]=14;hot=0.;for(int j=0;j<4;j++){float a=T-2.2-float(j)*2.3;if(int(i)==k[j]){float s=S(0.,.05,a)*S(1.55,1.2,a);s*=.75+.25*step(.25,h1(floor(t*19.)+i));hot=max(hot,s);}}
 float all=S(12.2,12.3,T)*S(15.8,15.4,T);w=all*step(.42,h1(floor(t*11.)+i*7.3));w=max(w,hot);float id=.10*step(.90,h1(floor(t*3.+i*.37)+i*3.1))*S(12.,11.5,T);return max(w,id);}
vec2 at(float i){float r=floor(i/9.),x=i-r*9.;float n=r<1.5?8.:7.;return vec2((x-n*.5)*.60+.03*sin(i*5.),.98-r*.72+.03*sin(i*3.));}
vec3 hue(float i){float h=h1(i*5.7+.4);return h<.25?vec3(1.,.10,.05):h<.5?vec3(.12,.85,.22):h<.75?vec3(.12,.32,1.):vec3(1.,.60,.10);}
vec3 shot(vec2 p,float t){
 float T=mod(t,18.),fl=.5+.5*step(.10,h1(floor(t*12.)))*step(.2,h1(floor(t*5.)+3.));vec3 ro=vec3(-.55+.05*sin(t*.5)+.030*T,.22+.03*sin(t*.83),-4.55+.040*T),ta=vec3(-.02+.04*sin(t*.37),.36,0.);vec3 rd=look(p,ro,ta,1.80,.015*sin(t*.41));
 vec3 c=vec3(0.),P=ro+rd*(-ro.z/rd.z);vec2 u=P.xy;vec3 n=vec3(0.,0.,-1.);
 /* the paper: a climbing pattern, brown with age, coming away at the seams */
 vec2 g=u*vec2(3.4,3.4);g.x+=.5*step(1.,mod(g.y,2.));vec2 ce=floor(g),f=fract(g)-.5;float a=atan(f.y-.12,f.x),l=length(f-vec2(0.,.12));float fw=S(.025,.0,l-.155-.035*cos(a*8.))*(1.-.75*S(.055,.04,l)),lf=S(.02,.0,max(abs(f.x)-.012,max(f.y,-.5-f.y)))*.9;for(int i=0;i<2;i++){float sg=i==0?1.:-1.;vec2 z=vec2(f.x*sg,f.y+.20)-vec2(.10,.05);z=vec2(z.x*.8+z.y*.6,z.y*.8-z.x*.6);lf+=S(.02,.0,length(z*vec2(1.,2.6))-.10);}
 vec3 al=vec3(.235,.185,.105);al=mix(al,vec3(.30,.120,.070),fw*.75);al=mix(al,vec3(.105,.125,.060),clamp(lf,0.,1.)*.75);float st=fbm(u*1.3+4.),dr=fbm(vec2(u.x*5.,u.y*.8));al*=.62+.62*st;al*=1.-.42*S(.52,.80,dr)*S(-.6,1.4,u.y);al*=.93+.14*n2(u*90.);
 float se=abs(mod(u.x+.35,1.62)-.81);al*=1.-.45*S(.012,.0,se);
 /* letters, put on in a hurry with a house brush */
 vec4 ink=texture(tA,vec2(u.x/6.+.5,(u.y-.15)/4.5+.5));al=mix(al,vec3(.006,.005,.005)*(1.+2.*n2(u*30.)),ink.a*.96);
 vec3 li=vec3(.014,.017,.026);float gl=ink.a*.5;
 /* one lamp on the floor somewhere to the right */
 li+=vec3(1.,.50,.19)*.62*fl/(1.+pow(length(u-vec2(2.7,-1.35)),2.)*1.0);
 vec3 bloom=vec3(0.);
 for(int i=0;i<26;i++){float fi=float(i),hot;float w=lamp(fi,t,hot);vec2 b=at(fi)+vec2(0.,.345);vec3 h=hue(fi);vec2 d=u-b;float D=dot(d,d);li+=h*w*(.115/(D+.030))*(.75+.7*hot);}
 c=al*li;
 /* the string and the bulbs on it */
 {vec2 s=(P-vec3(0.,0.,0.)).xy+rd.xy/rd.z*-.06;for(int rw=0;rw<3;rw++){float y0=1.325-float(rw)*.72;float ph=fract(s.x/.60+(rw<2?.0:.5))-.5;float y=y0+.045*sin(s.x*4.+float(rw))+.05*ph*ph*4.-.02;float d=abs(s.y-y);c*=1.-.45*S(.05,.0,length(vec2(0.,s.y-y+.035)));c=mix(c,vec3(.010,.020,.010)+li*.018,S(.010,.004,d+.004*sin(s.x*90.)));}
  for(int i=0;i<26;i++){float fi=float(i),hot;vec2 b=at(fi)+vec2(0.,.330);vec2 d=s-b;if(abs(d.x)>.6||abs(d.y)>.6)continue;float w=lamp(fi,t,hot);vec3 h=hue(fi);d=rot(.3*sin(fi*2.))*d;float bu=length(d*vec2(1.5,1.)-vec2(0.,-.028)*vec2(1.,1.))-.046+.25*max(-d.y-.03,0.)*.5;c=mix(c,vec3(.018,.030,.018),S(.004,-.004,rrect(d-vec2(0.,.035),vec2(.018,.026),.006)));
   vec3 off=h*.045+vec3(.12)*S(.012,.0,length(d-vec2(-.010,.0)));vec3 on=mix(h*3.8,vec3(1.,.92,.80)*5.5,S(.030,.0,length(d-vec2(0.,-.025))));c=mix(c,mix(off,on,clamp(w*1.3,0.,1.)),S(.005,-.005,bu));bloom+=h*w*(.0042/(dot(d,d)+.006)+.03*exp(-dot(d,d)*5.));}}
 c+=bloom*.55;
 return c*1.9*S(0.,.6,T)*S(18.,17.5,T);}`,

/* nobody is at the keys */
roll:`
/* white keys along x, one unit apart; how far down each one is */
float hold(float k,float t){float b=floor(t*5.4),d=0.;for(int j=0;j<5;j++){float s=b-float(j),f=t*5.4-s;for(int m=0;m<3;m++){float fm=float(m);float r=h1(s*1.37+fm*41.);if(m==2&&mod(s,2.)>.5)continue;float n=m==0?floor(6.5*sin(s*.23)+r*6.-3.):m==1?floor(-9.+r*5.+3.*sin(s*.11)):floor(4.+r*7.);float len=m==1?3.6:1.5+2.*h1(s+fm*9.);if(n==k)d=max(d,S(0.,.35,f)*S(len+.45,len,f));}}return d;}
bool blk(float k){float m=mod(k,7.);return m!=2.&&m!=6.;}
vec2 map(vec3 p,float t){
 vec2 r=vec2(p.y+1.2,0.);float k=floor(p.x),q=fract(p.x)-.5;
 {float h=hold(k,t);vec3 z=vec3(q,p.y-.02*0.,p.z);float a=h*.085;z.y+=a*S(3.2,-3.,p.z);r=U(r,vec2(rbox(z-vec3(0.,-.30,-.6),vec3(.478,.30,2.9),.035),1.));
  /* neighbours, so an edge never tears */ float s=sign(q);z=vec3(q-s,p.y+hold(k+s,t)*.085*S(3.2,-3.,p.z),p.z);r=U(r,vec2(rbox(z-vec3(0.,-.30,-.6),vec3(.478,.30,2.9),.035),1.));}
 {float b=floor(p.x-.5),x=fract(p.x-.5)-.5;if(blk(b)){float h=hold(b+100.,t)+hold(b-3.,t)*.0;h=hold(b+4.,t*1.0+3.);vec3 z=vec3(x,p.y+h*.10,p.z);z.y+=.0;float w=.285-.05*S(.0,.42,p.y);r=U(r,vec2(rbox(z-vec3(0.,.18,.55),vec3(w,.24-.03*S(-.8,-1.3,p.z),1.80),.05)*.85,2.));}}
 r=U(r,vec2(rbox(p-vec3(0.,.02,-3.75),vec3(60.,.34,.20),.06),3.));
 r=U(r,vec2(max(rbox(p-vec3(0.,1.95,2.68),vec3(60.,2.4,.3),.04),-1.),3.));
 r=U(r,vec2(rbox(p-vec3(0.,.12,2.36),vec3(60.,.05,.035),.02),4.));
 return r;}
vec3 lamps(vec3 d,float r){vec3 c=vec3(.020,.012,.008)+vec3(.12,.060,.026)*S(-.2,1.,d.y);for(int i=0;i<5;i++){vec3 l=normalize(vec3(-3.4+float(i)*1.8,2.1+.3*sin(float(i)*2.),-2.0+.5*cos(float(i)*3.)));float a=acos(clamp(dot(d,l),-1.,1.));float s=.055+r;c+=vec3(1.,.60,.27)*exp(-a*a/(s*s))*7./(1.+r*r*90.);}return c;}
vec3 shot(vec2 p,float t){
 float T=mod(t,26.);vec3 ro=vec3(-5.2+T*.25,2.75+.02*sin(t*.6),-6.4),ta=vec3(-1.6+T*.17,.55,.4);
 vec3 cc=vec3(0.);
 /* a real aperture: two looks through it */
 for(int l=0;l<2;l++){float an=6.2832*(h1(uJ.x*91.+uJ.y*37.+float(l)*.5)+float(l)*.5),ra=.115*sqrt(h1(uJ.y*71.+float(l)));vec3 w=normalize(ta-ro),u=normalize(cross(vec3(0.,1.,0.),w)),q2=cross(w,u);float fd=6.9;vec3 F=ro+look(p,ro,ta,2.0,.06)*fd;vec3 o2=ro+(u*cos(an)+q2*sin(an))*ra,rd=normalize(F-o2);
 float s=2.;vec2 h=vec2(1.,0.);for(int i=0;i<64;i++){h=map(o2+rd*s,t);if(h.x<.0015*s)break;s+=h.x*.8;if(s>30.)break;}
 vec3 P=o2+rd*s;vec2 e=vec2(.004,-.004);vec3 n=normalize(e.xyy*map(P+e.xyy,t).x+e.yyx*map(P+e.yyx,t).x+e.yxy*map(P+e.yxy,t).x+e.xxx*map(P+e.xxx,t).x);
 vec3 L=normalize(vec3(-.35,.85,-.30));float d=max(dot(n,L),0.),sh=1.,k=.05;for(int i=0;i<16;i++){float D=map(P+n*.01+L*k,t).x;sh=min(sh,.5+.5*D/(.14*k));if(sh<0.)break;k+=clamp(D,.05,.5);}sh=S(0.,1.,sh);
 float ao=clamp(.35+2.2*map(P+n*.22,t).x/.5,0.,1.);vec3 r=reflect(rd,n);float fr=pow(1.-max(dot(n,-rd),0.),5.);
 vec3 A=vec3(.5),c;float f0=.04,rf=.10;
 if(h.y<.5){A=vec3(.01);}
 else if(h.y<1.5){A=vec3(.64,.575,.44)*(.90+.12*n2(vec2(floor(P.x)*7.+P.x*3.,P.z*1.4)));A*=1.-.25*S(.4,.75,fbm(vec2(P.x*1.3,P.z*.7)))*S(1.,-3.,P.z);if(n.z<-.6)A*=vec3(.95,.88,.74);rf=.07;}
 else if(h.y<2.5){A=vec3(.012,.010,.010);f0=.05;rf=.10;}
 else if(h.y<3.5){float w=fbm(vec2(P.x*.35,(P.y+P.z)*4.)),g=.5+.5*sin((P.y+P.z)*20.+w*13.);A=mix(vec3(.050,.016,.007),vec3(.17,.062,.022),g*w*1.5);f0=.05;rf=.02;
  if(P.z>2.3){ /* the roll, going by behind its window */
   vec2 q=vec2(P.x+.4,P.y-2.35);float bx=rrect(q,vec2(3.7,1.28),.06);if(bx<0.){vec3 pa=vec3(.70,.58,.37)*(.86+.12*fbm(q*3.));float ln=q.x*4.6,ro2=(q.y+t*.62)*3.4;float cn=floor(ln);float on=0.;{float s=floor(ro2/ .9+h1(cn)*7.),f=fract(ro2/.9+h1(cn)*7.);float a=h2(vec2(cn,s));if(a>.80)on=S(.0,.06,f)*S(.45+.5*h1(a*99.),.40+.5*h1(a*99.),f);}
     float hole=on*S(.36,.26,abs(fract(ln)-.5))*S(1.7,1.65,abs(q.x)/2.);A=mix(pa,vec3(.010,.006,.004),hole);A*=S(0.,.35,-bx)*.85+.15;A*=.7+.3*S(.0,.4,abs(q.y));f0=.03;rf=.03;if(abs(abs(q.y)-1.12)<.13){A=vec3(.42,.27,.10)*(.6+.9*S(.12,.0,abs(abs(q.y)-1.09)));}}
    else A*=1.-.6*S(.09,.0,bx);if(abs(bx-.05)<.035)A=vec3(.55,.36,.13),f0=.35;}}
 else{A=vec3(.24,.012,.014);rf=.6;}
 vec3 rl=lamps(r,rf);if(h.y<2.5||h.y>2.5&&h.y<3.5&&P.z<0.){vec2 z=map(P+n*.03+r*.35,t);rl*=S(-.02,.3,z.x);}
 c=A*(vec3(1.,.70,.40)*2.7*d*sh+vec3(.20,.125,.080)*ao)+rl*(f0+(1.-f0)*fr)*ao;
 cc+=c*.5;}
 /* smoke in the light */
 cc+=vec3(1.,.62,.32)*.030*S(.3,.8,fbm(p*1.2+vec2(t*.05,-t*.03)))*S(-1.,1.,p.y-p.x*.4);
 return cc*1.05*S(0.,.8,T)*S(26.,25.2,T);}`,

/* the view from the driver's seat, a long autumn ago */
leaves:`
const vec3 SL=normalize(vec3(-.50,.40,.70));
float bend(float z){return .00042*z*z*S(20.,160.,z)*1.2;}
vec3 sky(vec3 d){float s=max(dot(d,SL),0.);vec3 c=mix(vec3(.78,.62,.42),vec3(.13,.29,.52),S(-.02,.50,d.y));float w=fbm(vec2(d.x/(d.y+.25)*1.2,1.6/(d.y+.25)));c=mix(c,vec3(.98,.92,.82),S(.48,.85,w)*.55*S(0.,.12,d.y));return c+vec3(1.,.78,.45)*(pow(s,6.)*.35+pow(s,60.)*.5);}
vec3 shot(vec2 p,float t){
 float T=mod(t,30.),V=t*13.;vec2 jo=vec2(.004*sin(t*9.),.008*sin(t*12.6)*step(.4,fract(t*1.05)));vec3 ro=vec3(0.,2.55,0.),rd=look(p+jo,ro,ro+vec3(.015*sin(t*.3),-.045,1.),1.35,0.);vec3 c=sky(rd);
 float az=rd.x/rd.z,el=rd.y/rd.z;
 /* low hills and the works: four stacks, two of them still going */
 {float y=.030+.045*fbm(vec2(az*3.+2.,1.));c=mix(c,vec3(.46,.44,.44),S(.003,-.003,el-y)*.8);float a=az-.10;for(int i=0;i<4;i++){float x=-.27+float(i)*.115+.03*sin(float(i)*4.),h=.185+.05*sin(float(i)*2.3+1.);float w=.0125*(1.-.38*el/h);float s=S(.002,-.002,abs(a-x)-w)*S(h+.002,h-.002,el);vec3 b=mix(vec3(.38,.33,.30),vec3(.56,.47,.38),S(w,-w,a-x));if(fract((h-el)*24.)<.5&&h-el<.08)b=mix(b,vec3(.50,.17,.12),.7);c=mix(c,b,s*.88);
   if(i==0||i==2){vec2 q=vec2(a-x,el-h);float k=max(q.x*1.+.02,0.);float m=fbm(vec2(q.x*9.-t*.10,q.y*13.-q.x*7.)+float(i)*5.);float D=S(.030+.13*k,.0,abs(q.y-.02-.34*q.x-.05*(m-.5)))*S(-.012,.02,q.x)*S(.75,.05,q.x);c=mix(c,mix(vec3(.55,.52,.50),vec3(.96,.88,.77),m),D*S(.25,.65,m+.12)*.85);}}
  for(int i=0;i<7;i++){float x=-.46+float(i)*.105,h=.035+.05*h1(float(i)*3.3),w=.030+.02*h1(float(i));c=mix(c,vec3(.41,.375,.35),S(.002,-.002,max(abs(a-x)-w,el-h))*.85);}}
 float tr=1e4;
 if(rd.y<0.){float s=-ro.y/rd.y;vec3 P=ro+rd*s;P.x-=bend(s);float z=P.z+V;float x=abs(P.x);
  vec3 g=mix(vec3(.23,.19,.155),vec3(.34,.29,.24),n2(vec2(P.x*9.,z*9.)))*(.6+.7*n2(vec2(P.x*24.,z*24.)));float bl=exp(-s*.02);
  float sl=mix(.45,S(.36,.30,abs(fract(z*1.55)-.5)),exp(-s*.03))*S(1.32,1.26,x);g=mix(g,vec3(.17,.125,.095)*(.7+.6*n2(vec2(P.x*4.,z*30.))),sl*bl);g*=1.-.35*S(.22,.08,abs(x-.74));
  float ra=S(.050,.036,abs(x-.72));vec3 st=mix(vec3(.12,.075,.05),sky(reflect(rd,vec3(0.,1.,0.)))*.95+.08,S(.032,.020,abs(x-.72)));g=mix(g,st,ra);
  vec3 gr=mix(vec3(.25,.21,.08),vec3(.42,.33,.13),fbm(vec2(P.x*1.6,z*.9)))*(.7+.5*n2(vec2(P.x*14.,z*10.)));g=mix(g,gr,S(1.75,2.5,x+.5*n2(vec2(z*1.2,3.))));c=mix(g*1.12,vec3(.74,.68,.57),1.-exp(-s*.0034));tr=s;}
 /* maize, both sides, right up to the ballast: rows of it, drawn as the light finds them */
 for(int i=0;i<9;i++){float f=float(8-i),X=3.7+f*1.15;for(int k=0;k<2;k++){float sg=k==0?-1.:1.;float den=rd.x*sg;if(den<.02)continue;float s=X/den;float bz=rd.z*s;for(int m=0;m<2;m++){s=(X+sg*bend(bz))/den;bz=rd.z*s;}if(bz<1.||bz>240.)continue;vec3 P=ro+rd*s;float z=P.z+V,h=2.15+.5*n2(vec2(z*.7,f*3.+sg))+.35*n2(vec2(z*3.1,f));if(P.y>h+.5||P.y<0.)continue;
   float lod=exp(-s*.025),y=P.y;float st=n2(vec2(z*7.+.6*sin(y*3.+f),f*9.+sg)),lv=n2(vec2(z*5.+y*3.5*sin(z*1.7+f),y*4.-z*2.+f*5.)),tp=S(h,h-.55,y+.45*n2(vec2(z*13.,f+2.)));float a=tp*S(.22,.42,mix(.55,st*.5+lv*.62,lod)+.42*S(h*.75,0.,y));
   vec3 co=mix(vec3(.24,.115,.030),vec3(.86,.52,.15),S(.25,.8,lv*.6+.45*y/h))*(.62+.5*n2(vec2(z*17.,y*11.)));co*=.30+.85*S(.1,2.1,y);co+=vec3(1.,.70,.30)*.22*S(.55,.9,lv)*S(.9,2.2,y);co=mix(co,vec3(.80,.66,.46),1.-exp(-s*.0050));if(s<tr+30.)c=mix(c,co,a);}}
 /* poles and wire */
 for(int i=0;i<7;i++){float z=mod(-V,42.)+float(i)*42.+3.;vec3 q=vec3(-3.05+bend(z),0.,z);vec2 s=vec2(q.x-ro.x,-ro.y)/z,w=vec2(az,el);float k=1./z;float d=max(abs(az-s.x)-.085*k,max(el-(6.6-ro.y)*k,-ro.y*k-el));d=min(d,max(abs(el-(6.0-ro.y)*k)-.055*k,abs(az-s.x-.8*k)-1.15*k));c=mix(c,mix(vec3(.12,.095,.075),vec3(.70,.64,.54),1.-exp(-z*.006)),S(.0025,-.001,d)*step(z,280.));}
 /* the cab: a dirty windscreen and what frames it */
 float dt=fbm(p*vec2(3.,2.2)+7.);c=mix(c,vec3(.92,.76,.52),.03+.08*S(.45,.8,dt)+.16*S(.6,.9,n2(p*vec2(24.,20.)))*S(.5,.75,dt));vec2 wq=p-vec2(-.25,-1.5);float wr=length(wq);c=mix(c,c*1.06,S(1.62,1.58,wr));
 float fr=rrect(p-vec2(0.,.10),vec2(1.30,.92),.16);vec3 cb=mix(vec3(.030,.040,.036),vec3(.115,.135,.115),S(.10,.0,fr)*S(-1.2,.9,p.y));cb*=.8+.4*n2(p*40.);
 {float a=-1.36+.012*sin(t*9.);vec2 o=vec2(.62,-.80);vec2 e=o+vec2(sin(a),cos(a))*.82;float d=seg(p,o,e,.007);d=min(d,seg(p,e-vec2(sin(a),cos(a))*.34+vec2(.012,0.),e+vec2(sin(a),cos(a))*.14+vec2(.012,0.),.010));c=mix(c,vec3(.018),S(.006,-.003,d));}
 c=mix(c,cb,S(-.008,.010,fr));c=mix(c,vec3(.02),S(.012,.0,abs(fr-.004)));
 {vec2 q=p-vec2(0.,-1.02);float d=rrect(q,vec2(1.4,.155),.03);vec3 k=vec3(.055,.068,.058)*(.7+.5*S(-.1,.15,q.y));for(int i=0;i<4;i++){vec2 z=q-vec2(-.72+float(i)*.30,.055);float l=length(z);k=mix(k,vec3(.42,.38,.27),S(.075,.070,l)*.75);k=mix(k,vec3(.02),S(.012,.0,abs(l-.075)));float a=2.2-float(i)*.6+.05*sin(t*9.+float(i));k=mix(k,vec3(.5,.05,.02),S(.006,.002,seg(z,vec2(0.),.058*vec2(cos(a),sin(a)),.0)));}c=mix(c,k,S(.006,-.004,d));}
 return c*.86*S(0.,.9,T)*S(30.,29.,T);}`,
/* the wrong way up, forty floors above the street */
dots:`
const float G=26.;
vec3 city(vec3 ro,vec3 rd,float t,out float s){
 /* one block after another, straight down the avenue */
 vec2 c=floor(ro.xz/G),st=sign(rd.xz),iv=1./(abs(rd.xz)+1e-5),tm=((st*.5+.5)*G-(ro.xz-c*G)*st)*iv;tm=vec2(rd.x>0.?((c.x+1.)*G-ro.x)/rd.x:(c.x*G-ro.x)/min(rd.x,-1e-5),rd.z>0.?((c.y+1.)*G-ro.z)/rd.z:(c.y*G-ro.z)/min(rd.z,-1e-5));vec2 td=G*iv;float tn=0.;s=1e4;vec3 col=vec3(0.);float gd=rd.y<0.?-ro.y/rd.y:1e4;
 for(int i=0;i<46;i++){vec2 id=c;float h=h2(id+3.3);float H=40.+130.*h*h+60.*h1(h*91.);vec2 ce=(id+.5)*G;bool av=mod(id.x,4.)==0.;
  if(!av){vec3 B=vec3(9.6,H*.5,9.6+(h>.5?2.:0.)),o=ro-vec3(ce.x,H*.5,ce.y);vec3 m=1./rd,n=m*o,k=abs(m)*B,t1=-n-k,t2=-n+k;float a=max(max(t1.x,t1.y),t1.z),b=min(min(t2.x,t2.y),t2.z);
   if(a<b&&a>0.&&a<gd){s=a;vec3 P=ro+rd*a,N=-sign(rd)*step(t1.yzx,t1.xyz)*step(t1.zxy,t1.xyz);
    if(abs(N.y)>.5){col=vec3(.012,.012,.026)+vec3(1.,.12,.10)*S(.8,.0,length(P.xz-ce))*step(.5,fract(t*.8+h));return col;}
    float u=abs(N.x)>.5?P.z-ce.y:P.x-ce.x;vec2 w=vec2(u/1.6,P.y/3.3),wi=floor(w),wf=fract(w)-.5;float r=h3(vec3(wi,h*50.+N.x*3.+N.z));float win=S(.40,.34,abs(wf.x))*S(.34,.26,abs(wf.y));float on=step(.50+.22*sin(h*40.),r);
    vec3 lc=mix(vec3(1.,.58,.22),mix(vec3(.45,.72,1.),vec3(1.,.30,.62),step(.93,r)),step(.78,h1(r*77.)));vec3 bs=mix(vec3(.030,.020,.070),vec3(.075,.018,.075),h);bs+=vec3(.95,.12,.42)*.16*exp(-P.y*.030)+vec3(.05,.28,.62)*.05;col=mix(bs,lc*on*(.35+1.5*h1(r*31.)),win*mix(1.,.42,S(60.,300.,a)));
    /* signs */
    vec2 q=vec2(u,mod(P.y,46.)-20.);float sg=step(.55,h1(h*17.+floor(P.y/46.)));vec3 sc=h>.66?vec3(1.,.08,.35):h>.33?vec3(.05,.75,1.):vec3(1.,.75,.05);float bx=rrect(q,vec2(3.2,8.),.5);col=mix(col,sc*(1.6+1.2*step(.5,fract(q.y*.45))*step(abs(q.x),2.2)),sg*S(.1,-.1,bx));col+=sc*sg*exp(-max(bx,0.)*.35)*.35;
    break;}}
  if(tm.x<tm.y){tn=tm.x;tm.x+=td.x;c.x+=st.x;}else{tn=tm.y;tm.y+=td.y;c.y+=st.y;}if(tn>gd||tn>900.)break;}
 if(s>9e3&&gd<9e3){s=gd;vec3 P=ro+rd*gd;vec2 q=P.xz;float ax=mod(q.x+G*.0,G*4.)-G*.5;col=vec3(.020,.016,.034);col+=vec3(.9,.25,.42)*.10*n2(q*.09);
  /* traffic: white coming, red going */
  if(abs(ax)<11.){for(int l=0;l<4;l++){float f=float(l),x=-7.5+5.*f,dr=l<2?1.:-1.;float z=q.y+dr*t*(16.+3.*f),k=floor(z/15.),v0=(fract(z/15.)-.5)*15.;float ok=step(.32,h2(vec2(k,f)));vec2 d=vec2(abs(ax-x)-.9,v0);float g=1./(1.+dot(d,d)*3.);col+=(l<2?vec3(1.,.90,.70):vec3(1.,.05,.03))*g*ok*2.4;col+=(l<2?vec3(1.,.90,.70):vec3(1.,.05,.03))*.10*exp(-abs(ax-x)*.7)*S(6.,.0,abs(v0));}col+=vec3(.6)*S(.2,.1,abs(ax))*step(.5,fract(q.y*.1))*.35;}
  float li=exp(-length(vec2(abs(ax)-12.5,(fract(q.y/18.)-.5)*18.))*.35);col+=vec3(1.,.62,.28)*li*.9;}
 return col;}
/* arms and legs wide, head first */
float faller(vec2 p,float t){float w=.05*sin(t*2.3),v0=.04*sin(t*3.1+1.);vec2 n=vec2(.02,-.30),hp=vec2(-.02,.16);float d=limb(p,n+vec2(0.,.06),hp,.105,.070);d=smin(d,length((p-vec2(.04,-.47))*vec2(1.,.86))-.092,.04);
 vec2 e=n+vec2(.24,.04+w),h=e+vec2(.17,-.17-w);d=smin(d,limb(p,n+vec2(.09,.05),e,.050,.036),.04);d=min(d,limb(p,e,h,.036,.026));d=min(d,length(p-h-vec2(.01,-.02))-.036);
 e=n+vec2(-.26,.03-w);h=e+vec2(-.15,.19+w);d=smin(d,limb(p,n+vec2(-.09,.05),e,.050,.036),.04);d=min(d,limb(p,e,h,.036,.026));d=min(d,length(p-h-vec2(-.01,.02))-.036);
 vec2 k=hp+vec2(.21,.17+v0),f=k+vec2(-.05,.27);d=smin(d,limb(p,hp+vec2(.03,.0),k,.066,.046),.04);d=min(d,limb(p,k,f,.046,.028));d=min(d,limb(p,f,f+vec2(.03,.09),.034,.022));
 k=hp+vec2(-.12,.25-v0);f=k+vec2(-.12,.23);d=smin(d,limb(p,hp-vec2(.03,.0),k,.066,.046),.04);d=min(d,limb(p,k,f,.046,.028));d=min(d,limb(p,f,f+vec2(-.05,.08),.034,.022));return d;}
vec3 shot(vec2 p,float t){
 float T=mod(t,22.),k=T/22.;vec3 ro=vec3(G*.5+3.*sin(t*.31),205.-150.*k-8.*sin(t*.5),t*9.);vec3 ta=ro+vec3(.10*sin(t*.23),-.52-.20*sin(k*3.1),1.);float s;vec2 q=p*(1.-.03*dot(p,p));vec3 rd=look(q,ro,ta,.98,PI+.16*sin(t*.27));vec3 c=city(ro,rd,t,s);
 vec3 fog=mix(vec3(.42,.055,.30),vec3(.045,.085,.33),S(-.7,.35,rd.y));c=mix(c,fog,1.-exp(-s*.0024));if(s>9e3)c=mix(vec3(.38,.05,.28),vec3(.018,.020,.10),S(-.05,.45,rd.y));
 /* printed, not filmed: the shadows are made of dots, and the plates don't quite meet */
 float L=dot(c,vec3(.3,.55,.15));vec2 g=rot(.55)*p*26.;float dt=length(fract(g)-.5);float tone=S(.55,.02,L);c+=vec3(.55,.05,.42)*.16*S(.03,-.03,dt-.44*sqrt(clamp(L*3.4,0.,.9)))*tone;
 vec2 b=(p-vec2(-.10+.05*sin(t*.7),.06+.04*sin(t*.9)))/.98;b=rot(.35*sin(t*.33)+.25)*b;b.y=b.y;float d=faller(b,t);
 float dc=faller(b+vec2(.020,.0),t),dm=faller(b-vec2(.020,.0),t);c+=vec3(.0,.75,1.)*S(.006,-.004,dc)*.9*S(-.004,.006,d);c+=vec3(1.,.04,.40)*S(.006,-.004,dm)*.9*S(-.004,.006,d);
 float e=S(.006,-.006,d);vec3 su=vec3(.010,.009,.018);float r1=S(-.040,-.004,d);su+=vec3(1.,.09,.32)*r1*S(-.15,.3,b.x+b.y*.4)*1.3+vec3(.06,.55,1.)*r1*S(-.05,-.35,b.x+b.y*.2)*1.2;
 su+=vec3(.95,.93,.90)*S(.012,.0,abs(b.y-.04*sin(b.x*9.)-.165)-.010)*S(.0,-.03,d)*.35;{vec2 z=b-vec2(.04,-.47);su+=vec3(1.,.10,.32)*S(.010,.0,abs(length(z*vec2(1.,.86))-.062))*S(.05,-.05,z.y)*.5;}
 c=mix(c,su,e);
 /* air going past */
 {float a=atan(p.y,p.x),r=length(p),n=floor(a*26.);float h=h1(n+floor(t*14.)*7.);c+=vec3(.8,.85,1.)*step(.90,h)*S(.55,1.5,r)*S(.12,.0,abs(fract(a*26.)-.5))*.55;}
 return c*1.25*S(0.,.5,T)*S(22.,21.4,T);}`,

/* four in the morning, a glass, an ashtray, no plans */
blocks:`
const vec3 L=normalize(vec3(-.80,.52,.34));
/* the lamp in the street comes through the blinds */
float slats(vec3 P){vec3 q=P+L*((3.2+P.x)/.80);float y=q.y*3.1;return S(.20,.34,abs(fract(y)-.5))*S(-1.1,-.9,q.z-.6)*S(3.0,2.8,q.z-.6)*step(.0,q.y)*S(4.,3.8,q.y);}
vec3 room(vec3 d,float t){vec3 c=vec3(.0035,.005,.010);float a=atan(d.x,d.z);vec2 u=vec2(a,d.y);
 /* the window behind: signs across the street, out of focus */
 for(int i=0;i<16;i++){float f=float(i);vec2 o=vec2(-1.25+2.6*h1(f*3.1),-.14+.75*h1(f*7.7));float r=.045+.055*h1(f*1.9);float l=length(u-o)-r;float bl=S(.012,-.008,l)*(.55+.45*S(-.03,.0,l));vec3 h=h1(f*5.)<.36?vec3(1.,.12,.20):h1(f*5.)<.62?vec3(.10,.42,1.):h1(f*5.)<.85?vec3(1.,.55,.16):vec3(.15,.9,.6);float fl=i==4?step(.3,h1(floor(t*8.))):1.;c+=h*bl*(.10+.34*h1(f*9.))*fl;}
 float sl=S(.22,.34,abs(fract(u.y*13.)-.5));c*=mix(.16,1.,sl)*S(-.30,-.20,u.y);return c;}
vec2 map(vec3 p){vec2 r=vec2(p.y,1.);
 vec3 a=p-vec3(1.25,0.,-.10);float R=length(a.xz);float at=max(R-.62+.05*(a.y-.12),abs(a.y-.12)-.12);at=max(at,-max(R-.52,.05-a.y));float ang=mod(atan(a.z,a.x)+.52,2.0944)-1.0472;vec2 n=R*vec2(cos(ang),sin(ang));at=max(at,-(length(vec2(n.y,a.y-.25))-.055)+step(n.x,.3)*2.);r=U(r,vec2(at-.012,2.));
 vec3 q=p-vec3(1.10,0.,-.10);r=U(r,vec2(cap(q,vec3(-.62,.268,-.06),vec3(.10,.15,.04),.036),3.));
 vec3 b=p-vec3(-1.62,0.,1.05);float br=length(b.xz);float bt=max(br-.36,b.y-1.45);bt=smin(bt,max(br-.115,b.y-2.35),.30);bt=max(bt,-b.y);r=U(r,vec2(bt*.8,4.));
 return r;}
vec3 surf(vec3 ro,vec3 rd,float t,int n,out float s,out float id){
 s=.5;vec2 h=vec2(1.,0.);for(int i=0;i<n;i++){h=map(ro+rd*s);if(h.x<.0012*s)break;s+=h.x*.85;if(s>14.)break;}id=h.y;if(s>14.||s*rd.z+ro.z>5.){id=0.;s=20.;return room(rd,t);}
 vec3 P=ro+rd*s;vec2 e=vec2(.003,-.003);vec3 N=normalize(e.xyy*map(P+e.xyy).x+e.yyx*map(P+e.yyx).x+e.yxy*map(P+e.yxy).x+e.xxx*map(P+e.xxx).x);
 float sh=1.,k=.03;for(int i=0;i<18;i++){float D=map(P+N*.005+L*k).x;sh=min(sh,.5+.5*D/(.05*k));if(sh<0.)break;k+=clamp(D,.03,.3);}sh=S(0.,1.,sh);
 /* the glass keeps some of the light and throws the rest about */
 vec2 gc=P.xz-vec2(-.25,.0);vec2 lx=normalize(L.xz);float al=-dot(gc,lx),ac=abs(dot(gc,vec2(lx.y,-lx.x)));float gs=S(.50,.42,ac)*S(.1,.3,al)*S(2.2,1.7,al);
 float li=slats(P)*sh;vec3 A=vec3(.05);float rf=.3;
 if(id<1.5){float w=fbm(vec2(P.x*.8,P.z*7.));A=mix(vec3(.055,.022,.012),vec3(.15,.066,.032),w);A*=1.-.35*S(.02,.0,abs(length(P.xz-vec2(.45,-.95))-.36))*.6;}
 else if(id<2.5)A=vec3(.16,.20,.19);else if(id<3.5){float u=dot(P-vec3(.48,.268,-.16),normalize(vec3(.72,-.118,.10)));A=u>.50?vec3(.55,.30,.12):vec3(.72,.70,.64);if(u<.10)A=vec3(.10,.095,.09)*(.6+.8*n2(P.xy*60.));}else A=vec3(.020,.035,.018);
 vec3 lc=vec3(1.,.70,.38)*3.4;if(id<1.5){lc=mix(lc,lc*vec3(1.,.42,.10)*.8,gs*S(.9,.2,al));li*=mix(1.,.55,gs);li+=gs*.55*S(.08,.0,abs(ac-.13-.10*al))*S(1.8,.5,al);}
 vec3 c=A*(lc*max(dot(N,L),0.)*li+vec3(.035,.055,.10)+vec3(.30,.05,.09)*.18*max(N.x,0.));
 if(id>2.5&&id<3.5){float u=dot(P-vec3(.48,.268,-.16),normalize(vec3(.72,-.118,.10)));c+=vec3(1.,.20,.03)*S(.10,.03,abs(u-.05))*(1.5+.9*sin(t*1.7))*S(.1,.6,n2(P.xy*70.+t*.4));}
 if(id>3.5&&P.y>.35&&P.y<1.15&&N.z<-.2)c=mix(c,vec3(.46,.40,.28)*(max(dot(N,L),0.)*li*2.6+.05),.9*S(.36,.30,abs(P.x+1.62)));
 vec3 r=reflect(rd,N);float fr=.045+.955*pow(1.-max(dot(N,-rd),0.),5.);
 if(id>1.5){c+=room(r,t)*fr*1.6+lc*pow(max(dot(r,L),0.),60.)*li*1.2;}return c+0.*rf;}
vec3 world(vec3 ro,vec3 rd,float t,out float s){float id;vec3 c=surf(ro,rd,t,60,s,id);if(id>.5&&id<1.5){vec3 P=ro+rd*s;vec3 N=normalize(vec3((n2(P.xz*vec2(3.,30.))-.5)*.030,1.,(n2(P.xz*vec2(3.,30.)+5.)-.5)*.022)),r=reflect(rd,N);float s2,i2;float fr=.05+.95*pow(1.-max(dot(N,-rd),0.),5.);c+=surf(P+vec3(0.,.004,0.),r,t,30,s2,i2)*fr*.95;}return c;}
float tumbler(vec3 p){p-=vec3(-.25,0.,0.);return max(length(p.xz)-.42-.05*p.y,abs(p.y-.48)-.48)-.012;}
vec3 shot(vec2 p,float t){
 float T=mod(t,30.);vec3 ro=vec3(-.55+.020*T,1.42-.006*T,-3.9+.018*T),ta=vec3(.22,.52,0.);vec3 rd=look(p,ro,ta,1.95,0.);float s;vec3 c=world(ro,rd,t,s);
 float g=1.5;bool hit=false;for(int i=0;i<40;i++){float d=tumbler(ro+rd*g);if(d<.0012){hit=true;break;}g+=d;if(g>8.)break;}
 if(hit&&g<s){vec3 P=ro+rd*g;vec2 e=vec2(.002,-.002);vec3 N=normalize(e.xyy*tumbler(P+e.xyy)+e.yyx*tumbler(P+e.yyx)+e.yxy*tumbler(P+e.yxy)+e.xxx*tumbler(P+e.xxx));
  /* cut facets */ vec3 q=P-vec3(-.25,0.,0.);float a=atan(q.z,q.x);if(q.y<.46&&abs(N.y)<.5){float f=fract(a*2.865)-.5;N=normalize(N+vec3(-N.z,0.,N.x)*f*.75);}
  vec3 rr=refract(rd,N,1./1.36);float s2;vec3 in0=P+rr*.05;
  /* out the far side */ float k=.1;for(int i=0;i<24;i++){float d=-tumbler(P+rr*k);if(d<.002)break;k+=max(d,.01);}vec3 Q=P+rr*k;vec3 M=-normalize(vec3(Q.x+.25,0.,Q.z));vec3 r2=refract(rr,M,1.30);if(dot(r2,r2)<.01)r2=reflect(rr,M);vec3 b=world(Q+r2*.02,r2,t,s2);
  float lq=.44+.012*sin(q.x*7.+t*1.1);float dp=q.y<lq?k:S(.35,.0,q.y-lq)*0.;vec3 am=exp(-vec3(.45,1.55,4.6)*dp*1.7);c=b*am;
  if(q.y<lq){float li=slats(P+rr*k*.5);c+=vec3(1.,.36,.05)*(.05+.55*li)*(1.-am.b)*.55;}
  /* ice */ for(int i=0;i<2;i++){vec3 z=P+rr*.35-vec3(-.25+(i==0?-.12:.13),lq-.02+.012*sin(t*.9+float(i)*2.),-.02+.10*float(i));z.xy=rot(.5+float(i)*.9+.03*sin(t*.5))*z.xy;float d=rrect(z.xy,vec2(.135),.03);c=mix(c,c*1.5+vec3(.10,.085,.07),S(.01,-.01,d)*.6);c+=vec3(.9,.8,.65)*S(.014,.0,abs(d))*.16;}
  if(abs(q.y-lq)<.010)c+=vec3(1.,.6,.25)*.35;
  float fr=.045+.955*pow(1.-abs(dot(N,rd)),5.);vec3 r=reflect(rd,N);c+=room(r,t)*fr*2.4;float vb=S(.12,.0,abs(dot(normalize(vec3(r.x,0.,r.z)),normalize(vec3(-.93,0.,.10)))-1.)*2.);c+=vec3(1.,.72,.42)*vb*S(.20,.34,abs(fract(q.y*7.)-.5))*.65*S(.96,.90,q.y);c+=vec3(1.,.85,.62)*S(.022,.0,abs(q.y-.965))*.30;}
 /* what is left of the cigarette goes up in a line, then forgets how */
 {vec3 tip=vec3(.48,.29,-.16),w=normalize(ta-ro),u=normalize(cross(vec3(0.,1.,0.),w)),v0=cross(w,u);vec3 d=tip-ro;float z=dot(d,w);vec2 o=vec2(dot(d,u),dot(d,v0))/z*1.95;vec2 q=p-o;float y=max(q.y,0.);
  float sw=.06*y*sin(y*5.-t*1.3)+.22*y*y*(fbm(vec2(y*1.7-t*.42,3.))-.5)*2.4+.05*y*sin(y*13.-t*2.6);float wd=.007+.17*y*y;float x=q.x-sw;float a=0.;
  for(int i=0;i<4;i++){float f=float(i)-1.5;float xx=x-f*wd*.55*(fbm(vec2(y*2.6-t*.55,f*5.))*2.2-.2);a+=exp(-pow(xx/(.0055+.020*y+.012*y*fbm(vec2(y*5.-t,f))),2.))*.42;}
  float m=fbm(vec2(q.x*4.+sw*3.,y*2.4-t*.5));a=a*S(0.,.03,q.y)*S(1.8,.4,y)+S(wd*1.6,.0,abs(x))*S(.25,1.2,y)*m*.28;vec3 P=ro+rd*(z/dot(rd,w));float li=slats(P);c+=vec3(.62,.72,.92)*a*(.11+.05*sin(y*3.))+vec3(1.,.72,.42)*a*li*.62;}
 /* and hangs in the room */
 {float hz=0.;for(int i=0;i<8;i++){float k=1.4+float(i)*.62+.62*h2(gl_FragCoord.xy+float(i));hz+=slats(ro+rd*k);}c+=vec3(1.,.66,.36)*hz*.0065*(.6+.8*fbm(p*1.7+vec2(t*.05,-t*.03)));}
 return c*1.35*S(0.,1.,T)*S(30.,29.,T);}`,

/* the cicadas have not stopped. behind the pylons, the city is coming up out of the ground */
hex:`
const float G=9.;const vec3 SL=normalize(vec3(.16,.085,1.));
float TT;
vec3 sky(vec3 d){float s=max(dot(d,SL),0.);vec3 c=mix(vec3(1.12,.36,.085),vec3(.36,.075,.12),S(.0,.34,d.y));c=mix(c,vec3(.075,.040,.13),S(.26,.75,d.y));
 vec2 u=vec2(d.x/(d.y+.16),1./(d.y+.16));float w=fbm(u*vec2(.8,.62)+vec2(TT*.01,0.)),b=fbm(u*vec2(1.6,1.3)+w*2.2);float m=S(.45,.70,b)*S(.0,.10,d.y);float ed=S(.70,.48,b)*m;c=mix(c,vec3(.17,.042,.062),m*.80);c+=vec3(1.,.34,.10)*ed*.85*(.35+pow(s,3.));
 c+=vec3(1.,.52,.18)*(pow(s,260.)*1.2+pow(s,24.)*.55)+vec3(1.,.70,.34)*S(.99930,.99955,s)*9.;return c;}
float hgt(vec2 id,out float tower,out float rise){float h=h2(id*1.7+.3);tower=step(.86,h2(id+7.1))*step(3.5,id.y)*step(id.y,26.);float z=h2(id+2.2);rise=S(0.,1.,(TT-2.5-z*8.)/(5.5+4.*h));return mix(1.2+3.2*h*h,mix(.4,17.+25.*h,rise),tower);}
vec3 shot(vec2 p,float t){float T=mod(t,30.);TT=T;
 vec3 ro=vec3(1.5+.05*T,19.5+.012*T,-34.),ta=ro+vec3(.115,-.055,1.);vec3 rd=look(p,ro,ta,2.15,0.);vec3 c=sky(rd);float s=1e4;
 float t0=max((0.-ro.z)/rd.z,0.);vec3 o=ro+rd*t0;vec2 cc=floor(o.xz/G),st=sign(rd.xz),iv=1./(abs(rd.xz)+1e-5),td=G*iv,tm=vec2(st.x>0.?((cc.x+1.)*G-o.x):(o.x-cc.x*G),st.y>0.?((cc.y+1.)*G-o.z):(o.z-cc.y*G))*iv;float gd=rd.y<0.?-o.y/rd.y:1e4,tn=0.;vec3 q0=c;
 for(int i=0;i<56;i++){float tw,ri;float H=hgt(cc,tw,ri);vec2 ce=(cc+.5)*G;float w=mix(3.9,2.7+.9*h2(cc+5.),tw);vec3 B=vec3(w,H*.5,mix(3.8,2.8,tw)),oo=o-vec3(ce.x,H*.5,ce.y),m=1./rd,n=m*oo,k=abs(m)*B,t1=-n-k,t2=-n+k;float a=max(max(t1.x,t1.y),t1.z),b=min(min(t2.x,t2.y),t2.z);
  if(a<b&&a>0.&&a<gd){s=a;vec3 P=o+rd*a,N=-sign(rd)*step(t1.yzx,t1.xyz)*step(t1.zxy,t1.xyz);float r=h2(cc+1.7);vec3 A=mix(vec3(.10,.085,.095),vec3(.21,.17,.165),r);
   vec3 L=vec3(1.,.42,.14);c=A*(vec3(.20,.13,.22)*(.6+.4*N.y)+L*2.6*max(dot(N,SL),0.)+L*.10*max(-N.z,0.));
   if(abs(N.y)<.5){float u=N.x!=0.?P.z-ce.y:P.x-ce.x;vec2 wv=vec2(u*1.5,P.y*(tw>.5?1.15:1.3)-(tw>.5?(1.-ri)*37.:0.)),wi=floor(wv),wf=fract(wv);float on=step(.74,h3(vec3(wi,r*40.)));float win=S(.12,.2,wf.x)*S(.88,.8,wf.x)*S(.2,.3,wf.y)*S(.86,.78,wf.y);c=mix(c,vec3(.030,.022,.040)+vec3(1.,.55,.20)*on*.55,win*S(260.,60.,a));if(tw>.5){float ed=S(.35,.0,B.x-abs(P.x-ce.x));c+=L*ed*.55*S(-.2,.6,sin(P.y*.4+r*9.)*.2+.5);}}
   else{c+=L*.10;if(tw>.5){vec2 z=abs(P.xz-ce);c+=vec3(1.,.04,.02)*S(.5,.0,length(z-vec2(2.1)))*step(.45,fract(T*.9+r))*2.;}}
   /* what comes off a thing that size when it moves */
   if(tw>.5&&ri>.0&&ri<.995)c=mix(c,vec3(.70,.28,.12),S(6.,0.,P.y)*.7*fbm(vec2(P.x*.5,P.y*.4-T*1.4)));
   break;}
  if(tm.x<tm.y){tn=tm.x;tm.x+=td.x;cc.x+=st.x;}else{tn=tm.y;tm.y+=td.y;cc.y+=st.y;}if(tn>gd||tn>620.)break;}
 if(s>9e3&&gd<620.){s=gd;vec3 P=o+rd*gd;c=vec3(.055,.035,.045)*(.7+.6*n2(P.xz*.8))+vec3(1.,.42,.14)*.05;}
 if(s<9e3){vec3 f=mix(vec3(.80,.24,.085),vec3(.98,.40,.13),pow(max(dot(rd,SL),0.),8.));c=mix(c,f,1.-exp(-pow((s+t0)*.0040,1.6)));}
 /* light between the towers */
 c+=vec3(1.,.42,.13)*.10*pow(max(dot(rd,SL),0.),10.)*(.6+.8*fbm(vec2(atan(rd.x-SL.x,rd.y-SL.y)*5.,1.)));
 /* the hill we are standing on: pylon, wires, long grass */
 {float hy=-.60+.10*sin(p.x*1.4+.4)+.035*fbm(vec2(p.x*5.,1.))+.05*n2(vec2(p.x*52.,2.))*n2(vec2(p.x*9.+T*.5,5.));vec3 ink=vec3(.016,.007,.011);
  for(int j=0;j<2;j++){float sc=j==0?1.:.46;vec2 q=(p-(j==0?vec2(-.82,-.62):vec2(.02,-.50)))/sc;float h=q.y/1.5,w=mix(.17,.030,S(0.,.62,h));w=mix(w,.022,S(.62,1.,h));float d=abs(abs(q.x)-w)-.0075;float n=q.y*mix(7.5,13.,h),k=fract(n),x0=mix(-w,w,k),x1=-x0;d=min(d,min(abs(q.x-x0),abs(q.x-x1))-.0045);d=min(d,max(abs(k-.0)-.05,abs(q.x)-w)*.1);d=max(d,q.y-1.5);
   for(int a=0;a<3;a++){float y=.98+float(a)*.20,L0=.40-.06*float(a);float z=max(abs(abs(q.y-y-.030*(1.-abs(q.x)/L0))-.022*(1.-abs(q.x)/L0))-.0055,abs(q.x)-L0);d=min(d,z);d=min(d,max(abs(abs(q.x)-L0+.01)-.005,abs(q.y-y+.045)-.045));}
   c=mix(c,ink,S(.007,-.003,d*sc));}
  for(int a=0;a<3;a++)for(int b=0;b<2;b++){float y0=.98+float(a)*.20-.09,L0=(.39-.06*float(a))*(b==0?-1.:1.);vec2 A=vec2(-.82,-.62)+vec2(L0,y0),B=vec2(.02,-.50)+vec2(L0,y0)*.46;float u=(p.x-A.x)/(B.x-A.x);if(u>0.&&u<1.){float y=mix(A.y,B.y,u)-.34*u*(1.-u)*(1.-.45*u);c=mix(c,ink,S(.0065,.001,abs(p.y-y))*.92);}else if(u<0.){float y=A.y+(p.x-A.x)*-.55+pow(p.x-A.x,2.)*.8;c=mix(c,ink,S(.0065,.001,abs(p.y-y))*.92);}else{float z=p.x-B.x;float y=B.y-.26*z+.17*z*z;c=mix(c,ink,S(.005,.001,abs(p.y-y))*.8);}}
  c=mix(c,ink,S(.006,-.006,p.y-hy));}
 return c*.95*S(0.,.9,T)*S(30.,29.,T);}`,

/* rain on a canal; the signs talk to the water */
code:`
const float W=5.2;float TT;
float hsh(float a,float b){return h2(vec2(a,b)+.37);}
/* the houses: a wall each side, pushed about storey by storey */
float face(vec3 p,float sd){float x=p.x*sd,set=.45*step(.5,fract(p.z/14.));float d=(W+.5-x);d=min(d,max(W-x,abs(mod(p.z,14.)-3.5)-3.5));
 if(d>1.6)return d-.9;
 vec3 q=vec3(x-W+(mod(p.z,14.)<7.?0.:-.5),mod(p.y-2.3,3.)-1.5,mod(p.z,3.5)-1.75);float r=hsh(floor((p.y-2.3)/3.)*3.+sd,floor(p.z/3.5));
 if(p.y>2.3){float b=max(box(q-vec3(-.38,-1.02,0.),vec3(.42,.48,1.45)),-box(q-vec3(-.38,-.80,0.),vec3(.36,.48,1.38)));b=max(b,-(box(vec3(q.x+.80,q.y+1.02,mod(q.z,.22)-.11),vec3(.10,.40,.075))));if(r<.38)b=1e3;float ac=rbox(q-vec3(-.22,.35,1.15),vec3(.24,.22,.32),.02);if(r>.7||r<.2)b=min(b,ac);b=min(b,box(q-vec3(-.55,1.25,0.),vec3(.60,.025,1.6)));d=min(d,b);}
 d=min(d,length(vec2(q.x+.10,mod(p.z,7.)-.5))-.06);return d;}
/* one sign to a cell, hung out over the water */
vec4 sgn(vec3 p,out vec2 uv,out float k){float sd=p.x<0.?-1.:1.;float cz=floor(p.z/5.);k=hsh(cz*1.3+sd*7.,2.);float y=3.6+4.6*hsh(cz,sd+5.),L=1.05+.7*hsh(cz,sd+1.),H=k>.5?1.5:.55;if(k<=.5)L*=1.35;vec3 c=vec3(sd*(W-.15-L),y,(cz+.5)*5.);vec3 q=p-c;uv=vec2(q.x/L,q.y/H);return vec4(box(q,vec3(L,H,.10)),L,H,cz);}
vec3 tint(float k){float h=fract(k*7.31);return h<.30?vec3(1.,.10,.13):h<.52?vec3(.08,.95,.62):h<.70?vec3(1.,.62,.12):h<.86?vec3(.16,.50,1.):vec3(1.,.22,.72);}
float map(vec3 p,out float id){id=1.;float d=min(face(p,1.),face(p,-1.));vec2 u;float k;vec4 s=sgn(p,u,k);if(s.x<d){d=s.x;id=2.;}
 float bz=mod(p.z+9.,46.)-23.;float br=max(abs(bz)-1.1,max(p.y-5.3-.03*p.x*0.,4.5-p.y+.07*p.x*p.x*.35));if(br<d){d=br;id=3.;}return d;}
float boat(vec3 p,float bz){vec3 q=p-vec3(1.15,.04*sin(TT*1.3),bz);float w=.62*sqrt(max(1.-pow(abs(q.z)/2.7,2.4),0.));float bx=box(q-vec3(0.,.6,-.2),vec3(.9,1.4,3.4));if(bx>.6)return bx;float d=max(max(max(abs(q.x)-w,abs(q.z)-2.7),q.y-.36-.055*q.z*q.z),-q.y-.3)*.7;float r=max(abs(length(vec2(q.x,q.y-.35))-.56)-.03,max(abs(q.z+.1)-.95,-q.y+.3));d=min(d,r);d=min(d,cap(q,vec3(.1,.4,-1.9),vec3(.05,1.25,-1.8),.15));d=min(d,length(q-vec3(.06,1.50,-1.78))-.13);d=min(d,max(length(q.xz-vec2(.06,-1.78))-.34+(q.y-1.53)*1.6,1.53-q.y));d=min(d,cap(q,vec3(.3,1.0,-1.9),vec3(-.65,-.2,-3.1),.022));return d;}
vec3 shade(vec3 ro,vec3 rd,float t,int n,out float s){
 s=.3;float id=0.,h=1.;bool hit=false;float bz=t*.62+17.;vec3 hal=vec3(0.);for(int i=0;i<n;i++){vec3 q=ro+rd*s;h=map(q,id);float b=boat(q,bz);if(b<h){h=b;id=4.;}if(h<.0025*s){hit=true;break;}vec2 u;float k;vec4 g=sgn(q,u,k);hal+=tint(k)*.0085*min(h,.8)/(.10+g.x*g.x*1.6);s+=min(h*.85,1.6);if(s>95.)break;}
 vec3 fog=mix(vec3(.030,.062,.062),vec3(.012,.020,.030),S(-.05,.6,rd.y));vec3 c=fog;
 if(hit){vec3 P=ro+rd*s;vec2 e=vec2(.004,-.004);float z;vec3 N=normalize(e.xyy*map(P+e.xyy,z)+e.yyx*map(P+e.yyx,z)+e.yxy*map(P+e.yxy,z)+e.xxx*map(P+e.xxx,z));
  if(id>1.5&&id<2.5){vec2 u;float k;vec4 g=sgn(P,u,k);vec3 h0=tint(k);if(abs(N.z)>.5){float ix=floor(k*97.),cx=mod(ix,4.),cy=mod(floor(ix/4.),3.);vec2 q=vec2(u.x*(N.z<0.?1.:-1.),u.y)*.5+.5;float a=texture(tA,(vec2(cx,cy)+clamp(q,.02,.98))/vec2(4.,3.)).a;float fl=k>.86?step(.35,h1(floor(t*9.)+k*50.)):1.;float ed=S(.90,.94,max(abs(u.x)*1.,abs(u.y)));bool rv=fract(k*13.)>.55;c=rv?mix(h0*1.15,vec3(.03),a*.95):h0*.07+mix(h0,vec3(1.),.45)*a*2.6;c+=h0*ed*1.6;c*=fl;}else c=h0*.12;}
  else{vec3 A=vec3(.17,.18,.165)*(.45+.9*fbm(P.zy*vec2(1.2,.7)))*(.8+.35*n2(vec2(P.z*9.,P.y*1.2)));if(id>2.5)A=vec3(.10,.095,.085);if(id>3.5)A=vec3(.045,.040,.035);
   c=A*vec3(.10,.16,.17)*(.5+.5*N.y);
   /* every sign near enough lights the wall */
   for(int j=-1;j<2;j++)for(int m=0;m<2;m++){float sd=m==0?-1.:1.;vec3 q=vec3(sd*4.,5.,P.z+float(j)*5.);vec2 u;float k;float cz=floor(q.z/5.);k=hsh(cz*1.3+sd*7.,2.);vec3 l=vec3(sd*(W-1.9),3.6+4.6*hsh(cz,sd+5.),(cz+.5)*5.-1.*sign(P.z-ro.z)*.3)-P;float d2=dot(l,l);c+=A*tint(k)*(max(dot(N,l)/sqrt(d2),0.)+.12)*8.5/(d2+1.2);}
   if(id<1.5&&P.y>2.2){float sd=sign(P.x);vec2 w=vec2(mod(P.z,3.5)-1.75,mod(P.y,3.)-1.5);float r=hsh(floor(P.y/3.)*3.+sd,floor(P.z/3.5)+9.);if(abs(N.x)>.6&&abs(w.x+.35)<.85&&abs(w.y-.15)<.62&&r>.40){float mu=S(.0,.04,min(abs(w.x+.35),abs(abs(w.x+.35)-.42)))*S(.0,.04,abs(w.y-.32));vec3 wl=r>.8?vec3(.55,.95,.78):vec3(1.,.62,.27);c=wl*(.30+.75*h1(r*50.))*mu*(.55+.45*n2(w*3.+r*20.));}}
   if(id>3.5){vec3 l=vec3(1.15,.75,bz-.2)-P;c+=vec3(1.,.55,.20)*A*3.2/(dot(l,l)+.2);c+=vec3(.2,.5,.5)*.10*pow(1.-abs(dot(N,rd)),2.);}}
  c=mix(c,fog+hal*.05,1.-exp(-pow(s*.021,1.5)));}
 {vec3 l=vec3(1.15,.62,bz+.1)-ro;float b=dot(l,rd);if(b>0.&&b<s+1.5){float d2=dot(l,l)-b*b;c+=vec3(1.,.56,.20)*.030/(d2+.012);}}
 return c+hal;}
vec3 shot(vec2 p,float t){float T=mod(t,40.);TT=t;vec3 ro=vec3(-.7+.3*sin(t*.11),1.55+.04*sin(t*.9),t*.62),ta=ro+vec3(.06+.05*sin(t*.13),.150,1.);vec3 rd=look(p,ro,ta,1.45,.012*sin(t*.5));float s;vec3 c;
 float w=rd.y<0.?-ro.y/rd.y:1e4;vec3 a=shade(ro,rd,t,72,s);if(s<w)c=a;else{vec3 P=ro+rd*w;vec2 g=P.xz;float lod=exp(-w*.04);vec2 n=vec2(n2(g*vec2(1.6,.9)+t*.4)-.5,n2(g*vec2(1.6,.9)+t*.4+9.)-.5)*.10+vec2(n2(g*vec2(5.,3.)-t*.6)-.5,n2(g*vec2(5.,3.)-t*.6+4.)-.5)*.075;
   /* drops */
   for(int i=0;i<2;i++){vec2 q=g*(2.3+float(i)*1.4)+float(i)*3.7,ci=floor(q),f=fract(q)-.5;float ph=h2(ci+float(i)*9.),k=fract(t*1.15+ph);vec2 o2=f-(vec2(h2(ci+floor(t*1.15+ph)),h2(ci+5.+floor(t*1.15+ph)))-.5)*.5;float r=length(o2);n+=o2/(r+.01)*sin((r-k*.45)*55.)*S(.10,.0,abs(r-k*.45))*(1.-k)*.32*lod;}
   vec3 N=normalize(vec3(n.x,1.,n.y)),r=reflect(rd,N);r.y=abs(r.y)+.004;float s2;vec3 rc=shade(P+vec3(0.,.02,0.),r,t,40,s2);float F=.05+.95*pow(1.-max(dot(N,-rd),0.),4.);c=vec3(.004,.010,.010)+rc*(F*.85+.16);}
 /* rain, near and far, only where there is light to see it by */
 float L=dot(c,vec3(.3,.5,.2));for(int i=0;i<3;i++){float z=5.+float(i)*6.;vec2 u=vec2(p.x*z+p.y*.5,p.y*z*.16+t*(3.4-.5*float(i)));vec2 ci=floor(u);float h=h2(ci+float(i)*7.);float f=S(.07,.0,abs(fract(u.x)-.5+(h-.5)*.7))*S(0.,.4,fract(u.y))*S(1.,.7,fract(u.y));c+=vec3(.55,.75,.75)*f*step(.55,h)*(.030+.16*min(L,.6));}
 return c*1.55*S(0.,1.,T)*S(40.,39.,T);}`,

/* the tail light is still where the motorcycle was */
trail:`
float TT;float path(float z){return 1.5*sin(z*.045+TT*.55)+.75*sin(z*.10-TT*.31);}
vec2 bike(vec3 p,float ln){ /* from behind and a little above; leans into it */
 float bb0=length(p-vec3(0.,.7,0.))-1.7;if(bb0>.5)return vec2(bb0,0.);p.xy=rot(-ln)*p.xy;vec2 r=vec2(1e3,0.);
 vec3 q=p-vec3(0.,.40,-.86);vec2 w=vec2(length(q.yz)-.27,q.x);r=U(r,vec2(length(max(abs(w)-vec2(.10,.12),0.))-.04,1.));r=U(r,vec2(max(length(q.yz)-.20,abs(abs(q.x)-.155)-.012),2.));
 q=p-vec3(0.,.40,1.02);w=vec2(length(q.yz)-.27,q.x);r=U(r,vec2(length(max(abs(w)-vec2(.09,.09),0.))-.04,1.));
 float b=rbox(p-vec3(0.,.52,.05),vec3(.27,.24,.72),.12);b=smin(b,rbox(p-vec3(0.,.62,.82),vec3(.25,.22,.44),.14),.14);b=smin(b,ell(p-vec3(0.,.70,-.62),vec3(.21,.13,.40)),.12);r=U(r,vec2(b*.85,3.));
 r=U(r,vec2(rbox(p-vec3(0.,.80,-.42),vec3(.15,.13,.07),.05),4.));r=U(r,vec2(max(rbox(p-vec3(0.,.98,.98),vec3(.19,.17,.03),.03),-1.),2.));
 for(int i=0;i<2;i++){float s=i==0?-1.:1.;vec3 h=vec3(.13*s,.80,-.20),k=vec3(.30*s,.66,.28),f=vec3(.26*s,.30,-.02);r=U(r,vec2(min(cap(p,h,k,.095),cap(p,k,f,.070)),5.));vec3 sh=vec3(.20*s,1.24,.10),e=vec3(.36*s,1.04,.32),g=vec3(.29*s,.97,.66);r=U(r,vec2(min(cap(p,sh,e,.072),cap(p,e,g,.056)),6.));}
 float to=cap(p,vec3(0.,.86,-.20),vec3(0.,1.20,.06),.165);to=smin(to,cap(p,vec3(-.15,1.24,.08),vec3(.15,1.24,.08),.095),.08);r=U(r,vec2(to,6.));r=U(r,vec2(ell(p-vec3(0.,1.50,.20),vec3(.135,.155,.165)),7.));
 r=U(r,vec2(rbox(p-vec3(0.,.70,-1.02),vec3(.155,.030,.03),.02),8.));return r;}
vec3 town(vec3 d,float t){float a=atan(d.x,d.z),el=d.y/length(d.xz);vec3 c=mix(vec3(.105,.030,.060),vec3(.010,.012,.032),S(-.02,.5,el));c+=vec3(.30,.10,.05)*exp(-abs(el)*11.);
 for(int i=0;i<4;i++){float f=float(i),n=9.+f*5.,x=a*n+t*.012*(4.-f)+f*3.3,b=floor(x),h=h2(vec2(b,f));float H=(.46-.085*f)*(.22+.78*h*h)+.03;float fr=fract(x);if(el<H&&fr>.05){vec3 bc=mix(vec3(.020,.016,.032),vec3(.075,.040,.060),f/4.);vec2 w=vec2((fr-.05)*(9.+5.*h),(el)*(120.+22.*f));float r=h3(vec3(floor(w),b+f*20.));float on=step(.80+.12*sin(b*3.),r)*S(.12,.22,fract(w.x))*S(.90,.8,fract(w.x))*S(.2,.32,fract(w.y))*S(.86,.76,fract(w.y));vec3 l=mix(vec3(1.,.72,.38),h1(r*91.)>.7?vec3(.45,.85,1.):vec3(1.,.86,.62),step(.3,h1(r*17.)));c=mix(c,bc,.97);c+=l*on*(.40+.65*h1(r*7.))*(1.-.12*f);
    if(h>.62){vec2 q=vec2((fr-.5),el-H*.72);vec3 sc=h1(b+f)>.5?vec3(1.,.07,.12):vec3(.10,.65,1.);c+=sc*S(.012,-.004,max(abs(q.x)-.27,abs(q.y)-.022))*1.3+sc*.08*exp(-length(q*vec2(1.5,9.))*3.);}break;}}
 return c;}
vec3 shot(vec2 p,float t){float T=mod(t,24.);TT=t;float V=t*30.,Zb=4.5+.6*sin(t*.37);float bx=path(Zb),sl=path(Zb+.6)-path(Zb-.6);float ln=clamp((path(Zb+3.)-2.*path(Zb)+path(Zb-3.))*-1.6,-.62,.62)-sl*.42;
 vec3 ro=vec3(bx*.62-1.25+.4*sin(t*.29),1.22+.012*sin(t*21.)+.22*sin(t*.23),0.),ta=vec3(bx*.96+.10,.95,Zb+1.4);vec3 rd=look(p,ro,ta,1.55,-.05*sin(t*.55));vec3 c=town(rd,t);float s=1e4;
 vec3 bp=vec3(bx,0.,Zb);
 #define BK(P) bike(vec3((P).x-bp.x-sl*.8*((P).z-bp.z),(P).y,(P).z-bp.z),ln)
 float id=0.;{float k=2.5;for(int i=0;i<54;i++){vec2 h=BK(ro+rd*k);if(h.x<.0025){s=k;id=h.y;break;}k+=h.x*.85;if(k>14.)break;}}
 float gr=rd.y<0.?-ro.y/rd.y:1e4;vec3 red=vec3(1.,.045,.020);
 if(gr<s){vec3 P=ro+rd*gr;float z=P.z+V,x=P.x;vec3 A=vec3(.030,.030,.036)*(.75+.5*n2(vec2(x*2.,z*.08)));float pu=S(.45,.72,fbm(vec2(x*.35,z*.035)));vec3 N=normalize(vec3((n2(vec2(x*9.,z*.9))-.5)*.05*(1.3-pu),1.,(n2(vec2(x*9.,z*.9)+7.)-.5)*.09*(1.3-pu)));vec3 r=reflect(rd,N);r.y=abs(r.y);float F=.04+.96*pow(1.-max(dot(N,-rd),0.),5.);
  float lm=S(.09,.05,abs(abs(x)-2.1))*step(.45,fract(z/9.));lm=max(lm,S(.10,.06,abs(abs(x)-5.9)));vec3 g=A;g+=vec3(.42,.40,.34)*lm;float lamp=0.;for(int i=0;i<4;i++){float zz=mod(-V,24.)+float(i)*24.;vec2 d=vec2(abs(x)-5.2,P.z-zz);lamp+=1./(1.+dot(d,d)*.075);}g*=vec3(1.,.62,.30)*(.25+2.6*lamp);
  float bd=length((P.xz-bp.xz)*vec2(1.7,.75));g*=1.-.80*S(1.2,.2,bd);c=g+town(r,t)*(F*(.7+.8*pu)+.10*pu);
  /* the lamp ahead of it */ vec2 hb=P.xz-bp.xz-vec2(0.,1.6);c+=vec3(1.,.90,.70)*S(0.,2.5,hb.y)*exp(-hb.y*.13)*S(.35+.30*hb.y,.0,abs(hb.x-sl*hb.y))*(.12+lm*.7);c=mix(c,vec3(.13,.045,.055),1.-exp(-gr*.013));s=gr;}
 /* the wall at the edge of the road, and what stands on it */
 for(int i=0;i<2;i++){float sd=i==0?-1.:1.;float k=(sd*7.2-ro.x)/rd.x;if(k>0.&&k<s){vec3 P=ro+rd*k;if(P.y<1.05&&P.y>0.){float z=P.z+V;c=vec3(.070,.060,.066)*(.7+.4*n2(vec2(z*.25,P.y*3.)))*vec3(1.,.70,.44)*(1.+1.6*S(5.,.0,abs(mod(z,24.)-12.)-6.));c+=vec3(1.,.44,.06)*S(.05,.03,abs(P.y-.88))*step(.5,fract(z*.5))*1.3;c=mix(c,vec3(.13,.045,.055),1.-exp(-k*.013));s=k;}}
  for(int j=0;j<6;j++){float zz=mod(-V,24.)+float(j)*24.;vec3 l=vec3(sd*6.2,6.4,zz)-ro;float b=dot(l,rd);if(b>0.&&b<s+8.){float d2=dot(l,l)-b*b;c+=vec3(1.,.60,.28)*(.030/(d2+.02))*min(1.,30./b);}float pk=(zz-ro.z)/rd.z;if(pk>0.&&pk<s){vec3 P=ro+rd*pk;if(abs(P.x-sd*7.3)<.07&&P.y<6.5)c=vec3(.05,.035,.035);}}}
 if(id>0.){vec3 P=ro+rd*s;vec2 e=vec2(.004,-.004);vec3 N=normalize(e.xyy*BK(P+e.xyy).x+e.yyx*BK(P+e.yyx).x+e.yxy*BK(P+e.yxy).x+e.xxx*BK(P+e.xxx).x);vec3 r=reflect(rd,N);
  vec3 A=vec3(.02);float gl=.05,rf=.0;if(id==3.){A=vec3(.50,.012,.012);gl=.06;}else if(id==5.)A=vec3(.045,.045,.055);else if(id==6.){A=vec3(.36,.018,.018);gl=.03;}else if(id==7.){A=vec3(.50,.50,.52);gl=.06;}else if(id==2.){A=vec3(.28);gl=.35;}
  float z=mod(-V,24.);float la=0.;for(int i=0;i<3;i++){vec3 l=vec3(5.2,6.4,z+float(i)*24.-12.)-P;la+=max(dot(N,normalize(l)),0.)*34./(dot(l,l)+20.);l.x-=10.4;la+=max(dot(N,normalize(l)),0.)*34./(dot(l,l)+20.);}
  c=A*(vec3(1.,.62,.32)*la*1.25+vec3(.055,.050,.10));float fr=gl+(1.-gl)*pow(1.-max(dot(N,-rd),0.),5.);c+=(town(r,t)*1.5+vec3(1.,.66,.36)*pow(max(1.-abs(mod(r.z/max(r.y,.08)*5.-V,24.)-12.)/2.6,0.),2.)*S(.2,.5,r.y)*2.)*fr*S(-.3,.2,r.y);
  if(id==8.)c=red*7.;if(id==1.)c*=.5;c+=red*.35*exp(-length(P-bp-vec3(0.,.7,-1.05))*4.);}
 /* two ribbons of red, hanging in the air where it has been */
 {vec3 g=vec3(0.);for(int i=0;i<34;i++){float f=float(i)/34.,z=mix(Zb-1.05,-3.,f*f*.35+f*.65),za=mix(Zb-1.05,-3.,(f+.0294)*(f+.0294)*.35+(f+.0294)*.65);for(int j=0;j<2;j++){float o=(j==0?-.11:.11);float x0=path(z+0.)+o+.0,x1=path(za)+o;vec3 a=vec3(x0,.72+.05*sin(z*1.7+float(j)),z)-ro,b=vec3(x1,.72+.05*sin(za*1.7+float(j)),za)-ro;if(a.z<.25)continue;vec3 w=normalize(ta-ro),u=normalize(cross(vec3(0.,1.,0.),w)),q=cross(w,u);float da=dot(a,w),db=dot(b,w);if(da<.35||db<.35)continue;vec2 A=vec2(dot(a,u),dot(a,q))/da*1.55,B=vec2(dot(b,u),dot(b,q))/db*1.55;float d=seg(p,A,B,0.),wd=.020/da*1.55;if(da<s+2.)g+=(red*S(wd,.0,d)*1.5+vec3(1.,.5,.4)*S(wd*.35,.0,d)*1.2+red*.0022*wd/(d*d+.0006))*(1.-f*.55)*(j==0?1.:.85);}}
  c+=min(g,vec3(3.5))*1.5;}
 return c*1.3*S(0.,.7,T)*S(24.,23.4,T);}`,

/* the last round, with nobody else in the hall */
speed:`
float TT;vec3 J[12];
vec3 bone(vec3 a,vec3 c,float l1,float l2,vec3 h){vec3 d=c-a;float L=clamp(length(d),.05,l1+l2-.002);d=normalize(d);float x=(l1*l1-l2*l2+L*L)/(2.*L),y=sqrt(max(l1*l1-x*x,0.));h=normalize(h-d*dot(h,d));return a+d*x+h*y;}
float hit(float t,float a){float x=t-a;return S(0.,.10,x)*S(.42,.14,x);}
void pose(float t){ /* one, two; one, two, hook; slip, and again */
 float b=mod(t*1.02,5.2);float jab=hit(b,.4)+hit(b,1.9)+hit(b,4.1),cr=hit(b,.78)+hit(b,2.28),hk=hit(b,2.78);float bob=.030*sin(t*6.4),sl=S(3.2,3.45,b)*S(3.95,3.6,b);float tw=.42-.34*jab+.95*cr-.55*hk;
 vec3 hip=vec3(.03*sin(t*1.6),.90+bob-.10*sl,.0);J[0]=hip;vec3 ch=hip+vec3(.05-.22*sl,.46-.05*sl,.08+.05*cr+.04*jab);J[1]=ch;J[2]=ch+vec3(.0,.235,.055);
 float c=cos(tw),s=sin(tw);vec3 R=vec3(c,0.,-s)*.21;vec3 A=ch+vec3(0.,.10,0.)-R,B=ch+vec3(0.,.10,0.)+R;J[3]=A;J[4]=B;vec3 hd=J[2];
 vec3 ga=hd+vec3(-.17,-.13,.25),gb=hd+vec3(.15,-.17,.19);ga=mix(ga,hd+vec3(.02,-.01,.80),clamp(jab,0.,1.));ga=mix(ga,hd+vec3(.12,.00,.52),clamp(hk,0.,1.));gb=mix(gb,hd+vec3(-.04,-.02,.84),clamp(cr,0.,1.));J[5]=ga;J[6]=gb;J[7]=bone(A,ga,.31,.33,vec3(-.8+.2*jab,-1.+1.3*hk,-.2));J[8]=bone(B,gb,.31,.33,vec3(.8,-1.,-.2));
 float st=sin(t*3.2);vec3 fa=vec3(-.17,.07+.035*max(st,0.),.36+.03*st),fb=vec3(.21,.07+.045*max(-st,0.),-.34+.04*st);J[9]=fa;J[10]=fb;}
vec2 fig(vec3 p){float bb0=length(p-vec3(0.,.95,.12))-1.25;if(bb0>.3)return vec2(bb0,0.);
 float d=cap(p,J[0]+vec3(-.075,.02,0.),J[0]+vec3(.075,.02,0.),.125);d=smin(d,cap(p,J[0]+vec3(0.,.12,0.),J[1],.135),.10);d=smin(d,cap(p,J[3],J[4],.088),.09);{vec3 x=normalize(J[4]-J[3]),u=normalize(J[1]-J[0]),z=normalize(cross(x,u));vec3 c0=J[1]+z*.045;d=smin(d,ell(vec3(abs(dot(p-c0,x))-.085,dot(p-c0,u)-.015,dot(p-c0,z)),vec3(.110,.082,.085)),.045);d=smin(d,length(p-mix(J[2],J[3],.45)+vec3(0.,.035,0.))-.060,.07);d=smin(d,length(p-mix(J[2],J[4],.45)+vec3(0.,.035,0.))-.060,.07);float ab=dot(p-J[0],u);vec3 w0=p-J[0]-u*ab;d+=.006*S(.5,1.,abs(sin(ab*24.)))*S(.05,.13,dot(w0,z))*S(.12,.05,abs(dot(w0,x)))*step(.02,ab)*step(ab,.36);d+=.010*S(.02,.0,abs(dot(w0,x)))*S(.05,.12,abs(dot(w0,z)));}d=smin(d,cap(p,J[1],J[2],.062),.05);vec2 r=vec2(d,1.);float hd=ell(p-J[2]-vec3(0.,.075,.02),vec3(.092,.122,.108));r=U(r,vec2(smin(hd,length(p-J[2]-vec3(0.,.02,.06))-.06,.04),2.));
 for(int i=0;i<2;i++){vec3 a=J[3+i],e=J[7+i],g=J[5+i];vec3 pe=p-a,ae=e-a;float ha=clamp(dot(pe,ae)/dot(ae,ae),0.,1.);float ar=length(pe-ae*ha)-.047-.020*exp(-pow((ha-.45)*3.6,2.));ar=smin(ar,length(p-a)-.074,.05);vec3 pg=p-e,eg=g-e;float hb=clamp(dot(pg,eg)/dot(eg,eg),0.,1.);ar=smin(ar,length(pg-eg*hb)-mix(.052,.034,hb),.03);r=U(r,vec2(ar,1.));vec3 f=normalize(g-e);r=U(r,vec2(ell(p-g-f*.05,vec3(.098)),3.));
  /* the gear: a rail along the arm, a ram over the elbow, something that glows at the shoulder */
  vec3 o=normalize(cross(f,vec3(0.,0.,1.))+vec3(i==0?-.9:.9,.3,0.))*.085;r=U(r,vec2(min(cap(p,a+o,e+o*1.15,.024),cap(p,e+o*1.15,g+o*.9,.024)),4.));r=U(r,vec2(length(p-e-o*1.1)-.055,4.));r=U(r,vec2(cap(p,mix(a,e,.35)+o*1.35,mix(e,g,.45)+o*1.35,.013),4.));r=U(r,vec2(length(p-a-o*.7)-.066,5.));
  vec3 h=J[0]+vec3(i==0?-.085:.085,-.03,0.),ft=J[9+i],k=bone(h,ft,.43,.43,vec3(i==0?-.15:.25,0.,1.));float lg=cap(p,h,k,.088);vec3 q=p-mix(h,k,.45);r=U(r,vec2(min(cap(p,h,mix(h,k,.72),.112),lg),6.));{vec3 pk=p-k,kf=ft-k;float hk=clamp(dot(pk,kf)/dot(kf,kf),0.,1.);r=U(r,vec2(length(pk-kf*hk)-mix(.058,.040,hk)-.018*exp(-pow((hk-.28)*4.,2.)),1.));}r=U(r,vec2(cap(p,ft+vec3(0.,.03,-.03),mix(ft,k,.52),.053),7.));r=U(r,vec2(cap(p,ft+vec3(0.,-.015,-.05),ft+vec3(i==0?0.:.04,-.02,.12),.050),7.));}
 return r;}
vec2 map(vec3 p){vec2 r=fig(p);r=U(r,vec2(p.y,8.));vec3 q=vec3(abs(p.x),p.y,abs(p.z));for(int i=0;i<3;i++){float y=.52+.40*float(i);r=U(r,vec2(min(length(vec2(q.x-2.75,p.y-y+.02*cos(p.z*.57))),length(vec2(q.z-2.75,p.y-y+.02*cos(p.x*.57))))-.022,9.+float(i)));}
 r=U(r,vec2(length(q.xz-vec2(2.95))-.055+max(p.y-1.55,0.),4.));r=U(r,vec2(rbox(q-vec3(2.80,.92,2.80),vec3(.09,.50,.09),.05),12.));return r;}
vec3 shot(vec2 p,float t){float T=mod(t,24.);
 /* it slows down when it matters */
 float w=T*.78+.62*sin(T*1.1)*.36;TT=w;pose(w);float a=.98+T*.030,D=2.75-.030*T,Y=.42;vec3 ta=vec3(.08,1.22,.18);if(T>12.){a=-.86-(T-12.)*.022;D=2.0;Y=1.02;ta=vec3(-.02,1.44,.26);}vec3 ro=vec3(sin(a)*D+.012*sin(t*5.),Y+.012*sin(t*4.1),cos(a)*D);vec3 rd=look(p,ro,ta,1.55,.03*sin(t*.6));
 float s=.3;vec2 h=vec2(1.,0.);bool ok=false;for(int i=0;i<76;i++){h=map(ro+rd*s);if(h.x<.0014*s){ok=true;break;}s+=h.x*.88;if(s>16.)break;}
 vec3 c=vec3(.0045,.006,.010);vec3 P=ro+rd*s;vec3 fw=normalize(vec3(ta.x-ro.x,0.,ta.z-ro.z)),K=fw*2.3+vec3(0.,4.6,0.)-cross(vec3(0.,1.,0.),fw)*.5;
 if(ok&&max(abs(P.x),abs(P.z))>3.3&&h.y>7.5&&h.y<8.5)ok=false;
 if(ok){vec2 e=vec2(.002,-.002);vec3 N=normalize(e.xyy*map(P+e.xyy).x+e.yyx*map(P+e.yyx).x+e.yxy*map(P+e.yxy).x+e.xxx*map(P+e.xxx).x);vec3 A=vec3(.3);float gl=.04,ro2=20.,m=h.y;vec3 em=vec3(0.);
  if(m<1.5){A=vec3(.30,.165,.10);ro2=22.;gl=.10;}else if(m<2.5){A=vec3(.40,.24,.16);vec3 q=P-J[2]-vec3(0.,.075,.02);if(q.y>.035||q.z<-.035)A=vec3(.018,.016,.018);}else if(m<3.5){A=vec3(.40,.030,.020);ro2=40.;}else if(m<4.5){A=vec3(.34,.35,.37);gl=.45;ro2=46.;}else if(m<5.5){A=vec3(.05);em=vec3(1.,.36,.06)*(1.2+.7*sin(t*11.));}else if(m<6.5){A=vec3(.030,.055,.16);if(abs(fract(atan(P.x-J[0].x,P.z-J[0].z)*.955)-.5)<.07)A=vec3(.62);}else if(m<7.5)A=vec3(.040);
  else if(m<8.5){A=vec3(.29,.285,.27)*(.82+.25*fbm(P.xz*3.));A*=1.-.35*S(.5,.75,fbm(P.xz*1.1+4.));float R=length(P.xz);A=mix(A,vec3(.33,.035,.025),S(.012,-.012,abs(R-.92)-.035)*.8);gl=.03;ro2=6.;}
  else if(m<11.5){A=m<9.5?vec3(.05,.08,.34):m<10.5?vec3(.62):vec3(.45,.03,.03);}else A=vec3(.42,.035,.03);
  vec3 l=K-P;float d2=dot(l,l);l=normalize(l);float sh=1.,k=.05;for(int i=0;i<22;i++){float D=map(P+N*.004+l*k).x;sh=min(sh,.5+.5*D/(.085*k));if(sh<0.||k>2.6)break;k+=clamp(D,.03,.3);}sh=S(0.,1.,sh);
  float d=max(dot(N,l),0.);vec3 H=normalize(l-rd);float sp=pow(max(dot(N,H),0.),ro2);vec3 kc=vec3(1.,.90,.74)*50./d2;
  /* two cold ones behind, to cut the figure out */ vec3 vr=normalize(cross(vec3(0.,1.,0.),rd)),l2=normalize(rd*.75-vr*.85+vec3(0.,.35,0.)),l3=normalize(rd*.75+vr*.85+vec3(0.,.25,0.));float fr=pow(1.-max(dot(N,-rd),0.),3.);
  c=A*(kc*d*sh*.62+vec3(.006,.008,.014)+vec3(.30,.50,.95)*.75*pow(max(dot(N,l2),0.),1.5)+vec3(.95,.42,.18)*.65*pow(max(dot(N,l3),0.),1.5))+kc*sp*sh*(gl*1.6+.015)+vec3(.35,.60,1.)*fr*.55*max(dot(N,l2)+.25,0.)*(m<8.?1.:0.)+em;
  if(m<1.5||m>1.9&&m<2.5)c+=vec3(1.,.97,.9)*step(.985,h2(floor(P.xy*160.)))*sh*d*.7;
  c*=S(3.8,1.2,length(P.xz)*.9)*.9+.10;}
 /* the hall: rows of nobody, a few cigarettes, one flashbulb */
 else{float az=atan(rd.x,rd.z),y=rd.y;vec2 u=vec2(az*26.,y*30.);vec2 ci=floor(u);float hh=h2(ci);float hd=length((fract(u)-vec2(.5,.35))*vec2(1.,1.1))-.33;c+=vec3(.020,.024,.036)*S(.05,-.1,hd)*S(.10,-.25,y)*(.4+.8*hh);c+=vec3(1.,.4,.12)*S(.06,.0,length(fract(u)-.5))*step(.975,hh)*.5*S(.05,-.1,y);float fk=floor(t*3.);float fs=step(.80,h1(fk))*exp(-fract(t*3.)*9.);vec2 fp=vec2(h1(fk*3.)*6.28-3.14,-.05-.12*h1(fk*7.));c+=vec3(.8,.9,1.)*fs*.0040/(dot(vec2(az,y)-fp,vec2(az,y)-fp)+.0009);}
 /* six lamps in a hood, and the smoke they light */
 {vec3 sd=cross(vec3(0.,1.,0.),fw);for(int i=0;i<6;i++){vec3 q=K+sd*((float(i/2)-1.)*.80)+fw*((mod(float(i),2.)-.5)*.9)+vec3(0.,-.35,0.);vec3 l=q-ro;float b=dot(l,rd);if(b>0.&&(b<s||!ok)){float d2=dot(l,l)-b*b;c+=vec3(1.,.90,.72)*(.012/(d2+.0035)+.020/(d2+.12));}}
  float v0=0.;float jt=h2(gl_FragCoord.xy+fract(t)*91.);for(int i=0;i<14;i++){float k=.5+(float(i)+jt)*.40;if(ok&&k>s)break;vec3 q=ro+rd*k;float y=K.y-.35-q.y;if(y<0.)continue;float rr=length(q.xz-K.xz+fw.xz*y*.42)/(.42+y*.40);float cn=exp(-rr*rr*2.4);v0+=cn*(.12+1.5*pow(fbm(vec2(q.x*1.3+q.z*.8,q.y*1.1-t*.13)),1.6))/(1.+y*y*.16);}c+=vec3(1.,.86,.66)*v0*.052;}
 return c*1.45*S(0.,.5,T)*S(24.,23.4,T)*(1.-.0*T);}`,
};
/* pictures some shots need drawn first: lettering, mostly */
const ART={
 async code(g){const W=1024,H=768,w=['茶餐廳','旅館','海鮮','大藥房','麻雀','夜總會','冰室','跌打','電器','金行','桑拿','酒'];g.clearRect(0,0,W,H);g.textAlign='center';g.textBaseline='middle';g.fillStyle=g.strokeStyle='#000';
  w.forEach((t,i)=>{const x=(i%4+.5)*256,y=H-((i/4|0)+.5)*256;g.save();g.translate(x,y);g.font='900 100px "PingFang HK","Heiti TC","Noto Sans TC","Microsoft JhengHei",sans-serif';const m=g.measureText(t).width;g.scale(214/m,1.55);g.fillText(t,0,4);g.restore()})},
 async bulbs(g){const W=1024,H=768;g.clearRect(0,0,W,H);await document.fonts.load('700 100px "Kino Hand"','ABC').catch(()=>{});let n=5;const r=()=>(n=n*16807%2147483647)/2147483647;g.fillStyle=g.strokeStyle='#000';g.textAlign='center';g.textBaseline='middle';g.lineCap='round';
  for(let i=0;i<26;i++){const w=Math.floor(i/9),x=i-w*9,c=w<2?8:7,X=((x-c*.5)*.6+.03*Math.sin(i*5))/6*W+W/2,Y=H/2-(.98-w*.72+.03*Math.sin(i*3)-.15)/4.5*H,ch=String.fromCharCode(65+i);
   g.save();g.translate(X,Y);g.rotate((r()-.5)*.14);g.scale(.92+r()*.16,1.12);g.font='900 74px "Helvetica Neue",Arial,sans-serif';g.lineWidth=5+r()*3;g.lineJoin='round';g.strokeText(ch,0,0);g.fillText(ch,0,0);
   /* too much paint on the brush */
   for(let k=0;k<3;k++)if(r()>.35){const a=(r()-.5)*36,l=14+r()*46;g.lineWidth=2+r()*3;g.beginPath();g.moveTo(a,16);g.lineTo(a+(r()-.5)*2,18+l);g.stroke();g.beginPath();g.arc(a,18+l,g.lineWidth*.7,0,7);g.fill()}
   g.restore()}
  g.globalCompositeOperation='destination-out';for(let k=0;k<5200;k++){g.globalAlpha=r()*.55;g.fillRect(r()*W,r()*H,1+r()*9,.8+r())}g.globalAlpha=1;g.globalCompositeOperation='source-over'}};
return {source:k=>S[k]?HEAD+S[k]+TAIL:null,art:ART,keys:Object.keys(S)}})();
