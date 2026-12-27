/* 동작 만들기 일꾼(work.js)에게 일을 맡기는 창구. 인물마다 일꾼이 하나씩 있습니다. */
let crew = {}, no = 0;
function hire(id) {
  if (crew[id]) return crew[id];
  const w = new Worker(new URL('./work.js', import.meta.url), { type: 'module', name: 'sueo-' + id }), wait = new Map();
  const fail = m => { for (const [, no] of wait.values()) no(new Error(m)); wait.clear(); w.terminate(); if (crew[id] && crew[id].w === w) delete crew[id]; };
  w.onmessage = e => { const p = wait.get(e.data.no); if (!p) return; wait.delete(e.data.no); if (e.data.err) p[1](new Error(e.data.err)); else p[0](e.data.v); };
  w.onerror = e => { e.preventDefault(); fail(e.message || 'worker'); };
  return (crew[id] = { w, wait, fail });
}
export function ask(id, job, arg) { return new Promise((ok, bad) => { const c = hire(id), n = ++no; c.wait.set(n, [ok, bad]); c.w.postMessage({ no: n, job, arg: { ...arg, id } }); }); }
/* 두 인물의 동작을 모두 만들어 저장할 꼴로 돌려줍니다. */
export async function build(w, keys, have) {
  const rec = { w, keys, at: Date.now() };
  for (const id of ['mina', 'jun']) rec[id] = (have && have.id === id && have.motion) || (await ask(id, 'make', { word: w, keys })).motion;
  return rec;
}
export function close() { for (const id of Object.keys(crew)) crew[id].fail('closed'); crew = {}; }
