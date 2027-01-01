/* The climbing machine: a belt of birch slats that travels, the holds screwed to it, and the climber. Everything here stands in the baked room: it is lit by
   light measured beforehand at points in the air in front of the wall, by the same low sun through the same window, and it throws its shadow into the room.
   Two measures: the page's own (the room, in metres), and the wall's: x to the right as you face it, y up along it from the mat, z out of it toward you. */
const SLAT=1/6,NS=29;      /* height of a slat, and how many go round before the first comes back */
const HUE=[[.74,.036,.20],[.018,.36,.33],[.86,.27,.018]];      /* the three routes */
/* ---------- a packed file ---------- */
export async function unpack(blob){
  const b=await new Response(blob.stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(),n=new Uint32Array(b,0,1)[0],H=JSON.parse(new TextDecoder().decode(new Uint8Array(b,4,n))),o={meta:H};let p=4+n;
  const T={u1:Uint8Array,i1:Int8Array,u2:Uint16Array,i2:Int16Array,u4:Uint32Array,f4:Float32Array,f2:Uint16Array};
  for(const [k,t,len,c,f] of H.a){const w=+t[1],C=T[t];if(f==='d'){const s=new Uint8Array(b,p,len*w),a=new C(len),m=len/c;for(let j=0;j<c;j++){let v=0;for(let i=0;i<m;i++){const q=j*m+i;let z=s[q];if(w>1)z|=s[len+q]<<8;if(w>2)z=(z|s[2*len+q]<<16|s[3*len+q]<<24)>>>0;v=(v+((z>>>1)^-(z&1)))|0;a[i*c+j]=v}}o[k]=a}else o[k]=new C(b.slice(p,p+len*w));p+=len*w;p+=-p&3}
  return o}
/* ---------- light in the air: nine numbers per colour at every point of a grid say how much falls on a surface facing anywhere ---------- */
const PROBE=`
uniform highp sampler3D tPb;uniform mat4 uPM;   /* page -> wall */
struct Air{vec3 c[9];};
Air air(vec3 m){
 vec3 u=clamp(vec3((m.x+.72)/1.44*6.,(m.y-.04)/1.92*10.,(-.08+sqrt(.0064+.18*max(m.z-.03,0.)))/.09),vec3(0.),vec3(6.,10.,4.))+.5;
 vec2 p=u.xy/vec2(7.,11.);vec4 a=texture(tPb,vec3(p,u.z/35.)),b=texture(tPb,vec3(p,(u.z+5.)/35.)),c=texture(tPb,vec3(p,(u.z+10.)/35.)),d=texture(tPb,vec3(p,(u.z+15.)/35.)),e=texture(tPb,vec3(p,(u.z+20.)/35.)),f=texture(tPb,vec3(p,(u.z+25.)/35.)),g=texture(tPb,vec3(p,(u.z+30.)/35.));
 Air A;A.c[0]=a.rgb;A.c[1]=vec3(a.a,b.rg);A.c[2]=vec3(b.ba,c.r);A.c[3]=c.gba;A.c[4]=d.rgb;A.c[5]=vec3(d.a,e.rg);A.c[6]=vec3(e.ba,f.r);A.c[7]=f.gba;A.c[8]=g.rgb;return A;}
vec3 fall(Air A,vec3 n){return max(A.c[0]+A.c[1]*n.x+A.c[2]*n.y+A.c[3]*n.z+A.c[4]*(n.x*n.y)+A.c[5]*(n.y*n.z)+A.c[6]*(n.z*n.x)+A.c[7]*(3.*n.z*n.z-1.)+A.c[8]*(n.x*n.x-n.y*n.y),vec3(.0004));}`;
/* ---------- the limbs as round bars that stand in the light: what they keep from a point near them, and what their own colour gives back ---------- */
const NC=20;
const LIMBS=`
uniform vec4 uCa[${NC}],uCb[${NC}];uniform vec3 uCc[${NC}];   /* one end and how thick; the other end and how far round it may count; its colour */
vec4 bar(int j,vec3 p,vec3 n,float own){vec3 ba=uCb[j].xyz-uCa[j].xyz,pa=p-uCa[j].xyz;float L=max(length(ba),1e-4),r=uCa[j].w;ba/=L;float t=dot(pa,ba);vec3 d=ba*clamp(t,0.,L)-pa;float l=max(length(d),1e-4);d/=l;
 vec3 b=ba*t-pa;float q=max(length(b),r);float x0=-t-r*.6,x1=L-t+r*.6,s0=q*q+x0*x0,s1=q*q+x1*x1;      /* the nearest point of its line, and its two ends from there */
 float f=r*.31831*(dot(n,b)*(x1/s1-x0/s0+(atan(x1/q)-atan(x0/q))/q)/q+q*dot(n,ba)*(1./s0-1./s1));
 return vec4(d,clamp(f,0.,1.)*(own>0.?smoothstep(1.04*r,1.5*r,l):1.));}
/* how much of a broad light from direction d gets past it */
float past(int j,vec3 p,vec3 d,float k){vec3 ba=uCb[j].xyz-uCa[j].xyz,oa=p-uCa[j].xyz;float od=dot(oa,d),db=dot(d,ba),bb=dot(ba,ba)+1e-6,ob=dot(oa,ba);vec2 th=vec2(-od*bb+db*ob,ob-od*db)/max(bb-db*db,1e-6);th=vec2(max(th.x,1e-3),clamp(th.y,0.,1.));float q=length(uCa[j].xyz+ba*th.y-p-d*th.x)-uCa[j].w,s=clamp(k*q/th.x+.5,0.,1.);return s*s*(3.-2.*s);}`;
const SHADE=`
/* light on a corner with everything near it in the way; open: how much of the sky of the room is left */
vec3 among(Air A,vec3 p,vec3 n,mat3 M,int nb,float own,out float open){vec3 E=fall(A,M*n),g=vec3(0.);open=0.;vec3 m=A.c[0];
 for(int j=0;j<nb;j++){vec4 b=bar(j,p,n,own);if(b.w>.004){g+=(fall(A,M*b.xyz)-m*uCc[j]*.75)*b.w;open+=b.w;}}
 open=1.-min(open,.96);return max(E-g,E*.10);}`;
/* ---------- the board: what the holds and the climber keep from it. r: from all round, g: from the lamps along the ceiling, b: from the window; a: chalk ---------- */
const STAMPV=`#version 300 es
layout(location=0) in vec4 iA;layout(location=1) in vec4 iB;out vec3 v;out vec2 q;flat out vec4 k;
void main(){vec2 c=vec2(float(gl_VertexID&1),float(gl_VertexID>>1))*2.-1.;float s=sin(iA.z),o=cos(iA.z);vec2 p=vec2(c.x*o-c.y*s,c.x*s+c.y*o)*.16*iA.w+iA.xy;
 v=vec3(c*.5+.5,iB.x);q=c;k=iB;gl_Position=vec4(p.x/.76,(p.y+.07)/1.1-1.,0.,1.);}`;
const STAMPF=`#version 300 es
precision highp float;precision highp sampler2DArray;uniform sampler2DArray tSt;in vec3 v;in vec2 q;flat in vec4 k;out vec4 o;
void main(){vec3 a=texture(tSt,v).rgb;float e=smoothstep(1.,.8,max(abs(q.x),abs(q.y)));a=mix(vec3(1.),a,e);
 float r=length(q*vec2(1.,.85)+vec2(0.,.10));o=vec4(a,mod(k.w,2.)*smoothstep(1.,.25,r)*e*.8);}`;
const BELTV=`#version 300 es
precision highp float;precision highp int;uniform mat4 uVP,uPM;uniform vec3 uB0,uB1;
layout(location=0) in vec3 aP;layout(location=4) in vec2 aL;out vec3 vP,vM;out vec2 vL;
void main(){vP=mix(uB0,uB1,aP);vM=(uPM*vec4(vP,1.)).xyz;vL=aL;gl_Position=uVP*vec4(vP,1.);}`;
const COPYF=`#version 300 es
precision highp float;in vec2 v;uniform sampler2D tS;out vec4 o;void main(){o=vec4(texture(tS,v).rgb,0.);}`;
const BODYF=`#version 300 es
precision highp float;precision highp int;in vec2 v;out vec4 o;uniform vec3 uWd[6];
${LIMBS}
void main(){vec3 p=vec3((v.x-.5)*1.52,v.y*2.2-.07,0.),a=vec3(1.),w0=vec3(1.),w1=vec3(1.);
 for(int j=0;j<${NC-4};j++){a.x*=1.-.9*bar(j,p,vec3(0.,0.,1.),0.).w;w0*=vec3(past(j,p,uWd[0],1.5),past(j,p,uWd[1],1.5),past(j,p,uWd[2],1.5));w1*=vec3(past(j,p,uWd[3],1.8),past(j,p,uWd[4],1.8),past(j,p,uWd[5],1.8));}
 o=vec4(pow(vec3(a.x,dot(w1,vec3(.3334)),dot(w0,vec3(.3334))),vec3(1.5)),1.);}`;
const NEARV=`#version 300 es
precision highp float;precision highp int;uniform mat4 uVP,uPM;uniform vec3 uB0,uB1;
layout(location=0) in vec3 aP;layout(location=1) in uvec2 aI;layout(location=2) in vec2 aN;out vec3 vM,vN;
vec3 octN(vec2 e){vec3 v=vec3(e,1.-abs(e.x)-abs(e.y));if(v.z<0.)v.xy=(1.-abs(v.yx))*vec2(v.x>=0.?1.:-1.,v.y>=0.?1.:-1.);return normalize(v);}
void main(){vec3 P=mix(uB0,uB1,aP);vM=(uPM*vec4(P,1.)).xyz;vN=mat3(uPM)*octN(aN*1.00194);gl_Position=uVP*vec4(P,1.);}`;
/* the same for the top of the mat, looked down on: worked out on a small sheet of its own, since a body sits in the way of six broad lights there */
const MATF=`#version 300 es
precision highp float;precision highp int;in vec2 v;out vec4 o;uniform vec3 uWd[6];
${LIMBS}
void main(){float z=v.y*1.7;bool lo=z>.271;vec3 p=vec3((v.x-.5)*2.4,lo?.0615-.095*z:.1406*z-.0024,z),n=lo?vec3(0.,.9955,.0946):vec3(0.,.9903,-.1392);float a=1.;vec3 c=vec3(1.);
 for(int j=0;j<${NC-4};j++){a*=1.-.95*bar(j,p,n,0.).w;c*=vec3(past(j,p,uWd[0],1.6),past(j,p,uWd[1],1.6),past(j,p,uWd[2],1.6));}
 vec3 k=max(vec3(dot(n,uWd[0]),dot(n,uWd[1]),dot(n,uWd[2])),0.);float l=dot(k,vec3(1.)),t=l>0.?dot(c,k)/l:1.;o=vec4(mix(a,a*t,.45));}`;
const NEARF=`#version 300 es
precision highp float;precision highp int;in vec3 vM,vN;out vec4 o;uniform sampler2D tMat;
${LIMBS}
void main(){vec3 n=normalize(vN);float f=1.;if(vM.z>1.9)discard;
 if(n.y>.7&&vM.y<.5)f=texture(tMat,vec2(vM.x/2.4+.5,vM.z/1.7)).r;
 else for(int j=0;j<${NC-4};j++)f*=1.-.95*bar(j,vM,n,0.).w;
 f=max(f,.06);if(f>.995)discard;o=vec4(vec3(-log2(f)/13.2),0.);}`;
/* ---------- the climber: first where every corner is, then which way it faces and how much light reaches it; both kept as pictures the other programs read ---------- */
const MW=256,NBONE=66;
const PLACEF=`#version 300 es
precision highp float;precision highp int;precision highp usampler2D;precision highp sampler2DArray;
uniform highp sampler2D tRest,tBone,tCo;uniform sampler2D tBW,tRg,tRn;uniform usampler2D tBI;uniform sampler2DArray tSh,tBr;uniform int uNC;uniform ivec4 uXi[6];uniform vec4 uXw[6];uniform float uXs;out vec4 o;
float off(ivec2 c,ivec4 k,vec4 w){return dot(w,vec4(texelFetch(tBr,ivec3(c,k.x),0).r,texelFetch(tBr,ivec3(c,k.y),0).r,texelFetch(tBr,ivec3(c,k.z),0).r,texelFetch(tBr,ivec3(c,k.w),0).r));}
#define KG GROUPS
void main(){ivec2 c=ivec2(gl_FragCoord.xy);int id=c.y*${MW}+c.x;vec4 rs=texelFetch(tRest,c,0);vec3 p=rs.xyz;
 if(id<uNC){vec4 g=texelFetch(tRg,c,0);int h=int(g.w*255.+.5)*3;
  for(int k=0;k<KG;k++){vec4 w=g.x*texelFetch(tCo,ivec2(k,h),0)+g.y*texelFetch(tCo,ivec2(k,h+1),0)+g.z*texelFetch(tCo,ivec2(k,h+2),0);
   vec4 a=texelFetch(tSh,ivec3(c,k*3),0),b=texelFetch(tSh,ivec3(c,k*3+1),0),d=texelFetch(tSh,ivec3(c,k*3+2),0);
   p+=a.xyz*w.x+vec3(a.w,b.xy)*w.y+vec3(b.zw,d.x)*w.z+d.yzw*w.w;}
  if(uXs>0.){bool lo=h>8;float f=0.;if(g.x>.004)f+=g.x*off(c,lo?uXi[3]:uXi[0],lo?uXw[3]:uXw[0]);if(g.y>.004)f+=g.y*off(c,lo?uXi[4]:uXi[1],lo?uXw[4]:uXw[1]);if(g.z>.004)f+=g.z*off(c,lo?uXi[5]:uXi[2],lo?uXw[5]:uXw[2]);p+=texelFetch(tRn,c,0).xyz*f*uXs;}}
 uvec4 i=texelFetch(tBI,c,0);vec4 w=texelFetch(tBW,c,0);vec4 q0=texelFetch(tBone,ivec2(i.x,0),0),q1=texelFetch(tBone,ivec2(i.y,0),0),q2=texelFetch(tBone,ivec2(i.z,0),0),q3=texelFetch(tBone,ivec2(i.w,0),0);
 w*=vec4(1.,sign(dot(q0,q1)+1e-9),sign(dot(q0,q2)+1e-9),sign(dot(q0,q3)+1e-9));
 vec4 r=q0*w.x+q1*w.y+q2*w.z+q3*w.w,d=texelFetch(tBone,ivec2(i.x,1),0)*w.x+texelFetch(tBone,ivec2(i.y,1),0)*w.y+texelFetch(tBone,ivec2(i.z,1),0)*w.z+texelFetch(tBone,ivec2(i.w,1),0)*w.w;
 float l=length(r);r/=l;d/=l;d-=r*dot(r,d);p+=2.*cross(r.xyz,cross(r.xyz,p)+r.w*p);p+=2.*(r.w*d.xyz-d.w*r.xyz+cross(r.xyz,d.xyz));
 o=vec4(p,1.);}`;
/* which way a piece of clothing runs: along the sleeve, or up and down; and round */
const GRAIN=`bool inSleeve(vec3 P){return abs(P.x)>max(.166+.017*(P.y-1.17)/.165,.167+(1.165-P.y)*.79)&&P.y>1.;}
void grainOf(vec3 P,out vec3 ax,out vec3 t){vec3 m=vec3(0.,0.,-.02);bool sl=inSleeve(P);if(sl){ax=normalize(vec3(-sign(P.x)*.62,.78,.05));m=vec3(sign(P.x)*.255,1.20,-.03);}else{ax=vec3(0.,1.,0.);m.y=P.y;if(P.y<.80)m.x=sign(P.x)*.105;}
 vec3 o=P-m;o-=ax*dot(o,ax);t=normalize(cross(ax,o)+vec3(1e-6,0.,0.));}`;
const FACEF=`#version 300 es
precision highp float;precision highp int;precision highp usampler2D;
uniform highp sampler2D tPos,tPat;uniform highp usampler2D tNa,tNb,tFa,tFb;uniform sampler2D tMt;uniform mat4 uWM;uniform int uNC;
layout(location=0) out vec4 oN;layout(location=1) out vec4 oE;layout(location=2) out vec4 oW;
${PROBE}
${LIMBS}
${SHADE}
${GRAIN}
vec3 at(uint i){return texelFetch(tPos,ivec2(int(i)&${MW-1},int(i)>>8),0).xyz;}
vec3 pat(uint i){return texelFetch(tPat,ivec2(int(i)&${MW-1},int(i)>>8),0).xyz;}
/* against the cut of the cloth: along the limb, round it, and on both slants: 1 - how long a thread is now / how long it was sewn */
void thread(uint i,vec3 e,vec3 P,vec3 ax,vec3 t,inout vec4 s,inout vec4 w){if(int(i)>=uNC)return;vec3 r=pat(i)-P;float L=length(r);if(L<2e-4)return;r/=L;float a=dot(r,ax),b=dot(r,t),q=1.-length(e)/L;vec4 k=vec4(a*a,b*b,max(a*b,0.)*2.,max(-a*b,0.)*2.);k*=k;s+=k*q;w+=k;}
void main(){ivec2 c=ivec2(gl_FragCoord.xy);vec3 p=texelFetch(tPos,c,0).xyz;uvec4 a=texelFetch(tNa,c,0),b=texelFetch(tNb,c,0);vec4 mt=texelFetch(tMt,c,0);
 vec3 e0=at(a.x)-p,e1=at(a.y)-p,e2=at(a.z)-p,e3=at(a.w)-p,e4=at(b.x)-p,e5=at(b.y)-p,e6=at(b.z)-p,e7=at(b.w)-p;
 vec3 n=cross(e0,e1)+cross(e1,e2)+cross(e2,e3)+cross(e3,e4)+cross(e4,e5)+cross(e5,e6)+cross(e6,e7);if(mt.a>.5)n+=cross(e7,e0);
 n=normalize(n+vec3(0.,0.,1e-12));
 /* folds: how high the cloth rises round this corner, close by and two fingers away */
 float f=0.;
#define UP(e,k) {vec3 v=e;float l=length(v);if(l>1e-5){float s=max(dot(v,n)/l,0.);f+=s*s*k+s*k*.35;}}
 UP(e0,.05)UP(e1,.05)UP(e2,.05)UP(e3,.05)UP(e4,.05)UP(e5,.05)UP(e6,.05)UP(e7,.05)
 uvec4 fa=texelFetch(tFa,c,0),fb=texelFetch(tFb,c,0);
 UP(at(fa.x)-p,.11)UP(at(fa.y)-p,.11)UP(at(fa.z)-p,.11)UP(at(fa.w)-p,.11)UP(at(fb.x)-p,.11)UP(at(fb.y)-p,.11)UP(at(fb.z)-p,.11)UP(at(fb.w)-p,.11)
 float ao=mt.g*(1.-min(f,.85));float open;vec3 E=among(air(p),p,n,mat3(uWM),${NC},1.,open);
 oN=vec4(mat3(uWM)*n,ao);oE=vec4(E*ao,open*ao);oW=vec4(0.);
 if(c.y*${MW}+c.x<uNC){vec3 P=texelFetch(tPat,c,0).xyz,ax,t;grainOf(P,ax,t);vec4 s=vec4(0.),w=vec4(1e-4);thread(a.x,e0,P,ax,t,s,w);thread(a.y,e1,P,ax,t,s,w);thread(a.z,e2,P,ax,t,s,w);thread(a.w,e3,P,ax,t,s,w);thread(b.x,e4,P,ax,t,s,w);thread(b.y,e5,P,ax,t,s,w);thread(b.z,e6,P,ax,t,s,w);thread(b.w,e7,P,ax,t,s,w);
  s*=.6;w*=.6;thread(fa.x,at(fa.x)-p,P,ax,t,s,w);thread(fa.y,at(fa.y)-p,P,ax,t,s,w);thread(fa.z,at(fa.z)-p,P,ax,t,s,w);thread(fa.w,at(fa.w)-p,P,ax,t,s,w);thread(fb.x,at(fb.x)-p,P,ax,t,s,w);thread(fb.y,at(fb.y)-p,P,ax,t,s,w);thread(fb.z,at(fb.z)-p,P,ax,t,s,w);thread(fb.w,at(fb.w)-p,P,ax,t,s,w);oW=clamp(s/w,-.25,.6);}}`;
/* fine folds: cloth simulated a second time with a closer net, in a handful of poses. The slopes of the nearest ones (and of their mirror images) are laid over each other on one sheet, limb by limb */
const FOLDF=`#version 300 es
precision highp float;precision highp int;precision highp sampler2DArray;uniform sampler2DArray tFl;uniform ivec4 uK,uR;uniform vec4 uW;uniform int uM;uniform float uG;out vec4 o;
vec3 one(int k,float w){if(w<=0.)return vec3(0.);bool m=k>=uM;ivec2 p=ivec2(gl_FragCoord.xy);if(m)p.x=uR.w+uR.z-1-(p.x-uR.x);vec3 t=texelFetch(tFl,ivec3(p,m?k-uM:k),0).rgb;vec2 s=t.rg*255.-128.;if(m)s.x=-s.x;return vec3(s,1.-t.b)*w;}
void main(){vec3 a=one(uK.x,uW.x)+one(uK.y,uW.y)+one(uK.z,uW.z)+one(uK.w,uW.w);o=vec4((clamp(a.xy*uG,-127.,127.)+128.)/255.,1.-min(a.z*uG,1.),1.);}`;
const MANV=`#version 300 es
precision highp float;precision highp int;
layout(location=0) in uvec4 aI;layout(location=1) in vec2 aU;layout(location=2) in vec4 aM;
uniform mat4 uVP,uWM;uniform highp sampler2D tPos;
#ifndef DEEP
uniform highp sampler2D tNor,tIrr,tWr;uniform vec3 uEye;
out vec3 vP,vN,vR,vE;out vec2 vU;out vec4 vX,vW;flat out int vM;
#endif
void main(){ivec2 c=ivec2(int(aI.w)&${MW-1},int(aI.w)>>8);vec3 p=texelFetch(tPos,c,0).xyz;vec4 P=uWM*vec4(p,1.);gl_Position=uVP*P;
#ifndef DEEP
 vec4 n=texelFetch(tNor,c,0),e=texelFetch(tIrr,c,0);vP=P.xyz;vN=n.xyz;vE=e.rgb;vR=vec3(aI.xyz)*KQ+LO;vU=aU;vX=vec4(aM.zw,n.w,e.a);vM=int(aM.x*255.+.5)&127;vW=texelFetch(tWr,c,0);
 {float sx=abs(vR.x),b=0.;if(vM==1)b=vR.y>1.3?.010*smoothstep(1.43,1.40,vR.y):vR.y<.3?.005*smoothstep(.10,.12,vR.y):.010*smoothstep(1.10,1.13,vR.y+(.30-sx)*.4);else if(vM==17)b=.050;else if(vM==3)b=.040*smoothstep(.76,.84,vR.y);else if(vM==10)b=.028*smoothstep(.83,.87,vR.y);
  if(b>0.){vec4 Q=uVP*vec4(P.xyz+normalize(P.xyz-uEye)*b,1.);gl_Position.z=Q.z/Q.w*gl_Position.w;}}
#endif
}`;
export function createClimb(gl,R){
  const K=R.kit,{prog,ready,tex,fbo,U,bind,flat,quad,par}=K,{LOGC,SUNG,SHADOW,ENVG}=K.G,T2=gl.TEXTURE_2D,TA=gl.TEXTURE_2D_ARRAY,T3=gl.TEXTURE_3D;
  const SURF=`precision highp float;precision highp int;precision highp sampler2DArray;
uniform samplerCube tE;uniform vec3 uEye,uC;uniform float uT,uHov;out vec4 o;
${LOGC}
${SUNG}
${SHADOW}
${ENVG}
/* the sun on a point, as a colour already divided by pi */
vec3 sunOn(vec3 p,vec3 N,vec3 Ng,out float nl){nl=dot(N,uL);float sg=dot(Ng,uL);if(nl<=0.||sg<=0.||dot(uSunC,vec3(1.))<=0.)return vec3(0.);float op=sunOpen(p);if(op<=.002)return vec3(0.);return uSunC*(op*nl*sunShade(p,Ng,ign(gl_FragCoord.xy))*smoothstep(0.,.08,sg)/3.14159);}
/* close to a wall the box it stands in turns fast under a small bend of the surface: what is dull sees the room as from its middle */
vec3 envS(vec3 p,vec3 r,float rough){vec3 a=(R1-p)/r,b=(R0-p)/r,m=max(a,b);float d=min(min(m.x,m.y),m.z);vec3 q=normalize(mix(normalize(p+r*max(d,0.)-RC),r,smoothstep(.10,.42,rough)));return textureLod(tE,q,clamp(log2(rough*rough*150.+.9),0.,7.)).rgb;}
/* what the room throws back off a smooth skin over the colour */
vec3 mirror(vec3 p,vec3 V,vec3 N,vec3 Ng,float rough,vec3 F0,vec3 E,float ao){float al=rough*rough,nv=clamp(dot(N,V),.03,1.);vec3 R=reflect(-V,N);float hz=clamp(1.+1.6*dot(R,Ng),0.,1.);R=normalize(mix(R,N,al*.35));vec2 ab=envB(rough,nv);
 float so=clamp(pow(nv+ao,exp2(-16.*rough-1.))-1.+ao,0.,1.)*hz*hz,lum=dot(E,vec3(.2126,.7152,.0722)),fit=mix(1.,clamp(lum*3.2/(lum*1.4+.35),.12,1.25),smoothstep(.1,.6,rough));return ROOMF(p,R,rough)*(F0*ab.x+ab.y)*so*fit;}
vec3 glint(vec3 S,vec3 V,vec3 N,float rough,vec3 F0){float a2=min(1.,rough*rough+.011),nl=max(dot(N,uL),0.),nv=clamp(dot(N,V),.03,1.);vec3 H=normalize(V+uL);return S*3.14159*ggx(max(dot(N,H),0.),a2)*vis(nl,nv,a2)*(F0+(1.-F0)*pow(1.-max(dot(V,H),0.),5.));}
float h1(float n){return fract(sin(n)*43758.5453);}
float h2(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1.,0.)),f.x),mix(h2(i+vec2(0.,1.)),h2(i+vec2(1.,1.)),f.x),f.y);}
float n3(vec3 p){vec3 i=floor(p),f=p-i;f=f*f*(3.-2.*f);float n=dot(i,vec3(1.,57.,113.));return mix(mix(mix(h1(n),h1(n+1.),f.x),mix(h1(n+57.),h1(n+58.),f.x),f.y),mix(mix(h1(n+113.),h1(n+114.),f.x),mix(h1(n+170.),h1(n+171.),f.x),f.y),f.z);}
`;
  const LED='mix(vec3(.04,.62,1.),vec3(1.,.40,.03),b.z)';      /* what a hand may take is lit blue, what a foot may take amber */
  const BELTF=`#version 300 es
#define ROOMF env
${SURF}
in vec3 vP,vM;in vec2 vL;uniform sampler2DArray tL,tC,tN,tSt;uniform sampler2D tWall;uniform vec4 uK0,uFin,uLa[4],uLb[4];      /* lit holds: where, how turned, how big; shape, how bright, hand or foot */uniform vec2 uSW,uSL,uK1;uniform vec3 uXa,uYa,uZa;uniform float uLights,uRoll,uNrm;
vec3 lit(float l,vec2 p,vec2 k){return (exp2(texture(tL,vec3(p,l)).rgb*k.x)-1.)*k.y;}
#define SL ${SLAT.toFixed(6)}
void main(){
 vec3 V=uEye-vP;float dist=length(V);V/=dist;vec2 m=vM.xy;vec2 gx=dFdx(m),gy=dFdy(m);vec2 w=sqrt(gx*gx+gy*gy);      /* how much of the board one dot of the picture covers */
 float s=(m.y+uRoll)/SL,id=floor(s),f=(s-id)*SL,k=mod(id,${NS}.);vec2 rn=vec2(h1(k*3.17+1.),h1(k*7.31+2.));
 /* the wood: each slat cut from another place in the sheet, and not quite the same tone */
 vec2 st=vec2(m.x+rn.x*7.,f+rn.y*5.)*uFin.y;if(rn.x>.5)st.x=-st.x;vec2 dx=gx*uFin.y,dy=gy*uFin.y;vec4 c=textureGrad(tC,vec3(st.x,-st.y,uFin.x),dx,-dy*vec2(-1.,1.)),n=textureGrad(tN,vec3(st.x,-st.y,uFin.x),dx,-dy*vec2(-1.,1.));
 vec3 base=c.rgb*mix(vec3(.90,.88,.84),vec3(1.06,1.04,1.02),h1(k*1.7+4.));float rough=mix(.5,n.b,uNrm)*.9+.06;vec2 b=(n.xy*2.-1.)*uFin.z*uNrm;if(rn.x>.5)b.x=-b.x;
 /* between two slats: a slit, its edges broken by sandpaper */
 float up=SL-f,e=min(up,f),py=max(w.y,2e-4),gap=clamp((.00115-e)/py+.5,0.,1.)*min(1.,.0023/py+.15);float ed=.0016+py*.5,tT=smoothstep(.0011+ed*1.5,.0011,up),tB=smoothstep(.0011+ed*1.5,.0011,f),ek=min(1.,.0016/py+.1);
 float ao=1.-.35*exp(-max(e-.0011,0.)/.0032)*min(1.,.004/py);b.y+=(tT-tB)*.75*ek;
 /* a row of holes with threaded inserts behind them, for holds to be screwed into */
 vec2 hc=vec2((floor(m.x/.157-.5)+1.)*.157,SL*.5),hq=vec2(m.x-hc.x,f-hc.y);if(abs(hc.x)>.69)hq=vec2(9.);float hr=length(hq),ph=max(max(w.x,w.y),2e-4),hole=clamp((.0056-hr)/ph+.5,0.,1.),rim=smoothstep(.0056+.0011+ph,.0056,hr)*(1.-hole);b+=hq/max(hr,1e-4)*rim*-.55*min(1.,.0011/ph);
 /* what holds the slat to the belt: a domed bolt at each end */
 vec2 bq=vec2(abs(m.x)-.716,f-SL*.5);bq.y=abs(bq.y)-.045;float br=length(bq),bolt=clamp((.0068-br)/ph+.5,0.,1.);vec2 bn=vec2(bq.x*sign(m.x),(f-SL*.5)>0.?bq.y:-bq.y)/.0068;ao*=1.-.35*exp(-max(br-.0068,0.)/.003)*(1.-bolt);
 /* shoes leave black, hands leave white */
 vec4 wl=texture(tWall,vec2(m.x/1.52+.5,(m.y+.07)/2.2));
 float y0=m.y+uRoll;vec2 cl=vec2(floor(m.x/.13),k);float c1=h2(cl+3.7),c2=h2(cl+11.3),c3=h2(cl+23.9);
 if(c1>.52){vec2 o=vec2((fract(m.x/.13)-.5)*.13-(c2-.5)*.06,f-SL*.5-(c3-.5)*.05);float an=(c2-.5)*1.1,cs=cos(an),sn=sin(an);o=vec2(o.x*cs-o.y*sn+o.y*o.y*(c3-.5)*9.,o.x*sn+o.y*cs);float ln=.014+.030*c3,wd=.0022+.0045*fract(c1*17.);
  float sm=smoothstep(wd+.0016+w.x,wd*.2,abs(o.x))*smoothstep(ln,ln*.35,abs(o.y))*(.35+.65*n2(vec2(o.x*1300.,o.y*70.)+c1*90.))*smoothstep(.72,.5,abs(m.x));base=mix(base,base*vec3(.34,.33,.33),sm*(.35+.5*fract(c1*31.)));}
 float ck=wl.a*(.35+.65*n2(vec2(m.x*61.,y0*47.)))*(.7+.6*n2(vec2(m.x*400.,y0*260.)));ck+=.10*smoothstep(.45,.8,n2(vec2(m.x*5.,y0*4.)+3.));base=mix(base,vec3(.80,.79,.77),clamp(ck,0.,.85)*(1.-hole)*(1.-gap));rough=mix(rough,.9,clamp(ck,0.,1.));
 vec3 Ng=uZa,N=normalize(uXa*b.x+uYa*b.y+uZa*sqrt(max(1.-min(dot(b,b),.9),.1)));float metal=0.;
 if(bolt>0.){vec3 bN=normalize(uXa*bn.x*.9+uYa*bn.y*.9+uZa);N=normalize(mix(N,bN,bolt));metal=bolt;base=mix(base,vec3(.60,.59,.57),bolt);rough=mix(rough,.34,bolt);}
 vec3 e0=lit(0.,vL,uK0.xy),e1=lit(1.,vL,uK0.zw)*uLights,es=(lit(uSL.x,vL,uK1)*uSW.x+lit(uSL.y,vL,uK1)*uSW.y)*uSunC/26.;
 vec3 dw=normalize(vec3(clamp(vP.x,-2.,2.),1.25,2.75)-vP);float g0=dot(Ng,dw),kw=(.42+.58*max(dot(N,dw),0.))/(.42+.58*max(g0,0.)),kc=(1.6+N.y)/(1.6+Ng.y);
 vec3 E=(e0*kw*mix(wl.r,wl.b,.62)+e1*kc*mix(wl.r,wl.g,.62)+es*kc*wl.r)*ao;
 vec3 led=vec3(0.);for(int i=0;i<4;i++){vec4 b=uLb[i];if(b.y>.004){vec2 o=m-uLa[i].xy;float R=.16*uLa[i].w,sn=sin(uLa[i].z),cs=cos(uLa[i].z);o=vec2(o.x*cs+o.y*sn,o.y*cs-o.x*sn)/R;float q=max(abs(o.x),abs(o.y));if(q<1.){float a=1.-textureLod(tSt,vec3(o*.5+.5,b.x),0.).r;a*=smoothstep(1.,.7,q);led+=${LED}*(b.y*(a*a*a*52.+a*a*12.));}}}
 E+=led;
 float nl;vec3 S=sunOn(vP,N,Ng,nl);vec3 F0=mix(vec3(.04),base,metal);
 float dark=max(gap,hole*.92);vec3 col=base*(1.-metal)*(E+S)+(mirror(vP,V,N,Ng,rough,F0,E,ao*wl.r)+(nl>0.?glint(S,V,N,rough,F0):vec3(0.)))*(1.-dark);
 col=mix(col,base*E*.05,gap);{float th=hole*smoothstep(.0030,.0052,hr);col=mix(col,vec3(.5)*E*(.10+.32*th*clamp(.5+hq.y/.008,0.,1.)),hole);}
 if(uHov>.001)col+=(base*.35+.02)*pow(1.-clamp(dot(Ng,V),0.,1.),2.2)*uHov*uC;
 o=vec4(toLog(col),1.);}`;
  const HOLDV=`#version 300 es
precision highp float;precision highp int;
layout(location=0) in vec3 aP;layout(location=1) in vec4 aN;layout(location=2) in vec4 iA;layout(location=3) in vec4 iB;
uniform mat4 uVP,uWM;uniform float uSz;
#ifndef DEEP
${PROBE}
${LIMBS}
${SHADE}
out vec3 vP,vN,vQ,vE;out float vA;flat out vec4 vB;
#endif
void main(){vec3 q=aP*uSz*vec3(iA.w,iA.w,iB.y);float s=sin(iA.z),c=cos(iA.z);vec3 m=vec3(q.x*c-q.y*s+iA.x,q.x*s+q.y*c+iA.y,q.z);vec4 P=uWM*vec4(m,1.);gl_Position=uVP*P;
#ifndef DEEP
 vec3 n=normalize(aN.xyz/vec3(iA.w,iA.w,iB.y));n=vec3(n.x*c-n.y*s,n.x*s+n.y*c,n.z);vP=P.xyz;vN=mat3(uWM)*n;vQ=aP*uSz;vA=aN.w;vB=iB;float op;vE=among(air(m),m,n,mat3(uWM),${NC-4},0.,op);vA*=op;
#endif
}`;
  const HOLDF=`#version 300 es
#define ROOMF envS
${SURF}
in vec3 vP,vN,vQ,vE;in float vA;flat in vec4 vB;uniform vec3 uHue[3];
void main(){vec3 V=normalize(uEye-vP),Ng=normalize(vN),N=Ng;int h=int(vB.z);float seed=fract(vB.z)*97.;float px=length(fwidth(vQ));
 vec3 base=uHue[h];float ao=vA;
 /* cast resin with sand in it */
 float g=n3(vQ*620.+seed),g2=n3(vQ*240.+seed*2.);base*=1.+.16*(g2-.5)*smoothstep(.004,.001,px)+.10*(g-.5)*smoothstep(.0016,.0006,px);float cl=n3(vQ*38.+seed);base*=.93+.14*cl;
 vec3 gr=vec3(n3(vQ*420.+11.+seed),n3(vQ*420.+31.+seed),n3(vQ*420.+53.+seed))-.5;N=normalize(N+gr*.34*smoothstep(.0030,.0008,px));
 float rough=.66,metal=0.;vec3 E=vE*ao;
 /* chalk settles where the hands go: on top, behind the lip */
 float lw=floor(vB.w*.5),chk=vB.w-2.*lw,ck=chk*smoothstep(.05,.75,Ng.y+.35*(cl-.5))*(.45+.75*n3(vQ*90.+seed*3.))+chk*.22*smoothstep(.55,.9,cl);base=mix(base,vec3(.84,.83,.81),clamp(ck,0.,.9));rough=mix(rough,.92,clamp(ck,0.,1.));
 /* rubber, lower down */
 base*=1.-.35*smoothstep(.58,.8,n3(vQ*vec3(60.,24.,60.)+seed*5.))*smoothstep(.0,.03,vQ.z);
 /* the bolt: a socket head in its seat */
 vec2 q=vQ.xy-vec2(0.,-.004);float d=length(q);if(d<.0125&&vQ.z>.012){float e=max(px,2e-4),bk=clamp((.0086-d)/e+.5,0.,1.);vec2 hx=abs(q);float sx=max(hx.x*.866025+hx.y*.5,hx.y),so=clamp((.0044-sx)/e+.5,0.,1.);base=mix(base*mix(1.,.45,smoothstep(.0125,.0086,d)),vec3(.36,.355,.35),bk);metal=bk;rough=mix(rough,.52,bk);N=normalize(mix(N,Ng,bk));ao*=1.-.9*so*bk;E*=1.-.88*so*bk;}
 float nl;vec3 S=sunOn(vP,N,Ng,nl),F0=mix(vec3(.04),base,metal);vec3 col=base*(1.-metal)*(E+S)+mirror(vP,V,N,Ng,rough,F0,E,ao)+(nl>0.?glint(S,V,N,rough,F0):vec3(0.));
 if(lw>.5){vec3 b=vec3(0.,0.,step(15.5,lw));float k=(lw-16.*b.z)/15.;col+=${LED}*k*(.05+1.5*exp(-max(vQ.z,0.)/.0055)+base*.30*exp(-max(vQ.z,0.)/.03));}
 if(uHov>.001)col+=(base*.35+.02)*pow(1.-clamp(dot(Ng,V),0.,1.),2.2)*uHov*uC;
 o=vec4(toLog(col),1.);}`;
  const MANF=`#version 300 es
#define ROOMF envS
${SURF}
in vec3 vP,vN,vR,vE;in vec2 vU;in vec4 vX,vW;flat in int vM;uniform sampler2D tSkin,tLogo;uniform vec3 uDir,uAmb;
${GRAIN}
/* creases: cloth that is pushed together falls into folds across the push, and cloth pulled one way folds along the pull. Everything carries its own slope (y, z: to both
   sides of the pattern), so nothing has to be guessed from dot to dot */
vec3 n2d(vec2 p){vec2 i=floor(p),f=fract(p),u=f*f*(3.-2.*f),d=6.*f*(1.-f);float a=h2(i),b=h2(i+vec2(1.,0.)),c=h2(i+vec2(0.,1.)),e=h2(i+vec2(1.,1.)),k=a-b-c+e;return vec3(a+(b-a)*u.x+(c-a)*u.y+k*u.x*u.y,d*(vec2(b-a,c-a)+k*u.yx));}
vec3 crease(vec2 g){const vec2 A=vec2(.45,.6),B=vec2(.4,.7),C=vec2(1.9,1.5);vec3 w1=n2d(g*A+7.3),w2=n2d(g*B+2.1);vec2 h=g+vec2(w1.x,w2.x)*1.1;vec3 a=n2d(h),b=n2d(h*C+19.7);
 float t=2.*b.x-1.,q=sqrt(t*t+.02),r=1.-q;vec2 d=a.yz*(4.8*a.x*(1.-a.x))-b.yz*C*(t/q*.8*r);return vec3(a.x*a.x*(3.-2.*a.x)*.80+r*r*.20,d+1.1*(d.x*w1.yz*A+d.y*w2.yz*B));}
vec2 slope=vec2(0.);
float creases(vec3 R,vec4 w,float base,float f,float high){bool sl=inSleeve(R);float u,v=R.y;vec3 dv=vec3(0.,1.,0.),du;
 if(sl){dv=normalize(vec3(-sign(R.x)*.62,.78,.05));vec3 o=R-vec3(sign(R.x)*.255,1.20,-.03);v=dot(R,dv);o-=dv*dot(o,dv);vec3 e=normalize(vec3(0.,0.,1.)-dv*dv.z),g=cross(dv,e);u=atan(dot(o,g),dot(o,e))*.075+sign(R.x);du=cross(dv,o)*.075/max(dot(o,o),1e-4);}
 else{vec2 o=vec2(R.x,R.z+.02);u=atan(o.x,o.y)*.15;du=vec3(o.y,0.,-o.x)*.15/max(dot(o,o),1e-4);float l=smoothstep(.86,.74,R.y);if(l>0.){float q=sign(R.x)*.105;o.x-=q;u=mix(u,q+atan(o.x,o.y)*.085,l);du=mix(du,vec3(o.y,0.,-o.x)*.085/max(dot(o,o),1e-4),l);}}
 vec4 s=max(w+base+.45*max(-min(min(w.x,w.y),min(w.z,w.w)),0.),0.),k=s/sqrt(s+.022);vec3 G=vec3(0.),c;float deep=0.;const float S=.7071;vec3 dp=(du+dv)*S,dm=(dv-du)*S;float p=(u+v)*S,m=(v-u)*S;
 if(k.x>.012){c=crease(vec2(v,u*.17)*f);G+=k.x*(c.y*dv+.17*c.z*du);deep+=k.x*k.x*(1.-c.x);}
 if(k.y>.012){c=crease(vec2(u,v*.14)*f+31.);G+=k.y*(c.y*du+.14*c.z*dv);deep+=k.y*k.y*(1.-c.x);}
 if(k.z>.012){c=crease(vec2(p,m*.17)*f+57.);G+=k.z*(c.y*dp+.17*c.z*dm);deep+=k.z*k.z*(1.-c.x);}
 if(k.w>.012){c=crease(vec2(m,p*.17)*f+83.);G+=k.w*(c.y*dm+.17*c.z*dp);deep+=k.w*k.w*(1.-c.x);}
 G*=f*high;G/=sqrt(1.+dot(G,G)*.6);slope+=vec2(dot(G,dFdx(R)),dot(G,dFdy(R)));return min(deep*.9,.45);}
uniform sampler2D tFo;uniform float uFo;
vec3 fo(vec2 p,vec3 du,vec3 dv,vec3 X,vec3 Y,float px){const vec2 S=vec2(1024.,512.);vec3 t=textureGrad(tFo,p/S,vec2(dot(du,X),dot(dv,X))/px/S,vec2(dot(du,Y),dot(dv,Y))/px/S).rgb;return vec3((t.rg*255.-128.)*(1.2/127.),t.b);}
float folds(vec3 R,bool top){if(uFo<=0.)return 1.;const float T=6.2831853;vec3 X=dFdx(R),Y=dFdy(R),du,dv=vec3(0.,1.,0.),t,G;
 if(top&&inSleeve(R)){float q=sign(R.x),px=.075*T/240.;dv=normalize(vec3(-q*.62,.78,.05));vec3 o=R-vec3(q*.255,1.20,-.03);float v=dot(R,dv);o-=dv*dot(o,dv);vec3 e=normalize(vec3(0.,0.,1.)-dv*dv.z),g=cross(dv,e);du=cross(dv,o)*.075/max(dot(o,o),1e-4);
  t=fo(vec2((q<0.?128.:384.)+atan(dot(o,g),dot(o,e))*.075/px,clamp(360.+(v-.735)/px,356.,508.)),du,dv,X,Y,px);G=(t.x*du+t.y*dv)*.72;t.z=mix(1.,t.z,.65);}
 else{vec2 o=vec2(R.x,R.z+.02);float px=.15*T/496.,u=atan(o.x,o.y)*.15/px;du=vec3(o.y,0.,-o.x)*.15/max(dot(o,o),1e-4);
  t=top?fo(vec2(256.+u,clamp(8.+(R.y-.795)/px,4.,348.)),du,dv,X,Y,px):fo(vec2(768.+u,clamp(376.+(R.y-.715)/px,372.,508.)),du,dv,X,Y,px);G=t.x*du+t.y*dv;
  float l=top?0.:smoothstep(.86,.74,R.y);if(l>0.){float q=sign(R.x);px=.085*T/240.;o.x-=q*.105;du=vec3(o.y,0.,-o.x)*.085/max(dot(o,o),1e-4);vec3 a=fo(vec2((q<0.?640.:896.)+atan(o.x,o.y)*.085/px,clamp(8.+(R.y-.09)/px,4.,364.)),du,dv,X,Y,px);G=mix(G,a.x*du+a.y*dv,l);t.z=mix(t.z,a.z,l);}}
 slope+=vec2(dot(G,X),dot(G,Y))*uFo;return mix(1.,t.z,.5);}
vec3 bump(vec3 N,float h){vec3 dx=dFdx(vP),dy=dFdy(vP),r1=cross(dy,N),r2=cross(N,dx);float det=dot(dx,r1);vec3 g=sign(det)*((dFdx(h)+slope.x)*r1+(dFdy(h)+slope.y)*r2);return normalize(abs(det)*N-g);}
float wave(float a){return sin(a)*smoothstep(2.1,.9,fwidth(a));}
float line(float d,float w,float px){return clamp((w-abs(d))/px+.5,0.,1.)*min(1.,2.*w/px);}      /* a line of half width w, w and px in metres */
void main(){
 vec3 V=normalize(uEye-vP),Ng=normalize(vN);bool inside=!gl_FrontFacing;if(inside)Ng=-Ng;vec3 N=Ng,base=vec3(.5),R=vR;float lit=1.,rough=.9,metal=0.,sheen=0.,wrap=0.,f0=.04,ao=vX.z,h=0.,sx=abs(R.x);
 float px=max(length(dFdx(R)),length(dFdy(R)));px=max(px,1e-4);float fine=smoothstep(.0016,.0005,px);int m=vM;
 if(m==1){float hair=0.;      /* skin */
  base=texture(tSkin,vU).rgb;if(R.y>1.415)base=mix(base,vec3(.600,.348,.222),.94*smoothstep(1.418,1.455,R.y)*smoothstep(-.078,-.045,R.z));      /* the picture has the roots of its own hair painted on the nape */
  {float t=n3(R*31.)*.6+n3(R*87.)*.4;base*=mix(vec3(.80,.80,.84),vec3(.90,.84,.86),smoothstep(.3,.7,t));}rough=.60;f0=.026;wrap=1.;
  if(sx>.2&&R.y>.6){vec3 q=vec3(-sx,R.yz)-vec3(-.472,1.008,-.187);float t=dot(q,vec3(-.430,-.477,-.767));      /* the hands: chalk in every line, more toward the tips */
   float c=smoothstep(.0,.10,t)*(.30+.55*n3(R*170.))*(.65+.5*n3(R*520.));base=mix(base*mix(vec3(1.),vec3(1.05,.90,.86),smoothstep(.05,.14,t)),vec3(.82,.80,.77),clamp(c,0.,.72));rough=mix(rough,.85,c);if(vX.x>.4){rough=.34;f0=.04;}}
  else if(R.y>1.3){float br=smoothstep(.0045,.0,abs(R.y-1.5655+.10*(sx-.030)*(sx-.030)*18.))*smoothstep(.008,.016,sx)*smoothstep(.055,.040,sx)*step(R.z,-.10);base=mix(base,vec3(.02,.015,.012),br*(.5+.4*n3(R*900.)));
   /* cropped hair behind the ears and down the nape, under the hat */
   float sk=n3(R*vec3(1500.,170.,1500.)),hr=smoothstep(1.455,1.500,R.y)*smoothstep(-.052,-.030,R.z)+smoothstep(1.500,1.522,R.y)*smoothstep(.009,-.003,abs(R.z+.062))*step(.06,sx);hr=smoothstep(.16,.62,hr*1.15-.42*sk*(1.-hr*.55));base=mix(base,vec3(dot(base,vec3(.32,.48,.20)))*vec3(1.06,.985,.93),.82*smoothstep(.0,.45,hr));      /* between the stubble the skin looks ashen, not orange */
   base=mix(base,vec3(.011,.0085,.0075)*(.55+1.1*sk),hr*.97);rough=mix(rough,.58,hr);wrap=1.-.85*smoothstep(.0,.5,hr);hair=hr*(sk-.5);}
  h=((n3(R*1500.)-.5)*.00005+(n3(R*640.)-.5)*.00004)*smoothstep(.0011,.0004,px)+hair*.0016*smoothstep(.0016,.0006,px);}
 else if(m==2){      /* the shirt: washed cotton, printed on the back */
  base=vec3(.455,.021,.019)*(.94+.10*n3(R*vec3(60.,22.,60.))+.07*(n3(R*900.)-.5)*fine);sheen=.55;rough=.95;
  float d=vX.x*.08,c=vX.y*.08;
  float st=line(d-.0155,.00045,px)+line(d-.0195,.00045,px);st*=mix(.75,step(.28,fract((R.x+R.z)*240.)),fine);float sd=sx-(.166+.017*(R.y-1.17)/.165),seam=line(sd,.0007,px)*step(1.165,R.y)*(1.-step(c,.019));
  base*=1.-.38*min(1.,st)-.55*seam;h-=.0006*(smoothstep(.003,0.,abs(d-.0175)))+.0009*smoothstep(.004,0.,abs(sd))*step(1.165,R.y);h+=.0005*sin(R.x*900.)*smoothstep(.012,.003,abs(sd))*step(1.165,R.y)*.3;
  if(c<.0785&&c<.019){float a=atan(R.x,R.z+.019)*.11;float rb=wave(a*2100.);h+=.0004*rb;base*=.90+.05*rb;}base*=1.-.5*line(c-.0192,.0006,px);
  lit=2.;ao*=folds(R,true);{float q=uFo>0.?1.-smoothstep(.02,.055,d):1.;if(q>0.)ao*=1.-q*creases(R,vW,.003,40.,(uFo>0.?.0070:.0115)*q*smoothstep(.0055,.0022,px)*smoothstep(.012,.034,c));}
  vec2 q=vec2((R.x+.135)/.270,(R.y-1.035)/.2025);float l=texture(tLogo,vec2(q.x,1.-q.y)).r;if(R.z>.0&&!inside){if(q.x>0.&&q.x<1.&&q.y>0.&&q.y<1.){l*=1.-(.55*smoothstep(.60,.80,n3(R*210.))+.25*smoothstep(.55,.7,n3(R*vec3(40.,70.,40.))))*mix(.12,1.,smoothstep(.10,.14,q.y));base=mix(base,vec3(.76,.74,.69),l*.94);sheen*=1.-.8*l;rough=mix(rough,.72,l);h+=.00012*l;}}}
 else if(m==3){      /* trousers */
  base=vec3(.046,.058,.080)*(.90+.16*n3(R*vec3(70.,26.,70.))+.16*(n3(R*820.)-.5)*fine);sheen=.5;rough=.94;float d=vX.x*.08,c=vX.y*.08;
  if(d<.036){float a=atan(R.x-sign(R.x)*.18,R.z+.015)*.055;float rb=wave(a*1500.);h+=.0008*rb;base*=.84+.10*rb;}base*=1.-.5*line(d-.0362,.0007,px);
  float lg=smoothstep(.0,.03,sx-.02),sd=R.z+.012+.02*smoothstep(.55,.9,R.y);float seam=line(sd,.0006,px)*step(.036,d),top=(line(sd-.0045,.0004,px)+line(sd+.0045,.0004,px))*mix(.6,step(.3,fract(R.y*260.)),fine);base*=1.-.5*seam;base=mix(base,base*1.9+.006,top*.5*step(.036,d)*step(sx,.5));h-=.0007*smoothstep(.003,.0,abs(sd))*step(.036,d);
  lit=2.;ao*=folds(R,false);if(uFo<=0.)ao*=1.-creases(R,vW,.016,30.,.0230*smoothstep(.0055,.0022,px)*smoothstep(.030,.045,d));
  /* wiped hands */
  float w=smoothstep(.58,.68,R.y)*smoothstep(.88,.78,R.y)*smoothstep(.09,.17,sx)*smoothstep(.30,.85,n3(R*vec3(21.,9.,21.))*.62+n3(R*vec3(75.,34.,75.))*.30+n3(R*410.)*.20);base=mix(base,vec3(.42,.43,.44),w*.20);
  base=mix(base,base*1.35+.004,smoothstep(.11,.0,abs(R.y-.50))*smoothstep(.02,-.09,R.z)*.5);}
 else if(m==4){      /* the shoes: suede, and a rand of rubber drawn up over toe and heel */
  float edge=.030+.034*smoothstep(-.138,-.166,R.z)+.028*smoothstep(.006,.030,R.z)+.0015*sin(R.z*60.),rb=clamp((edge-R.y)/px*.8+.5,0.,1.);if(inside)rb=0.;
  vec3 su=vec3(.70,.385,.028)*(.86+.22*n3(R*130.)+.12*(n3(R*900.)-.5)*fine);float st=line(R.y-edge-.0032,.00045,px)*mix(.7,step(.3,fract((R.z+R.x)*230.)),fine);su*=1.-.35*st;su*=1.-.35*smoothstep(.5,.8,n3(R*36.))*smoothstep(.07,.03,R.y);if(inside||R.y>.092)su*=.30;
  vec3 ru=vec3(.020,.020,.022)+.05*smoothstep(.45,.85,n3(R*90.))*(.5+.5*n3(R*420.));base=mix(su,ru,rb);rough=mix(.92,.58,rb);sheen=mix(.5,0.,rb);h+=.0011*smoothstep(.0,.0016,edge-R.y)*.8;}
 else if(m==5){base=vec3(.019,.019,.021)+.06*smoothstep(.4,.9,n3(R*70.));rough=.62;}
 else if(m==6){base=vec3(.016,.016,.018)*(.8+.5*n3(R*300.));rough=.82;sheen=.35;h+=.00018*wave((R.z+R.y)*2600.);}
 else if(m==7){      /* the hat: a rib of knitted wool */
  float u=vU.x,v=mix(HV0,HV1,vU.y),n=96.,a=u*n,f=fract(a)-.5,rib=cos(f*6.2832);float row=v/.0046,w=abs(f)*2.;float kn=sin((row+w*.9)*6.2832),far=smoothstep(.0020,.0008,px);
  base=vec3(.008,.150,.155)*(.88+.22*n3(R*240.)+.10*(n3(R*1100.)-.5));float gro=smoothstep(.40,.5,abs(f));base*=mix(1.,(.74+.36*rib)*(1.-.5*gro)*(1.+.13*kn),far*.9+.1);h+=.0011*rib*far+.00035*kn*far;sheen=.9;rough=1.;
  vec2 q=vec2((fract(u-.085+.5)-.5)*.60,v-.0165);vec2 b=abs(q)-vec2(.0135,.0090);float tb=clamp(-max(b.x,b.y)/px+.5,0.,1.);if(tb>0.){vec3 t=vec3(.80,.215,.018)*(.9+.15*n3(R*700.));float lg=line(length((q-vec2(0.,.0))*vec2(1.,1.))-.0042,.0007,px)+line(q.y+q.x*-.35,.0006,px)*step(abs(q.x),.0085);t=mix(t,vec3(.02),clamp(lg,0.,1.)*.9);t*=1.-.4*line(max(b.x,b.y)+.0014,.0003,px);base=mix(base,t,tb);h*=1.-tb;sheen*=1.-tb*.7;rough=mix(rough,.7,tb);}
  ao*=mix(1.,.80+.2*rib,far);}
 else if(m==8){      /* the chalk bag */
  float u=vU.x,v=mix(BV0,BV1,vU.y);float w1=wave(u*1180.),w2=wave(v*3400.);base=vec3(.56,.235,.022)*(.86+.2*n3(R*120.)+.06*(w1+w2)+.10*(h2(floor(vec2(u*187.8,v*541.)))-.5)*smoothstep(.0012,.0005,px));rough=.95;sheen=.3;h+=.00020*(w1+w2);
  float bd=clamp((.0235-v)/px+.5,0.,1.);base=mix(base,vec3(.022),bd*step(-.004,v));base*=1.-.45*line(v-.0262,.0005,px)-.45*line(v-.112,.0005,px);
  float ck=smoothstep(.030,-.01,v+.012*n3(R*80.))*(.5+.6*n3(R*160.))+.35*smoothstep(.55,.8,n3(R*34.));base=mix(base,vec3(.84,.83,.81),clamp(ck,0.,.9));
  vec2 q=vec2((fract(u+.5)-.5)*.33,v-.066);vec2 b=abs(q)-vec2(.021,.013);float tb=clamp(-max(b.x,b.y)/px+.5,0.,1.);if(tb>0.){vec3 t=vec3(.74,.72,.66);float l=texture(tLogo,clamp(vec2(.5+q.x/.040,.5+q.y/.030),0.,1.)).r;t=mix(t,vec3(.03),l*.9);base=mix(base,t,tb);h*=1.-tb;}}
 else if(m==9){base=vec3(.86,.85,.83)*(.9+.12*n3(R*260.));rough=1.;h+=(n3(R*420.)-.5)*.0012;}
 else if(m==10){base=vec3(.027,.028,.031)*(.92+.16*n3(R*240.));rough=.78;sheen=.35;h+=.0002*wave((R.x+R.y*.25)*2400.);}
 else if(m==11){base=vec3(.50,.06,.03);rough=.8;}
 else if(m==12){base=vec3(.03);rough=.4;}
 else if(m==13){base=vec3(.52,.30,.13)*(.85+.3*n3(R*vec3(300.,40.,300.)));rough=.55;}
 else if(m==14){base=vec3(.10,.08,.06)*(.6+.9*h2(floor(R.xz*1400.)));rough=.9;}
 else if(m==15){base=vec3(.05,.05,.055);rough=.9;sheen=.3;}
 else if(m==17){float a=atan(R.x,R.z+.02)*.13,rb=wave(a*2300.);base=vec3(.030,.033,.040)*(.9+.16*n3(R*vec3(300.,90.,300.))+.08*rb);rough=.92;sheen=.45;h+=.00035*rb;}      /* a dark vest under the shirt */
 else if(m==16){vec3 q=R-vec3(sign(R.x)*EYEX,EYEY,EYEZ);float r=length(q.xy);base=mix(vec3(.50,.45,.42),vec3(.06,.028,.014),smoothstep(.0062,.0054,r));base=mix(base,vec3(.004),smoothstep(.0029,.0023,r));if(q.z>0.)base=vec3(.5,.2,.15);rough=.08;f0=.04;ao*=.6+.4*smoothstep(.006,-.002,q.y);}
 N=bump(N,h);bool deep=inside&&m==3&&min(vX.x,vX.y)>.9;if(deep)ao=max(ao,.34);      /* far from an opening the inside only shows where a fold crosses itself: then it is a fold like any other */
 vec3 E=vE*clamp(1.+dot(N-Ng,uDir)*lit,.35,1.7)*(vX.z>.001?ao/vX.z:1.);if(deep)E=uAmb*.58;else if(inside)E*=.38;if(m==3)E=max(E,uAmb*mix(.11,.44,smoothstep(.17,.08,abs(R.y-.52))*smoothstep(.10,.15,sx)));
 float nl;vec3 F0=mix(vec3(f0),base,metal),dif;float nv=clamp(dot(N,V),.0,1.);
 vec3 S=sunOn(vP,N,Ng,nl),S0=S;
 if(wrap>0.){      /* light goes a little way through skin: the edge of a shadow is red */
  float g=dot(Ng,uL);if(g>-.30&&g<.35&&dot(uSunC,vec3(1.))>0.){float op=sunOpen(vP)*sunShade(vP+uL*.004,Ng,ign(gl_FragCoord.xy));vec3 w=max((g+vec3(.30,.13,.07))/(1.+vec3(.30,.13,.07)),0.)-max(g,0.);S+=uSunC*op*w*vec3(.9,.42,.30)/3.14159;}
  E*=mix(vec3(1.),vec3(1.10,.97,.93),1.-ao);}
 dif=base*(1.-metal)*(E+S);if(sheen>0.)dif+=(base*.7+.012)*pow(1.-nv,2.6)*sheen*(E+S*.5);
 vec3 col=dif+(mirror(vP,V,N,Ng,rough,F0,E,min(ao,vX.w))+(nl>0.?glint(S0,V,N,max(rough,.28),F0):vec3(0.)))*(sheen>.3?.55:1.);
 o=vec4(toLog(col),1.);}`;
  /* the counter in the hood: how high, in lit strokes behind dark glass */
  const TELLV=`#version 300 es
precision highp float;precision highp int;uniform mat4 uVP;out vec3 vP;out vec2 q;const vec2 H=vec2(.1620,.0362);const vec3 C0=vec3(2.8286,2.5525,.25);
void main(){q=(vec2(float(gl_VertexID&1),float(gl_VertexID>>1))*2.-1.)*H;vP=C0+vec3(0.,q.y,-q.x);gl_Position=uVP*vec4(vP,1.);}`;
  const TELLF=`#version 300 es
#define ROOMF env
${SURF}
in vec3 vP;in vec2 q;uniform vec4 uNum;
float bar2(vec2 p,vec2 a,vec2 b){vec2 d=b-a,e=p-a;return length(e-d*clamp(dot(e,d)/dot(d,d),0.,1.));}
const int SEG[11]=int[11](119,36,93,109,46,107,123,37,127,111,0);
void main(){vec3 V=normalize(uEye-vP),N=vec3(-1.,0.,0.);float px=max(length(fwidth(q)),1e-5),on=0.,off=0.,lg=0.;vec2 p=q;p.x-=p.y*.13;
 const float w=.0125,h=.0200,t=.0026;
 for(int i=0;i<4;i++){vec2 o=p-vec2(-.112+float(i)*.042+(i>1?.012:0.),0.);if(abs(o.x)<=.030){int m=SEG[int(uNum[i]+.5)];
  vec2 P[7]=vec2[7](vec2(0.,h),vec2(-w,h*.5),vec2(w,h*.5),vec2(0.),vec2(-w,-h*.5),vec2(w,-h*.5),vec2(0.,-h));
  for(int k=0;k<7;k++){bool flatOne=k==0||k==3||k==6;vec2 e=flatOne?vec2(w-.0022,0.):vec2(0.,h*.5-.0022);float d=bar2(o,P[k]-e,P[k]+e)-t*.5,c=clamp(.5-d/px,0.,1.);if((m>>k&1)==1){on=max(on,c);lg+=exp(-max(d,0.)/.0042);}else off=max(off,c);}}}
 {vec2 o=p-vec2(-.112+1.66*.042,-h);float d=length(o)-.0022;on=max(on,clamp(.5-d/px,0.,1.));lg+=exp(-max(d,0.)/.004)*.6;}
 {vec2 o=p-vec2(.098,-.0095);float d=min(min(bar2(o,vec2(-.012,-.0095),vec2(-.012,.0075)),bar2(o,vec2(0.,-.0095),vec2(0.,.0075))),min(bar2(o,vec2(.012,-.0095),vec2(.012,.0075)),bar2(o,vec2(-.012,.0075),vec2(.012,.0075))))-.0009;on=max(on,clamp(.5-d/px,0.,1.)*.75);lg+=exp(-max(d,0.)/.003)*.3;}
 vec3 lit=vec3(1.,.30,.045);vec3 E=vec3(.35),col=vec3(.0035,.0033,.0032)+lit*(on*1.9+off*(1.-on)*.010+min(lg,2.)*.018)+mirror(vP,V,N,N,.10,vec3(.04),E,1.);
 o=vec4(toLog(col),1.);}`;
  /* chalk in the air: a hand slaps onto a hold, a body comes down on the mat */
  const PUFFV=`#version 300 es
precision highp float;precision highp int;uniform mat4 uVP,uWM;uniform vec3 uEye;layout(location=0) in vec4 iA;layout(location=1) in vec4 iB;out vec2 q;flat out vec3 k;out vec3 vE;
${PROBE}
void main(){vec2 c=vec2(float(gl_VertexID&1),float(gl_VertexID>>1))*2.-1.;q=c;k=iB.xyz;vec3 P=(uWM*vec4(iA.xyz,1.)).xyz,V=normalize(uEye-P),X=normalize(cross(vec3(0.,1.,0.),V)),Y=cross(V,X);Air a=air(iA.xyz);vE=(fall(a,vec3(0.,0.,1.))+fall(a,vec3(0.,1.,0.)))*.5;gl_Position=uVP*vec4(P+(X*c.x+Y*c.y)*iA.w,1.);}`;
  const PUFFF=`#version 300 es
precision highp float;precision highp int;in vec2 q;flat in vec3 k;in vec3 vE;out vec4 o;
${LOGC}
float h(vec2 p){p=fract(p*vec2(.1031,.1030)+k.x);p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
float w(vec2 p){vec2 i=floor(p),f=p-i;f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1.,0.)),f.x),mix(h(i+vec2(0.,1.)),h(i+vec2(1.)),f.x),f.y);}
void main(){float r=length(q);if(r>1.)discard;vec2 p=q*2.2+k.x*40.+k.z*vec2(.6,1.);float n=w(p)*.55+w(p*2.3+7.)*.3+w(p*5.1+3.)*.15,e=1.-r;
 o=vec4(toLog(vE*vec3(1.16,1.13,1.08)),k.y*e*e*(3.-2.*e)*smoothstep(.22,.78,n));}`;
  const IDF=`#version 300 es
precision highp float;out vec4 o;void main(){o=vec4(1.);}`;
  const P={body:prog(K.G.VSQ,BODYF),mat:prog(K.G.VSQ,MATF),copy:prog(K.G.VSQ,COPYF),near:prog(NEARV,NEARF),stamp:prog(STAMPV,STAMPF),belt:prog(BELTV,BELTF),hold:prog(HOLDV,HOLDF),holdD:prog(HOLDV,IDF,'#define DEEP\n'),tell:prog(TELLV,TELLF),puff:prog(PUFFV,PUFFF)};
  const A={},C={A,P,belt:false,G:null};let D=null;const WM=new Float32Array(16),PM=new Float32Array(16);
  const array=(n,d,f,fmt,type,data)=>{const t=gl.createTexture();gl.activeTexture(gl.TEXTURE0);gl.bindTexture(TA,t);gl.texStorage3D(TA,1,f,n,n,d);par(TA,gl.LINEAR,gl.LINEAR,gl.CLAMP_TO_EDGE);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);gl.pixelStorei(gl.UNPACK_ALIGNMENT,1);gl.texSubImage3D(TA,0,0,0,0,n,n,d,fmt,type,data);gl.pixelStorei(gl.UNPACK_ALIGNMENT,4);return t};
  const built=()=>{let ok=true;for(const k in P){if(!ready(P[k])){if(P[k].bad)throw Error('climb '+k+': '+P[k].bad);ok=false}}return ok};
  /* ---------- the machine: with the room ---------- */
  C.open=async get=>{
    D=await unpack(await get('wall.bin'));const M=D.meta,r=M.R,O=M.O;for(let i=0;i<3;i++){for(let j=0;j<3;j++){WM[j*4+i]=r[i][j];PM[i*4+j]=r[i][j]}WM[12+i]=O[i]}WM[15]=PM[15]=1;for(let j=0;j<3;j++)PM[12+j]=-(r[0][j]*O[0]+r[1][j]*O[1]+r[2][j]*O[2]);
    A.st=array(64,6,gl.RGBA8,gl.RGBA,gl.UNSIGNED_BYTE,(()=>{const q=new Uint8Array(64*64*6*4);for(let i=0;i<64*64*6;i++){q[i*4]=D.sh[i*3];q[i*4+1]=D.sh[i*3+1];q[i*4+2]=D.sh[i*3+2];q[i*4+3]=255}return q})());
    A.pb=gl.createTexture();gl.activeTexture(gl.TEXTURE0);gl.bindTexture(T3,A.pb);gl.texStorage3D(T3,1,gl.RGBA16F,7,11,35);par(T3,gl.LINEAR,gl.LINEAR,gl.CLAMP_TO_EDGE);gl.texParameteri(T3,gl.TEXTURE_WRAP_R,gl.CLAMP_TO_EDGE);
    A.wall=tex(384,576,gl.RGBA8,1);A.wallF=fbo(A.wall);gl.bindFramebuffer(gl.FRAMEBUFFER,null);
    A.vb=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,A.vb);{const n=M.nv*6,b=new ArrayBuffer(n*12),s=new Int16Array(b),c=new Int8Array(b);for(let i=0;i<n;i++){for(let k=0;k<3;k++)s[i*6+k]=D.hv[i*3+k];for(let k=0;k<4;k++)c[i*12+8+k]=D.hn[i*4+k]}gl.bufferData(gl.ARRAY_BUFFER,b,gl.STATIC_DRAW)}
    A.ib=gl.createBuffer();A.eb=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,A.ib);gl.bufferData(gl.ARRAY_BUFFER,120*32,gl.DYNAMIC_DRAW);
    A.va=[0,1,2,3,4,5].map(i=>{const v=gl.createVertexArray();gl.bindVertexArray(v);gl.bindBuffer(gl.ARRAY_BUFFER,A.vb);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,3,gl.SHORT,true,12,i*M.nv*12);gl.enableVertexAttribArray(1);gl.vertexAttribPointer(1,4,gl.BYTE,true,12,i*M.nv*12+8);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,A.eb);for(const l of [2,3]){gl.enableVertexAttribArray(l);gl.vertexAttribDivisor(l,1)}return v});
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,D.ht,gl.STATIC_DRAW);A.sv=gl.createVertexArray();gl.bindVertexArray(A.sv);gl.bindBuffer(gl.ARRAY_BUFFER,A.ib);for(const l of [0,1]){gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,4,gl.FLOAT,false,32,l*16);gl.vertexAttribDivisor(l,1)}gl.bindVertexArray(null);
    while(!built())await new Promise(f=>setTimeout(f,30));
    const m=K.mats().find(x=>x.name==='slats'),c=K.coat(m.tile);A.fin=[c.j,1/m.size,m.bump,0];A.coat=c.i;C.belt=true;return C};
  /* ---------- which hold is which ---------- */
  const frac=x=>x-Math.floor(x);
  const shapeOf=h=>h.sh??=(h.r>=.0505?0:[1,4,2,3,5,1,0][Math.floor(frac(h.ch*7.31)*7)]),sizeOf=h=>h.r/.052*1.02,turnOf=h=>h.a*.42;C.shapeOf=shapeOf;C.sizeOf=sizeOf;C.turnOf=turnOf;
  const gone=G=>G.scroll+(G.ahead||0);      /* the game moves in steps; the belt does not */
  const inst=new Float32Array(120*8),run=[],LA=new Float32Array(16),LB=new Float32Array(16);let total=0;
  /* a hold lights up and goes out softly. l.near: what this limb would take if it closed now */
  C.light=(G,dt)=>{for(const h of G.H){const l=G.L.find(l=>l.near===h),v=h.lit||0;if(!l&&!v)continue;if(l)h.foot=!l.arm;const n=v+((l?1:0)-v)*(1-Math.exp(-dt*(l?24:10)));h.lit=!l&&n<.03?0:n}};
  function place(G){const y0=gone(G),by=[[],[],[],[],[],[]];for(const h of G.H){const y=h.y-y0;if(y>-.25&&y<2.15)by[shapeOf(h)].push(h)}
    let n=0,nl=0;LB.fill(0);run.length=0;by.forEach((L,i)=>{const a=n;for(const h of L){if(n>=120)break;const k=sizeOf(h),c=h.hue??=Math.max(0,['#e0357c','#25a29c','#f39129'].indexOf(h.c));inst.set([h.x,h.y-y0,turnOf(h),k,i,k*(.9+.25*frac(h.ch*13.7)),c+frac(h.ch*5.13)*.97,(h.chalk??=(h.ch>.35?.25+.6*h.ch:.08))+(h.lit?2*(Math.round(h.lit*15)+(h.foot?16:0)):0)],n*8);if(h.lit&&nl<4){LA.set([h.x,h.y-y0,turnOf(h),k],nl*4);LB.set([i,h.lit,h.foot?1:0,0],nl*4);nl++}n++}run.push([a,n-a])});total=n;
    gl.bindBuffer(gl.ARRAY_BUFFER,A.ib);gl.bufferSubData(gl.ARRAY_BUFFER,0,inst,0,n*8)}
  /* light in the air, mixed as the lamps and the sun stand now */
  const mixed=new Float32Array(7*11*35*4);let mixAt='';
  function airs(s){const a=s.t*.07+.6,c=Math.cos(a),n=Math.sin(a),sun=s.sun??1,w=[1,s.lights??1,0,0,0,0];w[c>0?2:4]=c*c*sun;w[n>0?3:5]=n*n*sun;const key=w.map(v=>v.toFixed(3)).join();if(key===mixAt)return;mixAt=key;
    const M=D.meta,N=7*11*5,q=D.pb,col=[1,.79,.56];for(let k=0;k<9;k++)for(let ch=0;ch<3;ch++){const f=k*3+ch,b=f>>2,o=f&3;for(let i=0;i<N;i++){let v=0;for(let l=0;l<6;l++)if(w[l])v+=q[((l*9+k)*3+ch)*N+i]*M.sc[l]*w[l]*(l>1?col[ch]:1);mixed[(b*N+i)*4+o]=v}}
    gl.activeTexture(gl.TEXTURE0);gl.bindTexture(T3,A.pb);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);gl.texSubImage3D(T3,0,0,0,0,7,11,35,gl.RGBA,gl.FLOAT,mixed)}
  /* ---------- the climber: with the first visit ---------- */
  let H=null,pose=null,Q=null,man=false,FD=null;const HP={};
  const KQ=1.8/65535,LO=[-.65,-.05,-.40];
  const reader=async blob=>{   /* runs by itself in a worker */
    const o=await unpack(blob),M=o.meta,n=M.n,fq=o.fq,ri=o.ri,nf=fq.length/4,cnt=new Uint32Array(n+1),tri=i=>fq[i*4+3]===fq[i*4+2];
    for(let f=0;f<nf;f++){const k=tri(f)?3:4;for(let j=0;j<k;j++)cnt[ri[fq[f*4+j]]+1]++}for(let i=0;i<n;i++)cnt[i+1]+=cnt[i];
    const at=cnt.slice(),sg=new Uint16Array(cnt[n]*3);for(let f=0;f<nf;f++){const t=tri(f),k=t?3:4,v=[0,1,2,3].map(j=>ri[fq[f*4+j]]);for(let j=0;j<k;j++){const q=at[v[j]]++*3;sg[q]=v[(j+1)%k];sg[q+1]=t?65535:v[(j+2)%k];sg[q+2]=v[(j+k-1)%k]}}
    const R8=new Uint16Array(n*8),FR=new Uint16Array(n*8),shut=new Uint8Array(n),ln=new Uint8Array(n);
    for(let v=0;v<n;v++){const a=cnt[v],m=cnt[v+1]-a;if(!m){for(let i=0;i<8;i++)R8[v*8+i]=v;continue}const used=new Uint8Array(m);let s=0,open=false;
      for(let i=0;i<m;i++){let f=false;for(let j=0;j<m;j++)if(sg[(a+j)*3+2]===sg[(a+i)*3]){f=true;break}if(!f){s=i;open=true;break}}
      const r=[];let c=s,last=0;while(c>=0&&!used[c]){used[c]=1;const q=(a+c)*3;r.push(sg[q]);if(sg[q+1]!==65535)r.push(sg[q+1]);last=sg[q+2];c=-1;for(let j=0;j<m;j++)if(!used[j]&&sg[(a+j)*3]===last){c=j;break}}
      if(open)r.push(last);const L=r.length;for(let i=0;i<8;i++)R8[v*8+i]=L<=8?(i<L?r[i]:open?r[L-1]:r[0]):open?r[Math.round(i*(L-1)/7)]:r[Math.floor(i*L/8)];shut[v]=open?0:1;ln[v]=Math.min(L,255)}
    for(let v=0;v<n;v++)for(let i=0;i<8;i++){let p=v,c=R8[v*8+i];for(let k=0;k<2;k++){if(!shut[c]||ln[c]!==8)break;let j=0;while(j<8&&R8[c*8+j]!==p)j++;if(j>7)break;const q=R8[c*8+(j+4&7)];p=c;c=q}FR[v*8+i]=c}
    const ix=new Uint16Array(nf*6);let k=0;for(let f=0;f<nf;f++){const [a,b,c,d]=fq.subarray(f*4,f*4+4);ix[k++]=a;ix[k++]=b;ix[k++]=c;if(d!==c){ix[k++]=a;ix[k++]=c;ix[k++]=d}}
    o.ring=R8;o.far=FR;o.shut=shut;o.ix=ix.slice(0,k);o.parts=M.parts.map(p=>{let a=0,c=0;for(let f=0;f<nf;f++){if(f===p[4])a=c;c+=tri(f)?3:6;if(f===p[4]+p[5]-1)return [p[0],p[1],a,c-a]}});return o};
  const apart=blob=>new Promise((ok,no)=>{const u=URL.createObjectURL(new Blob(['const unpack='+unpack+',reader='+reader+';onmessage=e=>reader(e.data).then(r=>postMessage(r),x=>postMessage({bad:String(x.stack||x)}))'],{type:'text/javascript'})),w=new Worker(u),end=()=>{w.terminate();URL.revokeObjectURL(u)};w.onmessage=e=>{end();e.data.bad?no(Error(e.data.bad)):ok(e.data)};w.onerror=e=>{end();no(Error(e.message||'worker'))};w.postMessage(blob)}).catch(e=>{console.warn('climber: no worker',e);return reader(blob)});
  const pic=(b,f,srgb)=>createImageBitmap(b,{premultiplyAlpha:'none',colorSpaceConversion:'none'}).then(m=>{const t=tex(m.width,m.height,f,Math.floor(Math.log2(Math.max(m.width,m.height)))+1,gl.LINEAR_MIPMAP_LINEAR);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);gl.texSubImage2D(T2,0,0,0,gl.RGBA,gl.UNSIGNED_BYTE,m);gl.generateMipmap(T2);const x=gl.getExtension('EXT_texture_filter_anisotropic');if(x)gl.texParameterf(T2,x.TEXTURE_MAX_ANISOTROPY_EXT,4);m.close?.();return t});
  C.more=async(get,posing)=>{
    const [d,sk,lo,fl]=await Promise.all([get('climber.bin').then(apart),get('skin.avif').then(b=>pic(b,gl.SRGB8_ALPHA8)),get('logo.avif').then(b=>pic(b,gl.RGBA8)),Promise.all([get('folds.bin').then(unpack),get('folds.avif').then(b=>createImageBitmap(b,{premultiplyAlpha:'none',colorSpaceConversion:'none'}))]).catch(e=>{console.warn('climber: no folds',e);return null})]);H=d;A.skin=sk;A.logo=lo;const M=H.meta,n=M.n,h=Math.ceil(n/MW),N=MW*h,nap=R.nap;if(Math.abs(M.k-KQ)>1e-9||M.lo.some((v,i)=>v!==LO[i]))throw Error('climber: measures');A.h=h;
    const put=(f,fmt,type,a,w=MW,hh=h)=>{const t=tex(w,hh,f,1,gl.NEAREST);gl.pixelStorei(gl.UNPACK_ALIGNMENT,1);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);gl.texSubImage2D(T2,0,0,0,w,hh,fmt,type,a);gl.pixelStorei(gl.UNPACK_ALIGNMENT,4);return t};
    {const a=new Float32Array(N*4);for(let i=0;i<n;i++)for(let k=0;k<3;k++)a[i*4+k]=H.rp[i*3+k]*KQ+LO[k];A.rest=put(gl.RGBA32F,gl.RGBA,gl.FLOAT,a);const hp=Math.ceil(M.nc/MW),b=new Float32Array(MW*hp*4);for(let i=0;i<M.nc;i++)for(let k=0;k<3;k++)b[i*4+k]=H.pp[i*3+k]*KQ+LO[k];A.pat=put(gl.RGBA32F,gl.RGBA,gl.FLOAT,b,MW,hp)}await nap();
    const grow=(a,C0,c)=>{const o=new C0(N*c);o.set(a);return o};A.bi=put(gl.RGBA8UI,gl.RGBA_INTEGER,gl.UNSIGNED_BYTE,grow(H.bi,Uint8Array,4));A.bw=put(gl.RGBA8,gl.RGBA,gl.UNSIGNED_BYTE,grow(H.bw,Uint8Array,4));
    {const a=new Uint8Array(N*4);for(let i=0;i<n;i++){a[i*4]=H.mt[i];a[i*4+1]=H.ao[i];a[i*4+3]=H.shut[i]*255}A.mt=put(gl.RGBA8,gl.RGBA,gl.UNSIGNED_BYTE,a)}A.rg=put(gl.RGBA8,gl.RGBA,gl.UNSIGNED_BYTE,grow(H.rg,Uint8Array,4));await nap();
    for(const [k,src] of [['n',H.ring],['f',H.far]]){const a=new Uint16Array(N*4),b=new Uint16Array(N*4);for(let i=0;i<n;i++)for(let j=0;j<4;j++){a[i*4+j]=src[i*8+j];b[i*4+j]=src[i*8+4+j]}A[k+'a']=put(gl.RGBA16UI,gl.RGBA_INTEGER,gl.UNSIGNED_SHORT,a);A[k+'b']=put(gl.RGBA16UI,gl.RGBA_INTEGER,gl.UNSIGNED_SHORT,b)}await nap();
    {   /* shapes of the cloth: K x three numbers, four to a dot */
      const KN=M.K,L=KN*3/4,hc=Math.ceil(M.nc/MW),t=A.shp=gl.createTexture();gl.activeTexture(gl.TEXTURE0);gl.bindTexture(TA,t);gl.texStorage3D(TA,1,gl.RGBA8_SNORM,MW,hc,L);par(TA,gl.NEAREST,gl.NEAREST,gl.CLAMP_TO_EDGE);const a=new Int8Array(MW*hc*4);
      for(let l=0;l<L;l++){for(let j=0;j<4;j++){const f=l*4+j,k=f/3|0,c=f%3,o=(k*3+c)*M.nc;for(let i=0;i<M.nc;i++)a[i*4+j]=H.sh[o+i]}gl.bindTexture(TA,t);gl.texSubImage3D(TA,0,0,0,l,MW,hc,1,gl.RGBA,gl.BYTE,a);if(l%6===5)await nap()}}
    if(fl){const [f,im]=fl,m=f.meta,z=K.small?.5:1,FW=1024*z,FH=512*z,hc=Math.ceil(M.nc/MW),L=m.M*2,lay=(w,h,n,F,mip)=>{const t=gl.createTexture();gl.activeTexture(gl.TEXTURE0);gl.bindTexture(TA,t);gl.texStorage3D(TA,1,F,w,h,n);par(TA,gl.NEAREST,gl.NEAREST,gl.CLAMP_TO_EDGE);return t};
      A.fl=lay(FW,FH,m.M,gl.RGBA8);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);for(let l=0;l<m.M;l++){const b=await createImageBitmap(im,0,512*l,1024,512,{premultiplyAlpha:'none',colorSpaceConversion:'none',...(z<1?{resizeWidth:FW,resizeHeight:FH,resizeQuality:'high'}:{})});gl.activeTexture(gl.TEXTURE0);gl.bindTexture(TA,A.fl);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);gl.texSubImage3D(TA,0,0,0,l,FW,FH,1,gl.RGBA,gl.UNSIGNED_BYTE,b);b.close?.();await nap()}im.close?.();
      A.br=lay(MW,hc,L,gl.R8_SNORM);const a=new Int8Array(MW*hc*L);for(let i=0;i<M.nc;i++)for(let l=0;l<L;l++)a[l*MW*hc+i]=f.bh[i*L+l];gl.pixelStorei(gl.UNPACK_ALIGNMENT,1);gl.texSubImage3D(TA,0,0,0,0,MW,hc,L,gl.RED,gl.BYTE,a);gl.pixelStorei(gl.UNPACK_ALIGNMENT,4);
      const r=new Int8Array(MW*hc*4);for(let i=0;i<M.nc;i++)for(let k=0;k<3;k++)r[i*4+k]=f.rn[i*3+k];A.rn=put(gl.RGBA8_SNORM,gl.RGBA,gl.BYTE,r,MW,hc);A.fo=tex(FW,FH,gl.RGBA8,6,gl.LINEAR_MIPMAP_LINEAR);A.foF=fbo(A.fo);gl.bindFramebuffer(gl.FRAMEBUFFER,null);
      const dim=m.dims.reduce((a,b)=>a+b,0);let o=0;FD={M:m.M,L,FW,FH,step:m.step,rect:m.rect.map(r=>r.map(v=>v*z)),X:m.dims.map(n=>{const a=new Float32Array(L*n);for(let i=0;i<L;i++)for(let k=0;k<n;k++)a[i*n+k]=f.fe[i*dim+o+k]*m.fs;o+=n;return a}),n:m.dims,S:m.dims.map(()=>new Float32Array(L)),i:new Int32Array(24),w:new Float32Array(24),g:new Float32Array(6)};HP.fold=prog(K.G.VSQ,FOLDF);await nap()}
    else{const t=A.br=gl.createTexture();gl.activeTexture(gl.TEXTURE0);gl.bindTexture(TA,t);gl.texStorage3D(TA,1,gl.R8_SNORM,1,1,1);par(TA,gl.NEAREST,gl.NEAREST,gl.CLAMP_TO_EDGE);A.rn=tex(1,1,gl.RGBA8_SNORM,1,gl.NEAREST);A.fo=tex(1,1,gl.RGBA8,1,gl.NEAREST)}      /* without them the cloth is only smoother */
    A.bone=tex(NBONE,2,gl.RGBA32F,1,gl.NEAREST);A.co=tex(M.K/4,18,gl.RGBA32F,1,gl.NEAREST);A.pos=tex(MW,h,gl.RGBA32F,1,gl.NEAREST);A.posF=fbo(A.pos);A.nor=tex(MW,h,gl.RGBA16F,1,gl.NEAREST);A.irr=tex(MW,h,gl.RGBA16F,1,gl.NEAREST);A.wr=tex(MW,h,gl.RGBA16F,1,gl.NEAREST);A.norF=fbo(A.nor);[A.irr,A.wr].forEach((t,i)=>gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT1+i,T2,t,0));gl.drawBuffers([0,1,2].map(i=>gl.COLOR_ATTACHMENT0+i));A.body=tex(144,216,gl.RGBA8,1);A.bodyF=fbo(A.body);A.pad=tex(128,96,gl.RGBA8,1);A.padF=fbo(A.pad);gl.bindFramebuffer(gl.FRAMEBUFFER,null);
    {const m=H.ri.length,b=new ArrayBuffer(m*16),u=new Uint16Array(b),c=new Uint8Array(b);for(let i=0;i<m;i++){const v=H.ri[i],src=v<M.nc?H.pp:H.rp;for(let k=0;k<3;k++)u[i*8+k]=src[v*3+k];u[i*8+3]=v;u[i*8+4]=H.ru[i*2];u[i*8+5]=H.ru[i*2+1];c[i*16+12]=H.mt[v];c[i*16+14]=H.ex[v*2];c[i*16+15]=H.ex[v*2+1]}
      A.mv=gl.createVertexArray();gl.bindVertexArray(A.mv);const vb=gl.createBuffer(),eb=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,vb);gl.bufferData(gl.ARRAY_BUFFER,b,gl.STATIC_DRAW);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,eb);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,H.ix,gl.STATIC_DRAW);gl.enableVertexAttribArray(0);gl.vertexAttribIPointer(0,4,gl.UNSIGNED_SHORT,16,0);gl.enableVertexAttribArray(1);gl.vertexAttribPointer(1,2,gl.UNSIGNED_SHORT,true,16,8);gl.enableVertexAttribArray(2);gl.vertexAttribPointer(2,4,gl.UNSIGNED_BYTE,true,16,12);gl.bindVertexArray(null)}
    const nums=x=>{const t=x.toFixed(6);return t};const U2=M.uvr;const fix=x=>x.replace(/\bKQ\b/g,nums(KQ)).replace(/\bLO\b/g,`vec3(${LO.map(nums)})`).replace('GROUPS',String(M.K/4)).replace('HV0',nums(U2.hat[0][1])).replace('HV1',nums(U2.hat[1][1])).replace('BV0',nums(U2.bag[0][1])).replace('BV1',nums(U2.bag[1][1])).replace('EYEX',nums(Math.abs(M.eye[0][0]))).replace('EYEY',nums(M.eye[0][1])).replace('EYEZ',nums(M.eye[0][2]));
    HP.place=prog(K.G.VSQ,fix(PLACEF));HP.face=prog(K.G.VSQ,FACEF);HP.man=prog(fix(MANV),fix(MANF));HP.manD=prog(fix(MANV),IDF,'#define DEEP\n');
    for(;;){let ok=true;for(const k in HP){if(!ready(HP[k])){if(HP[k].bad)throw Error('climber '+k+': '+HP[k].bad);ok=false}}if(ok)break;await new Promise(f=>setTimeout(f,20))}
    Q=posing;const G=Q.makeRig(M.J);pose=C.pose=Q.makePose(G);rules(G);C.man=true;return C};
  /* ---------- where fingers and toes go on a hold ---------- */
  C.rim=G=>(h,roll,hand)=>{if(h.mat)return [h.x,h.y,h.z];const M=D.meta,i=shapeOf(h),k=sizeOf(h),kz=k*(.9+.25*frac(h.ch*13.7)),a=turnOf(h),ph=Math.max(-1.19,Math.min(1.19,(hand?roll:0)+a)),x=(ph+1.2)/2.4*8,j=Math.min(7,Math.floor(x)),f=x-j,r=M.rims[i],v=[0,1,2,3].map(c=>r[j][c]+(r[j+1][c]-r[j][c])*f),w=ph-a,sn=Math.sin(w),cs=Math.cos(w),y=h.y-gone(G);
    return hand?[h.x+sn*v[0]*k,y+cs*v[0]*k,v[1]*kz]:[h.x+sn*v[2]*k,y+cs*v[2]*k-.002,v[3]*kz*.62]};
  /* ---------- the cloth: which of the simulated shapes, for this pose ---------- */
  const m3=(q,v)=>Q.math.qr(q,v),inv=q=>Q.math.qc(q);let feats=null,CO=null,VE=null,TG=null,gUp=[0,1,0];
  function rules(G){const M=H.meta,ID=Q.ID,KN=M.K,q=()=>pose.q,rel=(a,b,v)=>m3(inv(pose.q[ID[a]]),m3(pose.q[ID[b]],v)),up=b=>m3(inv(pose.q[ID[b]]),gUp),mul=(v,k)=>v.map(x=>x*k),{sub,unit,cross}=Q.math,ax={},sd={};
    for(const s of 'LR'){ax['a'+s]=unit(sub(G.j[ID['la1'+s]],G.j[ID['ua1'+s]]));ax['l'+s]=unit(sub(G.j[ID['sh1'+s]],G.j[ID['th1'+s]]));for(const k of ['a','l'])sd[k+s]=unit(cross(ax[k+s],[0,0,1]))}
    feats=()=>{const F={};for(const s of 'LR'){F['sleeve'+s]=[...rel('sp1','ua1'+s,ax['a'+s]),...mul(rel('sp1','ua2'+s,sd['a'+s]),.5),...mul(up('ua2'+s),.55)];F['leg'+s]=[...rel('hips','th1'+s,ax['l'+s]),...mul(rel('hips','th2'+s,sd['l'+s]),.55),...mul(rel('th2'+s,'sh1'+s,ax['l'+s]),.9),...mul(up('th1'+s),.45)]}
      const a=F.sleeveL.slice(0,3),b=F.sleeveR.slice(0,3),c=F.legL.slice(0,3),d=F.legR.slice(0,3);F.trunk=[...mul(a,.55),...mul(b,.55),...mul(up('sp1'),.9),...mul(rel('hips','sp1',[0,1,0]),1.1),...mul(rel('hips','sp1',[0,0,1]),.8),...mul(c,.25),...mul(d,.25)];F.seat=[...mul(c,.8),...mul(d,.8),...mul(up('hips'),.8),...mul(rel('hips','sp3',[0,1,0]),.8)];return F};
    let o=0;const dim=M.rule.reduce((a,r)=>a+r[1],0);H.X=M.rule.map(([,n])=>{const a=new Float32Array(M.N*n);for(let i=0;i<M.N;i++)for(let k=0;k<n;k++)a[i*n+k]=H.fe[i*dim+o+k]*M.fs;o+=n;return a});CO=new Float32Array(KN*18);TG=new Float32Array(KN*18);VE=new Float32Array(KN*18)}
  /* the four finely simulated poses nearest to this one, region by region: weights that run out to nothing before another takes the place */
  function near4(F,dt){const top=new Float32Array(5),at=new Int32Array(5);H.meta.rule.forEach(([nm],r)=>{const x=F[nm],X=FD.X[r],n=FD.n[r],L=FD.L,S=FD.S[r],d=new Float32Array(L);top.fill(1e9);for(let i=0;i<L;i++){let s=0;for(let k=0;k<n;k++){const e=x[k]-X[i*n+k];s+=e*e}s=Math.sqrt(s)+.03;d[i]=s;if(s<top[4]){let j=4;while(j>0&&top[j-1]>s){top[j]=top[j-1];j--}top[j]=s}}
      const R=L>4?top[4]:top[L-1]*1.5;let sum=0;for(let i=0;i<L;i++){const t=d[i]<R?((R-d[i])/(R*d[i]))**2:0;d[i]=t;sum+=t}const e=dt>0?1-Math.exp(-dt*11):1;for(let i=0;i<L;i++)S[i]+=(d[i]/(sum||1)-S[i])*e;
      top.fill(0);at.fill(0);for(let i=0;i<L;i++){const s=S[i];if(s>top[4]){let j=4;while(j>0&&top[j-1]<s){top[j]=top[j-1];at[j]=at[j-1];j--}top[j]=s;at[j]=i}}
      let a=0,b=0;for(let j=0;j<4;j++)a+=top[j]-top[4];for(let j=0;j<4;j++){const w=(top[j]-top[4])/(a||1);FD.i[r*4+j]=at[j];FD.w[r*4+j]=w;b+=w*w}FD.g[r]=(b||1)**-.38})}
  const SHARP=.16;
  function cloth(dt){const M=H.meta,KN=M.K,N=M.N,F=feats(),ks=new Float32Array(N),ns=new Float32Array(N);TG.fill(0);if(FD)near4(F,dt);
    M.rule.forEach(([nm,n,ls],r)=>{const x=F[nm],X=H.X[r];let lo=1e9;for(let i=0;i<N;i++){let d=0;for(let k=0;k<n;k++){const e=x[k]-X[i*n+k];d+=e*e}ks[i]=d;if(d<lo)lo=d}let sum=0;for(let i=0;i<N;i++){const d=ks[i];ns[i]=Math.exp(-(d-lo)/(2*SHARP*SHARP));sum+=ns[i];ks[i]=Math.exp(-d/(2*ls*ls))}
      const g=r<3?0:3,rr=r%3,a1=M.s1[r]*127,a2=M.s2[r]*127/sum;for(let h=0;h<3;h++){const row=((g+h)*3+rr)*KN,b=(r*3+h)*N*KN;for(let i=0;i<N;i++){const u=ks[i]*a1,w=ns[i]*a2;if(u<1e-9&&w<1e-9)continue;const q=b+i*KN;for(let k=0;k<KN;k++)TG[row+k]+=u*H.c1[q+k]+w*H.c2[q+k]}}});
    if(dt<=0){CO.set(TG);VE.fill(0)}else{const w=21,z=.62;let t=Math.min(dt,.05);while(t>1e-5){const s=Math.min(t,1/120);for(let i=0;i<CO.length;i++){VE[i]+=((TG[i]-CO[i])*w*w-2*z*w*VE[i])*s;CO[i]+=VE[i]*s}t-=s}}
    gl.activeTexture(gl.TEXTURE0);gl.bindTexture(T2,A.co);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);gl.texSubImage2D(T2,0,0,0,KN/4,18,gl.RGBA,gl.FLOAT,CO)}
  const caA=new Float32Array(NC*4),caB=new Float32Array(NC*4),caC=new Float32Array(NC*3),DQ=new Float32Array(NBONE*8);for(let i=0;i<NC;i++){caA[i*4+1]=caB[i*4+1]=-9;caA[i*4+3]=.001}
  function limbs(G){const ID=Q.ID,p=pose.p,j=pose.G.j,at=(b,v)=>Q.math.add(p[ID[b]],m3(pose.q[ID[b]],Q.math.sub(v,j[ID[b]]))),skin=[.46,.28,.19],red=[.45,.03,.028],slate=[.05,.06,.08],teal=[.01,.15,.155],dark=[.10,.07,.03];let i=0;const put=(a,b,r,c)=>{caA.set([...a,r],i*4);caB.set([...b,0],i*4);caC.set(c,i*3);i++};
    put(at('hips',[0,.90,-.01]),at('sp4',[0,1.04,-.02]),.115,slate);put(at('sp3',[0,1.13,-.01]),at('sp1',[0,1.29,-.01]),.128,red);put(at('head',[0,1.545,-.05]),at('head',[0,1.60,-.04]),.092,teal);
    for(const s of 'LR'){const e=b=>p[ID[b+s]];put(e('ua1'),e('la1'),.050,red);put(e('la1'),e('hand'),.037,skin);put(e('hand'),e('f31'),.034,skin);put(e('th1'),e('sh1'),.082,slate);put(e('sh1'),e('foot'),.056,slate);put(e('foot'),e('toe'),.040,dark)}
    put(at('bag',[0,.731,.152]),at('bag',[0,.686,.152]),.056,[.5,.22,.03]);
    while(i<NC-4)put([0,-9,0],[0,-9,0],.001,[0,0,0]);for(const l of G.L){const h=l.grip;if(h&&!h.mat){const k=sizeOf(h);put([h.x-.022*k,h.y-gone(G),.012],[h.x+.022*k,h.y-gone(G),.012],.046*k,HUE[h.hue||0])}else put([0,-9,0],[0,-9,0],.001,[0,0,0])}}
  const bars=q=>{if(q.u['uCa[0]'])gl.uniform4fv(q.u['uCa[0]'],man?caA:off);if(q.u['uCb[0]'])gl.uniform4fv(q.u['uCb[0]'],man?caB:off);if(q.u['uCc[0]'])gl.uniform3fv(q.u['uCc[0]'],caC)},off=new Float32Array(NC*4);for(let i=0;i<NC;i++){off[i*4+1]=-9;off[i*4+3]=.001}
  /* toward the window and toward the lamps along the ceiling, as the board sees them */
  const WD=new Float32Array(18);function ways(){const from=[3.0,1.5,.25],to=[[1.6,1.4,2.8],[-.4,1.35,2.8],[-2.2,1.3,2.8],[.6,2.45,-.4],[0,2.45,-2.2],[.5,2.45,1.2]];to.forEach((t,i)=>{const d=Q.math.unit(t.map((v,k)=>v-from[k]));for(let k=0;k<3;k++)WD[i*3+k]=PM[k]*d[0]+PM[4+k]*d[1]+PM[8+k]*d[2]})}
  /* one picture's worth of the climber */
  C.climb=(G,dt)=>{if(!H||!pose)return;pose.solve(G,dt,null,C.rim(G));C.posed=true;C.dt=dt;dust(G,dt)};
  const fog=[],FOG=48,fogA=new Float32Array(FOG*8);let fell=null;
  function dust(G,dt){
    const r=(a,b)=>a+Math.random()*(b-a),add=(x,y,z,vx,vy,vz,s,a,T)=>{if(fog.length<FOG)fog.push({x,y,z,vx,vy,vz,s,a,T,t:0,k:Math.random(),w:r(-1,1)})};
    for(const f of G.fx)if(!f.seen&&f.t<.1){f.seen=1;if(f.arm&&!f.miss){const y=f.y-gone(G),h=G.L.find(l=>l.grip&&Math.abs(l.grip.x-f.x)+Math.abs(l.grip.y-f.y)<.001)?.grip;if(h)h.chalk=Math.min(.95,(h.chalk??.3)+.18);for(let i=0;i<7;i++){const a=r(0,6.28),v=r(.10,.42);add(f.x+Math.cos(a)*.03,y+.045+Math.sin(a)*.018,r(.07,.13),Math.cos(a)*v,Math.sin(a)*v*.8+.06,r(.02,.28),r(.024,.044),r(.42,.78),r(.6,1.2))}}}
    if(G.dead&&fell!==G&&G.impact>.02){fell=G;const c=G.c[0];for(let i=0;i<14;i++){const a=r(0,6.28),v=r(.25,.75),z=.53+Math.sin(a)*.16;add(c+Math.cos(a)*.26,(G.mat?.(z)??0)+.03,z,Math.cos(a)*v,r(.04,.22),Math.sin(a)*v*.8,r(.05,.09),r(.20,.42),r(.8,1.6))}}
    if(dt>0)for(let i=fog.length;i--;){const p=fog[i],e=Math.exp(-dt*4.6);p.t+=dt;if(p.t>=p.T){fog.splice(i,1);continue}p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt;p.vx*=e;p.vz*=e;p.vy=p.vy*e-.05*dt;p.s+=dt*.085*Math.exp(-p.t*1.6)}}
  function shape(s){const j=pose.G.j;for(let b=0;b<NBONE;b++){const q=pose.q[b],p=pose.p[b],r=m3(q,j[b]),t=[p[0]-r[0],p[1]-r[1],p[2]-r[2]],o=b*4,e=NBONE*4+o;DQ[o]=q[0];DQ[o+1]=q[1];DQ[o+2]=q[2];DQ[o+3]=q[3];DQ[e]=.5*(t[0]*q[3]+t[1]*q[2]-t[2]*q[1]);DQ[e+1]=.5*(t[1]*q[3]+t[2]*q[0]-t[0]*q[2]);DQ[e+2]=.5*(t[2]*q[3]+t[0]*q[1]-t[1]*q[0]);DQ[e+3]=-.5*(t[0]*q[0]+t[1]*q[1]+t[2]*q[2])}
    gl.activeTexture(gl.TEXTURE0);gl.bindTexture(T2,A.bone);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);gl.texSubImage2D(T2,0,0,0,NBONE,2,gl.RGBA,gl.FLOAT,DQ);cloth(C.dt||0);if(FD){const q=HP.fold;gl.bindFramebuffer(gl.FRAMEBUFFER,A.foF);gl.viewport(0,0,FD.FW,FD.FH);flat();gl.useProgram(q.p);K.bind(q,'tFl',A.fl,TA);gl.uniform1i(q.u.uM,FD.M);gl.enable(gl.SCISSOR_TEST);FD.rect.forEach((c,r)=>{const o=FD.rect[[1,0,2,4,3,5][r]];gl.scissor(c[0],c[1],c[2],c[3]);gl.uniform4i(q.u.uR,c[0],c[1],c[2],o[0]);gl.uniform4iv(q.u.uK,FD.i.subarray(r*4,r*4+4));gl.uniform4fv(q.u.uW,FD.w.subarray(r*4,r*4+4));gl.uniform1f(q.u.uG,FD.g[r]);quad()});gl.disable(gl.SCISSOR_TEST);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(T2,A.fo);gl.generateMipmap(T2)}
    let q=HP.place;gl.bindFramebuffer(gl.FRAMEBUFFER,A.posF);gl.viewport(0,0,MW,A.h);flat();gl.useProgram(q.p);for(const [k,t] of [['tRest',A.rest],['tBone',A.bone],['tCo',A.co],['tBW',A.bw],['tRg',A.rg],['tBI',A.bi]])K.bind(q,k,t);K.bind(q,'tSh',A.shp,TA);K.bind(q,'tBr',A.br,TA);K.bind(q,'tRn',A.rn);if(FD){gl.uniform4iv(q.u['uXi[0]'],FD.i);gl.uniform4fv(q.u['uXw[0]'],FD.w.map((w,i)=>w*FD.g[i>>2]**(C.fg??.6)))}gl.uniform1f(q.u.uXs,FD?FD.step*(C.fb??1.15):0);gl.uniform1i(q.u.uNC,H.meta.nc);quad();
    q=HP.face;gl.bindFramebuffer(gl.FRAMEBUFFER,A.norF);gl.viewport(0,0,MW,A.h);gl.useProgram(q.p);for(const [k,t] of [['tPos',A.pos],['tNa',A.na],['tNb',A.nb],['tFa',A.fa],['tFb',A.fb],['tMt',A.mt],['tPat',A.pat]])K.bind(q,k,t);K.bind(q,'tPb',A.pb,T3);U(q,{uWM:WM});gl.uniform1i(q.u.uNC,H.meta.nc);bars(q);quad()}
  /* ---------- before a picture ---------- */
  C.show=false;
  let stood='';
  C.step=s=>{if(!C.belt||!C.G)return;man=C.show&&!!C.posed;airs(s);{const k=man?'':[gone(C.G).toFixed(5),C.G.H.length,C.G.H[0]?.ch].join();if(k&&k===stood)return;stood=k}place(C.G);if(man){if(!WD[0])ways();limbs(C.G);shape(s)}
    if(man){const q=P.body;gl.bindFramebuffer(gl.FRAMEBUFFER,A.bodyF);gl.viewport(0,0,144,216);flat();gl.useProgram(q.p);bars(q);gl.uniform3fv(q.u['uWd[0]'],WD);quad();
      const m=P.mat;gl.bindFramebuffer(gl.FRAMEBUFFER,A.padF);gl.viewport(0,0,128,96);gl.useProgram(m.p);bars(m);gl.uniform3fv(m.u['uWd[0]'],WD);quad()}
    gl.bindFramebuffer(gl.FRAMEBUFFER,A.wallF);gl.viewport(0,0,384,576);flat();gl.clearColor(1,1,1,0);gl.clear(gl.COLOR_BUFFER_BIT);if(man){gl.useProgram(P.copy.p);bind(P.copy,'tS',A.body);quad()}
    gl.useProgram(P.stamp.p);bind(P.stamp,'tSt',A.st,TA);gl.enable(gl.BLEND);gl.blendEquation(gl.FUNC_ADD);gl.blendFuncSeparate(gl.DST_COLOR,gl.ZERO,gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.bindVertexArray(A.sv);gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,total);gl.disable(gl.BLEND);gl.bindVertexArray(null)};
  const holds=()=>run.forEach(([a,n],i)=>{if(!n)return;gl.bindVertexArray(A.va[i]);gl.bindBuffer(gl.ARRAY_BUFFER,A.ib);gl.vertexAttribPointer(2,4,gl.FLOAT,false,32,a*32);gl.vertexAttribPointer(3,4,gl.FLOAT,false,32,a*32+16);gl.drawElementsInstanced(gl.TRIANGLES,D.meta.nt*3,gl.UNSIGNED_SHORT,i*D.meta.nt*6,n)});
  const body=()=>{gl.bindVertexArray(A.mv);gl.drawElements(gl.TRIANGLES,H.ix.length,gl.UNSIGNED_SHORT,0)};
  C.cast=(s,sunM)=>{if(!C.belt||!C.G)return;gl.useProgram(P.holdD.p);U(P.holdD,{uVP:sunM,uWM:WM,uSz:.1});holds();if(man){const q=HP.manD;gl.useProgram(q.p);U(q,{uVP:sunM,uWM:WM});K.bind(q,'tPos',A.pos);body()}gl.bindVertexArray(null)};
  const lights=(Q,s,v,m)=>{K.lightU(Q,s);const [sm,sx]=K.sun();U(Q,{uVP:m,uWM:WM,uPM:PM,uEye:v.p,uT:s.t,uC:s.acc||[1,.8,.5],uHov:s.hover===5?s.hoverK||0:0,uSM:sm,uSX:sx});bind(Q,'tE',R.A.cube,gl.TEXTURE_CUBE_MAP);bind(Q,'tSh',R.A.sh);bind(Q,'tSd',R.A.sh);bind(Q,'tPb',A.pb,T3);bars(Q)};
  /* which way most of the light comes from, round the climber */
  const lean=()=>{const N=7*11*5,c=i=>{const k=i*3;let v=0;for(let ch=0;ch<3;ch++){const f=k+ch;v+=mixed[((f>>2)*N+2*77+5*7+3)*4+(f&3)]*[.2126,.7152,.0722][ch]}return v},a=c(0)||1;return [c(1)/a,c(2)/a,c(3)/a]};
  /* what falls on a back turned to the room, at the height of the hips */
  const amb=()=>{const N=7*11*5,m=(i,ch)=>{const f=i*3+ch;return mixed[((f>>2)*N+2*77+4*7+3)*4+(f&3)]};return [0,1,2].map(ch=>Math.max(4e-4,m(0,ch)-m(1,ch)-m(7,ch)+m(8,ch)))};
  C.draw=(s,v,m)=>{if(!C.belt||!C.G)return;let Q=P.belt;gl.useProgram(Q.p);K.common(Q,s);lights(Q,s,v,m);U(Q,{uFin:A.fin,uXa:[WM[0],WM[1],WM[2]],uYa:[WM[4],WM[5],WM[6]],uZa:[WM[8],WM[9],WM[10]],uRoll:gone(C.G)%(SLAT*NS),uNrm:R.bumps});bind(Q,'tL',R.A.LA,TA);bind(Q,'tC',R.A['C'+A.coat],TA);bind(Q,'tN',R.A['N'+A.coat],TA);bind(Q,'tWall',A.wall);bind(Q,'tSt',A.st,TA);gl.uniform4fv(Q.u['uLa[0]'],LA);gl.uniform4fv(Q.u['uLb[0]'],LB);K.belt(Q);
    Q=P.hold;gl.useProgram(Q.p);lights(Q,s,v,m);U(Q,{uSz:.1});gl.uniform3fv(Q.u['uHue[0]'],HUE.flat());holds();
    {const n=Math.min(9999,Math.max(0,Math.round((C.G.tell??gone(C.G))*100))),d=i=>Math.floor(n/10**i)%10;Q=P.tell;gl.useProgram(Q.p);lights(Q,s,v,m);gl.uniform4f(Q.u.uNum,n>999?d(3):10,d(2),d(1),d(0));gl.bindVertexArray(A.none??=gl.createVertexArray());gl.drawArrays(gl.TRIANGLE_STRIP,0,4)}
    if(man){Q=P.near;gl.useProgram(Q.p);K.common(Q,s);U(Q,{uVP:m,uPM:PM});bars(Q);bind(Q,'tMat',A.pad);gl.enable(gl.BLEND);gl.blendEquation(gl.FUNC_REVERSE_SUBTRACT);gl.blendFunc(gl.ONE,gl.ONE);gl.depthMask(false);gl.enable(gl.POLYGON_OFFSET_FILL);gl.polygonOffset(-1,-1);K.near();gl.disable(gl.POLYGON_OFFSET_FILL);gl.depthMask(true);gl.blendEquation(gl.FUNC_ADD);gl.disable(gl.BLEND);
      Q=HP.man;gl.useProgram(Q.p);lights(Q,s,v,m);U(Q,{uDir:lean(),uAmb:amb()});bind(Q,'tPos',A.pos);bind(Q,'tNor',A.nor);bind(Q,'tIrr',A.irr);bind(Q,'tWr',A.wr);bind(Q,'tSkin',A.skin);bind(Q,'tLogo',A.logo);bind(Q,'tFo',A.fo);U(Q,{uFo:FD?(C.ff??1.2):0});body();
      if(fog.length){fog.sort((a,b)=>a.z-b.z).forEach((p,i)=>{const u=p.t/p.T;fogA.set([p.x,p.y,p.z,p.s,p.k,p.a*Math.min(1,p.t/.04)*(1-u)*(1-u),p.w*p.t,0],i*8)});
        if(!A.fogV){A.fogB=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,A.fogB);gl.bufferData(gl.ARRAY_BUFFER,fogA.byteLength,gl.DYNAMIC_DRAW);A.fogV=gl.createVertexArray();gl.bindVertexArray(A.fogV);for(const l of [0,1]){gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,4,gl.FLOAT,false,32,l*16);gl.vertexAttribDivisor(l,1)}}
        gl.bindBuffer(gl.ARRAY_BUFFER,A.fogB);gl.bufferSubData(gl.ARRAY_BUFFER,0,fogA,0,fog.length*8);Q=P.puff;gl.useProgram(Q.p);U(Q,{uVP:m,uWM:WM,uPM:PM,uEye:v.p});bind(Q,'tPb',A.pb,T3);gl.bindVertexArray(A.fogV);gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false);gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,fog.length);gl.depthMask(true);gl.disable(gl.BLEND)}}
    gl.bindVertexArray(null)};
  /* between the wall's measure and the room's */
  C.out=m=>[0,1,2].map(i=>WM[i]*m[0]+WM[4+i]*m[1]+WM[8+i]*m[2]+WM[12+i]);C.into=p=>[0,1,2].map(i=>PM[i]*p[0]+PM[4+i]*p[1]+PM[8+i]*p[2]+PM[12+i]);
  C.joint=n=>{const i=Q?.ID[n];return pose&&i!==undefined?pose.p[i]:null};
  return C}
