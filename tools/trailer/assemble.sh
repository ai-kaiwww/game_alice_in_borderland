#!/bin/zsh
# Ghép trailer: assemble.sh <thư mục làm việc> <ra.mp4>   (cần đủ shots/*.mp4 và mix.wav)
set -e; W=$1; OUT=$2; [[ -e $OUT ]] && { echo "đã có $OUT, không ghi đè"; exit 1; }
node -e 'const fs=require("fs"),w=process.argv[1],L=JSON.parse(fs.readFileSync(w+"/len.json"));fs.writeFileSync(w+"/list.txt",Object.keys(L).map((k)=>`file ${"\x27"}${w}/shots/${k}.mp4${"\x27"}\n`).join(""))' $W
ffmpeg -v error -f concat -safe 0 -i $W/list.txt -i $W/mix.wav -map 0:v -map 1:a -c:v h264_videotoolbox -profile:v high -b:v 26M -maxrate 40M -bufsize 60M -g 120 -pix_fmt yuv420p -colorspace bt709 -color_primaries bt709 -color_trc bt709 -color_range tv -c:a aac -b:a 320k -movflags +faststart $OUT
ffprobe -v error -count_frames -select_streams v -show_entries stream=codec_name,width,height,r_frame_rate,nb_read_frames,color_space,color_range -of default=nw=1 $OUT; ffprobe -v error -show_entries format=duration,size -of default=nw=1 $OUT
