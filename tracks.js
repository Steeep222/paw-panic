const DURATION=90000,CHASE=15000,MAX=8
// Each row defines a landing. Gap, elevation, width, special tile.
const routes=[
 [[48,0,75],[42,30,85,'crack'],[40,56,70],[63,8,100,'fish'],[54,15,138,'save'],
 [50,44,58],[48,30,62,'crack'],[42,57,86,'box'],[54,20,85],[48,10,138,'save'],
 [44,42,92,'fish'],[56,66,68],[49,36,70,'crack'],[52,24,88,'box'],[61,32,138,'save'],
 [40,58,74,'crack'],[54,30,84,'fish'],[57,45,80,'box'],[45,12,90,'crack'],[66,4,165,'goal']],
 [[48,23,75],[58,43,78,'box'],[65,18,65,'lift'],[50,38,56,'crack'],[63,5,135,'save'],
 [48,29,54,'crack'],[46,55,60,'crack'],[56,24,63,'lift'],[60,21,97,'fish'],[56,39,135,'save'],
 [49,50,73,'box'],[65,25,57,'lift'],[48,52,64,'crack'],[65,7,86,'fish'],[61,10,135,'save'],
 [51,35,56,'crack'],[49,55,85,'box'],[66,23,75,'lift'],[57,48,58],[71,11,165,'goal']],
 [[50,30,68,'crack'],[56,12,79,'fish'],[61,38,53],[50,61,74,'box'],[75,6,136,'save'],
 [60,31,51,'lift'],[58,53,58,'crack'],[74,9,79,'fish'],[57,33,58,'crack'],[55,47,135,'save'],
 [57,29,77,'box'],[65,48,58,'crack'],[63,21,65,'lift'],[59,45,78,'fish'],[64,14,135,'save'],
 [66,34,51,'crack'],[51,58,61,'box'],[74,7,75,'fish'],[51,28,56,'lift'],[65,40,62,'crack'],
 [58,15,58,'crack'],[58,40,165,'goal']]
]
const tricks=[
 {3:'spike',9:'blink',12:'spike',19:'blink'},
 {1:'spike',6:'blink',13:'spike',16:'blink',19:'spike'},
 {3:'blink',6:'spike',9:'blink',12:'spike',16:'blink',20:'spike'}
]
function blinkPhase(p,ms){return (ms+p.i*513+30000)%3000}
function spike(p,t){
 const phase=(t+p.i*.731)%2.48
 return {warn:phase>1.0&&phase<1.48,h:Math.max(0,Math.min(20,(phase-1.48)*180,(2.4-phase)*150))}
}
function layout(index){
 if(index>=3)return buildRoute(index)
 const floor=[{x:0,y:203,w:246,type:'start',i:0}]
 for(const [gap,rise,w,type='plain'] of routes[index]){
  const prev=floor.at(-1)
  const i=floor.length,kind=tricks[index][i]||type
  const extra=[5,8,12][index]
  const span=w>110?w:Math.max(41,w-extra)
  floor.push({x:prev.x+prev.w+Math.min(gap+extra,81),y:203-rise,w:span,type:kind,i,level:index,breakMs:[470,390,320][index]})
 }
 return prepareCourse(floor,index)
}
function goalAt(index){const p=layout(index).at(-1);return p.x+(index===6?45:99)}
function topAt(p,t){return p.y+(p.type==='lift'?Math.sin(t*2.25+p.i)*17:0)}
function hazardAt(p,t){
 const a=(t+p.i*1.271)%(p.type==='box'?3.35:2.9)
 if(p.type==='fish')return p.y+18-53*Math.max(0,Math.sin((a-1.04)*Math.PI/1.35))
 if(p.type==='box')return a<1.78?-36:Math.min(p.y-11,-36+Math.pow(a-1.78,2)*470)+(a>2.7?Math.pow(a-2.7,2)*480:0)
 return 999
}
const loot=['mint','wing','shield','yarn','bone','ink','fake','paw']
const odds=[
 [4,15,23,15,4,7,24,8],
 [10,15,7,15,9,19,6,19],
 [26,15,5,15,25,5,4,5]
]
function rollLoot(rank,count,rng=Math.random){
 const table=count===1?[28,28,29,0,0,0,0,15]:odds[Math.round(2*rank/(count-1))]
 let draw=rng()*100
 return loot[table.findIndex(weight=>(draw-=weight)<0)]||'mint'
}
function newArena(){
 return {cans:{},flags:{},out:{},points:{},holder:-1,since:0,fishX:240,fishY:203,lock:0}
}
function prepareCourse(floor,index){
 floor.stage=index;floor.state=newArena();floor.mode='race'
 const slots=index<3?[0,2,5,8,10,15,18]:floor.slots||[]
 floor.cans=slots.map((i,id)=>{
  const p=floor[i]
  return {id,i,x:p.x+(i?p.w*.55:202),y:p.y-17}
 })
 return floor
}
function bananaY(b,floor,ms){
 const p=floor[b.base]
 return p?.type==='lift'?topAt(p,ms/1000):b.y
}
function canReady(arena,id,ms){return !arena.cans[id]||ms-arena.cans[id].t>=4000}
function claimCan(arena,id,who,t,rank,count,nonce){
 if(!canReady(arena,id,t))return false
 return arena.cans[id]={i:who,t,item:rollLoot(rank,count),nonce}
}
function distanceOn(floor,r){return floor.stage===6?203-r.y:r.x}
function raceOrder(floor,group){
 return group.slice().sort((a,b)=>(a.finish??Infinity)-(b.finish??Infinity)||distanceOn(floor,b)-distanceOn(floor,a)||a.i-b.i)
}
const grades=[1,2,3,2,3,3,4,5]
function buildRoute(stage){
 const f=[]
 const add=(x,y,w,type,detail={})=>f.push({x,y,w,type,i:f.length,breakMs:430,level:2,...detail})
 if(stage===8){
  add(0,203,480,'arena')
  f.slots=[0,0,0,0];prepareCourse(f,stage)
  f.cans.forEach((box,i)=>box.x=[44,123,357,436][i])
  return f
 }
 add(0,203,stage===6?420:246,'start')
 f.slots=[0,8,16,26,36,45,52]
 if(stage===6){
  // Four flights. Wide landings let a runner turn around or recover from a fall.
  for(let i=1;i<=68;i++){
   const col=3-Math.abs(3-i%6),x=79+col*84,y=203-i*50
   const type=i===68?'goal':i%17===0?'save':i%7===4?'beam':'ledge'
   const w=type==='save'?137:96
   add(x-w/2,y,w,type)
  }
  f.slots=[0,10,19,28,39,50,62]
  // A narrow direct jump and a two-step outer staircase.
  for(const i of [13,37,55]){
   f[i].w=46;f[i].x+=25
   add(7,f[i].y+26,54,'step')
   add(6,f[i].y-17,125,'step')
  }
  // Keep the finish as the final collision tile. Step ids stay unique.
  const top=f.splice(68,1)[0];f.push(top)
  f.forEach((p,i)=>p.i=i)
  return prepareCourse(f,stage)
 }
 const branch=[],styles={
  3:['plain','ice','belt','plain','belt','ice','plain','fish','belt','plain','ice','plain','belt','plain'],
  4:['plain','plain','press','plain','red','plain','plain','press','plain','plain','plain','plain','plain','plain'],
  5:['deck','mast','deck','drum','deck','tube','mast','deck','drum','deck','tube','deck','deck','deck'],
  7:['cloud','cloud','cloud','angry','cloud','cloud','cloud','cloud','cloud','cloud','angry','cloud','cloud','cloud']
 }
 let end=246
 for(let i=1;i<=56;i++){
  const col=(i-1)%14,part=Math.floor((i-1)/14)
  let type=styles[stage][col],y=203-[0,18,32,10,24,36,15,0][i%8]
  let gap=36+(i*7)%13,w=92+(i%4)*5
  const detail={part,dir:i%2?1:-1}
  if(stage===4){
   if(type==='press'&&i!==50)type='plain'
   if([2,19,40].includes(i)){type='blue';detail.fast=i===40}
   if([3,20,41].includes(i)){type='press';detail.switchId=i-1}
   if([11,26,39,53].includes(i))type='red'
   if([6,21,34,48].includes(i))type='door'
  }
  if(stage===5&&type==='drum'){w=137;gap=35}
  if(stage===5&&type==='tube')detail.sinks=i%3!==0
  if(stage===7&&[8,24,38,48].includes(i)){detail.block=true;y=190}
  if(i>=16&&i<=19){
   if(i===16)y=179
   if(i>=17){
    // Slower lower platforms plus a quicker high path with small landing zones.
    y=208;type=stage===3?'belt':'low';detail.slow=true;detail.dir=-1
    branch.push({x:end+gap+4,y:127+(i%2)*6})
   }
  }
  if(stage===3&&i===36)type='ice'
  if(stage===3&&i>=52&&i<=54){type=i===53?'bait':'plain';y=183}
  if(stage===7&&i===54){type='decoy';y=188}
  if(i%14===0){type=i===56?'goal':'save';y=198;w=i===56?196:148}
  add(end+gap,y,w,type,detail);end+=gap+w
 }
 if(stage===3)f.slots=[0,12,23,38,52,53,54]
 f[20].w+=25;f[20].x-=25
 const goal=f.pop()
 for(const a of branch)add(a.x,a.y,86,stage===3?'awning':'high',{boost:true})
 if(stage===7)for(const i of [6,22,33,46]){
  const p=f[i];add(p.x-41,p.y-42,64,'ghost')
 }
 f.push({...goal,i:f.length})
 return prepareCourse(f,stage)
}
function raise(f,r,id,ms,reuse=Infinity){
 const prev=f.state.flags[id]
 if(prev!=null&&ms-prev.t<reuse)return
 const sig={t:Math.floor(ms),by:r.i,x:Math.round(r.x),y:Math.round(r.y)}
 f.state.flags[id]=sig;r.signals[id]=sig
}
function since(f,id,ms){return ms-(f.state.flags[id]?.t??-100000)}
function windowOn(f,id,ms){const age=since(f,id,ms);return age>=500&&age<2500}
function pressHeight(f,p,ms){
 const sig=f.state.flags['blue'+p.switchId]
 let time=ms+p.i*693
 if(sig){
  const delta=Math.max(0,Math.min(2000,ms-sig.t-500))
  if(f[p.switchId].fast)time+=delta
  else if(delta>0&&delta<2000)return 86
  else time-=delta
 }
 return Math.max(0,Math.min(86,Math.abs(time%3100-1630)*.17-28))
}
function deck(ms){
 const phase=ms%8000
 return {warn:phase>=1000&&phase<2000,slope:phase<2000||phase>=6800?0:Math.sin((phase-2000)*Math.PI/4800)*(Math.floor(ms/8000)%2?1:-1)}
}
function barrelX(p,ms){
 const k=deck(ms).slope
 return p.x+p.w-32+Math.sin(ms*.0028+p.i)*9+10*k
}
function ghostAt(f,p,ms){
 const sig=f.state.flags['angry'+p.i]
 if(!sig)return null
 const age=ms-sig.t-500
 if(age<0||age>=3000)return null
 const target=f.group?.find(a=>a.i===sig.by)||sig
 const follow=Math.min(1,age*.092/(Math.hypot(target.x-p.x,target.y-p.y+58)||1))
 return {x:p.x+follow*(target.x-p.x),y:p.y-69+follow*(target.y-11-p.y+69)}
}
function secretBlock(p){return {x:p.x+p.w+18,y:p.y-94}}
function realGoal(f,ms){
 const p=f.at(-1)
 const escaped=f.state.flags.escape?limit01((since(f,'escape',ms)-500)/420):0
 return p.x+(f.stage===6?45:f.stage===7?5+94*escaped:99)
}
const limit01=n=>Math.max(0,Math.min(1,n))
const ruleNames=['race','tide','steal']
function roundLength(rule){return rule==='race'?DURATION:120000}
function waterLine(ms){return 260-3457*limit01(ms/120000)}
function progress(f,r){
 return limit01(distanceOn(f,r)/(f.stage===6?203-f.at(-1).y:f.at(-1).x+99))
}
function scoreAt(state,i,ms){
 return Math.min(30000,(state.points[i]||0)+(state.holder===i?Math.max(0,Math.min(ms,120000)-state.since):0))
}
function gameTick(f,r,ms,count,leaving=false){
 const s=f.state,i=r.i
 if(ms<0||s.done!=null)return
 if(f.mode==='tide'){
  if(s.out[i]==null&&(leaving||waterLine(ms)<=r.y||ms>=120000))s.out[i]=ms
  if(Object.keys(s.out).length>=count-1||ms>=120000)s.done=ms
 }
 if(f.mode!=='steal')return
 if(s.holder>=0&&scoreAt(s,s.holder,ms)>=30000){s.done=s.since+30000-(s.points[s.holder]||0);return}
 if(ms>=120000){s.done=120000;return}
 if(s.holder===i){
  if(leaving||r.hurt>0&&r.hurt!==s.beforeHit){
   s.points[i]=scoreAt(s,i,ms);s.holder=-1;s.fishX=Math.max(20,Math.min(460,r.x))
   s.lock=ms+360;s.former=i
  }
 }else if(!leaving&&s.holder<0&&ms>=s.lock+(s.former===i?440:0)&&Math.abs(s.fishX-r.x)<23&&Math.abs(s.fishY-r.y)<29){
  s.holder=i;s.since=ms;s.beforeHit=r.hurt||0
 }
}
function placements(f,group,ms){
 const s=f.state
 if(f.mode==='tide')return group.slice().sort((a,b)=>(s.out[b.i]??Infinity)-(s.out[a.i]??Infinity)||a.y-b.y)
 if(f.mode==='steal')return group.slice().sort((a,b)=>scoreAt(s,b.i,ms)-scoreAt(s,a.i,ms))
 return raceOrder(f,group)
}
