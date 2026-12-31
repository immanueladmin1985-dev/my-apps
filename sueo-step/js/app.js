'use strict';
/* 화면 바꾸기, 첫 화면(배우기·복습·놀이·카메라·낱말장), 카메라 연습, 설정 */
let curScreen = 'home';
function show(name) {
  ['home', 'lesson', 'cam', 'rec', 'play', 'studio', 'inbox', 'rank'].forEach(n => { $('#' + n).hidden = n !== name; });
  if (name === 'rec') renderRecord();
  if (name !== 'home' && curScreen === 'home') { try { history.pushState({ s: name }, ''); } catch (e) {} }
  if (name === 'home' && curScreen !== 'home' && history.state && history.state.s) { curScreen = 'home'; try { history.back(); } catch (e) {} }
  curScreen = name;
  if (name === 'home') renderHome();
  window.scrollTo(0, 0);
}
window.addEventListener('popstate', () => {
  if (curScreen === 'lesson') { Lesson.cleanup(); $('#lesson').hidden = true; $('#home').hidden = false; curScreen = 'home'; renderHome(); }
  else if (curScreen === 'cam') { CamPage.close(true); }
  else if (curScreen === 'play') { Play.cleanup(); $('#play').hidden = true; $('#home').hidden = false; curScreen = 'home'; renderHome(); }
  else if (curScreen === 'studio') { Master.cleanup(); $('#studio').hidden = true; $('#home').hidden = false; curScreen = 'home'; renderHome(); }
  else if (curScreen === 'inbox') { $('#inbox').hidden = true; $('#home').hidden = false; curScreen = 'home'; renderHome(); }
  else if (curScreen === 'rec') { $('#rec').hidden = true; $('#home').hidden = false; curScreen = 'home'; renderHome(); }
  else if (curScreen === 'rank') { Rk.gen++; Rk.view = ''; Rk.edit = null; $('#rank').hidden = true; $('#home').hidden = false; curScreen = 'home'; renderHome(); }
  Sheet.close();
});

/* ---------- 첫 화면 ---------- */
let tab = 'learn';
const TABS = [['learn', '배우기'], ['review', '복습'], ['play', '놀이'], ['camera', '카메라'], ['words', '낱말장']];
function renderHome() {
  $('#hStreak').innerHTML = `${ic('flame')}<span class="num">${streak()}</span>`;
  $('#hStreak').classList.toggle('on', P.days.includes(dayStr()));
  $('#nav').innerHTML = TABS.map(([id, label]) => `<button class="nav-b${tab === id ? ' on' : ''}" data-t="${id}"><i class="nav-ic t-${id}" aria-hidden="true"></i><span class="one">${label}</span>${id === 'review' && dueItems().length ? `<i class="nav-dot num">${Math.min(99, dueItems().length)}</i>` : ''}</button>`).join('');
  const m = $('#main');
  m.innerHTML = ''; m.onclick = null;
  ({ learn: renderLearn, review: renderReview, play: renderPlay, camera: renderCamera, words: renderWords })[tab](m);
  paintInstall();
}
function weekDots() {
  const set = new Set(P.days), names = ['일', '월', '화', '수', '목', '금', '토'];
  let h = '';
  for (let k = 6; k >= 0; k--) {
    const d = addDays(dayStr(), -k), p = d.split('-').map(Number), wd = new Date(p[0], p[1] - 1, p[2]).getDay();
    h += `<span class="wk${set.has(d) ? ' on' : ''}${k === 0 ? ' today' : ''}"><i>${set.has(d) ? ic('check') : ''}</i><small>${names[wd]}</small></span>`;
  }
  return h;
}
function unitPreview(u) {
  if (u.spell) return u.spell.slice(0, 4).join(' · ');
  if (u.sentences) return u.sentences.map(i => SENTENCES[i].ko).slice(0, 2).join(' ');
  if (u.dialog !== undefined && DIALOGS[u.dialog]) return DIALOGS[u.dialog].lines.slice(0, 2).map(l => l.ko).join(' · ');
  if (u.guide && GUIDES[u.guide]) return GUIDES[u.guide].items.slice(1, 4).map(x => x.h).join(' · ');
  return (u.words || []).join(' · ');
}
/* 오늘의 수어: 날마다 낱말 하나를 골라 그날은 바꾸지 않습니다. 아직 배우지 않은 낱말을 먼저 고릅니다. */
function todayWord() {
  const d = dayStr(), t = P.todayWord;
  if (t && t.d === d && BY_ID[t.id]) return BY_ID[t.id];
  const words = ITEMS.filter(it => it.g === 'word'), fresh = words.filter(it => !learned(it));
  const src = fresh.length ? fresh : words;
  let h = 0;
  for (const ch of d) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  const it = src[h % src.length];
  P.todayWord = { d, id: it.id }; saveP();
  return it;
}
function renderLearn(m) {
  const nx = nextUnit(), st = streak(), done = P.days.includes(dayStr());
  const nc = nx && COURSES.find(c => c.units.includes(nx));
  const nIc = nx && (themeImg(nx.theme, 'hero-ic') || `<span class="hero-ic hero-gl">${esc(nx.spell ? nx.spell[0].slice(0, 1) : (nx.words || [nx.name.slice(0, 1)])[0])}</span>`);
  m.innerHTML = `${nx ? `<div class="card hero">
      <div class="hero-h">${nIc}<div class="grow"><span class="hero-k one">이어서 배우기 · ${esc(nc ? nc.name : '')} ${nc ? nc.units.indexOf(nx) + 1 : ''}단원</span><b class="hero-t one">${esc(nx.name)}</b><span class="dim one">${esc(unitPreview(nx))}</span></div></div>
      <button class="btn pri wide lg" id="goNext">${ic('play')}<span class="one">시작하기</span></button>
    </div>` : '<div class="card hero"><b class="hero-t one">모든 단원을 마쳤어요</b><p class="dim">복습으로 익혀 두세요.</p></div>'}
    <div class="today card">
      <div class="today-h"><div class="grow"><b class="one">오늘 목표 ${Math.min(todayCount(), goal())}/${goal()} 레슨</b>
      <span class="dim one">${todayCount() >= goal() ? `오늘 목표를 채웠어요 · 연속 ${st}일째` : done ? `연속 ${st}일째 공부하고 있어요` : st ? `연속 ${st}일째예요. 오늘도 이어 가요` : '레슨을 마치면 하나씩 채워져요'}</span></div>
      <button class="btn sm" id="goRec">${ic('calendar-check')}<span class="one">내 기록</span></button></div>
      <div class="goal-bar" aria-hidden="true"><i style="width:${Math.min(100, Math.round((todayCount() / goal()) * 100))}%"></i></div>
      <div class="week">${weekDots()}</div>
    </div>
    ${Rk.card()}
    <button class="card act" id="goToday">${actPic('m-today', 'sparkles')}<span class="act-t"><span class="dim one">오늘의 수어</span><b class="one">${esc(todayWord().w)}</b></span><span class="tw-go one">영상 보기</span>${ic('chevron-right')}</button>
    <div class="seg" id="cSeg">${COURSES.map(c => `<button class="${(S.course || 'letter') === c.id ? 'on' : ''}" data-c="${c.id}">${c.name}</button>`).join('')}</div>
    <div id="units"></div>`;
  const draw = () => {
    const c = COURSES.find(x => x.id === (S.course || 'letter')) || COURSES[0];
    let h = `<p class="dim c-desc">${esc(c.desc)} · ${c.units.filter(unitDone).length}/${c.units.length}단원 마침</p>`;
    let theme = '';
    c.units.forEach((u, k) => {
      if (u.theme && u.theme !== theme) {
        theme = u.theme;
        const tu = c.units.filter(x => x.theme === theme), td = tu.filter(unitDone).length;
        h += `<h3 class="sec-h th">${themeImg(theme)}<span class="one">${esc(theme)}</span><small class="num${td === tu.length ? ' all' : ''}">${td === tu.length ? ic('check') : ''}${td}/${tu.length}</small></h3>`;
      }
      const d = unitDone(u);
      h += `<button class="unit${d ? ' done' : ''}${nx === u ? ' next' : ''}" data-u="${u.id}">
        <span class="unit-n num">${d ? ic('check') : k + 1}</span>
        <span class="unit-t"><b class="one">${esc(u.name)}</b><span class="one dim">${esc(unitPreview(u))}</span></span>${ic('chevron-right')}</button>`;
    });
    $('#units').innerHTML = h;
  };
  draw();
  $('#cSeg').onclick = e => { const b = e.target.closest('button'); if (!b) return; S.course = b.dataset.c; saveS(); $$('#cSeg button').forEach(x => x.classList.toggle('on', x === b)); draw(); };
  $('#units').onclick = e => { const b = e.target.closest('.unit'); if (b) Lesson.start(ALL_UNITS.find(u => u.id === b.dataset.u)); };
  if (nx) $('#goNext').onclick = () => Lesson.start(nx);
  $('#goRec').onclick = () => show('rec');
  $('#goToday').onclick = () => wordSheet(todayWord());
  Rk.bind(); Rk.probe(); Rk.peek();
}
/* 놀이 탭: 수어 가게, 방 탈출, 수어 막기, 닮은 수어 찾기, 수어 추리, 여행 이야기, 빨리 읽기 놀이를 한곳에 모읍니다. */
function renderPlay(m) {
  const R = playRec();
  const row = (g, pic, t, d, rec) => `<button class="card act pg-go" data-g="${g}">${pic}<span class="act-t"><b class="one">${t}</b><span class="dim one">${d}</span><span class="pg-go-r one">${rec}</span></span>${ic('chevron-right')}</button>`;
  m.innerHTML = row('sh', playPic('g-shop', 'pg-go-ic', 'store'), '수어 가게', '손님이 수어로 말한 대로 만들어요', `${shRank(shRec().sum)} · ${shRec().coins}원`)
    + row('es', playPic('g-escape', 'pg-go-ic', 'lock'), '방 탈출', '수어 단서로 자물쇠를 열고 나가요', `탈출 ${esRec().n}번 · 별 ${esRec().stars}개`)
    + row('bk', playPic('g-block', 'pg-go-ic', 'cloud'), '수어 막기', '낱말 구름을 수어로 막아요', `막은 구름 ${bkRec().hit}개 · 별 ${bkRec().stars}개`)
    + row('nr', playPic('g-twins', 'pg-go-ic', 'arrow-left-right'), '닮은 수어 찾기', '헷갈리는 수어를 구별해요', `구별한 짝 ${nrFound()}/${nrList().length} · 별 ${nrRec().stars}개`)
    + row('mx', playPic('g-mystery', 'pg-go-ic', 'search'), '수어 추리', '증언을 읽고 사건을 풀어요', `${mxRank(R.mx.stars)} · 별 ${R.mx.stars}개`)
    + row('tr', playPic('g-travel', 'pg-go-ic', 'map-pin'), '여행 이야기', '묻고 답하며 하루 여행해요', `다녀온 여행 ${R.tr.n}번`)
    + row('fast', playPic('g-fast', 'pg-go-ic', 'sparkles'), '빨리 읽기 놀이', '점점 빨라지는 손을 읽어요', `지문자 ${fastBest('spell')}점 · 지숫자 ${fastBest('num')}점`);
  m.onclick = e => { const b = e.target.closest('.pg-go'); if (!b) return; if (b.dataset.g === 'fast') gameSheet(); else Play.open(b.dataset.g); };
}
/* 카메라로 복습할 낱말: 오늘 복습할 낱말 가운데 채점 견본이 있는 것부터, 모자라면 배운 낱말에서 채워 10개까지 */
function camRevList() {
  const can = it => it.g === 'word' && Grader.can(it);
  const due = dueItems().filter(can);
  if (due.length >= 10) return due.slice(0, 10);
  const rest = shuffle(ITEMS.filter(it => learned(it) && can(it) && !due.includes(it)));
  return due.concat(rest).slice(0, 10);
}
function renderReview(m) {
  const due = dueItems(), stars = starList(), all = ITEMS.filter(learned), miss = all.filter(it => P.items[it.id].bad > 0).sort((a, b) => P.items[b.id].bad - P.items[a.id].bad);
  m.innerHTML = `<div class="card rv">
      <div class="rv-n"><b class="num">${due.length}</b><span class="one">오늘 복습할 낱말</span></div>
      <p class="dim">틀린 낱말은 다음 날, 맞힌 낱말은 점점 긴 간격을 두고 다시 나와요.</p>
      ${due.length ? `<button class="btn pri wide lg" id="rvGo">${ic('refresh-cw')}<span>복습 시작하기</span></button>` : `<p class="rv-none">오늘 복습할 낱말이 없어요.</p>`}
      ${all.length >= 4 ? `<button class="btn wide" id="rvMix">${ic('shuffle')}<span>배운 낱말 섞어 풀기</span></button>` : ''}
    </div>
    ${camRevList().length ? `<button class="card act" id="rvCam">${actPic('m-camera', 'camera')}<span class="act-t"><b class="one">카메라로 복습</b><span class="dim">한국어 낱말만 보고 수어로 해 보면 채점해요</span></span>${ic('chevron-right')}</button>` : ''}
    <button class="card act" id="rvTheme">${actPic('m-theme', 'library')}<span class="act-t"><b class="one">주제 골라 풀기</b><span class="dim">가족, 음식처럼 한 주제만 골라서 풀어요</span></span>${ic('chevron-right')}</button>
    ${stars.length ? `<button class="card act" id="rvStar">${actPic('m-star', 'star')}<span class="act-t"><b class="one">별표 낱말 풀기</b><span class="dim">별표 해 둔 낱말 <span class="num">${stars.length}</span>개를 섞어서 풀어요</span></span>${ic('chevron-right')}</button>` : ''}
    ${due.length ? `<h3 class="sec-h one">복습할 낱말</h3><div class="chips">${due.slice(0, 40).map(it => `<button class="chip" data-id="${esc(it.id)}">${esc(it.w)}</button>`).join('')}</div>` : ''}
    ${miss.length ? `<h3 class="sec-h one">자주 틀린 낱말</h3><div class="chips">${miss.slice(0, 20).map(it => `<button class="chip" data-id="${esc(it.id)}">${esc(it.w)}<small class="num">${P.items[it.id].bad}</small></button>`).join('')}</div>` : ''}
    ${!all.length ? '<p class="empty dim">아직 배운 낱말이 없어요. 배우기에서 첫 레슨을 해 보세요.</p>' : ''}`;
  if (due.length) $('#rvGo').onclick = () => Lesson.startReview(due.slice(0, 12), '오늘의 복습');
  if ($('#rvMix')) $('#rvMix').onclick = () => Lesson.startReview(shuffle(all).slice(0, 10), '섞어 풀기');
  m.onclick = e => { const c = e.target.closest('.chip[data-id]'); if (c) wordSheet(BY_ID[c.dataset.id]); };
  if ($('#rvCam')) $('#rvCam').onclick = () => { const l = camRevList(); if (l.length) Lesson.open({ id: '', name: '카메라로 복습' }, l.map(it => ({ k: 'sign', it }))); };
  $('#rvTheme').onclick = () => themePracticeSheet();
  if ($('#rvStar')) $('#rvStar').onclick = () => Lesson.startReview(shuffle(stars).slice(0, 12), '별표 낱말');
}
function renderCamera(m) {
  const letters = ITEMS.filter(it => it.g === 'letter'), withS = letters.filter(it => Samples.mine(it.w) > 0).length;
  m.innerHTML = `<button class="card act" id="cGuess">${actPic('m-guess', 'sparkles')}<span class="act-t"><b class="one">수어 알아맞히기</b><span class="dim">카메라 앞에서 수어를 하면 무슨 낱말인지 알려 줘요</span></span>${ic('chevron-right')}</button>
    <button class="card act" id="cWrite">${actPic('m-write', 'list-checks')}<span class="act-t"><b class="one">지문자로 쓰기</b><span class="dim">낱말을 지문자로 한 글자씩 해 보며 써요</span></span>${ic('chevron-right')}</button>
    <button class="card act" id="cQuiz">${actPic('m-quiz', 'scan-eye')}<span class="act-t"><b class="one">지문자 맞히기</b><span class="dim">카메라 앞에서 지문자를 하면 맞는지 알려 줘요</span></span>${ic('chevron-right')}</button>
    <button class="card act" id="cRec">${actPic('m-rec', 'hand')}<span class="act-t"><b class="one">견본 찍기</b><span class="dim">내 손을 찍어 두면 더 잘 알아봐요 · 찍은 글자 <span class="num">${withS}/${letters.length}</span></span></span>${ic('chevron-right')}</button>
    <button class="card act" id="cMir">${actPic('m-mirror', 'eye')}<span class="act-t"><b class="one">거울 연습</b><span class="dim">영상 옆에 내 모습을 띄워 놓고 따라 해요</span></span>${ic('chevron-right')}</button>
    <div class="card note">${ic('info')}<p>카메라 화면은 이 기기 안에서만 쓰고 어디로도 보내지 않아요. 견본도 이 기기에만 저장돼요.</p></div>
    <div class="row2"><button class="btn" id="cExp">${ic('download')}<span class="one">견본 내보내기</span></button><label class="btn" id="cImpL">${ic('upload')}<span class="one">견본 가져오기</span><input type="file" id="cImp" accept=".json,application/json" hidden></label></div>`;
  $('#cQuiz').onclick = () => { if (!Samples.all().length) { toast('먼저 견본을 찍어 주세요. 글자마다 몇 번씩 찍으면 돼요.'); letterSheet(); return; } CamPage.open('quiz'); };
  $('#cRec').onclick = () => letterSheet();
  $('#cGuess').onclick = () => CamPage.open('guess');
  $('#cWrite').onclick = () => Lesson.startWrite();
  $('#cMir').onclick = () => mirrorPicker();
  $('#cExp').onclick = () => { if (!Object.keys(Samples.data).length) { toast('내보낼 견본이 없어요'); return; } Samples.exportFile(); };
  $('#cImp').onchange = e => {
    const f = e.target.files[0]; e.target.value = ''; if (!f) return;
    f.text().then(t => { const n = Samples.importText(t); if (n === -2) toast('예전 방식으로 만든 견본 파일이라 가져올 수 없어요. 다시 찍어 주세요.', 'err'); else if (n < 0) toast('견본 파일이 아니에요', 'err'); else { toast(`견본 ${n}개를 가져왔어요`); renderHome(); } });
  };
}
function renderWords(m) {
  m.innerHTML = `<button class="card act" id="wSpell">${actPic('m-spell', 'list-checks')}<span class="act-t"><b class="one">지문자로 풀어 보기</b><span class="dim">이름이나 낱말을 넣으면 지문자 영상으로 보여 줘요</span></span>${ic('chevron-right')}</button>
    <button class="card act" id="wNms">${actPic('m-face', 'eye')}<span class="act-t"><b class="one">표정과 몸짓 알아 두기</b><span class="dim">질문, 부정, 정도를 얼굴과 고개로 나타내는 법</span></span>${ic('chevron-right')}</button>
    <input class="input" id="wQ" type="search" placeholder="낱말 찾기" autocomplete="off">
    <div class="seg" id="wSeg"><button class="on" data-g="">전체</button><button data-g="letter">지문자</button><button data-g="number">지숫자</button><button data-g="word">낱말</button><button data-g="star">별표</button></div>
    <div id="wList"></div>`;
  let g = '';
  const draw = () => {
    const q = $('#wQ').value.trim();
    const pool = ITEMS.filter(it => !g || (g === 'star' ? isStar(it) : it.g === g));
    const hit = q ? wordSearch(pool, q) : null, list = hit ? hit.map(h => h.it) : pool, via = {};
    if (hit) hit.forEach(h => { if (h.via) via[h.it.id] = h.via; });
    const sub = it => (via[it.id] ? `<span class="one dim">${esc(via[it.id])}</span>` : it.g === 'number' ? `<span class="one dim">${esc(it.t.filter(x => x !== it.w).slice(0, 3).join(', '))}</span>` : '');
    const row = it => `<button class="wrow" data-id="${esc(it.id)}"><b class="one">${esc(it.w)}</b>${sub(it)}${isStar(it) ? `<span class="wr-star">${ic('star')}</span>` : ''}${learned(it) ? `<span class="badge">${ic('check')}</span>` : ''}</button>`;
    if (g === 'word' && !q) { $('#wList').innerHTML = wordGroups(list, row); return; }
    if (q && !list.length) {
      const spell = spellOutJamo(q).list.length > 0;
      $('#wList').innerHTML = `<div class="empty"><p class="dim">'${esc(q)}' 낱말은 아직 없어요.</p>${spell ? `<button class="btn" id="wSpellQ">${ic('list-checks')}<span class="one">지문자로 보기</span></button>` : ''}</div>`;
      if (spell) $('#wSpellQ').onclick = () => spellOutSheet(q);
      return;
    }
    $('#wList').innerHTML = list.length ? '<div class="wlist">' + list.map(row).join('') + '</div>' : '<p class="empty dim">아직 낱말이 없어요.</p>';
  };
  draw();
  $('#wQ').oninput = draw;
  $('#wSeg').onclick = e => { const b = e.target.closest('button'); if (!b) return; g = b.dataset.g; $$('#wSeg button').forEach(x => x.classList.toggle('on', x === b)); draw(); };
  $('#wList').onclick = e => { const r = e.target.closest('.wrow'); if (r) wordSheet(BY_ID[r.dataset.id]); };
  $('#wSpell').onclick = () => spellOutSheet();
  $('#wNms').onclick = () => nmsSheet();
}

/* 별표 낱말: 다시 보고 싶은 낱말을 표시해 둡니다 */
function starList() { return (Array.isArray(P.stars) ? P.stars : []).map(id => BY_ID[id]).filter(Boolean); }
function isStar(it) { return Array.isArray(P.stars) && P.stars.includes(it.id); }
function toggleStar(it) {
  if (!Array.isArray(P.stars)) P.stars = [];
  const k = P.stars.indexOf(it.id);
  if (k >= 0) P.stars.splice(k, 1); else P.stars.push(it.id);
  saveP();
  return k < 0;
}
/* 낱말장 낱말 칸: 배우기의 주제 차례대로 묶어 보여 줍니다 */
function wordGroups(list, row) {
  const ids = new Set(list.map(it => it.id)), used = new Set(), groups = [];
  const c = COURSES.find(x => x.id === 'word');
  (c ? c.units : []).forEach(u => {
    if (!u.theme || !u.words) return;
    let gr = groups.find(x => x.theme === u.theme);
    if (!gr) { gr = { theme: u.theme, items: [] }; groups.push(gr); }
    u.words.forEach(w => { const it = BY_W[w]; if (it && ids.has(it.id) && !used.has(it.id)) { used.add(it.id); gr.items.push(it); } });
  });
  const rest = list.filter(it => !used.has(it.id));
  if (rest.length) groups.push({ theme: '그 밖의 낱말', items: rest });
  return groups.filter(gr => gr.items.length).map(gr => `<h3 class="sec-h th">${themeImg(gr.theme)}<span class="one">${esc(gr.theme)}</span><small class="num">${gr.items.length}</small></h3><div class="wlist">${gr.items.map(row).join('')}</div>`).join('');
}
/* 지문자로 풀어 보기: 사전 영상이 없는 겹글자는 나눠서 보여 줍니다 */
const JAMO_SPLIT = { 'ㄲ': 'ㄱㄱ', 'ㄸ': 'ㄷㄷ', 'ㅃ': 'ㅂㅂ', 'ㅆ': 'ㅅㅅ', 'ㅉ': 'ㅈㅈ', 'ㅘ': 'ㅗㅏ', 'ㅙ': 'ㅗㅐ', 'ㅝ': 'ㅜㅓ', 'ㅞ': 'ㅜㅔ', 'ㄳ': 'ㄱㅅ', 'ㄵ': 'ㄴㅈ', 'ㄶ': 'ㄴㅎ', 'ㄺ': 'ㄹㄱ', 'ㄻ': 'ㄹㅁ', 'ㄼ': 'ㄹㅂ', 'ㄽ': 'ㄹㅅ', 'ㄾ': 'ㄹㅌ', 'ㄿ': 'ㄹㅍ', 'ㅀ': 'ㄹㅎ', 'ㅄ': 'ㅂㅅ' };
function spellOutJamo(text) {
  const out = []; let split = false;
  toJamo(text).forEach(j => {
    const it = BY_W[j];
    if (it && it.g === 'letter') { out.push(j); return; }
    const sp = JAMO_SPLIT[j];
    if (sp) { split = true; for (const x of sp) out.push(x); }
  });
  return { list: out, split };
}
function spellOutSheet(pre) {
  let pl = null;
  Sheet.open('지문자로 풀어 보기', `<div class="so-in"><input class="input" id="soQ" type="text" maxlength="12" placeholder="예: 김수어" autocomplete="off"><button class="btn pri" id="soGo">${ic('play')}<span class="one">보기</span></button></div>
    <div class="pv so-pv" hidden></div>
    <div class="so-jamo" id="soJ"></div>
    <p class="dim so-note" id="soN">한글로 넣으면 한 글자씩 지문자 영상으로 이어서 보여 줘요.</p>`, box => {
    const go = () => {
      const q = $('#soQ', box).value.trim(), r = spellOutJamo(q);
      if (!r.list.length) { toast('한글로 넣어 주세요'); return; }
      const pv = $('.so-pv', box); pv.hidden = false;
      if (!pl) pl = makePlayer(pv);
      pl.play(r.list.map(j => BY_W[j]), { seq: true });
      $('#soJ', box).innerHTML = r.list.map(j => `<span class="chip">${esc(j)}</span>`).join('');
      $('#soN', box).textContent = r.split ? 'ㄲ, ㅘ처럼 사전 영상이 따로 없는 글자는 두 글자로 나눠서 보여 줘요.' : '다시 보기를 누르면 처음부터 다시 나와요.';
    };
    $('#soGo', box).onclick = go;
    $('#soQ', box).addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); go(); } });
    if (pre) { $('#soQ', box).value = String(pre).slice(0, 12); go(); }
    else setTimeout(() => { try { $('#soQ', box).focus(); } catch (e) {} }, 50);
  }, { onClose: () => { if (pl) pl.destroy(); } });
}
/* 낱말 하나 보기 */
function wordSheet(it) {
  let pl = null;
  Sheet.open(it.w, `<div class="pv"></div>
    <p class="dim">${it.g === 'letter' ? '지문자' : it.g === 'number' ? '지숫자' : '낱말'}${it.t.some(x => x !== it.w) ? ' · 같은 수어로 쓰는 말: ' + esc(it.t.filter(x => x !== it.w).join(', ')) : ''}</p>
    ${shapeDescHTML(it)}
    <div class="row2"><button class="btn ws-star${isStar(it) ? ' on' : ''}" id="wsStar" aria-pressed="${isStar(it)}">${ic('star')}<span class="one">${isStar(it) ? '별표 빼기' : '별표 하기'}</span></button><button class="btn" id="wsMir">${ic('eye')}<span class="one">거울 연습하기</span></button></div>
    ${Master.on && Avatar.has(it) ? `<button class="btn wide" id="wsFix">${ic('hand')}<span class="one">아바타 고치기</span></button>` : ''}`, box => {
    if ($('#wsFix', box)) $('#wsFix', box).onclick = () => Master.edit(it);
    pl = makePlayer($('.pv', box), { avatar: true }); pl.play([it]);
    $('#wsStar', box).onclick = e => {
      const on = toggleStar(it), b = e.currentTarget;
      b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); $('span', b).textContent = on ? '별표 빼기' : '별표 하기';
      toast(on ? '별표 낱말에 넣었어요' : '별표를 뺐어요');
      if (curScreen === 'home') renderHome();
    };
    $('#wsMir', box).onclick = () => { Sheet.close(); CamPage.open('mirror', it); };
  }, { onClose: () => { if (pl) pl.destroy(); } });
}

/* 지문자 견본 고르기 */
function letterSheet() {
  const letters = ITEMS.filter(it => it.g === 'letter');
  Sheet.open('견본 찍기', `<p class="dim">글자를 고르면 사전 영상과 내 카메라가 함께 나와요. 손 모양을 만든 채 <b>찍기</b>를 누르면 견본이 저장돼요. 글자마다 두세 번 찍어 두면 좋아요.</p>
    <p class="dim">수어사전 영상에서 뽑은 기본 견본이 이미 들어 있어서, 찍지 않아도 지문자 맞히기를 할 수 있어요. 숫자는 내가 찍은 견본 수예요.</p>
    ${hadOldSamples() ? '<p class="dim">왼손·오른손을 맞추는 방식이 바뀌어서, 12월 19일 전에 찍은 견본은 쓰지 않아요. 필요하면 다시 찍어 주세요.</p>' : ''}
    <div class="lgrid">${letters.map(it => { const n = Samples.mine(it.w); return `<button class="lg-b${n ? ' has' : ''}" data-w="${esc(it.w)}"><b>${esc(it.w)}</b><small class="num">${n ? n + '개' : '없음'}</small></button>`; }).join('')}</div>`, box => {
    $('.lgrid', box).onclick = e => { const b = e.target.closest('.lg-b'); if (!b) return; Sheet.close(); CamPage.open('record', BY_W[b.dataset.w]); };
  });
}
function mirrorPicker() {
  const list = ITEMS.filter(learned);
  const src = list.length ? list : ITEMS.filter(it => it.g === 'word').slice(0, 30);
  Sheet.open('거울 연습할 낱말', `<p class="dim">${list.length ? '배운 낱말 가운데서 골라요.' : '아직 배운 낱말이 없어서 첫 낱말들을 보여 드려요.'}</p>
    <div class="chips">${src.map(it => `<button class="chip" data-id="${esc(it.id)}">${esc(it.w)}</button>`).join('')}</div>`, box => {
    $('.chips', box).onclick = e => { const c = e.target.closest('.chip'); if (!c) return; Sheet.close(); CamPage.open('mirror', BY_ID[c.dataset.id]); };
  });
}

/* ---------- 카메라 연습 화면: 지문자 맞히기, 견본 찍기, 거울 연습 ---------- */
/* 사전 영상에서 손 모양이 거의 같아 서로 맞게 쳐 주는 짝 */
const TWINS = { 'ㅅ': 'ㅠ', 'ㅠ': 'ㅅ' };
const HOLD = 8;
const CamPage = {
  mode: '', it: null, raf: 0, player: null, run: false, hit: 0, score: 0, capture: null, lastRes: null, group: 'letter',
  open(mode, it) {
    CamPage.mode = mode; CamPage.it = it || null; CamPage.wait = false; CamPage.hit = 0; CamPage.score = 0; CamPage.capture = null;
    CamPage.words = []; CamPage.top = null; CamPage.pickK = 0;
    CamPage.title();
    show('cam'); Wake.on();
    if (mode === 'quiz') CamPage.nextTarget();
    CamPage.paint();
    CamPage.startCam();
  },
  close(fromPop) {
    CamPage.run = false; cancelAnimationFrame(CamPage.raf); Grader.stop(); Guesser.stop(); Framer.stop(); HandIn.stop();
    if (CamPage.player) { CamPage.player.destroy(); CamPage.player = null; }
    Cam.stop(); Wake.off();
    if (fromPop) { $('#cam').hidden = true; $('#home').hidden = false; curScreen = 'home'; renderHome(); } else show('home');
  },
  title() {
    const m = CamPage.mode;
    $('#cHand').hidden = m !== 'mirror';
    $('#cTitle').textContent = m === 'quiz' ? (CamPage.group === 'number' ? '지숫자 맞히기' : '지문자 맞히기') : m === 'record' ? '견본 찍기' : m === 'guess' ? '수어 알아맞히기' : '거울 연습';
  },
  /* 거울 연습 낱말 앞뒤로 옮기기: 배운 낱말 차례에서, 배운 낱말이 아니면 같은 갈래 낱말 차례에서 */
  mirStep(d) {
    const it = CamPage.it; if (!it) return null;
    const learnedList = ITEMS.filter(learned);
    const list = learnedList.includes(it) ? learnedList : ITEMS.filter(x => x.g === it.g);
    const k = list.indexOf(it);
    return k < 0 ? null : list[k + d] || null;
  },
  nextTarget() {
    const have = ITEMS.filter(x => x.g === CamPage.group && Samples.count(x.w) > 0);
    const prev = CamPage.it;
    const pool = have.length > 1 ? have.filter(x => x !== prev) : have;
    CamPage.it = pick(pool); CamPage.hit = 0;
  },
  paint() {
    const it = CamPage.it, mode = CamPage.mode;
    if (CamPage.player) { CamPage.player.destroy(); CamPage.player = null; }
    $('#cRef').classList.remove('pl');
    if (it) { CamPage.player = makePlayer($('#cRef'), { avatar: true }); CamPage.player.play([it]); }
    else $('#cRef').innerHTML = '<p class="gs-about">내가 한 수어가 어떤 낱말인지 찾아 주는 곳이에요. 문제는 나오지 않아요. 찾은 낱말의 사전 영상이 여기 나와서 내 수어와 견주어 볼 수 있어요.</p>';
    const ov = $('.cam-ov', $('#cam')); if (ov) ov.remove();
    const p = $('#cPanel');
    if (mode === 'quiz') {
      const nums = ITEMS.some(x => x.g === 'number' && Samples.count(x.w) > 0);
      p.innerHTML = `${nums ? `<div class="seg" id="cGrp"><button data-g="letter"${CamPage.group === 'letter' ? ' class="on"' : ''}>지문자</button><button data-g="number"${CamPage.group === 'number' ? ' class="on"' : ''}>지숫자</button></div>` : ''}
        <div class="cp-target"><span class="dim one">${CamPage.group === 'number' ? '이 지숫자를 해 보세요' : '이 지문자를 해 보세요'}</span><b class="cp-big">${esc(it.w)}</b></div>
        <div class="cp-res" id="cRes"><span class="dim">손을 화면 가운데에 보여 주세요</span></div>
        <div class="cp-acts"><button class="btn grow" id="cShot">맞게 했는데 안 돼요</button><button class="btn" id="cSkip">다른 글자</button></div>
        <span class="dim num" id="cScore">맞힌 글자 ${CamPage.score}개</span>`;
      $('#cShot').onclick = () => CamPage.shoot();
      $('#cSkip').onclick = () => { CamPage.nextTarget(); CamPage.paint(); };
      if (nums) $('#cGrp').onclick = e => { const b = e.target.closest('button'); if (!b || b.dataset.g === CamPage.group) return; CamPage.group = b.dataset.g; CamPage.score = 0; CamPage.title(); CamPage.nextTarget(); CamPage.paint(); };
    } else if (mode === 'record') {
      const letters = ITEMS.filter(x => x.g === 'letter'), k = letters.indexOf(it);
      p.innerHTML = `<div class="cp-target"><span class="dim one">견본으로 찍을 글자</span><b class="cp-big">${esc(it.w)}</b><span class="dim num" id="cCount">저장한 견본 ${Samples.mine(it.w)}개</span></div>
        <div class="cp-res" id="cRes"><span class="dim">사전 영상처럼 손 모양을 만든 뒤 찍기를 누르세요</span></div>
        <div class="cp-acts"><button class="ibtn" id="cPrev" aria-label="앞 글자"${k <= 0 ? ' disabled' : ''}>${ic('chevron-left')}</button>
          <button class="btn pri grow" id="cShot">${ic('camera')}<span>찍기</span></button>
          <button class="ibtn" id="cNext" aria-label="다음 글자"${k >= letters.length - 1 ? ' disabled' : ''}>${ic('chevron-right')}</button>
          <button class="ibtn" id="cDel" aria-label="이 글자 견본 지우기"${Samples.mine(it.w) ? '' : ' disabled'}>${ic('trash-2')}</button></div>`;
      $('#cPrev').onclick = () => { CamPage.it = letters[k - 1]; CamPage.paint(); };
      $('#cNext').onclick = () => { CamPage.it = letters[k + 1]; CamPage.paint(); };
      $('#cShot').onclick = () => CamPage.shoot();
      $('#cDel').onclick = async () => {
        const v = await ask(`<h2 class="one">${esc(it.w)} 견본을 지울까요?</h2><p class="dim">이 기기에 저장한 견본 ${Samples.mine(it.w)}개가 지워져요.</p>`, [{ label: '취소', val: 0 }, { label: '지우기', val: 1, cls: 'pri' }]);
        if (v) { Samples.clear(it.w); toast('견본을 지웠어요'); CamPage.paint(); }
      };
    } else if (mode === 'guess') {
      p.innerHTML = `<div class="cp-res col" id="cRes"><b class="cp-mid one" id="gSay">손을 들고 수어를 하세요</b><span class="dim" id="gHint">한 낱말을 하고 손을 내리면 알아맞혀요</span></div>
        <div class="gs-top" id="gTop"></div>
        <div class="gs-sent"><span class="gs-k one">알아맞힌 낱말</span><div class="gs-words" id="gWords"></div></div>
        <div class="cp-acts"><button class="btn grow" id="gBack">${ic('rotate-ccw')}<span class="one">한 낱말 지우기</span></button><button class="btn grow" id="gClear">${ic('x')}<span class="one">모두 지우기</span></button></div>`;
      $('#gTop').onclick = e => {
        const b = e.target.closest('.gs-c'); if (!b || !CamPage.top) return;
        CamPage.pickK = +b.dataset.k;
        const id = CamPage.top[CamPage.pickK].id;
        if (CamPage.words.length) CamPage.words[CamPage.words.length - 1] = id;
        CamPage.guessPaint(true);
      };
      $('#gBack').onclick = () => { CamPage.words.pop(); CamPage.top = null; CamPage.guessPaint(); };
      $('#gClear').onclick = () => { CamPage.words = []; CamPage.top = null; CamPage.guessPaint(); };
      CamPage.guessPaint();
    } else {
      const can = Grader.can(it);
      p.innerHTML = `<div class="cp-target"><span class="dim one">따라 할 낱말</span><b class="cp-big">${esc(it.w)}</b></div>
        <div class="cp-res" id="cRes"><span class="dim">영상과 내 모습을 번갈아 보며 손 모양, 위치, 움직임을 맞춰 보세요.${can ? ' 다 익혔으면 채점을 받아 보세요.' : ''}</span></div>
        <div class="cp-acts"><button class="ibtn" id="cMPrev" aria-label="이전 낱말"${CamPage.mirStep(-1) ? '' : ' disabled'}>${ic('chevron-left')}</button>
          ${can ? `<button class="btn pri grow" id="cGrade">${ic('circle-check')}<span>채점 받기</span></button>` : '<span class="grow"></span>'}
          <button class="ibtn" id="cMNext" aria-label="다음 낱말"${CamPage.mirStep(1) ? '' : ' disabled'}>${ic('chevron-right')}</button></div>`;
      $('#cMPrev').onclick = () => { const x = CamPage.mirStep(-1); if (x) { CamPage.it = x; CamPage.paint(); } };
      $('#cMNext').onclick = () => { const x = CamPage.mirStep(1); if (x) { CamPage.it = x; CamPage.paint(); } };
      if (can) {
        const ov = document.createElement('div'); ov.className = 'cam-ov'; ov.hidden = true; ov.innerHTML = '<div class="cp-res col"></div>';
        $('#cam .cp-cam').appendChild(ov);
        ov.onclick = () => { if (!$('#cGrade').disabled) ov.hidden = true; };
        $('#cGrade').onclick = () => { ov.hidden = false; Grader.run({ video: $('#cVid'), it, box: $('.cp-res', ov), btn: $('#cGrade'), canvas: $('#cCv') }); };
      }
    }
    fitLater($('#cam .cp-main'));
  },
  /* 알아맞히기: 비슷한 낱말 3개와 쌓인 낱말을 그림 */
  guessPaint(play) {
    const top = CamPage.top, tb = $('#gTop'), wb = $('#gWords'); if (!tb) return;
    if (!(CamPage.pickK >= 0)) CamPage.pickK = 0;
    tb.innerHTML = top ? top.map((x, k) => `<button class="opt gs-c${k === CamPage.pickK ? ' sel' : ''}" data-k="${k}"><span class="one">${esc(BY_ID[x.id].w)}</span></button>`).join('')
      : '<span class="dim gs-none">가장 비슷한 낱말 3개가 여기 나와요</span>';
    wb.innerHTML = CamPage.words.length ? CamPage.words.map(id => `<span class="gs-w">${esc(BY_ID[id].w)}</span>`).join('') : '<span class="dim">아직 없어요</span>';
    $('#gBack').disabled = !CamPage.words.length; $('#gClear').disabled = !CamPage.words.length;
    if (play && top) {
      const it = BY_ID[top[CamPage.pickK].id];
      if (CamPage.player) CamPage.player.destroy();
      $('#cRef').innerHTML = `<p class="gs-lab one">찾은 낱말 <b>${esc(it.w)}</b> · 사전 영상과 견주어 보세요</p><div class="gs-pl"></div>`;
      CamPage.player = makePlayer($('.gs-pl', $('#cRef')), { avatar: true }); CamPage.player.play([it]);
      fitLater($('#cam .cp-main'));
    }
  },
  async startCam() {
    const v = $('#cVid'), msg = $('#cMsg');
    msg.hidden = false; msg.innerHTML = '<span>카메라를 켜는 중이에요</span>';
    try { await Cam.start(v); }
    catch (e) { msg.innerHTML = `<span>${esc(Cam.why(e))}</span><button class="btn sm" id="cRetry">다시 해 보기</button>`; $('#cRetry').onclick = () => CamPage.startCam(); return; }
    if (CamPage.mode === 'mirror' || CamPage.mode === 'guess') {
      msg.hidden = true;
      Framer.hint = '';
      camAspect(v, $('#cam .cp-cam'), $('#cam .cp-main'));
      Framer.start(v, $('#cam .cp-cam'));
      firstCameraGuide();
      if (CamPage.mode === 'guess') CamPage.guessStart();
      if (CamPage.mode === 'mirror' && S.handIn && !HandIn.on) HandIn.start();
      HandIn.paint();
      return;
    }
    msg.innerHTML = '<span>손 인식을 준비하고 있어요. 처음에는 조금 걸려요.</span>';
    try { await Hands.load(); }
    catch (e) { msg.innerHTML = '<span>손 인식을 불러오지 못했어요. 인터넷 연결을 확인해 주세요.</span><button class="btn sm" id="cRetry">다시 해 보기</button>'; $('#cRetry').onclick = () => CamPage.startCam(); return; }
    if (curScreen !== 'cam') return;
    msg.hidden = true;
    CamPage.run = true; CamPage.loop();
  },
  guessStart() {
    const say = (a, b) => { const s = $('#gSay'), h = $('#gHint'); if (s) s.textContent = a; if (h) h.textContent = b; };
    say('준비하고 있어요', '처음에는 조금 걸려요');
    Guesser.start({
      video: $('#cVid'), canvas: $('#cCv'),
      onLive: x => { Framer.hint = x.hands ? `좋아요. 손 ${x.hands}개가 보여요` : '좋아요. 손을 들고 수어를 하세요'; },
      onState: s => {
        if (s === 'rec') say('보고 있어요', '낱말 하나를 끝까지 하고 손을 내려 주세요');
        else if (s === 'short') say('너무 짧았어요', '낱말 하나를 끝까지 하고 손을 내려 주세요');
        else say('손을 들고 수어를 하세요', '한 낱말을 하고 손을 내리면 알아맞혀요');
      },
      onResult: r => {
        CamPage.top = r.top; CamPage.pickK = 0; CamPage.words.push(r.top[0].id);
        say(BY_ID[r.top[0].id].w, '다르면 아래에서 맞는 낱말을 눌러 주세요. 손을 다시 들면 다음 낱말을 봐요.');
        buzz(true);
        CamPage.guessPaint(true);
      }
    }).catch(() => say('불러오지 못했어요', '인터넷 연결을 확인해 주세요'));
  },
  loop() {
    if (!CamPage.run) return;
    const v = $('#cVid');
    let res = null;
    try { res = Hands.detect(v, performance.now()); } catch (e) { res = null; }
    Hands.draw($('#cCv'), v, res);
    CamPage.lastRes = res;
    if (CamPage.mode === 'quiz') CamPage.judge(res);
    if (CamPage.capture) CamPage.grab(res);
    CamPage.raf = requestAnimationFrame(CamPage.loop);
  },
  judge(res) {
    const box = $('#cRes'); if (!box || CamPage.wait) return;
    if (!res) { CamPage.hit = 0; box.className = 'cp-res'; box.innerHTML = '<span class="dim">손이 보이지 않아요. 손 전체가 화면에 들어오게 해 주세요.</span>'; return; }
    const t = CamPage.it.w;
    const r = classify(res.f, ITEMS.filter(x => x.g === CamPage.group).map(x => x.w));
    if (!r) return;
    const twin = TWINS[t] === r.j;
    const good = r.loose && (r.j === t || twin);
    CamPage.hit = good ? CamPage.hit + 1 : 0;
    box.className = 'cp-res' + (good ? ' ok' : '');
    if (good || r.ok) box.innerHTML = `<span>보이는 손 모양</span><b class="cp-mid">${esc(r.j)}</b>`;
    else if (res.edge) box.innerHTML = '<span class="dim">손목이 화면 끝에 걸렸어요. 손목까지 화면에 들어오게 해 주세요.</span>';
    else if (r.dist <= 1) box.innerHTML = `<span class="dim">가장 비슷한 글자</span><b class="cp-mid">${esc(r.j)}</b>`;
    else box.innerHTML = '<span class="dim">어떤 글자인지 아직 모르겠어요. 손목까지 화면에 들어오게 해 주세요.</span>';
    if (CamPage.hit >= HOLD) {
      CamPage.score++; CamPage.wait = true;
      Crowd.send(CamPage.it.id, res.f, 1);
      box.className = 'cp-res ok'; box.innerHTML = `${ic('circle-check')}<b class="cp-mid">맞았어요</b>${TWINS[t] ? `<span class="dim">${esc(t)}, ${esc(TWINS[t])} 두 글자는 손 모양이 비슷해서 둘 다 맞게 쳐요</span>` : ''}`;
      setTimeout(() => { CamPage.wait = false; if (curScreen !== 'cam' || CamPage.mode !== 'quiz') return; CamPage.nextTarget(); CamPage.paint(); }, 1100);
    }
  },
  shoot() {
    if (!CamPage.run) { toast('손 인식이 준비되면 찍을 수 있어요'); return; }
    const btn = $('#cShot'); btn.disabled = true;
    /* 맞히기에서는 찍는 동안 채점을 멈춥니다. 그사이 다른 글자로 넘어가면 찍기를 그만둡니다. */
    const it = CamPage.it, quiz = CamPage.mode === 'quiz';
    if (quiz) CamPage.wait = true;
    let n = 3;
    const res = $('#cRes');
    const tick = () => {
      if (curScreen !== 'cam') return;
      if (CamPage.it !== it) { if (quiz) CamPage.wait = false; return; }
      if (n > 0) { res.className = 'cp-res'; res.innerHTML = `<b class="cp-mid num">${n}</b><span class="dim">손 모양을 그대로 두세요</span>`; n--; setTimeout(tick, 700); return; }
      res.innerHTML = '<b class="cp-mid">찍는 중</b>';
      CamPage.capture = { w: CamPage.it.w, list: [], until: performance.now() + 2000, last: 0 };
    };
    tick();
  },
  grab(r) {
    const c = CamPage.capture, now = performance.now(), quiz = CamPage.mode === 'quiz';
    if (!CamPage.it || CamPage.it.w !== c.w) { CamPage.capture = null; CamPage.wait = false; return; }
    if (r && now - c.last > 90 && c.list.length < 20) { c.list.push(r.f); c.last = now; }
    if (now < c.until && c.list.length < 20) return;
    CamPage.capture = null;
    if (quiz) CamPage.wait = false;
    const btn = $('#cShot'); if (btn) btn.disabled = false;
    if (c.list.length < 5) { $('#cRes').innerHTML = '<span>손이 잘 보이지 않았어요. 손 전체가 화면에 들어오게 하고 다시 찍어 주세요.</span>'; return; }
    if (Samples.add(c.w, c.list)) {
      toast(quiz ? `${c.w} 내 손 모양을 기억했어요. 이제 더 잘 알아봐요.` : `${c.w} 견본 ${c.list.length}개를 저장했어요`);
      Crowd.send(CamPage.it.id, c.list[c.list.length >> 1], 9);
      if (CamPage.mode === 'record' && CamPage.it.w === c.w) { $('#cCount').textContent = `저장한 견본 ${Samples.mine(c.w)}개`; $('#cDel').disabled = false; $('#cRes').innerHTML = '<span>저장했어요. 손 위치를 조금 바꿔 한 번 더 찍으면 더 잘 알아봐요.</span>'; }
    }
  }
};

/* ---------- 설정과 출처 ---------- */
function paintVidFlip() { document.body.classList.toggle('vid-flip', !!S.mirrorVid); }
function settingsSheet() {
  const sw = (k, t, d) => `<label class="row-set"><span class="grow"><b class="one">${t}</b>${d ? `<span class="dim">${d}</span>` : ''}</span><span class="switch"><input type="checkbox" data-k="${k}"${S[k] ? ' checked' : ''}><i></i></span></label>`;
  Sheet.open('설정', `${isPC() ? '' : sw('autoFS', '자동 전체화면', '화면을 누르면 전체화면으로 바꿔요')}
    ${sw('slow', '영상 천천히 보기', '영상을 처음부터 느리게 보여 줘요')}
    ${sw('mirrorVid', '영상 좌우 뒤집어 보기', '거울을 보듯 내 손과 같은 쪽으로 보여 줘요')}
    ${sw('mirror', '레슨에 거울 연습 넣기', '단원 끝에 카메라로 따라 해 봐요')}
    <div class="field"><span>하루 목표</span><div class="seg" id="sGoal">${[1, 2, 3, 5].map(n => `<button class="${goal() === n ? 'on' : ''}" data-n="${n}">${n}개</button>`).join('')}</div></div>
    <div class="field"><span>주로 쓰는 손</span><div class="seg" id="sHand"><button class="${S.hand === 'left' ? '' : 'on'}" data-h="right">오른손</button><button class="${S.hand === 'left' ? 'on' : ''}" data-h="left">왼손</button></div></div>
    ${sw('handIn', '손으로 조작하기', '폰에서 떨어져서 손으로 답을 고르고 넘기고 다시 해요')}
    <div class="field"><span>손 명령 방식</span><div class="seg" id="sCmd"><button class="${cmdMode() === 'sign' ? 'on' : ''}" data-m="sign">실제 수어</button><button class="${cmdMode() === 'sign' ? '' : 'on'}" data-m="shape">손 모양</button></div></div>
    <div class="row2"><button class="btn" id="sCmdHelp">${ic('circle-help')}<span class="one">손 명령 보기</span></button><button class="btn" id="sCmdTry">${ic('hand')}<span class="one">${cmdMode() === 'sign' ? '내 동작 저장' : '따라 해 보기'}</span></button></div>
    ${sw('camFlip', '카메라 좌우 바꾸기', '지문자가 계속 반대로 인식되면 켜 보세요')}
    <div class="field"><span>지문자 인식 기준</span><div class="seg" id="sSens">${['엄격하게', '보통', '너그럽게'].map((t, k) => `<button class="${(S.sens == null ? 1 : S.sens) === k ? 'on' : ''}" data-k="${k}">${t}</button>`).join('')}</div></div>
    ${Master.ok ? `${sw('master', '마스터 모드', '아바타의 수어를 직접 고치거나 영상으로 만들어요')}
    <button class="btn wide" id="sMaster"${S.master ? '' : ' hidden'}>${ic('hand')}<span class="one">고친 수어 · <span class="num">${Master.words.size}</span>개</span></button>
    <button class="btn wide" id="sInbox"${S.master ? '' : ' hidden'}>${ic('inbox')}<span class="one">신고함</span></button>` : ''}
    <button class="btn wide" id="sInst">${ic('download')}<span>홈 화면에 설치하기</span></button>
    <button class="btn wide" id="sCred">${ic('info')}<span>영상 출처와 저작권</span></button>
    ${Crowd.ready() ? `${sw('crowd', '내 손 견본 보태기', '맞은 동작과 못 알아본 동작의 손 위치 숫자만 보내 수어 인식을 도와요')}
    <button class="btn wide" id="sCrowdDel"${Crowd.sentWords().length ? '' : ' disabled'}>${ic('trash-2')}<span class="one">내가 보탠 견본 지우기 · <span class="num">${Crowd.sentWords().length}</span>개</span></button>` : ''}
    <button class="btn wide" id="sLogExp"${GradeLog.count() ? '' : ' disabled'}>${ic('download')}<span class="one">채점 기록 내보내기 · <span class="num">${GradeLog.count()}</span>번</span></button>
    <div class="row2"><button class="btn" id="sLogDel"${GradeLog.count() ? '' : ' disabled'}>${ic('trash-2')}<span class="one">채점 기록 지우기</span></button><button class="btn" id="sMyTpl"${MyTpl.count() ? '' : ' disabled'}>${ic('hand')}<span class="one">내 견본 지우기</span></button></div>
    <button class="btn wide danger" id="sReset">${ic('trash-2')}<span>공부 기록 지우기</span></button>`, box => {
    box.addEventListener('change', e => {
      const k = e.target.dataset.k; if (!k) return;
      /* 견본 보내기는 동의 창에서 동의해야 켜집니다. */
      if (k === 'crowd' && e.target.checked) { e.target.checked = false; Crowd.consent().then(v => { e.target.checked = v; }); return; }
      S[k] = e.target.checked; saveS(); paintInstall(); paintVidFlip();
      if (k === 'master') { $('#sMaster', box).hidden = $('#sInbox', box).hidden = !S.master; if (S.master) toast('낱말장에서 낱말을 열면 아바타 고치기 단추가 나와요'); }
    });
    $('#sHand', box).onclick = e => { const b = e.target.closest('button'); if (!b) return; S.hand = b.dataset.h; saveS(); $$('#sHand button', box).forEach(x => x.classList.toggle('on', x === b)); };
    $('#sGoal', box).onclick = e => { const b = e.target.closest('button'); if (!b) return; S.goal = +b.dataset.n; saveS(); $$('#sGoal button', box).forEach(x => x.classList.toggle('on', x === b)); renderHome(); };
    $('#sCmd', box).onclick = e => { const b = e.target.closest('button'); if (!b) return; setCmdMode(b.dataset.m); $('#sCmdTry .one', box).textContent = cmdMode() === 'sign' ? '내 동작 저장' : '따라 해 보기'; $$('#sCmd button', box).forEach(x => x.classList.toggle('on', x === b)); };
    $('#sCmdHelp', box).onclick = () => { Sheet.close(); cmdGuideSheet(); };
    $('#sCmdTry', box).onclick = () => { Sheet.close(); cmdPractice(); };
    $('#sSens', box).onclick = e => { const b = e.target.closest('button'); if (!b) return; S.sens = +b.dataset.k; saveS(); $$('#sSens button', box).forEach(x => x.classList.toggle('on', x === b)); };
    if ($('#sMaster', box)) $('#sMaster', box).onclick = () => Master.sheet();
    if ($('#sInbox', box)) $('#sInbox', box).onclick = () => { Sheet.close(); Inbox.open(); };
    $('#sInst', box).onclick = () => { Sheet.close(); installSheet(); };
    $('#sCred', box).onclick = creditsSheet;
    const cd = $('#sCrowdDel', box);
    if (cd) cd.onclick = async () => {
      const n0 = Crowd.sentWords().length;
      const v = await ask(`<h2 class="one">보탠 견본을 지울까요?</h2><p class="dim">이 기기에서 보낸 낱말 ${n0}개의 견본을 서버에서 지워요. 이미 앱에 반영된 대표 견본은 다음 정리 때 빠져요.</p>`, [{ label: '취소', val: 0 }, { label: '지우기', val: 1, cls: 'pri' }]);
      if (!v) return;
      cd.disabled = true;
      const n = await Crowd.removeAll();
      if (n < 0) { cd.disabled = false; toast('견본을 다 지우지 못했어요. 인터넷 연결을 확인하고 다시 눌러 주세요.', 'err'); }
      else toast(`보탠 견본 ${n}개 낱말을 지웠어요`);
      $('.num', cd).textContent = Crowd.sentWords().length;
    };
    $('#sLogExp', box).onclick = () => { if (GradeLog.exportFile()) toast('채점 기록 파일을 받았어요. 이 파일을 채팅으로 보내 주시면 채점 기준을 맞춰 드려요.'); else toast('채점 기록 파일을 만들지 못했어요', 'err'); };
    $('#sLogDel', box).onclick = async () => {
      const v = await ask(`<h2 class="one">채점 기록을 지울까요?</h2><p class="dim">이 기기에 쌓인 채점 기록 ${GradeLog.count()}번이 지워져요. 내 견본과 공부 기록은 그대로 남아요.</p>`, [{ label: '취소', val: 0 }, { label: '지우기', val: 1, cls: 'pri' }]);
      if (!v) return;
      GradeLog.clear(); $('#sLogExp', box).disabled = true; $('#sLogDel', box).disabled = true; $('#sLogExp .num', box).textContent = '0'; toast('채점 기록을 지웠어요');
    };
    $('#sMyTpl', box).onclick = async () => {
      const v = await ask(`<h2 class="one">낱말 내 견본을 지울까요?</h2><p class="dim">거울 연습에서 저장한 내 견본 ${MyTpl.count()}개 낱말이 지워지고, 사전 견본으로만 채점해요.</p>`, [{ label: '취소', val: 0 }, { label: '지우기', val: 1, cls: 'pri' }]);
      if (!v) return;
      MyTpl.clear(); $('#sMyTpl', box).disabled = true; toast('낱말 내 견본을 지웠어요');
    };
    $('#sReset', box).onclick = async () => {
      const v = await ask('<h2 class="one">공부 기록을 지울까요?</h2><p class="dim">배운 낱말, 복습 날짜, 연속 공부 기록이 모두 지워져요. 견본은 그대로 남아요.</p>', [{ label: '취소', val: 0 }, { label: '지우기', val: 1, cls: 'pri' }]);
      if (!v) return;
      P.items = {}; P.units = {}; P.days = []; P.log = {}; P.lessons = 0; P.fastBest = 0; P.fastBestNum = 0; P.stars = []; saveP(); Sheet.close(); toast('공부 기록을 지웠어요'); renderHome();
    };
  });
}
function creditsSheet() {
  Sheet.open('영상 출처와 저작권', `<div class="cred">
    <p><b>수어 영상</b><br>국립국어원 한국수어사전(sldict.korean.go.kr)의 영상을 그대로 보여 줍니다.</p>
    <p>한국수어사전의 영상은 <b>저작자표시-비영리-변경금지 2.0 대한민국(CC BY-NC-ND 2.0 KR)</b> 조건으로 쓸 수 있어요. 출처를 밝히고, 돈을 받지 않고, 영상을 바꾸지 않는 조건이에요. 이 앱은 비영리 교육용이고 영상을 고치지 않아요. 영상을 천천히 재생하는 것은 보는 사람의 재생 설정이에요.</p>
    <p>영상마다 저작권 조건이 따로 붙어 있어서, 국립국어원이 저작권을 가지지 않은 영상은 쓰지 않는 것이 원칙이에요. 낱말을 고를 때 일상생활 수어 영상만 골랐어요.</p>
    <p><b>수어 아바타</b><br>pixiv VRoid Project의 AvatarSample_A를 고쳐서 썼어요. 무료로 쓰고 고칠 수 있지만, 파일을 돈 받고 나누어 줄 수는 없어요. 놀이에 나오는 인물의 손은 HairSample_Male(CC0)에서 가져왔어요.</p>
    <p>동작은 한국수어사전의 글 설명을 읽고 새로 만들었어요. 사전 영상에서 뽑은 것은 없어요. 동작을 만드는 도구는 sign-dictionary(MIT License)와 three-vrm(MIT License), 3D 화면은 three.js(MIT License)를 바탕으로 해요.</p>
    <p><b>손 인식</b><br>MediaPipe 손 랜드마크 (Google, Apache License 2.0)</p>
    <p><b>아이콘</b><br>Lucide (ISC License), 추리 카드의 작은 표시는 Phosphor Icons와 Tabler Icons (MIT License)</p>
    <p><b>카메라와 기록</b><br>카메라 화면, 견본, 공부 기록은 이 기기 안에만 있고 어디로도 보내지 않아요. 랭킹에 참여할 때만 아래 것을 보내요.</p>
    <p><b>랭킹</b><br>참여하기를 누른 사람만 쓴 이름과 고른 그림, 요일별 걸음 수, 모임 코드, 넣은 사진을 서버에 올리고, 앱을 쓰는 다른 사람에게 보여요. 그만두면 바로 지워요.</p>
    <p><b>신고</b><br>신고를 보낼 때만 그때 찍은 화면과 적은 글을 보내요. 카메라 영상은 찍힌 화면에서 가려요.</p>
    </div>`);
}

/* ---------- 시작 ---------- */
$('#nav').onclick = e => { const b = e.target.closest('.nav-b'); if (!b) return; tab = b.dataset.t; renderHome(); window.scrollTo(0, 0); };
$('#hSet').onclick = settingsSheet;
$('#hFS').onclick = FS.toggle; $('#bFs').onclick = FS.toggle; $('#bInst').onclick = installSheet;
$('#bLater').onclick = () => { S.installDismissed = true; saveS(); paintInstall(); };
$('#lClose').onclick = () => Lesson.close(true);
$('#lBtn').onclick = () => Lesson.press();
$('#lSkip').onclick = () => { Lesson.i++; Lesson.step(); };
/* 채점 뒤 넘어가기를 기다리는 동안 화면 어디를 눌러도 바로 다음 문제로 갑니다(그만하기 단추는 빼고). */
$('#lesson').addEventListener('click', e => {
  if (!Lesson.auto || e.target.closest('#lClose')) return;
  e.stopPropagation(); e.preventDefault(); Lesson.next();
}, true);
$('#cBack').onclick = () => CamPage.close();
$('#cHelp').onclick = cameraGuideSheet;
$('#rBack').onclick = () => show('home');
$('#iBack').onclick = () => show('home');
$('#iRe').onclick = () => Inbox.load();
$('#kBack').onclick = () => Rk.back();
$('#kSet').onclick = () => Rk.menu();
$('#pBack').onclick = () => Play.close(true);
$('#lHand').onclick = () => HandIn.toggle();
$('#cHand').onclick = () => HandIn.toggle();
/* 화면 크기가 바뀌면 다시 맞춤 */
window.addEventListener('resize', () => { if (curScreen === 'lesson') fitLater($('#lBody')); else if (curScreen === 'cam') fitLater($('#cam .cp-main')); });
/* 수형 설명 더 보기 */
document.addEventListener('click', e => { const b = e.target.closest('.sd-more'); if (!b) return; const t = SHAPE_DESC[b.dataset.id]; if (t) Sheet.open('수형 설명', shapeDescHTML(BY_ID[b.dataset.id], true)); });
document.addEventListener('keydown', e => {
  if (e.key !== 'Enter' || curScreen !== 'lesson' || $('#layer').children.length) return;
  if (e.target.closest && e.target.closest('button,input')) return;
  if (Lesson.auto) { e.preventDefault(); Lesson.next(); return; }
  const b = $('#lBtn'); if (!b.hidden && !b.disabled) { e.preventDefault(); Lesson.press(); }
});
paintVidFlip();
show('home');
/* 견본 보내기 동의: 아직 답하지 않았거나 예전 문구에만 동의했으면 앱을 열 때 한 번 묻습니다. */
if (typeof Crowd !== 'undefined' && Crowd.needAsk()) setTimeout(() => { if (!$('#layer .dlg')) Crowd.consent(); }, 700);
