'use strict';
/* node worship-remote/tests/app.test.js <jsdom 폴더> [예전 worship-remote 폴더]
   가짜 Firebase 로 리모컨 화면을 열어 알림 화면을 시험하고, 예전 버전이 있으면 모든 탭의 화면과 보내는 명령이 그대로인지 견줌 */
const fs = require('fs'), path = require('path'), assert = require('assert');
const { JSDOM, VirtualConsole } = require(require.resolve('jsdom', { paths: [process.argv[2]] }));
const NEW = path.join(__dirname, '..'), OLD = process.argv[3], FAKE = fs.readFileSync(path.join(__dirname, 'fake-firebase.js'), 'utf8');
const sleep = ms => new Promise(r => setTimeout(r, ms));
const errs = [];
async function open(dir, fake, push){
  const html = fs.readFileSync(path.join(dir, 'index.html'), 'utf8').replace(/<script src=.*?<\/script>/g, '');
  const vc = new VirtualConsole(); vc.on('jsdomError', e => { if (!/Not implemented/.test(e.message)) errs.push(e.message); }); vc.on('error', e => errs.push(String(e)));
  const d = new JSDOM(html, { url: 'https://app.test/worship-remote/', runScripts: 'outside-only', pretendToBeVisual: true, virtualConsole: vc }), w = d.window;
  w.matchMedia = () => ({ matches: false }); w.scrollTo = () => {}; w.Element.prototype.scrollIntoView = () => {}; w.CSS = { escape: s => s }; w.FAKE = fake;
  // 쇼츠 탭이 쓰는 그림판과 글꼴은 jsdom 에 없어서 빈 것으로 대신함
  w.FontFace = class { load(){ return Promise.reject(new Error('x')); } }; const any = new Proxy(function(){}, { get: (t, k) => k === Symbol.toPrimitive ? () => 0 : any, apply: () => any, set: () => true }); w.HTMLCanvasElement.prototype.getContext = () => any;
  Object.defineProperty(w, 'isSecureContext', { value: true });
  const P = { sub: null, perm: 'default', shown: [] };
  if (push !== false){
    const reg = { showNotification: async (t, o) => { P.shown.push(t); }, pushManager: { getSubscription: async () => P.sub, subscribe: async o => P.sub = { endpoint: 'https://fcm.googleapis.com/fcm/send/' + (++P.n || (P.n = 1)), options: { applicationServerKey: o.applicationServerKey.buffer }, toJSON(){ return { endpoint: this.endpoint, keys: { p256dh: 'p', auth: 'a' } }; }, unsubscribe: async () => { P.sub = null; } } } };
    Object.defineProperty(w.navigator, 'serviceWorker', { value: { ready: Promise.resolve(reg), register: async () => reg } });
    w.PushManager = function(){}; w.Notification = { get permission(){ return P.perm; }, requestPermission: async () => P.perm = P.next || 'granted' };
  }
  const files = ['js/config.js', 'js/shorts.js', 'js/watch.js', 'js/selah.js', 'js/app.js'].filter(f => fs.existsSync(path.join(dir, f)));
  w.eval(FAKE + '\n' + files.map(f => fs.readFileSync(path.join(dir, f), 'utf8').replace(/^'use strict';/, '')).join('\n;\n'));
  await sleep(60); w.P = P; return w;
}
const $ = (w, s) => w.document.querySelector(s), tab = (w, t) => $(w, `[data-tab="${t}"]`).click();
const text = w => $(w, '#toast').textContent, press = async (w, s) => { const b = $(w, s); assert(b, '없음 ' + s); assert(!b.disabled, '꺼짐 ' + s); b.click(); await sleep(120); };
(async () => {
  let n = 0; const ok = t => { n++; console.log('통과', t); };
  /* 1. 준비 전 */
  let w = await open(NEW, { watch: false }); tab(w, 'setup');
  assert(/아직 준비 전입니다. 지금은 알림이 오지 않습니다/.test($(w, '#main').textContent)); $(w, '[data-wt=open]').click();
  let ov = $(w, '#wtOv').textContent; assert(/아직 준비 전입니다/.test(ov) && !/점검할 때|알림 받기/.test(ov)); ok('PC에 기능이 없으면 준비 전으로 보임');
  await press(w, '[data-wt=local]'); assert.equal(w.P.shown.length, 1); assert(!w.FAKE.log.some(x => /^watch/.test(x.c))); ok('미리 확인은 이 폰에서만');
  /* 2. 켜기, 시험, 끄기 */
  w = await open(NEW, {}); tab(w, 'setup'); $(w, '[data-wt=open]').click();
  assert($(w, '[data-wt=test]').disabled); await press(w, '[data-wt=tog]');
  let c = w.FAKE.log.find(x => x.c === 'watchOn'); assert.equal(c.a.sub.endpoint, w.P.sub.endpoint); assert($(w, '[data-wt=tog]').classList.contains('on')); ok('알림 켜기');
  await press(w, '[data-wt=test]'); assert(w.FAKE.log.some(x => x.c === 'watchTest')); ok('시험 알림');
  /* 3. 시각 고치기 */
  const inp = $(w, '[data-wk=s]'); inp.value = '19:50'; inp.dispatchEvent(new w.Event('change', { bubbles: true }));
  await press(w, '[data-wd="0"]'); w.FAKE.pub(); await sleep(20); assert.equal($(w, '[data-wk=s]').value, '19:50');
  await press(w, '[data-wt=add]'); const before = w.FAKE.log.length; await press(w, '[data-wt=save]'); assert.equal(w.FAKE.log.length, before); assert(/요일을 하나 이상/.test(text(w))); ok('요일이 빈 줄은 저장하지 않음');
  w.document.querySelectorAll('[data-wt=del]')[1].click(); await press(w, '[data-wt=save]');
  c = w.FAKE.log.filter(x => x.c === 'watchSet').pop(); assert.deepEqual(c.a, { sched: [{ d: [0, 1, 2, 4, 6], s: '19:50', e: '22:25' }] }); assert(!$(w, '[data-wt=save]')); ok('시각 저장');
  await press(w, '[data-wt=tog]'); assert(w.FAKE.log.some(x => x.c === 'watchOff')); assert.equal(w.P.sub, null); ok('알림 끄기');
  /* 4. PC가 꺼져 있을 때 */
  w = await open(NEW, {}); tab(w, 'setup'); $(w, '[data-wt=open]').click(); await press(w, '[data-wt=tog]'); w.FAKE.setPc(false); await sleep(20);
  assert($(w, '[data-wd="0"]').disabled && $(w, '[data-wt=test]').disabled); await press(w, '[data-wt=tog]'); assert.equal(w.P.sub, null); assert(!w.FAKE.log.some(x => x.c === 'watchOff'));
  w.FAKE.setPc(true); await sleep(150); assert(w.FAKE.log.some(x => x.c === 'watchOff')); ok('PC가 꺼져 있어도 바로 꺼지고, 켜지면 PC 목록에서도 빠짐');
  /* 5. 막힘, 지원 안 함 */
  w = await open(NEW, {}); w.P.next = 'denied'; tab(w, 'setup'); $(w, '[data-wt=open]').click(); await press(w, '[data-wt=tog]'); assert(/알림이 막혀 있습니다/.test(text(w))); assert(!w.FAKE.log.some(x => x.c === 'watchOn'));
  w = await open(NEW, {}, false); tab(w, 'setup'); $(w, '[data-wt=open]').click(); await press(w, '[data-wt=tog]'); assert(/받을 수 없습니다/.test(text(w))); ok('막혔거나 지원하지 않는 폰');
  /* 6. 알림 주소가 바뀌었거나 목록에서 빠지면 다시 등록 */
  w = await open(NEW, {}); tab(w, 'setup'); $(w, '[data-wt=open]').click(); await press(w, '[data-wt=tog]'); w.FAKE.W.ph = []; w.FAKE.pub(); await sleep(150); assert.equal(w.FAKE.log.filter(x => x.c === 'watchOn').length, 2); ok('빠졌으면 다시 등록');
  /* 7. 예전 버전과 견주기 */
  if (OLD){
    const go = async dir => {
      const w = await open(dir, { watch: false }), out = [];
      const clean = () => $(w, '#main').innerHTML.replace(/<div class="card"><h2>문제 알림<\/h2>.*?알림 설정<\/button><\/div>\s*/s, '').replace(/\s+/g, ' ');
      for (const t of ['show', 'yt', 'setup', 'snd', 'up', 'shorts']){ tab(w, t); await sleep(120); out.push([t, clean()]); }
      for (const t of ['show', 'yt', 'setup', 'snd', 'up']){
        tab(w, t); await sleep(120);
        const N = w.document.querySelectorAll('#main button').length - (t === 'setup' && $(w, '#main [data-wt]') ? 1 : 0);
        for (let i = 0; i < N; i++){
          tab(w, t); await sleep(5);
          const b = [...w.document.querySelectorAll('#main button')].filter(x => !x.dataset.wt)[i]; if (!b || b.disabled) continue;
          b.click(); if (b.dataset.arm) b.click(); await sleep(5); const y = [...w.document.querySelectorAll('#modal:not(.hidden) [data-i]')][1]; if (y) y.click(); await sleep(70);
          const g = $(w, '#gridOv:not(.hidden) [data-gx]'); if (g) g.click();
        }
      }
      for (const k of ['ArrowRight', 'ArrowLeft', 'PageDown', 'PageUp', ' ']){ tab(w, 'show'); w.document.dispatchEvent(new w.KeyboardEvent('keydown', { key: k, bubbles: true })); await sleep(40); }
      return { out, log: w.FAKE.log.filter(x => x.c !== 'x32List').map(x => x.c + JSON.stringify(x.a).replace(/\d{13}/g, 'T')) };
    };
    const [a, b] = await Promise.all([go(OLD), go(NEW)]);
    a.out.forEach((x, i) => assert.equal(b.out[i][1], x[1], x[0] + ' 탭이 달라짐')); assert.deepEqual(b.log, a.log); assert(a.log.length > 15);
    ok(`여섯 탭의 화면과 보내는 명령 ${a.log.length}개가 예전과 같음`); console.log('   ', [...new Set(a.log.map(x => x.split('{')[0]))].join(' '));
  }
  assert.deepEqual(errs, []); console.log('모두 ' + n + '개 통과'); process.exit(0);
})().catch(e => { console.error(e, errs); process.exit(1); });
