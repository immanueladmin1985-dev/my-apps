import subprocess, sys
v = sys.argv[1]; W = 'recstudio/app/src/main/assets/web'
p = W + '/css/app.css'
if v in ('base', 'pri'):   # 통과했던 3b3a1e1 화면 그대로
    subprocess.check_call(['git', 'fetch', '-q', '--depth=1', 'origin', '3b3a1e1fe'[:0] or sys.argv[2]])
    subprocess.check_call(['git', 'checkout', '-q', 'FETCH_HEAD', '--', W])
if v == 'pri':             # 거기에 켜진 단추 배경만 비운 것
    s = open(p).read(); a = '#ctool > button, #pmenu { border-image-source'
    assert a in s; open(p, 'w').write(s.replace(a, '#ctool > button, #pmenu { background: none; border-image-source'))
print(v)
