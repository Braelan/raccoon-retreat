/* Original canvas artwork and browser shell. No downloads or game engine required. */
(()=>{
'use strict';
const {Game,LEVELS,POS,DECK,onDeck,distance}=Retreat;
const $=id=>document.getElementById(id),canvas=$('game'),ctx=canvas.getContext('2d',{alpha:false});
const backdrop=document.createElement('canvas');backdrop.width=1280;backdrop.height=720;const bg=backdrop.getContext('2d');
let game=null,mode='menu',selected='water',previousMode='menu',last=0,clock=0,toastUntil=0,effects=[],mouse={x:-999,y:-999},soundOn=false,audio=null,quality='full',frameAverage=16,slowFrames=0,paintCount=0,lastHud=0;
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
const touchControls=matchMedia('(pointer: coarse)').matches;
let saved={unlocked:0,best:0,difficulty:'classic'};try{saved={...saved,...JSON.parse(localStorage.getItem('raccoon-retreat-v1')||'{}')};}catch{}
$('difficulty').value=['cozy','classic','sneaky'].includes(saved.difficulty)?saved.difficulty:'classic';
function save(){try{localStorage.setItem('raccoon-retreat-v1',JSON.stringify(saved));}catch{}}
let seed=429;function rand(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;}
function ellipse(g,x,y,rx,ry,color){g.beginPath();g.ellipse(x,y,rx,ry,0,0,Math.PI*2);g.fillStyle=color;g.fill();}
function path(g,points,color,stroke,width=1){g.beginPath();g.moveTo(points[0][0],points[0][1]);for(let i=1;i<points.length;i++)g.lineTo(points[i][0],points[i][1]);g.closePath();if(color){g.fillStyle=color;g.fill();}if(stroke){g.strokeStyle=stroke;g.lineWidth=width;g.stroke();}}
function round(g,x,y,w,h,r,color,stroke){g.beginPath();g.roundRect(x,y,w,h,r);if(color){g.fillStyle=color;g.fill();}if(stroke){g.strokeStyle=stroke;g.lineWidth=1.5;g.stroke();}}
function line(g,x1,y1,x2,y2,color,width=1){g.beginPath();g.moveTo(x1,y1);g.lineTo(x2,y2);g.strokeStyle=color;g.lineWidth=width;g.lineCap='round';g.stroke();}
function label(g,text,x,y,color='#f7eed0',size=12){g.font=`500 ${size}px "Segoe UI",sans-serif`;g.textAlign='center';g.textBaseline='middle';g.fillStyle=color;g.fillText(text,x,y);}
function pill(text,x,y,color='#233e2edb',fg='#f1e7c9',size=10){ctx.font=`600 ${size}px "Segoe UI",sans-serif`;const w=ctx.measureText(text).width+23;round(ctx,x-w/2,y-11,w,23,6,color);label(ctx,text,x,y+1,fg,size);}
function pine(g,x,y,s,color='#294e3d'){
  g.save();g.translate(x,y);g.scale(s,s);line(g,0,-5,0,14,'#685d3c',7);path(g,[[0,-124],[-28,-69],[-15,-73],[-43,-33],[-27,-37],[-53,1],[-19,0],[0,7],[38,1],[52,-4],[27,-41],[40,-35],[13,-77],[27,-72]],color);path(g,[[0,-124],[-4,-72],[-16,-39],[-6,-41],[-22,0],[0,7],[38,1],[15,-7],[8,-38],[19,-35],[4,-77],[13,-77]],'#ffffff08');g.restore();
}
function bush(g,x,y,s,color='#3d6543'){g.save();g.translate(x,y);g.scale(s,s);ellipse(g,0,3,34,13,'#28493625');ellipse(g,-19,-1,20,17,color);ellipse(g,3,-8,25,23,color);ellipse(g,25,2,20,15,color);ellipse(g,-7,-15,13,11,'#ffffff0a');g.restore();}
function fence(g,x,y,n){for(let i=0;i<n;i++){const px=x+i*34;path(g,[[px,y],[px,y-43],[px+5,y-49],[px+10,y-43],[px+10,y]],'#b3ab7b');}round(g,x-5,y-35,n*34-10,7,1,'#b8b17e');round(g,x-5,y-16,n*34-10,6,1,'#aca775');}
function windowArt(x,y,w,h){round(bg,x-4,y-4,w+8,h+8,3,'#f5dc9d');round(bg,x,y,w,h,1,'#435d55');const gr=bg.createLinearGradient(x,y,x+w,y+h);gr.addColorStop(0,'#e8c581');gr.addColorStop(1,'#f5e6ab');round(bg,x+3,y+3,w-6,h-6,0,gr);line(bg,x+w/2,y+2,x+w/2,y+h-2,'#eee0ae',4);line(bg,x+2,y+h/2,x+w-2,y+h/2,'#eee0ae',4);path(bg,[[x+3,y+3],[x+12,y+3],[x+3,y+h-6]],'#fff6cd37');round(bg,x-10,y+h+3,w+20,7,2,'#e4d193');}
function drawBackground(level=4){
  seed=429;const g=bg;let sky=g.createLinearGradient(0,0,0,330);sky.addColorStop(0,'#a8c3b2');sky.addColorStop(.5,'#c4d1aa');sky.addColorStop(1,'#dad4a3');g.fillStyle=sky;g.fillRect(0,0,1280,720);
  ellipse(g,836,89,35,35,'#f7e8ab');ellipse(g,836,89,49,49,'#f7e8ab18');
  path(g,[[420,221],[539,116],[599,163],[684,83],[769,160],[839,121],[914,184],[1025,106],[1119,163],[1224,131],[1280,174],[1280,322],[430,310]],'#75998a');
  path(g,[[390,267],[512,196],[599,224],[703,178],[807,232],[891,187],[997,235],[1090,184],[1210,224],[1280,196],[1280,331],[390,332]],'#5e8b7b');
  for(let i=0;i<44;i++)pine(g,515+i*18,257+Math.sin(i)*9,.35+rand()*.25,i%3?'#557d66':'#628671');
  const lake=g.createLinearGradient(0,245,0,405);lake.addColorStop(0,'#85b6b0');lake.addColorStop(.6,'#91bbb0');lake.addColorStop(1,'#adc6ac');path(g,[[529,252],[1280,246],[1280,368],[1151,398],[1004,363],[874,371],[790,334],[645,338],[520,303]],lake);
  for(let i=0;i<63;i++){let x=570+rand()*700,y=258+rand()*100;line(g,x,y,x+10+rand()*56,y,'#dce6c047',1+rand());}
  path(g,[[470,277],[611,318],[761,324],[875,354],[1007,350],[1150,381],[1280,357],[1280,434],[468,426]],'#bdc29b');
  const lawn=g.createLinearGradient(0,310,0,720);lawn.addColorStop(0,'#739367');lawn.addColorStop(.5,'#83a06b');lawn.addColorStop(1,'#637e50');path(g,[[0,295],[198,287],[464,310],[669,334],[826,361],[1002,356],[1127,388],[1280,372],[1280,720],[0,720]],lawn);
  ellipse(g,617,526,480,140,'#aec17d19');ellipse(g,839,412,223,43,'#c8d69b13');
  // A winding gravel walk connects the porch, supper, and the garden gate.
  g.beginPath();g.moveTo(350,337);g.bezierCurveTo(374,408,520,416,555,478);g.bezierCurveTo(604,558,521,627,432,739);g.strokeStyle='#bbc19a';g.lineWidth=65;g.lineCap='round';g.stroke();g.strokeStyle='#d0cc9f';g.lineWidth=48;g.stroke();
  for(let i=0;i<67;i++){let t=rand(),x=350+200*Math.sin(t*2.1),y=350+t*360;if(y>500)x-=Math.max(0,y-555)*.5;ellipse(g,x+(rand()-.5)*36,y,1+rand()*3,.7+rand(),i%3?'#aaa98760':'#ede0b060');}
  for(let i=0;i<650;i++){const x=rand()*1280,y=358+rand()*361;if(x>315&&x<610&&y<615)continue;const c=i%3?'#496e4140':'#d7da9b35';line(g,x,y,x+rand()*4-2,y-2-rand()*4,c,.8);}
  // Far woodland and layered evergreens frame a clear play area.
  for(let i=0;i<15;i++){let x=1045+i*23,y=225+(i%4)*35;pine(g,x,y,.9+rand()*.8,i%2?'#365e47':'#416c50');}
  for(let i=0;i<7;i++)pine(g,-30+i*29,180+(i%3)*48,1.5+rand()*.6,i%2?'#365e45':'#2e533f');
  fence(g,25,369,5);fence(g,1065,439,7);bush(g,92,371,1.1);bush(g,1171,454,1.2,'#527449');
  // The little clapboard house.
  ellipse(g,309,340,206,37,'#324f3830');path(g,[[141,166],[381,166],[431,204],[431,315],[381,343],[141,311]],'#b8a46e');path(g,[[141,166],[381,166],[381,325],[141,300]],'#e1cb8d');path(g,[[381,166],[431,204],[431,315],[381,343]],'#b4a26d');
  for(let y=178;y<307;y+=16){line(g,144,y,377,y+10,'#9c925d55',1);line(g,385,y+11,428,y+38,'#837a4e40',1);}
  path(g,[[115,174],[247,83],[398,104],[448,197],[382,183],[139,177]],'#263f37');path(g,[[116,164],[247,74],[394,95],[439,184],[377,170],[142,166]],'#41635b');path(g,[[247,74],[394,95],[439,184],[377,170]],'#36584d');line(g,119,165,247,78,'#a5b295',5);line(g,247,78,378,169,'#96a78b',4);
  for(let i=1;i<6;i++)line(g,146+i*14,154-i*9,369-i*3,162-i*3,'#294d4340',1);
  path(g,[[318,94],[318,54],[340,55],[342,101]],'#b4a77b');round(g,313,50,34,8,2,'#d5c596');
  windowArt(166,207,47,57);windowArt(249,207,47,57);windowArt(396,230,21,41);
  round(g,325,234,50,95,4,'#ede0a8');round(g,331,240,38,85,2,'#527b64');round(g,337,247,26,31,2,'#d7cb88');line(g,350,247,350,278,'#57735a',2);line(g,337,263,363,263,'#57735a',2);ellipse(g,362,295,2.2,2.2,'#f1d69b');
  path(g,[[309,325],[388,329],[401,345],[311,343]],'#c9b682');path(g,[[311,343],[401,345],[402,352],[312,351]],'#b1a173');path(g,[[319,351],[393,351],[398,360],[317,360]],'#ccc08e');
  round(g,307,227,7,95,1,'#dacc98');round(g,385,236,6,91,1,'#dacc98');path(g,[[302,231],[342,202],[396,232]],'#466c56');line(g,302,232,396,234,'#ddcf9d',4);
  round(g,288,282,18,18,2,'#897a51');bush(g,297,279,.4,'#53764c');ellipse(g,292,271,2,2,'#edc181');ellipse(g,303,268,2,2,'#e6a677');
  round(g,217,286,51,18,2,'#8e764f');for(let i=0;i<5;i++){bush(g,219+i*10,284,.16,'#5c8153');ellipse(g,219+i*10,277+Math.sin(i)*3,2.3,2.3,i%2?'#efc89a':'#d3d6a1');}
  // Garden shed: interactive from night three onward.
  ellipse(g,981,362,110,21,'#38513b26');path(g,[[921,263],[1035,269],[1070,296],[1070,353],[1030,374],[921,357]],'#9d9f77');round(g,922,271,110,87,0,'#c2bd8b');path(g,[[1032,271],[1070,296],[1070,353],[1032,372]],'#929776');for(let i=0;i<8;i++)line(g,930+i*13,275,930+i*13,357,'#838b6440',1);path(g,[[905,279],[972,224],[1041,237],[1082,300],[1028,284]],'#4b6559');path(g,[[905,279],[972,224],[1032,284]],'#557668');line(g,908,279,973,228,'#c4c09a',4);line(g,973,228,1032,284,'#c4c09a',4);round(g,972,298,45,65,1,'#7d8b6a');round(g,980,306,29,50,1,null,'#acb28b');line(g,985,311,1007,349,'#acb28b',2);round(g,1002,323,9,4,1,'#dfcb82');round(g,938,299,24,27,1,'#e1d2a0');round(g,941,302,18,21,1,'#64847a');line(g,950,303,950,322,'#d6d0a2',2);round(g,938,339,24,7,2,'#9b9367');bush(g,1047,374,.7,'#5e7c4c');
  // Bird-feeder pole, dog bowl, and a distant landing dock.
  line(g,801,391,801,296,'#7b7951',7);line(g,801,297,839,297,'#7b7951',5);line(g,837,297,837,313,'#827c56',2);
  path(g,[[675,317],[713,321],[727,344],[685,338]],'#a4a57f');for(let i=0;i<5;i++)line(g,680+i*7,320,690+i*7,338,'#7b896c',1);line(g,681,334,681,348,'#7e8c6d',3);line(g,720,342,720,356,'#7e8c6d',3);
  // Pebbles, reeds, flowers, and foreground texture.
  for(let i=0;i<20;i++){let x=620+i*24,y=338+Math.sin(i*.7)*14;ellipse(g,x,y,4+rand()*4,2+rand()*2,'#9aa68c');}
  for(let i=0;i<14;i++){let x=636+rand()*95,y=345+rand()*14;line(g,x,y,x-3+rand()*5,y-14-rand()*14,'#7e9268',1.5);}
  bush(g,46,581,1.35,'#496b43');bush(g,83,622,1.2,'#4f7147');bush(g,1195,668,1.6,'#3e6441');bush(g,1244,579,1.25,'#54754b');
  for(let i=0;i<80;i++){let side=i%2,x=side?1040+rand()*235:rand()*215,y=598+rand()*125;if(!side&&y<620)x*=.6;line(g,x,y,x-2,y-7-rand()*9,'#52794c',1);ellipse(g,x-2,y-9-rand()*7,1.7+rand(),2,i%3?'#d8cfa0':'#d6a89a');}
  // A hand-painted grain is baked once, never calculated per frame.
  for(let i=0;i<11000;i++){g.fillStyle=i%2?'#fff8d605':'#132c2605';g.fillRect(rand()*1280,rand()*720,1+rand()*2,1+rand()*2);}
}
function drawCat(x,y,s=1,face=1,state='walking',t=0){
  ctx.save();ctx.translate(x,y);ctx.scale(s,s);ellipse(ctx,0,4,24,7,'#294b3235');let bob=state==='walking'||state==='returning'?Math.sin(t*10)*1.4:0;ctx.translate(0,bob);ctx.scale(face,1);
  ctx.beginPath();ctx.moveTo(-12,-11);ctx.bezierCurveTo(-38,-16,-34,-45,-24,-35);ctx.strokeStyle='#b77743';ctx.lineWidth=9;ctx.lineCap='round';ctx.stroke();ctx.beginPath();ctx.moveTo(-27,-31);ctx.lineTo(-28,-36);ctx.strokeStyle='#e8c28a';ctx.lineWidth=7;ctx.stroke();
  ellipse(ctx,-1,-13,19,13,'#cf965c');round(ctx,-12,-8,7,14,3,'#d5a371');round(ctx,8,-8,7,14,3,'#e6c294');ellipse(ctx,13,-15,9,12,'#ecd0a0');
  let eat=state==='eating'?6+Math.sin(t*9):0;ctx.translate(0,eat);path(ctx,[[2,-28],[1,-43],[13,-36],[23,-40],[28,-23]],'#d7a267');path(ctx,[[5,-33],[5,-40],[11,-35]],'#d7a29b');path(ctx,[[20,-35],[23,-38],[25,-30]],'#d7a29b');ellipse(ctx,16,-25,15,13,'#e5b57a');ellipse(ctx,23,-20,8,7,'#f0dbb7');
  if(state==='eating'){line(ctx,13,-26,18,-25,'#493c2d',1.6);line(ctx,25,-26,28,-27,'#493c2d',1.6);}else{ellipse(ctx,14,-27,2,2.8,'#394b37');ellipse(ctx,26,-27,1.8,2.4,'#394b37');ellipse(ctx,14.5,-28,0.6,.8,'#fff4cf');}
  ellipse(ctx,27,-20,2,1.3,'#aa7c6c');line(ctx,24,-17,28,-16,'#9d7c54',.8);line(ctx,24,-20,35,-22,'#f7e4ba',.7);line(ctx,24,-18,35,-17,'#f7e4ba',.7);line(ctx,10,-34,12,-30,'#b3814e',2);line(ctx,16,-36,17,-32,'#b3814e',2);ctx.restore();
}
function drawRaccoon(x,y,s=1,face=-1,state='walking',t=0){
  ctx.save();ctx.translate(x,y);ctx.scale(s,s);ellipse(ctx,0,5,30,8,'#29443344');let walk=state==='walking'||state==='retreat';ctx.translate(0,walk?Math.sin(t*9)*1.3:0);ctx.scale(face,1);
  ctx.save();ctx.translate(-17,-14);ctx.rotate(-.45+Math.sin(t*1.8)*.06);round(ctx,-36,-10,42,18,9,'#b0b1a0');for(let i=0;i<4;i++)round(ctx,-30+i*10,-10,5,18,2,'#575f58');ctx.restore();
  ellipse(ctx,-1,-15,23,17,'#8b978b');ellipse(ctx,3,-21,19,13,'#a6afa0');let step=walk?Math.sin(t*9)*3:0;round(ctx,-15,-7+step*.3,9,13,4,'#4f5c52');round(ctx,9,-7-step*.3,9,13,4,'#48554e');
  let busy=state==='busy'?Math.sin(t*8)*1.4:0;ctx.translate(0,busy);ellipse(ctx,9,-39,8,9,'#667568');ellipse(ctx,31,-39,8,9,'#667568');ellipse(ctx,9,-39,4,5,'#d2c7ab');ellipse(ctx,31,-39,4,5,'#d2c7ab');ellipse(ctx,21,-27,22,19,'#c4c9b7');ellipse(ctx,7,-26,10,8,'#c4c9b7');ellipse(ctx,36,-26,10,8,'#c4c9b7');
  ctx.save();ctx.translate(13,-28);ctx.rotate(.16);ellipse(ctx,0,0,10,7,'#3d4b44');ctx.restore();ctx.save();ctx.translate(29,-28);ctx.rotate(-.2);ellipse(ctx,0,0,10,7,'#3d4b44');ctx.restore();
  ellipse(ctx,14,-28,2.3,2.8,'#e2d9b6');ellipse(ctx,30,-28,2.2,2.6,'#e2d9b6');ellipse(ctx,14.5,-28,1.4,2.1,'#273830');ellipse(ctx,30.5,-28,1.4,2,'#273830');ellipse(ctx,15,-29,0.7,.7,'#fff4cf');ellipse(ctx,31,-29,.7,.7,'#fff4cf');
  ellipse(ctx,23,-18,11,8,'#e4dfc6');path(ctx,[[18,-20],[26,-20],[23,-16]],'#3c4a41');ctx.beginPath();ctx.moveTo(23,-16);ctx.quadraticCurveTo(27,-12,30,-16);ctx.strokeStyle='#61715d';ctx.lineWidth=1;ctx.stroke();line(ctx,8,-35,16,-36,'#eff0d5',2);line(ctx,27,-36,34,-35,'#eff0d5',2);line(ctx,10,-19,2,-21,'#e6e3c9',.7);line(ctx,11,-17,2,-16,'#e6e3c9',.7);ctx.restore();
}
function drawBowl(x,y,food,color='#b59066',scale=1){ctx.save();ctx.translate(x,y);ctx.scale(scale,scale);ellipse(ctx,0,6,29,8,'#34563a25');path(ctx,[[-24,-4],[24,-4],[20,11],[-19,11]],color);ellipse(ctx,0,-4,24,9,'#e2cdb0');ellipse(ctx,0,-4,19,6,'#6c6042');if(food>0){for(let i=0;i<Math.ceil(food/8);i++){let a=i*2.4,d=3+((i*7)%13);ellipse(ctx,Math.cos(a)*d,Math.sin(a)*d*.33-4,2.4,1.8,i%2?'#a9763e':'#cda56a');}}label(ctx,'♥',0,6,'#e6d2a3',8);ctx.restore();}
function drawFeedingDeck(){
  const {left:l,right:r,top:t,bottom:b}=DECK;
  ellipse(ctx,545,548,120,28,'#29443140');
  for(const x of [l+9,r-9]){round(ctx,x-5,b-8,11,55,2,'#65543c');round(ctx,x-8,b+42,17,5,2,'#4f5035');}
  path(ctx,[[l,b],[r,b],[r,b+31],[l,b+31]],'#9a734d','#604f37',2);
  for(let x=l+8;x<r;x+=23)line(ctx,x,b+2,x,b+29,'#765c3f',1);
  round(ctx,l,t,r-l,b-t,3,'#c5a271','#725e40');
  for(let y=t+12;y<b;y+=14){line(ctx,l+2,y,r-2,y,'#9b7b52',2);for(const x of [l+8,r-8])ellipse(ctx,x,y-5,1.3,1.3,'#806746');}
  for(const x of [l+3,r-3]){line(ctx,x,t,x,t-28,'#806641',7);line(ctx,x,t-28,x+(x===l+3?10:-10),t-28,'#d2b485',3);}
  line(ctx,l+3,t-24,r-3,t-24,'#b79563',5);
  // The ramp rotates around the deck hinge; ropes show its actual moving state.
  const lift=game?.bridgeLift??0,angle=lift*Math.PI/2,dx=POS.bridgeFoot.x-POS.bridgeTop.x,dy=POS.bridgeFoot.y-POS.bridgeTop.y;
  const tip={x:POS.bridgeTop.x+dx*Math.cos(angle),y:POS.bridgeTop.y+dy*Math.cos(angle)-102*Math.sin(angle)};
  const ox=-16,oy=18,top=POS.bridgeTop;
  if(lift>.1){ctx.setLineDash([4,5]);line(ctx,top.x,top.y,POS.bridgeFoot.x,POS.bridgeFoot.y,'#e9d3a36b',2);ctx.setLineDash([]);}
  path(ctx,[[top.x+ox,top.y+oy],[top.x-ox,top.y-oy],[tip.x-ox,tip.y-oy],[tip.x+ox,tip.y+oy]],'#a97f50','#5e5037',2);
  for(let i=1;i<9;i++){const f=i/9,x=top.x+(tip.x-top.x)*f,y=top.y+(tip.y-top.y)*f;line(ctx,x+ox,y+oy,x-ox,y-oy,'#755d3c',2);}
  line(ctx,top.x-28,top.y-45,tip.x+ox,tip.y+oy,'#e6cf9c',2);line(ctx,top.x+25,top.y-44,tip.x-ox,tip.y-oy,'#e6cf9c',2);
  if(mode==='playing'){
    const moving=game.bridgeUp?lift<1:lift>0;
    pill((moving?(game.bridgeUp?'RAISING':'LOWERING'):game.bridgeUp?'RAMP UP':'RAMP DOWN')+' · B',582,588,game.bridgeUp?'#705236ef':'#294a38ed','#fff0ce',14);
    if(game.deckRaccoons.length)pill('RACCOON ON DECK · KEEP RAMP DOWN',543,365,'#8c4c35f2','#fff0ce',13);
  }
}
function drawProps(t){
  const level=game?.level??4;
  // The door glows warmly only when it is open.
  if(game?.doorOpen){round(ctx,331,240,38,85,2,'#f3d58b');const glow=ctx.createRadialGradient(350,330,1,350,340,68);glow.addColorStop(0,'#ffe2a035');glow.addColorStop(1,'#ffe2a000');ctx.fillStyle=glow;ctx.fillRect(270,305,160,90);path(ctx,[[331,240],[346,249],[346,322],[331,325]],'#466d58');}
  if(mode==='playing'){pill(game.doorOpen?'OPEN · D':'CLOSED · D',350,382,game.doorOpen?'#705d36ed':'#294a38ed','#f4e7c7',10);}
  // A shallow slide returns visitors unharmed to the woods.
  const open=game?.hatchOpen>0;ctx.save();ctx.translate(POS.hatch.x,POS.hatch.y);ellipse(ctx,0,7,58,18,'#33543a25');path(ctx,[[-49,-16],[39,-16],[52,13],[-35,18]],open?'#334b36':'#9a9568',null);if(open){path(ctx,[[-47,-16],[-42,-45],[42,-45],[39,-16]],'#b5a271');for(let i=0;i<5;i++)line(ctx,-37+i*16,-42,-40+i*16,-20,'#7d7954',1);path(ctx,[[-30,-6],[28,-9],[12,8],[-19,11]],'#526b47');line(ctx,-18,-3,3,6,'#c9bc85',3);line(ctx,3,6,22,-4,'#c9bc85',3);}else{for(let i=0;i<6;i++)line(ctx,-41+i*15,-14,-28+i*15,15,'#7a7953',1);line(ctx,-13,-7,8,-7,'#665f40',3);line(ctx,-14,-9,-14,-4,'#d1c18d',2);line(ctx,9,-9,9,-4,'#d1c18d',2);}ctx.restore();
  if(mode==='playing')pill(open?'CHUTE OPEN':game.hatchCooldown>0?`CHUTE · ${Math.ceil(game.hatchCooldown)}s`:'SOFT CHUTE · T',755,610,'#294a38d9','#ede5c3',9);
  drawFeedingDeck();drawBowl(POS.bowl.x,POS.bowl.y,game?.foodPercent??100);if(mode==='playing')pill('FEEDING DECK',531,400,'#75694aed','#fff0cb',14);
  if(level>=1){const r=game?.resources.dog;drawBowl(865,557,r?.supply??100,'#698d8d',.78);ellipse(ctx,825,550,20,6,'#35513e30');round(ctx,806,512,37,37,5,'#789a94');ellipse(ctx,824,513,19,7,'#c5d1b8');if(r?.closed){ellipse(ctx,824,511,21,7,'#8aaba2');round(ctx,819,503,11,5,2,'#d5d4ad');}else{ellipse(ctx,824,513,15,4,'#876a48');ellipse(ctx,855,536,19,6,'#96b0a2');}round(ctx,810,522,29,14,3,'#d8d8b3');label(ctx,'DOG',824,529,'#4e6a61',8);if(mode==='playing')pill(r?.closed?'COVERED · CLICK TO RESET':'DOG FOOD · COVER',831,590,'#294a38df','#e9e4c1',9);}
  if(level>=2){const r=game?.resources.shed;ellipse(ctx,1008,329,4,4,r?.closed?'#b8c77f':'#e4ae64');if(mode==='playing'){pill(r?.closed?'SHED LATCHED':'LATCH IS LOOSE!',998,396,r?.closed?'#294a38df':'#80583bdf','#efe4c5',9);if(r?.pry>0)worldBar(995,410,r.pry/(6/game.factor),'#e7bc74',66);}}
  const f=game?.resources.feeder;const fy=f?.raised>0?291:330;line(ctx,837,297,837,fy,'#b9be94',1);round(ctx,823,fy-4,28,23,2,'#c5b37b');round(ctx,827,fy,20,14,1,'#797b4e');ellipse(ctx,837,fy+13,10,4,'#d2b873');path(ctx,[[818,fy-4],[837,fy-17],[857,fy-4]],'#b57551');line(ctx,819,fy+21,855,fy+21,'#b8a170',3);ellipse(ctx,847,fy+19,4,2,'#cfbb81');if(level>=3&&mode==='playing')pill(f?.raised>0?`RAISED · ${Math.ceil(f.raised)}s`:'FEEDER · RAISE',829,429,'#294a38df','#ece1bd',9);
  if(game)for(const a of game.apples){ctx.save();ctx.translate(a.x,a.y);ellipse(ctx,0,4,9,3,'#294b3230');ellipse(ctx,-3,-3,6,7,'#d69a64');ellipse(ctx,3,-3,6,7,'#dba16c');line(ctx,0,-8,1,-13,'#665c3d',2);ellipse(ctx,5,-12,4,2,'#a9bf79');ctx.restore();if(mode==='playing')worldBar(a.x,a.y+15,1-a.eaten/4,'#e7bc74',27);}
}
function worldBar(x,y,f,c,w=44){round(ctx,x-w/2,y,w,4,2,'#1a382b66');round(ctx,x-w/2,y,w*Math.max(0,Math.min(1,f)),4,2,c);}
function drawScene(t,dt){
  ctx.drawImage(backdrop,0,0);drawProps(t);
  if(quality==='full'&&!reduced){for(let i=0;i<9;i++){let x=694+i*47+Math.sin(t*.3+i)*5,y=271+(i%3)*23;line(ctx,x,y,x+17+Math.sin(t+i)*5,y,'#eef0d13a',1);}}
  // Tiny lake residents, safely beyond the backyard.
  for(let i=0;i<2;i++){let x=758+i*35+Math.sin(t*.15)*10,y=295+i*8;ellipse(ctx,x,y,7,3,'#e8e2b8');ellipse(ctx,x+5,y-4,3,3,'#eae8ca');line(ctx,x+8,y-4,x+11,y-4,'#d4af6c',1.5);}
  if(mode==='menu'){
    drawCat(586,510,1.2,-1,'eating',t);drawRaccoon(956,563,2.25,-1,'idle',t);pill('THE UNINVITED GUEST',952,607,'#2e4d3cbd','#e4d9b7',9);
    if(!reduced){for(let i=0;i<7;i++){const x=890+Math.sin(t*.2+i*3)*126,y=460+Math.cos(t*.4+i*2)*45;ellipse(ctx,x,y,1.5,1.5,`rgba(246,229,150,${.25+Math.sin(t*2+i)*.2})`);}}
  }else if(game){
    const draws=[];
    for(const c of game.cats)if(!['home','arriving'].includes(c.state))draws.push({y:c.y,run:()=>{
      drawCat(c.x,c.y,1.07,c.face,c.state,t);
      ellipse(ctx,c.x+7*c.face,c.y-16,3,4,['#85b1a5','#d2a3b7','#c9d987','#a3b5df','#e4c06f'][c.id]);
      pill(c.state==='waiting'?`${c.name.toUpperCase()} · LET ME IN`:c.name.toUpperCase(),c.x,c.y-62-(c.id%2)*13,'#805f3ee8','#fff0ce',11);
      if(c.state==='eating')worldBar(c.x,c.y+17,c.full,'#ecd199');
    }});
    for(const r of game.raccoons)if(r.state!=='away')draws.push({y:r.y,run:()=>{
      const dx=(r.id%3-1)*7,dy=Math.floor(r.id/3)*6;drawRaccoon(r.x+dx,r.y+dy,1.15,r.face,r.state,t);
      const eating=r.state==='busy'&&r.target==='bowl';pill(eating?`${r.name.toUpperCase()} · RAID!`:r.name.toUpperCase(),r.x+dx,r.y-71-(r.id%3)*12,eating?'#8b553df2':'#314b3be5','#f0e8cf',11);
      if(r.state==='busy'&&['dog','shed'].includes(r.target)){const rr=game.resources[r.target];if(rr.closed)worldBar(r.x,r.y+16,rr.pry/((r.target==='dog'?4.3:6)/game.factor),'#e9b47a');}
    }});
    draws.sort((a,b)=>a.y-b.y);for(const d of draws)d.run();
    for(const c of game.cats)if(c.state==='home')drawCat(179+(c.id%2)*83+Math.floor(c.id/2)*11,252,.4,c.id%2?-1:1,'idle',t);
    if(game.homeCount&&mode==='playing')pill(`${game.homeCount} / ${game.cats.length} CATS HOME ♥`,239,316,'#335d3fe8','#e0e8b4',11);
    if(game.callBoost>0&&!reduced)for(const c of game.cats)if(!['home','arriving'].includes(c.state)){const rad=18+(t*40)%35;ctx.beginPath();ctx.arc(c.x,c.y-20,rad,-.7,.7);ctx.strokeStyle='#f6e3ad66';ctx.lineWidth=2;ctx.stroke();}
    if(mode==='playing'&&mouse.x>0){let obj=hitTest(mouse);if(obj){ctx.beginPath();ctx.ellipse(obj.x,obj.y+4,obj.radius||38,14,0,0,Math.PI*2);ctx.strokeStyle='#f3e5b8aa';ctx.lineWidth=2;ctx.setLineDash([4,5]);ctx.stroke();ctx.setLineDash([]);}else if(selected==='apple'&&mouse.y>370){ctx.beginPath();ctx.ellipse(mouse.x,mouse.y,14,6,0,0,Math.PI*2);ctx.strokeStyle='#efcb8bb3';ctx.lineWidth=1.5;ctx.stroke();}}
    // A subtle change of light signals the approach of sunrise.
    const progress=Math.min(1,game.time/game.config.duration);if(progress>.72){ctx.fillStyle=`rgba(255,221,142,${(progress-.72)*.16})`;ctx.fillRect(0,0,1280,720);}
  }
  effects=effects.filter(e=>e.life>0);for(const e of effects){if(mode==='playing')e.life-=dt;ctx.save();ctx.globalAlpha=Math.min(1,e.life*2);if(e.type==='water'){const progress=1-e.life/.65;for(let i=0;i<(quality==='full'?20:8);i++){let a=i*2.4;const x=e.x+Math.cos(a)*(12+progress*62),y=e.y-7+Math.sin(a)*(8+progress*36)+progress*15;ellipse(ctx,x,y,2.3,4,'#c3f2ed');}ctx.beginPath();ctx.ellipse(e.x,e.y,progress*65+1,progress*22+1,0,0,Math.PI*2);ctx.strokeStyle='#d1f0cf80';ctx.stroke();}else if(e.type==='chute'){drawRaccoon(e.x,e.y,Math.max(.1,e.life),-1,'idle',t);label(ctx,'whoosh!',e.x,e.y-80,'#ffe5ad',19);}else{label(ctx,e.text,e.x,e.y-((1-e.life)*22),'#fff0bc',19);}ctx.restore();}
  // Soft vignette keeps the center bright and gives the scenery depth.
  const vg=ctx.createRadialGradient(650,400,210,650,400,780);vg.addColorStop(0,'#12332600');vg.addColorStop(1,'#102f2a55');ctx.fillStyle=vg;ctx.fillRect(0,0,1280,720);
}
function beep(kind){if(!soundOn)return;try{if(!audio)audio=new(window.AudioContext||window.webkitAudioContext)();audio.resume();const now=audio.currentTime;const notes=kind==='win'?[523,659,784]:kind==='lose'?[330,277,220]:kind==='water'?[880,440]:kind==='home'?[660,880]:kind==='call'?[740,990]:[440];notes.forEach((f,i)=>{const o=audio.createOscillator(),v=audio.createGain();o.type=kind==='water'?'triangle':'sine';o.frequency.setValueAtTime(f,now+i*.12);v.gain.setValueAtTime(.0001,now+i*.12);v.gain.exponentialRampToValueAtTime(.055,now+i*.12+.015);v.gain.exponentialRampToValueAtTime(.0001,now+i*.12+.24);o.connect(v);v.connect(audio.destination);o.start(now+i*.12);o.stop(now+i*.12+.26);});}catch{soundOn=false;}}
function toast(message){$('toast').textContent=message;$('toast').classList.add('show');toastUntil=performance.now()+4500;}
function hideScreens(){for(const id of ['menu','briefing','help-screen','pause-screen','result'])$(id).hidden=true;}
function setMode(next){mode=next;hideScreens();const id={menu:'menu',brief:'briefing',help:'help-screen',paused:'pause-screen',won:'result',lost:'result'}[next];if(id)$(id).hidden=false;$('hud').hidden=!game||next==='menu';$('world-hint').hidden=next!=='playing';document.querySelector('.game-shell').classList.toggle('playing',next==='playing');syncHud();}
function menu(){game=null;effects=[];drawBackground(4);setMode('menu');$('continue').hidden=saved.unlocked===0;$('continue').textContent=`Continue at night ${Math.min(5,saved.unlocked+1)} · ${LEVELS[Math.min(4,saved.unlocked)].name}`;$('night-kicker').textContent='WELCOME TO THE LAKE';$('night-title').textContent='Make yourself at home.';$('weather').textContent='A little peace. A little mischief.';$('toast').classList.remove('show');}
function brief(level){saved.difficulty=$('difficulty').value;save();game=new Game(level,saved.difficulty,Math.floor(Math.random()*100000));effects=[];drawBackground(level);$('brief-kicker').textContent=`NIGHT ${level+1} OF 5`;$('brief-title').textContent=game.config.name;$('brief-description').textContent=`${game.config.cats} ${game.config.cats===1?'cat':'cats'} · ${game.config.raccoons} ${game.config.raccoons===1?'raccoon':'raccoons'} · ${game.config.duration} seconds. ${game.config.description}`;$('brief-tip').textContent=game.config.tip;$('night-kicker').textContent=`NIGHT ${level+1} / 5 · ${saved.difficulty.toUpperCase()}`;$('night-title').textContent=game.config.name;$('weather').textContent=['Evening light & lake breezes','A few clouds. A few curious paws.','A quiet night, if you can manage it.','Birdsong in the branches','One last night under the pines'][level];$('toast').classList.remove('show');selected='water';setMode('brief');$('begin-night').focus({preventScroll:true});}
function begin(){setMode('playing');canvas.focus({preventScroll:true});toast(touchControls?'Tap Lower drawbridge to let the cats up. Raise it before the raccoons climb up!':'Press B or click the drawbridge to lower the ramp for the cats. Raise it before the raccoons climb up!');}
function doAction(fn){if(mode!=='playing')return;fn();handleEvents();syncHud();}
function quickSplash(){const r=game.urgentRaccoon();if(!r)toast('The raccoons are in the forest. Save that splash!');else if(!game.squirt(r.x,r.y))toast('The water gun is refilling. Just a moment!');}
function hitTest(p){const pad=touchControls?Math.min(90,24/Math.min(canvas.getBoundingClientRect().width/1280,canvas.getBoundingClientRect().height/720)):0;if(distance(p,POS.door)<Math.max(52,pad)||p.x>313&&p.x<389&&p.y>235&&p.y<350)return{key:'door',...POS.door,radius:40};if(distance(p,POS.bridge)<Math.max(49,pad)||p.x>562&&p.x<660&&p.y>363&&p.y<428)return{key:'bridge',...POS.bridge,radius:40};if(distance(p,POS.hatch)<Math.max(57,pad))return{key:'hatch',...POS.hatch,radius:55};if(game){const cat=game.cats.find(c=>!['home','arriving'].includes(c.state)&&distance(p,c)<Math.max(32,pad));if(cat)return{key:'cat',x:cat.x,y:cat.y};if(game.level>=1&&distance(p,POS.dog)<Math.max(45,pad))return{key:'dog',...POS.dog};if(game.level>=2&&(p.x>958&&p.x<1035&&p.y>292&&p.y<381||touchControls&&distance(p,POS.shed)<pad))return{key:'shed',...POS.shed};if(game.level>=3&&(p.x>778&&p.x<867&&p.y>275&&p.y<408||touchControls&&distance(p,POS.feeder)<pad))return{key:'feeder',...POS.feeder};}return null;}
function handleEvents(){if(!game)return;for(const e of game.drainEvents()){if(e.message)toast(e.message);if(['water','chute'].includes(e.type))effects.push({...e,life:e.type==='water'?.65:1});if(e.type==='home')effects.push({type:'text',text:'♥',x:350,y:305,life:1.5});if(['water','door','bridge','call','home','win','lose','chute','apple'].includes(e.type))beep(e.type);if(e.type==='win'||e.type==='lose')showResult(e.type==='win');}}
function showResult(won){const final=won&&game.level===4;if(won){saved.unlocked=Math.max(saved.unlocked,Math.min(4,game.level+1));saved.best=Math.max(saved.best,game.score);save();}$('result-emblem').textContent=won?'☀':'☁';$('result-kicker').textContent=won?(final?'FIVE NIGHTS. FIVE VERY HAPPY CATS.':'A NEW DAY AT PINECONE LAKE'):'GAME OVER';$('result-title').textContent=won?(final?'The coziest yard on the lake.':'A little peace, well earned.'):'Outwitted by little paws.';$('result-description').textContent=won?(final?'All five cats are fed and home. Six raccoons are safely outside. You survived the great backyard siege!':`All ${game.cats.length} cats are fed and tucked inside. The woodland crew stays outside, with a story to tell.`) :game.reason;$('result-stats').replaceChildren();for(const [v,l] of [[Math.round(game.score),'kindness points'],[`${Math.round(game.foodPercent)}%`,'cat food left'],[game.chutes,'gentle slides']]){const div=document.createElement('div');const a=document.createElement('strong'),b=document.createElement('span');a.textContent=v;b.textContent=l;div.append(a,b);$('result-stats').append(div);}$('result-next').textContent=won?(final?'Play the adventure again':'Next evening ▶'):'Try this night again';setMode(won?'won':'lost');$('result-next').focus({preventScroll:true});}
function syncHud(){
 const active=mode==='playing';
 for(const id of ['tool-water','tool-apple','tool-trap','call-cat','door','bridge'])$(id).disabled=!active;
 $('pause').disabled=!game||!['playing','paused'].includes(mode);
 $('tool-water').classList.toggle('selected',selected==='water');$('tool-apple').classList.toggle('selected',selected==='apple');
 if(!game)return;
 const n=game.cats.length,waiting=game.cats.filter(c=>c.state==='waiting'),pending=game.cats.filter(c=>c.state==='arriving');
 $('cat-status').textContent=game.allHome?'Everyone is fed & home ♥':game.fedCount+' / '+n+' fed · '+game.homeCount+' / '+n+' home';
 $('cat-meter').style.width=(game.cats.reduce((v,c)=>v+c.full,0)/n*100)+'%';
 $('cat-roster').textContent=game.cats.map(c=>c.name+(c.state==='home'?' ✓':c.state==='arriving'?' · '+Math.ceil(c.wait)+'s':c.waitingBridge?' · RAMP!':c.state==='waiting'?' · DOOR!':c.state==='eating'?' · eating':c.full>=1?' · full':' · hungry')).join('   /   ');
 $('intruder-status').textContent=game.raccoons.filter(r=>r.state!=='away').length+' / '+game.raccoons.length+' raccoons in the yard';
 $('food-status').textContent=Math.ceil(game.foodPercent)+'%';$('food-meter').style.width=game.foodPercent+'%';$('food-meter').style.background=game.foodPercent<25?'#e89c6f':'#b4d596';
 const sec=Math.ceil(game.remaining);$('time-status').textContent=Math.floor(sec/60)+':'+String(sec%60).padStart(2,'0');$('score-status').textContent=Math.round(game.score)+' kindness points';
 $('water-detail').textContent=game.waterCooldown>0?'Refilling · '+game.waterCooldown.toFixed(1)+'s':'1 / Space · group splash';$('tool-water').querySelector('.ready-dot').style.background=game.waterCooldown>0?'#8e9f89':'#bedb93';
 if(touchControls){$('water-label').textContent='Splash raccoon';if(game.waterCooldown===0)$('water-detail').textContent='Tap for a group splash';}
 $('apple-detail').textContent='2 · click lawn to place';$('apple-count').textContent=game.applesLeft;
 $('trap-detail').textContent=game.hatchOpen>0?'Open · '+Math.ceil(game.hatchOpen)+'s':game.hatchCooldown>0?'Ready in '+Math.ceil(game.hatchCooldown)+'s':'T · open the gentle slide';
 $('tool-trap').disabled=!active||game.hatchCooldown>0;$('tool-apple').disabled=!active||game.applesLeft===0;$('call-cat').disabled=!active||game.callCooldown>0||game.allHome;
 $('door-label').textContent=game.doorOpen?'Door open':'Door closed';$('door').classList.toggle('open',game.doorOpen);$('door').querySelector('small').textContent=game.doorOpen?'D · click to close':'D · click to open';$('door-icon').textContent=game.doorOpen?'▯':'▥';
 const moving=game.bridgeUp?game.bridgeLift<1:game.bridgeLift>0;
 $('bridge-label').textContent=moving?(game.bridgeUp?'Raising ramp':'Lowering ramp'):game.bridgeUp?'Lower drawbridge':'Raise drawbridge';
 $('bridge').querySelector('small').textContent=game.bridgeUp?'B · let the cats up':'B · block approaching raccoons';
 $('bridge').setAttribute('aria-pressed',String(!game.bridgeUp));$('bridge').classList.toggle('open',!game.bridgeUp);
 if(touchControls){
  $('apple-detail').textContent='Select, then tap the lawn';
  if(game.hatchOpen===0&&game.hatchCooldown===0)$('trap-detail').textContent='Tap to open the slide';
  $('bridge').querySelector('small').textContent=game.bridgeUp?'Tap to let the cats up':'Tap to block raccoons';
  $('door').querySelector('small').textContent=game.doorOpen?'Tap to close':'Tap to let cats in';
  $('call-cat').querySelector('small').textContent='Tap to call everyone';
 }
 let hint=game.allHome?'Everyone is home. Close the door and guard the remaining food until sunrise.':waiting.length?waiting.map(c=>c.name).join(' & ')+' waiting! Open the door briefly, then close it.':pending.length?'More cats are on the way. Feed everyone and admit them one wave at a time.':'Supper first, then home. Space splashes the most urgent raccoon.';
 if(game.remaining===0&&!game.allHome)hint='Sunrise is here! Get every cat fed and safely inside to finish.';
 if(game.cats.some(c=>c.waitingBridge))hint=touchControls?'A cat needs the ramp. Tap Lower drawbridge for supper or a way home.':'A cat is waiting at the ramp. Press B to lower the drawbridge for supper or a way home.';
 if(game.deckRaccoons.length&&game.deckCats.length)hint='Raccoon with the cats! Keep the ramp DOWN and splash it off the feeding deck. Raising it means GAME OVER.';
 $('world-hint').textContent=hint;
 $('bottom-tip').textContent=quality==='light'?'Light effects mode · keeping the backyard running smoothly.':game.level===4?'EXPERT FINALE · 5 cats · 6 raccoons · 90 seconds. Combine every gentle trick.':game.config.cats+' cats · '+game.config.raccoons+' raccoons · protect everyone until sunrise.';
}
$('start').onclick=()=>brief(0);$('continue').onclick=()=>brief(Math.min(4,saved.unlocked));$('begin-night').onclick=begin;$('tool-water').onclick=()=>{selected='water';syncHud();};$('tool-apple').onclick=()=>{selected='apple';syncHud();};$('tool-trap').onclick=()=>doAction(()=>game.trap());$('door').onclick=()=>doAction(()=>game.toggleDoor());$('call-cat').onclick=()=>doAction(()=>game.call());
$('bridge').onclick=()=>doAction(()=>game.toggleBridge());
$('tool-water').onclick=()=>{selected='water';if(touchControls)doAction(quickSplash);syncHud();};
function syncFullscreen(){const active=!!document.fullscreenElement||document.documentElement.classList.contains('immersive');$('fullscreen').setAttribute('aria-label',active?'Exit full screen':'Enter full screen');$('fullscreen').setAttribute('aria-pressed',String(active));}
$('fullscreen').onclick=async()=>{
 try{if(document.fullscreenElement)await document.exitFullscreen();else if(document.documentElement.classList.contains('immersive'))document.documentElement.classList.remove('immersive');else if($('app').requestFullscreen)await $('app').requestFullscreen();else document.documentElement.classList.add('immersive');}
 catch{document.documentElement.classList.toggle('immersive');}
 syncFullscreen();
};
document.addEventListener('fullscreenchange',syncFullscreen);
function togglePause(){if(mode==='playing')setMode('paused');else if(mode==='paused')setMode('playing');}
$('pause').onclick=togglePause;$('resume').onclick=togglePause;$('restart').onclick=()=>brief(game.level);$('back-menu').onclick=menu;$('result-menu').onclick=menu;$('home-link').onclick=e=>{e.preventDefault();if(mode==='playing')setMode('paused');else if(mode==='menu')return;else menu();};$('result-next').onclick=()=>brief(game.status==='won'?(game.level===4?0:game.level+1):game.level);
function help(){if(mode==='help'){setMode(previousMode);return;}previousMode=mode;setMode('help');}$('help').onclick=help;$('close-help').onclick=help;$('sound').onclick=()=>{soundOn=!soundOn;$('sound').textContent=soundOn?'Sound on':'Sound off';$('sound').setAttribute('aria-label',soundOn?'Turn sound off':'Turn sound on');if(soundOn)beep('home');};
function point(e){const r=canvas.getBoundingClientRect(),scale=Math.min(r.width/1280,r.height/720);return{x:(e.clientX-r.left-(r.width-1280*scale)/2)/scale,y:(e.clientY-r.top-(r.height-720*scale)/2)/scale};}
canvas.addEventListener('pointermove',e=>{mouse=point(e);if(mode==='playing')canvas.style.cursor=hitTest(mouse)?'pointer':selected==='water'?'crosshair':'copy';});canvas.addEventListener('pointerleave',()=>{mouse={x:-999,y:-999};});canvas.addEventListener('pointerdown',e=>{if(mode!=='playing')return;e.preventDefault();canvas.focus({preventScroll:true});const p=point(e);if(p.x<0||p.x>1280||p.y<0||p.y>720)return;const hit=hitTest(p);doAction(()=>{if(hit && !(selected==='apple' && hit.key==='hatch')){if(hit.key==='door')game.toggleDoor();else if(hit.key==='hatch')game.trap();else if(hit.key==='bridge')game.toggleBridge();else if(hit.key==='cat')game.call();else game.secure(hit.key);}else if(selected==='water'){if(!game.squirt(p.x,p.y))toast('The water gun is refilling. Just a moment!');}else{if(p.y<365)toast('Place the apple on the open lawn.');else if(!game.apple(p.x,p.y))toast('All three apples used. Try the water gun or the soft chute.');}});});
document.addEventListener('keydown',e=>{if(e.target.matches('select,input,textarea'))return;let k=e.key.toLowerCase();if([' ','arrowup','arrowdown'].includes(k))e.preventDefault();if(k==='h'){help();return;}if(k==='escape'){if(mode==='help')help();else togglePause();return;}if(k==='p'){togglePause();return;}if(mode!=='playing')return;if(k==='b')doAction(()=>game.toggleBridge());else if(k==='d')doAction(()=>game.toggleDoor());else if(k==='t')doAction(()=>game.trap());else if(k==='c')doAction(()=>game.call());else if(k===' '){e.preventDefault();doAction(()=>{const r=game.urgentRaccoon();if(!r)toast('The raccoons are retreating or in the forest. Save that splash!');else game.squirt(r.x,r.y);});}else if(k==='1'){selected='water';syncHud();}else if(k==='2'){selected='apple';syncHud();}else if(k==='r')brief(game.level);});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&mode==='playing')setMode('paused');last=0;});
function frame(now){let elapsed=last?Math.min(.2,(now-last)/1000):.016;last=now;clock+=reduced?0:elapsed;if(mode==='playing'){let remaining=elapsed;while(remaining>0&&game.status==='playing'){let d=Math.min(.025,remaining);game.update(d);remaining-=d;}handleEvents();}if(now-toastUntil>0)$('toast').classList.remove('show');if(now-lastHud>100){syncHud();lastHud=now;}frameAverage=frameAverage*.97+elapsed*1000*.03;if(frameAverage>32&&mode==='playing')slowFrames++;else slowFrames=Math.max(0,slowFrames-1);if(slowFrames>150)quality='light';if(quality==='full'||++paintCount%2===0||elapsed>.025)drawScene(clock,elapsed);requestAnimationFrame(frame);}
// A small read-only snapshot makes behavior inspectable in browser QA.
window.retreatDebug={snapshot:()=>({mode,level:game?.level,cat:game?{...game.cat}:null,raccoon:game?{...game.raccoon}:null,cats:game?game.cats.map(c=>({...c})):[],raccoons:game?game.raccoons.map(r=>({...r,spawn:{...r.spawn}})):[],food:game?.food,foodPercent:game?.foodPercent,homeCount:game?.homeCount,allHome:game?.allHome,doorOpen:game?.doorOpen,bridgeUp:game?.bridgeUp,bridgeLift:game?.bridgeLift,bridgePassable:game?.bridgePassable,deckCats:game?.deckCats.length,deckRaccoons:game?.deckRaccoons.length,reason:game?.reason,remaining:game?.remaining,status:game?.status,quality})};
menu();requestAnimationFrame(frame);
})();
