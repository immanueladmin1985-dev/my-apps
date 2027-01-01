'use strict';
/* 저장소: Firestore 읽기·쓰기. 화면은 Store.on 으로 바뀐 것을 듣고 다시 그립니다. */
const Store = (() => {
  const st = { phase: 'loading', user: null, members: {}, limits: {}, tx: new Map(), secret: new Map(), from: '', limitsReady: false, txReady: false, err: '' };
  const subs = []; let auth, db, unsub = {}, onErr = () => {};
  const emit = () => subs.forEach(f => f(st));
  const phase = (p, err) => { st.phase = p; st.err = err || ''; emit(); };
  const newId = () => FB.doc(FB.collection(db, 'tx')).id;
  const ref = (c, id) => FB.doc(db, c, id);

  function init(cfg, errFn) {
    onErr = errFn || onErr;
    if (!cfg || !cfg.apiKey) { phase('noconfig'); return; }
    const app = FB.initializeApp(cfg);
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
  function stop() { Object.values(unsub).forEach(f => f()); unsub = {}; st.members = {}; st.limits = {}; st.tx = new Map(); st.secret = new Map(); st.limitsReady = st.txReady = false; }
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
  }
  function ready() { if (st.limitsReady && st.txReady) st.phase = 'ready'; emit(); }
  function listenTx(from) {
    st.from = from; const old = unsub.tx;
    unsub.tx = FB.onSnapshot(FB.query(FB.collection(db, 'tx'), FB.where('date', '>=', from)), { includeMetadataChanges: true }, s => {
      st.tx = new Map(); s.forEach(d => { const t = d.data(); t.id = d.id; t.pending = d.metadata.hasPendingWrites; st.tx.set(d.id, t); });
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
  const all = () => Array.from(st.tx.values(), t => { const x = textOf(t); return Object.assign({}, t, { shop: x.shop, memo: x.memo, open: x.open }); });

  function addLog(b, key, act, data, text) {
    const id = newId(), after = {};
    for (const k of Object.keys(data)) if (!['shop', 'memo', 'updatedAt', 'log'].includes(k)) after[k] = data[k];
    b.set(ref('logs', id), { key, by: st.user.uid, at: FB.serverTimestamp(), c: Date.now(), act, after, text: !!text });
    if (text) b.set(ref('logtext', id), { key, by: st.user.uid, shop: text.shop, memo: text.memo });
    return id;
  }
  /* v: 화면에서 적은 값. id 가 없으면 새 내역 */
  function saveTx(id, v, act) {
    const old = id ? st.tx.get(id) : null; if (id && !old) return null;
    const u = st.user.uid, isNew = !old; id = id || newId();
    const own = isNew || old.by === u, hidden = own ? !!v.hidden : old.hidden, canText = own || !old.hidden;
    const shop = canText ? scrub(v.shop).text.trim().slice(0, 60) : '', memo = canText ? scrub(v.memo).text.trim().slice(0, 200) : '';
    const d = {
      date: v.date, time: v.time || '', amount: v.amount, cat: v.cat, pay: v.pay, inst: payOf(v.pay).card ? (v.inst || 0) : 0,
      shop: hidden ? '' : shop, memo: hidden ? '' : memo, who: v.who || u, by: isNew ? u : old.by, proxy: !!v.proxy, hidden, deleted: !!v.deleted,
      c: isNew ? Date.now() : old.c, updatedAt: FB.serverTimestamp(), updatedBy: u
    };
    const b = FB.writeBatch(db);
    d.log = addLog(b, id, act || (isNew ? 'create' : 'edit'), d, canText ? { shop, memo } : null);
    b.set(ref('tx', id), d);
    if (own) { if (hidden) b.set(ref('secret', id), { owner: u, shop, memo }); else if (old && old.hidden) b.delete(ref('secret', id)); }
    b.commit().catch(fail); // 인터넷이 없으면 폰에 쌓였다가 연결되면 올라감
    return id;
  }
  const setDeleted = (id, del) => { const t = st.tx.get(id); if (!t) return; const x = textOf(t); saveTx(id, Object.assign({}, t, { shop: x.shop, memo: x.memo, deleted: del }), del ? 'delete' : 'restore'); };

  function saveLimits(m, items, deliveryCount) {
    const d = { items, deliveryCount, updatedBy: st.user.uid, updatedAt: FB.serverTimestamp() }, b = FB.writeBatch(db);
    d.log = addLog(b, 'limit:' + m, 'limit', d, null); b.set(ref('limits', m), d); b.commit().catch(fail);
  }
  const saveName = (uid, name) => FB.setDoc(ref('members', uid), { name }).catch(fail);

  async function history(key) {
    const s = await FB.getDocs(FB.query(FB.collection(db, 'logs'), FB.where('key', '==', key))), out = [];
    s.forEach(d => out.push(Object.assign({ id: d.id }, d.data())));
    out.sort((a, b) => a.c - b.c);
    await Promise.all(out.map(async l => { if (l.text) try { const t = await FB.getDoc(ref('logtext', l.id)); l.txt = t.data() || null; } catch (e) { l.txt = null; } }));
    return out;
  }
  async function everyTx() { const s = await FB.getDocs(FB.collection(db, 'tx')), out = []; s.forEach(d => { const t = Object.assign({ id: d.id }, d.data()), x = textOf(t); out.push(Object.assign(t, { shop: x.shop, memo: x.memo, open: x.open })); }); return out; }

  async function login() {
    const pr = new FB.GoogleAuthProvider(); pr.setCustomParameters({ prompt: 'select_account' });
    try { await FB.signInWithPopup(auth, pr); }
    catch (e) { if (/popup-blocked|operation-not-supported/.test(e.code || '')) { await FB.signInWithRedirect(auth, pr); return; } throw e; }
  }
  const settled = ms => Promise.race([FB.waitForPendingWrites(db).then(() => true), new Promise(r => setTimeout(() => r(false), ms))]);
  /* 로그아웃하면 이 폰에 남은 사본도 지움 */
  async function logout() { stop(); await FB.signOut(auth); try { await FB.terminate(db); await FB.clearIndexedDbPersistence(db); } catch (e) {} location.reload(); }
  const nameOf = uid => (st.members[uid] && st.members[uid].name) || (st.user && uid === st.user.uid ? '나' : '배우자');
  return { st, on: f => subs.push(f), init, login, logout, settled, need, all, textOf, saveTx, setDeleted, saveLimits, saveName, history, everyTx, nameOf };
})();
