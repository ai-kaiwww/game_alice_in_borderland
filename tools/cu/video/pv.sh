#!/bin/zsh
# pv.sh out.jpg ids : dựng thử + ghép ảnh
timeout 100 node render.mjs preview $2 3; ./sheet.sh $1 ${(s:,:)2}
