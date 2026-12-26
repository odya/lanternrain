const app=document.querySelector('main'),nav=document.querySelector('nav'),modal=document.querySelector('dialog')
const paths={
sun:'M2 17h20M5 21h14M6 14a6 6 0 0112 0M12 2v3M3 6l2 2M21 6l-2 2M1 12h2M21 12h2',
book:'M12 6Q7 3 2 5v15q5-2 10 1 5-3 10-1V5q-5-2-10 1v15',
path:'M3 20h11a3 3 0 000-6H8a3 3 0 010-6h4M18 13s-4-5-4-7a4 4 0 018 0c0 2-4 7-4 7zM18 6h.1',
star:'M12 2l3 6.5 7 1-5 5 1 7-6-3.5-6 3.5 1-7-5-5 7-1z',
save:'M6 3h12v18l-6-4-6 4z',next:'M9 6l6 6-6 6',go:'M3 12h17m-7-7 7 7-7 7',back:'M15 6l-6 6 6 6',tick:'M4 12l5 5L20 6',close:'M6 6l12 12M6 18L18 6',sound:'M3 9h4l5-5v16l-5-5H3zM16 8q4 4 0 8M19 5q7 7 0 14',help:'M22 12a10 10 0 11-20 0 10 10 0 0120 0M9 9a3 3 0 116 0c0 3-3 2-3 5M12 17h.1'}
const I=k=>'<svg aria-hidden="true" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round" fill="'+(k==='star'?'#ffd17b':'none')+'"><path d="'+paths[k]+'"/></svg>'
const btn=(s,a,c='',label='')=>'<button class="'+c+'" onclick="'+a+'" '+(label?'aria-label="'+label+'"':'')+'>'+s+'</button>',esc=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
let B,sc=[],chap=[],data=JSON.parse(localStorage.getItem('way4')||localStorage.getItem('way1')||'null')||{at:0,won:{},saved:[],size:21},tab=0,side=0,speech,day=new Date().toDateString()
const save=()=>localStorage.setItem(guided?'way5':'way4',JSON.stringify(data)),stars=()=>Object.keys(data.won).length
const order=Array.from({length:66},(_,i)=>i),oldOrder=[40,41,42,39,...Array.from({length:23},(_,i)=>43+i),...Array.from({length:39},(_,i)=>i)]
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
let title=b===40&&!c?mark[ids.length]:b===0&&!c?['Light and darkness','The expanse','Land and seas','Plants and trees','Lights in the sky','The fourth and fifth days','Creatures of the sea','Animals on land','In God’s image','A blessing','The sixth day'][ids.length]:null
let id=sc.length;sc.push({id,b,c,v,ref,name,title:title||name+' '+(c+1),part:ids.length});ids.push(id);start=end
}
})}}
const here=()=>sc[data.at],ids=s=>chap[s.b][s.c],picture=s=>s.b===40&&!s.c&&s.part<2?'4.webp':s.b===0&&s.c<3?'0.webp':s.b<5?'1.webp':s.b>=17&&s.b<22?'3.webp':s.b<39?'2.webp':s.b<43?'sea.webp':'5.webp'
function page(html,t=-1){anim=null;app.className="";stop();window.world?.pause();modal.close();app.innerHTML=html;tab=t;nav.innerHTML=t<0?'':['Read','Bible','Journal'].map((x,i)=>btn(I(['path','book','save'][i])+x,['home()','library()','journal()'][i],i===t?'on':'')).join('');scrollTo(0,0)}
function pop(title,s){window.world?.pause();modal.innerHTML='<div class=bar><h2>'+title+'</h2>'+btn(I('close'),'modal.close()','circle','Close')+'</div>'+s;modal.showModal();modal.scrollTop=0}
function topbar(){return '<header>'+btn(I('sun')+'The Way','home()')+'<div class=flex>'+btn(I('star')+stars(),'journal()','pill gold','View stars')+btn(I('help'),'guide()','circle','Beginner guide')+'</div></header>'}
function guide(){pop('New to the Bible?',`<p>The Bible is a collection of books. A <b>testament</b> means a covenant, a solemn promise or commitment.</p><h3>Old Testament</h3><p>These 39 books tell of creation, God’s promises to Abraham and his descendants, and Israel’s history. They also contain laws, poetry, wisdom and the words of prophets.</p><h3>New Testament</h3><p>These 27 books begin with four accounts of Jesus’ life, teachings, death and resurrection. They continue with the early church, letters and Revelation.</p><p><b>Where do I start?</b> Mark is the shortest Gospel (account of the good news about Jesus). Mark 1:3 means book of Mark, chapter 1, verse 3.</p><p>The guided path opens with Mark, Luke and Acts. The menu also has a printed order option, from Genesis through Revelation. You can start with any book. Tap a miniature to see the verses it illustrates.</p><p>Read aloud or silently, then try the challenge for a star. You can pass and come back. Your place, stars and saved passages stay in this browser.</p><small>Full verse text of the 66-book Protestant edition of the <a href="https://ebible.org/engwebp/">World English Bible Updated</a>, public domain. Other traditions include additional books. Illustrations, titles and game prompts are guides, separate from the translation.</small>`+btn('Start with Mark','read(chap[40][0][0])','primary')+btn('Start with Genesis','read(chap[0][0][0])','primary'))}
function trail(s){return '<div class=trail>'+ids(s).map((i,k)=>btn('<span class=node>'+(data.won[i]?I('tick'):k+1)+'</span><span class=grow>'+esc(sc[i].title===s.name+' '+(s.c+1)?'Passage '+(k+1):sc[i].title)+'<small>'+sc[i].ref+'</small></span>'+I('next'),'read('+i+')','line '+(data.won[i]?'done':i===data.at?'active':''))).join('')+'</div>'}
function daily(){let n=Object.values(data.won).filter(x=>x===new Date().toDateString()).length;return '<div class=box><div class=flex>'+I('star')+'<b>Today’s quest</b></div><p>'+(n>=3?'Quest complete! '+n+' stars earned today.':'Earn 3 stars at your own pace.')+'</p><div class=track><div style="width:'+Math.min(100,n*100/3)+'%"></div></div>'+Math.min(3,n)+' / 3 stars</div>'}
const words={'Good News':'The Gospel, the message about Jesus and what God has done through him.','Christ':'A title meaning “anointed one”, equivalent to Messiah.','bapti':'Baptism is a washing with water. In Mark 1, John calls people to turn back to God.','repent':'To turn away from wrongdoing and back to God.','prophet':'Someone who speaks a message from God.','disciple':'A student who follows a teacher and learns their way of life.','synagogue':'A Jewish place of gathering for prayer and the reading of Scripture.','Sabbath':'The weekly day of rest, the seventh day in the Jewish week.','parable':'A short story or comparison used to teach.','covenant':'A solemn commitment that binds people in a relationship.','Pharisee':'A member of a Jewish movement devoted to interpreting and living out the law.','apostle':'Someone sent out on a mission.','grace':'A gift of kindness or favour freely given.','righteous':'Acting rightly and faithfully in relation to God and others.','wilderness':'A remote, sparsely inhabited place.','Yahweh':'God’s personal name in the Hebrew Scriptures, often printed as LORD in English Bibles.','sin':'Thoughts, actions or omissions that go against God’s will.','angel':'A messenger from God.','Gentile':'A person who is not Jewish.','Israel':'The name given to Jacob, also used for his descendants and their nation.','psalm':'A sacred song or poem, often a prayer.','resurrection':'Rising from the dead.','amen':'A way of affirming a prayer or statement, meaning “so be it” or “truly”.'}
function passage(s){return s.v.map(v=>v[1]).join(' ')}
const lenses=`Watch how God’s promises pass from one generation to the next.|Look for what freedom means after slavery in Egypt.|Notice which instructions deal with worship and which deal with neighbours.|Watch how the people respond when the road gets difficult.|Listen for what Moses asks Israel to remember.|Track the promises the people carry into the land.|Look for a cycle of trouble, cries for help and rescue.|Watch who takes a risk to care for someone else.|Compare what people expect of a king with what God asks.|Notice the effects of David’s decisions on his family.|Watch how worship and political power intersect.|Follow what happens when rulers ignore the prophets.|Look for the family connections that lead to David.|Notice how each king treats the temple.|What does it take to rebuild a community after exile?|Watch how Nehemiah responds to opposition.|Notice when speaking up becomes dangerous.|Listen for the difference between Job’s questions and his friends’ answers.|What emotion would you hear if this were sung aloud?|Look for a contrast between two ways to live.|What does the writer find temporary or hard to hold on to?|Notice how the lovers describe one another through nature.|Listen for shifts between warning and hope.|Notice the cost of delivering an unwelcome message.|What does grief sound like after the loss of a city?|Which images would be hardest to forget?|Watch for choices between fitting in and staying faithful.|How does the language of family express love and betrayal?|Look for images of loss and renewal.|Who suffers when powerful people act unfairly?|What does pride prevent people from seeing?|Whom does Jonah want God to show mercy to?|What does justice look like in daily life?|Listen for how the fall of a violent city is described.|What questions does the prophet bring to God?|Notice when warnings give way to singing.|Which priorities does the prophet challenge?|Picture the symbols that appear in the visions.|Listen for questions and replies between God and the people.|Look for links between Jesus and earlier Scripture.|Who recognises Jesus, and who is still trying to understand him?|Notice whom Jesus makes time for.|Watch for images of light, water, bread and life.|Follow how the message travels from city to city.|How does Paul connect faith with how people treat each other?|Which disagreements are dividing this community?|Notice when weakness becomes a source of strength.|What does Paul mean by freedom?|Look for images of different people belonging together.|What gives Paul joy in difficult circumstances?|What does this letter claim about Jesus?|Listen for encouragement offered to a young community.|What fears about the future are being addressed?|What qualities matter in a leader?|What does Paul want Timothy to keep doing?|How are beliefs meant to show up in conduct?|Who is being asked to welcome whom?|Look for comparisons between Jesus and earlier forms of worship.|What would acting on these words look like?|How does the letter encourage people facing hardship?|What warnings does the writer give about teachers?|How can love be seen in action?|How does the writer connect truth and love?|Who offers hospitality and who refuses it?|What is this community asked to protect?|Notice recurring symbols and listen for songs of hope.`.split('|')
Object.assign(paths,{cross:'M12 1v22M5 8h14',menu:'M3 5h18M3 12h13M3 19h18',pen:'M4 21l5-1L21 8l-5-5L4 15zM13 6l5 5M4 15l5 5',head:'M3 15v-3a9 9 0 0118 0v3M3 14h4v7H5q-2 0-2-2zM21 14h-4v7h2q2 0 2-2z',font:'M2 18l6-14 6 14M4 13h8M21 18v-7q0-3-5-1M21 13q-7-1-5 4 2 2 5-1'})
let part=0,leaves=[],anim=null,drag=null,player=new Audio(),trackKey='',resizeTimer
const $=q=>document.querySelector(q),spread=()=>$('.spread'),wide=()=>matchMedia('(min-width:761px) and (aspect-ratio > 1/1)').matches
// Keep the legacy coordinates intact for readers with an older tab open.
function migrate(){
 if(localStorage.getItem('way4')||!localStorage.getItem('way1'))return
 let lookup=oldOrder.flatMap(b=>chap[b].flat())
 let remap=obj=>Object.fromEntries(Object.entries(obj||{}).map(([k,v])=>[lookup[k],v]))
 data.at=lookup[data.at]??0;data.won=remap(data.won);data.notes=remap(data.notes);data.saved=data.saved.map(i=>lookup[i]);data.leaf=0
 data.offer=true
}
const guided=localStorage.getItem('wayOrder')!=='printed'
const route=stages.flatMap(x=>x[2])
function storyBuild(){
 sc=[];chap=[]
 for(let b of route){
  chap[b]=[]
  B[b][1].forEach((verses,c)=>{
   const list=chap[b][c]=[],name=B[b][0]
   const chapter=chapterInfo(b,c)
   let scenes=b===40?markScenes[c]:[{...chapter,end:verses.at(-1)[0]}],start=0
   for(let seg of scenes){
    let end=verses.findIndex(x=>x[0]===seg.end)+1
    if(end<=start)throw Error(name+' scene missing')
    let v=verses.slice(start,end),id=sc.length,ref=name+' '+(c+1)+(b===40?':'+v[0][0]+'–'+seg.end:'')
    sc.push({id,b,c,ref,name,v,title:seg.title||ref,lead:seg.lead||(!c?lenses[b]:''),plain:seg.plain,part:list.length})
    list.push(id);start=end
   }
   if(start!==verses.length)throw Error('Incomplete chapter')
  })
 }
}
function findVerse(b,c,v){return chap[b][c].find(i=>sc[i].v.some(row=>row[0]===v))??chap[b][c][0]}
function loadOrder(){
 build();migrate()
 if(!guided)return
 const previous=sc,archive=localStorage.getItem('way5')
 storyBuild()
 if(archive){data=JSON.parse(archive);return}
 let prior=data,loc=previous[prior.at]
 data={at:0,won:{},notes:{},size:prior.size||21,saved:[],noArt:prior.noArt,rate:prior.rate,still:prior.still}
 let dest=k=>{let p=previous[k];return findVerse(p.b,p.c,p.v[0][0])}
 if(prior.started){data.previous=dest(prior.at);data.oldRef=loc.ref}
 for(let k of prior.saved)if(previous[k]&&!data.saved.includes(dest(k)))data.saved.push(dest(k))
 for(let [k,note] of Object.entries(prior.notes||{}))if(previous[k]){
  let j=dest(k);data.notes[j]=[data.notes[j],previous[k].ref+' — '+note].filter(Boolean).join('\n\n')
 }
 for(let [k,when] of Object.entries(prior.won))if(previous[k]&&sc[dest(k)].ref===previous[k].ref)data.won[dest(k)]=when
}
function swapMode(){
 localStorage.setItem('wayOrder',guided?'printed':'guided');location.reload()
}
function readingOrder(){
 const b=here().b
 let rows=stages.map(([title,why,books],j)=>'<details class="route" '+(books.includes(b)?'open':'')+'><summary>'+(j+1)+' · '+title+'</summary><p>'+why+'</p><div class="flex wrap">'+books.map(n=>btn(B[n][0],'read(chap['+n+'][0][0])','pill '+(n===b?'selected':''))).join('')+'</div></details>').join('')
 pop('Reading plan',(guided?'<p>Begin with Jesus in Mark. Luke gives a second account, then Acts follows the same writer into the early church. All 66 books are included once.</p>'+btn('Start at Mark 1','read(0)','primary')+(data.oldRef?btn('Revisit '+data.oldRef,'revisit()','choice'):'')+rows:'<p>The printed order runs from Genesis to Revelation.</p>')+'<p><small>The guided and printed readers keep separate places and journals. You can switch back anytime.</small></p>'+btn(guided?'Switch to printed Bible order':'Switch to guided reading','swapMode()','primary'))
}
function readingText(s){
 let body='',open=false,starts=paragraphs[s.b][s.c]
 for(let [n,t,notes,h] of s.v){
  if(s.b===21){
   let key=(s.c+1)+':'+n
   if(['1:5','8:6'].includes(key))h=''
   if(key==='5:2')h='Beloved'
   if(key==='1:4')t=t.replace('We will be glad','~Friends We will be glad').replace('They are right','~Beloved They are right')
   if(key==='5:1')t=t.replace('Eat, friends!', '~Friends Eat, friends!')
   if(key==='6:13')t=t.replace('Why do you','~Lover Why do you')
   if(key==='8:5')t=t.replace('Under the apple','~Beloved Under the apple')
  }
  let split=h||starts.includes(n)||(!open)||([18,19,21].includes(s.b))||(/^[“‘]/.test(t)&&/[.!?][’”]?$/.test(s.v[s.v.findIndex(x=>x[0]===n)-1]?.[1]||''))
  if(split){if(open)body+='</p>';body+=(h?'<em>'+esc(h)+'</em>':'')+'<p>';open=true}
  let words=esc(t).replace(/~(Beloved|Lover|Friends)/g,'<em>$1</em>')
  body+='<span data-verse="'+n+'"><sup>'+n+'</sup>'+words+'</span> '
  if(!t&&notes.length)body+='<em>'+esc(notes.join(' '))+'</em>'
 }
 return body+'</p>'
}
function storyPage(s){
 let images=pageArt(s,new Map(s.v.map(row=>[row[0],row[1]])))
 let div=document.createElement('div');div.innerHTML=leaf(s,0)
 let content=div.firstChild,box=content.querySelector('.prose')
 content.dataset.images=JSON.stringify(images)
 gallery(content.querySelector('.mini'),images)
 let next=sc[s.id+1]
 let title=content.querySelector('h2'),orn=content.querySelector('.orn'),mini=content.querySelector('.mini')
 let intro=data.only?'':(s.b===40?'<div class=opening><span class=editor>Passage introduction · Commentary</span><p>'+esc(s.lead)+'</p></div>':chapterGuide(s,true))
 let head=data.only?'':'<div class=storyhead>'+mini.outerHTML+title.outerHTML+'</div>'
 let note=s.plain?'<details class="plain"><summary>Passage note · '+s.ref+'</summary><p>'+esc(s.plain)+'</p></details>':''
 let after=data.only?'':orn.outerHTML+note+(s.b===40?chapterGuide(s,true):'')+btn('Optional challenge','challenge()','text')
 box.innerHTML=head+intro+'<div class=source>World English Bible Updated</div><div class=scripture>'+readingText(s)+'</div>'+after+(next?btn('Next · '+esc(data.only?next.ref:next.title)+' '+I('go'),'turn(1)','primary'):btn('Finish reading','journal()','primary'))
 mini.remove();title.remove();orn.remove()
 box.tabIndex=0
 return [div.innerHTML]
}
function setFooter(s,bar){
 let next=sc[s.id+1],back=sc[s.id-1]
 bar.innerHTML=btn(I('back'),'turn(-1)','prev','Previous page')+btn((s.b===40?'Scene '+(s.part+1)+' of '+ids(s).length:'Chapter '+(s.c+1)+' of '+chap[s.b].length),'chapter('+s.b+','+s.c+')','index')+btn((next?'Next':'Finish')+I('next'),'turn(1)','forward','Next page')
 bar.firstChild.disabled=!back
}
function numbers(){data.numbers=!data.numbers;save();app.classList.toggle('numbered',!!data.numbers);settings()}
function resumeStory(){
 if(!guided)return
 let box=$('.right .prose'),s=here()
 if(data.position?.id===s.id)box.scrollTop=data.position.top
 else data.position={id:s.id,top:0}
 if(jumpVerse){let anchor=box.querySelector('[data-verse="'+jumpVerse+'"]');if(anchor){anchor.classList.add('found');box.scrollTop+=anchor.getBoundingClientRect().top-box.getBoundingClientRect().top-20}jumpVerse=null}
 box.onscroll=()=>{if(!box.isConnected||data.at!==s.id)return;data.position={id:s.id,top:box.scrollTop};clearTimeout(scrollTimer);scrollTimer=setTimeout(save,160)}
}
let jumpVerse=null,scrollTimer
addEventListener('pagehide',()=>{if(sc.length)save()})
const labels=['Waters in darkness','Light and darkness','The expanse above the waters','Dry land and seas','Vegetation and fruit trees','Lights in the sky','Life in the sea','Birds in flight','Animals on the land','Humanity in God’s image','Fruit and seed','The river in Eden','The ark on the waters','The rainbow','The stars','A caravan','A path through the wilderness','John speaks by the Jordan','The Spirit descends like a dove','Jesus in the wilderness','Fishermen casting a net','Teaching in the synagogue','Jesus takes her hand','Jesus prays alone','A man kneels before Jesus','A boat in the storm','Loaves and fish','The cross','The open tomb','A burning lamp','Shepherd and flock','The temple','A crown','A scroll','A city gate','An altar','Sword and shield','A vine','Prayer','Instruments','Heads of grain','A river','A mountain','A dove','A tent','A cup and jar','Stone tablets','An olive tree']
const cues=[
 [29,/lamps?|lampstands?/],[43,/doves?/],[46,/tablets?/],[35,/altars?/],[44,/tents?/],[47,/olives?/],[37,/grapes?|vines?|vineyards?/],[39,/lyres?|trumpets?|harps?/],[40,/wheat|barley|grain/],[45,/cups?|jars?|pitchers?/],[30,/sheep|shepherds?|flocks?/],[32,/crowns?|kings?|queens?/],[36,/swords?|shields?/],[38,/pray(?:er|ers|ing|ed|s)?/],[41,/rivers?|streams?/],[42,/mountains?|hills?/],[34,/cit(?:y|ies)|gates?/],[14,/stars?/],[15,/camels?/],[7,/birds?/],[6,/fish(?:es)?/],[8,/cattle|livestock/],[4,/trees?/],[10,/fruit|seeds?/],[16,/wilderness|desert/],[33,/scrolls?|writ(?:e|ten|ing)|letters?|books?/]
]
function scene(b,c,v,text){
 c++
 const ref=b+'-'+c+':'+v
 // Only key a scene to a verse where the depicted detail actually appears.
 if(b===0){
  if(c===1)return [-1,-1,0,1,1,1,2,2,2,3,3,4,4,-1,5,5,5,5,5,-1,7,6,6,-1,8,8,9,9,9,10,8,-1][v]??-1
  if(c===2&&[10,11,13,14].includes(v))return 11
  if((c===7&&[17,18,23].includes(v))||(c===8&&v===1))return 12
  if(c===9&&[13,14,16].includes(v))return 13
  if(c===37&&v===25)return 15
 }
 if(b===40&&c===1){
  return ({3:16,4:17,5:17,7:17,8:17,9:41,10:18,12:19,13:19,16:20,21:21,22:21,27:21,31:22,35:23,39:21,40:24})[v]??-1
 }
 if(b>=39&&b<=42){
  const exact={
   '39-3:3':16,'41-3:4':16,'42-1:23':16,
   '39-3:1':17,'39-3:6':17,'41-3:3':17,'42-1:28':17,
   '39-3:16':18,'41-3:22':18,'42-1:32':18,
   '39-4:1':19,'41-4:1':19,'41-5:16':23,
   '39-4:18':20,'41-5:6':20,'42-21:6':20,
   '39-4:23':21,'39-13:54':21,'40-6:2':21,'41-4:15':21,'41-4:31':21,'42-6:59':21,
   
   '39-14:23':23,'40-6:46':23,'41-6:12':23,'41-9:18':23,
   '39-17:14':24,'40-10:17':24,
   '39-8:24':25,'39-14:24':25,'40-4:37':25,'41-8:23':25,
   '39-14:17':26,'39-14:19':26,'40-6:38':26,'40-6:41':26,'41-9:13':26,'41-9:16':26,'42-6:9':26,
   '39-28:2':28,'39-28:6':28,'40-16:4':28,'40-16:6':28,'41-24:2':28,'41-24:3':28,'42-20:1':28
  }
  if(exact[ref]!==undefined)return exact[ref]
  if(/\bthe temple\b/i.test(text)&&!/(his body|temple of his)/i.test(text))return 31
 }
 if(/\b(crucified|crucifixion|the cross)\b/i.test(text))return 27
 if(/\brainbow\b/i.test(text))return 13
 if(/\blight\b/i.test(text)&&/\bdarkness\b/i.test(text))return 1
 if(/\bJordan\b/.test(text)&&/river|water|bank|cross/i.test(text))return 41
 if(/\bMount [A-Z]/.test(text))return 42
 if(/\bcaravan\b/i.test(text))return 15
 for(let [id,re] of cues){
  if(id===15&&!/\bcamels\b/i.test(text))continue
  if(id===47&&!/olive trees?/i.test(text))continue
  if(id===46&&!/stone/i.test(text))continue
  if(new RegExp('\\b(?:'+re.source+')\\b','i').test(text))return id
 }
 return -1
}

function tile(id){
 let file=['creation','gospel','symbols'][Math.floor(id/16)]
 return '<span aria-hidden="true" class="tile" style="background-image:url('+file+'.webp);background-position:'+((id%4)*100/3)+'% '+(Math.floor(id%16/4)*100/3)+'%"></span>'
}
function pageArt(s,lines){
 let found=[]
 for(let [v,t] of lines){let id=scene(s.b,s.c,v,t);if(id>=0&&!found.some(a=>a.id===id))found.push({id,v})}
 if(!found.length)found=[{id:33,v:lines.keys().next().value,plain:true}]
 return found.slice(0,3)
}
function previewArt(index){
 let leaf=$('.right .leaf'),s=here(),images=JSON.parse(leaf.dataset.images)
 let current=Number.isInteger(index)?images[index]:primaryImage(images)
 let {id,v,plain}=current
 let verse=s.v.find(x=>x[0]===v)
 let switcher=images.length>1?'<div class="moreart">'+images.map((item,j)=>btn(tile(item.id),'previewArt('+j+')',item===current?'highlighted':'',labels[item.id])).join('')+'</div>':''
 pop('On this page','<div class="picture enlarged">'+tile(id)+'</div>'+switcher+'<p class=eyebrow>'+s.name+' '+(s.c+1)+':'+v+'</p>'+(plain?'':'<h3>'+labels[id]+'</h3>')+'<p class=verse>'+esc(verse[1]||verse[2].join(' '))+'</p><small>'+(plain?'The scroll marks a written passage.':(id>=29||s.b!==0&&s.b!==40)?'This symbol illustrates a word or theme in the verse.':'This scene is an artistic interpretation. Details such as clothing and scenery are imagined.')+'</small>'+btn('Back to the page','modal.close()','primary'))
 if(![22,24].includes(id)&&window.world&&!data.noArt&&!matchMedia('(prefers-reduced-motion: reduce)').matches)world.draw($('.enlarged'),id)

}
function gallery(el,images){
 el.innerHTML=images.map(({id})=>tile(id)).join('')
 el.setAttribute('aria-label','View illustrations · '+images.map(x=>labels[x.id]).join(', '))
}

function home(){read(data.at,data.leaf||0)}
function art(s){return s.b===40?'plate.webp':picture(s)}
function front(s){return '<div class="paper left"><div class=roman>'+(s.b>=39?'New':'Old')+' Testament</div><div class=engraving style="background-image:url('+art(s)+')"></div><div class=caption>'+(s.b>=39&&s.b<43?'The Gospel according to':'The book of')+'</div><h1>'+s.name+'</h1><div class=orn>✦</div><div class=roman>Chapter '+(s.c+1)+'</div></div>'}
function leaf(s,n){return '<div class=leaf><button aria-label="Save passage" aria-pressed="'+data.saved.includes(s.id)+'" onclick="markPage()" class="ribbon '+(data.saved.includes(s.id)?'pinned':'')+'">'+I(data.saved.includes(s.id)?'tick':'cross')+'</button>'+btn(s.ref,'chapter('+s.b+','+s.c+')','folio')+'<button class="mini" onclick="previewArt()"></button>'+(!n?'<h2>'+esc(s.title)+'</h2><div class=orn>✦</div>':'')+'<div class=prose></div><div class=pagebar></div></div>'}
function paginate(s){if(guided)return storyPage(s)
let probe=document.createElement('div');probe.className='paper ghost';probe.style.width=$('.right').offsetWidth+'px';spread().append(probe)
let pieces=[],verseIds=[]
for(let [v,t,f,h] of s.v){
 
 if(s.b===21){
 const k=(s.c+1)+':'+v
 if(k==='1:5'||k==='8:6')h=''
 if(k==='5:2')h='Beloved'
 if(k==='1:4')t=t.replace('We will be glad','~Friends We will be glad').replace('They are right','~Beloved They are right')
 if(k==='5:1')t=t.replace('Eat, friends!', '~Friends Eat, friends!')
 if(k==='6:13')t=t.replace('Why do you','~Lover Why do you')
 if(k==='8:5')t=t.replace('Under the apple','~Beloved Under the apple')
 }

 if(h)pieces.push(...esc(h).replace(/\+ (\d+:0)/,' · Note $1').split(' ').map(x=>'<em>'+x+'</em>'),'<br>');let prefix='<sup>'+v+'</sup>'
 let list=(t||'['+f.join(' ')+']').split(' ').map(esc)
 if(v===1&&/^[A-Z]/.test(list[0])){prefix=prefix.replace('<sup>1</sup>','');list[0]='<span class=cap>'+list[0][0]+'</span>'+list[0].slice(1)}
 list[0]=prefix+list[0];pieces.push(...list.map(x=>x.startsWith('~')?'<em>'+x.slice(1)+'</em>':x))
 while(verseIds.length<pieces.length)verseIds.push(v)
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
let nums=verseIds.splice(0,count),chunk=pieces.splice(0,count),lines=new Map()
chunk.forEach((x,k)=>lines.set(nums[k],((lines.get(nums[k])||'')+' '+x.replace(/<sup>.*?<\/sup>|<[^>]+>/g,'')).trim()))
box.innerHTML=chunk.join(' ')
let images=pageArt(s,lines),container=probe.querySelector('.leaf'),mini=probe.querySelector('.mini')
container.dataset.images=JSON.stringify(images)
if(mini&&!data.only)gallery(mini,images)
container.querySelector('.folio').innerText=s.name+' '+(s.c+1)+':'+nums[0]+(nums[0]!==nums.at(-1)?'–'+nums.at(-1):'')
out.push(probe.innerHTML)
}
probe.remove()
return out}
function fill(el,s,n,list){
el.innerHTML=list[n];if(guided)return setFooter(s,el.querySelector('.pagebar'))
let last=n===list.length-1
el.querySelector('.pagebar').innerHTML='<button aria-label="Previous page" onclick="turn(-1)" '+(!s.id&&!n?'disabled':'')+'>'+I('back')+'</button>'+(last&&!data.only?btn(I(data.won[s.id]?'tick':'star')+(data.won[s.id]?'Replay challenge':'Story challenge'),'challenge()','test'):'<span>Page '+(n+1)+' of '+list.length+'</span>')+btn(I('next'),'turn(1)','','Next page')}
function tools(){return '<div class=tools>'+[['head','Listen','listen()'],['book','Guide','explain()'],['pen','Notes','notes()'],['star','Challenge','challenge()']].filter(x=>!data.only||x[1]!=='Challenge').map(([ic,t,a])=>btn(I(ic)+'<span>'+t+'</span>',a,'',t)).join('')+'</div>'}
function read(i,n=0){
let s=sc[i];anim=null;drag=null;data.at=i;data.started=true;modal.close()
if(trackKey&&trackKey!==s.b+'-'+s.c)stop()
nav.innerHTML='';tab=-1;app.className='reader'+(data.only?' only':'')+(guided?' story':'')+(data.numbers?' numbered':'')
app.innerHTML='<header>'+btn(I('menu')+'<span>Contents</span>','contents()','','Contents')+'<div class=brand>'+I('cross')+'The Way</div>'+btn(I('font'),'settings()','','Reading settings')+'</header><div class=binding><div class=spread>'+front(s)+'<div class="paper right"></div></div></div>'+tools()
leaves=paginate(s);part=Math.min(n,leaves.length-1);fill($('.right'),s,part,leaves);data.leaf=part;resumeStory();save();bind();statusAudio();scrollTo(0,0);mountScene()}
function contents(){let s=here();pop('The Way','<div class=eyebrow>Holy Bible · World English Bible Updated</div>'+btn(I('path')+' Reading plan & order','readingOrder()','line row')+btn(I('book')+' Browse & search the Bible','library('+(s.b>=39?1:0)+')','line row')+btn(I('path')+' '+s.name+' · Chapters','book('+s.b+')','line row')+btn(I('save')+' My journal · '+stars()+' stars','journal()','line row')+btn(I('help')+' New to the Bible?','guide()','line row')+'<div class=bar><h3>'+s.name+' '+(s.c+1)+'</h3><small>Reading trail</small></div>'+trail(s))}
function settings(){pop('Reading settings',btn(data.only?'Show illustrations and study notes':'Scripture only','focusText()','choice')+(guided?btn(data.numbers?'Hide verse numbers':'Show verse numbers','numbers()','choice'):'')+btn(data.noArt?'Show animated scenes':'Use still illustrations','data.noArt=!data.noArt;save();settings()','choice')+'<p>Text size</p><div class=flex>'+[18,21,24,27].map(v=>btn(v+' pt','size('+v+')','pill '+(data.size===v?'selected':''))).join('')+'</div><p>Swipe sideways or use the arrows to turn a page. Tap the ribbon to save a passage.</p>'+btn((data.still?'Enable':'Disable')+' page animation','data.still=!data.still;save();settings()','choice')+btn('Return to reading','modal.close()','primary'))}
function size(v){data.size=v;document.body.style.setProperty('--size',v+'px');read(data.at,0)}
function markPage(){let i=data.at;data.saved=data.saved.includes(i)?data.saved.filter(x=>x!==i):[i,...data.saved];save();let el=$('.right .ribbon');el.classList.toggle('pinned',data.saved.includes(i));el.innerHTML=I(data.saved.includes(i)?'tick':'cross');el.setAttribute('aria-pressed',String(data.saved.includes(i)))}
function notes(){let s=here();pop('My notes','<p class=eyebrow>'+s.ref+'</p><textarea class=notes placeholder="What did you notice? What do you want to ask?" aria-label="Reflection" oninput="writeNote(this.value)"></textarea><small>Saved in this browser. Anyone using this browser profile can see these notes.</small>'+btn('Done','modal.close()','primary'));$('.notes').value=data.notes?.[s.id]||''}
function writeNote(t){data.notes??={};if(t.trim())data.notes[data.at]=t;else delete data.notes[data.at];save()}
function noteList(){let a=Object.keys(data.notes||{});return a.length?'<h2>Reflections</h2>'+a.map(i=>btn('<span>'+sc[i].ref+'<small style="overflow-wrap:anywhere">'+esc(data.notes[i])+'</small></span>','read('+i+');notes()','line row')).join(''):''}
function chapterGuide(s,compact=false){
 const [n,comment]=studies[s.b][s.c],label=s.name+' '+(s.c+1)
 const ref=label+':'+n
 let verse=B[s.b][1][s.c].find(r=>r[0]===n)[1]
 return '<section class="commentary"><div class="sectionTag">Chapter note · '+label+'</div><p>'+esc(comment)+'</p>'+
 (compact?'':'<div class="quoted"><div class="sectionTag">World English Bible Updated</div><p><sup>'+n+'</sup>'+esc(verse)+'</p></div>')+
 btn(I('book')+'<span>Read '+ref+' in context</span>'+I('next'),'contextView()','checkVerse')+'</section>'
}
function contextView(){
 const s=here(),[n]=studies[s.b][s.c],chapter=B[s.b][1][s.c]
 const all={...s,v:chapter}
 pop(s.name+' '+(s.c+1),'<div class="sectionTag">World English Bible Updated</div><div class="surround">'+readingText(all)+'</div>'+btn('Back to guide','explain()','primary'))
 let verse=modal.querySelector('[data-verse="'+n+'"]')
 verse.classList.add('selectedVerse')
 const scroll=verse.getBoundingClientRect().top-modal.getBoundingClientRect().top
 modal.scrollTop=Math.max(0,scroll-modal.clientHeight*.35)
}
function explain(){
 let s=here()
 let gloss=Object.keys(words).filter(k=>new RegExp('\\b'+k+(k==='sin'?'s?\\b':''),'i').test(passage(s))).map(k=>'<p><b>'+({bapti:'Baptism',repent:'Repentance'}[k]||k)+'</b> · '+words[k]+'</p>').join('')
 let notes=s.v.map(([n,t,f])=>f.length?'<p><b>Verse '+n+'</b><br>'+f.map(esc).join('<br>')+'</p>':'').join('')
 pop('Reading guide',chapterGuide(s)+(s.plain?'<section class="commentary"><div class="sectionTag">Passage note · '+s.ref+'</div><p>'+esc(s.plain)+'</p></section>':'')+
 '<details class="studyDetail"><summary>About these notes</summary><p>These short explanations are AI-written commentary. Each highlights one point in the chapter. The verse link opens the whole chapter so you can check the reading. Some passages have several interpretations.</p><p>The biblical text comes from the <a target="_blank" rel="noopener" href="https://ebible.org/engwebp/">World English Bible Updated</a>. Pictures, titles, quizzes and explanations are reading aids. Choose Scripture only under Aa to hide them on the page.</p></details>'+
 (notes?'<details class="studyDetail"><summary>Translation notes · '+s.ref+'</summary>'+notes+'</details>':'')+
 (gloss?'<details class="studyDetail"><summary>Words to know</summary>'+gloss+'</details>':'')+
 btn('Return to reading','modal.close()','primary')+btn('New to the Bible?','guide()','text'))
}
function focusText(){
 data.only=!data.only
 if(guided){
  const el=$('.right .prose'),y=el.getBoundingClientRect().top
  let start=Array.from(el.querySelectorAll('[data-verse]')).find(e=>e.getBoundingClientRect().bottom>y)
  if(el.scrollTop>10&&start)jumpVerse=Number(start.dataset.verse)
  data.position=null
 }
 save();read(data.at,0)
}
function turn(d){
 if(anim){anim.motion?.finish();anim=null}
 let i=data.at,n=part+d
 if(n<0||n>=leaves.length){i+=d;n=d<0?Number.MAX_SAFE_INTEGER:0}
 if(i<0)return
 if(i>=sc.length)return journal()
 let old=$('.right'),snap=old.cloneNode(true),pos=old.querySelector('.prose').scrollTop
 let reduced=data.still||matchMedia('(prefers-reduced-motion: reduce)').matches
 window.world?.pause();read(i,n)
 if(reduced)return
 let pane=$('.right'),book=spread()
 snap.inert=true;snap.classList.add('turning')
 book.appendChild(snap);snap.querySelector('.prose').scrollTop=pos
 let el=d===1?snap:pane
 if(d<0){snap.style.zIndex=1;pane.style.zIndex=2}
 let frames=[{transform:'perspective(1250px) rotateY(0deg)',filter:'brightness(1)'},{transform:'perspective(1250px) rotateY(-48deg)',filter:'brightness(.88)',offset:.6},{transform:'perspective(1250px) rotateY(-95deg)',filter:'brightness(.68)'}]
 let motion=el.animate(frames,{duration:250,easing:'ease-out',direction:d>0?'normal':'reverse'})
 let handle={motion};anim=handle
 motion.finished.catch(()=>{}).then(()=>{snap.remove();pane.style.zIndex='';if(anim===handle){anim=null;mountScene()}})
}
function bind(){
 let box=spread(),blockUntil=0
 box.addEventListener('click',e=>{if(performance.now()<blockUntil){e.preventDefault();e.stopImmediatePropagation()}},true)
 box.onpointerdown=e=>{
  if(!e.isPrimary||e.button!==0||e.target.closest('input,textarea'))return
  drag={x:e.clientX,y:e.clientY,at:performance.now(),pid:e.pointerId,locked:false}
 }
 box.onpointermove=e=>{
  if(!drag||drag.pid!==e.pointerId)return
  let x=e.clientX-drag.x,y=e.clientY-drag.y
  if(!drag.locked){
   if(Math.abs(y)>10&&Math.abs(y)>Math.abs(x)*1.14){drag=null;return}
   if(Math.abs(x)<8||Math.abs(x)<Math.abs(y)*1.06)return
   drag.locked=true;box.setPointerCapture(e.pointerId)
  }
  if(!data.still&&!matchMedia('(prefers-reduced-motion: reduce)').matches&&!anim){
   let sheet=box.querySelector('.right')
   sheet.style.transform='perspective(1100px) translateX('+Math.min(18,Math.max(-24,x*.15))+'px) rotateY('+Math.min(4,Math.max(-10,x*.06))+'deg)'
  }
 }
 box.onpointerup=e=>{
  if(!drag||drag.pid!==e.pointerId)return
  let {x,y,at,locked}=drag;drag=null
  let dx=e.clientX-x,dy=e.clientY-y,dt=performance.now()-at
  let sheet=box.querySelector('.right');sheet.style.transform=''
  let enough=Math.abs(dx)>=(dt<260?23:38)&&Math.abs(dx)>Math.abs(dy)*1.05
  if(locked||enough)blockUntil=performance.now()+320
  if(enough)turn(dx<0?1:-1)
 }
 box.onpointercancel=()=>{drag=null;box.querySelector('.right').style.transform=''}
}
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
if(s.b===40&&s.c===0)return prompts[s.part]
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
function advance(){if(data.at===sc.length-1)return journal();let s=here(),n=sc[data.at+1];if(guided||s.b===n.b&&s.c===n.c){modal.close();part=leaves.length-1;return turn(1)};pop('Next on the trail','<div class=scene style="background-image:url('+picture(n)+')"></div><h3>'+n.name+' '+(n.c+1)+'</h3>'+btn('Start chapter','read('+n.id+')','primary')+btn('Finish for now','rest()','text'))}
function item(s){return btn('<span class=listpic style="background-image:url('+picture(s)+')"></span><span class=grow>'+s.ref+'<small>'+esc(passage(s).slice(0,75))+'…</small></span>'+I('next'),'openHit('+s.id+')','line row')}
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
await document.fonts.load('21px Scripture').catch(()=>{});loadOrder();document.body.style.setProperty('--size',data.size+'px');home();if(data.offer){delete data.offer;save();readingOrder()}
}catch(e){console.error(e);app.innerHTML='<h1>Couldn’t open the Bible</h1>Check your connection and use an up-to-date browser.'+btn('Try again','location.reload()','primary')}}
openBible()

function primaryImage(images){
 return images.find(a=>[1,17,18,20,25,26,27,28].includes(a.id))||images[0]
}
let moduleTask
async function mountScene(){
 let leaf=$('.right .leaf');if(!leaf||data.only){window.world?.pause();return}
 let images=JSON.parse(leaf.dataset.images),primary=primaryImage(images)
 let host=wide()?$('.left .engraving'):leaf.querySelector('.mini')
 if(!host)return;window.world?.pause()
 if(wide()){
 host.innerHTML=tile(primary.id);host.style.backgroundImage='none';host.setAttribute('role','button');host.tabIndex=0;host.setAttribute('aria-label','View illustrations');host.onclick=()=>previewArt();host.onkeydown=e=>{if(e.key==='Enter')previewArt()}
 }
 if(modal.open||anim||data.noArt||matchMedia('(prefers-reduced-motion: reduce)').matches||!host.offsetWidth)return
 try{
 moduleTask??=import('./world.js?v=4')
 window.world=await moduleTask
 if(host.isConnected&&!modal.open&&!anim){if([22,24].includes(primary.id))return;world.draw(host,primary.id)}
 }catch(e){console.warn('Using still illustrations',e)}
}
modal.addEventListener('close',()=>{if(!modal.open&&spread()&&!anim)mountScene()})

function openHit(i){let q=$('input[type=search]')?.value.trim()||'';if(guided&&q){let v=sc[i].v.find(x=>(sc[i].name+' '+(sc[i].c+1)+':'+x[0]).toLowerCase()===q.toLowerCase()||x[1].toLowerCase().includes(q.toLowerCase()));jumpVerse=v?.[0]}read(i)}

function revisit(){jumpVerse=Number(data.oldRef.split(':')[1].split('–')[0]);read(data.previous)}
