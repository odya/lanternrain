import * as T from './three.js'
let renderer,scene,frame,active,tick
const {sin,cos,PI}=Math
export function pause(){
 cancelAnimationFrame(frame)
 active=null
 if(scene){
 const disposed=new Set()
 scene.traverse(m=>{for(let x of [m.geometry,m.material?.map,m.material])if(x&&!disposed.has(x)){x.dispose();disposed.add(x)}})
 scene.background?.dispose?.();scene=null
 }
 renderer?.domElement.remove()
}
export function draw(host,id){
 if(active===host&&scene)return
 pause()
 if(!renderer){renderer=new T.WebGLRenderer({antialias:true,alpha:false,powerPreference:'low-power'});renderer.domElement.setAttribute('aria-hidden','true')}
 const w=host.clientWidth,h=host.clientHeight;if(!w||!h)return
 active=host
 renderer.setPixelRatio(Math.min(devicePixelRatio,1.75));renderer.setSize(w,h,false)
 scene=new T.Scene()
 let seed=79+id,rand=()=>((seed=seed*16807%2147483647)/2147483647),moves=[],pi=PI
 const has=(...ids)=>ids.includes(id)
 const water=has(0,1,2,3,6,11,12,17,18,20,25,41),night=has(0,5,14,23,29),storm=has(12,25),skyDark=night||storm
 const cam=new T.PerspectiveCamera(32,w/h,.1,120)
 const distance=Math.max(10.4,12.2*h/w)
 const sky=document.createElement('canvas');sky.width=960;sky.height=512
 const ctx=sky.getContext('2d')
 let gradient=ctx.createLinearGradient(0,0,0,340)
 let colors=night?['#0c1c38','#465178','#f8b175']:storm?['#202c40','#646c76','#b3b2a5']:id===1?['#192849','#bc7755','#ffdb8c']:['#6799b1','#fcd291','#ffe5ad']
 colors.forEach((c,j)=>gradient.addColorStop(j*.5,c));ctx.fillStyle=gradient;ctx.fillRect(0,0,960,512)
 if(night&&!has(0)){ctx.fillStyle='#ffe5af';for(let i=0;i<105;i++){ctx.beginPath();ctx.arc(rand()*960,rand()*260,rand()*2,0,7);ctx.fill()}}
 let flare=ctx.createRadialGradient(510,190,4,510,190,220)
 flare.addColorStop(0,'#ffffec');flare.addColorStop(.21,'#fff1ae99');flare.addColorStop(1,'#ffc27400')
 if(id===1){for(let i=0;i<68;i++){let x=rand()*960;ctx.fillStyle='rgba(255,235,174,'+(.012+rand()*.055)+')';ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x+rand()*150,0);ctx.lineTo(x-425,370);ctx.lineTo(x-440,370);ctx.fill()}}else if(!skyDark){ctx.fillStyle=flare;ctx.fillRect(0,0,960,512)}
 scene.background=new T.CanvasTexture(sky);scene.background.colorSpace=T.SRGBColorSpace
 scene.fog=new T.Fog(skyDark?0x645f79:0xf4cb95,13,35)
 const sun=new T.DirectionalLight(0xffe5bb,night?1.2:2.25);sun.position.set(-6,10,5)
 const side=new T.DirectionalLight(0xffb866,1.55);side.position.set(2,4,-8)
 scene.add(sun,side,new T.HemisphereLight(skyDark?0x99aeec:0xfff1e0,0xb48776,1.52))
 const group=(p,x=0,y=0,z=0)=>{let o=new T.Group();p.add(o);o.position.set(x,y,z);return o}
 let cache={},material=(c,lit=true)=>cache[c+' '+lit]??=(lit?new T.MeshStandardMaterial({color:c,flatShading:true,roughness:.85,side:T.DoubleSide}):new T.MeshBasicMaterial({color:c,side:T.DoubleSide}))
 function mesh(p,g,c,x,y,z,lit){let o=new T.Mesh(g,material(c,lit));o.position.set(x,y,z);p.add(o);return o}
 const block=(p,x,y,z,a,b,d,c)=>mesh(p,new T.BoxGeometry(a,b,d),c,x,y,z)
 const rod=(p,x,y,z,a,b,h,c,n=10)=>mesh(p,new T.CylinderGeometry(a,b,h,n),c,x,y,z)
 function oval(p,x,y,z,a,b,d,c,lit=true){let o=mesh(p,new T.IcosahedronGeometry(1,1),c,x,y,z,lit);o.scale.set(a,b,d);return o}
 function line(p,a,b,r,c){let v=new T.Vector3(...a),u=new T.Vector3(...b),d=u.clone().sub(v),m=u.add(v).multiplyScalar(.5);let o=rod(p,...m.toArray(),r,r,d.length(),c,6);o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d.normalize());return o}
 function ring(p,x,y,z,a,b,c){return mesh(p,new T.TorusGeometry(a,b,6,32),c,x,y,z)}
 const leaf=0x596b3a,ivory=0xffedc0,rust=0xa13e23,wood=0x643421,skin=0xbd7244,gold=0xeda638,rock=0xb4794c,blue=0x345565
 function tree(p,x,y,z,k){
 let g=group(p,x,y,z);g.scale.setScalar(k)
 rod(g,0,1,0,.11,.21,2,wood)
 for(let i=-1;i<=1;i++){line(g,[0,1,0],[i*.74,2,.2*i],.09,wood);oval(g,i*.72,2.05+(1-Math.abs(i))*.55,.18*i,.88,.86,.78,i===-1?0x75833a:i===1?0x4a6539:0x8e923a)}
 if(id===4)for(let i=0;i<9;i++)oval(g,rand()*2-1,1.8+rand(),.74,.11,.12,.11,rust)
 return g}
 if(!has(0,1,2,5,6,14)){
 for(let i=-5;i<=5;i++){let a=rod(scene,i*3.6,-.5,-12-rand()*6,.25+rand()*1.4,6.2,4+rand()*5,skyDark?0x45516a:i%2?0xab7961:0x856961,6);a.rotation.z=rand()*.35}
 for(let i=-4;i<=4;i++)oval(scene,i*3.3,-1.15,-6-rand()*2,4,1.6+rand()*1.4,3,skyDark?0x303e55:id===11?0x70813b:0xb58054)
 }
 if(water){
 let g=new T.PlaneGeometry(48,40,60,58);g.rotateX(-pi/2)
 let waterMesh=mesh(scene,g,storm?0x265369:skyDark?0x14253e:0x357985,0,-.14,-7)
 let pts=g.attributes.position,wave=(x,z,t)=>(storm?.26:.08)*(sin(z*2.5+t*1.4+x*.83)+.53*cos(x*2.6-t*1.8))
 moves.push(t=>{for(let i=0;i<pts.count;i++)pts.setY(i,wave(pts.getX(i),pts.getZ(i)-7,t));pts.needsUpdate=true;g.computeVertexNormals()})
 for(let i=0;i<39;i++){let x=(rand()-.5)*6,z=rand()*11-7,o=oval(scene,x,0,z,.2+rand()*.35,.018,.044,skyDark?0x87b4c1:0xffdd90,false);moves.push(t=>{o.position.y=wave(x,z,t)-.065;o.scale.x=.25+.21*sin(t*1.4+i)})}
 if(has(11,17,18,41,3))for(let k of [-1,1]){oval(scene,k*6,-.75,-.8,4.4,1.5,6,has(11,41)?leaf:rock);if(id!==3)tree(scene,k*3.5,.34,-2,.87)}
 }else{
 oval(scene,0,-.77,0,18,.78,14,has(4,7,8,9,10,13,30,37,40,47)?0x90914a:skyDark?0x333244:0xd19d63)
 if(!has(5,14,16,19,42))for(let k of [-1,1])tree(scene,k*4.4,-.18,-2.5,1.33)
 for(let i=0;i<25;i++){let a=rand()*6.28,r=2.3+rand()*4;oval(scene,r*cos(a),-.05,r*sin(a),.18+rand()*.2,.15,.24,i%2?rock:leaf)}
 }
 function glow(p,x,y,z,scale,color){
 let c=document.createElement('canvas');c.width=c.height=128;let g=c.getContext('2d'),v=g.createRadialGradient(64,64,0,64,64,64)
 v.addColorStop(0,'#fff');v.addColorStop(.25,'#ffde92a0');v.addColorStop(1,'#ffb03c00');g.fillStyle=v;g.fillRect(0,0,128,128)
 let m=new T.Sprite(new T.SpriteMaterial({map:new T.CanvasTexture(c),color,blending:T.AdditiveBlending,depthWrite:false}));m.position.set(x,y,z);m.scale.setScalar(scale);p.add(m);return m}
 if(has(0,1,2,5,14)){
 let light=glow(scene,0,1.85,-6,9,0xffedbc)
 if(has(0,2,14))light.visible=false
 if(id===1){moves.push(t=>{let v=.5-.5*cos(t*.77);light.scale.set(12+v*27,1+v*10,1);light.position.y=3.1+v;sun.intensity=.19+v*3.1;scene.backgroundIntensity=.25+v*.88})}
 if(has(0,2))for(let i=0;i<11;i++){let a=oval(scene,rand()*18-9,2+rand()*3,-8,3,.42,1,night?0x354466:0xfff3d5);let x=a.position.x;moves.push(t=>a.position.x=x+sin(t*.17)*1.6)}
 if(id===5){oval(scene,-1.85,1.88,-3,.94,.94,.94,0xffe681,false);oval(scene,1.85,2.1,-3,.52,.52,.52,0xf8f4dc,false);glow(scene,-1.85,1.88,-3,5,0xffe380)}
 }
 function bird(p,x,y,z,k){
 let g=group(p,x,y,z);g.scale.setScalar(k);oval(g,0,0,0,.22,.28,.57,ivory);oval(g,0,.2,.4,.19,.19,.2,ivory)
 for(let d of [-1,1]){let wing=group(g);oval(wing,d*.65,.08,0,.72,.08,.31,ivory);moves.push(t=>wing.rotation.z=d*(.3+.55*sin(t*4+x)))}
 moves.push(t=>{g.position.y=y+.19*sin(t*1.7);g.position.x=x+sin(t*.81)*.55});return g}
 function person(p,x,y,z,scale,coat,direction,pose){
 let g=group(p,x,y,z);g.scale.setScalar(scale);g.rotation.y=direction
 let body=group(g)
 for(let i of [-1,1])oval(g,i*.16,.09,.06,.135,.11,.25,wood)
 rod(body,0,.68,0,.23,.42,1.13,ivory,12)
 rod(body,0,1.22,0,.33,.235,.54,coat,10)
 rod(body,0,.98,0,.27,.28,.08,wood)
 oval(body,0,1.74,0,.245,.305,.26,skin)
 oval(body,0,1.88,-.06,.286,.245,.29,0x43251c)
 oval(body,0,1.63,-.16,.28,.32,.17,0x44251c)
 oval(body,0,1.58,.14,.19,.17,.131,0x4f291c)
 oval(body,0,1.71,.246,.046,.072,.055,skin)
 for(let d of [-1,1]){
 oval(body,.09*d,1.76,.238,.024,.018,.019,wood)
 let arm=group(body,.29*d,1.38,0);rod(arm,0,-.18,0,.13,.12,.42,coat)
 let hand=group(arm,0,-.36,0);rod(hand,0,-.16,0,.115,.13,.34,ivory);oval(hand,0,-.38,0,.085,.126,.087,skin)
 arm.rotation.z=d*.16;hand.rotation.x=-.33
 if(pose==='pray'){arm.rotation.x=-.56;hand.rotation.x=-1.71;hand.rotation.z=-d*.94}
 if((pose==='speak'&&d===1)||pose==='cast'){hand.rotation.x=-.62;moves.push(t=>arm.rotation.x=-1.27-.45*sin(t*1.55))}
 }
 if(pose==='pray')body.rotation.x=.16
 moves.push(t=>body.position.y=.015*sin(t*1.9+x))
 return g}
 if(id===4||id===47){let g=tree(scene,0,0,.1,1.18);moves.push(t=>{g.rotation.z=.028*sin(t);if(id===4)g.scale.setScalar(.82+.33*sin(t*.8))})}
 if(id===7)for(let i=-1;i<=1;i++)bird(scene,i*2,1.9+.7*cos(i*4),i*.46,.67)
 if(id===43)bird(scene,0,1.85,0,1.2)
 if(id===6)for(let i=0;i<6;i++){
 let f=group(scene),c=i%2?gold:ivory;oval(f,0,0,0,.46,.2,.14,c);rod(f,-.47,0,0,.24,0,.36,c,4).rotation.z=pi/2;oval(f,.28,.046,.12,.036,.036,.036,wood)
 moves.push(t=>{let a=t*1.24+i*1.07;f.position.set(sin(a)*2.8,Math.max(-.31,1.25*cos(a*2.1+i)),i*.55-1.55);f.rotation.y=a;f.rotation.z=.38*cos(a*1.9)})}
 if(has(8,30)){for(let i=-1;i<=1;i++){let g=group(scene,i*1.44,0,cos(i*4));oval(g,0,.66,0,.63,.49,.42,ivory);oval(g,.47,.84,.26,.24,.3,.22,wood)
 for(let d of [-1,1])for(let e of [-1,1])rod(g,d*.34,.26,e*.19,.08,.065,.56,wood)
 moves.push(t=>g.rotation.y=.3*sin(t+i))}}
 if(id===30){person(scene,-.55,0,-1.3,1.24,blue,.45,'');rod(scene,-1.16,1.28,-.91,.04,.04,2.56,wood)}
 if(id===9){for(let d of [-1,1]){person(scene,.58*d,0,0,1.16,ivory,pi,'');tree(scene,2.7*d,0,0,1.25)}}
 if(id===13)for(let j=0;j<6;j++)mesh(scene,new T.TorusGeometry(4-j*.13,.071,5,48,pi),[0xdb6651,0xe98636,0xffcb48,0x92ab59,0x65aecb,0x83527b][j],0,0,-3)
 if(id===16){for(let i=0;i<18;i++)oval(scene,Math.sin(i*.33)*1.15,-.045,-i*.59+3,.77,.06,.84,0xf4d297)}
 if(has(17,18)){
 person(scene,-.72,-.65,0,1.2,wood,1.29,'speak')
 if(id===18){person(scene,.62,-.57,.08,1.25,ivory,-.48,'');bird(scene,.55,2.96,0,.59);glow(scene,.55,2.9,0,2.7,0xffefba)}
 else for(let i=0;i<3;i++)person(scene,1.35+i*.52,-.45,.95-i*.83,1,i%2?rust:blue,-1.4,'')
 }
 if(has(19,23,38)){person(scene,0,0,0,1.33,ivory,.65,'pray')}
 if(has(21,22,24)){person(scene,-.8,0,0,1.25,rust,1.15,'speak');person(scene,.86,0,.21,1.05,blue,-1.4,id===21?'':'pray')
 if(id===21)for(let d of [-1,1])rod(scene,d*2.53,1.58,-1,.3,.34,3.3,ivory)}
 if(has(12,20,25)){
 let boat=group(scene,0,.16,0)
 for(let j=0;j<4;j++){let plank=rod(boat,0,j*.155,0,1.36+.15*j,1.22+.15*j,.16,j%2?wood:0x8c4c23,10);plank.scale.z=.44}
 if(id===12){block(boat,0,.99,0,2.42,.88,1.12,wood);block(boat,0,1.49,0,2.77,.2,1.4,0x9d5834)}
 else {person(boat,-.75,.49,0,.87,rust,-.68,id===20?'cast':'');person(boat,.35,.51,0,.89,blue,1.1,id===20?'cast':'')}
 if(id===20){
 let net=group(boat,.6,1.62,.28)
 for(let i=1;i<=5;i++)ring(net,0,0,0,.22*i,.014,ivory)
 for(let i=0;i<14;i++)line(net,[0,0,0],[1.1*cos(i*pi/7),1.1*sin(i*pi/7),0],.012,ivory)
 moves.push(t=>{let a=(t*.255)%1;net.position.set(.62+a*1.89,1.54+sin(a*pi)*.97-2.24*a,.3+a*1.46);net.rotation.x=-a*1.44;net.scale.setScalar(.18+.94*Math.min(1,a*2.3))})}
 moves.push(t=>{boat.rotation.z=(storm?.21:.06)*sin(t*1.55);boat.position.y=.12+(storm?.24:.065)*sin(t*1.4)})}
 if(id===27){block(scene,0,1.7,0,.25,3.55,.21,wood);block(scene,0,2.48,0,2.25,.24,.22,wood);glow(scene,0,2.5,-1,5,0xffc587)}
 if(id===28){oval(scene,0,.26,0,3,2.88,2,rock);oval(scene,0,.45,1.47,.97,1.3,.46,0x201814);rod(scene,1.55,.97,1.78,1.05,1.05,.38,0xcbbb91,16).rotation.x=pi/2}
 if(has(31,34)){
 block(scene,0,1,-1,4.5,2,2.44,0xe0b87e);block(scene,0,1.22,.29,1.2,2.44,.18,wood)
 for(let i of [-1,1]){block(scene,1.75*i,1.48,.1,.92,3,1.21,ivory);block(scene,i*1.75,3,.1,1.14,.24,1.47,gold)}
 block(scene,0,2.26,.12,2.8,.43,1,ivory)}
 let pedestal=group(scene,0,1.55,0)
 moves.push(t=>{pedestal.rotation.y=.4*sin(t*.76);pedestal.position.y=1.55+.09*sin(t*1.2)})
 if(id===33){
 let sheet=block(pedestal,0,0,0,2.7,1.89,.07,ivory)
 for(let j=0;j<8;j++)block(pedestal,-.07, .63-.18*j,.049,1.32+.58*rand(),.037,.02,0x9c6a37)
 for(let d of [-1,1]){rod(pedestal,1.38*d,0,0,.17,.17,2.2,gold);rod(pedestal,1.38*d,0,0,.1,.1,2.53,wood)}
 pedestal.rotation.x=-.16}
 if(id===32){rod(pedestal,0,-.29,0,1.21,1,.65,gold);for(let i=0;i<10;i++){let x=cos(i*.628),z=sin(i*.628);rod(pedestal,x*1.1,.33,z*1.1,.01,.35,.94,gold,5);oval(pedestal,x*1.2,-.14,z*1.2,.1,.15,.1,rust)}}
 if(id===36){oval(pedestal,-.38,0,0,1.02,1.22,.21,wood);ring(pedestal,-.38,0,.1,.91,.064,gold);block(pedestal,.9,.2,.52,.21,2.6,.11,0xe5e3df);block(pedestal,.9,-.62,.54,1,.15,.14,gold)}
 if(id===46)for(let d of [-1,1]){block(pedestal,d*.69,-.14,0,1.29,1.94,.3,0xb6a483);rod(pedestal,d*.69,.82,0,.65,.65,.3,0xb6a483,24).rotation.x=pi/2}
 if(id===44)rod(scene,0,1.44,0,0,2.3,3,ivory,4).rotation.y=pi*.25
 if(id===42)rod(scene,0,.55,0,0,3,4.2,0x7a6760,7)
 if(id===40)for(let i=-3;i<=3;i++){let g=group(scene,i*.39,0,rand());rod(g,0,1,0,.028,.035,2,gold);for(let j=0;j<6;j++)oval(g,.09*(j%2?1:-1),1.9+j*.164,0,.12,.224,.1,gold);moves.push(t=>g.rotation.z=.1*sin(t+i*.34))}
 if(id===37)for(let j=0;j<5;j++)for(let i=j;i<5;i++)oval(pedestal,.45*(i-2-j*.5),.92-.42*j,rand()*.4,.31,.31,.31,0x643754)
 if(id===39){for(let d of [-1,1])rod(pedestal,d,0,0,.13,.15,2.4,wood);block(pedestal,0,1,0,2.3,.2,.18,wood);block(pedestal,0,-1,0,2.2,.42,.51,gold);for(let i=-4;i<=4;i++)rod(pedestal,i*.19,0,0,.016,.016,2,ivory)}
 if(has(10,26)){rod(pedestal,0,-.48,0,1.46,1,.42,wood);for(let i=0;i<5;i++)oval(pedestal,cos(i*1.26)*.73,-.1,sin(i*1.26)*.68,.46,.33,.4,id===26?gold:i%2?rust:leaf)
 if(id===26)for(let d of [-1,1]){oval(pedestal,0,.28,d*.31,.7,.17,.19,blue);rod(pedestal,-.73,.28,d*.31,.21,.04,.34,blue,4).rotation.z=pi/2}}
 if(has(29,35)){if(id===35)for(let j=0;j<3;j++)block(scene,0,.26+j*.46,0,2.29,.43,1.41,rock)
 else{oval(scene,0,1.12,0,.85,.46,.61,0xb96325);ring(scene,-.82,1.29,0,.31,.084,gold)}
 let fire=group(scene,0,1.57,0);oval(fire,0,.34,0,.24,.55,.24,0xffcd58,false);glow(fire,0,.27,.3,3,0xffb141);moves.push(t=>fire.scale.y=1+.17*sin(8*t))}
 if(id===45){rod(pedestal,0,.43,0,.84,.29,1.06,gold);rod(pedestal,0,-.63,0,.114,.14,1.17,gold);rod(pedestal,0,-1.07,0,.15,.62,.25,gold)}
 if(id===15)for(let i=-1;i<=1;i++){let g=group(scene,i*1.85,0,i*.5);oval(g,0,1,0,.81,.44,.31,rock);oval(g,0,1.3,0,.36,.46,.3,rock);line(g,[.43,1,0],[.74,1.96,0],.14,rock);oval(g,.91,1.93,0,.31,.16,.15,rock);for(let d of [-1,1])for(let j of [-1,1])line(g,[d*.47,1,j*.17],[d*.47,0,j*.17],.07,rock);moves.push(t=>g.position.x=i*1.85+.68*sin(t*.65))}
 let begin=performance.now(),last=-100
 function render(now){
 if(!scene||!host.isConnected){pause();return}
 frame=requestAnimationFrame(render)
 if(document.hidden||now-last<39)return
 last=now
 let t=(now-begin)*.001+.68
 for(let move of moves)move(t)
 cam.position.set(1.26*sin(t*.36),3.18+.23*cos(t*.4),distance+.38*cos(t*.34));cam.lookAt(0,1.45,0)
 renderer.render(scene,cam)
 }
 render(begin);host.append(renderer.domElement)
}
