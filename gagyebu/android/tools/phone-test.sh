#!/bin/sh
# 가짜 서버를 켜고 가상 폰 시험을 돌린다
python3 gagyebu/android/tools/fake.py & F=$!
mkdir -p dist/shots
timeout 1200 python3 gagyebu/android/tools/phone_test.py > dist/test.txt 2>&1; R=$?
adb logcat -d -v time | grep -E "gagyebu|AndroidRuntime|FATAL" | tail -300 > dist/log.txt
kill $F
cat dist/test.txt
exit $R
