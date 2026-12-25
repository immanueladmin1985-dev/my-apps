'use strict';
/* 새 버전: 처음 화면에서만 알리고, 받은 뒤 설치할지는 폰이 다시 묻는다 */
const UPD = { v: null, at: 0, on: false, go: false };
async function checkUpdate(ask) {
  if (UPD.on) return;
  UPD.on = true; UPD.at = Date.now();
  try { UPD.v = await call('updLook'); } catch (e) { if (ask) toast('확인하지 못했습니다. 인터넷 연결을 살펴 주세요.', { err: 1 }); return; } finally { UPD.on = false; }
  if (!ask) offerUpdate(); else if (UPD.v) updateSheet(); else toast('지금 쓰는 버전이 가장 새 버전입니다.');
}
/* 곡을 열어 두었거나 다른 창이 떠 있으면 기다렸다가, 처음 화면으로 돌아왔을 때 알린다 */
function offerUpdate() {
  const v = UPD.v, l = prefGet('updLater', null);
  if (!v || app.song || app.rec || app.playing || app.busy || sheetOff || dlgOff || $('home').hidden) return;
  // 설치를 허용하는 동안 폰이 앱을 다시 켜는 일이 있어, 그때는 하던 데서 이어 간다
  if (prefGet('updGo', 0) === v.code && Nat.updAllowed()) { updateSheet(); updGo(); return; }
  if (l && l.code === v.code && Date.now() < l.until) return;
  updateSheet();
}
function updateSheet() {
  const v = UPD.v, box = h('div.upd');
  UPD.box = box;
  sheet('새 버전이 나왔습니다', box, () => { if (UPD.box !== box) return; UPD.box = null; UPD.go = false; Nat.updCancel(); prefSet('updGo', 0); prefSet('updLater', { code: v.code, until: Date.now() + 864e5 }); });
  box.replaceChildren(h('b', null, '버전 ' + v.name), v.notes.length ? h('ul', null, v.notes.map((x) => h('li', null, x))) : '',
    h('p.note', null, sizeText(v.size) + '를 받습니다. 녹음한 곡은 그대로 남습니다.'),
    h('div.two', null, h('button.btn', { onclick: closeSheet }, '나중에'), h('button.btn.pri', { onclick: updGo }, '업데이트')));
}
async function updGo() {
  const v = UPD.v, box = UPD.box; if (!box || UPD.go) return;
  prefSet('updGo', v.code);
  if (!Nat.updAllowed()) {
    UPD.wait = true;
    box.replaceChildren(h('b', null, '처음 한 번만 설치를 허용해 주세요'), h('p', null, '다음 화면에서 이 앱의 설치 허용을 켜고 돌아오면 이어서 받습니다.'),
      h('button.btn.pri', { onclick: () => call('updAskAllow').catch(() => toast('설정 화면을 열지 못했습니다.', { err: 1 })) }, '허용하러 가기'));
    return;
  }
  UPD.wait = false; UPD.go = true;
  const bar = h('i'), n = h('b', null, '받는 중 0%');
  window.onUpd = (p) => { bar.style.width = p + '%'; n.textContent = p < 100 ? '받는 중 ' + p + '%' : '파일을 확인하는 중'; };
  box.replaceChildren(n, h('div.prog', null, bar), h('button.btn', { onclick: closeSheet }, '취소'));
  try {
    await call('updFetch', JSON.stringify(v)); if (UPD.box !== box) return;
    box.replaceChildren(h('b', null, '받았습니다'), h('p', null, '폰이 물으면 설치를 눌러 주세요. 끝나면 앱을 다시 열면 됩니다.'), h('button.btn.pri', { onclick: updInstall }, '설치'));
    await updInstall();
  } catch (e) {
    if (UPD.box !== box) return;
    box.replaceChildren(h('b', null, '받지 못했습니다'), h('p', null, e.message === 'net' ? '인터넷 연결을 살펴보고 다시 눌러 주세요.' : e.message + '.'), h('button.btn.pri', { onclick: updGo }, '다시 받기'));
  } finally { UPD.go = false; }
}
async function updInstall() { prefSet('updGo', 0); try { await call('updInstall'); } catch (e) { toast('설치 화면을 열지 못했습니다.', { err: 1 }); } }
/* 앱으로 돌아올 때마다: 허용을 켜고 왔으면 이어서 받고, 오래 켜 둔 앱이면 새 버전을 다시 본다 */
function onShow() {
  if (!app.set) return;
  if (UPD.box && UPD.wait) { if (Nat.updAllowed()) updGo(); } else if (UPD.at && !UPD.box && Date.now() - UPD.at > 216e5) checkUpdate();
}
