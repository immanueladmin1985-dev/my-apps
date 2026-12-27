/* 마스터 모드: 카메라로 찍거나 영상을 골라 동작 초안을 만드는 화면. 영상은 이 기기 안에서만 씁니다. */
import { scan, draft, closeEyes } from './draft.js';

const MAX = 10; // 한 번에 읽는 가장 긴 시간(초)
export function start(host, o) {
  let url = '', cam = null, rec = null, stop = { now: false }, timer = 0, dead = false;
  const q = s => host.querySelector(s);
  const quiet = () => { clearInterval(timer); if (rec && rec.state !== 'inactive') { rec.ondataavailable = rec.onstop = null; try { rec.stop(); } catch (e) {} } rec = null; if (cam) { Cam.stop(); cam = null; } };
  const drop = () => { if (url) URL.revokeObjectURL(url); url = ''; };
  const ctl = {
    leave() { if (q('.st-first') || dead) { drop(); o.leave(); } else { stop.now = true; quiet(); drop(); home(); } },
    stop() { dead = true; stop.now = true; quiet(); closeEyes(); drop(); }
  };
  function home() {
    host.innerHTML = `<div class="st-first"><h2>${esc(o.word)} 수어를 영상으로 넣어요</h2>
      <p>영상에서 손을 읽어 아바타 동작의 초안을 만들어요. 초안은 장면마다 손으로 고칠 수 있어요.</p>
      <div class="st-two"><button class="btn pri lg" type="button" id="kCam">${ic('camera')}<span class="one">지금 찍기</span></button><button class="btn lg" type="button" id="kFile">${ic('upload')}<span class="one">영상 고르기</span></button></div>
      <ul class="st-tips"><li>머리부터 배까지 다 보이게 하고 정면에서 찍어 주세요.</li><li>수어 하나만 천천히 해 주세요. 시작과 끝에는 손을 내려 주세요.</li><li>밝은 곳에서 긴소매를 입고 찍으면 손이 더 잘 보여요.</li><li>두 손이 겹치거나 앞뒤로 움직이는 수어는 초안이 어긋날 수 있어요.</li><li>영상은 이 기기 안에서만 읽고 어디로도 보내지 않아요.</li></ul>
      <input type="file" accept="video/*" id="kIn" hidden></div>`;
    q('#kCam').onclick = shoot; q('#kFile').onclick = () => q('#kIn').click();
    q('#kIn').onchange = e => { const f = e.target.files[0]; if (f) take(f); };
  }
  async function shoot() {
    host.innerHTML = `<div class="st-cam"><video playsinline muted></video><b class="st-count num" hidden></b><span class="st-rec" hidden><i></i><span class="num">0.0초</span></span></div><button class="btn pri lg wide" type="button" id="kGo" disabled>카메라를 켜는 중</button><p class="dim">누르면 3초 뒤에 찍기 시작해요. ${MAX}초가 지나면 저절로 멈춰요.</p>`;
    const v = q('video'), b = q('#kGo'), count = q('.st-count');
    try { cam = await Cam.start(v); } catch (e) { cam = null; if (dead) return; toast(Cam.why(e), 'err'); home(); return; }
    if (dead || !q('.st-cam')) { quiet(); return; }
    b.disabled = false; b.textContent = '찍기';
    b.onclick = () => {
      if (rec) { rec.stop(); return; }
      let n = 3; b.disabled = true; count.hidden = false; count.textContent = n; clearInterval(timer);
      timer = setInterval(() => { if (--n > 0) { count.textContent = n; return; } clearInterval(timer); count.hidden = true; roll(); }, 1000);
    };
    function roll() {
      const type = ['video/webm;codecs=vp8', 'video/webm', 'video/mp4'].find(t => window.MediaRecorder && MediaRecorder.isTypeSupported(t)), bits = [];
      if (!window.MediaRecorder) { toast('이 브라우저에서는 바로 찍을 수 없어요. 찍어 둔 영상을 골라 주세요.', 'err'); quiet(); home(); return; }
      try { rec = new MediaRecorder(cam, { ...(type ? { mimeType: type } : {}), videoBitsPerSecond: 6000000 }); } catch (e) { rec = new MediaRecorder(cam); }
      rec.ondataavailable = e => { if (e.data.size) bits.push(e.data); };
      rec.onstop = () => { const t = rec && rec.mimeType; rec = null; quiet(); take(new Blob(bits, { type: t || 'video/webm' })); };
      rec.start(); const t0 = performance.now(), tag = q('.st-rec'); tag.hidden = false; b.disabled = false; b.textContent = '그만 찍기';
      timer = setInterval(() => { const s = (performance.now() - t0) / 1000; $('.num', tag).textContent = s.toFixed(1) + '초'; if (s >= MAX && rec) rec.stop(); }, 100);
    }
  }
  /* 쓸 부분 고르기 */
  function take(blob) {
    if (dead) return; drop(); url = URL.createObjectURL(blob);
    host.innerHTML = `<div class="st-cam cut"><video playsinline muted preload="auto"></video><span class="pl-load"></span></div>
      <div class="st-cut" hidden><label><span>시작</span><input type="range" min="0" step="0.05" id="kA"><b class="num"></b></label><label><span>끝</span><input type="range" min="0" step="0.05" id="kB"><b class="num"></b></label>
      <label class="row-set"><span class="grow"><b class="one">왼손과 오른손 바꾸기</b><span class="dim">왼손잡이이거나 거울처럼 뒤집힌 영상이면 켜세요</span></span><span class="switch"><input type="checkbox" id="kSwap"><i></i></span></label></div>
      <div class="st-bar" hidden><div class="bar"><i></i></div><p></p></div>
      <div class="st-two"><button class="btn lg" type="button" id="kAgain">다시 고르기</button><button class="btn pri lg" type="button" id="kMake" disabled>초안 만들기</button></div>`;
    const v = q('video'), A = q('#kA'), B = q('#kB'), out = [...host.querySelectorAll('.st-cut b.num')]; let len = 0;
    const show = () => { out[0].textContent = (+A.value).toFixed(1) + '초'; out[1].textContent = (+B.value).toFixed(1) + '초'; q('#kMake').disabled = !len || B.value - A.value > MAX + 0.05; q('#kMake').textContent = len && B.value - A.value > MAX + 0.05 ? `${MAX}초까지만 돼요` : '초안 만들기'; };
    const fit = () => { len = v.duration; q('.pl-load').hidden = true; q('.st-cut').hidden = false; A.max = B.max = len.toFixed(2); A.value = 0; B.value = Math.min(len, len).toFixed(2); show(); v.currentTime = 0; v.play().catch(() => {}); };
    v.onloadedmetadata = () => { if (isFinite(v.duration)) fit(); else { v.ondurationchange = () => { if (isFinite(v.duration)) { v.ondurationchange = null; fit(); } }; v.currentTime = 1e7; } };
    v.onerror = () => { if (!url || dead) return; toast('이 영상은 열 수 없어요. 다른 영상을 골라 주세요.', 'err'); drop(); home(); };
    v.ontimeupdate = () => { if (len && (v.currentTime >= +B.value || v.currentTime < +A.value - 0.1)) { v.currentTime = +A.value; v.play().catch(() => {}); } };
    v.onended = () => { v.currentTime = +A.value; v.play().catch(() => {}); };
    A.oninput = () => { if (+A.value > B.value - 0.4) A.value = Math.max(0, B.value - 0.4); show(); v.pause(); v.currentTime = +A.value; }; B.oninput = () => { if (+B.value < +A.value + 0.4) B.value = +A.value + 0.4; show(); v.pause(); v.currentTime = +B.value; };
    A.onchange = B.onchange = () => { v.currentTime = +A.value; v.play().catch(() => {}); };
    v.src = url;
    q('#kAgain').onclick = () => { stop.now = true; drop(); home(); };
    q('#kMake').onclick = async () => {
      const from = +A.value, to = +B.value, swap = q('#kSwap').checked, bar = q('.st-bar'), my = stop = { now: false }; v.pause(); q('#kMake').disabled = true; q('.st-cut').hidden = true; bar.hidden = false; $('p', bar).textContent = '손을 찾는 도구를 준비하고 있어요';
      Wake.on();
      try {
        const [lib, raw] = await Promise.all([o.shapes(), scan(url, from, to, (n, all) => { if (my.now || !bar.isConnected) return; $('.bar i', bar).style.width = (n / all) * 100 + '%'; $('p', bar).textContent = `영상에서 손을 읽고 있어요 (${Math.round((n / all) * 100)}%)`; }, my)]);
        if (!raw || my.now || dead) return;
        const r = draft(raw, lib, swap);
        if (r.keys) { const u = url; url = ''; o.done({ keys: r.keys, near: r.near, url: u, from, to }); return; }
        toast(r.why === 'body' ? '어깨와 얼굴이 잘 보이지 않아요. 머리부터 배까지 나오게 찍어 주세요.' : '손이 잘 보이지 않아요. 밝은 곳에서 조금 더 가까이 찍어 주세요.', 'err');
      } catch (e) { console.warn(e); if (my.now || dead) return; toast('영상을 읽지 못했어요. 인터넷 연결을 확인하고 다시 해 주세요.', 'err'); }
      finally { Wake.off(); }
      if (bar.isConnected) { bar.hidden = true; q('.st-cut').hidden = false; q('#kMake').disabled = false; v.play().catch(() => {}); }
    };
  }
  home(); return ctl;
}
