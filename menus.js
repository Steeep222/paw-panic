const $=s=>document.querySelector(s),overlay=$('#overlay'),dialog=$('#dialog')
const clean=s=>String(s).replace(/[&<>"']/g,k=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[k]))
function read(k){try{return localStorage.getItem('paw:'+k)}catch{return null}}
function storePref(k,v){try{localStorage.setItem('paw:'+k,v)}catch{}}
const icons={help:'M22 12A10 10 0 1 1 2 12A10 10 0 1 1 22 12M9 9A3 3 0 1 1 14 11L12 13V14M12 17H12.1',mute:'M3 9H7L12 5V19L7 15H3ZM16 10L21 15M16 15L21 10',sound:'M3 9H7L12 5V19L7 15H3ZM16 8Q20 12 16 16M19 5Q25 12 19 19',play:'M6 4L20 12L6 20Z',link:'M8 8L12 4A5.65 5.65 0 0 1 20 12L16 16M16 16L12 20A5.65 5.65 0 0 1 4 12L8 8M8 16L16 8',solo:'M16 7A4 4 0 1 1 8 7A4 4 0 1 1 16 7M4 20Q4 13 12 13T20 20Z',duo:'M12 8A4 4 0 1 1 4 8A4 4 0 1 1 12 8M1 20Q1 14 8 14T15 20ZM16 5Q22 8 16 11M18 14Q23 15 23 20H19'}
function icon(name){return '<svg width="20" height="20" viewBox="0 0 24 24" fill="'+(name==='play'?'currentColor':'none')+'" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="'+icons[name]+'"/></svg>'}
let rule='race',mode='home',scene='menu',stage=0,selected=Number(read('color'))||0,nick=read('nick')||'',joinCode=String(new URL(location.href).searchParams.get('room')||'').toUpperCase()
let party=null,room='',token='',session=0,estimate=0,armed=false,quiet=read('quiet')==='1',soundCtx,timer
const mobileQuery=matchMedia('(pointer:coarse), (max-width:930px) and (max-height:510px), (max-width:520px) and (orientation:portrait)')
const isMobile=()=>mobileQuery.matches
const itemImgs=Object.fromEntries(loot.map(k=>[k,itemIcon(k)]))
const imgs=fur.map((_,i)=>avatar(i))
function tone(hz,seconds=.1,type='square',end=hz){
 if(quiet||!soundCtx)return
 const a=soundCtx.currentTime,o=soundCtx.createOscillator(),g=soundCtx.createGain()
 o.type=type;o.frequency.setValueAtTime(hz,a);o.frequency.exponentialRampToValueAtTime(end,a+seconds)
 g.gain.setValueAtTime(.035,a);g.gain.exponentialRampToValueAtTime(.0001,a+seconds)
 o.connect(g);g.connect(soundCtx.destination);o.start(a);o.stop(a+seconds)
}
function unlock(){if(quiet)return;try{soundCtx??=new AudioContext();if(soundCtx.state==='suspended')soundCtx.resume()}catch{}}
function toast(msg){clearTimeout(timer);$('#toast').textContent=msg;timer=setTimeout(()=>$('#toast').textContent='',2800)}
const image=i=>'<img alt="" src="'+imgs[i]+'">'
const big=(action,label,alt=false,ico='')=>'<button class="big '+(alt?'alt':'')+'" data-do="'+action+'">'+(ico?icon(ico):'')+tr(label)+'</button>'
const keyset=a=>a.split(' ').map(x=>'<span class="key">'+x+'</span>').join('')
function controls(pair=false){
 const a=pair?['A D','W','F','G','C']:['← →','Space','Z','X','C']
 return '<div class="keys">'+['move','jump','push','peel','item'].map((k,i)=>'<div class="group">'+keyset(a[i])+'<span>'+tr(k)+'</span></div>').join('')+'</div>'
}
function modal(title,content,confirm,action){
 dialog.innerHTML='<div class="row"><h2>'+title+'</h2><button class="x" id="dismiss" aria-label="'+tr('close')+'">×</button></div>'+content+(confirm?'<div class="right">'+big('cancel','cancel')+big('confirm',confirm,true)+'</div>':'')
 $('#dismiss').onclick=()=>dialog.close()
 dialog.onclick=e=>{const v=e.target.closest('button')?.dataset.do;if(v){dialog.close();if(v==='confirm')action()}}
 dialog.showModal();dialog.scrollTop=0
}
function help(){
 modal(tr('how'),'<p>'+tr(rule==='race'?'rule1':rule+'Help')+(stage===6?' '+tr('climb'):'')+'</p><p>'+tr('rule2')+'</p><p>'+tr('rule3')+'</p><p>'+tr('tricks')+'</p><p>'+tr('itemHelp')+'</p><div class="guide">'+loot.map(k=>'<div><img src="'+itemImgs[k]+'" alt=""><span><b>'+tr(k)+'</b> '+tr(k+'Info')+'</span></div>').join('')+'</div><p>'+tr('tip')+'</p>'+controls()+'<p>'+tr('keyTip')+'</p><p>1P '+keyset('A D W F G C')+'</p><p>2P '+keyset('← → ↑ K L I')+'</p>')
}
function hero(){
 const txt=['밀지 <span>마냥</span><em>!</em>','Paw <span>Panic</span><em>!</em>','押すな<span>ニャ</span><em>！</em>','别推<span>喵</span><em>！</em>','¡<span>Gato</span>carrera<em>!</em>'][langs.indexOf(lang)]
 return '<div class="hero"><h1 class="head">'+txt+'</h1><p class="tagline">'+tr('tagline')+'</p></div>'
}
function chromeUI(){
 document.documentElement.lang=lang;document.title=tr('title')+' · Paw Panic'
 $('#language').value=lang;$('#logo').src=imgs[0]
 $('#sound').innerHTML=icon(quiet?'mute':'sound');$('#sound').ariaLabel=tr('sound')
 $('#help').innerHTML=icon('help')+'<span>'+tr('how')+'</span>';$('#help').ariaLabel=tr('how')
 const inRace=scene==='play'
 $('footer').innerHTML=(inRace&&mode==='local'?'<div class="keys">1P '+keyset('A D W F G C')+'　2P '+keyset('← → ↑ K L I')+'</div>':controls())+
 (inRace?'<button class="tool" id="exit">'+tr(party&&party.who===0?'stop':'exit')+'</button>':'<div class="tip">'+tr('tip')+'</div>')
 if(inRace)$('#exit').onclick=exitRace
 document.body.classList.toggle('mobile',isMobile())
 $('#rotate').textContent=tr('rotate')
 $('#touch').innerHTML=['left','right','peel','push','item','jump'].map((k,i)=>'<button aria-label="'+tr(k)+'" data-key="'+k+'"><span>'+(['◀','▶'][i]||tr(k))+'</span></button>').join('')
}
function choices(){
 const modes=mode==='solo'?'':'<div class="row choices">'+ruleNames.map(v=>'<button class="option '+(rule===v?'on':'')+'" data-rule="'+v+'">'+tr(v)+'</button>').join('')+'</div>'
 if(rule!=='race')return modes+'<div class="notice">'+stageName(stage)+' · '+tr(rule+'Help')+'</div>'
 return modes+'<div><div class="label">'+tr('course')+' · '+tr('grade')+' '+ '★'.repeat(grades[stage])+'☆'.repeat(5-grades[stage])+'</div><div class="maps choices">'+grades.map((n,i)=>'<button class="option '+(i===stage?'on':'')+'" data-stage="'+i+'">'+stageName(i)+'</button>').join('')+'</div></div>'+(stage===6?'<div class="notice">'+tr('climb')+'</div>':'')
}
function form(){
 const join=mode==='join',home=mode==='home',invited=new URL(location.href).searchParams.has('room')&&/^[A-Z2-9]{6}$/.test(joinCode)
 return '<div class="row"><h2>'+tr(home?'invite':mode)+(invited?' · '+joinCode:'')+'</h2><span class="pill">'+(join||home?tr('online'):tr('course')+' 0'+(stage+1))+'</span></div>'+
 '<div><label for="nick">'+tr('nick')+'</label><div class="field">'+image(selected)+'<input id="nick" maxlength="12" placeholder="'+tr('placeholder')+'" autocomplete="off" value="'+clean(nick)+'"></div></div>'+
 (join&&!invited?'<div><label for="room">'+tr('number')+'</label><input id="room" maxlength="6" autocomplete="off" style="text-transform:uppercase;letter-spacing:4px" placeholder="ABC123" value="'+clean(joinCode)+'"></div>':'')+
 '<div><div class="label">'+tr('cat')+'</div><div class="cats">'+imgs.map((src,i)=>'<button class="cat '+(i===selected?'on':'')+'" aria-pressed="'+(i===selected)+'" aria-label="'+tr('cat')+' '+(i+1)+'" data-color="'+i+'">'+image(i)+'</button>').join('')+'</div></div>'+
 (home?big('create','create',false,'play')+big('code','code',true,'link')+'<div class="duo row"><button data-do="solo">'+icon('solo')+tr('solo')+'</button><button data-do="local">'+icon('duo')+tr('local')+'</button></div>':
 (join?'':choices())+big(join?'join':'offline',join?'join':rule==='race'?'start':'playNow',false,'play')+'<button class="back" data-do="home">'+tr('back')+'</button>')
}
function lobby(){
 const host=party.who===0
 return '<div class="row"><h2>'+tr('lobby')+'</h2><span class="pill">'+party.players.length+' / 8</span></div>'+
 '<div class="roomBox row"><div><div class="faint">'+tr('number')+'</div><b class="code">'+room+'</b></div><button class="copy" data-do="copy">'+icon('link')+tr('link')+'</button></div>'+
 '<div class="roster">'+party.players.map((p,i)=>'<div class="who '+(i===party.who?'isMe':'')+'">'+image(p.color)+'<span title="'+clean(p.name)+'">'+clean(p.name)+'</span>'+(i===0?'<small>'+tr('host')+'</small>':i===party.who?'<small>'+tr('me')+'</small>':host?'<button aria-label="'+tr('remove')+'" data-kick="'+i+'">×</button>':'')+'</div>').join('')+'</div>'+
 (host?choices()+(party.players.length>1?big('start',rule==='race'?'start':'playNow',false,'play'):'<button class="big" disabled>'+tr('wait')+'</button>'):'<p>'+tr(rule)+' · '+stageName(stage)+'</p><p>'+tr('hostWait')+'</p>')+
 '<button class="back" data-do="leave">'+tr(host?'close':'exit')+'</button>'
}
function results(){
 const state=course.state,elapsed=state.done??simTime
 const group=placements(course,runners,elapsed).map(r=>{
  const time=rule==='steal'?scoreAt(state,r.i,elapsed):rule==='tide'?state.out[r.i]??elapsed:r.finish
  return {i:r.i,time:time??Infinity,x:progress(course,r)}
 })
 const host=party&&party.who===0
 return '<div class="end"><section class="card"><h2>'+tr(rule==='race'?'results':'scores')+'</h2><div class="scores">'+group.map(({i,time,x},k)=>'<div class="place"><b>'+(k+1)+'</b>'+image(roster[i].color)+'<span class="name">'+clean(roster[i].name)+'</span><span class="time">'+(Number.isFinite(time)?(time/1000).toFixed(2)+'s':Math.min(99,Math.round(100*x))+'%')+'</span></div>').join('')+'</div>'+
 (!party?big('offline','replay')+'<button data-do="home">'+tr('exit')+'</button>':host?big('reset','toLobby'):'<p>'+tr('hostWait')+'</p><button data-do="leave">'+tr('exit')+'</button>')+'</section></div>'
}
function paintUI(){
 document.body.classList.toggle('playing',scene==='play')
 document.body.classList.toggle('duel',mode==='local')
 chromeUI()
 overlay.innerHTML=scene==='play'?'':scene==='end'?results():hero()+'<section class="card">'+(party?lobby():form())+'</section>'
 if($('#nick')){
  $('#nick').oninput=e=>nick=e.target.value
  if($('#room'))$('#room').oninput=e=>joinCode=e.target.value.toUpperCase()
 }
}
function home(){
 session++;room='';token='';party=null;mode='home';rule='race';scene='menu';stage=0;joinCode=''
 history.replaceState(null,'','/');paintUI()
}
function exitRace(){
 const host=party?.who===0
 modal(tr('confirm'),'<p>'+tr(host?'affect':'exit')+'</p>',host?'stop':'exit',()=>party?send(host?'reset':'leave'):home())
}
function localRace(){
 const name=nick.trim()||'1P'
 const players=[{name,color:selected}]
 if(mode==='local')players.push({name:'2P',color:(selected+1)%8})
 begin(players,Date.now()+2800)
}
overlay.addEventListener('click',async e=>{
 const el=e.target.closest('button');if(!el||armed)return
 const {color,stage:s,kick,do:a}=el.dataset
 if(color!=null){selected=Number(color);storePref('color',selected);paintUI();return}
 if(el.dataset.rule){
  const v=el.dataset.rule
  if(party)send('rule',{rule:v})
  else{rule=v;stage=v==='steal'?8:v==='tide'?6:0;paintUI()}
  return
 }
 if(s!=null){if(party)send('stage',{stage:+s});else{stage=+s;paintUI()}return}
 if(kick!=null){const name=party.players[kick].name;modal(tr('remove'),'<p>'+clean(name)+'</p>','remove',()=>send('kick',{seat:+kick,name}));return}
 if(a==='home')return home()
 if(['code','solo','local'].includes(a)){mode=a==='code'?'join':a;paintUI();return}
 if(a==='copy'){
  const url=location.origin+'/?room='+room
  try{await navigator.clipboard.writeText(url);toast(tr('copied'))}catch{modal(tr('link'),'<input readonly value="'+clean(url)+'" id="copyText">');$('#copyText').select()}
  return
 }
 if(a==='offline'){storePref('nick',nick.trim());return localRace()}
 if(a==='leave'){
  if(!party.who)modal(tr('confirm'),'<p>'+tr('affect')+'</p>','close',()=>send('leave'))
  else send('leave')
  return
 }
 if(['start','reset'].includes(a))return send(a)
 if(!nick.trim()){$('#nick').focus();return toast(tr('nameRequired'))}
 if(a==='join'&&!/^[A-Z2-9]{6}$/.test(joinCode.trim()))return toast(tr('missing'))
 storePref('nick',nick.trim())
 armed=true;el.disabled=true
 try{await enter(a)}finally{armed=false;el.disabled=false}
})
$('#language').onchange=e=>{lang=e.target.value;storePref('locale',lang);paintUI()}
$('#help').onclick=help
$('#sound').onclick=()=>{quiet=!quiet;storePref('quiet',quiet?'1':'0');unlock();chromeUI();tone(800)}
document.addEventListener('pointerdown',unlock)
document.addEventListener('click',e=>{if(e.target.closest('button')&&!e.target.closest('#touch'))tone(555,.08,'sine',810)})
function touchStatus(r,ms){
 for(const k of ['push','peel']){
  const duration=k==='push'?2600:5200
  const cd=limit(((r[k]?.t??-10000)+duration-ms)/duration,0,1)
  const el=$('#touch [data-key='+k+']')
  el.style.setProperty('--cd',cd*360+'deg')
 }
 const item=$('#touch [data-key=item] span')
 if(item.dataset.icon!==(r.item||'')){
  item.dataset.icon=r.item||''
  item.innerHTML=r.item?'<img src="'+itemImgs[r.item]+'" alt="'+tr(r.item)+'">':tr('item')
 }
}
mobileQuery.addEventListener('change',()=>{release();chromeUI()})
