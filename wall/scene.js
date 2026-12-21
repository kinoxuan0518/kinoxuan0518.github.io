// All lengths are metres. The tread runs in -Y; the camera and climber live on +Z.
import * as T from './three.js';
const V=(x,y,z)=>new T.Vector3(x,y,z), up=V(0,1,0), tau=Math.PI*2;
const clamp=T.MathUtils.clamp;
const seed=n=>()=>((n=Math.imul(n,1664525)+1013904223>>>0)/4294967296);
const mat=(color,roughness=.74,metalness=0,other={})=>new T.MeshStandardMaterial({color,roughness,metalness,...other});
const lit=(color,more)=>new T.MeshBasicMaterial({color,...more});
function group(root,x=0,y=0,z=0){
  const g=new T.Group();root.add(g);g.position.set(x,y,z);return g}
function mesh(root,geo,m,x=0,y=0,z=0){
  const obj=new T.Mesh(geo,m);root.add(obj);obj.position.set(x,y,z);
  obj.castShadow=!m.isMeshBasicMaterial;obj.receiveShadow=true;return obj}
const boxGeo=new T.BoxGeometry(),ballGeo=new T.SphereGeometry(1,24,16);
function box(root,m,x,y,z,a,b,c){
  const obj=mesh(root,boxGeo,m,x,y,z);obj.scale.set(a,b,c);return obj}
function ball(root,m,x,y,z,a,b=a,c=a){
  const obj=mesh(root,ballGeo,m,x,y,z);obj.scale.set(a,b,c);return obj}
function pipe(root,m,r,...points){
  return mesh(root,new T.TubeGeometry(new T.CatmullRomCurve3(points.map(p=>V(...p))),points.length*4,r,8,false),m)}
function band(root,m,y,r,h,aspect=1){
  const o=mesh(root,new T.CylinderGeometry(r,r,h,32),m,0,y,0);o.scale.z=aspect;return o}
function profile(root,m,shape,aspect=1){
  const pts=shape.map(([y,x])=>new T.Vector2(x,y));
  const o=mesh(root,new T.LatheGeometry(pts,36),m);o.scale.z=aspect;return o}
function texture(w,h,paint){
  const c=document.createElement('canvas');c.width=w;c.height=h;
  paint(c.getContext('2d'),seed(720),w,h);
  const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return t}
function speckle(c,rand,w,h,strength){
  const im=c.getImageData(0,0,w,h),d=im.data;
  for(let i=0;i<d.length;i+=4){
    const v=(rand()-.5)*strength;
    for(let j=i;j<i+3;j++)d[j]+=v}
  c.putImageData(im,0,0)}
function veneer(c,rand,w,h){
  c.fillStyle='#bf8b5c';c.fillRect(0,0,w,h);
  for(let i=0;i<3000;i++){
    const x=rand()*w,y=rand()*h,l=rand()*610+20;
    c.lineWidth=rand()*2+.25;
    c.strokeStyle=i%2?'rgba(255,224,173,.16)':'rgba(83,38,17,.14)';
    c.beginPath();
    for(let u=0;u<l;u+=8){
      const Y=y+u;
      c.lineTo(x+6*Math.sin(x*.016+Y*.009)+2*Math.sin(Y*.03+x*.05),Y)}
    c.stroke()}
  // Alternating veneer direction, end grain, recessed T-nuts and chalk rubs.
  for(let y=0;y<h;y+=256){
    c.fillStyle=y%512?'#59250e11':'#ffdba20d';c.fillRect(0,y,w,256);
    c.fillStyle='#33190f';c.fillRect(0,y,w,5);c.fillStyle='#ffe1b7';c.fillRect(0,y+5,w,2);
    for(let j=0;j<2;j++)for(let x=70;x<w;x+=142){
      const Y=y+64+j*128;
      const g=c.createRadialGradient(x,Y,1,x,Y,11);
      for(const [p,col] of [[0,'#1a1313'],[.49,'#352214'],[.55,'#946649'],[.7,'#f3c085'],[.9,'#57372255'],[1,'#76472200']])g.addColorStop(p,col);
      c.fillStyle=g;c.fillRect(x-12,Y-12,24,24)}}
  for(let i=0;i<75;i++){
    const x=rand()*w,y=rand()*h;
    c.save();c.translate(x,y);c.rotate(rand()*3);c.scale(.46+rand(),1);
    const g=c.createRadialGradient(0,0,0,0,0,rand()*48+35);
    g.addColorStop(0,i%4?'#fff6e349':'#40251b41');g.addColorStop(1,'#e4bd9800');
    c.fillStyle=g;c.fillRect(-90,-90,180,180);
    for(let j=0;j<8;j++){
      c.fillStyle=i%4?'#fff4e038':'#603a291d';c.fillRect(rand()*50-30,rand()*50-25,rand()*4,rand()*42)}
    c.restore()}
  for(let x of [0,w-140]){
    const g=c.createLinearGradient(x,0,x+140,0);
    g.addColorStop(0,x?'#2d151400':'#2d151488');g.addColorStop(1,x?'#2d151488':'#2d151400');
    c.fillStyle=g;c.fillRect(x,0,140,h)}
  speckle(c,rand,w,h,22)}
function fabric(c,rand,w,h){
  c.fillStyle='#eee9dd';c.fillRect(0,0,w,h);
  for(let x=0;x<w;x+=5){
    c.fillStyle='#49352c22';c.fillRect(x,0,1.5,h);
    c.fillStyle='#fff8';c.fillRect(0,x, w,1.3)}
  speckle(c,rand,w,h,49)}
function badge(c,rand,w,h){
  c.fillStyle='#ffe5b9';c.beginPath();c.arc(128,107,90,0,tau);c.fill();
  c.globalCompositeOperation='destination-out';
  c.beginPath();c.moveTo(8,166);c.lineTo(96,75);c.lineTo(126,110);c.lineTo(161,52);c.lineTo(247,167);c.fill();
  for(let i=0;i<6;i++)c.fillRect(0,100+i*15,w,5);
  c.globalCompositeOperation='source-over';c.textAlign='center';
  c.font='bold 34px monospace';c.fillText('DRIFT',128,241);
  c.globalCompositeOperation='destination-out';c.fillStyle='#0006';
  for(let i=0;i<3000;i++)c.fillRect(rand()*w,rand()*h,2,2)}
function frame(scene){
  const steel=mat(0x505559,.34,.6),dark=mat(0x212733,.48,.4),brass=mat(0xe39a4f,.32,.58);
  const panel=mat(0x526467),enamel=mat(0xd8c9ac,.46,.22),rubber=mat(0x16191e);
  const wood=texture(2048,2048,veneer);
  wood.wrapT=T.RepeatWrapping;wood.repeat.y=2;
  const ply=mat(0xffffff,.84,0,{map:wood,bumpMap:wood,bumpScale:.0017});
  mesh(scene,new T.PlaneGeometry(2.56,5.12),ply,0,1.95,0).castShadow=false;
  const cotton=texture(256,256,fabric);cotton.wrapS=cotton.wrapT=T.RepeatWrapping;cotton.repeat.set(8,5);
  const navy=mat(0x365b92,.63,0,{map:cotton,bumpMap:cotton,bumpScale:.001});
  box(scene,rubber,0,1.1,-.24,3.04,5,.42);
  box(scene,navy,0,-.092,1.21,3.24,.18,2.64);
  box(scene,dark,0,-.202,1.38,5.5,.14,3);
  box(scene,panel,0,1.4,-1.15,9,6,.2);
  box(scene,dark,0,-.28,1.6,14,.16,7);
  box(scene,steel,0,3.39,1.3,14,.15,6);
  const glow=lit(0xffe6bf),white=lit(0xfff1d7);
  for(const s of [-1,1]){
    const edge=group(scene);edge.scale.x=s;
    // Return panels keep the cabin present even at a steep angle to the tread.
    const end=group(edge,2.82,0,-.74);end.rotation.y=-Math.PI/2;
    for(let j=0;j<7;j++){
      const x=.47+.94*j;
      box(end,panel,x,.48,-.17,.931,.96,.18);
      box(end,steel,x,1.96,-.17,.931,1.97,.18);
      box(end,dark,x,.17,-.055,.93,.09,.065);
      box(end,brass,x,1,-.06,.93,.038,.07);
      box(end,dark,x,2.6,-.04,.93,.18,.16);
      box(end,glow,x,2.59,.042,.76,.038,.014);
      for(const side of [-1,1]){
        for(const y of [.86,1.11,2.49])
          ball(end,brass,x+side*.392,y,-.082,.014,.014,.008)}
      if(j%2===0){
        box(end,rubber,x,1.77,-.048,.63,.84,.09);
        box(end,panel,x,1.77,.002,.59,.799,.04);
        for(let t=0;t<5;t++)box(end,dark,x,1.92+t*.039,.029,.43,.021,.017);
        box(end,brass,x-.185,1.59,.035,.106,.02,.026)}}
    const railLight=new T.PointLight(0xffdfb1,1.38,3.7);
    railLight.position.set(s*2.1,2.38,.95);scene.add(railLight);
    box(edge,steel,1.334,1.8,-.02,.13,4.4,.16);
    for(const x of [1.27,1.386])box(edge,rubber,x,1.8,.067,.021,4.4,.045);
    box(edge,brass,1.302,1.8,.066,.013,4.4,.011);
    for(let i=0;i<18;i++){
      const y=i*.217+.05;
      ball(edge,dark,1.349,y,.063,.018,.018,.006);
      ball(edge,enamel,1.349,y+.003,.068,.01,.01,.005);
      for(let j=0;j<5;j++)box(edge,enamel,1.322,y+j*.0434,.064,j?.015:.036,.003,.002)}
    for(let j=0;j<3;j++){
      const x=1.54+j*.132;
      pipe(edge,j===1?brass:steel,.042,[x,.04,-.28],[x,1.02,-.28],[x,2.15,-.28],[x+.2,2.46,-.36],[2.4,2.56,-.41]);
      for(let i=0;i<4;i++)box(edge,dark,x,.22+i*.54,-.28,.13,.032,.12)}
    for(let i=0;i<5;i++){
      const y=.48+i*.68;
      box(edge,i===1?panel:steel,2.55,y,-.85,2,.654,.15);
      for(const u of [-1,1]){
        ball(edge,brass,2.69,y+u*.244,-.772,.018,.018,.01);
        box(edge,dark,2.61,y+u*.21,-.769,.157,.018,.03)}
      box(edge,steel,2.425,y,-.69,.047,.649,.24);
      for(const dz of [-.25,.25])ball(edge,enamel,2.425,y+dz,-.562,.014,.014,.009);
      if(i!==1){
        box(edge,rubber,2.16,y,-.718,.28,.38,.14);
        for(let j=0;j<6;j++)box(edge,steel,2.16,y-.15+j*.058,-.63,.24,.02,.05)
      }else{
        box(edge,dark,2.12,y,-.725,.42,.5,.126);
        for(let j=0;j<4;j++){
          box(edge,steel,2.12,y+.15-j*.096,-.651,.38,.084,.03);
          ball(edge,j%2?brass:glow,2.22,y+.15-j*.096,-.632,.014,.014,.009);
          box(edge,rubber,2.065,y+.15-j*.096,-.63,.18,.031,.013)}
      }}
    const warm=new T.PointLight(0xffaf67,.78,1.65);
    warm.position.set(s*1.59,1.32,.47);scene.add(warm);
    box(edge,dark,1.462,1.49,.036,.108,3.27,.17);
    box(edge,glow,1.455,1.5,.126,.042,3.1,.026);
    for(let i=0;i<5;i++)box(edge,steel,1.455,.06+i*.71,.135,.115,.032,.031);
    pipe(edge,navy,.014,[1.465,0,.04],[1.465,0,1],[1.465,0,2.52]);
    for(let j=0;j<3;j++)box(edge,rubber,.52+j*.33,.002,1.22,.007,.002,2.4)}
  box(scene,dark,0,3.02,.037,3.09,.16,.32);
  box(scene,white,0,2.944,.111,2.56,.024,.058);
  const lamp=new T.PointLight(0xffd8a2,1.4,3.3);lamp.position.set(.4,2.8,.43);scene.add(lamp);
  const key=new T.DirectionalLight(0xffe0b5,2.35);key.position.set(-2.8,4.9,3.3);key.target.position.y=1.25;
  key.castShadow=true;Object.assign(key.shadow.camera,{left:-2.15,right:2.15,top:2.15,bottom:-2.15,near:.1,far:10});
  key.shadow.mapSize.set(2048,2048);key.shadow.bias=-.00024;key.shadow.normalBias=.0026;key.shadow.radius=2.3;
  scene.add(key,key.target,new T.HemisphereLight(0xdceaff,0xffcca7,1.05));
  const rim=new T.DirectionalLight(0xb8deff,1.45);rim.position.set(4,2,-.6);scene.add(rim);
  return wood}

// Chalk collects on the high edges. Deform each hold before computing its normals.
function routes(scene){
  const stone=texture(128,128,(c,r,w,h)=>{c.fillStyle='#eee';c.fillRect(0,0,w,h);speckle(c,r,w,h,90)});
  const finish=new Map(),shapes=[];
  for(let j=0;j<7;j++){
    const g=new T.SphereGeometry(1,32,17),p=g.attributes.position,col=[];
    for(let i=0;i<p.count;i++){
      const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
      const f=1+.112*Math.sin(4*x+2*y+j)*Math.cos(5*y+j)+.06*Math.cos(x*6-j);
      p.setXYZ(i,(x*f+y*.22)*1.21,y*f,z*(.85+y*.35)*(f+.13*Math.sin(5*x+j)));
      const powder=Math.max(0,y+.16*Math.sin(14*x+j))**3*.63;
      col.push(.87+powder,.84+powder*1.2,.79+powder*1.4)}
    g.setAttribute('color',p.clone());g.attributes.color.array.set(col);g.computeVertexNormals();shapes.push(g)}
  const metal=mat(0xc5bcae,.29,.7),shadow=mat(0x28211c),core=mat(0x413c38,.4,.45);
  const bolts=[new T.CylinderGeometry(.205,.205,.075,16),new T.CylinderGeometry(.13,.13,.06,6)];
  const washer=new T.TorusGeometry(.183,.029,8,16);
  const active=new Map(),outline=new T.TorusGeometry(1,.036,8,44);
  const glow=lit(0xfff3bb),red=lit(0xff7650);
  function add(h){
    const m=h.c;
    if(!finish.has(m))finish.set(m,mat(m,.76,0,{vertexColors:true,map:stone,bumpMap:stone,bumpScale:.0017}));
    const g=group(scene,h.x,0,.019),r=h.r*1.32;
    g.scale.set(r,r*h.sq,r);g.rotation.z=h.a;
    mesh(g,shapes[Math.floor(h.ch*shapes.length)],finish.get(m));
    const j=Math.floor(h.ch*shapes.length);
    const depth=.85*(1+.112*Math.sin(j)*Math.cos(j)+.06*Math.cos(j)+.13*Math.sin(j));
    mesh(g,bolts[0],shadow,0,0,depth+.012).rotation.x=Math.PI/2;
    mesh(g,washer,metal,0,0,depth+.05);
    mesh(g,bolts[1],core,0,0,depth+.038).rotation.x=Math.PI/2;
    const rim=mesh(g,outline,glow,0,0,.93);rim.visible=false;
    active.set(h,{g,rim})}
  const halo=texture(128,128,c=>{
    const gr=c.createRadialGradient(64,64,0,64,64,64);
    gr.addColorStop(0,'#200c0599');gr.addColorStop(.53,'#200c0555');gr.addColorStop(1,'#200c0500');c.fillStyle=gr;c.fillRect(0,0,128,128)});
  const contact=lit(0xffffff,{map:halo,transparent:true,depthWrite:false});
  const pad=new T.PlaneGeometry(1,1);
  const halos=new T.InstancedMesh(pad,contact,152);scene.add(halos);halos.frustumCulled=false;
  const stamp=new T.Object3D(),fx=new Map(),crumb=new T.IcosahedronGeometry(.003,0);
  return (W,wCandidate)=>{
    const near=W.L.filter(l=>l.down).map(wCandidate),live=new Set(W.H);
    for(const [h,o] of active)if(!live.has(h)){scene.remove(o.g);active.delete(h)}
    let count=0;
    for(const h of W.H){
      if(!active.has(h))add(h);
      const {g,rim}=active.get(h);
      g.position.y=h.y-W.scroll;g.visible=g.position.y>.026&&g.position.y<3.04;
      if(!g.visible)continue;
      stamp.position.set(h.x,g.position.y-.012,.001);
      stamp.scale.set(h.r*5.8,h.r*4.7,1);stamp.rotation.z=h.a;stamp.updateMatrix();
      halos.setMatrixAt(count++,stamp.matrix);
      rim.visible=near.includes(h);
      if(rim.visible)rim.scale.setScalar(1.51+.12*Math.sin(W.t*14))}
    halos.count=count;halos.instanceMatrix.needsUpdate=true;
    for(const [f,o] of fx)if(!W.fx.includes(f)){
      scene.remove(o);o.ring.material.dispose();fx.delete(f)}
    for(const f of W.fx){
      if(!fx.has(f)){
        const o=group(scene);o.ring=mesh(o,outline,(f.miss?red:glow).clone());o.ring.material.transparent=true;
        for(let i=0;i<17;i++)mesh(o,crumb,glow);fx.set(f,o)}
      const g=fx.get(f),t=f.t;
      g.position.set(f.x,f.y-W.scroll,.1);g.ring.material.opacity=Math.max(0,1-3.4*t);
      g.ring.scale.setScalar(.055+t*.31);
      for(let i=1;i<g.children.length;i++){
        const c=g.children[i],a=i*41;c.position.set(Math.cos(a)*t*.32,Math.sin(a)*t*.35-.98*t*t,t*.29);
        c.scale.setScalar((1-t/.6)*(i%4*.6+.42))}}}}

// The climber is built in a local hip/shoulder frame. Limbs are posed in world space.
function athlete(scene){
  const knit=texture(256,256,fabric),cloth={map:knit,bumpMap:knit,bumpScale:.0006};
  const shirt=mat(0xd8441b,.78,0,{...cloth,bumpScale:.00021}),sun=mat(0xf8c37c),skin=mat(0xc97b50,.58),skin2=mat(0xb86d48);
  const trousers=mat(0x344652,.84,0,cloth),pantsDark=mat(0x23313c,.73),webbing=mat(0x27262b);
  const shoe=mat(0x191c25,.49),ochre=mat(0xf3a633,.56),chalk=mat(0xf6e8d6),cap=mat(0x195d60,.85,0,cloth);
  const hair=mat(0x291a1b),brass=mat(0xe3a14b,.32,.62);
  const body=group(scene);
  ball(body,trousers,0,-.218,0,.178,.122,.129);
  profile(body,shirt,[[-.207,0],[-.205,.168],[-.183,.178],[-.166,.159],[-.151,.163],[-.12,.149],[-.09,.161],[-.055,.154],[.105,.19],[.19,.211],[.221,.215],[.249,.184],[.282,.096],[.29,.079],[.29,0]],.657);
  band(body,sun,.279,.09,.017,.92);
  const seam=mat(0x972e13,.79),thread=mat(0xa47757);
  for(const s of [-1,1]){
    pipe(body,seam,.0026,[s*.075,.278,.034],[s*.132,.256,.068],[s*.182,.217,.069]);
    pipe(body,seam,.0021,[s*.171,.173,.079],[s*.149,.059,.063],[s*.133,-.048,.052],[s*.146,-.162,.057])}
  band(body,seam,-.164,.173,.006,.658);
  band(body,skin2,.31,.069,.065,.97);
  const patch=mesh(body, new T.PlaneGeometry(.154,.156,24,16),lit(0xffe7c7,{map:texture(256,256,badge),transparent:true,alphaTest:.15}),0,.13,0);
  const p=patch.geometry.attributes.position;
  for(let i=0;i<p.count;i++){
    const r=.194+p.getY(i)*.21;
    p.setZ(i,Math.sqrt(r*r-p.getX(i)**2)*.657+.006)}
  const head=group(body,0,.412,-.027);
  ball(head,skin,0,0,0,.111,.139,.112);
  for(let s of [-1,1]){
    ball(head,skin,s*.108,-.019,.005,.023,.037,.022);
    ball(head,skin2,s*.124,-.021,.01,.008,.021,.013)}
  ball(head,hair,0,.022,.029,.119,.116,.102);
  for(let i=0;i<13;i++){
    const a=i*.247-1.48;
    ball(head,hair,.098*Math.sin(a),-.028+.011*Math.cos(a*9),.079*Math.cos(a)+.028,.025,.045,.024)}
  const hat=group(head,0,.035,.003);hat.rotation.x=.14;
  ball(hat,cap,0,.025,0,.126,.114,.133);
  band(hat,cap,.003,.132,.059,1.04);
  for(let i=0;i<56;i++){
    const a=i/56*tau;ball(hat,cap,.131*Math.sin(a),.003,.136*Math.cos(a),.0046,.029,.0046)}
  box(hat,sun,0,.003,.138,.052,.034,.006);
  box(hat,shirt,0,.003,.142,.029,.007,.002);
  // Webbing belt, chalk bag, mouth, clip, pull loop.
  band(body,webbing,-.19,.181,.048,.766);
  for(const s of [-1,1]){
    const buckle=mesh(body,new T.TorusGeometry(.031,.006,8,20),brass,s*.151,-.213,.076);
    buckle.scale.x=.64;buckle.rotation.z=s*.52}
  const bag=group(body,.044,-.24,.167);
  pipe(body,webbing,.011,[.06,-.2,.118],[.048,-.172,.155],[.038,-.199,.18]);
  profile(bag,ochre,[[-.092,0],[-.08,.052],[-.04,.064],[.035,.071],[.046,.068],[.041,0]],.79);
  band(bag,pantsDark,.034,.075,.023,.84);
  band(bag,chalk,.047,.056,.003,.8);
  box(bag,webbing,0,-.02,.051,.041,.046,.009);
  const limbs=[];
  for(const s of [-1,1,-1,1]){
    const arm=limbs.length<2,upper=group(scene),lower=group(scene),tip=group(scene);
    // Profiles along unit +Y. Length is set by the two-bone solver.
    const a=arm?.3:.42,b=a;
    if(arm){
      ball(upper,shirt,0,0,0,.087,.091,.089);
      profile(upper,shirt,[[0,.085],[.026,.09],[.099,.073],[.116,.08],[.135,.078],[.141,0]]);
      band(upper,sun,.124,.08,.014);
      profile(upper,skin,[[.109,.06],[.171,.062],[.21,.057],[a,.043]]);
      ball(lower,skin,0,0,0,.045);
      profile(lower,skin,[[0,.044],[.072,.053],[.135,.048],[.25,.032],[b,.031]]);
      band(lower,chalk,.26,.036,.032);band(lower,skin2,.239,.037,.008);
      ball(tip,skin,0,0,0,.047,.062,.034);
      for(let i=0;i<4;i++){
        const x=s*(i-1.5)*.019,y=.039+Math.sin(i*.97)*.013;
        ball(tip,i===1?chalk:skin,x,y,-.015,.012,.042,.016);
        ball(tip,skin,x,y+.026,-.036,.011,.014,.025)}
      ball(tip,skin,-s*.04,.009,-.026,.018,.034,.022)
    }else{
      ball(upper,trousers,0,.025,0,.092,.086,.099);
      profile(upper,trousers,[[0,.088],[.084,.098],[.26,.083],[.358,.067],[.39,.073],[a,.062]]);
      band(upper,pantsDark,.09,.099,.036);
      pipe(upper,thread,.0019,[s*.094,.115,.02],[s*.082,.251,.013],[s*.067,.382,.017]);
      ball(lower,pantsDark,0,0,0,.068,.077,.066);
      profile(lower,trousers,[[0,.065],[.055,.071],[.09,.07],[.125,.075],[.22,.071],[.295,.054],[.315,.059],[.328,.048],[.333,0]]);
      band(lower,pantsDark,.31,.06,.029);band(lower,skin,.35,.036,.078);
      band(lower,shoe,.393,.041,.048);
      ball(tip,shoe,0,.002,-.036,.053,.048,.116);
      ball(tip,ochre,0,.021,-.025,.05,.039,.087);
      ball(tip,webbing,0,.044,-.047,.056,.018,.025);
      ball(tip,shoe,0,-.028,-.044,.054,.017,.117);
      box(tip,ochre,0,.043,.058,.022,.064,.012)}
    limbs.push({upper,lower,tip})}
  function align(obj,p,q,length){
    const axis=q.clone().sub(p);
    obj.position.copy(p);obj.scale.y=axis.length()/length;
    obj.quaternion.setFromUnitVectors(up,axis.normalize())}
  return (W,ends)=>{
    body.position.set(W.c[0],W.c[1],W.z);
    body.rotation.set(W.lean,0,W.th,'ZXY');
    const active=W.L.find(l=>l.down);
    head.rotation.y=active?clamp(-active.e.x*.56,-.51,.51):.15*Math.sin(1.38*W.t);
    head.rotation.x=.19+.08*Math.sin(W.t*2);
    bag.rotation.x=.18+.13*Math.sin(W.t*3);bag.rotation.z=.16+W.th*.82;
    for(let i=0;i<4;i++){
      const l=W.L[i],{upper,lower,tip}=limbs[i];
      const root=V(...l.o,0).applyQuaternion(body.quaternion).add(body.position);
      const end=ends[i].set(l.e.x,l.e.y,l.e.z);
      const line=end.clone().sub(root),d=clamp(line.length(),.001,l.a+l.b-.0001);
      line.normalize();
      // Elbows point away from the wall; knees open out and face the wall.
      const pole=l.arm?V(l.s*1.25,-.38,.56):V(l.s*1.45,.06,-.72);
      pole.addScaledVector(line,-pole.dot(line)).normalize();
      const mid=root.clone().addScaledVector(line,d*.5).addScaledVector(pole,Math.sqrt(l.a*l.a-d*d*.25));
      align(upper,root,mid,l.a);align(lower,mid,end,l.b);
      tip.position.copy(end);
      if(l.arm)tip.rotation.set(l.grip?-.24:.18,0,l.grip?-l.s*.22:Math.atan2(mid.x-end.x,end.y-mid.y));
      else tip.rotation.set(l.grip?-.11:.23,l.s*.38,-l.s*.08)
    }
  }}

export function createWall(canvas,labels){
  const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false});
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap;
  renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.15;
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(43,1,.045,15);
  scene.background=new T.Color(0x201a17);scene.fog=new T.Fog(0x33281e,4.9,8.2);
  const wood=frame(scene),drawHolds=routes(scene),pose=athlete(scene);
  const ends=Array.from({length:4},()=>V(0,0,0)),ray=new T.Raycaster();
  const sight=new T.Plane(V(0,0,1),-.075);
  let width,height,yaw=-.24,tilt=.084,focus=V(0,1.25,0),az=yaw,el=tilt;
  function size(){
    width=canvas.clientWidth;height=canvas.clientHeight;
    camera.aspect=width/Math.max(1,height);camera.updateProjectionMatrix();
    renderer.setPixelRatio(Math.min(2,devicePixelRatio));renderer.setSize(width,height,false)}
  function center(){az=0;el=.06}
  function rotate(dx,dy){
    az=clamp(az-3*dx/width,-1.02,1.02);el=clamp(el+2.3*dy/height,-.24,.52)}
  function aim(event){
    const r=canvas.getBoundingClientRect();
    ray.setFromCamera({x:(event.clientX-r.left)*2/r.width-1,y:1-(event.clientY-r.top)*2/r.height},camera);
    return ray.ray.intersectPlane(sight,V(0,0,0))}
  function project(v){
    const p=v.clone().project(camera);
    return {x:(1+p.x)*width*.5,y:(1-p.y)*height*.5}}
  function pick(e){
    const r=canvas.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top;
    let id=-1,d=Math.max(39,Math.min(width,height)*.069);
    ends.forEach((v,i)=>{
      const p=project(v),dist=Math.hypot(x-p.x,y-p.y);
      if(dist<d){d=dist;id=i}});
    return id}
  function render(W,candidate,dt){
    const k=1-Math.exp(-dt*8);
    yaw+=(az-yaw)*Math.min(1,k*2);tilt+=(el-tilt)*Math.min(1,k*2);
    const follow=clamp(1.08+.49*(W.c[1]-1.27),.79,1.58);
    focus.y+=(follow-focus.y)*k;focus.x+=(W.c[0]*.72-focus.x)*k;
    const radius=Math.max(3.68,1.94/camera.aspect);
    const bounce=W.impact?Math.sin(W.impact*38)*Math.exp(-W.impact*10)*.043:0;
    camera.position.copy(focus).addScaledVector(V(Math.sin(yaw)*Math.cos(tilt),Math.sin(tilt),Math.cos(yaw)*Math.cos(tilt)),radius);
    camera.lookAt(focus.x,focus.y+bounce,.15);
    wood.offset.y=W.scroll/2.56;
    drawHolds(W,candidate);pose(W,ends);
    renderer.render(scene,camera);
    W.L.forEach((l,i)=>{
      const marker=labels[i],p=project(ends[i]);
      marker.hidden=W.dead;
      marker.className=l.grip?'':l.down&&candidate(l)?'locked':'loose';
      marker.style.transform='translate('+Math.round(p.x+l.s*20)+'px,'+Math.round(p.y+(l.arm?-17:19))+'px) translate(-50%,-50%)'
    })}
  size();return {size,rotate,center,pick,aim,render}}
