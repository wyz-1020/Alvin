'use strict'
// Test on rasterized strokes, including gradients and a paper-like background.
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),assert=require('node:assert/strict')
const source=['course.js','unit.js','dialogue.js','ink-weights.js','ink.js'].map(f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8')).join('\n')
const env=vm.createContext({atob})
const run=code=>vm.runInContext(code,env)
run(source)
const shapes={
 '1':[[9,18,20,7,20,54]],
 '2':[[4,17,10,8,23,6,32,12,33,20,28,28,4,53,34,53]],
 '3':[[5,10,18,5,30,10,30,20,19,28,31,34,33,44,24,53,12,54,5,47]],
 '4':[[26,54,26,5,3,38,35,38]],
 '0':[[18,5,28,10,33,25,30,44,23,53,13,53,5,41,5,22,10,9,18,5]],
 '×':[[3,15,33,46],[33,15,3,46]],
 '+':[[2,31,34,31],[18,16,18,46]],
 '=':[[3,23,34,23],[3,37,34,37]],
 '÷':[[16,17,18,17],[4,31,32,31],[17,44,19,44]],
 '(':[[24,5,15,14,11,29,13,44,23,55]],
 ')':[[10,5,19,15,22,28,19,44,11,55]]
}
function generate(expr){
 const w=expr.length*46+12,h=72,mask=new Uint8Array(w*h),data=new Uint8ClampedArray(4*w*h)
 Array.from(expr).forEach((letter,index)=>{
  for(const points of shapes[letter])for(let i=2;i<points.length;i+=2){
   for(let f=0;f<=1;f+=.02){
    const x=Math.round(points[i-2]*(1-f)+points[i]*f)+index*46+7,y=Math.round(points[i-1]*(1-f)+points[i+1]*f)+4
    for(let a=-2;a<=2;a++)for(let b=-2;b<=2;b++)if(a*a+b*b<7)mask[(y+a)*w+x+b]=1
   }
  }
 })
 for(let i=0;i<mask.length;i++)data.fill(mask[i]?36:175+Math.round(60*(i%w)/w),i*4,i*4+3)
 return {mask,width:w,height:h,data}
}
for(const eq of ['14×3=42','42÷2=21','(4+10)×3÷2=21']){
 env.im=generate(eq)
 for(const pixels of ['im.mask','photoMask(im)'])assert.equal(run('readInk('+pixels+',im.width,im.height)'),eq)
}
assert.equal(run('readInk(new Uint8Array(400),20,20)'),'')
assert.equal(run('inkText("",[{guess:"42"}])'),'')
assert.equal(run('inkText("",[{formula:"<script>"}])'),'')
assert.equal(run('inkText("",[{formula:"14×3=42"}])'),'14×3=42')
assert.equal(run('const r={dialogue:makeLesson(UNIT[7]),day:8};nextQuestion(r,UNIT[7],inkText("",[{formula:"14×3=42"}]),[{kind:"照片"}]);latestAsk(r.dialogue).key'),'repair')
console.log('Ink recognition, paper photos, review, rejection and repair passed.')
