// 给教师端读的过程记录：AlvinRecords.all()。只读，每次返回新的副本；记录有变化时 window 收到 alvin-records 事件。格式见 docs/记录格式.md
;(() => {
  const TYPES = { first: '初想', build: '施工结果', hint: '求助', revise: '修改', reason: '理由', quiz: '小题', tool: '动手' };
  function collect(s, window) {
    const { Workshop, Lite } = window;
    const out = []; if (!s) return out;
    const push = (place, task, t, e, type, x = {}) => out.push(Object.freeze({ place: place[0], placeName: place[1], task: task[0], taskName: task[1], question: t.ask, at: e.at, time: new Date(e.at).toISOString(), type, typeName: TYPES[type], value: null, unit: '', answer: null, ok: null, words: '', note: '', ...x, ...(x.words && ['voice', 'edited'].includes(e.dictation) ? { dictation: e.dictation } : {}) }));
    const walk = (place, task, t, log, k) => { for (const e of log) { if (e.preset) continue; const n = { unit: t.unit, answer: t.answer };
      if (['talk','expert','retry'].includes(e.type)) push(place, task, {ask:e.question}, e, e.type, {
        typeName:e.type==='talk'?'第 '+e.round+' 轮讲解':e.type==='retry'?'继续追问':'求助专家', words:e.why, note:e.text||'', round:e.round, source:e.source,
        ...(e.judge?{judge:e.judge,reason:e.reason}:{} ),...(e.explain?{explain:e.explain}:{}),
        ...(e.support?{support:true}:{}),...(e.previousPrompt?{previousPrompt:e.previousPrompt}:{})
      });
      if (e.type === 'first') push(place, task, t, e, 'first', { ...n, value: e.value, ok: e.value === t.answer, words: e.why, note: e.agree ? '同意艾文的算法' : '没有照艾文说的' });
      if (e.type === 'build' && !e.animation) push(place, task, t, e, 'build', { ...n, value: e.value, ok: e.value === t.answer, note: e.scene });
      if (e.type === 'hint') push(place, task, t, e, 'hint', { value: e.n, note: e.text });
      if (e.type === 'revise') { push(place, task, t, e, 'revise', { ...n, value: e.value, ok: e.value === t.answer, note: `${e.from}${t.unit ? ' ' + t.unit : ''} 改成 ${e.value}${t.unit ? ' ' + t.unit : ''}` }); push(place, task, t, e, 'reason', { words: e.why, note: '为什么这样改' }); }
      if (e.type === 'teach') push(place, task, t, e, 'reason', { words: e.why, note: '讲给艾文听' });
      if (e.type === 'tool') push(place, task, t, e, 'tool', { note: e.cut ? `画线分成${e.cut.names.join('和')}` : e.what });
      if (e.type === 'transfer') push(place, task, { ask: k.ask }, e, 'quiz', { unit: k.unit, answer: k.answer, value: e.value, ok: e.value === k.answer, words: e.why || '', note: `第 ${e.nth} 次` });
      if (e.type === 'join') push(place, task, t, e, 'build', { ok: true, note: `拼成${t.made}，转了 ${e.turns} 次，试了 ${e.tries + 1} 次` });
      if (e.type === 'say') push(place, task, { ask: t.say }, e, 'reason', { words: e.why, note: '讲给艾文听' }); } };
    const T = window.GARDEN_TASKS; for (const t of T.tasks) walk(['garden', T.title], [t.id, t.title], { ask: t.ask, unit: t.steps[0].unit, answer: t.steps[0].answer }, s.spots[t.id].log, t.transfer);
    if (window.Workshop && s.puzzle) Workshop.SETS.forEach((k, i) => walk(['puzzle', '拼图工坊'], [k.id, k.title], { ask: k.ask, say: k.say, made: k.made, unit: '', answer: null }, s.puzzle.items[i].log));
    if (window.Lite) for (const p of Lite.places) { const q = Lite.peek(p.id); if (q) p.items.forEach((t, i) => walk([p.id, p.name], [t.id, t.title], t, q.items[i].log)); }
    return out.map((e, i) => [e, i]).sort((a, b) => a[0].at - b[0].at || a[1] - b[1]).map(x => x[0]);
  }
  let last = null; const count = () => { const s = window.Garden.state; let n = 0; for (const k in s.spots) n += s.spots[k].log.length; if (s.puzzle) for (const q of s.puzzle.items) n += q.log.length; for (const k in s.lite || {}) for (const q of s.lite[k].items) n += q.log.length; return n; };
  function check() { const n = count(); if (last === null) { last = n; return; } if (n === last) return; const reset = n < last; last = n; dispatchEvent(new CustomEvent('alvin-records', { detail: Object.freeze({ total: all().length, reset }) })); }
  if (typeof module !== 'undefined' && module.exports) { module.exports = collect; return; }
  const all = () => collect(window.Garden && window.Garden.state, window);
  window.AlvinRecords = Object.freeze({ version: 1, types: Object.freeze({ ...TYPES }), all, check });
})();
