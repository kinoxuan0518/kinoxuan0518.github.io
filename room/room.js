/* The cabin, drawn from real models. The geometry, the photographed finishes and the light that bounces round the room were made and
   baked in Blender; here they are put on screen in one pass, and only what moves is worked out live: the low sun coming through the
   glass, reflections, the black hole, the lamp that follows you, and the things you can touch. */
const VSQ=`#version 300 es
out vec2 v;void main(){vec2 p=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2));v=p;gl_Position=vec4(p*2.-1.,1.,1.);}`;
const LOGC=`
/* light is kept as its logarithm between the passes: ten bits are then enough, and edges between bright and dark things blend evenly */
#define LK 48.
#define LM 13.2
vec3 toLog(vec3 c){return log2(1.+max(c,0.)*LK)/LM;}
vec3 unLog(vec3 c){return (exp2(c*LM)-1.)/LK;}`;
/* Loops with fixed bounds are written out in full before the shader is compiled. Chrome on a Mac puts a guard into every turn of a loop,
   and the guards cost several times what the loops themselves do. No break or continue inside them, then. */
const LOOP=/for\(int (\w+)=(-?\d+);\1(<=?)(\d+);\1\+\+\)/;
const stmt=(s,i)=>{if(s[i]==='{'){let d=0;for(;;i++){if(s[i]==='{')d++;else if(s[i]==='}'&&!--d)return i+1}}const f=LOOP.exec(s.slice(i));return f&&!f.index?stmt(s,i+f[0].length):s.indexOf(';',i)+1};
const unroll=s=>{let m;while(m=LOOP.exec(s)){const a=m.index,b=a+m[0].length,e=stmt(s,b),body=s.slice(b,e);let o='';for(let k=+m[2],n=+m[4]+(m[3]==='<='?1:0);k<n;k++)o+=`{const int ${m[1]}=${k};${body}}`;s=s.slice(0,a)+o+s.slice(e)}return s};
/* n points spread evenly over a disc: x, y, distance */
const ring=(n,f,a=0,b=n)=>Array.from({length:n},(_,i)=>{const r=Math.sqrt((i+.5)/n),a=(i+.5)*2.399963;return f((Math.cos(a)*r).toFixed(4),(Math.sin(a)*r).toFixed(4),r.toFixed(4))}).slice(a,b).join('\n ');
/* ---------- what moves, for every pass that draws the mesh ---------- */
const MOVE=`
uniform vec3 uB0,uB1,uC0,uC1;uniform highp sampler2D tMat;
uniform float uT,uFold,uSway,uGrow;uniform vec2 uGone;uniform vec3 uPiv[6];uniform float uPull[16];uniform mat4 uPM[22];
layout(location=0) in vec3 aP;layout(location=1) in uvec2 aI;layout(location=2) in vec2 aN;layout(location=3) in vec2 aU;layout(location=4) in vec2 aL;
vec3 octN(vec2 e){vec3 v=vec3(e,1.-abs(e.x)-abs(e.y));if(v.z<0.)v.xy=(1.-abs(v.yx))*vec2(v.x>=0.?1.:-1.,v.y>=0.?1.:-1.);return normalize(v);}
vec2 rt2(vec2 v,float a){float c=cos(a),s=sin(a);return vec2(v.x*c-v.y*s,v.x*s+v.y*c);}
void place(int pt,inout vec3 P,inout vec3 N){
 if(pt>=200){mat4 m=uPM[pt-200];P=(m*vec4(P,1.)).xyz;N=normalize(mat3(m)*N);}   /* a piece that moves as one: the page works out where it is */
 else if(pt==5&&uFold>.001){   /* the near corner of the rug rolls back over a soft crease */
  const vec2 D=vec2(.70711,-.70711),F=vec2(.7116,-1.4616);float hg=12.-sqrt(144.-P.x*P.x);
  float s=dot(P.xz-F,D);if(s>0.){float A=uFold*3.24,R=mix(.10,.034,uFold),th=min(s/R,A),r=s-th*R;float e=P.y-hg;
   vec2 q=vec2(sin(th)*R+r*cos(A)*step(A,s/R),(1.-cos(th))*R+r*sin(A)*step(A,s/R));q+=vec2(-sin(th),cos(th))*e;
   P.xz+=D*(q.x-s);float hh=12.-sqrt(144.-P.x*P.x);P.y=hh+max(q.y,.004);
   vec3 n=N;float nd=dot(n.xz,D);vec2 k=vec2(cos(th)*nd-sin(th)*n.y,sin(th)*nd+cos(th)*n.y);N.xz=n.xz+D*(k.x-nd);N.y=k.y;}}
 else if(pt>=60&&pt<66){int i=pt-60;float k=clamp(uGrow-float(i),0.,1.);k=k*k*(3.-2.*k);P=uPiv[i]+(P-uPiv[i])*k;}
 else if(pt>=100&&pt<116){float f=float(pt-100);if(abs(f-uGone.x)<.5||abs(f-uGone.y)<.5)P=vec3(0.,-9.,0.);else P+=vec3(.4259,0.,-.9048)*.034*uPull[pt-100];}
}
vec3 where(int pt){return (pt==50||pt==51)?mix(uC0,uC1,aP):mix(uB0,uB1,aP);}`;
const MESHV=`#version 300 es
precision highp float;precision highp int;
uniform mat4 uVP;
${MOVE}
out vec3 vP;centroid out vec3 vN;out vec2 vU;centroid out vec2 vL;flat out uvec2 vI;
void main(){int pt=int(aI.y);vec3 P=where(pt),N=octN(aN*1.00194);if(pt>0)place(pt,P,N);
 vec4 u=texelFetch(tMat,ivec2(int(aI.x),0),0);vU=u.xy+aU*u.zw;vL=aL;vI=aI;vP=P;vN=N;gl_Position=uVP*vec4(P,1.);}`;
const DEPTHV=`#version 300 es
precision highp float;precision highp int;
uniform mat4 uVP;
${MOVE}
void main(){int pt=int(aI.y);vec3 P=where(pt),N=vec3(0.,1.,0.);if(pt>0)place(pt,P,N);gl_Position=uVP*vec4(P,1.);}`;
const IDF=`#version 300 es
precision highp float;uniform vec4 uId;out vec4 o;void main(){o=uId;}`;
/* ---------- the low sun, the window it comes through, and the turning of the ship: the same for every shader ---------- */
const SUNG=`
const vec3 AX=vec3(.012,-.047,.99882);
vec3 spin(vec3 v,float a){float c=cos(a),s=sin(a);return v*c+cross(AX,v)*s+AX*dot(AX,v)*(1.-c);}
#define PHI (uT*.07+.6)
uniform vec3 uL,uSunC;
const vec2 WH=vec2(2.6,.95),WM=vec2(0.,1.25);
float rrS(vec2 p,vec2 b,float r){vec2 q=abs(p)-b+r;return length(max(q,0.))+min(max(q.x,q.y),0.)-r;}
/* how much of the sun's face clears the window frame, seen from p */
float sunOpen(vec3 p){
 float d0=(2.47-p.z)/uL.z,d1=(2.93-p.z)/uL.z;if(d1<0.)return 1.;
 float r1=max(d1*.0225,.002);vec2 q1=p.xy+uL.xy*d1-WM;float a=smoothstep(r1,-r1,rrS(q1,WH-.03,.57));
 if(d0>0.){float r0=max(d0*.0225,.002);vec2 q0=p.xy+uL.xy*d0-WM;a=min(a,smoothstep(r0,-r0,rrS(q0,WH-.02,.58)));
  float m=abs(abs(q0.x)-1.15),w=.036;a*=1.-clamp((w+r0-m)/(2.*r0),0.,1.)*min(1.,w/r0);}
 return a;}`;
const SHADOW=`
uniform highp sampler2DShadow tSh;uniform highp sampler2D tSd;uniform mat4 uSM;uniform vec4 uSX;   /* metres across, metres deep, texel, taps */
float ign(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
float sunShade(vec3 p,vec3 n,float rnd){
 vec3 s=(uSM*vec4(p+n*.006,1.)).xyz*.5+.5;if(s.x<0.||s.x>1.||s.y<0.||s.y>1.)return 1.;
 float a=rnd*6.2831853,zb=0.,k=0.,z=min(s.z,1.),c=cos(a),n1=sin(a);mat2 M=mat2(c,n1,-n1,c)/uSX.x;
#define BK(x,y) {float d=textureLod(tSd,s.xy+M*(vec2(x,y)*.075),0.).r,q=step(d,z-.0008);zb+=d*q;k+=q;}
 ${ring(10,(x,y)=>`BK(${x},${y})`)}
 if(k<.5)return 1.;
 float gap=(z-zb/k)*uSX.y,R=clamp(gap*.0225,.0022,.085),l=0.;
#define TP(x,y,r) l+=texture(tSh,vec3(s.xy+M*(vec2(x,y)*R),z-.0005-r*R*.0025));
 ${ring(16,(x,y,r)=>`TP(${x},${y},${r})`,12)}
 if(k>9.5&&l<.004)return 0.;   /* nothing gets through anywhere */
 ${ring(16,(x,y,r)=>`TP(${x},${y},${r})`,0,12)}
 return l/16.;}`;
/* ---------- what a finish mirrors ---------- */
const ENVG=`
vec2 envB(float r,float nv){vec4 q=r*vec4(-1.,-.0275,-.572,.022)+vec4(1.,.0425,1.04,-.04);float a=min(q.x*q.x,exp2(-9.28*nv))*q.x+q.y;return vec2(-1.04,1.04)*a+q.zw;}
const vec3 R0=vec3(-3.12,0.,-4.55),R1=vec3(3.12,2.47,2.6),RC=vec3(0.,1.35,-.9);
vec3 env(vec3 p,vec3 r,float rough){
 vec3 a=(R1-p)/r,b=(R0-p)/r,m=max(a,b);float d=min(min(m.x,m.y),m.z);vec3 q=p+r*max(d,0.)-RC;
 float al=rough*rough;return textureLod(tE,q,clamp(log2(al*150.+.9),0.,7.)).rgb;}
float ggx(float nh,float a){float a2=a*a,d=nh*nh*(a2-1.)+1.;return a2/(3.14159*d*d);}
float vis(float nl,float nv,float a){float k=a*.5+.0001;return .25/((nl*(1.-k)+k)*(nv*(1.-k)+k));}`;
/* ---------- surfaces ---------- */
const MESHF=`#version 300 es
precision highp float;precision highp int;precision highp sampler2DArray;
in vec3 vP;centroid in vec3 vN;in vec2 vU;centroid in vec2 vL;flat in uvec2 vI;
uniform sampler2D tM,tTV;uniform sampler2DArray tL,tC0,tN0,tC1,tN1;uniform samplerCube tE;
#ifndef PLAIN
uniform sampler2D tPr,tSp,tDy;
#endif
uniform vec3 uEye,uC,uLab;uniform vec4 uSpot,uK0,uKit,uTVp,uRec;uniform vec2 uSW,uSL,uK1,uAirI,uCD;uniform float uT,uLights,uHov,uVuK,uNrm,uInv[17];   /* uTVp: power, brightness, how far it lights the room, -; uRec: angle of the record, hot groove, how hot, speed */
out vec4 o;
${LOGC}
${SUNG}
#ifndef LITE
${SHADOW}
#ifdef OUTSIDE
uniform highp sampler2DShadow tSo;uniform mat4 uSO;
/* the truss throws its shadow on itself: seen from the sun, only the length that comes close to the window */
float outShade(vec3 p,vec3 n,float rnd){vec3 s=(uSO*vec4(p+n*.0035,1.)).xyz*.5+.5;if(s.x<0.||s.x>1.||s.y<0.||s.y>1.)return .82;
 float a=rnd*6.2831853,c=cos(a),d=sin(a),l=0.;mat2 M=mat2(c,d,-d,c);vec2 px=vec2(1./2048.,1./512.);
 l+=texture(tSo,vec3(s.xy+M*vec2(.35,.95)*px,s.z));l+=texture(tSo,vec3(s.xy+M*vec2(-.95,.35)*px,s.z));l+=texture(tSo,vec3(s.xy+M*vec2(-.35,-.95)*px,s.z));l+=texture(tSo,vec3(s.xy+M*vec2(.95,-.35)*px,s.z));l+=texture(tSo,vec3(s.xy,s.z));
 return mix(l*.2,.82,smoothstep(.80,.98,s.x));}
#endif
#endif
#define NMAT 128
layout(std140) uniform Finish{uvec4 fin[NMAT*5];};   /* three rows of half floats, two of whole ones */
#define F(r) fin[int(vI.x)*5+r]
#define HF(a,b) vec4(unpackHalf2x16(a),unpackHalf2x16(b))
float h1(float n){return fract(sin(n)*43758.5453);}
vec3 lit(float l,vec2 p,vec2 k){return (exp2(texture(tL,vec3(p,l)).rgb*k.x)-1.)*k.y;}
${ENVG}
/* ---- the corner with the television, in its own measure: tenths of a metre from the top front edge of the cabinet, z toward you ---- */
const vec3 SA=vec3(-2.62,1.02,1.8),SR=vec3(.9048,0.,.4259),SN=vec3(.4259,0.,-.9048);const vec2 SH=vec2(2.42,1.815);
vec3 tvc(vec3 p){vec3 d=(p-SA)*10.;return vec3(dot(d,SR),d.y,dot(d,SN));}
float S(float a,float b,float x){x=clamp((x-a)/(b-a),0.,1.);return x*x*(3.-2.*x);}
/* what light has to leave the tube for the finished picture to show this brightness: the film curve, backwards */
vec3 back(vec3 c){c=clamp(c,0.,1.)*16.;ivec3 i=ivec3(c);vec3 f=c-vec3(i);ivec3 j=min(i+1,16);return vec3(mix(uInv[i.x],uInv[j.x],f.x),mix(uInv[i.y],uInv[j.y],f.y),mix(uInv[i.z],uInv[j.z],f.z));}
vec3 glowAt(vec2 u,float l){vec3 c=textureLod(tTV,clamp(u,0.,1.),l).rgb;return pow(c,vec3(1.9))*uTVp.x*uTVp.y;}
#if !defined(LITE)&&!defined(PLAIN)
/* the tube: 240 lines drawn by a spot that swells as it brightens, through a slotted mask, with light scattered in the glass */
vec3 tube(vec2 u,float ppl){
 float pw=max(uTVp.x,.004);vec2 q=u-.5;q.y/=pw;q.x/=mix(.75,1.,S(0.,.25,uTVp.x));u=q+.5;
 float in1=S(-.004,.004,u.x)*S(1.004,.996,u.x)*S(-.006,.006,u.y)*S(1.006,.994,u.y),y=u.y*240.;vec2 e=vec2(1./640.,1./480.);
 vec3 a=texture(tTV,u).rgb,nb=(texture(tTV,u+vec2(e.x,0.)).rgb+texture(tTV,u-vec2(e.x,0.)).rgb+texture(tTV,u+vec2(0.,e.y)).rgb+texture(tTV,u-vec2(0.,e.y)).rgb)*.25;
 a=clamp(a+(a-nb)*.45*S(1.,2.,ppl),0.,1.);float lu=dot(a,vec3(.3,.59,.11));
 vec3 c=a*sqrt(max(1.-mix(.34,.10,lu)*cos(6.2832*y)*S(1.5,2.6,ppl),0.));
 float tw=max(3.,floor(ppl*.5+.5)),mx=mod(gl_FragCoord.x,tw)/tw;vec3 m=vec3(S(.5,.12,abs(mx-.17)*1.6),S(.5,.12,abs(mx-.5)*1.6),S(.5,.12,abs(mx-.83)*1.6));
 c*=mix(vec3(1.),sqrt(m*1.6+.14),.20*S(5.,8.,ppl));
 return back(c)*in1*uTVp.y*(1.+2.6*S(.5,.0,uTVp.x))*S(.0,.008,uTVp.x);}
#endif
#ifdef TVL
/* what the picture throws on what stands round it: four patches, each in the colour of its quarter of the picture */
vec3 tvLight(vec3 p,vec3 n,float sy){vec3 e=vec3(0.);
 for(int i=0;i<4;i++){vec2 k=vec2(float(i&1),float(i>>1))-.5;vec3 l=vec3(k*SH+vec2(0.,sy),-.10)-p;float d2=dot(l,l),d=sqrt(d2);
  e+=glowAt(.5+k*.5,7.)*max(dot(n,l)/d,0.)*max(-l.z/d,0.)*4.39/(d2+1.6);}
 return e*1.05/3.14159;}
#endif
float chip(vec3 p){vec3 i=floor(p),f=p-i;f=f*f*(3.-2.*f);float n=dot(i,vec3(1.,57.,113.));
 return mix(mix(mix(h1(n),h1(n+1.),f.x),mix(h1(n+57.),h1(n+58.),f.x),f.y),mix(mix(h1(n+113.),h1(n+114.),f.x),mix(h1(n+170.),h1(n+171.),f.x),f.y),f.z);}
void main(){
 int pt=int(vI.y);
 uvec4 q0=F(0),q1=F(1),q2=F(2);vec4 a0=HF(q0.x,q0.y),a1=HF(q0.z,q0.w),a4=HF(q2.x,q2.y),a6=HF(q2.z,q2.w);int cd=int(a4.y+.5);bool prop=(cd&2)!=0;
#ifdef PLAIN
 const int sp=0;const bool fly=false,out5=false;
#else
#ifdef OUTSIDE
 int sp=cd>>2;const bool fly=false,out5=true;
#elif defined(LITE)
 int sp=cd>>2;bool fly=pt>=220,out5=pt==50||pt==51;
#else
 int sp=cd>>2;bool fly=pt>=220;const bool out5=false;
#endif
#endif
 vec3 Ng=normalize(vN),V=uEye-vP;float dist=length(V);V/=dist;
 vec3 dpx=dFdx(vP),dpy=dFdy(vP);
 if(!gl_FrontFacing)Ng=-Ng;
#ifdef PLAIN
 vec2 st=vU*a4.w;
#else
 vec4 a5=uintBitsToFloat(F(3)),a7=uintBitsToFloat(F(4));bool prn=a5.z>0.;vec2 st=prn?vU*unpackHalf2x16(F(4).w):vU*a4.w;
#endif
 vec3 base=a0.rgb,N=Ng;float metal=a0.w,rough=a1.x,ao=1.;int lay=int(a4.x);
 if(lay>=0){
  vec3 q=vec3(st.x,-st.y,float(lay));vec4 c,n;
  if((cd&1)==0){c=texture(tC0,q);n=texture(tN0,q);}else{c=texture(tC1,q);n=texture(tN1,q);}
  base*=c.rgb*a4.z;rough=clamp(mix(.55,n.b,uNrm)*a1.y+a1.x,.02,1.);if(prop)metal=n.a*uNrm;
#ifndef LITE
  vec2 du=dFdx(st),dv=dFdy(st);vec3 r1=cross(dpy,Ng),r2=cross(Ng,dpx);float sg=sign(dot(dpx,r1));
  vec3 T=(r1*du.x+r2*dv.x)*sg,B=(r1*du.y+r2*dv.y)*sg;float iv=inversesqrt(max(max(dot(T,T),dot(B,B)),1e-24));
  vec2 b=(n.xy*2.-1.)*a1.z*uNrm;float w=dot(b,b);
  if(!prop){float va=max(n.a-dot(n.xy*2.-1.,n.xy*2.-1.),0.)*a1.z*a1.z*uNrm;rough=sqrt(sqrt(min(1.,pow(rough,4.)+va*1.2)));}
  N=normalize((T*b.x+B*b.y)*iv+Ng*sqrt(max(1.-min(w,.9),.1)));
#endif
 }
#ifndef PLAIN
 if(prn){vec2 g=clamp(vU,0.,1.);g=vec2(g.x,1.-g.y);
  if(sp==2)base*=texture(tSp,vec2(g.x,1.-g.y)).rgb;
  else if(sp==11)base*=texture(tSp,vec2((g.x*.98+.01+(pt==220?uAirI.x:uAirI.y))/16.,1.-g.y)).rgb;
  else if(sp==12)base*=texture(tDy,vec2(g.x*.5+(pt==220?0.:.5),(784.+552.*g.y)/1344.)).rgb;
  else base*=texture(tPr,a5.xy+g*a5.zw).rgb;}
#endif
 vec3 mk=fly?vec3(0.,0.,1.):texture(tM,vL).rgb;if(out5)mk=vec3(0.,0.,vL.x);ao=mk.b;
 {vec4 a3=HF(q1.z,q1.w);if(a3.w>.5)base*=mix(vec3(1.),a3.rgb,mk.r);}
 {vec4 a2=HF(q1.x,q1.y);if(a2.w>-.5){float w=mk.g;
#ifndef LITE
  if(w>.02&&w<.98){float px=max(length(dpx),length(dpy));if(px<.004)w=mix(clamp((w+(chip(vP*230.)*.6+chip(vP*610.)*.4-.5)*.85-.5)*5.5+.5,0.,1.),w,smoothstep(.0012,.004,px));}   /* paint comes off in flakes: the mask says how much, the flakes say where */
#endif
base=mix(base,a2.rgb,w);if(a6.y<.01)metal=mix(metal,a2.w,w);}}
 float nv=clamp(dot(N,V),.03,1.);
#ifndef PLAIN
 if(sp==3){   /* the paper in the middle of the record, printed when the record is put on */
  vec2 q=vec2(uCD.y-vP.z,vP.x-uCD.x);float c=cos(uRec.x),n=sin(uRec.x);q=vec2(q.x*c-q.y*n,q.x*n+q.y*c)/.05;base*=texture(tDy,(384.+384.*vec2(q.x,-q.y)*.995)/vec2(2048.,1344.)).rgb;}
#endif
 /* light that was worked out beforehand */
 vec3 e0,e1,es;
 if(fly){e0=textureLod(tE,N,6.2).rgb*1.25;e1=es=vec3(0.);}   /* in the air there is nothing baked: the room's light from that side */
#ifdef OUTSIDE
 else e0=e1=es=vec3(0.);
#else
 else{e0=lit(0.,vL,uK0.xy);e1=lit(1.,vL,uK0.zw)*uLights;es=(lit(uSL.x,vL,uK1)*uSW.x+lit(uSL.y,vL,uK1)*uSW.y)*uSunC/26.;}
#endif
#ifndef LITE
 /* a bump turned to the window catches more of it, one turned away less */
 vec3 dw=normalize(vec3(clamp(vP.x,-2.,2.),1.25,2.75)-vP);
 float g0=dot(Ng,dw),kw=(.42+.58*max(dot(N,dw),0.))/(.42+.58*max(g0,0.)),kc=(1.6+dot(N,vec3(0.,1.,0.)))/(1.6+Ng.y);
 e0*=mix(1.,kw,smoothstep(-.05,.4,g0));e1*=kc;es*=kc;
#endif
 vec3 E=e0+e1+es;
#ifdef TVL
 /* the picture lights the corner it stands in */
 vec3 tp=vec3(0.);bool near=false;if(uTVp.x*uTVp.z>.01&&sp!=1){tp=tvc(vP);near=tp.z>-.4&&dot(tp,tp)<900.;if(near)E+=tvLight(tp,vec3(dot(N,SR),N.y,dot(N,SN)),uKit.x+.28)*uTVp.z;}
#endif
 /* outside: the glow of the disk ahead, and the ship's sunlit side behind, as far as each spot sees it */
 const vec3 HOLE=vec3(-.634,-.127,.761);float ship=vL.y*vL.y;
 if(out5)E=ao*(vec3(.012,.015,.021)+vec3(.55,.36,.22)*max(dot(N,HOLE),0.)*.42)+vec3(.62,.565,.50)*ship;
 vec3 F0=mix(vec3(.08*a1.w),base,metal),dif=base*(1.-metal),spec=vec3(0.);
 if(sp==1)rough=max(rough,.36);   /* the tube is etched: a lamp in it is a haze, not a line */
 float al=rough*rough;
 /* the sun itself */
 float nl=dot(N,uL),sg2=dot(Ng,uL);bool thru=a6.w>0.&&sg2<0.;if(thru){nl=max(-nl,0.);sg2=-sg2;}   /* a leaf lights up when the sun is behind it */
 if(nl>0.&&sg2>0.&&dot(uSunC,vec3(1.))>0.){float op=sunOpen(vP);if(op>.002){
#ifndef LITE
#ifndef NOSH
#ifdef OUTSIDE
  op*=outShade(vP,Ng,ign(gl_FragCoord.xy))*smoothstep(0.,.06,sg2);
#else
  op*=sunShade(vP,thru?-Ng:Ng,ign(gl_FragCoord.xy))*smoothstep(0.,.08,sg2);
#endif
#endif
#endif
  vec3 S=uSunC*op*nl;if(out5)S*=.3;if(thru)S*=a6.w*vec3(1.05,1.22,.42);E+=S/3.14159;
#ifndef LITE
  if(op>.001&&!thru){vec3 H=normalize(V+uL);float a2=min(1.,al+.011),vh=max(dot(V,H),0.);spec+=S*ggx(max(dot(N,H),0.),a2)*vis(nl,nv,a2)*(F0+(1.-F0)*pow(1.-vh,5.));}
#endif
 }}
#ifndef LITE
#ifndef PLAIN
 /* the follow spot */
 if(uSpot.w>.004){vec3 P=vec3(uSpot.x*.6,2.36,uSpot.z-1.15),d=vP-P;float dl=length(d);d/=dl;float c=smoothstep(.885,.972,dot(d,normalize(uSpot.xyz-P)));
  float n2=max(dot(N,-d),0.);if(c>0.){vec3 S=vec3(1.,.84,.62)*c*n2*uSpot.w*11./(1.+dl*dl);E+=S/3.14159*mix(.5,1.,ao);vec3 H=normalize(V-d);float a2=min(1.,al+.02);spec+=S*ggx(max(dot(N,H),0.),a2)*vis(n2,nv,a2)*F0;}}
#endif
 /* everything else the finish mirrors */
 {vec3 R=reflect(-V,N);float hz=clamp(1.+1.6*dot(R,Ng),0.,1.);R=normalize(mix(R,N,al*.35));vec2 ab=envB(rough,nv);
  float so=clamp(pow(nv+ao,exp2(-16.*rough-1.))-1.+ao,0.,1.)*hz*hz;
  float lum=dot(e0+e1+es,vec3(.2126,.7152,.0722));float fit=mix(1.,clamp(lum*3.2/(lum*1.4+.35),.12,1.25),smoothstep(.1,.6,rough));
  vec3 e=env(vP,R,rough);{float le=dot(e,vec3(.2126,.7152,.0722));e=mix(e,mix(vec3(1.),(e0+e1+es)/max(lum,1e-4),.10)*le,.95*smoothstep(.05,.22,rough)*step(.001,lum));}   /* a matt metal is lit by what is close to it, which the one picture of the room does not know; and the eye takes most of the colour out of that */
  if(out5)e=ao*(vec3(.008,.010,.015)+vec3(.62,.40,.24)*pow(max(dot(R,HOLE),0.),mix(24.,2.,rough))*mix(1.6,.5,rough))+vec3(.62,.565,.50)*mix(ship,ship*1.8*smoothstep(.15,-.45,R.z),.7)+E*.42*smoothstep(.12,.4,rough);
#ifdef TVL
  if(near&&tp.z>-.12){   /* and shows in whatever is polished: follow the ray to the screen */
   vec3 r=vec3(dot(R,SR),R.y,dot(R,SN));if(r.z<-.02){float t=(tp.z+.12)/-r.z,bl=t*(al*1.15+.02);vec2 h=(tp.xy+r.xy*t-vec2(0.,uKit.x+.28))/SH;vec2 m=smoothstep(vec2(1.)+bl/SH,vec2(1.)-bl/SH,abs(h));float w=m.x*m.y*uTVp.z;
    if(w>.002)e=mix(e,glowAt(h*.5+.5,clamp(log2(bl*132.+1.),0.,8.))*1.9,w);}}
#endif
#ifndef PLAIN
  if(sp==9){   /* a record: thousands of fine grooves, so whatever it mirrors is drawn out across them */
   vec2 q=vP.xz-uCD;float r=length(q);vec3 ra=vec3(q.x,0.,q.y)/max(r,1e-4);float px=length(vec2(length(dpx),length(dpy)));
   float gr=S(.0535,.0555,r)*S(.1452,.1436,r),gp=0.;
#define GAP(R) gp=max(gp,S(.0010+px,.0004,abs(r-R)));
   GAP(.0712)GAP(.0868)GAP(.0994)GAP(.1131)GAP(.1290)
   float k=gr*(1.-gp*.9),w=mix(.012,.30,k),id=floor(r*5200.),fn=h1(id*.37+floor(atan(q.y,q.x)*2.+id*.13)*7.1);fn=mix(fn,.5,S(.00008,.00035,px));vec3 s=vec3(0.);
   for(int i=-3;i<=3;i++){vec3 n=normalize(Ng+ra*(w*float(i)*.62+(fn-.5)*.10*k));s+=env(vP,reflect(-V,n),.14+.10*k)*exp(-float(i*i)*.22);}
   e=s/4.05*mix(1.,.72+.56*fn,k);base*=mix(1.6,1.,k);fit=1.;
   /* the sun on it: a bow tie of light through the middle */
   if(dot(uSunC,vec3(1.))>0.&&nl>0.){float op=sunOpen(vP);if(op>.01){op*=sunShade(vP,Ng,.5);vec3 H=normalize(V+uL),tg=vec3(-ra.z,0.,ra.x);float ax=mix(.05,.42,k),ay=.05,x=dot(H,ra)/ax,y=dot(H,tg)/ay,z=dot(H,Ng);float d=1./(3.14159*ax*ay*pow(x*x+y*y+z*z,2.));spec+=uSunC*op*nl*min(d,60.)*vis(nl,nv,.3)*.045*(.7+.6*fn);}}
   if(uRec.z>.004){float h=S(.0016,.0002,abs(r-uRec.y));spec+=uLab*h*uRec.z*.55;}}
#endif
  spec+=e*(F0*ab.x+ab.y)*so*fit;
  if(a6.x>0.){float f=.04+.96*pow(1.-clamp(dot(Ng,V),0.,1.),5.);vec3 r=reflect(-V,Ng);spec=mix(spec,env(vP,r,.09)*mix(.4,1.,ao),f*a6.x);}
  if(sp==1)spec*=mix(1.,.05,uTVp.x);   /* with a picture on it, the room shows less in the glass */
  if(a6.z>0.){float f=pow(1.-nv,3.);spec+=(base*1.6+.012)*f*a6.z*E*1.15;}}
#endif
 vec3 col=dif*E+spec;
 /* things that glow */
#ifndef PLAIN
 vec3 em=a7.rgb;
 if(sp>0){
  if(sp==1){   /* the television: the picture lies a little behind the glass */
   vec3 p=tvc(vP);vec3 rd=vec3(-dot(V,SR),-V.y,-dot(V,SN));vec2 q=(p.xy+rd.xy/max(-rd.z,.3)*.05-vec2(0.,uKit.x+.28))/SH;
#ifdef LITE
   em=glowAt(q*.5+.5,2.)*1.6;
#else
   q*=1.+.012*dot(q,q);vec2 u=q*.5/.985+.5;float ppl=1./max(fwidth(u.y)*240.,1e-4);em=tube(u,ppl)*(.62+.38*S(1.75,.7,dot(q,q)));em+=glowAt(u,3.2)*.05+glowAt(u,5.5)*.035;
   em*=S(1.03,.985,max(abs(q.x),abs(q.y)));
#endif
  }
  else if(sp==4){float id=floor(vP.z/.2)+(vP.x>0.?50.:0.),c=max(dot(Ng,V),0.);em*=(.35+.9*c*c)*(.86+.14*sin(uT*1.3+id*2.3))*uLights;}
  else if(sp==5)em*=mix(.012,1.,uLights);
  else if(sp==7){float c=max(dot(Ng,V),0.);em*=(1.05+.95*cos(3.*uT-vP.z*.3))*(.22+.95*c*c*c);}   /* a small lamp behind an amber lens: brightest where you look straight into it */
  else if(sp==8){vec2 g=clamp(vU,0.,1.);em*=texture(tPr,a5.xy+vec2(g.x,1.-g.y)*abs(a5.zw)).rgb*uVuK;}
  else if(sp==10){vec2 g=clamp(vU,0.,1.),z=(vec2(784.,0.)+vec2(g.x,1.-g.y)*vec2(512.,200.))/vec2(2048.,1344.);float a=texture(tDy,z).r,b=textureLod(tDy,z,3.6).r;em=vec3(.10,1.,.60)*(a*a*1.5+b*.16);}
  else if(sp==13)em=mix(vec3(2.6,.10,.05),em,step(.5,uTVp.x));
 }
 col+=em;
 if(uHov>.001)col+=(base*.35+.02)*pow(1.-clamp(dot(Ng,V),0.,1.),2.2)*uHov*uC;
#endif
#ifdef LITE
 o=vec4(min(col,60.),1.);
#else
 o=vec4(toLog(col),1.);
#endif
}`;
/* ---------- outside: the black hole. Light bends the same way all round the line to its middle, so the paths are worked out once,
   as a table (how far out a ray is after turning through an angle), and each pixel only looks up where its ray meets the disk ---------- */
const HOLEG=`
#define BH_D 35.
uniform highp sampler2D tB,tD;uniform float uE,uPx;uniform vec4 uBT;   /* critical angle, widest angle, widest turn, - */
float hp1(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float gasN(vec2 p,float per){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);float a=mod(i.y,per),b=mod(i.y+1.,per);
 vec4 q=fract(sin(vec4(i.x+a*57.,i.x+1.+a*57.,i.x+b*57.,i.x+1.+b*57.)*1.137)*43758.5453);
 return mix(mix(q.x,q.y,f.x),mix(q.z,q.w,f.x),f.y);}
float gas(float q,float ph,float t,float w){
 float om=1.75/pow(q,1.5),sum=0.,ws=0.;
 for(int k=0;k<2;k++){
  float fk=float(k),u=t/34.+.5*fk,cy=floor(u);u-=cy;
  float g=1.-abs(2.*u-1.),a=(ph-om*(u-.5)*34.)*.1591549+.37*cy+.5*fk;
  float sd=19.*fk+7.*mod(cy,9.);
  float wide=gasN(vec2(q*1.35+sd,a*7.),7.);
  float mid=gasN(vec2(q*4.6+wide*1.4+sd,a*11.),11.);
  float fine=mix(gasN(vec2(q*15.+mid*2.2+sd,a*13.),13.),.5,smoothstep(.03,.07,w));
  float hair=mix(gasN(vec2(q*41.+mid*3.+sd,a*17.),17.),.5,smoothstep(.011,.026,w));
  sum+=g*(.40*wide+.31*mid+.19*fine+.10*hair);ws+=g*g;}
 float v=(sum-.5)/sqrt(ws)+.5;return smoothstep(.2,.86,v);}
vec4 disk(float q,float ph,float t,float fac,float w){
 float in0=smoothstep(2.9-w*.5,3.35,q),out0=1.-smoothstep(5.6,10.4,q);
 float g=gas(q,ph,t,w),heat=clamp(3.05/q,0.,1.);heat*=heat;
 vec3 hue=mix(vec3(1.,.27,.055),vec3(1.,.56,.24),smoothstep(.08,.42,heat));
 hue=mix(hue,vec3(1.,.87,.69),smoothstep(.4,.98,heat));
 float body=in0*out0;
 return vec4(hue*body*pow(3./q,2.35)*(.16+1.75*g*g+.35*heat)*pow(fac,2.3)*1.9,body*(.34+.6*g));}
/* stars as points of light, a fraction of a pixel wide and faint or bright accordingly, thicker along a dim band */
vec3 stars(vec3 d,vec3 dx,vec3 dy,float dim){
 vec3 a=abs(d);vec2 q;float f;if(a.z>=a.x&&a.z>=a.y){q=d.xy/a.z;f=d.z>0.?1.:2.;}else if(a.x>=a.y){q=d.zy/a.x;f=d.x>0.?3.:4.;}else{q=d.xz/a.y;f=d.y>0.?5.:6.;}
 vec2 s=vec2(atan(d.z,d.x),d.y);float band=exp(-pow(d.y*3.+.3*sin(s.x*2.),2.))*(.5+.5*sin(s.x*5.+d.y*7.));vec3 c=vec3(0.);
 for(int L=0;L<3;L++){float g=L==0?17.:L==1?41.:96.;vec2 p=q*g,i=floor(p);float h=hp1(i+f*17.+float(L)*5.3);
  if(h>(L==2?.80-.22*band:.84)){vec2 w=.18+.64*vec2(hp1(i+f+3.7),hp1(i+f+9.1));vec2 jx,jy;if(f<2.5){jx=(dx.xy-q*dx.z*sign(d.z))/a.z;jy=(dy.xy-q*dy.z*sign(d.z))/a.z;}else if(f<4.5){jx=(dx.zy-q*dx.x*sign(d.x))/a.x;jy=(dy.zy-q*dy.x*sign(d.x))/a.x;}else{jx=(dx.xz-q*dx.y*sign(d.y))/a.y;jy=(dy.xz-q*dy.y*sign(d.y))/a.y;}
   float dt=jx.x*jy.y-jx.y*jy.x;vec2 z=(p-i-w)/g;vec2 sc=abs(dt)>1e-14?vec2(z.x*jy.y-z.y*jy.x,z.y*jx.x-z.x*jx.y)/dt:vec2(9.);float e=length(sc)/.85;float m=hp1(i+f*3.+1.3);
   vec3 tint=mix(vec3(1.,.80,.62),vec3(.72,.84,1.),hp1(i+f*7.+2.9));c+=tint*exp(-e*e)*(L==0?2.2:L==1?.75:.22)*(.10+m*m*m*m*2.6)*min(1.,.0011/uPx);}}
 return c*dim+(vec3(.022,.028,.046)*band*.16+vec3(.0006,.0008,.0016));}
float hx(float a){float c=uBT.x;return a<c?.5-.5*pow(1.-a/c,1./3.):.5+.5*pow(min((a-c)/(uBT.y-c),1.),1./3.);}
vec3 hole(vec3 rd){
 vec3 BR=normalize(cross(vec3(0.,1.,0.),AX)),BU=cross(AX,BR);vec3 l=vec3(dot(rd,BR),dot(rd,BU),dot(rd,AX));
 vec3 sx=dFdx(rd),sy=dFdy(rd);if(l.z<.45)return stars(rd,sx,sy,1.);
 vec3 e1=vec3(0.,sin(uE),cos(uE)),fw=-e1,rt=normalize(cross(fw,vec3(0.,1.,0.))),up=cross(rt,fw);
 vec3 v=normalize(fw*l.z+rt*l.x+up*l.y);float c=dot(v,fw);vec3 e2=v-fw*c;float s=length(e2);e2/=max(s,1e-6);float psi=atan(s,c),x=hx(psi);
 vec2 D=textureLod(tD,vec2(x,.5),0.).rg;vec3 col=vec3(0.);float tr=1.;
 float th=atan(-e1.y,e2.y)+3.14159265;
 bool go=true;
 for(int k=0;k<4;k++){if(go){float t=th+3.14159265*float(k);go=!(t>uBT.z||D.g<.5&&t>D.r);
  vec2 z=textureLod(tB,vec2(x,t/uBT.z),0.).rg;float z2=textureLod(tB,vec2(hx(psi+uPx),t/uBT.z),0.).r,hi=max(z.x,z2),lo=min(z.x,z2),ca=max(lo,.0955),cb=min(hi,.3636);go=go&&lo<1.&&hi>.01;
  if(go&&cb>=ca){float cv=min(1.,(cb-ca+1e-5)/(hi-lo+1e-5)),q=2./(ca+cb);vec3 er=cos(t)*e1+sin(t)*e2,et=cos(t)*e2-sin(t)*e1,w=normalize(et-er*(z.y/z.x));
   vec3 vo=cross(vec3(0.,1.,0.),er)*sqrt(.5/q);float fp=max(uPx*BH_D/max(abs(w.y),.04),1./ca-1./cb);
   vec4 dk=disk(q,atan(er.z,er.x),uT,1./(1.-clamp(dot(vo,-w),-.9,.9)),fp);col+=tr*dk.rgb*cv;tr*=1.-dk.a*cv;}}}
 if(tr>.004&&D.g<.5){vec3 w=cos(D.r)*e1+sin(D.r)*e2;w=BR*dot(w,rt)+BU*dot(w,up)+AX*dot(w,fw);
  /* how the sky is squeezed here: along the line to the hole and across it */
  float dp=textureLod(tD,vec2(hx(psi+.002),.5),0.).r-D.r;float ra=min(abs(dp/.002),40.),ta=abs(sin(D.r))/max(sin(psi),1e-4);
  vec3 er=normalize(BR*dot(e2,rt)+BU*dot(e2,up)+AX*dot(e2,fw)),et=cross(AX,er),wr=cross(normalize(cross(w,AX)+1e-9),w),wt=cross(w,wr);
  float a0=dot(sx,er),a1=dot(sx,et),b0=dot(sy,er),b1=dot(sy,et);
  col+=tr*stars(w,wr*a0*ra+wt*a1*ta,wr*b0*ra+wt*b1*ta,clamp(1.3/max(ra*ta,.05),0.,1.6));}
 return col;}`;
const SKYF=`#version 300 es
precision highp float;precision highp int;
in vec2 v;uniform vec2 uRes;uniform vec3 uEye,uFw,uRt,uUp;uniform float uT,uLights,uSky;uniform highp sampler2D tNz;
out vec4 o;
${LOGC}
${SUNG}
${HOLEG}
float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hp1(i),hp1(i+vec2(1.,0.)),f.x),mix(hp1(i+vec2(0.,1.)),hp1(i+vec2(1.,1.)),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*n2(p);p=p*2.03+vec2(1.7,9.2);a*=.5;}return s;}
mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}
/* rocks tumbling past, lit from behind by the disk, and now and then a ship crossing. They stay put while the ring turns */
vec4 debris(vec3 ro,vec3 ri){
 vec3 oi=spin(ro-vec3(0.,12.,0.),-PHI)+vec3(0.,12.,0.);if(ri.z<.05)return vec4(0.);
 float best=1e9,edge=1.;vec3 bn=vec3(0.),bc=vec3(0.);float seed=0.;
 for(int L=0;L<3;L++){float fl=float(L),zl=9.5+fl*5.,s=(zl-oi.z)/ri.z;
  vec2 dr=vec2(uT*(.2+.06*fl),uT*.035*(fl-1.))+fl*vec2(13.1,7.7);vec2 q=(oi+ri*s).xy+dr;float cs=8.;vec2 cell=floor(q/cs);
  float hs=hp1(cell*1.37+fl*5.1);if(hs>=.74){
  vec2 of=(.28+.44*vec2(hp1(cell+2.3+fl),hp1(cell+7.9+fl)))*cs;vec3 cen=vec3(cell*cs+of-dr,zl+(hp1(cell+4.4)-.5)*2.);float rad=.28+.42*hp1(cell+9.2+fl);
  for(int j=0;j<2;j++){float fj=float(j);vec3 cj=cen+(vec3(hp1(cell+fj*3.1),hp1(cell+fj*5.7+1.),hp1(cell+fj*7.3+2.))-.5)*rad*.55;float rj=rad*(.62+.3*hp1(cell+fj*11.));
   vec3 oc=oi-cj;float b=dot(oc,ri);if(dot(oc,oc)-b*b<rj*rj*1.7){float an=uT*.12*(fract((hs+fl)*7.3)-.5)*4.;vec3 cl=oc-ri*b,k3=cl;k3.xy*=rot(an);k3.yz*=rot(an*.7);k3/=rj;
    rj*=.86+.34*n2(k3.xy*1.6+k3.z+hs*9.)+.10*n2(k3.yx*5.+k3.z*3.+hs*5.);float dl=length(cl),px=max(-b,1.)*uPx,ev=clamp((rj-dl)/px+.5,0.,1.);
    if(ev>0.){float t=-b-sqrt(max(rj*rj-dl*dl,0.));if(t>0.&&t<best){best=t;bn=normalize(oc+ri*t);bc=cen;seed=hs+fl;edge=ev;}}}}}}
 {float zl=24.,s=(zl-oi.z)/ri.z;vec2 dr=vec2(uT*1.1,0.);vec2 q=(oi+ri*s).xy+dr;vec2 cs=vec2(70.,16.);vec2 cell=floor(q/cs);
  if(hp1(cell*3.3+.7)>.45){vec3 cen=vec3(cell*cs+vec2(.5,.35+.3*hp1(cell+1.))*cs-dr,zl);
   for(int j=0;j<2;j++){vec3 cc=cen+(j==0?vec3(0.):vec3(-2.,0.,0.)),ax=j==0?vec3(2.4,.3,.3):vec3(.6,.55,.55),oc=(oi-cc)/ax,rr=ri/ax;float a=dot(rr,rr),b=dot(oc,rr),c=dot(oc,oc)-1.,h=b*b-a*c;
    if(h>0.){float t=(-b-sqrt(h))/a;if(t>0.&&t<best){best=t;bn=normalize((oi+ri*t-cc)/(ax*ax));bc=cen;seed=-1.;edge=1.;}}}
   vec3 L1=cen+vec3(2.5,0.,0.),L2=cen+vec3(-1.4,.6,0.),L3=cen+vec3(.3,.36,0.),L4=cen+vec3(-2.75,0.,0.);
   float g1=1./(1.+pow(length(cross(L1-oi,ri))*8.,2.)),g2=1./(1.+pow(length(cross(L2-oi,ri))*8.,2.)),g3=1./(1.+pow(length(cross(L3-oi,ri))*12.,2.)),g4=1./(1.+pow(length(cross(L4-oi,ri))*3.5,2.));
   float blink=step(.5,fract(uT*.8)),strobe=step(.92,fract(uT*.55));vec3 lights=vec3(1.,.15,.1)*g1*blink+vec3(.2,1.,.4)*g2*blink+vec3(1.)*g3*strobe*2.+vec3(.35,.6,1.)*g4*.9;
   if(best>1e8)return vec4(lights*1.4,0.);if(seed<0.)return vec4(vec3(.02,.022,.026)+pow(1.-max(dot(bn,-ri),0.),3.)*vec3(.9,.55,.3)*.9+lights,1.);}}
 if(best>1e8)return vec4(0.);
 vec3 p=oi+ri*best,lp=p-bc;float ang=uT*.12*(fract(seed*7.3)-.5)*4.;lp.xy*=rot(ang);lp.yz*=rot(ang*.7);
 vec3 nn=normalize(bn+.75*(vec3(n2(lp.xy*4.),n2(lp.yz*4.+3.),n2(lp.zx*4.+7.))-.5)+.5*(vec3(n2(lp.xy*11.),n2(lp.yz*11.+5.),n2(lp.zx*11.+9.))-.5)+.35*(vec3(n2(lp.xy*31.),n2(lp.yz*31.+5.),n2(lp.zx*31.+9.))-.5));
 float gz=1.-max(dot(nn,-ri),0.),rim=gz*gz*gz*smoothstep(-.35,.75,dot(nn,AX));float al=.45+.9*n2(lp.xy*7.+lp.z*3.)*n2(lp.yz*19.+2.);
 return vec4((vec3(.020,.018,.017)+vec3(1.,.56,.24)*rim*1.5+vec3(.42,.52,.72)*.035*max(dot(nn,normalize(vec3(-.4,.5,-.75))),0.))*al,edge);}
vec3 dust(vec3 ro,vec3 ri){
 vec3 oi=spin(ro-vec3(0.,12.,0.),-PHI)+vec3(0.,12.,0.),acc=vec3(0.);if(ri.z<.05)return acc;
 for(int i=0;i<7;i++){float fi=float(i),z=3.4+fract(-uT*.035+fi/7.)*20.,s=(z-oi.z)/ri.z;vec2 q=(oi+ri*s).xy+vec2(fi*3.7,fi*1.3),cell=floor(q/1.3),f=q-cell*1.3;float hs=hp1(cell+fi*7.);
  vec2 of=vec2(hp1(cell+3.1+fi),hp1(cell+8.7+fi))*1.3;float r=max(.007,s*uPx*.8),b=smoothstep(r,0.,length(f-of))*step(.8,hs)*min(1.,.0001/(r*r)),fade=smoothstep(23.4,17.,z)*smoothstep(3.4,6.,z);acc+=b*fade*(.6+.9*hs)*vec3(1.,.82,.58);}
 return acc*.55*smoothstep(2.5,6.,length(ri.xy/ri.z-AX.xy/AX.z)*BH_D);}
void main(){
 vec2 uv=(gl_FragCoord.xy-.5*uRes)/uRes.y;vec3 rd=normalize(uFw+uRt*uv.x+uUp*uv.y),ro=uEye;
 vec3 ri=spin(rd,-PHI);
#ifndef LITE
 /* nothing but the window lets the outside in */
 if(ro.z<2.5){float s=(2.6-ro.z)/max(rd.z,.001);vec2 w=ro.xy+rd.xy*s-WM;if(rd.z<=.001||rrS(w,WH+.02,.6)>.02){o=vec4(toLog(vec3(.012)),1.);return;}}
#endif
 vec3 col=hole(ri);col=pow(max(col,0.),vec3(1.28))*1.5*uSky;
#ifndef LITE
 vec4 db=debris(ro,ri);col=mix(col,db.rgb,db.a)+db.rgb*(1.-db.a);col+=dust(ro,ri);
 float zg=2.6-ro.z;
 if(abs(zg)<.58){float zf=exp(-abs(zg)*8.);vec2 sh=ro.xy+rd.xy*zg/max(.18,rd.z);float fr=fbm(sh*vec2(42.,5.)),k=exp(-abs(rd.y-.24*rd.x-zg*2.)*14.),g=exp(-abs(rd.y-.24*rd.x-zg*2.-.08)*40.);col+=vec3(.37,.58,.84)*zf*(.022+.05*fr*(.25+k)+.36*k+.30*g);}
 if(ro.z<2.6&&rd.z>.1){   /* the pane gives a little of the room back */
  vec2 w=ro.xy+rd.xy*(2.6-ro.z)/rd.z;float rim=-rrS(w-WM,WH,.6),ed=1.-smoothstep(0.,.23,min(rim,abs(abs(w.x)-1.15)));float hz=fbm(w*vec2(9.,2.))*ed;
  col*=vec3(.955,.98,1.);col+=vec3(.12,.17,.25)*(.05*hz+.02*ed);}
 o=vec4(toLog(col),1.);
#else
 o=vec4(min(col,60.),1.);
#endif
}`;
/* ---------- lens and film ---------- */
const DOWNF=`#version 300 es
precision highp float;uniform sampler2D tS;uniform vec2 uPx,uPart;uniform float uFirst;in vec2 v;out vec4 o;
${LOGC}
vec3 T(vec2 d){return texture(tS,min(v*uPart+d*uPx,uPart-.5*uPx)).rgb;}
void main(){
 if(uFirst>.5){vec3 a=min(unLog(T(vec2(-1,-1))),30.),b=min(unLog(T(vec2(1,-1))),30.),c=min(unLog(T(vec2(-1,1))),30.),d=min(unLog(T(vec2(1,1))),30.);
  vec4 w=1./(1.+vec4(dot(a,vec3(.33)),dot(b,vec3(.33)),dot(c,vec3(.33)),dot(d,vec3(.33))));o=vec4((a*w.x+b*w.y+c*w.z+d*w.w)/dot(w,vec4(1.)),1.);return;}
 vec3 a=T(vec2(-2,-2)),b=T(vec2(0,-2)),c=T(vec2(2,-2)),d=T(vec2(-2,0)),e=T(vec2(0)),f=T(vec2(2,0)),g=T(vec2(-2,2)),h=T(vec2(0,2)),i=T(vec2(2,2)),j=T(vec2(-1,-1)),k=T(vec2(1,-1)),l=T(vec2(-1,1)),m=T(vec2(1,1));
 o=vec4(e*.125+(a+c+g+i)*.03125+(b+d+f+h)*.0625+(j+k+l+m)*.125,1.);}`;
const UPF=`#version 300 es
precision highp float;uniform sampler2D tS;uniform vec2 uPx;uniform vec3 uTint;in vec2 v;out vec4 o;
void main(){vec3 c=vec3(0.);for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){float w=(2.-abs(float(x)))*(2.-abs(float(y)));c+=texture(tS,v+vec2(x,y)*uPx).rgb*w;}o=vec4(c/16.*uTint,1.);}`;
const FILMF=`#version 300 es
precision highp float;precision highp sampler3D;
uniform sampler2D tS,tG;uniform sampler3D tU;uniform vec2 uRes,uSrc,uPart;uniform float uEv,uGlow,uSeed,uGrain,uSharp,uVig;in vec2 v;out vec4 o;
${LOGC}
vec3 film(vec3 c){vec3 x=(log2(max(c,1e-6)/.18)+11.)/18.;return texture(tU,clamp(x,0.,1.)*(39./40.)+.5/40.).rgb;}
float h3(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yzx+33.33);return fract((p.x+p.y)*p.z);}
void main(){
 vec2 e=1./uSrc,u=min(v*uPart,uPart-e*.5);vec3 c=texture(tS,u).rgb;
 if(uSharp>0.){vec2 l=uPart-e*.5;vec3 n=texture(tS,min(u+vec2(0.,e.y),l)).rgb,s=texture(tS,u-vec2(0.,e.y)).rgb,w=texture(tS,u-vec2(e.x,0.)).rgb,q=texture(tS,min(u+vec2(e.x,0.),l)).rgb;vec3 mn=min(c,min(min(n,s),min(w,q))),mx=max(c,max(max(n,s),max(w,q)));c=clamp(c+(4.*c-n-s-w-q)*uSharp,mn,mx);}
 c=unLog(c);c=mix(c,texture(tG,v).rgb,uGlow);
 vec2 d=(v-.5)*vec2(1.,uRes.y/uRes.x*1.2);c*=uEv*(1.-uVig*dot(d,d));
 c=film(c);
 float g=h3(vec3(gl_FragCoord.xy,uSeed))+h3(vec3(gl_FragCoord.xy+17.3,uSeed+3.))-1.;float l=dot(c,vec3(.3,.59,.11));
 o=vec4(c+g*(uGrain*(.35+l*(1.-l)*2.6)+1./255.),1.);}`;
/* ---------- putting the baked light together ---------- */
/* eight bits leave steps in slow gradients: average over neighbours that differ by no more than a step */
const DEC2=`#version 300 es
precision highp float;uniform sampler2D tS;uniform int uStep;out vec4 o;
void main(){ivec2 p=ivec2(gl_FragCoord.xy),m=textureSize(tS,0)-1;vec3 c=texelFetch(tS,p,0).rgb,s=vec3(0.),w=vec3(0.);
 for(int y=-2;y<=2;y++)for(int x=-2;x<=2;x++){vec3 a=texelFetch(tS,clamp(p+ivec2(x,y)*uStep,ivec2(0),m),0).rgb,k=max(vec3(0.),1.-abs(a-c)*255./1.7);k*=(3.-abs(float(x)))*(3.-abs(float(y)));s+=a*k;w+=k;}
 o=vec4(s/w,1.);}`;
const STACK=`#version 300 es
precision highp float;uniform sampler2D tS;uniform int uN,uAt,uVar;out vec4 o;
void main(){ivec2 p=ivec2(gl_FragCoord.xy);
#define P(i) texelFetch(tS,p+ivec2(0,(uAt+i)*uN),0).r
 vec4 a=vec4(P(0),P(1),P(2),uVar>0?0.:P(3));if(uVar>0){vec2 n=a.xy*2.-1.;a.w=min(1.,dot(n,n));}o=a;}`;
const BLURC=`#version 300 es
precision highp float;uniform samplerCube tS;uniform float uLod,uR;uniform vec3 uX,uY,uZ;in vec2 v;out vec4 o;
void main(){vec2 q=v*2.-1.;vec3 d=normalize(uZ+uX*q.x+uY*q.y),t=normalize(cross(abs(d.y)<.9?vec3(0.,1.,0.):vec3(1.,0.,0.),d)),b=cross(d,t);vec3 s=vec3(0.);float w=0.;
 for(int i=0;i<24;i++){float f=float(i)+.5,r=sqrt(f/24.),a=f*2.399963,k=exp(-r*r*2.);s+=textureLod(tS,d+(t*cos(a)+b*sin(a))*r*uR,uLod).rgb*k;w+=k;}o=vec4(s/w,1.);}`;
const DUSTV=`#version 300 es
void main(){gl_Position=vec4(0.);}`;

const CUBE=[[[1,0,0],[0,0,-1],[0,-1,0]],[[-1,0,0],[0,0,1],[0,-1,0]],[[0,1,0],[1,0,0],[0,0,1]],[[0,-1,0],[1,0,0],[0,0,-1]],[[0,0,1],[1,0,0],[0,-1,0]],[[0,0,-1],[-1,0,0],[0,-1,0]]];
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],unit=a=>{const l=Math.hypot(...a)||1;return a.map(v=>v/l)};
const lin=c=>c<=.04045?c/12.92:((c+.055)/1.055)**2.4;
/* ---------- where the moving pieces are. Matrices by columns; angles turn in the page's own numbers: about k, k x v ---------- */
const turn=(p,k,a,m=[0,0,0])=>{const c=Math.cos(a),n=Math.sin(a),t=1-c,[x,y,z]=k,R=[c+t*x*x,n*z+t*x*y,-n*y+t*x*z,0,-n*z+t*x*y,c+t*y*y,n*x+t*y*z,0,n*y+t*x*z,-n*x+t*y*z,c+t*z*z,0,0,0,0,1];
  for(let i=0;i<3;i++)R[12+i]=p[i]-(R[i]*p[0]+R[4+i]*p[1]+R[8+i]*p[2])+m[i];return R};
const times=(a,b)=>{const r=new Array(16);for(let i=0;i<4;i++)for(let j=0;j<4;j++)r[j*4+i]=a[i]*b[j*4]+a[4+i]*b[j*4+1]+a[8+i]*b[j*4+2]+a[12+i]*b[j*4+3];return r};
const shift=(x,y,z)=>[1,0,0,0,0,1,0,0,0,0,1,0,x,y,z,1],AWAY=shift(0,-20,0),STILL=shift(0,0,0);
export const SET={at:[-2.62,1.02,1.8],r:[.9048,0,.4259],n:[.4259,0,-.9048]};      /* the corner with the television: its right, and toward you */
export const DECK={base:Math.atan2(.110,-.225),rest:.80,disc:[2.78,1.0500,1.863],post:[2.89,1.067,1.638],arm:.262};   /* the turntable, in metres */
const HANDS=[304.77,57.81,170.53].map(d=>d*Math.PI/180);      /* how far past twelve each hand of the clock stands as modelled; turning the other way brings it to twelve */
const corner=(x,y,z)=>[0,1,2].map(i=>SET.r[i]*x+(i===1?y:0)+SET.n[i]*z);
/* paths of light round the hole: 1/r after turning through each angle, and which way the ray ends up going */
function bend(NX=768,NY=256,TMAX=3.3*Math.PI){
  const D=35,WIDE=1.12;
  const run=psi=>{   /* in the plane of the ray: x along the line from the hole to us */
    let x=D,y=0,vx=-Math.cos(psi),vy=Math.sin(psi),h=(x*vy-y*vx)**2,th=0;const T=[0],U=[1/D];let end=null,dir=0;
    for(let i=0;i<2600;i++){const r=Math.hypot(x,y);if(r<1){end='in';break}if(r>D*1.6&&x*vx+y*vy>0){end='out';break}
      const dt=(.06*r+.03)*.2,k=1.5*h/(r**5)*dt;vx-=k*x;vy-=k*y;const l=Math.hypot(vx,vy);vx/=l;vy/=l;const nx=x+vx*dt,ny=y+vy*dt;
      let d=Math.atan2(x*ny-y*nx,x*nx+y*ny);th+=d;x=nx;y=ny;T.push(th);U.push(1/Math.hypot(x,y));if(th>TMAX+.3)break}
    dir=Math.atan2(vy,vx);while(dir<th-Math.PI/2)dir+=2*Math.PI;return {T,U,end,dir}};
  let a=.03,b=.2;for(let i=0;i<40;i++){const m=(a+b)/2;run(m).end==='out'?b=m:a=m}const C=(a+b)/2;
  const tab=new Float32Array(NX*NY*2),def=new Float32Array(NX*2);
  for(let i=0;i<NX;i++){const s=(i+.5)/NX,w=2*s-1,psi=s<.5?C*(1-(-w)**3):C+(WIDE-C)*w**3,{T,U,end,dir}=run(Math.max(psi,1e-4));
    def[2*i]=end==='out'?dir:99;def[2*i+1]=end==='out'?0:1;let k=0;const n=T.length;
    for(let j=0;j<NY;j++){const t=(j+.5)/NY*TMAX;while(k<n-2&&T[k+1]<t)k++;const sl=(U[k+1]-U[k])/Math.max(T[k+1]-T[k],1e-9);let u=U[k]+(t-T[k])*sl;
      const o=2*(j*NX+i);tab[o]=Math.max(-.2,Math.min(1.6,u));tab[o+1]=Math.max(-4,Math.min(4,sl))}}
  return {tab,def,NX,NY,C,WIDE,TMAX}}

export function createRoom(gl,opt={}){
  const X=n=>gl.getExtension(n),FL=X('EXT_color_buffer_float'),AN=X('EXT_texture_filter_anisotropic'),PAR=X('KHR_parallel_shader_compile');X('EXT_color_buffer_half_float');
  if(!FL)return null;
  const T2=gl.TEXTURE_2D,TA=gl.TEXTURE_2D_ARRAY,small=!!opt.small,maxT=gl.getParameter(gl.MAX_TEXTURE_SIZE),aniso=AN?Math.min(opt.aniso||8,gl.getParameter(AN.MAX_TEXTURE_MAX_ANISOTROPY_EXT)):0;
  const sh=(t,s)=>{const o=gl.createShader(t);gl.shaderSource(o,s);gl.compileShader(o);return o};
  const prog=(vs,fs,def='')=>{const d=s=>unroll(s).replace('#version 300 es\n','#version 300 es\n'+def),p=gl.createProgram(),v=sh(gl.VERTEX_SHADER,d(vs)),f=sh(gl.FRAGMENT_SHADER,d(fs));gl.attachShader(p,v);gl.attachShader(p,f);gl.linkProgram(p);return {p,v,f,u:null}};
  const ready=P=>{if(P.u)return true;if(P.bad)return false;if(PAR&&!gl.getProgramParameter(P.p,PAR.COMPLETION_STATUS_KHR))return false;
    if(!gl.getProgramParameter(P.p,gl.LINK_STATUS)){P.bad=gl.getShaderInfoLog(P.v)||gl.getShaderInfoLog(P.f)||gl.getProgramInfoLog(P.p)||'link';console.error('room shader',P.bad);return false}
    P.u={};P.s={};let n=gl.getProgramParameter(P.p,gl.ACTIVE_UNIFORMS),unit=0;gl.useProgram(P.p);for(let i=0;i<n;i++){const a=gl.getActiveUniform(P.p,i),l=gl.getUniformLocation(P.p,a.name);if(!l)continue;P.u[a.name]=l;
      if([gl.SAMPLER_2D,gl.SAMPLER_CUBE,gl.SAMPLER_3D,gl.SAMPLER_2D_ARRAY,gl.SAMPLER_2D_SHADOW,gl.UNSIGNED_INT_SAMPLER_2D].includes(a.type)){P.s[a.name]=unit;gl.uniform1i(l,unit++)}}
    const ub=gl.getUniformBlockIndex(P.p,'Finish');if(ub!==gl.INVALID_INDEX)gl.uniformBlockBinding(P.p,ub,0);return true};
  const PG={out:prog(MESHV,MESHF,'#define OUTSIDE\n'),sky:prog(VSQ,SKYF),depth:prog(DEPTHV,IDF),film:prog(VSQ,FILMF),down:prog(VSQ,DOWNF),up:prog(VSQ,UPF),stack:prog(VSQ,STACK),plain:prog(MESHV,MESHF,'#define PLAIN\n'),plainT:prog(MESHV,MESHF,'#define PLAIN\n#define TVL\n'),mesh:prog(MESHV,opt.dbg?MESHF.replace('#ifdef LITE\n o=vec4(min(col,60.),1.);',opt.dbg+'\n#ifdef LITE\n o=vec4(min(col,60.),1.);'):MESHF,'#define TVL\n'+(opt.def?opt.def.split(',').map(x=>'#define '+x+'\n').join(''):'')),lite:prog(MESHV,MESHF,'#define LITE\n'),skyL:prog(VSQ,SKYF,'#define LITE\n'),d2:prog(VSQ,DEC2),blur:prog(VSQ,BLURC)},FIRST=['out','sky','depth','film','down','up','stack'];
  const built=(which=Object.keys(PG))=>{let ok=true;for(const k of which){if(!ready(PG[k])){if(PG[k].bad)throw Error(k+': '+PG[k].bad);ok=false}}return ok};
  const empty=gl.createVertexArray();
  const bind=(P,n,t,target=T2)=>{const k=P.s[n];if(k===undefined)return;gl.activeTexture(gl.TEXTURE0+k);gl.bindTexture(target,t);if(n==='tSd')gl.bindSampler(k,rawS);else gl.bindSampler(k,null)};
  const rawS=gl.createSampler();gl.samplerParameteri(rawS,gl.TEXTURE_MIN_FILTER,gl.NEAREST);gl.samplerParameteri(rawS,gl.TEXTURE_MAG_FILTER,gl.NEAREST);gl.samplerParameteri(rawS,gl.TEXTURE_COMPARE_MODE,gl.NONE);
  const U=(P,o)=>{for(const k in o){const l=P.u[k];if(l==null)continue;const v=o[k];if(typeof v==='number')gl.uniform1f(l,v);else if(v.length===16)gl.uniformMatrix4fv(l,false,v);else gl['uniform'+v.length+'fv'](l,v)}};
  const par=(t,min,mag,wrap)=>{gl.texParameteri(t,gl.TEXTURE_MIN_FILTER,min);gl.texParameteri(t,gl.TEXTURE_MAG_FILTER,mag);gl.texParameteri(t,gl.TEXTURE_WRAP_S,wrap);gl.texParameteri(t,gl.TEXTURE_WRAP_T,wrap)};
  const tex=(w,h,f,lv=1,min=gl.LINEAR,wrap=gl.CLAMP_TO_EDGE)=>{const t=gl.createTexture();gl.activeTexture(gl.TEXTURE0);gl.bindTexture(T2,t);gl.texStorage2D(T2,lv,f,w,h);par(T2,min,min===gl.NEAREST?gl.NEAREST:gl.LINEAR,wrap);return t};
  const fbo=t=>{const f=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,f);if(t)gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,T2,t,0);return f};
  const quad=()=>{gl.bindVertexArray(empty);gl.drawArrays(gl.TRIANGLES,0,3)};
  const A={up:[]};let M=null,geo=null,yard=null,loaded=false,bumps=false,nrm=0,nrmT=0;
  /* ---------- loading ----------
     In two goes. open(): the little there is to see from outside the window, so that the way in can begin. rest(): the room, fetched while the view outside is
     already alive, and handed to the GPU in small helpings between the pictures, so that none of them comes late. */
  let base='',tj=null,lj=null,calm=false,dish=0,line=Promise.resolve();const had=[0,0],tell=[null,null],ahead=new Map();
  const wait=ms=>new Promise(f=>setTimeout(f,ms));
  const nap=()=>new Promise(f=>{let d=false;const go=()=>{if(!d){d=true;f()}};requestAnimationFrame(()=>setTimeout(go,0));setTimeout(go,60)});      /* until the next picture is on its way; a page nobody looks at gets none, so not for ever */
  const serve=(mb,fn)=>{const p=line.then(async()=>{if(calm&&dish>0&&dish+mb>6){await nap();dish=0}dish+=mb;return fn()});line=p.catch(()=>{});return p};
  /* a file, and how far along it is; a line that drops is tried again */
  const get=n=>{const p=ahead.get(n);if(p){ahead.delete(n);return p}return fetched(n,0)};
  async function fetched(n,w){for(let k=1;;k++){let got=0;try{const E=opt.early,e=E?.[n];if(e)delete E[n];      /* the page may have sent for it already */
    const r=e&&await e||await fetch(base+n);if(!r.ok)throw Object.assign(Error(n+' '+r.status),{no:r.status<500});
    if(!r.body)return await r.blob();const rd=r.body.getReader(),c=[];for(;;){const {done,value}=await rd.read();if(done)break;c.push(value);got+=value.length;had[w]+=value.length;tell[w]?.(had[w])}
    return new Blob(c,{type:r.headers.get('content-type')||''})}catch(e){had[w]-=got;if(e.no||k>3)throw e;await wait(500*k*k)}}}
  const json=async n=>JSON.parse(await (await get(n)).text());
  const RAW={premultiplyAlpha:'none',colorSpaceConversion:'none'},pic=async n=>createImageBitmap(await get((small?'s/':'')+n),RAW);      /* s/: the same at half size, for phones */
  const compiled=async which=>{while(!built(which))await wait(12)};
  /* a big picture goes over a strip at a time: a whole one is a tenth of a second in which nothing else moves */
  const over=async(t,b,f=gl.RGBA)=>{const w=b.width,h=b.height,n=calm?Math.max(1,Math.ceil(w*h/9e5)):1,s=Math.ceil(h/n);
    if(n>1&&A.rows===undefined)await serve(.1,()=>A.rows=rows());
    if(n<2||!A.rows)return serve(w*h*4e-6,()=>{gl.activeTexture(gl.TEXTURE0);gl.bindTexture(T2,t);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);gl.texSubImage2D(T2,0,0,0,f,gl.UNSIGNED_BYTE,b)});
    for(let y=0;y<h;y+=s){const k=Math.min(s,h-y);await serve(w*k*4e-6,()=>{gl.activeTexture(gl.TEXTURE0);gl.bindTexture(T2,t);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);gl.pixelStorei(gl.UNPACK_SKIP_ROWS,y);gl.texSubImage2D(T2,0,0,y,w,k,f,gl.UNSIGNED_BYTE,b);gl.pixelStorei(gl.UNPACK_SKIP_ROWS,0)})}};
  /* can this browser take a strip out of a picture? Asked once, with a small one */
  function rows(){try{const c=new OffscreenCanvas(1,4),x=c.getContext('2d');x.fillStyle='#000';x.fillRect(0,0,1,4);x.fillStyle='#fff';x.fillRect(0,2,1,1);const b=c.transferToImageBitmap(),t=tex(1,1,gl.RGBA8,1,gl.NEAREST),q=new Uint8Array(4);while(gl.getError());
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);gl.pixelStorei(gl.UNPACK_SKIP_ROWS,2);gl.texSubImage2D(T2,0,0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,b);gl.pixelStorei(gl.UNPACK_SKIP_ROWS,0);const f=fbo(t);gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,q);gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.deleteFramebuffer(f);gl.deleteTexture(t);return !gl.getError()&&q[0]>200}catch(e){gl.pixelStorei(gl.UNPACK_SKIP_ROWS,0);return false}}
  const colour=(L,i,j,n)=>pic(`c_${L[j].n}.avif`).then(b=>fit(b,n)).then(b=>serve(n*n*4e-6,()=>{gl.activeTexture(gl.TEXTURE0);gl.bindTexture(TA,A['C'+i]);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);gl.texSubImage3D(TA,0,0,0,j,n,n,1,gl.RGBA,gl.UNSIGNED_BYTE,b);b.close?.();done('C',i)}));
  const relief=(L,i,j,n)=>pic(`n_${L[j].n}.avif`).then(b=>small?fit(b,n,n*L[j].planes):b).then(b=>serve(n*n*4e-6,()=>{const t=grey(b);into(A['N'+i],j,n,()=>{const P=PG.stack;gl.useProgram(P.p);bind(P,'tS',t);gl.uniform1i(P.u.uN,n);gl.uniform1i(P.u.uAt,0);gl.uniform1i(P.u.uVar,L[j].prop?0:1);quad()});gl.deleteTexture(t);done('N',i)}));
  const SIZES=small?[512,256]:[1024,512],shelf=()=>[['big',0],['small',1]].flatMap(([k,i])=>tj[k].map((e,j)=>[tj[k],i,j,SIZES[i]]));
  async function open(dir,progress){
    base=dir;const DUE=7e5;tell[0]=n=>progress?.(Math.min(1,n/DUE));
    const jo=Promise.all(['mesh.json','tiles.json','lights.json'].map(json)),mo=get('out.bin'),lu=get('lut.png'),cp=compiled(FIRST);for(const p of [mo,lu,cp])p.catch(()=>{});
    [M,tj,lj]=await jo;table(M,tj);
    geo={vao:null,rg:[],sets:[[],[]],B0:M.box[0],B1:M.box[1],C0:M.boxo[0],C1:M.boxo[1],piv:new Float32Array([60,61,62,63,64,65].flatMap(k=>M.piv?.[k]||[0,0,0])),P:M.piv||{},rig:M.rig||[]};
    [['big',0],['small',1]].forEach(([k,i])=>{const n=SIZES[i],lv=Math.log2(n)+1,d=tj[k].length;A['C'+i]=arr(n,d,gl.SRGB8_ALPHA8,lv);A['N'+i]=arr(n,d,gl.RGBA8,lv);A['leftC'+i]=A['leftN'+i]=d});
    const K=n=>[Math.log2(1+lj[n].max*lj[n].k),1/lj[n].k];A.k0=[...K('L0'),...K('L1')];A.k1=K('S0');A.LA=null;
    {const b=bend(),t=A.bt=tex(b.NX,b.NY,gl.RG16F,1);gl.texSubImage2D(T2,0,0,0,b.NX,b.NY,gl.RG,gl.FLOAT,b.tab);A.bd=tex(b.NX,1,gl.RG16F,1);gl.texSubImage2D(T2,0,0,0,b.NX,1,gl.RG,gl.FLOAT,b.def);A.bk=[b.C,b.WIDE,b.TMAX,0]}
    {const t=A.black=tex(1,1,gl.RGBA8,1);gl.texSubImage2D(T2,0,0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array([0,0,0,255]))}
    targets();
    /* the truss: its shape, and the one finish it wears */
    const coat=shelf().filter(([L,,j])=>L[j].n==='paint'),paint=cp.then(()=>Promise.all(coat.flatMap(a=>[colour(...a),relief(...a)])));
    const zo=await mo,zl=await lu;for(const n of ['mesh.bin',...['L0.avif','L1.avif','S0.avif','S1.avif','mask.avif','prints.avif',...shelf().filter(([L,,j])=>L[j].n!=='paint').map(([L,,j])=>`c_${L[j].n}.avif`)].map(n=>(small?'s/':'')+n)]){const p=fetched(n,1);p.catch(()=>{});ahead.set(n,p)}
    await Promise.all([mesh(zo,M.out).then(g=>yard=g),film0(zl),paint]);for(const [,i] of coat){mips3(A['C'+i]);mips3(A['N'+i])}
    A.coat=new Set(coat.map(([,i,j])=>i+':'+j));return R}
  /* progress: 0 to 1; softly: there are pictures going on meanwhile. Resolves when the room can be drawn; R.full when the last of it is there too */
  async function rest(progress,softly,when){
    calm=!!softly;const due=M.bytes?.[small?1:0]||6e6;tell[1]=n=>progress?.(Math.min(1,n/due));
    const todo=shelf().filter(([,i,j])=>!A.coat.has(i+':'+j)),up=compiled();up.catch(()=>{});
    const light=(n,i)=>pic(n+'.avif').then(async b=>{await up;const w=b.width,t=await serve(2,()=>{if(!A.LA){A.LA=arr(w,6,gl.RGB10_A2,2);gl.texParameteri(TA,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(TA,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);if(aniso)gl.texParameterf(TA,AN.TEXTURE_MAX_ANISOTROPY_EXT,1)}return tex(w,w,gl.RGBA8,1,gl.NEAREST)});
      await over(t,b);b.close?.();return serve(6,()=>{smooth(t,w,i);A.up[i]=inside?performance.now():-1e9})});
    const jobs=[get('mesh.bin').then(b=>mesh(b,M)).then(g=>Object.assign(geo,g)),...todo.map(a=>colour(...a)),
      pic('prints.avif').then(async b=>{const t=await serve(2,()=>{const t=tex(b.width,b.height,gl.SRGB8_ALPHA8,5,gl.LINEAR_MIPMAP_LINEAR);if(aniso)gl.texParameterf(T2,AN.TEXTURE_MAX_ANISOTROPY_EXT,aniso);return t});await over(t,b);b.close?.();await serve(6,()=>mips(t));A.pr=t}),
      pic('mask.avif').then(async b=>{const t=await serve(2,()=>tex(b.width,b.height,gl.RGBA8,2,gl.LINEAR_MIPMAP_LINEAR));await over(t,b);b.close?.();await serve(6,()=>mips(t));A.M=t}),
      ...['L0','L1','S0','S1'].map(light)];
    await Promise.all([up,...jobs]);
    /* the other half of the sun's round comes up only later, unless it has been a long wait; and what the bumps do is seen only close to: they follow */
    const a=phi((when?.()??5)+3),half=[[Math.cos(a)<0,'S2',4],[Math.sin(a)<0,'S3',5]],lit=now=>Promise.all(half.filter(x=>x[0]===now).map(x=>light(x[1],x[2])));
    await lit(true);await serve(8,()=>mips3(A.LA));loaded=true;
    R.full=(async()=>{await lit(false);await serve(8,()=>mips3(A.LA));await Promise.all(todo.map(a=>relief(...a)));bumps=true;R.fresh=true})();R.full.catch(()=>{});return R}
  const fit=async(b,w,h=w)=>b.width===w&&b.height===h?b:createImageBitmap(b,{resizeWidth:w,resizeHeight:h,resizeQuality:'high'});
  const arr=(n,d,f,lv)=>{const t=gl.createTexture();gl.activeTexture(gl.TEXTURE0);gl.bindTexture(TA,t);gl.texStorage3D(TA,lv,f,n,n,d);par(TA,lv>1?gl.LINEAR_MIPMAP_LINEAR:gl.LINEAR,gl.LINEAR,lv>1?gl.REPEAT:gl.CLAMP_TO_EDGE);if(aniso&&lv>1)gl.texParameterf(TA,AN.TEXTURE_MAX_ANISOTROPY_EXT,f===gl.RGBA8?Math.min(3,aniso):aniso);return t};
  const mips3=t=>{gl.activeTexture(gl.TEXTURE0);gl.bindTexture(TA,t);gl.generateMipmap(TA)},done=(k,i)=>{if(--A['left'+k+i]===0)mips3(A[k+i])};
  /* the film curve, as a cube of colours */
  const film0=z=>createImageBitmap(z,RAW).then(b=>{const n=40,c=new OffscreenCanvas(b.width,b.height),x=c.getContext('2d',{willReadFrequently:true});x.drawImage(b,0,0);const d=x.getImageData(0,0,n*n,n).data,q=new Uint8Array(n*n*n*4);
        for(let z=0;z<n;z++)for(let y=0;y<n;y++)for(let i=0;i<n;i++){const s=((n-1-y)*n*n+z*n+i)*4,o=(z*n*n+y*n+i)*4;q[o]=d[s];q[o+1]=d[s+1];q[o+2]=d[s+2];q[o+3]=255}
        {const ax=[];for(let i=0;i<n;i++)ax.push(q[(i*n*n+i*n+i)*4+1]/255);A.inv=Array.from({length:17},(_,k)=>{const y=Math.min(k/16,.965);let i=0;while(i<n-2&&ax[i+1]<y)i++;const f=Math.max(0,Math.min(1,(y-ax[i])/Math.max(ax[i+1]-ax[i],1e-4)));return k?.18*2**((i+f)/(n-1)*18-11):0})}
        A.lut=gl.createTexture();gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_3D,A.lut);gl.texStorage3D(gl.TEXTURE_3D,1,gl.RGBA8,n,n,n);par(gl.TEXTURE_3D,gl.LINEAR,gl.LINEAR,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_3D,gl.TEXTURE_WRAP_R,gl.CLAMP_TO_EDGE);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);gl.texSubImage3D(gl.TEXTURE_3D,0,0,0,0,n,n,n,gl.RGBA,gl.UNSIGNED_BYTE,q)});
  const mips=t=>{gl.activeTexture(gl.TEXTURE0);gl.bindTexture(T2,t);gl.generateMipmap(T2)};
  const grey=b=>{const t=tex(b.width,b.height,gl.R8,1,gl.NEAREST);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);gl.pixelStorei(gl.UNPACK_ALIGNMENT,1);gl.texSubImage2D(T2,0,0,0,gl.RED,gl.UNSIGNED_BYTE,b);gl.pixelStorei(gl.UNPACK_ALIGNMENT,4);b.close?.();return t};
  const flat=()=>{gl.disable(gl.DEPTH_TEST);gl.disable(gl.BLEND);gl.disable(gl.CULL_FACE);gl.disable(gl.SCISSOR_TEST);gl.depthMask(true);gl.colorMask(true,true,true,true)};
  const into=(t,layer,n,fn)=>{const f=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,f);gl.framebufferTextureLayer(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,t,0,layer);gl.viewport(0,0,n,n);flat();fn();gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.deleteFramebuffer(f)};
  const to2=(t,n,fn)=>{const f=fbo(t);gl.viewport(0,0,n,n);flat();fn();gl.colorMask(true,true,true,true);gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.deleteFramebuffer(f)};
  function smooth(t,n,at){const mid=()=>tex(n,n,gl.RGB10_A2,1,gl.NEAREST),a=mid(),c=mid(),P=PG.d2;
    const go=(from,k)=>()=>{gl.useProgram(P.p);bind(P,'tS',from);gl.uniform1i(P.u.uStep,k);quad()};to2(a,n,go(t,1));to2(c,n,go(a,3));into(A.LA,at,n,go(c,7));for(const x of [t,a,c])gl.deleteTexture(x)}
  /* one row per property, one column per finish */
  const odd=new Uint8Array(256),f32=new Float32Array(1),u32=new Uint32Array(f32.buffer),half=v=>{f32[0]=v;const b=u32[0],s=b>>>16&32768,e=(b>>>23&255)-112,m=b&8388607;return e<=0?s:e>=31?s|31743:(s|e<<10|m>>>13)+(m>>>12&1)};
  function table(mj,tj){const n=mj.mats.length,D=new Float32Array(128*8*4),D2=new Float32Array(n*4),at={};if(n>128)throw Error('too many finishes');tj.big.forEach((e,j)=>at[e.n]=[j,0,e.prop]);tj.small.forEach((e,j)=>at[e.n]=[j,1,e.prop]);const neutral=new Set(['paint','tread','velvet','waffle','weave','wool','pile','leather','grain']);
    const SPC={crt:1,spines:2,label:3,bulb:4,bar:5,lampbulb:6,beacon:7,vu:8,vinyl:9,led:10,spinea:11,tface:12,tled:13};
    mj.mats.forEach((s,i)=>{const put=(r,...v)=>v.forEach((x,k)=>D[(i*8+r)*4+k]=x),pk=s.prop?s.prop.c.split('/').pop().replace('_diff_1k.jpg',''):s.tile,a=pk&&at[pk],pr=s.print||s.emap,rc=pr&&tj.prints.at[pr];
      const leaf=/_leaves$/.test(s.name);   /* waxy, not wet, and thin enough for light */
      put(0,...s.tint,s.metal);put(1,leaf?.16:s.prop?0:s.rough??(s.tile?0:.5),leaf?.8:s.prop?1:s.rs,s.bump,/^(tface|spinea|spines)$/.test(s.name)?.25:s.spec);put(2,...s.wearc,s.wear?Math.max(s.metal,s.wearm):s.nap?s.metal:-1);put(3,...s.dirtc.map(v=>Math.min(1,v*3)),s.dirt&&!s.prop?1:0);
      put(4,a?a[0]:-1,(a?a[1]:0)+(s.prop?2:0)+4*(SPC[s.name]||0),s.prop?1:neutral.has(s.tile)?2:1,s.prop?1:1/s.size);
      const W=tj.prints.w,Hh=tj.prints.h;if(rc)put(5,rc[0]/W,rc[1]/Hh,(s.print?1:-1)*rc[2]/W,rc[3]/Hh);else if(s.print==='spines')put(5,0,0,1,1);
      put(6,s.psize?s.psize[0]/s.size:1,s.psize?s.psize[1]/s.size:1,s.coat,s.nap||0);put(7,...(s.emit?s.emit.map(v=>v*s.es):[0,0,0]),s.sheen);D2.set([...s.ulo,...s.usz],i*4);odd[i]=SPC[s.name]||s.print||s.emap||s.emit?1:0});
    A.mat=tex(n,1,gl.RGBA32F,1,gl.NEAREST);gl.texSubImage2D(T2,0,0,0,n,1,gl.RGBA,gl.FLOAT,D2);A.fin=gl.createBuffer();gl.bindBuffer(gl.UNIFORM_BUFFER,A.fin);{const Q=new Uint32Array(128*5*4),fq=new Float32Array(Q.buffer),two=(a,b)=>half(a)|half(b)<<16;for(let i=0;i<n;i++){const d=(r,k)=>D[(i*8+r)*4+k],o=i*20;for(let r=0;r<4;r++){Q[o+r*2]=two(d(r,0),d(r,1));Q[o+r*2+1]=two(d(r,2),d(r,3))}Q[o+8]=two(d(4,0),d(4,1));Q[o+9]=two(d(4,2),d(4,3));Q[o+10]=two(d(6,2),d(6,3));Q[o+11]=two(d(7,3),/_leaves$/.test(mj.mats[i].name)?.55:0);for(let k=0;k<4;k++)fq[o+12+k]=d(5,k);for(let k=0;k<3;k++)fq[o+16+k]=d(7,k);Q[o+19]=two(d(6,0),d(6,1))}gl.bufferData(gl.UNIFORM_BUFFER,Q,gl.STATIC_DRAW)};gl.bindBuffer(gl.UNIFORM_BUFFER,null)}
  /* the file of a mesh back into corners and triangles. Runs by itself in a worker, so it may use nothing from out here. The triangles that need the whole of the big program come last */
  const undo=async(z,n,ni,ranges,odd)=>{const raw=new Uint8Array(await new Response(z.stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()),V=new ArrayBuffer(n*20),u16=new Uint16Array(V),i16=new Int16Array(V),u8=new Uint8Array(V);let p=0;
    const slot=[0,1,2,4,5,6,7,8,9];for(let k=0;k<9;k++){const lo=p,hi=p+n;p+=2*n;let a=0;for(let i=0;i<n;i++){const z=raw[lo+i]|raw[hi+i]<<8;a=(a+((z>>>1)^-(z&1)))&65535;if(k===3||k===4)i16[i*10+slot[k]]=(a-512)*64;else u16[i*10+slot[k]]=a}}
    for(let k=0;k<3;k++){let a=0;for(let i=0;i<n;i++){a=(a+raw[p+i])&255;if(k<2)u8[i*20+6+k]=a}p+=n}
    const I=new Uint32Array(ni);let hw=0;for(let i=0;i<ni;i++){const d=raw[p+i]|raw[p+ni+i]<<8|raw[p+2*ni+i]<<16,x=hw-d;I[i]=x;if(x===hw)hw++}
    const J=new Uint32Array(ni),rg=[...ranges].sort((a,b)=>(a[0]<2)-(b[0]<2)||a[1]-b[1]),sets=[[],[]];hw=0;
    for(const w of [0,1])for(const [k,f,c] of rg){const at=hw;for(let i=f;i<f+c;i+=3){const v=I[i]*20,q=u8[v+7],o=odd[u8[v+6]]||q===50||q===51||q>=220?1:0;if(o===w){J[hw]=I[i];J[hw+1]=I[i+1];J[hw+2]=I[i+2];hw+=3}}if(hw>at)sets[w].push([k,at,hw-at])}
    return {V,J,sets}};
  const aside=(...a)=>new Promise((ok,no)=>{const u=URL.createObjectURL(new Blob(['const undo='+undo+';onmessage=e=>undo(...e.data).then(r=>postMessage(r,[r.V,r.J.buffer]),x=>postMessage({bad:String(x)}))'],{type:'text/javascript'})),w=new Worker(u),end=()=>{w.terminate();URL.revokeObjectURL(u)};
    w.onmessage=e=>{end();e.data.bad?no(Error(e.data.bad)):ok(e.data)};w.onerror=e=>{end();no(Error('worker'))};w.postMessage(a)});
  async function mesh(z,m){const a=[z,m.nv,m.ni,m.ranges,odd];let r;try{r=await aside(...a)}catch(e){r=await undo(...a)}
    const g={vao:gl.createVertexArray(),rg:[...r.sets[0],...r.sets[1]],sets:r.sets},B=gl.createBuffer(),E=gl.createBuffer(),jobs=[];
    const send=(t,b,d)=>{const u=new Uint8Array(d),n=2<<20;jobs.push(serve(1,()=>{gl.bindVertexArray(g.vao);gl.bindBuffer(t,b);gl.bufferData(t,u.length,gl.STATIC_DRAW);gl.bindVertexArray(null)}));
      for(let i=0;i<u.length;i+=n)jobs.push(serve(3,()=>{gl.bindVertexArray(g.vao);gl.bindBuffer(t,b);gl.bufferSubData(t,i,u,i,Math.min(n,u.length-i));gl.bindVertexArray(null)}))};
    send(gl.ARRAY_BUFFER,B,r.V);send(gl.ELEMENT_ARRAY_BUFFER,E,r.J.buffer);await Promise.all(jobs);
    gl.bindVertexArray(g.vao);gl.bindBuffer(gl.ARRAY_BUFFER,B);const at=(l,s,t,nrm,o)=>{gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,s,t,nrm,20,o)};
    at(0,3,gl.UNSIGNED_SHORT,true,0);gl.enableVertexAttribArray(1);gl.vertexAttribIPointer(1,2,gl.UNSIGNED_BYTE,20,6);at(2,2,gl.SHORT,true,8);at(3,2,gl.UNSIGNED_SHORT,true,12);at(4,2,gl.UNSIGNED_SHORT,true,16);gl.bindVertexArray(null);return g}
  /* ---------- buffers ---------- */
  const SM=small?1024:2048,CN=small?128:256;let ms=null,out=null,glow=[],RW=0,RH=0,PW=0,PH=0;
  function targets(){
    A.sh=tex(SM,SM,gl.DEPTH_COMPONENT24,1,gl.LINEAR);gl.texParameteri(T2,gl.TEXTURE_COMPARE_MODE,gl.COMPARE_REF_TO_TEXTURE);gl.texParameteri(T2,gl.TEXTURE_COMPARE_FUNC,gl.LEQUAL);A.shF=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,A.shF);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,T2,A.sh,0);gl.drawBuffers([gl.NONE]);gl.readBuffer(gl.NONE);
    A.so=tex(2048,512,gl.DEPTH_COMPONENT24,1,gl.LINEAR);gl.texParameteri(T2,gl.TEXTURE_COMPARE_MODE,gl.COMPARE_REF_TO_TEXTURE);gl.texParameteri(T2,gl.TEXTURE_COMPARE_FUNC,gl.LEQUAL);A.soF=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,A.soF);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,T2,A.so,0);gl.drawBuffers([gl.NONE]);gl.readBuffer(gl.NONE);
    const cube=(n,lv)=>{const t=gl.createTexture();gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_CUBE_MAP,t);gl.texStorage2D(gl.TEXTURE_CUBE_MAP,lv,gl.R11F_G11F_B10F,n,n);par(gl.TEXTURE_CUBE_MAP,gl.LINEAR_MIPMAP_LINEAR,gl.LINEAR,gl.CLAMP_TO_EDGE);return t};
    A.cube=cube(CN,8);A.cubeB=cube(CN,8);A.cd=gl.createRenderbuffer();gl.bindRenderbuffer(gl.RENDERBUFFER,A.cd);gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT24,CN,CN);A.cf=gl.createFramebuffer();
    A.pk=tex(PN,PN,gl.RGBA8,1,gl.NEAREST);A.pd=gl.createRenderbuffer();gl.bindRenderbuffer(gl.RENDERBUFFER,A.pd);gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT24,PN,PN);A.pf=fbo(A.pk);gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,A.pd);gl.bindFramebuffer(gl.FRAMEBUFFER,null)}
  function resize(w,h,samples=4){
    if(w===RW&&h===RH&&ms?.s===samples)return;RW=PW=w;RH=PH=h;
    if(ms){gl.deleteFramebuffer(ms.f);gl.deleteRenderbuffer(ms.c);gl.deleteRenderbuffer(ms.d);gl.deleteFramebuffer(out.f);gl.deleteTexture(out.t);glow.forEach(g=>{gl.deleteFramebuffer(g.f);gl.deleteTexture(g.t)})}
    const rb=f=>{const r=gl.createRenderbuffer();gl.bindRenderbuffer(gl.RENDERBUFFER,r);gl.renderbufferStorageMultisample(gl.RENDERBUFFER,samples,f,w,h);return r};
    ms={s:samples,c:rb(gl.RGB10_A2),d:rb(gl.DEPTH_COMPONENT24),f:gl.createFramebuffer()};gl.bindFramebuffer(gl.FRAMEBUFFER,ms.f);gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.RENDERBUFFER,ms.c);gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,ms.d);
    const t=tex(w,h,gl.RGB10_A2,1);out={t,f:fbo(t)};glow=[];let a=w>>1,b=h>>1;for(let i=0;i<5;i++){a=Math.max(2,a>>1);b=Math.max(2,b>>1);const g=tex(a,b,gl.R11F_G11F_B10F,1);glow.push({t:g,f:fbo(g),w:a,h:b})}
    gl.bindFramebuffer(gl.FRAMEBUFFER,null)}
  /* ---------- a frame ---------- */
  const view=(c,asp)=>{const fw=unit(sub(c.t,c.p)),rt=unit([fw[2],0,-fw[0]]),up=cross(fw,rt);return {fw,rt,up,f:c.f,asp,p:c.p}};
  const matOf=(v,n=.025,far=90)=>{const sx=2*v.f/v.asp,sy=2*v.f,a=(far+n)/(far-n),b=-2*far*n/(far-n),{fw,rt,up,p}=v,m=new Float32Array(16);
    for(let i=0;i<3;i++){m[i*4]=rt[i]*sx;m[i*4+1]=up[i]*sy;m[i*4+2]=fw[i]*a;m[i*4+3]=fw[i]}m[12]=-dot(rt,p)*sx;m[13]=-dot(up,p)*sy;m[14]=-dot(fw,p)*a+b;m[15]=-dot(fw,p);return m};
  let sunM=null,sunX=null;
  function sunView(L){   /* a box round everything that can stand in the light */
    const z=L,x=unit(cross([0,1,0],z)),y=cross(z,x);let lo=[1e9,1e9,1e9],hi=[-1e9,-1e9,-1e9];
    for(const a of [-3.3,3.3])for(const b of [0,2.6])for(const c of [-4.6,2.62]){const p=[a,b,c],q=[dot(p,x),dot(p,y),dot(p,z)];q.forEach((v,i)=>{lo[i]=Math.min(lo[i],v);hi[i]=Math.max(hi[i],v)})}
    const W=Math.max(hi[0]-lo[0],hi[1]-lo[1]),D=hi[2]-lo[2],m=new Float32Array(16),cx=(lo[0]+hi[0])/2,cy=(lo[1]+hi[1])/2;
    for(let i=0;i<3;i++){m[i*4]=x[i]*2/(hi[0]-lo[0]);m[i*4+1]=y[i]*2/(hi[1]-lo[1]);m[i*4+2]=-z[i]*2/D}m[12]=-cx*2/(hi[0]-lo[0]);m[13]=-cy*2/(hi[1]-lo[1]);m[14]=1+lo[2]*2/D+(hi[2]-lo[2])/D-1;m[14]=(hi[2]+lo[2])/D;m[15]=1;sunM=m;sunX=[(hi[0]-lo[0]+hi[1]-lo[1])/2,D,1/SM,0]}
  const phi=t=>t*.07+.6,sunDir=t=>{const a=phi(t);return unit([.40*Math.sin(a),.285+.055*Math.cos(a),.93])};
  const SUN=(opt.sun||[1,.79,.56]).map(v=>v*26);
  const PMx=new Float32Array(22*16),noPull=new Float32Array(16);
  function rig(s){   /* one matrix for each piece that moves, from what it is doing */
    const P=k=>geo.P[s.tall?1000+k:k]||geo.P[k]||[0,0,0],K={},Y=[0,1,0],h=s.hands||[0,0,0],k=s.knobs||[.6,.8],q=s.keys||[],a=s.arm||{},vu=s.vu||[0,0],d=s.disc||{a:1,y:0,turn:0},n=SET.n;
    K[1]=turn([0,1.48,-.6],[1,0,0],s.wheel||0);
    for(const i of [0,1,2])K[8+i]=turn([-2.955,2.215,0],[0,0,1],h[i]+HANDS[i]);
    {const b=DECK.base-DECK.rest,u=[-Math.sin(b),0,-Math.cos(b)],p=P(2);K[2]=times(turn(p,Y,DECK.rest-(a.phi??DECK.rest)),turn(p,cross(u,Y),a.pitch||0))}
    K[3]=K[4]=d.a>0?turn(DECK.disc,Y,d.turn||0,[d.x||0,d.y||0,d.z||0]):AWAY;
    K[33]=turn(P(33),[1,0,0],-(Math.max(-.02,Math.min(1.05,vu[0]))-.5)*1.6);K[34]=turn(P(34),[1,0,0],-(Math.max(-.02,Math.min(1.05,vu[1]))-.5)*1.6);
    K[70]=turn(P(70),SET.r,-(s.flap||0)*1.5708);K[71]=turn(P(71),n,Math.PI/2-(3.93-4.72*k[0]));K[72]=turn(P(72),n,Math.PI/2-(3.93-4.72*k[1]));
    for(let i=0;i<5;i++){const t=-.0035*(q[i]||0);K[73+i]=shift(n[0]*t,0,n[2]*t)}K[78]=s.mute?K[76]:AWAY;
    K[80]=turn(P(80),[-1,0,0],Math.PI/2-(4.0-4.86*(s.vol??.8)));K[81]=shift(0,-.0022*(s.start||0),0);
    for(const i of [0,1]){const f=s.air?.[i];if(!f){K[130+i]=AWAY;continue}const w=(f.half||.197)/.197,X=corner(...f.x),Y2=corner(...f.y),Z=corner(...f.z).map(v=>-v),p=corner(...f.p.map(v=>v*.1));K[130+i]=[...X.map(v=>v*w),0,...Y2,0,...Z,0,...p.map((v,j)=>v+SET.at[j]),1]}
    geo.rig.forEach((id,i)=>PMx.set(K[id]||STILL,i*16));return PMx}
  function common(P,s){U(P,{uB0:geo.B0,uB1:geo.B1,uC0:geo.C0,uC1:geo.C1,uT:s.t,uFold:s.fold||0,uGone:s.gone||[-1,-1],uSway:s.sway||0,uGrow:s.grow||0});if(P.u['uPiv[0]'])gl.uniform3fv(P.u['uPiv[0]'],geo.piv);if(P.u['uPM[0]'])gl.uniformMatrix4fv(P.u['uPM[0]'],false,PMx);if(P.u['uPull[0]'])gl.uniform1fv(P.u['uPull[0]'],s.pull||noPull);bind(P,'tMat',A.mat)}
  const risen=(l,s)=>!A.up[l]?0:s.still?1:Math.min(1,(performance.now()-A.up[l])/900);      /* a picture of the light that comes late comes up gently */
  function lightU(P,s){const a=phi(s.t),c=Math.cos(a),n=Math.sin(a);U(P,{uL:sunDir(s.t),uSunC:SUN.map(v=>v*(s.sun??1)),uSW:[c*c*risen(c>0?2:4,s),n*n*risen(n>0?3:5,s)].map(v=>v*(s.sun??1)),uSL:[c>0?2:4,n>0?3:5],uK0:A.k0,uK1:A.k1,uLights:s.lights??1,uTVp:[s.tv?s.tvOn??1:0,s.bri??1,s.tvLit??1,0],uKit:[s.tall?4.16:3.56,0,0,0],uLab:s.lab||[1,.8,.5],uRec:[s.disc?.turn||0,s.hot?.[0]||0,s.hot?.[1]||0,0],uVuK:s.vuLit??1,uAirI:[s.air?.[0]?.i??0,s.air?.[1]?.i??0],uCD:[DECK.disc[0]+(s.disc?.x||0),DECK.disc[2]+(s.disc?.z||0)],uSpot:s.spot||[0,0,0,0]});if(P.u['uInv[0]'])gl.uniform1fv(P.u['uInv[0]'],A.inv.map(v=>v/(s.ev??1.15)))}
  function surf(P,s){gl.useProgram(P.p);gl.bindBufferBase(gl.UNIFORM_BUFFER,0,A.fin);common(P,s);lightU(P,s);U(P,{uNrm:P===PG.out?1:nrm});bind(P,'tL',A.LA,TA);bind(P,'tM',A.M);bind(P,'tDy',s.sheet||A.black);bind(P,'tPr',A.pr);bind(P,'tTV',s.tv||A.black);bind(P,'tSp',s.spines||A.black);bind(P,'tC0',A.C0,TA);bind(P,'tN0',A.N0,TA);bind(P,'tC1',A.C1,TA);bind(P,'tN1',A.N1,TA);bind(P,'tE',A.cube,gl.TEXTURE_CUBE_MAP);bind(P,'tSh',A.sh);bind(P,'tSd',A.sh)}
  /* pieces of the mesh: [set*100+click*2+(1 if it casts no shadow), first, count]; set 1 or 2 is the recorder for wide or tall screens, 3 the leaves still to come */
  const wanted=(k,s)=>{const g=k/100|0;return !g||(g===3?s.grow>0:g===4?!!(s.air?.[0]||s.air?.[1]):g===5?!own:g===(s.tall?2:1))},click=k=>k%100>>1;
  let own=false;      /* while the machine draws its belt itself */
  const draws=(s,ok,each,set=geo.rg)=>{gl.bindVertexArray(geo.vao);let a=-1,b=0;for(const [k,f,n] of set){if(!wanted(k,s)||!ok(k))continue;if(each){each(k);gl.drawElements(gl.TRIANGLES,n,gl.UNSIGNED_INT,f*4)}else if(a>=0&&a+b===f)b+=n;else{if(a>=0)gl.drawElements(gl.TRIANGLES,b,gl.UNSIGNED_INT,a*4);a=f;b=n}}if(!each&&a>=0)gl.drawElements(gl.TRIANGLES,b,gl.UNSIGNED_INT,a*4)};
  /* the truss: 1000 always, 1100 from close by, 1200 from the room */
  const outdoors=s=>{gl.bindVertexArray(yard.vao);for(const [k,f,n] of yard.rg)if(k===1000||(k===1100)===!!s.close)gl.drawElements(gl.TRIANGLES,n,gl.UNSIGNED_INT,f*4)};
  function shadow(s){const P=PG.depth;sunView(sunDir(s.t));gl.bindFramebuffer(gl.FRAMEBUFFER,A.shF);gl.viewport(0,0,SM,SM);flat();gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.clear(gl.DEPTH_BUFFER_BIT);gl.useProgram(P.p);common(P,s);U(P,{uVP:sunM,uId:[0,0,0,0]});gl.enable(gl.POLYGON_OFFSET_FILL);gl.polygonOffset(1.5,2);
    draws(s,k=>!(k&1));R.wall?.cast(s,sunM);gl.disable(gl.POLYGON_OFFSET_FILL)}
  /* the truss from the sun's side: a long flat box round the part that comes near */
  let outM=null,outAt=1e9,outC=null;
  function outside(s){const L=sunDir(s.t),A0=[2.4,-.5,3.3],d=unit([6.6,-1.5,28.7]),up=unit(cross(d,[1,0,0])),sd=cross(up,d),x=unit(d.map((v,i)=>v-L[i]*dot(d,L))),y=cross(L,x);let lo=[1e9,1e9,1e9],hi=[-1e9,-1e9,-1e9];
    for(const a of [-.34,.34])for(const b of [-.34,.42])for(const c of [-.7,9])[x,y,L].forEach((k,i)=>{const v=dot(A0.map((q,j)=>q+sd[j]*a+up[j]*b+d[j]*c),k);lo[i]=Math.min(lo[i],v);hi[i]=Math.max(hi[i],v)});
    const m=new Float32Array(16);for(let i=0;i<3;i++){m[i*4]=x[i]*2/(hi[0]-lo[0]);m[i*4+1]=y[i]*2/(hi[1]-lo[1]);m[i*4+2]=-L[i]*2/(hi[2]-lo[2])}[0,1].forEach(i=>m[12+i]=-(hi[i]+lo[i])/(hi[i]-lo[i]));m[14]=(hi[2]+lo[2])/(hi[2]-lo[2]);m[15]=1;outM=m;outAt=s.t;
    const P=PG.depth;gl.bindFramebuffer(gl.FRAMEBUFFER,A.soF);gl.viewport(0,0,2048,512);flat();gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.clear(gl.DEPTH_BUFFER_BIT);gl.useProgram(P.p);common(P,s);U(P,{uVP:m,uId:[0,0,0,0]});gl.enable(gl.POLYGON_OFFSET_FILL);gl.polygonOffset(1.2,2);outdoors(s);gl.disable(gl.POLYGON_OFFSET_FILL)}
  const RC=[0,1.35,-.9];
  function skyPass(P,s,v,w,h){gl.useProgram(P.p);lightU(P,s);U(P,{uRes:[w,h],uEye:v.p,uFw:v.fw.map(x=>x*v.f),uRt:v.rt,uUp:v.up,uT:s.t,uE:s.tilt,uPx:1/(h*v.f),uBT:A.bk,uSky:s.sky??1});bind(P,'tB',A.bt);bind(P,'tD',A.bd);quad()}
  function face(i,s){const [z,x,y]=CUBE[i],v={fw:z,rt:x,up:y,f:.5,asp:1,p:RC};gl.bindFramebuffer(gl.FRAMEBUFFER,A.cf);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_CUBE_MAP_POSITIVE_X+i,A.cubeB,0);gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,A.cd);
    gl.viewport(0,0,CN,CN);flat();gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.clearColor(0,0,0,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);const P=PG.lite;surf(P,s);U(P,{uVP:matOf(v),uEye:RC,uHov:0});draws(s,()=>true);outdoors(s);skyPass(PG.skyL,s,v,CN,CN)}
  /* each smaller size of the reflection is a wider blur of the one before, as a rougher finish sees it */
  function blurs(only=-1){const P=PG.blur;gl.activeTexture(gl.TEXTURE0);gl.useProgram(P.p);gl.bindFramebuffer(gl.FRAMEBUFFER,A.cf);gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,null);flat();
    const put=(src,dst,lodS,lod,r)=>{bind(P,'tS',src,gl.TEXTURE_CUBE_MAP);for(let i=0;i<6;i++){if(only>=0&&i!==only)continue;const [z,x,y]=CUBE[i],n=CN>>lod;gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_CUBE_MAP_POSITIVE_X+i,dst,lod);gl.viewport(0,0,n,n);U(P,{uLod:lodS,uR:r,uX:x,uY:y,uZ:z});quad()}};
    gl.bindTexture(gl.TEXTURE_CUBE_MAP,A.cubeB);gl.generateMipmap(gl.TEXTURE_CUBE_MAP);
    put(A.cubeB,A.cube,0,0,.002);for(let l=1;l<8;l++)put(A.cubeB,A.cube,Math.max(0,l-1.6),l,(2**l)*1.25/150)}
  function scene(s,v){
    gl.bindFramebuffer(gl.FRAMEBUFFER,ms.f);gl.viewport(0,0,PW,PH);flat();gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.clearColor(0,0,0,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    const hot=s.hover&&s.hoverK>.01?k=>click(k)===s.hover:null,cool=k=>!hot||!hot(k),set=P=>{surf(P,s);U(P,{uVP:matOf(v),uEye:v.p,uC:s.acc||[1,.8,.5],uSM:sunM,uSX:sunX,uSO:outM,uHov:0});bind(P,'tSo',A.so)};
    if(!s.skip?.includes('m')){
      set(PG.out);outdoors(s);      /* what stands outside, with a program of its own */
      if(inside){own=!!R.wall?.belt;
      if(!(s.spot?.[3]>.004)){set(s.tv&&(s.tvOn??1)*(s.tvLit??1)>.01?PG.plainT:PG.plain);draws(s,cool,null,geo.sets[0]);set(PG.mesh);draws(s,cool,null,geo.sets[1])}else{set(PG.mesh);draws(s,cool)}
      if(hot){U(PG.mesh,{uHov:s.hoverK});draws(s,hot)}
      own=false;R.wall?.draw(s,v,matOf(v))}}
    if(!s.skip?.includes('s'))skyPass(PG.sky,s,v,PW,PH);
    gl.invalidateFramebuffer(gl.FRAMEBUFFER,[gl.DEPTH_ATTACHMENT]);
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER,ms.f);gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,out.f);gl.invalidateFramebuffer(gl.DRAW_FRAMEBUFFER,[gl.COLOR_ATTACHMENT0]);gl.blitFramebuffer(0,0,PW,PH,0,0,PW,PH,gl.COLOR_BUFFER_BIT,gl.NEAREST);
    gl.invalidateFramebuffer(gl.READ_FRAMEBUFFER,[gl.COLOR_ATTACHMENT0])}
  const TINT=[[1,1,1],[1,.95,.90],[1,.90,.82],[1,.86,.74],[1,.80,.62]];
  function lens(){let P=PG.down,src=out.t,w=RW,h=RH;flat();gl.useProgram(P.p);glow.forEach((g,i)=>{gl.bindFramebuffer(gl.FRAMEBUFFER,g.f);gl.viewport(0,0,g.w,g.h);bind(P,'tS',src);U(P,{uPx:[1/w,1/h],uFirst:i?0:1,uPart:i?[1,1]:[PW/RW,PH/RH]});quad();src=g.t;w=g.w;h=g.h});
    P=PG.up;gl.useProgram(P.p);gl.enable(gl.BLEND);gl.blendEquation(gl.FUNC_ADD);gl.blendColor(0,0,0,.55);gl.blendFunc(gl.CONSTANT_ALPHA,gl.ONE_MINUS_CONSTANT_ALPHA);for(let i=glow.length-1;i>0;i--){const a=glow[i],b=glow[i-1];gl.bindFramebuffer(gl.FRAMEBUFFER,b.f);gl.viewport(0,0,b.w,b.h);bind(P,'tS',a.t);U(P,{uPx:[1/a.w,1/a.h],uTint:TINT[i]});quad()}gl.disable(gl.BLEND)}
  function film(s,W,H,target=null){const P=PG.film;gl.bindFramebuffer(gl.FRAMEBUFFER,target);gl.viewport(0,0,W,H);flat();gl.useProgram(P.p);bind(P,'tS',out.t);bind(P,'tG',glow[0].t);bind(P,'tU',A.lut,gl.TEXTURE_3D);U(P,{uRes:[W,H],uSrc:[RW,RH],uPart:[PW/RW,PH/RH],uEv:s.ev??1.15,uGlow:s.glow??.06,uSeed:s.seed??0,uGrain:s.grain??.018,uSharp:s.sharp??0,uVig:s.vig??.35});quad()}
  /* the reflections follow the turning light one side of the room at a time */
  function side(s){const i=turnI++%6;face(i,s);blurs(i)}
  let inside=false,probed=false,turnI=0,sunAt=1e9;
  /* the first time costs more: shadows, all six sides of the reflections, and the GPU's own compiling. One thing between two pictures */
  async function warm(s){rig(s);R.wall?.step(s);shadow(s);sunAt=s.t;await nap();for(let i=0;i<6;i++){rig(s);face(i,s);await nap()}blurs();probed=true;await nap();inside=true}
  /* s.res: how much of the full size to draw at (the rest is stretched); s.side: bring one side of the reflections up to date; s.sunEvery: how far the sun may move before the shadows are drawn again */
  function draw(s,W,H){
    if(!inside&&loaded&&!calm)inside=true;
    const v=view(s.cam,W/H);if(!RW)resize(W,H);const q=Math.max(.3,Math.min(1,s.res||1));PW=q>.995?RW:Math.round(RW*q);PH=q>.995?RH:Math.round(RH*q);rig(s);if(inside)R.wall?.step(s);
    if(bumps&&nrm<1){const now=performance.now();nrm=probed&&!s.still?Math.min(1,nrm+Math.min(60,nrmT?now-nrmT:16)/700):1;nrmT=now}
    const k=s.skip||'';if(!inside)sunView(sunDir(s.t));else if((!k.includes('a')&&(s.moved!==false||Math.abs(s.t-sunAt)>=(s.sunEvery||0)))||!sunM){shadow(s);sunAt=s.t}
    if(!outM||outC!==!!s.close||Math.abs(s.t-outAt)>=(s.close?.03:.6)){outC=!!s.close;outside(s)}   /* s.close: you are out there, or at the window */
    if(!inside);else if(!probed||s.probe){for(let i=0;i<6;i++)face(i,s);blurs();probed=true}else if(s.side)side(s);
    scene(s,v);if(!k.includes('l'))lens();film(s,W,H,s.target||null);tidy()}
  const tidy=()=>{for(let i=0;i<16;i++)gl.bindSampler(i,null);gl.activeTexture(gl.TEXTURE0)};
  const px=new Uint8Array(4);
  /* x,y in 0..1 from the bottom left: n x n pixels round it, drawn in plain numbers; W,H is the size of the picture those pixels belong to */
  function ids(s,x,y,W,H,n){
    rig(s);const v=view(s.cam,W/H),m=matOf(v),X=2*x-1,Y=2*y-1,P=PG.depth;for(let i=0;i<4;i++){m[i*4]=(m[i*4]-X*m[i*4+3])*W/n;m[i*4+1]=(m[i*4+1]-Y*m[i*4+3])*H/n}
    gl.bindFramebuffer(gl.FRAMEBUFFER,A.pf);gl.viewport(0,0,n,n);flat();gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.useProgram(P.p);common(P,s);U(P,{uVP:m});draws(s,()=>true,k=>U(P,{uId:[click(k)/255,1,0,1]}))}
  const idOf=(a,i)=>a[i*4+1]?a[i*4]:10;
  function pick(s,x,y,W,H){ids(s,x,y,W,H,1);gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px);gl.bindFramebuffer(gl.FRAMEBUFFER,null);return idOf(px,0)}
  /* the same for a square of PN x PN, without holding anything up: ask() sends it off, told() hands it over a frame or two later */
  const PN=11;let asked=null,pbo=null;
  function ask(s,x,y,W,H,tag){
    if(asked)return false;ids(s,x,y,W,H,PN);if(!pbo){pbo=gl.createBuffer();gl.bindBuffer(gl.PIXEL_PACK_BUFFER,pbo);gl.bufferData(gl.PIXEL_PACK_BUFFER,PN*PN*4,gl.STREAM_READ)}else gl.bindBuffer(gl.PIXEL_PACK_BUFFER,pbo);
    gl.readPixels(0,0,PN,PN,gl.RGBA,gl.UNSIGNED_BYTE,0);gl.bindBuffer(gl.PIXEL_PACK_BUFFER,null);gl.bindFramebuffer(gl.FRAMEBUFFER,null);asked={f:gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0),tag};gl.flush();return true}
  function told(){   /* {at: what is under the middle, near: everything within the square, tag} */
    if(!asked)return null;if(gl.getSyncParameter(asked.f,gl.SYNC_STATUS)!==gl.SIGNALED)return null;
    const d=new Uint8Array(PN*PN*4),tag=asked.tag;gl.deleteSync(asked.f);asked=null;gl.bindBuffer(gl.PIXEL_PACK_BUFFER,pbo);gl.getBufferSubData(gl.PIXEL_PACK_BUFFER,0,d);gl.bindBuffer(gl.PIXEL_PACK_BUFFER,null);
    const near=new Set();for(let i=0;i<PN*PN;i++)near.add(idOf(d,i));return {at:idOf(d,(PN*PN-1)/2),near,tag}}
  /* where a point of the room is on the screen: 0..1 from the top left, and how far off */
  const project=(cam,asp,p)=>{const v=view(cam,asp),d=sub(p,v.p),z=dot(d,v.fw);return [.5+dot(d,v.rt)*v.f/asp/z,.5-dot(d,v.up)*v.f/z,z]};
  const R={open,rest,warm,nap,built,draw,resize,pick,ask,told,project,PG,A,kit:{small,prog,ready,tex,fbo,U,bind,flat,quad,tidy,par,common,lightU,sun:()=>[sunM,sunX],belt:P=>{gl.bindVertexArray(geo.vao);for(const [k,f,n] of geo.rg)if((k/100|0)===5)gl.drawElements(gl.TRIANGLES,n,gl.UNSIGNED_INT,f*4)},near:(ok)=>{gl.bindVertexArray(geo.vao);for(const [k,f,n] of geo.rg)if(k<100&&click(k)===5)gl.drawElements(gl.TRIANGLES,n,gl.UNSIGNED_INT,f*4)},coat:n=>{for(const [k,i] of [['big',0],['small',1]]){const j=tj[k].findIndex(e=>e.n===n);if(j>=0)return {i,j}}},mats:()=>M.mats,G:{LOGC,SUNG,SHADOW,ENVG,MOVE,VSQ}},dev:{shadow,side,face,blurs,view,matOf,surf,draws,skyPass,lens,film,scene,begin(){gl.bindFramebuffer(gl.FRAMEBUFFER,ms.f);gl.viewport(0,0,RW,RH);flat();gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT)},resolve(){gl.bindFramebuffer(gl.READ_FRAMEBUFFER,ms.f);gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,out.f);gl.blitFramebuffer(0,0,RW,RH,0,0,RW,RH,gl.COLOR_BUFFER_BIT,gl.NEAREST)},U,get sun(){return [sunM,sunX]}},get loaded(){return inside},get size(){return [RW,RH]},get part(){return [PW,PH]},get bumps(){return nrm}};return R}
