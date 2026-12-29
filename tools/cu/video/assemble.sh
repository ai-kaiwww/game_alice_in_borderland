#!/bin/zsh
cd ${0:A:h}; ./venv/bin/python -c "
import json;L=json.load(open('len.json'));open('list.txt','w').write(''.join(f\"file 'shots/{k}.mp4'\n\" for k in L))"
./venv/bin/python mix.py && ffmpeg -hide_banner -i mix.wav -af ebur128=peak=true -f null - 2>&1 | grep -E "I:|Peak:|LRA:" | tail -3
ffmpeg -v error -y -f concat -safe 0 -i list.txt -i mix.wav -map 0:v -map 1:a -c:v h264_videotoolbox -profile:v high -b:v 24M -maxrate 34M -bufsize 48M -g 120 -pix_fmt yuv420p -colorspace bt709 -color_primaries bt709 -color_trc bt709 -color_range tv -c:a aac -b:a 320k -movflags +faststart -shortest out.mp4
ffprobe -v error -show_entries format=duration,size -show_entries stream=codec_name,width,height,r_frame_rate,nb_frames -of compact out.mp4
