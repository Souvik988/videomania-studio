"""literal replacements, all or nothing: python tools/sub.py edits.txt
edits.txt: blocks of  @@ path  /  <<<  old  ===  new  >>>"""
import sys, re
txt = open(sys.argv[1], encoding='utf8').read()
path = None; files = {}; bad = 0
for m in re.finditer(r'^@@ (.+)$|^<<<\n(.*?)\n===\n(.*?)\n?>>>$', txt, re.M | re.S):
    if m.group(1):
        path = m.group(1).strip(); files.setdefault(path, open(path, encoding='utf8').read()); continue
    a, b = m.group(2), m.group(3)
    n = files[path].count(a)
    if n < 1: print('MISSING', path, a[:90]); bad += 1; continue
    files[path] = files[path].replace(a, b)
if bad: sys.exit('nothing written')
for p, s in files.items(): open(p, 'w', encoding='utf8').write(s)
print('ok', list(files))
