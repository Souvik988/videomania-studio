#!/usr/bin/env bash
# bash tools/render.sh <film seconds> [part numbers, e.g. 34]   renders 42 s parts into out/
cd "$(dirname "$0")/.."; mkdir -p out; D=${1:?film length in seconds}; n=$(python3 -c "import math;print(math.ceil($D/42))" 2>/dev/null || python -c "import math;print(math.ceil($D/42))"); : > out/list.txt
for i in $(seq 1 $n); do a=$(( (i-1)*42 )); b=$(awk -v d=$D -v i=$i 'BEGIN{e=i*42;print (e<d)?e:d}'); echo "file 'p$i.mp4'" >> out/list.txt
  if [ -z "$2" ] || [[ "$2" == *$i* ]]; then node tools/shoot.mjs video film.html out/p$i.mp4 $a $b 30 | grep -E "DRAW|done|FAIL|error"; fi; done
