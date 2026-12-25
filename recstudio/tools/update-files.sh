#!/bin/sh
# 업데이트 시험에 쓸 파일: 옛 버전, 새 버전, 그리고 걸러야 할 것 셋(망가진 것, 남이 서명한 것, 다른 앱)
set -e
OLD=$1; NEW=$((OLD + 1)); U=$PWD/upd; O=recstudio/app/build/outputs/apk
mkdir -p $U/www
gradle -p recstudio --no-daemon -PversionCode=$OLD :app:assembleDebug :app:assembleDebugAndroidTest
cp $O/debug/app-debug.apk $U/old.apk; cp $O/androidTest/debug/app-debug-androidTest.apk $U/test.apk
gradle -p recstudio --no-daemon -PversionCode=$NEW :app:assembleDebug
echo $OLD > $U/old.txt; echo $NEW > $U/new.txt
S=$(ls -d $ANDROID_HOME/build-tools/*/ | sort -V | tail -1)apksigner
put() { mkdir -p $U/www/$1; cp $2 $U/www/$1/recstudio-$NEW.apk; python3 recstudio/tools/version-json.py $U/www/$1/recstudio-$NEW.apk $NEW 3.0.$NEW "앱 안에서 새 버전을 바로 받을 수 있습니다." "버튼과 조율기 화면을 다듬었습니다." > $U/www/$1/version.json; }
put good $O/debug/app-debug.apk
put broken $O/debug/app-debug.apk
printf 'x' | dd of=$U/www/broken/recstudio-$NEW.apk bs=1 seek=5000000 conv=notrunc 2>/dev/null
keytool -genkeypair -keystore $U/other.jks -storepass 123456 -keypass 123456 -alias a -keyalg RSA -keysize 2048 -validity 100 -dname CN=other 2>/dev/null
cp $O/debug/app-debug.apk $U/s.apk; $S sign --ks $U/other.jks --ks-pass pass:123456 $U/s.apk
put stranger $U/s.apk
put other $U/test.apk
ls -la $U $U/www/*
