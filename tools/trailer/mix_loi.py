# Trộn video có lồng tiếng: lời đọc + nhạc tự soạn (tự nhỏ lại khi có lời) + tiếng game.  python mix_loi.py <thư mục làm việc> [LUFS]
# Đọc len.json, loud.json, loi.json, giong/x_<câu>.wav, nhac.wav, shots/*.wav → mix.wav
import json, os, re, subprocess, sys
import numpy as np, soundfile as sf
from scipy.ndimage import gaussian_filter1d, maximum_filter1d
from tron import SR, db, duck, film, limit
W = sys.argv[1]; LUFS = float(sys.argv[2]) if len(sys.argv) > 2 else -14.0; J = lambda n: json.load(open(f'{W}/{n}.json')); LEN, LOUD, LOI = J('len'), J('loud'), J('loi'); N = sum(LEN.values()); T = round(N / 60 * SR); voc = np.zeros((T + 3 * SR, 2)); game = np.zeros_like(voc)
for q in LOI:
    x = sf.read(f"{W}/giong/x_{q['id']}.wav")[0]; k = q['id'][0]; y = film(x, warm={'n': 1.05, 'a': .9}.get(k, .8), room={'n': .07, 'x': .34}.get(k, .17)); g = {'n': 0, 'x': 0.5}.get(k, -.6)
    if q.get('la'): d = int(.017 * SR); y[d:] += y[:-d].copy() * db(-8)  # giọng của bản sao: hơi dày lên, nghe lạ
    y = y * db(g); p = q.get('pan', 0); y[:, 0] *= min(1, 1 - p); y[:, 1] *= min(1, 1 + p); a = round(q['t'] * SR); n = min(len(y), len(voc) - a); voc[a:a + n] += y[:n]
pos = 0; rep = []
for s, n in LEN.items():
    a = round(pos / 60 * SR); pos += n; m = round(pos / 60 * SR) - a; f = f'{W}/shots/{s}.wav'
    if not os.path.exists(f): rep.append(f'{s}: THIẾU'); continue
    x = sf.read(f)[0]; r = 20 * np.log10(np.sqrt((x[:m] ** 2).mean()) + 1e-9); x = x[:m + int((.45 if LOUD[s] > -23 else .18) * SR)].copy(); g = np.clip(LOUD[s] - r, -14, 16); x *= db(g); q = int(.008 * SR); x[:q] *= np.linspace(0, 1, q)[:, None]; e = len(x) - m
    if e > 0: x[m:] *= (np.linspace(1, 0, e) ** 2)[:, None]
    x = x[:len(game) - a]; game[a:a + len(x)] += x; rep.append(f'{s}:{r:.0f}{g:+.0f}')
print(' '.join(rep)); mus = sf.read(f'{W}/nhac.wav')[0]; mus = np.vstack([mus, np.zeros((len(voc), 2))])[:len(voc)]; e = gaussian_filter1d(maximum_filter1d(np.abs(game).max(1)[::48], 31), 22); d2 = np.interp(np.arange(len(voc)), np.arange(len(e)) * 48, 1 - .34 * np.clip((e - .13) / .34, 0, 1))[:, None]; dk = duck(voc, 8.5)
def ra(gain):
    y = ((mus * dk * d2 * db(-1.5) + game * dk ** .45 + voc * db(4.5)) * gain)[:T]; fo = int(.7 * SR); y[-fo:] *= (np.cos(np.linspace(0, np.pi / 2, fo)) ** 1.5)[:, None]; y = limit(y, -2.2); sf.write(f'{W}/mix.wav', y, SR, 'PCM_16'); o = subprocess.run(['ffmpeg', '-hide_banner', '-i', f'{W}/mix.wav', '-af', 'ebur128=peak=true', '-f', 'null', '-'], capture_output=True, text=True).stderr; return [float(re.findall(p, o)[-1]) for p in (r'I:\s+(-?[\d.]+) LUFS', r'Peak:\s+(-?[\d.]+) dBFS', r'LRA:\s+(-?[\d.]+) LU')], y
g = db(-3)
for _ in range(6):
    (I, P, R), y = ra(g); print(f'I {I} LUFS, đỉnh {P} dB, LRA {R}')
    if abs(I - LUFS) < .15: break
    g *= db(LUFS - I)
b = mus[:T] * dk[:T] * db(-1.5) + game[:T] * dk[:T] ** .45; v = voc[:T] * db(4.5); L = []
for q in LOI: a, z = round(q['t'] * SR), min(T, round((q['t'] + q['d']) * SR)); L.append((20 * np.log10(np.sqrt((v[a:z] ** 2).mean()) / (np.sqrt((b[a:z] ** 2).mean()) + 1e-9)), q['id']))
print('lời to hơn nền (dB):', ' '.join(f'{i}:{x:.0f}' for x, i in L), '| thấp nhất', '%.1f' % min(L)[0])
