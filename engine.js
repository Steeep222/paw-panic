const key=()=>crypto.randomUUID().replaceAll('-','')
const alphabet='ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
const roomCode=()=>Array.from(crypto.getRandomValues(new Uint8Array(6)),x=>alphabet[x%32]).join('')
const clampNum=(x,l,h)=>Math.min(h,Math.max(l,Number.isFinite(x)?x:0))
function frameFor(f,dt,goal,who=0){
 const pos=e=>({x:Math.round(clampNum(e.x,0,goal+100)),y:Math.round(clampNum(e.y,-5000,320)),d:e.d<0?-1:1})
 const action=(e,ttl)=>e&&e.t>dt-ttl&&e.t<dt+600?{...pos(e),t:Math.round(e.t)}:null
 const num=(v,min=0,max=125000)=>Math.floor(clampNum(v,min,max))
 const stamped=(a,n,ttl)=>(Array.isArray(a)?a:[]).slice(-n).filter(e=>action(e,ttl)).map(e=>({...action(e,ttl),base:num(e.base,-1,120),owner:who}))
 const bananas=stamped(f.bananas||[f.peel],2,6000)
 const shots=(Array.isArray(f.shots)?f.shots:[]).slice(-5).filter(e=>action(e,10000)&&['fake','yarn','bone','ink'].includes(e.kind)).map(e=>({...action(e,10000),target:num(e.target,-1,7),kind:e.kind,end:num(e.end)}))
 const hits=Object.fromEntries(Object.entries(f.hits||{}).filter(([k])=>/^[0-7]$/.test(k)).map(([k,t])=>[k,num(t)]))
 const push=action(f.push,1200)
 if(push)push.big=!!f.push.big
 return {...pos(f),dy:num(f.dy,-360,540),air:!!f.air,ouch:!!f.ouch,dead:!!f.dead,push,peel:bananas.at(-1)||null,bananas,shots,hits,
  item:loot.includes(f.item)?f.item:null,paw:!!f.paw,extra:!!f.extra,ground:num(f.ground,-1,120),save:num(f.save,0,120),
  ...Object.fromEntries(['mint','shield','ink','wing','flat','hurt','used','falls'].map(k=>[k,num(f[k])]))}
}
async function api(db,q){
 let code=q.code,op=q.op,token=q.token
 const now=Date.now(),cut=now-6*3600000
 const take=(query,...args)=>db.prepare(query).bind(...args)
 const name=String(q.name||'').replace(/[\u0000-\u001f\u007f]/g,'').trim().slice(0,12)
 const color=Math.floor(clampNum(q.color,0,7))
 if((op==='create'||op==='join')&&!name)return {err:'nameRequired'}
 if(op==='create'){
  token=key();code=roomCode()
  const data={players:[{token,name,color}],race:0,stage:0,start:0}
  await take('DELETE FROM runners WHERE touched<?',cut).run()
  await take('DELETE FROM parties WHERE touched<?',cut).run()
  await take('INSERT INTO parties (code,touched,content) VALUES (?,?,?)',code,now,JSON.stringify(data)).run()
  op='poll'
 }
 if(typeof code!=='string'||!/^[A-Z2-9]{6}$/.test(code))return {err:'missing'}
 for(let attempt=0;attempt<7;attempt++){
  const row=await take('SELECT revision,touched,content FROM parties WHERE code=? AND touched>=?',code,cut).first()
  if(!row)return {err:'missing'}
  const game=JSON.parse(row.content),players=game.players
  let who=players.findIndex(p=>p.token===token)
  if(op==='join'&&who===-1){
   if(game.start)return {err:'busy'}
   if(players.length>=MAX)return {err:'full'}
   if(players.some(p=>p.name===name))return {err:'duplicate'}
   const available=Array.from({length:MAX},(_,i)=>(color+i)%MAX).find(i=>players.every(p=>p.color!==i))
   who=players.length;token=key();players.push({name,token,color:available})
  }
  if(who<0)return {err:'gone'}
  if(op==='leave'){
   if(!who){await take('DELETE FROM parties WHERE code=?',code).run();return {left:true}}
   if(!game.start)players.splice(who,1)
   else players[who].left=true
  }
  game.rule??='race'
  if(!who){
   if(!game.start&&op==='rule'&&ruleNames.includes(q.rule)){
    game.rule=q.rule;game.stage=game.rule==='steal'?8:game.rule==='tide'?6:0
   }
   if(!game.start&&op==='stage'&&game.rule==='race'&&Number.isInteger(q.stage)&&q.stage>=0&&q.stage<8)game.stage=q.stage
   if(!game.start&&op==='kick'&&Number.isInteger(q.seat)&&q.seat>0&&players[q.seat]?.name===name)players.splice(q.seat,1)
   if(!game.start&&op==='start'&&players.length>1){game.race++;game.start=now+4000;game.arena=newArena()}
   if(op==='reset'&&game.race===q.race){
    game.start=0
    for(let i=players.length-1;i>0;i--)if(players[i].left)players.splice(i,1)
   }
  }
  const arena=game.arena??=newArena()
  const elapsed=now-game.start
  const activeFrame=op==='frame'&&game.start&&q.race===game.race&&q.frame&&elapsed>=0
  const course=layout(game.stage)
  course.mode=game.rule;course.state=arena
  if(activeFrame&&game.rule!=='race'&&elapsed>(arena.checked||0)+1200&&arena.done==null){
   const frames=(await take('SELECT seat,touched,frame FROM runners WHERE code=? AND race=?',code,game.race).all()).results
   for(let i=0;i<players.length;i++){
    if(i===who)continue
    const v=frames.find(row=>row.seat===i)
    if(v&&now-v.touched<1800)continue
    const idle=v?JSON.parse(v.frame):{x:240,y:203}
    if(game.rule==='tide'||arena.holder===i)gameTick(course,{...idle,i},elapsed,players.length,game.rule==='steal'||!!players[i].left)
   }
   arena.checked=elapsed
  }
  if(activeFrame||op==='leave'&&game.start){
   const f=frameFor(q.frame||{},elapsed,Math.max(480,goalAt(game.stage)),who)
   gameTick(course,{...f,i:who},elapsed,players.length,op==='leave')
  }
  if(activeFrame){
   for(const [id,sig] of Object.entries(q.frame.signals||{})){
    if(!/^(red|blue|block|sink|angry|bait)\d{1,2}$|^(decoy|escape)$/.test(id)||!Number.isFinite(sig?.t)||Math.abs(elapsed-sig.t)>4000)continue
    const prev=arena.flags[id]
    if(prev&&(id==='escape'||id.startsWith('block')||sig.t-prev.t<2600))continue
    arena.flags[id]={by:who,t:Math.min(elapsed,Math.round(sig.t)),x:clampNum(sig.x,0,10000),y:clampNum(sig.y,-4000,300)}
   }
   const pick=q.frame.pick,box=pick&&course.cans.find(b=>b.id===pick.id)
   if(box&&!q.frame.item&&Number.isInteger(pick.nonce)&&pick.nonce>=0&&Math.abs(elapsed-pick.nonce)<2000&&
    (!arena.cans[pick.id]||pick.nonce>=arena.cans[pick.id].t+4000)&&Math.abs(q.frame.x-box.x)<55&&Math.abs(q.frame.y-box.y)<70&&canReady(arena,pick.id,elapsed)){
    const list=(await take('SELECT seat,frame,finish FROM runners WHERE code=? AND race=?',code,game.race).all()).results
    const rank=list.filter(v=>v.seat!==who&&arena.out[v.seat]==null&&(game.rule==='steal'?
     scoreAt(arena,v.seat,elapsed)>scoreAt(arena,who,elapsed):
     v.finish!=null||distanceOn(course,JSON.parse(v.frame))>distanceOn(course,q.frame))).length
    claimCan(arena,pick.id,who,elapsed,rank,players.length,pick.nonce)
   }
  }
  const content=JSON.stringify(game)
  if(row.content!==content||now-row.touched>90000){
   const res=await take('UPDATE parties SET content=?,revision=revision+1,touched=? WHERE code=? AND revision=?',content,now,code,row.revision).run()
   if(!res.meta.changes)continue
  }
  if(op==='leave')return {left:true}
  const {stage,start,race}=game
  const state={rule:game.rule,arena,code,who,token,race,stage,start,now,players:players.map(({name,color})=>({name,color}))}
  if(!start)return state
  const dt=now-start
  if(op==='frame'&&q.race===race&&q.frame&&dt<roundLength(game.rule)+1500){
   const goal=goalAt(stage),f=frameFor(q.frame,dt,Math.max(480,goal),who)
   const arrived=stage===6?f.ground===course.length-1:f.x>=goal&&f.y<=course.at(-1).y+3
   const finish=game.rule==='race'&&dt>goal*3&&dt<=DURATION&&arrived&&!f.dead&&(stage!==7||since(course,'escape',dt)>=900)?dt:null
   await take(`INSERT INTO runners(code,seat,race,touched,frame,finish) VALUES (?,?,?,?,?,?)
    ON CONFLICT(code,seat) DO UPDATE SET race=excluded.race,touched=excluded.touched,frame=excluded.frame,
    finish=CASE WHEN runners.race=excluded.race THEN COALESCE(runners.finish,excluded.finish) ELSE excluded.finish END
    WHERE runners.race<excluded.race OR (runners.race=excluded.race AND runners.touched<=excluded.touched)`,
    code,who,race,now,JSON.stringify(f),finish).run()
  }
  const {results}=await take('SELECT seat,touched,frame,finish FROM runners WHERE code=? AND race=?',code,race).all()
  const end=game.rule!=='race'?120000:Math.min(DURATION,...results.filter(r=>r.finish!==null).map(r=>r.finish+CHASE))
  state.runners=players.map((_,i)=>{
   const value=results.find(r=>r.seat===i)
   if(!value)return null
   return {...JSON.parse(value.frame),stamp:value.touched-start,finish:value.finish<=end?value.finish:null}
  })
  state.end=end
  state.over=dt>=end||arena.done!=null||game.rule==='race'&&state.runners.every((r,i)=>players[i].left||r?.finish!=null)
  return state
 }
 return {err:'retry'}
}
async function serve(request,db){
 const path=new URL(request.url).pathname
 const reply=(body,status=200,html=false)=>new Response(html?body:JSON.stringify(body),{status,headers:{
 'Content-Type':(html?'text/html':'application/json')+'; charset=utf-8',
 'Cache-Control':html?'no-cache':'no-store','Referrer-Policy':'no-referrer',
 'X-Content-Type-Options':'nosniff','Content-Security-Policy':"default-src 'self'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; font-src data:; img-src data:; base-uri 'none'; frame-ancestors 'none'"
 }})
 if(request.method==='GET'&&path==='/')return reply(page,200,true)
 if(path!=='/api'||request.method!=='POST')return reply({},404)
 if(request.headers.get('Content-Type')!=='application/json'||Number(request.headers.get('Content-Length'))>8000)return reply({},400)
 try{
  const raw=await request.text()
  if(raw.length>8000)return reply({},413)
  return reply(await api(db,JSON.parse(raw)),200)
 }catch{return reply({err:'retry'},503)}
}
