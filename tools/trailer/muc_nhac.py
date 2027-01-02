# Đưa nhac.wav về một độ to cố định để lời đọc luôn nổi.  python muc_nhac.py <thư mục làm việc> [LUFS, mặc định -21]
import re, subprocess, sys
import soundfile as sf
f = sys.argv[1] + '/nhac.wav'; LV = float(sys.argv[2]) if len(sys.argv) > 2 else -21.0; x, sr = sf.read(f)
I = float(re.findall(r'I:\s+(-?[\d.]+) LUFS', subprocess.run(['ffmpeg', '-hide_banner', '-i', f, '-af', 'ebur128', '-f', 'null', '-'], capture_output=True, text=True).stderr)[-1]); sf.write(f, x * 10 ** ((LV - I) / 20), sr, 'FLOAT'); print('nhạc', I, '→', LV, 'LUFS')
