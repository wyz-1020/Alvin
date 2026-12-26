// 核对题库：node tests/data.mjs <台本.html>
import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs'; import { dirname, join } from 'node:path'; import { fileURLToPath } from 'node:url';
const root = join(dirname(fileURLToPath(import.meta.url)), '..'), window = {}; new Function('window', readFileSync(join(root, 'garden-tasks.js'), 'utf8'))(window); const G = window.GARDEN_TASKS, by = Object.fromEntries(G.tasks.map(t => [t.id, t]));
const area = p => Math.abs(p.reduce((s, a, i) => { const b = p[(i + 1) % p.length]; return s + a[0] * b[1] - b[0] * a[1]; }, 0)) / 2;
assert.equal(G.grade, '五年级'); assert.equal(G.tasks.length, 7);
// 独立重算
const calc = { fence: (12 + 8) * 2 - 2, path: (100 / 20) * (600 / 20), lawn: 6 * 4, flowerbed: 5 * 4 / 2 * 9, pond: (2 + 4) * 3 / 2, pavilion: 4 * 3 + 4 * 2 / 2, sea: 12 * 8 - 6 - 24 - 10 - 9 - 16 };
const small = { fence: 9 + 5 * 2 - 1, path: (480 / 60) * (240 / 60), lawn: 15 / 2.5, flowerbed: 9 * 2 / 6, pond: (3.5 + 4.5) * 3 / 2, pavilion: 6 * 3 + 6 * 1.5 / 2, sea: (150 - 20 - 12 * 2) / 10 };
for (const t of G.tasks) {
  assert.equal(t.steps[0].answer, calc[t.id], t.id); assert.equal(t.repair.amount, calc[t.id], t.id + ' 用量'); assert.equal(t.transfer.answer, small[t.id], t.id + ' 小题'); assert.notEqual(t.alvin.value, t.steps[0].answer); assert.equal(t.hints.length, 3); assert.equal(t.mistakes[0].value, t.alvin.value);
  if (t.merge.pieces.length) assert.equal(t.merge.pieces.reduce((a, b) => a + b), t.steps[0].answer, t.id + ' 合成总数');
  if (G.areas[t.id] && t.id !== 'sea') assert.equal(area(t.poly), G.areas[t.id], t.id + ' 平面图面积');
}
assert.equal(96 - 6 - 24 - 10 - 9 - 16, 31); assert.equal(12 * 8 - ['path', 'lawn', 'flowerbed', 'pond', 'pavilion'].reduce((s, k) => s + G.areas[k], 0), 31);
assert.deepEqual(G.tasks.map(t => t.requires), [[], [], [], ['lawn'], ['lawn'], ['flowerbed', 'pond'], ['fence', 'path', 'lawn', 'flowerbed', 'pond', 'pavilion']]);
let words = 0;
if (process.argv[2]) {
  const html = readFileSync(process.argv[2], 'utf8'), clean = s => s.replace(/<[^>]+>/g, '').replace(/[“”]/g, '').trim(), jobs = html.split('<article class="job"').slice(1, 8);
  const pick = (h, a, b) => { const i = h.indexOf(a) + a.length; return clean(h.slice(i, h.indexOf(b, i))); };
  jobs.forEach((h, i) => { const t = G.tasks[i], same = (a, b, n) => { assert.equal(a, b, `${t.title} ${n}`); words++; };
    same(t.title, pick(h, '<h3>', '</h3>'), '名称'); same(t.topic, pick(h, '</h3><span>', '</span>'), '知识点'); same(t.story, pick(h, '<p class="scene">', '</p>'), '场景'); same(t.ask, pick(h, '<p class="q">', '</p>'), '题面');
    const ans = pick(h, '<strong>', '</strong>'); same(`${t.steps[0].answer} ${t.steps[0].unit}`, ans, '答案'); same(t.solution, pick(h, '</strong>', '</p>'), '算法');
    const two = h.split('<h4>').slice(1).map(x => x.slice(x.indexOf('</h4>') + 5)); same(t.alvin.say, clean(two[0].match(/<p>(.*?)<\/p>/)[1]), '艾文想法'); same('错在：' + t.mistakes[0].why, clean(two[0].match(/class="mute">(.*?)<\/p>/)[1]), '错因'); same(t.mistakes[0].scene, clean(two[1].match(/<p>(.*?)<\/p>/)[1]), '后果');
    same(t.hints.join('|'), [...two[2].matchAll(/<li>(.*?)<\/li>/g)].map(m => clean(m[1])).join('|'), '提示'); const p = [...two[3].matchAll(/<p>(.*?)<\/p>/g)].map(m => clean(m[1])); same(t.repair.after, p[0], '修好以后');
    if (i < 6) same('合成：' + t.merge.names.join(' → '), p[1], '合成'); same('第一版样式：' + t.style, p[2], '样式');
    const tr = h.slice(h.indexOf('class="tr"')); same(t.transfer.ask, clean(tr.match(/<\/b>(.*?)<strong>/)[1]), '小题'); same(`${t.transfer.answer} ${t.transfer.unit}`, clean(tr.match(/<strong>(.*?)<\/strong>/)[1]), '小题答案'); });
}
console.log('题库核对通过：七处答案', G.tasks.map(t => t.steps[0].answer).join('、'), '｜小题', G.tasks.map(t => t.transfer.answer).join('、'), '｜96-6-24-10-9-16 =', 96 - 6 - 24 - 10 - 9 - 16, words ? `｜与台本逐字一致 ${words} 项` : '');
// 另外四处：独立重算，再和台本逐字核对
{
  const w = { GARDEN_SPRITES: {} }; new Function('window', readFileSync(join(root, 'garden-lite-data.js'), 'utf8'))(w); const L = w.LITE_PLACES, calc2 = { wheat: 250 * 80 / 10000, orchard: (30 + 50) * 20 / 2 / 10, deck: 18 * 2 / (4 + 5), rocket: 6 * 4 + 4 * 3 / 2, shade: 4.5 * 2, sail: 12 * 2 / 6, floor: (400 / 50) * (200 / 40) * 2 }, bad2 = { wheat: 250 * 80 / 1000, orchard: (30 + 50) * 20 / 10, deck: 18 / 9, rocket: 24 + 12, shade: 4.5 * 2.5, sail: 12 / 6, floor: (400 / 50) * (200 / 40) }; let n2 = 0;
  assert.deepEqual(L.map(p => p.items.length), [2, 2, 2, 2]); for (const p of L) for (const t of p.items) { if (t.id === 'shapes') { assert.deepEqual([3, 4, 5, 6].filter(k => 360 % (180 - 360 / k)), [5]); assert.equal(t.answer, t.pick[2]); assert.equal(t.answer, '正五边形'); } else { assert.equal(t.answer, calc2[t.id], t.id); assert.equal(t.alvin.value, bad2[t.id], t.id + ' 错误数'); } }
  if (process.argv[2]) { const h = readFileSync(process.argv[2], 'utf8'), seg = h.slice(h.indexOf('<h2 id="lite">'), h.indexOf('<h2 id="teacher">')), cl = x => x.replace(/<[^>]+>/g, '').replace(/[“”]/g, '').trim(), cards = seg.split('<article class="job"').slice(1); assert.equal(cards.length, 4);
    cards.forEach((c, i) => { const p = L.find(p => p.name === cl(c.match(/<h3>(.*?)<\/h3>/)[1])), eq = (a, b, k) => { assert.equal(a, b, `${p.name} ${k}`); n2++; }; assert.ok(p); eq(p.topic, cl(c.match(/<\/h3><span>(.*?)<\/span>/)[1]), '知识点'); eq(`修之前：${p.before}。修好后：${p.after[1]}。`, cl(c.match(/class="scene">(.*?)<\/p>/)[1]), '场景');
      c.split('class="q">').slice(1).forEach((q, k) => { const t = p.items[k], f = r => cl(q.match(r)[1]); eq(`${k + 1}. ${t.ask}`, cl(q.slice(0, q.indexOf('</p>'))), '题面'); eq(`${t.answer}${t.unit ? ' ' + t.unit : ''}`, f(/<strong>(.*?)<\/strong>/), '答案'); eq(t.solution, f(/<\/strong>(.*?)<\/p>/), '算法'); eq(t.alvin.say, f(/艾文会这样想：(.*?)<\/p>/), '艾文'); eq(t.scene, f(/照它说的施工：(.*?)<\/p>/), '后果'); eq(t.hint, f(/求助时的提示：(.*?)<\/p>/), '提示'); eq(t.learn, f(/修好后艾文说：(.*?)<\/p>/), '修好后'); }); }); }
  console.log('四处核对通过：答案', L.flatMap(p => p.items.map(t => t.answer)).join('、'), n2 ? `｜与台本逐字一致 ${n2} 项` : '');
}
