"""가상 폰에서 카드 알림 앱을 처음부터 끝까지 시험한다. 알림은 모두 지어낸 것이다."""
import json
import os
import re
import subprocess
import sys
import time
import hashlib
import urllib.error
import urllib.request

P = 'kr.immanuel.gagyebu.alert'
OUT = 'dist/shots'
URL = 'http://10.0.2.2:8123/exec'
T = os.path.dirname(os.path.abspath(__file__))
DB = 'http://127.0.0.1:8080/v1/projects/demo-gagyebu/databases/(default)/documents/'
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
    # 가상 폰의 홈 화면이 느려서 뜨는 창은 우리 앱과 무관하니 닫는다
    if "isn't responding" in sh('dumpsys window windows | grep -i responding') or 'Application Not Responding' in sh('dumpsys window windows'):
        tap('Wait')


def link(u):
    sh(f"am start -W -a android.intent.action.VIEW -c android.intent.category.BROWSABLE -d '{u}'")
    time.sleep(3)


def card(n, won, shop):
    return f'[삼성카드] 삼성1234승인 홍*동 {won}원 일시불 01/02 10:{n:02d} {shop}'


def js(e):
    """앱 안 화면에서 실행한다."""
    pid = sh(f'pidof {P}').split()
    if not pid:
        return None
    adb('forward', 'tcp:9222', f'localabstract:webview_devtools_remote_{pid[0]}')
    try:
        r = subprocess.run(['node', f'{T}/cdp.mjs', e], capture_output=True, text=True, timeout=25)
        if r.stderr:
            print('   ', r.stderr[:300])
        return json.loads(r.stdout or 'null')
    except Exception as x:
        print('   ', x)
        return None


def see(s, t=40):
    """화면 글에 s 가 나올 때까지."""
    return until(lambda: s in (js('document.body.innerText') or ''), t)


def press(sel):
    return js(f"(()=>{{const b=document.querySelector({json.dumps(sel)});if(!b)return false;b.click();return true}})()")


def val(v):
    if isinstance(v, bool):
        return {'booleanValue': v}
    if isinstance(v, int):
        return {'integerValue': str(v)}
    return {'stringValue': v}


def db(path, fields=None):
    h = {'Authorization': 'Bearer owner', 'content-type': 'application/json'}
    d = json.dumps({'fields': {k: val(v) for k, v in fields.items()}}).encode() if fields else None
    with urllib.request.urlopen(urllib.request.Request(DB + path, d, h, method='PATCH' if fields else 'GET'), timeout=20) as r:
        return json.load(r)


def top():
    return sh("dumpsys activity activities | grep -E 'topResumedActivity|mResumedActivity' | head -1")


def ports():
    for p in ('5600', '8080', '9099'):
        adb('reverse', f'tcp:{p}', f'tcp:{p}')


os.makedirs(OUT, exist_ok=True)
mode('ok')
subprocess.Popen(['python3', f'{T}/fake.py'])
W = '/tmp/gg'
os.makedirs(W, exist_ok=True)


def serve():
    return subprocess.Popen(['node', f'{T}/serve.mjs', W])


web = serve()
time.sleep(2)
subprocess.Popen(f'cd {W} && npx --no-install --prefix {W} firebase emulators:start --project demo-gagyebu --only auth,firestore > emu.log 2>&1', shell=True)


def up(u):
    try:
        urllib.request.urlopen(u, timeout=3)
        return True
    except urllib.error.HTTPError:
        return True
    except Exception:
        return False


ok('시험 서버가 켜짐', until(lambda: up('http://127.0.0.1:8080/') and up('http://127.0.0.1:9099/'), 90))
ports()
adb('install', '-r', 'gagyebu/android/app/build/outputs/apk/debug/app-debug.apk')
sh('settings put global hide_error_dialogs 1')
sh('wm density 480')
# 크롬의 처음 화면을 건너뛴다
sh('echo "chrome --disable-fre --no-first-run --no-default-browser-check" > /data/local/tmp/chrome-command-line')
sh('am set-debug-app --persistent com.android.chrome')
app()
ok('앱을 열면 가계부가 나옴', see('구글로 로그인', 60))
shot('01-login')

# 로그인: 브라우저로 나갔다가 표를 받아 돌아온다
press('[data-act=login]')
time.sleep(12)
ok('로그인은 브라우저에서 열림', 'chrome' in top().lower(), top())
shot('02-browser')
n = re.search(r'name="nonce">([0-9a-f]{32})<', sh(f'run-as {P} cat shared_prefs/gagyebu.xml'))
ok('확인 번호를 만듦', n)
tok = '%7B%22sub%22%3A%22h1%22%2C%22email%22%3A%22husband%40example.com%22%2C%22email_verified%22%3Atrue%2C%22name%22%3A%22%EB%82%A8%ED%8E%B8%22%7D'
link(f'gagyebu-alert://login?n={"0" * 32}&t={tok}')
ok('확인 번호가 다르면 로그인 안 함', js("Store.st.phase") == 'signedout')
link(f'gagyebu-alert://login?n={n[1] if n else ""}&t={tok}')
ok('로그인이 됨', until(lambda: js("Store.st.phase") == 'ready', 40), js("JSON.stringify([Store.st.phase,Store.st.err])"))
sh('am force-stop com.android.chrome')
sh(f'am force-stop {P}')
app()
ok('앱을 껐다 켜도 로그인이 남음', until(lambda: js("Store.st.phase") == 'ready', 40))

def chrome(e, part):
    adb('forward', 'tcp:9333', 'localabstract:chrome_devtools_remote')
    r = subprocess.run(['node', f'{T}/cdp.mjs', e, '9333', part], capture_output=True, text=True, timeout=25)
    if r.stderr:
        print('   ', r.stderr[:300])
    try:
        return json.loads(r.stdout or 'null')
    except ValueError:
        return None


# 안드로이드 14 가상 폰의 크롬은 창을 띄우면 스스로 꺼져서(2027-01 확인) 11에서만 본다
if sh('getprop ro.build.version.sdk').strip() == '30':
    # 이번에는 크롬에서 계정을 고르는 것까지 처음부터 끝까지
    sh('pm clear com.android.chrome')
    sh('pm grant com.android.chrome android.permission.POST_NOTIFICATIONS')
    js("Store.logout()")
    time.sleep(5)
    ok('로그아웃', until(lambda: js("Store.st.phase") == 'signedout', 30))
    press('[data-act=login]')
    ok('로그인 쪽이 열림', until(lambda: chrome("!document.querySelector('#go').hidden", 'login.html') is True, 40))
    shot('02b-chrome')
    chrome("document.querySelector('#go').click()", 'login.html')
    ok('계정 고르는 창이 뜸', until(lambda: chrome("!!document.querySelector('.js-reuse-account')", ':9099/') is True, 40), chrome("document.body.innerText", 'login.html'))
    shot('02c-pick')
    time.sleep(3)
    # 손가락으로 누르는 것과 같게 화면의 글자를 누른다
    if not tap('husband@example.com'):
        print('    화면에서 못 찾아 스크립트로 누름')
        chrome("document.querySelector('.js-reuse-account').click()", ':9099/')
    time.sleep(6)
    shot('02d-back')
    if P not in top():
        ok('저절로 안 돌아오면 단추가 보임', chrome("!document.querySelector('#back').hidden", 'login.html') is True, chrome("document.body.innerText", 'login.html'))
        chrome("document.querySelector('#back').click()", 'login.html')
    ok('크롬에서 계정을 고르면 앱에 로그인됨', until(lambda: P in top() and js("Store.st.phase") == 'ready', 40), [top(), js("Store.st.phase")])
if js('Store.st.phase') != 'ready':
    app()
    js('window.onNative("login",' + json.dumps(json.dumps({'sub': 'h1', 'email': 'husband@example.com', 'email_verified': True, 'name': '남편'})) + ')')
    until(lambda: js('Store.st.phase') == 'ready', 30)
js("(()=>{const i={};CATS.forEach(c=>i[c.id]=100000);Store.saveLimits(monthOf(today()),i,0);Store.saveTx(null,{date:today(),amount:12000,cat:'dining',pay:'cash',shop:'시험식당',memo:''})})()")
ok('적은 것이 보임', see('12,000원'))
shot('03-home')
db('conf/hook', {'url': URL, 'v': 1})
ok('받는 주소를 읽음', until(lambda: js('Store.st.hook') == URL, 30), js('JSON.stringify([Store.st.hook,Store.st.inboxState])'))

# 카드 알림 켜기
until(lambda: js('Store.st.phase') == 'ready', 40)
press('#nav [data-tab=set]')
time.sleep(1)
shot('04-settings')
press('[data-act=link]')
ok('카드 알림 화면', see('알림 읽기 켜기', 20))
shot('05-card')
press('[data-n=listen]')
time.sleep(3)
ok('알림 읽기 설정이 열림', until(lambda: '부부 가계부' in ui() and P not in top(), 30), top())
shot('05b-listen')
sh(f'cmd notification allow_listener {P}/{P}.AlertService')
# 연결 전에 온 것은 쌓아 둔다
post('a1', '15880000', card(1, '5,000', '시험가게일'))
sh('input keyevent KEYCODE_BACK')
app()
ok('연결 전에는 쌓아 둠', see('1건', 20) and not got(), got())
press('[data-n=link]')
ok('시험과 쌓인 것을 보냄', until(lambda: len(got()) >= 2), got())
g = got()
ok('첫째는 연결 시험', g and '연결 시험' in g[0]['body'])
b = g[1]['body'] if len(g) > 1 else ''
m = re.match(r'K:([\w-]{43})\nA:com\.samsung\.android\.messaging\nW:\d+\nT:15880000\n-----\n\[삼성카드\]', b)
KEY = m[1] if m else 'x'
ok('보낸 모양', m and '시험가게일' in b, b)
ok('번호와 이름을 지움', '1234' not in b and '홍*동' not in b and '5,000원' in b, b)
ok('가계부에 이 폰의 지문만 남음', db('devices/' + hashlib.sha256(KEY.encode()).hexdigest())['fields']['on']['booleanValue'])
sh(f'dumpsys deviceidle whitelist +{P}')
app()
ok('연결됨으로 보임', see('카드 알림이 오면 바로 가계부에 적습니다', 20))
ok('비밀키는 화면에 없음', KEY not in (js('document.documentElement.outerHTML') or ''))
shot('06-linked')
sh('input keyevent KEYCODE_BACK')
time.sleep(2)
ok('뒤로 누르면 창만 닫힘', until(lambda: js("document.querySelectorAll('.sheet').length") == 0, 10) and P in top(), [top(), js("JSON.stringify([history.state,Back.stack.length,document.querySelectorAll('.sheet').length,document.hasFocus()])")])

# 한도 알림: 켤 때 이미 넘은 것은 조용히, 그 뒤에 넘은 것만
sh(f'pm grant {P} android.permission.POST_NOTIFICATIONS')
press('[data-act=push]')
if see('한도의 80%', 10):
    press('.dlg .pri')
time.sleep(2)
ok('한도 알림을 켬', js("Native.read().push") is True)
time.sleep(8)
js("Store.saveTx(null,{date:today(),amount:85000,cat:'cvs',pay:'cash',shop:'시험',memo:''})")
time.sleep(9)
ok('처음에는 조용함', '한도의 80%' not in sh('dumpsys notification --noredact'))
sh('input keyevent KEYCODE_HOME')
time.sleep(3)
day = js("today()") or time.strftime('%Y-%m-%d')
db('tx/w1', {'date': day, 'time': '', 'amount': 99000, 'cat': 'medical', 'pay': 'cash', 'inst': 0, 'shop': '', 'memo': '', 'who': 'w1', 'by': 'w1', 'proxy': False, 'hidden': False, 'deleted': False, 'c': 1, 'updatedBy': 'w1', 'log': 'x'})
sh(f'cmd jobscheduler run -f {P} 8')
ok('닫아 두어도 배우자가 쓴 돈으로 한도 알림이 뜸', until(lambda: '병원·약국 한도의 80%를 썼습니다' in sh('dumpsys notification --noredact'), 60))
sh('cmd statusbar expand-notifications')
time.sleep(3)
shot('07-notice')
sh('cmd statusbar collapse')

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

# KB Pay
n = len(got())
post('k1', '케이비 결제', '시험서점에서 9,900원 결제')
ok('KB Pay 앱 알림도 보냄', until(lambda: any('A:com.kbcard.cxh.appcard' in g['body'] and 'T:KB Pay' in g['body'] for g in got()[n:])), got()[n:])
mode('skip')
post('k2', '케이비 결제', '시험약국에서 7,700원 결제')
time.sleep(4)
mode('ok')
app()
until(lambda: js('Store.st.phase') == 'ready', 40)
press('#nav [data-tab=set]')
time.sleep(1)
press('[data-act=link]')
ok('읽지 못한 KB Pay 알림은 폰에 남김', see('시험약국에서 7,700원 결제', 20))
js("document.querySelector('.sheet-b').scrollTo(0,9999)")
shot('08-skip')
sh('input keyevent KEYCODE_BACK')
sh('input keyevent KEYCODE_HOME')

# 대화 모양 알림
n = len(got())
sh("cmd notification post -S messaging --conversation '15880000' --message '15880000:%s' c1 x" % card(4, '4,400', '시험가게사'))
ok('대화 모양 알림도 읽음', until(lambda: any('시험가게사' in g['body'] for g in got()[n:])), got()[n:])

# 서버가 안 될 때 쌓고, 폰을 껐다 켜도 남아 있다가 다시 보낸다
mode('err')
post('d1', '15880000', card(5, '8,800', '시험가게오'))
until(lambda: any('시험가게오' in g['body'] for g in got()))
app()
until(lambda: js('Store.st.phase') == 'ready', 40)
press('#nav [data-tab=set]')
time.sleep(1)
press('[data-act=link]')
ok('못 보내면 쌓아 둠', see('지금 보내기', 20))
shot('09-waiting')
sh('input keyevent KEYCODE_HOME')
adb('reboot')
time.sleep(10)
adb('wait-for-device', t=300)
ok('폰을 다시 켬', until(lambda: sh('getprop sys.boot_completed').strip() == '1', 400))
time.sleep(25)
ports()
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
until(lambda: js('Store.st.phase') == 'ready', 40)
press('#nav [data-tab=set]')
time.sleep(1)
press('[data-act=link]')
ok('끊기면 알려 주고 그만 보냄', see('연결하기', 20))
sh('input keyevent KEYCODE_BACK')
time.sleep(1)

# 파일로 받기와 파일 고르기
press('[data-act=export]')
time.sleep(5)
ok('저장할 곳을 고르는 화면', 'documentsui' in top().lower(), top())
sh('input keyevent KEYCODE_BACK')
time.sleep(2)
press('[data-act=import]')
time.sleep(4)
ok('파일을 고르는 화면', 'documentsui' in top().lower(), top())
sh('input keyevent KEYCODE_BACK')
time.sleep(2)

# 어두운 화면과 인터넷이 안 될 때
sh('cmd uimode night yes')
time.sleep(2)
sh(f'am force-stop {P}')
app()
until(lambda: js("Store.st.phase") == 'ready', 40)
ok('어두운 화면', js("document.documentElement.dataset.theme") == 'dark')
time.sleep(2)
shot('10-dark')
web.kill()
sh(f'am force-stop {P}')
app()
ok('안 열리면 알려 줌', until(lambda: '가계부를 열지 못했습니다' in ui(), 20))
shot('11-broken')
web = serve()
time.sleep(2)
tap('다시 열기')
ok('다시 열기가 됨', until(lambda: js("Store.st.phase") == 'ready', 40))
web.kill()
print('문제', len(bad), bad)
sys.exit(1 if bad else 0)
