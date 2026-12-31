/* The stereo and the television, up close.
   Both are small ray-marched rooms of their own, lit by the same things the cabin is: the ring outside the window and the
   bulbs on the wire. index.html owns what is playing; this file owns what it looks like and what a hand can do to it. */
const AV=(()=>{
'use strict';
const {PI,sin,cos,abs,min,max,hypot,acos,atan2,exp,round,ceil,floor,sqrt}=Math;
const clamp=(x,a,b)=>min(b,max(a,x)),ss=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x)};

/* ---------- a small WebGL kit ---------- */
const VS=`#version 300 es
in vec2 a;out vec2 v;void main(){v=a*.5+.5;gl_Position=vec4(a,0.,1.);}`;
function kit(cv){
  const gl=cv.getContext('webgl2',{alpha:true,premultipliedAlpha:true,antialias:false,depth:false,stencil:false,powerPreference:'high-performance'});
  if(!gl)return null;
  const par=gl.getExtension('KHR_parallel_shader_compile'),hdr=!!(gl.getExtension('EXT_color_buffer_float')||gl.getExtension('EXT_color_buffer_half_float'));
  const vao=gl.createVertexArray(),bf=gl.createBuffer();gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,bf);
  gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);
  /* compiled in the background where the browser can: ok() turns true when the program may be used without a stall */
  function prog(fs){
    const P={p:gl.createProgram(),u:{},st:0,bad:false};
    const sh=(k,src)=>{const s=gl.createShader(k);gl.shaderSource(s,src);gl.compileShader(s);gl.attachShader(P.p,s);return s};
    const a=sh(gl.VERTEX_SHADER,VS),b=sh(gl.FRAGMENT_SHADER,fs);gl.bindAttribLocation(P.p,0,'a');gl.linkProgram(P.p);
    P.ok=wait=>{
      if(P.st)return !P.bad;
      if(par&&!wait&&!gl.getProgramParameter(P.p,par.COMPLETION_STATUS_KHR))return false;
      P.st=1;P.bad=!gl.getProgramParameter(P.p,gl.LINK_STATUS);
      if(P.bad){if(!gl.isContextLost())console.error('av',gl.getShaderInfoLog(b)||gl.getProgramInfoLog(P.p));return false}
      for(let i=0,n=gl.getProgramParameter(P.p,gl.ACTIVE_UNIFORMS);i<n;i++){const k=gl.getActiveUniform(P.p,i).name.replace('[0]','');P.u[k]=gl.getUniformLocation(P.p,k)}
      return true};
    return P}
  function tex(w,h,half,lin=true){
    const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);
    gl.texImage2D(gl.TEXTURE_2D,0,half&&hdr?gl.RGBA16F:gl.RGBA8,w,h,0,gl.RGBA,half&&hdr?gl.HALF_FLOAT:gl.UNSIGNED_BYTE,null);
    for(const [k,v] of [[gl.TEXTURE_MIN_FILTER,lin?gl.LINEAR:gl.NEAREST],[gl.TEXTURE_MAG_FILTER,lin?gl.LINEAR:gl.NEAREST],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,k,v);
    return t}
  function target(w,h,half){const t=tex(w,h,half),f=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,f);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,t,0);return {t,f,w,h}}
  const free=T=>{if(T){gl.deleteTexture(T.t);gl.deleteFramebuffer(T.f)}};
  /* a picture drawn with the 2D canvas: labels, scales, lettering */
  function paint(old,canvas,mip){
    const t=old||gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,canvas);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);
    if(mip)gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,mip?gl.LINEAR_MIPMAP_LINEAR:gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);return t}
  /* run a program into a target: numbers and arrays are floats, {t} is a texture */
  function draw(P,to,uni){
    gl.bindFramebuffer(gl.FRAMEBUFFER,to?to.f:null);gl.viewport(0,0,to?to.w:cv.width,to?to.h:cv.height);
    gl.useProgram(P.p);let n=0;
    for(const k in uni){const l=P.u[k],x=uni[k];if(!l)continue;
      if(typeof x==='number')gl.uniform1f(l,x);
      else if(!x)continue;
      else if(x.m)gl.uniformMatrix3fv(l,false,x.m);else if(x.a)gl['uniform'+x.n+'fv'](l,x.a);
      else if(x.t!==undefined){gl.activeTexture(gl.TEXTURE0+n);gl.bindTexture(gl.TEXTURE_2D,x.t);gl.uniform1i(l,n++)}
      else gl['uniform'+x.length+'fv'](l,x)}
    gl.bindVertexArray(vao);gl.drawArrays(gl.TRIANGLES,0,3);gl.activeTexture(gl.TEXTURE0)}
  return {gl,cv,prog,tex,target,free,paint,draw,hdr,par}}

/* ---------- what both of them are made of ---------- */
const LIB=`#version 300 es
precision highp float;
#define S(a,b,x) smoothstep(a,b,x)
in vec2 v;out vec4 o;
float h1(float p){p=fract(p*.1031);p*=p+33.33;p*=p+p;return fract(p);}
float h2(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float h3(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1.,0.)),f.x),mix(h2(i+vec2(0.,1.)),h2(i+1.),f.x),f.y);}
float n3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);vec2 e=vec2(0.,1.);
 return mix(mix(mix(h3(i),h3(i+e.yxx),f.x),mix(h3(i+e.xyx),h3(i+e.yyx),f.x),f.y),mix(mix(h3(i+e.xxy),h3(i+e.yxy),f.x),mix(h3(i+e.xyy),h3(i+e.yyy),f.x),f.y),f.z);}
mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*n2(p);p=mat2(1.6,1.2,-1.2,1.6)*p+7.3;a*=.5;}return s;}
float fbm3(vec3 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*n3(p);p=p*2.03+vec3(3.1,1.7,5.3);a*=.5;}return s;}
float box(vec3 p,vec3 b){vec3 q=abs(p)-b;return length(max(q,0.))+min(max(q.x,max(q.y,q.z)),0.);}
float rbox(vec3 p,vec3 b,float r){return box(p,b-r)-r;}
float rrect(vec2 p,vec2 b,float r){vec2 q=abs(p)-b+r;return length(max(q,0.))+min(max(q.x,q.y),0.)-r;}
float cyl(vec3 p,float r,float h){vec2 d=vec2(length(p.xz)-r,abs(p.y)-h);return min(max(d.x,d.y),0.)+length(max(d,0.));}
float cap(vec3 p,vec3 a,vec3 b,float r){vec3 q=p-a,d=b-a;return length(q-d*clamp(dot(q,d)/dot(d,d),0.,1.))-r;}
float ell(vec3 p,vec3 r){float k=length(p/r);return k*(k-1.)/length(p/(r*r));}
float smin(float a,float b,float k){float h=max(k-abs(a-b),0.)/k;return min(a,b)-h*h*k*.25;}
vec2 U(vec2 a,vec2 b){return a.x<b.x?a:b;}
vec3 film(vec3 c){c=max(c,0.);c=c*(2.51*c+.03)/(c*(2.43*c+.59)+.14);return pow(clamp(c,0.,1.),vec3(1./2.2));}
`;
/* the cabin as a reflection: the window with the ring in it, two strings of bulbs, a dim ceiling. r blurs it. */
const ENV=(w,u)=>`
const vec3 WW=normalize(${w}),WU=normalize(${u});
vec3 env(vec3 d,float r){
 vec3 c=mix(vec3(.012,.010,.011),vec3(.055,.044,.042),S(-.3,1.,d.y));
 float w=dot(d,WW);
 if(w>.05){vec3 V=cross(WU,WW);vec2 q=vec2(dot(d,WU),dot(d,V))/w;float b=.012+r*.8;
  float win=S(b,-b,rrect(q,vec2(1.02,.47),.2))*(1.-.75*S(.012+b*.5,.012,abs(abs(q.x)-.40))/(1.+r*14.));
  float l=length((q-vec2(.02,.03))*vec2(1.12,1.)),s=.022+r*.55;
  float g=exp(-pow((l-.30)/s,2.))*(.022+.03*r)/s;
  c+=win*(vec3(.016,.026,.07)+vec3(1.,.66,.34)*g*7.+vec3(1.,.42,.14)*.42*exp(-l*l*5.)*S(.1,.3,l+r));}
 c+=vec3(.20,.150,.112)*S(-.1,1.,-dot(d,WW)*.6+.4*abs(d.x))*S(-1.,.2,d.y);
 if(d.y>.08){vec2 q=d.xz/d.y;q.x=abs(q.x)-.74;float k=q.y/.3,f=(fract(k)-.5)*.3,s=.026+r*.34;
  float e=exp(-(f*f+pow(q.x-.06*sin(floor(k)*1.7),2.))/(s*s));
  c+=vec3(1.,.60,.29)*e*5.2/(1.+r*r*170.)*S(2.6,1.6,abs(q.y));}
 return c;}
`;
/* a clean edge out of one sample a frame: each frame lands a little off the last, and what has been seen is kept.
   Anything that moved is pulled back to what surrounds it now. */
const KEEP=`#version 300 es
precision highp float;uniform sampler2D tN,tH;uniform float uK,uKb,uSpin;uniform vec4 uBox,uCam;uniform vec3 uRo,uRt,uUp,uFw,uAx;in vec2 v;out vec4 o;
void main(){ivec2 p=ivec2(gl_FragCoord.xy),m=textureSize(tN,0)-1;vec4 c=texelFetch(tN,p,0),a=c,b=c,s=c,q=c*c;
 for(int i=0;i<8;i++){ivec2 d=ivec2(i<3?i-1:i<5?(i==3?-1:1):i-6,i<3?-1:i<5?0:1);vec4 t=texelFetch(tN,clamp(p+d,ivec2(0),m),0);a=min(a,t);b=max(b,t);s+=t;q+=t*t;}
 s/=9.;vec4 g=sqrt(max(q/9.-s*s,0.))*1.5,H=texelFetch(tH,p,0);float k=uK;vec2 f=gl_FragCoord.xy;
 if(f.x>uBox.x&&f.y>uBox.y&&f.x<uBox.z&&f.y<uBox.w)k=max(k,uKb);
 if(uSpin!=0.){vec2 z=(f-uCam.xy)/uCam.z;vec3 rd=uFw+uRt*z.x+uUp*z.y,X=uRo+rd*((uAx.y-uRo.y)/rd.y)-uAx;
  if(length(X.xz)<.5){float cs=cos(uSpin),sn=sin(uSpin);X.xz=vec2(cs*X.x-sn*X.z,sn*X.x+cs*X.z);X+=uAx-uRo;H=texture(tH,(uCam.xy+uCam.z*vec2(dot(X,uRt),dot(X,uUp))/dot(X,uFw))/vec2(m+1));k=max(k,.2);}}
 o=mix(clamp(H,max(a-.004,s-g-.004),min(b+.004,s+g+.004)),c,k);}`;
const SHOW=`#version 300 es
precision highp float;uniform sampler2D tN;in vec2 v;out vec4 o;
void main(){vec2 e=1./vec2(textureSize(tN,0));vec4 c=texture(tN,v),n=(texture(tN,v+vec2(e.x,0.))+texture(tN,v-vec2(e.x,0.))+texture(tN,v+vec2(0.,e.y))+texture(tN,v-vec2(0.,e.y)))*.25;
 o=vec4(clamp(c.rgb+(c.rgb-n.rgb)*.32,vec3(0.),max(c.rgb,vec3(c.a))),c.a);}`;
const HAL=[[0,0]];for(let i=1;i<17;i++){const h=(n,b)=>{let f=1,r=0;while(n){f/=b;r+=f*(n%b);n=n/b|0}return r};HAL[i]=[h(i,2)-.5,h(i,3)-.5]}
/* the frame around both: size, jitter, history, and a second, smaller set of buffers for movement on a slow GPU. z is how slow
   this one is: 1 is a laptop that draws all of it 60 times a second. The page measures it on the room and passes it on, so
   the right amount of work is chosen before anything is shown, instead of the picture getting worse while you look. */
function stage(cv,cap){
  const K=kit(cv);if(!K)return null;const gl=K.gl;
  const G={K,n:0,scale:min(devicePixelRatio||1,cap),z:1,s:1,slow:0,w:0,h:0,aw:0,ah:0,cw:0,ch:0,cur:null,his:null,alt:null};
  const keep=K.prog(KEEP),show=K.prog(SHOW);let last=0,lost=false,sets=[null,null],at=0;
  cv.addEventListener('webglcontextlost',e=>{e.preventDefault();lost=true;G.onlost?.()});
  G.lost=()=>lost;G.ready=w=>keep.ok(w)&show.ok(w);
  const mk=(w,h)=>({cur:K.target(w,h,true),his:K.target(w,h,true),alt:K.target(w,h,true),w,h});
  const put=i=>{if(sets[at]&&G.his)Object.assign(sets[at],{his:G.his,alt:G.alt});at=i;const S=sets[i];G.cur=S.cur;G.his=S.his;G.alt=S.alt;G.aw=S.w;G.ah=S.h;G.s=G.scale*S.w/G.w};
  G.size=(cw,ch)=>{
    const w=max(8,round(cw*G.scale)),h=max(8,round(ch*G.scale));G.cw=cw;G.ch=ch;
    if(w===G.w&&h===G.h)return;if(G.his)Object.assign(sets[at],{his:G.his,alt:G.alt});
    for(const S of sets)if(S)for(const k of ['cur','his','alt'])K.free(S[k]);
    G.w=cv.width=w;G.h=cv.height=h;G.his=null;sets=[mk(w,h),null];at=0;put(0);G.n=0};
  /* onto the small buffers (q of the size) or back, taking the picture along so nothing jumps */
  G.small=q=>{const to=q<.86?1:0;if(to===at)return;const was=G.his,n=G.n;if(to&&!sets[1])sets[1]=mk(round(G.w*q),round(G.h*q));put(to);if(n){K.draw(show,G.his,{tN:was});G.n=min(n,3)}};
  G.jit=()=>HAL[1+G.n%16];
  /* rects: only these parts were drawn again; the rest stands */
  G.clip=r=>{if(r){gl.enable(gl.SCISSOR_TEST);gl.scissor(r[0],r[1],r[2]-r[0],r[3]-r[1])}else gl.disable(gl.SCISSOR_TEST)};
  G.end=(k,more,rects)=>{
    const u={uKb:0,uSpin:0,uBox:[0,0,0,0],...more,tN:G.cur,tH:G.his,uK:G.n?max(k,1/(G.n+1)):1};
    if(!rects){K.draw(keep,G.alt,u);[G.his,G.alt]=[G.alt,G.his]}
    else{for(const r of rects){G.clip(r);K.draw(keep,G.alt,u)}G.clip();gl.bindFramebuffer(gl.READ_FRAMEBUFFER,G.alt.f);gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,G.his.f);
      for(const [a,b,c,d] of rects)gl.blitFramebuffer(a,b,c,d,a,b,c,d,gl.COLOR_BUFFER_BIT,gl.NEAREST)}
    K.draw(show,null,{tN:G.his});G.n++};
  /* the last resort, if frames still come in late for a good while: one step down in resolution, never below the page's own */
  G.pace=(now,other)=>{const d=now-last,lim=G.z>2?70:28;last=now;if(other||d<4||d>250)return;G.slow=d>lim?G.slow+1:max(0,G.slow-.35);
    if(G.slow>30&&G.scale>1.05){G.scale=max(1,G.scale*.84);G.slow=0;G.size(G.cw,G.ch)}};
  return G}

/* ================= the stereo ================= */
/* lengths are decimetres. The deck's top is y = 0; the record is centred on DC; the arm hangs from AP. */
const AP=[1.75,-1.1],DC=[-.5,0],AL=2.62,AD=hypot(AP[0]-DC[0],AP[1]-DC[1]),BASE=atan2(DC[1]-AP[1],DC[0]-AP[0]);
const phiAt=r=>acos((AD*AD+AL*AL-r*r)/(2*AD*AL)),RIM=phiAt(1.44),RUN=phiAt(.64),REST=.80;
const HIFI=LIB+ENV('vec3(-.12,.80,-.62)','vec3(1.,0.,-.19)')+`
uniform vec3 uRo,uRt,uUp,uFw;uniform vec4 uCam;uniform vec2 uJ,uVU;uniform float uT,uDisc,uDots,uArm,uPitch,uRec,uRecY,uVol,uOn,uLit,uCue,uHot,uSeed;uniform sampler2D tLab,tAmp;
bool REC=true;
const vec3 AP=vec3(${AP[0]},.42,${AP[1].toFixed(2)}),DC=vec3(${DC[0].toFixed(2)},0.,0.);
const vec3 KEY=normalize(vec3(-.40,.80,-.45));
vec3 toArm(vec3 p){vec3 q=p-AP;float c=cos(uArm),s=sin(uArm);q=vec3(c*q.x+s*q.z,q.y,-s*q.x+c*q.z);float a=uPitch;c=cos(a);s=sin(a);return vec3(c*q.x+s*q.y,-s*q.x+c*q.y,q.z);}
vec2 arm(vec3 p){
 vec3 q=toArm(p);float bb=box(q-vec3(.98,-.03,.02),vec3(1.95,.26,.34));if(bb>.2)return vec2(bb,4.);
 vec3 a=q;a.z-=.17*(S(.25,1.05,a.x)-S(1.2,2.2,a.x));
 vec3 t=a;t.x-=clamp(t.x,-.34,2.25);vec2 r=vec2((length(t)-.043)*.9,4.);
 float ax=length(q.yz);
 vec2 w=vec2(ax-.185,abs(q.x+.52)-.17);r=U(r,vec2(min(max(w.x,w.y),0.)+length(max(w,0.))-.012,8.));
 w=vec2(ax-.17,abs(q.x+.315)-.028);r=U(r,vec2(min(max(w.x,w.y),0.)+length(max(w,0.))-.006,13.));
 r=U(r,vec2(rbox(q,vec3(.15,.13,.075),.03),8.));
 r=U(r,vec2(cap(q,vec3(0.,0.,-.21),vec3(0.,0.,.21),.05),4.));
 vec3 h=q-vec3(2.45,-.005,.012);h.xz=rot(-.33)*h.xz;
 float he=rbox(h-vec3(-.02,0.,0.),vec3(.24,.022,.105-.03*S(.0,-.25,h.x)),.016);
 he=max(he,-cyl(h-vec3(.03,0.,.045),.018,.1));he=max(he,-cyl(h-vec3(.03,0.,-.045),.018,.1));
 r=U(r,vec2(he,11.));
 r=U(r,vec2(cap(h,vec3(.1,.01,.1),vec3(.2,.045,.30),.016),4.));
 r=U(r,vec2(length(vec2(max(abs(h.x+.27)-.05,0.),max(length(h.yz)-.05,0.)))-.012,13.));
 r=U(r,vec2(rbox(h-vec3(.04,-.085,0.),vec3(.135,.055,.075),.012),12.));
 r=U(r,vec2(rbox(h-vec3(.165,-.15,0.),vec3(.03,.03,.03),.008),14.));
 return U(r,vec2(cap(q,vec3(2.62,-.16,0.),vec3(2.62,-.20,0.),.008),4.));}
vec2 map(vec3 p){
 vec2 r=vec2(p.y+1.93,9.);vec3 q=vec3(abs(p.x),p.yz);
 r=U(r,vec2(rbox(p-vec3(0.,-1.3,0.),vec3(2.3,.50,1.72),.04),6.));
 r=U(r,vec2(cyl(q-vec3(1.85,-1.86,1.4),.2,.07),5.));
 r=U(r,vec2(cyl(vec3(q.x,p.y,abs(p.z))-vec3(1.85,-.66,1.35),.21,.14),5.));
 r=U(r,vec2(rbox(p-vec3(0.,-.28,0.),vec3(2.3,.28,1.75),.055),1.));
 if(p.y>-.14){
  vec3 d=p-DC;
  float pl=cyl(d-vec3(0.,.115,0.),1.555,.065)-.012;pl=max(pl,-(cyl(d-vec3(0.,.22,0.),1.5,.05)));
  r=U(r,vec2(pl,2.));
  r=U(r,vec2(cyl(d-vec3(0.,.178,0.),1.485,.004),5.));
  if(REC)r=U(r,vec2(cyl(d-vec3(0.,.203+uRecY,0.),1.488,.006)-.006,3.));
  r=U(r,vec2(cap(d,vec3(0.,.1,0.),vec3(0.,.30,0.),.034),4.));
  vec3 a=p-vec3(AP.x,0.,AP.z);
  r=U(r,vec2(cyl(a-vec3(0.,.03,0.),.47,.03)-.01,8.));
  r=U(r,vec2(cyl(a-vec3(0.,.13,0.),.29,.09)-.015,2.));
  float yk=max(rbox(a-vec3(0.,.34,0.),vec3(.12,.17,.27),.03),-box(a-vec3(0.,.44,0.),vec3(.2,.2,.19)));r=U(r,vec2(yk,8.));
  vec3 e=p-vec3(1.19,0.,.64);
  r=U(r,vec2(cyl(e-vec3(0.,.17,0.),.05,.17),5.));
  r=U(r,vec2(max(rbox(e-vec3(0.,.375,0.),vec3(.12,.075,.05),.015),-box(e-vec3(0.,.45,0.),vec3(.06,.075,.2))),5.));
  vec3 b=p-vec3(-1.98,0.,1.43);
  r=U(r,vec2(cyl(b-vec3(0.,.01,0.),.225,.012)-.004,5.));
  r=U(r,vec2(cyl(b-vec3(0.,.055-.03*uCue,0.),.185,.04)-.012,2.));
  vec3 g=p-vec3(-2.0,0.,.93);
  r=U(r,vec2(cyl(g-vec3(0.,.09,0.),.115,.09)-.01,10.));
  if(p.x>0.||p.z<0.){vec3 s=vec3(q.x-2.13,p.y,abs(p.z)-1.58);r=U(r,vec2(cyl(s,.06,.004)-.004,4.));}
  r=U(r,arm(p));}
 if(p.z>1.45&&p.y<-.6){
  vec3 k=p-vec3(1.62,-1.29,1.74);float kr=length(k.xy);
  float kn=max(kr-.33+.006*S(.2,.8,.5+.5*cos(atan(k.y,k.x)*44.))*S(.27,.21,k.z),abs(k.z-.1)-.16);
  r=U(r,vec2(kn*.8-.012,7.));r=U(r,vec2(max(kr-.375,abs(k.z)-.012),5.));
  for(int i=0;i<2;i++){vec3 m=p-vec3(.66+.36*float(i),-1.33,1.74);r=U(r,vec2(max(length(m.xy)-.105,abs(m.z-.06)-.1)-.01,7.));}
  }
 return r;}
vec3 nrm(vec3 p){vec2 e=vec2(.0012,-.0012);return normalize(e.xyy*map(p+e.xyy).x+e.yyx*map(p+e.yyx).x+e.yxy*map(p+e.yxy).x+e.xxx*map(p+e.xxx).x);}
float shadow(vec3 p,vec3 l){float s=1.,t=.03;for(int i=0;i<26;i++){vec3 q=p+l*t;float d=map(q).x;s=min(s,.5+.5*d/(.075*t));if(s<0.||q.y>.85)break;t+=clamp(d,.015,.22);}s=max(s,0.);return s*s*(3.-2.*s);}
float ao(vec3 p,vec3 n){float a=0.,k=1.;for(int i=1;i<5;i++){float h=.055*float(i);a+=(h-map(p+n*h).x)*k;k*=.72;}return clamp(1.-a*2.3,0.,1.);}
/* the needle of a meter behind its glass */
vec3 meter(vec2 q,float x){
 vec3 f=texture(tAmp,vec2((q.x+.56)/1.12*.5,.02+(q.y+.31)/.62*.96)).rgb;
 float gl=exp(-dot(q-vec2(0.,-.34),q-vec2(0.,-.34))*2.3)+.5*exp(-pow(q.y-.3,2.)*40.);
 vec3 c=f*(vec3(1.,.66,.30)*(.30+1.05*gl))*uLit*1.5+f*.02;
 vec2 o=q-vec2(0.,-.40);float a=mix(.80,-.80,x);vec2 d=vec2(-sin(-a),cos(a));d.x=-sin(a);
 float al=dot(o,d),pd=abs(dot(o,vec2(d.y,-d.x)));
 float sh=S(.02,.0,abs(dot(o-vec2(.025,-.02),vec2(d.y,-d.x))))*S(.62,.6,al)*step(0.,al);
 c*=1.-.45*sh;c=mix(c,vec3(.02,.008,.004),S(.0085,.003,pd)*S(.64,.63,al)*step(0.,al));
 c*=S(0.,.05,-rrect(q,vec2(.56,.31),.03));
 return c;}
vec3 wood(vec3 p,vec3 n,out float gl){
 vec2 g=n.y>.6?p.xz:abs(n.z)>.6?vec2(p.x,p.y+3.7):vec2(p.z,p.y+9.);g.x+=.7;
 /* a plank cut a little off the heart: the rings open into long arches */
 float w=fbm(g*vec2(.42,1.5)+3.),y=g.y-.35+.55*(w-.5);
 float R=sqrt(y*y+.012*pow(g.x-1.1,2.)+.02)*(1.+.10*fbm(g*vec2(1.3,9.)));
 float a=fract(R*8.5),r=S(0.,.75,a)*S(1.,.86,a),k=fbm(g*vec2(1.1,11.)+w*3.);
 float fine=n2(vec2(g.x*7.,g.y*210.))*.55+n2(vec2(g.x*3.1,g.y*96.))*.45,po=S(.66,.9,n2(vec2(g.x*15.,g.y*230.)))*(.4+.6*(1.-r));
 vec3 c=mix(vec3(.040,.0185,.0105),vec3(.150,.072,.037),clamp(.12+.62*k+.34*(1.-r),0.,1.));
 c=mix(c,vec3(.225,.122,.066),.45*S(.5,.85,k)*(1.-r));c*=.70+.55*fine;c*=1.-.55*po;gl=.10+.12*fine;return c;}
vec4 render(vec3 ro,vec3 rd){
 float t=(1.0-ro.y)/rd.y,m=0.;t=max(t,0.);vec2 h=vec2(0.);bool hit=false;
 for(int i=0;i<110;i++){h=map(ro+rd*t);if(h.x<.0007*t*.12+.0003){hit=true;break;}t+=h.x*.92;if(t>26.)break;}
 if(!hit)return vec4(0.);
 vec3 p=ro+rd*t,n=nrm(p);m=h.y;float al=1.;
 vec3 r=reflect(rd,n);float nv=max(dot(n,-rd),0.),fr=pow(1.-nv,5.);
 float sh=dot(n,KEY)>0.?shadow(p+n*.004,KEY):0.,oc=ao(p,n);
 vec3 kc=vec3(1.,.70,.42)*2.5,al3=vec3(.2);float ndl=max(dot(n,KEY),0.);
 /* the bulbs overhead make a soft warm ceiling; the far side of the room is cold */
 vec3 am=mix(vec3(.050,.058,.085),vec3(.30,.215,.150),.5+.5*n.y)*1.05+vec3(.22,.185,.160)*max(n.z,0.);
 vec3 c=vec3(0.);float rf=.2,f0=.04;vec3 sc=vec3(1.);bool metal=false;
 if(m==1.){float g;al3=wood(p,n,g);rf=g;f0=.045;
  /* a small plate, screwed to the front right corner */
  if(n.y>.8){vec2 b=p.xz-vec2(1.55,1.46);float e=rrect(b,vec2(.42,.105),.02);if(e<0.){vec4 tx=texture(tAmp,vec2(.5+.5*(b.x+.42)/.84,.98-.24*(b.y+.105)/.21));al3=vec3(.30,.275,.225)*(.82+.18*n2(vec2(b.x*3.,b.y*260.)));al3=mix(al3,vec3(.03),tx.a);metal=true;rf=.22;}else al3*=1.-.6*S(.03,0.,e);}
 }else if(m==2.){vec2 d=p.xz-DC.xz;float a=atan(d.y,d.x);
  bool pl=length(d)<1.7&&p.y>.03&&p.x<1.2;metal=true;al3=vec3(.66,.645,.61);rf=.16;
  if(pl&&abs(n.y)<.5){/* the strobe: four rows of dots on the rim, still when the speed is right */
   float row=(p.y-.055)/.031,id=floor(row);if(id>=0.&&id<4.){float c0=156.+id*4.,u=fract((a+uDots)/6.2832*c0)-.5;float dt=S(.34,.24,length(vec2(u*.9,(fract(row)-.5)*1.)));al3=mix(vec3(.05),vec3(.74),dt);rf=.3;}else al3*=.8;
   c+=vec3(1.,.10,.03)*al3*1.6*exp(-dot(p.xz-vec2(-1.86,.93),p.xz-vec2(-1.86,.93))*5.)*uLit;}
  else{float a2=atan(p.z-(p.x>1.?AP.z:1.43),p.x-(p.x>1.?AP.x:-1.98));al3*=.9+.12*n2(vec2(length(p.xz-(p.x>1.?AP.xz:vec2(-1.98,1.43)))*180.,1.));rf=.13;sc*=.8+.35*pow(abs(cos(a2*1.+.7)),6.);}
 }else if(m==3.){ /* vinyl */
  vec2 d=p.xz-DC.xz;float R=length(d),a=atan(d.y,d.x);vec3 rad=vec3(d.x,0.,d.y)/R;
  float ra=a+uDisc;vec2 e=vec2(cos(ra),sin(ra))*R;
  if(R<.50&&n.y>.7){ /* the paper */
   vec4 tx=texture(tLab,e*vec2(1.,-1.)/1.02+.5);al3=pow(tx.rgb,vec3(2.2))*.62;al3*=.93+.1*n2(e*190.);rf=.42;f0=.03;
   al3*=1.-.35*S(.495,.5,R)-.5*S(.06,.045,R);n=normalize(n+rad*.25*S(.02,0.,abs(R-.30))*.5);
  }else{
   al3=vec3(.0042,.0042,.005);f0=.055;
   float dead=S(.62,.61,R)+S(1.445,1.452,R),gap=0.;
   for(int i=0;i<4;i++)gap+=S(.011,.004,abs(R-(.80+.165*float(i)+.03*sin(float(i)*2.7))));
   gap=min(gap+dead,1.);
   /* groove walls lean toward and away from the centre, so a light smears out along the radius and stays thin across it */
   vec2 en=e/R;float band=n3(vec3(R*230.,en*1.4))*.55+n3(vec3(R*610.,en*4.))*.45,loud=.55+.75*n2(vec2(R*17.,3.))*n3(vec3(R*60.,en));
   float wob=.010*sin(ra*2.+.6)+.006*sin(ra*3.);
   vec3 sp=vec3(0.);float ws=0.;
   for(int i=-4;i<5;i++){float x=float(i)/4.,k=exp(-x*x*2.2);vec3 nn=normalize(n+rad*(x*.52*loud+wob+(band-.5)*.10)*(1.-gap*.96));sp+=env(reflect(rd,nn),.045+.03*band)*k;ws+=k;}
   sp/=ws;float f=.06+.94*fr;
   c+=sp*f*vec3(.86,.96,1.12)*(.13+.26*band*(1.-gap)+.5*gap*S(1.44,1.45,R));
   /* the key itself, stretched the same way */
   vec3 H=normalize(KEY-rd);float hr=dot(H,rad),ht=dot(H,vec3(-rad.z,0.,rad.x)),hn=max(dot(H,n),.01);
   float br=exp(-(hr*hr/.16+ht*ht/.0011)/(hn*hn));
   c+=kc*sh*br*(.060+.120*band)*(1.-gap)*mix(vec3(1.),.6+.4*cos(6.28*(vec3(0.,.33,.67)+hr*2.2+R*1.1)),.22);
   al3*=1.+gap*.6;
   if(uHot>0.)c+=vec3(1.,.60,.26)*(.30*S(.012,.0,abs(R-uHot))+.05*S(.06,.0,abs(R-uHot)))*(1.-gap*.5);
   /* dust and hairlines turn with it */
   float du=S(.9965,.9995,h2(floor(e*170.)));c+=vec3(.07,.062,.055)*du*(sh*.8+.25);
   rf=.03;sc=vec3(.05);
   /* the arm, seen in the black */
   if(R>.5){vec3 q=p+n*.02,rr=r;float tt=.03,near=1.;for(int i=0;i<16;i++){float dd=arm(q+rr*tt).x;near=min(near,dd/(.02+tt*.09));if(dd<.004||tt>1.8)break;tt+=max(dd,.02);}float k=S(.9,.0,near);c=mix(c,vec3(.10,.085,.07)*f*1.3+c*.25,k*.8);}
  }
 }else if(m==4.){metal=true;al3=vec3(.80,.79,.76);rf=.05;
  vec2 k=abs(vec2(p.x,p.z))-vec2(2.13,1.58);if(p.y<.02&&length(k)<.08){vec2 z=rot(p.x*3.+p.z)*k;al3=vec3(.34,.32,.29);rf=.2;if(abs(z.x)<.011)al3=vec3(.02),sc=vec3(.1);}
 }else if(m==5.){al3=vec3(.012);rf=.45;if(length(p.xz-DC.xz)<1.49&&p.y>.1&&n.y>.5){float R=length(p.xz-DC.xz);al3*=.7+.6*step(.5,fract(R*9.));}
 }else if(m==6.){ /* the amplifier */
  if(n.z>.7){vec2 q=p.xy-vec2(0.,-1.3);metal=true;al3=vec3(.60,.575,.53)*(.86+.2*n2(vec2(q.x*4.,q.y*240.))+.05*n2(vec2(q.x*30.,q.y*700.)));rf=.26;
   for(int i=0;i<2;i++){vec2 b=q-vec2(-1.55+1.24*float(i),.03);float e=rrect(b,vec2(.575,.325),.045);
    if(e<0.){vec2 g=b+rd.xy/max(-rd.z,.2)*.07;c=meter(g,i==0?uVU.x:uVU.y);float gf=.04+.96*pow(1.-max(dot(-rd,vec3(0.,0.,1.)),0.),5.);c+=env(reflect(rd,vec3(0.,0.,1.)),.02)*gf*1.4;c*=1.-.6*S(.05,0.,-e-.0)*S(.0,.3,b.y+.1);al3=vec3(0.);metal=false;f0=0.;rf=1.;sc=vec3(0.);}
    else{al3*=1.-.75*S(.022,0.,abs(e-.012));c+=vec3(1.,.55,.2)*.10*exp(-e*16.)*uLit;}}
   if(q.x>.35){vec4 tx=texture(tAmp,vec2(.5+.5*(q.x-.30)/2.0,.02+.70*(q.y+.5)));al3=mix(al3,vec3(.025),tx.a*step(q.x,2.29));}
   vec2 l=q-vec2(.44,.27);float ld=length(l);if(ld<.05){al3=vec3(.02);metal=false;c+=vec3(1.,.22,.05)*uLit*(2.4*S(.034,.0,ld)+.3);}c+=vec3(1.,.2,.05)*.10*exp(-ld*22.)*uLit;
   }
  else{al3=vec3(.020,.019,.019);rf=.4;if(n.y>.7){float s=step(.35,abs(fract(p.x*7.)-.5)*1.+.0)*step(abs(p.z),1.2)*step(abs(p.x),1.9);al3*=1.-.8*s;}}
 }else if(m==7.){metal=true;al3=vec3(.68,.66,.62);rf=.14;vec2 k=p.xy-vec2(1.62,-1.29);bool big=length(k)<.4;if(!big)k=p.xy-vec2(p.x<.84?.66:1.02,-1.33);
  if(n.z>.7){float a=atan(k.y,k.x);sc*=.72+.55*pow(abs(cos(a-.6)),5.)+.4*pow(abs(cos(a+.9)),9.);al3*=.92+.1*n2(vec2(length(k)*210.,2.));
   float A=big?mix(4.0,-.86,uVol):p.x<.84?1.9:1.3;vec2 d=vec2(cos(A),sin(A));float u=dot(k,d),w=abs(dot(k,vec2(d.y,-d.x)));if(u>(big?.17:.03)&&w<(big?.016:.011)&&u<(big?.30:.09)){al3=vec3(.02);sc*=.2;}}
 }else if(m==8.){al3=vec3(.022);rf=.22;f0=.06;vec3 q=toArm(p);if(q.x<-.33&&abs(length(q.yz)-.19)<.03){float a=atan(q.z,q.y);al3*=.5+1.3*step(.5,fract(a*9.));rf=.3;}
 }else if(m==9.){ /* the shelf it all stands on: dark, and gone before the edge of the picture */
  float g;al3=wood(p*.8,vec3(0.,1.,0.),g)*.42;rf=.26;vec2 e=abs(p.xz)-vec2(2.05,1.45);float f=length(max(e,0.));al=1.-S(.0,.62,f);al*=al;
 }else if(m==10.){al3=vec3(.02);rf=.2;float w=S(.35,.75,dot(n,normalize(vec3(.8,.12,-.35))));c+=vec3(1.,.12,.035)*w*4.5*uLit;if(n.y>.7)c+=vec3(1.,.15,.05)*.25*S(.1,.02,length(p.xz-vec2(-2.,.93)))*uLit;
 }else if(m==11.){metal=true;al3=vec3(.13,.13,.135);rf=.2;
 }else if(m==12.){al3=vec3(.018);rf=.18;if(abs(n.z)>.4)al3=vec3(.02,.02,.022);
 }else if(m==13.){metal=true;al3=vec3(.70,.69,.66);rf=.18;vec3 q=toArm(p);if(q.x<0.){float a=atan(q.z,q.y);al3=mix(vec3(.62),vec3(.03),step(.72,fract(a*6.4))*step(.002,abs(n.x)));}
 }else if(m==14.){al3=vec3(.78,.055,.02);rf=.25;}
 {
  vec3 rl=env(r,rf*rf*1.6+.012);float so=mix(1.,oc,.75)*mix(.55,1.,sh);
  /* things standing on the plinth keep the window out of its lacquer */
  if(m==1.&&n.y>.7){vec3 q=p+n*.02;float k=1.,tt=.05;for(int i=0;i<14;i++){float dd=map(q+r*tt).x;k=min(k,dd/(.02+.11*tt));tt+=clamp(dd,.03,.3);if(k<.02||tt>2.6)break;}so*=S(0.,1.,k);}
  vec3 H=normalize(KEY-rd);float a2=max(rf*rf,.002),nh=max(dot(n,H),0.),D=a2*a2/(3.14*pow(nh*nh*(a2*a2-1.)+1.,2.)+1e-5);
  vec3 dif=al3*(kc*ndl*sh+am*oc);
  if(metal)c+=al3*(rl*so*1.9*sc+am*oc*.34+kc*sh*ndl*(.10+min(D,14.)*.045)*sc);
  else c+=dif+(rl*so*1.15*sc+kc*sh*ndl*min(D,30.)*.02*sc)*(f0+(1.-f0)*fr*(1.-rf*.7));}
 /* red spill from the strobe on the wood beside it */
 if(m==1.)c+=al3*vec3(1.,.10,.03)*2.2*exp(-dot(p.xz-vec2(-1.84,.90),p.xz-vec2(-1.84,.90))*26.)*uLit;
 return vec4(film(c*1.12),al);}
void main(){REC=uRec>.002&&h3(vec3(gl_FragCoord.xy,uSeed))<uRec;vec2 q=(gl_FragCoord.xy+uJ-uCam.xy)/uCam.z;vec3 rd=normalize(uFw+uRt*q.x+uUp*q.y);vec4 c=render(uRo,rd);
 vec2 e=min(v,1.-v)*vec2(1.,1.);float f=S(0.,.03,e.x)*S(0.,.03,e.y);c.a*=f;o=vec4(c.rgb*c.a,c.a);}`;

const DECKMS=5;   /* a million pixels of deck, at z = 1 */
function stereo(cv,hook){
  const G=stage(cv,2);if(!G)return null;const K=G.K,prog=K.prog(HIFI);
  let tLab=null,tAmp=null,raf=0,open=false,last=0,disc=0,spin=0,dots=0,look=[0,0],lookT=[0,0],vol=.8,cue=0,cueT=0,lit=0,rate=1;
  const A={phi:REST,v:0,lift:0,lv:0,held:false,off:0,down:false},D={a:0,y:0,next:null},vu=[0,0],vv=[0,0];let calm=false,hot=0,hotT=0,awake=0,dSpin=0;
  let cam=null,meters=null,key=null,mv=0;
  const nrm=a=>{const l=hypot(...a);return a.map(x=>x/l)},dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],crs=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
  /* a long lens, looking down at the deck the way you lean over one. The hand moves the head a little. */
  function camera(){
    const w=G.cw,h=G.ch,pit=.86+look[1]*.10,yaw=look[0]*.17,D=15,T=[0,-.60,.06];
    const ro=[T[0]+D*sin(yaw)*cos(pit),T[1]+D*sin(pit),T[2]+D*cos(yaw)*cos(pit)],fw=nrm(T.map((x,i)=>x-ro[i])),rt=nrm(crs(fw,[0,1,0])),up=crs(rt,fw);
    const f=min(w/5.2,h/4.72)*D;cam={ro,fw,rt,up,f,w,h}}
  function proj(P){const d=P.map((x,i)=>x-cam.ro[i]),z=dot(d,cam.fw);return [cam.w/2+dot(d,cam.rt)/z*cam.f,cam.h/2-dot(d,cam.up)/z*cam.f]}
  /* the point under the finger, on the plane the arm swings in */
  function under(x,y,Y=.36){const r=nrm(cam.fw.map((f,i)=>f+cam.rt[i]*(x-cam.w/2)/cam.f-cam.up[i]*(y-cam.h/2)/cam.f)),t=(Y-cam.ro[1])/r[1];return [cam.ro[0]+r[0]*t,cam.ro[2]+r[2]*t]}
  const angle=(x,y)=>{const [X,Z]=under(x,y);let a=BASE-atan2(Z-AP[1],X-AP[0]);while(a<-PI)a+=2*PI;while(a>PI)a-=2*PI;return a};
  const head=()=>{const a=BASE-A.phi;return proj([AP[0]+2.5*cos(a),.36+.12*A.lift,AP[1]+2.5*sin(a)])};
  function faces(fd,fm){ /* two meter scales, the lettering round the knobs, the little plate */
    const c=document.createElement('canvas');c.width=2048;c.height=640;const g=c.getContext('2d');
    g.fillStyle='#f6dfae';g.fillRect(0,0,1024,640);
    const W=1024/1.12,H=640*.96/.62,X=x=>512+x*W,Y=y=>640*.98-(y+.31)*H,cx=0,cy=-.40;   /* metres of meter to pixels of paper */
    const at=(k,r)=>{const a=(k-.5)*1.6;return [X(cx+Math.sin(a)*r),Y(cy+Math.cos(a)*r)]};
    const db=[[-20,.0],[-10,.2],[-7,.35],[-5,.5],[-3,.63],[0,.765],[1,.84],[3,.99]];
    const arc=(a,b,r,w,col)=>{g.beginPath();for(let k=a;k<=b+.001;k+=.01){const p=at(k,r);k===a?g.moveTo(...p):g.lineTo(...p)}g.lineWidth=w;g.strokeStyle=col;g.stroke()};
    arc(0,.765,.575,5,'#1d1511');arc(.765,1,.575,16,'#b3230f');g.textAlign='center';g.textBaseline='middle';
    for(const [d,k] of db){const a=at(k,.575),b=at(k,.625),t=at(k,.505);g.strokeStyle=g.fillStyle=d>0?'#b3230f':'#1d1511';g.lineWidth=5;g.beginPath();g.moveTo(...a);g.lineTo(...b);g.stroke();g.save();g.translate(...t);g.scale(1,1.45);g.font='700 58px Helvetica,Arial,sans-serif';g.fillText(String(abs(d)),0,0);g.restore()}
    g.fillStyle='#1d1511';g.save();g.translate(512,Y(-.10));g.scale(1,1.5);g.font='84px '+fd;g.fillText('VU',0,0);g.restore();
    g.clearRect(1024,0,1024,640);g.fillStyle='#000';
    /* right half, bottom 70%: the panel round the knobs. X runs .30 .. 2.30 */
    const px=x=>1024+(x-.30)/2*1024,py=y=>640*.98-(y+.5)*.70*640;
    const say=(t,x,y,z)=>{g.save();g.translate(px(x),py(y));g.scale(1,1.35);g.font='700 '+z+'px '+fm;g.fillText(t,0,0);g.restore()};
    say('POWER',.66,.27,30);say('BASS',.66,.115,24);say('TREBLE',1.02,.115,24);
    for(let i=0;i<=10;i++){const a=4.0-(4.86*i/10),p=[px(1.62+cos(a)*.42),py(.01+sin(a)*.42)],q=[px(1.62+cos(a)*.46),py(.01+sin(a)*.46)];g.lineWidth=i%5?3:6;g.strokeStyle='#000';g.beginPath();g.moveTo(...p);g.lineTo(...q);g.stroke()}
    /* top strip: the plate on the deck */
    g.font='74px '+fd;g.textAlign='left';g.fillText('KINO',1060,82);g.font='700 40px '+fm;g.textAlign='right';g.fillText('KX-33 STEREO',2020,84);
    tAmp={t:K.paint(null,c,true)}}
  function label(r){const {d:fd,s:fs,m:fm}=S.f;
    const c=document.createElement('canvas');c.width=c.height=768;const g=c.getContext('2d'),R=384;
    g.fillStyle=r.c;g.fillRect(0,0,768,768);g.save();g.beginPath();g.rect(0,0,768,292);g.fillStyle='rgba(255,240,206,.34)';g.fill();g.restore();
    g.strokeStyle='rgba(20,15,18,.55)';g.lineWidth=3;for(const q of [366,356]){g.beginPath();g.arc(R,R,q,0,7);g.stroke()}
    g.fillStyle='#1b1518';g.textAlign='center';g.textBaseline='middle';
    const fit=(t,f,s,y,w)=>{const [q,n]=f;g.font=q+s+'px '+n;const k=g.measureText(t).width;if(k>w){s=s*w/k;g.font=q+s+'px '+n}g.fillText(t,R,y)};
    fit(r.top,/[一-鿿]/.test(r.top)?['900 ',fs]:['',fd],104,198,540);fit(r.sub||'',['600 ',fs],42,566,470);
    g.font='700 25px '+fm;g.textAlign='left';g.fillText('SIDE A',96,384);g.textAlign='right';g.fillText('33⅓ RPM',672,384);g.textAlign='center';g.font='700 21px '+fm;g.fillText(r.code||'',R,636);
    g.font='46px '+fd;g.fillText('KINO',R,96);
    tLab={t:K.paint(tLab&&tLab.t,c,true)}}
  /* where everything is when nobody has been watching */
  function settle(){const st=hook.state();if(D.next){label(D.next);D.next=null}D.a=st.rec?1:0;
    A.phi=st.mode==='rest'||!st.rec?REST:RIM-(RIM-RUN)*st.at;A.lift=st.mode==='hold'?1:0;A.v=A.lv=0;A.down=st.mode==='play'&&!!st.rec;spin=st.turn?1:0;lit=1}
  /* true while anything is moving */
  function step(now,dt){
    /* the arm goes up, across, and down again; it never drags over the record. A new record waits until the arm is out of its way */
    const st=hook.state(),clear=A.phi>REST-.12&&!A.held,off=!!D.next||!st.rec;
    if(calm){if(off&&D.next){label(D.next);D.next=null}D.a=st.rec?1:0}
    else if(off){if(D.a>0&&clear)D.a=max(0,D.a-dt/.2);if(D.a===0&&D.next){label(D.next);D.next=null}}
    else if(D.a<1&&clear)D.a=min(1,D.a+dt/.28);
    D.y=(1-D.a)*(1-D.a)*.42;
    const want=A.held?A.want:D.a<1||off?REST:st.mode==='play'?RIM-(RIM-RUN)*st.at:st.mode==='hold'?A.phi:REST;
    const far=abs(A.phi-want)>.012,rest=want>=REST-.02,lt=A.held?1.15:st.mode==='hold'&&!off?1:far?1:0;
    if(calm&&!A.held){A.phi=want;A.lift=st.mode==='hold'&&!off?1:0;A.v=A.lv=0}
    else{
      A.lv+=((lt-A.lift)*(lt>A.lift?230:120)-A.lv*(lt>A.lift?25:19))*dt;A.lift=clamp(A.lift+A.lv*dt,-.02,1.3);
      if(A.held){A.phi+=(want-A.phi)*(1-exp(-dt*26));A.v=0}
      else if(far){if(A.lift>.66){const a=clamp((want-A.phi)*52-A.v*13,-13,13);A.v=clamp(A.v+a*dt,-1.7,1.7);A.phi+=A.v*dt}}
      else{A.phi+=(want-A.phi)*(1-exp(-dt*9));A.v=0}}
    const dn=!A.held&&abs(A.phi-want)<.02&&A.lift<.10&&!rest&&st.mode==='play';if(dn!==A.down){A.down=dn;if(dn)hook.touch?.()}
    /* the motor */
    const sp=st.turn?1:0;spin+=(sp-spin)*(1-exp(-dt*(sp?4.2:2.4)));if(abs(sp-spin)<.002)spin=sp;
    if(!calm){dSpin=dt*3.4907*spin;disc=(disc+dSpin)%(2*PI);if(spin>.01)dots=(dots+dt*3.4907*(spin-1)*.55)%(2*PI)}
    lit+=(1-lit)*(1-exp(-dt*3));cue+=(cueT-cue)*(1-exp(-dt*30));hot+=(hotT-hot)*(hot&&hotT?1-exp(-dt*24):1);
    /* the needles have weight */
    let L=0,R=0;if(meters&&st.key&&st.mode==='play'&&A.down){const m=meters[st.key],i=calm?450:st.sec*15,g=st.level;if(m){const f=(s,x)=>{const k=x|0,a=code(s,k),b=code(s,k+1);return (a+(b-a)*(x-k))/63};L=f(m[0],i)*g;R=f(m[1],i)*g}}
    [L,R].forEach((x,i)=>{vv[i]+=((x-vu[i])*190-vv[i]*21)*dt;vu[i]=clamp(vu[i]+vv[i]*dt,-.015,1.04)});
    const e=1-exp(-dt*6);if(!calm){look[0]+=(lookT[0]-look[0])*e;look[1]+=(lookT[1]-look[1])*e}mv=calm?0:hypot(lookT[0]-look[0],lookT[1]-look[1]);
    return A.held||mv>.002||far||abs(lt-A.lift)>.004||(spin>0&&!calm)||D.a>0&&D.a<1||abs(vv[0])+abs(vv[1])>.01||lit<.995||abs(cueT-cue)>.01||hot!==hotT||A.down&&!calm}
  const code=(s,i)=>{const c=s.charCodeAt(((i%s.length)+s.length)%s.length);return c>96?c-71:c>64?c-65:c>47&&c<58?c+4:c===45?62:63};
  function render(still){
    camera();const c=cam,s=G.s,n=still||1;
    for(let i=0;i<n;i++){const j=G.jit();
      const wob=A.down?.0016*sin(disc*1.)+.0008*sin(disc*2.+1.):0;
      K.draw(prog,G.cur,{uRo:c.ro,uFw:c.fw,uRt:c.rt,uUp:c.up,uCam:[G.aw/2,G.ah/2,c.f*s,0],uJ:[j[0],j[1]],uT:last/1000,uDisc:disc,uDots:dots,uArm:BASE-A.phi,uPitch:A.lift*.052+wob,uRec:D.a,uRecY:D.y,uSeed:G.n%64,uHot:hot,uVol:vol,uVU:vu.slice(),uLit:lit,uCue:cue,tLab,tAmp,uOn:spin});
      G.end(A.held||mv>.02||abs(A.v)>.02||A.lift>.02&&A.lift<.98||D.a>0&&D.a<1||hot!==hotT?.34:.11,{uSpin:dSpin,uCam:[G.aw/2,G.ah/2,c.f*s,0],uRo:c.ro,uFw:c.fw,uRt:c.rt,uUp:c.up,uAx:[DC[0],.215,DC[1]]});dSpin=0}}
  const S={cv,ready:w=>prog.ok(w)&&G.ready(w)&&!!tAmp&&!!tLab,bad:()=>prog.bad||G.lost(),
    setup(f){S.f=f;faces(f.d,f.m)},calm:x=>calm=x,wake:()=>awake=1,gpu(z){G.z=z;if(z>2)G.scale=max(.85,min(G.scale,sqrt(38/(DECKMS*z*max(1,G.cw*G.ch||8e5)/1e6))))},label(x,now){if(now||!open||!tLab){D.next=null;label(x)}else D.next=x;awake=1},meters:m=>meters=m,
    size(){const r=cv.parentElement;G.size(r.clientWidth,r.clientHeight);camera()},
    start(){if(open)return;open=true;last=performance.now();cancelAnimationFrame(raf);settle();G.n=0;let quiet=0,was='';
      /* the record never stops turning, so a slow GPU gets fewer frames of the same picture */
      const f=now=>{if(!open)return;raf=requestAnimationFrame(f);if(G.z>2&&now-last<min(48,DECKMS*G.z*G.w*G.h/1e6*1.5)-4)return;const dt=min(.05,max(.001,(now-last)/1000));last=now;if(!S.ready())return;S.size();const mvd=step(now,dt)||awake||was!==G.w+'x'+G.h;awake=0;was=G.w+'x'+G.h;quiet=mvd?0:quiet+1;if(quiet<48){if(!quiet)G.pace(now);render()}hook.frame?.(S)};raf=requestAnimationFrame(f)},
    stop(){open=false;cancelAnimationFrame(raf)},
    /* one finished picture, with everything already where it is going */
    still(o={}){const st=hook.state();settle();if(o.phi!==undefined)A.phi=o.phi;if(o.lift!==undefined)A.lift=o.lift;spin=st.turn?1:0;if(o.vu)vu[0]=o.vu[0],vu[1]=o.vu[1];if(o.disc!==undefined)disc=o.disc;if(o.look)look=o.look.slice();G.n=0;S.size();render(o.n||24)},
    grab(x,y){A.held=true;A.off=A.phi-angle(x,y);A.want=A.phi},
    drag(x,y){A.want=clamp(angle(x,y)+A.off,RUN-.04,REST+.015)},
    /* where it was let go: how far into the record, or null for off the edge */
    drop(){A.held=false;const k=(RIM-A.want)/(RIM-RUN);return A.want>RIM+.035?null:clamp(k,0,.995)},
    /* a touch on the record itself: how far in it is, 'label' for the paper, null beyond the edge */
    at(x,y){const [X,Z]=under(x,y,.21),R=hypot(X-DC[0],Z-DC[1]);return R<.52?'label':R>1.47?null:clamp((RIM-phiAt(clamp(R,.64,1.44)))/(RIM-RUN),0,.995)},
    hot(k){hotT=k===null||typeof k!=='number'?0:clamp(k,0,1);if(hotT||k===0){const p=RIM-(RIM-RUN)*hotT;hotT=Math.sqrt(AD*AD+AL*AL-2*AD*AL*cos(p))}},
    busy:()=>!!D.next||D.a<1,held:()=>A.held,fraction:()=>A.want>RIM+.035?null:clamp((RIM-A.want)/(RIM-RUN),0,.995),head,proj,arm:()=>({phi:A.phi,lift:A.lift,down:A.down}),spots:()=>({cue:proj([-1.98,.08,1.43]),vol:proj([1.62,-1.29,1.9]),deck:[[-2.3,0,-1.75],[2.3,0,-1.75],[-2.3,0,1.75],[2.3,0,1.75]].map(proj),volR:cam.f/15*.42,unit:cam.f/15}),
    look(x,y){lookT=[clamp(x,-1,1),clamp(y,-1,1)]},vol(x){if(x!==undefined){vol=clamp(x,0,1);awake=1}return vol},cue:x=>{cueT=x;awake=1}};
  G.onlost=()=>hook.lost?.();return S}


/* ================= the television ================= */
/* What the tape does to a picture: colour is carried separately and arrives smeared and a little late, edges ring,
   every line starts a hair off, the heads switch at the bottom of the frame, oxide drops out. */
const SIGNAL=LIB+`
uniform sampler2D tS,tO;uniform float uT,uMode,uErr,uRun,uSeed;
const mat3 YIQ=mat3(.299,.596,.211,.587,-.274,-.523,.114,-.322,.312),RGB=mat3(1.,1.,1.,.956,-.272,-1.106,.621,-.647,1.703);
vec3 src(vec2 u){return texture(tS,clamp(u,.002,.998)).rgb;}
void main(){
 vec2 u=v;float ln=floor(u.y*240.),f=floor(uT*30.)+uSeed;vec3 c;
 float bar=0.;
 if(uErr>.01){float y=fract(u.y*1.-uT*.31);bar=S(.10*uErr+.02,.0,abs(y-.5))*uErr;if(abs(uRun-1.)>.1)for(int i=0;i<4;i++){float b=fract(float(i)*.25+uT*(uRun>0.?.9:-.9));bar=max(bar,S(.045,.02,abs(u.y-b)));}}
 if(uMode<.5){ /* no tape: the machine sends blue */
  c=vec3(.030,.055,.62);u.x+=(h2(vec2(ln,f))-.5)*.0008;
 }else if(uMode<1.5){ /* no signal at all */
  float a=h3(vec3(floor(u.x*430.),ln,f)),b=h3(vec3(floor(u.x*170.),ln,f+9.));a=pow(a,1.6)*.7+b*.3;a*=.75+.35*sin(u.y*7.-uT*9.);c=vec3(a)*vec3(.93,.97,1.06)*.85;
 }else{
  float hs=S(.034,.004,u.y);
  float j=(h2(vec2(ln,f))-.5)*(.0011+.010*uErr+.03*bar)+(n2(vec2(u.y*7.,uT*2.7))-.5)*.0032+(n2(vec2(u.y*24.,f))-.5)*bar*.10;
  u.x+=j+hs*(.035+.03*n2(vec2(f*.31,1.)))*(1.+n2(vec2(ln*.7,f)));u.y+=(n2(vec2(uT*3.1,4.))-.5)*.0016;
  if(uRun==0.)u.y+=(mod(f,2.)-.5)*.0022;
  float e=1./480.;
  float y0=dot(src(u),YIQ*vec3(1.,0.,0.));vec3 K=vec3(.299,.587,.114);
  float l0=dot(src(u),K),l1=dot(src(u-vec2(e*1.3,0.)),K),l2=dot(src(u+vec2(e*1.3,0.)),K),l3=dot(src(u-vec2(e*3.4,0.)),K),l4=dot(src(u-vec2(e*6.,0.)),K);
  float Y=(l0*2.+l1+l2)*.25;Y+=(Y-l3)*.22+(l3-l4)*.09;
  vec3 q=vec3(0.);float w=0.;for(int i=-4;i<5;i++){float x=float(i),k=exp(-x*x*.10);q+=src(u+vec2(x*3.1*e-.0085,.0042))*k;w+=k;}q/=w;
  float cy=dot(q,K);vec3 ch=(q-cy)*1.22;
  /* noise rides on both, coarser and streakier in the colour */
  float dark=1.-.55*l0;
  Y+=(h3(vec3(floor(v.x*300.),ln,f))-.5)*.055*dark+(n2(vec2(v.x*46.,ln*1.7+f*13.))-.5)*.05*dark;
  float cn=n2(vec2(v.x*15.,ln*.33+f*7.))-.5,cm=n2(vec2(v.x*12.+40.,ln*.33+f*5.))-.5;ch+=(vec3(1.,-.35,-.4)*cn+vec3(-.3,-.2,1.)*cm)*(.055+.12*uErr);
  c=Y+ch;
  if(bar>0.){float s=h3(vec3(floor(v.x*140.),ln,f));c=mix(c,vec3(s*s),bar*(.35+.6*step(.45,h2(vec2(ln,f)))));}
  c=mix(c,vec3(h3(vec3(floor(v.x*90.),ln,f)))*.8,hs*.55);
  /* dropouts: a line loses a few millimetres of its picture */
  float dl=h2(vec2(floor(v.y*240.),f*1.31)),dx=h2(vec2(ln*3.1,f));if(dl>.9972-.02*uErr){float x=v.x-dx;c=mix(c,vec3(.92,.95,1.),step(0.,x)*S(.05+.10*h1(ln+f),0.,x)*.85);}
  c=c*.93+vec3(.018,.020,.030);
 }
 /* what the machine writes over the picture */
 vec2 k=vec2(v.x+(h2(vec2(ln,f))-.5)*.0012,v.y);float O=texture(tO,k).a,Os=texture(tO,k+vec2(-.0045,.006)).a;
 c=mix(c,vec3(.02),Os*.55);c=mix(c,vec3(.93,.96,1.)*.96,O);c.r=max(c.r,texture(tO,k-vec2(.004,0.)).a*.55);
 o=vec4(clamp(c,0.,1.),1.);}`;
const SOFT=`#version 300 es
precision highp float;uniform sampler2D tS;uniform vec2 uD;in vec2 v;out vec4 o;
void main(){vec4 c=texture(tS,v)*.227;c+=(texture(tS,v+uD*1.385)+texture(tS,v-uD*1.385))*.316;c+=(texture(tS,v+uD*3.231)+texture(tS,v-uD*3.231))*.0703;o=c;}`;
const COPY=`#version 300 es
precision highp float;uniform sampler2D tS;in vec2 v;out vec4 o;void main(){o=vec4(texture(tS,v).rgb,1.);}`;
/* The corner itself: cabinet, tapes, recorder, set. The measurements are the room's own (SET_LAY in index.html), in tenths of a
   metre, and it is looked at through the room's own camera, so it stands exactly where the one in the room stands. */
const SET=LIB+ENV('vec3(.30,.22,1.)','vec3(1.,0.,-.30)')+`
uniform vec2 uJ;uniform vec4 uCam;uniform vec3 uRo,uFw,uRt,uUp;
uniform float uPx,uT,uFlap,uPow,uVol,uBri,uLed,uPull[16],uKr,uEdge;uniform vec2 uGone;uniform vec4 uTv,uSc,uVc,uSl,uDp,uK,uB0,uB1,uKit,uRow;
uniform vec4 uFp[2],uFs[2];uniform mat3 uF0,uF1;
uniform sampler2D tP,tG,tH,tI,tD,tS,tA0,tA1;
const vec3 KEY=normalize(vec3(.34,.86,.66));
float glassZ(vec2 q){q/=uSc.zw;return -.07-.105*q.x*q.x-.094*q.y*q.y;}
float knob(vec3 p,vec2 c,float r){vec3 k=p-vec3(c,0.);float l=length(k.xy);return max(l-r+.004*S(.2,.8,.5+.5*cos(atan(k.y,k.x)*34.)),abs(k.z-.05)-.085)-.006;}
vec2 btn(vec3 p,vec4 b,float dn){return vec2(rbox(p-vec3(b.xy,.0-.035*dn),vec3(b.zw,.055),.016),7.);}
bool second(vec3 q){return abs(uRow.y-uRow.w)<.1?q.x>uRow.z-.14:q.y<uRow.y-1.1;}
float tape1(vec3 q,float id,float off,float x,float y){
 float hw=uKit.y;if(abs(id+off-uGone.x)<.5||abs(id+off-uGone.y)<.5)return uKit.x+abs(x)-hw;
 float j=h1(id+off+3.)*.05,k=uPull[int(id+off)];
 return rbox(vec3(x,y,q.z+.425+j-k*.34),vec3(hw,.975,.525),.03);}
vec2 bay(vec3 q){
 bool two=second(q);float off=two?9.:0.,n=two?6.:8.,x=q.x-(two?uRow.z:uRow.x),y=q.y-(two?uRow.w:uRow.y),id=clamp(floor(x/uKit.x),0.,n),l=x-(id+.5)*uKit.x;
 float d=tape1(q,id,off,l,y),s=l<0.?-1.:1.,j=id+s;if(j>=0.&&j<=n)d=min(d,tape1(q,j,off,l-s*uKit.x,y));
 return vec2(d,11.);}
vec2 map(vec3 p){
 vec2 r=vec2(1e3,0.);
 float top=uVc.y+uVc.w,yb=uTv.y-uTv.w;
 /* the television */
 if(p.y<yb-.4)r.x=yb-p.y;else{
 float tv=rbox(p-vec3(uTv.xy,-1.70),vec3(uTv.zw,1.70),.24);
 vec2 s=p.xy-uSc.xy;float dz=S(.02,-.36,p.z);
 float fr=rrect(s,uSc.zw+mix(.20,.02,dz),mix(.46,.42,dz));
 float body=max(tv,-max(fr,-p.z-.9));
 /* a step round the frame */
 float lip=max(abs(rrect(s,uSc.zw+.235,.48))-.012,abs(p.z)-.012);body=max(body,-lip);
 r=vec2(body,fr<.03&&p.z<-.012?2.:1.);
 if(fr<.1)r=U(r,vec2((p.z-glassZ(s))*.85,3.));
 r=U(r,vec2(knob(p,uK.xy,uKr),4.));r=U(r,vec2(knob(p,uK.zw,uKr),4.));
 vec3 an=p-vec3(uTv.x+.2,uTv.y+uTv.w,-2.);
 r=U(r,vec2(ell(an,vec3(.55,.26,.42)),8.));
 r=U(r,vec2(min(cap(an,vec3(0.),vec3(-1.7,3.1,.3),.026),cap(an,vec3(0.),vec3(1.5,3.3,-.2),.026)),13.));
 }
 /* the recorder */
 if(p.y<-.4)r.x=min(r.x,.05-p.y);else if(p.y>top+.4)r.x=min(r.x,p.y-top);else{
 float vc=rbox(p-vec3(uVc.xy,-1.55),vec3(uVc.zw,1.55),.045);
 vec2 sl=p.xy-uSl.xy;vc=max(vc,-max(rrect(sl,uSl.zw,.035),-p.z-.62));
 vec2 dp=p.xy-uDp.xy;vc=max(vc,-max(rrect(dp,uDp.zw,.03),-p.z-.03));
 vc=max(vc,-max(abs(p.y-(uVc.y-uVc.w+.11))-.010,abs(p.z)-.02));
 r=U(r,vec2(vc,5.));
 vec3 fl=vec3(sl.x,sl.y-uSl.w+.01,p.z+.045);fl.yz=rot(-uFlap*1.42)*fl.yz;r=U(r,vec2(rbox(fl+vec3(0.,uSl.w-.015,0.),vec3(uSl.z-.02,uSl.w-.018,.018),.012),6.));
 r=U(r,btn(p,vec4(uB0.xy,uB0.zw),uB1.y));for(int i=1;i<5;i++)r=U(r,btn(p,vec4(uB0.x+uB1.x*float(i),uB0.yzw),i==1?uB1.z:i==2?uB1.w:0.));
 }
 /* the cabinet, and what stands in it */
 if(p.y>.9)r.x=min(r.x,p.y);else{
 float cab=rbox(p-vec3(0.,-4.75,-2.15),vec3(3.8,4.75,2.5),.06);
 cab=max(cab,-box(p-vec3(0.,uRow.y+.125,-.4),vec3(3.62,1.1,1.5)));
 if(uRow.w<uRow.y-.1)cab=max(cab,-box(p-vec3(0.,uRow.w+.125,-.4),vec3(3.62,1.1,1.5)));
 float lo=min(uRow.y,uRow.w)-1.2;if(p.y<lo+.3)cab=max(cab,-max(min(abs(p.x)-.012,abs(rrect(p.xy-vec2(0.,(lo-9.5)*.5),vec2(3.62,(lo+9.5)*.5-.16),.02))-.012),.33-p.z));
 r=U(r,vec2(cab,10.));r=U(r,bay(p));}
 /* tapes in the air */
 for(int i=0;i<2;i++)if(uFp[i].w>.5){vec3 q=p-uFp[i].xyz;float b=length(q)-1.2;if(b>.3)r.x=min(r.x,b);else r=U(r,vec2(rbox(q*(i==0?uF0:uF1),vec3(uFs[i].x,.975,.525),.03),i==0?12.:14.));}
 return r;}
vec3 nrm(vec3 p){vec2 e=vec2(.0016,-.0016);return normalize(e.xyy*map(p+e.xyy).x+e.yyx*map(p+e.yyx).x+e.yxy*map(p+e.yxy).x+e.xxx*map(p+e.xxx).x);}
float shadow(vec3 p,vec3 l){float s=1.,t=.025;for(int i=0;i<20;i++){float d=map(p+l*t).x;s=min(s,.5+.5*d/(.10*t));if(s<0.||t>2.2)break;t+=clamp(d,.02,.3);}s=max(s,0.);return s*s*(3.-2.*s);}
float ao(vec3 p,vec3 n){float a=0.,k=1.;for(int i=1;i<5;i++){float h=.06*float(i);a+=(h-map(p+n*h).x)*k;k*=.72;}return clamp(1.-a*1.9,0.,1.);}
/* the room's own oak, noise and all, so the grain is the same grain */
float rh(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float rn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(rh(i),rh(i+vec2(1.,0.)),f.x),mix(rh(i+vec2(0.,1.)),rh(i+vec2(1.,1.)),f.x),f.y);}
float rf(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*rn(p);p=p*2.03+vec2(1.7,9.2);a*=.5;}return s;}
vec3 oak(vec2 q){float w=rf(q*vec2(2.8,9.))+.12*rn(q*vec2(4.,28.)),gr=q.y*38.+w*2.6,g=sin(gr*6.283)+.37*sin(gr*14.),pore=rn(q*vec2(25.,330.));
 return mix(vec3(.32,.16,.075),vec3(.7,.43,.215),.47+.12*g+.25*w)*(.8+.32*pore+.09*step(.96,fract(gr)));}
/* the tube: 240 lines drawn by a spot that swells as it brightens, through a slotted mask, with light scattered in the glass */
vec3 tube(vec2 u){
 float pw=max(uPow,.004);vec2 q=u-.5;q.y/=pw;q.x/=mix(.75,1.,S(0.,.25,uPow));u=q+.5;
 float in1=S(-.004,.004,u.x)*S(1.004,.996,u.x)*S(-.006,.006,u.y)*S(1.006,.994,u.y);
 float LN=240.,y=u.y*LN-.5,l=floor(y),f=y-l,ppl=uSc.w*2.*uPx/LN;
 vec3 a=texture(tP,vec2(u.x,(l+.5)/LN)).rgb,b=texture(tP,vec2(u.x,(l+1.5)/LN)).rgb;a*=a*(.55+.45*a);b*=b*(.55+.45*b);
 vec3 sa=mix(vec3(.24),vec3(.44),sqrt(a)),sb=mix(vec3(.24),vec3(.44),sqrt(b));
 vec3 sc=a*exp(-f*f/(2.*sa*sa))/sa*.42+b*exp(-(1.-f)*(1.-f)/(2.*sb*sb))/sb*.42,fl=mix(a,b,S(0.,1.,f));
 vec3 c=mix(fl*.94,sc,S(1.5,2.9,ppl));
 float tw=max(3.,floor(uPx*.0165+.5)),mx=mod(gl_FragCoord.x,tw)/tw;vec3 m=vec3(S(.5,.12,abs(mx-.17)*1.6),S(.5,.12,abs(mx-.5)*1.6),S(.5,.12,abs(mx-.83)*1.6));
 float slot=step(.12,fract((gl_FragCoord.y+step(tw,mod(gl_FragCoord.x,tw*2.))*tw*1.0)/(tw*2.)));
 c*=mix(vec3(1.),m*1.75*(.72+.28*slot)+.10,.62*S(120.,190.,uPx));
 c+=pow(texture(tG,clamp(u,0.,1.)).rgb,vec3(1.8))*.085+pow(texture(tH,clamp(u,0.,1.)).rgb,vec3(1.7))*.045;
 return c*in1*uBri*(1.+2.6*S(.5,.0,uPow));}
vec3 avg(){return pow(texture(tH,vec2(.5)).rgb*.4+texture(tH,vec2(.25,.3)).rgb*.3+texture(tH,vec2(.75,.7)).rgb*.3,vec3(1.8));}
vec4 inkAt(vec3 p){return texture(tI,vec2((p.x+3.2)/6.4,p.y/7.));}
vec3 cassette(int k,vec3 q,vec3 m){ /* the spine is the one from the shelf; the broad side has windows and a big label */
 float id=uFs[k].y;if(m.z>.6)return pow(texture(tS,vec2((id+clamp(q.x/uFs[k].x*.5+.5,.01,.99))/16.,q.y/1.95+.5)).rgb,vec3(2.2));
 if(m.x>.6){vec2 u=vec2(-q.y/1.95+.5,-q.z/1.05+.5);return pow((k==0?texture(tA0,u):texture(tA1,u)).rgb,vec3(2.2));}
 return vec3(.024);}
vec4 render(vec3 ro,vec3 rd){
 /* only as far as the box it all stands in */
 vec3 iv=1./rd,b0=(vec3(-3.9,-10.4,-4.8)-ro)*iv,b1=(vec3(3.9,uTv.y+uTv.w+3.5,max(.45,max(uFp[0].z*uFp[0].w,uFp[1].z*uFp[1].w)+1.2))-ro)*iv,lo=min(b0,b1),hi=max(b0,b1);
 float t=max(max(lo.x,lo.y),max(lo.z,0.)),te=min(hi.x,min(hi.y,hi.z));vec2 h=vec2(1.);bool hit=false;
 if(t<te)for(int i=0;i<96;i++){vec3 q=ro+rd*t;h=map(q);if(h.x<.0009){hit=true;break;}t+=h.x*.92;if(t>te)break;}
 float lit=S(.0,.6,uPow)*uBri;
 if(!hit){ /* the picture's light on the wall behind and to the left; there is only glass on the right */
  vec3 w=ro+rd*((-3.-ro.z)/rd.z);float d=max(rrect(w.xy-uTv.xy,uTv.zw,.3),0.);
  return vec4(avg()*lit*.30*exp(-d*.62)*S(3.4,-2.6,w.x)*S(-3.,1.5,w.y)*S(0.,uEdge,gl_FragCoord.x),0.);}
 vec3 p=ro+rd*t,n=nrm(p),r;float m=h.y;
 if(m==3.){vec2 s=(p.xy-uSc.xy);float e=.02;n=normalize(vec3(glassZ(s-vec2(e,0.))-glassZ(s+vec2(e,0.)),glassZ(s-vec2(0.,e))-glassZ(s+vec2(0.,e)),2.*e));}
 r=reflect(rd,n);float nv=max(dot(n,-rd),0.),fr=pow(1.-nv,5.);
 vec2 su=(p.xy-uSc.xy)/uSc.zw*.5+.5;
 if(m==3.){ /* glass, with the phosphor a little way behind it */
  vec2 q=(p.xy+rd.xy/max(-rd.z,.3)*.05-uSc.xy)/uSc.zw;float ed=S(.0,.05,-rrect(p.xy-uSc.xy,uSc.zw+.01,.40));
  q*=1.+.012*dot(q,q);vec3 c=tube(q*.5/.985+.5)*1.62;c+=vec3(.010,.0115,.0118);
  c*=.55+.45*S(1.75,.7,dot(q,q));c*=mix(.0,1.,ed);
  vec3 g=env(r,.03)*.017+env(r,.16)*.024;g*=.55+.45*ed;
  /* a film of dust the lamp finds */
  g+=vec3(.010,.009,.008)*S(.55,.9,fbm(p.xy*3.))*(.4+.6*n2(p.xy*90.));
  c=(c+g*(1.+fr*14.))*1.12;return vec4(pow(1.-exp(-c),vec3(1./2.2)),1.);}
 float sh=shadow(p+n*.006,KEY),oc=ao(p,n),ndl=max(dot(n,KEY),0.);
 vec3 al3=vec3(.3),c=vec3(0.);float rf0=.35,f0=.04;bool metal=false;
 vec4 ink=vec4(0.);if(n.z>.6&&p.y>0.)ink=inkAt(p);
 if(m==1.){ /* cream ABS, thirty years in the sun: yellower on top, polished where hands go */
  float g=n2(p.xy*92.)*.5+n2(p.xy*47.)*.5;al3=mix(vec3(.585,.50,.35),vec3(.64,.575,.44),S(uTv.y+uTv.w,uTv.y-uTv.w,p.y))*(.95+.05*g);
  al3*=(1.-.10*S(.45,.8,fbm(p.xy*1.1+4.)))*vec3(.93,.87,.76);rf0=.36;n=normalize(n+(vec3(n2(p.xy*150.),n2(p.xy*150.+9.),0.)-.5)*.055);
  /* the loudspeaker behind its slots */
  vec2 g2=p.xy-vec2(uTv.x-1.24,uK.y);vec2 gb=vec2(1.18,.13);if(abs(g2.x)<gb.x&&abs(g2.y)<gb.y&&n.z>.6){float x=fract(g2.x/.062)-.5;float w=S(.30,.22,abs(x));float en=S(0.,.012,gb.y-abs(g2.y));al3=mix(al3,vec3(.006),w*en);c+=vec3(.12,.10,.08)*S(.05,.0,abs(x-.31))*en*.6;}
  float ld=length(p.xy-vec2(uK.x-.42,uK.y));if(ld<.035){al3=vec3(.08,.0,.0);c+=mix(vec3(.9,.05,.02),vec3(.1,1.,.2),uLed)*S(.035,.0,ld)*1.6;}
  if(n.y>.7){float x=p.x-uTv.x;al3*=1.-.75*S(.018,.004,abs(p.z+.92));float sl=S(.30,.20,abs(fract(p.z/.115)-.5))*S(.0,.03,.0-max(abs(abs(x)-.95)-.72,abs(p.z+1.95)-.60));al3=mix(al3,vec3(.010,.009,.008),sl*.93);al3*=1.-.07*S(.35,.75,fbm(p.xz*1.9+7.));}
  al3=mix(al3,vec3(.045,.038,.03),ink.a*step(ink.g,.3)*.86);
 }else if(m==2.){al3=vec3(.022,.021,.020);rf0=.30;n=normalize(n+(vec3(n2(p.xy*170.),n2(p.yz*170.),n2(p.xy*170.+5.))-.5)*.06);
 }else if(m==4.){bool a=length(p.xy-uK.xy)<uKr*1.6;vec2 k=p.xy-(a?uK.xy:uK.zw);float A=mix(3.93,-.79,a?uBri*.62:uVol);vec2 d=vec2(cos(A),sin(A));al3=vec3(.028);rf0=.25;
  if(n.z>.7){float L=length(k);if(L<uKr*.84){metal=true;al3=vec3(.60,.585,.55)*(.9+.12*n2(vec2(L*260.,1.)));rf0=.18;float an=atan(k.y,k.x);al3*=.75+.5*pow(abs(cos(an-.5)),6.);}if(dot(k,d)>.04&&abs(dot(k,vec2(d.y,-d.x)))<.011)al3=vec3(.02);}
 }else if(m==5.){float g=n2(vec2(p.x*3.,p.y*260.));al3=vec3(.040,.037,.035)*(.85+.3*g);rf0=.30;
  if(n.y>.6)al3=vec3(.062,.050,.040);
  if(n.z>.6&&p.y<uVc.y-uVc.w+.11){al3=vec3(.012);}
  vec2 dp=p.xy-uDp.xy;if(rrect(dp,uDp.zw,.03)<.004&&n.z>.6){al3=vec3(.004,.007,.006);rf0=.04;f0=.05;vec2 du=dp/uDp.zw*.5+.5;float e=texture(tD,du).a,eb=textureLod(tD,du,3.).a;c+=vec3(.16,1.,.62)*(e*2.1+eb*.55);ink=vec4(0.);}
  al3=mix(al3,vec3(.52,.50,.46),ink.a*step(.5,ink.r)*.8);
 }else if(m==6.){al3=vec3(.036,.036,.039);rf0=.28;al3*=.9+.2*n2(vec2(p.x*200.,1.));if(uFlap<.05)al3=mix(al3,vec3(.42,.40,.36),ink.a*.75);
 }else if(m==7.){al3=vec3(.060,.060,.064);rf0=.28;if(n.z>.6)al3=mix(al3,vec3(.72,.70,.65),ink.a*.9);
 }else if(m==8.){al3=vec3(.022);rf0=.24;
 }else if(m==13.){metal=true;al3=vec3(.52,.50,.47);rf0=.22;
 }else if(m==10.){
  vec3 k=abs(n);al3=oak((k.y>.5?p.xz:k.x>.5?p.zy:p.xy)*.1)*vec3(.74,.80,.70)*(k.y>.5?.42:.48);rf0=.44;
  if(k.z>.5&&p.z>.2){float lo2=min(uRow.y,uRow.w)-1.2;if(p.y<lo2&&rrect(vec2(abs(p.x)-.34,p.y-lo2+1.3),vec2(.05,.42),.05)<0.){metal=true;al3=vec3(.72,.55,.27);rf0=.22;}}
  else if(p.z<.2&&abs(p.x)<3.63&&p.y<-.1)al3*=.5;
 }else if(m==11.){
  bool two=second(p);float x=p.x-(two?uRow.z:uRow.x),id=clamp(floor(x/uKit.x),0.,two?6.:8.),l=x-(id+.5)*uKit.x,y=p.y-(two?uRow.w:uRow.y);id+=two?9.:0.;rf0=.40;
  al3=n.z>.6?pow(texture(tS,vec2((id+clamp(l/uKit.y*.5+.5,.01,.99))/16.,clamp(y/.975*.5+.5,.004,.996))).rgb,vec3(2.2))*vec3(.80,.73,.63):vec3(.024);
 }else{int k=m==12.?0:1;mat3 F=k==0?uF0:uF1;al3=cassette(k,(p-uFp[k].xyz)*F,n*F)*vec3(.84,.78,.69);rf0=.36;}
 /* lamplight from above and behind, the disk outside raking in from the right, and the room's own dim warmth */
 vec3 kc=vec3(1.,.80,.58)*1.95,am=mix(vec3(.07,.07,.085),vec3(.30,.255,.21),.5+.5*n.y)*.9+vec3(.185,.165,.15)*max(n.z,0.);
 vec3 rim=vec3(1.,.62,.30)*1.5*max(dot(n,normalize(vec3(.94,.18,-.30))),0.)*S(-.35,.0,p.x-uTv.x-1.);
 /* the picture lights the room it is in: the frame round it most of all, the top of the recorder, a breath on the front */
 vec2 cl=clamp(su,.02,.98);vec3 gN=pow(texture(tH,cl).rgb,vec3(1.8)),gA=avg();
 float out1=max(rrect(p.xy-uSc.xy,uSc.zw,.4),0.);
 vec3 toS=normalize(vec3(uSc.xy+clamp(p.xy-uSc.xy,-uSc.zw*.8,uSc.zw*.8),glassZ(vec2(0.))+.1)-p);
 vec3 glow=vec3(0.);
 if(m==2.)glow=gN*(1.9*max(dot(n,toS),0.)+.35)*exp(-out1*3.2);
 else if(m==12.||m==14.)glow=gA*.35*max(dot(n,toS),0.);
 else if(p.y>(uVc.y+uVc.w)+.02)glow=gN*.16*exp(-out1*3.6)+gA*.012;else glow=gA*(.16*max(n.y,0.)+.016);
 glow*=lit*1.6;
 vec3 H=normalize(KEY-rd);float a2=rf0*rf0,nh=max(dot(n,H),0.),D=a2*a2/(3.14*pow(nh*nh*(a2*a2-1.)+1.,2.)+1e-5);
 vec3 rl=env(r,rf0*rf0*1.8+.02)*mix(.35,1.,oc);
 if(metal)c+=al3*(rl*1.4+am*oc*.4+kc*sh*ndl*.35+glow+rim*.4);
 else c+=al3*(kc*ndl*sh*.62+am*oc*.95+glow*1.1+rim*oc)+(rl*.9+kc*sh*ndl*min(D,20.)*.03+glow*.05)*(f0+(1.-f0)*fr*(1.-rf0));
 if(m==2.)c+=glow*.030;
 return vec4(film(c*1.12),1.);}
void main(){vec2 q=(gl_FragCoord.xy+uJ-uCam.xy)/uCam.z;o=render(uRo,normalize(uFw+uRt*q.x+uUp*q.y));}`;

function telly(cv,hook){
  const G=stage(cv,2);if(!G)return null;const K=G.K,gl=K.gl,pSet=K.prog(SET),pSig=K.prog(SIGNAL),pSoft=K.prog(SOFT),pCopy=K.prog(COPY);
  let N=K.target(480,360,true),F=K.target(480,360,true);const P=K.target(640,480,false),A=K.target(160,120,true),A2=K.target(160,120,true),B=K.target(40,30,true),B2=K.target(40,30,true);
  const shots=new Map(),arts=new Map();let lv=0;let tO=null,tI=null,tD=null,tS=null,osdWas=null,inkWas=null,dispWas=null,L=null,C=null,open=false,last=0,lastP=0,frame=0,fresh=0,keyWas='',calm=false,FN=null;
  let pow=0,powT=1,flap=0,flapT=0,vol=.8,bri=1,press=[0,0,0],err=0,hot=-1,awake=0;const pull=new Array(16).fill(0);
  const oc=document.createElement('canvas');oc.width=640;oc.height=480;const og=oc.getContext('2d'),ic=document.createElement('canvas'),dc=document.createElement('canvas');dc.width=288;dc.height=128;
  /* a shot is compiled the first time its tape is touched */
  function shot(k){if(!shots.has(k)&&hook.source){const s=hook.source(k);if(!s)return null;shots.set(k,K.prog(s));art(k)}return shots.get(k)||null}
  /* some shots need lettering drawn first */
  const has=k=>{const p=shot(k),a=arts.get(k);return !p||p.bad||p.ok()&&(!a||!!a.t)};
  function art(k){const f=hook.art?.(k);if(!f)return Promise.resolve();let a=arts.get(k);if(!a){a={t:null};arts.set(k,a);const c=document.createElement('canvas');c.width=1024;c.height=768;a.p=Promise.resolve(f(c.getContext('2d'))).then(()=>{a.t=K.paint(null,c,true)})}return a.p}
  /* A slow GPU gets fewer pictures a second first, then slightly smaller ones, never fewer lines than a real tape had. */
  const PIC=[480,400,352];let gap=31;
  function size(i){if(i===lv)return;lv=i;const w=PIC[lv],h=w*.75;K.free(N);N=K.target(w,h,true);K.free(F);F=K.target(w,h,true);fresh=1}
  function gpu(z){G.z=z;const ms=i=>3.3*z*(PIC[i]/480)**2;let i=0;while(i<2&&ms(i)>20)i++;size(i);gap=clamp(ms(i)*2.6,31,70);
    const d=min(devicePixelRatio||1,2),css=min(innerWidth,innerHeight)**2/1e6;G.scale=clamp(sqrt(80/(RIGMS*z*css)),min(1,d),d)}
  function osd(st){
    const k=st.osd.join('|')+(st.big||'');if(k===osdWas&&tO)return;osdWas=k;og.clearRect(0,0,640,480);og.fillStyle='#fff';og.textBaseline='top';
    og.font='52px VT323, monospace';og.save();og.scale(1.12,1);og.textAlign='left';og.fillText(st.osd[0],44,34);og.textAlign='right';og.fillText(st.osd[1]||'',528,34);
    if(st.osd[2]){og.textAlign='left';og.fillText(st.osd[2],44,392)}og.restore();
    if(st.big){og.textAlign='center';og.font=/[^\x20-\x7e]/.test(st.big)?`900 58px ${FN.s}`:'72px VT323, monospace';og.fillText(st.big,320,208)}
    tO={t:K.paint(tO&&tO.t,oc)}}
  /* the lettering on both machines: a sheet 6.4 wide and 7 high, laid over their fronts */
  function ink(st){
    const k=st.icons+'|'+L.id;if(k===inkWas&&tI)return;inkWas=k;
    const q=320;ic.width=2048;ic.height=2240;const g=ic.getContext('2d');g.setTransform(q,0,0,q,3.2*q,ic.height);
    const X=(t,x,y,h,f,al)=>{g.font=`${f} 100px ${f==='400'?FN.d:FN.m}`;g.textAlign=al||'center';g.textBaseline='middle';g.save();g.translate(x,-y);g.scale(h/100,h/100);g.fillText(t,0,0);g.restore()};
    g.fillStyle='#000';const ky=L.bri[1];X('KINO',.44,ky+.05,.25,'400');X('KX-14',.44,ky-.155,.095,'700');X('BRIGHT',L.bri[0],ky-.275,.085,'700');X('VOLUME',L.vol[0],ky-.275,.085,'700');
    g.fillStyle='#fff';const [sx,sy,sw,sh]=L.slot;X('VHS',sx-sw*.76,sy,.13,'700');X('HQ',sx+sw*.80,sy,.13,'700');X('KINO  VIDEO CASSETTE RECORDER',sx-sw,sy-sh-.085,.072,'700','left');
    /* transport symbols are drawn, not typed: no font has the same ones */
    for(let i=0;i<5;i++){const x=L.b0[0]+L.bp*i,yy=-L.b0[1],s=min(L.b0[2],L.b0[3])*.36;g.beginPath();const tri=(ox,d)=>{g.moveTo(x+ox-d*s*.8,yy-s);g.lineTo(x+ox+d*s*.8,yy);g.lineTo(x+ox-d*s*.8,yy+s);g.closePath()};
      if(i===0){tri(-s*.8,-1);tri(s*.8,-1)}else if(i===2){tri(-s*.8,1);tri(s*.8,1)}
      else if(i===1){tri(-s*.9,1);g.rect(x+s*.5,yy-s,s*.42,2*s);g.rect(x+s*1.3,yy-s,s*.42,2*s)}
      else if(i===4){g.moveTo(x-s,yy+s*.25);g.lineTo(x,yy-s);g.lineTo(x+s,yy+s*.25);g.closePath();g.rect(x-s,yy+s*.55,2*s,s*.4)}
      else{g.ellipse(x-s*.35,yy+s*.75,s*.5,s*.38,-.3,0,7);g.rect(x+s*.02,yy-s*1.1,s*.2,s*1.8);g.moveTo(x+s*.02,yy-s*1.1);g.lineTo(x+s*.95,yy-s*.75);g.lineTo(x+s*.95,yy-s*.3);g.lineTo(x+s*.02,yy-s*.65);if(st.icons)g.rect(x-s*1.2,yy-s*.12,s*2.4,s*.24)}
      g.fill()}
    tI={t:K.paint(tI&&tI.t,ic,true)}}
  function display(st){if(st.disp===dispWas&&tD)return;dispWas=st.disp;const g=dc.getContext('2d');g.clearRect(0,0,288,128);g.fillStyle='#fff';g.textAlign='center';g.textBaseline='middle';g.font='118px VT323, monospace';g.fillText(st.disp,144,68);tD={t:K.paint(tD&&tD.t,dc,true)}}
  /* tape -> picture. 30 pictures a second, whatever the page does */
  const st0=()=>hook.state();
  function picture(now,force){
    if(!force&&now-lastP<(st0().mode==='stop'?max(gap,G.z>2?90:31):gap))return false;const dt=min(.1,(now-lastP)/1000);lastP=now;frame++;const st=hook.state();osd(st);
    let mode=st.mode==='play'?2:st.mode==='snow'&&has(st.key)?1:0;
    if(mode===2){const p=shot(st.key);
      const ar=arts.get(st.key);if(!p||!p.ok(force)||ar&&!ar.t)mode=0;   /* still being got ready: the machine sends blue, as it does until it has found the picture */
      else{if(st.key!==keyWas){keyWas=st.key;fresh=1;err=1}
        const n=force?16:1;for(let i=0;i<n;i++){const j=HAL[1+(frame+i)%16];K.draw(p,N,{uT:st.t,uJ:j,uRes:[N.w,N.h],uF:frame,tA:ar||undefined});
          /* each picture keeps a third of the last: the smear of a slow shutter, and a clean edge */
          gl.enable(gl.BLEND);gl.blendColor(0,0,0,fresh?1:force?1/(i+1):.62);gl.blendFunc(gl.CONSTANT_ALPHA,gl.ONE_MINUS_CONSTANT_ALPHA);K.draw(pCopy,F,{tS:N});gl.disable(gl.BLEND);fresh=0}}}
    err+=((st.run!==1&&st.run!==0?.55:0)-err)*(1-exp(-dt*(err>.3?1.9:3.5)));if(err<.004)err=0;
    K.draw(pSig,P,{tS:F,tO,uT:calm?3:st.clock,uMode:mode,uErr:calm?0:max(err,st.run===1?.0:.18),uRun:st.run,uSeed:frame%997});
    return true}
  function soften(){K.draw(pSoft,A,{tS:P,uD:[1/110,0]});K.draw(pSoft,A2,{tS:A,uD:[0,1/85]});K.draw(pSoft,A,{tS:A2,uD:[1/60,0]});K.draw(pSoft,A2,{tS:A,uD:[0,1/45]});
    K.draw(pSoft,B,{tS:A2,uD:[1/18,0]});K.draw(pSoft,B2,{tS:B,uD:[0,1/14]});K.draw(pSoft,B,{tS:B2,uD:[1/9,0]});K.draw(pSoft,B2,{tS:B,uD:[0,1/7]})}

  /* ---- a tape in the air: off the shelf, a quarter turn, a look at its face, and in. Out is the same way back. ---- */
  const air=[null,null],faces=[0,1].map(()=>{const c=document.createElement('canvas');c.width=1024;c.height=552;return {c,t:null}});
  const home=i=>{const b=i>8,k=b?i-9:i;return [L.row[b?2:0]+(k+.5)*L.pitch,L.row[b?3:1],-.425]};
  function path(f){ /* where it is and how it is turned, 0 on the shelf to 1 in the machine */
    const h=home(f.i),s=L.slot,z=f.back?1.15:1.75,k=[[0,h[0],h[1],h[2],0,0],[.24,h[0],h[1]+.05,1.05,0,.04],[.60,h[0]*.32+s[0]*.68,(h[1]+s[1])/2+.15,z,1.05,.62],[.82,s[0],s[1]+.02,1.02,PI/2,.16],[1,s[0],s[1],-1.12,PI/2,0]];
    const u=clamp(f.u,0,1);let i=0;while(i<3&&u>k[i+1][0])i++;const a=k[i],b=k[i+1],A0=k[max(i-1,0)],B0=k[min(i+2,4)],w=b[0]-a[0],x=(u-a[0])/w;
    return a.slice(1).map((v,j)=>{const p1=b[j+1],m0=i?(p1-A0[j+1])/(b[0]-A0[0])*w:0,m1=i<3?(B0[j+1]-v)/(B0[0]-a[0])*w:(p1-v)*1.2,x2=x*x,x3=x2*x;return (2*x3-3*x2+1)*v+(x3-2*x2+x)*m0+(3*x2-2*x3)*p1+(x3-x2)*m1})}
  function airborne(){
    const o={uFp:{a:[0,0,0,0,0,0,0,0],n:4},uFs:{a:[.2,0,0,0,.2,0,0,0],n:4},uF0:{m:[1,0,0,0,1,0,0,0,1]},uF1:{m:[1,0,0,0,1,0,0,0,1]},tA0:faces[0],tA1:faces[1]};
    air.forEach((f,n)=>{if(!f)return;const [x,y,z,rz,rx]=path(f),c=cos(rz),s=sin(rz),C1=cos(rx),S1=sin(rx);
      o.uFp.a.splice(n*4,4,x,y,z,1);o.uFs.a.splice(n*4,2,L.half+(min(L.half,L.slot[3]-.03)-L.half)*ss(.3,.85,f.u),f.i);
      /* columns: where the tape's own x, y and z point */
      o[n?'uF1':'uF0'].m=[c,s*C1,s*S1,-s,c*C1,c*S1,0,-S1,C1]});
    return o}
  function fly(i,back,done){const n=air.findIndex(f=>!f),k=n<0?0:n;if(n<0)air[k].done?.();const f=faces[k];hook.face?.(f.c.getContext('2d'),i,f.c.width,f.c.height);f.t=K.paint(f.t,f.c,true);air[k]={i,back,u:back?1:0,done,wait:0};awake=1;return air[k]}

  /* what the set does only while something is happening: a tape in the air, a hand on a knob, the eye coming closer */
  let stir=0,sameWas='',dispSeen='',dispN=0,band=0;const RIGMS=6.2,BANDS=7;   /* a million pixels of set, at z = 1; an odd number of bands, so each gets every one of the 16 offsets in time */
  function body(n){
    const st=hook.state(),l=L,c=C;ink(st);display(st);const fl=airborne(),mv=air[0]||air[1]||flap!==flapT||C.moving,pulling=pull.some((x,i)=>abs(x-(i===hot?1:0))>.01);
    const gone=[hook.gone?.()??-1,-1];for(const f of air)if(f&&f.i!==gone[0])gone[1]=f.i;
    const same=[gone,st.icons,bri,vol,l.id,G.w,G.h,c.ro,c.F,spineN].join();stir=mv||pulling||pow!==powT||press.some((x,i)=>abs(x-S.pressed[i])>.01)||same!==sameWas?0:stir+1;sameWas=same;
    if(st.disp!==dispSeen){dispSeen=st.disp;dispN=10}
    const all=RIGMS*G.z*G.w*G.h/1e6,part=n===1&&!calm&&all>9;
    /* on a GPU that can't draw the whole set in one refresh: smaller while it moves; once it stands, only the tube is drawn anew, plus a
       band of the rest in turn. What stood there is already sharp and stays. */
    if(part||G.aw!==G.w)G.small(part&&G.z>2&&stir<2&&(mv||pow!==powT)?clamp(sqrt(18/all),.5,1):1);
    const s=G.s,h=G.ah;
    const d3=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],pj=q=>{const e=[q[0]-c.ro[0],q[1]-c.ro[1],q[2]-c.ro[2]],z=d3(e,c.fw);return [(c.cx+d3(e,c.rt)/z*c.F)*s,h-(c.cy-d3(e,c.up)/z*c.F)*s,z]};
    const box=(x,y,w,H,m)=>{const q=[[x-w,y-H],[x+w,y-H],[x-w,y+H],[x+w,y+H]].map(p=>pj([p[0],p[1],0])),X=q.map(p=>p[0]),Y=q.map(p=>p[1]);return [min(...X)-m,min(...Y)-m,max(...X)+m,max(...Y)+m]};
    const a=pj([l.scr[0]-l.scr[2],l.scr[1]-l.scr[3],0]),tube=box(...l.scr,0);let rects=null;
    if(part&&stir>14&&G.n>14&&G.aw===G.w){const b=band=(band+1)%BANDS,whole=r=>[max(0,floor(r[0])),max(0,floor(r[1])),min(G.w,ceil(r[2])),min(G.h,ceil(r[3]))];
      rects=[box(...l.scr,4),[0,h*b/BANDS,G.w,h*(b+1)/BANDS]];if(dispN>0){dispN--;rects.push(box(...l.disp,8*s))}rects=rects.map(whole).filter(r=>r[2]>r[0]&&r[3]>r[1])}
    for(let i=0;i<n;i++){const j=G.jit();
      const U={uJ:[j[0],j[1]],uRo:c.ro,uFw:c.fw,uRt:c.rt,uUp:c.up,uCam:[c.cx*s,h-c.cy*s,c.F*s,0],uPx:c.F*s/a[2],uT:last/1000,uTv:l.tv,uSc:l.scr,uVc:l.vcr,uSl:l.slot,uDp:l.disp,uK:[l.bri[0],l.bri[1],l.vol[0],l.vol[1]],uKr:l.bri[2],uEdge:150*s,
        uB0:l.b0,uB1:[l.bp,...press],uKit:[l.pitch,l.half,0,0],uRow:l.row,uPull:{a:pull,n:1},uGone:gone,uFlap:flap,uPow:pow,uVol:vol,uBri:bri,uLed:pow>.5?1:0,...fl,tP:P,tG:A2,tH:B2,tI,tD,tS};
      if(rects){for(const r of rects){G.clip(r);K.draw(pSet,G.cur,U)}G.clip()}else K.draw(pSet,G.cur,U);
      G.end(mv?.4:pulling||rects&&dispN>0?.3:.12,{uBox:tube,uKb:n>1?0:.55},rects)}}
  const to=(x,t,v)=>abs(t-x)<=v?t:x+(t>x?v:-v);
  function step(dt){
    if(calm){pow=powT;flap=0;for(let i=0;i<16;i++)pull[i]=0;return}
    pow+=(powT-pow)*(1-exp(-dt*(powT?5.5:14)));if(abs(powT-pow)<.003)pow=powT;
    air.forEach((f,n)=>{if(!f)return;if(f.wait>0){f.wait-=dt;return}f.v=(f.v||0)+dt/(f.back?.86:1.02);const x=clamp(f.v,0,1),e=x<.5?2*x*x:1-2*(1-x)*(1-x),k=x*.45+e*.55;f.u=f.back?1-k:k;if(x>=1){air[n]=null;f.done?.()}});
    flapT=air.some(f=>f&&(f.back?f.u>.80:f.u>.66))?1:0;flap=to(flap,flapT,dt*(flapT?9:6));
    for(let i=0;i<16;i++){const t=i===hot?1:0;pull[i]+=(t-pull[i])*(1-exp(-dt*13));if(abs(t-pull[i])<.004)pull[i]=t}
    press=press.map((x,i)=>x+(S.pressed[i]-x)*(1-exp(-dt*34)))}
  let spineN=0,knobs=0;const line=[];let lineT=0;
  const S={cv,pressed:[0,0,0],gpu,has,queue(a){line.push(...a)},setup(f){FN=f;osdWas=inkWas=dispWas=null},calm:x=>calm=x,
    ready:w=>!!(pSet.ok(w)&pSig.ok(w)&pSoft.ok(w)&pCopy.ok(w)&G.ready(w))&&!!FN&&!!tS,bad:()=>pSet.bad||pSig.bad||G.lost(),
    /* the room's eye, in the corner's own measure; w and h are the canvas on the page */
    see(w,h,lay,cam){if(!L||L.id!==lay.id)L=lay;C=cam;G.size(w,h)},
    spines(c){spineN++;tS={t:K.paint(tS&&tS.t,c,true)};const x=gl.getExtension('EXT_texture_filter_anisotropic');if(x){gl.bindTexture(gl.TEXTURE_2D,tS.t);gl.texParameterf(gl.TEXTURE_2D,x.TEXTURE_MAX_ANISOTROPY_EXT,4)}},
    start(){if(open)return;open=true;last=performance.now();pow=hook.state().mode==='stop'&&!calm?0:1;powT=1;G.n=0;G.w=0;S.calmN=0},
    frame(now){if(!open||!L||!C)return false;if(!S.ready())return false;
      /* and on such a GPU, once nothing on the set moves, only as many frames as the tape has pictures: the room beside it can use the time */
      if(G.z>2.5&&stir>16&&!air[0]&&!air[1]&&pow===powT&&!C.moving&&pull.every((x,i)=>x===(i===hot?1:0))&&press.every((x,i)=>abs(x-S.pressed[i])<.01)&&bri+vol===knobs&&now-last<(hook.state().mode==='stop'?80:30))return true;
      knobs=bri+vol;const dt=min(.05,max(.001,(now-last)/1000));last=now;
      const st=hook.state();if(calm){const k=[st.mode,st.key,st.disp,G.w,bri,vol,C.ro,st.icons].join();if(k!==S.calmKey){S.calmKey=k;S.calmN=0}if(S.calmN++>40)return true}
      G.pace(now,hook.busy?.());step(dt);
      /* the other tapes are got ready one at a time while nothing else is going on, so whichever is picked next starts at once */
      if(line.length&&K.par&&now>lineT&&hook.quiet?.()&&(st.mode==='stop'||st.mode==='play'&&has(st.key))&&![...shots.values()].some(p=>!p.bad&&!p.ok())){lineT=now+(G.z>3?1500:400);const k=line.shift();if(!shots.has(k)){const src=hook.source?.(k);if(src)shots.set(k,K.prog(src));else line.push(k)}}
      if(picture(now,calm))soften();body(1);hook.frame?.(S);return true},
    stop(){open=false;air[0]=air[1]=null;flap=flapT=0},isOpen:()=>open,power:x=>powT=x,lv:()=>lv,scale:()=>G.scale,
    /* the same picture for the set in the room, small */
    small(now,wait){if(open||!S.ready(wait))return null;picture(now,wait);if(cv.width!==400||cv.height!==300){cv.width=400;cv.height=300;G.w=0}K.draw(pCopy,null,{tS:P});return cv},
    /* and once by hand, when the room is about to take over from the close-up */
    grab(done){const w=P.w,h=P.h,n=w*h*4,pb=gl.createBuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,P.f);gl.bindBuffer(gl.PIXEL_PACK_BUFFER,pb);gl.bufferData(gl.PIXEL_PACK_BUFFER,n,gl.STREAM_READ);
      gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,0);gl.bindBuffer(gl.PIXEL_PACK_BUFFER,null);const sy=gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0);gl.flush();let t=0;
      const look=()=>{if(gl.isContextLost()||++t>40)return;const r=gl.clientWaitSync(sy,0,0);if(r===gl.TIMEOUT_EXPIRED){requestAnimationFrame(look);return}
        const b=new Uint8Array(n),o=new Uint8Array(n);gl.bindBuffer(gl.PIXEL_PACK_BUFFER,pb);gl.getBufferSubData(gl.PIXEL_PACK_BUFFER,0,b);gl.bindBuffer(gl.PIXEL_PACK_BUFFER,null);gl.deleteBuffer(pb);gl.deleteSync(sy);
        for(let y=0;y<h;y++)o.set(b.subarray(y*w*4,y*w*4+w*4),(h-1-y)*w*4);done({w,h,d:o})};requestAnimationFrame(look)},
    still(n=20){last=performance.now();pow=1;keyWas=hook.state().key;fresh=1;err=0;picture(last,true);soften();G.n=0;body(n)},
    warm(k){const p=shot(k);return p?p.ok():false},art(k){shot(k);return art(k)},shotBad:k=>!!shots.get(k)?.bad,
    vol:x=>vol=x,bri:x=>x===undefined?bri:bri=x,hover:i=>hot=i,
    take(i,done){if(calm||!open||!S.ready()){done?.();return 0}const o=air.some(Boolean),f=fly(i,false,done);if(o)f.wait=.22;return o?1240:1020},
    give(i){if(calm||!open||!S.ready())return;fly(i,true)},flying:()=>air.filter(Boolean).map(f=>f.i),
    pose(u,i){air[0]=null;const f=fly(i,false);f.u=u;f.wait=1e9;flap=u>.7?1:0}};
  G.onlost=()=>hook.lost?.();return S}

return {kit,stage,stereo,telly,LIB,ENV,HAL,clamp,ss,SIGNAL,SOFT,COPY,SET,SHOW}})();
