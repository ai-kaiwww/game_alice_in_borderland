#!/bin/zsh
# Quay trọn trailer, tách khỏi phiên làm việc: all.sh <thư mục làm việc> <nhạc.wav> <python> <ra.mp4> [số trang]
# Cảnh nào thiếu hoặc sai số khung thì quay lại (tối đa 3 vòng), đủ rồi tự trộn tiếng và ghép.
cd ${0:A:h}/../..; W=$1; MUS=$2; PY=$3; OUT=$4; NP=${5:-2}; mkdir -p $W/log $W/shots; rm -f $W/log/done.txt
thieu() { node -e 'const fs=require("fs"),{execFileSync:x}=require("child_process"),w=process.argv[1],L=JSON.parse(fs.readFileSync(w+"/len.json"));console.log(Object.keys(L).filter((k)=>{const m=`${w}/shots/${k}.mp4`;if(!fs.existsSync(m)||!fs.existsSync(`${w}/shots/${k}.wav`))return true;try{return +x("ffprobe",["-v","error","-count_packets","-select_streams","v","-show_entries","stream=nb_read_packets","-of","csv=p=0",m]).toString().replace(/\D/g,"")!==L[k]}catch{return true}}).join(","))' $W }
for i in 1 2 3; do T=$(thieu); [[ -z $T ]] && break; echo "vòng $i: $T"; node tools/trailer/render.mjs final $W $T $NP; done
T=$(thieu); [[ -n $T ]] && { echo "CÒN THIẾU $T" | tee $W/log/done.txt; exit 1; }
$PY tools/trailer/mix.py $W $MUS -14 && zsh tools/trailer/assemble.sh $W $OUT && echo "XONG $OUT" | tee $W/log/done.txt
