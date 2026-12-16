def sub(p,L):
    s=open(p,encoding='utf8').read()
    for a,b in L:
        if a not in s: print('MISS',a[:90]); continue
        s=s.replace(a,b,1)
    open(p,'w',encoding='utf8').write(s)
