#!/usr/bin/env python3
"""커밋 전에 웹 앱 코드에서 자주 하던 실수를 찾는다.

쓰는 법:
  python3 tools/check.py              # 바뀐 파일(git diff + 새 파일)만 검사
  python3 tools/check.py malssi-garden # 폴더(또는 파일)를 통째로 검사

찾는 것:
  1. 한 줄 끝 주석 뒤에 코드가 붙어 있는 줄 (주석이 뒤 코드를 지운다)
  2. JS 문법 오류 (node --check)
  3. 배열 항목 사이 쉼표 누락 ( ...]  다음 줄이 [ 로 시작 → 쉼표가 없으면 인덱스로 읽힌다)
  4. 같은 CSS 클래스를 멀리 떨어진 곳에서 따로 정의했는데 한쪽만 위치를 고정한 경우
     (다른 기능이 같은 이름을 새로 만들어 서로 덮이기 쉽다. 예: .gline 연줄 ↔ 도감 줄)
문제가 있으면 줄 번호와 함께 보여 주고 종료 코드 1을 돌려준다.
"""
import os, re, subprocess, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SKIP_DIRS = {'vendor', 'node_modules', '.git', 'build', 'android', 'app', 'wear', 'shared'}
COMMON_CLASSES = {'btn', 'primary', 'ghost', 'wide', 'big', 'on', 'off', 'hint', 'center', 'hidden', 'ok', 'miss', 'bad', 'lock', 'new',
                  'hop', 'nope', 'small', 'row2', 'row3', 'mini', 'dim', 'sheet', 'say', 'inl', 'mi', 'ge', 'dot', 'tile', 'used', 'done', 'cur'}


def changed_files():
    out = set()
    for cmd in (['git', 'diff', '--name-only', 'HEAD'], ['git', 'ls-files', '--others', '--exclude-standard']):
        try:
            r = subprocess.run(cmd, cwd=ROOT, capture_output=True, text=True, check=False)
            out.update(x.strip() for x in r.stdout.splitlines() if x.strip())
        except OSError:
            pass
    return [os.path.join(ROOT, f) for f in sorted(out) if os.path.isfile(os.path.join(ROOT, f))]


def walk(paths):
    files = []
    for p in paths:
        p = os.path.join(ROOT, p) if not os.path.isabs(p) else p
        if os.path.isfile(p):
            files.append(p)
            continue
        for d, dirs, fs in os.walk(p):
            dirs[:] = [x for x in dirs if x not in SKIP_DIRS]
            files += [os.path.join(d, f) for f in fs]
    return files


def strip_strings(line):
    # 문자열 안의 // (주소 등)를 주석으로 보지 않도록 문자열을 지운다 (대략)
    return re.sub(r"'(?:\\.|[^'\\])*'|\"(?:\\.|[^\"\\])*\"|`(?:\\.|[^`\\])*`", "''", line)


def check_inline_comment(path, lines, problems):
    for i, raw in enumerate(lines, 1):
        line = strip_strings(raw)
        m = re.search(r'[;{})\]]\s+//\s?(.*)$', line)
        if not m:
            continue
        rest = m.group(1)
        # 주석 뒤에 코드처럼 보이는 것: 대입, 함수 호출 뒤 ;, if/return/var, 닫는 괄호와 ;
        if re.search(r'(\bif \(|\breturn\b[ ;]|\bvar \w+ =|\b\w+(\.\w+)+ = |\w\(.*\);|\}\);|\]\);|\);\s*$)', rest):
            problems.append((path, i, '주석 뒤에 코드가 있어요 (주석이 뒤 코드를 지워요): ' + raw.strip()[:110]))


def check_missing_comma(path, lines, problems):
    prev = None
    for i, raw in enumerate(lines, 1):
        s = raw.strip()
        if not s or s.startswith('//'):
            continue
        if prev and prev[1].endswith(']') and not prev[1].endswith('],') and s.startswith('[') and not s.startswith('[['):
            if re.search(r"\[\s*'[^']*'\s*,", s):   # 낱말 배열 줄처럼 보일 때만
                problems.append((path, i, '앞 줄 끝 ] 뒤에 쉼표가 빠졌을 수 있어요: ' + prev[1][-50:]))
        prev = (i, s)


def check_node(path, problems):
    try:
        r = subprocess.run(['node', '--check', path], capture_output=True, text=True)
    except OSError:
        return
    if r.returncode != 0:
        msg = (r.stderr.strip().splitlines() or ['문법 오류'])
        problems.append((path, 0, 'JS 문법 오류: ' + ' / '.join(x.strip() for x in msg[:4])[:200]))


def check_css_collisions(app_dirs, problems):
    """같은 클래스를 CSS 의 멀리 떨어진 곳에서 따로 정의했는데, 한쪽은 화면 위치를 고정(position:absolute/fixed·transform)하고
    다른 쪽은 그렇지 않은 경우. 다른 기능이 같은 이름을 새로 만든 경우가 많다 (예: .gline 연줄 ↔ 도감 줄)."""
    for app in app_dirs:
        for cf in [f for f in walk([app]) if f.endswith('.css')]:
            lines = open(cf, encoding='utf-8', errors='ignore').read().split('\n')
            defs = {}
            for i, l in enumerate(lines, 1):
                for m in re.finditer(r'(?:^|\}\s*)\.([a-zA-Z][\w-]*)\s*\{([^}]*)\}', l):   # 한 줄에 쓴 단독 규칙 ".name { … }"
                    body = m.group(2)
                    fixed = bool(re.search(r'position:\s*(absolute|fixed)|transform:\s*(?!none)', body))
                    defs.setdefault(m.group(1), []).append((i, fixed, body.strip()[:40]))
            for c, ds in defs.items():
                if len(ds) < 2:
                    continue
                for a in ds:
                    for b in ds:
                        if a[1] and not b[1] and abs(a[0] - b[0]) > 150 and 'display' in b[2] + a[2]:
                            problems.append((cf, a[0], '.%s 가 %d번 줄과 %d번 줄에서 따로 정의돼요 (한쪽만 위치 고정). 다른 기능과 이름이 겹친 것 아닌지 확인하세요' % (c, a[0], b[0])))
                            break
                    else:
                        continue
                    break


def main():
    args = sys.argv[1:]
    files = walk(args) if args else changed_files()
    js = [f for f in files if f.endswith('.js') and not any('/%s/' % d in f for d in SKIP_DIRS)]
    problems = []
    for f in js:
        lines = open(f, encoding='utf-8', errors='ignore').read().split('\n')
        check_inline_comment(f, lines, problems)
        check_missing_comma(f, lines, problems)
        check_node(f, problems)
    apps = sorted({os.path.relpath(f, ROOT).split(os.sep)[0] for f in files if os.sep in os.path.relpath(f, ROOT)})
    check_css_collisions([os.path.join(ROOT, a) for a in apps if os.path.isdir(os.path.join(ROOT, a))], problems)
    for path, ln, msg in problems:
        print('%s%s: %s' % (os.path.relpath(path, ROOT), (':%d' % ln) if ln else '', msg))
    print('검사한 JS %d개 · 문제 %d개' % (len(js), len(problems)))
    sys.exit(1 if problems else 0)


if __name__ == '__main__':
    main()
