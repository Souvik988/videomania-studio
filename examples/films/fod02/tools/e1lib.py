def sub(p, L):
    s = open(p, encoding='utf8').read()
    for a, b in L:
        assert a in s, (p, a[:80])
        s = s.replace(a, b)
    open(p, 'w', encoding='utf8').write(s)

