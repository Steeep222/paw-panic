const limit=(v,l,h)=>Math.min(h,Math.max(l,v))
function makeRunner(i){
 const x=40+i*18
 return {i,x,y:203,dx:0,dy:0,d:1,ground:0,air:false,save:0,dead:false,falls:0,finish:null,immune:0,stun:0,
  coyote:.1,buffer:0,jumpWas:false,pushWas:false,peelWas:false,push:null,peel:null,bananas:[],item:null,pick:null,used:0,itemWas:false,mint:0,wing:0,extra:false,shield:0,paw:false,ink:0,flat:0,shots:[],hits:{},hurt:0,signals:{},seenP:{},seenB:{},cracked:{},cam:0}
}
function snapshot(r){
 const {x,y,d,air,ouch,dead,push,peel,bananas,falls}=r
 const {dy,item,pick,used,mint,wing,extra,shield,paw,ink,flat,shots,hits,hurt,signals,ground,save}=r
 return {x,y,d,dy,air,ouch,dead:!!dead,push,peel,bananas,falls,item,pick,used,mint,wing,extra,shield,paw,ink,flat,shots,hits,hurt,signals,ground,save}
}
function crackAge(r,p,t){return t-(r.cracked[p.i]??-10000)}
function absent(r,p,t,f){
 if(p.type==='ghost')return true
 if(f){
  if(p.type==='door'&&windowOn(f,'red'+(p.i+5),t))return true
  if(p.type==='tube'&&windowOn(f,'sink'+p.i,t))return true
 }
 if(p.type==='blink')return blinkPhase(p,t)>=2200-p.level*170
 const age=crackAge(r,p,t);return p.type==='crack'&&age>p.breakMs&&age<2680
}
function step(r,keys,dt,ms,course,others,emit){
 tickShots(r,dt,ms,course,others)
 if(r.finish!=null||r.out)return
 const t=ms/1000
 const tower=course.stage===6
 course.group=others
 if(r.dead){
  if(ms<r.dead)return
  const p=course[r.save]
  Object.assign(r,{x:p.x+38,y:p.y,ground:r.save,air:false,dx:0,dy:0,dead:false,stun:0,immune:ms+1450})
  emit('spawn',r)
 }
 const fail=()=>{
  if(r.dead)return
  r.falls++;r.dead=ms+620;r.ouch=true;emit('fall',r)
 }
 if(keys.jump&&!r.jumpWas)r.buffer=.145
 r.jumpWas=keys.jump
 if(r.ground>=0){
  const p=course[r.ground]
  r.y=topAt(p,t)
  if(absent(r,p,ms,course))r.ground=-1
  else r.coyote=.115
 }
 r.buffer-=dt;r.coyote-=dt
 if(ms>=r.stun){
  if(keys.item&&!r.itemWas&&r.item)useLoot(r,course,others,ms,emit)
  if(!r.item&&!r.pick)for(const box of course.cans){
   if(canReady(course.state,box.id,ms)&&Math.abs(box.x-r.x)<19&&Math.abs(box.y-r.y+10)<22){
    const nonce=Math.floor(ms)
    if(course.online)r.pick={id:box.id,nonce}
    else{
     const rank=placements(course,others,ms).indexOf(r)
     const reward=claimCan(course.state,box.id,r.i,ms,Math.max(0,rank),others.length||1,nonce)
     if(reward)receiveLoot(r,reward.item,emit)
    }
    break
   }
  }
 }
 r.itemWas=!!keys.item
 interact(r,course,others,ms,emit)
 r.ouch=ms<r.stun
 if(!r.ouch){
  const axis=Number(!!keys.right)-Number(!!keys.left)
  if(axis)r.d=axis
  if(keys.push&&!r.pushWas&&ms-(r.push?.t??-9999)>=2600){
   r.push={x:r.x,y:r.y,d:r.d,t:Math.floor(ms),big:r.paw};r.paw=false;emit('push',r)
  }
  if(keys.peel&&!r.peelWas&&r.ground>=0&&ms-(r.peel?.t??-9999)>=5200){
   const p=course[r.ground]
   r.peel={x:limit(r.x-r.d*18,p.x+4,p.x+p.w-4),y:r.y,d:r.d,t:Math.floor(ms),owner:r.i,base:r.ground}
   r.bananas.push(r.peel);emit('peel',r)
  }
  if(r.buffer>0&&(r.coyote>0||(r.wing>ms&&r.extra))){
   if(r.coyote<=0)r.extra=false
   r.dy=r.flat>ms?-163:-326;r.ground=-1;r.buffer=0;r.coyote=0;emit('jump',r)
  }
  if(!keys.jump&&r.dy< -144)r.dy+=1050*dt
  const surface=course[r.ground]
  if(surface)r.speed=surface.boost?1.23:surface.slow ? .86 : 1
  const accel=surface?.type==='ice'?240:r.ground<0?1060:1700
  r.dx+=limit(axis*129*(r.mint>ms?1.5:1)*(r.flat>ms ? .5 : 1)*(r.speed||1)*(course.state.holder===r.i ? .9 : 1)-r.dx,-accel*dt,accel*dt)
 }
 r.pushWas=keys.push;r.peelWas=keys.peel
 const tile=course[r.ground]
 const belt=tile?.type==='belt'?tile.dir*31:tile?.slow?-23:0
 const tilt=course.stage===5&&tile&&!(tile.type==='mast'&&Math.abs(tile.x+tile.w/2-r.x)<15)?deck(ms).slope*53:0
 r.x=limit(r.x+(r.dx+belt+tilt)*dt,10,tower?411:course.stage===8?470:course.at(-1).x+135)
 if(r.ground>=0){
  let p=course[r.ground]
  if(r.x<p.x-5||r.x>p.x+p.w+5)r.ground=-1
 }
 if(r.ground<0){
  const last=r.y
  r.dy=Math.min(480,r.dy+740*dt);r.y+=r.dy*dt
  if(course.stage===7)for(const p of course)if(p.block){
   const b=secretBlock(p)
   if(Math.abs(r.x-b.x)<14&&r.dy<0&&last-19>=b.y+8&&r.y-19<=b.y+8){
    raise(course,r,'block'+p.i,ms);r.y=b.y+27;r.dy=40
   }
  }
  for(const p of course){
   if(r.x<p.x-5||r.x>p.x+p.w+5||absent(r,p,ms,course))continue
   const top=topAt(p,t)
   if(last<=topAt(p,t-dt)+1.2&&r.y>=top&&r.dy>=0){
    r.y=top;r.dy=0;r.ground=p.i
    if(p.type==='crack'&&crackAge(r,p,ms)>=2680){r.cracked[p.i]=ms;emit('crack',r)}
    if(p.type==='save'&&p.i>r.save){r.save=p.i;emit('save',r)}
    break
   }
  }
 }
 r.air=r.ground<0
 if(course.stage>=3)mapContact(r,course,others,ms,emit,fail)
 if(ms>r.immune)for(const p of course){
  if(p.type==='spike'&&Math.abs(r.x-p.x-p.w/2)<14){
   const h=spike(p,t).h
   if(h>2&&r.y>p.y-h+1&&r.y<p.y+15){if(!block(r,ms,emit))fail();break}
  }
  if(!['fish','box'].includes(p.type)||Math.abs(r.x-p.x-p.w/2)>14)continue
  const h=hazardAt(p,t)
  if(p.type==='fish'&&h>p.y-1)continue
  if(h+8>r.y-15&&h-9<r.y-1){if(!block(r,ms,emit))fail();break}
 }
 if(course.mode==='tide'&&r.y>=waterLine(ms))r.out=true
 else if(r.y>268)fail()
 if(course.mode==='race'&&!r.dead&&(tower?r.ground===course.length-1:r.x>=course.at(-1).x+99&&r.y<=course.at(-1).y+1)&&(course.stage!==7||since(course,'escape',ms)>=920)){r.finish=ms;emit('win',r)}
}
function receiveLoot(r,item,emit){r.item=item;r.pick=null;emit('get',r)}
function block(r,ms,emit){
 if(r.immune>ms)return true
 if(r.shield<=ms)return false
 r.shield=0;r.immune=ms+1260;emit('guard',r);return true
}
function useLoot(r,course,group,ms,emit){
 const kind=r.item
 if(!kind||kind==='fake'&&r.ground<0)return
 r.used=Math.floor(ms);r.item=null;emit('use',r)
 if(kind==='mint')r.mint=ms+3000
 else if(kind==='wing'){r.wing=ms+6000;r.extra=true}
 else if(kind==='shield')r.shield=ms+8000
 else if(kind==='paw')r.paw=true
 else{
  const order=placements(course,group.filter(a=>a.finish==null&&!a.out),ms)
  const target=kind==='bone'?order[order.indexOf(r)-1]?.i:null
  r.shots.push({kind,x:r.x,y:r.y-(kind==='fake'?0:9),d:r.d,t:r.used,target:target??-1,vy:0,base:r.ground})
 }
}
function tickShots(r,dt,ms,course,group){
 if(r.bananas.length)r.bananas=r.bananas.filter(b=>ms-b.t<6000)
 if(!r.shots.length)return
 r.shots=r.shots.filter(s=>{
  const age=ms-s.t
  if(s.kind==='ink')return age<3300
  if(s.kind==='fake')return age<10000
  if(age>7000||group.some(a=>a.hits?.[r.i]===s.t))return false
  if(s.end)return ms-s.end<500
  if(s.kind==='bone'){
   const aim=group.find(a=>a.i===s.target)
   if(!aim)s.x+=s.d*242*dt
   else{
    const dx=aim.x-s.x,dy=aim.y-10-s.y,v=Math.min(1,dt*Math.max(270,Math.hypot(dx,dy)/1.4)/(Math.hypot(dx,dy)||1))
    s.x+=dx*v;s.y+=dy*v
   }
  }else{
   const prev=s.y;s.x+=s.d*193*dt;s.vy+=740*dt;s.y+=s.vy*dt
   for(const p of course){
    if(s.x<p.x||s.x>p.x+p.w||absent(r,p,ms,course))continue
    const y=topAt(p,ms/1000)
    if(prev<=y+1&&s.y>=y-7){s.y=y-7;s.vy=0;break}
    if(s.y>y+1&&s.y<y+26){s.end=ms;break}
   }
   if(s.y>course[s.base]?.y+65||s.y>268)s.end=ms
  }
  return true
 })
}
function impact(r,ms,vx,vy,duration,emit,kind){
 if(block(r,ms,emit))return false
 r.dx=vx;r.dy=vy;r.stun=ms+duration;r.immune=ms+1260;r.hurt=Math.floor(ms)
 r.ground=-1;r.coyote=0;r.buffer=0;emit(kind==='banana'?'slip':'bonk',r)
 return true
}
function interact(r,course,others,ms,emit){
 for(const foe of others){
  if(foe===r||foe.i===r.i||foe.out)continue
  const a=foe.push
  if(a&&a.t!==r.seenP[foe.i]&&ms-a.t<950&&ms>=a.t-100){
   r.seenP[foe.i]=a.t
   const m=a.big?2:1
   if(Math.abs(r.x-a.x)<69*m&&Math.abs(r.y-a.y)<40*m)impact(r,ms,(r.x>=a.x?1:-1)*274*m,-149*m,310,emit,'push')
  }
  for(const b of foe.bananas||[]){
   const id='b'+foe.i+'-'+b.t
   if(!r.seenB[id]&&ms-b.t<6000&&ms>=b.t&&Math.abs(r.x-b.x)<13&&Math.abs(r.y-bananaY(b,course,ms))<13){
    r.seenB[id]=true
    impact(r,ms,-r.d*137*(course[r.ground]?.type==='ice'?2:1),-96,515,emit,'banana')
   }
  }
  for(const shot of foe.shots||[]){
   const {kind,x,y,t,target,d}=shot,id='s'+foe.i+'-'+t
   if(r.seenB[id]||ms<t||ms-t>=(kind==='fake'?10000:7000)||shot.end||kind==='bone'&&target>=0&&target!==r.i)continue
   const close=Math.abs(x-r.x)<(kind==='fake'?17:24)&&Math.abs(y-r.y+9)<20
   if(kind==='ink'&&ms-t<3000){
    r.seenB[id]=true
    if(!block(r,ms,emit)){r.ink=t+3000;r.immune=ms+1260;r.hurt=Math.floor(ms);emit('bonk',r)}
   }else if(close&&kind!=='ink'){
    r.seenB[id]=true;r.hits[foe.i]=t
    if(kind==='bone')impact(r,ms,0,0,800,emit,kind)
    else impact(r,ms,kind==='fake'?-r.d*235:d*224,-173,385,emit,kind)
   }
  }
 }
}
function mapContact(r,f,others,ms,emit,fail){
 const tile=f[r.ground]
 if(tile){
  if(['red','blue'].includes(tile.type)&&Math.abs(r.x-tile.x-tile.w/2)<16)raise(f,r,tile.type+tile.i,ms,3200)
  if(tile.sinks)raise(f,r,'sink'+tile.i,ms,3000)
 }
 if(f.stage===6){
  for(const foe of others){
   if(foe===r||foe.dead||foe.out||foe.finish!=null)continue
   if(foe.air&&foe.dy>0&&Math.abs(foe.x-r.x)<15&&Math.abs(foe.y-r.y+18)<9)impact(r,ms,0,0,800,emit,'stomp')
  }
 }
 for(const p of f){
  const dx=r.x-p.x-p.w/2,dy=p.y-r.y
  if(Math.abs(dx)>600)continue
  if(p.type==='press'&&Math.abs(dx)<18&&dy>=-1&&pressHeight(f,p,ms)<82&&dy+17>=pressHeight(f,p,ms)&&r.flat<=ms&&!block(r,ms,emit)){
   r.flat=ms+3000;r.immune=ms+1260;emit('bonk',r)
  }
  if(p.type==='drum'&&Math.abs(barrelX(p,ms)-r.x)<15&&dy>=-2&&dy<22)impact(r,ms,-r.d*186,-148,330,emit,'drum')
  if(p.type==='bait'){
   if(Math.abs(dx)<27&&Math.abs(dy)<40)raise(f,r,'bait'+p.i,ms,2800)
   const age=since(f,'bait'+p.i,ms)
   if(age>=500&&age<1400&&Math.abs(dx)<15&&Math.abs(dy-50*Math.sin((age-500)*Math.PI/900))<18&&!block(r,ms,emit))fail()
  }
  if(p.type==='angry'){
   if(Math.abs(dx)<67&&Math.abs(dy)<66)raise(f,r,'angry'+p.i,ms,6000)
   const a=ghostAt(f,p,ms)
   if(a&&Math.abs(a.x-r.x)<18&&Math.abs(a.y-r.y+10)<15&&r.cloud!==f.state.flags['angry'+p.i].t){r.cloud=f.state.flags['angry'+p.i].t;impact(r,ms,-169,-137,320,emit,'angry')}
  }
  if(p.type==='decoy'&&Math.abs(dx)<21&&Math.abs(dy-23)<25)raise(f,r,'decoy',ms,3400)
 }
 if(f.stage===7){
  const sig=f.state.flags.decoy,age=since(f,'decoy',ms)
  if(sig&&sig.by===r.i&&age>=500&&age<1000&&r.trick!==sig.t){r.trick=sig.t;impact(r,ms,-242,-159,370,emit,'fish')}
  if(r.x>f.at(-1).x-85)raise(f,r,'escape',ms)
 }
}
