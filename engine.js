const key=()=>crypto.randomUUID().replaceAll('-','')
const alphabet='ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
const roomCode=()=>Array.from(crypto.getRandomValues(new Uint8Array(6)),x=>alphabet[x%32]).join('')
const clampNum=(x,l,h)=>Math.min(h,Math.max(l,Number.isFinite(x)?x:0))
function frameFor(f,dt,goal){
 const pos=e=>({x:Math.round(clampNum(e.x,0,goal+100)),y:Math.round(clampNum(e.y,-80,320)),d:e.d<0?-1:1})
 const action=(e,ttl)=>e&&e.t>dt-ttl&&e.t<dt+600?{...pos(e),t:Math.round(e.t)}:null
 return {...pos(f),air:!!f.air,ouch:!!f.ouch,dead:!!f.dead,push:action(f.push,1200),peel:action(f.peel,6100),falls:Math.round(clampNum(f.falls,0,999))}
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
  if(!who){
   if(!game.start&&op==='stage'&&[0,1,2].includes(q.stage))game.stage=q.stage
   if(!game.start&&op==='kick'&&Number.isInteger(q.seat)&&q.seat>0&&players[q.seat]?.name===name)players.splice(q.seat,1)
   if(!game.start&&op==='start'&&players.length>1){game.race++;game.start=now+4000}
   if(op==='reset'&&game.race===q.race){
    game.start=0
    for(let i=players.length-1;i>0;i--)if(players[i].left)players.splice(i,1)
   }
  }
  const content=JSON.stringify(game)
  if(row.content!==content||now-row.touched>90000){
   const res=await take('UPDATE parties SET content=?,revision=revision+1,touched=? WHERE code=? AND revision=?',content,now,code,row.revision).run()
   if(!res.meta.changes)continue
  }
  if(op==='leave')return {left:true}
  const {stage,start,race}=game
  const state={code,who,token,race,stage,start,now,players:players.map(({name,color})=>({name,color}))}
  if(!start)return state
  const dt=now-start
  if(op==='frame'&&q.race===race&&q.frame&&dt<DURATION+1500){
   const goal=goalAt(stage),f=frameFor(q.frame,dt,goal)
   const finish=dt>goal*3&&dt<=DURATION&&f.x>=goal&&f.y<=layout(stage).at(-1).y+3&&!f.dead?dt:null
   await take(`INSERT INTO runners(code,seat,race,touched,frame,finish) VALUES (?,?,?,?,?,?)
    ON CONFLICT(code,seat) DO UPDATE SET race=excluded.race,touched=excluded.touched,frame=excluded.frame,
    finish=CASE WHEN runners.race=excluded.race THEN COALESCE(runners.finish,excluded.finish) ELSE excluded.finish END
    WHERE runners.race<excluded.race OR (runners.race=excluded.race AND runners.touched<=excluded.touched)`,
    code,who,race,now,JSON.stringify(f),finish).run()
  }
  const {results}=await take('SELECT seat,touched,frame,finish FROM runners WHERE code=? AND race=?',code,race).all()
  const end=Math.min(DURATION,...results.filter(r=>r.finish!==null).map(r=>r.finish+CHASE))
  state.runners=players.map((_,i)=>{
   const value=results.find(r=>r.seat===i)
   if(!value)return null
   return {...JSON.parse(value.frame),stamp:value.touched-start,finish:value.finish<=end?value.finish:null}
  })
  state.end=end
  state.over=dt>=end||state.runners.every((r,i)=>players[i].left||r?.finish!=null)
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
 if(request.headers.get('Content-Type')!=='application/json'||Number(request.headers.get('Content-Length'))>3500)return reply({},400)
 try{
  const raw=await request.text()
  if(raw.length>3500)return reply({},413)
  return reply(await api(db,JSON.parse(raw)),200)
 }catch{return reply({err:'retry'},503)}
}
