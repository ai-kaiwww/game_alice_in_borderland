#!/bin/zsh
# Xuất file đăng TikTok từ các cảnh đã quay: tiktok.sh <thư mục làm việc> <ra.mp4> [30|60]
# 30 hình/giây (mặc định): trộn từng cặp khung 60 thành một khung nên chuyển động có vệt nhoè tự nhiên, TikTok khỏi phải tự bỏ khung.
# Bitrate vừa phải và đều, mỗi giây một khung khoá, không khung B, đầu file để trước: tải nhanh, giải mã nhẹ ở lần xem đầu.
set -e; W=$1; OUT=$2; FPS=${3:-30}; [[ -e $OUT ]] && { echo "đã có $OUT, không ghi đè"; exit 1; }
CUT=$(node -e 'const L=Object.values(JSON.parse(require("fs").readFileSync(process.argv[1]+"/len.json")));let q=0;console.log(L.map((n)=>(q+=n)).flatMap((n)=>[n-1,n]).map((n)=>`eq(n\\,${n})`).join("+")||"0")' $W) # chỗ đổi cảnh: không trộn hai cảnh vào nhau (tools/trailer/cuts.py để đo lại)
if [[ $FPS == 30 ]]; then VF="tblend=all_mode=average:enable='not($CUT)',select='mod(n\,2)',setpts=N/(30*TB),fps=30"; BR=10M; MX=12M; BF=12M; G=30; else VF="fps=60"; BR=14M; MX=17M; BF=17M; G=60; fi
ffmpeg -v error -f concat -safe 0 -i $W/list.txt -i $W/mix.wav -map 0:v -map 1:a -vf "$VF,format=yuv420p" -c:v libx264 -preset slow -profile:v high -level 4.2 -b:v $BR -maxrate $MX -bufsize $BF -g $G -keyint_min $G -sc_threshold 0 -bf 0 -colorspace bt709 -color_primaries bt709 -color_trc bt709 -color_range tv -c:a aac -b:a 192k -ar 48000 -movflags +faststart -video_track_timescale $((FPS * 1000)) $OUT
ffprobe -v error -count_frames -select_streams v -show_entries stream=codec_name,profile,width,height,r_frame_rate,avg_frame_rate,nb_read_frames,has_b_frames,bit_rate -of default=nw=1 $OUT; ffprobe -v error -show_entries format=duration,size -of default=nw=1 $OUT
