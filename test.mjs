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
 for(let i=2;i<8;i++)assert.equal((await api('join',{code,name:'Cat'+i})).who,i)
 assert.equal((await api('join',{code,name:'Full'})).err,'full')
 const lobby=await api('stage',{...admin,stage:2})
 assert.equal(lobby.stage,2)
 assert.equal(new Set(lobby.players.map(v=>v.color)).size,8)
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
 assert.equal((await api('poll',admin)).runners[1].x,88)
 assert.equal((await api('reset',{...admin,race})).start,0)
 assert.equal((await api('poll',guestId)).start,0)
 console.log('Eight-player lobby, start, two-way frame sync and reset OK')
}finally{
 assert((await api('leave',admin)).left)
}
