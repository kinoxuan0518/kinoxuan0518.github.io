/* From the state of the game (a stiff trunk, four ends of limbs, what they hold) to a whole skeleton. Plain maths: no drawing in here.
   Everything is in metres, seen from behind: x right, y up, z out of the wall toward you. At rest the body stands facing the wall (-z). */
const V3=(x,y,z)=>[x,y,z],add=(a,b,k=1)=>[a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k],sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],
  cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],len=a=>Math.hypot(a[0],a[1],a[2]),unit=a=>{const l=len(a)||1;return [a[0]/l,a[1]/l,a[2]/l]},
  mixv=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t],sat=x=>x<0?0:x>1?1:x,clamp=(x,a,b)=>x<a?a:x>b?b:x,smooth=(a,b,x)=>{x=sat((x-a)/(b-a));return x*x*(3-2*x)};
/* turnings are quaternions [x,y,z,w] */
const qaa=(k,a)=>{const s=Math.sin(a/2);return [k[0]*s,k[1]*s,k[2]*s,Math.cos(a/2)]},qm=(a,b)=>[a[3]*b[0]+a[0]*b[3]+a[1]*b[2]-a[2]*b[1],a[3]*b[1]-a[0]*b[2]+a[1]*b[3]+a[2]*b[0],a[3]*b[2]+a[0]*b[1]-a[1]*b[0]+a[2]*b[3],a[3]*b[3]-a[0]*b[0]-a[1]*b[1]-a[2]*b[2]],
  qc=q=>[-q[0],-q[1],-q[2],q[3]],qn=q=>{const l=Math.hypot(...q)||1;return q.map(v=>v/l)},qr=(q,v)=>{const u=[q[0],q[1],q[2]],t=cross(u,v).map(x=>2*x),c=cross(u,t);return [v[0]+q[3]*t[0]+c[0],v[1]+q[3]*t[1]+c[1],v[2]+q[3]*t[2]+c[2]]},
  slerp=(a,b,t)=>{let d=a[0]*b[0]+a[1]*b[1]+a[2]*b[2]+a[3]*b[3],s=1;if(d<0){d=-d;s=-1}if(d>.9995)return qn(a.map((v,i)=>v+(s*b[i]-v)*t));const o=Math.acos(d),k=Math.sin(o),p=Math.sin((1-t)*o)/k,q=s*Math.sin(t*o)/k;return a.map((v,i)=>v*p+b[i]*q)},
  QI=[0,0,0,1],X=[1,0,0],Y=[0,1,0],Z=[0,0,1];
/* the turning that takes the pair of directions (a, b) to (c, d): a exactly, b as nearly as it goes */
const frame=(a,b)=>{const x=unit(a),z=unit(cross(x,b)),y=cross(z,x);return [x,y,z]};
const fromTo=(a,b,c,d)=>{const A=frame(a,b),C=frame(c,d),m=(i,j)=>C[0][i]*A[0][j]+C[1][i]*A[1][j]+C[2][i]*A[2][j];
  const t=m(0,0)+m(1,1)+m(2,2);let q;if(t>0){const s=Math.sqrt(t+1)*2;q=[(m(2,1)-m(1,2))/s,(m(0,2)-m(2,0))/s,(m(1,0)-m(0,1))/s,s/4]}
  else if(m(0,0)>m(1,1)&&m(0,0)>m(2,2)){const s=Math.sqrt(1+m(0,0)-m(1,1)-m(2,2))*2;q=[s/4,(m(0,1)+m(1,0))/s,(m(0,2)+m(2,0))/s,(m(2,1)-m(1,2))/s]}
  else if(m(1,1)>m(2,2)){const s=Math.sqrt(1+m(1,1)-m(0,0)-m(2,2))*2;q=[(m(0,1)+m(1,0))/s,s/4,(m(1,2)+m(2,1))/s,(m(0,2)-m(2,0))/s]}
  else{const s=Math.sqrt(1+m(2,2)-m(0,0)-m(1,1))*2;q=[(m(0,2)+m(2,0))/s,(m(1,2)+m(2,1))/s,s/4,(m(1,0)-m(0,1))/s]}return qn(q)};
/* the part of a turning that goes round k */
const twist=(q,k)=>{const d=q[0]*k[0]+q[1]*k[1]+q[2]*k[2],l=Math.hypot(d,q[3]);return l<1e-6?QI:[k[0]*d/l,k[1]*d/l,k[2]*d/l,q[3]/l]};
const untwist=(q,k,keep)=>{const t=twist(q,k);return qm(qm(q,qc(t)),slerp(QI,t,keep))};

/* goes after its goal without a jolt: place and speed never jump, whatever the goal does (w: how eager) */
const follow=(x,v,to,w,dt)=>{const a=x-to,b=v+w*a,e=Math.exp(-w*dt);return [to+(a+b*dt)*e,(v-b*w*dt)*e]};

/* bones: the few that matter; `from` names the bones of the full skeleton whose share of the skin each one takes over */
export const BONES=(()=>{const B=[['hips',null],['sp5','hips'],['sp4','sp5'],['sp3','sp4'],['sp2','sp3'],['sp1','sp2'],['neck','sp1'],['neck3','neck'],['head','neck3']];
  for(const s of 'LR'){const b=(n,p)=>B.push([n+s,p&&(/^(sp1|hips)$/.test(p)?p:p+s)]);b('clav','sp1');b('shd','clav');b('ua1','shd');b('ua2','ua1');b('la1','ua2');b('la2','la1');b('hand','la2');
    for(let f=1;f<6;f++)for(let i=1;i<4;i++)b('f'+f+i,i>1?'f'+f+(i-1):'hand');b('th1','hips');b('th2','th1');b('sh1','th2');b('sh2','sh1');b('foot','sh2');b('toe','foot')}
  B.push(['bag','hips']);return B})();      /* last: where the chalk bag hangs on the belt */
const BAG={at:[0,.926,.097],mid:[0,-.205,.055],down:[0,-.9928,.1197]};
const HEADS={hips:'root',sp5:'spine05',sp4:'spine04',sp3:'spine03',sp2:'spine02',sp1:'spine01',neck:'neck01',neck3:'neck03',head:'head',clav:'clavicle',shd:'shoulder01',ua1:'upperarm01',ua2:'upperarm02',la1:'lowerarm01',la2:'lowerarm02',hand:'wrist',th1:'upperleg01',th2:'upperleg02',sh1:'lowerleg01',sh2:'lowerleg02',foot:'foot',toe:'toe1-1'};
export const ID=Object.fromEntries(BONES.map((b,i)=>[b[0],i]));
export function makeRig(J){
  const full=n=>{const s=/[LR]$/.test(n)&&n.length>2?n.slice(-1):'',k=s?n.slice(0,-1):n,f=/^f(\d)(\d)$/.exec(k);return (f?`finger${f[1]}-${f[2]}`:HEADS[k])+(s?'.'+s:'')};
  const j=BONES.map(([n])=>n==='bag'?BAG.at.slice():J[full(n)].h.slice()),par=BONES.map(b=>b[1]?ID[b[1]]:-1),tip={};
  for(const s of 'LR')for(let f=1;f<6;f++)tip[`f${f}${s}`]=J[`finger${f}-3.${s}`].t.slice();
  const G={j,par,tip,side:{}};
  for(const s of 'LR'){const at=n=>j[ID[n+s]],sg=s==='L'?-1:1,g=G.side[s]={sg};
    g.ua=sub(at('la1'),at('ua1'));g.la=sub(at('hand'),at('la1'));g.A=len(g.ua);g.B=len(g.la);{const d=unit(sub(at('hand'),at('ua1'))),e=g.ua;g.pole=unit(sub(e,d.map(v=>v*dot(e,d))))}
    g.th=sub(at('sh1'),at('th1'));g.sh=sub(at('foot'),at('sh1'));g.C=len(g.th);g.D=len(g.sh);{const d=unit(sub(at('foot'),at('th1'))),e=g.th;g.kpole=unit(sub(e,d.map(v=>v*dot(e,d))))}
    g.F=unit(sub(at('f31'),at('hand')));const K=unit(sub(at('f21'),at('f51')));g.P=unit(cross(g.F,K).map(v=>-v*sg));g.K=unit(cross(g.F,g.P));if(dot(g.K,K)<0)g.K=g.K.map(v=>-v);
    /* each finger closes round its own hinge */
    g.hinge={};for(let f=2;f<6;f++){const d=unit(sub(at(`f${f}2`),at(`f${f}1`)));let h=unit(cross(d,g.P));g.hinge[f]=h}
    {const d=unit(sub(at('f13'),at('f11'))),to=unit(add(add(g.P,g.K,-.9),g.F,.35));g.hinge[1]=unit(cross(d,to))}
    g.ankle=at('foot');g.toe=[at('toe')[0]-sg*.010,.002,at('toe')[2]-.040]}
  return G}
/* how far each joint of each finger is bent: knuckle, middle, end */
const GRIP={jug:{1:[.10,.45,.45],2:[.62,1.22,.55],3:[.66,1.26,.60],4:[.68,1.24,.58],5:[.74,1.12,.50],spread:.02},soft:{1:[.05,.12,.10],2:[.22,.30,.16],3:[.28,.36,.20],4:[.34,.42,.24],5:[.38,.46,.26],spread:.03},open:{1:[-.10,.0,.05],2:[.02,.16,.08],3:[.04,.18,.10],4:[.06,.20,.12],5:[.08,.22,.12],spread:.10},flat:{1:[-.30,-.1,0],2:[-.10,.06,.04],3:[-.10,.06,.04],4:[-.08,.06,.04],5:[-.06,.08,.04],spread:.12}};
/* where the pads of the first three fingers touch, in the hand's own resting measure from the wrist */
function padsOf(G,s,g){const o={};const hand=ID['hand'+s],H=G.side[s];let c=[0,0,0];for(const f of [2,3,4]){let p=G.j[hand],q=QI;for(let i=1;i<4;i++){const id=ID[`f${f}${i}${s}`];p=add(p,qr(q,sub(G.j[id],i>1?G.j[ID[`f${f}${i-1}${s}`]]:G.j[hand])));q=qm(q,qaa(H.hinge[f],g[f][i-1]))}
    const e=sub(G.tip[`f${f}${s}`],G.j[ID[`f${f}3${s}`]]);p=add(p,qr(q,e.map(v=>v*.45)));p=add(p,qr(q,unit(cross(H.hinge[f],e))),-.0085);c=add(c,p,1/3)}return sub(c,G.j[hand])}

export function makePose(G){
  const n=BONES.length,S={q:BONES.map(()=>QI.slice()),p:BONES.map(()=>[0,0,0]),mem:null,G};
  const pads={L:padsOf(G,'L',GRIP.jug),R:padsOf(G,'R',GRIP.jug)};S.calm=11;S.seat=.040;      /* how far behind the belt the seat keeps the bag */
  /* l.hold: what the page says about a hold: {x,y (now, on the wall), a way to ask for its rim} */
  S.solve=(W,dt,at,rim)=>{
    const j=G.j,q=S.q,p=S.p,snap=!S.mem||dt===0;if(snap)S.mem={roll:0,yaw:0,croll:0,hip:0,lean:W.lean,L:[0,1,2,3].map(()=>({k:0,w:null,roll:0,out:0,f:0}))};const m=S.mem,ease=(o,k,v,w)=>{if(snap||o[k+'$']===undefined){o[k]=v;o[k+'$']=0}else{const r=follow(o[k],o[k+'$'],v,w,dt);o[k]=r[0];o[k+'$']=r[1]}},
      easev=(o,k,v,w)=>{const s=o[k+'$'];if(snap||!s){o[k]=v.slice();o[k+'$']=v.map(()=>0)}else o[k]=o[k].map((x,i)=>{const r=follow(x,s[i],v[i],w,dt);s[i]=r[1];return r[0]})};
    const FK=(b,rot)=>{const i=ID[b],a=G.par[i];q[i]=rot;if(a>=0)p[i]=add(p[a],qr(q[a],sub(j[i],j[a])))};
    const [La,Ra,Lf,Rf]=W.L,E=l=>m.L[W.L.indexOf(l)].e;ease(m,'down',W.dead?smooth(.02,.3,W.impact):W.sit||0,W.dead?34:7);const dead=sat(m.down);
    ease(m,'rest',W.dead?smooth(.28,.5,W.impact):W.sit?1:0,W.dead?8:10);const rest=sat(m.rest);      /* crouched on the mat; and then the hands on the knees */
    /* the game moves the trunk in little jerks (a grip pulls it at once); a body takes a moment */
    {const w=W.dead?30:W.flight>.05?26:S.calm;ease(m,'cx',W.c[0],w);ease(m,'cy',W.c[1],w);ease(m,'cz',W.z,w);ease(m,'th',W.th,w);ease(m,'lean',W.lean,w)}
    W.L.forEach((l,i)=>easev(m.L[i],'e',[l.e.x,l.e.y,l.e.z],l.grip?22:l.arm?34:22));const c0=[m.cx,m.cy,m.cz],th0=m.th;
    /* an end of a limb: where it should be now, plus what is left of the way it came from when it took or lost a hold */
    const reach=(M,l,to)=>{if(snap||!M.at){M.o=[0,0,0];M.o$=[0,0,0]}else{if(M.id!==l.grip){M.o=sub(M.at,to);M.o$=M.v.slice()}const w=l.grip?19:12;M.o=M.o.map((x,i)=>{const r=follow(x,M.o$[i],0,w,dt);M.o$[i]=r[1];return r[0]})}
      M.id=l.grip;const p=add(to,M.o);M.v=M.at&&dt>0?sub(p,M.at).map(x=>x/dt):[0,0,0];M.at=p;return p};
    /* which way an elbow or a knee points: it swings round to where it wants to be, it does not flip */
    const swing=(M,u,want,w)=>{let now=M.pole;if(snap||!now){M.sv=0;return M.pole=want}now=unit(add(now,u,-dot(now,u)));const a=Math.atan2(dot(cross(now,want),u),dot(now,want)),[x,v]=follow(0,M.sv,a,w,dt);M.sv=clamp(v,-9,9);return M.pole=qr(qaa(u,clamp(x,-9*dt,9*dt)),now)};
    /* a limb that is nearly straight gives a little instead of snapping: d the way to cover, A B its two bones -> how far along, how far out the joint is */
    const bend=(d,A,B)=>{const L=A+B,a=.93*L,b=.066*L,e=d>a?a+b*(1-Math.exp(-(d-a)/b)):d,k=d/e,x=(e*e+A*A-B*B)/(2*e);return [x*k,Math.sqrt(Math.max(1e-8,A*A-x*x))*k]};
    /* the trunk: the hips follow the feet, the chest goes after the hand that reaches */
    const up=l=>clamp((E(l)[1]-c0[1]-.22)/.55,-1,1);
    ease(m,'hip',clamp((E(Rf)[1]-E(Lf)[1])*.28,-.16,.16)*(1-dead),13);
    ease(m,'croll',(clamp((up(Ra)-up(La))*.20,-.24,.24))*(1-dead),13);
    ease(m,'yaw',(clamp((up(Ra)*(Ra.down?1.5:1)-up(La)*(La.down?1.5:1))*.22,-.34,.34))*(1-dead),11);
    const body=(z,x,y)=>qm(qm(qaa(Z,z),qaa(X,x)),qaa(Y,y)),lean=m.lean+.10;
    const pel=body(th0*.8+m.hip,lean*.55-dead*.30,m.yaw*-.30),chest=body(th0+m.croll,lean*1.15-dead*.58,m.yaw);
    const mid=body(th0,m.lean,0);let hipAt=add(c0,qr(mid,[0,-.2175,0]));
    const hj=mixv(j[ID.th1L],j[ID.th1R],.5);
    const arms=[['L',La,0],['R',Ra,1]],legs=[['L',Lf,2],['R',Rf,3]],T={},mat=W.mat||(z=>.1206*z),slope=z=>Math.atan2(mat(z-.055)-mat(z+.055),.11);
    /* hands: on a hold they turn with the pull of the forearm and hook over its rim; off it they trail after the arm */
    for(const [s,l,i] of arms){const M=m.L[i],g=G.side[s],sh=[c0[0]+g.sg*.19,c0[1]+.24],el=E(l);
      ease(M,'k',l.grip?1:0,l.grip?30:18);const a=Math.atan2(el[0]-sh[0],Math.max(.05,el[1]-sh[1]+.12));ease(M,'roll',clamp(a*.72,-1.15,1.15),16);
      const h=l.grip?rim(l.grip,M.roll,true):null;if(h)M.c=h;
      const tau=.50,f=[Math.sin(M.roll)*Math.cos(tau),Math.cos(M.roll)*Math.cos(tau),-Math.sin(tau)],pn=[-Math.sin(M.roll)*Math.sin(tau),-Math.cos(M.roll)*Math.sin(tau),-Math.cos(tau)];
      const hq=fromTo(g.F,g.P,f,pn),from=snap?[...sh,c0[2]]:p[ID['ua1'+s]];/* a loose hand goes round its own shoulder, not through it */
      const v=sub(el,from),off=add(v,[g.sg,-.15,-.25],.30*Math.exp(-dot(v,v)/.030)*(1-sat(M.k))),o=T[s]={hq,M,l,w:reach(M,l,h?sub(h,qr(hq,pads[s])):add(add(from,off),unit(off),-.085))};
      if(rest>.002&&M.kn){const e=add(add(M.kn,M.kv,.050),[0,1,0],.050);o.ke=e;o.w=mixv(o.w,add(e,unit(i?[-.56,-.78,-.30]:[.72,-.62,-.28]),g.B),rest)}}
    for(const [s,l,i] of legs){const M=m.L[i],g=G.side[s];ease(M,'k',l.grip?1:0,l.grip?26:15);ease(M,'tk',l.grip||l.down?1:0,10);
      const el=E(l),kn=clamp((el[0]-hipAt[0]-g.sg*.10)*g.sg,-.3,.5);const on=!!l.grip?.mat;ease(M,'out',on?.30:.42+kn*.55,11);ease(M,'f',on?slope(el[2]-.06):l.grip?-.10+clamp((el[1]-hipAt[1]+.62)*.5,-.12,.22):0,11);ease(M,'tb',l.grip&&!on?.16:0,11);
      const h=l.grip?rim(l.grip,0,false):null,fq=qm(qaa(Y,-g.sg*M.out),qm(qaa(X,M.f),qaa(Z,g.sg*.07)));T['f'+s]={fq,M,l,a:reach(M,l,h?sub(h,qr(fq,sub(g.toe,g.ankle))):add(el,qr(fq,sub(g.toe,g.ankle)),-M.tk))}}
    let shiftBy=snap||!m.sh?[0,0,0]:m.sh.map(x=>x*Math.exp(-dt*6));      /* what the limbs pulled it aside before wears off slowly */
    for(let round=0;round<5;round++){
      const H=add(hipAt,shiftBy);p[0]=add(H,qr(pel,sub(j[0],hj)));q[0]=pel;
      ['sp5','sp4','sp3','sp2','sp1'].forEach((b,i)=>FK(b,slerp(pel,chest,[.12,.36,.66,.92,1][i])));
      let pull=[0,0,0],np=0;
      for(const [s,l,i] of arms){const g=G.side[s],t=T[s],M=t.M;
        const rest=add(p[ID.sp1],qr(chest,sub(j[ID['ua1'+s]],j[ID.sp1]))),goal=t.w,d=qr(qc(chest),unit(sub(goal,rest))),far=len(sub(goal,rest));
        const el=Math.asin(clamp(d[1],-1,1)),raise=smooth(-.5,1.45,el)*.60*smooth(.22,.52,far),fwd=clamp(-d[2],-.4,1)*.22*smooth(.2,.5,far);
        const cq=qm(chest,qm(qaa(Z,g.sg*raise*.62),qaa(Y,g.sg*fwd)));FK('clav'+s,cq);FK('shd'+s,qm(chest,qm(qaa(Z,g.sg*raise),qaa(Y,g.sg*fwd*1.2))));
        const ia=ID['ua1'+s],is=ID['shd'+s];p[ia]=add(p[is],qr(q[is],sub(j[ia],j[is])));
        /* an arm too short for its hold takes the body along */
        const v=sub(t.w,p[ia]),ex=len(v)-(g.A+g.B)*.992;if(ex>0){pull=add(pull,unit(v),ex*M.k);np+=ex*M.k}}
      for(const [s,l] of legs){const g=G.side[s],t=T['f'+s],ih=ID['th1'+s];p[ih]=add(p[0],qr(pel,sub(j[ih],j[0])));const v=sub(t.a,p[ih]),ex=len(v)-(g.C+g.D)*.994;if(ex>0){pull=add(pull,unit(v),ex*t.M.k);np+=ex*t.M.k}}
      if(np<1e-5)break;shiftBy=add(shiftBy,pull,.6)}m.sh=shiftBy;
    /* legs */
    for(const [s,l,i] of legs){const g=G.side[s],t=T['f'+s],M=t.M,ih=ID['th1'+s],o=p[ih],v=sub(t.a,o),d=clamp(len(v),.20,(g.C+g.D)*1.0),u=unit(v),hang=1-Math.max(M.k,M.tk*.7);
      let pole=mixv([g.sg*1.25,.10,-.85],[g.sg*.45,.05,-1],l.grip?.mat?.92:hang*.8);if(dead)pole=mixv(pole,[g.sg*.55,.2,-1],dead);pole=swing(M,u,unit(add(pole,u,-dot(pole,u))),10);const [x,y]=bend(d,g.C,g.D),kn=add(add(o,u,x),pole,y),an=add(o,u,d);
      const th=fromTo(g.th,g.kpole,sub(kn,o),pole),sh=fromTo(g.sh,g.kpole,sub(an,kn),pole),rel=qm(qc(q[0]),th),ax=unit(g.th);
      q[ih]=qm(q[0],untwist(rel,ax,.45));FK('th2'+s,qm(q[0],untwist(rel,ax,.9)));p[ID['sh1'+s]]=kn;q[ID['sh1'+s]]=sh;FK('sh2'+s,sh);
      const limp=qm(sh,qaa(X,-.42)),flat=qm(qaa(X,slope(an[2]-.06)),qaa(Y,-g.sg*.38)),fq=slerp(dead?slerp(limp,flat,dead):limp,t.fq,smooth(0,1,Math.max(M.k,M.tk*.85)));p[ID['foot'+s]]=an;q[ID['foot'+s]]=fq;M.miss=len(sub(t.a,an));m.L[i-2].kn=kn;m.L[i-2].kv=pole;FK('toe'+s,qm(fq,qaa(X,M.tb)))}
    /* arms */
    for(const [s,l,i] of arms){const g=G.side[s],t=T[s],M=t.M,ia=ID['ua1'+s],o=p[ia],v=sub(t.w,o),d0=len(v),d=clamp(d0,.13,(g.A+g.B)*1.0),u=unit(v),e=sat((u[1]+.35)/1.1);
      let pole=mixv([g.sg*.62,-.62,.80],[g.sg*1.12,-.42,.58],e);if(t.ke)pole=mixv(pole,unit(sub(t.ke,o)),rest);pole=swing(M,u,unit(add(pole,u,-dot(pole,u))),11);const [x,y]=bend(d,g.A,g.B),el=add(add(o,u,x),pole,y),w=add(o,u,d);
      const ua=fromTo(g.ua,g.pole,sub(el,o),pole),la=fromTo(g.la,g.pole,sub(w,el),pole);
      const base=q[ID['shd'+s]],rel=qm(qc(base),ua),ax=unit(g.ua);q[ia]=qm(base,untwist(rel,ax,.30));FK('ua2'+s,qm(base,untwist(rel,ax,.85)));
      const soft=qm(la,qaa(unit(cross(g.la,g.pole)),0)),loosehq=qm(la,qaa(g.hinge[3],.18)),hq=slerp(loosehq,t.hq,smooth(0,1,M.k)),r2=qm(qc(la),hq),bx=unit(g.la);
      p[ID['la1'+s]]=el;q[ID['la1'+s]]=qm(la,slerp(QI,twist(r2,bx),.22));FK('la2'+s,qm(la,slerp(QI,twist(r2,bx),.72)));p[ID['la2'+s]]=add(el,qr(la,sub(j[ID['la2'+s]],j[ID['la1'+s]])));p[ID['hand'+s]]=w;q[ID['hand'+s]]=hq;M.miss=len(sub(t.w,w));
      const A=l.grip?GRIP.jug:l.down?GRIP.open:GRIP.soft,near=l.down&&!l.grip?sat(M.near||0):0;M.g=M.g||A;const kk=snap?1:1-Math.exp(-dt*(l.grip?30:11)),mixg=(a,b)=>{const r={spread:a.spread+(b.spread-a.spread)*kk};for(let f=1;f<6;f++)r[f]=a[f].map((v,i)=>v+(b[f][i]-v)*kk);return r};M.g=mixg(M.g,A);
      for(let f=1;f<6;f++){let c=q[ID['hand'+s]];const sp=f>1?(3.4-f)*M.g.spread*g.sg:0;for(let i=1;i<4;i++){c=qm(c,qaa(g.hinge[f],M.g[f][i-1]));if(i===1&&sp)c=qm(c,qaa(g.P,sp));FK(`f${f}${i}${s}`,c)}}}
    /* the head turns to what the climber is after */
    const act=W.L.find(l=>l.down),hi=La.e.y>Ra.e.y?La:Ra,aim=act?(act.aim?[act.aim.x,act.aim.y,.05]:E(act)):[hi.e.x*.6+c0[0]*.4+.10*Math.sin(W.t*.7),hi.e.y+.12+.06*Math.sin(W.t*.43),.05],hp=add(p[ID.sp1],qr(chest,sub(j[ID.head],j[ID.sp1])));
    const want=dead>.5?[.22*Math.sin(W.t*.5),.34+.10*Math.sin(W.t*.31),-1]:unit(sub(aim,add(hp,[0,.07,0])));easev(m,'look',want,8);
    const lk=qr(qc(chest),unit(m.look)),yw=clamp(Math.atan2(lk[0],-lk[2]),-.95,.95)*.72,pt=clamp(Math.asin(clamp(lk[1],-1,1)),-.75,.80)*.78,hd=qm(chest,qm(qaa(Y,-yw),qaa(X,pt)));
    FK('neck',slerp(chest,hd,.30));FK('neck3',slerp(chest,hd,.62));FK('head',hd);
    /* the bag hangs by its weight, lies against the seat, and swings when the hips go */
    {const i=ID.bag,pv=add(p[0],qr(pel,sub(j[i],j[0]))),bk=qr(pel,Z),L=len(BAG.mid),hold=(x,o)=>{let d=sub(x,o),hit=0;for(let k=0;k<3;k++){const b=dot(d,bk);if(b<S.seat){d=add(d,bk,S.seat-b);hit=1}{const y=.078+mat(o[2]+d[2])-o[1];if(d[1]<y){d[1]=y;hit=1}}const l=len(d)||1;d=d.map(v=>v*L/l)}return [add(o,d),hit]};
      if(snap||!m.bx){m.bx=hold(add(pv,BAG.down,L),pv)[0];m.bv=[0,0,0]}else{const n=Math.max(1,Math.ceil(Math.min(dt,.1)*150)),h=Math.min(dt,.1)/n,o0=m.bp;for(let k=1;k<=n;k++){const o=mixv(o0,pv,k/n),x0=m.bx,v=add(m.bv,BAG.down,9.8*h).map(a=>a*Math.exp(-h*3.4)),[x,hit]=hold(add(x0,v,h),o);m.bv=sub(x,x0).map(a=>a/h*(hit?.985:1));m.bx=x}}
      m.bp=pv;p[i]=pv;q[i]=fromTo(unit(BAG.mid),X,unit(sub(m.bx,pv)),qr(pel,X))}
    S.hip=p[0];return S};
  return S}
export const math={V3,add,sub,dot,cross,len,unit,mixv,clamp,smooth,sat,qaa,qm,qc,qn,qr,slerp,fromTo};
