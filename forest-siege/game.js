/* Original canvas art and interface. No libraries, downloads, accounts, or API keys. */
(()=>{
'use strict';
const {Game,TYPES,LEVELS,W,H,CELL,CX,CY,RX,RY,dist,position,clearing,stats}=Siege;
const $=id=>document.getElementById(id),canvas=$('game'),ctx=canvas.getContext('2d',{alpha:false}),bg=document.createElement('canvas');bg.width=W;bg.height=H;const art=bg.getContext('2d');
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches,touch=matchMedia('(pointer: coarse)').matches;
let game=new Game(),mode='menu',choice=0,tool='archer',selectedId=null,mouse=null,last=0,clock=0,lastHud=0,toastUntil=0,sound=false,audio=null,lastFire=0,shake=0;
let progress={best:0,cleared:[],last:0};try{progress={...progress,...JSON.parse(localStorage.getItem('last-bowl-siege-v1')||'{}')};}catch{}
const cards=[...document.querySelectorAll('[data-build]')];
function save(){try{localStorage.setItem('last-bowl-siege-v1',JSON.stringify(progress));}catch{}}
function ellipse(g,x,y,rx,ry,color){g.beginPath();g.ellipse(x,y,rx,ry,0,0,Math.PI*2);g.fillStyle=color;g.fill();}
function poly(g,points,color,stroke,width=1){g.beginPath();points.forEach((p,i)=>i?g.lineTo(...p):g.moveTo(...p));g.closePath();if(color){g.fillStyle=color;g.fill();}if(stroke){g.strokeStyle=stroke;g.lineWidth=width;g.stroke();}}
function line(g,x,y,tx,ty,color,width=1){g.beginPath();g.moveTo(x,y);g.lineTo(tx,ty);g.strokeStyle=color;g.lineWidth=width;g.lineCap='round';g.stroke();}
function round(g,x,y,w,h,r,color,stroke){g.beginPath();g.roundRect(x,y,w,h,r);if(color){g.fillStyle=color;g.fill();}if(stroke){g.strokeStyle=stroke;g.lineWidth=1.4;g.stroke();}}
function text(g,value,x,y,color='#e8dfba',size=14,align='center'){g.font=`600 ${size}px system-ui,sans-serif`;g.textAlign=align;g.textBaseline='middle';g.fillStyle=color;g.fillText(value,x,y);}
let decorSeed=781;function random(){decorSeed=(Math.imul(decorSeed,1664525)+1013904223)>>>0;return decorSeed/4294967296;}
function pine(g,x,y,size,shade){
 g.save();g.translate(x,y);g.scale(size,size);ellipse(g,3,8,28,10,'#020a0860');round(g,-4,-10,8,30,2,'#3d3c2a');
 poly(g,[[0,-89],[-22,-48],[-12,-51],[-31,-21],[-19,-25],[-40,10],[0,19],[37,10],[18,-25],[29,-21],[11,-52],[20,-48]],shade);
 poly(g,[[0,-89],[-3,-45],[-14,-23],[-6,-24],[-18,11],[0,19],[37,10],[18,-25],[29,-21],[11,-52],[20,-48]],'#accb9a0b');
 line(g,0,-68,0,6,'#b5d29a0b',2);g.restore();
}
function background(){
 decorSeed=781;const g=art;g.fillStyle='#071911';g.fillRect(0,0,W,H);
 const forest=g.createRadialGradient(CX,CY,90,CX,CY,520);forest.addColorStop(0,'#223b28');forest.addColorStop(1,'#030e0b');g.fillStyle=forest;g.fillRect(0,0,W,H);
 ellipse(g,CX,CY+10,RX+36,RY+26,'#020c09');ellipse(g,CX,CY,RX+14,RY+13,'#29432c');
 const grass=g.createRadialGradient(CX-40,CY-50,10,CX,CY,400);grass.addColorStop(0,'#496047');grass.addColorStop(.6,'#354c33');grass.addColorStop(1,'#203723');ellipse(g,CX,CY,RX,RY,grass);
 ellipse(g,CX-22,CY-10,RX-42,RY-34,'#b1bc6f05');
 for(let i=0;i<850;i++){const x=random()*W,y=random()*H;if(!clearing({x,y}))continue;line(g,x,y,x+(random()-.5)*5,y-2-random()*4,i%4?'#b2c58a12':'#10271a30',1);}
 for(let i=0;i<44;i++){const a=i/44*Math.PI*2,x=CX+Math.cos(a)*(RX-3),y=CY+Math.sin(a)*(RY-2);ellipse(g,x,y,3+random()*4,2+random()*2,'#7d8c6150');}
 const trees=[];for(let row=0;row<11;row++)for(let col=0;col<17;col++){const x=col*60+(random()-.5)*32,y=row*76+random()*35;if(((x-CX)/(RX+10))**2+((y-CY)/(RY+17))**2<1)continue;trees.push({x,y,s:.7+random()*.55,c:['#102c21','#173727','#1b3d2a','#143224'][Math.floor(random()*4)]});}
 trees.sort((a,b)=>a.y-b.y);for(const t of trees)pine(g,t.x,t.y,t.s,t.c);
 for(let i=0;i<2200;i++){g.fillStyle=i%2?'#dfebaf04':'#00000007';g.fillRect(random()*W,random()*H,1+random()*2,1+random()*2);}
 const moon=g.createRadialGradient(CX,CY,150,CX,CY,550);moon.addColorStop(0,'#86b5a000');moon.addColorStop(1,'#010a08a8');g.fillStyle=moon;g.fillRect(0,0,W,H);
}
function eyes(x,y,t,boss=false){
 const blink=reduced?1:Math.sin(t*1.6+x*.07)>.97?.15:1;ctx.save();ctx.globalAlpha=blink;
 const glow=ctx.createRadialGradient(x,y,1,x,y,boss?28:18);glow.addColorStop(0,boss?'#ed8e3840':'#dbe18b30');glow.addColorStop(1,'#cce78000');ctx.fillStyle=glow;ctx.fillRect(x-30,y-25,60,50);
 ellipse(ctx,x-(boss?9:5),y,boss?4:2.5,boss?3:1.9,boss?'#ffb46b':'#e6e8ae');ellipse(ctx,x+(boss?9:5),y,boss?4:2.5,boss?3:1.9,boss?'#ffb46b':'#e6e8ae');ctx.restore();
}
function bowl(){
 ellipse(ctx,CX,CY+20,74,28,'#06110c55');ellipse(ctx,CX,CY,64,47,'#18291c');ellipse(ctx,CX,CY,57,41,'#9e8053');ellipse(ctx,CX,CY-4,51,32,'#dcc38d');ellipse(ctx,CX,CY-5,43,25,'#4c3c24');
 for(let i=0;i<Math.ceil(game.food*.5);i++){const a=i*2.4,r=5+(i*7)%31;ellipse(ctx,CX+Math.cos(a)*r,CY-5+Math.sin(a)*r*.52,3.5,2.4,i%2?'#c8954b':'#e0b064');}
 poly(ctx,[[CX-53,CY+3],[CX-43,CY+29],[CX+43,CY+29],[CX+53,CY+3]],'#a77a47');line(ctx,CX-43,CY+30,CX+43,CY+30,'#e5c086',3);text(ctx,'CAT FOOD',CX,CY+17,'#fff0c1',12);
 const ratio=game.food/100;round(ctx,CX-40,CY+46,80,6,3,'#122319');if(ratio>0)round(ctx,CX-40,CY+46,80*ratio,6,3,ratio>.3?'#b3cd8b':'#ed9775');
}
function range(x,y,r,color='#bedb9770'){ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fillStyle=color.slice(0,7)+'0a';ctx.fill();ctx.strokeStyle=color;ctx.lineWidth=1.3;ctx.setLineDash([5,6]);ctx.stroke();ctx.setLineDash([]);}
function building(b){
 const s=stats(b),flash=b.flash>0;ctx.save();ctx.translate(b.x,b.y);ellipse(ctx,2,10,24,12,'#07130b66');
 if(b.type==='wall'){
  round(ctx,-19,-16,38,32,4,b.level>1?'#687564':'#92724b','#34452c');for(let y=-10;y<17;y+=10)line(ctx,-17,y,17,y,b.level>1?'#3b5143':'#604a31',2);for(const x of [-12,12]){round(ctx,x-3,-18,6,36,1,'#b8ad7e');ellipse(ctx,x,-11,1.5,1.5,'#304335');ellipse(ctx,x,11,1.5,1.5,'#304335');}
 }else if(b.type==='spike'){
  round(ctx,-19,-17,38,34,3,'#4b4a37','#212f24');for(let x=-12;x<=12;x+=12)for(let y=-9;y<=9;y+=9)poly(ctx,[[x-4,y+4],[x,y-(flash?14:7)],[x+4,y+4]],flash?'#eee5c9':'#aab7a7','#4b6455');
 }else{
  poly(ctx,[[-23,10],[-16,-15],[16,-15],[23,10],[14,20],[-14,20]],b.type==='archer'?'#886944':'#566a57','#283f30',2);ellipse(ctx,0,0,18,15,'#879474');
  if(b.type==='archer'){
   const rabbit=b.id%2===0;ellipse(ctx,0,-6,10,13,rabbit?'#d3d3b6':'#cb8b51');if(rabbit){ellipse(ctx,-5,-23,3,10,'#d3d3b6');ellipse(ctx,5,-23,3,10,'#d3d3b6');}else{poly(ctx,[[-10,-11],[-10,-24],[0,-17]],'#cc8b4e');poly(ctx,[[0,-17],[10,-24],[10,-11]],'#cc8b4e');}ellipse(ctx,0,-12,9,8,rabbit?'#e8e1c4':'#dfb47b');ellipse(ctx,-3,-13,1.4,1.8,'#1c3024');ellipse(ctx,3,-13,1.4,1.8,'#1c3024');ctx.rotate(b.aim);ctx.beginPath();ctx.arc(8,0,13,-1.1,1.1);ctx.strokeStyle='#704e2c';ctx.lineWidth=3;ctx.stroke();line(ctx,14,-12,14,12,'#e7d3a5');line(ctx,6,0,27,0,'#d5dba1',2);
  }else if(b.type==='gun'){
   ctx.rotate(b.aim);round(ctx,-12,-11,28,22,5,'#344e40','#9eab83');round(ctx,8,-5,28,10,2,'#172c24','#7c8e72');for(let x=14;x<31;x+=6)line(ctx,x,-5,x,5,'#a7b28f',1);if(flash){poly(ctx,[[36,-9],[46,-3],[40,0],[48,5],[36,9]],'#f3d28a');ellipse(ctx,38,0,4,4,'#fff2bc');}
  }else if(b.type==='mortar'){
   ctx.rotate(b.aim);round(ctx,-10,-12,33,24,5,'#35473b','#a6b18b');ellipse(ctx,22,0,7,12,'#8b9575');ellipse(ctx,24,0,4,8,'#14281e');line(ctx,-10,-16,-10,16,'#bdac79',4);if(flash)ellipse(ctx,30,0,10,9,'#efba6e');
  }else{
   const glow=ctx.createRadialGradient(0,-2,2,0,0,40);glow.addColorStop(0,'#a9eee82b');glow.addColorStop(1,'#7adbe100');ctx.fillStyle=glow;ctx.fillRect(-40,-40,80,80);poly(ctx,[[0,-25],[-11,-7],[-7,10],[7,10],[11,-7]],'#95c8c0','#d3f4e1',2);line(ctx,0,-24,0,10,'#e5f4cf',2);
  }
 }
 if(b.hurt>0)round(ctx,-23,-24,46,47,7,null,'#ee9b78');for(let i=0;i<b.level;i++)ellipse(ctx,(i-(b.level-1)/2)*8,26,2.5,2.5,'#e7c987');if(b.hp<s.hp-.5){round(ctx,-20,33,40,4,2,'#152b20');round(ctx,-20,33,40*Math.max(0,b.hp/s.hp),4,2,b.hp/s.hp<.3?'#ee9372':'#a6c18a');}ctx.restore();
}
function raccoon(e,t){
 if(e.state==='eyes'||!clearing(e)){eyes(e.x,e.y-8,t,e.type==='boss');return;}
 const k=e.radius/13;ctx.save();ctx.translate(e.x,e.y);ctx.scale(k,k);ellipse(ctx,1,10,22,8,'#06130c55');ctx.rotate(e.angle);
 ctx.save();ctx.translate(-15,0);ctx.rotate(Math.sin(t*8+e.id)*.1);round(ctx,-26,-6,31,12,6,'#9ba797');for(let i=0;i<3;i++)round(ctx,-22+i*9,-6,5,12,1,'#344b3c');ctx.restore();
 ellipse(ctx,0,0,19,13,e.flash>0?'#efd3b0':e.type==='brute'?'#7d8270':'#9aa490');for(const y of [-11,11]){ellipse(ctx,-9,y,5,4,'#293f32');ellipse(ctx,8,y,5,4,'#293f32');}ellipse(ctx,12,0,13,12,'#bfc3a8');ellipse(ctx,12,-11,5,5,'#687d67');ellipse(ctx,12,11,5,5,'#687d67');ellipse(ctx,17,0,9,12,'#263a2e');ellipse(ctx,18,-5,2,2.5,'#e4dbac');ellipse(ctx,18,5,2,2.5,'#e4dbac');ellipse(ctx,24,0,5,6,'#d9d3b2');ellipse(ctx,27,0,2,2.5,'#25372b');
 if(e.type==='armored'){round(ctx,-8,-13,21,26,4,'#6b8076','#b9c8a7');line(ctx,0,-12,0,12,'#364d43',3);}if(e.type==='brute')line(ctx,5,-11,16,-7,'#ae7860',3);if(e.type==='runner'){poly(ctx,[[-5,-13],[5,-18],[8,-13]],'#b38347');}
 if(e.type==='boss'){round(ctx,-13,-15,22,30,5,'#5a6b5b','#adab7f');for(let y=-9;y<13;y+=7)line(ctx,-10,y,6,y,'#8c9a77',2);poly(ctx,[[7,-11],[6,-19],[12,-15],[16,-22],[20,-13],[23,-17],[23,-9]],'#e4b65d','#775e34');}ctx.restore();
 if(e.hp<e.maxHp||e.type==='boss'){const width=e.type==='boss'?62:32;round(ctx,e.x-width/2,e.y-e.radius-12,width,4,2,'#10271c');round(ctx,e.x-width/2,e.y-e.radius-12,width*Math.max(0,e.hp/e.maxHp),4,2,e.type==='boss'?'#edac6b':'#c9c58f');}
}
function blood(f,p){
 const scale=f.r/13,seed=f.id*.731,ground=f.type==='bloodPool';
 if(ground){
  ctx.globalAlpha=Math.min(1,f.life/2)*.85;const spread=reduced?1:Math.min(1,p*35);
  ellipse(ctx,f.x,f.y+6,20*scale*spread,12*scale*spread,'#761421');
  for(let i=0;i<20;i++){const a=i*2.39996+seed,d=(10+(i*19%53))*scale*spread,x=f.x+Math.cos(a)*d,y=f.y+6+Math.sin(a)*d*.7;ellipse(ctx,x,y,(2+i%4)*scale,(1.6+i%3)*scale,i%3?'#951c2a':'#b42631');}
 }else{
  const travel=reduced?.85:1-(1-p)**3,count=f.r>20?48:30;
  if(p<.28)ellipse(ctx,f.x,f.y,scale*(9+travel*19),scale*(7+travel*13),'#d9313f');
  for(let i=0;i<count;i++){
   const a=i*2.39996+seed,d=(27+(i*17%51))*scale,lift=reduced?0:Math.sin(p*Math.PI)*(8+i%5*4)*scale;
   const x=f.x+Math.cos(a)*d*travel,y=f.y+Math.sin(a)*d*travel*.72-lift;
   if(p<.55)line(ctx,x-Math.cos(a)*9*scale*(1-p),y-Math.sin(a)*7*scale*(1-p),x,y,i%3?'#c72135':'#f1494f',1.8*scale);
   ctx.save();ctx.translate(x,y);ctx.rotate(a+Math.PI/2);ellipse(ctx,0,0,(1.8+i%3*.7)*scale,(3.2+i%4*.7)*scale,i%3?'#bc1830':'#ec3b47');ctx.restore();
  }
 }
}
function effects(ground=false){for(const f of game.effects){if((f.type==='bloodPool')!==ground)continue;const p=1-f.life/f.max;ctx.save();ctx.globalAlpha=Math.min(1,f.life/.12);
 if(['shot','arrow','ice'].includes(f.type)){line(ctx,f.x,f.y,f.tx,f.ty,f.type==='ice'?'#9fe2d9':f.type==='arrow'?'#d8ddaa':'#efd19a',f.type==='shot'?2:1.6);if(f.type==='arrow'){const a=Math.atan2(f.ty-f.y,f.tx-f.x);line(ctx,f.tx,f.ty,f.tx-8*Math.cos(a-.4),f.ty-8*Math.sin(a-.4),'#d8ddaa',2);}}
 else if(f.type==='blast'){const r=f.r*(.18+p*.82),g=ctx.createRadialGradient(f.x,f.y,1,f.x,f.y,r);g.addColorStop(0,'#fff0b4');g.addColorStop(.25,'#e8ae64ba');g.addColorStop(.7,'#c35b343a');g.addColorStop(1,'#8c432500');ctx.fillStyle=g;ctx.fillRect(f.x-r,f.y-r,r*2,r*2);ctx.beginPath();ctx.arc(f.x,f.y,r,0,Math.PI*2);ctx.strokeStyle='#f0bf7e7a';ctx.lineWidth=3;ctx.stroke();}
 else if(f.type==='claw'){for(let i=-1;i<=1;i++)line(ctx,f.tx-11+i*6,f.ty-13+p*7,f.tx+2+i*6,f.ty+9+p*7,'#eea17e',2.5);}
 else if(f.type==='hit'){for(let i=0;i<6;i++){const a=i*2.4;ellipse(ctx,f.x+Math.cos(a)*p*22,f.y+Math.sin(a)*p*18,1.5,2.5,i%2?'#9b4b35':'#e5bb79');}}
 else if(f.type==='bloodBurst'||f.type==='bloodPool')blood(f,p);
 ctx.restore();}}
function render(t){
 ctx.save();if(shake>0&&!reduced){ctx.translate(Math.sin(t*83)*shake,Math.cos(t*71)*shake);shake*=.88;}ctx.drawImage(bg,0,0);effects(true);
 if(mode==='playing'&&TYPES[tool]){ctx.strokeStyle='#c1d39a0d';ctx.lineWidth=1;for(let y=120;y<640;y+=CELL)for(let x=120;x<840;x+=CELL)if(clearing({x,y})&&dist({x,y},{x:CX,y:CY})>80)ctx.strokeRect(x,y,CELL,CELL);}
 for(const b of game.buildings)if(b.id===selectedId)range(b.x,b.y,Math.max(31,stats(b).range));
 for(const a of game.baits){ctx.save();ctx.translate(a.x,a.y);ellipse(ctx,0,5,12,5,'#10291d88');ellipse(ctx,-4,-1,8,9,'#ba6d42');ellipse(ctx,4,-1,8,9,'#d59758');line(ctx,0,-9,2,-16,'#675231',2);ellipse(ctx,7,-14,5,2.5,'#b1c17c');ctx.restore();}
 bowl();for(const b of game.buildings)building(b);effects();for(const e of [...game.enemies].sort((a,b)=>a.y-b.y))raccoon(e,t);
 if(mode==='menu'){for(const a of [.2,2.7,4.35])eyes(CX+Math.cos(a)*(RX+35),CY+Math.sin(a)*(RY+35),t,false);}
 if(mode==='playing'&&mouse){
  if(TYPES[tool]){const check=game.canBuild(tool,mouse.x,mouse.y),p=position(Math.floor(mouse.y/CELL)*23+Math.floor(mouse.x/CELL));if(clearing(p)){range(p.x,p.y,Math.max(26,TYPES[tool].range),check.ok?'#c9dfa88a':'#df8a718a');round(ctx,p.x-18,p.y-18,36,36,5,check.ok?'#c9dfa833':'#de866e44',check.ok?'#d8e4b3':'#df9a80');}}
  else if(tool==='bomb')range(mouse.x,mouse.y,115,'#f2b17b99');else if(tool==='bait')range(mouse.x,mouse.y,80,'#c9df9299');
 }
 if(mode==='playing'&&game.enemies.some(e=>e.type==='boss'))text(ctx,'THE RINGMASTER',CX,86,'#e6b374',16);
 ctx.restore();
}
function beep(kind){if(!sound)return;try{if(!audio)audio=new(window.AudioContext||window.webkitAudioContext)();audio.resume();const now=audio.currentTime;if(kind==='fire'&&now-lastFire<.09)return;if(kind==='fire')lastFire=now;
 const o=audio.createOscillator(),v=audio.createGain();o.type=kind==='bomb'?'sawtooth':kind==='fire'?'square':'sine';o.frequency.setValueAtTime(kind==='bomb'?90:kind==='fire'?190:kind==='win'?660:410,now);o.frequency.exponentialRampToValueAtTime(kind==='bomb'?22:kind==='fire'?65:240,now+.16);v.gain.setValueAtTime(kind==='fire'?.018:.055,now);v.gain.exponentialRampToValueAtTime(.0001,now+.22);o.connect(v);v.connect(audio.destination);o.start(now);o.stop(now+.23);
 }catch{sound=false;}}
function toast(message){$('toast').textContent=message;$('toast').classList.add('show');toastUntil=performance.now()+3600;}
function selectTool(value){tool=value;selectedId=null;sync();}
function overlay(kicker,title,message,label,action,secondaryLabel,secondaryAction){$('overlay').hidden=false;$('dialog-kicker').textContent=kicker;$('dialog-title').innerHTML=title;$('dialog-text').textContent=message;$('dialog-primary').textContent=label;$('dialog-primary').onclick=action;$('dialog-secondary').hidden=!secondaryLabel;if(secondaryLabel){$('dialog-secondary').textContent=secondaryLabel;$('dialog-secondary').onclick=secondaryAction;}$('level-choices').hidden=true;$('level-tip').hidden=true;$('dialog-foot').textContent=`Best score ${Math.round(progress.best).toLocaleString()} · 3 waves per level · 5 levels`;}
function chooseLevel(i){choice=i;game=new Game(i,17+i*13);selectedId=null;tool='archer';for(const b of $('level-choices').children)b.classList.toggle('selected',Number(b.dataset.level)===i);$('level-tip').textContent=LEVELS[i].tip;$('dialog-primary').textContent=`Defend level ${i+1}`;sync();}
function menu(){mode='menu';overlay('TOUGHER PACKS · TOWER RAIDERS','Keep the bowl.<br><em>Hold the clearing.</em>','Eyes glow between the evergreens. The packs are tougher, and heavy raccoons now hunt your defenses. Build overlapping fire, protect your towers, and hold the cat food through five levels.','Defend level 1',begin);$('level-choices').hidden=false;$('level-tip').hidden=false;$('level-choices').replaceChildren();LEVELS.forEach((l,i)=>{const b=document.createElement('button');b.dataset.level=i;b.innerHTML=`<span>LEVEL ${i+1}${progress.cleared.includes(i)?' ✓':''}</span><b>${l.name}</b>`;b.onclick=()=>chooseLevel(i);$('level-choices').append(b);});chooseLevel(choice);$('toast').classList.remove('show');}
function begin(){game=new Game(choice,17+choice*13);mode='playing';tool='archer';selectedId=null;$('overlay').hidden=true;canvas.focus({preventScroll:true});progress.last=choice;save();toast(touch?'Select a defense, then tap the clearing. Tap Launch wave when ready.':'Select a defense, then click the clearing. Launch the wave when ready.');sync();}
function pause(){if(mode==='playing'){mode='paused';overlay('CEASE FIRE','A moment in the pines.','The clearing is paused. Your defenses and the food can wait.','Resume defense',resume,'Choose a level',menu);}else if(mode==='paused')resume();sync();}
function resume(){mode='playing';$('overlay').hidden=true;canvas.focus({preventScroll:true});sync();}
function help(){const previous=mode;mode='help';overlay('FIELD MANUAL','Build. Upgrade. Survive.','Select a defense and tap the clearing to place it. Tap an existing defense to upgrade, repair, or sell it. Raiders claw nearby defenses; brutes, iron masks, and the boss deliberately hunt towers and can destroy traps. Walls screen your towers. Red slashes and health bars show damage. Fox and rabbit archers pierce armor. Mortars hit groups, frost slows, and spikes punish crossing enemies. Bombs cost 50 scrap; bait costs 25 and can lure tower hunters away. Each wave gets tougher. Three waves per level, five levels. Food at zero means game over. Refill 30 food between waves for 65 scrap.','Back to the clearing',()=>{if(previous==='menu')menu();else if(previous==='result')result(game.phase==='won');else{mode=previous==='paused'?'paused':'playing';if(mode==='paused'){mode='playing';pause();}else resume();}});sync();}
function result(won){mode='result';if(won){if(!progress.cleared.includes(game.level))progress.cleared.push(game.level);progress.best=Math.max(progress.best,game.score);save();}const final=won&&game.level===4;overlay(won?'CLEARING SECURED':'GAME OVER',won?(final?'The last bowl<br><em>still stands.</em>':'The pines fall quiet.'): 'The bowl is empty.',won?`${game.kills} raccoons defeated. ${Math.round(game.food)}% food protected. Score: ${Math.round(game.score).toLocaleString()}. ${final?'You survived all five clearings.':'New defenses and more scrap await in the next clearing.'}`:game.reason+' Rebuild your line, upgrade key towers, and save a bomb for a breach.',won?(final?'Play another clearing':'Defend the next clearing'):'Try this clearing again',()=>{if(final)menu();else{choice=won?game.level+1:game.level;begin();}},'Choose a level',menu);sync();}
function events(){for(const e of game.drainEvents()){if(e.message)toast(e.message);if(e.type==='bomb'){shake=5;beep('bomb');}else if(e.type==='fire')beep('fire');else if(['build','upgrade','clear','boss'].includes(e.type))beep('build');if(e.type==='win'){beep('win');result(true);}if(e.type==='lose'){beep('lose');result(false);}}}
function act(fn){if(mode!=='playing')return;fn();events();sync();}
function sync(){
 const active=mode==='playing',b=game.buildings.find(v=>v.id===selectedId);if(selectedId&&!b)selectedId=null;
 $('food-number').textContent=Math.ceil(game.food)+'%';$('food-bar').style.width=game.food+'%';$('food-bar').style.background=game.food<30?'#ee8a6f':'#b8d9a2';$('money').textContent=Math.floor(game.money);$('score').textContent=Math.round(game.score).toLocaleString();$('level-kicker').textContent=`LEVEL ${game.level+1} / 5`;$('level-name').textContent=game.config.name;
 $('phase-label').textContent=game.phase==='build'?(game.wave?'WAVE CLEARED · REBUILD':'BUILD YOUR DEFENSES'):game.phase==='wave'?`WAVE ${game.wave} OF 3`:game.phase==='won'?'CLEARING SECURED':'THE BOWL IS EMPTY';$('incoming').textContent=game.phase==='wave'?`${game.eyesCount} eyes in the forest · ${game.remaining} incoming`:'Watch the tree line';
 cards.forEach(c=>{c.classList.toggle('selected',tool===c.dataset.build&&!b);c.disabled=!active||game.money<TYPES[c.dataset.build].cost;c.title=TYPES[c.dataset.build].description;});
 $('bomb').disabled=!active||game.money<50||game.bombCooldown>0;$('bait').disabled=!active||game.money<25;$('bomb').classList.toggle('selected',tool==='bomb');$('bait').classList.toggle('selected',tool==='bait');$('bomb-cost').textContent=game.bombCooldown>0?`Ready in ${Math.ceil(game.bombCooldown)}s`:'50 scrap · tap to aim';
 $('pause').disabled=!['playing','paused'].includes(mode);$('pause').setAttribute('aria-label',mode==='paused'?'Resume game':'Pause game');$('launch').disabled=!active||game.phase!=='build';$('launch').textContent=game.phase==='wave'?`Wave ${game.wave} under way`:`Launch wave ${Math.min(3,game.wave+1)}`;$('refill').disabled=!active||game.phase!=='build'||game.food>=100||game.money<65;
 $('inspection-actions').hidden=!b;$('cancel').disabled=!active;
 if(b){const s=stats(b);$('inspect-kicker').textContent=`TIER ${b.level} / 3 · ${Math.ceil(b.hp)} / ${Math.round(s.hp)} HP`;$('inspect-title').textContent=TYPES[b.type].name;$('inspect-description').textContent=b.type==='wall'?'Raccoons take a longer route or attack this barricade.':`${Math.round(s.damage)} damage · ${Math.round(s.range)} range · ${s.reload.toFixed(2)}s between attacks`;$('upgrade').textContent=b.level===3?'Max tier':`Upgrade · ${game.upgradeCost(b)}`;$('upgrade').disabled=!active||b.level===3||game.money<game.upgradeCost(b);$('repair').disabled=!active||b.hp>=s.hp-.01||game.money<Math.max(5,Math.ceil((s.hp-b.hp)*.08));$('sell').disabled=!active;
 }else{$('inspect-kicker').textContent='SELECTED BLUEPRINT';$('inspect-title').textContent=TYPES[tool]?.name||(tool==='bomb'?'Bomb':tool==='bait'?'Distraction bait':'Inspect a defense');$('inspect-description').textContent=TYPES[tool]?.description||(tool==='bomb'?'Tap the clearing for a 115-radius blast. Costs 50 scrap; five-second cooldown.':tool==='bait'?'Tap away from the food. Nearby raccoons chase the bait for up to nine seconds.':'Tap a defense to see its health, upgrades, repairs, and salvage value.');}
 $('field-note').textContent=game.phase==='build'?game.config.tip:game.eyesCount?'Those eyes are your warning. Place defenses before they reach the clearing.':'Keep the bowl covered. Bomb clusters, distract flanks, and repair the line.';$('wave-tip').textContent=game.phase==='build'?'Three waves per level. Use this pause to build and upgrade.':'Building and upgrading stay available during the assault.';$('footer-status').textContent=`${game.kills} defeated · Best ${Math.round(progress.best).toLocaleString()} · ${touch?'Tap to build':'Click to build'}`;
}
function point(e){const r=canvas.getBoundingClientRect(),s=Math.min(r.width/W,r.height/H);return{x:(e.clientX-r.left-(r.width-W*s)/2)/s,y:(e.clientY-r.top-(r.height-H*s)/2)/s};}
canvas.addEventListener('pointermove',e=>{mouse=point(e);});canvas.addEventListener('pointerleave',()=>{mouse=null;});canvas.addEventListener('pointerdown',e=>{if(mode!=='playing'||e.button>0)return;e.preventDefault();const p=point(e);if(p.x<0||p.x>W||p.y<0||p.y>H)return;canvas.focus({preventScroll:true});act(()=>{const b=game.buildings.find(v=>dist(v,p)<(touch?27:22));if(b){selectedId=b.id;tool=null;return;}if(TYPES[tool]){const placed=game.build(tool,p.x,p.y);if(placed&&touch)mouse=null;}else if(tool==='bomb'){if(!game.bomb(p.x,p.y))toast('Bomb unavailable. Check scrap and cooldown.');}else if(tool==='bait'){if(!game.bait(p.x,p.y))toast('Place bait in the clearing, away from the bowl.');}});});
cards.forEach(c=>c.onclick=()=>selectTool(c.dataset.build));$('bomb').onclick=()=>selectTool('bomb');$('bait').onclick=()=>selectTool('bait');$('cancel').onclick=()=>selectTool(null);$('upgrade').onclick=()=>act(()=>game.upgrade(selectedId));$('repair').onclick=()=>act(()=>game.repair(selectedId));$('sell').onclick=()=>act(()=>game.sell(selectedId));$('refill').onclick=()=>act(()=>game.refill());$('launch').onclick=()=>act(()=>game.startWave());$('pause').onclick=pause;$('help').onclick=help;$('menu-button').onclick=e=>{e.preventDefault();if(mode==='playing')pause();else menu();};
$('sound').onclick=()=>{sound=!sound;$('sound').textContent=sound?'Sound on':'Sound off';$('sound').setAttribute('aria-label',sound?'Disable sound':'Enable sound');if(sound)beep('build');};$('fullscreen').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else if(document.documentElement.classList.contains('immersive'))document.documentElement.classList.remove('immersive');else if($('app').requestFullscreen)await $('app').requestFullscreen();else document.documentElement.classList.add('immersive');}catch{document.documentElement.classList.toggle('immersive');}};
document.addEventListener('keydown',e=>{if(e.target.matches('input,select,textarea'))return;const k=e.key.toLowerCase();if(k==='p'){pause();return;}if(k==='h'){help();return;}if(k==='escape'){if(mode==='playing')selectTool(null);else if(mode==='paused')resume();return;}if(mode!=='playing')return;const keys={1:'archer',2:'gun',3:'wall',4:'spike',5:'mortar',6:'frost',b:'bomb',e:'bait'};if(keys[k])selectTool(keys[k]);else if(k===' '){e.preventDefault();act(()=>game.startWave());}else if(k==='u')act(()=>game.upgrade(selectedId));});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&mode==='playing')pause();last=0;});
function frame(now){const dt=last?Math.min(.15,(now-last)/1000):.016;last=now;if(!reduced)clock+=dt;if(mode==='playing'){let remaining=dt;while(remaining>0&&game.active){const step=Math.min(.025,remaining);game.update(step);remaining-=step;}events();}if(now>toastUntil)$('toast').classList.remove('show');if(now-lastHud>100){sync();lastHud=now;}render(clock);requestAnimationFrame(frame);}
window.siegeDebug={snapshot:()=>({mode,level:game.level,phase:game.phase,wave:game.wave,food:game.food,money:game.money,score:game.score,kills:game.kills,eyes:game.eyesCount,remaining:game.remaining,buildings:game.buildings.map(b=>({...b})),enemies:game.enemies.map(e=>({id:e.id,type:e.type,state:e.state,warning:e.warning,x:e.x,y:e.y,hp:e.hp})),tool,selectedId})};
background();menu();requestAnimationFrame(frame);
})();
