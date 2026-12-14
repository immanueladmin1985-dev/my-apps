'use strict';
/* 학생 답안 받기에 쓰는 Firebase 설정입니다(Firebase 콘솔 → 프로젝트 설정 → 내 앱(웹)의 firebaseConfig).
   여기에 넣어 두면 이 앱을 여는 모든 사람이 같은 Firebase를 쓰고, 각자 구글로 로그인만 하면 됩니다.
   설정 화면에서 다른 설정을 붙여 넣으면 그 브라우저에서는 그 설정이 먼저 쓰입니다.
   이 값들은 공개되어도 되는 식별자이고, 보안은 Realtime Database 규칙(firebase-rules.json)과 구글 로그인이 맡습니다. */
window.SUNEUNG_FIREBASE = window.SUNEUNG_FIREBASE || {
  apiKey: 'AIzaSyATBxwmdBqNTYgoBBt87lp1Xk6SnJwpr5o',
  authDomain: 'suneung-notes.firebaseapp.com',
  databaseURL: 'https://suneung-notes-default-rtdb.asia-southeast1.firebasedatabase.app',
  projectId: 'suneung-notes',
  storageBucket: 'suneung-notes.firebasestorage.app',
  messagingSenderId: '242326938113',
  appId: '1:242326938113:web:f7ce16862932cfef141600'
};
