const INK='#232141',WHITE='#fff8e8'
const fur=[
 ['#ff9d43','#d65930','#ffd69e'],['#86bfff','#5159b9','#d2eaff'],
 ['#f68ab6','#c54877','#ffd0dc'],['#73dbad','#27857b','#c6ffe3'],
 ['#b39afa','#7756b6','#eadbff'],['#fff4d9','#c18b77','#fffcef'],
 ['#fcd746','#d3892a','#fff2ad'],['#74729a','#474268','#afabc8']]
const themes=[
 ['#62bffc','#a1e3ff','#ffe9b9','#65b7d8','#448ebd','#39c8e0','#2b96cf','#81df67','#40ac65','#ce7753','#9d4b54','#ff7255'],
 ['#ff897e','#ffb17d','#ffe490','#e68b83','#b6597a','#feaa6f','#bd627d','#f8c144','#f38539','#ae5161','#733e60','#8851ac'],
 ['#312b74','#6351a5','#f092bd','#764e9a','#51397e','#635cc4','#46388a','#60e5cc','#3697b0','#6a527f','#403862','#e35890']]
let lightArt=false,ctx,theme=themes[0]
function rect(x,y,w,h,c){ctx.fillStyle=c;ctx.fillRect(Math.round(x),Math.round(y),Math.ceil(w),Math.ceil(h))}
function circle(x,y,r,c){
 for(let j=-r;j<=r;j++){const d=Math.round(Math.sqrt(r*r-j*j));rect(x-d,y+j,d*2+1,1,c)}
}
function bitmap(rows,pal,x,y,s=1){
 rows.forEach((row,j)=>{for(let i=0;i<row.length;i++)if(pal[row[i]])rect(x+i*s,y+j*s,s,s,pal[row[i]])})
}
function star(x,y,c='#fff',s=1){
 rect(x,y-3*s,s,7*s,c);rect(x-3*s,y,7*s,s,c);rect(x-s,y-s,3*s,3*s,c)
}
function cat(x,y,color,dir=1,pose='idle',time=0,s=1){
 const [a,b,h]=fur[color],blink=pose==='idle'&&(time+color*.51)%4>3.86
 const pal={X:INK,A:a,B:b,H:h,W:'#fff9eb',P:'#fa7580',D:'#a54350',R:'#ef4e4c',Y:'#ffda5c'}
 const run=pose==='run',air=pose==='air',ouch=pose==='ouch',kick=pose==='kick'
 const phase=Math.floor(time*13)%4,leap=air||kick,k=leap?1:run?phase%2:0
 ctx.save();ctx.translate(Math.round(x),Math.round(y));ctx.scale(dir*s,s)
 if(ouch)ctx.rotate(.34)
 if(run||kick)ctx.transform(1,0,-.11,1,0,0)
 // The tail, legs and paws move independently of the face.
 const wag=Math.round(Math.sin(time*7+color)*1.25)
 const tail=run||leap?['XXX.........','XHHXXX......','XHAAABXXX...','.XXAAABBBXX.','...XXXXBBBBX','.......XXXX.']:['.XXX....','XWHHX...','XHAAAX..','.XXAAX..','..XAAX..','..XAAAX.','...XAAAX','....XXXX']
 bitmap(tail,pal,run||leap?-16:-12,run||leap?-8-k:-11+wag)
 const dx=leap?3:run?[3,0,-2,1][phase]:0
 bitmap(['.XXX.','XHHHX','XXXXX'],pal,-6-dx,-3-k)
 bitmap(['.XXX.','XWWWX','XXXXX'],pal,2+dx,-3-k)
 ctx.translate(0,-k)
 bitmap(['..XXXXXXXXX...','.XBAAAAAAAAX..','XBAAWWWWWWAAX.','XBAAWWWWWWAAX.','.XBAAWWWWAAX..','..XXXXXXXXX...'],pal,-7,-8)
 bitmap(['XX....XXXXXXXX......','XAX.XXHHHHHHHHXX..XX','XHAXHHAABAAABAHHXXAX','XPHAAAABAAAABAAAAHAX','XPAAABAAAAAABAAAAPAX','XHAAAAAAAAAAAAAAAABX','XAAAAAWWAAAAAWWAAABX','XBAAAWWWWAAAWWWWAABX','XBAAWWWWWWWWWWWWAABX','XBAPPPWWWWWWWWWPPPAX','.XBWWWWWWWWWWWWWWBX.','..XXWWWWWWWWWWWWXX..','....XXXXXXXXXXXX....'],pal,-9,-19+(pose==='idle'&&Math.sin(time*4+color)>.45?1:0))
 const bob=pose==='idle'&&Math.sin(time*4+color)>.45?1:0
 ctx.translate(0,bob)
 for(const v of [-3,5]){
  if(ouch)bitmap(['X.X','.X.','X.X'],pal,v,-13)
  else if(blink)rect(v,-11,3,1,INK)
  else{rect(v,-13,2,3,INK);if(kick)rect(v+(v<0?-1:1),-14,2,1,INK)}
 }
 bitmap(ouch?['.XX.','XPPX','.XX.']:['..X..','X.X.X','.X.X.'],pal,0,-11)
 rect(-5,-6,11,1,INK);rect(-5,-6,10,1,color===2?'#cf4354':'#ef5248');rect(1,-6,2,2,'#ffdc4a')
 if(kick){
  bitmap(['..XXXXX..','.XWWWWWX.','XWWPWPWWX','XWWWPPWWX','.XWWWWWX.','..XXXXX..'],pal,7,-10)
 }else bitmap(['.XX.','XWWX','.XX.'],pal,4+(run?dx:0),-5)
 ctx.restore()
}
function avatar(i){
 const cv=document.createElement('canvas');cv.width=31;cv.height=23
 const old=ctx;ctx=cv.getContext('2d');cat(15,21,i);ctx=old;return cv.toDataURL()
}
function fish(x,y,s=1){
 ctx.save();ctx.translate(x,y);ctx.scale(s,s)
 bitmap(['.......XXXXX.....','XX...XXWWYYYXX...','XYXXXWWYYYYYYYX..','XYYXYWYYYYYXYYYX.','.XYXYYYOYYYXYYYX.','XYYXYOOOYYYYYYX..','XYXXXOOOOOYYXX...','XX...XXXXXXXX....'],{X:INK,Y:'#ffdb48',W:'#fffacd',O:'#ff933e'},-8,-4)
 ctx.restore()
}
function peel(x,y,rim=INK,age=0){
 if(age>=4500&&Math.floor(age/110)%2)ctx.globalAlpha=.33
 ctx.save();ctx.translate(Math.round(x),Math.round(y));ctx.scale(Math.floor(age/220)%2?-1:1,1)
 const sprite=['.........XXX........','........XOOX........','........XYYX........','........XYYX........','.......XWYYX........','.......XWYX.........','......XWYYX.........','..XX..XWYYX....XX...','.XYXXXWYYYYX..XYYX..','.XYWYYWYXXYYXXYYX...','..XYWYXXOOXYYYYX....','..XOOXYYYOXXOOX.....','.XYYYWYYOOYYXXOOX...','XWYYYYXXXOYYYYYYOX..','XYYXXX...XXOOOYYYX..','.XX........XXXXXX...']
 for(const [u,v] of [[1,0],[-1,0],[0,1],[0,-1]])bitmap(sprite,{X:rim},-9+u,-17+v)
 bitmap(sprite,{X:INK,Y:'#ffed38',W:WHITE,O:'#ec8a19'},-9,-17)
 ctx.restore();ctx.globalAlpha=1
}
function cloud(x,y,size,c,shade){
 ctx.save();ctx.translate(Math.round(x),Math.round(y));ctx.scale(size,size)
 for(const [ox,oy,w,h] of [[0,0,57,4],[4,-4,47,5],[10,-8,30,6],[15,-13,17,6],[19,-16,10,5],[35,-9,10,6],[47,-4,10,4],[54,1,8,3]])rect(ox,oy,w,h,c)
 rect(1,4,61,2,shade);rect(7,6,41,2,shade);rect(38,1,16,3,shade);rect(32,3,8,1,shade)
 ctx.restore()
}
function hills(x,y,w,color,height,off){
 for(let i=0;i<w+5;i+=4){
  let j=i+off+x
  const h=Math.round(height*(.54+.21*Math.cos(j*.047)+.19*Math.sin(j*.086)+.08*Math.sin(j*.211)))
  rect(i,y-h,4,h+1,color)
 }
}
function house(x,y,w,h,cl,roof,night){
 rect(x,y-h,w,h,cl);rect(x+w-4,y-h,4,h,theme[4])
 for(let i=0;i<5;i++)rect(x-2+i*2,y-h-i*2,w+4-i*4,2,roof)
 rect(x-2,y-h,w+4,2,theme[4])
 for(let r=0;r<h/10-1;r++)for(let j=4;j<w-6;j+=7){rect(x+j,y-h+5+r*9,3,5,theme[4]);rect(x+j,y-h+5+r*9,2,3,night?'#ffe791':'#7abed0')}
}
function beacon(x,y,night){
 for(let i=0;i<56;i++){
  const w=8+Math.floor(i/13)
  rect(x-w-1,y-56+i,w*2+2,1,'#4a527e')
  rect(x-w,y-56+i,w*2,1,i%19<10?'#fff4d9':'#f56862')
  rect(x+w-5,y-56+i,5,1,i%19<10?'#c9d3de':'#ca5365')
 }
 rect(x-12,y-59,24,4,'#48547d');rect(x-7,y-70,14,11,'#325078');rect(x-5,y-69,10,9,'#ffe699')
 rect(x,y-69,2,9,'#647695')
 for(let i=0;i<5;i++)rect(x-10+i*2,y-71-i*2,20-i*4,2,'#e65959')
 rect(x-1,y-85,2,7,'#48547d');rect(x,y-85,9,4,'#ff743b')
 for(let i=0;i<3;i++)rect(x-2,y-53+i*19,4,6,'#497596')
}
function backdrop(w,h,cam,t,stage,menu=false){
 const zone=stage
 stage=[0,1,2,0,1,2,2,0,1][stage]??0
 theme=themes[stage]
 const [sky,mid,light,far,near,water,deep]=theme,night=stage===2
 const sea=menu?189:185
 const grad=ctx.createLinearGradient(0,0,0,sea)
 grad.addColorStop(0,sky);grad.addColorStop(.72,mid);grad.addColorStop(1,light)
 ctx.fillStyle=grad;ctx.fillRect(0,0,w,sea)
 const sx=menu?217:Math.floor(w*.78)
 circle(sx,menu?98:68,21,night?'#fdf3ff':'#ffdd69');circle(sx,menu?98:68,18,night?'#fffee1':'#fff2a1')
 if(night)circle(sx-7,59,17,sky)
 for(let i=0;i<30;i++){
  const x=((i*83+37-cam*.055)%(w+25)+w+25)%(w+25),y=(i*97)%128+5
  if(night||i%5===1)star(x,y,Math.sin(t*3+i)>.4?'#ffffde':'#ffffff77',1)
 }
 for(let i=0;i<(lightArt?3:9);i++){
  const x=((i*103+14+(i%3+1)*t*1.5-cam*.095)%(w+170)+w+170)%(w+170)-110
  cloud(x,30+i*61%107,1+i%2*.5,night?'#a48ace':stage?'#ffddd0':'#fffefa',night?'#806dba':stage?'#f9aca5':'#d4eeff')
 }
 if(!lightArt)hills(0,sea-7,w,far,58,cam*.14);hills(0,sea,w,near,34,cam*.2)
 for(let i=-1;i<=Math.ceil(w/305);i++){
  const x=Math.round(i*305-(cam*.23)%305)
  if(x+301<0||x>w)continue
  if(stage===1){
   rect(x+118,103,6,82,'#894870');rect(x+61,109,115,4,'#894870')
   for(let a=0;a<17;a++)rect(x+66+a*6,104,2,6,'#ad5964')
   rect(x+73,112,1,26,near);rect(x+70,138,6,4,near)
  }else beacon(x+61,sea-14,night)
  const homes=['#f9e6af','#ffaa7d','#fff6df','#a9e6dc']
  for(let j=0;j<6;j++)house(x+j*23,sea,23,18+(j*7)%17,night?'#7360ac':homes[j%4],night?'#e47cbc':['#f1745f','#527fa5','#de575c'][j%3],night)
  rect(x-9,sea-3,157,4,'#46638a')
  for(let a=0;a<3;a++){
   const bx=x+148+a*14,by=75+a*9+Math.sin(t*2+a)*2
   rect(bx,by,3,1,INK);rect(bx+3,by+1,2,1,INK);rect(bx+5,by,3,1,INK)
  }
 }
 rect(0,sea,w,h-sea,water);rect(0,sea+14,w,h-sea,deep)
 for(let i=0;i<(lightArt?24:85);i++){
  const x=((i*71+Math.sin(i+t)*6-cam*.45)%(w+40)+w+40)%(w+40)-20
  rect(x,sea+2+i*13%(h-sea),3+i%11,1,i%4?'#ffffff50':'#ffffffab')
 }
 for(let i=-1;i<=w/380;i++){
  const x=i*380+184-(cam*.33+t*2)%380,y=sea+4+Math.round(Math.sin(t*3))
  rect(x-9,y,20,2,INK);rect(x-7,y+2,16,2,'#fe8061');rect(x,y-19,1,20,INK)
  for(let j=1;j<9;j++){rect(x+2,y-19+j*2,j,2,WHITE);rect(x-j,y-17+j*2,j-1,2,'#ffd464')}
 }
 if(zone>=3)scenery(zone,w,h,cam,t,menu)
}
function platform(x,y,w,type,i,t){
 const [,,,,,,,grass,edge,dirt,shade]=theme
 const deep=type==='start'||type==='save'||type==='goal'||type==='ground',height=deep?280-y:28
 rect(x,y,w,height,INK);rect(x+2,y+2,w-4,height-4,dirt)
 for(let j=3;j<height-6;j+=9){
  for(let k=4+(j%2)*5;k<w-8;k+=13){
   rect(x+k,y+j,5,3,shade);rect(x+k+4,y+j+3,3,2,shade)
   rect(x+k,y+j-1,4,1,'#fff2a643')
  }
 }
 rect(x+2,y+6,w-4,7,shade)
 const crack=type==='crack',lift=type==='lift'
 rect(x+1,y+1,w-2,8,lift?'#86a8ee':crack?'#ffb95a':edge)
 rect(x+1,y+1,w-2,4,lift?'#b8e5ff':crack?'#ffe090':grass)
 rect(x+3,y+1,w-6,1,'#fff9c4')
 for(let j=3;j<w-6;j+=10){
  rect(x+j,y+8,5,2+(j+i)%4,lift?'#86a8ee':crack?'#ffa750':edge)
  rect(x+j+1,y+4,2,1,'#ffffff88')
  if(deep&&j%3===1){rect(x+j,y-3,2,4,grass);rect(x+j+2,y-2,2,3,grass)}
 }
 if(crack)for(let k=0;k<4;k++)rect(x+w/2+(k%2)*3,y+2+5*k,3,5,'#743939')
 if(lift)for(let u=0;u<3;u++)rect(x+w/2-2-u*2,y+10+u*2,4+u*4,2,'#e7faff')
}
function flag(x,y,t,lit){
 rect(x-1,y-35,3,36,INK);rect(x,y-34,1,34,WHITE);rect(x-2,y-37,5,4,INK);rect(x-1,y-36,3,2,'#ffcb3d')
 for(let j=0;j<16;j++){
  let off=Math.round(Math.sin(t*4+j*.35)*1.2)
  rect(x+2+j,y-33+off,1,11,INK);rect(x+2+j,y-32+off,1,9,lit?'#fc5471':'#f5edc6')
 }
 rect(x+7,y-30,4,4,lit?WHITE:'#9e96ab')
}
function danger(p,t){
 const x=p.x+p.w/2,y=hazardAt(p,t)
 if(p.type==='spike'){
  const {warn,h}=spike(p,t)
  rect(x-13,p.y-2,26,4,INK)
  for(let i=-1;i<=1;i++){
   const pos=x+i*8
   rect(pos-3,p.y-1,6,2,warn&&Math.floor(t*13)%2?WHITE:'#ff4257')
   for(let j=1;j<h;j++){
    const w=Math.ceil((h-j)*.18)
    rect(pos-w,p.y-j,w*2+1,1,INK)
    rect(pos-w+1,p.y-j,2*w-1,1,j>9?WHITE:'#ff4359')
   }
  }
  if(warn){rect(x-2,p.y-25,4,10,INK);rect(x-2,p.y-13,4,4,INK)}
 }else if(p.type==='fish'){
  for(let i=0;i<4;i++)rect(x-10+i*6,p.y-2,4,2,'#e73f5d')
  ctx.save();ctx.beginPath();ctx.rect(x-18,-10,36,p.y+10);ctx.clip()
  for(let j=0;j<8;j++){const a=j*Math.PI/4;rect(x+10*Math.cos(a)-2,y+10*Math.sin(a)-2,5,5,INK)}
  circle(x,y,10,INK);circle(x,y,8,'#f45870')
  rect(x-6,y-3,4,4,WHITE);rect(x+3,y-3,4,4,WHITE);rect(x-4,y-3,2,3,INK);rect(x+3,y-3,2,3,INK);rect(x-2,y+4,4,2,INK)
  ctx.restore()
 }else if(p.type==='box'){
  const a=(t+p.i*1.271)%3.35
  if(a>1.02&&a<2.5){rect(x-13,p.y-3,26,3,'#e74963');rect(x-2,p.y-36,4,9,INK);rect(x-2,p.y-25,4,3,INK)}
  if(y>0&&y<280){
   rect(x-11,y-11,22,22,INK);rect(x-9,y-9,18,18,'#e89952');rect(x-9,y-7,18,2,'#ffcd7b')
   rect(x-5,y-3,3,4,INK);rect(x+3,y-3,3,4,INK);rect(x-3,y+4,6,2,INK)
  }
 }
}
function tin(x,y,fake=false,own=false){
 ctx.save();ctx.translate(Math.round(x),Math.round(y))
 if(own)rect(-12,-12,24,24,'#ff304b')
 rect(-10,-10,20,20,INK);rect(-9,-9,18,18,'#ff8a32')
 rect(-8,-7,16,14,'#ffcc40')
 for(const h of [-9,7]){
  rect(-10,h,20,2,'#93b1d1');rect(-8,h,11,1,WHITE)
 }
 ctx.scale(fake?-1:1,1)
 bitmap(['.XXXX.','XXWWXX','.X.XWX','..XWX.','..XX..','......','..XX..'],{X:INK,W:WHITE},-5,-6,1.75)
 ctx.restore()
}
function lootArt(kind,x,y,t=0){
 ctx.save();ctx.translate(Math.round(x),Math.round(y))
 const icons={
 mint:['.......GGG','....GGGGWG','...GGWG_GG','..GGG_GGG.','.GG_GGG...','.._GG.....','._........'],
 wing:['.........W','.....WWWWW','...WWWBBWW','..WWWWWWW.','.WWBBWW...','.WWWWW....','..WW......'],
 bone:['W...W.W...','WW.W.W.W..','.WWWWWWWWW','WW.W.W.W..','W...W.W...'],
 paw:['.RR.RR.RR.','.WW.WW.WW.','....RR....','..RRWWRR..','.RRWWWWRR.','.RRRRRRRR.','..WW..WW..']
 }
 if(icons[kind]){
  const a=icons[kind],p={G:'#79ed51',W:WHITE,B:'#65c0ff',R:'#ff8e96',_:'#19864e'}
  for(const [i,j] of [[1,0],[-1,0],[0,1],[0,-1]])bitmap(a,Object.fromEntries(Object.keys(p).map(k=>[k,INK])),-9+i,-6+j,2)
  bitmap(a,p,-9,-6,2)
 }else if(kind==='fake')tin(0,0,true)
 else if(kind==='shield'){
  circle(0,0,9,INK);circle(0,0,8,'#69e5ff');circle(0,0,6,'#5494ed');star(-3,-3)
 }else if(kind==='ink'){
  circle(0,-1,8,INK);rect(-5,-4,3,3,WHITE);rect(2,-4,3,3,WHITE)
  for(let i=-6;i<=6;i+=4)rect(i,4,2,5,'#573297')
 }else if(kind==='yarn'){
  circle(0,0,9,INK);circle(0,0,8,'#e14d84');ctx.rotate(t*9)
  for(let i=-4;i<6;i+=4)rect(-5,i,11,2,'#ff98b5')
 }
 ctx.restore()
}
function itemIcon(kind){
 const cv=document.createElement('canvas');cv.width=cv.height=26
 const before=ctx;ctx=cv.getContext('2d');lootArt(kind,13,13);ctx=before
 return cv.toDataURL()
}
function drawLoot(floor,group,r,ms){
 for(const box of floor.cans){
  if(canReady(floor.state,box.id,ms)){
   const y=box.y+Math.sin(ms*.005+box.id)*2
   tin(box.x,y);star(box.x+11,y-9,'#fff8ac')
  }
 }
 for(const a of group)for(const s of a.shots){
  if(s.end||s.kind==='ink')continue
  if(s.kind==='fake')tin(s.x,s.y-10,true,a.i===r.i)
  else lootArt(s.kind,s.x,s.y,ms*.001)
 }
}
function aura(a,ms){
 if(a.shield>ms){
  ctx.strokeStyle='#a9ffff';ctx.lineWidth=2;ctx.beginPath();ctx.arc(a.x,a.y-10,17,0,Math.PI*2);ctx.stroke()
  star(a.x-9,a.y-22)
 }
 if(a.mint>ms)for(let j=0;j<3;j++)rect(a.x-a.d*(14+j*6),a.y-4-j*3,6,2,'#aaff65')
 if(a.extra&&a.wing>ms)lootArt('wing',a.x-a.d*13,a.y-8)
 if(a.paw)lootArt('paw',a.x+a.d*12,a.y-9)
}
function obscure(w){
 for(let i=0;i<10;i++){
  const edge=Math.ceil(w*.02)
  for(const x of [i*edge,w-(i+1)*edge])rect(x,0,edge,270,'rgba(25,12,49,'+(.97-.065*i)+')')
  rect(0,i*5,w,5,'rgba(25,12,49,'+(.9-.07*i)+')')
  rect(0,265-i*5,w,5,'rgba(25,12,49,'+(.9-.07*i)+')')
 }
}
function scenery(stage,w,h,cam,t,menu){
 ctx.save()
 if(stage===3){
  for(let i=-1;i<7;i++){
   const x=105*i-Math.round(cam*.35)%105
   rect(x,142,84,58,'#a86352');rect(x+5,147,74,43,'#573351')
   for(let j=0;j<10;j++)rect(x-3+j*9,136,9,j%2?14:16,j%2?WHITE:'#f05c58')
   fish(x+36,165)
  }
 }else if(stage===4){
  rect(0,0,w,h,'#423859')
  for(let i=-1;i<6;i++){
   const x=i*116-Math.round(cam*.29)%116
   rect(x,0,7,270,'#675d7f');rect(x+9,0,4,270,'#252940')
   for(const y of [40,125,210]){
    rect(x+25,y,69,49,'#282740');rect(x+28,y+3,63,43,'#577398')
    for(let k=0;k<3;k++)rect(x+35+20*k,y+2,5,45,'#3e4167')
    rect(x+25,y+20,69,4,'#282740');rect(x+40,y+57,38,3,'#faba70')
   }
  }
 }else if(stage===5){
  rect(0,0,w,h,'#15336566')
  const tilt=deck(t*1000)
  for(let j=0;j<(lightArt?12:48);j++)rect((j*57-t*125%w+w)%w,(j*19+t*177)%h,1,7,'#a5dbff99')
  if(tilt.warn&&!menu){
   for(let i=0;i<32;i++)rect(w*.65-i+Math.floor(i/11)*6,i*3,4,4,WHITE)
   rect(0,0,w,h,'rgba(255,255,255,'+(.15*(1+Math.cos(t*6)))+')')
  }
 }else if(stage===6){
  rect(0,140,w,130,'#28295c')
  for(let j=0;j<9;j++){
   const y=j*39+(Math.floor(cam)%39)-38
   rect(25,y,w-50,37,j%2?'#4b4779':'#474379')
   for(let k=0;k<w;k+=67)rect(33+k+(j%2)*34,y,2,37,'#373462')
  }
  const lampY=142+115*Math.sin(t*1.8)
  ctx.fillStyle='#fff3af33';ctx.beginPath();ctx.moveTo(w*.5,142);ctx.lineTo(0,lampY-27);ctx.lineTo(0,lampY+27);ctx.fill()
  ctx.beginPath();ctx.moveTo(w*.5,142);ctx.lineTo(w,lampY-27);ctx.lineTo(w,lampY+27);ctx.fill()
 }else if(stage===7){
  rect(0,130,w,150,'#a8e6ff')
  for(let i=-1;i<6;i++)cloud(i*123-Math.floor(cam*.28)%123,180+Math.sin(i)*35,2,'#e8faff','#c5d5ff')
 }
 ctx.restore()
}
function routeTile(f,p,y,ms,r,camY){
 const {x,w,type:k}=p,t=ms/1000,mid=x+w/2
 const id=k==='tube'?'sink'+p.i:k+p.i,age=since(f,id,ms)
 if(k==='beam'&&Math.abs(y-camY-142-115*Math.sin(t*1.8))>35)return
 if(k==='tube'){
  const yy=y+limit01(age/500)*Math.max(0,1-age/540)*15
  for(let j=0;j<4;j++){
   const px=x+11+j*24;circle(px,yy+8,11,INK);circle(px,yy+8,10,j%2?WHITE:'#fc674b');circle(px,yy+8,5,'#4371a0')
  }
 }else if(['cloud','ghost','angry'].includes(k)){
  rect(x,y,w,13,'#609acf');rect(x+1,y+1,w-2,10,WHITE)
  for(let j=7;j<w-4;j+=12)circle(x+j,y+9,7,WHITE)
 }else{
  const shake=crackAge(r,p,ms)
  platform(x,y+(shake>=0&&shake<p.breakMs?Math.sin(ms*.08)*2:0),w,f.stage===6?'plain':k,p.i,t)
 }
 if(k==='ice'){
  rect(x+1,y+1,w-2,17,'#77d8fc')
  for(let j=4;j<w-12;j+=21)for(let a=0;a<5;a++)rect(x+j+a*2,y+11-a*2,4,2,WHITE)
 }
 if(k==='belt'||p.slow||p.boost){
  rect(x+1,y+1,w-2,12,p.boost?'#066a68':'#313652')
  for(let j=0;j<w-16;j+=16){
   const px=x+j+6+((t*8)%4)*(p.dir||1)
   for(let a=-3;a<=3;a++)rect(px-(p.dir||1)*Math.abs(a),y+6+a,3,1,p.boost?'#36ffd6':'#ffd456')
  }
 }
 if(k==='awning')for(let i=0;i<w-6;i+=8)rect(x+i,y+14,8,9,i%16?WHITE:'#e85461')
 if(k==='red'||k==='blue'){
  rect(mid-13,y-6,26,7,INK);rect(mid-11,y-5,22,5,k==='red'?'#fc3652':'#1bc4ff')
 }
 if(k==='door'){
  rect(x,y,w,7,'#74394c');for(let j=0;j<w-7;j+=12)rect(x+j,y,6,6,'#ff765b')
 }
 if(k==='press'){
  const gap=pressHeight(f,p,ms),low=y-gap
  rect(mid-5,y-109,10,110-gap,'#454060');rect(mid-3,y-109,3,110-gap,'#8d97bc')
  rect(mid-20,low-18,40,18,INK);rect(mid-18,low-16,36,8,'#b2696a')
  for(let j=0;j<4;j++)rect(mid-18+j*10,low-6,5,4,'#ffbe3b')
 }
 if(k==='mast'){
  rect(mid-4,y-99,8,99,INK);rect(mid-2,y-97,4,96,'#d59560')
  rect(mid,y-96,23,12,'#f17455')
 }
 if(k==='drum'){
  const bx=barrelX(p,ms)
  circle(bx,y-10,11,INK);circle(bx,y-10,9,'#b26943');circle(bx,y-10,6,'#edaa68')
  rect(bx-1+4*Math.cos(t*4),y-11+4*Math.sin(t*4),3,3,INK)
 }
 if(p.block&&f.state.flags['block'+p.i]){
  const b=secretBlock(p);rect(b.x-9,b.y-9,18,18,INK);rect(b.x-7,b.y-7,14,14,'#9263ce');star(b.x,b.y)
 }
 if(k==='angry'){
  const a=ghostAt(f,p,ms)
  if(a||age<500){
   const bx=a?.x??mid,by=a?.y??y
   circle(bx,by,12,WHITE);circle(bx,by,10,'#adc0e0')
   for(const u of [-1,1]){rect(bx+u*4-1,by-3,3,4,INK);rect(bx+u*6-1,by-5,3,2,INK)}
   rect(bx-2,by+3,5,2,INK)
  }
 }
 if(k==='goal'&&f.stage===7&&since(f,'escape',ms)<500){star(x+3,y-51,'#ffeb57',2);star(x+21,y-40)}
 if(k==='decoy'&&age>1200)fish(mid,y-23,2)
 if(k==='bait'&&age>=500&&age<=1400){
  const by=y-50*Math.sin((age-500)*Math.PI/900)
  for(let j=0;j<8;j++)rect(mid+Math.cos(j*.785)*11-2,by+Math.sin(j*.785)*11-2,5,5,INK)
  circle(mid,by,10,'#fc4c6e');rect(mid-5,by-4,3,5,INK);rect(mid+3,by-4,3,5,INK)
 }
 if(f.stage===6&&k==='goal')for(let j=0;j<8;j++)if(j!==3&&j!==4){
  rect(mid-7,y+j*7,14,2,'#ffbf68');rect(mid-8,y+j*7,2,7,INK);rect(mid+6,y+j*7,2,7,INK)
 }
 const alert=age<500||k==='door'&&since(f,'red'+(p.i+5),ms)<500
 if(alert){rect(mid-4,y-46,9,14,INK);rect(mid-1,y-44,3,6,'#ff6649');rect(mid-1,y-37,3,3,WHITE)}
}
