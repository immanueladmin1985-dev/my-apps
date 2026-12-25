#!/usr/bin/env python3
"""새 버전 표: version-json.py <apk> <번호> <이름> <바뀐 점>... > version.json"""
import hashlib, json, os, sys
apk, code, name, notes = sys.argv[1], int(sys.argv[2]), sys.argv[3], sys.argv[4:]
print(json.dumps({'code': code, 'name': name, 'size': os.path.getsize(apk), 'sha256': hashlib.sha256(open(apk, 'rb').read()).hexdigest(), 'notes': notes}, ensure_ascii=False, indent=1))
