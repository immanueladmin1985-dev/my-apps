#!/bin/sh
# 서명까지 마친 설치 파일을 앱이 새 버전을 찾는 자리(recstudio-release 가지)에 올린다.
#   sh recstudio/tools/release.sh <서명한 apk> <번호> "바뀐 점" "바뀐 점" ...
# 서명은 다른 자리에서 마치고 온다. 열쇠나 비밀번호는 여기에 쓰지도 올리지도 않는다.
set -e
APK=$(realpath "$1"); CODE=$2; shift 2
HERE=$(cd "$(dirname "$0")" && pwd); URL=$(git -C "$HERE" remote get-url origin); T=$(mktemp -d)
cp "$APK" "$T/recstudio-$CODE.apk"
python3 "$HERE/version-json.py" "$T/recstudio-$CODE.apk" "$CODE" "3.0.$CODE" "$@" > "$T/version.json"
cat "$T/version.json"
cd "$T"; git init -q -b recstudio-release
git config user.name "$(git -C "$HERE" log -1 --format=%an)"; git config user.email "$(git -C "$HERE" log -1 --format=%ae)"
git add recstudio-$CODE.apk version.json; git ls-files
git commit -q -m "우리 녹음실 3.0.$CODE"
git push -q -f "$URL" recstudio-release
echo "올림: 3.0.$CODE"
