/* Raccoon Retreat: deterministic, renderer-independent simulation. */
(function(root){
 'use strict';
 const POS={door:{x:350,y:335},bowl:{x:543,y:479},bridge:{x:638,y:538},bridgeTop:{x:600,y:501},bridgeFoot:{x:678,y:571},forest:{x:1140,y:610},hatch:{x:755,y:568},dog:{x:825,y:546},shed:{x:996,y:356},feeder:{x:801,y:381}};
 const DECK={left:458,right:627,top:414,bottom:515};
 const onDeck=a=>a.x>=DECK.left&&a.x<=DECK.right&&a.y>=DECK.top&&a.y<=DECK.bottom;
 const LEVELS=[
  {name:'The supper shuffle',cats:1,raccoons:1,duration:42,speed:43,delay:9,catGap:0,description:'One hungry cat and one uninvited guest. A raised feeding deck, one drawbridge, and a hungry visitor. Time the ramp, supper, and the front door.',tip:'B lowers the ramp for Maple. Raise it before Bandit climbs up, but lower it again so Maple can get home. Never raise it with both on the deck!'},
  {name:'Supper for two',cats:2,raccoons:2,duration:53,speed:50,delay:7,catGap:3,description:'Miso joins Maple for supper. Two raccoons have noticed the dog food, and they do not wait their turn.',tip:'Both cats must eat and get inside. Click the dog-food tin to cover it. A splash can send several nearby raccoons retreating.'},
  {name:'Three is a crowd',cats:3,raccoons:3,duration:64,speed:57,delay:6,catGap:5,description:'Clover follows the supper crowd. Three sets of striped paws spread out between the bowl, house, and shed.',tip:'Some raccoons prefer the cat bowl; others dash for an open door. An apple on the soft chute can lure a whole group.'},
  {name:'The midnight rush',cats:4,raccoons:4,duration:76,speed:65,delay:5,catGap:6,description:'Pip arrives late, four raccoons are on the prowl, and the bird feeder is suddenly very popular.',tip:'Cats arrive in waves: keep checking the doorstep. Raise the feeder, reset the shed latch, and save your apples for busy moments.'},
  {name:'The great backyard siege',cats:5,raccoons:6,duration:90,speed:76,delay:4,catGap:7,description:'Five hungry cats. Six fast raccoons. Ninety seconds. Juniper arrives last, and every open door is an opportunity.',tip:'EXPERT FINALE: group raccoons with apples, catch them in the chute, and splash the stragglers. Close the door between cats. Space prioritizes danger near the door or bowl.'}
 ];
 const CAT_NAMES=['Maple','Miso','Clover','Pip','Juniper'],RACCOON_NAMES=['Bandit','Pickles','Pebble','Button','Noodle','Scout'];
 const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
 function move(a,b,speed,dt){const d=distance(a,b);if(d<speed*dt){a.x=b.x;a.y=b.y;return true;}if(d){a.face=b.x>=a.x?1:-1;a.x+=(b.x-a.x)/d*speed*dt;a.y+=(b.y-a.y)/d*speed*dt;}return false;}
 // Ground routes go around the raised deck, never through its walls.
 function groundBlocked(a,b){
  let lo=0,hi=1;
  for(const [axis,min,max] of [['x',DECK.left-12,DECK.right+12],['y',DECK.top-12,DECK.bottom+12]]){
   const d=b[axis]-a[axis];if(Math.abs(d)<1e-8){if(a[axis]<=min||a[axis]>=max)return false;continue;}
   let p=(min-a[axis])/d,q=(max-a[axis])/d;if(p>q)[p,q]=[q,p];lo=Math.max(lo,p);hi=Math.min(hi,q);if(lo>=hi)return false;
  }
  return hi>0&&lo<1;
 }
 function groundMove(a,b,speed,dt){
  if(!groundBlocked(a,b))return move(a,b,speed,dt);
  const nodes=[a,{x:DECK.left-14,y:DECK.top-14},{x:DECK.right+14,y:DECK.top-14},{x:DECK.right+14,y:DECK.bottom+14},{x:DECK.left-14,y:DECK.bottom+14},b];
  const costs=nodes.map(()=>Infinity),previous=[],done=new Set();costs[0]=0;
  for(let step=0;step<nodes.length;step++){
   let i=-1;for(let j=0;j<nodes.length;j++)if(!done.has(j)&&(i<0||costs[j]<costs[i]))i=j;
   if(i<0||!Number.isFinite(costs[i]))break;if(i===nodes.length-1)break;done.add(i);
   for(let j=1;j<nodes.length;j++)if(!done.has(j)&&!groundBlocked(nodes[i],nodes[j])){const cost=costs[i]+distance(nodes[i],nodes[j]);if(cost<costs[j]){costs[j]=cost;previous[j]=i;}}
  }
  let next=nodes.length-1;if(!Number.isFinite(costs[next]))return false;
  while(previous[next]!==0&&previous[next]!==undefined)next=previous[next];move(a,nodes[next],speed,dt);return false;
 }
 class Game{
  constructor(level=0,difficulty='classic',seed=1){
   this.level=Math.max(0,Math.min(4,level));this.config=LEVELS[this.level];this.difficulty=difficulty;this.factor=difficulty==='cozy'?.72:difficulty==='sneaky'?1.23:1;this.seed=seed;
   this.time=0;this.status='playing';this.doorOpen=false;this.foodMax=100+40*(this.config.cats-1);this.food=this.foodMax;this.score=0;this.raids=0;this.squirts=0;this.chutes=0;
   this.waterCooldown=0;this.hatchCooldown=0;this.hatchOpen=0;this.applesLeft=3;this.apples=[];this.events=[];this.callBoost=0;this.callCooldown=0;
   this.bridgeUp=true;this.bridgeLift=1;
   const starts=[[218,600],[135,540],[347,648],[110,622],[410,659]];
   this.cats=Array.from({length:this.config.cats},(_,i)=>({id:i,name:CAT_NAMES[i],x:starts[i][0],y:starts[i][1],face:1,full:0,state:i?'arriving':'walking',wait:i*this.config.catGap}));
   const entries=[[1140,610],[1168,463],[1080,663],[1189,557],[1086,427],[1008,675]];
   this.raccoons=Array.from({length:this.config.raccoons},(_,i)=>({id:i,name:RACCOON_NAMES[i],x:entries[i][0],y:entries[i][1],spawn:{x:entries[i][0],y:entries[i][1]},face:-1,state:'away',wait:this.config.delay+i*(this.level===4?1.9:3),target:'bowl',work:0,stolen:0}));
   this.cat=this.cats[0];this.raccoon=this.raccoons[0];
   this.resources={dog:{active:this.level>=1,closed:false,supply:100,pry:0,raids:0},shed:{active:this.level>=2,closed:true,supply:100,pry:0,raids:0},feeder:{active:this.level>=3,raised:0,supply:100,pry:0,raids:0}};
  }
  random(){this.seed=(Math.imul(this.seed,1664525)+1013904223)>>>0;return this.seed/4294967296;}
  emit(type,message,extra={}){this.events.push({type,message,...extra});}
  drainEvents(){return this.events.splice(0);}
  toggleDoor(){if(this.status!=='playing')return false;this.doorOpen=!this.doorOpen;this.emit('door',this.doorOpen?'Door open. Welcome the cats — watch every striped tail!':'Door closed. Cozy and secure.');return true;}
  toggleBridge(){
   if(this.status!=='playing')return false;
   if(!this.bridgeUp&&[...this.cats,...this.raccoons].some(a=>a.crossing)){this.emit('bridge','Wait for the animals on the ramp to reach the other side before raising it.');return false;}
   this.bridgeUp=!this.bridgeUp;
   this.emit('bridge',this.bridgeUp?'Raising the drawbridge. Never strand a raccoon on the feeding deck with the cats!':'Lowering the drawbridge. Cats can climb up for supper — raccoons can too.');return true;
  }
  get bridgePassable(){return !this.bridgeUp&&this.bridgeLift<=.001;}
  get deckCats(){return this.cats.filter(c=>!['home','arriving'].includes(c.state)&&onDeck(c));}
  get deckRaccoons(){return this.raccoons.filter(r=>r.state!=='away'&&onDeck(r));}
  checkBridgeTrap(){if(this.bridgeLift>=.999&&this.deckCats.length&&this.deckRaccoons.length){this.finish('lost','The raised drawbridge trapped a raccoon with the cats on the feeding deck. Leave an escape route until every raccoon is off the deck!');return true;}return false;}
  moveAnimal(a,p,speed,dt){
   a.waitingBridge=false;
   if(a.crossing){
    if(!this.bridgePassable){a.waitingBridge=true;return false;}
    if(move(a,a.crossing==='up'?POS.bridgeTop:POS.bridgeFoot,speed,dt))a.crossing=null;return false;
   }
   if(onDeck(p)){
    if(onDeck(a))return move(a,p,speed,dt);
    if(groundMove(a,POS.bridgeFoot,speed,dt)){if(this.bridgePassable)a.crossing='up';else a.waitingBridge=true;}return false;
   }
   if(onDeck(a)){
    if(move(a,POS.bridgeTop,speed,dt)){if(this.bridgePassable)a.crossing='down';else a.waitingBridge=true;}return false;
   }
   return groundMove(a,p,speed,dt);
  }
  squirt(x,y){
   if(this.status!=='playing'||this.waterCooldown>0)return false;
   this.waterCooldown=3.8-this.level*.3;this.squirts++;
   const hits=this.raccoons.filter(r=>r.state!=='away'&&distance(r,{x,y})<86);
   for(const r of hits){r.state='retreat';r.wait=4;r.work=0;r.stolen=0;this.score+=20;}
   this.emit('water',hits.length>1?`A group splash! ${hits.length} raccoons sent back to the trees.`:hits.length?'A little splash! Back to the trees.':'Splash! Aim a little closer to those striped paws.',{x,y,hit:hits.length>0,hits:hits.length});return true;
  }
  urgentRaccoon(){const active=this.raccoons.filter(r=>r.state!=='away'&&r.state!=='retreat');const risk=r=>Math.min(distance(r,POS.bowl),this.doorOpen?distance(r,POS.door)*.65:Infinity);return active.sort((a,b)=>risk(a)-risk(b))[0]||null;}
  apple(x,y){if(this.status!=='playing'||!this.applesLeft)return false;x=Math.max(80,Math.min(1160,x));y=Math.max(375,Math.min(655,y));this.applesLeft--;this.apples.push({x,y,life:18,eaten:0,id:this.time+this.random()});this.emit('apple','An apple for the woodland crew. Time to regroup!',{x,y});return true;}
  trap(){if(this.status!=='playing'||this.hatchCooldown>0)return false;this.hatchOpen=5;this.hatchCooldown=12;this.emit('hatch','Soft chute open! Lure the raccoons onto the wooden hatch.');return true;}
  call(){if(this.status!=='playing'||this.callCooldown>0||this.allHome)return false;this.callBoost=4;this.callCooldown=6;this.emit('call','Here, kitties! Supper first, then your warm beds.');return true;}
  secure(key){const r=this.resources[key];if(this.status!=='playing'||!r||!r.active)return false;if(key==='feeder'){if(r.raised>0)return false;r.raised=8;}else{r.closed=true;r.pry=0;}this.emit('secure',key==='dog'?'Dog food covered. Mischief will have to work for it.':key==='shed'?'Shed latched. The birdseed is safe for now.':'Feeder raised. Breakfast belongs to the birds.');return true;}
  finish(status,reason){this.status=status;this.reason=reason;if(status==='won'){this.score+=Math.round(this.foodPercent*3)+Math.max(0,150-this.raids*30)+200;this.emit('win','Sunrise! Every cat is fed and safely home.');}else this.emit('lose',reason);}
  pickTarget(r=this.raccoon){
   const role=r.id%3,list=[{key:'bowl',p:POS.bowl,weight:role===0?1.7:1.05}];
   if(this.doorOpen)list.push({key:'door',p:POS.door,weight:role===1?3.2:1.65});
   for(const key of ['dog','shed','feeder']){const v=this.resources[key];if(v.active&&v.supply>0&&!(key==='feeder'&&v.raised>0))list.push({key,p:POS[key],weight:role===2?1.6:key==='dog'?1.1:.8});}
   const apples=this.apples.filter(a=>a.life>0&&a.eaten<4);if(apples.length)return{key:'apple',p:apples.reduce((a,b)=>distance(r,a)<distance(r,b)?a:b)};
   list.sort((a,b)=>distance(r,a.p)/a.weight-distance(r,b.p)/b.weight);return list[0];
  }
  updateCat(c,dt){
   const cs=48*(this.callBoost>0?1.65:1);
   if(c.state==='arriving'){c.wait-=dt;if(c.wait<=0){c.state='walking';this.emit('cat',`${c.name} has arrived for supper! ${this.cats.length} cats need a safe night.`);}return;}
   const seats=[[-31,9],[19,19],[38,-14],[-18,-22],[-50,34]],seat=seats[c.id];
   if(c.state==='walking'){if(this.moveAnimal(c,{x:POS.bowl.x+seat[0],y:POS.bowl.y+seat[1]},cs,dt)){c.state='eating';this.emit('cat',`${c.name} found supper. Keep the bowl safe!`);}}
   else if(c.state==='eating'){const amount=Math.min(dt/5.5,1-c.full,this.food/35);c.full+=amount;this.food=Math.max(0,this.food-amount*35);if(c.full>=.9999){c.full=1;c.state='returning';this.score+=100;this.emit('cat',`${c.name} has a full tummy and is heading to the house.`);}}
   else if(c.state==='returning'){const q=[0,-24,24,-44,44][c.id];if(this.moveAnimal(c,{x:POS.door.x+q,y:POS.door.y+25+Math.abs(q)*.32},cs,dt)){c.state='waiting';this.emit('cat',`${c.name} is at the doorstep. Open the door to let them in.`);}}
   else if(c.state==='waiting'&&this.doorOpen){if(move(c,POS.door,cs,dt)){c.state='home';this.score+=150;this.emit('home',this.allHome?'Every cat is home! Close the door and guard the food until sunrise.':`${c.name} is home! ${this.cats.length-this.homeCount} more to get inside.`);}}
  }
  updateRaccoon(r,dt){
   if(r.state==='away'){r.wait-=dt;if(r.wait<=0){r.state='walking';r.x=r.spawn.x;r.y=r.spawn.y;this.emit('arrival',`${r.name} is coming out of the forest. Keep an eye on those paws!`);}return;}
   if(r.state==='retreat'){const arrived=this.moveAnimal(r,r.spawn,145,dt);r.wait-=dt;if(arrived&&r.wait<=0){r.state='away';r.wait=this.level===4?1.5:2.2;}return;}
   if(this.hatchOpen>0&&distance(r,POS.hatch)<46){r.state='away';r.wait=this.level===4?6:7;r.work=0;r.stolen=0;this.chutes++;this.score+=70;this.emit('chute',`Whoosh! ${r.name} slides safely back to the forest.`,{x:r.x,y:r.y});return;}
   const target=this.pickTarget(r);if(target.key!==r.target){r.work=0;r.stolen=0;}r.target=target.key;
   const at=this.moveAnimal(r,target.p,this.config.speed*this.factor*(1+r.id*.025),dt);r.state=at?'busy':'walking';if(!at)return;
   if(target.key==='door'&&this.doorOpen){this.finish('lost',`${r.name} slipped into the house. Every raccoon needs watching when the door is open!`);return;}
   if(target.key==='bowl'){const n=Math.min(this.food,dt*12*this.factor);this.food-=n;r.stolen+=n;if(this.food<=.001){this.food=0;this.finish('lost','The raccoons ate all the cat food. The cats need you to guard their supper!');}return;}
   if(target.key==='apple'){target.p.eaten+=dt;return;}
   const v=this.resources[target.key];if(!v)return;
   if(v.closed){v.pry+=dt;if(v.pry>=(target.key==='dog'?4.3:6)/this.factor){v.closed=false;v.pry=0;this.emit('pry',target.key==='dog'?'Clever paws opened the dog-food lid!':'The shed latch is loose! Click it to secure it.');}return;}
   v.supply=Math.max(0,v.supply-dt*15*this.factor);r.stolen+=dt*15*this.factor;
   if(r.stolen>=25||v.supply===0){v.raids++;this.raids++;this.score=Math.max(0,this.score-30);this.emit('raid',`${r.name} borrowed a snack from the ${target.key==='dog'?'dog-food tin':target.key==='shed'?'shed':'feeder'}!`);r.state='retreat';r.wait=3;r.work=0;r.stolen=0;}
  }
  update(dt){
   if(this.status!=='playing')return;dt=Math.min(.05,Math.max(0,dt));this.time+=dt;
   this.bridgeLift=this.bridgeUp?Math.min(1,this.bridgeLift+dt/.7):Math.max(0,this.bridgeLift-dt/.7);
   if(this.checkBridgeTrap())return;
   for(const k of ['waterCooldown','hatchCooldown','hatchOpen','callBoost','callCooldown'])this[k]=Math.max(0,this[k]-dt);
   this.resources.feeder.raised=Math.max(0,this.resources.feeder.raised-dt);this.apples=this.apples.filter(a=>(a.life-=dt)>0&&a.eaten<4);
   for(const c of this.cats)this.updateCat(c,dt);
   for(const r of this.raccoons){this.updateRaccoon(r,dt);if(this.status!=='playing')return;}
   if(this.checkBridgeTrap())return;
   if(this.time>=this.config.duration&&this.allHome)this.finish('won','Every cat is fed and home. The house and cat food are safe.');
  }
  get foodPercent(){return Math.max(0,this.food/this.foodMax*100);}
  get homeCount(){return this.cats.filter(c=>c.state==='home').length;}
  get fedCount(){return this.cats.filter(c=>c.full>=1).length;}
  get allHome(){return this.cats.every(c=>c.state==='home'&&c.full>=1);}
  get remaining(){return Math.max(0,this.config.duration-this.time);}
 }
 const api={Game,LEVELS,POS,DECK,onDeck,distance};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.Retreat=api;
})(typeof globalThis!=='undefined'?globalThis:this);
