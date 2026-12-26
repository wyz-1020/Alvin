// 无界面 Chrome 驱动：真实鼠标点击、拖动、键盘输入。每次用全新的浏览器配置。
import { spawn } from 'node:child_process';
import { mkdtemp, readFile, writeFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
export const sleep = ms => new Promise(r => setTimeout(r, ms));
const CHROME = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
export async function launch({ w = 1440, h = 900, dpr = 1, touch = !!process.env.TOUCH, headed = false, cover = false, args = [] } = {}) {
  const dir = await mkdtemp(join(tmpdir(), 'alvin-garden-'));
  const p = spawn(CHROME, [...(headed ? ['--window-position=0,0', '--disable-backgrounding-occluded-windows', '--disable-renderer-backgrounding', '--disable-background-timer-throttling', '--no-default-browser-check'] : ['--headless=new']), ...args, '--remote-debugging-port=0', `--user-data-dir=${dir}`, '--no-first-run', '--disable-background-networking', '--disable-component-update', '--mute-audio', '--autoplay-policy=no-user-gesture-required', `--window-size=${w},${h}`, 'about:blank'], { stdio: 'ignore' });
  let port; for (let i = 0; i < 100 && !port; i++) { try { port = (await readFile(join(dir, 'DevToolsActivePort'), 'utf8')).split('\n')[0]; } catch { await sleep(80); } }
  const tab = (await (await fetch(`http://127.0.0.1:${port}/json/list`)).json()).find(t => t.type === 'page');
  const ws = new WebSocket(tab.webSocketDebuggerUrl); await new Promise(r => ws.addEventListener('open', r, { once: true }));
  let n = 0; const wait = new Map(), errors = [], net = [];
  ws.addEventListener('message', e => {
    const m = JSON.parse(e.data); if (m.id) { const q = wait.get(m.id); wait.delete(m.id); m.error ? q[1](new Error(JSON.stringify(m.error))) : q[0](m.result); }
    if (m.method === 'Runtime.exceptionThrown') errors.push(m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text);
    if (m.method === 'Runtime.consoleAPICalled' && ['error', 'warning'].includes(m.params.type)) errors.push(m.params.args.map(a => a.value || a.description).join(' '));
    if (m.method === 'Log.entryAdded' && m.params.entry.level === 'error') errors.push(m.params.entry.text + ' ' + (m.params.entry.url || ''));
    if (m.method === 'Network.requestWillBeSent' && /^https?:/.test(m.params.request.url)) net.push(m.params.request.url);
  });
  const send = (method, params = {}) => new Promise((a, b) => { wait.set(++n, [a, b]); ws.send(JSON.stringify({ id: n, method, params })); });
  await Promise.all(['Page', 'Runtime', 'Network', 'Log'].map(d => send(d + '.enable'))); if (!cover) await send('Page.addScriptToEvaluateOnNewDocument', { source: `try{sessionStorage.setItem('alvin-in','1')}catch{}` }); // 平时跳过封面
  const size = (w, h, d = dpr) => send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: d, mobile: touch }); if (!headed) await size(w, h);
  // 各进程累计用掉的处理器时间（秒）
  const top = new WebSocket((await (await fetch(`http://127.0.0.1:${port}/json/version`)).json()).webSocketDebuggerUrl); await new Promise(r => top.addEventListener('open', r, { once: true })); let tn = 0; const tw = new Map(); top.addEventListener('message', e => { const m = JSON.parse(e.data); if (m.id) { tw.get(m.id)(m.result); tw.delete(m.id); } });
  const ask = (method, params = {}) => new Promise(r => { tw.set(++tn, r); top.send(JSON.stringify({ id: tn, method, params })); });
  const traced = async fn => { const got = []; let end; const fin = new Promise(r => { end = r; }), on = e => { const m = JSON.parse(e.data); if (m.method === 'Tracing.dataCollected') got.push(...m.params.value); if (m.method === 'Tracing.tracingComplete') end(); }; top.addEventListener('message', on); await ask('Tracing.start', { transferMode: 'ReportEvents', categories: 'devtools.timeline,disabled-by-default-devtools.timeline,cc,gpu,viz,blink,toplevel' }); await fn(); await ask('Tracing.end'); await fin; top.removeEventListener('message', on); return got; };
  const cpu = async () => { const r = await new Promise(a => { tw.set(++tn, a); top.send(JSON.stringify({ id: tn, method: 'SystemInfo.getProcessInfo' })); }); const o = { page: 0, gpu: 0, all: 0 }; for (const p of r.processInfo) { o.all += p.cpuTime; if (p.type === 'GPU') o.gpu += p.cpuTime; if (p.type === 'renderer') o.page += p.cpuTime; } return o; };
  const js = async x => { const r = await send('Runtime.evaluate', { expression: x, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text); return r.result.value; };
  const until = async (x, ms = 15000) => { const t = Date.now(); while (Date.now() - t < ms) { if (await js(`!!(${x})`).catch(() => 0)) return; await sleep(60); } throw new Error('等不到 ' + x); };
  if (touch) await send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 2 });
  // TOUCH=1 时全部换成手指触摸
  const mouse = (type, x, y, b = 1) => touch ? (type === 'mouseMoved' && !b ? 0 : send('Input.dispatchTouchEvent', { type: { mousePressed: 'touchStart', mouseMoved: 'touchMove', mouseReleased: 'touchEnd' }[type], touchPoints: type === 'mouseReleased' ? [] : [{ x, y }] })) : send('Input.dispatchMouseEvent', { type, x, y, button: 'left', buttons: b, clickCount: 1 });
  // 取元素中心，并确认那一点真的点得到它（没被别的东西挡住）
  const spot = async sel => { for (let i = 0; i < 50; i++) { const r = await js(`(()=>{const e=${sel.startsWith('js:') ? sel.slice(3) : `document.querySelector(${JSON.stringify(sel)})`};if(!e)return null;const b0=e.getBoundingClientRect();if(b0.top<0||b0.bottom>innerHeight){e.scrollIntoView({block:'center'})}const q=(e.classList.contains('pin')?e.querySelector('span'):e),b=q.getBoundingClientRect(),x=b.x+b.width/2,y=b.y+b.height/2,h=document.elementFromPoint(x,y);if(h&&!e.contains(h)&&h.closest('.cf,.ch')&&!e.closest('.cf,.ch'))e.scrollIntoView({block:'center'});return{x,y,w:b.width,ok:!!h&&(e.contains(h)||h.contains(e)),by:h&&(h.id||h.className||h.tagName)}})()`); if (r && r.ok && r.w) return r; await sleep(80); if (i === 49) throw new Error('点不到 ' + sel + ' ' + JSON.stringify(r)); } };
  const click = async sel => { const r = await spot(sel); await mouse('mouseMoved', r.x, r.y, 0); await mouse('mousePressed', r.x, r.y); await mouse('mouseReleased', r.x, r.y, 0); await sleep(50); };
  const dragTo = async (a, b) => { const p = Array.isArray(a) ? { x: a[0], y: a[1] } : await spot(a), q = Array.isArray(b) ? { x: b[0], y: b[1] } : await spot(b); await mouse('mouseMoved', p.x, p.y, 0); await mouse('mousePressed', p.x, p.y); for (let i = 1; i <= 10; i++) { await mouse('mouseMoved', p.x + (q.x - p.x) * i / 10, p.y + (q.y - p.y) * i / 10); await sleep(14); } await mouse('mouseReleased', q.x, q.y, 0); await sleep(60); };
  const type = async (sel, t) => { await click(sel); await send('Input.insertText', { text: t }); await sleep(40); };
  const shot = async f => { const r = await send('Page.captureScreenshot', { format: 'png' }); await writeFile(f, Buffer.from(r.data, 'base64')); return f; };
  const open = async url => { await send('Page.navigate', { url }); await until(`document.readyState==='complete'&&document.querySelector('#boot.off')`, 30000); };
  const reload = async () => { await send('Page.reload'); await sleep(150); await until(`document.readyState==='complete'&&document.querySelector('#boot.off')`, 30000); };
  const close = async () => { try { await send('Browser.close'); } catch { /* 已关 */ } ws.close(); top.close(); await sleep(300); p.kill('SIGKILL'); await rm(dir, { recursive: true, force: true }).catch(() => 0); };
  return { js, until, click, dragTo, type, shot, open, reload, close, size, send, spot, errors, net, cpu, traced, mouse };
}
