/* 컴퓨터가 한 동작씩 둡니다(sim.js 와 play.js 가 같이 씀) */
function botStep(){
 if(S.pack){const P=S.pack,n=P.opts.length;for(let i=0;i<n;i++){S.psel=i;if(P.t==='guest'){if(jroom())return pickPack()}else if(P.t==='card'||canUse(P.opts[i])[0])return pickPack();else{S.sel=new Set(P.hand.slice(0,1).map(c=>c.id));if(canUse(P.opts[i])[0])return pickPack()}}return closePack()}
 if(S.ph==='road')return choose(isBoss()?null:S.ways[S.bi][S.nid%3]);
 if(S.ph==='event'){const c=EVT[S.evt].c;return answer(!c[0][3]||c[0][3]()?0:1)}
 if(S.ph==='clear')return toShop();
 if(S.ph==='shop'){const sh=S.shop;
  for(let i=0;i<S.cn.length;i++)if(CD(S.cn[i].id).k==='s')return useSlot(i);
  /* 값비싼 단골을 우선 들이고, 자리가 없으면 싼 단골을 내보냅니다 */
  const g=sh.cards.map((c,i)=>[c,i]).filter(([c])=>c&&c.k==='j'&&price(c)<=S.money).sort((a,b)=>JD[b[0].id].c-JD[a[0].id].c)[0];
  if(g){if(jroom())return buyCard(g[1]);const w=S.jk.map((j,i)=>[j,i]).sort((a,b)=>JD[a[0].id].c-JD[b[0].id].c)[0];if(JD[g[0].id].c>JD[w[0].id].c){sellJ(w[1]);return buyCard(g[1])}}
  const s=sh.cards.findIndex(c=>c&&c.k==='s'&&price(c)<=S.money-8);if(s>=0)return buyCard(s,1);
  const p=sh.packs.findIndex(c=>c&&ppack(c)<=S.money-8);if(p>=0)return buyPack(p);
  if(sh.v&&S.money>=pvo()+8)return buyV();return leaveShop()}
 if(S.ph==='play'&&!S.lock){const h=S.hand,n=Math.min(h.length,9);let best=null,bv=-1;
  for(let m=1;m<1<<n;m++){const cs=[];for(let i=0;i<n;i++)if(m>>i&1)cs.push(h[i]);if(cs.length>5)continue;const v=calc(cs,false).gain;if(v>bv){bv=v;best=cs}}
  if(S.disc>0&&bv*S.hands<tgt()-S.score){const keep=new Set(best.filter(c=>ev(best).sc.includes(c)));const d=h.filter(c=>!keep.has(c)).sort((a,b)=>a.v-b.v).slice(0,5);if(d.length){S.sel=new Set(d.map(c=>c.id));return discard()}}
  S.sel=new Set(best.map(c=>c.id));return play()}
}
