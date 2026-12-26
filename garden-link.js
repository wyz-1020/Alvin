// 小镇和教师端之间的桥：把过程记录抄一份给同一台电脑上的教师端看，也能从教师端点回当时。孩子的存档只读不改。
window.TownLink = (() => {
  const BOARD = 'alvin-town-records', served = !!document.querySelector('meta[name="alvin-town"]'); // 有本机服务才显示教师端入口
  const m = location.hash.match(/^#look=([a-z]+)\.([a-z]+)\.(\d+)\.([a-z]+)$/), look = m && { place: m[1], task: m[2], at: +m[3], type: m[4] };
  function tasks() { // 每个任务的题面、参考答案和进度
    const s = window.Garden.state, T = window.GARDEN_TASKS, out = [], stage = q => !q ? 'new' : q.stage;
    const put = (place, placeName, no, t, q, x) => out.push({ place, placeName, no, task: t.id, taskName: t.title, question: t.ask, stage: stage(q), done: ['test', 'done'].includes(stage(q)), ...x });
    T.tasks.forEach((t, i) => put('garden', T.title, i + 1, t, s.spots[t.id], { unit: t.steps[0].unit, answer: t.steps[0].answer, solution: t.solution, alvin: t.alvin, hints: t.hints, words: t.words, learn: t.learn, mistakes: t.mistakes.map(x => ({ value: x.value, why: x.why })), quiz: { ask: t.transfer.ask, answer: t.transfer.answer, unit: t.transfer.unit } }));
    if (window.Workshop) Workshop.SETS.forEach((t, i) => put('puzzle', '拼图工坊', i + 1, t, s.puzzle && s.puzzle.items[i], { unit: '', answer: null, solution: `拼成${t.made}。${t.sum}`, say: t.say, words: t.words, learn: t.reply, hints: [], mistakes: [], quiz: null }));
    if (window.Lite) for (const p of Lite.places) p.items.forEach((t, i) => put(p.id, p.name, i + 1, t, (Lite.peek(p.id) || { items: [] }).items[i], { unit: t.unit, answer: t.answer, solution: t.solution, alvin: t.alvin, hints: [t.hint], words: t.words, learn: t.learn, mistakes: [{ value: t.alvin.value, why: t.why }], quiz: null }));
    return out;
  }
  function publish() { try { const records = AlvinRecords.all(); if (!records.length) ['alvin-town-reviews', 'alvin-town-minds', 'alvin-town-report'].forEach(k => localStorage.removeItem(k)); localStorage.setItem(BOARD, JSON.stringify({ v: 1, from: location.href.split('#')[0], at: Date.now(), tasks: tasks(), records })); } catch { /* 存不下时，小镇里的老师查看照样能用 */ } }
  if (!document.querySelector('meta[name="elvin-player"]')) {
    addEventListener('alvin-records', publish); addEventListener('load', publish);
  }
  addEventListener('hashchange', () => { if (location.hash.startsWith('#look=')) location.reload(); });
  const back = () => { const at = look ? `=${look.place}.${look.task}` : ''; if (served) location.href = '/#town' + at; else history.back(); };
  return { served, look, publish, back };
})();
