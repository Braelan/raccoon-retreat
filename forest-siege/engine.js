/* Last Bowl: Evergreen Siege. Deterministic simulation, independent of rendering. */
(function(root){
'use strict';
const W=920,H=720,CELL=40,CX=460,CY=360,RX=330,RY=250,COLS=23,ROWS=18;
const TYPES={
 archer:{name:'Animal archer',cost:70,hp:150,damage:20,range:175,reload:.8,description:'Fox and rabbit archers. Reliable range and armor-piercing arrows.'},
 gun:{name:'Gun nest',cost:100,hp:190,damage:13,range:145,reload:.3,description:'Automatic fire. Protect the nest with walls; archers handle heavy armor.'},
 wall:{name:'Barricade',cost:20,hp:320,damage:0,range:0,reload:0,description:'Blocks movement. Enemies detour or stop to tear it down.'},
 spike:{name:'Spike trap',cost:35,hp:100,damage:44,range:31,reload:1.6,description:'Walkable spikes strike every enemy standing on them.'},
 mortar:{name:'Mortar tower',cost:155,hp:170,damage:52,range:225,reload:1.7,splash:65,description:'Explosive shells punish groups of raccoons.'},
 frost:{name:'Frost tower',cost:105,hp:160,damage:8,range:165,reload:.65,description:'Slows a target for 1.6 seconds. Pair with guns or spikes.'}
};
const ENEMIES={
 raider:{name:'Raider',hp:62,speed:35,damage:26,eat:8,bounty:12,points:100,radius:13},
 runner:{name:'Runner',hp:44,speed:62,damage:18,eat:7,bounty:14,points:130,radius:11},
 brute:{name:'Brute',hp:220,speed:25,damage:65,eat:13,bounty:30,points:250,radius:18,siege:85},
 armored:{name:'Iron mask',hp:130,speed:34,damage:40,eat:10,bounty:24,points:220,radius:15,armor:.4,siege:65},
 boss:{name:'The Ringmaster',hp:920,speed:23,damage:110,eat:25,bounty:180,points:2000,radius:29,armor:.25,siege:110}
};
const LEVELS=[
 {name:'First rustle',subtitle:'Two paths through the pines',budget:360,counts:[8,10,14],interval:1.05,hp:1,speed:.9,gates:[0,Math.PI],types:['raider'],tip:'Cover east and west. Raiders now claw nearby defenses; keep your firing lines covered.'},
 {name:'Quick paws',subtitle:'Runners arrive from the north',budget:450,counts:[11,15,18],interval:.82,hp:1.12,speed:1,gates:[0,Math.PI,-Math.PI/2],types:['raider','raider','runner'],tip:'Runners slip through gaps. Frost towers and overlapping fire buy precious time.'},
 {name:'Iron masks',subtitle:'Four fronts. Heavier company.',budget:550,counts:[16,20,24],interval:.71,hp:1.28,speed:1,gates:[0,Math.PI/2,Math.PI,-Math.PI/2],types:['raider','runner','brute','armored'],tip:'Brutes hunt towers. Screen them with walls; armor-piercing archers counter iron masks.'},
 {name:'Moonless siege',subtitle:'The tree line is alive',budget:670,counts:[20,26,30],interval:.56,hp:1.44,speed:1.07,gates:[0,1.05,2.1,Math.PI,4.2,5.25],types:['raider','runner','armored','brute','runner'],tip:'Heavier packs arrive closer together. Repair damaged defenses and bomb a breach before it grows.'},
 {name:'The Ringmaster',subtitle:'Every direction. One final stand.',budget:820,counts:[26,32,38],interval:.46,hp:1.65,speed:1.1,gates:[0,.785,1.57,2.356,Math.PI,3.927,4.712,5.498],types:['raider','runner','armored','brute','runner','armored'],tip:'The boss tears through towers. Use bait to pull heavy raccoons away and save bombs for the final push.'}
];
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const cell=(x,y)=>Math.floor(y/CELL)*COLS+Math.floor(x/CELL);
const position=i=>({x:(i%COLS+.5)*CELL,y:(Math.floor(i/COLS)+.5)*CELL});
const clearing=p=>((p.x-CX)/RX)**2+((p.y-CY)/RY)**2<=1;
function stats(b){const t=TYPES[b.type],n=b.level-1;return{hp:t.hp*1.6**n,damage:t.damage*1.5**n,range:t.range+(t.range>40?n*18:0),reload:t.reload*.9**n,splash:t.splash||0};}
class Game{
 constructor(level=0,seed=17){
  this.level=Math.max(0,Math.min(4,level));this.config=LEVELS[this.level];this.seed=seed;this.phase='build';this.food=100;this.money=this.config.budget;this.score=0;this.kills=0;this.wave=0;this.time=0;
  this.buildings=[];this.enemies=[];this.baits=[];this.effects=[];this.events=[];this.queue=[];this.spawnClock=0;this.navVersion=0;this.nextId=1;this.bombCooldown=0;this.reason='';this.waveKills=0;
 }
 random(){this.seed=(Math.imul(this.seed,1664525)+1013904223)>>>0;return this.seed/4294967296;}
 emit(type,message='',data={}){this.events.push({type,message,...data});}
 drainEvents(){return this.events.splice(0);}
 get active(){return this.phase==='build'||this.phase==='wave';}
 get eyesCount(){return this.enemies.filter(e=>e.state==='eyes'||!clearing(e)).length;}
 get remaining(){return this.queue.length+this.enemies.length;}
 get threats(){return this.enemies.filter(e=>e.state==='active'&&clearing(e));}
 buildingAt(index){return this.buildings.find(b=>b.cell===index&&b.hp>0);}
 canBuild(type,x,y){
  if(!this.active||!TYPES[type]||!Number.isFinite(x)||!Number.isFinite(y)||x<0||x>=W||y<0||y>=H)return{ok:false,reason:'Choose a place in the clearing.'};
  const i=cell(x,y),p=position(i);
  if(((p.x-CX)/(RX-25))**2+((p.y-CY)/(RY-25))**2>1)return{ok:false,reason:'Build inside the clearing, away from the tree line.'};
  if(dist(p,{x:CX,y:CY})<85)return{ok:false,reason:'Leave room around the cat food.'};
  if(this.buildingAt(i))return{ok:false,reason:'That space is occupied. Select it to upgrade or repair.'};
  if(this.threats.some(e=>dist(e,p)<28+e.radius))return{ok:false,reason:'An enemy is too close to build there.'};
  if(this.money<TYPES[type].cost)return{ok:false,reason:'Not enough scrap. Defeat raiders for more.'};
  return{ok:true,cell:i,...p};
 }
 build(type,x,y){const spot=this.canBuild(type,x,y);if(!spot.ok){this.emit('notice',spot.reason);return null;}const b={id:this.nextId++,type,cell:spot.cell,x:spot.x,y:spot.y,level:1,hp:TYPES[type].hp,cooldown:.15,aim:0,flash:0,hurt:0};this.buildings.push(b);this.money-=TYPES[type].cost;this.navVersion++;this.emit('build',`${TYPES[type].name} deployed.`,{x:b.x,y:b.y});return b;}
 upgradeCost(b){return b&&b.level<3?Math.round(TYPES[b.type].cost*.8*b.level):0;}
 upgrade(id){const b=this.buildings.find(v=>v.id===id);if(!this.active||!b||b.level>=3)return false;const price=this.upgradeCost(b);if(this.money<price){this.emit('notice','Not enough scrap for that upgrade.');return false;}const old=stats(b).hp;this.money-=price;b.level++;b.hp+=stats(b).hp-old;this.navVersion++;this.emit('upgrade',`${TYPES[b.type].name} upgraded to tier ${b.level}.`,{x:b.x,y:b.y});return true;}
 repair(id){const b=this.buildings.find(v=>v.id===id);if(!this.active||!b)return false;const max=stats(b).hp,price=Math.max(5,Math.ceil((max-b.hp)*.08));if(b.hp>=max-.01||this.money<price)return false;this.money-=price;b.hp=max;this.emit('repair','Defense repaired.');return true;}
 sell(id){const b=this.buildings.find(v=>v.id===id);if(!this.active||!b)return false;this.money+=Math.floor(TYPES[b.type].cost*(1+.6*(b.level-1))*.65);this.buildings=this.buildings.filter(v=>v!==b);this.navVersion++;this.emit('sell','Defense salvaged.');return true;}
 refill(){if(this.phase!=='build'||this.food>=100||this.money<65)return false;this.money-=65;this.food=Math.min(100,this.food+30);this.emit('repair','Thirty food restored.');return true;}
 bomb(x,y){if(!this.active||this.money<50||this.bombCooldown>0||!clearing({x,y}))return false;this.money-=50;this.bombCooldown=5;this.effects.push({type:'blast',x,y,r:115,life:.7,max:.7});this.emit('bomb','Bomb detonated.',{x,y});for(const e of [...this.threats])if(dist(e,{x,y})<115+e.radius)this.hit(e,145,'bomb');return true;}
 bait(x,y){if(!this.active||this.money<25||!clearing({x,y})||dist({x,y},{x:CX,y:CY})<80)return false;this.money-=25;this.baits.push({id:this.nextId++,x,y,life:9});this.emit('bait','Bait down. Draw them away from the bowl.',{x,y});return true;}
 startWave(){if(this.phase!=='build'||this.wave>=3)return false;this.phase='wave';this.wave++;this.spawnClock=0;this.waveKills=0;this.queue=[];
  const n=this.config.counts[this.wave-1];for(let i=0;i<n;i++){const types=this.config.types,type=types[Math.floor(this.random()*types.length)];const gate=this.config.gates[(Math.floor(i/2)+this.wave-1)%this.config.gates.length];this.queue.push({at:i*this.config.interval,type,angle:gate+(this.random()-.5)*.18});}
  if(this.level===4&&this.wave===3)this.queue.push({at:n*this.config.interval+.5,type:'boss',angle:-Math.PI/2});
  this.emit('wave',`Wave ${this.wave} of 3. Watch for eyes in the trees.`);return true;
 }
 spawn(type,angle,warning=3){const t=ENEMIES[type],waveScale=1+Math.max(0,this.wave-1)*.08,e={id:this.nextId++,type,x:CX+Math.cos(angle)*(RX+65),y:CY+Math.sin(angle)*(RY+65),angle,state:'eyes',warning,hp:t.hp*this.config.hp*waveScale,maxHp:t.hp*this.config.hp*waveScale,speed:t.speed*this.config.speed,damage:t.damage*(1+this.level*.08),foodDps:t.eat,armor:t.armor||0,bounty:t.bounty,radius:t.radius,slow:0,flash:0,attackClock:0,route:[],routeTimer:0,nav:-1,goalId:0};this.enemies.push(e);if(type==='boss')this.emit('boss','The Ringmaster is watching. Prepare for the final assault.');return e;}
 hit(e,amount,source){if(e.state!=='active'||!clearing(e)||e.hp<=0)return false;const armor=source==='archer'||source==='bomb'?0:e.armor;e.hp-=amount*(1-armor);e.flash=.13;this.effects.push({type:'hit',x:e.x,y:e.y,life:.22,max:.22,r:8});if(e.hp<=0){this.money+=e.bounty;this.score+=ENEMIES[e.type].points;this.kills++;this.waveKills++;this.effects.push({type:'bloodPool',id:e.id,x:e.x,y:e.y,life:8,max:8,r:e.radius},{type:'bloodBurst',id:e.id,x:e.x,y:e.y,life:.75,max:.75,r:e.radius});this.emit('kill','',{x:e.x,y:e.y,boss:e.type==='boss'});this.enemies=this.enemies.filter(v=>v!==e);}return true;}
 findPath(e,goal){
  const start=cell(e.x,e.y),end=cell(goal.x,goal.y),cost=new Float64Array(COLS*ROWS).fill(Infinity),previous=new Int32Array(COLS*ROWS).fill(-1),open=new Set([start]),closed=new Set();cost[start]=0;
  const heuristic=i=>Math.abs(i%COLS-end%COLS)+Math.abs(Math.floor(i/COLS)-Math.floor(end/COLS));
  while(open.size){let u=-1,best=Infinity;for(const i of open){const n=cost[i]+heuristic(i);if(n<best){best=n;u=i;}}if(u===end)break;open.delete(u);closed.add(u);
   for(const v of [u-1,u+1,u-COLS,u+COLS]){if(v<0||v>=COLS*ROWS||closed.has(v)||Math.abs(v%COLS-u%COLS)+Math.abs(Math.floor(v/COLS)-Math.floor(u/COLS))!==1)continue;const b=this.buildingAt(v);const extra=b&&b.type!=='spike'?b.hp/Math.max(1,e.damage)*e.speed/CELL:0;const n=cost[u]+1+extra;if(n<cost[v]){cost[v]=n;previous[v]=u;open.add(v);}}
  }
  const path=[];let i=end;while(i!==start&&i>=0){path.push(i);i=previous[i];}return i<0?[]:path.reverse();
 }
 attackBuilding(e,b,dt){
  b.hp-=e.damage*dt;b.hurt=.22;e.angle=Math.atan2(b.y-e.y,b.x-e.x);
  if(e.attackClock<=0){this.effects.push({type:'claw',x:e.x,y:e.y,tx:b.x,ty:b.y,life:.22,max:.22});e.attackClock=.45;}
  if(b.hp<=0){this.buildings=this.buildings.filter(v=>v!==b);this.navVersion++;this.emit('destroy',`${TYPES[b.type].name} destroyed.`,{x:b.x,y:b.y});}
 }
 moveEnemy(e,dt){
  if(e.state==='eyes'){e.warning-=dt;if(e.warning<=0){e.state='active';e.routeTimer=0;}return;}
  e.slow=Math.max(0,e.slow-dt);e.flash=Math.max(0,e.flash-dt);e.attackClock=Math.max(0,e.attackClock-dt);
  const bowl={x:CX,y:CY};
  if(dist(e,bowl)<46+e.radius*.3){this.food=Math.max(0,this.food-e.foodDps*dt);if(this.food<=0){this.phase='lost';this.reason='The raccoons ate every last bite of cat food.';this.emit('lose',this.reason);}return;}
  const lure=this.baits.filter(a=>a.life>0&&dist(e,a)<220).sort((a,b)=>dist(e,a)-dist(e,b))[0];
  const siege=ENEMIES[e.type].siege||0,nearby=clearing(e)&&!lure?this.buildings.filter(b=>(b.type!=='spike'||siege)&&dist(e,b)<Math.max(e.radius+26,siege)).sort((a,b)=>dist(e,a)-dist(e,b)):[];
  const victim=nearby[0];if(victim&&dist(e,victim)<e.radius+26){e.goalId=victim.id;this.attackBuilding(e,victim,dt);return;}
  const goal=lure||victim||bowl,goalId=goal.id||0;
  if(lure&&dist(e,lure)<24){lure.life-=dt*2.5;return;}
  e.routeTimer-=dt;if(e.routeTimer<=0||e.nav!==this.navVersion||e.goalId!==goalId||!e.route.length){e.route=this.findPath(e,goal);e.routeTimer=1.2;e.nav=this.navVersion;e.goalId=goalId;}
  const next=e.route.length?position(e.route[0]):goal,b=e.route.length?this.buildingAt(e.route[0]):null;
  if(b&&b.type!=='spike'&&dist(e,b)<e.radius+26){this.attackBuilding(e,b,dt);return;}
  const d=dist(e,next),step=e.speed*(e.slow>0?.48:1)*dt;e.angle=Math.atan2(next.y-e.y,next.x-e.x);if(d<=step){e.x=next.x;e.y=next.y;e.route.shift();}else if(d){e.x+=(next.x-e.x)/d*step;e.y+=(next.y-e.y)/d*step;}
 }
 update(dt){
  if(!this.active)return;dt=Math.min(.05,Math.max(0,dt));this.time+=dt;this.bombCooldown=Math.max(0,this.bombCooldown-dt);this.effects=this.effects.filter(v=>(v.life-=dt)>0);this.baits=this.baits.filter(v=>(v.life-=dt)>0);
  if(this.phase==='wave'){this.spawnClock+=dt;while(this.queue.length&&this.queue[0].at<=this.spawnClock){const q=this.queue.shift();this.spawn(q.type,q.angle);}}
  for(const b of this.buildings){b.cooldown=Math.max(0,b.cooldown-dt);b.flash=Math.max(0,b.flash-dt);b.hurt=Math.max(0,b.hurt-dt);if(b.type==='wall'||b.cooldown>0)continue;const s=stats(b),targets=this.threats.filter(e=>dist(e,b)<s.range+e.radius).sort((a,c)=>dist(a,{x:CX,y:CY})-dist(c,{x:CX,y:CY}));if(!targets.length)continue;
   b.cooldown=s.reload;b.flash=.14;const target=targets[0];b.aim=Math.atan2(target.y-b.y,target.x-b.x);
   if(b.type==='spike'){for(const e of [...targets])this.hit(e,s.damage,'spike');}
   else if(b.type==='mortar'){this.effects.push({type:'blast',x:target.x,y:target.y,r:s.splash,life:.45,max:.45});for(const e of [...this.threats])if(dist(e,target)<s.splash)this.hit(e,s.damage,'mortar');}
   else{this.effects.push({type:b.type==='archer'?'arrow':b.type==='frost'?'ice':'shot',x:b.x,y:b.y,tx:target.x,ty:target.y,life:.13,max:.13});if(b.type==='frost')target.slow=1.6;this.hit(target,s.damage,b.type);}
   this.emit('fire','',{kind:b.type,x:b.x,y:b.y});
  }
  for(const e of [...this.enemies]){this.moveEnemy(e,dt);if(this.phase==='lost')return;}
  if(this.phase==='wave'&&!this.queue.length&&!this.enemies.length){this.money+=45+this.level*10;this.score+=150*this.wave;this.food=Math.min(100,this.food+3);if(this.wave===3){this.phase='won';this.score+=Math.round(this.food)*10+500*(this.level+1);this.emit('win',`${this.config.name} secured.`);}else{this.phase='build';this.emit('clear',`Wave cleared. Repair, upgrade, and prepare wave ${this.wave+1}.`);}}
 }
}
const api={Game,TYPES,ENEMIES,LEVELS,W,H,CELL,CX,CY,RX,RY,COLS,ROWS,dist,cell,position,clearing,stats};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.Siege=api;
})(typeof globalThis!=='undefined'?globalThis:this);
