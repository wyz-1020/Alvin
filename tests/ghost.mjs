// 局部重画会不会留下残影：施工、走动、蝴蝶飞过之后等画面静下来，存一份像素，再整屏重画，两份应当一样。node tests/ghost.mjs [网页]
import { resolve } from 'node:path'; import { pathToFileURL } from 'node:url'; import { launch, sleep } from './drive.mjs';
const url = pathToFileURL(resolve(process.argv[2] || 'Alvin-Town.html')).href, O = ['lawn', 'fence', 'pond', 'path', 'flowerbed', 'pavilion', 'sea'], D = { fence: [-.55, 3], path: [5.6, 5.45], lawn: [1.9, .55], flowerbed: [10.4, .5], pond: [.35, 5.6], pavilion: [10.8, 7.3], sea: [3.9, 9.2] };
async function one(id, val) {
  const n = O.indexOf(id), b = await launch({ w: 1280, h: 800 }); await b.open(url);
  await b.js(`(()=>{const D=${JSON.stringify(D)},O=${JSON.stringify(O)},s={v:2,place:'garden',met:true,open:null,sound:false,spots:{}};for(const t of GARDEN_TASKS.tasks){const d=O.indexOf(t.id)<${n};s.spots[t.id]={stage:d?'done':'new',log:d?[{type:'first',at:1,agree:false,value:t.steps[0].answer,why:'x'},{type:'build',at:2,value:t.steps[0].answer,ok:true,scene:''}]:[],hints:0,deco:d?D[t.id]:null,cut:null,draft:{}}}localStorage.setItem('alvin-garden-v2',JSON.stringify(s))})()`); await b.reload(); await sleep(900);
  await b.js(`Scene.go('${id}');Scene.build('${id}',${val},${val} === GARDEN_TASKS.tasks.find(t=>t.id==='${id}').steps[0].answer).then(()=>{Scene.party(6,4,40);Scene.go('home')})`); await b.until(`Scene.quiet`, 40000); await sleep(3000); // 风停、蝴蝶飞走
  const r = await b.js(`(async()=>{const c=document.querySelector('#stage'),grab=()=>c.getContext('2d').getImageData(0,0,c.width,c.height).data,a=grab();Scene.resize();await new Promise(r=>setTimeout(r,1500));const z=grab();let n=0,m=0;for(let i=0;i<a.length;i+=4){const d=Math.max(Math.abs(a[i]-z[i]),Math.abs(a[i+1]-z[i+1]),Math.abs(a[i+2]-z[i+2]));if(d>6)n++;if(d>m)m=d}return{不同像素:n,最大差:m,总数:a.length/4}})()`);
  await b.close(); return { 场景: `${id} ${val}`, ...r };
}
const R = await Promise.all([one('fence', 38), one('fence', 96), one('flowerbed', 90), one('pond', 9), one('pavilion', 12), one('sea', 31)]); console.table(R); if (R.some(r => r.不同像素 > 20)) process.exitCode = 1;
