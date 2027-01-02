// preview.html?demo=1 이 쓰는 가짜 채널, 묶음, 장 목록
(()=>{
 const slide=(a,b,bg)=>{const c=document.createElement('canvas');c.width=640;c.height=360;const g=c.getContext('2d');g.fillStyle=bg||'#123';g.fillRect(0,0,640,360);g.fillStyle='#fff';g.textAlign='center';g.font='700 40px sans-serif';g.fillText(a,320,170);g.fillText(b||'',320,230);return c.toDataURL('image/jpeg',.85)};
 const ch=[['강대상','마이크',1,-5],['설교 헤드셋','마이크',1,-3],['무선 1','마이크',0,-8],['무선 2','마이크',0,-8],['찬양팀 1','마이크',1,-6],['찬양팀 2','마이크',1,-6],['기타','악기',0,-12],['베이스','악기',0,-10],['드럼','악기',1,-9],['신디','악기',1,-7.5],['미가엘','악기',1,-4],['PC','PC',1,70]].map(([n,cat,on,v])=>({n,k:'채널',cat,on:!!on,v,pc:n==='PC'}));
 const G=[['설교 마이크',[0,1]],['찬양팀',[4,5]],['기타·베이스',[6,7]],['신디',[9]],['미가엘',[10]],['무선 마이크',[2,3]]].map(([n,c],i)=>({id:'g'+i,n,chs:c.map(x=>ch[x].n)})); ch[3].on=false;
 const D=()=>{const F=window.FAKE,app=firebase.apps[0].database(),B='wsr/FAKEROOMFAKEROOMFAKEROOM/';
  const r=app.ref; window.__x32={ok:true,list:ch,grps:G};
  setTimeout(()=>{app.ref(B+'thumb').set({d:slide('경배와 찬양','','#20364a'),nd:slide('대표기도','','#20364a')});
   app.ref(B+'pages').set({j:JSON.stringify([...Array(24)].map((_,i)=>[i<12?'나 같은 죄인 살리신 '+(i+1):'대표기도',i<12?'경배와 찬양':'대표기도',i<12?'여기에 그 장에 들어간 글이 나옵니다':'']))})},700)};
 window.FAKE.selah=true; window.__demo={ch,G}; window.FAKE.demo=D; D();
})();
