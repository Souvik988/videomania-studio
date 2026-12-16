#!/usr/bin/env bash
# usage: ./snap.sh <name> "<times>" [scene,scene]  — builds (only those scenes), snapshots, prints engine errors
cd "$(dirname "$0")"; node build.mjs "${3:-all}" | tail -1
npm_config_prefer_online=true node ~/.claude/skills/hyperframes/scripts/plugin-cli.mjs snapshot --at "$2" --no-end -o snaps/$1 . > .snap-$1.log 2>&1
grep -aE "G3 |\[T3\]|SyntaxError|TypeError|ReferenceError|Error:" .snap-$1.log | sort | uniq -c | head -12; ls snaps/$1 2>/dev/null | head -40 | tr '\n' ' '
