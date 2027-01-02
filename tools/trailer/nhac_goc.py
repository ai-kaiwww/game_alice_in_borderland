# Dùng bài nhạc có sẵn (cắt theo cut.json) thay nhạc tự soạn.  python nhac_goc.py <thư mục làm việc> <nhạc.wav> [LUFS của nền, mặc định -24]  → nhac.wav
import json, os, re, subprocess, sys
import numpy as np, soundfile as sf
W, MUSIC = sys.argv[1], sys.argv[2]; LV = float(sys.argv[3]) if len(sys.argv) > 3 else -24.0; J = lambda n: json.load(open(f'{W}/{n}.json'))
raw, SR = sf.read(MUSIC, always_2d=True); raw = raw if raw.shape[1] == 2 else np.repeat(raw[:, :1], 2, 1); assert SR == 48000, SR
T = round(sum(J('len').values()) / 60 * SR); CUT = J('cut'); out = np.zeros((T + SR, 2)); h = int(.006 * SR); at = 0.0
for i, (a, b) in enumerate(CUT):
    A = i > 0 and abs(CUT[i - 1][1] - a) > 1e-3; Z = i < len(CUT) - 1 and abs(CUT[i + 1][0] - b) > 1e-3
    seg = raw[max(0, round(a * SR) - (h if A else 0)):round(b * SR) + (h if Z else 0)].copy()
    if A: seg[:2 * h] *= np.sin(np.linspace(0, np.pi / 2, 2 * h))[:, None]
    if Z: seg[-2 * h:] *= np.cos(np.linspace(0, np.pi / 2, 2 * h))[:, None]
    p = round(at * SR) - (h if A else 0); n = min(len(seg), len(out) - p); out[p:p + n] += seg[:n]; at += b - a
k = int(.012 * SR); out[:k] *= np.linspace(0, 1, k)[:, None]; f = f'{W}/nhac.wav'
if os.path.exists(f) and not os.path.exists(f'{W}/nhac_tu_soan.wav'): os.rename(f, f'{W}/nhac_tu_soan.wav')
def lufs(): return float(re.findall(r'I:\s+(-?[\d.]+) LUFS', subprocess.run(['ffmpeg', '-hide_banner', '-i', f, '-af', 'ebur128', '-f', 'null', '-'], capture_output=True, text=True).stderr)[-1])
sf.write(f, out[:T], SR, 'FLOAT'); I = lufs(); out *= 10 ** ((LV - I) / 20); sf.write(f, out[:T], SR, 'FLOAT'); print(f'nhạc {at:.1f}s / clip {T / SR:.1f}s, gốc {I} LUFS → nền {lufs()} LUFS')
