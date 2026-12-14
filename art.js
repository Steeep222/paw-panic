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
let ctx,theme=themes[0]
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
function peel(x,y){
 bitmap(['......XX....','.....XYYX...','.....XYX....','..X.XYYX..X.','XXYXYWYYXXYX','XYYOYYXYOYYX','.XXXX..XXXX.'],{X:INK,Y:'#ffde4f',W:WHITE,O:'#e38330'},-6,-7)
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
 for(let i=0;i<9;i++){
  const x=((i*103+14+(i%3+1)*t*1.5-cam*.095)%(w+170)+w+170)%(w+170)-110
  cloud(x,30+i*61%107,1+i%2*.5,night?'#a48ace':stage?'#ffddd0':'#fffefa',night?'#806dba':stage?'#f9aca5':'#d4eeff')
 }
 hills(0,sea-7,w,far,58,cam*.14);hills(0,sea,w,near,34,cam*.2)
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
 for(let i=0;i<85;i++){
  const x=((i*71+Math.sin(i+t)*6-cam*.45)%(w+40)+w+40)%(w+40)-20
  rect(x,sea+2+i*13%(h-sea),3+i%11,1,i%4?'#ffffff50':'#ffffffab')
 }
 for(let i=-1;i<=w/380;i++){
  const x=i*380+184-(cam*.33+t*2)%380,y=sea+4+Math.round(Math.sin(t*3))
  rect(x-9,y,20,2,INK);rect(x-7,y+2,16,2,'#fe8061');rect(x,y-19,1,20,INK)
  for(let j=1;j<9;j++){rect(x+2,y-19+j*2,j,2,WHITE);rect(x-j,y-17+j*2,j-1,2,'#ffd464')}
 }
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
