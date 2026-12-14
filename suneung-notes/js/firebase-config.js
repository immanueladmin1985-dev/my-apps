'use strict';
/* 학생 답안 받기에 쓰는 Firebase 설정입니다(Firebase 콘솔 → 프로젝트 설정 → 내 앱(웹)의 firebaseConfig).
   비워 두면 앱의 "학생 답안 받기" 화면에서 설정을 붙여 넣어 쓸 수 있습니다(그 브라우저에만 저장).
   이 값들은 공개되어도 되는 식별자이고, 보안은 Realtime Database 규칙(firebase-rules.json)과 구글 로그인이 맡습니다. */
window.SUNEUNG_FIREBASE = window.SUNEUNG_FIREBASE || null;
