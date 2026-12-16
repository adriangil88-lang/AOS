#!/bin/bash
# barrido: cada ejército × cada REG × cada ENH × semillas; informa excepciones y si las opciones cambian el resultado
cd /home/claude/work/digital
for f in data/[0-9][0-9]_*.json; do n=$(basename $f | cut -c1-2); [ $n -lt 03 ] && continue
 python3 - "$f" "$n" "$1" <<'PY'
import json,sys,subprocess,os
d=json.load(open(sys.argv[1]));n=sys.argv[2];seed=sys.argv[3]
res={}
for kind,lst in (('REG',d['regiment']),('ENH',d['enh'])):
  for o in lst:
    e=dict(os.environ);e[kind]=o['n']
    r=subprocess.run(['node','engine/test_manual.js',n,seed],env=e,capture_output=True,text=True)
    if r.returncode:print(n,kind,o['n'],'ERROR',r.stderr.strip().splitlines()[0][:200]);continue
    res[(kind,o['n'])]=r.stdout.strip()
print(n,'distintos:',len(set(res.values())),'/',len(res))
PY
done
