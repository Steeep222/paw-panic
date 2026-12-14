const limit=(v,l,h)=>Math.min(h,Math.max(l,v))
function makeRunner(i){
 const x=40+i*18
 return {i,x,y:203,dx:0,dy:0,d:1,ground:0,air:false,save:0,dead:false,falls:0,finish:null,immune:0,stun:0,
  coyote:.1,buffer:0,jumpWas:false,pushWas:false,peelWas:false,push:null,peel:null,seenP:{},seenB:{},cracked:{},cam:0}
}
function snapshot(r){
 const {x,y,d,air,ouch,dead,push,peel,falls}=r
 return {x,y,d,air,ouch,dead,push,peel,falls}
}
function crackAge(r,p,t){return t-(r.cracked[p.i]??-10000)}
function absent(r,p,t){
 if(p.type==='blink')return blinkPhase(p,t)>=2200-p.level*170
 const age=crackAge(r,p,t);return p.type==='crack'&&age>p.breakMs&&age<2680
}
function step(r,keys,dt,ms,course,others,emit){
 if(r.finish!=null)return
 const t=ms/1000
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
  if(absent(r,p,ms))r.ground=-1
  else r.coyote=.115
 }
 r.buffer-=dt;r.coyote-=dt
 if(ms>=r.immune)for(const foe of others){
  if(!foe||foe.i===r.i)continue
  const a=foe.push,b=foe.peel
  if(a&&a.t!==r.seenP[foe.i]&&ms-a.t<950&&ms>=a.t-100){
   r.seenP[foe.i]=a.t
   if(Math.abs(r.x-a.x)<69&&Math.abs(r.y-a.y)<40){
    r.dx=(r.x>=a.x?1:-1)*274;r.dy=-149;r.stun=ms+310;r.immune=ms+1260;r.ground=-1;r.coyote=0;emit('bonk',r);break
   }
  }
  if(b&&b.t!==r.seenB[foe.i]&&ms-b.t<6000&&ms>=b.t&&Math.abs(r.x-b.x)<12&&Math.abs(r.y-b.y)<10){
   r.seenB[foe.i]=b.t;r.dx=-r.d*137;r.dy=-96;r.stun=ms+515;r.immune=ms+1120;r.ground=-1;r.coyote=0;emit('bonk',r);break
  }
 }
 r.ouch=ms<r.stun
 if(!r.ouch){
  const axis=Number(keys.right)-Number(keys.left)
  if(axis)r.d=axis
  if(keys.push&&!r.pushWas&&ms-(r.push?.t??-9999)>=2600){
   r.push={x:r.x,y:r.y,d:r.d,t:Math.floor(ms)};emit('push',r)
  }
  if(keys.peel&&!r.peelWas&&r.ground>=0&&ms-(r.peel?.t??-9999)>=5200){
   r.peel={x:r.x-r.d*7,y:r.y,d:r.d,t:Math.floor(ms)};emit('peel',r)
  }
  if(r.buffer>0&&r.coyote>0){
   r.dy=-326;r.ground=-1;r.buffer=0;r.coyote=0;emit('jump',r)
  }
  if(!keys.jump&&r.dy< -144)r.dy+=1050*dt
  const accel=r.ground<0?1060:1700
  r.dx+=limit(axis*129-r.dx,-accel*dt,accel*dt)
 }
 r.pushWas=keys.push;r.peelWas=keys.peel
 r.x=limit(r.x+r.dx*dt,10,course.at(-1).x+130)
 if(r.ground>=0){
  let p=course[r.ground]
  if(r.x<p.x-5||r.x>p.x+p.w+5)r.ground=-1
 }
 if(r.ground<0){
  const last=r.y
  r.dy=Math.min(480,r.dy+740*dt);r.y+=r.dy*dt
  for(const p of course){
   if(r.x<p.x-5||r.x>p.x+p.w+5||absent(r,p,ms))continue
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
 if(ms>r.immune)for(const p of course){
  if(p.type==='spike'&&Math.abs(r.x-p.x-p.w/2)<14){
   const h=spike(p,t).h
   if(h>2&&r.y>p.y-h+1&&r.y<p.y+15){fail();break}
  }
  if(!['fish','box'].includes(p.type)||Math.abs(r.x-p.x-p.w/2)>14)continue
  const h=hazardAt(p,t)
  if(p.type==='fish'&&h>p.y-1)continue
  if(h+8>r.y-15&&h-9<r.y-1){fail();break}
 }
 if(r.y>268)fail()
 if(!r.dead&&r.x>=course.at(-1).x+99&&r.y<=course.at(-1).y+1){r.finish=ms;emit('win',r)}
}
