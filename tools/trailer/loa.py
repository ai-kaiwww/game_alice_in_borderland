# Biến giọng thành tiếng loa trong thang, chạy sau loi.py.  python loa.py <thư mục làm việc> <kịch bản.json>
# loa = 1: tiếng loa hẳn. loa = 2: đầu câu là tiếng loa, cuối câu trong dần thành giọng thật.
import json, subprocess, sys
import numpy as np, soundfile as sf
W = sys.argv[1]
for l in json.load(open(sys.argv[2])):
    if not l.get('loa'): continue
    p = f"{W}/giong/x_{l['id']}.wav"; q = f"{W}/giong/_loa.wav"; x, sr = sf.read(p); r0 = np.sqrt((x ** 2).mean())
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', p, '-af', 'highpass=f=340,highpass=f=340,lowpass=f=3100,acompressor=threshold=0.06:ratio=5:attack=4:release=90,aecho=0.8:0.5:38|71:0.22|0.12', '-ar', str(sr), '-ac', '1', q], check=True)
    y = sf.read(q)[0][:len(x)]; y = np.pad(y, (0, len(x) - len(y))); y *= r0 / (np.sqrt((y ** 2).mean()) + 1e-9)
    if l['loa'] == 2: k = np.clip((np.arange(len(x)) / len(x) - .30) / .28, 0, 1); k = k * k * (3 - 2 * k); y = y * (1 - k) + x * k
    sf.write(p, y / max(1, np.abs(y).max() / .97), sr, subtype='PCM_16'); print(l['id'], 'loa', l['loa'])
