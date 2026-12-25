import re, sys
p = 'recstudio/app/src/main/assets/web/css/app.css'; L = open(p).read().split('\n'); v = sys.argv[1]
def strip(x):
    x = re.sub(r'background: linear-gradient\([^;]*?\) center / calc\(100% - \d+px\) calc\(100% - \d+px\) no-repeat;', 'background: none;', x)
    return re.sub(r'background-image: linear-gradient\([^;]*\); (border-image)', r'\1', x)
big = ('.pedal { --pt', '.range::-webkit', '.eqt {', '.mx {')
out = [strip(x) if v == 'a' or (v == 'b' and x.startswith(big)) else x for x in L]
open(p, 'w').write('\n'.join(out)); print(v, sum(a != b for a, b in zip(L, out)), 'lines')
