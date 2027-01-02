#!/bin/sh
# 가짜 서버들(알림 받는 곳, 가계부 화면, Firebase 에뮬레이터)을 켜고 가상 폰 시험을 돌린다
T=gagyebu/android/tools
W=/tmp/gg
mkdir -p dist/shots
timeout 1200 python3 $T/phone_test.py > dist/test.txt 2>&1; R=$?
adb logcat -d -v time | grep -E "gagyebu|AndroidRuntime|FATAL|chromium" | tail -400 > dist/log.txt
tail -60 $W/emu.log > dist/emu.txt
cat dist/test.txt
exit $R
