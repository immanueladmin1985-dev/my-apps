'use strict';
/* 손 견본 함께 모으기: "내 손 견본 보태기"를 켠 사람이 "이 동작을 내 견본으로"를 누르면,
   그 동작의 손 점 숫자(12장면)만 Firebase 에 보냅니다. 영상, 사진, 얼굴, 이름은 보내지 않습니다.
   기기마다 익명 계정을 하나 만들고, 낱말 하나에 2개까지만 저장됩니다(보안 규칙: firebase-rules.json).
   모인 견본은 바로 쓰지 않고 tools/crowd-build.js 로 걸러서 words-crowd.js 에 넣습니다.
   CROWD_CFG 가 비어 있으면 이 기능은 화면에 나오지 않습니다(2026-12-21 sueo-step 프로젝트 설정을 넣음). */
/* Firebase 콘솔 → 프로젝트 설정 → 내 앱(웹)의 firebaseConfig 중 필요한 값. 공개되어도 되는 식별자이고, 보안은 firebase-rules.json 이 맡습니다. */
const CROWD_CFG = {
  apiKey: 'AIzaSyBsgM35naixSpbEQ5EDG2uGf__2Lm_wXzY',
  databaseURL: 'https://sueo-step-default-rtdb.asia-southeast1.firebasedatabase.app',
  projectId: 'sueo-step'
};
const CROWD_KEY = 'sueo.crowd';
const Crowd = {
  st: (() => { try { const v = JSON.parse(localStorage.getItem(CROWD_KEY) || '{}'); return v && typeof v === 'object' ? v : {}; } catch (e) { return {}; } })(),
  ready() { return !!(CROWD_CFG && CROWD_CFG.apiKey && CROWD_CFG.databaseURL); },
  on() { return Crowd.ready() && typeof S !== 'undefined' && !!S.crowd; },
  /* 동의 창: 앱을 처음 열 때 한 번(설정에서 켤 때도) 띄웁니다. 동의 칸에 체크해야 "동의하기"가 눌립니다.
     돌려줌: 동의하면 true. 답을 S.crowdAsked 에 남겨 다시 묻지 않습니다. */
  consent() {
    return new Promise(ok => {
      const d = document.createElement('div'); d.className = 'dlg';
      d.innerHTML = `<div role="dialog" aria-modal="true" class="cs-dlg">
        <h2 class="one">손 견본 보내기 동의</h2>
        <p>수어 인식을 더 정확하게 만들려고, 거울 연습에서 잘 맞은 동작의 손 위치 정보를 모아요.</p>
        <ul class="cs-list">
          <li>카메라 영상과 사진, 얼굴, 목소리, 이름은 보내지 않아요.</li>
          <li>손가락 마디 위치를 숫자로 바꾼 정보만 보내요.</li>
          <li>이 정보는 수어 인식에만 쓰고, 다른 곳에는 쓰지 않아요.</li>
          <li>설정에서 언제든 끄고, 보낸 견본을 지울 수 있어요.</li>
        </ul>
        <label class="cs-chk"><input type="checkbox"><span>다른 곳에 쓰지 않고 수어 인식에만 쓰는 것에 동의합니다</span></label>
        <div class="acts"><button class="btn" data-v="0">동의하지 않기</button><button class="btn pri" data-v="1" disabled>동의하기</button></div>
      </div>`;
      const yes = d.querySelector('[data-v="1"]'), chk = d.querySelector('input');
      chk.onchange = () => { yes.disabled = !chk.checked; };
      d.addEventListener('click', e => {
        const b = e.target.closest('button[data-v]'); if (!b || b.disabled) return;
        const v = b.dataset.v === '1' && chk.checked;
        S.crowdAsked = true; S.crowd = v; saveS(); d.remove(); ok(v);
      });
      $('#layer').appendChild(d);
    });
  },
  save() { try { localStorage.setItem(CROWD_KEY, JSON.stringify(Crowd.st)); } catch (e) { /* 저장 못 해도 계속 */ } },
  sentWords() { return Object.keys(Crowd.st.sent || {}); },
  async post(url, body) {
    const r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error((j.error && j.error.message) || ('HTTP ' + r.status));
    return j;
  },
  /* 익명 로그인 토큰: 없으면 만들고, 50분이 지났으면 새로 받습니다. */
  async token() {
    const k = CROWD_CFG.apiKey, now = Date.now(), st = Crowd.st;
    if (st.tok && st.exp > now + 60000) return st.tok;
    if (st.refresh) {
      try {
        const j = await Crowd.post('https://securetoken.googleapis.com/v1/token?key=' + k, { grant_type: 'refresh_token', refresh_token: st.refresh });
        st.tok = j.id_token; st.refresh = j.refresh_token; st.uid = j.user_id; st.exp = now + (+j.expires_in || 3600) * 1000; Crowd.save();
        return st.tok;
      } catch (e) { st.refresh = ''; }
    }
    const j = await Crowd.post('https://identitytoolkit.googleapis.com/v1/accounts:signUp?key=' + k, { returnSecureToken: true });
    st.tok = j.idToken; st.refresh = j.refreshToken; st.uid = j.localId; st.exp = now + (+j.expiresIn || 3600) * 1000; st.sent = {}; Crowd.save();
    return st.tok;
  },
  url(path, tok) { return CROWD_CFG.databaseURL.replace(/\/$/, '') + '/' + path.split('/').map(encodeURIComponent).join('/') + '.json?auth=' + encodeURIComponent(tok); },
  /* 보내기. seq 는 12장면 견본, rank 는 그때 채점 순위(견줄 범위 안). 실패해도 앱은 그대로 둡니다. */
  async send(id, seq, rank) {
    if (!Crowd.on() || !/^w:/.test(id)) return false;
    try {
      const tok = await Crowd.token(), st = Crowd.st;
      st.sent = st.sent || {};
      /* 한 낱말에 이 기기에서 2개까지만 보냅니다. */
      if ((st.sent[id] || 0) >= 2) return false;
      const slot = st.sent[id] || 0;
      const body = { q: JSON.stringify(seq), at: Date.now(), v: 2, rank: rank || 0, hand: (S.hand === 'left' ? 'left' : 'right') };
      const r = await fetch(Crowd.url(`c/${id}/${st.uid}/${slot}`, tok), { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
      if (!r.ok) return false;
      st.sent[id] = (st.sent[id] || 0) + 1; Crowd.save();
      /* 보낸 자리 번호 + 1 (지울 때 씀) */
      return slot + 1;
    } catch (e) { return false; }
  },
  /* 보낸 견본 하나를 지웁니다("틀리게 했는데 맞았대요"를 골랐을 때). 자리는 다시 쓰지 않습니다. */
  async unsend(id, slot) {
    try {
      const tok = await Crowd.token(), st = Crowd.st;
      const r = await fetch(Crowd.url(`c/${id}/${st.uid}/${slot}`, tok), { method: 'DELETE' });
      return r.ok;
    } catch (e) { return false; }
  },
  /* 내가 보탠 견본을 서버에서 모두 지웁니다. 돌려줌: 지운 낱말 수, 실패하면 -1 */
  async removeAll() {
    const ws = Crowd.sentWords();
    if (!ws.length) return 0;
    try {
      const tok = await Crowd.token(), st = Crowd.st;
      let n = 0;
      for (const id of ws) {
        const r = await fetch(Crowd.url(`c/${id}/${st.uid}`, tok), { method: 'DELETE' });
        if (r.ok) { delete st.sent[id]; n++; }
      }
      Crowd.save();
      return Crowd.sentWords().length ? -1 : n;
    } catch (e) { return -1; }
  }
};
