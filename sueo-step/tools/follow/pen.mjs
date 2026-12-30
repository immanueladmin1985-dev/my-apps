/* node pen.mjs <동작.json> 처음 끝 [간격] : 오른 손가락 피부가 왼손을 얼마나 뚫는지 잽니다(cm쯤, V=1 이면 장면마다). 손을 맞대는 자세를 적은 뒤 돌립니다. 0.5cm 안이면 얹힌 것입니다. 멀리 떨어진 손끝은 헛값이 나올 수 있어 그림으로도 봅니다. */
import fs from 'node:fs';import * as THREE from '../../vendor/three/three.module.min.js';
const T=new URL('../',import.meta.url).href;const D=await import(T+'avatar-draw.mjs');const{unpack}=await import(T+'avatar-node.mjs');const p=await D.person(process.env.ID||'mina');
const [,,f,a=20,b=68,st=2]=process.argv,m=unpack(fs.readFileSync(f,'utf8'));
const M=p.mesh.map(x=>x.o).find(o=>/Body_00_SKIN/.test(o.name)),g=M.geometry,ix=g.index,B=M.skeleton.bones.map(b=>b.name),sk=g.attributes.skinIndex,sw=g.attributes.skinWeight,n=g.attributes.position.count,own=new Array(n);
for(let i=0;i<n;i++){let w=0,k=0;for(let c=0;c<4;c++){const x=sw.getComponent(i,c);if(x>w){w=x;k=sk.getComponent(i,c);}}own[i]=B[k];}
const LT=[];for(let t=0;t<ix.count;t+=3){const v=[0,1,2].map(e=>ix.getX(t+e));if(v.some(q=>/^L_(Hand|Finger|Forearm)/.test(own[q])))LT.push(v);}
const used=new Set();for(let t=0;t<ix.count;t++)used.add(ix.getX(t));const RV=[...used].filter(i=>/^R_(Finger|Hand)/.test(own[i]));
const v3=()=>new THREE.Vector3(),tri=new THREE.Triangle(),q=v3(),nn=v3(),c=v3(),P=Array.from({length:n},v3);let W=0,wi=0;const all=[];
for(let i=+a;i<=+b;i+=+st){D.pose(p,m,i);p.root.updateMatrixWorld(true);M.skeleton.update();for(const k of new Set([...LT.flat(),...RV])){M.getVertexPosition(k,P[k]);P[k].applyMatrix4(M.matrixWorld);}
 const TT=LT.map(t=>{const x=P[t[0]],y=P[t[1]],z=P[t[2]];return[x.x/3+y.x/3+z.x/3,x.y/3+y.y/3+z.y/3,x.z/3+y.z/3+z.z/3];});
 const s=P[RV[0]]&&1;let mx=0,cn=0,who={},near=9;for(const r of RV){const h=P[r];let bd=9,bt=-1;for(let t=0;t<LT.length;t++){const e=TT[t],d2=(e[0]-h.x)**2+(e[1]-h.y)**2+(e[2]-h.z)**2;if(d2>.012)continue;tri.set(P[LT[t][0]],P[LT[t][1]],P[LT[t][2]]);tri.closestPointToPoint(h,q);const d=q.distanceTo(h);if(d<bd){bd=d;bt=t;c.copy(q);tri.getNormal(nn);}}
  if(bt<0)continue;const sd=nn.dot(h.clone().sub(c));if(sd<0){cn++;if(bd>mx)mx=bd;const o=own[r];who[o]=Math.max(who[o]||0,bd);}else near=Math.min(near,bd);}
 all.push([i,mx,cn,near]);if(process.env.V)console.log(i,(mx*100/p.meta.scale).toFixed(1)+'cm',cn+'개','틈'+(near*100/p.meta.scale).toFixed(1),Object.entries(who).sort((x,y)=>y[1]-x[1]).slice(0,3).map(x=>x[0].slice(2)+' '+(x[1]*100/p.meta.scale).toFixed(1)).join(','));}
const w=all.reduce((x,y)=>y[1]>x[1]?y:x);console.log(f.split('/').slice(-2).join('/'),'가장 깊이',(w[1]*100/p.meta.scale).toFixed(2)+'cm @'+w[0],'크기',p.meta.scale);process.exit()
