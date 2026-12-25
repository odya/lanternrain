const app=document.querySelector('main'),nav=document.querySelector('nav'),modal=document.querySelector('dialog')
const paths={
sun:'M2 17h20M5 21h14M6 14a6 6 0 0112 0M12 2v3M3 6l2 2M21 6l-2 2M1 12h2M21 12h2',
book:'M12 6Q7 3 2 5v15q5-2 10 1 5-3 10-1V5q-5-2-10 1v15',
path:'M3 20h11a3 3 0 000-6H8a3 3 0 010-6h4M18 13s-4-5-4-7a4 4 0 018 0c0 2-4 7-4 7zM18 6h.1',
star:'M12 2l3 6.5 7 1-5 5 1 7-6-3.5-6 3.5 1-7-5-5 7-1z',
save:'M6 3h12v18l-6-4-6 4z',next:'M9 6l6 6-6 6',go:'M3 12h17m-7-7 7 7-7 7',back:'M15 6l-6 6 6 6',tick:'M4 12l5 5L20 6',close:'M6 6l12 12M6 18L18 6',sound:'M3 9h4l5-5v16l-5-5H3zM16 8q4 4 0 8M19 5q7 7 0 14',help:'M22 12a10 10 0 11-20 0 10 10 0 0120 0M9 9a3 3 0 116 0c0 3-3 2-3 5M12 17h.1'}
const I=k=>'<svg aria-hidden="true" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round" fill="'+(k==='star'?'#ffd17b':'none')+'"><path d="'+paths[k]+'"/></svg>'
const btn=(s,a,c='',label='')=>'<button class="'+c+'" onclick="'+a+'" '+(label?'aria-label="'+label+'"':'')+'>'+s+'</button>',esc=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
let B,sc=[],chap=[],data=JSON.parse(localStorage.getItem('way1')||'null')||{at:0,won:{},saved:[],size:21},tab=0,side=1,speech,day=new Date().toDateString()
const save=()=>localStorage.setItem('way1',JSON.stringify(data)),stars=()=>Object.keys(data.won).length
const order=[40,41,42,39,...Array.from({length:23},(_,i)=>43+i),...Array.from({length:39},(_,i)=>i)]
const mark=['A voice in the wilderness','Jesus is baptised','The wilderness and the Good News','The first disciples','A voice in the synagogue','Healing in Capernaum','A quiet place to pray','A man asks to be healed']
const mkCh=['The beginning','A crowded house','A divided kingdom','Seeds and a storm','Across the sea','Bread for thousands','What makes us unclean?','Who do you say I am?','On the mountain','The road to Jerusalem','Entering Jerusalem','Questions in the temple','Keep watch','The last supper','The cross','The empty tomb']
function build(){
for(let b of order){chap[b]=[];B[b][1].forEach((vs,c)=>{
let ids=chap[b][c]=[],start=0
while(start<vs.length){
let end=start,len=0
if(b===40&&!c)end=[8,11,15,20,28,34,39,45].find(x=>x>start)
else while(end<vs.length){len+=vs[end++][1].length;if(end===vs.length||len>=600||end-start>=7||len>=310&&/[.!?”]$/.test(vs[end-1][1])||vs[end][3])break}
let v=vs.slice(start,end),a=v[0][0],z=v.at(-1)[0],name=B[b][0],ref=name+' '+(c+1)+':'+a+(a===z?'':'–'+z)
let title=b===40&&!c?mark[ids.length]:b===40?mkCh[c]:b===0&&!c?['Light and darkness','The expanse','Land and seas','Plants and trees','Lights in the sky','The fourth and fifth days','Creatures of the sea','Animals on land','In God’s image','A blessing','The sixth day'][ids.length]:null
let id=sc.length;sc.push({id,b,c,v,ref,name,title:title||name+' '+(c+1),part:ids.length});ids.push(id);start=end
}
})}}
const here=()=>sc[data.at],ids=s=>chap[s.b][s.c],picture=s=>s.b===40&&!s.c&&s.part<2?'4.webp':s.b===0&&s.c<3?'0.webp':s.b<5?'1.webp':s.b>=17&&s.b<22?'3.webp':s.b<39?'2.webp':s.b<43?'sea.webp':'5.webp'
function page(html,t=-1){anim=null;app.className="";stop();modal.close();app.innerHTML=html;tab=t;nav.innerHTML=t<0?'':['Read','Bible','Journal'].map((x,i)=>btn(I(['path','book','save'][i])+x,['home()','library()','journal()'][i],i===t?'on':'')).join('');scrollTo(0,0)}
function pop(title,s){modal.innerHTML='<div class=bar><h2>'+title+'</h2>'+btn(I('close'),'modal.close()','circle','Close')+'</div>'+s;modal.showModal();modal.scrollTop=0}
function topbar(){return '<header>'+btn(I('sun')+'The Way','home()')+'<div class=flex>'+btn(I('star')+stars(),'journal()','pill gold','View stars')+btn(I('help'),'guide()','circle','Beginner guide')+'</div></header>'}
function guide(){pop('New to the Bible?',`<p>The Bible is a collection of books. A <b>testament</b> means a covenant, a solemn promise or commitment.</p><h3>Old Testament</h3><p>These 39 books tell of creation, God’s promises to Abraham and his descendants, and Israel’s history. They also contain laws, poetry, wisdom and the words of prophets.</p><h3>New Testament</h3><p>These 27 books begin with four accounts of Jesus’ life, teachings, death and resurrection. They continue with the early church, letters and Revelation.</p><p><b>Where do I start?</b> Mark is the shortest Gospel (account of the good news about Jesus). Mark 1:3 means book of Mark, chapter 1, verse 3.</p><p>The trail follows Mark, Luke, John, Matthew, the rest of the New Testament, then Genesis through Malachi. Open Bible to jump anywhere.</p><p>Read aloud or silently, then try the challenge for a star. You can pass and come back. Your place, stars and saved passages stay in this browser.</p><small>Full verse text of the 66-book Protestant edition of the <a href="https://ebible.org/engwebp/">World English Bible Updated</a>, public domain. Other traditions include additional books. Illustrations, titles and game prompts are guides, separate from the translation.</small>`+btn('Start with Mark','read(0)','primary')+btn('Start with Genesis','read(chap[0][0][0])','primary'))}
function trail(s){return '<div class=trail>'+ids(s).map((i,k)=>btn('<span class=node>'+(data.won[i]?I('tick'):k+1)+'</span><span class=grow>'+esc(sc[i].title===s.name+' '+(s.c+1)?'Passage '+(k+1):sc[i].title)+'<small>'+sc[i].ref+'</small></span>'+I('next'),'read('+i+')','line '+(data.won[i]?'done':i===data.at?'active':''))).join('')+'</div>'}
function daily(){let n=Object.values(data.won).filter(x=>x===new Date().toDateString()).length;return '<div class=box><div class=flex>'+I('star')+'<b>Today’s quest</b></div><p>'+(n>=3?'Quest complete! '+n+' stars earned today.':'Earn 3 stars at your own pace.')+'</p><div class=track><div style="width:'+Math.min(100,n*100/3)+'%"></div></div>'+Math.min(3,n)+' / 3 stars</div>'}
const words={'Good News':'The Gospel, the message about Jesus and what God has done through him.','Christ':'A title meaning “anointed one”, equivalent to Messiah.','bapti':'Baptism is a washing with water. In Mark 1, John calls people to turn back to God.','repent':'To turn away from wrongdoing and back to God.','prophet':'Someone who speaks a message from God.','disciple':'A student who follows a teacher and learns their way of life.','synagogue':'A Jewish place of gathering for prayer and the reading of Scripture.','Sabbath':'The weekly day of rest, the seventh day in the Jewish week.','parable':'A short story or comparison used to teach.','covenant':'A solemn commitment that binds people in a relationship.','Pharisee':'A member of a Jewish movement devoted to interpreting and living out the law.','apostle':'Someone sent out on a mission.','grace':'A gift of kindness or favour freely given.','righteous':'Acting rightly and faithfully in relation to God and others.','wilderness':'A remote, sparsely inhabited place.','Yahweh':'God’s personal name in the Hebrew Scriptures, often printed as LORD in English Bibles.','sin':'Thoughts, actions or omissions that go against God’s will.','angel':'A messenger from God.','Gentile':'A person who is not Jewish.','Israel':'The name given to Jacob, also used for his descendants and their nation.','psalm':'A sacred song or poem, often a prayer.','resurrection':'Rising from the dead.','amen':'A way of affirming a prayer or statement, meaning “so be it” or “truly”.'}
function passage(s){return s.v.map(v=>v[1]).join(' ')}
const lenses=`Watch how God’s promises pass from one generation to the next.|Look for what freedom means after slavery in Egypt.|Notice which instructions deal with worship and which deal with neighbours.|Watch how the people respond when the road gets difficult.|Listen for what Moses asks Israel to remember.|Track the promises the people carry into the land.|Look for a cycle of trouble, cries for help and rescue.|Watch who takes a risk to care for someone else.|Compare what people expect of a king with what God asks.|Notice the effects of David’s decisions on his family.|Watch how worship and political power intersect.|Follow what happens when rulers ignore the prophets.|Look for the family connections that lead to David.|Notice how each king treats the temple.|What does it take to rebuild a community after exile?|Watch how Nehemiah responds to opposition.|Notice when speaking up becomes dangerous.|Listen for the difference between Job’s questions and his friends’ answers.|What emotion would you hear if this were sung aloud?|Look for a contrast between two ways to live.|What does the writer find temporary or hard to hold on to?|Notice how the lovers describe one another through nature.|Listen for shifts between warning and hope.|Notice the cost of delivering an unwelcome message.|What does grief sound like after the loss of a city?|Which images would be hardest to forget?|Watch for choices between fitting in and staying faithful.|How does the language of family express love and betrayal?|Look for images of loss and renewal.|Who suffers when powerful people act unfairly?|What does pride prevent people from seeing?|Whom does Jonah want God to show mercy to?|What does justice look like in daily life?|Listen for how the fall of a violent city is described.|What questions does the prophet bring to God?|Notice when warnings give way to singing.|Which priorities does the prophet challenge?|Picture the symbols that appear in the visions.|Listen for questions and replies between God and the people.|Look for links between Jesus and earlier Scripture.|Who recognises Jesus, and who is still trying to understand him?|Notice whom Jesus makes time for.|Watch for images of light, water, bread and life.|Follow how the message travels from city to city.|How does Paul connect faith with how people treat each other?|Which disagreements are dividing this community?|Notice when weakness becomes a source of strength.|What does Paul mean by freedom?|Look for images of different people belonging together.|What gives Paul joy in difficult circumstances?|What does this letter claim about Jesus?|Listen for encouragement offered to a young community.|What fears about the future are being addressed?|What qualities matter in a leader?|What does Paul want Timothy to keep doing?|How are beliefs meant to show up in conduct?|Who is being asked to welcome whom?|Look for comparisons between Jesus and earlier forms of worship.|What would acting on these words look like?|How does the letter encourage people facing hardship?|What warnings does the writer give about teachers?|How can love be seen in action?|How does the writer connect truth and love?|Who offers hospitality and who refuses it?|What is this community asked to protect?|Notice recurring symbols and listen for songs of hope.`.split('|')
Object.assign(paths,{cross:'M12 1v22M5 8h14',menu:'M3 5h18M3 12h13M3 19h18',pen:'M4 21l5-1L21 8l-5-5L4 15zM13 6l5 5M4 15l5 5',head:'M3 15v-3a9 9 0 0118 0v3M3 14h4v7H5q-2 0-2-2zM21 14h-4v7h2q2 0 2-2z',font:'M2 18l6-14 6 14M4 13h8M21 18v-7q0-3-5-1M21 13q-7-1-5 4 2 2 5-1'})
let part=0,leaves=[],anim=null,drag=null,player=new Audio(),trackKey='',resizeTimer
const $=q=>document.querySelector(q),spread=()=>$('.spread'),wide=()=>matchMedia('(min-width:761px) and (aspect-ratio > 1/1)').matches
function home(){read(data.at,data.leaf||0)}
function art(s){return s.b===40?'plate.webp':picture(s)}
function front(s){return '<div class="paper left"><div class=roman>'+(s.b>=39?'New':'Old')+' Testament</div><div class=engraving style="background-image:url('+art(s)+')"></div><div class=caption>'+(s.b>=39&&s.b<43?'The Gospel according to':'The book of')+'</div><h1>'+s.name+'</h1><div class=orn>✦</div><div class=roman>Chapter '+(s.c+1)+'</div></div>'}
function leaf(s,n){return '<div class=leaf><button aria-label="Save passage" aria-pressed="'+data.saved.includes(s.id)+'" onclick="markPage()" class="ribbon '+(data.saved.includes(s.id)?'pinned':'')+'">'+I(data.saved.includes(s.id)?'tick':'cross')+'</button>'+btn(s.ref,'chapter('+s.b+','+s.c+')','folio')+(!n?'<div class=mini style="background-image:url('+art(s)+')"></div><h2>'+esc(s.title)+'</h2><div class=orn>✦</div>':'')+'<div class=prose></div><div class=pagebar></div></div>'}
function paginate(s){
let probe=document.createElement('div');probe.className='paper ghost';probe.style.width=$('.right').offsetWidth+'px';spread().append(probe)
let pieces=[]
for(let [v,t,f,h] of s.v){
 if(h)pieces.push(...esc(h).replace(/\+ (\d+:0)/,' · Note $1').split(' ').map(x=>'<em>'+x+'</em>'),'<br>');let prefix='<sup>'+v+'</sup>'
 let list=(t||'['+f.join(' ')+']').split(' ').map(esc)
 if(v===1&&/^[A-Z]/.test(list[0])){prefix=prefix.replace('<sup>1</sup>','');list[0]='<span class=cap>'+list[0][0]+'</span>'+list[0].slice(1)}
 list[0]=prefix+list[0];pieces.push(...list)
}
let out=[]
while(pieces.length){
probe.innerHTML=leaf(s,out.length)
let box=probe.querySelector('.prose')
let lo=0,hi=pieces.length
while(lo<hi){let mid=Math.ceil((lo+hi)/2);box.innerHTML=pieces.slice(0,mid).join(' ');if(box.scrollHeight>box.clientHeight+1)hi=mid-1;else lo=mid}
if(!lo){probe.querySelectorAll('.mini,h2,.orn').forEach(el=>el.remove());box.innerHTML=pieces[0];lo=1}
let count=Math.max(1,lo)
if(count<pieces.length&&count>12){let limit=Math.ceil(count*.7);if(pieces.length-count<count*.24) count=Math.ceil(pieces.length*.64);for(let j=count;j>=Math.min(limit,count-3);j--){if(/[.!?][”’]?$/.test(pieces[j-1])){count=j;break}}}
box.innerHTML=pieces.splice(0,count).join(' ');out.push(probe.innerHTML)
}
probe.remove()
return out}
function fill(el,s,n,list){
el.innerHTML=list[n]
let last=n===list.length-1
el.querySelector('.pagebar').innerHTML='<button aria-label="Previous page" onclick="turn(-1)" '+(!s.id&&!n?'disabled':'')+'>'+I('back')+'</button>'+(last?btn(I(data.won[s.id]?'tick':'star')+(data.won[s.id]?'Replay challenge':'Story challenge'),'challenge()','test'):'<span>Page '+(n+1)+' of '+list.length+'</span>')+btn(I('next'),'turn(1)','','Next page')}
function tools(){return '<div class=tools>'+[['head','Listen','listen()'],['book','Guide','explain()'],['pen','Notes','notes()'],['star','Challenge','challenge()']].map(([ic,t,a])=>btn(I(ic)+'<span>'+t+'</span>',a,'',t)).join('')+'</div>'}
function read(i,n=0){
let s=sc[i];anim=null;drag=null;data.at=i;data.started=true;modal.close()
if(trackKey&&trackKey!==s.b+'-'+s.c)stop()
nav.innerHTML='';tab=-1;app.className='reader'
app.innerHTML='<header>'+btn(I('menu')+'<span>Contents</span>','contents()','','Contents')+'<div class=brand>'+I('cross')+'The Way</div>'+btn(I('font'),'settings()','','Reading settings')+'</header><div class=binding><div class=spread>'+front(s)+'<div class="paper right"></div></div></div>'+tools()
leaves=paginate(s);part=Math.min(n,leaves.length-1);fill($('.right'),s,part,leaves);data.leaf=part;save();bind();statusAudio();scrollTo(0,0)}
function contents(){let s=here();pop('The Way','<div class=eyebrow>Holy Bible · World English Bible</div>'+btn(I('book')+' Browse & search the Bible','library('+(s.b>=39?1:0)+')','line row')+btn(I('path')+' '+s.name+' · Chapters','book('+s.b+')','line row')+btn(I('save')+' My journal · '+stars()+' stars','journal()','line row')+btn(I('help')+' New to the Bible?','guide()','line row')+'<div class=bar><h3>'+s.name+' '+(s.c+1)+'</h3><small>Reading trail</small></div>'+trail(s))}
function settings(){pop('Reading settings','<p>Text size</p><div class=flex>'+[18,21,24,27].map(v=>btn(v+' pt','size('+v+')','pill '+(data.size===v?'selected':''))).join('')+'</div><p>Swipe sideways or use the arrows to turn a page. Tap the ribbon to save a passage.</p>'+btn((data.still?'Enable':'Disable')+' page animation','data.still=!data.still;save();settings()','choice')+btn('Return to reading','modal.close()','primary'))}
function size(v){data.size=v;document.body.style.setProperty('--size',v+'px');read(data.at,0)}
function markPage(){let i=data.at;data.saved=data.saved.includes(i)?data.saved.filter(x=>x!==i):[i,...data.saved];save();fill($('.right'),here(),part,leaves=paginate(here()))}
function notes(){let s=here();pop('My notes','<p class=eyebrow>'+s.ref+'</p><textarea class=notes placeholder="What stood out to you?" aria-label="Reflection" oninput="writeNote(this.value)"></textarea><small>Saved on this device as you type.</small>'+btn('Done','modal.close()','primary'));$('.notes').value=data.notes?.[s.id]||''}
function writeNote(t){data.notes??={};if(t.trim())data.notes[data.at]=t;else delete data.notes[data.at];save()}
function noteList(){let a=Object.keys(data.notes||{});return a.length?'<h2>Reflections</h2>'+a.map(i=>btn('<span>'+sc[i].ref+'<small style="overflow-wrap:anywhere">'+esc(data.notes[i])+'</small></span>','read('+i+');notes()','line row')).join(''):''}
function explain(){let s=here()
let gloss=Object.keys(words).filter(k=>new RegExp('\\b'+k+(k==='sin'?'s?\\b':''),'i').test(passage(s))).map(k=>'<p><b>'+({bapti:'Baptism',repent:'Repentance'}[k]||k)+'</b> · '+words[k]+'</p>').join('')
pop('Reading guide','<div class=eyebrow>'+s.ref+'</div><p>'+lenses[s.b]+'</p>'+(gloss?'<h3>Words to know</h3>'+gloss:'')+s.v.map(([n,t,f])=>f.length?'<p><b>Verse '+n+'</b><br>'+f.map(esc).join('<br>')+'</p>':'').join('')+btn('New to the Bible?','guide()','text'))}
function prepare(d){
if(anim||!spread())return
let n=part+d,i=data.at,L=leaves
if(n<0||n>=L.length){i+=d;if(!sc[i])return;L=paginate(sc[i]);n=d>0?0:L.length-1}
let s=sc[i],old=$('.right'),w=old.offsetWidth,layer=document.createElement('div');layer.className='turn'
let next=old.cloneNode(false);fill(next,s,n,L)
let pageA=d>0?old:next,pageB=d>0?front(s):$('.left').outerHTML
let strips=[],N=12
for(let j=0;j<N;j++){
let block=document.createElement('div');block.className='strip';block.style.width=w/N+1+'px'
block.innerHTML=pageA.outerHTML+pageB+'<div class=shade></div>'
for(let node of [...block.children].slice(0,2)){node.style.width=w+'px';node.style.display='block';node.style.left=-j*w/N+'px'}
block.children[1].style.transform='scaleX(-1)';block.children[1].style.display='none';block.children[1].style.padding='0'
strips.push(block);layer.append(block)}
if(d>0)old.replaceWith(next)
layer.inert=true;spread().append(layer);anim={d,i,n,L,w,layer,strips,p:0};paint(0)}
function paint(p){
let {d,w,strips}=anim;anim.p=p
let a=d>0?p:1-p,x=$('.right').offsetLeft,z=0,step=w/strips.length
for(let j=0;j<strips.length;j++){
let angle=Math.PI*a+Math.sin(a*Math.PI)*(.52-j*.094)
let node=strips[j],reverse=angle>Math.PI/2
node.style.transform='translate3d('+x+'px,0,'+z+'px) rotateY('+(-angle)+'rad)'
node.children[0].style.display=reverse?'none':'block';node.children[1].style.display=reverse?'flex':'none'
node.lastChild.style.background='rgba(64,29,4,'+(.24*Math.sin(angle))+')'
x+=step*Math.cos(angle);z+=step*Math.sin(angle)}
}
function settle(commit){
let A=anim;if(!A||A.busy)return;A.busy=true
let start=performance.now(),base=A.p,duration=data.still||matchMedia('(prefers-reduced-motion: reduce)').matches?0:Math.max(150,640*Math.abs(Number(commit)-base))
function frame(t){if(anim!==A)return;let r=duration?Math.min(1,(t-start)/duration):1;paint(base+(Number(commit)-base)*(.5-.5*Math.cos(Math.PI*r)))
if(r<1)requestAnimationFrame(frame);else read(commit?A.i:data.at,commit?A.n:part)}
requestAnimationFrame(frame)}
function turn(d){if(anim)return;if(d>0&&part===leaves.length-1&&data.at===sc.length-1)return journal();prepare(d);settle(true)}
function bind(){let box=spread()
box.onpointerdown=e=>{if(anim||!e.isPrimary||e.target.closest('button'))return;drag={x:e.clientX,y:e.clientY};box.setPointerCapture(e.pointerId)}
box.onpointermove=e=>{if(!drag)return;let dx=drag.x-e.clientX;if(!anim&&Math.abs(e.clientY-drag.y)>Math.max(14,Math.abs(dx))){drag=null;return}
if(!anim&&Math.abs(dx)>8)prepare(Math.sign(dx))
if(anim&&!anim.busy){let p=Math.min(.98,Math.max(0,dx*anim.d/anim.w));if(data.still||matchMedia("(prefers-reduced-motion: reduce)").matches)anim.p=p;else paint(p)}}
box.onpointerup=()=>{if(drag&&anim)settle(anim.p>.16);drag=null}
box.onpointercancel=()=>{if(drag)settle(false);drag=null}}
addEventListener('keydown',e=>{if(!spread()||modal.open)return;if(e.key==='ArrowRight')turn(1);if(e.key==='ArrowLeft')turn(-1)})
addEventListener('resize',()=>{clearTimeout(resizeTimer);resizeTimer=setTimeout(()=>{if(spread()&&!modal.open)home()},180)})
function stop(){player.pause();statusAudio()}
function clock(v){return Math.floor(v/60)+':'+String(Math.floor(v%60)).padStart(2,'0')}
function statusAudio(){let on=!player.paused;if($('[aria-label=Listen] span'))$('[aria-label=Listen] span').innerText=on?'Playing':'Listen'
if($('#play')){$('#play').innerText=on?'Pause':'Play';$('#elapsed').innerText=clock(player.currentTime)+' / '+clock(player.duration||0);$('#seek').max=player.duration||0;$('#seek').value=player.currentTime}}
player.ontimeupdate=player.onpause=player.onplay=player.ondurationchange=statusAudio
player.onerror=()=>{if($('#audmsg'))$('#audmsg').textContent='Recording unavailable. Check your connection or open the source below.'}
function toggleAudio(){if(!player.paused)return stop();player.play().catch(()=>{if($('#audmsg'))$('#audmsg').innerText='Unable to play. Check your connection and try again.'})}
function listen(){
let s=here(),key=s.b+'-'+s.c,src='https://ebible.org/eng-web/audio/'+recordings[s.b][s.c],opening=key==='40-0',fresh=trackKey!==key
if(fresh){trackKey=key;player.src=opening?'chapel.mp3':src;player.playbackRate=data.rate||1}
pop('Listen to '+s.name+' '+(s.c+1),'<div class=eyebrow>Winfred W. Henson '+(opening?'· Chapel edition':'')+'</div><p id=audmsg>Full chapter · The recorded World English Bible may differ slightly from the updated text.</p><input id=seek type=range min=0 max=100 value=0 aria-label="Seek" oninput="player.currentTime=Number(this.value)"><center id=elapsed></center><div class="soundrow bar">'+btn('−15 s','player.currentTime=Math.max(0,player.currentTime-15)')+'<button class=primary id=play onclick="toggleAudio()">Play</button>'+btn('+15 s','player.currentTime+=15')+'</div><div class=soundrow>'+[.85,1,1.15].map(r=>btn(r+'×','speed('+r+',this)','pill '+((data.rate||1)===r?'selected':''))).join('')+'</div>'+btn('Read along','modal.close()','primary')+'<p><a href="'+src+'" target="_blank" rel=noopener>Original recording ↗</a></p>')
statusAudio();if(fresh||player.paused)toggleAudio()}
function speed(r,b){data.rate=r;save();player.playbackRate=r;b.parentNode.querySelectorAll('button').forEach(x=>x.classList.toggle('selected',x===b))}
const prompts=[
['You’re by the Jordan. What does John say the one coming after him will baptise people with?','The Holy Spirit','Water','Oil',8],
['When Jesus comes out of the water, what does the Spirit descend like?','A dove','A cloud','A flame',10],
['How long is Jesus in the wilderness?','Forty days','Seven days','Three days',13],
['What are Simon and Andrew doing when Jesus calls them?','Casting a net','Repairing a boat','Collecting taxes',16],
['Why are people astonished by Jesus’ teaching?','He teaches with authority','He speaks in riddles','He reads from a scroll',22],
['What does Jesus do for Simon’s mother-in-law?','Takes her hand and raises her up','Gives her water','Calls for a doctor',31],
['Why does Jesus go to a deserted place early in the morning?','To pray','To fish','To meet a crowd',35],
['Who does Jesus tell the healed man to show himself to?','The priest','The governor','The fishermen',44]]
function quiz(s){
if(s.id<8)return prompts[s.id]
let lines=s.v.filter(v=>v[1].length>12)
if(lines.length>=3&&s.id%2===0){
let picks=[lines[0],lines[Math.floor(lines.length/2)],lines.at(-1)]
let excerpts=picks.map(v=>esc(v[1].split(' ').slice(0,10).join(' '))+(v[1].split(' ').length>10?'…':''))
if(new Set(excerpts).size===3)return ['Which of these comes first in this passage?',...excerpts,picks[0][0]]
}
let v=s.v.reduce((a,b)=>a[1].length>b[1].length?a:b),t=v[1]||v[2].join(' '),matches=[...t.matchAll(/[A-Za-z]{4,}/g)].sort((a,b)=>b[0].length-a[0].length),m=matches[0]
if(!m)return ['Which book did you just read?',s.name,B[(s.b+1)%66][0],B[(s.b+2)%66][0],v[0]]
let alternatives=[...new Set(passage(s).match(/[A-Za-z]{4,}/g)||[])].filter(x=>!t.toLowerCase().includes(x.toLowerCase()))
let options=[...alternatives,...['valley','witness','fields','silence'].filter(x=>x!==m[0].toLowerCase())]
return ['Fill the gap in verse '+v[0]+'<p class=verse>'+esc(t.slice(0,m.index))+' ____ '+esc(t.slice(m.index+m[0].length))+'</p>',m[0],options[0],options.find(x=>x.toLowerCase()!==options[0].toLowerCase()),v[0]]}
function challenge(){stop();let q=quiz(here());pop('Story challenge','<p>'+q[0]+'</p>'+[1,2,3].sort(()=>Math.random()-.5).map(k=>btn(q[k],'answer('+k+',this)','choice')).join('')+'<div id=feedback></div>'+btn('Read again','modal.close()','text'))}
function answer(k,el){let s=here(),q=quiz(s),v=s.v.find(v=>v[0]===q[4]);if(k!==1){el.disabled=true;document.querySelector('#feedback').innerText='Try again. Look at verse '+q[4]+'.';return}
let replay=data.won[s.id];if(!replay)data.won[s.id]=new Date().toDateString();save()
pop(replay?'That’s right!':'You earned a star!',I('star')+' <b>'+stars()+' total</b><p>'+s.name+' '+(s.c+1)+':'+v[0]+'</p><div class=verse>'+esc(v[1]||v[2].join(' '))+'</div>'+(ids(s).every(i=>data.won[i])?'<div class=banner>Chapter complete!</div>':'')+btn('Continue '+I('go'),'advance()','primary')+btn('Finish for now','rest()','text'))}
function rest(){if(data.at<sc.length-1)data.at++;data.leaf=0;save();home()}
function advance(){if(data.at===sc.length-1)return journal();let s=here(),n=sc[data.at+1];if(s.b===n.b&&s.c===n.c){modal.close();part=leaves.length-1;return turn(1)};pop('Next on the trail','<div class=scene style="background-image:url('+picture(n)+')"></div><h3>'+n.name+' '+(n.c+1)+'</h3>'+btn('Start chapter','read('+n.id+')','primary')+btn('Finish for now','rest()','text'))}
function item(s){return btn('<span class=listpic style="background-image:url('+picture(s)+')"></span><span class=grow>'+s.ref+'<small>'+esc(passage(s).slice(0,75))+'…</small></span>'+I('next'),'read('+s.id+')','line row')}
function library(which=side){side=which;page(topbar()+'<h1>Explore the Bible</h1><input type=search placeholder="Search books, verses or words" aria-label="Search Scripture" oninput="search(this.value)"><div class="flex wrap">'+['Old Testament','New Testament'].map((x,i)=>btn(x,'library('+i+')','pill '+(which===i?'selected':''))).join('')+'</div><div id=results></div>',1);search('')}
function search(q){q=q.trim().toLowerCase();let out='',matches=[];B.forEach(([name,C],b)=>{if(q?name.toLowerCase().includes(q):Number(b>=39)===side)out+=btn('<span class=grow>'+name+'</span><small>'+C.length+' ch.</small>'+I('next'),'book('+b+')','line row')})
if(q){for(let s of sc){let key=(s.name+' '+(s.c+1)+':').toLowerCase();if(s.v.some(v=>key+v[0]===q)||key.slice(0,-1)===q||passage(s).toLowerCase().includes(q))matches.push(s)}
out+='<p>'+matches.length+' matching passages</p><div id=hits></div>'}
document.querySelector('#results').innerHTML=out;if(q){let hits=document.querySelector('#hits');function more(){hits.querySelector('.primary')?.remove();hits.insertAdjacentHTML('beforeend',matches.splice(0,30).map(item).join(''));if(matches.length){let b=document.createElement('button');b.className='primary';b.innerText='More results';b.onclick=more;hits.append(b)}}more()}}
function book(b){side=Number(b>=39);page(topbar()+btn(I('back')+' All books','library()','back')+'<h1>'+B[b][0]+'</h1><p>Choose a chapter. Green chapters have all stars.</p><div class=grid>'+chap[b].map((a,c)=>btn(c+1,'chapter('+b+','+c+')',a.every(i=>data.won[i])?'read':'')).join('')+'</div>',1)}
function chapter(b,c){let s=sc[chap[b][c][0]];page(topbar()+btn(I('back')+' Chapters','book('+b+')','back')+'<h1>'+s.name+' '+(c+1)+'</h1>'+trail(s),1)}
function journal(){let n=chap.flat().filter(a=>a.every(i=>data.won[i])).length
page(topbar()+'<h1>My journal</h1>'+daily()+noteList()+'<div class=box><h3>'+stars()+' / '+sc.length+' stars</h3><p>'+n+' of 1,189 chapters complete</p>'+btn('Find next unearned star','read(Math.max(0,sc.findIndex(s=>!data.won[s.id])))','text')+'</div><h2>Saved passages</h2>'+(data.saved.length?data.saved.map(i=>item(sc[i])).join(''):'<p>Tap the ribbon while reading to save a passage here.</p>')+'<small>Progress is stored on this browser and device.</small>',2)}
async function openBible(){try{
let pieces=await Promise.all(Array.from({length:8},async(_,i)=>{let res=await fetch('text'+i+'.bin');if(!res.ok)throw Error(res.status);return res.arrayBuffer()}))
B=await new Response(new Blob(pieces).stream().pipeThrough(new DecompressionStream('gzip'))).json()
await document.fonts.load('21px Scripture').catch(()=>{});build();document.body.style.setProperty('--size',data.size+'px');home()
}catch(e){console.error(e);app.innerHTML='<h1>Couldn’t open the Bible</h1>Check your connection and use an up-to-date browser.'+btn('Try again','location.reload()','primary')}}
openBible()
