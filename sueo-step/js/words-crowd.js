'use strict';
/* 여러 사람이 보탠 손 견본에서 고른 대표 견본 (tools/crowd-build.js 가 만듭니다. 손으로 고치지 않음).
   꼴: { 'w:낱말': [[장면, ...], ...] }. 장면 하나는 [주로 쓰는 손 숫자 23개, 다른 손 숫자 23개 또는 0] (2판, 어깨 기준).
   낱말마다 서로 다른 기기 3대 이상의 동작이 서로 비슷할 때만 넣습니다. 영상이나 그림은 들어 있지 않습니다. */
const CROWD_TPL = {};
/* 지문자·지숫자: { 'ㄱ': [[숫자 63개], ...] } (samples-default.js 와 같은 꼴) */
const CROWD_SAMPLES = {};
const CROWD_INFO = { built: '', words: 0 };
