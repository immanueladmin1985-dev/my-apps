'use strict';
/* 센터에서 찍은 수어 영상. 비어 있으면 모두 국립국어원 한국수어사전 영상이 나옵니다.
   예: const CENTER_VIDEOS = { '안녕하세요': 'videos/hello.mp4', 'ㄱ': 'videos/g.mp4' };
   '시청각장애인과 소통하기' 단원은 '다가가기', '촉수어', '근접 수어', '필담', '점화', '안내 보행' 이름으로 넣으면 그 항목 아래에 나옵니다.
   영상 파일은 sueo-step/videos/ 폴더에 넣고, sw.js 는 고치지 않아도 됩니다(볼 때 저장). */
const CENTER_VIDEOS = {};
