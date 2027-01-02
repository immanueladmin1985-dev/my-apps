"""가상 폰에서 카드 알림 앱을 처음부터 끝까지 시험한다. 알림은 모두 지어낸 것이다."""
import json
import os
import re
import subprocess
import sys
import time

P = 'kr.immanuel.gagyebu.alert'
OUT = 'dist/shots'
KEY = 'k' * 43
URL = 'http://10.0.2.2:8123/exec'
bad = []


def sh(c, t=90):
    return subprocess.run(['adb', 'shell', c], capture_output=True, text=True, timeout=t).stdout


def adb(*a, t=180):
    return subprocess.run(['adb', *a], capture_output=True, text=True, timeout=t).stdout


def got():
    return [json.loads(x) for x in open('/tmp/got.jsonl')] if os.path.exists('/tmp/got.jsonl') else []


def mode(m):
    open('/tmp/mode', 'w').write(m)


def ui():
    for _ in range(6):
        sh('uiautomator dump /sdcard/u.xml')
        x = sh('cat /sdcard/u.xml').replace('\u2060', '').replace('&#8288;', '')
        if '<node' in x:
            return x
        time.sleep(2)
    return ''


def tap(s):
    for _ in range(6):
        for m in re.finditer(r'<node [^>]*?text="([^"]*)"[^>]*?bounds="\[(\d+),(\d+)\]\[(\d+),(\d+)\]"', ui()):
            if m[1].upper() == s.upper():
                sh(f'input tap {(int(m[2]) + int(m[4])) // 2} {(int(m[3]) + int(m[5])) // 2}')
                time.sleep(2)
                return True
        time.sleep(2)
    return False


def shot(n):
    with open(f'{OUT}/{n}.png', 'wb') as f:
        f.write(subprocess.run(['adb', 'exec-out', 'screencap', '-p'], capture_output=True, timeout=60).stdout)


def ok(n, v, more=''):
    print('OK  ' if v else 'BAD ', n, '' if v else more, flush=True)
    if not v:
        bad.append(n)


def post(tag, title, text):
    sh(f"cmd notification post -S bigtext -t '{title}' {tag} '{text}'")
    time.sleep(4)


def until(f, t=40):
    end = time.time() + t
    while time.time() < end:
        if f():
            return True
        time.sleep(2)
    return False


def app():
    sh(f'am start -W -n {P}/.MainActivity')
    time.sleep(3)


def link(u):
    sh(f"am start -W -a android.intent.action.VIEW -c android.intent.category.BROWSABLE -d '{u}'")
    time.sleep(3)


def card(n, won, shop):
    return f'[삼성카드] 삼성1234승인 홍*동 {won}원 일시불 01/02 10:{n:02d} {shop}'


os.makedirs(OUT, exist_ok=True)
mode('ok')
adb('install', '-r', 'gagyebu/android/app/build/outputs/apk/debug/app-debug.apk')
sh('settings put global hide_error_dialogs 1')
sh('wm density 480')
app()
x = ui()
shot('1-first')
ok('처음 화면', '알림 읽기 켜기' in x and '가계부 열기' in x)
tap('알림 읽기 켜기')
time.sleep(3)
shot('2-listener')
ok('알림 읽기 설정이 열림', '가계부 카드 알림' in ui())
sh(f'cmd notification allow_listener {P}/{P}.AlertService')

# 연결 전에 온 것은 쌓아 둔다
post('a1', '15880000', card(1, '5,000', '시험가게일'))
app()
ok('연결 전에는 쌓아 둠', until(lambda: '1건' in ui(), 20) and not got())

link('gagyebu-alert://link?u=https%3A%2F%2Fevil.example%2Fexec&k=' + KEY)
ok('다른 주소는 거절', '연결할까요' not in ui())
link(f'gagyebu-alert://link?u=http%3A%2F%2F10.0.2.2%3A8123%2Fexec&k={KEY}')
shot('3-ask')
ok('연결할지 물어봄', '연결할까요' in ui())
tap('연결')
ok('시험과 쌓인 것을 보냄', until(lambda: len(got()) >= 2), got())
g = got()
ok('첫째는 연결 시험', g and '연결 시험' in g[0]['body'])
b = g[1]['body'] if len(g) > 1 else ''
ok('보낸 모양', b.startswith(f'K:{KEY}\nA:com.samsung.android.messaging\nW:') and 'T:15880000\n-----\n[삼성카드]' in b and '시험가게일' in b, b)
ok('번호와 이름을 지움', '1234' not in b and '홍*동' not in b and '5,000원' in b, b)
time.sleep(4)
sh(f'dumpsys deviceidle whitelist +{P}')
app()
x = ui()
shot('4-linked')
ok('연결됨으로 보임', '카드 알림을 기다리고 있습니다' in x and '안 됨' not in x and KEY not in x)

# 화면을 끄고 카드, 인증번호, 대화를 함께 보낸다
sh('input keyevent KEYCODE_HOME')
n = len(got())
post('b1', '15880000', '[삼성카드] 인증번호 [123456] 50,000원 승인 요청')
post('b2', '가족', '우리 저녁 먹고 가자')
post('b3', '카톡 친구', '우리 카드 승인 7,000원 됐어')
post('b4', '15880000', card(2, '12,300', '시험가게이'))
post('b5', '카톡 삼성카드', card(3, '9,900', '시험가게삼'))
ok('카드 알림 두 개만 보냄', until(lambda: len(got()) >= n + 2) and len(got()) == n + 2, got()[n:])
t = ''.join(g['body'] for g in got()[n:])
ok('문자와 카톡을 구분', '시험가게이' in t and 'A:com.kakao.talk' in t and '시험가게삼' in t)
ok('인증번호와 대화는 보내지 않음', not re.search('123456|저녁|7,000', ''.join(g['body'] for g in got())))

# 대화 모양 알림
n = len(got())
sh("cmd notification post -S messaging --conversation '15880000' --message '15880000:%s' c1 x" % card(4, '4,400', '시험가게사'))
ok('대화 모양 알림도 읽음', until(lambda: any('시험가게사' in g['body'] for g in got()[n:])), got()[n:])

# 서버가 안 될 때 쌓고, 폰을 껐다 켜도 남아 있다가 다시 보낸다
mode('err')
post('d1', '15880000', card(5, '8,800', '시험가게오'))
until(lambda: any('시험가게오' in g['body'] for g in got()))
app()
x = ui()
shot('5-waiting')
ok('못 보내면 쌓아 둠', '보내기를 기다리는 것' in x and '지금 보내기' in x)
sh('input keyevent KEYCODE_HOME')
adb('reboot')
time.sleep(10)
adb('wait-for-device', t=300)
ok('폰을 다시 켬', until(lambda: sh('getprop sys.boot_completed').strip() == '1', 400))
time.sleep(25)
mode('ok')
n = len(got())
sh(f'cmd jobscheduler run -f {P} 7')
ok('다시 켠 뒤 앱을 열지 않아도 보냄', until(lambda: any('시험가게오' in g['body'] and g['mode'] == 'ok' for g in got()), 120), got()[n:])
time.sleep(5)
post('e1', '15880000', card(6, '6,600', '시험가게육'))
ok('다시 켠 뒤 새 알림도 보냄', until(lambda: any('시험가게육' in g['body'] for g in got()), 60))
s = [g for g in got() if g['mode'] == 'ok' and '연결 시험' not in g['body']]
ok('같은 것을 두 번 보내지 않음', len({g['body'] for g in s}) == len(s), s)

# 가계부에서 연결을 끊은 폰
mode('no')
post('f1', '15880000', card(7, '7,700', '시험가게칠'))
time.sleep(4)
app()
x = ui()
shot('6-refused')
ok('끊기면 알려 주고 그만 보냄', '끊김' in x)
sh("cmd uimode night yes")
time.sleep(3)
shot('7-dark')
print('문제', len(bad), bad)
sys.exit(1 if bad else 0)
