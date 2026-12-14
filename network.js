let nextSync,lastGood=0
function remember(code,value){
 try{if(value)sessionStorage.setItem('cat:'+code,value);else sessionStorage.removeItem('cat:'+code)}catch{}
}
function acceptState(s,mid){
 if(party&&(s.race<party.race||s.now<party.now))return
 const fresh=!party||party.race!==s.race
 const repaint=fresh||party.stage!==s.stage||party.start!==s.start||party.who!==s.who||JSON.stringify(party.players)!==JSON.stringify(s.players)
 const skew=s.now-mid
 estimate=fresh?skew:estimate+limit(skew-estimate,-70,70)*.18
 party=s;stage=s.stage;token=s.token;room=s.code;mode='online'
 if(!s.start){
  if(scene!=='menu'&&dialog.open)dialog.close()
  scene='menu';if(repaint)paintUI();return
 }
 if(fresh||scene==='menu')begin(s.players,s.start)
 if(scene!=='play')return
 endTime=s.end
 s.runners.forEach((f,i)=>{
  if(!f)return
  const r=runners[i]
  if(i===s.who&&!s.over&&!fresh){
   if(f.finish!=null)r.finish=f.finish
   return
  }
  const {x,y,...rest}=f
  if(s.over||fresh||i===s.who){r.x=x;r.y=y}
  Object.assign(r,rest,{tx:x,ty:y})
  if(fresh&&i===s.who){
   r.save=course.filter(p=>p.type==='save'&&p.x<=x).at(-1)?.i||0
   const spawn=course[r.save]
   if(r.finish==null)Object.assign(r,{x:spawn.x+38,y:spawn.y,ground:r.save,dead:false,air:false})
  }
 })
 if(s.over)finishRace()
}
async function exchange(q,generation){
 const sent=Date.now()
 try{
  const res=await fetch('/api',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(q),signal:AbortSignal.timeout(6500)})
  const s=await res.json()
  if(generation!==session)return
  if(!s.code&&!s.left&&!s.err)throw Error()
  if(s.err==='retry')throw Error()
  lastGood=Date.now()
  if(s.left||s.err){
   if(party||q.op==='poll'){remember(q.code,null);home()}
   if(s.err)toast(tr(s.err))
   return
  }
  acceptState(s,(sent+Date.now())/2)
  return true
 }catch(e){
  if(generation===session&&(!party||Date.now()-lastGood>3000))toast(tr('retry'))
  return false
 }
}
function send(op,opts={}){
 if(!party)return
 return exchange({op,token,code:room,race:party.race,...opts},session)
}
async function sync(id){
 if(session!==id||!party)return
 const t=Date.now(),playing=scene==='play'
 const me=runners[party.who]
 const ok=playing&&me?await send('frame',{frame:snapshot(me)}):await send('poll')
 if(session===id&&party)nextSync=setTimeout(()=>sync(id),ok?Math.max(20,(playing?165:950)-(Date.now()-t)):1350)
}
async function enter(op,saved){
 const id=++session
 clearTimeout(nextSync)
 const ok=await exchange({op,code:joinCode.trim(),token:saved,name:nick.trim(),color:selected},id)
 if(!ok||session!==id)return
 remember(room,token)
 history.replaceState(null,'','/?room='+room)
 sync(id)
}
if(joinCode)mode='join'
paintUI()
requestAnimationFrame(loop)
if(joinCode&&performance.getEntriesByType('navigation')[0]?.type==='reload'){
 let saved
 try{saved=sessionStorage.getItem('cat:'+joinCode)}catch{}
 if(saved)enter('poll',saved)
}
