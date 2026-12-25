#!/bin/sh
# 가상 폰에 디버그 앱을 깔고 FlowTest 를 돌린 뒤 화면과 기록을 dist/ 에 모은다
P=kr.immanuel.recstudio
O=recstudio/app/build/outputs/apk
mkdir -p dist/shots
adb install -r -g $O/debug/app-debug.apk
adb install -r -g $O/androidTest/debug/app-debug-androidTest.apk
adb shell settings put system font_scale 1.0
# 가장 좁은 폰(가로 360)으로 본다
adb shell wm density 480
# 가상 폰의 홈 화면이 느려 뜨는 오류 창이 손가락 시험을 가리지 않게 한다
adb shell settings put global hide_error_dialogs 1
sleep 20
adb shell input keyevent KEYCODE_HOME
sleep 5
adb logcat -c
# 가상 폰이 꺼져도 기록이 남게 그때그때 받아 적는다
adb logcat -v time > /tmp/log.txt 2>&1 &
timeout -k 5 600 adb shell am instrument -w -e class $P.FlowTest $P.test/androidx.test.runner.AndroidJUnitRunner > dist/test.txt 2>&1
sleep 2; free -m; sudo -n dmesg 2>/dev/null | grep -iE "oom|killed|segfault|qemu" | tail -5
grep -E "FLOW|recstudio|AndroidRuntime|AAudio|DEBUG  |chromium|Oboe|FATAL" /tmp/log.txt | tail -700 > dist/log.txt
timeout 90 adb pull /sdcard/Android/data/$P/files/shots dist/ || true
cat dist/test.txt
grep -q "^OK (" dist/test.txt
