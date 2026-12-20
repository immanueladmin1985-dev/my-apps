# Tesseract (글자 읽기)

그림으로만 된 예전 시험지 PDF에서 문항 번호("12.", "[4~5]")를 읽을 때만 씁니다. 문제 본문은 읽지 않습니다.

- tesseract.min.js, worker.min.js: tesseract.js 7.0.0 (Apache-2.0, LICENSE.md)
- core/: tesseract.js-core 7.0.0의 LSTM 판 세 개 (Apache-2.0, core/LICENSE)
- lang/eng.traineddata.gz: tessdata(best_int) 영어 학습 자료, @tesseract.js-data/eng 4.0.0_best_int (Apache-2.0)
