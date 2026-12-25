'use strict';
const canvas=document.getElementById('world'), VW=1440,VH=810,COLS=3,ROWS=3,ZW=1200,ZH=850,W=COLS*ZW,H=ROWS*ZH;
const screenCtx=canvas.getContext('2d',{alpha:false,desynchronized:true});let ctx=screenCtx;
const $=id=>document.getElementById(id), rand=(a,b)=>a+Math.random()*(b-a), clamp=(v,a,b)=>Math.max(a,Math.min(b,v)), dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
let state='ready', count=0, health=100, time=0, prev=0, best=0, target=null, keys=new Set(), drops=[], bugs=[], particles=[], lastHit=-10,  backTime=0, hintTimer=0, hudTimer=0, boostCooldown=0, boosting=0, boostX=1, boostY=0, lastMoveX=1, lastMoveY=0, puffTimer=0, puffs=[], catcher=null, power=null, shield=0, turbo=0,  caughtCooldown=0, bossKills=0, nextBossAt=12, clawCooldown=0, clawFlash=0, boostSerial=0, defeatedSprite=null, clawAngle=null;
let patrols=[],level=1,xp=0,xpGoal=6,patrolTimer=6,autoTimer=0,autoFlash=0,nextBossTime=35,upgrades={claws:0,stink:0,speed:0,coat:0,magnet:0,spark:0,orbit:0,regen:0,luck:0,acorn:0,foxfire:0,bramble:0,moonbeam:0},levelChoices=[],selectedUpgrade=0,evolutions=new Set(),stormFlash=0,tornadoTimer=0,wave=1,lastWave=0,damageFlash=0,damagePop=null,hitReact=0,hitCue=0,hitType="hunter";
try{best=Number(localStorage.getItem('lantern-rain-snack-best')||0)}catch{} $('best').textContent=best;
const player={x:600,y:425,face:1,walk:0}, camera={x:0,y:0};
const worldNames=['Lantern Row','Mosswood Park','Old Brick Market','Willow Crossing','Moonlight Square','Railway Gardens','Puddlewick','Firefly Lane','Midnight Heights'];
const palettes=[['#344b45','#2c3f47','#526d60'],['#284d40','#2c4145','#648468'],['#4c403d','#3b4148','#846f5a'],['#37545b','#344850','#6a8d8b'],['#504744','#39434d','#977d70'],['#35464a','#3e4550','#607c86'],['#3e505b','#344754','#7596aa'],['#4a4d39','#39494a','#898c50'],['#3e394e','#323d50','#897ba4']];
const centers=[[520,410],[1580,340],[2970,470],[390,1230],[1840,1200],[3070,1280],[670,2130],[1640,2140],[3040,2090]];
const zones=worldNames.map((name,i)=>({id:i,name,x:i%COLS*ZW,y:Math.floor(i/COLS)*ZH,cx:centers[i][0],cy:centers[i][1],palette:palettes[i]}));
const visited=new Set(),obstacles=[],lamps=[],petals=[],forestFlowers=[],groundPatches=[],forestMotes=[];
const glades=[
 {x:930,y:730,kind:'wisp',name:'Firefly Grove'},
 {x:1600,y:250,kind:'moon',name:'Moonstone Hollow'},
 {x:2950,y:740,kind:'bloom',name:'Bluebell Clearing'},
 {x:400,y:1440,kind:'bloom',name:'Fern Meadow'},
 {x:1800,y:1480,kind:'wisp',name:'Silverleaf Grove'},
 {x:2860,y:1990,kind:'moon',name:'Starlit Glade'}
].map((g,i)=>({...g,id:i,r:125,claimed:false}));
const gladeStyle={wisp:{color:'#b2f6d7',dark:'#438b81',icon:'✧'},moon:{color:'#c9d6ff',dark:'#6b77aa',icon:'☾'},bloom:{color:'#f4bcd8',dark:'#b07a9e',icon:'✿'}};
let currentZone=-1,spiritTime=0,spiritZap=0;
const rain=Array.from({length:135},()=>({x:rand(0,VW),y:rand(0,VH),speed:rand(185,390),len:rand(9,22),a:rand(.05,.20)}));
let seed=456;const seeded=()=>{seed=(seed*16807)%2147483647;return seed/2147483647};
const visible=(o,pad=100)=>o.x>=camera.x-pad&&o.x<=camera.x+VW+pad&&o.y>=camera.y-pad&&o.y<=camera.y+VH+pad;
function setCamera(){camera.x=clamp(player.x-VW/2,0,W-VW);camera.y=clamp(player.y-VH/2,0,H-VH)}
function zoneAt(o){let best=0,d=Infinity;for(const z of zones){const n=Math.hypot(o.x-z.cx,o.y-z.cy);if(n<d){d=n;best=z.id}}return best}
// Connected, curved trails instead of a rectangular street grid.
const trailRoutes=[
 [[-100,440],[430,395],[850,520],[1290,405],[1760,315],[2220,520],[2710,370],[3200,460],[3700,250]],
 [[-100,1500],[320,1150],[780,1350],[1160,1100],[1690,1190],[2080,1460],[2550,1250],[3040,1450],[3700,1170]],
 [[-100,2160],[530,2180],[1060,1990],[1550,2200],[2040,2040],[2440,2250],[2980,2090],[3700,2270]],
 [[520,-100],[510,410],[690,870],[430,1220],[570,1630],[520,2170],[825,2650]],
 [[1560,-100],[1690,340],[1520,790],[1720,1190],[1550,1720],[1730,2170],[1520,2650]],
 [[2860,-100],[2870,420],[3090,800],[2960,1350],[3200,1700],[2990,2100],[3140,2650]],
 [[900,530],[1130,890],[1740,1200],[2190,1800],[2550,2220]],
 [[2240,520],[2550,830],[2690,1260],[2390,1740],[1710,2170]]
];
function smoothTrail(points){const result=[];for(let i=0;i<points.length-1;i++){const a=points[Math.max(0,i-1)],b=points[i],c=points[i+1],d=points[Math.min(points.length-1,i+2)];for(let j=0;j<14;j++){const t=j/14,t2=t*t,t3=t*t*t;result.push([0,1].map(k=>.5*((2*b[k])+(-a[k]+c[k])*t+(2*a[k]-5*b[k]+4*c[k]-d[k])*t2+(-a[k]+3*b[k]-3*c[k]+d[k])*t3)))}}result.push(points.at(-1));return result}
const trails=trailRoutes.map((p,i)=>({points:smoothTrail(p),width:i<3?112:i<6?74:48}));
function trailDistance(x,y){let min=Infinity;for(const t of trails)for(const p of t.points)min=Math.min(min,Math.hypot(p[0]-x,p[1]-y)-t.width/2);return min}
function makeLandscape(){
 // Leave generous connected meadows. Flowers, ferns and grass are decorative, not collision bodies.
 for(let n=0;n<1500&&obstacles.length<58;n++){
  const x=65+seeded()*(W-130),y=65+seeded()*(H-130),type=['willow','willow','rock','log','pond','hedge'][Math.floor(seeded()*6)],r=type==='pond'?42+seeded()*21:type==='hedge'?24+seeded()*13:type==='willow'?21+seeded()*9:17+seeded()*11;
  if(Math.hypot(x-600,y-425)<230||trailDistance(x,y)<r+22||glades.some(g=>Math.hypot(x-g.x,y-g.y)<g.r+r+48)||obstacles.some(o=>Math.hypot(o.x-x,o.y-y)<o.r+r+100))continue;
  obstacles.push({x,y,r,type,angle:seeded()*Math.PI*2,variant:seeded()});
 }
 for(const t of trails.slice(0,6))for(let j=5;j<t.points.length-3;j+=22){const p=t.points[j],q=t.points[j+1],a=Math.atan2(q[1]-p[1],q[0]-p[0])+Math.PI/2,offset=t.width/2+20;const x=p[0]+Math.cos(a)*offset,y=p[1]+Math.sin(a)*offset;if(x>35&&x<W-35&&y>40&&y<H-35&&!obstacles.some(o=>Math.hypot(o.x-x,o.y-y)<o.r+20))lamps.push({x,y})}
 for(let j=0;j<1700;j++){const x=seeded()*W,y=seeded()*H;if(trailDistance(x,y)>5)petals.push({x,y,s:2+seeded()*5,color:['#6f9079','#50745e','#a0a77d','#416b62'][Math.floor(seeded()*4)]})}
 for(let i=0;i<130;i++){const x=seeded()*W,y=seeded()*H;groundPatches.push({x,y,r:35+seeded()*115,t:seeded()});if(trailDistance(x,y)>15)for(let j=0;j<5+Math.floor(seeded()*5);j++){const a=seeded()*Math.PI*2,r=seeded()*29;forestFlowers.push({x:x+Math.cos(a)*r,y:y+Math.sin(a)*r,s:2+seeded()*4,hue:Math.floor(seeded()*4),angle:seeded()*Math.PI*2})}}
 for(const g of glades)for(let i=0;i<18;i++){const a=i*Math.PI*2/18+seeded()*.3,r=72+seeded()*34;forestFlowers.push({x:g.x+Math.cos(a)*r,y:g.y+Math.sin(a)*r,s:3+seeded()*4,hue:g.kind==='bloom'?2:1,angle:a})}
 for(let i=0;i<98;i++)forestMotes.push({x:seeded()*W,y:seeded()*H,phase:seeded()*Math.PI*2,amp:6+seeded()*12,s:1.1+seeded()*1.7});
}
makeLandscape();
function bodyRadius(o){return o===player?17:o===catcher?25:o.kind===2?22:19}
const obstacleCells=new Map(),OBSTACLE_CELL=160;
for(const b of obstacles){const key=Math.floor(b.x/OBSTACLE_CELL)+','+Math.floor(b.y/OBSTACLE_CELL);if(!obstacleCells.has(key))obstacleCells.set(key,[]);obstacleCells.get(key).push(b)}
function insideObstacle(o,r=0){const col=Math.floor(o.x/OBSTACLE_CELL),row=Math.floor(o.y/OBSTACLE_CELL);for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){const bucket=obstacleCells.get((col+dx)+','+(row+dy));if(!bucket)continue;for(const b of bucket){const x=o.x-b.x,y=o.y-b.y,rr=b.r+r;if(x*x+y*y<rr*rr)return true}}return false}
function bodies(){return catcher?[player,...patrols,catcher]:[player,...patrols]}
function blockedBody(o,x,y,r=bodyRadius(o),others=bodies()){
 if(x<r+12||x>W-r-12||y<r+12||y>H-r-12||insideObstacle({x,y},r))return true;
 return others.some(b=>{if(b===o)return false;const dx=x-b.x,dy=y-b.y,rr=r+bodyRadius(b)-.25;return dx*dx+dy*dy<rr*rr})
}
function moveBody(o,dx,dy,others=bodies(),slide=true){
 const steps=Math.max(1,Math.ceil(Math.hypot(dx,dy)/5)),r=bodyRadius(o);let moved=0;
 for(let j=0;j<steps;j++){
  const sx=dx/steps,sy=dy/steps,x=o.x,y=o.y,opts=[[sx,sy]];
  if(slide){opts.push(...(Math.abs(sx)>Math.abs(sy)?[[sx,0],[0,sy]]:[[0,sy],[sx,0]]));if(o===player){const c=.866,h=.5;opts.push([sx*c-sy*h,sy*c+sx*h],[sx*c+sy*h,sy*c-sx*h])}}
  for(const [vx,vy] of opts){if(Math.abs(vx)+Math.abs(vy)<.001||blockedBody(o,x+vx,y+vy,r,others))continue;o.x=x+vx;o.y=y+vy;moved+=Math.hypot(vx,vy);break}
 }
 return moved
}
function freeSpawn(radiusMin,radiusMax,avoid=0,r=26){
 for(let i=0;i<70;i++){const a=rand(0,Math.PI*2),d=rand(radiusMin,radiusMax),p={x:clamp(player.x+Math.cos(a)*d,48,W-48),y:clamp(player.y+Math.sin(a)*d,48,H-48)};if(dist(p,player)>=avoid&&!insideObstacle(p,r)&&!bodies().some(b=>dist(p,b)<r+bodyRadius(b)+5))return p}
 return null
}
function dropPosition(origin,range=35){for(let i=0;i<25;i++){const a=rand(0,Math.PI*2),d=rand(8,range),p={x:clamp(origin.x+Math.cos(a)*d,22,W-22),y:clamp(origin.y+Math.sin(a)*d,22,H-22)};if(!insideObstacle(p,6))return p}return {x:origin.x,y:origin.y}}
function readStorage(k,fall){try{return JSON.parse(localStorage.getItem(k))??fall}catch{return fall}}
function writeStorage(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch{}}
const outfits=[
{id:'classic',name:'Golden Raincoat',coat:'#e8b957',trim:'#a97232',hat:'hood',price:0},
{id:'moss',name:'Moss Explorer',coat:'#77b58b',trim:'#345a47',hat:'hood',price:12},
{id:'berry',name:'Berry Detective',coat:'#a66f9f',trim:'#634d79',hat:'cap',price:20},
{id:'moon',name:'Moonlight Cape',coat:'#89a9e9',trim:'#4a548b',hat:'star',price:32},
{id:'ember',name:'Ember Hoodie',coat:'#e18961',trim:'#a3423f',hat:'hood',price:42},
{id:'ghost',name:'Little Ghost',coat:'#d5e3e8',trim:'#8899b9',hat:'ghost',price:56},
{id:'crown',name:'Golden Trash King',coat:'#cc9b43',trim:'#856543',hat:'crown',price:80},
{id:'cosmic',name:'Cosmic Wanderer',coat:'#8879cc',trim:'#574278',hat:'star',price:110}
];
// Wardrobe items are cosmetic only. Legacy outfits unlock their matching coat and hat.
const wardrobe={
 animal:[
  {id:'raccoon',name:'Raccoon',price:0,fur:['#d4dbd8','#929fa2','#dce0d8','#35434b','#626b71','#b2b9b3']},
  {id:'fox',name:'Red fox',price:28,fur:['#efa66b','#b7633f','#fff0d4','#874a3a','#bb673e','#fff0d4']},
  {id:'cat',name:'Kitten',price:28,fur:['#c7c0b9','#92847a','#f0e4d9','#5e5559','#92847a','#d8c6b7']},
  {id:'bunny',name:'Bunny',price:32,fur:['#efe6da','#b9a7a5','#fff2e7','#796774','#d2c4c5','#fff1e7']},
  {id:'panda',name:'Panda',price:40,fur:['#f2ede2','#c9cbca','#fff6e9','#303b40','#303b40','#e8e9e2']},
  {id:'redpanda',name:'Red panda',price:48,fur:['#e99d66','#a6573b','#fbe4c9','#703d36','#a6573b','#e6aa77']}
 ],
 coat:outfits.map(({id,name,coat,trim,price})=>({id,name,coat,trim,price})).concat([
  {id:'rose',name:'Strawberry coat',coat:'#f19fb1',trim:'#a74d74',price:18},
  {id:'midnight',name:'Midnight coat',coat:'#536379',trim:'#283646',price:25}
 ]),
 hat:[
  {id:'hood',name:'Rain hood',price:0},{id:'none',name:'No hat',price:0},
  {id:'cap',name:'Detective cap',price:14},{id:'beanie',name:'Cozy beanie',price:12},
  {id:'bucket',name:'Bucket hat',price:16},{id:'star',name:'Star wizard hat',price:26},
  {id:'ghost',name:'Ghost hood',price:28},{id:'crown',name:'Trash king crown',price:45}
 ],
 glasses:[
  {id:'none',name:'No glasses',price:0},{id:'round',name:'Round spectacles',price:10,frame:'#e6bc79',lens:'#9bc9ce77'},
  {id:'shades',name:'Classic sunglasses',price:14,frame:'#252c38',lens:'#182431'},
  {id:'heart',name:'Heart shades',price:18,frame:'#eb8fa7',lens:'#773a63'},
  {id:'star',name:'Star shades',price:22,frame:'#f5cd67',lens:'#695b99'}
 ],
 shoes:[
  {id:'none',name:'Bare paws',price:0},{id:'boots',name:'Yellow rain boots',price:10,color:'#e8b957',sole:'#916331'},
  {id:'sneakers',name:'White sneakers',price:14,color:'#f1eee3',sole:'#687a82'},
  {id:'berry',name:'Berry boots',price:16,color:'#c575a1',sole:'#703b69'},
  {id:'cosmic',name:'Galaxy kicks',price:26,color:'#a1a4ee',sole:'#4d4b97'}
 ],
 fur:[
  {id:'natural',name:'Natural fur',price:0},
  {id:'cream',name:'Vanilla cream',price:12,fur:['#fff0d2','#d8ba96','#fff5e4','#8d7162','#c9a482','#f5dfc2']},
  {id:'charcoal',name:'Charcoal',price:12,fur:['#78848c','#414c59','#b6c2c4','#252e3c','#3c4653','#83969f']},
  {id:'rose',name:'Rose quartz',price:18,fur:['#efb4c0','#bd7890','#ffe3dc','#89516d','#b96e91','#f0c0cd']},
  {id:'mint',name:'Mint cloud',price:18,fur:['#a8dbc9','#6bad9e','#e1f4dc','#396d71','#609b98','#c5e9d7']},
  {id:'lavender',name:'Lavender',price:20,fur:['#c9bce9','#8d82b9','#f0e4fb','#625785','#8174b1','#d3c9f1']}
 ]
};
const wardrobeKey=(slot,id)=>slot+':'+id;
const findItem=(slot,id)=>wardrobe[slot].find(o=>o.id===id)||wardrobe[slot][0];
const savedProfile=readStorage('lantern-rain-profile-v1',{})||{};
const legacyOwned=Array.isArray(savedProfile.owned)?savedProfile.owned.filter(id=>outfits.some(o=>o.id===id)):['classic'];
const legacyEquipped=legacyOwned.includes(savedProfile.equipped)?savedProfile.equipped:'classic';
const legacyOutfit=outfits.find(o=>o.id===legacyEquipped)||outfits[0];
const unlocked=new Set(Object.entries(wardrobe).flatMap(([slot,items])=>items.filter(o=>o.price===0).map(o=>wardrobeKey(slot,o.id))));
if(!Array.isArray(savedProfile.wardrobeOwned))for(const id of legacyOwned){const o=outfits.find(o=>o.id===id);unlocked.add(wardrobeKey('coat',id));unlocked.add(wardrobeKey('hat',o.hat))}
for(const [slot,items] of Object.entries(wardrobe))for(const o of items)if(Array.isArray(savedProfile.wardrobeOwned)&&savedProfile.wardrobeOwned.includes(wardrobeKey(slot,o.id)))unlocked.add(wardrobeKey(slot,o.id));
const equipped={animal:'raccoon',coat:unlocked.has(wardrobeKey('coat',legacyOutfit.id))?legacyOutfit.id:'classic',hat:unlocked.has(wardrobeKey('hat',legacyOutfit.hat))?legacyOutfit.hat:'hood',glasses:'none',shoes:'none',fur:'natural'};
for(const slot of Object.keys(wardrobe)){const id=savedProfile.wardrobeEquipped?.[slot];if(unlocked.has(wardrobeKey(slot,id)))equipped[slot]=id}
const profile={coins:Math.max(0,Math.floor(Number(savedProfile.coins)||0)),owned:[...new Set(['classic',...legacyOwned])],equipped:legacyEquipped,wardrobeOwned:[...unlocked],wardrobeEquipped:equipped,name:typeof savedProfile.name==='string'?savedProfile.name.slice(0,18):'Night scavenger',reducedMotion:!!savedProfile.reducedMotion};
function wardrobeLook(selection=profile.wardrobeEquipped){return Object.fromEntries(Object.keys(wardrobe).map(slot=>[slot,findItem(slot,selection[slot])]))}
let records=readStorage('lantern-rain-records-v1',[]);if(!Array.isArray(records))records=[];
const VACUUM_CHANCE=.008,BOSS_VACUUM_CHANCE=.08,VACUUM_COOLDOWN=45,VACUUM_LIFETIME=75;
let vacuumDrops=[],vacuumFlash=0,vacuumTotal=0,vacuumChime=0,nextVacuumTime=0,nextPowerTime=0,scrapHealBudget=8;
let acornShots=[],foxfirePatches=[],brambleSeeds=[],moonBeams=[],wildTimers={acorn:0,foxfire:0,moonbeam:0},brambleTravel=0,brambleOrigin=null;
let coinDrops=[],runCoins=0,runRecorded=false,flashTimer=0,flashKind='',abilityTimer=0,regenTimer=0,luckTimer=0,orbitAngle=0,orbitHits=new Map(),bolts=[],novaRings=[],lastDistrict=-1;
function saveProfile(){writeStorage('lantern-rain-profile-v1',profile)}
function earnCoins(n){n=Math.max(0,Math.floor(n));profile.coins+=n;runCoins+=n;saveProfile();updateWallet()}
function updateWallet(){$('coinCount').textContent=profile.coins;$('shopWallet').textContent=profile.coins+' ◈'}
function announce(icon,name,description,kind='ABILITY UPGRADED'){
 $('flashIcon').textContent=icon;$('flashName').textContent=name;$('flashDesc').textContent=description;$('flashType').textContent=kind;$('upgradeFlash').hidden=false;flashTimer=kind==='EVOLUTION UNLOCKED'?1.6:['DISTRICT DISCOVERED','HUNTER ALERT','HUNTER DOWN','POWER UP'].includes(kind)?2.2:1;flashKind=kind; if(kind==='EVOLUTION UNLOCKED'){tone(659,.3,.08);tone(988,.5,.065,ac?ac.currentTime+.14:null)}
}
function clearAnnouncement(){flashTimer=0;$('upgradeFlash').hidden=true}
function discoverZone(){const id=zoneAt(player);if(id===lastDistrict)return;lastDistrict=id;currentZone=id;$('districtName').textContent=zones[id].name;if(!visited.has(id)){visited.add(id);$('districtCount').textContent=visited.size+' / '+zones.length+' explored';if(visited.size>1){announce('✧',zones[id].name,'New territory · exploration bonus added to your score','DISTRICT DISCOVERED')}}}
function ellipse(x,y,rx,ry,color){ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,Math.PI*2);ctx.fillStyle=color;ctx.fill()}
function path(points,fill,stroke,width=1){ctx.beginPath();ctx.moveTo(...points[0]);for(let i=1;i<points.length;i++)ctx.lineTo(...points[i]);ctx.closePath();if(fill){ctx.fillStyle=fill;ctx.fill()}if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=width;ctx.stroke()}}
function line(x,y,x2,y2,color,w=1){ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x2,y2);ctx.strokeStyle=color;ctx.lineWidth=w;ctx.stroke()}
function glow(x,y,r,col,alpha=1){const g=ctx.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,col);g.addColorStop(1,'transparent');ctx.save();ctx.globalAlpha=alpha;ctx.fillStyle=g;ctx.fillRect(x-r,y-r,2*r,2*r);ctx.restore()}
function traceTrail(t){ctx.beginPath();ctx.moveTo(...t.points[0]);for(const p of t.points.slice(1))ctx.lineTo(...p)}
function drawDistrict(z){
 ctx.save();ctx.translate(-z.x,-z.y);
 // World-space gradients and deterministic texture keep tile edges seamless.
 const base=ctx.createLinearGradient(0,0,W,H);base.addColorStop(0,'#294e43');base.addColorStop(.42,'#29453e');base.addColorStop(1,'#203845');ctx.fillStyle=base;ctx.fillRect(z.x,z.y,ZW,ZH);
 for(const area of zones)glow(area.cx,area.cy,760,area.palette[0]+'8a');
 for(const p of groundPatches){if(p.x<z.x-p.r||p.x>z.x+ZW+p.r||p.y<z.y-p.r||p.y>z.y+ZH+p.r)continue;glow(p.x,p.y,p.r,p.t>.55?'#7bb78b22':p.t>.22?'#182f363e':'#b3c28d18')}
 for(const g of glades)if(g.x>z.x-200&&g.x<z.x+ZW+200&&g.y>z.y-200&&g.y<z.y+ZH+200){glow(g.x,g.y,200,gladeStyle[g.kind].color+'24');glow(g.x,g.y,110,'#c4ddaa26')}
 // The trails look like soft mossy earth, rather than hard-edged roads.
 ctx.lineCap='round';ctx.lineJoin='round';
 for(const t of trails){traceTrail(t);ctx.strokeStyle='#75947816';ctx.lineWidth=t.width+27;ctx.stroke();traceTrail(t);ctx.strokeStyle='#728b7650';ctx.lineWidth=t.width+10;ctx.stroke();traceTrail(t);ctx.strokeStyle=t.width>100?'#5a6e5d':'#526b5c';ctx.lineWidth=t.width;ctx.stroke();traceTrail(t);ctx.strokeStyle='#a5b39313';ctx.lineWidth=t.width*.68;ctx.stroke()}
 for(const t of trails)for(let i=1;i<t.points.length;i+=2){const p=t.points[i];if(p[0]<z.x-65||p[0]>z.x+ZW+65||p[1]<z.y-65||p[1]>z.y+ZH+65)continue;for(let k=0;k<5;k++){const a=i*7.21+k*2.4;ellipse(p[0]+Math.sin(a)*t.width*.42,p[1]+Math.cos(a)*t.width*.4,1.4+(k%2),1.1,'#c2c8a03c')}}
 for(const p of petals){if(p.x<z.x-9||p.x>z.x+ZW+9||p.y<z.y-9||p.y>z.y+ZH+9)continue;line(p.x,p.y,p.x-1.5,p.y-p.s,p.color+'a0',.85);line(p.x,p.y,p.x+2+p.s*.25,p.y-p.s*.66,p.color+'c0',1);if(p.s>6)ellipse(p.x,p.y-4,1.2,1.2,'#b8c29a70')}
 for(const f of forestFlowers){if(f.x<z.x-18||f.x>z.x+ZW+18||f.y<z.y-18||f.y>z.y+ZH+18)continue;ctx.save();ctx.translate(f.x,f.y);ctx.rotate(f.angle);const c=['#b2cd88','#9cc9de','#d8a5c5','#e6c5a0'][f.hue];
  if(f.hue===0){line(0,3,0,-f.s*2,'#5b896b',1.2);for(let i=1;i<=3;i++){let y=-i*f.s*.52;ellipse(-f.s*.7,y,f.s*.7,1.6,'#719a77');ellipse(f.s*.7,y,f.s*.7,1.6,'#87aa7f')}}
  else{line(0,3,0,-f.s,'#618975',1.2);if(f.hue===1){ellipse(0,-f.s,f.s*.60,f.s*.40,c+'c0');ellipse(-1,-f.s-.7,1.4,1.2,'#d7f2f2')}else{for(let j=0;j<5;j++){const a=j*1.257;ellipse(Math.cos(a)*f.s*.42,Math.sin(a)*f.s*.42-f.s,f.s*.35,f.s*.3,c+'c8')}ellipse(0,-f.s,1.25,1.25,'#f5e2a6')}}
  ctx.restore()
 }
 for(const l of lamps){if(l.x<z.x-100||l.x>z.x+ZW+100||l.y<z.y-100||l.y>z.y+ZH+100)continue;glow(l.x,l.y,105,'#e7c77837');ellipse(l.x,l.y,11,4,'#10252966')}
 ctx.restore();
}
function drawObstacle(o){
 const {x,y,r,type}=o;ctx.save();ctx.translate(x,y);
 // The broad ground silhouette matches each solid collision footprint.
 ellipse(0,0,r,r*.60,'#132a2d80');
 if(type==='pond'){ellipse(0,0,r,r,'#738e8266');ellipse(0,-2,r-4,r-4,'#203b4b');ellipse(-r*.15,-r*.18,r*.63,r*.52,'#6e9baa33');for(let i=0;i<3;i++)line(-r*.45,-r*.35+i*13,r*.28,-r*.35+i*13,'#b7d3d34b',2);for(let i=0;i<6;i++){let a=i*1.83;ellipse(Math.cos(a)*r*.62,Math.sin(a)*r*.64,7,4,'#73997c');} }
 else if(type==='willow'){ellipse(0,-15,r*.95,r*.7,'#203a35');line(0,0,-3,-r*1.55,'#756c55',8);for(let i=0;i<7;i++){const a=i*Math.PI*2/7;ellipse(Math.cos(a)*r*.62,-r*.8+Math.sin(a)*r*.44,r*.63,r*.70,i%2?'#3e6856':'#345b4b');}ellipse(-r*.2,-r*1.12,r*.65,r*.47,'#63927770');line(0,-r*.5,-r*.38,-r*1.15,'#789a7255',2)}
 else if(type==='rock'){path([[-r,-r*.15],[-r*.55,-r*.95],[r*.38,-r*.8],[r,-r*.12],[r*.59,r*.56],[-r*.62,r*.58]],'#5d7776','#283f44',2);path([[-r*.55,-r*.95],[r*.38,-r*.8],[r*.22,-r*.22],[-r*.72,-r*.19]],'#879c9066');ellipse(-r*.48,r*.18,r*.35,r*.17,'#82a17877')}
 else if(type==='hedge'){for(let i=0;i<5;i++){const a=i*Math.PI*2/5;ellipse(Math.cos(a)*r*.38,Math.sin(a)*r*.35-r*.17,r*.63,r*.59,i%2?'#487459':'#385e4d');ellipse(Math.cos(a)*r*.47-3,Math.sin(a)*r*.4-r*.32,r*.26,r*.17,'#77a18177')} for(let i=0;i<5;i++)ellipse(Math.cos(i*4)*r*.6,Math.sin(i*4)*r*.5-r*.2,2.5,2.5,'#c9b7aa')}
 else if(type==='bench'){ctx.rotate(o.angle);for(const d of [-r*.7,r*.7])line(d,-r*.4,d,r*.6,'#20343a',5);for(let j=0;j<3;j++)line(-r,-r*.32+j*r*.24,r,-r*.32+j*r*.24,'#a28461',5);line(-r,-r*.67,r,-r*.67,'#b5956f',6)}
 else{ctx.rotate(o.angle);ellipse(0,-3,r,r*.37,'#775b47');line(-r*.8,-4,r*.8,-4,'#a98d65',9);ellipse(-r*.83,-2,8,r*.32,'#d0ac7f');ellipse(-r*.83,-2,4,r*.19,'#8a684f');ellipse(r*.22,-8,r*.34,5,'#6e9b6c')}
 ctx.restore();
}
function drawLamp(l){line(l.x,l.y,l.x,l.y-43,'#293c42',4);line(l.x-8,l.y,l.x+8,l.y,'#334749',4);ellipse(l.x,l.y-43,8,5,'#e6cf8a');glow(l.x,l.y-37,37,'#f6d08540')}
function shadedEllipse(x,y,rx,ry,top,bottom,outline=null){
 const g=ctx.createLinearGradient(x-rx*.38,y-ry,x+rx*.35,y+ry);g.addColorStop(0,top);g.addColorStop(1,bottom);
 ellipse(x,y,rx,ry,g);if(outline){ctx.strokeStyle=outline;ctx.lineWidth=.8;ctx.stroke()}
}
function drawRaccoon(x,y,face=1,walking=0,hero=false,look=wardrobeLook()){
 const {animal,coat:outfit,hat,glasses,shoes,fur:colour}=look,kind=animal.id,[light,shade,muzzle,mark,tailDark,tailLight]=colour.fur||animal.fur;
 const w=Math.sin(walking)*2.5;ctx.save();ctx.translate(x,y);ctx.scale(face,1);
 // Soft contact shadow, a tapered flexible tail, and individually shaded fabric/fur.
 ellipse(-3,16,27,7,'#0d1d2880');ellipse(1,17,15,3,'#0b162a62');
 ctx.save();ctx.rotate(-.12+Math.sin(walking*.6)*.1);
 if(kind==='bunny'||kind==='panda'){
  shadedEllipse(-18,6,10,9,kind==='bunny'?muzzle:tailLight,kind==='bunny'?shade:tailDark,'#293b4270');for(let i=0;i<8;i++){const a=i*.8;line(-18+Math.cos(a)*4,6+Math.sin(a)*4,-18+Math.cos(a)*7,6+Math.sin(a)*7,light+'70',.8)}
 }else if(kind==='cat'){
  ctx.lineCap='round';ctx.beginPath();ctx.moveTo(-12,8);ctx.bezierCurveTo(-34,17,-50,1,-38,-17);ctx.strokeStyle='#26333e';ctx.lineWidth=9;ctx.stroke();ctx.strokeStyle=tailDark;ctx.lineWidth=7;ctx.stroke();ctx.beginPath();ctx.moveTo(-19,8);ctx.bezierCurveTo(-37,11,-44,0,-38,-16);ctx.strokeStyle=tailLight+'9c';ctx.lineWidth=2;ctx.stroke()
 }else{
  const fox=kind==='fox',length=fox?52:49;
  ctx.beginPath();ctx.moveTo(-10,3);ctx.bezierCurveTo(-24,-8,-length+4,-9,-length,-1);ctx.bezierCurveTo(-length-1,8,-length+11,14,-29,13);ctx.bezierCurveTo(-17,14,-8,11,-10,3);ctx.closePath();
  const g=ctx.createLinearGradient(-32,-8,-25,15);g.addColorStop(0,light);g.addColorStop(.42,tailDark);g.addColorStop(1,'#26343f');ctx.fillStyle=g;ctx.fill();ctx.strokeStyle='#213039';ctx.lineWidth=1;ctx.stroke();ctx.clip();
  if(fox){ctx.fillStyle=tailLight;ctx.beginPath();ctx.moveTo(-52,-10);ctx.lineTo(-38,-10);ctx.lineTo(-35,0);ctx.lineTo(-42,5);ctx.lineTo(-35,14);ctx.lineTo(-55,16);ctx.fill()}
  else for(let i=-47;i<-8;i+=10){ctx.beginPath();ctx.moveTo(i-1,-11);ctx.quadraticCurveTo(i+4,0,i-2,16);ctx.lineTo(i+5,16);ctx.quadraticCurveTo(i+9,0,i+5,-11);ctx.closePath();ctx.fillStyle=tailLight+'d8';ctx.fill()}
  for(let i=0;i<26;i++){const xx=-48+(i*11.9)%39,yy=-5+(i*7.7)%18;line(xx,yy,xx+4,yy+1.6,i%3===0?light+'66':'#15273642',.55)}
  line(-45,-3,-18,-5,light+'77',.9);
 }
 ctx.restore();
 for(const [sx,sy] of [[-8,12+w],[8,12-w]]){
  shadedEllipse(sx,sy,5.7,7,shade,mark,'#25313c');for(let t=0;t<3;t++)line(sx-3+t*2.7,sy+3,sx-3+t*2.7,sy+5,'#d9d9c660',.75)
 }
 // The coat is cut around a rounded torso, with seam piping, folds, pockets and fasteners.
 ctx.beginPath();ctx.moveTo(-11,-17);ctx.quadraticCurveTo(0,-20,12,-17);ctx.quadraticCurveTo(18,-11,17,9);ctx.quadraticCurveTo(13,17,2,16);ctx.quadraticCurveTo(-11,18,-17,10);ctx.quadraticCurveTo(-20,-5,-11,-17);ctx.closePath();
 let cg=ctx.createLinearGradient(-17,-16,19,14);cg.addColorStop(0,outfit.coat);cg.addColorStop(.45,outfit.coat);cg.addColorStop(1,outfit.trim);ctx.fillStyle=cg;ctx.fill();ctx.strokeStyle='#253640';ctx.lineWidth=1.3;ctx.stroke();ctx.save();ctx.clip();
 ctx.beginPath();ctx.moveTo(-12,-10);ctx.quadraticCurveTo(-4,-3,-9,14);ctx.lineTo(-16,10);ctx.closePath();ctx.fillStyle='#fff5d21d';ctx.fill();
 ctx.beginPath();ctx.moveTo(10,-11);ctx.quadraticCurveTo(6,8,13,15);ctx.lineTo(19,10);ctx.closePath();ctx.fillStyle='#13253542';ctx.fill();
 line(-14,13,14,13,outfit.trim,1.7);line(-14,11,14,11,'#fff2ce40',.65);
 ctx.restore();
 line(0,-7,1,13,'#26353b',1);line(2,-7,3,13,'#fff1bc66',.7);for(let i=0;i<3;i++){shadedEllipse(3,1+i*4,1.7,1.7,'#fff0ba','#ad854a');ellipse(2.6,.5+i*4,.5,.5,'#fff9de')}
 for(const sign of [-1,1]){const px=sign*10;ctx.beginPath();ctx.moveTo(px-sign*4,3);ctx.lineTo(px+sign*3,5);ctx.lineTo(px+sign*2,10);ctx.quadraticCurveTo(px,12,px-sign*4,9);ctx.closePath();ctx.fillStyle=outfit.trim+'88';ctx.fill();ctx.strokeStyle='#ffe6b04a';ctx.lineWidth=.8;ctx.stroke();line(px-sign*4,3,px+sign*3,5,'#ffecd077',1)}
 shadedEllipse(-15,-1,5.3,9,outfit.coat,outfit.trim,'#283a42');shadedEllipse(15,-1,5.1,9,outfit.coat,outfit.trim,'#283a42');
 line(-18,4,-12,6,outfit.trim,1.4);line(12,6,18,4,outfit.trim,1.4);shadedEllipse(-15,8,4,3.6,shade,mark);shadedEllipse(15,8,4,3.6,shade,mark);
 if(shoes.id!=='none')for(const [sx,sy] of [[-8,16+w],[8,16-w]]){
  shadedEllipse(sx,sy,7,5,shoes.color,shoes.sole,'#23343e');if(shoes.id==='boots'||shoes.id==='berry'){path([[sx-5,sy-9],[sx+4,sy-9],[sx+5,sy-1],[sx-4,sy-1]],shoes.color,shoes.sole,1);line(sx-4,sy-8,sx+3,sy-8,'#ffffff65',.9)}else{line(sx-3,sy-3,sx+3,sy-3,'#f9f3dd',.9);line(sx-2,sy-1,sx+2,sy-1,'#f9f3dd',.9)}line(sx-5,sy+3,sx+5,sy+3,shoes.sole,1.5)
 }
 if(hat.id==='hood'||hat.id==='ghost'){
  const h=hat.id==='ghost';shadedEllipse(0,-19,21,22,h?'#eaf2ed':outfit.coat,h?'#91a8af':outfit.trim,'#23343d');shadedEllipse(0,-19,18.7,19.8,h?'#d3e1dc':outfit.trim,h?'#657e89':outfit.coat);ctx.beginPath();ctx.ellipse(0,-19,20,21,0,3.3,5.6);ctx.strokeStyle='#fff0c775';ctx.lineWidth=1.3;ctx.stroke()
 }
 // Anatomically distinct ear profiles and a lightly textured head.
 for(const sign of [-1,1]){
  const ex=12*sign;
  if(kind==='bunny'){ctx.save();ctx.translate(ex*.67,-39);ctx.rotate(sign*.16);shadedEllipse(0,-6,5.7,15,light,shade,'#35434a');shadedEllipse(0,-7,3,11,'#e7aaa9','#a97182');line(-1,-16,-2,-5,'#ffe3d55e',.8);ctx.restore()}
  else if(kind==='fox'||kind==='cat'||kind==='redpanda'){
   const height=kind==='fox'?16:kind==='cat'?12:9,eg=ctx.createLinearGradient(ex-5,-47,ex+5,-30);eg.addColorStop(0,light);eg.addColorStop(1,shade);
   ctx.beginPath();ctx.moveTo(ex-sign*7,-29);ctx.quadraticCurveTo(ex-sign*5,-34-height,ex+sign*2,-34-height);ctx.quadraticCurveTo(ex+sign*9,-36,ex+sign*9,-29);ctx.closePath();ctx.fillStyle=eg;ctx.fill();ctx.strokeStyle='#34434a';ctx.lineWidth=1;ctx.stroke();path([[ex-sign*3,-32],[ex+sign*2,-30-height],[ex+sign*5,-31]],kind==='redpanda'?muzzle:'#ab7880')
  }else {shadedEllipse(ex,-35,7,7,kind==='panda'?shade:light,kind==='panda'?mark:shade,'#293941');shadedEllipse(ex,-35,4.8,4.6,kind==='panda'?light:tailDark,mark);ctx.beginPath();ctx.arc(ex,-35,5.7,3.4,5.8);ctx.strokeStyle=light+'b0';ctx.lineWidth=.8;ctx.stroke()}
 }
 const fur=ctx.createLinearGradient(-12,-35,13,-7);fur.addColorStop(0,light);fur.addColorStop(.55,light);fur.addColorStop(1,shade);
 ctx.beginPath();ctx.moveTo(-16,-24);ctx.bezierCurveTo(-15,-34,-7,-37,0,-35);ctx.bezierCurveTo(12,-36,19,-28,17,-18);ctx.quadraticCurveTo(17,-10,10,-8);ctx.quadraticCurveTo(1,-3,-9,-8);ctx.quadraticCurveTo(-18,-12,-16,-24);ctx.closePath();ctx.fillStyle=fur;ctx.fill();ctx.strokeStyle='#263940';ctx.lineWidth=1.1;ctx.stroke();ctx.save();ctx.clip();
 for(let i=0;i<46;i++){const xx=-15+(i*11.37)%30,yy=-34+(i*7.83)%25;const side=xx<0?-1:1;line(xx,yy,xx+side*(1.6+(i%3)*.55),yy+2.8,i%4===0?shade+'88':i%3===0?muzzle+'a0':light+'85',.55)}
 ctx.restore();
 // Raccoon masks and panda markings taper naturally around the brows and cheeks.
 if(kind==='raccoon'||kind==='panda')for(const sign of [-1,1]){
  ctx.beginPath();ctx.moveTo(sign*2,-24);ctx.quadraticCurveTo(sign*5,-29,sign*15,-27);ctx.quadraticCurveTo(sign*18,-19,sign*11,-16);ctx.quadraticCurveTo(sign*4,-17,sign*2,-24);ctx.closePath();const mg=ctx.createLinearGradient(0,-29,0,-16);mg.addColorStop(0,mark);mg.addColorStop(1,tailDark);ctx.fillStyle=mg;ctx.fill();for(let i=0;i<5;i++)line(sign*(3.7+i*2),-24+(i%2),sign*(5+i*2),-26+(i%2),light+'38',.55)
 }
 if(kind==='fox'||kind==='redpanda'){for(const sign of [-1,1]){ctx.beginPath();ctx.moveTo(sign*3,-18);ctx.quadraticCurveTo(sign*10,-25,sign*15,-20);ctx.quadraticCurveTo(sign*15,-12,sign*4,-9);ctx.closePath();ctx.fillStyle=muzzle;ctx.fill()}if(kind==='redpanda'){ellipse(-7,-28,4.6,2.5,muzzle);ellipse(7,-28,4.6,2.5,muzzle)}}
 if(kind==='cat'){line(-1,-33,0,-27,mark,1.5);line(-7,-31,-5,-26,mark,1.1);line(7,-31,5,-26,mark,1.1)}
 // Small glassy eyes, eyelids, raised muzzle, nose highlight and fine whiskers.
 for(const sign of [-1,1]){
  const ex=7*sign;ctx.beginPath();ctx.moveTo(ex-4.5,-22);ctx.quadraticCurveTo(ex,-27,ex+4.3,-23);ctx.quadraticCurveTo(ex+2,-18,ex-1,-18.5);ctx.quadraticCurveTo(ex-4,-19,ex-4.5,-22);ctx.closePath();ctx.fillStyle='#172631';ctx.fill();ctx.strokeStyle='#223039';ctx.lineWidth=.75;ctx.stroke();shadedEllipse(ex,-21.5,2.6,3.1,kind==='cat'?'#c5ba76':'#735c45','#1c2a31');ellipse(ex,-21.5,1.45,2.3,'#0d1921');ellipse(ex-1.05,-23,1.1,1.05,'#f9faf0');ellipse(ex+.8,-20.1,.45,.45,'#dfe6d8')
 }
 shadedEllipse(0,-13,12,7.9,muzzle,light);shadedEllipse(-4,-12,5.8,4.7,muzzle,light);shadedEllipse(4,-12,5.8,4.7,muzzle,light);
 ctx.beginPath();ctx.moveTo(-4,-15);ctx.quadraticCurveTo(0,-17,4,-15);ctx.quadraticCurveTo(4.4,-12.5,0,-11);ctx.quadraticCurveTo(-4,-12,-4,-15);ctx.closePath();ctx.fillStyle=kind==='bunny'||kind==='cat'?'#9f6472':'#263139';ctx.fill();ellipse(-1.2,-14.8,1.6,.8,'#ffffff70');
 line(0,-11,0,-8.4,'#665750',.9);ctx.beginPath();ctx.moveTo(-4,-8.6);ctx.quadraticCurveTo(0,-6.6,4,-8.6);ctx.strokeStyle='#665750';ctx.lineWidth=.8;ctx.stroke();
 for(const sign of [-1,1]){for(let i=0;i<3;i++){ellipse(sign*(4+i*1.8),-12+(i%2)*2,.45,.45,'#65716d');line(sign*6,-12+i*1.8,sign*(17+i),-14+i*3.8,shade+'a5',.5)}}
 if(hat.id==='cap'){shadedEllipse(0,-36,16,7,'#b89770','#6b5547','#343239');line(-13,-39,0,-41,'#d2b58a',.9);line(-20,-31,20,-31,'#ba9467',4);line(-18,-30,18,-30,'#66503d',1)}
 if(hat.id==='beanie'){shadedEllipse(0,-35,16,10,'#efa7ad','#ad536b','#6d405c');for(let i=-11;i<=11;i+=4)line(i*.7,-43,i,-34,'#f4bec54d',.9);line(-15,-32,15,-32,'#ad536b',5);line(-13,-33,13,-33,'#ed99ab',.9);shadedEllipse(0,-45,4,4,'#f8d6c8','#be7e86')}
 if(hat.id==='bucket'){path([[-12,-44],[12,-44],[17,-32],[-17,-32]],'#88bca5','#345e58',1.4);path([[-17,-34],[17,-34],[23,-28],[-23,-28]],'#b1d5a8','#345e58',1.2)}
 if(hat.id==='crown'){const gold=ctx.createLinearGradient(-15,-48,15,-36);gold.addColorStop(0,'#e4a84c');gold.addColorStop(.45,'#fff1b6');gold.addColorStop(1,'#c58230');path([[-12,-36],[-16,-47],[-6,-41],[0,-51],[6,-41],[16,-47],[12,-36]],gold,'#985d2b',1.3);shadedEllipse(0,-41,2.4,3.1,'#b0f2d6','#4a9278');line(-11,-37,11,-37,'#fff0b3',1)}
 if(hat.id==='star'){path([[-13,-36],[3,-54],[16,-36]],'#62518c','#eee2aa',1);ellipse(3,-52,3,3,'#ffe69d');ellipse(3,-42,2.5,2.5,'#f5d17a')}
 if(hat.id==='ghost'){ellipse(-15,-28,4,5,'#f3f5e8');ellipse(15,-28,4,5,'#f3f5e8')}
 if(glasses.id!=='none'){
  line(-2.5,-21,2.5,-21,glasses.frame,2);
  for(const gx of [-7.5,7.5]){ctx.save();ctx.translate(gx,-21);
   if(glasses.id==='heart'){ctx.beginPath();ctx.moveTo(0,5.5);ctx.bezierCurveTo(-13,-2,-5,-9,0,-4);ctx.bezierCurveTo(5,-9,13,-2,0,5.5);ctx.closePath();ctx.fillStyle=glasses.lens;ctx.fill();ctx.strokeStyle=glasses.frame;ctx.lineWidth=1.5;ctx.stroke()}
   else if(glasses.id==='star'){const pts=Array.from({length:10},(_,i)=>{const a=i*Math.PI/5-Math.PI/2,r=i%2?3.2:7;return [Math.cos(a)*r,Math.sin(a)*r]});path(pts,glasses.lens,glasses.frame,1.5)}
   else{ctx.beginPath();ctx.ellipse(0,0,6.5,glasses.id==='round'?6:4.5,0,0,Math.PI*2);ctx.fillStyle=glasses.lens;ctx.fill();ctx.strokeStyle=glasses.frame;ctx.lineWidth=1.8;ctx.stroke();if(glasses.id==='shades')line(-3,-2,1,-3,'#8198a3',1)}
   ctx.restore()
  }
 }
 ctx.restore()
}
function makeLayer(w,h,paint){const layer=document.createElement('canvas');layer.width=w;layer.height=h;const old=ctx;ctx=layer.getContext('2d');paint();ctx=old;return layer}
const scenery=zones.map(z=>makeLayer(ZW,ZH,()=>drawDistrict(z)));
const foodGlow=makeLayer(56,56,()=>glow(28,28,28,'#ffd78565'));
// A bitten apple has only the red peel at either end and an exposed, narrow core.
function drawAppleCore(){
 ctx.beginPath();ctx.moveTo(-11,-7);ctx.bezierCurveTo(-13,-13,-5,-15,0,-12);ctx.bezierCurveTo(6,-15,13,-12,11,-7);
 ctx.bezierCurveTo(5,-6,3,-2,4,2);ctx.bezierCurveTo(5,6,8,7,11,9);
 ctx.bezierCurveTo(12,14,5,15,0,12);ctx.bezierCurveTo(-6,15,-13,13,-11,8);
 ctx.bezierCurveTo(-6,6,-4,2,-5,-1);ctx.bezierCurveTo(-6,-4,-8,-6,-11,-7);ctx.closePath();
 ctx.fillStyle='#ffe9bb';ctx.fill();ctx.strokeStyle='#805542';ctx.lineWidth=1.4;ctx.lineJoin='round';ctx.stroke();
 ctx.beginPath();ctx.moveTo(-11,-7);ctx.bezierCurveTo(-13,-13,-5,-15,0,-12);ctx.bezierCurveTo(6,-15,13,-12,11,-7);ctx.quadraticCurveTo(0,-4,-11,-7);ctx.closePath();ctx.fillStyle='#e36c61';ctx.fill();
 ctx.beginPath();ctx.moveTo(-11,8);ctx.quadraticCurveTo(0,5,11,9);ctx.bezierCurveTo(12,14,5,15,0,12);ctx.bezierCurveTo(-6,15,-13,13,-11,8);ctx.closePath();ctx.fillStyle='#c95151';ctx.fill();
 line(0,-12,2,-17,'#79563b',2.3);ellipse(-1.5,-1.7,1.25,2.1,'#80583c');ellipse(1.8,2,1.1,1.8,'#9a6b43');
 line(-8,-10,-4,-11,'#ffa291',1.2);
}
const foodSprites=[0,1,2,3].map(type=>makeLayer(40,40,()=>{let x=20,y=20;ctx.save();ctx.translate(x,y);if(type===0){path([[-11,-6],[11,-6],[0,13]],'#e6bd67','#855b37',1.4);line(-12,-7,12,-7,'#bb8150',5);ellipse(-3,-1,2.3,2.3,'#bd6655');ellipse(4,2,2.1,2.1,'#be6656')}else if(type===1){drawAppleCore()}else if(type===2){path([[-12,6],[-12,0],[0,-10],[12,0],[12,6]],'#cf9b5d','#885f40',1);path([[-10,0],[0,-8],[10,0]],'#f7d49b');line(-11,2,11,2,'#89a45b',3);line(-10,5,10,5,'#d88661',2)}else{ellipse(0,1,11,9,'#cf9f69');ellipse(0,1,8.5,6.7,'#ecbf85');ellipse(-4,-1,2,2,'#885f49');ellipse(4,3,1.8,1.8,'#885f49');ellipse(3,-4,1.5,1.5,'#885f49')}ctx.restore()}));
const dropGlow=makeLayer(52,52,()=>glow(26,26,26,'#a5d8ff40'));
const vignette=makeLayer(VW,VH,()=>{let v=ctx.createRadialGradient(VW/2,VH/2,260,VW/2,VH/2,850);v.addColorStop(0,'transparent');v.addColorStop(1,'#07162084');ctx.fillStyle=v;ctx.fillRect(0,0,VW,VH)});
function impactVignette(color){return makeLayer(VW,VH,()=>{const g=ctx.createRadialGradient(VW/2,VH/2,VH*.27,VW/2,VH/2,VW*.57);g.addColorStop(0,'transparent');g.addColorStop(.62,'transparent');g.addColorStop(1,color);ctx.fillStyle=g;ctx.fillRect(0,0,VW,VH)})}
const hunterHitVignette=impactVignette('#ef493caa');

function drawBug(b,i){let pulse=.8+.2*Math.sin(backTime*3+i),fall=b.vacuum?0:Math.max(0,1-(time-(b.born||0))/.32),y=b.y+Math.sin(backTime*2+i)*2-Math.sin(fall*Math.PI)*15;ctx.globalAlpha=pulse;ctx.drawImage(foodGlow,b.x-28,y-28);ctx.globalAlpha=1;ctx.drawImage(foodSprites[b.type],b.x-20,y-20)}
const hunterDefs=[
 {name:'Street Scout',coat:'#739b9a',trim:'#365867',skin:'#d7a47d',pace:1,hp:38,damage:1,hat:'cap'},
 {name:'Quick Tracker',coat:'#c2785a',trim:'#733c3a',skin:'#b88d71',pace:1.36,hp:30,damage:.88,hat:'hood'},
 {name:'Armored Warden',coat:'#7b829b',trim:'#384252',skin:'#dab293',pace:.74,hp:95,damage:1.3,hat:'helmet'},
 {name:'Net Specialist',coat:'#b69962',trim:'#65563b',skin:'#b98767',pace:.95,hp:60,damage:1,hat:'cap'}
];
const bossDefs=[
 {name:'The Night Captain',coat:'#688b9e',trim:'#2a485d',skin:'#e1b48a',pace:1,hp:190,damage:1,hat:'cap'},
 {name:'The Iron Warden',coat:'#a397b9',trim:'#514463',skin:'#c7a181',pace:.78,hp:320,damage:1.25,hat:'helmet'},
 {name:'The Crimson Tracker',coat:'#cb7465',trim:'#793839',skin:'#b59178',pace:1.16,hp:250,damage:.92,hat:'hood'},
 {name:'The Storm Marshal',coat:'#9ebba1',trim:'#355a53',skin:'#deb18c',pace:1.02,hp:380,damage:1.2,hat:'cap'}
];
function drawHunter(e,def,boss=false){
 const size=boss?1.35:1;ctx.save();ctx.translate(e.x,e.y);ctx.scale(size,size);const walk=Math.sin(time*9+(e.x%7))*2;
 ellipse(0,12,20,6,'#07192388');
 for(const [x,y] of [[-7,8+walk],[7,8-walk]]){shadedEllipse(x,y,5,8,'#46545a','#24323b','#142831');shadedEllipse(x,y+5,6,4,'#344650','#192932');line(x-4,y+5,x+4,y+5,'#71817b66',.8)}
 const c=ctx.createLinearGradient(-15,-22,16,14);c.addColorStop(0,def.coat);c.addColorStop(.45,def.coat);c.addColorStop(1,def.trim);
 ctx.beginPath();ctx.moveTo(-9,-21);ctx.quadraticCurveTo(-16,-19,-17,-7);ctx.lineTo(-16,6);ctx.quadraticCurveTo(0,14,16,6);ctx.lineTo(17,-7);ctx.quadraticCurveTo(16,-19,9,-21);ctx.closePath();ctx.fillStyle=c;ctx.fill();ctx.strokeStyle='#1b3039';ctx.lineWidth=1.1;ctx.stroke();
 path([[-9,-20],[-2,-12],[0,-21]],def.trim);path([[9,-20],[2,-12],[0,-21]],def.trim);
 line(0,-19,0,8,'#b6c6bb',.95);line(2,-14,2,8,def.trim,.95);
 for(let i=0;i<3;i++)ellipse(3,-6+i*5,.9,.9,'#d4d8bf');
 for(const sign of [-1,1]){path([[sign*6,-4],[sign*13,-5],[sign*12,3],[sign*6,3]],def.trim,'#a2b8b64d',.7);line(sign*7,-3,sign*12,-4,'#e3ddbe50',.8);shadedEllipse(sign*15,-6,4.7,9,def.coat,def.trim,'#293b41');shadedEllipse(sign*14,2,3.3,4,def.skin,'#936e57','#3b4245')}
 line(-13,6,13,6,def.trim,1.4);
 // Face shading, ear details, collar and expressive brow.
 shadedEllipse(-10,-26,2.8,4.5,def.skin,'#947059');shadedEllipse(10,-26,2.8,4.5,def.skin,'#947059');
 shadedEllipse(0,-27,10.5,12,def.skin,'#8d685b','#33414a');
 for(const sign of [-1,1]){line(sign*2,-27,sign*6,-28,'#493d3c',1.1);ellipse(sign*4,-25.1,1.15,1.4,'#26343c');ellipse(sign*4-.35,-25.6,.4,.4,'#f0eee2')}
 line(0,-25,1,-22,'#956c58',1);line(-2.5,-20,2.5,-20,'#724f4d',1.2);
 if(def.hat==='helmet'){shadedEllipse(0,-34,14,10,def.coat,def.trim,'#26363f');line(-14,-30,14,-30,'#c5c3b3',2);line(0,-41,0,-32,'#d9dfd5',1.1);ellipse(0,-35,2.4,2.6,'#e3c276')}
 else if(def.hat==='hood'){ctx.beginPath();ctx.ellipse(0,-29,13,13,0,Math.PI*.8,Math.PI*2.2);ctx.strokeStyle=def.coat;ctx.lineWidth=4.8;ctx.stroke();ctx.beginPath();ctx.ellipse(0,-29,12,12,0,Math.PI,Math.PI*2);ctx.strokeStyle='#ffffff40';ctx.lineWidth=.9;ctx.stroke()}
 else{shadedEllipse(0,-35,13,7,def.coat,def.trim,'#26373f');line(-15,-30,15,-30,def.trim,3.6);line(-13,-31,13,-31,def.coat,1.1);ellipse(0,-35,2.2,2.2,'#edd197')}
 if(boss||def.name==='Net Specialist'){line(13,-6,31,-33,'#b7a17b',3);ctx.strokeStyle='#c0cfbf';ctx.lineWidth=1.7;ctx.beginPath();ctx.ellipse(31,-35,11,14,.4,0,Math.PI*2);ctx.stroke();for(let i=-6;i<=6;i+=6)line(31+i,-44,31+i,-26,'#c6d3c577',.8);line(23,-34,39,-34,'#c6d3c577',.8)}
 else if(def.hat==='helmet'){path([[10,-16],[25,-14],[24,1],[17,6],[10,1]],'#8498a3','#263947',1.5);line(16,-12,16,1,'#d1d8d1',2)}
 else{line(13,-6,25,-14,'#253c42',3);ellipse(27,-15,5,4,'#fce59b');glow(27,-15,21,'#e9c66e33')}
 ctx.fillStyle='#10232d';ctx.fillRect(-22,-51,44,5);ctx.fillStyle=boss?'#ef9678':'#eab77d';ctx.fillRect(-22,-51,44*clamp(e.hp/e.maxHp,0,1),5);
 ctx.font='bold 9px system-ui';ctx.textAlign='center';ctx.fillStyle='#f2e1ba';ctx.fillText(Math.ceil(e.hp)+' HP',0,-55);if(e.stun>0){ctx.fillStyle='#e1efa4';ctx.fillText('✦',0,-64)}ctx.restore()
}
function drawCatcher(){if(catcher&&visible(catcher,160))drawHunter(catcher,bossDefs[catcher.kind||0],true)}
function drawSpiritGlades(){
 for(const g of glades){if(!visible(g,210))continue;const style=gladeStyle[g.kind],t=g.claimed?.35:1;
  ctx.save();ctx.translate(g.x,g.y);ctx.globalAlpha=t;glow(0,0,103,style.color+'31');
  // A small organic ring of ancient pebbles and glowing mushrooms, not physical barriers.
  for(let i=0;i<14;i++){const a=i*Math.PI/7,r=46+(i%3)*4,x=Math.cos(a)*r,y=Math.sin(a)*r*.74;shadedEllipse(x,y,6.5+(i%2),3.6,'#91a39c','#405963');if(i%3===0){line(x,y,x,y-7,style.dark,2);shadedEllipse(x,y-8,5.3,3.1,style.color,style.dark);ellipse(x-1,y-9,1.3,1.1,'#f7ffe8')}}
  ctx.strokeStyle=style.color+'79';ctx.lineWidth=1;ctx.setLineDash([3,5]);ctx.beginPath();ctx.ellipse(0,0,42,29,0,0,Math.PI*2);ctx.stroke();ctx.setLineDash([]);
  const lift=profile.reducedMotion?0:Math.sin(backTime*1.8+g.id)*3;
  ellipse(0,5,16,7,'#18313b90');shadedEllipse(0,1,13,7,'#779b98','#324b59');glow(0,-12,32,style.color+'87');
  if(g.kind==='moon'){ctx.save();ctx.translate(0,-12+lift);ctx.beginPath();ctx.arc(0,0,12,-Math.PI*.4,Math.PI*1.55);ctx.quadraticCurveTo(-4,3,5,-10);ctx.closePath();ctx.fillStyle=style.color;ctx.fill();ctx.restore()}
  else if(g.kind==='wisp'){ctx.beginPath();ctx.moveTo(0,-31+lift);ctx.bezierCurveTo(15,-13+lift,10,-4+lift,0,-5+lift);ctx.bezierCurveTo(-13,-4+lift,-10,-19+lift,0,-31+lift);ctx.fillStyle=style.color;ctx.fill();ellipse(0,-11+lift,3,5,'#fffbea')}
  else{for(let j=0;j<6;j++){const a=j*Math.PI/3;shadedEllipse(Math.cos(a)*7,-12+lift+Math.sin(a)*7,5.8,5,style.color,style.dark)}ellipse(0,-12+lift,4.2,4.2,'#fff1a9')}
  if(!g.claimed){ctx.globalAlpha=1;ctx.font='700 11px system-ui';ctx.textAlign='center';ctx.fillStyle='#edffe8';ctx.fillText(g.name,0,-45);ctx.font='10px system-ui';ctx.fillStyle=style.color;ctx.fillText('Walk into the light',0,-33)}
  ctx.restore()
 }
}
function drawForestMotes(){
 if(profile.reducedMotion)return;
 for(const m of forestMotes){if(!visible(m,30))continue;const a=backTime*.55+m.phase,x=m.x+Math.cos(a)*m.amp,y=m.y+Math.sin(a*1.4)*m.amp;ctx.save();ctx.globalAlpha=.23+.3*(1+Math.sin(a*2.2));ellipse(x,y,m.s*2.8,m.s*2.8,'#c9efb623');ellipse(x,y,m.s,m.s,'#e5ffc6');ctx.restore()}
}
function spiritPoint(){const a=profile.reducedMotion?.8:time*2.7;return {x:player.x+Math.cos(a)*48,y:player.y-18+Math.sin(a)*31}}
function drawSpirit(){
 if(spiritTime<=0)return;const p=spiritPoint();ctx.save();ctx.translate(p.x,p.y);glow(0,0,26,'#a0ffd576');ctx.beginPath();ctx.moveTo(0,-12);ctx.bezierCurveTo(11,1,6,9,0,8);ctx.bezierCurveTo(-9,8,-10,-2,0,-12);ctx.fillStyle='#aef8d3';ctx.fill();ellipse(-2,0,1.1,1.6,'#34536a');ellipse(3,0,1.1,1.6,'#34536a');ellipse(-2,-5,2.6,2.3,'#fffde6');ctx.restore()
}
function updateSpiritGlades(dt){
 spiritTime=Math.max(0,spiritTime-dt);spiritZap=Math.max(0,spiritZap-dt);
 for(const g of glades){
  if(g.claimed||dist(g,player)>28)continue;g.claimed=true;miniStamp='';
  const color=gladeStyle[g.kind].color;
  if(g.kind==='wisp'){spiritTime=Math.max(spiritTime,14);spiritZap=0;announce('✧','Forest familiar','A tiny spirit fights beside you for 14 seconds.','POWER UP')}
  else if(g.kind==='moon'){shield=Math.max(shield,6);for(const e of nearbyEnemies(155))hitEnemy(e,55+level*5,.9);announce('☾','Moonstone blessing','A protective bubble and a stunning moonburst.','POWER UP')}
  else{turbo=Math.max(turbo,9);gainXP(3);announce('✿','Meadow blessing','9 seconds of speed and 3 bonus XP.','POWER UP')}
  novaRings.push({x:g.x,y:g.y,r:145,life:.9,max:.9,color});burst(g.x,g.y,color);tone(660,.24,.06);tone(880,.35,.055,ac?ac.currentTime+.12:null);
  $('gladeCount').textContent=glades.filter(g=>g.claimed).length+' / '+glades.length+' spirit glades';
 }
 if(spiritTime>0&&spiritZap<=0){const enemy=nearbyEnemies(290)[0];if(enemy){const a=spiritPoint();bolts.push({a,b:{x:enemy.x,y:enemy.y},life:.23,color:'#b1f9d2'});hitEnemy(enemy,40+level*4,.32);spiritZap=.85}}
}
function drawVacuums(){
 for(const v of vacuumDrops){if(!visible(v))continue;ctx.save();ctx.translate(v.x,v.y+Math.sin(backTime*3)*3);
  glow(0,0,35,'#8fffe078');ellipse(0,12,18,5,'#162b36a0');ellipse(0,0,20,20,'#69ceb32f');
  ctx.strokeStyle='#84e7d2';ctx.lineWidth=2;ctx.beginPath();ctx.arc(0,0,19,0,Math.PI*2);ctx.stroke();
  ellipse(-3,1,11,10,'#287c81');ellipse(-3,-1,9,8,'#9af2d5');ellipse(-5,9,5,5,'#233c48');ellipse(-5,9,2.2,2.2,'#94c7ba');
  line(-10,-6,-10,-12,'#f3e4b7',3);line(-10,-12,-2,-12,'#f3e4b7',3);
  ctx.beginPath();ctx.moveTo(3,-6);ctx.bezierCurveTo(22,-11,18,8,10,9);ctx.strokeStyle='#244c55';ctx.lineWidth=3.2;ctx.stroke();
  line(10,9,16,15,'#d4e4d8',3);line(13,15,21,15,'#8fffe0',4);
  ctx.font='800 10px system-ui';ctx.textAlign='center';ctx.fillStyle='#d5ffed';ctx.fillText('VACUUM',0,-25);ctx.restore()
 }
 if(vacuumFlash>0){ctx.save();ctx.translate(player.x,player.y-10);ctx.strokeStyle='#97ffe0';ctx.lineWidth=2;ctx.globalAlpha=Math.min(1,vacuumFlash);const radius=48+Math.sin(time*12)*9;
  if(!profile.reducedMotion)ctx.rotate(time*3);for(let i=0;i<3;i++){ctx.beginPath();ctx.arc(0,0,radius,i*Math.PI*2/3,i*Math.PI*2/3+1.25);ctx.stroke()}ctx.restore()}
}
function drawPower(){if(!power)return;const {x,y,type}=power,powerColors=['#f6ba7c','#98e4ed','#b8ed8f','#f6dc87'];ctx.save();ctx.translate(x,y+Math.sin(backTime*3)*3);ellipse(0,0,18,18,powerColors[type]+'33');ctx.strokeStyle=powerColors[type];ctx.lineWidth=2;ctx.beginPath();ctx.arc(0,0,15,0,Math.PI*2);ctx.stroke();ctx.font='bold 21px system-ui';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle=powerColors[type];ctx.fillText(['☕','⛨','ϟ','☁'][type],0,1);ctx.restore()}
function drawDrops(){for(const d of drops){if(!visible(d,140))continue;const p=clamp(d.age/d.delay,0,1),r=d.radius||33,color=d.boss?'#ffac78':'#ffda98';ctx.save();
 if(p<1){ctx.strokeStyle=color;ctx.fillStyle=d.boss?'#e7654930':'#db9f4930';ctx.lineWidth=d.boss?3.5:2.5;ctx.beginPath();ctx.arc(d.x,d.y,r,0,Math.PI*2);ctx.fill();ctx.stroke();
 ctx.globalAlpha=.8;ctx.beginPath();ctx.arc(d.x,d.y,r*p,0,Math.PI*2);ctx.stroke();ctx.font='bold 13px system-ui';ctx.textAlign='center';ctx.fillStyle=color;ctx.fillText(d.boss?'DODGE!':'NET!',d.x,d.y-r-7);
 }else{ctx.globalAlpha=clamp(1-(d.age-d.delay)/.46,0,1);ctx.fillStyle=d.boss?'#ff987d66':'#ffda9866';ctx.beginPath();ctx.arc(d.x,d.y,r,0,Math.PI*2);ctx.fill();ctx.strokeStyle=color;ctx.lineWidth=2;for(let i=-2;i<=2;i++){const offset=i*r/3,half=Math.sqrt(r*r-offset*offset);line(d.x+offset,d.y-half,d.x+offset,d.y+half,color,1);line(d.x-half,d.y+offset,d.x+half,d.y+offset,color,1)}}
 ctx.restore()}}
function drawPatrol(e){drawHunter(e,hunterDefs[e.kind||0])}
// A readable impact reaction without changing player physics or camera position.
function drawPlayer(){
 const {x,y,face,walk}=player;
 if(hitReact>0&&!profile.reducedMotion){
  const progress=1-hitReact/.38,hop=Math.sin(progress*Math.PI)*9;
  ctx.save();ctx.translate(x,y-hop);ctx.rotate(Math.sin(progress*Math.PI*2)*.16*face);
  ctx.scale(1+.1*hitReact/.38,1-.09*hitReact/.38);
  drawRaccoon(0,0,face,0);ctx.restore();
 }else drawRaccoon(x,y,face,walk);
 if(hitReact>0){
  const color=hitType==='net'?'#ffd18e':'#ff987b';
  ctx.save();ctx.globalAlpha=clamp(hitReact/.38,0,1);ctx.strokeStyle=color;ctx.lineWidth=3;
  const radius=profile.reducedMotion?34:30+(1-hitReact/.38)*30;
  ctx.beginPath();ctx.arc(x,y-16,radius,0,Math.PI*2);ctx.stroke();
  if(!profile.reducedMotion){for(let i=0;i<7;i++){const a=i*Math.PI*2/7+0.2;const r=radius+4;ctx.beginPath();ctx.moveTo(x+Math.cos(a)*r,y-16+Math.sin(a)*r);ctx.lineTo(x+Math.cos(a)*(r+10),y-16+Math.sin(a)*(r+10));ctx.stroke()}}
  ctx.restore();
 }
}
function draw(){
    setCamera();ctx.save();ctx.translate(-camera.x,-camera.y);for(const z of zones)if(z.x<camera.x+VW&&z.x+ZW>camera.x&&z.y<camera.y+VH&&z.y+ZH>camera.y)ctx.drawImage(scenery[z.id],z.x,z.y);drawSpiritGlades();for(const o of obstacles)if(visible(o,160))drawObstacle(o);for(const l of lamps)if(visible(l,100))drawLamp(l);drawDrops();bugs.forEach((b,i)=>{if(visible(b))drawBug(b,i)});drawPower();drawVacuums();for(const e of patrols)if(visible(e))drawPatrol(e);drawCatcher();drawCoins();if(defeatedSprite){ctx.globalAlpha=clamp(defeatedSprite.life,0,1);ctx.font="bold 17px system-ui";ctx.textAlign="center";ctx.fillStyle="#f9d88e";ctx.fillText("K.O.!",defeatedSprite.x,defeatedSprite.y-24-(1-defeatedSprite.life)*15);ctx.globalAlpha=1}
    for(const p of puffs){ctx.globalAlpha=clamp(p.life*.95,0,1);const radius=p.size+Math.max(0,1-p.life)*7;ellipse(p.x,p.y,radius,radius*.78,'#b4d88e');ellipse(p.x-radius*.27,p.y-radius*.19,radius*.56,radius*.44,'#d4e8ab')}ctx.globalAlpha=1;
    if(shield>0){ctx.strokeStyle="#9de0efbb";ctx.lineWidth=2;ctx.beginPath();ctx.ellipse(player.x,player.y-12,27,34,0,0,Math.PI*2);ctx.stroke()}drawPlayer();if(clawFlash>0){ctx.save();ctx.translate(player.x,player.y-12);if(clawAngle===null)ctx.scale(player.face,1);else ctx.rotate(clawAngle);ctx.strokeStyle="#ffe3a7";ctx.lineWidth=2.2;ctx.globalAlpha=clamp(clawFlash*6,0,1);for(let i=0;i<3;i++){ctx.beginPath();ctx.arc(17+i*4,-2+i*4,14,-1.0,1.15);ctx.stroke()}ctx.restore()}
    if(autoFlash>0){ctx.save();ctx.strokeStyle='#ffdf9e';ctx.globalAlpha=clamp(autoFlash*5,0,1);ctx.lineWidth=2;ctx.beginPath();ctx.arc(player.x,player.y-6,autoRange(),0,Math.PI*2);ctx.stroke();ctx.restore()}
    if(stormFlash>0){ctx.save();ctx.strokeStyle='#cced93';ctx.lineWidth=4;ctx.globalAlpha=stormFlash/.45;ctx.beginPath();ctx.arc(player.x,player.y,112*(1-stormFlash/.6),0,Math.PI*2);ctx.stroke();ctx.restore()}
    if(evolutions.has('tornado')&&tornadoTimer>2.55){ctx.save();ctx.strokeStyle='#b2debb';ctx.globalAlpha=(tornadoTimer-2.55)/.45;ctx.lineWidth=3;ctx.beginPath();ctx.arc(player.x,player.y,105*(1-(tornadoTimer-2.55)/.6),0,Math.PI*2);ctx.stroke();ctx.restore()}
    for(const p of particles){ctx.globalAlpha=clamp(p.life,0,1);ellipse(p.x,p.y,2.2,2.2,p.color)}ctx.globalAlpha=1;
    drawMagic();drawSpirit();drawForestMotes();ctx.restore();
    // Screen-space rain stays dense while the map scrolls.
    for(let group=0;group<(profile.reducedMotion?1:3);group++){ctx.beginPath();for(let j=group;j<rain.length;j+=3){const r=rain[j];ctx.moveTo(r.x,r.y);ctx.lineTo(r.x-5,r.y+r.len)}ctx.strokeStyle=['#aecfe018','#aecfe027','#aecfe035'][group];ctx.lineWidth=1;ctx.stroke()}
    
    if(damagePop){ctx.save();ctx.globalAlpha=Math.min(1,damagePop.life*2);ctx.textAlign='center';ctx.font='800 30px system-ui';ctx.fillStyle=damagePop.kind==='net'?'#ffd18e':'#ff997e';ctx.strokeStyle='#221923';ctx.lineWidth=6;const y=damagePop.y-camera.y-53-(profile.reducedMotion?0:(1-damagePop.life/1.25)*32);const x=clamp(damagePop.x-camera.x,105,VW-105);ctx.strokeText('−'+damagePop.amount+' health',x,Math.max(65,y));ctx.fillText('−'+damagePop.amount+' health',x,Math.max(65,y));ctx.restore()}ctx.drawImage(vignette,0,0);
    if(damageFlash>0){ctx.save();ctx.globalAlpha=profile.reducedMotion?.65:clamp(damageFlash/.65,0,1);ctx.drawImage(hunterHitVignette,0,0);ctx.restore()}
    drawMinimap()
}
function dropTrash(enemy,amount){
 for(let i=0;i<amount;i++){const p=dropPosition(enemy,amount>4?63:28);bugs.push({...p,type:Math.floor(rand(0,4)),born:time,bonus:true})}
 if(bugs.length>450)bugs.splice(0,bugs.length-450);
}
function msg(t){$('hint').textContent=t;$('hint').classList.add('show');hintTimer=1.8}
function burst(x,y,col){for(let i=0;i<13;i++){particles.push({x,y,vx:rand(-75,75),vy:rand(-85,-15),life:rand(.3,.9),color:col})}}
let hudCache={count:-1,health:-1,best:-1,progress:''};const warmthBar=$('warmBar'), warmthNum=$('warmNum'), warmthMeter=document.querySelector('.bar'), countEl=$('count'), bestEl=$('best');
function updateHUD(){const rounded=Math.round(health);if(count!==hudCache.count){countEl.textContent=count;hudCache.count=count}if(rounded!==hudCache.health){warmthNum.textContent=rounded+'%';warmthBar.style.transform='scaleX('+rounded/100+')';warmthMeter.setAttribute('aria-valuenow',rounded);warmthMeter.classList.toggle('low-health',rounded<35);$('warmState').textContent=rounded<25?'Low health':'Health';hudCache.health=rounded}if(best!==hudCache.best){bestEl.textContent=best;hudCache.best=best}
const elapsed=Math.floor(time),stamp=level+'|'+xp+'|'+xpGoal+'|'+wave+'|'+elapsed;if(stamp!==hudCache.progress){hudCache.progress=stamp;$('levelText').textContent='LV '+level;$('waveText').textContent='Wave '+wave+' · '+Math.floor(elapsed/60)+':'+String(elapsed%60).padStart(2,'0');$('xpText').textContent=Math.min(xp,xpGoal)+' / '+xpGoal;$('xpFill').style.transform='scaleX('+clamp(xp/xpGoal,0,1)+')';$('xpMeter').setAttribute('aria-valuemax',xpGoal);$('xpMeter').setAttribute('aria-valuenow',Math.min(xp,xpGoal))}}
function initialize(){for(const g of glades)g.claimed=false;spiritTime=spiritZap=0;$('gladeCount').textContent='0 / '+glades.length+' spirit glades';miniStamp='';vacuumDrops=[];vacuumFlash=0;vacuumTotal=0;vacuumChime=0;nextVacuumTime=0;nextPowerTime=0;scrapHealBudget=8;acornShots=[];foxfirePatches=[];brambleSeeds=[];moonBeams=[];wildTimers={acorn:0,foxfire:0,moonbeam:0};brambleTravel=0;brambleOrigin=null;coinDrops=[];runCoins=0;runRecorded=false;flashTimer=0;$('upgradeFlash').hidden=true;abilityTimer=0;regenTimer=0;orbitAngle=0;orbitHits.clear();bolts=[];novaRings=[];patrols=[];level=1;xp=0;xpGoal=6;patrolTimer=1.1;autoTimer=0;autoFlash=0;nextBossTime=35;upgrades={claws:0,stink:0,speed:0,coat:0,magnet:0,spark:0,orbit:0,regen:0,luck:0,acorn:0,foxfire:0,bramble:0,moonbeam:0};levelChoices=[];selectedUpgrade=0;evolutions.clear();stormFlash=0;tornadoTimer=0;updateEvolutionHUD();wave=1;lastWave=0;damageFlash=0;damagePop=null;hitReact=0;hitCue=0;hitType='hunter';clearHitCue();$('upgradeOverlay').hidden=true;count=0;health=100;time=0;lastHit=-10;boostCooldown=0;boosting=0;puffs=[];catcher=null;power=null;shield=0;turbo=0; caughtCooldown=0;bossKills=0;nextBossAt=12;clawCooldown=0;clawFlash=0;boostSerial=0;defeatedSprite=null;updateBossUI();updateAttackUI();$('powerStatus').textContent='';lastMoveX=1;lastMoveY=0;player.x=600;player.y=425;player.walk=0;drops=[];bugs=[];particles=[];target=null;setCamera();visited.clear();lastDistrict=-1;discoverZone();updateHUD()}
function startGame(){if(state==='playing'||state==='paused')recordRun();showHome('play');initialize();keys.clear();state='playing';for(let i=0;i<3;i++)spawnPatrol(250,420);$('overlay').classList.add('hidden');$('pause').disabled=false;$('reset').disabled=false;$('pause').innerHTML='Ⅱ <span>Pause</span>';canvas.focus();startAudio();updateBoostUI();msg('Defeat hunters, collect their trash, and use claws to escape crowds!');updateAttackUI()}
function overlay(title,description,button,help){clearAnnouncement();$('overlayTitle').innerHTML=title;$('overlayText').textContent=description;$('start').innerHTML=button+' <span>✦</span>';$('startHelp').textContent=help;$('overlay').classList.remove('hidden')}
function finish(){clearHitCue();recordRun();showHome('play');state='lost';updateBoostUI();updateAttackUI();if(count>best){best=count;try{localStorage.setItem('lantern-rain-snack-best',best)}catch{}}updateHUD();$('pause').disabled=true;overlay('Cornered<br><em>at last</em>','You reached level '+level+', survived '+Math.floor(time)+'s and collected '+count+' pieces of trash. Beat your high score!','Play again','Your best: '+best+' trash');tone(220,.45,.11)}
const BOOST_COOLDOWN=2.8, BOOST_TIME=.27, BOOST_SPEED=545;
function boostDelay(){return Math.max(.85,BOOST_COOLDOWN-upgrades.stink*.25-(evolutions.has("storm")?.45:0))}
const boostButton=$('boost'),boostStatus=$('boostStatus');
let lastBoostLabel='',lastBoostReady=null,lastBoostCharge=-1;
function updateBoostUI(){const ready=boostCooldown<=0&&state==='playing',label=boostCooldown>0?boostCooldown.toFixed(1)+'s cooldown':'Space · Ready';if(label!==lastBoostLabel){lastBoostLabel=label;boostStatus.textContent=label}if(ready!==lastBoostReady){boostButton.setAttribute('aria-disabled',String(!ready));lastBoostReady=ready}const charge=Math.round((1-boostCooldown/boostDelay())*100);if(charge!==lastBoostCharge){boostButton.style.setProperty('--charge',charge+'%');lastBoostCharge=charge}}
function makePuff(){for(let i=0;i<3;i++){puffs.push({x:player.x-boostX*14+rand(-4,4),y:player.y-boostY*10+rand(-3,4),vx:-boostX*rand(30,65)+rand(-20,20),vy:-boostY*rand(30,65)-rand(10,25),size:rand(4,8)*(evolutions.has("storm")?1.7:1),life:rand(.55,.9)*(evolutions.has("storm")?1.8:1),serial:boostSerial})}if(puffs.length>34)puffs.splice(0,puffs.length-34)}
function fartSound(){if(!ac||!master)return;const t=ac.currentTime,o=ac.createOscillator(),g=ac.createGain(),filter=ac.createBiquadFilter();o.type='sawtooth';o.frequency.setValueAtTime(118,t);o.frequency.exponentialRampToValueAtTime(49,t+.23);filter.type='lowpass';filter.frequency.value=420;g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.12,t+.035);g.gain.exponentialRampToValueAtTime(.0001,t+.26);o.connect(filter).connect(g).connect(master);o.start(t);o.stop(t+.28)}
function activateBoost(){if(state!=='playing'||boostCooldown>0)return;let x=(keys.has('d')||keys.has('arrowright')?1:0)-(keys.has('a')||keys.has('arrowleft')?1:0),y=(keys.has('s')||keys.has('arrowdown')?1:0)-(keys.has('w')||keys.has('arrowup')?1:0);if(!x&&!y&&target){x=target.x-player.x;y=target.y-player.y}if(!x&&!y){x=lastMoveX;y=lastMoveY}const len=Math.hypot(x,y)||1;boostX=x/len;boostY=y/len;target=null;boosting=BOOST_TIME;boostCooldown=boostDelay();boostSerial++;puffTimer=0;makePuff();if(evolutions.has('meteor')){novaRings.push({x:player.x,y:player.y,r:195,life:.65,max:.65,color:'#ffb07b'});for(const e of nearbyEnemies(195))hitEnemy(e,80+upgrades.orbit*15,1.1)}startAudio();fartSound();if(evolutions.has('storm')){stormFlash=.45;for(const e of [...patrols])if(dist(player,e)<125)hitPatrol(e,52+upgrades.stink*12,1.3);if(catcher&&dist(player,catcher)<125)hitCatcher(52+upgrades.stink*12,1.1);msg('Stinkstorm!')}else msg('Prrrt! Fart boost!');updateBoostUI()}
boostButton.addEventListener('click',()=>{activateBoost();if(state==='playing')canvas.focus()});
const bossHud=$('bossHud'),bossMeter=$('bossMeter'),bossFill=$('bossFill'),bossHP=$('bossHP'),bossName=$('bossName'),bossDefeats=$('bossDefeats'),attackButton=$('attack'),attackStatus=$('attackStatus');let lastBossHP='',lastAttackLabel='',lastAttackReady=null;
function updateBossUI(){bossHud.hidden=!catcher;if(!catcher){lastBossHP='';return}const label=catcher.hp+' / '+catcher.maxHp;if(label!==lastBossHP){lastBossHP=label;bossHP.textContent=label;bossFill.style.transform='scaleX('+catcher.hp/catcher.maxHp+')';bossMeter.setAttribute('aria-valuemax',catcher.maxHp);bossMeter.setAttribute('aria-valuenow',catcher.hp);bossName.textContent=(bossDefs[catcher.kind||0].name).toUpperCase();bossDefeats.textContent='Defeated: '+bossKills}}
function updateAttackUI(){const ready=clawCooldown<=0&&state==='playing',label=clawCooldown>0?clawCooldown.toFixed(1)+'s cooldown':'E · Ready';if(label!==lastAttackLabel){attackStatus.textContent=label;attackButton.style.setProperty('--charge',Math.round((1-clawCooldown/.55)*100)+'%');lastAttackLabel=label}if(ready!==lastAttackReady){attackButton.setAttribute('aria-disabled',String(!ready));lastAttackReady=ready}}
// Health scaling uses the offensive build at spawn, not accumulated overkill or damage taken.
function clawDamage(auto=false){return (auto?50+upgrades.claws*10:65+upgrades.claws*12)+(evolutions.has('whirl')?18:0)}
function boostDamage(){return 52+upgrades.stink*12}
function sparkDamage(rank=upgrades.spark,evolved=evolutions.has('thunder')){return 32+20*rank+(evolved?36:0)}
function sparkInterval(rank=upgrades.spark,evolved=evolutions.has('thunder')){return Math.max(.65,(1.7-.17*rank)*(evolved?.8:1))}
function sparkRange(rank=upgrades.spark,evolved=evolutions.has('thunder')){return 320+24*rank+(evolved?90:0)}
function sparkTargets(rank=upgrades.spark,evolved=evolutions.has('thunder')){return evolved?6:1+Math.floor((rank-1)/2)}
function orbitDamage(rank=upgrades.orbit,evolved=evolutions.has('shatter')){return 24+12*rank+(evolved?18:0)}
function orbitRadius(i,rank=upgrades.orbit,evolved=evolutions.has('shatter')){return 74+8*rank+(evolved&&i%2?42:0)}
function orbitCount(rank=upgrades.orbit,evolved=evolutions.has('shatter')){return 2+Math.floor(rank/2)+(evolved?3:0)}
function magnetRange(){return 27+Math.min(105,upgrades.magnet*15)}
function offensivePower(){return clawDamage(false)+upgrades.stink*5+upgrades.spark*5+upgrades.orbit*5+(evolutions.has('thunder')?18:0)+(evolutions.has('shatter')?18:0)+(evolutions.has('meteor')?16:0)+(evolutions.has('storm')?15:0)+(evolutions.has('tornado')?12:0)+Object.keys(wildTimers).reduce((sum,id)=>sum+upgrades[id]*4,0)+upgrades.bramble*4+['staracorn','ghostlight','wildthorns','eclipse'].filter(id=>evolutions.has(id)).length*12}
function scaledHunterHP(def,w=wave,l=level,power=offensivePower()){
 if(w===1)return Math.min(clawDamage(true),Math.round(44+Math.max(0,power-65)*.18));
 const difficulty=1+.15*(w-1)+.007*Math.max(0,w-5)**2+.006*Math.max(0,w-10)**2;
 return Math.max(1,Math.round(def.hp*difficulty+2.2*(l-1)+Math.max(0,power-65)*.36));
}
function scaledBossHP(def,w=wave,l=level,k=bossKills,power=offensivePower()){
 return Math.round(def.hp*(1+.11*Math.max(0,w-1)+.010*Math.max(0,w-8)**2)+40*k+5*(l-1)+Math.max(0,power-65)*1.1);
}
function spawnCatcher(){const kind=bossKills%bossDefs.length,def=bossDefs[kind],p=freeSpawn(460,650,360,28);if(!p)return;const maxHp=scaledBossHP(def);catcher={...p,kind,face:1,stun:0,hp:maxHp,maxHp,lastBoost:0,pace:def.pace,netTimer:2.4,stunReadyAt:0};updateBossUI();announce('⚠',def.name,'Boss approaching · '+maxHp+' HP','HUNTER ALERT');tone(196,.35,.08)}
function hitCatcher(amount,stun){if(!catcher)return;catcher.hp=Math.max(0,catcher.hp-amount);applyStun(catcher,stun,true);burst(catcher.x,catcher.y-21,'#f8d39a');tone(155,.14,.065);if(catcher.hp<=0){defeatedSprite={x:catcher.x,y:catcher.y,life:1.5};const reward=6+Math.min(10,bossKills*2);for(let i=0;i<reward;i++)coinDrops.push({...dropPosition(catcher,54),value:1});dropTrash(catcher,7);dropPower(catcher,true);dropVacuum(catcher,true);bossKills++;catcher=null;nextBossAt=count+18;nextBossTime=time+Math.max(20,43-wave*1.3);boostCooldown=0;announce('◈','Boss defeated!','Collect fallen trash and '+reward+' cosmetic coins.','HUNTER DOWN');if(count>best){best=count;try{localStorage.setItem('lantern-rain-snack-best',best)}catch{}}burst(player.x,player.y,'#d9f69e');tone(523,.36,.09);tone(784,.35,.06,ac?ac.currentTime+.15:null);updateHUD()}else msg('Boss hit! −'+amount+' HP');updateBossUI()}
function knockback(e,push){const dx=e.x-player.x,dy=e.y-player.y,d=Math.hypot(dx,dy)||1;moveBody(e,dx/d*push,dy/d*push)}
function autoRange(){return 62+Math.min(54,upgrades.claws*8)+(evolutions.has("whirl")?38:0)}
function claw(auto=false,aim=null){if(state!=='playing'||(!auto&&clawCooldown>0))return;const range=auto?autoRange():autoRange()+10;let targets=patrols.filter(e=>dist(player,e)<range);if(catcher&&dist(player,catcher)<range)targets.push(catcher);if(aim!==null)targets=targets.filter(e=>dist(player,e)<30||Math.abs(Math.atan2(Math.sin(Math.atan2(e.y-player.y,e.x-player.x)-aim),Math.cos(Math.atan2(e.y-player.y,e.x-player.x)-aim)))<1.2);targets.sort((a,b)=>dist(player,a)-dist(player,b));if(auto&&!targets.length)return;if(!auto)clawCooldown=.55;clawFlash=.2;clawAngle=aim;if(aim!==null)player.face=Math.cos(aim)>=0?1:-1;if(auto)autoFlash=.2;else autoTimer=Math.max(autoTimer,.4);const whirl=evolutions.has("whirl"),amount=clawDamage(auto);for(const enemy of targets.slice(0,whirl?targets.length:auto?Math.min(5,2+upgrades.claws):4)){if(enemy.x!==player.x)player.face=enemy.x>player.x?1:-1;if(!auto)knockback(enemy,enemy===catcher?10:32);if(enemy===catcher)hitCatcher(amount,auto?.12:.28);else hitPatrol(enemy,amount,.15)}if(!targets.length)tone(260,.08,.035);updateAttackUI()}
function gainXP(n){xp+=n}
const upgradeDefs=[
{id:'claws',name:'Sharp little claws',description:'Automatic claws +10 damage, manual claws +12, plus reach and targets.',icon:'✦'},
{id:'stink',name:'Extra stinky',description:'Fart clouds deal +12 damage per rank and boost recharges faster.',icon:'☁'},
{id:'speed',name:'Quick paws',description:'Run 8% faster with each upgrade.',icon:'ϟ'},
{id:'coat',name:'Reinforced raincoat',description:'Take 7% less damage per rank.',icon:'♨'},
{id:'magnet',name:'Snack sense',description:'Collect scraps from much farther away; nearby trash drifts toward you.',icon:'🍕'},
{id:'spark',name:'Static paws',description:'Long-range lightning grows stronger and targets more hunters as it ranks up.',icon:'ϟ'},
{id:'orbit',name:'Bottle-cap brigade',description:'Heavy spinning bottle caps deal damage farther from you as they rank up.',icon:'◉'},
{id:'regen',name:'Pocket lantern',description:'Restore extra health every few seconds; higher ranks heal more often.',icon:'♨'},
{id:'luck',name:'Dumpster luck',description:'Each rank adds a 12% chance for extra experience and health from trash.',icon:'✧'},
{id:'acorn',name:'Acorn barrage',description:'Fire fast enchanted acorns at approaching hunters.',icon:'🌰'},
{id:'foxfire',name:'Foxfire lantern',description:'Kindle a pool of spirit flame under distant hunters, burning them as they pass through.',icon:'♨'},
{id:'bramble',name:'Bramble trail',description:'While running, leave thorn seeds that burst when hunters step near them.',icon:'❋'},
{id:'moonbeam',name:'Moonbeam',description:'Fire a piercing beam of moonlight through a line of hunters.',icon:'☾'}];
const caps={claws:7,stink:6,speed:6,coat:5,magnet:7,spark:5,orbit:5,regen:5,luck:5,acorn:5,foxfire:5,bramble:5,moonbeam:5};
const evolutionDefs=[
{id:'storm',name:'Stinkstorm',icon:'☄',minLevel:6,requires:{stink:3,claws:2},description:'Fart boosts erupt in a damaging shockwave and leave larger, lingering clouds.'},
{id:'whirl',name:'Whisker Whirl',icon:'✺',minLevel:6,requires:{claws:3,speed:2},description:'Claws spin through every nearby enemy with greater reach, damage and attack speed.'},
{id:'tornado',name:'Trash Tornado',icon:'◉',minLevel:6,requires:{magnet:3,speed:2},description:'Pull scraps toward you and launch a stunning debris burst every 2.6 seconds.'},
{id:'stormcoat',name:'Scrap Armor',icon:'⛨',minLevel:6,requires:{coat:3,magnet:2},description:'Trash restores extra health and hunter attacks deal less damage. Late waves limit recovery.'},
{id:'thunder',name:'Tempest Crown',icon:'ϟ',minLevel:7,requires:{spark:3,claws:2},description:'Golden chain lightning hits up to six hunters for +36 damage, with longer range and faster attacks.'},
{id:'meteor',name:'Trash Meteor',icon:'☄',minLevel:7,requires:{orbit:3,stink:2},description:'Boosts explode into a large stunning ring, dealing 80 + 15 damage per bottle-cap rank.'},
{id:'firelight',name:'Lantern Heart',icon:'♨',minLevel:7,requires:{regen:3,coat:2},description:'Your pocket lantern pulses health and grants brief invulnerability; the blessing weakens in later waves.'},
{id:'shatter',name:'Moonblade Carousel',icon:'◉',minLevel:7,requires:{orbit:3,speed:2},description:'Three extra blades spin in two wider rings, hit faster and deal +18 damage.'},
{id:'feast',name:'Midnight Feast',icon:'✧',minLevel:7,requires:{luck:3,magnet:2},description:'Every scrap restores health and grants extra experience.'},
{id:'staracorn',name:'Starfall Acorns',icon:'✶',minLevel:8,requires:{acorn:3,spark:2},description:'Fire an extra golden acorn. Every acorn pierces up to three hunters and deals extra damage.'},
{id:'ghostlight',name:'Ghostlight Grove',icon:'♨',minLevel:8,requires:{foxfire:3,regen:2},description:'Spirit flames last longer, grow wider, and deal more damage every pulse.'},
{id:'wildthorns',name:'Bramble Stampede',icon:'❋',minLevel:8,requires:{bramble:3,speed:2},description:'Sow seeds more often while running; larger thornbursts deal extra damage.'},
{id:'eclipse',name:'Lunar Eclipse',icon:'☾',minLevel:9,requires:{moonbeam:3,orbit:2},description:'Cast two wider moonbeams at different directions, with extra damage and a shorter cooldown.'}
];
const rankMet=u=>Object.entries(u.requires).every(([id,rank])=>upgrades[id]>=rank);
const readyEvolution=u=>!evolutions.has(u.id)&&level>=u.minLevel&&rankMet(u);
const rankText=u=>Object.entries(u.requires).map(([id,rank])=>upgradeDefs.find(d=>d.id===id).name+' '+Math.min(upgrades[id],rank)+'/'+rank).join(' + ');
function updateEvolutionHUD(){const el=$('evolutionStatus');el.replaceChildren();const active=upgradeDefs.filter(u=>upgrades[u.id]>0);for(const u of active){const badge=document.createElement('span');badge.className='ability-badge';badge.textContent=u.icon+' '+upgrades[u.id]+'/'+caps[u.id];badge.setAttribute('aria-label',u.name+' rank '+upgrades[u.id]);badge.title=u.name+' · '+upgradeDescription(u,upgrades[u.id]);el.append(badge)}for(const u of evolutionDefs.filter(u=>evolutions.has(u.id))){const badge=document.createElement('span');badge.className='ability-badge evolved';badge.textContent=u.icon+' '+u.name;badge.title=u.description;el.append(badge)}el.hidden=active.length===0&&evolutions.size===0}
function upgradeDisplayName(u){return u.name}
function upgradeDescription(u,rank=(upgrades[u.id]||0)+1){
 if(u.id==='spark'&&!u.requires)return sparkDamage(rank)+' damage every '+sparkInterval(rank).toFixed(2)+'s · '+sparkRange(rank)+' range · '+sparkTargets(rank)+' target'+(sparkTargets(rank)>1?'s':'');
 if(u.id==='orbit'&&!u.requires)return orbitCount(rank)+' orbiting caps · '+orbitDamage(rank)+' damage per hit · '+orbitRadius(0,rank)+' radius';
 if(!u.requires&&['acorn','foxfire','bramble','moonbeam'].includes(u.id)){
  const w=wildStats(u.id,rank);
  if(u.id==='acorn')return w.count+' acorn'+(w.count>1?'s':'')+' · '+w.damage+' damage each · '+w.interval.toFixed(2)+'s cooldown · '+w.pierce+' hit'+(w.pierce>1?'s':'')+' per acorn';
  if(u.id==='foxfire')return w.damage+' damage every 0.5s in a '+w.radius+' radius · '+w.life.toFixed(1)+'s duration';
  if(u.id==='bramble')return w.damage+' damage per thornburst · '+w.radius+' radius · seed every '+w.spacing+' distance moved';
  return w.damage+' damage per hunter · '+w.range+' range · '+w.interval.toFixed(1)+'s cooldown';
 }
 if(u.id==='regen'&&!u.requires)return (4+rank*2.5).toFixed(1)+' base health every '+Math.max(3.4,6.5-rank*.55).toFixed(1)+'s · healing weakens in later waves.';
 return u.description;
}
let lastUpgradeNavAt=-Infinity;
function selectUpgrade(i,focus=true){
 if(state!=='upgrade'||!levelChoices.length)return;
 selectedUpgrade=((i%levelChoices.length)+levelChoices.length)%levelChoices.length;
 for(let j=0;j<3;j++){
  const card=$('upgrade'+j),selected=j===selectedUpgrade;
  card.classList.toggle('selected',selected);
  card.setAttribute('aria-pressed',String(selected));
  card.tabIndex=selected?0:-1;
 }
 $('upgradeSelection').textContent='Selected: '+upgradeDisplayName(levelChoices[selectedUpgrade])+' ('+(selectedUpgrade+1)+' / '+levelChoices.length+')';
 if(focus)$('upgrade'+selectedUpgrade).focus();
}
const upgradePhysicalKeys={KeyW:'w',KeyA:'a',KeyS:'s',KeyD:'d',ArrowUp:'arrowup',ArrowLeft:'arrowleft',ArrowDown:'arrowdown',ArrowRight:'arrowright',Enter:'enter',NumpadEnter:'enter'};
function handleUpgradeKey(e){
 const key=upgradePhysicalKeys[e.code]??String(e.key||'').toLowerCase();
 const direction=['w','a','arrowup','arrowleft'].includes(key)?-1:['s','d','arrowdown','arrowright'].includes(key)?1:0;
 if(direction||['enter','1','2','3','tab',' ','escape'].includes(key)){
  e.preventDefault();
  e.stopImmediatePropagation?.();
 }
 if(direction){
  const now=Number.isFinite(e.timeStamp)?e.timeStamp:Date.now();
  // Held movement keys still navigate, at a controlled rate.
  if(!e.repeat||now-lastUpgradeNavAt>=130){lastUpgradeNavAt=now;selectUpgrade(selectedUpgrade+direction)}
 }else if(key==='enter'){
  if(!e.repeat)chooseUpgrade();
 }else if(['1','2','3'].includes(key)){
  if(levelChoices[Number(key)-1])selectUpgrade(Number(key)-1);
 }else if(key==='tab'){
  if(document.activeElement===$('upgradeConfirm'))$('upgrade'+selectedUpgrade).focus();
  else $('upgradeConfirm').focus();
 }
}
function availableUpgrades(){
 const pool=upgradeDefs.filter(u=>upgrades[u.id]<caps[u.id]).slice();
 for(let i=pool.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[pool[i],pool[j]]=[pool[j],pool[i]]}
 return [...evolutionDefs.filter(readyEvolution),...pool].slice(0,3);
}
function showUpgrade(){
 if(state!=='playing'||xp<xpGoal)return;
 state='upgrade';clearAnnouncement();$('homeBtn').disabled=true;$('pause').disabled=true;$('reset').disabled=true;keys.clear();target=null;xp-=xpGoal;level++;xpGoal=6+Math.floor((level-1)*3);
 levelChoices=availableUpgrades();
 const fullyUpgraded=levelChoices.length===0&&Object.keys(caps).every(id=>upgrades[id]>=caps[id])&&evolutionDefs.every(u=>evolutions.has(u.id));
 const rewards=[{id:'heal',name:'First-aid snack',description:'Restore 35 health immediately.',icon:'♥'},{id:'food',name:'Recovery break',description:'Restore 20 health and gain 5 XP.',icon:'🍕'},{id:'coins',name:'Coin purse',description:'Gain 8 cosmetic coins.',icon:'◈'}];
 for(const reward of rewards)if(levelChoices.length<3)levelChoices.push(reward);
 $('upgradeTitle').textContent=fullyUpgraded?'Level '+level+' · Max build!':'Level '+level+'!';
 for(let i=0;i<3;i++){const u=levelChoices[i],card=$('upgrade'+i);card.hidden=!u;if(!u)continue;card.classList.toggle('is-evolution',!!u.requires);$('upgradeIcon'+i).textContent=u.icon;$('upgradeName'+i).textContent=upgradeDisplayName(u);$('upgradeDesc'+i).textContent=upgradeDescription(u);card.title=u.name+' — '+upgradeDescription(u);$('upgradeRank'+i).textContent=u.requires?'✦ Evolution · '+rankText(u):caps[u.id]?'Rank '+(upgrades[u.id]+1)+' / '+caps[u.id]:'Reward'}
 $('upgradeOverlay').hidden=false;lastUpgradeNavAt=-Infinity;selectUpgrade(0);updateHUD();updateBoostUI();updateAttackUI();tone(784,.35,.09)
}
function chooseUpgrade(i=selectedUpgrade){
 if(state!=='upgrade'||!levelChoices[i])return;
 const u=levelChoices[i];
 if(u.requires){if(!readyEvolution(u))return;evolutions.add(u.id);hudCache.health=-1;updateEvolutionHUD();tone(1047,.35,.09)}
 else if(u.id==='heal')health=clamp(health+35,0,100);else if(u.id==='food'){health=clamp(health+20,0,100);gainXP(5)}else if(u.id==='coins')earnCoins(8);
 else if(caps[u.id]&&upgrades[u.id]<caps[u.id])upgrades[u.id]++;
 else return; // A stale confirmation must never waste a level on a capped rank.
 $('upgradeOverlay').hidden=true;state='playing';$('homeBtn').disabled=false;$('pause').disabled=false;$('reset').disabled=false;keys.clear();target=null;prev=0;canvas.focus();
 updateEvolutionHUD();announce(u.icon,u.name,u.requires?u.description:caps[u.id]?'Rank '+upgrades[u.id]+' / '+caps[u.id]+' · '+upgradeDescription(u,upgrades[u.id]):u.description,u.requires?'EVOLUTION UNLOCKED':caps[u.id]?'ABILITY UPGRADED':'BONUS REWARD');if(u.requires){novaRings.push({x:player.x,y:player.y,r:155,life:1,max:1,color:'#fbd578'});burst(player.x,player.y,'#ffe5a6')}updateBoostUI();updateAttackUI();updateHUD()
}
for(let i=0;i<3;i++)$('upgrade'+i).addEventListener('click',()=>selectUpgrade(i));
$('upgradeConfirm').addEventListener('click',()=>chooseUpgrade());
function spawnPatrol(min=380,max=700){
 const roll=Math.random(),netShare=wave>=8?Math.min(.34,.20+(wave-7)*.009):.20,wardenShare=wave>=8?Math.min(.37,.24+(wave-7)*.009):.24;
 let kind=0;if(wave>=4&&roll<netShare)kind=3;else if(wave>=3&&roll<netShare+wardenShare)kind=2;else if(wave>=2&&roll<(wave>=8?.94:.77))kind=1;
 const r=kind===2?22:19,p=freeSpawn(min,max,Math.max(190,min-80),r);if(!p)return;
 const def=hunterDefs[kind],maxHp=scaledHunterHP(def);patrols.push({...p,kind,hp:maxHp,maxHp,stun:0,stunReadyAt:0,lastBoost:0,pace:rand(.93,1.08),netTimer:rand(2,5),turn:Math.random()<.5?-1:1,detour:0})
}
function applyStun(e,duration,boss=false){
 if(duration<=0)return;
 if(wave<8){e.stun=Math.max(e.stun,duration);return}
 // Recovery windows prevent repeated lightning and orbit hits permanently locking enemies.
 if(time<(e.stunReadyAt||0))return;
 const resistance=clamp(1-(wave-7)*.035-(boss?.18:e.kind===2?.12:0),.24,1);
 e.stun=Math.max(e.stun,duration*resistance);
 e.stunReadyAt=time+e.stun+(boss?1.25:.8);
}
function hitPatrol(e,damage,stun){if(!patrols.includes(e))return;e.hp-=damage;applyStun(e,stun);if(e.hp<=0){patrols.splice(patrols.indexOf(e),1);dropTrash(e,e.kind===2?4:2);dropPower(e);dropVacuum(e);burst(e.x,e.y,'#d2e89e');tone(392,.13,.035)}}
function chaseStep(e,dt,spd){
 const dx=player.x-e.x,dy=player.y-e.y,d=Math.hypot(dx,dy)||1,range=bodyRadius(e)+bodyRadius(player);
 if(d<=range+1.2)return d;
 const angle=Math.atan2(dy,dx),step=Math.min(spd*dt,Math.max(0,d-range+.15)),all=bodies();
 let sign=e.turn||1;
 // Prefer a consistent side when navigating around an obstacle or another hunter, then reacquire the player.
 e.detour=Math.max(0,(e.detour||0)-dt);
 const order=e.detour>0?[sign*.98,sign*.49,0,sign*1.48,-sign*.49,-sign*.98,-sign*1.48]:[0,sign*.49,-sign*.49,sign*.98,-sign*.98,sign*1.48,-sign*1.48];
 for(const offset of order){
  const vx=Math.cos(angle+offset)*step,vy=Math.sin(angle+offset)*step;
  if(moveBody(e,vx,vy,all,false)>.1){if(Math.abs(offset)>.1){e.turn=Math.sign(offset);e.detour=Math.max(e.detour,.36)}else e.detour=0;break}
 }
 e.face=dx>0?1:-1;return dist(e,player)
}
function clearHitCue(){$('hitNotice').hidden=true;$('hitNotice').classList.remove('net-hit');$('warmthPanel').classList.remove('hit-warmth','net-hit')}
function hitSound(kind){
 if(!ac||!master)return;
 const now=ac.currentTime;
 // A soft, weighty thud with a short cartoon squeak; nets have their own higher impact sound.
 if(kind==='net'){tone(240,.12,.085,now,'sine');tone(520,.105,.045,now+.025,'triangle');tone(175,.17,.035,now+.055,'sine');return}
 tone(kind==='boss'?85:115,.21,.15,now,'triangle');
 tone(430,.11,.09,now+.025,'triangle');
 tone(265,.17,.075,now+.09,'sine');
}
function takeDamage(amount,kind='hunter'){
 const before=health;health=clamp(health-amount,0,100);if(health>=before)return false;
 const actual=Math.min(amount,Math.ceil(before-health));lastHit=time;hitType=kind;damageFlash=.65;hitReact=.38;hitCue=1.25;
 damagePop={x:player.x,y:player.y,amount:actual,life:1.25,kind};
 const labels={hunter:'CAUGHT!',boss:'BOSS HIT!',net:'NET HIT!'};
 const notice=$('hitNotice');notice.classList.toggle('net-hit',kind==='net');notice.hidden=false;
 $('hitLabel').textContent=labels[kind]||'HIT!';$('hitAmount').textContent='−'+actual+' health';
 const meter=$('warmthPanel');meter.classList.add('hit-warmth');meter.classList.toggle('net-hit',kind==='net');
 burst(player.x,player.y-12,'#ffae8a');hitSound(kind);updateHUD();return true;
}
function damageMitigation(){return Math.max(.55,1-upgrades.coat*.07)*(evolutions.has('stormcoat')?.72:1)}
function recoveryScale(){return wave<=8?1:Math.max(.30,1-(wave-8)*.035)}
function restoreScrapHealth(lucky){
 const amount=((evolutions.has('stormcoat')?5:2)+(lucky?3:0))*recoveryScale();
 if(wave<9){health=clamp(health+amount,0,100);return}
 const healed=Math.min(amount,scrapHealBudget,100-health);scrapHealBudget-=healed;health+=healed;
}
function queueNet(enemy,boss=false){
 if(drops.length>=16)return false;
 const range=boss?Math.min(560,360+wave*5):Math.min(485,235+Math.max(0,wave-7)*12);
 if(dist(enemy,player)>range)return false;
 const radius=boss?Math.min(92,64+Math.max(0,wave-7)*1.3):Math.min(62,33+Math.max(0,wave-7)*1.1);
 const damage=boss?Math.min(85,32+Math.max(0,wave-7)*1.55):Math.min(50,8+Math.max(0,wave-7)*1.1);
 // A fixed world-space landing zone gives players time to move or boost away.
 drops.push({x:player.x,y:player.y,age:0,delay:boss?1.25:wave>=8?1.05:.75,hit:false,net:true,boss,radius,damage});
 if(boss){msg('Incoming boss net! Move out of the circle.');tone(330,.22,.045)}
 return true;
}
function contactHit(enemy,isBoss=false){if(caughtCooldown>0||shield>0||boosting>0)return false;const base=isBoss?Math.min(90,23+Math.min(11,wave*2)+Math.max(0,wave-7)*1.15):Math.min(64,Math.min(25,10+wave+Math.floor(level/4))+Math.max(0,wave-7)*.85);const amount=Math.round(base*(isBoss?bossDefs[enemy.kind||0].damage:hunterDefs[enemy.kind||0].damage)*damageMitigation());if(!takeDamage(amount,isBoss?'boss':'hunter'))return false;caughtCooldown=isBoss?.85:.7;applyStun(enemy,.28,isBoss);
let dx=player.x-enemy.x,dy=player.y-enemy.y;if(Math.hypot(dx,dy)<.1){dx=lastMoveX||1;dy=lastMoveY}const len=Math.hypot(dx,dy)||1;moveBody(player,dx/len*20,dy/len*20);msg((isBoss?'Boss hit! ':'Caught! ')+'−'+amount+' health');return true}
function updatePatrols(dt){wave=1+Math.floor(time/22)+Math.floor((level-1)/3);if(wave!==lastWave){lastWave=wave;if(wave>1)msg('Wave '+wave+(wave>=8?' · Reinforcements: tougher hunters & dodgeable nets!':' · More catchers incoming!'))}patrolTimer-=dt;const cap=Math.min(64,6+wave*3+level);if(patrolTimer<=0){patrolTimer=Math.max(wave>=8?.60:.27,2.25-wave*.16-level*.04);const amount=1+Math.min(2,Math.floor(wave/5));for(let j=0;j<amount&&patrols.length<cap;j++)spawnPatrol()}
autoTimer=Math.max(0,autoTimer-dt);autoFlash=Math.max(0,autoFlash-dt);
if(autoTimer<=0&&(patrols.some(e=>dist(e,player)<autoRange())||(catcher&&dist(catcher,player)<autoRange()))){autoTimer=Math.max(.3,(1.05-upgrades.claws*.085)*(evolutions.has("whirl")?.63:1));claw(true)}
for(const e of [...patrols]){e.stun=Math.max(0,e.stun-dt);const cloud=puffs.find(p=>p.serial!==e.lastBoost&&dist(p,e)<(evolutions.has("storm")?68:40));if(cloud){e.lastBoost=cloud.serial;hitPatrol(e,boostDamage(),1.1)}if(!patrols.includes(e)||e.stun>0)continue;const d=chaseStep(e,dt,Math.min(295,Math.min(216,78+wave*10+level*3)*e.pace*hunterDefs[e.kind||0].pace));if(e.kind===3){e.netTimer-=dt;if(e.netTimer<=0&&queueNet(e)){e.netTimer=Math.max(2.8,4-Math.max(0,wave-7)*.035)}}if(dist(e,player)<=bodyRadius(e)+bodyRadius(player)+3)contactHit(e)}
if(!catcher&&(count>=nextBossAt||time>=nextBossTime))spawnCatcher()
}
attackButton.addEventListener('click',()=>{claw();if(state==='playing')canvas.focus()});

// Rare loot rolls are independent of other rewards; never guaranteed, even for bosses.
function dropVacuum(e,boss=false){
 if(vacuumDrops.length||time<nextVacuumTime||Math.random()>=(boss?BOSS_VACUUM_CHANCE:VACUUM_CHANCE))return false;
 vacuumDrops.push({...dropPosition(e,58),expires:time+VACUUM_LIFETIME});nextVacuumTime=time+VACUUM_COOLDOWN;miniStamp='';return true;
}
function activateVacuum(){
 vacuumFlash=1.8;vacuumTotal=0;vacuumChime=0;
 for(const b of bugs){const d=dist(b,player);b.vacuum={x:b.x,y:b.y,age:0,duration:.38+Math.min(.82,d/2300)}}
 announce('✧','Trash vacuum!','All scattered trash is flying to you.','POWER UP');
 msg(bugs.length?'Vacuuming '+bugs.length+' scraps!':'Vacuum activated · no loose trash');tone(420,.16,.055);tone(720,.3,.065,ac?ac.currentTime+.12:null);
}
// Airborne scraps ignore terrain, but only the vacuum moves scraps from outside the normal pickup radius.
function updateVacuum(dt){
 vacuumFlash=Math.max(0,vacuumFlash-dt);vacuumChime=Math.max(0,vacuumChime-dt);
 for(let i=vacuumDrops.length-1;i>=0;i--){const v=vacuumDrops[i];if(time>=v.expires){vacuumDrops.splice(i,1);miniStamp='';continue}if(dist(v,player)<31){vacuumDrops.splice(i,1);miniStamp='';activateVacuum()}}
 for(const b of bugs)if(b.vacuum){const v=b.vacuum;v.age=Math.min(v.duration,v.age+dt);const t=v.age/v.duration,k=t*t*(3-2*t);b.x=v.x+(player.x-v.x)*k;b.y=v.y+(player.y-v.y)*k}
}
function dropPower(e,boss=false){if(power&&dist(power,player)>900)power=null;if(power||(!boss&&(time<nextPowerTime||Math.random()>(wave>=9?.09:.16))))return;
 power={...dropPosition(e,48),type:Math.floor(rand(0,4))};if(wave>=9)nextPowerTime=time+12;
}
function updatePowerAndCatcher(dt){shield=Math.max(0,shield-dt);turbo=Math.max(0,turbo-dt);caughtCooldown=Math.max(0,caughtCooldown-dt);
 if(power&&dist(player,power)<29){const type=power.type;power=null;if(type===0){health=clamp(health+32,0,100);msg('Hot cocoa! +32 health')}else if(type===1){shield=wave>=9?5:8;msg('Bubble shield! '+shield+' seconds of protection')}else if(type===2){turbo=7;msg('Sugar rush! Extra speed for 7 seconds')}else{boostCooldown=0;msg('Stinky cheese! Fart boost recharged')}burst(player.x,player.y-10,'#d0f0a4');tone(880,.28,.09)}
 if(catcher){catcher.stun=Math.max(0,catcher.stun-dt);const cloud=puffs.find(p=>p.serial!==catcher.lastBoost&&dist(p,catcher)<(evolutions.has("storm")?62:35));if(cloud){catcher.lastBoost=cloud.serial;hitCatcher(boostDamage(),1.4)}
 if(catcher&&catcher.stun<=0){if(wave>=6){catcher.netTimer-=dt;if(catcher.netTimer<=0&&queueNet(catcher,true))catcher.netTimer=Math.max(3.4,6-Math.max(0,wave-6)*.07)}chaseStep(catcher,dt,Math.min(302,Math.min(260,128+wave*9+level*3+bossKills*5)*(catcher.pace||1)));if(dist(catcher,player)<=bodyRadius(catcher)+bodyRadius(player)+4)contactHit(catcher,true)}}
 const label=spiritTime>0?'Forest familiar '+Math.ceil(spiritTime)+'s':shield>0?'Bubble shield '+Math.ceil(shield)+'s':turbo>0?'Sugar rush '+Math.ceil(turbo)+'s':catcher&&catcher.stun>0?'Catcher stunned!':catcher?'Boss on the loose':patrols.length?patrols.length+' hunters roaming':'';
 if($('powerStatus').textContent!==label)$('powerStatus').textContent=label
}
function hitEnemy(e,damage,stun=.1){if(e===catcher)hitCatcher(damage,stun);else hitPatrol(e,damage,stun)}
function nearbyEnemies(range){return [...patrols,...(catcher?[catcher]:[])].filter(e=>dist(e,player)<range).sort((a,b)=>dist(a,player)-dist(b,player))}
// Four original forest weapons. Travel and per-cast hit sets give every weapon a separate role.
function wildStats(id,r=upgrades[id]){
 if(id==='acorn'){const e=evolutions.has('staracorn');return {damage:30+14*r+(e?25:0),count:1+Math.floor(r/2)+(e?1:0),interval:Math.max(.72,1.85-r*.15-(e?.2:0)),range:365+32*r+(e?60:0),pierce:e?3:1}}
 if(id==='foxfire'){const e=evolutions.has('ghostlight');return {damage:12+7*r+(e?14:0),radius:58+8*r+(e?25:0),life:e?4.5:3,interval:Math.max(2.2,4.1-r*.23),range:330+26*r}}
 if(id==='bramble'){const e=evolutions.has('wildthorns');return {damage:44+18*r+(e?40:0),radius:51+8*r+(e?25:0),spacing:Math.max(55,155-r*12-(e?28:0)),life:e?7:5}}
 const e=evolutions.has('eclipse');return {damage:55+25*r+(e?40:0),range:380+30*r+(e?75:0),width:22+3*r+(e?18:0),interval:Math.max(2.8,5.8-r*.39-(e?.65:0)),count:e?2:1,targets:4+r+(e?2:0)}
}
function launchAcorns(w,targets){
 for(let i=0;i<w.count;i++){
  const e=targets[i%targets.length],offset=i>=targets.length?(Math.ceil(i/targets.length)%2?1:-1)*.035*Math.ceil(i/(2*targets.length)):0,angle=Math.atan2(e.y-player.y,e.x-player.x)+offset;acornShots.push({x:player.x,y:player.y,dx:Math.cos(angle),dy:Math.sin(angle),remaining:w.range,damage:w.damage,pierce:w.pierce,hit:new Set(),gold:w.pierce>1});
 }
 if(acornShots.length>32)acornShots.splice(0,acornShots.length-32);
}
function castMoonbeam(w,targets){
 const hit=new Set(),angles=[];
 for(const e of targets){
  const a=Math.atan2(e.y-player.y,e.x-player.x);if(angles.some(b=>Math.abs(Math.atan2(Math.sin(a-b),Math.cos(a-b)))<.5))continue;angles.push(a);if(angles.length>=w.count)break;
 }
 for(const angle of angles){
  const dx=Math.cos(angle),dy=Math.sin(angle);moonBeams.push({x:player.x,y:player.y,dx,dy,range:w.range,width:w.width,life:.35,max:.35,evolved:w.count>1});
  let n=0;for(const e of targets){if(hit.has(e))continue;const x=e.x-player.x,y=e.y-player.y,forward=x*dx+y*dy,lateral=Math.abs(x*dy-y*dx);if(forward<0||forward>w.range||lateral>w.width+bodyRadius(e))continue;
   hit.add(e);hitEnemy(e,w.damage,.16);if(++n>=w.targets)break;
  }
 }
}
function updateWildMagic(dt){
 for(const id of Object.keys(wildTimers))wildTimers[id]-=dt;
 if(upgrades.acorn&&wildTimers.acorn<=0){const w=wildStats('acorn'),targets=nearbyEnemies(w.range);if(targets.length){launchAcorns(w,targets);wildTimers.acorn=w.interval}}
 if(upgrades.foxfire&&wildTimers.foxfire<=0){const w=wildStats('foxfire'),e=nearbyEnemies(w.range)[0];if(e){foxfirePatches.push({x:e.x,y:e.y,life:w.life,max:w.life,radius:w.radius,damage:w.damage,pulse:.25});wildTimers.foxfire=w.interval;if(foxfirePatches.length>4)foxfirePatches.shift()}}
 if(upgrades.moonbeam&&wildTimers.moonbeam<=0){const w=wildStats('moonbeam'),targets=nearbyEnemies(w.range);if(targets.length){castMoonbeam(w,targets);wildTimers.moonbeam=w.interval}}
 if(upgrades.bramble){const w=wildStats('bramble');
  if(brambleOrigin){brambleTravel+=dist(player,brambleOrigin);if(brambleTravel>=w.spacing){brambleTravel%=w.spacing;brambleSeeds.push({x:brambleOrigin.x,y:brambleOrigin.y,life:w.life,max:w.life,radius:w.radius,damage:w.damage});if(brambleSeeds.length>18)brambleSeeds.shift()}}
  brambleOrigin={x:player.x,y:player.y};
 }else{brambleOrigin=null;brambleTravel=0}
 for(const shot of acornShots){
  const speed=Math.min(shot.remaining,760*dt);shot.x+=shot.dx*speed;shot.y+=shot.dy*speed;shot.remaining-=speed;
  if(insideObstacle(shot,5)){shot.remaining=0;continue}
  for(const e of [...patrols,...(catcher?[catcher]:[])]){if(shot.pierce<=0||shot.hit.has(e)||dist(shot,e)>bodyRadius(e)+7)continue;shot.hit.add(e);shot.pierce--;hitEnemy(e,shot.damage,.10);burst(shot.x,shot.y,'#e9c88c')}
 }
 acornShots=acornShots.filter(a=>a.remaining>0&&a.pierce>0&&a.x>=0&&a.x<=W&&a.y>=0&&a.y<=H);
 for(const patch of foxfirePatches){patch.life-=dt;patch.pulse-=dt;if(patch.life>0&&patch.pulse<=0){patch.pulse+=.5;for(const e of [...patrols,...(catcher?[catcher]:[])])if(dist(e,patch)<patch.radius)hitEnemy(e,patch.damage,0)}}
 foxfirePatches=foxfirePatches.filter(p=>p.life>0);
 for(const seed of brambleSeeds){seed.life-=dt;if(seed.life<=0)continue;const enemies=[...patrols,...(catcher?[catcher]:[])];if(enemies.some(e=>dist(e,seed)<38)){seed.life=0;for(const e of enemies)if(dist(e,seed)<seed.radius)hitEnemy(e,seed.damage,.22);novaRings.push({x:seed.x,y:seed.y,r:seed.radius,life:.45,max:.45,color:'#b9e796'});burst(seed.x,seed.y,'#abd680')}}
 brambleSeeds=brambleSeeds.filter(s=>s.life>0);
 for(const b of moonBeams)b.life-=dt;moonBeams=moonBeams.filter(b=>b.life>0);
}
function drawWildMagic(){
 for(const p of foxfirePatches){if(!visible(p,p.radius))continue;ctx.save();ctx.globalAlpha=clamp(p.life/.7,0,1);glow(p.x,p.y,p.radius,'#df9a7255');ctx.beginPath();ctx.arc(p.x,p.y,p.radius,0,Math.PI*2);ctx.strokeStyle='#f6bd8788';ctx.lineWidth=1.6;ctx.stroke();for(let i=0;i<6;i++){const a=i*Math.PI/3,rad=p.radius*.54;const x=p.x+Math.cos(a)*rad,y=p.y+Math.sin(a)*rad;ellipse(x,y-5-Math.sin(time*5+i)*2,4.5,8,'#fcd19caa');ellipse(x,y-5,2.3,5,'#ffe4b5')}ctx.restore()}
 for(const seed of brambleSeeds){if(!visible(seed))continue;ctx.save();ctx.globalAlpha=clamp(seed.life/.6,0,1);ellipse(seed.x,seed.y,12,7,'#273f38');for(let i=0;i<5;i++){const a=i*Math.PI*2/5;line(seed.x,seed.y,seed.x+Math.cos(a)*15,seed.y+Math.sin(a)*11,'#c4e59b',2)}ellipse(seed.x,seed.y,4,4,'#e3d998');ctx.restore()}
 for(const a of acornShots){if(!visible(a))continue;ctx.save();ctx.translate(a.x,a.y);ctx.rotate(Math.atan2(a.dy,a.dx));glow(0,0,17,a.gold?'#ffe6aa70':'#b9d6a055');line(-19,0,-5,0,a.gold?'#ffe1a5':'#b3d59e',3);ellipse(0,0,8,5,a.gold?'#ffdc81':'#d9ad72');ellipse(-4,0,4,5,'#67825b');ctx.restore()}
 for(const b of moonBeams){ctx.save();ctx.globalAlpha=clamp(b.life/b.max,0,1);ctx.lineCap='round';line(b.x,b.y,b.x+b.dx*b.range,b.y+b.dy*b.range,b.evolved?'#d0aaff55':'#b9dcff55',b.width*2);line(b.x,b.y,b.x+b.dx*b.range,b.y+b.dy*b.range,'#e6eeffbb',b.width*.7);line(b.x,b.y,b.x+b.dx*b.range,b.y+b.dy*b.range,'#fff5e5',2.4);ctx.restore()}
}
function updateMagic(dt){
 abilityTimer-=dt;regenTimer-=dt;orbitAngle+=dt*(evolutions.has('shatter')?4.4:2.8);
 if(upgrades.spark&&abilityTimer<=0){
  const evolved=evolutions.has('thunder'),targets=nearbyEnemies(sparkRange());
  if(targets.length){abilityTimer=sparkInterval();let from={x:player.x,y:player.y};
   for(const e of targets.slice(0,sparkTargets())){bolts.push({a:{...from},b:{x:e.x,y:e.y},life:.23,color:evolved?'#ffdd7d':'#97e3ed'});hitEnemy(e,sparkDamage(),evolved?.8:.35);if(evolved)from=e}
  }
 }
 if(upgrades.orbit){
  const number=orbitCount(),evolved=evolutions.has('shatter');
  for(const e of nearbyEnemies(orbitRadius(1)+35)){
   const last=orbitHits.get(e)??-100;if(time-last<(evolved?.35:.45))continue;
   for(let i=0;i<number;i++){const a=orbitAngle+i*Math.PI*2/number,rad=orbitRadius(i),p={x:player.x+Math.cos(a)*rad,y:player.y+Math.sin(a)*rad};if(dist(p,e)<29){orbitHits.set(e,time);hitEnemy(e,orbitDamage(),.3);break}}
  }
 }
 if(upgrades.regen&&regenTimer<=0){regenTimer=Math.max(3.4,6.5-upgrades.regen*.55);health=clamp(health+(4+upgrades.regen*2.5)*recoveryScale(),0,100);if(evolutions.has('firelight')){health=clamp(health+8*recoveryScale(),0,100);shield=Math.max(shield,1.8*Math.max(.42,recoveryScale()));novaRings.push({x:player.x,y:player.y,r:112,life:.7,max:.7,color:'#ffbb83'})}}
 for(const b of bolts)b.life-=dt;bolts=bolts.filter(b=>b.life>0);
 for(const n of novaRings)n.life-=dt;novaRings=novaRings.filter(n=>n.life>0);
 for(const [e,t] of orbitHits)if(time-t>1.2)orbitHits.delete(e);
 updateWildMagic(dt);
}
function drawMagic(){
 drawWildMagic();
 if(upgrades.orbit){const number=orbitCount();for(let i=0;i<number;i++){const a=orbitAngle+i*Math.PI*2/number,rad=orbitRadius(i),x=player.x+Math.cos(a)*rad,y=player.y+Math.sin(a)*rad;ctx.save();ctx.translate(x,y);ctx.rotate(a);ellipse(0,0,10,7,evolutions.has('shatter')?'#bfe8ff':'#c7d48d');ellipse(0,0,6,4,'#435454');line(-7,0,7,0,'#f8edc4',2);ctx.restore()}}
 for(const b of bolts){ctx.save();ctx.globalAlpha=clamp(b.life/.23,0,1);ctx.strokeStyle=b.color;ctx.lineWidth=evolutions.has('thunder')?4:2;ctx.beginPath();ctx.moveTo(b.a.x,b.a.y);for(let i=1;i<5;i++){const t=i/5;ctx.lineTo(b.a.x+(b.b.x-b.a.x)*t+Math.sin(i*7+time*50)*10,b.a.y+(b.b.y-b.a.y)*t+Math.cos(i*5+time*50)*10)}ctx.lineTo(b.b.x,b.b.y);ctx.stroke();ctx.restore()}
 for(const n of novaRings){ctx.save();ctx.globalAlpha=n.life/n.max;ctx.lineWidth=5;ctx.strokeStyle=n.color;ctx.beginPath();ctx.arc(n.x,n.y,Math.max(5,n.r*(1-n.life/n.max)),0,Math.PI*2);ctx.stroke();ctx.restore()}
}
function drawCoins(){for(const c of coinDrops){if(!visible(c))continue;const y=c.y+Math.sin(time*5+c.x)*3;ellipse(c.x,y+5,9,3,'#111a2070');ellipse(c.x,y,9,9,'#d69537');ellipse(c.x,y,7,7,'#ffdc76');ellipse(c.x,y,3,4,'#e8ab42');line(c.x-3,y-4,c.x+3,y-4,'#fff2bd',1.5)}}
function updateTerritory(dt){
 discoverZone();
 patrols=patrols.filter(e=>dist(e,player)<1500);
 for(let i=coinDrops.length-1;i>=0;i--){const c=coinDrops[i],d=dist(c,player);if(d<90&&d>1){const n=Math.min(d,180*dt);c.x+=(player.x-c.x)/d*n;c.y+=(player.y-c.y)/d*n}if(d<30){coinDrops.splice(i,1);earnCoins(c.value);tone(1047,.12,.045);burst(c.x,c.y,'#ffe08a')}}
 if(flashTimer>0){flashTimer-=dt;if(flashTimer<=0)clearAnnouncement()}
 updateMagic(dt);
}
let miniStamp='';
function drawMinimap(){const m=$('minimap'),c=m.getContext('2d'),mw=m.width,mh=m.height;const stamp=Math.floor(player.x/20)+'|'+Math.floor(player.y/20)+'|'+Math.floor(time)+'|'+visited.size;if(stamp===miniStamp)return;miniStamp=stamp;c.fillStyle='#192d35';c.fillRect(0,0,mw,mh);
 for(const z of zones){c.beginPath();c.arc(z.cx/W*mw,z.cy/H*mh,13,0,Math.PI*2);c.fillStyle=visited.has(z.id)?z.palette[0]:'#23383b';c.fill()}
 c.lineCap='round';c.lineJoin='round';for(const t of trails){c.beginPath();c.moveTo(t.points[0][0]/W*mw,t.points[0][1]/H*mh);for(const p of t.points.slice(1))c.lineTo(p[0]/W*mw,p[1]/H*mh);c.strokeStyle='#718c7b';c.lineWidth=t.width>100?2.1:1.1;c.stroke()}
 for(const o of obstacles){c.fillStyle=o.type==='pond'?'#78a9bd':'#36584c';c.beginPath();c.arc(o.x/W*mw,o.y/H*mh,Math.max(.65,o.r/W*mw),0,Math.PI*2);c.fill()}
 const z=zones[currentZone]||zones[0];c.strokeStyle='#f2cb80';c.beginPath();c.arc(z.cx/W*mw,z.cy/H*mh,13,0,Math.PI*2);c.stroke();
 c.strokeStyle='#b4c9cb55';c.strokeRect(camera.x/W*mw,camera.y/H*mh,VW/W*mw,VH/H*mh);c.fillStyle='#ffe4a2';c.beginPath();c.arc(player.x/W*mw,player.y/H*mh,3,0,Math.PI*2);c.fill();
 for(const g of glades){c.fillStyle=g.claimed?'#657669':gladeStyle[g.kind].color;c.beginPath();const gx=g.x/W*mw,gy=g.y/H*mh;c.moveTo(gx,gy-3);c.lineTo(gx+3,gy);c.lineTo(gx,gy+3);c.lineTo(gx-3,gy);c.closePath();c.fill()}
 for(const v of vacuumDrops){c.fillStyle='#9cffdf';c.beginPath();c.arc(v.x/W*mw,v.y/H*mh,3,0,Math.PI*2);c.fill()}
 if(catcher){c.fillStyle='#f18d71';c.beginPath();c.arc(catcher.x/W*mw,catcher.y/H*mh,2.8,0,Math.PI*2);c.fill()}}
function tick(dt){if(state==="upgrade")return;backTime+=dt;for(const r of rain){r.y+=r.speed*dt;r.x-=r.speed*dt*.18;if(r.y>VH+20||r.x<0){r.y=-20;r.x=rand(0,VW+30)}}if(state!=='playing')return;time+=dt;stormFlash=Math.max(0,stormFlash-dt);tornadoTimer=Math.max(0,tornadoTimer-dt);damageFlash=Math.max(0,damageFlash-dt);hitReact=Math.max(0,hitReact-dt);if(hitCue>0){hitCue=Math.max(0,hitCue-dt);if(hitCue===0)clearHitCue()}if(damagePop){damagePop.life-=dt;if(damagePop.life<=0)damagePop=null}clawCooldown=Math.max(0,clawCooldown-dt);clawFlash=Math.max(0,clawFlash-dt);if(defeatedSprite){defeatedSprite.life-=dt;if(defeatedSprite.life<=0)defeatedSprite=null}boostCooldown=Math.max(0,boostCooldown-dt);boosting=Math.max(0,boosting-dt);let dx=0,dy=0;if(keys.has('a')||keys.has('arrowleft'))dx--;if(keys.has('d')||keys.has('arrowright'))dx++;if(keys.has('w')||keys.has('arrowup'))dy--;if(keys.has('s')||keys.has('arrowdown'))dy++;if(dx||dy)target=null;if(target){const a=target.x-player.x,b=target.y-player.y,m=Math.hypot(a,b);if(m>7){dx=a/m;dy=b/m}else target=null}if(boosting>0){dx=boostX;dy=boostY;puffTimer-=dt;if(puffTimer<=0){makePuff();puffTimer=.035}}if(dx||dy){const len=Math.hypot(dx,dy),speed=boosting>0?BOOST_SPEED:Math.min(340,222*(1+Math.min(.72,upgrades.speed*.08))+(turbo>0?45:0));lastMoveX=dx/len;lastMoveY=dy/len;
 const moved=moveBody(player,lastMoveX*speed*dt,lastMoveY*speed*dt);if(dx)player.face=dx>0?1:-1;player.walk=moved>.01?player.walk+dt*12:0;
 // Direct contact when pressing into a hunter also counts, irrespective of their movement.
 if(!boosting&&!shield&&moved<speed*dt*.4){for(const e of nearbyEnemies(55)){if(e.stun<=0&&dist(e,player)<=bodyRadius(e)+bodyRadius(player)+3){contactHit(e,e===catcher);break}}}
 }else player.walk=0;
 if(health<=0){finish();return}
 updateTerritory(dt);updatePowerAndCatcher(dt);if(health<=0){finish();return}updateSpiritGlades(dt);updatePatrols(dt);if(health<=0){finish();return}
 for(const d of drops){d.age+=dt;if(d.age>=d.delay&&!d.hit){d.hit=true;if(shield<=0&&boosting<=0&&time-lastHit>.55&&dist(player,d)<d.radius){takeDamage(Math.max(1,Math.round(d.damage*damageMitigation())), 'net');msg('Net hit! Keep moving.')}}}drops=drops.filter(d=>d.age<d.delay+.46);
 if(health<=0){finish();return}
 if(wave>=9)scrapHealBudget=Math.min(8,scrapHealBudget+dt*5*recoveryScale());
 updateVacuum(dt);
 if(upgrades.magnet||evolutions.has('tornado')){
  const range=evolutions.has('tornado')?Math.max(185,magnetRange()+55):magnetRange()+35;
  for(const b of bugs){if(b.vacuum)continue;const d=dist(player,b);if(d<range&&d>1){const amount=Math.min(d,(120+upgrades.magnet*16)*dt),nx=b.x+(player.x-b.x)/d*amount,ny=b.y+(player.y-b.y)/d*amount;if(!insideObstacle({x:nx,y:ny},4)){b.x=nx;b.y=ny}}}
 }
 if(evolutions.has('tornado')&&tornadoTimer<=0){tornadoTimer=2.6;for(const e of nearbyEnemies(145))hitEnemy(e,42+upgrades.magnet*12,.8);novaRings.push({x:player.x,y:player.y,r:145,life:.45,max:.45,color:'#c6dfb2'});burst(player.x,player.y,'#c6dfb2')}
 let vacuumCollected=0,bestChanged=false;
 for(let i=bugs.length-1;i>=0;i--){
  const b=bugs[i];
  if(!b.vacuum&&time-(b.born||0)<=.18)continue;
  if(dist(player,b)>=magnetRange())continue;
  bugs.splice(i,1);count++;
  const lucky=evolutions.has('feast')||Math.random()<upgrades.luck*.12;gainXP(lucky?2:1);restoreScrapHealth(lucky);
  if(b.vacuum){vacuumCollected++;}else{burst(b.x,b.y,'#ffdc85');tone([523,659,784,880][count%4],.22,.10)}
  if(count>best){best=count;bestChanged=true}
  if(count>=nextBossAt&&!catcher)spawnCatcher();else if(!b.vacuum)msg(count%12===0?count+' snacks! Keep going!':'Hunter trash collected!');
 }
 if(bestChanged){try{localStorage.setItem('lantern-rain-snack-best',best)}catch{}}
 if(vacuumCollected){vacuumTotal+=vacuumCollected;msg('Vacuumed '+vacuumTotal+' scraps!');if(vacuumChime<=0){vacuumChime=.2;burst(player.x,player.y,'#9df8d9');tone(880,.12,.06)}}
 for(const p of particles){p.x+=p.vx*dt;p.y+=p.vy*dt;p.life-=dt}particles=particles.filter(p=>p.life>0);
 for(const p of puffs){p.x+=p.vx*dt;p.y+=p.vy*dt;p.life-=dt}puffs=puffs.filter(p=>p.life>0);hintTimer-=dt;if(hintTimer<=0&&hintTimer+dt>0)$('hint').classList.remove('show');if(health<=0&&state==='playing')finish();else if(xp>=xpGoal&&state==='playing')showUpgrade();hudTimer+=dt;if(hudTimer>=.1){hudTimer=0;updateHUD();updateBoostUI();updateAttackUI()}}
let lastDraw=0;
function frame(now){let elapsed=prev?Math.min(.1,(now-prev)/1000):0;prev=now;
    if(document.hidden){requestAnimationFrame(frame);return}
    if(state==='playing'){while(elapsed>0&&state==='playing'){const dt=Math.min(elapsed,1/60);tick(dt);elapsed-=dt}draw();lastDraw=now}
    else if(state!=='upgrade'&&now-lastDraw>=1000/24){tick(Math.min(.1,(now-lastDraw)/1000));draw();lastDraw=now}
    requestAnimationFrame(frame)
}
document.addEventListener('visibilitychange',()=>{prev=0;lastDraw=0;keys.clear();if(document.hidden&&state==='playing')togglePause()});
function togglePause(){if(state==='playing'){state='paused';showHome('play');$('runSummary').hidden=true;updateBoostUI();updateAttackUI();overlay('Rest a<br><em>little</em>','Take your time. The catcher can wait.','Keep exploring','Press Escape to resume.');$('pause').innerHTML='▶ <span>Resume</span>'}else if(state==='paused'){state='playing';updateBoostUI();updateAttackUI();$('overlay').classList.add('hidden');$('pause').innerHTML='Ⅱ <span>Pause</span>';canvas.focus();startAudio()}}
$('start').addEventListener('click',()=>state==='paused'?togglePause():startGame());$('pause').addEventListener('click',togglePause);$('reset').addEventListener('click',startGame);
window.addEventListener('keydown',e=>{
if(state==='upgrade'){handleUpgradeKey(e);return}
if(['arrowup','arrowdown','arrowleft','arrowright','w','a','s','d'].includes(e.key.toLowerCase())&&state==='playing'&& !['INPUT','BUTTON'].includes(document.activeElement?.tagName)){e.preventDefault();keys.add(e.key.toLowerCase())}if(e.code==='Space'&&state==='playing'&&!e.repeat&&!['INPUT','BUTTON'].includes(document.activeElement?.tagName)){e.preventDefault();activateBoost()}if(e.key.toLowerCase()==='e'&&state==='playing'&&!e.repeat&&!['INPUT','BUTTON'].includes(document.activeElement?.tagName)){e.preventDefault();claw()}if(e.key==='Escape')togglePause()},true);window.addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()));window.addEventListener('blur',()=>keys.clear());
// Mouse: left click claws toward the cursor, right click/drag moves. Touch and pen still tap to move.
const worldPoint=e=>{const r=canvas.getBoundingClientRect();return{x:camera.x+(e.clientX-r.left)*VW/r.width,y:camera.y+(e.clientY-r.top)*VH/r.height}};
canvas.addEventListener('contextmenu',e=>e.preventDefault());
canvas.addEventListener('pointerdown',e=>{if(state!=='playing')return;canvas.focus();const p=worldPoint(e);if(e.pointerType==='mouse'&&e.button===0){claw(false,Math.atan2(p.y-player.y,p.x-player.x));return}target=p;canvas.setPointerCapture(e.pointerId)});
canvas.addEventListener('pointermove',e=>{if(state==='playing'&&(e.pointerType==='mouse'?e.buttons&2:e.buttons))target=worldPoint(e)});
/* Gentle original celesta-style loop, rain texture, and accessible master volume. */
let hoverMuted=false,ac=null,master=null,volume=.45,lastVolume=.45,musicInterval=null;
const slider=$('volumeSlider');try{const saved=localStorage.getItem('lantern-rain-volume');if(saved!==null)volume=clamp(Number(saved),0,1)}catch{}slider.value=Math.round(volume*100);lastVolume=volume||.45;
function setVolume(v){volume=clamp(v,0,1);slider.value=Math.round(volume*100);$('menuVolume').value=slider.value;$('volumeNumber').textContent=Math.round(volume*100)+'%';$('toggleSound').setAttribute('aria-label',volume?'Mute audio':'Unmute audio');$('toggleSound').setAttribute('aria-pressed',String(volume===0));$('soundWave').setAttribute('d',volume?'M15 9a4 4 0 0 1 0 6m3-9a8 8 0 0 1 0 12':'M16 9l5 6m0-6l-5 6');if(master&&ac)master.gain.setTargetAtTime(hoverMuted?0:volume*.75,ac.currentTime,.04);try{localStorage.setItem('lantern-rain-volume',String(volume))}catch{}}
slider.addEventListener('input',()=>{startAudio();setVolume(Number(slider.value)/100);if(volume>0)lastVolume=volume});$('toggleSound').addEventListener('click',()=>{startAudio();if(volume){lastVolume=volume;setVolume(0)}else setVolume(lastVolume||.45)});setVolume(volume);
$('toggleSound').addEventListener('pointerenter',e=>{if(e.pointerType==='mouse'){hoverMuted=true;setVolume(volume)}});$('toggleSound').addEventListener('pointerleave',()=>{hoverMuted=false;setVolume(volume)});
function tone(freq,duration=.5,amp=.05,when=null,shape='sine'){if(!ac||!master)return;const t=when??ac.currentTime;const o=ac.createOscillator(),g=ac.createGain();o.type=shape;o.frequency.value=freq;g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(amp,t+.018);g.gain.exponentialRampToValueAtTime(.0001,t+duration);o.connect(g).connect(master);o.start(t);o.stop(t+duration+.015)}
// Original exploration and chase music; Quiet Drive was arranged and mixed in Cadence.
const ambientTracks=[{src:'quiet-drive.mp3?v=1',gain:.74},{src:'moonlit-forest.mp3?v=1',gain:.82}];
let ambientIndex=0,ambientFallback=false;
let musicBus=null,bossBus=null,rainBus=null,musicElement=null,bossMusicElement=null,tension=0,loadingMusic=false,dangerMusic=false,lastBossTrack=-1;
function updateMusicMix(){if(!ac||!musicBus||!bossBus||!musicElement||!bossMusicElement)return;
if(state==='upgrade')return;
const d=catcher&&state==='playing'?dist(catcher,player):Infinity;
const active=!!catcher&&state==='playing'&&(dangerMusic?d<315:d<240);
if(active&&!dangerMusic&&lastBossTrack!==bossKills){lastBossTrack=bossKills;try{bossMusicElement.currentTime=0}catch{}}
dangerMusic=active;musicBus.gain.setTargetAtTime(active?0:ambientTracks[ambientIndex].gain,ac.currentTime,.16);bossBus.gain.setTargetAtTime(active?.88:0,ac.currentTime,.16)}
function loadMusic(){if(loadingMusic)return;loadingMusic=true;
musicElement=new Audio(ambientTracks[ambientIndex].src);bossMusicElement=new Audio('mischief-chase.mp3?v=1');
function selectAmbient(next){ambientIndex=next;musicElement.src=ambientTracks[next].src;musicElement.load();musicElement.play().catch(e=>console.warn('Exploration music playback unavailable:',e.message));updateMusicMix()}
musicElement.addEventListener('ended',()=>{if(!ambientFallback)selectAmbient((ambientIndex+1)%ambientTracks.length)});
musicElement.addEventListener('error',()=>{if(ambientIndex===0&&!ambientFallback){ambientFallback=true;musicElement.loop=true;selectAmbient(1)}});
for(const [el,bus] of [[musicElement,musicBus],[bossMusicElement,bossBus]]){el.loop=el===bossMusicElement;el.preload='auto';el.preservesPitch=true;el.webkitPreservesPitch=true;ac.createMediaElementSource(el).connect(bus);el.play().catch(e=>console.warn('Music playback needs a gesture:',e.message))}
musicInterval=setInterval(updateMusicMix,100);updateMusicMix()}
function startAudio(){try{if(ac){if(ac.state==='suspended')ac.resume();for(const el of [musicElement,bossMusicElement])if(el&&el.paused)el.play().catch(()=>{});return}
ac=new(window.AudioContext||window.webkitAudioContext)();master=ac.createGain();master.gain.value=hoverMuted?0:volume*.75;master.connect(ac.destination);
musicBus=ac.createGain();musicBus.gain.value=ambientTracks[ambientIndex].gain;musicBus.connect(master);bossBus=ac.createGain();bossBus.gain.value=0;bossBus.connect(master);
rainBus=ac.createGain();rainBus.gain.value=.034;rainBus.connect(master);
const buffer=ac.createBuffer(2,ac.sampleRate*4,ac.sampleRate);
for(let ch=0;ch<2;ch++){const data=buffer.getChannelData(ch);let last=0;for(let i=0;i<data.length;i++){const white=Math.random()*2-1;last=.74*last+.26*white;data[i]=.30*white+.70*last}for(let j=0;j<data.length*.0004;j++){let off=Math.floor(Math.random()*data.length),a=Math.random()*.4;for(let k=0;k<300;k++)data[(off+k)%data.length]+=a*(Math.random()*2-1)*Math.exp(-k/66)}}
const rainSource=ac.createBufferSource(),hp=ac.createBiquadFilter(),lp=ac.createBiquadFilter();rainSource.buffer=buffer;rainSource.loop=true;hp.type='highpass';hp.frequency.value=410;lp.type='lowpass';lp.frequency.value=6800;rainSource.connect(hp).connect(lp).connect(rainBus);rainSource.start();loadMusic()}catch(e){console.warn('Audio unavailable:',e.message)}}
/* Menu, persistent cosmetic wardrobe and browser-local leaderboard. */
const homeSections={play:'homePlay',shop:'homeShop',leaderboard:'homeLeaderboard',settings:'homeSettings'};
let homeTab='play',shopSlot='animal',shopItem=profile.wardrobeEquipped.animal;
function previewSelection(){return homeTab==='shop'?{...profile.wardrobeEquipped,[shopSlot]:shopItem}:profile.wardrobeEquipped}
function paintAvatar(c,selection,scale=2.1){
 const old=ctx;ctx=c.getContext('2d');ctx.clearRect(0,0,c.width,c.height);ctx.save();
 ctx.translate(c.width*.55,c.height*.73);ctx.scale(scale,scale);drawRaccoon(0,0,1,0,true,wardrobeLook(selection));ctx.restore();ctx=old;
}
function renderAvatar(){
 const look=wardrobeLook(previewSelection());
 paintAvatar($('avatarPreview'),previewSelection());
 $('outfitName').textContent=look.animal.name+' · '+look.coat.name+(homeTab==='shop'&&shopItem!==profile.wardrobeEquipped[shopSlot]?' (preview)':'');
}
function shopActionState(){
 const o=findItem(shopSlot,shopItem),owned=profile.wardrobeOwned.includes(wardrobeKey(shopSlot,o.id)),equipped=profile.wardrobeEquipped[shopSlot]===o.id;
 const action=$('shopEquip');
 $('shopSelection').textContent=o.name;
 action.textContent=equipped?'Equipped':owned?'Equip':profile.coins<o.price?'Need '+(o.price-profile.coins)+' more ◈':'Buy & equip · '+o.price+' ◈';
 action.disabled=equipped||(!owned&&profile.coins<o.price);
}
function selectShopItem(id){
 shopItem=id;
 for(const b of $('shopGrid').children){const selected=b.dataset.item===id;b.classList.toggle('selected',selected);b.setAttribute('aria-pressed',String(selected))}
 $('shopNotice').textContent='';shopActionState();renderAvatar();
}
function renderShop(){
 updateWallet();
 for(const b of document.querySelectorAll('[data-wardrobe]'))b.setAttribute('aria-pressed',String(b.dataset.wardrobe===shopSlot));
 const grid=$('shopGrid');grid.replaceChildren();
 for(const o of wardrobe[shopSlot]){
  const owned=profile.wardrobeOwned.includes(wardrobeKey(shopSlot,o.id)),equipped=profile.wardrobeEquipped[shopSlot]===o.id,selected=shopItem===o.id;
  const b=document.createElement('button');b.type='button';b.className='shop-item'+(owned?' owned':'')+(selected?' selected':'');b.dataset.item=o.id;b.setAttribute('aria-pressed',String(selected));
  const thumb=document.createElement('canvas');thumb.width=110;thumb.height=100;thumb.className='wardrobe-thumb';thumb.setAttribute('aria-hidden','true');paintAvatar(thumb,{...profile.wardrobeEquipped,[shopSlot]:o.id},1.12);
  const name=document.createElement('b');name.textContent=o.name;const price=document.createElement('small');price.textContent=equipped?'Equipped':owned?'Owned':o.price+' ◈';
  b.append(thumb,name,price);b.addEventListener('click',()=>selectShopItem(o.id));grid.append(b);
 }
 shopActionState();
}
for(const b of document.querySelectorAll('[data-wardrobe]'))b.addEventListener('click',()=>{shopSlot=b.dataset.wardrobe;shopItem=profile.wardrobeEquipped[shopSlot];$('shopNotice').textContent='';renderShop();renderAvatar()});
$('shopEquip').addEventListener('click',()=>{
 const o=findItem(shopSlot,shopItem),key=wardrobeKey(shopSlot,o.id);
 if(profile.wardrobeEquipped[shopSlot]===o.id)return;
 if(!profile.wardrobeOwned.includes(key)){if(profile.coins<o.price)return;profile.coins-=o.price;profile.wardrobeOwned.push(key)}
 profile.wardrobeEquipped[shopSlot]=o.id;
 // Keep existing outfit records for compatibility with earlier game versions.
 if(shopSlot==='coat'&&outfits.some(item=>item.id===o.id)){if(!profile.owned.includes(o.id))profile.owned.push(o.id);profile.equipped=o.id}
 saveProfile();$('shopNotice').textContent='Equipped '+o.name+'!';renderShop();renderAvatar();draw();
});
function renderLeaderboard(){
 const rows=$('leaderRows');rows.replaceChildren();
 if(!records.length){const p=document.createElement('p');p.textContent='No completed runs yet. Your first night awaits!';rows.append(p);return}
 for(const [i,r] of records.entries()){
  const row=document.createElement('div');row.className='leader-row';const rank=document.createElement('span');rank.className='rank';rank.textContent='#'+(i+1);const details=document.createElement('div');const name=document.createElement('b');name.textContent=r.name;const sub=document.createElement('small');sub.textContent='Lv '+r.level+' · Wave '+r.wave+' · '+r.bosses+' bosses · '+r.districts+'/9 districts';details.append(name,sub);const score=document.createElement('strong');score.textContent=Number(r.score).toLocaleString();row.append(rank,details,score);rows.append(row)
 }
}
function recordRun(){
 if(runRecorded||time<1)return;runRecorded=true;
 const score=Math.floor(time*10)+count*25+bossKills*500+visited.size*100;
 records.push({name:profile.name||'Night scavenger',score,level,wave,bosses:bossKills,districts:visited.size,time:Math.floor(time),snacks:count});records.sort((a,b)=>b.score-a.score);records=records.slice(0,10);writeStorage('lantern-rain-records-v1',records);
 $('runSummary').textContent='Score '+score.toLocaleString()+' · '+runCoins+' coins earned · '+visited.size+'/9 districts discovered';$('runSummary').hidden=false;renderLeaderboard()
}
function showHome(tab){
 if(!homeSections[tab])return;homeTab=tab;$('startPanel').classList.toggle('wardrobe-open',tab==='shop');if(tab==='shop'){shopItem=profile.wardrobeEquipped[shopSlot];$('shopNotice').textContent=''}
 for(const [id,section] of Object.entries(homeSections))$(section).hidden=id!==tab;
 for(const b of document.querySelectorAll('[data-home]'))b.setAttribute('aria-pressed',String(b.dataset.home===tab));
 if(tab==='shop')renderShop();if(tab==='leaderboard')renderLeaderboard();renderAvatar();updateWallet()
}
for(const b of document.querySelectorAll('[data-home]'))b.addEventListener('click',()=>showHome(b.dataset.home));
$('homeBtn').addEventListener('click',()=>{
 if(state==='upgrade')return;clearHitCue();if(state==='playing'||state==='paused'){recordRun();state='ready';keys.clear();target=null;updateBoostUI();updateAttackUI();$('pause').disabled=true;$('reset').disabled=true}
 showHome('play');overlay('Lantern<br><em>Rain</em>','A tiny raccoon. A sprawling night park. Hunters closing in.','Start exploring','WASD / arrows · Space boost · E claws · Enter confirms upgrades');
});
$('playerName').value=profile.name||'';
$('playerName').addEventListener('input',()=>{profile.name=$('playerName').value.trim().slice(0,18);saveProfile()});
$('menuVolume').addEventListener('input',()=>{startAudio();setVolume(Number($('menuVolume').value)/100);if(volume>0)lastVolume=volume});
$('reducedMotion').checked=!!profile.reducedMotion;
function applyMotion(){document.querySelector('.game').classList.toggle('reduced-motion',!!profile.reducedMotion)}
$('reducedMotion').addEventListener('change',()=>{profile.reducedMotion=$('reducedMotion').checked;saveProfile();applyMotion()});
initialize();applyMotion();setVolume(volume);showHome('play');updateBoostUI();updateAttackUI();requestAnimationFrame(frame);
