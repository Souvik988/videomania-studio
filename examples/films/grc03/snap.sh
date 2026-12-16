#!/usr/bin/env bash
# usage: ./snap.sh <name> <times>  — fills missing scenes with placeholders, snapshots, removes the placeholders again
shopt -s nullglob; cd "$(dirname "$0")"; added=()
for f in .ph/*.html; do b=$(basename $f); [ -f compositions/$b ] || { cp $f compositions/$b; added+=(compositions/$b); }; done
node ~/.claude/skills/hyperframes/scripts/plugin-cli.mjs snapshot --at "$2" --no-end -o snaps/$1 . > .snap.log 2>&1; grep -aE "G3 |\[T3\]|SyntaxError|TypeError|ReferenceError" .snap.log | sort | uniq -c | head -12
for f in "${added[@]}"; do rm -f "$f"; done
