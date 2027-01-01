/* The stereo and the television. Both stand in the room and are drawn with it (room/room.js). index.html owns what is playing; this file
   owns how they move when a hand touches them, and what a tape does to a picture. */
const AV=(()=>{
'use strict';
const {PI,sin,cos,abs,min,max,hypot,acos,atan2,exp,floor,sqrt}=Math;
const clamp=(x,a,b)=>min(b,max(a,x)),ss=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x)};

/* ---------- small passes in the room's own graphics context ---------- */
const VS=`#version 300 es
out vec2 v;void main(){vec2 p=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2));v=p;gl_Position=vec4(p*2.-1.,0.,1.);}`;
function kit(gl){
  const par=gl.getExtension('KHR_parallel_shader_compile'),hdr=!!(gl.getExtension('EXT_color_buffer_float')||gl.getExtension('EXT_color_buffer_half_float'));
  const vao=gl.createVertexArray(),T2=gl.TEXTURE_2D;
  /* compiled in the background where the browser can: ok() turns true when the program may be used without a stall */
  function prog(fs){
    const P={p:gl.createProgram(),u:{},st:0,bad:false};
    const sh=(k,src)=>{const s=gl.createShader(k);gl.shaderSource(s,src);gl.compileShader(s);gl.attachShader(P.p,s);return s};
    sh(gl.VERTEX_SHADER,VS);const b=sh(gl.FRAGMENT_SHADER,fs);gl.linkProgram(P.p);
    P.ok=wait=>{
      if(P.st)return !P.bad;
      if(par&&!wait&&!gl.getProgramParameter(P.p,par.COMPLETION_STATUS_KHR))return false;
      P.st=1;P.bad=!gl.getProgramParameter(P.p,gl.LINK_STATUS);
      if(P.bad){if(!gl.isContextLost())console.error('av',gl.getShaderInfoLog(b)||gl.getProgramInfoLog(P.p));return false}
      for(let i=0,n=gl.getProgramParameter(P.p,gl.ACTIVE_UNIFORMS);i<n;i++){const k=gl.getActiveUniform(P.p,i).name.replace('[0]','');P.u[k]=gl.getUniformLocation(P.p,k)}
      return true};
    return P}
  const on=t=>{gl.activeTexture(gl.TEXTURE0);gl.bindTexture(T2,t);return t},
    par2=(lo,hi)=>{for(const [k,v] of [[gl.TEXTURE_MIN_FILTER,lo],[gl.TEXTURE_MAG_FILTER,hi],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(T2,k,v)};
  /* levels: how many ever smaller copies it keeps of itself */
  function target(w,h,half,levels=1){const t=on(gl.createTexture());gl.texStorage2D(T2,levels,half&&hdr?gl.RGBA16F:gl.RGBA8,w,h);par2(levels>1?gl.LINEAR_MIPMAP_LINEAR:gl.LINEAR,gl.LINEAR);
    const f=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,f);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,T2,t,0);gl.bindFramebuffer(gl.FRAMEBUFFER,null);return {t,f,w,h,levels}}
  const smaller=T=>{on(T.t);gl.generateMipmap(T2)};
  /* a picture drawn with the 2D canvas */
  function paint(old,canvas,mip){
    const t=on(old||gl.createTexture());gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);
    gl.texImage2D(T2,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,canvas);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);
    if(mip)gl.generateMipmap(T2);par2(mip?gl.LINEAR_MIPMAP_LINEAR:gl.LINEAR,gl.LINEAR);return t}
  /* run a program into a target: numbers and arrays are floats, {t} is a texture; mix: how much of the new picture to lay over the old */
  function draw(P,to,uni,mix=0){
    gl.bindFramebuffer(gl.FRAMEBUFFER,to.f);gl.viewport(0,0,to.w,to.h);
    for(const k of [gl.DEPTH_TEST,gl.CULL_FACE,gl.SCISSOR_TEST,gl.BLEND])gl.disable(k);
    if(mix){gl.enable(gl.BLEND);gl.blendEquation(gl.FUNC_ADD);gl.blendColor(0,0,0,mix);gl.blendFunc(gl.CONSTANT_ALPHA,gl.ONE_MINUS_CONSTANT_ALPHA)}
    gl.useProgram(P.p);let n=0;
    for(const k in uni){const l=P.u[k],x=uni[k];if(!l)continue;
      if(typeof x==='number')gl.uniform1f(l,x);
      else if(!x)continue;
      else if(x.t!==undefined){gl.activeTexture(gl.TEXTURE0+n);gl.bindSampler(n,null);gl.bindTexture(T2,x.t);gl.uniform1i(l,n++)}
      else gl['uniform'+x.length+'fv'](l,x)}
    gl.bindVertexArray(vao);gl.drawArrays(gl.TRIANGLES,0,3);gl.bindVertexArray(null);gl.disable(gl.BLEND);gl.activeTexture(gl.TEXTURE0);gl.bindFramebuffer(gl.FRAMEBUFFER,null)}
  return {gl,prog,target,smaller,paint,draw,on,par2}}
/* one sheet for everything in the room the page letters itself: the paper on the record, the recorder's clock, the broad sides of two cassettes */
const SHEET={w:2048,h:1344,label:[0,0],clock:[784,0],face:[[0,784],[1024,784]]};
function sheet(gl){
  const T2=gl.TEXTURE_2D,t=gl.createTexture();let stale=true;gl.activeTexture(gl.TEXTURE0);gl.bindTexture(T2,t);gl.texStorage2D(T2,9,gl.SRGB8_ALPHA8,SHEET.w,SHEET.h);
  for(const [k,v] of [[gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(T2,k,v);
  const x=gl.getExtension('EXT_texture_filter_anisotropic');if(x)gl.texParameterf(T2,x.TEXTURE_MAX_ANISOTROPY_EXT,8);
  return {t,put(canvas,[a,b]){gl.activeTexture(gl.TEXTURE0);gl.bindTexture(T2,t);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);gl.texSubImage2D(T2,0,a,b,gl.RGBA,gl.UNSIGNED_BYTE,canvas);stale=true},
    fresh(){if(!stale)return false;stale=false;gl.activeTexture(gl.TEXTURE0);gl.bindTexture(T2,t);gl.generateMipmap(T2);return true}}}

/* ---------- what the pictures on the tapes are made of ---------- */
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
const HAL=[[0,0]];for(let i=1;i<17;i++){const h=(n,b)=>{let f=1,r=0;while(n){f/=b;r+=f*(n%b);n=n/b|0}return r};HAL[i]=[h(i,2)-.5,h(i,3)-.5]}


/* ================= the stereo ================= */
/* Lengths are tenths of a metre from the middle of the deck, x to the right and z toward whoever stands at it; the record is centred on
   DC, the arm hangs from AP. inRoom and onDeck go to the room's own measure and back. */
const AP=[1.75,-1.1],DC=[-.5,0],AL=2.62,AD=hypot(AP[0]-DC[0],AP[1]-DC[1]),BASE=atan2(DC[1]-AP[1],DC[0]-AP[0]);
const phiAt=r=>acos((AD*AD+AL*AL-r*r)/(2*AD*AL)),RIM=phiAt(1.44),RUN=phiAt(.64),REST=.80,TOP=.21;
const SPOT=[2.78,1.05,1.863],inRoom=(x,y,z)=>[SPOT[0]-z*.1,SPOT[1]+(y-TOP)*.1,SPOT[2]-(x-DC[0])*.1],onDeck=p=>[(SPOT[2]-p[2])*10+DC[0],(SPOT[0]-p[0])*10];
function deck(hook){
  let last=0,disc=0,spin=0,vol=.8,cue=0,cueT=0,lit=0,F=null,seen=false,stir=true,calm=false,hot=0,hotT=0,meters=null;
  /* D.u: 1 with the record lying on the platter, 0 with it carried away */
  const A={phi:REST,v:0,lift:0,lv:0,held:false,off:0,down:false,want:REST},D={u:0,next:null},vu=[0,0],vv=[0,0];
  /* the point under the finger, on the plane the arm swings in */
  function under(x,y,Y=.36){const {o,d}=hook.ray(x,y),h=SPOT[1]+(Y-TOP)*.1,t=(h-o[1])/d[1];return onDeck([o[0]+d[0]*t,h,o[2]+d[2]*t])}
  const angle=(x,y)=>{const [X,Z]=under(x,y);let a=BASE-atan2(Z-AP[1],X-AP[0]);while(a<-PI)a+=2*PI;while(a>PI)a-=2*PI;return a};
  const head=()=>{const a=BASE-A.phi;return hook.at(inRoom(AP[0]+2.5*cos(a),.36+.12*A.lift,AP[1]+2.5*sin(a)))};
  const paper=document.createElement('canvas');paper.width=paper.height=768;
  function label(r){const {d:fd,s:fs,m:fm}=F,g=paper.getContext('2d'),R=384;
    g.fillStyle=r.c;g.fillRect(0,0,768,768);g.fillStyle='rgba(255,240,206,.34)';g.fillRect(0,0,768,292);
    g.strokeStyle='rgba(20,15,18,.55)';g.lineWidth=3;for(const q of [366,356]){g.beginPath();g.arc(R,R,q,0,7);g.stroke()}
    g.fillStyle='#1b1518';g.textAlign='center';g.textBaseline='middle';
    const fit=(t,f,s,y,w)=>{const [q,n]=f;g.font=q+s+'px '+n;const k=g.measureText(t).width;if(k>w){s=s*w/k;g.font=q+s+'px '+n}g.fillText(t,R,y)};
    fit(r.top,/[一-鿿]/.test(r.top)?['900 ',fs]:['',fd],104,198,540);fit(r.sub||'',['600 ',fs],42,566,470);
    g.font='700 25px '+fm;g.textAlign='left';g.fillText('SIDE A',96,384);g.textAlign='right';g.fillText('33⅓ RPM',672,384);g.textAlign='center';g.font='700 21px '+fm;g.fillText(r.code||'',R,636);
    g.font='46px '+fd;g.fillText('KINO',R,96);hook.paint(paper)}
  /* where everything is when nobody has been watching */
  function settle(){const st=hook.state();if(D.next&&F){label(D.next);D.next=null}D.u=st.rec?1:0;
    A.phi=st.mode==='rest'||!st.rec?REST:RIM-(RIM-RUN)*st.at;A.lift=st.mode==='hold'?1:0;A.v=A.lv=0;A.down=st.mode==='play'&&!!st.rec;spin=st.turn?1:0;lit=1}
  /* true while anything is moving */
  function step(dt){
    /* the arm goes up, across, and down again; it never drags over the record. A new record waits until the arm is out of its way */
    const st=hook.state(),clear=A.phi>REST-.12&&!A.held,off=!!D.next||!st.rec;
    if(calm){if(D.next&&F){label(D.next);D.next=null}D.u=st.rec?1:0}
    else if(off){if(D.u>0&&clear)D.u=max(0,D.u-dt/.55);if(D.u===0&&D.next&&F){label(D.next);D.next=null}}
    else if(D.u<1&&clear)D.u=min(1,D.u+dt/.68);
    const want=A.held?A.want:D.u<1||off?REST:st.mode==='play'?RIM-(RIM-RUN)*st.at:st.mode==='hold'?A.phi:REST;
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
    if(!calm)disc=(disc+dt*3.4907*spin)%(2*PI);
    lit+=(1-lit)*(1-exp(-dt*3));cue+=(cueT-cue)*(1-exp(-dt*30));hot+=(hotT-hot)*(hot&&hotT?1-exp(-dt*24):1);
    /* the needles have weight */
    let L=0,R=0;if(meters&&st.key&&st.mode==='play'&&A.down){const m=meters[st.key],i=calm?450:st.sec*15,g=st.level;if(m){const f=(s,x)=>{const k=x|0,a=code(s,k),b=code(s,k+1);return (a+(b-a)*(x-k))/63};L=f(m[0],i)*g;R=f(m[1],i)*g}}
    [L,R].forEach((x,i)=>{vv[i]+=((x-vu[i])*190-vv[i]*21)*dt;vu[i]=clamp(vu[i]+vv[i]*dt,-.015,1.04)});
    /* what a hand or a change of record does wants every frame there is; a record going round, less */
    S.busy=A.held||far||abs(lt-A.lift)>.004||D.u>0&&D.u<1||!!D.next||abs(cueT-cue)>.01||hot!==hotT;
    return S.busy||spin>0&&!calm||abs(vv[0])+abs(vv[1])>.01||lit<.995}
  const code=(s,i)=>{const c=s.charCodeAt(((i%s.length)+s.length)%s.length);return c>96?c-71:c>64?c-65:c>47&&c<58?c+4:c===45?62:63};
  const S={busy:false,ready:()=>!!F,bad:()=>false,
    setup(f){F=f},calm:x=>calm=x,label(x,now){stir=true;if(F&&(now||!seen)){D.next=null;label(x)}else D.next=x},meters:m=>meters=m,
    /* once a frame: everything moves on, and the room is told where it all is. True while something moves */
    frame(now,s){const dt=clamp((now-last)/1000,.001,.05);if(!seen||now-last>1500){seen=true;settle()}last=now;const mv=step(dt)||stir;stir=false;S.show(s);return mv},
    show(s){
      /* lifted straight up first, clear of the arm, then toward whoever is standing there and out of the picture */
      const w=1-D.u,e=ss(.16,1,w);s.arm.phi=A.phi;s.arm.pitch=A.lift*.052+(A.down?.0016*sin(disc)+.0008*sin(disc*2.+1.):0);
      s.disc.a=D.u>0?1:0;s.disc.x=-.66*e;s.disc.y=.105*ss(0,.34,w)+.05*e;s.disc.z=-.30*e;s.disc.turn=disc;
      s.vu[0]=vu[0];s.vu[1]=vu[1];s.vuLit=lit;s.vol=vol;s.start=cue;s.hot[0]=hot*.1;s.hot[1]=hot?1:0},
    /* for a picture of the page: everything already where it is going */
    still(o={}){const st=hook.state();seen=true;last=performance.now();settle();if(o.phi!==undefined)A.phi=o.phi;if(o.lift!==undefined)A.lift=o.lift;spin=st.turn?1:0;if(o.vu){vu[0]=o.vu[0];vu[1]=o.vu[1]}if(o.disc!==undefined)disc=o.disc},
    grab(x,y){A.held=true;A.off=A.phi-angle(x,y);A.want=A.phi},
    drag(x,y){A.want=clamp(angle(x,y)+A.off,RUN-.04,REST+.015)},
    /* where it was let go: how far into the record, or null for off the edge */
    drop(){A.held=false;const k=(RIM-A.want)/(RIM-RUN);return A.want>RIM+.035?null:clamp(k,0,.995)},
    /* a touch on the record itself: how far in it is, 'label' for the paper, null beyond the edge */
    at(x,y){const [X,Z]=under(x,y,TOP),R=hypot(X-DC[0],Z-DC[1]);return R<.52?'label':R>1.47?null:clamp((RIM-phiAt(clamp(R,.64,1.44)))/(RIM-RUN),0,.995)},
    hot(k){hotT=k===null||typeof k!=='number'?0:clamp(k,0,1);if(hotT||k===0){const p=RIM-(RIM-RUN)*hotT;hotT=sqrt(AD*AD+AL*AL-2*AD*AL*cos(p))}},
    held:()=>A.held,fraction:()=>A.want>RIM+.035?null:clamp((RIM-A.want)/(RIM-RUN),0,.995),head,arm:()=>({phi:A.phi,lift:A.lift,down:A.down}),
    /* where the things a hand can reach are on the screen: the button, the knob, the record */
    spots(){const a=hook.at([2.637,1.032,2.012]),b=hook.at([2.592,.9465,1.6495]),c=hook.at(SPOT),e=hook.at([SPOT[0],SPOT[1],SPOT[2]-.1]),u=hypot(e[0]-c[0],e[1]-c[1]);return {cue:a,vol:b,disc:c,unit:u,volR:u*.26}},
    vol(x){if(x!==undefined){vol=clamp(x,0,1);stir=true}return vol},cue:x=>{cueT=x}};
  return S}

/* ================= the television ================= */
/* What the tape does to a picture: colour is carried separately and arrives smeared and a little late, edges ring,
   every line starts a hair off, the heads switch at the bottom of the frame, oxide drops out. */
const SIGNAL=LIB+`
uniform sampler2D tS,tO;uniform float uT,uMode,uErr,uRun,uSeed,uW;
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
  float hs=S(.016,.002,u.y);
  float j=(h2(vec2(ln,f))-.5)*(.0007+.010*uErr+.03*bar)+(n2(vec2(u.y*7.,uT*2.7))-.5)*.0020+(n2(vec2(u.y*24.,f))-.5)*bar*.10;
  u.x+=j+hs*(.035+.03*n2(vec2(f*.31,1.)))*(1.+n2(vec2(ln*.7,f)));u.y+=(n2(vec2(uT*3.1,4.))-.5)*.0016;
  if(uRun==0.)u.y+=(mod(f,2.)-.5)*.0022;
  float e=1./uW;
  float y0=dot(src(u),YIQ*vec3(1.,0.,0.));vec3 K=vec3(.299,.587,.114);
  float l0=dot(src(u),K),l1=dot(src(u-vec2(e*1.3,0.)),K),l2=dot(src(u+vec2(e*1.3,0.)),K),l3=dot(src(u-vec2(e*3.4,0.)),K),l4=dot(src(u-vec2(e*6.,0.)),K);
  float Y=l0*.70+(l1+l2)*.15;Y+=(Y-(l1+l2+l3)*.3333)*.42+(l3-l4)*.05;
  vec3 q=vec3(0.);float w=0.;for(int i=-4;i<5;i++){float x=float(i),k=exp(-x*x*.10);q+=src(u+vec2(x*3.1*e-.0085,.0042))*k;w+=k;}q/=w;
  float cy=dot(q,K);vec3 ch=(q-cy)*1.14;
  /* noise rides on both, coarser and streakier in the colour */
  float dark=1.-.55*l0;
  Y+=(h3(vec3(floor(v.x*300.),ln,f))-.5)*.036*dark+(n2(vec2(v.x*46.,ln*1.7+f*13.))-.5)*.030*dark;
  float cn=n2(vec2(v.x*15.,ln*.33+f*7.))-.5,cm=n2(vec2(v.x*12.+40.,ln*.33+f*5.))-.5;ch+=(vec3(1.,-.35,-.4)*cn+vec3(-.3,-.2,1.)*cm)*(.030+.13*uErr);
  c=Y+ch;
  if(bar>0.){float s=h3(vec3(floor(v.x*140.),ln,f));c=mix(c,vec3(s*s),bar*(.35+.6*step(.45,h2(vec2(ln,f)))));}
  c=mix(c,vec3(h3(vec3(floor(v.x*90.),ln,f)))*.8,hs*.55);
  /* dropouts: a line loses a few millimetres of its picture */
  float dl=h2(vec2(floor(v.y*240.),f*1.31)),dx=h2(vec2(ln*3.1,f));if(dl>.9972-.02*uErr){float x=v.x-dx;c=mix(c,vec3(.92,.95,1.),step(0.,x)*S(.05+.10*h1(ln+f),0.,x)*.85);}
  c=c*.975+vec3(.008,.009,.013);
 }
 /* what the machine writes over the picture */
 vec2 k=vec2(v.x+(h2(vec2(ln,f))-.5)*.0012,v.y);float O=texture(tO,k).a,Os=texture(tO,k+vec2(-.0045,.006)).a;
 c=mix(c,vec3(.02),Os*.55);c=mix(c,vec3(.93,.96,1.)*.96,O);c.r=max(c.r,texture(tO,k-vec2(.004,0.)).a*.55);
 o=vec4(clamp(c,0.,1.),1.);}`;
const COPY=`#version 300 es
precision highp float;uniform sampler2D tS;in vec2 v;out vec4 o;void main(){o=vec4(texture(tS,v).rgb,1.);}`;
/* The tape corner in the room: what is on the tube, the flap, the keys, the knobs, a tape on its way. The measurements are the page's own (SET_LAY
   in index.html), in tenths of a metre from the top front edge of the cabinet. */
function tube(gl,hook){
  const K=kit(gl),pSig=K.prog(SIGNAL),pCopy=K.prog(COPY);
  let N=K.target(480,360,true),F=K.target(480,360,true);const P=K.target(640,480,false,9);
  const shots=new Map(),arts=new Map();let tO=null,osdWas=null,dispWas=null,L=null,open=false,last=0,lastP=0,frame=0,fresh=0,keyWas='',calm=false,FN=null,shown=false;
  let pow=0,powT=0,flap=0,flapT=0,vol=.8,bri=1,press=[0,0,0,0,0],err=0,hot=-1;const pull=new Float32Array(16);
  const oc=document.createElement('canvas');oc.width=640;oc.height=480;const og=oc.getContext('2d'),dc=document.createElement('canvas');dc.width=512;dc.height=200;const dg=dc.getContext('2d');
  /* a shot is compiled the first time its tape is touched */
  function shot(k){if(!shots.has(k)&&hook.source){const s=hook.source(k);if(!s)return null;shots.set(k,K.prog(s));art(k)}return shots.get(k)||null}
  /* ---- the films. Each tape has a short one that loops; it is fetched when the tape is first touched, and the machine plays it like any
     other tape: it stops on a picture, runs past at speed, and every picture goes through the same tape noise. Phones keep few
     films open at once, so only the last three stay. If one can't be had, the drawn shot of tapes.js stands in. ---- */
  const films=new Map(),VF='requestVideoFrameCallback'in HTMLVideoElement.prototype;
  function film(k){
    if(films.has(k))return films.get(k);const src=k&&hook.film?.(k);if(!src)return null;
    const e=document.createElement('video'),f={v:e,t:null,n:0,seen:-1,ok:false,bad:false,own:false,sk:0};films.set(k,f);
    e.muted=e.defaultMuted=e.loop=e.playsInline=true;e.setAttribute('playsinline','');e.preload='auto';
    e.addEventListener('loadeddata',()=>{f.ok=true;f.n++});e.addEventListener('seeked',()=>f.n++);e.addEventListener('error',()=>{f.bad=true});
    if(VF){const next=()=>{f.n++;e.requestVideoFrameCallback(next)};e.requestVideoFrameCallback(next)}
    e.src=src;e.load();
    if(films.size>3)for(const [q,g] of films)if(q!==k&&q!==hook.state().key){g.v.pause();g.v.removeAttribute('src');g.v.load();if(g.t)gl.deleteTexture(g.t);films.delete(q);break}
    return f}
  const drift=(e,at)=>{const d=e.duration||1;return ((e.currentTime-at+d/2)%d+d)%d-d/2};
  /* keep it where the tape is */
  function roll(f,st,now){const e=f.v,at=st.t%(e.duration||1);
    if(st.run===1&&!f.own){if(e.paused){if(abs(drift(e,at))>.25)e.currentTime=at;e.play().catch(x=>{if(x.name!=='AbortError')f.own=true})}else if(!e.seeking&&abs(drift(e,at))>.7)e.currentTime=at}
    else{if(!e.paused)e.pause();   /* on pause it stands; at speed, or where the browser won't run it, it is turned by hand */
      if(!e.seeking&&now-f.sk>(st.run===1?40:85)&&abs(drift(e,at))>.02){f.sk=now;e.currentTime=at}}}
  function reel(f){const e=f.v;if(!VF&&!e.paused)f.n++;if(f.n===f.seen&&f.t)return;f.seen=f.n;
    const old=f.t;f.t=K.on(old||gl.createTexture());gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,e);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);
    if(!old)K.par2(gl.LINEAR,gl.LINEAR)}
  /* some shots need lettering drawn first */
  const has=k=>{const f=film(k);if(f&&!f.bad)return f.ok;const p=shot(k),a=arts.get(k);return !p||p.bad||p.ok()&&(!a||!!a.t)};
  function art(k){const f=hook.art?.(k);if(!f)return Promise.resolve();let a=arts.get(k);if(!a){a={t:null};arts.set(k,a);const c=document.createElement('canvas');c.width=1024;c.height=768;a.p=Promise.resolve(f(c.getContext('2d'))).then(()=>{a.t=K.paint(null,c,true)})}return a.p}
  /* a slow GPU gets fewer pictures a second, never fewer lines than a real tape had */
  let gap=31;const gpu=z=>gap=clamp(z*8,31,70);
  function osd(st){
    const k=st.osd.join('|')+(st.big||'');if(k===osdWas&&tO)return;osdWas=k;og.clearRect(0,0,640,480);og.fillStyle='#fff';og.textBaseline='top';
    og.font='52px VT323, monospace';og.save();og.scale(1.12,1);og.textAlign='left';og.fillText(st.osd[0],44,34);og.textAlign='right';og.fillText(st.osd[1]||'',528,34);
    if(st.osd[2]){og.textAlign='left';og.fillText(st.osd[2],44,392)}og.restore();
    if(st.big){og.textAlign='center';og.font=/[^\x20-\x7e]/.test(st.big)?`900 58px ${FN.s}`:'72px VT323, monospace';og.fillText(st.big,320,208)}
    tO={t:K.paint(tO&&tO.t,oc)}}
  /* the recorder's own display: four digits of seven bars each, and the few words such bars can spell */
  const BAR={a:[8,0,44,9],g:[8,56,44,9],d:[8,112,44,9],f:[0,8,9,46],b:[51,8,9,46],e:[0,66,9,46],c:[51,66,9,46]},
    LIT={0:'abcdef',1:'bc',2:'abged',3:'abgcd',4:'fgbc',5:'afgcd',6:'afgedc',7:'abc',8:'abcdefg',9:'abcdfg',L:'def',O:'abcdef',A:'abcefg',D:'bcdeg','-':'g',' ':''};
  function display(st){const s=st.disp;if(s===dispWas)return;dispWas=s;const g=dg;g.globalAlpha=1;g.fillStyle='#000';g.fillRect(0,0,512,200);g.fillStyle='#fff';
    const colon=s.includes(':'),d=[...s.replace(':','').padStart(4)].slice(-4);
    d.forEach((c,i)=>{const X=[70,158,288,376][i]+(colon?0:i<2?14:-14);for(const k in BAR){g.globalAlpha=(LIT[c]||'').includes(k)?1:.05;const b=BAR[k];g.beginPath();g.roundRect(X+b[0],40+b[1],b[2],b[3],4);g.fill()}});
    if(colon){g.globalAlpha=1;g.fillRect(247,74,11,11);g.fillRect(247,120,11,11)}hook.paint(dc,'clock')}
  /* tape -> picture. 30 pictures a second, whatever the page does */
  function picture(now,force){
    if(!force&&now-lastP<gap)return false;const dt=min(.1,(now-lastP)/1000);lastP=now;frame++;const st=hook.state();osd(st);
    let mode=st.mode==='play'?2:st.mode==='snow'&&has(st.key)?1:0,from=F;const fm=st.mode==='stop'?null:film(st.key);
    if(fm&&!fm.bad){if(!fm.ok||fm.v.readyState<2&&!fm.t)mode=0;else if(mode===2){if(st.key!==keyWas){keyWas=st.key;err=1}if(!force)roll(fm,st,now);if(fm.v.readyState>1)reel(fm);from={t:fm.t}}}
    else if(mode===2){const p=shot(st.key);
      const ar=arts.get(st.key);if(!p||!p.ok(force)||ar&&!ar.t)mode=0;   /* still being got ready: the machine sends blue, as it does until it has found the picture */
      else{if(st.key!==keyWas){keyWas=st.key;fresh=1;err=1}
        const n=force?16:1;for(let i=0;i<n;i++){const j=HAL[1+(frame+i)%16];K.draw(p,N,{uT:st.t,uJ:j,uRes:[N.w,N.h],uF:frame,tA:ar||undefined});
          /* each picture keeps a third of the last: the smear of a slow shutter, and a clean edge */
          K.draw(pCopy,F,{tS:N},fresh?1:force?1/(i+1):.62);fresh=0}}}
    for(const [k,g] of films)if(!g.v.paused&&(k!==st.key||mode!==2))g.v.pause();
    err+=((st.run!==1&&st.run!==0?.55:0)-err)*(1-exp(-dt*(err>.3?1.9:3.5)));if(err<.004)err=0;
    K.draw(pSig,P,{tS:from,tO,uW:from===F?F.w:640,uT:calm?3:st.clock,uMode:mode,uErr:calm?0:max(err,st.run===1?.0:.18),uRun:st.run,uSeed:frame%997});
    K.smaller(P);shown=true;return true}

  /* ---- a tape in the air: off the shelf, a quarter turn, a look at its face, and in. Out is the same way back. ---- */
  const air=[null,null],faces=[0,1].map(()=>{const c=document.createElement('canvas');c.width=1024;c.height=552;return c});
  const home=i=>{const b=i>8,k=b?i-9:i;return [L.row[b?2:0]+(k+.5)*L.pitch,L.row[b?3:1],-.425]};
  function path(f){ /* where it is and how it is turned, 0 on the shelf to 1 in the machine */
    const h=home(f.i),s=L.slot,z=f.back?1.15:1.75,k=[[0,h[0],h[1],h[2],0,0],[.24,h[0],h[1]+.05,1.05,0,.04],[.60,h[0]*.32+s[0]*.68,(h[1]+s[1])/2+.15,z,1.05,.62],[.82,s[0],s[1]+.02,1.02,PI/2,.16],[1,s[0],s[1],-1.12,PI/2,0]];
    const u=clamp(f.u,0,1);let i=0;while(i<3&&u>k[i+1][0])i++;const a=k[i],b=k[i+1],A0=k[max(i-1,0)],B0=k[min(i+2,4)],w=b[0]-a[0],x=(u-a[0])/w;
    return a.slice(1).map((v,j)=>{const p1=b[j+1],m0=i?(p1-A0[j+1])/(b[0]-A0[0])*w:0,m1=i<3?(B0[j+1]-v)/(B0[0]-a[0])*w:(p1-v)*1.2,x2=x*x,x3=x2*x;return (2*x3-3*x2+1)*v+(x3-2*x2+x)*m0+(3*x2-2*x3)*p1+(x3-x2)*m1})}
  function fly(i,back,done){const n=air.findIndex(f=>!f),k=n<0?0:n;if(n<0)air[k].done?.();const c=faces[k];hook.face?.(c.getContext('2d'),i,c.width,c.height);hook.paint(c,'face',k);air[k]={i,back,u:back?1:0,done,wait:0};return air[k]}
  const to=(x,t,v)=>abs(t-x)<=v?t:x+(t>x?v:-v);
  /* true while something on the set moves: a tape, the flap, a key, a hand among the tapes */
  function step(dt){
    if(calm){pow=powT;flap=0;for(let i=0;i<16;i++)pull[i]=0;return false}
    pow+=(powT-pow)*(1-exp(-dt*(powT?5.5:14)));if(abs(powT-pow)<.003)pow=powT;
    air.forEach((f,n)=>{if(!f)return;if(f.wait>0){f.wait-=dt;return}f.v=(f.v||0)+dt/(f.back?.86:1.02);const x=clamp(f.v,0,1),e=x<.5?2*x*x:1-2*(1-x)*(1-x),k=x*.45+e*.55;f.u=f.back?1-k:k;if(x>=1){air[n]=null;f.done?.()}});
    flapT=air.some(f=>f&&(f.back?f.u>.80:f.u>.66))?1:0;const wasF=flap;flap=to(flap,flapT,dt*(flapT?9:6));let mv=pow!==powT||!!air[0]||!!air[1]||flap!==wasF;
    for(let i=0;i<16;i++){const t=i===hot?1:0;if(pull[i]!==t){mv=true;pull[i]+=(t-pull[i])*(1-exp(-dt*13));if(abs(t-pull[i])<.004)pull[i]=t}}
    press=press.map((x,i)=>{const t=S.pressed[i]||0;if(abs(x-t)<.01)return t;mv=true;return x+(t-x)*(1-exp(-dt*34))});return mv}
  /* what the room needs to know to draw it */
  function show(s){
    const st=hook.state(),gone=[hook.gone?.()??-1,-1];for(const f of air)if(f&&f.i!==gone[0])gone[1]=f.i;
    s.gone=gone;s.pull=pull;s.flap=flap;s.keys=press;s.knobs[0]=(bri-.3)/1.1;s.knobs[1]=vol;s.mute=!!st.icons;s.tv=shown?P.t:null;s.tvOn=pow;s.bri=bri;
    s.air=air.map(f=>{if(!f)return null;const [x,y,z,rz,rx]=path(f),c=cos(rz),q=sin(rz),C1=cos(rx),S1=sin(rx);
      return {p:[x,y,z],x:[c,q*C1,q*S1],y:[-q,c*C1,c*S1],z:[0,-S1,C1],half:L.half+(min(L.half,L.slot[3]-.03)-L.half)*ss(.3,.85,f.u),i:f.i}})}
  const S={pressed:[0,0,0,0,0],busy:false,gpu,has,setup(f){FN=f;osdWas=dispWas=null},calm:x=>calm=x,
    ready:w=>!!(pSig.ok(w)&pCopy.ok(w))&&!!FN,bad:()=>pSig.bad||pCopy.bad,
    lay(l){L=l},
    start(){open=true},stop(){open=false;air[0]=air[1]=null;flap=flapT=0},isOpen:()=>open,power:x=>powT=x,on:()=>pow>.01||powT>0,
    /* once a frame. True if the room should be drawn again for it */
    frame(now,s){if(!S.ready()||!L)return false;const dt=min(.05,max(.001,(now-last)/1000));last=now;S.busy=step(dt);
      const st=hook.state(),was=dispWas;display(st);const pic=(pow>.01||powT>0)&&picture(now);show(s);return S.busy||pic||was!==dispWas},
    /* nobody can see it: stop turning the reels */
    rest(){for(const f of films.values())if(!f.v.paused)f.v.pause()},
    /* for a picture of the page */
    still(s){last=performance.now();pow=powT;keyWas=hook.state().key;fresh=1;err=0;display(hook.state());picture(last,true);show(s)},
    warm(k){const f=film(k);if(f&&!f.bad)return f.ok;const p=shot(k);return p?p.ok():false},
    art(k){const f=film(k);if(!f){shot(k);return art(k)}const e=f.v;return new Promise(ok=>{const go=()=>{e.addEventListener('seeked',()=>ok(),{once:true});e.currentTime=max(.001,hook.state().t%e.duration)};f.ok?go():e.addEventListener('loadeddata',go,{once:true});e.addEventListener('error',()=>{shot(k);ok(art(k))},{once:true})})},shotBad:k=>!!shots.get(k)?.bad,
    vol:x=>vol=x,bri:x=>x===undefined?bri:bri=x,hover:i=>hot=i,
    take(i,done){if(calm||!open||!S.ready()){done?.();return 0}const o=air.some(Boolean),f=fly(i,false,done);if(o)f.wait=.22;return o?1240:1020},
    give(i){if(calm||!open||!S.ready())return;fly(i,true)},
    pose(u,i){air[0]=null;const f=fly(i,false);f.u=u;f.wait=1e9;flap=u>.7?1:0}};
  return S}

return {kit,sheet,SHEET,deck,tube,LIB,HAL,clamp,ss}})();
