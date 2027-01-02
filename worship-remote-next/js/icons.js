'use strict';
/* 아이콘: 사용자가 만들어 준 그림(img/icons.webp, 가로 10칸 세로 5칸)에서 한 칸씩 보여 줌. 색은 글자색을 따름. 그림을 자르는 도구는 tools/cut-art.py */
const ICONS = 'tv yt rocket mix up phone disc bell gear redo prev next moon loop loopsong nocap back grid lamp power cam air ok warn talk play pause stop list look keyup keydn metro pad book pray cross hymn ff mic head desk guitar bass drum piano choir spk mute layers'.split(' ');
const ic = (n, c) => { const i = Math.max(0, ICONS.indexOf(n)); return `<i class="ic${c ? ' ' + c : ''}" style="--x:${i % 10};--y:${Math.floor(i / 10)}" aria-hidden="true"></i>`; };
if (typeof window !== 'undefined') window.ic = ic;
