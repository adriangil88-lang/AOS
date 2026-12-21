#!/bin/bash
# uso: cycle.sh NNN "texto de auditoría"
cd /home/claude/work/digital
for s in 4 5 6; do echo "seed$s viol=$(node tools/oracle3.js $s 1 2>&1 | grep -c 'esperado\|VIOL')"; done
node tools/audit.js 20 70$RANDOM 2>&1 | tail -1
echo "oracle4 $(node tools/oracle4.js 400 $RANDOM 12 2>&1 | tail -1)"
echo "oracle5 $(node tools/oracle5.js 2>&1 | head -1)"
PREV=$(grep -o "aos-v[0-9]*" ui/sw.js | head -1 | sed 's/aos-v//'); NEW=$(printf "%03d" $1)
sed -i "s/aos-v$PREV/aos-v$NEW/" ui/sw.js; node ui/build.js >/dev/null
printf "\n## v$NEW — oráculo\n%s\n" "$2" >> AUDITORIA_FRASES.md
for d in engine ui tools; do cp -r $d/. /home/claude/aos/digital/$d/; done; cp PROGRESO.md AUDITORIA_FRASES.md data_maps.json /home/claude/aos/digital/ 2>/dev/null
cd /home/claude/aos && git add -A digital && git commit -qm "Oraculo v$NEW" && git pull -q --rebase origin main 2>&1|tail -1; git push -q origin main 2>&1 | grep -v -e moved -e AOS.git; git log --oneline | head -1
