'use strict';
/* 놀이에서 손으로 답하기: 후보를 서로 안 닮은 낱말 서너 개로 좁혀 놓고, 카메라 앞에서 한 수어가 그 가운데 무엇인지 봅니다.
   견본과 거리 계산은 js/grade.js 를 그대로 씁니다. 카메라 화면과 손 점은 이 기기 안에서만 쓰고 어디로도 보내지 않습니다.
   화면과 상관없는 판단(hd...)은 tools/handcheck.js 가 불러서 맞히는 비율을 잽니다. */

/* HD_FAR: 함께 후보로 둘 낱말끼리 이만큼은 떨어져 있어야 합니다.
   HD_RATIO: 두 번째로 비슷한 후보가 이 비율보다 멀어야 알아본 것으로 봅니다.
   HD_LIM: 가장 비슷한 후보와도 이보다 멀면 다른 동작으로 봅니다. */
const HD_FAR = 3, HD_RATIO = 1.12, HD_LIM = 4.6;
const hdCache = {};
function hdDist(a, b) {
  const k = a < b ? a + '|' + b : b + '|' + a;
  if (hdCache[k] === undefined) hdCache[k] = sgDtw(WORD_TPL[a], WORD_TPL[b]).d;
  return hdCache[k];
}
/* 뜻이나 영상이 같은 낱말은 함께 두지 않습니다. */
function hdSame(a, b) { return a.id === b.id || a.v === b.v || a.w === b.w || (a.t || []).some(x => (b.t || []).includes(x)); }
function hdFar(it, list) { return list.every(x => !hdSame(it, x) && hdDist(it.id, x.id) >= HD_FAR); }
/* 가까운 차례로 늘어놓은 거리에서 답을 정합니다. 돌려줌: { i: 후보 번호 또는 -1, near: 손은 읽었지만 뚜렷하지 않음 } */
function hdPick(ds) {
  const o = ds.map((d, i) => [d, i]).sort((a, b) => a[0] - b[0]);
  if (!o.length || o[0][0] > HD_LIM) return { i: -1, near: false };
  if (o[1] && o[1][0] < o[0][0] * HD_RATIO) return { i: -1, near: true };
  return { i: o[0][1], near: true };
}
/* 낱말 하나: ids 는 후보 낱말 */
function hdWord(act, ids) {
  const r = sgRank(hdCut(act), ids);
  return hdPick(ids.map(k => r.best[k].d));
}
/* 문장(낱말 두세 개를 이어서): 낱말 견본을 이어 붙인 것과 견줍니다. */
function hdSeq(words) { return [].concat(...words.map(w => WORD_TPL[BY_W[w].id])); }
function hdLine(act, lines) {
  const ds = lines.map(ws => {
    const T = hdSeq(ws), q = sgResample(hdCut(act), Math.max(12, ws.length * 9));
    let b = 1e9;
    [0, 1, 2, 3, 4].forEach(k => { b = Math.min(b, sgDtw(q, k ? sgVariant(T, k) : T).d); });
    return b;
  });
  const o = ds.map((d, i) => [d, i]).sort((x, y) => x[0] - y[0]);
  if (!o.length || o[0][0] > HD_LIM) return { i: -1, near: false };
  /* 대답끼리 같은 낱말이 들어 있어 비율로는 차이가 작게 나옵니다. 두 대답이 서로 다른 만큼에 견주어 봅니다. */
  if (o[1] && o[1][0] - o[0][0] < HD_LINE_GAP * sgDtw(hdSeq(lines[o[0][1]]), hdSeq(lines[o[1][1]])).d) return { i: -1, near: true };
  return { i: o[0][1], near: true };
}
/* 이 대답들을 손으로 가릴 수 있는지: 낱말마다 견본이 있고, 대답끼리 어느 만큼은 달라야 합니다. */
const HD_LINE_FAR = 0.8, HD_LINE_GAP = 0.09;
function hdLinesOk(lines) {
  if (typeof WORD_TPL === 'undefined' || !lines.every(ws => ws.length && ws.every(w => BY_W[w] && WORD_TPL[BY_W[w].id]))) return false;
  for (let i = 0; i < lines.length; i++) for (let j = i + 1; j < lines.length; j++) if (sgDtw(hdSeq(lines[i]), hdSeq(lines[j])).d < HD_LINE_FAR) return false;
  return true;
}

/* 내려놓은 손 거르기: 무릎이나 옆구리에 둔 손도 화면에 보이면 든 손으로 잡힙니다.
   어깨 가운데보다 한참 아래(HD_LOW)에서 0.3초쯤 움직이지 않는 손은 없는 것으로 봅니다. */
const HD_LOW = 1.5, HD_STILL = 4;
function hdRest() {
  const was = [[], []];
  const quiet = (h, k) => {
    if (!h || h[1] < HD_LOW) { was[k] = []; return false; }
    const w = was[k]; w.push([h[0], h[1]]); if (w.length > HD_STILL) w.shift();
    return w.length >= HD_STILL && w.every(q => Math.hypot(q[0] - h[0], q[1] - h[1]) < 0.15);
  };
  return f => {
    if (!f) { was[0] = []; was[1] = []; return null; }
    const a = quiet(f[0], 0), b = quiet(f[1], 1);
    if (a && (!f[1] || b)) return null;
    return [a ? f[1] : f[0], a || b ? 0 : f[1]];
  };
}
/* 앞뒤로 손을 올리고 내리는 낮은 장면을 덜어 냅니다. */
function hdCut(act) {
  let i = 0, j = act.length - 1;
  while (j - i > 5 && act[i][0][1] > 1.9) i++;
  while (j - i > 5 && act[j][0][1] > 1.9) j--;
  return act.slice(i, j + 1);
}

/* 손을 들면 담고, 동작 끝에서 멈추거나 손을 내리면 judge(담은 동작, 끝났는지) 를 부릅니다.
   judge 가 true 를 돌려주면 알아본 것이라, 손을 한 번 내릴 때까지 쉽니다.
   o.join 을 켜면 낱말 사이에 손을 잠깐 내려도 한 문장으로 이어서 봅니다(1.1초 동안 손이 없으면 끝). */
const SignWatch = {
  gen: 0,
  /* 문장에서 낱말 사이에 손을 내려도 되는 시간과 한 문장의 최대 시간(ms) */
  GAP: 1100, MAX: 12000,
  stop() { SignWatch.gen++; },
  start(o) {
    const g = ++SignWatch.gen, v = o.video, cap = cmdCapture(), rest = hdRest();
    let face = null, faceAt = -1e9, last = 0, buf = [], t0 = 0, down = 0;
    const alive = () => g === SignWatch.gen && v.isConnected;
    const endLine = () => { const a = sgTrim(buf.filter(Boolean)); buf = []; down = 0; if (a.length >= 5) o.judge(a, true); else o.live && o.live('short'); };
    const tick = () => {
      if (!alive()) return;
      const t = performance.now();
      if (t - last >= 85 && v.readyState >= 2 && !(o.paused && o.paused())) {
        last = t;
        try {
          const lms = Hands.find(v, t), d = Face.find(v, t);
          if (d) { face = d; faceAt = t; }
          Framer.hands(lms, t);
          if (o.canvas) Hands.draw(o.canvas, v, lms.length ? { raw: lms } : null);
          const seen = t - faceAt < 600, PL = Face.body(v, t);
          const f = rest(face && lms.length ? sgFrame(lms, face, PL, v.videoWidth || 640, v.videoHeight || 480, Hands.flip()) : null);
          if (o.join) {
            if (f) { if (!buf.length) t0 = t; buf.push(f); down = 0; } else if (buf.length) { if (!down) down = t; if (t - down > SignWatch.GAP) endLine(); }
            if (buf.length && t - t0 > SignWatch.MAX) endLine();
            if (o.live) o.live(!seen ? 'face' : buf.length ? 'rec' : 'idle');
          } else {
            const got = cap.push(f, t);
            if (o.live) o.live(!seen ? 'face' : cap.busy() ? 'rec' : 'idle');
            if (got && o.judge(got.act, got.end)) cap.rest();
          }
        } catch (e) { /* 한 장면을 못 읽어도 계속 */ }
      }
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }
};

/* 놀이 화면의 카메라 칸. o: { judge, join, paused, onReady, onLive(상태), onFail(까닭) } */
function handPane(host, o) {
  let dead = false, noteAt = -1e9;
  host.innerHTML = `<div class="cam ph-cam"><video class="cam-v" playsinline muted></video><canvas class="cam-v"></canvas><div class="cam-off"><p>카메라를 켜고 있어요. 처음에는 조금 걸려요.</p></div><span class="ph-say one" role="status" hidden></span></div>`;
  const v = $('video', host), off = $('.cam-off', host), sayEl = $('.ph-say', host);
  const put = (x, cls) => { sayEl.hidden = !x; sayEl.textContent = x; sayEl.className = 'ph-say one' + (cls ? ' ' + cls : ''); };
  const me = {
    /* 잠깐 보여 주는 말(1.6초, 또는 ms) */
    say(x, cls, ms) { noteAt = performance.now() + (ms || 1600); put(x, cls); },
    destroy() { if (dead) return; dead = true; SignWatch.stop(); Framer.stop(); Cam.stop(); host.innerHTML = ''; }
  };
  const fail = why => { if (dead) return; me.destroy(); o.onFail(why); };
  (async () => {
    try { await Cam.start(v); } catch (e) { fail(Cam.why(e)); return; }
    if (dead) { Cam.stop(); return; }
    try { await Promise.all([Hands.load(), Face.load()]); } catch (e) { fail('손 인식을 불러오지 못했어요. 인터넷 연결을 확인해 주세요.'); return; }
    if (dead) return;
    off.hidden = true;
    Framer.hint = '';
    Framer.start(v, $('.ph-cam', host));
    if (o.onReady) o.onReady();
    SignWatch.start({ video: v, canvas: $('canvas', host), join: o.join, paused: o.paused, judge: o.judge,
      live: s => { if (o.onLive) o.onLive(s); if (performance.now() > noteAt) put({ rec: '보고 있어요', short: '조금 더 길게 해 주세요' }[s] || ''); } });
  })();
  return me;
}
