#!/bin/bash
# 平行建置多個角色：bash many.sh "--nobake" seven neon ...
F="$1"; shift; for c in "$@"; do "/c/Program Files/Blender Foundation/Blender 5.2/blender.exe" -b -t 3 --factory-startup --python chars.py -- $c $F > out/log_$c.txt 2>&1 & done; wait
for c in "$@"; do echo "$c: $(grep -E 'Error|TRI |RESULT|DONE' out/log_$c.txt | tr '\n' ' ' | cut -c1-330)"; done
