import re
def rep(path, shots):
    s=open(path,encoding='utf8').read()
    for a,new in shots:
        i=s.find('\n  S(%s,'%a)
        if i<0: print('MISS',a); continue
        j=min([k for k in (s.find('\n  S(',i+5),s.find('\n  // ====',i+5),s.find('\n  const ',i+5),s.find('\n  window.',i+5),s.find('\n})();',i+5)) if k>0])
        s=s[:i]+'\n'+new.strip('\n')+s[j:]
    open(path,'w',encoding='utf8').write(s)
