#!/bin/sh
# 옛 버전을 깔고 앱 안에서 새 버전으로 바꿔 본다. upd 에 apk 들이 있어야 한다(깃허브 작업이 만든다)
P=kr.immanuel.recstudio
D=upd
OUT=dist/update-$1
mkdir -p $OUT/shots
(cd $D/www && python3 -m http.server 8123 >/dev/null 2>&1) &
adb install -r -g $D/old.apk
adb install -r -g $D/test.apk
adb shell settings put global hide_error_dialogs 1
# 구글의 검사 창이 끼어들지 않게 한다(시험용 서명이라 묻는다)
adb shell settings put global package_verifier_user_consent -1
adb shell settings put global verifier_verify_adb_installs 0
adb shell settings put global package_verifier_enable 0
sleep 10
adb logcat -c
adb logcat -v time > /tmp/ulog.txt 2>&1 &
R=$P.test/androidx.test.runner.AndroidJUnitRunner
WAS=$(cat $D/old.txt)
[ $1 -gt 30 ] && timeout -k 5 400 adb shell am instrument -w -e base http://10.0.2.2:8123/ -e class $P.UpdateTest#before $R > $OUT/before.txt 2>&1
# 설정에서 '이 출처 허용'을 켠 것과 같다. 안드로이드 11은 이때 앱을 끈다
adb shell appops set $P REQUEST_INSTALL_PACKAGES allow
adb shell input keyevent KEYCODE_HOME
timeout -k 5 400 adb shell am instrument -w -e base http://10.0.2.2:8123/ -e new $(cat $D/new.txt) -e class $P.UpdateTest#$([ $1 -gt 30 ] && echo during || echo engine) $R > $OUT/during.txt 2>&1
sleep 5
NOW=$(adb shell dumpsys package $P | grep -m1 -o 'versionCode=[0-9]*' | cut -d= -f2)
echo "was $WAS now $NOW" | tee $OUT/versions.txt
adb exec-out screencap -p > $OUT/shots/u-installed.png
adb shell input keyevent KEYCODE_HOME
[ $1 -gt 30 ] && timeout -k 5 200 adb shell am instrument -w -e base http://10.0.2.2:8123/ -e was $WAS -e class $P.UpdateTest#after $R > $OUT/after.txt 2>&1
grep -E "FLOW|recstudio|AndroidRuntime|PackageInstaller|FATAL" /tmp/ulog.txt | tail -400 > $OUT/log.txt
grep FLOW /tmp/ulog.txt > $OUT/flow.txt
timeout 60 adb pull /sdcard/Android/data/$P/files/shots $OUT/ || true
cat $OUT/*.txt | tail -40
[ $1 -gt 30 ] || { [ "$NOW" -gt "$WAS" ]; exit $?; }
[ "$NOW" -gt "$WAS" ] && grep -q "^OK (" $OUT/before.txt && grep -q "^OK (" $OUT/after.txt
