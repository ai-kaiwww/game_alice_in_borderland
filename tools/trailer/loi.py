# Chỉnh nhịp lời đọc và canh phụ đề theo tiếng.  python loi.py <thư mục làm việc> <kịch bản.json>
# giong/<câu>.wav → giong/x_<câu>.wav (đã đổi tốc độ, giữ cao độ) và giong/dai.json {câu: {d, phu: [[từ, tới, chữ]]}}
import json, re, subprocess, sys
import numpy as np, soundfile as sf
W = sys.argv[1]; L = json.load(open(sys.argv[2])); O = {}
for l in L:
    a, b = f"{W}/giong/{l['id']}.wav", f"{W}/giong/x_{l['id']}.wav"; k = l.get('nhanh', 1.0); subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', a, '-af', f'atempo={k}', '-ar', '48000', '-ac', '1', b], check=True); x, sr = sf.read(b); d = len(x) / sr
    e = np.sqrt(np.convolve(x ** 2, np.ones(1440) / 1440, 'same')); C = l.get('chu', l['text']).split('|'); n = [max(1, len(re.sub('<[^>]+>', '', c).split())) for c in C]; cut = [0.0]
    for i in range(1, len(C)):  # chỗ ngắt: ước theo số tiếng, rồi dời về khe lặng gần nhất
        t = d * sum(n[:i]) / sum(n); w = .42; s0, s1 = int(max(cut[-1] + .15, t - w) * sr), int(min(d - .1, t + w) * sr); T = np.arange(s0, s1); cut.append(float(T[np.argmin(e[s0:s1] / e.max() + .22 * np.abs(T / sr - t))] / sr))
    v = e[::sr // 30]; v = np.clip(v / (np.percentile(v, 92) + 1e-6), 0, 1.15)  # độ to 30 lần/giây: miệng há theo
    cut.append(d); O[l['id']] = {'d': round(d, 3), 'env': [round(float(q), 2) for q in v], 'phu': [[round(cut[i], 3), round(cut[i + 1] + (.12 if i == len(C) - 1 else 0), 3), c.strip()] for i, c in enumerate(C)]}
json.dump(O, open(f'{W}/giong/dai.json', 'w'), ensure_ascii=False); print({k: v['d'] for k, v in O.items()})
