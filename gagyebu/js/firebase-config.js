'use strict';
/* 가계부의 Firebase 연결 값 (Firebase 콘솔 → 프로젝트 설정 → 내 앱(웹)의 firebaseConfig).
   공개되어도 되는 식별자입니다. 자료는 firestore.rules 에 적은 두 이메일로 로그인해야만 읽고 쓸 수 있습니다.
   금액, 수입, 고정비, 이름, 이메일은 이 저장소에 적지 않습니다. */
window.GAGYEBU_FIREBASE = window.GAGYEBU_FIREBASE || {
  apiKey: 'AIzaSyANTBZgMqJFcQ6OAEIHnnWacpuwK9_zBrI',
  authDomain: 'family-ledger-b6a2a.firebaseapp.com',
  projectId: 'family-ledger-b6a2a',
  storageBucket: 'family-ledger-b6a2a.firebasestorage.app',
  messagingSenderId: '115581819187',
  appId: '1:115581819187:web:66137b68f779a77fa9c646'
};
