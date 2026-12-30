#!/bin/sh
# 소리 엔진 시험 (리눅스 컴퓨터). 사용: sh run.sh [임시 폴더]
set -e
cd "$(dirname "$0")/.."
T=${1:-/tmp/recstudio-test}; mkdir -p "$T/o"
for f in vendor/lame/*.c vendor/rnnoise/src/*.c vendor/airwindows/aw*.cpp; do
  o="$T/o/$(basename $(dirname $f))_$(basename $f).o"
  [ "$o" -nt "$f" ] || echo "$f $o"
done | xargs -r -P 4 -n 2 sh -c 'case "$0" in *.cpp) g++ -std=c++17 -O3 -w -c "$0" -o "$1";; *) gcc -O2 -w -DHAVE_CONFIG_H -Ivendor/lame -Ivendor/rnnoise/include -c "$0" -o "$1";; esac'
g++ -O3 -std=c++17 -Wall -Ivendor/linear/include -Ivendor/lame core/offline.cpp core/verses.cpp core/fxlib.cpp core/fxmore.cpp tests/test.cpp "$T"/o/*.o -lpthread -o "$T/test"
mkdir -p "$T/w"; command -v node > /dev/null && node ../../../../tools/fx-list.js "$PWD/../assets/ir" > "$T/fx.txt"
"$T/test" "$T/w" $([ -s "$T/fx.txt" ] && echo "$T/fx.txt")
