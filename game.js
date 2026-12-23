'use strict';
const canvas=document.getElementById('world'), VW=1440,VH=810,COLS=3,ROWS=3,ZW=1200,ZH=850,W=COLS*ZW,H=ROWS*ZH;
const screenCtx=canvas.getContext('2d',{alpha:false,desynchronized:true});let ctx=screenCtx;
const $=id=>document.getElementById(id), rand=(a,b)=>a+Math.random()*(b-a), clamp=(v,a,b)=>Math.max(a,Math.min(b,v)), dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
let state='ready', count=0, warmth=100, time=0, prev=0, best=0, target=null, keys=new Set(), drops=[], bugs=[], particles=[], lastHit=-10, spawnTimer=0, backTime=0, hintTimer=0, hudTimer=0, boostCooldown=0, boosting=0, boostX=1, boostY=0, lastMoveX=1, lastMoveY=0, puffTimer=0, puffs=[], catcher=null, power=null, shield=0, turbo=0, powerTimer=0, caughtCooldown=0, bossKills=0, nextBossAt=12, clawCooldown=0, clawFlash=0, boostSerial=0, defeatedSprite=null, clawAngle=null;
let patrols=[],level=1,xp=0,xpGoal=6,patrolTimer=6,autoTimer=0,autoFlash=0,nextBossTime=35,upgrades={claws:0,stink:0,speed:0,coat:0,magnet:0,spark:0,orbit:0,regen:0,luck:0},levelChoices=[],selectedUpgrade=0,evolutions=new Set(),stormFlash=0,tornadoTimer=0,wave=1,lastWave=0,damageFlash=0,damagePop=null,hitReact=0,hitCue=0,hitType="hunter";
try{best=Number(localStorage.getItem('lantern-rain-snack-best')||0)}catch{} $('best').textContent=best;
const player={x:600,y:425,face:1,walk:0}, camera={x:0,y:0};
const worldNames=['Lantern Row','Mosswood Park','Old Brick Market','Willow Crossing','Moonlight Square','Railway Gardens','Puddlewick','Firefly Lane','Midnight Heights'];
const palettes=[['#344b45','#2c3f47','#526d60'],['#284d40','#2c4145','#648468'],['#4c403d','#3b4148','#846f5a'],['#37545b','#344850','#6a8d8b'],['#504744','#39434d','#977d70'],['#35464a','#3e4550','#607c86'],['#3e505b','#344754','#7596aa'],['#4a4d39','#39494a','#898c50'],['#3e394e','#323d50','#897ba4']];
const zones=worldNames.map((name,i)=>({id:i,name,x:i%COLS*ZW,y:Math.floor(i/COLS)*ZH,palette:palettes[i]}));
const shelters=[],puddles=[],visited=new Set();let currentZone=-1;
for(const z of zones){
 for(const [dx,dy] of [[215,220],[915,250],[260,675],[930,680]])shelters.push({x:z.x+dx,y:z.y+dy,phase:(z.id*11+dx)%31,offUntil:0,heat:0,zone:z.id});
 for(const [dx,dy,rx,ry] of [[350,350,44,16],[790,495,51,18],[1050,550,38,15]])puddles.push({x:z.x+dx,y:z.y+dy,rx,ry});
}
const rain=Array.from({length:135},()=>({x:rand(0,VW),y:rand(0,VH),speed:rand(185,390),len:rand(9,22),a:rand(.05,.20)}));
let seed=456; const seeded=()=>{seed=(seed*16807)%2147483647;return seed/2147483647};
const visible=(o,pad=100)=>o.x>=camera.x-pad&&o.x<=camera.x+VW+pad&&o.y>=camera.y-pad&&o.y<=camera.y+VH+pad;
function setCamera(){camera.x=clamp(player.x-VW/2,0,W-VW);camera.y=clamp(player.y-VH/2,0,H-VH)}
function zoneAt(o){return clamp(Math.floor(o.y/ZH),0,ROWS-1)*COLS+clamp(Math.floor(o.x/ZW),0,COLS-1)}
function porchLit(s){return time>=s.offUntil&&(time+s.phase)%55<42}
function litPorch(o){return shelters.find(s=>porchLit(s)&&Math.hypot(o.x-s.x,(o.y-s.y-13)*1.45)<59)}
function spawnNear(radiusMin,radiusMax,avoid=0){for(let i=0;i<30;i++){const a=rand(0,Math.PI*2),d=rand(radiusMin,radiusMax),p={x:clamp(player.x+Math.cos(a)*d,48,W-48),y:clamp(player.y+Math.sin(a)*d,48,H-30)};if(dist(p,player)>=avoid&&!insideHouse(p))return p}return {x:clamp(player.x+80,48,W-48),y:clamp(player.y+70,48,H-30)}}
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
const savedProfile=readStorage('lantern-rain-profile-v1',{}), profile={coins:Math.max(0,Math.floor(Number(savedProfile.coins)||0)),owned:Array.isArray(savedProfile.owned)?savedProfile.owned.filter(id=>outfits.some(o=>o.id===id)):['classic'],equipped:'classic',name:typeof savedProfile.name==='string'?savedProfile.name.slice(0,18):'Night scavenger',reducedMotion:!!savedProfile.reducedMotion};
if(!profile.owned.includes('classic'))profile.owned.unshift('classic');if(profile.owned.includes(savedProfile.equipped))profile.equipped=savedProfile.equipped;
let records=readStorage('lantern-rain-records-v1',[]);if(!Array.isArray(records))records=[];
let coinDrops=[],runCoins=0,runRecorded=false,flashTimer=0,flashKind='',abilityTimer=0,regenTimer=0,luckTimer=0,orbitAngle=0,orbitHits=new Map(),bolts=[],novaRings=[],lastDistrict=-1;
function saveProfile(){writeStorage('lantern-rain-profile-v1',profile)}
function earnCoins(n){n=Math.max(0,Math.floor(n));profile.coins+=n;runCoins+=n;saveProfile();updateWallet()}
function updateWallet(){$('coinCount').textContent=profile.coins;$('shopWallet').textContent=profile.coins+' ◈'}
function announce(icon,name,description,kind='ABILITY UPGRADED'){
 $('flashIcon').textContent=icon;$('flashName').textContent=name;$('flashDesc').textContent=description;$('flashType').textContent=kind;$('upgradeFlash').hidden=false;flashTimer=kind==='SECRET EVOLUTION'?3.5:2.2;flashKind=kind; if(kind==='SECRET EVOLUTION'){tone(659,.3,.08);tone(988,.5,.065,ac?ac.currentTime+.14:null)}
}
function discoverZone(){const id=zoneAt(player);if(id===lastDistrict)return;lastDistrict=id;currentZone=id;$('districtName').textContent=zones[id].name;if(!visited.has(id)){visited.add(id);$('districtCount').textContent=visited.size+' / '+zones.length+' explored';if(visited.size>1){gainXP(3);warmth=clamp(warmth+8,0,100);announce('✧',zones[id].name,'New territory · +3 XP and +8 warmth','DISTRICT DISCOVERED');for(let i=0;i<3;i++)bugs.push(makeBug())}}}
function ellipse(x,y,rx,ry,color){ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,Math.PI*2);ctx.fillStyle=color;ctx.fill()}
function path(points,fill,stroke,width=1){ctx.beginPath();ctx.moveTo(...points[0]);for(let i=1;i<points.length;i++)ctx.lineTo(...points[i]);ctx.closePath();if(fill){ctx.fillStyle=fill;ctx.fill()}if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=width;ctx.stroke()}}
function line(x,y,x2,y2,color,w=1){ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x2,y2);ctx.strokeStyle=color;ctx.lineWidth=w;ctx.stroke()}
function glow(x,y,r,col,alpha=1){const g=ctx.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,col);g.addColorStop(1,'transparent');ctx.save();ctx.globalAlpha=alpha;ctx.fillStyle=g;ctx.fillRect(x-r,y-r,2*r,2*r);ctx.restore()}
function tree(t){ctx.save();ctx.translate(t.x,t.y);ctx.scale(t.s,t.s);line(0,0,0,-76,'#203537',5);for(let j=0;j<4;j++){const h=27-j*3,x=0,y=-25-j*15; path([[x-23+j*3,y+14],[x,y-h],[x+23-j*3,y+14]],j%2?'#213d3d':'#294747');}ctx.restore()}
function trashBin(x,y){ellipse(x,y+8,12,4,'#14252b88');ctx.fillStyle='#3b5856';ctx.fillRect(x-9,y-14,18,22);ctx.fillStyle='#6b897e';ctx.fillRect(x-11,y-17,22,5);line(x-5,y-11,x-5,y+5,'#526e65',2);line(x+5,y-11,x+5,y+5,'#526e65',2);ellipse(x-7,y+8,3,3,'#1a2b31');ellipse(x+7,y+8,3,3,'#1a2b31')}
function shelter(s,i=0){let x=s.x,y=s.y;const lit=porchLit(s),wall=['#6c7b77','#74636d','#59776b'][i%3];if(lit){glow(x,y-8,95,'#d6a65545');ellipse(x,y+17,62,28,'#d8ad5d29')}ctx.fillStyle=wall;ctx.fillRect(x-60,y-82,120,77);path([[x-72,y-80],[x,y-122],[x+72,y-80]],'#3c4d58','#253542',3);line(x-72,y-80,x+72,y-80,'#64777c',4);ctx.fillStyle='#263843';ctx.fillRect(x-12,y-49,24,44);ctx.fillStyle='#b89454';ctx.fillRect(x-8,y-45,16,38);ellipse(x+4,y-23,2,2,'#ffe6a5');for(const px of [-41,41]){ctx.fillStyle='#36414a';ctx.fillRect(x+px-12,y-64,24,24);if(lit)glow(x+px,y-52,30,'#ffcc7460');ctx.fillStyle=lit?'#f4c978':'#22343f';ctx.fillRect(x+px-9,y-61,18,18);line(x+px-9,y-52,x+px+9,y-52,'#96764d',1.7);line(x+px,y-61,x+px,y-43,'#96764d',1.7)}ctx.fillStyle='#64736e';ctx.fillRect(x-52,y-4,104,16);path([[x-58,y-12],[x-43,y-29],[x+43,y-29],[x+58,y-12]],'#516a6a','#263c42',2);line(x-51,y-11,x-51,y+23,'#927b58',4);line(x+51,y-11,x+51,y+23,'#927b58',4);if(lit)glow(x,y-1,43,'#ffd7838c');ctx.fillStyle=lit?'#fbd88b':'#58636a';ctx.fillRect(x-4,y-8,8,9);ctx.save();ctx.setLineDash([5,5]);ctx.strokeStyle=lit?'#ddc17d9c':'#6b83936a';ctx.lineWidth=1.5;ctx.beginPath();ctx.ellipse(x,y+17,57,25,0,0,2*Math.PI);ctx.stroke();ctx.restore();ctx.fillStyle='#e7d0a1';ctx.font='10px system-ui';ctx.textAlign='center';ctx.fillText(lit?(s.heat>5?'LIGHT FLICKERING':'WARM PORCH'):'LIGHTS OUT',x,y+41);trashBin(x+78,y+15)}
function drawDistrict(z){
 const [ground,road,accent]=z.palette;const g=ctx.createLinearGradient(0,0,ZW,ZH);g.addColorStop(0,ground);g.addColorStop(1,'#233b41');ctx.fillStyle=g;ctx.fillRect(0,0,ZW,ZH);
 // Connected cross streets, paths, paving and park beds.
 ctx.fillStyle='#73838055';ctx.fillRect(0,370,ZW,120);ctx.fillRect(530,0,140,ZH);
 ctx.fillStyle=road;ctx.fillRect(0,385,ZW,90);ctx.fillRect(548,0,104,ZH);
 ctx.save();ctx.setLineDash([18,21]);line(0,430,ZW,430,'#e8d3a566',1.5);line(600,0,600,ZH,'#e8d3a566',1.5);ctx.restore();
 for(const y of [376,484])line(0,y,ZW,y,'#a5b2a968',2);for(const x of [539,661])line(x,0,x,ZH,'#a5b2a968',2);
 for(let i=0;i<9;i++){ctx.fillStyle='#bac8bf50';ctx.fillRect(548+i*11,373,6,10);ctx.fillRect(548+i*11,477,6,10)}
 // Distinct districts, per-district foliage and street furniture.
 for(let j=0;j<270;j++){const x=seeded()*ZW,y=seeded()*ZH;if(x>520&&x<680||y>365&&y<495)continue;let m=2+seeded()*5;line(x,y,x+m*.4,y-m,accent+'99',1);if(j%13===0)ellipse(x,y,2,2,'#b8c98877')}
 for(const [x,y] of [[70,180],[420,210],[1100,145],[1105,720],[65,740],[430,690]]){tree({x,y,s:.85+seeded()*.35});ellipse(x,y+5,11,4,'#10252d44')}
 for(const [x,y] of [[493,350],[710,520],[450,125],[730,745]]){line(x,y,x,y-50,'#28373b',4);ellipse(x,y-50,6,4,'#f1d388');glow(x,y-35,40,'#e8b67436')}
 for(const p of puddles.filter(p=>p.x>=z.x&&p.x<z.x+ZW&&p.y>=z.y&&p.y<z.y+ZH)){const x=p.x-z.x,y=p.y-z.y;ellipse(x,y,p.rx,p.ry,'#1229329c');ellipse(x,y-2,p.rx-4,p.ry-3,'#7895a54b');line(x-12,y-4,x+18,y-4,'#a8c3ca55',1.2)}
 if(z.id===1||z.id===5||z.id===7){ctx.strokeStyle=accent+'99';ctx.lineWidth=6;ctx.strokeRect(785,43,305,115);for(let k=0;k<6;k++)ellipse(810+k*48,100,14,9,'#6e946f95')}
 else for(let k=0;k<5;k++){ctx.fillStyle='#8da69b24';ctx.fillRect(735+k*65,42,56,110);line(735+k*65,42,735+k*65,152,'#c5dcd24f',1)}
 ctx.font='600 15px system-ui';ctx.textAlign='center';ctx.fillStyle='#c8d8c14d';ctx.fillText(z.name.toUpperCase(),600,550);
}
function drawRaccoon(x,y,face=1,walking=0,hero=false){
 const outfit=outfits.find(o=>o.id===profile.equipped)||outfits[0];ctx.save();ctx.translate(x,y);ctx.scale(face,1);let w=Math.sin(walking)*3;ellipse(0,13,23,8,'#0e192490');
 ctx.save();ctx.rotate(-.28+Math.sin(walking*.6)*.09);let tail=ctx.createLinearGradient(-47,-1,-4,12);tail.addColorStop(0,'#626b71');tail.addColorStop(1,'#373e44');ctx.fillStyle=tail;ctx.beginPath();ctx.ellipse(-24,5,25,10,-.18,0,Math.PI*2);ctx.fill();ctx.clip();for(let i=-44;i<-2;i+=11){ctx.save();ctx.translate(i,6);ctx.rotate(.29);ctx.fillStyle='#b2b9b3';ctx.fillRect(-2,-15,5,30);ctx.restore()}ctx.restore();
 ellipse(-8,11+w,6,7,'#343b41');ellipse(8,11-w,6,7,'#343b41');
 path([[-16,-15],[-18,7],[-12,17],[13,17],[18,7],[15,-15]],outfit.trim,'#242c34',1.3);
 const coat=ctx.createLinearGradient(-14,-15,15,17);coat.addColorStop(0,outfit.coat);coat.addColorStop(1,outfit.trim);path([[-12,-12],[-13,12],[12,13],[14,-11]],coat);
 line(0,-8,0,15,'#353a36',1.2);for(let i=0;i<3;i++)ellipse(3,2+i*4,1.4,1.4,'#fff0bd');line(-12,5,-5,4,'#f4e6d475',1.5);line(6,4,13,6,'#f4e6d475',1.5);
 ellipse(-15,1,5,9,outfit.coat);ellipse(15,1,5,9,outfit.trim);ellipse(-15,8,4,3,'#404a4e');ellipse(15,8,4,3,'#404a4e');
 ellipse(0,-18,21,22,outfit.trim);ellipse(0,-19,19.8,20.4,outfit.coat);
 ellipse(-12,-35,7,7,'#b4bdbb');ellipse(12,-35,7,7,'#b4bdbb');ellipse(-12,-35,4,4,'#62696b');ellipse(12,-35,4,4,'#62696b');
 const fur=ctx.createLinearGradient(0,-34,0,-8);fur.addColorStop(0,'#d4dbd8');fur.addColorStop(1,'#929fa2');ellipse(0,-20,17,15,fur);ellipse(0,-14,13,10,'#dce0d8');
 ellipse(-7.5,-21,7.1,6,'#35434b');ellipse(7.5,-21,7.1,6,'#35434b');ellipse(-6.6,-21,3.2,3.8,'#0b1720');ellipse(6.6,-21,3.2,3.8,'#0b1720');ellipse(-7.4,-22.5,1.3,1.4,'#f7faf0');ellipse(6,-22.5,1.3,1.4,'#f7faf0');ellipse(0,-13,3.8,2.8,'#253037');line(0,-10,0,-8,'#536268',1.3);line(-5,-12,-10,-10,'#5c646d77',.8);line(5,-12,10,-10,'#5c646d77',.8);
 if(outfit.hat==='cap'){path([[-18,-32],[-13,-42],[11,-42],[18,-31]],outfit.trim,'#242b37',1);line(-20,-31,20,-31,outfit.coat,4)}
 if(outfit.hat==='crown')path([[-12,-36],[-16,-47],[-6,-41],[0,-51],[6,-41],[16,-47],[12,-36]],'#ffce66','#a37236',1.3);
 if(outfit.hat==='star'){path([[-13,-36],[3,-54],[16,-36]],outfit.trim,'#eee2aa',1);ellipse(3,-52,3,3,'#ffe69d')}
 if(outfit.hat==='ghost'){ellipse(-15,-28,4,5,'#f3f5e8');ellipse(15,-28,4,5,'#f3f5e8')}
 ctx.restore()
}
function makeLayer(w,h,paint){const layer=document.createElement('canvas');layer.width=w;layer.height=h;const old=ctx;ctx=layer.getContext('2d');paint();ctx=old;return layer}
const scenery=zones.map(z=>makeLayer(ZW,ZH,()=>drawDistrict(z)));
const foodGlow=makeLayer(56,56,()=>glow(28,28,28,'#ffd78565'));
const foodSprites=[0,1,2,3].map(type=>makeLayer(40,40,()=>{let x=20,y=20;ctx.save();ctx.translate(x,y);if(type===0){path([[-11,-6],[11,-6],[0,13]],'#e6bd67','#855b37',1.4);line(-12,-7,12,-7,'#bb8150',5);ellipse(-3,-1,2.3,2.3,'#bd6655');ellipse(4,2,2.1,2.1,'#be6656')}else if(type===1){ellipse(-5,0,7,9,'#d66762');ellipse(5,0,7,9,'#df7667');path([[-6,-8],[6,-8],[4,-2],[6,7],[-6,7],[-4,-2]],'#f5dfb0');line(0,-8,3,-13,'#6a7950',2);ellipse(5,-12,4,2,'#86a568')}else if(type===2){path([[-12,6],[-12,0],[0,-10],[12,0],[12,6]],'#cf9b5d','#885f40',1);path([[-10,0],[0,-8],[10,0]],'#f7d49b');line(-11,2,11,2,'#89a45b',3);line(-10,5,10,5,'#d88661',2)}else{ellipse(0,1,11,9,'#cf9f69');ellipse(0,1,8.5,6.7,'#ecbf85');ellipse(-4,-1,2,2,'#885f49');ellipse(4,3,1.8,1.8,'#885f49');ellipse(3,-4,1.5,1.5,'#885f49')}ctx.restore()}));
const dropGlow=makeLayer(52,52,()=>glow(26,26,26,'#a5d8ff40'));
const vignette=makeLayer(VW,VH,()=>{let v=ctx.createRadialGradient(VW/2,VH/2,260,VW/2,VH/2,850);v.addColorStop(0,'transparent');v.addColorStop(1,'#07162084');ctx.fillStyle=v;ctx.fillRect(0,0,VW,VH)});
function impactVignette(color){return makeLayer(VW,VH,()=>{const g=ctx.createRadialGradient(VW/2,VH/2,VH*.27,VW/2,VH/2,VW*.57);g.addColorStop(0,'transparent');g.addColorStop(.62,'transparent');g.addColorStop(1,color);ctx.fillStyle=g;ctx.fillRect(0,0,VW,VH)})}
const hunterHitVignette=impactVignette('#ef493caa'),rainHitVignette=impactVignette('#6eb9f1aa');

function drawBug(b,i){let pulse=.8+.2*Math.sin(backTime*3+i),y=b.y+Math.sin(backTime*2+i)*2;ctx.globalAlpha=pulse;ctx.drawImage(foodGlow,b.x-28,y-28);ctx.globalAlpha=1;ctx.drawImage(foodSprites[b.type],b.x-20,y-20)}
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
 ellipse(0,10,18,6,'#07192380');ellipse(-7,9+walk,5,7,'#293940');ellipse(7,9-walk,5,7,'#293940');
 const c=ctx.createLinearGradient(-13,-22,13,9);c.addColorStop(0,def.coat);c.addColorStop(1,def.trim);
 path([[-10,-19],[-17,5],[-11,10],[11,10],[17,5],[10,-19]],c,'#20343c',1.2);
 line(0,-18,0,7,'#b6c6bb',1.4);line(-12,-4,-4,-1,def.trim,2);line(4,-1,11,-4,def.trim,2);
 ellipse(-14,-5,4,8,def.coat);ellipse(14,-5,4,8,def.trim);ellipse(13,2,3,3,def.skin);
 ellipse(0,-27,11,12,def.skin);ellipse(-4,-25,1.6,2,'#23343b');ellipse(4,-25,1.6,2,'#23343b');line(-3,-20,3,-20,'#8c624a',1.4);
 if(def.hat==='helmet'){ellipse(0,-34,14,10,def.trim);line(-14,-30,14,-30,'#c5c3b3',2);line(0,-41,0,-32,def.coat,2)}
 else if(def.hat==='hood'){ellipse(0,-31,13,12,def.coat);ellipse(0,-27,9,10,def.skin);ellipse(-4,-25,1.5,2,'#29303a');ellipse(4,-25,1.5,2,'#29303a')}
 else{path([[-13,-30],[-11,-38],[10,-38],[14,-30]],def.trim,'#26373f',1);line(-15,-29,15,-29,def.coat,3)}
 if(boss||def.name==='Net Specialist'){line(13,-6,31,-33,'#b7a17b',3);ctx.strokeStyle='#c0cfbf';ctx.lineWidth=1.7;ctx.beginPath();ctx.ellipse(31,-35,11,14,.4,0,Math.PI*2);ctx.stroke();for(let i=-6;i<=6;i+=6)line(31+i,-44,31+i,-26,'#c6d3c577',.8);line(23,-34,39,-34,'#c6d3c577',.8)}
 else if(def.hat==='helmet'){path([[10,-16],[25,-14],[24,1],[17,6],[10,1]],'#8498a3','#263947',1.5);line(16,-12,16,1,'#d1d8d1',2)}
 else{line(13,-6,25,-14,'#253c42',3);ellipse(27,-15,5,4,'#fce59b');glow(27,-15,21,'#e9c66e33')}
 ctx.fillStyle='#10232d';ctx.fillRect(-22,-51,44,5);ctx.fillStyle=boss?'#ef9678':'#eab77d';ctx.fillRect(-22,-51,44*clamp(e.hp/e.maxHp,0,1),5);
 ctx.font='bold 9px system-ui';ctx.textAlign='center';ctx.fillStyle='#f2e1ba';ctx.fillText(Math.ceil(e.hp)+' HP',0,-55);if(e.stun>0){ctx.fillStyle='#e1efa4';ctx.fillText('✦',0,-64)}ctx.restore()
}
function drawCatcher(){if(catcher&&visible(catcher,160))drawHunter(catcher,bossDefs[catcher.kind||0],true)}
function drawPower(){if(!power)return;const {x,y,type}=power,powerColors=['#f6ba7c','#98e4ed','#b8ed8f','#f6dc87'];ctx.save();ctx.translate(x,y+Math.sin(backTime*3)*3);ellipse(0,0,18,18,powerColors[type]+'33');ctx.strokeStyle=powerColors[type];ctx.lineWidth=2;ctx.beginPath();ctx.arc(0,0,15,0,Math.PI*2);ctx.stroke();ctx.font='bold 21px system-ui';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle=powerColors[type];ctx.fillText(['☕','⛨','ϟ','☁'][type],0,1);ctx.restore()}
function drawDrops(){for(const d of drops){let p=d.age/d.delay;if(p<1){ctx.save();ctx.globalAlpha=.35+.45*p;ctx.strokeStyle=d.net?'#ffad83':'#a4d7ee';ctx.lineWidth=2;ctx.beginPath();ctx.ellipse(d.x,d.y,10+18*p,5+11*p,0,0,Math.PI*2);ctx.stroke();ctx.restore();ctx.drawImage(dropGlow,d.x-26,d.y-26)}else{let a=d.age-d.delay;ellipse(d.x,d.y,26-4*a,12+7*a,'#a2d8ef55');ctx.strokeStyle='#bdeaff88';ctx.lineWidth=2;ctx.beginPath();ctx.ellipse(d.x,d.y,18+26*a,8+12*a,0,0,Math.PI*2);ctx.stroke()}}}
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
  const color=hitType==='rain'?'#b3edff':'#ff987b';
  ctx.save();ctx.globalAlpha=clamp(hitReact/.38,0,1);ctx.strokeStyle=color;ctx.lineWidth=3;
  const radius=profile.reducedMotion?34:30+(1-hitReact/.38)*30;
  ctx.beginPath();ctx.arc(x,y-16,radius,0,Math.PI*2);ctx.stroke();
  if(!profile.reducedMotion){for(let i=0;i<7;i++){const a=i*Math.PI*2/7+0.2;const r=radius+4;ctx.beginPath();ctx.moveTo(x+Math.cos(a)*r,y-16+Math.sin(a)*r);ctx.lineTo(x+Math.cos(a)*(r+10),y-16+Math.sin(a)*(r+10));ctx.stroke()}}
  ctx.restore();
 }
}
function draw(){
    setCamera();ctx.save();ctx.translate(-camera.x,-camera.y);for(const z of zones)if(z.x<camera.x+VW&&z.x+ZW>camera.x&&z.y<camera.y+VH&&z.y+ZH>camera.y)ctx.drawImage(scenery[z.id],z.x,z.y);for(let i=0;i<shelters.length;i++)if(visible(shelters[i],140))shelter(shelters[i],i);drawDrops();bugs.forEach((b,i)=>{if(visible(b))drawBug(b,i)});drawPower();for(const e of patrols)if(visible(e))drawPatrol(e);drawCatcher();drawCoins();if(defeatedSprite){ctx.globalAlpha=clamp(defeatedSprite.life,0,1);ctx.font="bold 17px system-ui";ctx.textAlign="center";ctx.fillStyle="#f9d88e";ctx.fillText("K.O.!",defeatedSprite.x,defeatedSprite.y-24-(1-defeatedSprite.life)*15);ctx.globalAlpha=1}
    for(const p of puffs){ctx.globalAlpha=clamp(p.life*.95,0,1);const radius=p.size+Math.max(0,1-p.life)*7;ellipse(p.x,p.y,radius,radius*.78,'#b4d88e');ellipse(p.x-radius*.27,p.y-radius*.19,radius*.56,radius*.44,'#d4e8ab')}ctx.globalAlpha=1;
    if(shield>0){ctx.strokeStyle="#9de0efbb";ctx.lineWidth=2;ctx.beginPath();ctx.ellipse(player.x,player.y-12,27,34,0,0,Math.PI*2);ctx.stroke()}drawPlayer();if(clawFlash>0){ctx.save();ctx.translate(player.x,player.y-12);if(clawAngle===null)ctx.scale(player.face,1);else ctx.rotate(clawAngle);ctx.strokeStyle="#ffe3a7";ctx.lineWidth=2.2;ctx.globalAlpha=clamp(clawFlash*6,0,1);for(let i=0;i<3;i++){ctx.beginPath();ctx.arc(17+i*4,-2+i*4,14,-1.0,1.15);ctx.stroke()}ctx.restore()}
    if(autoFlash>0){ctx.save();ctx.strokeStyle='#ffdf9e';ctx.globalAlpha=clamp(autoFlash*5,0,1);ctx.lineWidth=2;ctx.beginPath();ctx.arc(player.x,player.y-6,autoRange(),0,Math.PI*2);ctx.stroke();ctx.restore()}
    if(stormFlash>0){ctx.save();ctx.strokeStyle='#cced93';ctx.lineWidth=4;ctx.globalAlpha=stormFlash/.45;ctx.beginPath();ctx.arc(player.x,player.y,112*(1-stormFlash/.6),0,Math.PI*2);ctx.stroke();ctx.restore()}
    if(evolutions.has('tornado')&&tornadoTimer>2.55){ctx.save();ctx.strokeStyle='#b2debb';ctx.globalAlpha=(tornadoTimer-2.55)/.45;ctx.lineWidth=3;ctx.beginPath();ctx.arc(player.x,player.y,105*(1-(tornadoTimer-2.55)/.6),0,Math.PI*2);ctx.stroke();ctx.restore()}
    for(const p of particles){ctx.globalAlpha=clamp(p.life,0,1);ellipse(p.x,p.y,2.2,2.2,p.color)}ctx.globalAlpha=1;
    drawMagic();ctx.restore();
    // Screen-space rain stays dense while the map scrolls.
    for(let group=0;group<(profile.reducedMotion?1:3);group++){ctx.beginPath();for(let j=group;j<rain.length;j+=3){const r=rain[j];ctx.moveTo(r.x,r.y);ctx.lineTo(r.x-5,r.y+r.len)}ctx.strokeStyle=['#aecfe018','#aecfe027','#aecfe035'][group];ctx.lineWidth=1;ctx.stroke()}
    
    if(damagePop){ctx.save();ctx.globalAlpha=Math.min(1,damagePop.life*2);ctx.textAlign='center';ctx.font='800 30px system-ui';ctx.fillStyle=damagePop.kind==='rain'?'#b9f0ff':'#ff997e';ctx.strokeStyle='#221923';ctx.lineWidth=6;const y=damagePop.y-camera.y-53-(profile.reducedMotion?0:(1-damagePop.life/1.25)*32);const x=clamp(damagePop.x-camera.x,105,VW-105);ctx.strokeText('−'+damagePop.amount+' warmth',x,Math.max(65,y));ctx.fillText('−'+damagePop.amount+' warmth',x,Math.max(65,y));ctx.restore()}if(warmth<35&&(state==='playing'||state==='upgrade')){ctx.fillStyle='rgba(104,157,194,'+((35-warmth)/35*.13)+')';ctx.fillRect(0,0,VW,VH)}ctx.drawImage(vignette,0,0);
    if(damageFlash>0){ctx.save();ctx.globalAlpha=profile.reducedMotion?.65:clamp(damageFlash/.65,0,1);ctx.drawImage(hitType==='rain'?rainHitVignette:hunterHitVignette,0,0);ctx.restore()}
    drawMinimap()
}
function insideHouse(o){return shelters.some(s=>Math.abs(o.x-s.x)<64&&o.y>s.y-85&&o.y<s.y-11)}
function nearShelter(o){return !!litPorch(o)}
function makeBug(){let b;for(let i=0;i<25;i++){b={...spawnNear(95,470,75),type:Math.floor(rand(0,4))};if(!insideHouse(b)&&!nearShelter(b)&&!bugs.some(q=>dist(q,b)<42))break}return b}
function makeDrop(){let d={...spawnNear(25,410,0),age:0,delay:rand(.55,.9),hit:false};if(Math.random()<.21)d={x:clamp(player.x+rand(-45,45),45,W-45),y:clamp(player.y+rand(-45,45),45,H-30),age:0,delay:rand(.55,.9),hit:false};if(!nearShelter(d)&&!insideHouse(d))drops.push(d)}
function msg(t){$('hint').textContent=t;$('hint').classList.add('show');hintTimer=1.8}
function burst(x,y,col){for(let i=0;i<13;i++){particles.push({x,y,vx:rand(-75,75),vy:rand(-85,-15),life:rand(.3,.9),color:col})}}
let hudCache={count:-1,warmth:-1,best:-1,progress:''};const warmthBar=$('warmBar'), warmthNum=$('warmNum'), warmthMeter=document.querySelector('.bar'), countEl=$('count'), bestEl=$('best');
function updateHUD(){const rounded=Math.round(warmth);if(count!==hudCache.count){countEl.textContent=count;hudCache.count=count}if(rounded!==hudCache.warmth){warmthNum.textContent=rounded+'%';warmthBar.style.transform='scaleX('+rounded/100+')';warmthMeter.setAttribute('aria-valuenow',rounded);warmthMeter.classList.toggle('cold',rounded<35);$('warmState').textContent=rounded<35?(evolutions.has('stormcoat')?'Cold · Toastie Armor':'Cold · Slowed'):'Warmth';hudCache.warmth=rounded}if(best!==hudCache.best){bestEl.textContent=best;hudCache.best=best}
const elapsed=Math.floor(time),stamp=level+'|'+xp+'|'+xpGoal+'|'+wave+'|'+elapsed;if(stamp!==hudCache.progress){hudCache.progress=stamp;$('levelText').textContent='LV '+level;$('waveText').textContent='Wave '+wave+' · '+Math.floor(elapsed/60)+':'+String(elapsed%60).padStart(2,'0');$('xpText').textContent=Math.min(xp,xpGoal)+' / '+xpGoal;$('xpFill').style.transform='scaleX('+clamp(xp/xpGoal,0,1)+')';$('xpMeter').setAttribute('aria-valuemax',xpGoal);$('xpMeter').setAttribute('aria-valuenow',Math.min(xp,xpGoal))}}
function initialize(){coinDrops=[];runCoins=0;runRecorded=false;flashTimer=0;$('upgradeFlash').hidden=true;abilityTimer=0;regenTimer=0;orbitAngle=0;orbitHits.clear();bolts=[];novaRings=[];for(const s of shelters){s.heat=0;s.offUntil=0}patrols=[];level=1;xp=0;xpGoal=6;patrolTimer=6;autoTimer=0;autoFlash=0;nextBossTime=35;upgrades={claws:0,stink:0,speed:0,coat:0,magnet:0,spark:0,orbit:0,regen:0,luck:0};levelChoices=[];selectedUpgrade=0;evolutions.clear();stormFlash=0;tornadoTimer=0;updateEvolutionHUD();wave=1;lastWave=0;damageFlash=0;damagePop=null;hitReact=0;hitCue=0;hitType='hunter';clearHitCue();$('upgradeOverlay').hidden=true;count=0;warmth=100;time=0;lastHit=-10;spawnTimer=0;boostCooldown=0;boosting=0;puffs=[];catcher=null;power=null;shield=0;turbo=0;powerTimer=4; caughtCooldown=0;bossKills=0;nextBossAt=12;clawCooldown=0;clawFlash=0;boostSerial=0;defeatedSprite=null;updateBossUI();updateAttackUI();$('powerStatus').textContent='';lastMoveX=1;lastMoveY=0;player.x=600;player.y=425;player.walk=0;drops=[];bugs=[];particles=[];target=null;for(let i=0;i<17;i++)bugs.push(makeBug());setCamera();visited.clear();lastDistrict=-1;discoverZone();updateHUD()}
function startGame(){if(state==='playing'||state==='paused')recordRun();showHome('play');initialize();keys.clear();state='playing';$('overlay').classList.add('hidden');$('pause').disabled=false;$('reset').disabled=false;$('pause').innerHTML='Ⅱ <span>Pause</span>';canvas.focus();startAudio();updateBoostUI();msg('Collect scraps to level up · Claws auto-attack nearby catchers!');updateAttackUI()}
function overlay(title,description,button,help){$('overlayTitle').innerHTML=title;$('overlayText').textContent=description;$('start').innerHTML=button+' <span>✦</span>';$('startHelp').textContent=help;$('overlay').classList.remove('hidden')}
function finish(){clearHitCue();recordRun();showHome('play');state='lost';updateBoostUI();updateAttackUI();if(count>best){best=count;try{localStorage.setItem('lantern-rain-snack-best',best)}catch{}}updateHUD();$('pause').disabled=true;overlay('A little<br><em>too chilly</em>','You reached level '+level+', survived '+Math.floor(time)+'s and scavenged '+count+' snacks. Beat your high score!','Play again','Your best: '+best+' snacks');tone(220,.45,.11)}
const BOOST_COOLDOWN=2.8, BOOST_TIME=.27, BOOST_SPEED=545;
function boostDelay(){return Math.max(.85,BOOST_COOLDOWN-upgrades.stink*.25-(evolutions.has("storm")?.45:0))}
const boostButton=$('boost'),boostStatus=$('boostStatus');
let lastBoostLabel='',lastBoostReady=null,lastBoostCharge=-1;
function updateBoostUI(){const ready=boostCooldown<=0&&state==='playing',label=boostCooldown>0?boostCooldown.toFixed(1)+'s cooldown':'Space · Ready';if(label!==lastBoostLabel){lastBoostLabel=label;boostStatus.textContent=label}if(ready!==lastBoostReady){boostButton.setAttribute('aria-disabled',String(!ready));lastBoostReady=ready}const charge=Math.round((1-boostCooldown/boostDelay())*100);if(charge!==lastBoostCharge){boostButton.style.setProperty('--charge',charge+'%');lastBoostCharge=charge}}
function makePuff(){for(let i=0;i<3;i++){puffs.push({x:player.x-boostX*14+rand(-4,4),y:player.y-boostY*10+rand(-3,4),vx:-boostX*rand(30,65)+rand(-20,20),vy:-boostY*rand(30,65)-rand(10,25),size:rand(4,8)*(evolutions.has("storm")?1.7:1),life:rand(.55,.9)*(evolutions.has("storm")?1.8:1),serial:boostSerial})}if(puffs.length>34)puffs.splice(0,puffs.length-34)}
function fartSound(){if(!ac||!master)return;const t=ac.currentTime,o=ac.createOscillator(),g=ac.createGain(),filter=ac.createBiquadFilter();o.type='sawtooth';o.frequency.setValueAtTime(118,t);o.frequency.exponentialRampToValueAtTime(49,t+.23);filter.type='lowpass';filter.frequency.value=420;g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.12,t+.035);g.gain.exponentialRampToValueAtTime(.0001,t+.26);o.connect(filter).connect(g).connect(master);o.start(t);o.stop(t+.28)}
function activateBoost(){if(state!=='playing'||boostCooldown>0)return;let x=(keys.has('d')||keys.has('arrowright')?1:0)-(keys.has('a')||keys.has('arrowleft')?1:0),y=(keys.has('s')||keys.has('arrowdown')?1:0)-(keys.has('w')||keys.has('arrowup')?1:0);if(!x&&!y&&target){x=target.x-player.x;y=target.y-player.y}if(!x&&!y){x=lastMoveX;y=lastMoveY}const len=Math.hypot(x,y)||1;boostX=x/len;boostY=y/len;target=null;boosting=BOOST_TIME;boostCooldown=boostDelay();boostSerial++;puffTimer=0;makePuff();if(evolutions.has('meteor')){novaRings.push({x:player.x,y:player.y,r:180,life:.65,max:.65,color:'#ffb07b'});for(const e of nearbyEnemies(180))hitEnemy(e,55+upgrades.orbit*10,1.1)}startAudio();fartSound();if(evolutions.has('storm')){stormFlash=.45;for(const e of [...patrols])if(dist(player,e)<112)hitPatrol(e,36+upgrades.stink*9,1.3);if(catcher&&dist(player,catcher)<112)hitCatcher(36+upgrades.stink*9,1.1);msg('Stinkstorm!')}else msg('Prrrt! Fart boost!');updateBoostUI()}
boostButton.addEventListener('click',()=>{activateBoost();if(state==='playing')canvas.focus()});
const bossHud=$('bossHud'),bossMeter=$('bossMeter'),bossFill=$('bossFill'),bossHP=$('bossHP'),bossName=$('bossName'),bossDefeats=$('bossDefeats'),attackButton=$('attack'),attackStatus=$('attackStatus');let lastBossHP='',lastAttackLabel='',lastAttackReady=null;
function updateBossUI(){bossHud.hidden=!catcher;if(!catcher){lastBossHP='';return}const label=catcher.hp+' / '+catcher.maxHp;if(label!==lastBossHP){lastBossHP=label;bossHP.textContent=label;bossFill.style.transform='scaleX('+catcher.hp/catcher.maxHp+')';bossMeter.setAttribute('aria-valuemax',catcher.maxHp);bossMeter.setAttribute('aria-valuenow',catcher.hp);bossName.textContent=(bossDefs[catcher.kind||0].name).toUpperCase();bossDefeats.textContent='Defeated: '+bossKills}}
function updateAttackUI(){const ready=clawCooldown<=0&&state==='playing',label=clawCooldown>0?clawCooldown.toFixed(1)+'s cooldown':'E · Ready';if(label!==lastAttackLabel){attackStatus.textContent=label;attackButton.style.setProperty('--charge',Math.round((1-clawCooldown/.55)*100)+'%');lastAttackLabel=label}if(ready!==lastAttackReady){attackButton.setAttribute('aria-disabled',String(!ready));lastAttackReady=ready}}
function spawnCatcher(){const kind=bossKills%bossDefs.length,def=bossDefs[kind],p=spawnNear(480,650,360),maxHp=Math.round(def.hp+bossKills*45+level*9+wave*12);catcher={...p,kind,face:1,stun:0,hp:maxHp,maxHp,lastBoost:0,pace:def.pace};updateBossUI();announce('⚠',def.name,'Boss approaching · '+maxHp+' HP','HUNTER ALERT');tone(196,.35,.08)}
function hitCatcher(amount,stun){if(!catcher)return;catcher.hp=Math.max(0,catcher.hp-amount);catcher.stun=Math.max(catcher.stun,stun);burst(catcher.x,catcher.y-21,'#f8d39a');tone(155,.14,.065);if(catcher.hp<=0){defeatedSprite={x:catcher.x,y:catcher.y,life:1.5};const reward=6+Math.min(10,bossKills*2);for(let i=0;i<reward;i++){const a=i/reward*Math.PI*2;coinDrops.push({x:clamp(catcher.x+Math.cos(a)*rand(12,50),35,W-35),y:clamp(catcher.y+Math.sin(a)*rand(12,50),35,H-35),value:1})}bossKills++;count+=5;warmth=clamp(warmth+10,0,100);catcher=null;nextBossAt=count+12;nextBossTime=time+Math.max(20,43-wave*1.3);gainXP(4);boostCooldown=0;announce('◈','Boss defeated!','Collect the '+reward+' dropped coins for cosmetic outfits.','HUNTER DOWN');if(count>best){best=count;try{localStorage.setItem('lantern-rain-snack-best',best)}catch{}}burst(player.x,player.y,'#d9f69e');tone(523,.36,.09);tone(784,.35,.06,ac?ac.currentTime+.15:null);updateHUD()}else msg('Boss hit! −'+amount+' HP');updateBossUI()}
function knockback(e,push){const dx=e.x-player.x,dy=e.y-player.y,d=Math.hypot(dx,dy)||1,nx=clamp(e.x+dx/d*push,45,W-45),ny=clamp(e.y+dy/d*push,45,H-26);if(!insideHouse({x:nx,y:e.y}))e.x=nx;if(!insideHouse({x:e.x,y:ny}))e.y=ny}
function autoRange(){return 62+Math.min(54,upgrades.claws*8)+(evolutions.has("whirl")?38:0)}
function claw(auto=false,aim=null){if(state!=='playing'||(!auto&&clawCooldown>0))return;const range=auto?autoRange():autoRange()+10;let targets=patrols.filter(e=>dist(player,e)<range);if(catcher&&dist(player,catcher)<range)targets.push(catcher);if(aim!==null)targets=targets.filter(e=>dist(player,e)<30||Math.abs(Math.atan2(Math.sin(Math.atan2(e.y-player.y,e.x-player.x)-aim),Math.cos(Math.atan2(e.y-player.y,e.x-player.x)-aim)))<1.2);targets.sort((a,b)=>dist(player,a)-dist(player,b));if(auto&&!targets.length)return;if(!auto)clawCooldown=.55;clawFlash=.2;clawAngle=aim;if(aim!==null)player.face=Math.cos(aim)>=0?1:-1;if(auto)autoFlash=.2;else autoTimer=Math.max(autoTimer,.4);const whirl=evolutions.has("whirl"),amount=(auto?6+upgrades.claws*3:30+upgrades.claws*6)+(whirl?12:0);for(const enemy of targets.slice(0,whirl?targets.length:auto?Math.min(5,2+upgrades.claws):4)){if(enemy.x!==player.x)player.face=enemy.x>player.x?1:-1;if(!auto)knockback(enemy,enemy===catcher?10:32);if(enemy===catcher)hitCatcher(amount,auto?.12:.28);else hitPatrol(enemy,amount,.15)}if(!targets.length)tone(260,.08,.035);updateAttackUI()}
function gainXP(n){xp+=n}
const upgradeDefs=[
{id:'claws',name:'Sharp little claws',description:'More claw damage, reach and automatic targets.',icon:'✦'},
{id:'stink',name:'Extra stinky',description:'Fart boosts recharge faster and hit harder.',icon:'☁'},
{id:'speed',name:'Quick paws',description:'Run 8% faster with each upgrade.',icon:'ϟ'},
{id:'coat',name:'Fluffy lining',description:'Lose less warmth in rain; regain more on porches.',icon:'♨'},
{id:'magnet',name:'Snack sense',description:'Collect scraps from farther away.',icon:'🍕'},
{id:'spark',name:'Static paws',description:'Zap a nearby catcher every few seconds.',icon:'ϟ'},
{id:'orbit',name:'Bottle-cap brigade',description:'Orbiting bottle caps damage passing hunters.',icon:'◉'},
{id:'regen',name:'Pocket lantern',description:'A little warmth returns every few seconds.',icon:'♨'},
{id:'luck',name:'Dumpster luck',description:'Some snacks give bonus experience and warmth.',icon:'✧'}];
const caps={claws:7,stink:6,speed:6,coat:5,magnet:7,spark:5,orbit:5,regen:5,luck:5};
const evolutionDefs=[
{id:'storm',name:'Stinkstorm',icon:'☄',minLevel:6,requires:{stink:3,claws:2},description:'Fart boosts erupt in a damaging shockwave and leave larger, lingering clouds.'},
{id:'whirl',name:'Whisker Whirl',icon:'✺',minLevel:6,requires:{claws:3,speed:2},description:'Claws spin through every nearby enemy with greater reach, damage and attack speed.'},
{id:'tornado',name:'Trash Tornado',icon:'◉',minLevel:6,requires:{magnet:3,speed:2},description:'Pull scraps toward you and unleash a stunning debris burst every 3 seconds.'},
{id:'stormcoat',name:'Toastie Armor',icon:'♨',minLevel:6,requires:{coat:3,magnet:2},description:'Snacks restore extra warmth, contacts hurt less and the cold no longer slows you.'},
{id:'thunder',name:'Tempest Crown',icon:'ϟ',minLevel:7,requires:{spark:3,claws:2},description:'Golden chain lightning jumps through crowds and stuns them.'},
{id:'meteor',name:'Trash Meteor',icon:'☄',minLevel:7,requires:{orbit:3,stink:2},description:'Bottle caps explode into a stunning ring when you boost.'},
{id:'firelight',name:'Lantern Heart',icon:'♨',minLevel:7,requires:{regen:3,coat:2},description:'Your pocket lantern pulses warmth and grants brief invulnerability.'},
{id:'shatter',name:'Moonblade Carousel',icon:'◉',minLevel:7,requires:{orbit:3,speed:2},description:'A second ring of sparkling blades circles you at high speed.'},
{id:'feast',name:'Midnight Feast',icon:'✧',minLevel:7,requires:{luck:3,magnet:2},description:'Every snack restores warmth and grants extra experience.'}
];
const rankMet=u=>Object.entries(u.requires).every(([id,rank])=>upgrades[id]>=rank);
const readyEvolution=u=>!evolutions.has(u.id)&&level>=u.minLevel&&rankMet(u);
const rankText=u=>Object.entries(u.requires).map(([id,rank])=>upgradeDefs.find(d=>d.id===id).name+' '+Math.min(upgrades[id],rank)+'/'+rank).join(' + ');
function updateEvolutionHUD(){const el=$('evolutionStatus');el.replaceChildren();const active=upgradeDefs.filter(u=>upgrades[u.id]>0);for(const u of active){const badge=document.createElement('span');badge.className='ability-badge';badge.textContent=u.icon+' '+upgrades[u.id]+'/'+caps[u.id];badge.setAttribute('aria-label',u.name+' rank '+upgrades[u.id]);el.append(badge)}for(const u of evolutionDefs.filter(u=>evolutions.has(u.id))){const badge=document.createElement('span');badge.className='ability-badge evolved';badge.textContent=u.icon+' '+u.name;el.append(badge)}el.hidden=active.length===0&&evolutions.size===0}
function upgradeDisplayName(u){return u.requires?'Unknown evolution':u.name}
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
function showUpgrade(){
 if(state!=='playing'||xp<xpGoal)return;
 state='upgrade';$('homeBtn').disabled=true;$('pause').disabled=true;$('reset').disabled=true;keys.clear();target=null;xp-=xpGoal;level++;xpGoal=6+Math.floor((level-1)*3);
 const eligible=evolutionDefs.filter(readyEvolution);
 const pool=upgradeDefs.filter(u=>upgrades[u.id]<caps[u.id]).map(u=>({u,order:Math.random()})).sort((a,b)=>a.order-b.order).map(x=>x.u);
 // Every eligible combination is prioritized, and already-maxed skills never reappear.
 levelChoices=[...eligible,...pool].slice(0,3);
 const rewards=[{id:'heal',name:'Warm snack',description:'Restore 35 warmth immediately.',icon:'♥'},{id:'food',name:'Snack feast',description:'Gain 12 snacks and 20 warmth.',icon:'🍕'},{id:'coins',name:'Coin purse',description:'Gain 8 cosmetic coins.',icon:'◈'}];
 for(const reward of rewards)if(levelChoices.length<3)levelChoices.push(reward);
 $('upgradeTitle').textContent='Level '+level+'!';
 for(let i=0;i<3;i++){const u=levelChoices[i],card=$('upgrade'+i);card.hidden=!u;if(!u)continue;card.classList.toggle('is-evolution',!!u.requires);$('upgradeIcon'+i).textContent=u.requires?'?':u.icon;$('upgradeName'+i).textContent=upgradeDisplayName(u);$('upgradeDesc'+i).textContent=u.requires?'A mysterious new power awaits you.':u.description;$('upgradeRank'+i).textContent=u.requires?'✦ Secret evolution':caps[u.id]?'Rank '+(upgrades[u.id]+1)+' / '+caps[u.id]:'Reward'}
 $('upgradeOverlay').hidden=false;lastUpgradeNavAt=-Infinity;selectUpgrade(0);updateHUD();updateBoostUI();updateAttackUI();tone(784,.35,.09)
}
function chooseUpgrade(i=selectedUpgrade){
 if(state!=='upgrade'||!levelChoices[i])return;
 const u=levelChoices[i];
 if(u.requires){if(!readyEvolution(u))return;evolutions.add(u.id);hudCache.warmth=-1;updateEvolutionHUD();tone(1047,.35,.09)}
 else if(u.id==='heal')warmth=clamp(warmth+35,0,100);else if(u.id==='food'){count+=12;warmth=clamp(warmth+20,0,100);if(count>best){best=count;try{localStorage.setItem('lantern-rain-snack-best',best)}catch{}}}else if(u.id==='coins')earnCoins(8);
 else upgrades[u.id]=Math.min(caps[u.id],upgrades[u.id]+1);
 $('upgradeOverlay').hidden=true;state='playing';$('homeBtn').disabled=false;$('pause').disabled=false;$('reset').disabled=false;keys.clear();target=null;prev=0;canvas.focus();
 updateEvolutionHUD();announce(u.icon,u.name,u.requires?u.description:caps[u.id]?'Rank '+upgrades[u.id]+' / '+caps[u.id]+' · '+u.description:u.description,u.requires?'SECRET EVOLUTION':caps[u.id]?'ABILITY UPGRADED':'BONUS REWARD');if(u.requires){novaRings.push({x:player.x,y:player.y,r:155,life:1,max:1,color:'#fbd578'});burst(player.x,player.y,'#ffe5a6')}updateBoostUI();updateAttackUI();updateHUD()
}
for(let i=0;i<3;i++)$('upgrade'+i).addEventListener('click',()=>selectUpgrade(i));
$('upgradeConfirm').addEventListener('click',()=>chooseUpgrade());
function spawnPatrol(){const e=spawnNear(420,720,330);if(insideHouse(e)||dist(e,player)<240)return;let kind=0;const roll=Math.random();if(wave>=4&&roll<.20)kind=3;else if(wave>=3&&roll<.44)kind=2;else if(wave>=2&&roll<.77)kind=1;const def=hunterDefs[kind],maxHp=Math.round(def.hp+wave*9+level*3);patrols.push({...e,kind,hp:maxHp,maxHp,stun:0,lastBoost:0,pace:rand(.93,1.08),netTimer:rand(2,5)})}
function hitPatrol(e,damage,stun){if(!patrols.includes(e))return;e.hp-=damage;e.stun=Math.max(e.stun,stun);if(e.hp<=0){patrols.splice(patrols.indexOf(e),1);gainXP(2);if(bugs.length<60)bugs.push({x:e.x,y:e.y,type:Math.floor(rand(0,4)),bonus:true});burst(e.x,e.y,'#d2e89e');tone(392,.13,.035)}}
function chaseStep(e,dt,spd){let dx=player.x-e.x,dy=player.y-e.y,d=Math.hypot(dx,dy)||1;for(const other of patrols){if(other===e)continue;const ox=e.x-other.x,oy=e.y-other.y,sep=Math.hypot(ox,oy);if(sep>0&&sep<23){dx+=ox*(24-sep)/sep*2;dy+=oy*(24-sep)/sep*2}}const len=Math.hypot(dx,dy)||1;let nx=e.x+dx/len*spd*dt,ny=e.y+dy/len*spd*dt;const bx=insideHouse({x:nx,y:e.y}),by=insideHouse({x:e.x,y:ny});if(!bx)e.x=nx;if(!by)e.y=ny;if(by){const home=shelters.find(h=>Math.abs(e.x-h.x)<66&&ny>h.y-85&&ny<h.y-11);if(home)e.x+=Math.sign(e.x-home.x||1)*spd*dt*.9}else if(bx){const home=shelters.find(h=>Math.abs(nx-h.x)<66&&e.y>h.y-85&&e.y<h.y-11);if(home)e.y+=(e.y<home.y-48?-1:1)*spd*dt*.9}e.x=clamp(e.x,45,W-45);e.y=clamp(e.y,45,H-26);return d}
// Passive exposure remains a threat, but combat is now the main source of damage.
function coldRate(w=wave,coat=upgrades.coat,protectedByShield=shield>0){return protectedByShield?.30:(.95+Math.min(1.65,(w-1)*.20))*Math.max(.4,1-coat*.13)}
function clearHitCue(){$('hitNotice').hidden=true;$('hitNotice').classList.remove('rain-hit');$('warmthPanel').classList.remove('hit-warmth','rain-hit')}
function hitSound(kind){
 if(!ac||!master)return;
 const now=ac.currentTime;
 // A soft, weighty thud with a short cartoon squeak; rain has its own splash sound.
 if(kind==='rain'){tone(240,.12,.085,now,'sine');tone(520,.105,.045,now+.025,'triangle');tone(175,.17,.035,now+.055,'sine');return}
 tone(kind==='boss'?85:115,.21,.15,now,'triangle');
 tone(430,.11,.09,now+.025,'triangle');
 tone(265,.17,.075,now+.09,'sine');
}
function takeDamage(amount,kind='hunter'){
 const before=warmth;warmth=clamp(warmth-amount,0,100);if(warmth>=before)return false;
 const actual=Math.min(amount,Math.ceil(before-warmth));lastHit=time;hitType=kind;damageFlash=.65;hitReact=.38;hitCue=1.25;
 damagePop={x:player.x,y:player.y,amount:actual,life:1.25,kind};
 const labels={hunter:'CAUGHT!',boss:'BOSS HIT!',net:'NET HIT!',rain:'COLD SPLASH!'};
 const notice=$('hitNotice');notice.classList.toggle('rain-hit',kind==='rain');notice.hidden=false;
 $('hitLabel').textContent=labels[kind]||'HIT!';$('hitAmount').textContent='−'+actual+' warmth';
 const meter=$('warmthPanel');meter.classList.add('hit-warmth');meter.classList.toggle('rain-hit',kind==='rain');
 burst(player.x,player.y-12,kind==='rain'?'#a7d7ef':'#ffae8a');hitSound(kind);updateHUD();return true;
}
function contactHit(enemy,isBoss=false){if(caughtCooldown>0||shield>0||boosting>0)return false;const amount=Math.round((isBoss?Math.min(34,23+wave*2):Math.min(25,10+wave+Math.floor(level/4)))*(isBoss?bossDefs[enemy.kind||0].damage:hunterDefs[enemy.kind||0].damage)*(evolutions.has("stormcoat")?.72:1));if(!takeDamage(amount,isBoss?'boss':'hunter'))return false;caughtCooldown=isBoss?.85:.7;enemy.stun=.28;
let dx=player.x-enemy.x,dy=player.y-enemy.y;if(Math.hypot(dx,dy)<.1){dx=lastMoveX||1;dy=lastMoveY}const len=Math.hypot(dx,dy)||1,nx=clamp(player.x+dx/len*22,45,W-45),ny=clamp(player.y+dy/len*22,45,H-26);if(!insideHouse({x:nx,y:player.y}))player.x=nx;if(!insideHouse({x:player.x,y:ny}))player.y=ny;msg((isBoss?'Boss hit! ':'Caught! ')+'−'+amount+' warmth');return true}
function updatePatrols(dt){wave=1+Math.floor(time/22)+Math.floor((level-1)/3);if(wave!==lastWave){lastWave=wave;if(wave>1)msg('Wave '+wave+' · More catchers incoming!')}patrolTimer-=dt;const cap=Math.min(60,6+wave*3+level);if(patrolTimer<=0){patrolTimer=Math.max(.27,2.25-wave*.16-level*.04);const amount=1+Math.min(2,Math.floor(wave/5));for(let j=0;j<amount&&patrols.length<cap;j++)spawnPatrol()}
autoTimer=Math.max(0,autoTimer-dt);autoFlash=Math.max(0,autoFlash-dt);
if(autoTimer<=0&&(patrols.some(e=>dist(e,player)<autoRange())||(catcher&&dist(catcher,player)<autoRange()))){autoTimer=Math.max(.3,(1.5-upgrades.claws*.13)*(evolutions.has("whirl")?.63:1));claw(true)}
for(const e of [...patrols]){e.stun=Math.max(0,e.stun-dt);const cloud=puffs.find(p=>p.serial!==e.lastBoost&&dist(p,e)<(evolutions.has("storm")?68:40));if(cloud){e.lastBoost=cloud.serial;hitPatrol(e,30+upgrades.stink*10,1.1)}if(!patrols.includes(e)||e.stun>0)continue;const d=chaseStep(e,dt,Math.min(220,78+wave*10+level*3)*e.pace*hunterDefs[e.kind||0].pace);if(e.kind===3){e.netTimer-=dt;if(e.netTimer<=0&&dist(e,player)<235){e.netTimer=4;drops.push({x:player.x+lastMoveX*20,y:player.y+lastMoveY*20,age:0,delay:.75,hit:false,net:true})}}if(dist(e,player)<27)contactHit(e)}
if(!catcher&&(count>=nextBossAt||time>=nextBossTime))spawnCatcher()
}
attackButton.addEventListener('click',()=>{claw();if(state==='playing')canvas.focus()});

function spawnPower(){let b=makeBug();power={x:b.x,y:b.y,type:Math.floor(rand(0,4))};powerTimer=14}
function updatePowerAndCatcher(dt,safe){shield=Math.max(0,shield-dt);turbo=Math.max(0,turbo-dt);caughtCooldown=Math.max(0,caughtCooldown-dt);
if(power&&dist(power,player)>1000){power=null;powerTimer=1}if(!power){powerTimer-=dt;if(powerTimer<=0)spawnPower()}else if(dist(player,power)<28){const type=power.type;power=null;powerTimer=rand(8,12);if(type===0){warmth=clamp(warmth+32,0,100);msg('Hot cocoa! +32 warmth')}else if(type===1){shield=8;msg('Rain shield! 8 seconds of protection')}else if(type===2){turbo=7;msg('Sugar rush! Extra speed for 7 seconds')}else{boostCooldown=0;msg('Stinky cheese! Fart boost recharged')}burst(player.x,player.y-10,'#d0f0a4');tone(880,.28,.09)}
if(catcher){catcher.stun=Math.max(0,catcher.stun-dt);const cloud=puffs.find(p=>p.serial!==catcher.lastBoost&&dist(p,catcher)<(evolutions.has("storm")?62:35));if(cloud){catcher.lastBoost=cloud.serial;hitCatcher(30+upgrades.stink*10,1.4)}
if(catcher&&catcher.stun<=0){let dx=player.x-catcher.x,dy=player.y-catcher.y,d=Math.hypot(dx,dy)||1,spd=Math.min(258,128+wave*9+level*3+bossKills*5)*(catcher.pace||1);if(d>10){const nx=catcher.x+dx/d*spd*dt,ny=catcher.y+dy/d*spd*dt;const blockX=insideHouse({x:nx,y:catcher.y}),blockY=insideHouse({x:catcher.x,y:ny});if(!blockX)catcher.x=nx;if(!blockY)catcher.y=ny;if(blockY){let home=shelters.find(s=>Math.abs(catcher.x-s.x)<67&&ny>s.y-87&&ny<s.y-9);if(home){let side=catcher.x<home.x?-1:1;catcher.x+=side*spd*dt*.85}}else if(blockX){let home=shelters.find(s=>Math.abs(nx-s.x)<67&&catcher.y>s.y-87&&catcher.y<s.y-9);if(home){let toward=catcher.y<home.y-48?-1:1;catcher.y+=toward*spd*dt*.85}}catcher.x=clamp(catcher.x,45,W-45);catcher.y=clamp(catcher.y,45,H-26);catcher.face=dx>0?1:-1}if(dist(catcher,player)<32)contactHit(catcher,true)}}
let label=shield>0?'Rain shield '+Math.ceil(shield)+'s':turbo>0?'Sugar rush '+Math.ceil(turbo)+'s':catcher&&catcher.stun>0?'Catcher stunned!':catcher?'Boss on the loose':patrols.length?patrols.length+' catchers roaming':'';if($('powerStatus').textContent!==label)$('powerStatus').textContent=label;
}
function hitEnemy(e,damage,stun=.1){if(e===catcher)hitCatcher(damage,stun);else hitPatrol(e,damage,stun)}
function nearbyEnemies(range){return [...patrols,...(catcher?[catcher]:[])].filter(e=>dist(e,player)<range).sort((a,b)=>dist(a,player)-dist(b,player))}
function updateMagic(dt){
 abilityTimer-=dt;regenTimer-=dt;orbitAngle+=dt*(evolutions.has('shatter')?3.9:2.5);
 if(upgrades.spark&&abilityTimer<=0){abilityTimer=Math.max(.65,2.5-upgrades.spark*.24);const targets=nearbyEnemies(240+upgrades.spark*15);let from={x:player.x,y:player.y};const amount=12+upgrades.spark*8;for(const e of targets.slice(0,evolutions.has('thunder')?5:1)){bolts.push({a:{...from},b:{x:e.x,y:e.y},life:.23,color:evolutions.has('thunder')?'#ffdd7d':'#97e3ed'});hitEnemy(e,amount+(evolutions.has('thunder')?20:0),evolutions.has('thunder')?.8:.25);from=e}}
 if(upgrades.orbit){const number=2+Math.floor(upgrades.orbit/2)+(evolutions.has('shatter')?3:0);for(const e of nearbyEnemies(145)){const last=orbitHits.get(e)||-100;if(time-last<.45)continue;for(let i=0;i<number;i++){const a=orbitAngle+i*Math.PI*2/number,rad=(evolutions.has('shatter')&&i%2)?108:70;const p={x:player.x+Math.cos(a)*rad,y:player.y+Math.sin(a)*rad};if(dist(p,e)<25){orbitHits.set(e,time);hitEnemy(e,12+upgrades.orbit*6,.22);break}}}}
 if(upgrades.regen&&regenTimer<=0){regenTimer=Math.max(3.5,7-upgrades.regen*.5);warmth=clamp(warmth+2+upgrades.regen*1.5,0,100);if(evolutions.has('firelight')){warmth=clamp(warmth+8,0,100);shield=Math.max(shield,1.8);novaRings.push({x:player.x,y:player.y,r:112,life:.7,max:.7,color:'#ffbb83'})}}
 for(const b of bolts)b.life-=dt;bolts=bolts.filter(b=>b.life>0);
 for(const n of novaRings)n.life-=dt;novaRings=novaRings.filter(n=>n.life>0);
 for(const [e,t] of orbitHits)if(time-t>1.2)orbitHits.delete(e);
}
function drawMagic(){
 if(upgrades.orbit){const number=2+Math.floor(upgrades.orbit/2)+(evolutions.has('shatter')?3:0);for(let i=0;i<number;i++){const a=orbitAngle+i*Math.PI*2/number,rad=(evolutions.has('shatter')&&i%2)?108:70,x=player.x+Math.cos(a)*rad,y=player.y+Math.sin(a)*rad;ctx.save();ctx.translate(x,y);ctx.rotate(a);ellipse(0,0,10,7,evolutions.has('shatter')?'#bfe8ff':'#c7d48d');ellipse(0,0,6,4,'#435454');line(-7,0,7,0,'#f8edc4',2);ctx.restore()}}
 for(const b of bolts){ctx.save();ctx.globalAlpha=clamp(b.life/.23,0,1);ctx.strokeStyle=b.color;ctx.lineWidth=evolutions.has('thunder')?4:2;ctx.beginPath();ctx.moveTo(b.a.x,b.a.y);for(let i=1;i<5;i++){const t=i/5;ctx.lineTo(b.a.x+(b.b.x-b.a.x)*t+Math.sin(i*7+time*50)*10,b.a.y+(b.b.y-b.a.y)*t+Math.cos(i*5+time*50)*10)}ctx.lineTo(b.b.x,b.b.y);ctx.stroke();ctx.restore()}
 for(const n of novaRings){ctx.save();ctx.globalAlpha=n.life/n.max;ctx.lineWidth=5;ctx.strokeStyle=n.color;ctx.beginPath();ctx.arc(n.x,n.y,Math.max(5,n.r*(1-n.life/n.max)),0,Math.PI*2);ctx.stroke();ctx.restore()}
}
function drawCoins(){for(const c of coinDrops){if(!visible(c))continue;const y=c.y+Math.sin(time*5+c.x)*3;ellipse(c.x,y+5,9,3,'#111a2070');ellipse(c.x,y,9,9,'#d69537');ellipse(c.x,y,7,7,'#ffdc76');ellipse(c.x,y,3,4,'#e8ab42');line(c.x-3,y-4,c.x+3,y-4,'#fff2bd',1.5)}}
function updateTerritory(dt){
 discoverZone();const porch=litPorch(player);for(const s of shelters){if(s===porch&&warmth<99){s.heat+=dt;if(s.heat>=7){s.heat=0;s.offUntil=time+22;announce('☾','Porch lights out','Find another warm house.','BLACKOUT')}}else s.heat=Math.max(0,s.heat-dt*.4)}
 bugs=bugs.filter(b=>dist(b,player)<1150);while(bugs.filter(b=>dist(b,player)<550).length<16&&bugs.length<55)bugs.push(makeBug());
 patrols=patrols.filter(e=>dist(e,player)<1500);
 for(let i=coinDrops.length-1;i>=0;i--){const c=coinDrops[i],d=dist(c,player);if(d<90&&d>1){const n=Math.min(d,180*dt);c.x+=(player.x-c.x)/d*n;c.y+=(player.y-c.y)/d*n}if(d<30){coinDrops.splice(i,1);earnCoins(c.value);tone(1047,.12,.045);burst(c.x,c.y,'#ffe08a')}}
 if(flashTimer>0){flashTimer-=dt;if(flashTimer<=0)$('upgradeFlash').hidden=true}
 updateMagic(dt);
}
let miniStamp='';
function drawMinimap(){const m=$('minimap'),c=m.getContext('2d'),mw=m.width,mh=m.height;const stamp=Math.floor(player.x/20)+'|'+Math.floor(player.y/20)+'|'+Math.floor(time)+'|'+visited.size;if(stamp===miniStamp)return;miniStamp=stamp;c.fillStyle='#192d35';c.fillRect(0,0,mw,mh);for(const z of zones){const x=z.x/W*mw,y=z.y/H*mh;c.fillStyle=visited.has(z.id)?z.palette[0]:'#1c3037';c.fillRect(x+1,y+1,mw/COLS-2,mh/ROWS-2);if(currentZone===z.id){c.strokeStyle='#f2cb80';c.strokeRect(x+2,y+2,mw/COLS-4,mh/ROWS-4)}}for(const s of shelters)if(porchLit(s)){c.fillStyle='#e3cf75';c.fillRect(s.x/W*mw-1,s.y/H*mh-1,2,2)}c.strokeStyle='#b4c9cb70';c.strokeRect(camera.x/W*mw,camera.y/H*mh,VW/W*mw,VH/H*mh);c.fillStyle='#ffe4a2';c.beginPath();c.arc(player.x/W*mw,player.y/H*mh,3,0,Math.PI*2);c.fill();if(catcher){c.fillStyle='#f18d71';c.fillRect(catcher.x/W*mw-2,catcher.y/H*mh-2,4,4)}}
function tick(dt){if(state==="upgrade")return;backTime+=dt;for(const r of rain){r.y+=r.speed*dt;r.x-=r.speed*dt*.18;if(r.y>VH+20||r.x<0){r.y=-20;r.x=rand(0,VW+30)}}if(state!=='playing')return;time+=dt;stormFlash=Math.max(0,stormFlash-dt);tornadoTimer=Math.max(0,tornadoTimer-dt);damageFlash=Math.max(0,damageFlash-dt);hitReact=Math.max(0,hitReact-dt);if(hitCue>0){hitCue=Math.max(0,hitCue-dt);if(hitCue===0)clearHitCue()}if(damagePop){damagePop.life-=dt;if(damagePop.life<=0)damagePop=null}clawCooldown=Math.max(0,clawCooldown-dt);clawFlash=Math.max(0,clawFlash-dt);if(defeatedSprite){defeatedSprite.life-=dt;if(defeatedSprite.life<=0)defeatedSprite=null}boostCooldown=Math.max(0,boostCooldown-dt);boosting=Math.max(0,boosting-dt);let dx=0,dy=0;if(keys.has('a')||keys.has('arrowleft'))dx--;if(keys.has('d')||keys.has('arrowright'))dx++;if(keys.has('w')||keys.has('arrowup'))dy--;if(keys.has('s')||keys.has('arrowdown'))dy++;if(dx||dy)target=null;if(target){const a=target.x-player.x,b=target.y-player.y,m=Math.hypot(a,b);if(m>7){dx=a/m;dy=b/m}else target=null}if(boosting>0){dx=boostX;dy=boostY;puffTimer-=dt;if(puffTimer<=0){makePuff();puffTimer=.035}}let safe=nearShelter(player), puddle=puddles.some(p=>Math.hypot((player.x-p.x)/p.rx,(player.y-p.y)/p.ry)<1);if(dx||dy){const len=Math.hypot(dx,dy);const speed=boosting>0?BOOST_SPEED:(puddle?120:Math.min(340,222*(1+Math.min(.72,upgrades.speed*.08))+(turbo>0?45:0)))*(warmth<35&&!evolutions.has("stormcoat")?.80:1);lastMoveX=dx/len;lastMoveY=dy/len;const nx=clamp(player.x+dx/len*speed*dt,45,W-45),ny=clamp(player.y+dy/len*speed*dt,45,H-26);if(!insideHouse({x:nx,y:player.y}))player.x=nx;if(!insideHouse({x:player.x,y:ny}))player.y=ny;if(dx)player.face=dx>0?1:-1;player.walk+=dt*12}else player.walk=0;safe=nearShelter(player);updateTerritory(dt);updatePowerAndCatcher(dt,safe);updatePatrols(dt);warmth=clamp(warmth+(safe&&caughtCooldown<=0?10+upgrades.coat*1.5:safe?0:-coldRate())*dt,0,100);if(safe&&hintTimer<.2)msg('Warming up · Catchers can still reach you');else if(warmth<35&&!evolutions.has('stormcoat')&&hintTimer<.2)msg('Too cold! Find a warm porch');spawnTimer-=dt;if(spawnTimer<=0){makeDrop();spawnTimer=rand(.27,.55)-Math.min(.16,time*.001)}for(const d of drops){d.age+=dt;if(d.age>=d.delay&&d.age<d.delay+.13&&!d.hit){d.hit=true;if(!safe&&shield<=0&&boosting<=0&&time-lastHit>.7&&Math.hypot(player.x-d.x,(player.y-d.y)*1.3)<33){takeDamage(d.net?8:5,d.net?'net':'rain');msg(d.net?'Net hit! Keep moving.':'Brr! Cold splash!')}}}drops=drops.filter(d=>d.age<d.delay+.46);if(evolutions.has('tornado')){
 const range=160;for(const b of bugs){const d=dist(player,b);if(d<range&&d>1){const amount=Math.min(d,175*dt);const nx=b.x+(player.x-b.x)/d*amount,ny=b.y+(player.y-b.y)/d*amount;if(!insideHouse({x:nx,y:ny})){b.x=nx;b.y=ny}}}
 if(tornadoTimer<=0){tornadoTimer=3;for(const e of [...patrols])if(dist(player,e)<105)hitPatrol(e,24+upgrades.magnet*5,.8);if(catcher&&dist(player,catcher)<105)hitCatcher(24+upgrades.magnet*5,.6);burst(player.x,player.y,'#c6dfb2')}
 }for(let i=bugs.length-1;i>=0;i--){const b=bugs[i];if(dist(player,b)<27+Math.min(65,upgrades.magnet*10)){bugs.splice(i,1);count++;const lucky=evolutions.has('feast')||Math.random()<upgrades.luck*.09;gainXP(lucky?2:1);warmth=clamp(warmth+(evolutions.has('stormcoat')?5:1)+(lucky?3:0),0,100);burst(b.x,b.y,'#ffdc85');tone([523,659,784,880][count%4],.22,.10);if(count>best){best=count;try{localStorage.setItem('lantern-rain-snack-best',best)}catch{}}if(!b.bonus)bugs.push(makeBug());if(count>=nextBossAt&&!catcher)spawnCatcher();else if(count%12===0)msg(count+' snacks! Keep going!');else msg('Snack found!')}}for(const p of particles){p.x+=p.vx*dt;p.y+=p.vy*dt;p.life-=dt}particles=particles.filter(p=>p.life>0);for(const p of puffs){p.x+=p.vx*dt;p.y+=p.vy*dt;p.life-=dt}puffs=puffs.filter(p=>p.life>0);hintTimer-=dt;if(hintTimer<=0&&hintTimer+dt>0)$('hint').classList.remove('show');if(warmth<=0&&state==='playing')finish();else if(xp>=xpGoal&&state==='playing')showUpgrade();hudTimer+=dt;if(hudTimer>=.1){hudTimer=0;updateHUD();updateBoostUI();updateAttackUI()}}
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
// 'Wonderful' and 'Goliath' (excerpt) by Scott Buckley, CC BY 4.0; see credits.
let musicBus=null,bossBus=null,rainBus=null,musicElement=null,bossMusicElement=null,tension=0,loadingMusic=false,dangerMusic=false,lastBossTrack=-1;
function updateMusicMix(){if(!ac||!musicBus||!bossBus||!musicElement||!bossMusicElement)return;
if(state==='upgrade')return;
const d=catcher&&state==='playing'?dist(catcher,player):Infinity;
const active=!!catcher&&state==='playing'&&(dangerMusic?d<315:d<240);
if(active&&!dangerMusic&&lastBossTrack!==bossKills){lastBossTrack=bossKills;try{bossMusicElement.currentTime=0}catch{}}
dangerMusic=active;musicBus.gain.setTargetAtTime(active?0:.92,ac.currentTime,.16);bossBus.gain.setTargetAtTime(active?1.0:0,ac.currentTime,.16)}
function loadMusic(){if(loadingMusic)return;loadingMusic=true;
musicElement=new Audio('wonderful.mp3');bossMusicElement=new Audio('goliath.mp3');
for(const [el,bus] of [[musicElement,musicBus],[bossMusicElement,bossBus]]){el.loop=true;el.preload='auto';el.preservesPitch=true;el.webkitPreservesPitch=true;ac.createMediaElementSource(el).connect(bus);el.play().catch(e=>console.warn('Music playback needs a gesture:',e.message))}
musicInterval=setInterval(updateMusicMix,100);updateMusicMix()}
function startAudio(){try{if(ac){if(ac.state==='suspended')ac.resume();for(const el of [musicElement,bossMusicElement])if(el&&el.paused)el.play().catch(()=>{});return}
ac=new(window.AudioContext||window.webkitAudioContext)();master=ac.createGain();master.gain.value=hoverMuted?0:volume*.75;master.connect(ac.destination);
musicBus=ac.createGain();musicBus.gain.value=.92;musicBus.connect(master);bossBus=ac.createGain();bossBus.gain.value=0;bossBus.connect(master);
rainBus=ac.createGain();rainBus.gain.value=.034;rainBus.connect(master);
const buffer=ac.createBuffer(2,ac.sampleRate*4,ac.sampleRate);
for(let ch=0;ch<2;ch++){const data=buffer.getChannelData(ch);let last=0;for(let i=0;i<data.length;i++){const white=Math.random()*2-1;last=.74*last+.26*white;data[i]=.30*white+.70*last}for(let j=0;j<data.length*.0004;j++){let off=Math.floor(Math.random()*data.length),a=Math.random()*.4;for(let k=0;k<300;k++)data[(off+k)%data.length]+=a*(Math.random()*2-1)*Math.exp(-k/66)}}
const rainSource=ac.createBufferSource(),hp=ac.createBiquadFilter(),lp=ac.createBiquadFilter();rainSource.buffer=buffer;rainSource.loop=true;hp.type='highpass';hp.frequency.value=410;lp.type='lowpass';lp.frequency.value=6800;rainSource.connect(hp).connect(lp).connect(rainBus);rainSource.start();loadMusic()}catch(e){console.warn('Audio unavailable:',e.message)}}
/* Menu, persistent cosmetic wardrobe and browser-local leaderboard. */
const homeSections={play:'homePlay',shop:'homeShop',leaderboard:'homeLeaderboard',settings:'homeSettings'};
let homeTab='play';
function renderAvatar(){
 const c=$('avatarPreview'),old=ctx;ctx=c.getContext('2d');ctx.clearRect(0,0,c.width,c.height);ctx.save();ctx.translate(c.width*.52,c.height*.76);ctx.scale(2.55,2.55);drawRaccoon(0,0,1,0,true);ctx.restore();ctx=old;
 $('outfitName').textContent=(outfits.find(o=>o.id===profile.equipped)||outfits[0]).name;
}
function renderShop(){
 updateWallet();const grid=$('shopGrid');grid.replaceChildren();
 for(const o of outfits){
  const owned=profile.owned.includes(o.id),equipped=profile.equipped===o.id;
  const b=document.createElement('button');b.type='button';b.className='shop-item'+(owned?' owned':'');b.disabled=equipped||(!owned&&profile.coins<o.price);
  const swatch=document.createElement('span');swatch.className='coat-swatch';swatch.style.background='linear-gradient(135deg,'+o.coat+','+o.trim+')';swatch.textContent=o.hat==='crown'?'♛':o.hat==='star'?'✦':'☂';
  const name=document.createElement('b');name.textContent=o.name;const price=document.createElement('small');price.textContent=equipped?'Equipped':owned?'Equip':o.price+' ◈';
  b.append(swatch,name,price);b.addEventListener('click',()=>{if(!profile.owned.includes(o.id)){if(profile.coins<o.price)return;profile.coins-=o.price;profile.owned.push(o.id)}profile.equipped=o.id;saveProfile();$('shopNotice').textContent='Wearing '+o.name+'!';renderAvatar();renderShop();draw()});grid.append(b)
 }
}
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
 if(!homeSections[tab])return;homeTab=tab;
 for(const [id,section] of Object.entries(homeSections))$(section).hidden=id!==tab;
 for(const b of document.querySelectorAll('[data-home]'))b.setAttribute('aria-pressed',String(b.dataset.home===tab));
 if(tab==='shop')renderShop();if(tab==='leaderboard')renderLeaderboard();renderAvatar();updateWallet()
}
for(const b of document.querySelectorAll('[data-home]'))b.addEventListener('click',()=>showHome(b.dataset.home));
$('homeBtn').addEventListener('click',()=>{
 if(state==='upgrade')return;clearHitCue();if(state==='playing'||state==='paused'){recordRun();state='ready';keys.clear();target=null;updateBoostUI();updateAttackUI();$('pause').disabled=true;$('reset').disabled=true}
 showHome('play');overlay('Lantern<br><em>Rain</em>','A tiny raccoon. A whole neighbourhood. One long rainy night.','Start exploring','WASD / arrows · Space boost · E claws · Enter confirms upgrades');
});
$('playerName').value=profile.name||'';
$('playerName').addEventListener('input',()=>{profile.name=$('playerName').value.trim().slice(0,18);saveProfile()});
$('menuVolume').addEventListener('input',()=>{startAudio();setVolume(Number($('menuVolume').value)/100);if(volume>0)lastVolume=volume});
$('reducedMotion').checked=!!profile.reducedMotion;
function applyMotion(){document.querySelector('.game').classList.toggle('reduced-motion',!!profile.reducedMotion)}
$('reducedMotion').addEventListener('change',()=>{profile.reducedMotion=$('reducedMotion').checked;saveProfile();applyMotion()});
initialize();applyMotion();setVolume(volume);showHome('play');updateBoostUI();updateAttackUI();requestAnimationFrame(frame);
