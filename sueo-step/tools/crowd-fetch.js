/* 모인 손 견본을 서버에서 받아 파일로 저장 (자동 작업 .github/workflows/sueo-crowd.yml 에서 씀, 앱에서는 쓰지 않음)
   쓰는 법: SUEO_FIREBASE_SA=<서비스 계정 키 JSON> node tools/crowd-fetch.js <저장할 파일>
   받은 파일은 저장소에 올리지 않습니다. */
'use strict';
const fs = require('fs'), crypto = require('crypto');
const DB = 'https://sueo-step-default-rtdb.asia-southeast1.firebasedatabase.app';
(async () => {
  const sa = JSON.parse(process.env.SUEO_FIREBASE_SA), now = Math.floor(Date.now() / 1000);
  if (sa.project_id !== 'sueo-step') throw new Error('sueo-step 프로젝트의 키가 아니에요: ' + sa.project_id);
  const b64 = o => Buffer.from(JSON.stringify(o)).toString('base64url');
  const body = b64({ alg: 'RS256', typ: 'JWT' }) + '.' + b64({
    iss: sa.client_email, aud: 'https://oauth2.googleapis.com/token', iat: now, exp: now + 600,
    scope: 'https://www.googleapis.com/auth/firebase.database https://www.googleapis.com/auth/userinfo.email'
  });
  const jwt = body + '.' + crypto.sign('RSA-SHA256', Buffer.from(body), sa.private_key).toString('base64url');
  const t = await fetch('https://oauth2.googleapis.com/token', { method: 'POST', body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion: jwt }) });
  if (!t.ok) throw new Error('로그인 실패 HTTP ' + t.status);
  const r = await fetch(DB + '/c.json', { headers: { Authorization: 'Bearer ' + (await t.json()).access_token } });
  if (!r.ok) throw new Error('견본 받기 실패 HTTP ' + r.status);
  const c = (await r.json()) || {};
  fs.writeFileSync(process.argv[2], JSON.stringify({ c }));
  console.log(`낱말·글자 ${Object.keys(c).length}개의 견본을 받았어요`);
})().catch(e => { console.error(e.message); process.exit(1); });
