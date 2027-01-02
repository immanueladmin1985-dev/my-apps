'use strict';
/* 저장소: Firestore 읽기·쓰기. 화면은 Store.on 으로 바뀐 것을 듣고 다시 그립니다. */
const Store = (() => {
  const st = { phase: 'loading', user: null, members: {}, limits: {}, tx: new Map(), more: {}, secret: new Map(), plan: new Map(), planState: 'loading', inbox: new Map(), inboxState: 'loading', devices: new Map(), hook: '', from: '', limitsReady: false, txReady: false, err: '' };
  const subs = []; let app, auth, db, unsub = {}, onErr = () => {};
  const emit = () => subs.forEach(f => f(st));
  const phase = (p, err) => { st.phase = p; st.err = err || ''; emit(); };
  const newId = () => FB.doc(FB.collection(db, 'tx')).id;
  const ref = (c, id) => FB.doc(db, c, id);

  function init(cfg, errFn) {
    onErr = errFn || onErr;
    if (!cfg || !cfg.apiKey) { phase('noconfig'); return; }
    app = FB.initializeApp(cfg);
    auth = FB.getAuth(app); auth.useDeviceLanguage();
    try { db = FB.initializeFirestore(app, { localCache: FB.persistentLocalCache({ tabManager: FB.persistentMultipleTabManager() }) }); }
    catch (e) { db = FB.initializeFirestore(app, {}); }
    if (cfg.emulator && location.hostname === '127.0.0.1') {
      FB.connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true }); FB.connectFirestoreEmulator(db, '127.0.0.1', 8080);
      window.__login = (sub, email, name) => FB.signInWithCredential(auth, FB.GoogleAuthProvider.credential(JSON.stringify({ sub, email, email_verified: true, name })));
    }
    FB.getRedirectResult(auth).catch(() => {});
    FB.onAuthStateChanged(auth, u => { stop(); st.user = u; if (!u) { phase('signedout'); return; } phase('loading'); start(); });
  }
  function stop() { Object.values(unsub).forEach(f => f()); unsub = {}; st.members = {}; st.limits = {}; st.tx = new Map(); st.more = {}; st.plan = new Map(); st.planState = 'loading'; st.inbox = new Map(); st.inboxState = 'loading'; st.devices = new Map(); st.hook = ''; st.secret = new Map(); st.limitsReady = st.txReady = false; }
  const denied = e => { if (e && e.code === 'permission-denied') phase('denied'); else phase('denied', String(e && e.code || e)); };

  function start() {
    const u = st.user; let named = false;
    unsub.members = FB.onSnapshot(FB.collection(db, 'members'), { includeMetadataChanges: true }, s => {
      st.members = {}; s.forEach(d => { st.members[d.id] = d.data(); });
      if (!st.members[u.uid] && !s.metadata.fromCache && !named) {
        named = true; FB.setDoc(ref('members', u.uid), { name: String(u.displayName || '나').trim().slice(0, 12) || '나' }).catch(fail);
      }
      ready();
    }, denied);
    unsub.limits = FB.onSnapshot(FB.collection(db, 'limits'), s => { st.limits = {}; s.forEach(d => { st.limits[d.id] = d.data(); }); st.limitsReady = true; ready(); }, denied);
    unsub.secret = FB.onSnapshot(FB.query(FB.collection(db, 'secret'), FB.where('owner', '==', u.uid)), s => { st.secret = new Map(); s.forEach(d => st.secret.set(d.id, d.data())); emit(); }, denied);
    listenTx(addMonth(monthOf(ymd(new Date())), -1) + '-01');
    /* 오래된 내역이라도 카드값, 받을 돈, 비상금 계산에 필요한 것 */
    for (const [k, w] of [['inst', FB.where('inst', '>', 1)], ['proxy', FB.where('proxy', '==', true)], ['reserve', FB.where('cat', '==', RESERVE.id)]])
      unsub['m' + k] = FB.onSnapshot(FB.query(FB.collection(db, 'tx'), w), { includeMetadataChanges: true }, s => { st.more[k] = new Map(); s.forEach(d => st.more[k].set(d.id, readTx(d))); emit(); }, denied);
    listenPlan(); listenAlert();
  }
  /* 카드 알림. 규칙을 아직 다시 게시하지 않았으면 이것만 쉼 */
  function listenAlert() {
    const no = () => { st.inboxState = 'denied'; emit(); };
    unsub.inbox = FB.onSnapshot(FB.query(FB.collection(db, 'inbox'), FB.where('state', '==', 'new')), s => { st.inbox = new Map(); s.forEach(d => st.inbox.set(d.id, Object.assign({}, d.data(), { id: d.id }))); st.inboxState = 'ready'; emit(); }, no);
    unsub.devices = FB.onSnapshot(FB.collection(db, 'devices'), s => { st.devices = new Map(); s.forEach(d => st.devices.set(d.id, Object.assign({ id: d.id }, d.data()))); emit(); }, no);
    unsub.hook = FB.onSnapshot(ref('conf', 'hook'), s => { const u = s.exists() && s.data().url; st.hook = /^https:\/\/script\.google\.com\/[\w\/.-]+\/exec$/.test(u || '') ? u : ''; emit(); }, no);
  }
  /* 규칙을 아직 다시 게시하지 않았으면 이것만 막히고 나머지는 그대로 씀 */
  function listenPlan() {
    if (unsub.plan) unsub.plan(); st.planState = 'loading';
    unsub.plan = FB.onSnapshot(FB.collection(db, 'plan'), { includeMetadataChanges: true }, s => {
      st.plan = new Map(); s.forEach(d => st.plan.set(d.id, Object.assign({ id: d.id, pending: d.metadata.hasPendingWrites }, d.data()))); st.planState = 'ready'; emit();
    }, e => { st.planState = e && e.code === 'permission-denied' ? 'denied' : 'error'; emit(); });
  }
  const readTx = d => { const t = d.data(); t.id = d.id; t.pending = d.metadata.hasPendingWrites; return t; };
  function ready() { if (st.limitsReady && st.txReady) st.phase = 'ready'; emit(); }
  function listenTx(from) {
    st.from = from; const old = unsub.tx;
    unsub.tx = FB.onSnapshot(FB.query(FB.collection(db, 'tx'), FB.where('date', '>=', from)), { includeMetadataChanges: true }, s => {
      st.tx = new Map(); s.forEach(d => st.tx.set(d.id, readTx(d)));
      st.txReady = true; ready();
    }, denied);
    if (old) old();
  }
  /* 더 지난 달을 볼 때 그때부터 읽음 */
  function need(from) { if (st.phase === 'ready' && from && from < st.from) listenTx(monthOf(from) + '-01'); }

  const fail = e => { onErr(e && e.code === 'permission-denied' ? '저장 권한이 없어 저장하지 못했습니다' : '저장하지 못했습니다. 잠시 뒤 다시 해 주세요'); };
  const mine = t => !t.by || t.by === st.user.uid;
  /* 화면에 보일 가게 이름과 메모 */
  function textOf(t) {
    if (!t.hidden) return { shop: t.shop, memo: t.memo, open: true };
    const s = st.secret.get(t.id); return mine(t) ? { shop: (s && s.shop) || '', memo: (s && s.memo) || '', open: true } : { shop: '', memo: '', open: false };
  }
  const getTx = id => st.tx.get(id) || Object.values(st.more).map(m => m.get(id)).find(Boolean);
  function every() { const m = new Map(); Object.values(st.more).forEach(x => x.forEach((t, id) => m.set(id, t))); st.tx.forEach((t, id) => m.set(id, t)); return Array.from(m.values()); }
  const all = () => every().map(t => { const x = textOf(t); return Object.assign({}, t, { shop: x.shop, memo: x.memo, open: x.open }); });

  function addLog(b, key, act, data, text) {
    const id = newId(), after = {};
    for (const k of Object.keys(data)) if (!['shop', 'memo', 'updatedAt', 'log'].includes(k)) after[k] = data[k];
    b.set(ref('logs', id), { key, by: st.user.uid, at: FB.serverTimestamp(), c: Date.now(), act, after, text: !!text });
    if (text) b.set(ref('logtext', id), { key, by: st.user.uid, shop: text.shop, memo: text.memo });
    return id;
  }
  /* v: 화면에서 적은 값. id 가 없으면 새 내역 */
  function saveTx(id, v, act) {
    const old = id ? getTx(id) : null; if (id && !old) return null; const src = old ? old.src : v.src; // 알림에서 온 내역
    const u = st.user.uid, isNew = !old; id = id || newId();
    const own = isNew || old.by === u, hidden = own ? !!v.hidden : old.hidden, canText = own || !old.hidden;
    const shop = canText ? scrub(v.shop).text.trim().slice(0, 60) : '', memo = canText ? scrub(v.memo).text.trim().slice(0, 200) : '';
    const d = {
      date: v.date, time: v.time || '', amount: v.amount, cat: v.cat, pay: v.pay, inst: payOf(v.pay).card ? (v.inst || 0) : 0,
      shop: hidden ? '' : shop, memo: hidden ? '' : memo, who: v.who || u, by: isNew ? u : old.by, proxy: !!v.proxy, hidden, deleted: !!v.deleted,
      c: isNew ? Date.now() : old.c, updatedAt: FB.serverTimestamp(), updatedBy: u
    };
    if (src) d.src = src;
    /* 바꾼 것이 없으면 기록도 남기지 않음 */
    if (old && !act) {
      const was = textOf(old), same = ['date', 'time', 'amount', 'cat', 'pay', 'inst', 'who', 'proxy', 'hidden', 'deleted'].every(k => old[k] === d[k]);
      if (same && (!canText || ((was.shop || '') === shop && (was.memo || '') === memo))) return id;
    }
    const b = FB.writeBatch(db);
    d.log = addLog(b, id, act || (isNew ? 'create' : 'edit'), d, canText ? { shop, memo } : null);
    b.set(ref('tx', id), d);
    if (own) { if (hidden) b.set(ref('secret', id), { owner: u, shop, memo }); else if (old && old.hidden) b.delete(ref('secret', id)); }
    b.commit().catch(fail); // 인터넷이 없으면 폰에 쌓였다가 연결되면 올라감
    return id;
  }
  const setDeleted = (id, del) => { const t = getTx(id); if (!t) return; const x = textOf(t); saveTx(id, Object.assign({}, t, { shop: x.shop, memo: x.memo, deleted: del }), del ? 'delete' : 'restore'); };

  function saveLimits(m, items, deliveryCount) {
    const d = { items, deliveryCount, updatedBy: st.user.uid, updatedAt: FB.serverTimestamp() }, b = FB.writeBatch(db);
    d.log = addLog(b, 'limit:' + m, 'limit', d, null); b.set(ref('limits', m), d); b.commit().catch(fail);
  }
  /* 수입, 고정비, 카드, 할부, 받을 돈, 통장 잔액. 지워도 deleted 로만 남김 */
  const plain = v => JSON.stringify(v, (k, x) => (x && typeof x === 'object' && !Array.isArray(x) ? Object.keys(x).sort().reduce((o, q) => { o[q] = x[q]; return o; }, {}) : x));
  function savePlan(id, type, v, deleted) {
    const old = id ? st.plan.get(id) : null, u = st.user.uid; id = id || `${type}-${newId()}`; v = JSON.parse(JSON.stringify(v));
    if (v.name != null) v.name = scrub(v.name).text.trim().slice(0, 30);
    if (old && plain(old.v) === plain(v) && old.deleted === !!deleted) return id;
    const d = { type, v, deleted: !!deleted, c: old ? old.c : Date.now(), updatedBy: u, updatedAt: FB.serverTimestamp() }, b = FB.writeBatch(db);
    d.log = addLog(b, 'plan:' + id, !old ? 'create' : deleted ? 'delete' : old.deleted ? 'restore' : 'edit', d, null);
    b.set(ref('plan', id), d); b.commit().catch(fail); return id;
  }
  const delPlan = (id, del) => { const p = st.plan.get(id); if (p) savePlan(id, p.type, p.v, del); };
  /* 확인 필요를 끝냄 */
  const doneCheck = (id, state, what, tx) => FB.updateDoc(ref('inbox', id), { state, what, tx, updatedBy: st.user.uid, updatedAt: FB.serverTimestamp() }).catch(fail);
  const myInbox = async () => { const s = await FB.getDocs(FB.query(FB.collection(db, 'inbox'), FB.where('owner', '==', st.user.uid))), o = []; s.forEach(d => o.push(Object.assign({}, d.data(), { id: d.id }))); return o.sort((a, b) => b.c - a.c).slice(0, 100); };
  const mineOn = () => Array.from(st.devices.values()).filter(d => d.owner === st.user.uid && d.on).sort((a, b) => b.c - a.c);
  const myDevice = () => mineOn()[0] || null;
  const offDevices = () => Promise.all(mineOn().map(d => FB.updateDoc(ref('devices', d.id), { on: false })));
  async function addDevice(hash) { await offDevices(); await FB.setDoc(ref('devices', hash), { owner: st.user.uid, on: true, c: Date.now() }); }
  /* 폰 알림을 받을 기기 */
  async function pushOn(reg) { const token = await FB.getToken(FB.getMessaging(app), { serviceWorkerRegistration: reg }), id = (await sha(token)).slice(0, 32); await FB.setDoc(ref('push', id), { owner: st.user.uid, token, c: Date.now() }); return id; }
  const pushOff = id => FB.deleteDoc(ref('push', id));
  const ctx = () => ({ tx: all(), limits: st.limits, plan: Array.from(st.plan.values()), today: ymd(new Date()) });
  const saveName = (uid, name) => FB.setDoc(ref('members', uid), { name }).catch(fail);

  async function history(key) {
    const s = await FB.getDocs(FB.query(FB.collection(db, 'logs'), FB.where('key', '==', key))), out = [];
    s.forEach(d => out.push(Object.assign({ id: d.id }, d.data())));
    out.sort((a, b) => a.c - b.c);
    await Promise.all(out.map(async l => { if (l.text) try { const t = await FB.getDoc(ref('logtext', l.id)); l.txt = t.data() || null; } catch (e) { l.txt = null; } }));
    return out;
  }
  async function everyTx() { const s = await FB.getDocs(FB.collection(db, 'tx')), out = []; s.forEach(d => { const t = Object.assign({ id: d.id }, d.data()), x = textOf(t); out.push(Object.assign(t, { shop: x.shop, memo: x.memo, open: x.open })); }); return out; }

  /* 안드로이드 앱: 브라우저에서 받은 구글 로그인 표로 앱 안에서 로그인 */
  const loginToken = t => FB.signInWithCredential(auth, FB.GoogleAuthProvider.credential(t));
  async function login() {
    if (Native.on) { Native.call('login'); return; }
    const pr = new FB.GoogleAuthProvider(); pr.setCustomParameters({ prompt: 'select_account' });
    try { await FB.signInWithPopup(auth, pr); }
    catch (e) { if (/popup-blocked|operation-not-supported/.test(e.code || '')) { await FB.signInWithRedirect(auth, pr); return; } throw e; }
  }
  const settled = ms => Promise.race([FB.waitForPendingWrites(db).then(() => true), new Promise(r => setTimeout(() => r(false), ms))]);
  /* 로그아웃하면 이 폰에 남은 사본도 지움 */
  async function logout() { stop(); await FB.signOut(auth); try { await FB.terminate(db); await FB.clearIndexedDbPersistence(db); } catch (e) {} location.reload(); }
  const nameOf = uid => (st.members[uid] && st.members[uid].name) || (st.user && uid === st.user.uid ? '나' : '배우자');
  return { st, on: f => subs.push(f), init, login, loginToken, logout, settled, need, all, textOf, saveTx, setDeleted, saveLimits, savePlan, delPlan, ctx, listenPlan, doneCheck, myInbox, myDevice, offDevices, addDevice, pushOn, pushOff, saveName, history, everyTx, nameOf };
})();
