const world=$('#world'),hud=$('#hud'),pen=hud.getContext('2d')
ctx=world.getContext('2d')
let roster=[],runners=[],course=[],raceStart=0,simTime=0,endTime=0,goalX=0,beep=-1
const taps=new Set(),pressed=new Set(),fingers=new Map()
const keybinds=[['KeyA','KeyD','KeyW','KeyF','KeyG','KeyC'],['ArrowLeft','ArrowRight','ArrowUp','KeyK','KeyL','KeyI']]
const actions=['left','right','jump','push','peel','item']
function getKeys(i){
 const down=k=>pressed.has(k)||taps.has(k)
 const held=[...fingers.values(),...taps]
 const keys={}
 actions.forEach((k,j)=>keys[k]=mode==='local'?down(keybinds[i][j]):
 held.includes(k)||down(['KeyA','KeyD','Space','KeyZ','KeyX','KeyC'][j])||down(['ArrowLeft','ArrowRight','ArrowUp'][j]))
 return keys
}
function release(){taps.clear();pressed.clear();fingers.clear()}
window.addEventListener('blur',release)
window.addEventListener('keydown',e=>{
 if(dialog.open)return
 if(scene==='menu'&&e.code==='Enter'&&!e.isComposing&&e.target.matches('input'))return overlay.querySelector('.big')?.click()
 if(scene!=='play'||e.target.matches('select'))return
 if(e.code==='Escape'){release();exitRace();return}
 if(keybinds.flat().includes(e.code)||['KeyZ','KeyX','Space'].includes(e.code)){
  if(!e.repeat)taps.add(e.code)
  e.preventDefault();pressed.add(e.code)
 }
})
window.addEventListener('keyup',e=>pressed.delete(e.code))
$('#touch').onpointerdown=e=>{
 const k=e.target.dataset.key;if(!k)return
 e.preventDefault();e.target.setPointerCapture(e.pointerId);fingers.set(e.pointerId,k);taps.add(k)
}
for(const event of ['pointerup','pointercancel','lostpointercapture'])$('#touch').addEventListener(event,e=>fingers.delete(e.pointerId))
$('#touch').oncontextmenu=e=>e.preventDefault()
function begin(players,start){
 release();if(dialog.open)dialog.close()
 roster=players;course=layout(stage);course.online=!!party;course.mode=rule;goalX=goalAt(stage)
 runners=players.map((_,i)=>makeRunner(i))
 course.group=runners
 if(rule==='steal')for(const a of runners)a.x=a.i%2?326+Math.floor(a.i/2)*24:154-Math.floor(a.i/2)*24
 raceStart=start;simTime=0;endTime=roundLength(rule);beep=-1;scene='play'
 paintUI()
}
function finishRace(){if(dialog.open)dialog.close();scene='end';release();paintUI()}
function fx(event,r){
 const [a,b,c]=({slip:[850,64,.31],get:[570,1350,.22],use:[340,120,.23],guard:[1200,540,.19],jump:[320,840,.14],push:[220,78,.18],peel:[740,470,.15],bonk:[90,270,.26],fall:[450,52,.45],spawn:[420,630,.14],save:[650,1100,.24],win:[400,1550,.59],crack:[150,48,.15]})[event]
 tone(a,c,'square',b)
 if(['get','bonk','slip','fall'].includes(event)&&navigator.vibrate&&isMobile())navigator.vibrate(event==='get'?18:36)
 if(event==='get')r.pop=simTime+1100
 if(event==='save')r.message=simTime+1000
 if(event==='fall'||event==='bonk')r.shake=simTime+210
}
function advance(ms){
 const me=party?.who??0
 const local=party?[runners[me]]:runners
 const keys=local.map(r=>getKeys(r.i))
 const target=Math.min(ms,endTime)
 // Cap catch-up after a sleeping browser tab. The shared clock keeps moving.
 simTime=Math.max(simTime,target-250)
 const tick=1000/120
 while(simTime+tick<=target){
  simTime+=tick;taps.clear()
  local.forEach((r,j)=>step(r,keys[j],1/120,simTime,course,runners,fx))
  if(!party&&rule!=='race')for(const a of runners)gameTick(course,a,simTime,runners.length)
  if(course.state.done!=null)break
 }
 if(!party){
  if(rule!=='race'){if(course.state.done!=null||ms>=endTime)finishRace();return}
  endTime=Math.min(DURATION,...runners.map(r=>(r.finish??Infinity)+CHASE))
  if(ms>=endTime||runners.every(r=>r.finish!=null))finishRace()
 }else for(const r of runners){
  if(r.i===me||r.tx==null)continue
  const v=Math.abs(r.x-r.tx)>85?1:.22
  r.x+=(r.tx-r.x)*v;r.y+=(r.ty-r.y)*v
 }
}
function cover(t){
 const narrow=matchMedia('(max-width:730px) and (orientation:portrait)').matches
 backdrop(480,270,0,t,stage,true)
 const off=narrow?93:0
 platform(-8,223,126+off,'ground',0,t)
 platform(171+off,212,330,'ground',2,t)
 ctx.save();ctx.translate(off,0)
 for(let j=0;j<6;j++){
  const f=(t*1.4+j/6)%1
  rect(33-f*37,216-j%2*6-Math.sin(f*3)*7,9-f*8,3,WHITE)
 }
 cat(62,223,selected,1,'run',t*.64,3)
 cat(139,(narrow?185:166)+Math.sin(t*3)*7,(selected+1)%8,1,'air',t,2)
 cat(219,212,(selected+2)%8,-1,'kick',t,2)
 const fy=narrow?151:126
 fish(186,fy+Math.sin(t*2)*4,2)
 for(let j=0;j<6;j++)star(186+Math.cos(j*1.04)*24,fy+Math.sin(j*1.04)*16,Math.sin(j+t*4)>0?'#ffce33':WHITE,1)
 ctx.save();ctx.translate(100,223);ctx.scale(1.5,1.5);peel(0,0);ctx.restore()
 cat(301,212,(selected+3)%8,1,'idle',t,2)
 for(const x of [4,17,250,263,356]){
  rect(x,201,2,11,'#327d69');rect(x-2,205,6,2,'#429b65')
  rect(x-1,198,4,8,WHITE);rect(x-3,200,8,4,WHITE);rect(x,201,2,2,'#ff9645')
 }
 ctx.restore()
}
function label(txt,x,y,size=10,color=WHITE,bg=INK,max=180){
 pen.save()
 pen.font=size+'px Jua, sans-serif';pen.textAlign='center';pen.textBaseline='middle'
 if(bg){
  const w=Math.min(max,pen.measureText(txt).width)+size
  pen.fillStyle=bg;pen.beginPath();pen.roundRect(x-w/2,y-size*.77,w,size*1.54,4);pen.fill()
 }else{pen.strokeStyle=INK;pen.lineWidth=size*.2;pen.lineJoin='round';pen.strokeText(txt,x,y,max)}
 pen.fillStyle=color;pen.fillText(txt,x,y,max);pen.restore()
}
function drawLane(index,width,ms,offset){
 const player=runners[index],watch=player.out
 const r=watch?(runners.find(a=>!a.out)||player):player,sec=ms/1000,t=Math.max(0,sec)
 const tower=stage===6
 const cy=tower?Math.round(Math.min(0,r.y-165)):0
 r.cam=Math.round(limit(r.x-width*(tower||stage===8 ? .5 : .33),0,Math.max(0,(tower?420:stage===8?480:goalX+76)-width)))
 const cam=r.cam+(r.shake>ms?Math.round(Math.sin(ms*.12)*3):0)
 for(const c of [ctx,pen]){
  c.save();c.translate(offset,0);c.beginPath();c.rect(0,0,width,270);c.clip()
 }
 backdrop(width,270,tower?cy:cam,t,stage)
 ctx.save()
 if(stage===5){
  ctx.translate(width/2,135);ctx.rotate(deck(Math.max(ms,0)).slope*.058);ctx.translate(-width/2,-135)
 }
 ctx.translate(-cam,-cy)
 for(const p of course){
  if(p.x+p.w<cam-80||p.x>cam+width+80||p.y<cy-50||p.y>cy+380)continue
  const age=crackAge(r,p,ms),y=topAt(p,t)
  if(absent(r,p,ms,course)&&p.type!=='ghost'){
   for(let j=0;j<p.w;j+=9)rect(p.x+j,y,6,2,'#fff9')
   continue
  }
  if(p.type==='blink'){
   const left=2200-p.level*170-blinkPhase(p,ms)
   if(left<530&&Math.floor(ms/80)%2)ctx.globalAlpha=.48
   platform(p.x,y,p.w,p.type,p.i,t)
   rect(p.x+2,y+1,p.w-4,10,'#8823b8')
   rect(p.x+2,y+1,(p.w-4)*left/(2200-p.level*170),6,'#ff95fc')
   ctx.globalAlpha=1
  }else routeTile(course,p,y,ms,r,cy)
  if(p.type==='save')flag(p.x+30,y,t,r.save>=p.i)
  if(p.type==='goal'){
   rect(goalX-2,y-64,4,65,INK)
   for(let j=0;j<5;j++)for(let k=0;k<3;k++)rect(goalX+j*5,y-64+k*5,5,5,(j+k)%2?WHITE:INK)
   if(rule==='race')fish(realGoal(course,ms),y-30+Math.sin(t*5)*3,2)
  }
  danger(p,t)
 }
 if(rule==='tide'){
  const water=waterLine(ms)
  rect(0,water,480,4000,'#087bd5c9');rect(0,water,480,3,'#9efcff')
 }else if(rule==='steal'){
  const holder=runners[course.state.holder]
  fish(holder?.x??course.state.fishX,holder?holder.y-51:184,2)
 }
 drawLoot(course,runners,r,ms)
 const tags=[]
 for(const a of runners){
  const p=a.push
  if(p&&ms>=p.t&&ms-p.t<450){
   const radius=(16+(ms-p.t)*.13)*(p.big?2:1)
   for(let j=0;j<26;j++)rect(p.x+Math.cos(j*.242)*radius,p.y-10+Math.sin(j*.242)*radius*.56,3,3,j%2?WHITE:'#ffe05a')
  }
 }
 for(const a of runners)for(const b of a.bananas){
  if(ms>=b.t&&ms-b.t<6000)peel(b.x,bananaY(b,course,ms),b.owner===index?fur[roster[index].color][0]:'#ff2747',ms-b.t)
 }
 for(const a of [...runners.filter(a=>a!==r),r]){
  if(a.x<cam-12||a.x>cam+width+12||a.y-cy>272||a.y<cy-40||a.out)continue
  const mine=a===r,clr=roster[a.i].color
  if(a.dead){star(a.x,a.y-12,'#fff884',2);continue}
  const pose=a.ouch?'ouch':a.push&&ms-a.push.t<255?'kick':a.air?'air':Math.abs(a.dx)>10||Math.abs(a.x-a.tx)>1?'run':'idle'
  ctx.globalAlpha=mine?1:.83
  if(a.immune>Math.max(0,ms)&&Math.floor(ms/70)%2)ctx.globalAlpha=.54
  ctx.save();ctx.translate(a.x,a.y);if(a.flat>Math.max(0,ms))ctx.scale(1.2,.5);cat(0,0,clr,a.d,pose,t);ctx.restore()
  ctx.globalAlpha=1;aura(a,Math.max(0,ms))
  if(a.ouch)star(a.x,a.y-25,'#ffed47')
  if(!mine&&Math.abs(r.x-a.x)<31&&Math.abs(r.y-a.y)<38)continue
  const x=limit(a.x-cam,25,width-25)
  let y=a.y-cy-32
  while(tags.some(v=>Math.abs(v.x-x)<52&&Math.abs(v.y-y)<14))y-=15
  if(mine)y=a.y-cy-32
  tags.push({x,y});label(roster[a.i].name,x,y,8.5,mine?INK:WHITE,mine?fur[clr][0]:INK,46)
  if(mine){rect(a.x-3,a.y-25,6,1,INK);rect(a.x-2,a.y-24,4,1,INK);rect(a.x-1,a.y-23,2,1,INK)}
 }
 ctx.restore()
 if(r.ink>Math.max(0,ms))obscure(width)
 const remaining=Math.ceil((endTime-Math.max(ms,0))/1000)
 const left=width<300?33:54,right=width-57
 if(rule==='steal'){
  const span=(width-52)/runners.length
  runners.forEach(a=>{
   const x=(a.i+.5)*span
   label((scoreAt(course.state,a.i,ms)/1000).toFixed(1)+'s',x,18,10,INK,fur[roster[a.i].color][0],span-10)
   label(roster[a.i].name,x,33,8,WHITE,INK,span-12)
  })
 }else{
 rect(left,17,right-left,5,INK);rect(left+1,18,(right-left-2)*progress(course,r),3,'#ffdf59')
 for(const a of runners){
  const x=left+(right-left)*progress(course,a)
  circle(x,19,4,INK);circle(x,19,3,fur[roster[a.i].color][0])
 }
 fish(right+6,19)
 }
 label(Math.max(0,remaining)+'s',width-23,19,12,remaining<=15?'#ff9279':WHITE)
 if(rule!=='steal')label(mode==='local'?(index+1)+'P':Math.floor(progress(course,r)*100)+'%',left/2,19,10)
 const mobile=isMobile()&&mode!=='local'
 const ix=width/2,iy=mobile?46:247
 if(!mobile||r.item){
  rect(ix-13,iy-13,26,26,INK);rect(ix-11,iy-11,22,22,r.item?'#ffd650':'#524579')
  if(r.item)lootArt(r.item,ix,iy)
  else label(index&&mode==='local'?'I':'C',ix,iy,10,WHITE,null)
 }
 if(r.item&&(r.pop>ms||!mobile))label(tr(r.item),ix,iy+(mobile?21:-21),9,WHITE,INK,94)
 if(mobile)touchStatus(r,Math.max(0,ms))
 const keys=mode==='local'?index?['K','L']:['F','G']:['Z','X']
 if(!mobile)['push','peel'].forEach((k,j)=>{
  const cd=(r[k]?.t??-10000)+(j?5200:2600)-Math.max(0,ms)
  label(keys[j]+'  '+(cd>0?(cd/1000).toFixed(1):tr(k)),width/2+(j?51:-51),249,10,cd>0?'#bbb9cc':j?'#ffdc56':'#ffad89',INK,53)
 })
 if(ms<600){
  const n=Math.ceil(-ms/1000)
  if(n!==beep){tone(n<=0?890:450,.16);beep=n}
  label(n>3?tr('ready'):n>0?String(n):tr('go'),width/2,96,39,'#ffdf49',null)
 }else if(watch){label(tr('watch')+' · '+roster[r.i].name,width/2,60,12)}else if(r.finish!=null){
  label(tr('goal'),width/2,91,24,'#ffdf49',null)
  label(tr('waitResult'),width/2,119,11)
 }else if(r.message>ms||endTime<DURATION)label(tr(r.message>ms?'save':'last'),width/2,48,12,'#ffda4f')
 ctx.restore();pen.restore()
}
let lastPaint=-100,previousFrame=0,slowFrames=0
function loop(time){
 requestAnimationFrame(loop)
 const play=scene==='play'
 if(time-lastPaint<(play?8:32))return
 lastPaint=time
 const width=480
 if(play){slowFrames=limit(slowFrames+(time-previousFrame>27?2:-.3),0,80);lightArt=slowFrames>28;previousFrame=time}
 if(world.width!==width)world.width=width
 if(!play){
  if(hud.width!==1)hud.width=1
  cover(time/1000);return
 }
 if(hud.width!==width*3){hud.width=width*3;hud.height=810;pen.scale(3,3)}
 pen.clearRect(0,0,width,270)
 const ms=Date.now()+(party?estimate:0)-raceStart
 advance(ms)
 if(mode==='local'){
  const w=Math.floor(width/2)
  drawLane(0,w,ms,0);drawLane(1,width-w,ms,w);rect(w-1,0,2,270,INK)
 }else drawLane(party?.who??0,width,ms,0)
}
