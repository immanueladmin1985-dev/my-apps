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
      const slot = (st.sent[id] || 0) % 2;
      const body = { q: JSON.stringify(seq), at: Date.now(), v: 1, rank: rank || 0, hand: (S.hand === 'left' ? 'left' : 'right') };
      const r = await fetch(Crowd.url(`c/${id}/${st.uid}/${slot}`, tok), { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
      if (!r.ok) return false;
      st.sent[id] = (st.sent[id] || 0) + 1; Crowd.save();
      return true;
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
