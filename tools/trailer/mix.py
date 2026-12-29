# Trộn tiếng trailer: nhạc cắt theo cut.json + tiếng game thật của từng cảnh, đặt đúng khung hình.
# python mix.py <thư mục làm việc> <nhạc.wav> [độ to LUFS]   → <thư mục>/mix.wav
import json, os, re, subprocess, sys
import numpy as np
from scipy.io import wavfile
from scipy.ndimage import gaussian_filter1d, maximum_filter1d

W, MUSIC = sys.argv[1], sys.argv[2]
LUFS = float(sys.argv[3]) if len(sys.argv) > 3 else -14.0
SR, FPS = 48000, 60
LEN = json.load(open(f'{W}/len.json')); CUT = json.load(open(f'{W}/cut.json'))
N = sum(LEN.values()); T = int(round(N / FPS * SR))
db = lambda x: 10 ** (x / 20)

# mức tiếng game mong muốn (dB RMS) cho từng cảnh; cảnh không ghi thì là cảnh tả cảnh, chỉ cần nghe thoáng
BASE = -31.0
LOUD = {'a1': -21, 'a2': -21, 'a3': -29, 'a4': -26, 'b2': -26, 'b3': -26, 'b4': -25, 'b5': -26, 'b6': -26, 'c9': -25,
        'd2': -25, 'e1': -28, 'e2': -27, 'e3': -21, 'e4': -20, 'e5': -26, 'f1': -23, 'f2': -23, 'f3': -24, 'f4': -23, 'f5': -21,
        'f6': -18, 'f7': -21, 'f8': -18, 'f9': -26, 'g1': -22, 'g2': -24, 'g3': -27, 'z1': -33}
if os.path.exists(f'{W}/loud.json'): LOUD = json.load(open(f'{W}/loud.json'))  # bộ cảnh khác thì tự khai báo

# ---- nhạc: nối các đoạn, giao nhau 12 ms, tổng công suất không đổi
raw = wavfile.read(MUSIC)[1]; raw = raw.astype(np.float64) / (32768 if raw.dtype == np.int16 else 1)
if raw.ndim == 1: raw = np.stack([raw, raw], 1)
music = np.zeros((T + SR, 2)); h = int(.006 * SR); at = 0.0
for i, (a, b) in enumerate(CUT):
    joinA = i > 0 and abs(CUT[i - 1][1] - a) > 1e-3; joinB = i < len(CUT) - 1 and abs(CUT[i + 1][0] - b) > 1e-3
    s0 = int(round(a * SR)) - (h if joinA else 0); s1 = int(round(b * SR)) + (h if joinB else 0); seg = raw[max(0, s0):min(len(raw), s1)].copy()
    if joinA: seg[:2 * h] *= np.sin(np.linspace(0, np.pi / 2, 2 * h))[:, None]
    if joinB: seg[-2 * h:] *= np.cos(np.linspace(0, np.pi / 2, 2 * h))[:, None]
    p = int(round(at * SR)) - (h if joinA else 0); n = min(len(seg), len(music) - p); music[p:p + n] += seg[:n]; at += b - a
k = int(.012 * SR); music[:k] *= np.linspace(0, 1, k)[:, None]

# ---- tiếng game
game = np.zeros((T + 2 * SR, 2)); pos = 0; rep = []
for s, n in LEN.items():
    a = int(round(pos / FPS * SR)); pos += n; m = int(round(pos / FPS * SR)) - a; f = f'{W}/shots/{s}.wav'
    if not os.path.exists(f): rep.append(f'{s}: THIẾU'); continue
    x = wavfile.read(f)[1].astype(np.float64) / 32768; r = 20 * np.log10(np.sqrt((x[:m] ** 2).mean()) + 1e-9)
    tail = int((.45 if LOUD.get(s, BASE) > -23 else .18) * SR); x = x[:m + tail].copy(); g = np.clip(LOUD.get(s, BASE) - r, -14, 16); x *= db(g)
    q = int(.008 * SR); x[:q] *= np.linspace(0, 1, q)[:, None]; e = len(x) - m
    if e > 0: x[m:] *= (np.linspace(1, 0, e) ** 2)[:, None]
    x = x[:len(game) - a]; game[a:a + len(x)] += x; rep.append(f'{s}:{r:.0f}{g:+.0f}')
print('tiếng game (gốc + thêm, dB):', ' '.join(rep))

# ---- nhạc nhường khi tiếng game mạnh, tối đa khoảng 4,5 dB
env = gaussian_filter1d(maximum_filter1d(np.abs(game).max(1)[::48], 31), 22); duck = 1 - .40 * np.clip((env - .13) / .34, 0, 1); duck = np.interp(np.arange(len(game)), np.arange(len(duck)) * 48, duck)[:, None]
music = np.vstack([music, np.zeros((SR, 2))])[:len(game)]

def master(gain):
    y = ((music * duck * db(-1.0) + game) * gain)[:T]; fo = int(1.15 * SR); y[-fo:] *= (np.cos(np.linspace(0, np.pi / 2, fo)) ** 1.5)[:, None]
    pk = maximum_filter1d(np.abs(y).max(1), 481); lim = gaussian_filter1d(np.minimum(1, db(-2.2) / np.maximum(pk, 1e-6)), 110); return y * lim[:, None], lim
def loud(y):
    wavfile.write(f'{W}/mix.wav', SR, (np.clip(y, -1, 1) * 32767).astype(np.int16)); o = subprocess.run(['ffmpeg', '-hide_banner', '-i', f'{W}/mix.wav', '-af', 'ebur128=peak=true', '-f', 'null', '-'], capture_output=True, text=True).stderr
    return float(re.findall(r'I:\s+(-?[\d.]+) LUFS', o)[-1]), float(re.findall(r'Peak:\s+(-?[\d.]+) dBFS', o)[-1]), float(re.findall(r'LRA:\s+(-?[\d.]+) LU', o)[-1])
g = db(-6)
for _ in range(6):
    y, lim = master(g); I, P, R = loud(y); print(f'I {I} LUFS, đỉnh {P} dB, LRA {R}, giảm đỉnh nhiều nhất {20 * np.log10(lim.min()):.1f} dB')
    if abs(I - LUFS) < .15: break
    g *= db(LUFS - I)
print('dài', len(y) / SR, 's,', N, 'khung')
