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
 const floor=[{x:0,y:203,w:246,type:'start',i:0}]
 for(const [gap,rise,w,type='plain'] of routes[index]){
  const prev=floor.at(-1)
  const i=floor.length,kind=tricks[index][i]||type
  const extra=[5,8,12][index]
  const span=w>110?w:Math.max(41,w-extra)
  floor.push({x:prev.x+prev.w+Math.min(gap+extra,81),y:203-rise,w:span,type:kind,i,level:index,breakMs:[470,390,320][index]})
 }
 return floor
}
function goalAt(index){return layout(index).at(-1).x+99}
function topAt(p,t){return p.y+(p.type==='lift'?Math.sin(t*2.25+p.i)*17:0)}
function hazardAt(p,t){
 const a=(t+p.i*1.271)%(p.type==='box'?3.35:2.9)
 if(p.type==='fish')return p.y+18-53*Math.max(0,Math.sin((a-1.04)*Math.PI/1.35))
 if(p.type==='box')return a<1.78?-36:Math.min(p.y-11,-36+Math.pow(a-1.78,2)*470)+(a>2.7?Math.pow(a-2.7,2)*480:0)
 return 999
}
