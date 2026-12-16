#!/usr/bin/env bash
# ./qa.sh s02 "0.1,0.5,1.2" [cols] — local scene times → contact sheet in the scratchpad
cd "$(dirname "$0")"
abs=$(node -e "import('./plan.mjs').then(m=>{const s=m.scenes.find(x=>x[0]==='$1');console.log('$2'.split(',').map(t=>(s[1]+ +t).toFixed(3)).join(','))})")
rm -rf "snaps/$1"; ./snap.sh "$1" "$abs" "$1" 2>&1 | grep -i "error\|G3 " | cut -c1-600
python tools/shrink.py "$1" "${3:-5}" >/dev/null; cp "snaps/$1.jpg" "$HOME/AppData/Local/Temp/claude/s/692856712931/scratchpad/$1.jpg"
