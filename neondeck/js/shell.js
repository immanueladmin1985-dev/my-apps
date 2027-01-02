/* 전체화면, 홈 화면 설치, 화면 켜 두기, 확인 창 */
(()=>{'use strict';
const mm=q=>{try{return matchMedia(q).matches}catch(e){return false}};
function isPC(){try{return !matchMedia('(pointer: coarse)').matches&&!/Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent)&&!(navigator.maxTouchPoints>1&&/Macintosh/.test(navigator.userAgent))}catch(e){return false}}
const isApp=()=>mm('(display-mode: standalone)')||mm('(display-mode: fullscreen)')||navigator.standalone===true;
const fsEl=()=>document.fullscreenElement||document.webkitFullscreenElement;
// 브라우저 전체화면도 display-mode: fullscreen 으로 보이므로 처음 값을 따로 둡니다.
const first=isApp();
const app=()=>fsEl()?first:isApp();
const tell=()=>window.dispatchEvent(new Event('nd-shell'));
let dip=null,self=0;
const ls={get(k){try{return localStorage.getItem(k)}catch(e){return null}},set(k,v){try{localStorage.setItem(k,v)}catch(e){}}};

const FS=window.FS={userExit:false,auto:()=>1,on:()=>!!fsEl(),
 supported(){const d=document.documentElement;return !isPC()&&!!(d.requestFullscreen||d.webkitRequestFullscreen)&&(document.fullscreenEnabled||document.webkitFullscreenEnabled||false)},
 button:()=>!isPC()&&!app(),
 async enter(){const d=document.documentElement;try{await(d.requestFullscreen?d.requestFullscreen({navigationUI:'hide'}):d.webkitRequestFullscreen());return true}catch(e){return false}},
 async exit(){self=1;FS.userExit=true;try{await(document.exitFullscreen?document.exitFullscreen():document.webkitExitFullscreen())}catch(e){}self=0},
 async toggle(){if(fsEl())return FS.exit();if(!FS.supported()||!await FS.enter())how();else FS.userExit=false}};
const chg=()=>{if(!fsEl()&&!self)FS.userExit=true;tell()};
document.addEventListener('fullscreenchange',chg);document.addEventListener('webkitfullscreenchange',chg);
document.addEventListener('pointerup',e=>{if(e.target.closest&&e.target.closest('[data-a="fs"],[data-a="install"],#ndbox'))return;if(FS.auto()&&!FS.userExit&&!fsEl()&&!app()&&FS.supported())FS.enter()},{passive:true});

function box(t,p,btns){close();const d=document.createElement('div');d.id='ndbox';d.className='ov';d.style.zIndex=90;
 d.innerHTML=`<div class="md"><h2>${t}</h2><div class="ndhow">${p}</div><div class="mbt"></div></div>`;
 btns.forEach(([n,c,f])=>{const b=document.createElement('button');b.className='btn '+c;b.textContent=n;b.onclick=()=>{close();f&&f()};d.querySelector('.mbt').appendChild(b)});
 document.body.appendChild(d)}
function close(){const d=document.getElementById('ndbox');if(d)d.remove()}
window.ndAsk=(t,p,y,f)=>box(t,`<p>${p}</p>`,[['취소','',null],[y,'dis',f]]);
function how(){const u=navigator.userAgent;let s;
 if(/iPhone|iPad|iPod/.test(u)||(/Macintosh/.test(u)&&navigator.maxTouchPoints>1))s='사파리에서 공유 버튼을 누르고 <b>홈 화면에 추가</b>를 고르세요.';
 else if(/SamsungBrowser/.test(u))s='오른쪽 아래 ≡ 메뉴에서 <b>현재 페이지 추가</b>, <b>홈 화면</b>을 차례로 고르세요.';
 else if(/Android/.test(u))s='크롬 오른쪽 위 ⋮ 메뉴에서 <b>홈 화면에 추가</b>를 고르세요.';
 else s='크롬이나 엣지 주소창 오른쪽의 <b>설치 아이콘</b>을 누르세요.';
 box('홈 화면에 설치',`<p>${s}</p><p>설치하면 주소창 없이 열리고, 인터넷이 없어도 할 수 있어요.</p>`,[['닫기','go',null]])}
window.NDInstall={app,
 async go(){if(!dip)return how();const d=dip;dip=null;try{d.prompt();await d.userChoice}catch(e){how()}tell()},
 later(){ls.set('nd-later','1')},
 banner(){if(app()||ls.get('nd-later'))return'';
  return`<div class="ndban"><b>홈 화면에 설치</b><div><button class="btn go" data-a="install">설치하기</button>${isPC()?'':'<button class="btn" data-a="fs">전체화면</button>'}<button class="btn" data-a="later">다음에</button></div></div>`}};
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();dip=e;tell()});
window.addEventListener('appinstalled',()=>{dip=null;tell()});

let wl=null;
const wake=async()=>{try{if(navigator.wakeLock&&!document.hidden&&(!wl||wl.released))wl=await navigator.wakeLock.request('screen')}catch(e){}};
document.addEventListener('pointerup',wake,{passive:true});document.addEventListener('visibilitychange',wake);
['manifest','icon','apple-touch-icon'].forEach(r=>document.querySelectorAll(`body link[rel="${r}"]`).forEach(x=>document.head.appendChild(x)));
document.querySelectorAll('body meta[name]').forEach(x=>document.head.appendChild(x));
})();
