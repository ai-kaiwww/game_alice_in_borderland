#!/bin/zsh
# sheet.sh out.jpg id id … : mỗi cảnh một hàng 6 ảnh
out=$1; shift; a=(); for i in $@; do for k in 0 1 2 3 4 5; do a+=(pv/${i}_$k.jpg); done; done
node ../tools/sheet.mjs $out 6 420 $a
