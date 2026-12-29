#!/bin/zsh
# shots.sh <tên> "<types>" "<views>" giờ độ-cao : chụp song song rồi ghép
cd /private/tmp/claude-501/s/601332860727/scratchpad/tools; mkdir -p ../o/$1; node car.mjs ../o/$1/ $2 $3 ${4:-14} ${5:-1} $6 2>&1 | cut -c1-900
f=(); for t in ${(s:,:)2}; do for v in ${(s:,:)3}; do f+=../o/$1/${t}_$v.jpg; done; done; node sheet.mjs ../o/$1.jpg ${7:-2} ${8:-960} $f
