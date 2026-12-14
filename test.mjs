import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const js=['tracks.js','physics.js'].map(f=>readFileSync(new URL(f,import.meta.url),'utf8')).join('\n')
const {layout,makeRunner,step}=new Function(js+'\nreturn {layout,makeRunner,step}')()
const idle={left:false,right:false,jump:false,push:false,peel:false}
const a=makeRunner(0),b=makeRunner(1)
step(a,{...idle,push:true},1/120,10,layout(0),[b],()=>{})
step(b,idle,1/120,20,layout(0),[a],()=>{})
assert(b.stun>20&&b.dx>0)
const c=makeRunner(2)
step(c,{...idle,peel:true},1/120,30,layout(0),[],()=>{})
b.x=c.x-7;b.y=c.y
step(b,idle,1/120,1600,layout(0),[c],()=>{})
assert(b.stun>1600&&b.dx<0)
for(const [stage,lead] of [20,25,10].entries()){
 const platforms=layout(stage),r=makeRunner(0)
 for(let n=1;n<=10800&&!r.finish;n++){
  const p=platforms[r.ground]
  const jump=!p?r.dy< -140:p.type!=='goal'&&r.x>p.x+p.w-lead
  step(r,{...idle,right:true,jump},1/120,n*1000/120,platforms,[],()=>{})
 }
 assert(r.finish>0&&r.finish<=90000)
 console.log('Course',stage+1,'finish',Math.round(r.finish/1000),'s, falls',r.falls)
}
for(let stage=3;stage<8;stage++){
 const lead=[15,15,5,20,15][stage-3]
 const f=layout(stage),r=makeRunner(0),falls=[];let last=0,land=0,max=0
 for(let n=1;n<=10800&&!r.finish;n++){
  const p=f[r.ground]
  if(p&&last!==p.i){last=p.i;land=n;max=Math.max(max,last)}
  let jump=!p?r.dy< -140:p.type!=='goal'&&r.x>p.x+p.w-lead
  let right=true,left=false
  if(p?.block)jump=r.x>p.x+p.w-36
  if(stage===6){
   const next=f[last>=68?[13,14,37,38,55,56][last-68]:last===67?74:last+1],diff=next.x+next.w/2-r.x
   jump=p?n-land>lead:r.dy< -140;right=diff>6;left=diff< -6
  }
  if(p&&p.type==='press'&&r.flat>n*1000/120){right=r.x<p.x+p.w-32;jump=false}
  if(p&&p.type==='drum'&&r.x<p.x+118)jump=r.x>p.x+68
  step(r,{left,right,jump},1/120,n*1000/120,f,[r],e=>{if(e==='fall')falls.push(last)})
 }
 assert.equal(f.filter(p=>p.type==='save').length,3)
 assert(f.cans.length>=5&&f.cans.length<=7)
 assert(r.finish>=55000&&r.finish<=70000,'course '+stage+' time '+r.finish)
 console.log('Course',stage+1,'finish',Math.round(r.finish/1000),'s, falls',r.falls)
}

const logic=new Function(js+'\nreturn {odds,rollLoot,loot,snapshot,useLoot,interact,tickShots,absent,raise,pressHeight,deck,ghostAt,realGoal,gameTick,scoreAt,placements,waterLine,secretBlock,canReady,progress}')()
const silent=()=>{}
const go=(r,f,ms,keys={},crew=[r],emit=silent)=>step(r,{...idle,...keys},1/120,ms,f,crew,emit)
for(let i=0;i<3;i++){
 assert.equal(logic.odds[i].reduce((a,b)=>a+b),100)
 assert.equal(layout(i).cans.length,7)
}
assert(logic.odds[2][0]>logic.odds[0][0])
assert(logic.odds[0][2]>logic.odds[2][2])
{
 const f=layout(2),p=makeRunner(0),q=makeRunner(1),events=[]
 go(p,f,100,{peel:true},[p],e=>events.push(e))
 go(p,f,600);go(p,f,5400,{peel:true})
 assert.equal(logic.snapshot(p).bananas.length,2)
 q.x=p.peel.x
 go(q,f,5410,{},[p,q],e=>events.push(e))
 assert.deepEqual(events,['peel','slip'])
 go(p,f,6100);assert.equal(p.bananas.length,1)
 go(p,f,11400);assert.equal(p.bananas.length,0)
 p.x=f.cans[0].x;go(p,f,12000);assert(logic.loot.includes(p.item))
 const held=p.item
 go(p,f,16100);assert.equal(p.item,held);assert.equal(f.state.cans[0].t,12000)
 assert(!logic.canReady(f.state,0,15999));assert(logic.canReady(f.state,0,16000))
}
for(const name of logic.loot){
 const f=layout(0),p=makeRunner(0),q=makeRunner(1),crew=[p,q]
 p.item=name;go(p,f,100,{item:true},crew);assert.equal(p.item,null)
 if(name==='mint'){
  assert.equal(p.mint,3100)
  for(let i=0;i<20;i++)go(p,f,110+9*i,{right:true})
  assert.equal(p.dx,193.5)
 }
 if(name==='wing'){
  assert.equal(p.wing,6100)
  p.ground=-1;p.y=170;p.coyote=0;go(p,f,150,{jump:true})
  assert(p.dy< -300&&!p.extra)
 }
 if(name==='shield'){
  assert.equal(p.shield,8100)
  go(q,f,200,{push:true});go(p,f,210,{},crew)
  assert.equal(p.shield,0);assert.equal(p.stun,0)
  const hazard=f.find(v=>v.type==='spike')
  Object.assign(p,{x:hazard.x+hazard.w/2,ground:hazard.i,shield:9000})
  go(p,f,2480*2+1800-hazard.i*731)
  assert(!p.shield&&!p.dead)
 }
 if(name==='paw'){
  q.x=p.x+108;go(p,f,200,{push:true});go(q,f,230,{},crew)
  assert(p.push.big&&!p.paw&&q.dx===548)
 }
 if(name==='ink'){
  go(q,f,170,{},crew);assert.equal(q.ink,3100)
  go(p,f,180,{push:true});go(q,f,200,{},crew);assert(!q.stun)
 }
 if(name==='fake'){
  q.x=p.x;go(q,f,150,{},crew);assert(q.dx<0)
  logic.tickShots(p,.01,10101,f,crew);assert.equal(p.shots.length,0)
 }
 if(name==='bone'){
  assert.equal(p.shots[0].target,q.i);go(q,f,150,{},crew);assert.equal(q.stun,950)
  q.item='bone';logic.useLoot(q,f,crew,2200,silent);assert.equal(q.shots[0].target,-1)
 }
 if(name==='yarn'){
  go(q,f,135,{},crew);assert(q.dx>0)
  logic.tickShots(p,.01,200,f,crew);assert.equal(p.shots.length,0)
  p.x=240;p.item='yarn';logic.useLoot(p,f,crew,2100,silent)
  for(let n=0;n<200;n++)logic.tickShots(p,1/120,2150+9*n,f,crew)
  assert.equal(p.shots.length,0)
 }
}
{
 const f=layout(4),p=makeRunner(0)
 logic.raise(f,p,'red11',10)
 assert(!logic.absent(p,f[6],509,f)&&logic.absent(p,f[6],510,f)&&!logic.absent(p,f[6],2510,f))
 logic.raise(f,p,'blue2',100);assert.equal(logic.pressHeight(f,f[3],1000),86)
 assert.equal(f[40].fast,true)
 logic.raise(f,p,'blue40',100)
 assert.notEqual(logic.pressHeight(f,f[41],1330),logic.pressHeight(layout(4),f[41],1330))
 Object.assign(p,{x:f[3].x+f[3].w/2,ground:3})
 go(p,f,4651);assert.equal(p.flat,7651)
}
{
 const f=layout(3),p=makeRunner(0)
 for(const tile of f.filter(v=>v.type==='belt')){
  Object.assign(p,{x:tile.x+10,ground:tile.i,dx:0});go(p,f,100);assert((p.x-tile.x-10)*tile.dir>0)
 }
 const ice=f.find(v=>v.type==='ice')
 Object.assign(p,{ground:ice.i,x:ice.x+10,y:ice.y,dx:100});go(p,f,500);assert(p.dx>95)
 const q=makeRunner(1);q.bananas.push({x:p.x,y:p.y,t:500})
 go(p,f,520,{},[p,q]);assert.equal(p.dx,-274)
 assert.equal(f.filter(v=>v.type==='bait').length,1)
}
{
 const f=layout(5),p=makeRunner(0)
 assert(logic.deck(1500).warn&&logic.deck(4400).slope*logic.deck(12400).slope<0)
 const mast=f.find(v=>v.type==='mast'),x=mast.x+mast.w/2
 Object.assign(p,{ground:mast.i,x});go(p,f,4400);assert.equal(p.x,x)
 const tube=f.find(v=>v.sinks)
 logic.raise(f,p,'sink'+tube.i,200);assert(logic.absent(p,tube,800,f))
}
{
 const f=layout(7),p=makeRunner(0)
 assert(logic.absent(p,f.find(v=>v.type==='ghost'),10,f))
 const tile=f.find(v=>v.block),b=logic.secretBlock(tile)
 Object.assign(p,{x:b.x,y:b.y+27.3,ground:-1,dy:-120});go(p,f,500)
 assert(f.state.flags['block'+tile.i])
 const angry=f.find(v=>v.type==='angry')
 logic.raise(f,p,'angry'+angry.i,1000)
 assert(!logic.ghostAt(f,angry,1499)&&logic.ghostAt(f,angry,1600)&&!logic.ghostAt(f,angry,4500))
 const first=logic.realGoal(f,10)
 logic.raise(f,p,'escape',500);assert.equal(logic.realGoal(f,600),first);assert(logic.realGoal(f,1500)>logic.realGoal(f,600))
}
{
 const f=layout(6),p=makeRunner(0),q=makeRunner(1),third=makeRunner(2)
 p.x=q.x;q.y=p.y-18;q.air=true;q.dy=184
 go(p,f,400,{},[p,q]);assert.equal(p.stun,1200)
 assert(logic.progress(f,q)>logic.progress(f,p))
 f.mode='tide'
 logic.gameTick(f,p,2400,3);assert(f.state.out[0]&&!f.state.done)
 q.y=-500;logic.gameTick(f,third,2550,3)
 assert(f.state.done);assert.deepEqual(logic.placements(f,[p,q,third],2550).map(a=>a.i),[1,2,0])
 assert.equal(logic.waterLine(120000),f.at(-1).y)
}
{
 const f=layout(8),p=makeRunner(0),q=makeRunner(1)
 f.mode='steal';p.x=q.x=240
 logic.gameTick(f,p,500,2);assert.equal(f.state.holder,0)
 p.hurt=3390;logic.gameTick(f,p,3500,2);assert.equal(f.state.holder,-1);assert.equal(f.state.points[0],3000)
 logic.gameTick(f,q,4000,2);logic.gameTick(f,q,34000,2)
 assert.equal(f.state.done,34000);assert.equal(logic.placements(f,[p,q],34000)[0].i,1)
}
console.log('Abilities, traps, branches, vertical ranking and both party modes OK')
// Exercise the pointer handlers with independent pointer IDs and the exact same key mapping used by the game.
{
 const text=f=>readFileSync(new URL(f,import.meta.url),'utf8')
 const client=text('race.js')
 const touch={},listeners={}
 touch.addEventListener=(k,fn)=>listeners[k]=fn
 const [keys,release]=new Function('window','$','mode',client.slice(client.indexOf('const taps='),client.indexOf('function begin'))+';return [getKeys,release]')({addEventListener(){}},()=>touch,'solo')
 const press=(id,key)=>touch.onpointerdown({pointerId:id,preventDefault(){},target:{dataset:{key},setPointerCapture(){}}})
 press(1,'right');press(2,'jump');press(3,'item')
 assert(keys(0).right&&keys(0).jump&&keys(0).item)
 release();assert(!keys(0).jump&&!keys(0).right)
 const heights=[1,60].map(hold=>{
  const f=layout(1),p=makeRunner(0)
  let apex=203
  for(let n=0;n<85;n++){go(p,f,100+n*1000/120,{jump:n<hold});apex=Math.min(apex,p.y)}
  return apex
 })
 assert(heights[1]<heights[0])
 const menu=text('menus.js')
 const [p1,p2]=new Function('window','$','mode',client.slice(client.indexOf('const taps='),client.indexOf('function begin'))+";pressed.add('KeyC');pressed.add('ArrowRight');return [getKeys(0),getKeys(1)]")({addEventListener(){}},()=>touch,'local')
 assert(p1.item&&!p1.right&&!p2.item&&p2.right)
 const catalog=new Function('location','read','navigator',text('words.js')+';return words')({href:'https://example.org'},()=>null,{language:'ko'})
 assert(Object.values(catalog).every(row=>row.length===5&&row.every(Boolean)))
 assert(menu.includes('touchStatus')&&text('template.html').includes('safe-area-inset-left'))
 new Function(['tracks','physics','art','words','menus','race','network'].map(n=>text(n+'.js')).join('\n'))
 console.log('Multi-pointer controls, variable jumps, split keyboard and five locales OK')
}
{
 const {DatabaseSync}=await import('node:sqlite')
 const db=new DatabaseSync(':memory:')
 const schema=readFileSync(new URL('schema.sql',import.meta.url),'utf8')
 db.exec(schema.split('CREATE INDEX IF NOT EXISTS race_frames')[0])
 db.prepare('INSERT INTO parties(code,touched,content) VALUES(?,?,?)').run('ABCDEF',Date.now(),JSON.stringify({players:[{token:'unit',name:'cat',color:2}],race:1,stage:1,start:0}))
 db.exec(schema)
 const DB={prepare(sql){const q=db.prepare(sql);return {bind(...args){return {first:()=>q.get(...args),all:()=>({results:q.all(...args)}),run:()=>({meta:q.run(...args)})}}}}}
 const poll=new Function(js+'\n'+readFileSync(new URL('engine.js',import.meta.url),'utf8')+'\nreturn api')()
 const legacy=await poll(DB,{op:'poll',code:'ABCDEF',token:'unit'})
 assert.equal(legacy.rule,'race');assert.equal(legacy.stage,1);assert.equal(legacy.players[0].name,'cat')
 const replay={players:[{token:'unit',name:'cat',color:2}],race:2,stage:1,start:Date.now()-7450}
 db.prepare('UPDATE parties SET content=? WHERE code=?').run(JSON.stringify(replay),'ABCDEF')
 const delayed=await poll(DB,{op:'frame',code:'ABCDEF',token:'unit',race:2,frame:{x:202,y:203,pick:{id:0,nonce:380}}})
 assert.deepEqual(delayed.arena.cans,{})
 db.close()
 console.log('Existing rooms preserved after migration')
}
const url=new URL('/api',process.argv[2]||'http://127.0.0.1:39581')
async function api(op,payload={}){
 const res=await fetch(url,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({op,...payload})})
 assert.equal(res.status,200)
 return res.json()
}
const host=await api('create',{name:'Host',color:0})
assert.equal(host.who,0)
const {code,token}=host,admin={code,token}
try{
 const guest=await api('join',{code,name:'Guest',color:0})
 assert.equal(guest.who,1)
 const guestId={code,token:guest.token}
 assert.equal((await api('join',{code,name:'Guest'})).err,'duplicate')
 const seats=[admin,guestId]
 for(let i=2;i<8;i++){
  const joined=await api('join',{code,name:'Cat'+i})
  assert.equal(joined.who,i)
  seats.push({code,token:joined.token})
 }
 assert.equal((await api('join',{code,name:'Full'})).err,'full')
 const lobby=await api('stage',{...admin,stage:2})
 assert.equal(lobby.stage,2)
 assert.equal(new Set(lobby.players.map(v=>v.color)).size,8)
 // Open the eight client connections before the synchronized start.
 const ready=await Promise.all(seats.map(seat=>api('poll',seat)))
 assert(ready.every(s=>s.players.length===8))
 const {race,start}=await api('start',admin)
 assert(start>0)
 const seen=await api('poll',guestId)
 assert.equal(start,seen.start)
 assert.equal(seen.stage,2)
 await new Promise(done=>setTimeout(done,Math.max(0,start-seen.now+100)))
 const frame={x:55,y:203,d:1,push:{x:55,y:203,d:1,t:100}}
 await api('frame',{...admin,race,frame})
 const state=await api('frame',{...guestId,race,frame:{x:88,y:203,d:-1}})
 assert.equal(state.runners[0].push.x,55)
 const tick=await api('poll',admin)
 assert.equal(tick.runners[1].x,88)
 const pressedAt=tick.now-start
 const results=await Promise.all(seats.map((seat,i)=>api('frame',{...seat,race,frame:{
  x:202,y:203,d:1,pick:{id:0,nonce:pressedAt},bananas:[{x:190,y:203,t:pressedAt,base:0,owner:i}]
 }})))
 assert.equal(new Set(results.map(s=>s.arena.cans[0].i)).size,1)
 console.log('Pickup window (ms)',Math.max(...results.map(s=>s.now))-Math.min(...results.map(s=>s.now)))
 const snapshot=await api('poll',guestId)
 assert.deepEqual(snapshot.runners.map(p=>p.bananas[0].owner),[0,1,2,3,4,5,6,7])
 const owner=snapshot.arena.cans[0].i
 assert.equal(snapshot.arena.cans[0].nonce,pressedAt)
 const stamp=snapshot.now-snapshot.start
 await api('frame',{...seats[owner],race,frame:{x:200,y:203,shots:[{x:222,y:195,t:stamp,d:1,kind:'yarn'}]}})
 const other=(owner+1)%8
 const shared=await api('frame',{...seats[other],race,frame:{x:224,y:203,hits:{[owner]:stamp},hurt:stamp}})
 assert.equal(shared.runners[owner].shots[0].kind,'yarn')
 assert.equal((await api('poll',admin)).runners[other].hits[owner],stamp)
 assert.equal((await api('reset',{...admin,race})).start,0)
 assert.equal((await api('poll',guestId)).start,0)
 console.log('Eight-player lobby, start, two-way frame sync and reset OK')
 for(const rule of ['tide','steal']){
  const selected=await api('rule',{...admin,rule})
  assert.equal(selected.stage,rule==='tide'?6:8)
  const fresh=await api('start',admin)
  assert.deepEqual(fresh.arena.cans,{})
  assert.equal(fresh.end,120000)
  assert.equal((await api('poll',guestId)).rule,rule)
  await new Promise(resolve=>setTimeout(resolve,Math.max(0,fresh.start-fresh.now+80)))
  const push=(i,x,y,hurt=0)=>api('frame',{...seats[i],race:fresh.race,frame:{x,y,hurt}})
  if(rule==='tide'){
   const lost=await push(1,55,268)
   assert(lost.arena.out[1]!=null&&!lost.over)
   assert.deepEqual((await api('poll',admin)).arena.out,lost.arena.out)
  }else{
   const took=await push(0,240,203)
   assert.equal(took.arena.holder,0)
   const dropped=await push(0,245,203,took.now-took.start+1)
   assert.equal(dropped.arena.holder,-1)
   assert.equal((await api('poll',guestId)).arena.fishX,245)
  }
  await api('reset',{...admin,race:fresh.race})
 }
 console.log('Shared item claims, eight simultaneous clients, projectiles and online party modes OK')
}finally{
 assert((await api('leave',admin)).left)
}
