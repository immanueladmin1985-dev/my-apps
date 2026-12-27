#!/bin/sh
# 서명까지 마친 설치 파일을 앱이 새 버전을 찾는 자리(recstudio-release 가지)에 올린다.
#   sh recstudio/tools/release.sh <서명한 apk> <번호> "바뀐 점" "바뀐 점" ...
# 서명은 다른 자리에서 마치고 온다. 열쇠나 비밀번호는 여기에 쓰지도 올리지도 않는다.
set -e
APK=$(realpath "$1"); CODE=$2; shift 2
HERE=$(cd "$(dirname "$0")" && pwd); URL=$(git -C "$HERE" remote get-url origin); T=$(mktemp -d)/rel
# 앞 버전 위에 이어서 올린다. 지난 기록을 덮어쓰지 않는다
git clone -q --depth 1 --single-branch -b recstudio-release "$URL" "$T"; cd "$T"
rm -f recstudio-*.apk; cp "$APK" "recstudio-$CODE.apk"
python3 "$HERE/version-json.py" "recstudio-$CODE.apk" "$CODE" "3.0.$CODE" "$@" > version.json
cat version.json
git config user.name "$(git -C "$HERE" log -1 --format=%an)"; git config user.email "$(git -C "$HERE" log -1 --format=%ae)"
git add -A; git ls-files
git commit -q -m "우리 녹음실 3.0.$CODE"
git push -q origin recstudio-release
echo "올림: 3.0.$CODE"
