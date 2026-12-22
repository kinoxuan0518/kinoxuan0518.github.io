/* Sixteen little moving postcards for Kino's CRT. Everything is drawn here,
   in a 480 × 360 aperture. The camera, wind and mechanisms use tape seconds.
   Layers extend beyond the picture so that a pan never exposes the matte. */
const drawReel=(()=>{
  'use strict';
  const {PI,sin,cos,pow}=Math, tau=2*PI;
  let c,t;
  const rnd=n=>{const x=sin(n*341.729+3.3)*4312.27;return x-Math.floor(x)};
  const loop=(x,w)=>x-w*Math.floor(x/w);
  const each=(n,f)=>{for(let i=0;i<n;i++)f(i)};
  function local(x,y,a,s,f){
    c.save();c.translate(x,y);c.rotate(a);c.scale(s,s);f();c.restore()}
  function grad(g,colors){colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v));return g}
  const linear=(x,y,X,Y,...inks)=>grad(c.createLinearGradient(x,y,X,Y),inks);
  const vert=(y,Y,...inks)=>linear(0,y,0,Y,...inks);
  const radial=(x,y,r,...inks)=>grad(c.createRadialGradient(x,y,0,x,y,r),inks);
  function rect(x,y,w,h,ink){c.fillStyle=ink;c.fillRect(x,y,w,h)}
  function sky(...inks){rect(-60,-40,600,440,vert(0,360,...inks))}
  function path(d,ink,pen,w=1){
    const p=typeof d==='string'?new Path2D(d):d;
    if(ink){c.fillStyle=ink;c.fill(p)}
    if(pen){c.strokeStyle=pen;c.lineWidth=w;c.stroke(p)}}
  function oval(x,y,rx,ry,ink,pen,w=1,a=0){
    const p=new Path2D();p.ellipse(x,y,rx,ry,a,0,tau);path(p,ink,pen,w)}
  const dot=(x,y,r,ink,pen,w)=>oval(x,y,r,r,ink,pen,w);
  const glow=(x,y,r,ink)=>rect(x-r,y-r,r*2,r*2,radial(x,y,r,ink,ink.slice(0,7)+'00'));
  const line=(x,y,X,Y,ink,w=1)=>{c.beginPath();c.moveTo(x,y);c.lineTo(X,Y);c.lineWidth=w;c.strokeStyle=ink;c.stroke()};
  function cut(d,f){c.save();c.clip(typeof d==='string'?new Path2D(d):d);f();c.restore()}
  function disc(x,y,r,f){const p=new Path2D();p.arc(x,y,r,0,tau);cut(p,f)}
  function stars(speed=1){
    each(156,i=>{
      const k=rnd(i+5),x=loop(rnd(i)*520-t*speed*(3+4*k),520)-20,y=rnd(i+1)*340;
      dot(x,y,k*.81+.25,'#fff7edb8');
      if(k>.94){glow(x,y,7,'#91ddff88');line(x-3,y,x+3,y,'#ffece699',.7)}})}
  function cloud(x,y,s,color){
    local(x,y,0,s,()=>path('M-81 0Q-79 -5 -50 -8Q-41 -23 -25 -17C-20 -52 24 -52 34 -22Q64 -24 65 -8L98 0Z',color))}
  function clouds(y,color,s=1){
    each(13,i=>cloud(loop(rnd(i)*700-t*(3+i%4),700)-115,y+rnd(i+4)*98,(.18+rnd(i+22)*.64)*s,color))}
  function birds(x,y,n=4){
    each(n,i=>local(x+i*30+12*sin(t*.67+i),y-13*sin(t+i)-i*7,.24*sin(t*3+i),1-i*.11,()=>{
      const h=8*sin(t*4+i*.72);
      path(`M-15 ${h} Q-8 ${h-2} 0 1 Q7 ${h-4} 16 ${h-2} Q6 ${h} 0 5 Q-6 ${h+1} -15 ${h}`,'#fffdeb','#304b5a',.9)}))}
  function sea(y,...inks){
    rect(-35,y,550,410-y,vert(y,350,...inks));
    each(210,i=>{
      const z=rnd(i),x=loop(rnd(i+3)*510+t*(4+25*z),510)-25,b=y+z*(378-y)+sin(t*3+i)*z*4;
      line(x,b,x+4+z*21,b-z*2,i%3?'#f9ffff89':'#13344478',.6+z*1.2)})}
  function sun(x,y,r,haze='#ffbf55a8'){
    glow(x,y,r*3.8,haze);dot(x,y,r,'#fff9cd');glow(x,y,r*1.5,'#fff6b878')}
  function hills(y,color,z,rough=1){
    const p=new Path2D();p.moveTo(-20,425);
    for(let x=-20;x<520;x+=3){
      const u=(x+t*z*7)*.008+z*3;
      p.lineTo(x,y-rough*(36*sin(u*2)+22*sin(u*6)+7*sin(u*12)+3*cos(u*41)+2*sin(u*80)))}
    p.lineTo(520,425);path(p,color)}
  function vapor(x,y,s,direction,ink='#ffe7c9ae'){
    each(24,i=>{
      const z=loop(t*.41+i/24,1);
      glow(x+direction*128*z+6*sin(i+z*9)*z,y-48*z+sin(i)*10,12*s+z*45*s,ink.slice(0,7)+Math.round(178*(1-z)).toString(16).padStart(2,'0'))})}
  function wheel(x,y,r,a,spokes,ring='#201d29',edge='#eac588'){
    local(x,y,a,1,()=>{
      dot(0,0,r,'#1b1c2680',ring,r*.21);
      each(spokes,i=>line(0,0,(r-1)*cos(i*tau/spokes),(r-1)*sin(i*tau/spokes),edge,r*.063));
      dot(0,0,r-3,null,edge,1.4);dot(0,0,r*.23,edge);dot(0,0,r*.13,ring)})}
  function skyline(y,speed,ink,lit){
    each(24,i=>{
      const x=loop(i*28-t*speed,672)-76,w=24+rnd(i)*22,h=36+rnd(i+56)*150;
      rect(x,y-h,w,h+30,ink);
      if(i%3===1){rect(x+6,y-h-9,w*.56,10,ink);line(x+13,y-h,x+13,y-h-22,ink,1.3);dot(x+13,y-h-22,1.55,'#ff606c')}
      for(let u=5;u<w-4;u+=8)for(let v=5;v<h;v+=9)if(rnd(i+u*2+v*15)>.64)rect(x+u,y-h+v,4,2.6,lit)})}
  const scenes={
    // A weather satellite crosses the terminator. Each solar wing tracks the sun.
    tess(){
      sky('#060e26','#202e54','#c47c58');stars();
      const x=402+16*sin(t*.28),y=461;
      glow(x,y,480,'#3688fb85');
      dot(x,y,374,'#5ca8ff');dot(x,y,370,'#c9faff');
      disc(x,y,367,()=>{
        rect(-20,10,550,390,radial(x,y,372,'#040b26','#071537','#0d2853','#1276b7','#4dd3ed'));
        local(x,y,-.61+t*.015,1,()=>{
          each(110,i=>{
            const u=rnd(i)*768-384,v=-367+rnd(i+90)*140;
            oval(u,v,12+rnd(i+344)*34,1+4*rnd(i+9),i%3?'#bbf5ff52':'#dcffee86',null,1,.08*sin(i))})})});
      sun(144+9*cos(.37*t),188-9*sin(.37*t),18);
      local(233+33*sin(t*.41),166+12*cos(t*.69),-.43+.14*sin(.42*t),1+.07*cos(t*.46),()=>{
        rect(-134,-7,268,15,vert(-7,8,'#f6eee2','#96846e','#1c202e'));
        for(const sign of [-1,1])local(sign*121,0,0,1,()=>{
          c.scale(1,.88+.1*cos(t+sign));
          rect(-69,-54,138,110,'#121725');rect(-68,-56,136,108,'#ffcf82');
          each(3,i=>{
            const u=-66+45*i;
            rect(u,-54,42,104,linear(u,-42,u+53,60,'#10234c','#4974ac','#0c2563','#151932'));
            each(9,j=>line(u,-45+11*j,u+42,-45+11*j,'#a2dae2b0',.85));
            line(u+21,-54,u+21,50,'#ffedb998');
            rect(u+4,-59,12,4,'#ddd4b1')})});
        path('M-52 -49L17 -59L51 -34L51 39L-12 59L-52 31Z',linear(-40,-30,35,49,'#fff8bb','#efa642','#7f330e','#de9b43'),'#241c22',3);
        path('M-12 -22L51 -34V39L-12 59Z','#84402b');
        each(11,i=>line(-47+i*9,-46+rnd(i)*22,-47+i*9,30+rnd(i+4)*21,i%2?'#fff1a074':'#22172d75',3));
        dot(16,10,26,'#272837','#e5c991',4);dot(16,10,17,'#0e172f','#889ea9',2);glow(13,2,10,'#a7ffff');
        line(-27,-34,-45,-87,'#f2eacf',5);
        local(-43,-80,.39*sin(t*.64),1,()=>{
          path('M-40 -10Q-13 45 32 8Z',vert(-9,24,'#f2f1da','#647081'));
          oval(-4,-2,37,10,'#949b9c','#fffbe9',3,.22);
          path('M-33 -7L5 -34L23 5M-9 -2L5 -34',null,'#fdf7dc',1.5);dot(5,-34,4,'#ffae59')});
        line(25,38,45,91,'#23253b',3);dot(45,91,4,'#ff7653');glow(45,91,13,'#ff7045')});
      glow(60,287,110,'#ffd08349')},
    // A receiver field turns towards a grazing eclipse.
    mono(){
      sky('#040619','#232244','#b15847');stars(.36);
      const x=357-26*sin(t*.36);
      sun(x,93,57,'#ff9b5299');dot(x-7+6*sin(.65*t),87,57,'#121122');glow(x+51,117,46,'#ffe29ad9');
      hills(245,'#765971',.5,.72);hills(277,'#41384d',1,.72);
      path('M-20 264Q125 233 279 272T520 272V385H-20Z',vert(247,369,'#ede1c3','#917988','#342e40'));
      each(27,i=>{
        const z=rnd(i),u=loop(i*67-t*7,540)-30;
        oval(u,276+z*90,6+27*z,1+6*z,'#544655','#d4bba7',1.7)});
      function dish(x,y,s,ph){
        local(x,y,0,s,()=>{
          oval(-40,0,100,7,'#3a2e46b5');
          path('M-55 0L-18 -93H19L45 0ZM-23 -4H19L0 -66Z','#39394d');
          path('M0 -92L20 -95L44 0H21Z','#f3be7e');rect(-50,-8,104,10,'#44384a');
          line(-44,-10,17,-75,'#dbcab8',4);line(38,-12,-14,-75,'#dbcab8',4);
          dot(0,-95,24,'#2a2839','#f9dd99',4);
          local(0,-96,.46+.24*sin(t*.61+ph),1,()=>{
            path('M-121 -71Q0 68 121 -71Z',linear(-101,-40,92,-23,'#352e47','#a49499','#ffe8aa'),'#302e44',3);
            each(11,i=>path(`M0 0 Q${(i-5)*16} -17 ${(i-5)*23} -70`,null,'#403447',2));
            oval(0,-70,120,29,vert(-98,-46,'#5b6178','#bec6c6','#fff9d8'),'#fff4d0',4);
            each(7,i=>oval(0,-70,14+i*14,3+i*3.35,null,'#74637999',1));
            path('M-84 -60L0 -150L86 -61M-4 -48L0 -150',null,'#262339',3);
            rect(-9,-158,18,20,'#c85936');glow(0,-155,14,'#ff9e6b')})})}
      dish(390,262,.34,2);dish(304,269,.23,.3);dish(178+11*cos(t*.6),309,1,0);
      hills(366,'#181727',3,.37)},
    // A wind survey balloon rides a ridge of illuminated sand.
    dune(){
      sky('#8c2b24','#e87c32','#ffcc69','#e98235');sun(355,100,55);
      clouds(64,'#ffe8962e',1.55);
      each(5,i=>{
        const h=167+i*43;
        local(76*sin(t*.13*(i+1)+i*4),h,0,1,()=>{
          const k=[185,375,42,290,128][i];
          local(k,0,0,1,()=>{
            path('M-600 15Q-420 -23 -292 9C-171 28 -49 -32 0 -32C76 -32 131 26 262 3Q377 -21 650 10V170H-600Z',vert(-31,79,'#ffe190',['#de8748','#d56628','#c94b1e','#a83216','#8a2415'][i]));
            path('M0 -32C48 -17 -44 26 -161 61Q73 100 262 3C131 26 76 -32 0 -32Z',['#ce6735','#b4481a','#8d2816','#692019','#381421'][i]);
            each(8,j=>path(`M-311 ${18+j*5} Q-154 ${27+j*4} -19 ${-20+j*3}`,null,'#ffe8884d',.8))})})});
      oval(158+55*sin(t*.34),304,64,10,'#581f2191',null,1,-.21);
      function balloon(x,y,s){
        local(x,y,.12*sin(t*.96+s),s,()=>{
          path('M-22 78L-15 125H15L22 78M-12 78L-4 120M10 78L4 120',null,'#422027',2);
          path('M-17 110H17L13 127H-12Z','#44222a','#fab54a',2);rect(-18,110,36,6,'#b66d3c');
          path('M-8 100Q-10 84 1 74Q15 86 6 100Z','#ffda56');glow(0,89,28+6*sin(16*t),'#ffca4a');
          const skin='M0 -92 C-90 -92 -114 -10 -45 55 L-22 82H22L45 55C114 -10 90 -92 0 -92Z';
          path(skin,linear(-85,-40,70,-15,'#441622','#ba2719','#ec6220','#ffdb57'),'#60140d',2);
          cut(skin,()=>{
            for(let j=-4;j<4;j++){
              const x=j*34;
              path(`M0 -92 C${x} -80 ${x} 14 ${j*6} 83 H${(j+1)*6} C${x+34} 14 ${x+34} -80 0 -92`,j%2?'#4514259e':'#ffbd4d93','#44132269',1.1)}
            path('M-87 -29Q0 11 89 -29M-87 -16Q0 24 89 -16',null,'#ffed9bd4',5);
            each(14,i=>line(i*12-84,-14,i*6-42,60,'#2a132270',1));
            rect(-40,73,80,8,'#2d1120');glow(62,-39,81,'#fffa9ad2')})})}
      balloon(313+12*sin(t*.33),185+8*cos(t),.23);
      balloon(182+35*sin(.32*t),137+12*cos(.58*t),.96);
      each(72,i=>line(loop(i*45+t*134,560)-30,216+rnd(i)*152,loop(i*45+t*134,560)-22,215+rnd(i)*152,'#ffe5a590'))},
    // The sweep of a harbour light, sail traffic and a town on a headland.
    dome(){
      sky('#156ea4','#68cde2','#fff8d5','#f5e2b7');clouds(42,'#fff9eacc',1.6);
      sun(110,128,41,'#fff8b977');
      hills(247,'#6599ae',.14,.36);sea(239,'#4caac8','#0d7f98','#053564');
      each(4,i=>local(loop(t*8+67*i,500),262+i%2*19,0,1-i*.12,()=>{
        path('M0 -49V0H-24ZM4 -42L21 0H4Z','#fffae3');path('M-25 1H23L17 7H-19Z','#6a3834')}));
      local(265+10*sin(.42*t),0,0,1,()=>{
        path('M-185 278L-119 240L-56 222L64 228L124 209L244 242V363H-98Z','#303b47');
        path('M-185 277Q-117 207 14 218L75 222L257 205V259L69 232L-83 247Z','#649365');
        each(12,i=>path(`M${-143+i*31} 257l34 -18 -22 41 -27 26Z`,i%2?'#42575a':'#516662'));
        each(6,i=>local(47+i*36,226+6*sin(i*3),0,.87,()=>{
          rect(0,-37,47,37,i%2?'#ffd58e':'#fff9cc');path('M-6 -37L18 -61L51 -37Z','#dc503c');rect(9,-26,10,14,'#214c6c');rect(28,-25,11,25,'#577384')}));
        const tower='M-39 238L-21 100H20L39 238Z';
        path(tower,linear(-33,0,34,0,'#ffffe4','#f5dab1','#7a8893'),'#5a5552',1.5);
        cut(tower,()=>{for(const y of [118,174])rect(-40,y,80,28,linear(-32,y,29,y,'#ff784a','#da3a23','#782337'))});
        rect(-8,206,15,31,'#353647');rect(-5,153,10,14,'#405369');
        rect(-32,98,64,7,'#182e42');rect(-18,70,36,27,'#253447');rect(-13,72,26,23,'#ffda72');
        path('M-26 70L0 47L26 70Z','#bd3323','#303445',2);line(0,45,0,34,'#293547',2);
        each(9,i=>line(-32+i*8,87,-32+i*8,98,'#263d4a',1.6));line(-33,87,33,87,'#263d4a',2);
        const a=cos(t*1.17);path(`M0 83L${a*385} 40L${a*385} 149Z`,'#fffaad56');
        glow(0,82,32+30*(1-a*a),'#fff3a9');dot(0,81,6,'white')});
      birds(60,124);birds(341,112,3);
      path('M-21 365C12 320 61 338 107 309Q201 285 315 299L510 287V390Z','#173e4b');
      each(97,i=>{const x=rnd(i)*510,b=320+rnd(i+34)*33+19*cos(x*.01);line(x,370,x+8*sin(t*1.6+i),b,'#6d985c',1.4);dot(x,b,1+rnd(i+13)*4,i%5?'#faba34':'#fff4c9')})},
    // The connecting rod follows the crank pins, not the camera.
    rail(){
      sky('#d37950','#ffc782','#ffe8ad','#685758');sun(128,109,53);
      hills(196,'#bf7056',.58,1.45);hills(206,'#794452',1.5,1.74);hills(274,'#402d40',4,1.32);
      each(8,i=>local(loop(i*96-t*87,768)-119,254,0,1,()=>{
        path('M-1 110V0H97V110H87V56A39 40 0 0 0 9 56V110Z','#372231');
        rect(0,7,97,3,'#b96940');line(7,100,7,48,'#9d5639',3)}));
      rect(0,249,480,8,'#271c2c');
      each(24,i=>rect(loop(i*22-t*87,528)-26,246,16,5,'#130f19'));
      local(225+17*sin(.64*t),0,0,1,()=>{
        vapor(84,95,1.42,-2.14,'#fce7bb');vapor(92,92,.89,-1.94,'#77505c');
        rect(-270,145,140,78,'#271b26');rect(-270,151,140,12,'#705048');
        rect(-163,181,315,40,'#231926');
        rect(-135,121,88,89,'#9a3822');rect(-141,118,102,8,'#221826');
        rect(-124,131,65,46,'#291b29');rect(-120,136,25,36,'#fecc72');rect(-89,136,25,36,'#e7863d');
        rect(-54,132,172,72,vert(132,204,'#171527','#715353','#342735','#140f1e'));
        path('M72 136L67 110L57 91L60 83H105L108 91L97 111L95 136Z','#291c25');
        rect(58,87,49,5,'#d18748');rect(67,109,31,4,'#f2bd73');
        for(const x of [-33,23,76])rect(x,132,6,69,'#d09a5c');
        rect(-142,201,279,7,'#9c3722');line(-46,164,97,164,'#bb8851',4);
        oval(115,168,24,37,'#201828','#d19958',4);oval(117,166,19,29,null,'#74504a',3);
        path('M131 205L170 239H130Z','#842d27','#e6924c',3);
        rect(116,123,21,18,'#2c1a20');dot(134,131,10,'#ffef9f');glow(136,130,38,'#ffce68');
        for(const x of [-92,-34,24])wheel(x,221,26,t*3.36,12,'#140f19','#d36035');
        wheel(83,229,17,t*5.1,9);wheel(120,229,17,t*5.1,9);
        const u=13*cos(t*3.36),v=221+13*sin(t*3.36);
        line(-92+u,v,24+u,v,'#f1ce92',6);line(24+u,v,94,215,'#a98373',6);
        for(const x of [-92,-34,24])dot(x+u,v,5,'#3e2833','#eac799',2);
        vapor(119,229,.66,-1.24,'#f7e0bd')});
      each(8,i=>line(loop(i*106-t*198,848)-149,342,loop(i*106-t*198,848)-110,253,'#181522',9));
      line(0,311,480,311,'#181522',12)},
    warp(){
      sky('#070b29','#214568','#4d2760');stars(3);
      local(333+22*sin(t*.32),137,-.36,1,()=>{
        glow(0,0,199,'#82f4e070');
        const rings=()=>each(16,i=>oval(0,0,148+i*4,32+i*.95,null,i%5?'#f7dbb791':'#c4ffffc0',i%5?2:4));
        rings();dot(0,0,110,radial(-51,-58,175,'#edf9c7','#60e0c9','#216987','#192349','#080d30'),'#91faea',2);
        disc(0,0,108,()=>each(32,i=>oval(-20,-111,164,9+6*i,null,i%3?'#a8e3cc30':'#073e5a40',2+i%4)));
        cut('M-220 0H220V69H-220Z',rings)});
      local(213+44*sin(t*.51),202+30*cos(.64*t),-.32+.25*sin(t*.59),.98+.07*sin(.4*t),()=>{
        for(const y of [-32,33]){
          path(`M-77 ${y-12}L${-264+24*sin(17*t)} ${y}L-77 ${y+13}`,linear(-235,y,-86,y,'#1eeaff00','#2cbcff','#feffff'));
          glow(-99,y,45,'#77eaff')}
        path('M-34 4L-91 -95L-49 -89L75 -11L123 0L-77 47Z','#e65432','#171636',3);
        path('M-84 -80L-37 -52L4 2H-34Z','#fff1c0');
        rect(-105,-39,116,27,vert(-40,-9,'#f9f4cf','#5e607f','#252b46'));
        path('M-68 -24L85 -20L159 0L74 19L-75 24L-102 0Z',vert(-25,25,'#fffaeb','#91b9cf','#393357','#201835'),'#15142b',2);
        path('M-28 -18Q38 -67 99 -16Z','#111933','#bbe9f1',4);
        path('M16 -30Q57 -41 85 -19L29 -22Z','#4599c2');
        path('M70 4L-18 86L-77 88L-27 17L-86 2Z',linear(30,0,0,79,'#ffba63','#ce3028','#821945'),'#282245',3);
        path('M-7 31L26 24L-32 78L-56 78Z','#fff1c9');rect(-107,16,103,26,vert(16,42,'#fff4d9','#696381','#1d243b'));
        oval(-106,29,9,13,'#8bffff','#38476c',3);glow(-110,29,26,'#52dbff');
        each(5,i=>rect(i*10-78,-17,5,8,'#21243b'));dot(-19,84,3,'white');glow(-19,83,15,'#f64429')});
      each(29,i=>{const x=loop(i*137-t*(93+6*i),590)-60,y=rnd(i)*380;line(x,y,x+10+i,y-5-i*.2,'#9cddff88',1)})},
    bulbs(){
      sky('#130b27','#d22232','#fe4e37','#25172d');
      const flash=pow(Math.max(0,cos(1.53*t-1)),36);
      if(flash>.001){
        c.globalAlpha=flash;
        glow(348,110,210,'#ffa990');path('M334 -10L312 39L361 73L340 79L379 130L367 132L410 180M352 66L391 53L411 71',null,'#fff5dc',3);c.globalAlpha=1}
      clouds(12,'#35102a71',2.6);
      rect(0,222,480,22,'#201429');
      for(let j=0;j<2;j++)each(31,i=>{
        const x=i*19-43+sin(.3*t)*11*(1+j),y=254,r=62+120*rnd(i+j*7)+(x-251)**2*.001-j*41;
        local(x,y,0,r/140,()=>path('M-4 6V-36H-40L-18 -66H-30L-13 -90H-21L0 -140L20 -91H14L34 -66H23L43 -36H4V6Z',j?'#121227':'#54142e'))});
      rect(0,237,480,132,vert(237,361,'#16162a','#3e2539','#081021'));
      local(208+13*sin(t*.43),0,0,1,()=>{
        line(-105,265,-105,59,'#141220',10);
        path('M-105 87Q-90 38 -20 58',null,'#151222',7);
        path('M-46 72Q-18 31 10 72Z','#110e22');oval(-18,72,25,5,'#fff0aa');
        path('M-40 74L-148 277H143L4 74Z',vert(74,265,'#ffdf8aa8','#ffbc7766'));
        glow(-19,77,62,'#ffce77');oval(4,272,148,12,'#e6885b69');glow(4,282,84,'#e58b56b1');
        each(60,i=>{
          const x=rnd(i)*291-141,y=272+rnd(i+7)*88;
          line(x,y,x+26*sin(i+t),y,i%3?'#fdc88473':'#ed2c4188',2)});
        local(21,222,-.02,1,()=>{
          for(const x of [-72,77])wheel(x,0,49,0,16,'#110c1d','#916965');
          path('M-72 0L-27 -63L50 -69L-7 0H-72M-6 0L-35 -78M77 0L43 -90L58 -103',null,'#131122',9);
          path('M-72 0L-27 -63L50 -69L-7 0H-72M-6 0L-35 -78M77 0L43 -90L58 -103',null,'#d93527',4);
          line(-51,-81,-21,-81,'#191224',9);line(47,-101,73,-104,'#20152c',6);
          dot(-7,0,12,'#24202a','#de976a',3);line(-15,-18,1,16,'#16152a',4);line(-5,17,9,17,'#110d1b',5);
          dot(62,-68,8,'#fff4ac');glow(67,-67,34,'#ffdfa6');
          line(-71,-7,-7,-14,'#16121f',2);line(-71,5,-7,13,'#16121f',2)})});
      each(98,i=>{const x=rnd(i)*530-20,y=loop(489*rnd(23+i)+t*(140+90*rnd(i)),420)-50;
        line(x,y,x-5,y+19,'#fff6bd58',.85)})},
    // On a ranch fence, a watch with a cutaway escapement.
    roll(){
      sky('#623856','#f1a05b','#ffd983','#934235');sun(361,135,57);
      hills(238,'#ba5c3d',.55,.69);hills(278,'#75363a',1,.56);
      local(369+10*sin(t*.4),158,0,1,()=>{
        path('M-33 154L0 0L29 154M-19 91L24 139M20 91L-25 139M-10 50L18 95M10 50L-17 95',null,'#411f2a',4);
        each(14,i=>local(0,0,t*.56+i*tau/14,1,()=>{
          line(0,0,0,-74,'#492537',2);path('M-2 -39L-9 -73H10L6 -40Z','#492538')}));dot(0,0,10,'#713431')});
      path('M-12 267L492 306V383H-12Z','#361d2c');line(-10,322,490,276,'#783935',9);
      line(182,0,182+16*sin(t*.73),32,'#643721',9);
      local(182+16*sin(t*.73),185,.13*sin(t*.73),1,()=>{
        const brass=linear(-125,-102,94,116,'#7d3d1d','#ffe79a','#985020','#ffcb5b','#6e3224');
        oval(0,-141,22,20,null,brass,9);rect(-15,-140,30,29,brass);
        dot(0,0,132,'#371c23');dot(0,0,124,brass,'#ffde89',3);
        dot(0,0,110,'#201a26','#522722',4);dot(0,0,91,null,'#a67b47',2);
        each(60,i=>local(0,0,i*tau/60,1,()=>line(0,-105,0,i%5?-101:-92,'#f4dfac',i%5?1:4)));
        function cog(x,y,r,n,a){
          local(x,y,a,1,()=>{
            each(n,i=>local(0,0,i*tau/n,1,()=>rect(-4,-r-5,8,9,brass)));
            dot(0,0,r-3,'#1b1923',brass,7);
            each(6,i=>line(0,0,(r-6)*cos(i*PI/3),(r-6)*sin(i*PI/3),brass,6));
            dot(0,0,9,brass);dot(0,0,4,'#261a2e')})}
        cog(-36,-12,43,20,t*.56);cog(36,-24,29,14,-t*.8);
        cog(16,40,32,15,-t*.7467);cog(-42,47,16,8,-t*1.4);
        line(-43,34,59,-57,'#0d1226',7);line(0,0,58,-58,'#fff4d7',4);line(0,0,-51,34,'#f6ead4',6);
        local(0,0,.32+Math.floor(t*4)*tau/240,1,()=>line(0,22,0,-93,'#fa492f',3));
        dot(0,0,10,brass);glow(-93,-75,44,'#ffdc88bd');
        path('M-98 34Q-122 -83 -3 -108L42 -104Z','#fff6c52a')});
      each(52,i=>dot(loop(i*79+t*24,490),rnd(i)*320,1.4,'#ffe397ba'))},
    leaves(){
      sky('#466a70','#ddb380','#ffe29d','#793528');sun(328,93,46);
      for(let j=0;j<3;j++){
        const x=loop(293+54*j-t*9,620)-60,h=54+j*20;
        vapor(x,h,1.4,-.85);rect(x-10,h,22,220,'#715053');
        each(3,i=>rect(x-10,h+45*i,22,20,'#d59157'))}
      skyline(280,17,'#523740','#f0b958');
      each(23,i=>{const x=loop(i*41-t*42,943)-66;dot(x,199,rnd(i)*45+20,'#bf541e')});
      rect(0,269,480,95,vert(269,360,'#ed973b','#77372b','#2d1926'));
      line(0,300,480,300,'#2f1523',9);line(0,325,480,325,'#fdc868',4);
      line(-15,56,505,74,'#2e2630',2);line(-12,86,520,48,'#493038',1.4);
      local(209+47*sin(t*.45),210+sin(t*9),-.018,1,()=>{
        oval(0,91,183,14,'#3f241f8a');
        for(const x of [-126,-78,70,118])wheel(x,68,21,t*2.6,7,'#181b21','#674538');
        path('M-78 -91L-2 -142L43 -143L-10 -92ZM-112 -94H89',null,'#27252a',5);
        path('M-174 63V-59Q-172 -92 -139 -92H116Q145 -92 156 -66L174 2V65Z',vert(-91,66,'#0e393c','#f6d690','#f9c579','#256257','#122f33'),'#251c24',4);
        for(let i=0;i<7;i++){
          const x=-164+i*40;
          rect(x,-65,33,69,'#47262a');rect(x+3,-62,27,62,vert(-59,0,'#18272b','#426664','#ffb344'));
          line(x+6,-59,x+28,-59,'#e88535',3);rect(x+2,-41,29,3,'#261d26')}
        path('M119 -64H148L163 0H119Z','#233039','#cd8d4e',3);
        rect(-171,8,341,7,'#edb24f');rect(-172,19,342,3,'#f7e3a2');
        for(const x of [120,161]){dot(x,39,10,'#fff3c4','#693127',3);glow(x,38,39,'#ffcd52')}
        rect(-180,63,360,9,'#231c24');rect(-117,-82,89,9,'#25474a');line(-74,-78,-43,-78,'#ffb247',3)});
      each(3,i=>{const x=loop(488+i*485-t*156,1455)-50;rect(x,0,17,341,'#281b25');line(x,65,x-104,-12,'#301d26',9)});
      each(86,i=>local(loop(rnd(i)*590-t*(24+i),590)-55,loop(i*61+t*(13+i*.25)+14*sin(t+i),458)-76,t*1.7+i,.4+rnd(i)*1.6,()=>{
        path('M-8 -3Q0 -9 8 0Q3 8 -8 -3Z',['#fbc247','#ff8e2a','#bb3419'][i%3]);line(-7,-3,7,0,'#5d261858')}))},
    dots(){
      sky('#6629b3','#f43889','#ff915f');sun(128,122,75,'#ff247988');
      for(let j=0;j<22;j++)each(44,i=>dot(12*i,11*j,2.2+1.4*sin(j*.25),'#3d065452'));
      skyline(260,19,'#321d62','#f9a2bf');
      local(loop(649-t*63,720)-273,0,0,1,()=>{
        path('M-710 38Q-360 277 0 38Q360 277 720 38M-710 49Q-360 288 0 49Q360 288 720 49',null,'#19214b',5);
        for(let i=-18;i<19;i++)line(i*40,44+114*(1-(Math.abs(i)/9-1)**2),i*40,246,'#261b58',3);
        for(const x of [-30,30]){rect(x-8,18,19,228,'#45e8ff');rect(x-12,15,18,228,'#161441')}
        for(const y of [23,87,141])rect(-30,y,60,13,'#171a40')});
      rect(0,253,480,123,'#101030');rect(0,234,480,15,'#20bddb');
      each(24,i=>{const x=loop(rnd(i)*627-430*t,627)-105;line(x,rnd(i+8)*125+233,x+30+rnd(i+13)*120,rnd(i+8)*125+232,i%2?'#ff3a91':'#8afafe',2+i%4)});
      local(229+34*sin(t*1.24),228+2*sin(t*11),-.09+.024*sin(t*1.5),1,()=>{
        oval(0,70,186,14,'#df347e');rect(-65,-102,60,28,'#130d26');rect(-61,-99,52,17,'#ffeba8');
        path('M-168 -26L-110 -40L-78 -79L29 -79L95 -30L153 -24L185 3L178 42H-169Z','#30f3fd','#fe2394',13);
        path('M-172 -32L-115 -46L-83 -85L24 -85L88 -37L152 -29L177 0L174 42H-176Z',vert(-76,41,'#fff86b','#ffb523','#ed5b17'),'#140d28',6);
        path('M-95 -39L-73 -74H16L65 -39Z','#132347','#211030',3);
        path('M-76 -45L-55 -72H-36L-60 -45ZM0 -44L15 -72L27 -62L11 -44Z','#35e5ff');
        line(-27,-74,-27,-39,'#ffbf20',7);line(-171,16,169,16,'#1e0b23',6);
        each(11,i=>rect(-64+i*12,-24+i%2*11,12,11,'#151231'));
        for(const x of [-111,104])wheel(x,37,31,t*8,7,'#110f28','#fffdb0');
        rect(138,-15,33,14,'#fffbd9');glow(164,-9,31,'#ffffa9');rect(-172,-23,22,19,'#ff3460')})},
    blocks(){
      sky('#110c31','#384994','#f47c55');stars();
      sun(358,106,58,'#ff655577');
      skyline(245,5,'#121134','#75edff');
      for(const x of [62,288,419])rect(x,0,9,244,'#0b0b24');
      rect(-12,229,530,145,vert(229,360,'#0c1122','#38214d','#090e24'));
      line(0,241,480,241,'#ff3d8c',5);glow(302,240,134,'#f937915a');
      each(35,i=>dot(loop(rnd(i)*490+2*t,490),259+rnd(i+4)*103,3+rnd(i)*5,i%3?'#36ebff53':'#f1478469'));
      local(215,178,.15*sin(t*1.8)-.33,1,()=>{
        const gold=linear(-44,0,70,0,'#703114','#ffba27','#fff693','#c05e1b','#fbe470');
        const horn='M-101 -122C-26 -162 -48 -81 -45 -40L-45 65C-45 153 54 149 54 73L54 24';
        path(horn,null,'#2e132d',41);path(horn,null,gold,34);
        path('M-93 -124Q-37 -145 -52 -87L-52 69C-49 137 38 137 45 72',null,'#fff0a9',4);
        path('M-112 -131L-87 -137L-84 -108L-123 -104Z','#171028','#ffb447',3);
        path('M27 79C33 9 1 -22 -16 -40L146 -40Q82 -15 73 80Z',linear(14,0,110,0,'#fdcd43','#95451a','#ffcf36','#fffba0','#bb591e'),'#24112f',4);
        oval(65,-41,83,39,vert(-83,-7,'#4e1520','#140f1a','#d1711f'),'#fadd66',8);
        oval(67,-42,88,45,null,'#fff3ac',2);line(-29,-91,-29,85,'#6a261b',4);
        each(7,i=>{const y=-81+i*23;
          line(-44,y,-77,y+8,'#e3ad37',6);dot(-74+5*sin(t*6+i*3),y+5,9,'#fff1d2','#9a571e',4)});
        for(const y of [-86,83])rect(-69,y,45,7,gold);
        glow(48,-81,38,'#ffda5bd2');glow(-58,97,24,'#ffcc6b93');
        each(5,i=>{
          const u=loop(t*.54+i/5,1);
          path(`M${20+i*18} -51q${48*sin(t+i)} -44 13 -79t39 -109`,null,'#fcf8db19',6+u*9)})})},
    hex(){
      sky('#150e42','#7c44b4','#f28773','#fadb99');clouds(69,'#ffceba82',1.6);
      skyline(315,-4,'#452766','#ec9567');
      const z=cos(t*.8);
      for(const j of [-1,1])local(240+j*(137+26*z),0,0,1,()=>{
        rect(-37,-12,74,390,'#2f1942');
        each(8,i=>{
          const y=i*54-15;
          rect(-28,y,56,43,'#583668');
          line(-29,y,29,y+44,'#201337',7);line(29,y,-29,y+44,'#201337',7);
          rect(-41,y-6,82,6,'#e95a24');dot(32,y-3,3,'#ffdad9');glow(32,y-3,14,'#f73a43')});
        for(const y of [69,212]){rect(-84,y,168,17,'#27143b');rect(-84,y,168,4,'#d87628');each(13,i=>line(i*12-77,y-16,i*12-77,y,'#331840',2));rect(-84,y-16,168,3,'#331840')}});
      local(240,154+21*cos(.9*t),0,1,()=>{
        for(const j of [-1,0,1]){
          const x=38*j;
          path(`M${x-14} 93L${x} ${219+26*sin(t*32+j)}L${x+17} 93Z`,vert(101,211,'#fffdb1','#ff9326','#f0405300'));
          glow(x,123,65,'#ffbd35');rect(x-13,79,26,24,'#271334')}
        for(const j of [-1,1])local(j*38,26,0,1,()=>{
          path('M-14 63V-39L0 -79L14 -39V63Z',linear(-14,0,14,0,'#fca621','#f24925','#6e1e3b'),'#210f34',3);
          rect(-14,-18,28,9,'#31193f');rect(-14,44,28,6,'#31193f')});
        path('M-27 46V-65Q-26 -95 0 -131Q26 -95 27 -65V46L64 89H-64Z',linear(-24,0,27,0,'#ffbe70','#fff2c6','#c5bdd3','#7365a3'),'#2b173e',3);
        path('M-26 -72L-12 -86H12L26 -72L11 -60L0 -64L-12 -60Z','#1b1233');
        rect(-26,-37,52,11,'#ef4324');rect(-12,-5,24,62,'#867798');rect(-9,-2,18,55,'#ead7ce');
        line(-22,40,-54,83,'#ff5926',7);line(22,40,54,83,'#ff5926',7)});
      each(41,i=>{const u=loop(i/41+t*.52,1);glow(238+sin(i)*212*u,285+65*u+sin(i*4)*25,23+u*71,i%2?'#fbddc5ac':'#fe823b99')});
      rect(0,332,490,30,'#140e23');each(22,i=>line(23*i,336,23*i-12,357,'#eaaa2a',9))},
    code(){
      sky('#051729','#07756d','#30d8ae');skyline(226,10,'#103341','#acfbd3');
      for(const j of [-1,1])local(240+j*211,0,0,1,()=>{
        rect(-59,0,119,364,'#101527');
        each(7,i=>{rect(-56,i*56,100,40,'#133148');line(-52,i*56,46,i*56,i%2?'#66fbc5':'#fe5769',3)});
        rect(-11,33,33,125,'#32d6b0');each(9,i=>rect(-8,45+i*12,19,6,'#092825'))});
      rect(0,257,480,124,vert(257,375,'#093b4b','#081321'));
      each(50,i=>{const x=rnd(i)*500;line(x,267,x+(x-225)*.46,368,i%3?'#28ecc239':'#f82a5a55',1+i%6)});
      local(231+29*sin(t*.62),168+16*sin(t*1.27),.09*cos(t*1.12),1,()=>{
        path('M-78 -45L-142 -147L-169 -180M86 -67L123 -119L210 -192',null,'#051925',18);
        for(const j of [-1,1])local(j*107,0,0,1,()=>{
          rect(-29,-47,58,96,vert(-45,49,'#91b3ac','#213744','#050c17'));
          rect(-21,-29,42,66,'#0b1929');each(7,i=>rect(-15,-25+i*9,30,4,i%2?'#2a5159':'#68cbba'))});
        dot(0,0,107,linear(-65,-76,70,79,'#e3edb5','#65878d','#172837','#07111b'),'#0c1c25',6);
        dot(0,0,89,'#092130','#447e7b',5);
        each(46,i=>local(0,0,i*tau/46+t*.3,1,()=>line(0,-86,0,-79,i%4?'#4e8580':'#b6ffe1',3)));
        dot(0,0,72,'#000d1a','#69ffc1',3);
        local(12*sin(t*1.5),4*cos(t*2),t*.3,1,()=>{
          const r=39+11*sin(t*3);
          each(10,i=>local(0,0,i*tau/10,1,()=>path(`M-13 -55L16 -56L43 -23L17 ${-r}L-14 ${-r}`,'#1a414d','#457677',1)));
          dot(0,0,r,radial(-5,5,r,'#0e101f','#062634','#12d291'),'#73ffcf',2);
          dot(0,0,r*.46,'#001623');dot(-12,-16,6,'white');glow(-9,-13,28,'#80ffdb')});
        dot(73,47,5,'#ff3f4f');glow(73,47,24,'#ff2344');
        path('M-58 -16Q-31 -87 43 -40',null,'#dcfff885',8)});
      each(140,i=>{const x=rnd(i)*520,y=loop(rnd(i+9)*420+t*(192+i),420)-45;
        line(x,y,x-7,y+26,'#bbffe969',.74);if(i%4===2)oval(x,277+i%75,4+5*cos(i+t*3)**2,2,null,'#74e6bf80')})},
    trail(){
      sky('#19103d','#ae245e','#ff6653','#102246');sun(305,133,71,'#fc264e9e');
      skyline(199,5,'#49204b','#fe8d6b');skyline(242,21,'#141337','#71d3e5');
      rect(0,199,480,176,vert(199,363,'#451232','#1c1e46','#121326'));
      const vp=250+60*sin(.65*t);
      each(58,i=>{
        const z=loop(i*.138+.71*t,1)**2,x=vp+(rnd(i)-.5)*985*z,y=197+z*212;
        line(x,y,x+(x-vp)*.26,y+z*55,i%3?'#f82d5560':'#33cdde82',1+z*3)});
      for(const j of [-1,1]){
        const dx=vp+j*440;
        line(vp,197,dx,280,'#e22854',6);line(vp,197,dx,292,'#853775',6);
        each(7,i=>{
          const z=loop(i/7+t*.41,1)**2;
          const x=vp+j*410*z;
          line(x,200+z*86,x,195-z*310,'#0d132d',2+8*z);
          line(x,195-z*310,x-j*125*z,198-272*z,'#aff8ff',2+9*z);
          glow(x,199-z*309,19*z+.1,'#45ebff')})}
      local(235+35*sin(.88*t),230+2*cos(12*t),.05*sin(t),1,()=>{
        oval(0,59,169,28,'#0b0d20');
        for(const j of [-1,1]){
          rect(j*115-23,12,46,61,'#080616');
          path(`M${j*113} 6L${j*163} 177L${j*62} 177L${j*64} 6Z`,vert(23,149,'#fd2553c0','#cf24490a'))}
        path('M-143 34L-148 -7L-113 -28L-78 -77H79L119 -24L151 -4L141 45L110 55H-117Z',vert(-77,53,'#adffff','#0c7d96','#37d3d1','#153555','#101433'),'#0a0c26',4);
        path('M-104 -28L-74 -68H74L104 -28Z','#100f29','#091321',3);
        each(4,i=>line(-81-i*5,-61+i*10,82+i*5,-61+i*10,'#6a375e',3));
        rect(-125,-2,250,28,'#180d28');rect(-36,9,72,25,'#0c1025');
        rect(-24,15,48,16,'#d8bab2');rect(-13,20,26,3,'#16132b');
        for(const j of [-1,1]){
          rect(j*91-35,4,70,12,'#ff163d');line(j*62,9,j*117,9,'#ffdad4',4);
          glow(j*91,9,62,'#ff104890');
          dot(j*84,46,12,'#080919','#92c1ca',3);dot(j*84,46,7,'#ff633b');glow(j*84,46,27,'#fa6c48')}
        rect(-130,-35,260,9,'#10102d');rect(-130,-35,260,3,'#59fff4')})},
    speed(){
      sky('#110f1d','#593547','#d57348','#28192a');
      for(let i=0;i<4;i++){
        const x=30+i*116;
        rect(x,31,99,109,vert(32,141,'#ec9b56','#fff4bb'));
        rect(x+43,31,7,110,'#3d2c36');rect(x,78,99,8,'#462735');
        path(`M${x} 140h99l-133 227h-150Z`,vert(140,360,'#ffce7955','#f099530e'))}
      local(76,28,.16*sin(t*1.27),1,()=>{
        path('M0 -45L-27 91H28Z',null,'#1e1824',4);
        rect(-34,90,68,193,linear(-34,0,35,0,'#140f1a','#562e29','#211421'));
        for(const y of [93,241,264])rect(-34,y,68,8,'#281e2b')});
      for(const x of [122,384])rect(x,207,14,150,'#181524');
      each(4,i=>{line(-9,197+42*i,491,244+33*i,i%2?'#2f344e':'#b83929',9);line(-9,194+42*i,491,241+33*i,'#fff7cc92',2)});
      function glove(x,y,a,s,flip){
        local(x,y,a,s,()=>{
          c.scale(flip,1);
          path('M-26 -63L-8 -302L25 -62',null,'#292131',3);
          path('M-34 -101L32 -101L41 -33Q72 46 36 84Q-4 108 -49 78Q-76 51 -42 3Z',linear(-59,8,60,-19,'#521229','#b81324','#f04724','#9e111b','#441023'),'#2b1323',4);
          path('M-32 -95H32L39 -48L-37 -44Z','#301628','#fb6e3e',3);
          path('M-18 -84L18 -87L21 -57L-16 -55Z','#f2daba');
          each(5,i=>line(-10,-78+i*4,13,-80+i*4,'#6d3337',1.4));
          path('M37 -29Q62 -18 64 12Q66 46 38 50L7 24Q14 -4 37 -29Z',linear(24,-16,53,40,'#f44427','#8b0f23','#350f1d'),'#591425',3);
          path('M-38 8Q-1 23 43 54M-42 -26L-29 -22M-45 -13L-33 -9',null,'#661321',3);
          path('M-38 65Q-60 42 -38 17M37 -14Q53 -9 52 6',null,'#ffae7794',6);
          each(15,i=>line(-38+i*4.7,-36,-36+i*4.7,-33,'#ed9d65',1.3))})}
      glove(315+22*sin(2*t),181,-.27+.12*sin(2*t),.9,-1);glove(202+27*sin(2*t-.36),204,.17+.14*sin(2*t),1.15,1);
      each(105,i=>dot(loop(rnd(i)*510-t*3,510),loop(i*113+sin(i+t)*6-t*8,370),.5+rnd(i+1)*1.6,'#ffe5b180'))},
    sea(){
      sky('#1766ab','#3ebadc','#fcffd8','#fec476');clouds(48,'#fff8e6df',2);sun(363,106,43);
      local(335+16*sin(.27*t),0,0,1,()=>{
        path('M-16 256C-5 98 110 46 122 149L170 86V277H104C110 135 39 143 23 258Z','#247582');
        path('M-10 223Q16 104 84 119L72 148L43 153Z','#499a74')});
      sea(239,'#319dac','#0e789b','#083965');
      local(220+23*sin(.41*t),222+7*sin(t*2),.078*sin(t*1.7),1,()=>{
        path('M-129 -2Q-24 30 148 -12L112 39Q-22 68 -99 43Z',vert(2,52,'#c46432','#8b3925','#401f27'),'#351d25',4);
        path('M-113 11Q-4 41 134 0M-100 31Q-15 60 120 22',null,'#ffce6d',3);
        each(11,i=>dot(-84+i*19,33-12*(i/10)**2,4,'#231f2e','#ed9954',1.4));
        line(83,6,188,-44,'#42252b',5);
        path('M-128 -8L-69 -128L16 -180L175 -39M12 -150L-99 -5M13 -152L102 0',null,'#472634',1.6);
        for(const [x,y,s] of [[-69,-133,.73],[14,-178,1]]){
          line(x,y,x,17,'#422430',6);
          path(`M${x} ${y}q-29 ${9*sin(t*4)} -57 -1l16 13 41 2Z`,'#d93e28');
          for(let i=0;i<2;i++)local(x,y+(25+i*66)*s,0,s,()=>{
            line(-63,0,61,0,'#603134',4);
            const d=7*sin(t*3+i);
            const sail=`M-55 1H51Q${70+d} 23 53 62Q7 50 -60 63Q-40 24 -55 1`;
            path(sail,linear(-55,4,49,14,'#e7aa56','#fffce1','#ffffee','#ffd387'),'#b88a51',1);
            each(6,k=>path(`M${-52+16*k} 2q${15+d} 22 0 55`,null,'#a95b292e',1.5))})}
        path('M83 -106Q113 -70 155 -42L86 -23Q105 -56 83 -106Z','#fff0bd','#ca955a',2)});
      birds(68,106,3);birds(304,87,3);
      each(4,i=>{
        const p=new Path2D();p.moveTo(-20,420);
        for(let x=-21;x<511;x+=3)p.lineTo(x,278+i*26+10*sin(x*.03+t*(2+i*.5))+4*sin(x*.092+t*4));
        p.lineTo(520,427);path(p,['#1ebeb8','#117d9b','#0d5578','#073651'][i],'#b9fff2',3)});
      each(44,i=>{const u=loop(i*.257+t*.9,1);dot(317+u*82+sin(i)*26,277+61*u*u-74*u*rnd(i),1+2*rnd(32+i),'#dcfff0')})}
  };
  return (ctx,key,seconds)=>{
    c=ctx;t=seconds;c.save();
    c.setTransform(c.canvas.width/480,0,0,c.canvas.height/360,0,0);
    c.lineJoin='round';c.lineCap='round';
    try{scenes[key]()}finally{c.restore()}
  }
})();
