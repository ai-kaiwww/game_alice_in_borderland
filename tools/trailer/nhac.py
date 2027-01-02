# Nhạc nền tự soạn cho video của VẮNG: mọi tiếng đều sinh bằng toán, không dùng mẫu thu hay bản nhạc nào có sẵn.
# python nhac.py <nhac.json> <ra.wav>
# nhac.json: {"bpm": 100, "seed": 7, "parts": [["ten", so_o_nhip], ...]}   ten: mo | ke | luat | soi | nghi | lang | no | ket | den
import json, sys
import numpy as np
from scipy.io import wavfile
from scipy.signal import butter, sosfilt, fftconvolve

SR = 48000
P = json.load(open(sys.argv[1])); BPM = P.get('bpm', 100); B = 60 / BPM; BAR = 4 * B
rng = np.random.default_rng(P.get('seed', 7))
T = sum(n for _, n in P['parts']) * BAR; N = int((T + 6) * SR)
db = lambda x: 10 ** (x / 20)
hz = lambda n: 440 * 2 ** ((n - 69) / 12)
bus = {k: np.zeros((N, 2)) for k in ('low', 'mid', 'hit', 'wet')}

def flt(x, kind, f, order=2): return sosfilt(butter(order, np.array(f) / (SR / 2), kind, output='sos'), x, axis=0)
def put(b, x, t, g=1.0, pan=0.0, wet=0.0):
    if x.ndim == 1: a = (pan + 1) * np.pi / 4; x = np.stack([x * np.cos(a), x * np.sin(a)], 1) * 1.2
    i = int(t * SR)
    if i < 0: x = x[-i:]; i = 0
    x = x[:max(0, N - i)] * g; bus[b][i:i + len(x)] += x
    if wet: bus['wet'][i:i + len(x)] += x * wet
def tt(d): return np.arange(int(d * SR)) / SR

# ---- nhạc cụ
def kick(d=.5, f0=118, f1=41):
    t = tt(d); f = f1 + (f0 - f1) * np.exp(-t * 34); x = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 7.5); return np.tanh(x * 1.9) * .8 + .12 * np.exp(-t * 420) * rng.standard_normal(len(t))
def heart():
    a = kick(.42, 70, 38) * .9; b = kick(.36, 62, 36) * .6; x = np.zeros(int(.8 * SR)); x[:len(a)] += a; i = int(.21 * SR); x[i:i + len(b)] += b; return flt(x, 'low', 170)
def drum(f=62, d=1.5, hard=1.0):  # trống lớn: vài mode của mặt da + tiếng dùi
    t = tt(d); x = sum(a * np.sin(2 * np.pi * (f * r * t + .55 * (1 - np.exp(-t * 26)) * 1.0) + p) * np.exp(-t * k) for r, a, k, p in ((1, 1, 3.6, 0), (1.59, .5, 5.4, .7), (2.14, .33, 7.2, 1.9), (2.65, .2, 9.5, .3)))
    n = flt(rng.standard_normal(len(t)), 'band', [180, 2600]) * np.exp(-t * 38) * .55 * hard; return np.tanh((x + n) * 1.25) * .8
def tick(f=2300, d=.05): t = tt(d); return (np.sin(2 * np.pi * f * t) * .6 + np.sin(2 * np.pi * f * 1.52 * t) * .3) * np.exp(-t * 145) + flt(rng.standard_normal(len(t)), 'high', 5200) * np.exp(-t * 330) * .35
def bell(n, d=4.2, g=1):  # phím ngân: chồng vài hoạ âm lệch nhẹ, đánh mềm
    t = tt(d); f = hz(n); x = sum(a * np.sin(2 * np.pi * f * r * t) * np.exp(-t * k) for r, a, k in ((1, 1, 1.25), (2.001, .42, 2.1), (3.004, .16, 3.4), (4.012, .10, 4.8), (5.43, .05, 7))); return x * (1 - np.exp(-t * 420)) * .5 * g
def strings(ns, d, bright=900, att=.9, rel=1.1, trem=0):
    t = tt(d + rel); L = np.zeros(len(t)); R = np.zeros(len(t))
    for n in ns:
        for k in range(5):
            f = hz(n) * 2 ** (rng.normal(0, 5.5) / 1200); vib = 1 + .0022 * np.sin(2 * np.pi * (4.7 + rng.random() * .8) * t + rng.random() * 6); ph = np.cumsum(f * vib) / SR + rng.random(); s = 2 * (ph % 1) - 1; p = rng.random(); L += s * np.cos(p * np.pi / 2); R += s * np.sin(p * np.pi / 2)
    x = np.stack([L, R], 1) / (len(ns) * 3.2); x = flt(flt(x, 'low', bright), 'high', 90); e = np.minimum(1, t / att) * np.minimum(1, np.maximum(0, (d + rel - t) / rel)); e = e ** 1.4
    if trem: e = e * (.55 + .45 * np.abs(np.sin(np.pi * trem * t)))
    return x * e[:, None]
def brass(n, d=2.6):  # tiếng gầm trầm: răng cưa chồng quãng tám, lọc mở ra rồi khép lại
    t = tt(d); x = sum(a * (2 * ((np.cumsum(np.full(len(t), hz(n + o) * (1 + c))) / SR) % 1) - 1) for o, a, c in ((0, 1, 0), (0, .8, .004), (-12, 1, -.002), (7, .35, .002), (12, .3, .003))); lo = flt(x, 'low', 260); hi = flt(x, 'low', 1500); m = np.exp(-((t - .22) / .42) ** 2); e = (1 - np.exp(-t * 26)) * np.exp(-t * 1.45); return np.tanh((lo + hi * m * .55) * .62) * e
def rise(d, f0=240, f1=5200):
    t = tt(d); n = rng.standard_normal(len(t)); out = np.zeros(len(t)); K = 24
    for k in range(K):
        a, b = int(k / K * len(t)), int((k + 1) / K * len(t)); f = f0 * (f1 / f0) ** ((k + .5) / K); w0 = max(0, a - 900); s = flt(n[w0:b], 'band', [f * .72, min(f * 1.35, 21000)]); out[a:b] = s[a - w0:]
    return out * (t / d) ** 2.3
def boom(d=3.4): t = tt(d); f = 33 + 50 * np.exp(-t * 11); return np.tanh(np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 1.45) * 1.6) * .9
def bass(n, d): t = tt(d); f = hz(n); s = 2 * ((f * t) % 1) - 1; x = flt(s, 'low', 330) + .7 * np.sin(2 * np.pi * f * t); return x * (1 - np.exp(-t * 260)) * np.exp(-t * 5.2) * .55

if P.get('em'):  # chế độ êm: không răng cưa, không rung nhanh, không hai nốt kề nhau đánh nhau
    def brass(n, d=2.6): t = tt(d); f = hz(n); x = sum(a * np.sin(2 * np.pi * f * k * t) for k, a in ((1, 1), (2, .42), (3, .16), (4, .06))); return x * (1 - np.exp(-t * 9)) * np.exp(-t * 1.5) * .8
    def kick(d=.5, f0=118, f1=41): t = tt(d); f = f1 + (min(f0, 90) - f1) * np.exp(-t * 26); return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 7.5) * (1 - np.exp(-t * 500)) * .7
    def drum(f=62, d=1.5, hard=1.0): t = tt(d); x = sum(a * np.sin(2 * np.pi * f * r * t + p) * np.exp(-t * k) for r, a, k, p in ((1, 1, 3.8, 0), (1.59, .32, 6.5, .7), (2.14, .14, 9, 1.9))); return flt(x + flt(rng.standard_normal(len(t)), 'band', [180, 1100]) * np.exp(-t * 40) * .3 * hard, 'low', 900) * (1 - np.exp(-t * 400)) * .62
    def boom(d=3.4): t = tt(d); f = 33 + 50 * np.exp(-t * 11); return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 1.6) * .8
    def bass(n, d): t = tt(d * 1.5); f = hz(n); x = np.sin(2 * np.pi * f * t) + .30 * np.sin(4 * np.pi * f * t) * np.exp(-t * 6); return x * (1 - np.exp(-t * 90)) * np.exp(-t * 5.0) * .6
    def strings(ns, d, bright=900, att=.9, rel=1.1, trem=0):
        if list(ns) == [81, 82]: ns = [69, 76]
        t = tt(d + rel); L = np.zeros(len(t)); R = np.zeros(len(t))
        for n in ns:
            for k in range(3):
                f = hz(n) * 2 ** (rng.normal(0, 3) / 1200); ph = 2 * np.pi * f * t + rng.random() * 6; q = np.sin(ph) + .22 * np.sin(2 * ph) + .07 * np.sin(3 * ph); a = rng.random() * np.pi / 2; L += q * np.cos(a); R += q * np.sin(a)
        e = (np.minimum(1, t / max(att, .25)) * np.minimum(1, np.maximum(0, (d + rel - t) / rel))) ** 1.4; return np.stack([L, R], 1) / (len(ns) * 2.6) * e[:, None]
    _don = rise
    def rise(d, f0=240, f1=5200): return _don(d, 180, 1500) * .6

# ---- bài: Rê thứ, bốn hợp âm; câu nhạc năm nốt của riêng VẮNG (Rê, La, Son thăng, La, Fa)
CH = [[38, 50, 57, 62, 65], [34, 46, 53, 58, 65], [31, 43, 50, 58, 62], [33, 45, 52, 56, 61]]
MOTIF = [(0, 74), (1, 81), (1.5, 80), (2, 81), (3, 77)]
if P.get('em'): MOTIF = [(0, 74), (1, 81), (1.5, 86), (2, 81), (3, 69)]  # bỏ hai nốt kề nhau (81, 80): cùng ngân thì đánh nhau 50 lần mỗi giây, nghe rè
def drone(t, d, g=.5):
    q = tt(d); x = np.sin(2 * np.pi * hz(26) * q) + .5 * np.sin(2 * np.pi * hz(38) * q * 1.001) + .25 * flt(rng.standard_normal(len(q)), 'band', [70, 210]); e = np.minimum(1, q / 1.4) * np.minimum(1, (d - q) / 1.2); put('low', np.sin(2 * np.pi * hz(38) * q) * e * .5 if P.get('em') else x * e * .5, t, g * (.22 if P.get('em') else .36))
def motif(t, g=.42, up=0, every=1):
    for k, (b, n) in enumerate(MOTIF):
        if k % every == 0: put('mid', bell(n + up), t + b * B, g * (1 if k != 2 else .8), [-.35, .3, -.1, .35, 0][k], .75)
def ticks(t, g=.20, per=2):
    for i in range(4 * per): put('hit', tick(2250 if i % per == 0 else 1840), t + i * B / per, g * (1 if i % per == 0 else .55), .45 if i % 2 else -.45, .12)

t = 0.0; bar = 0; mark = []
for name, n in P['parts']:
    mark.append([name, round(t, 3)]); d = n * BAR
    if name == 'mo':  # cú đánh mở màn, rồi hụt xuống còn tiếng tích tắc
        put('low', boom(), t, .95, 0, .1); put('hit', drum(58, 1.8), t, .8, 0, .5); put('mid', brass(38), t, .50, 0, .55); drone(t, d, .5)
    elif name == 'no':
        put('low', boom(4.2), t, 1.0, 0, .1); put('hit', drum(54, 2), t, .95, 0, .6); put('mid', brass(38, 3.4), t, .66, 0, .6)
    elif name != 'lang' and name != 'den': drone(t, d, .42)
    for i in range(int(np.ceil(n))):
        s = t + i * BAR; c = CH[(bar + i) % 4] if name not in ('mo', 'lang', 'nghi') else CH[0]; part = min(1, n - i); L = part * BAR
        if name == 'mo': ticks(s, .22) if part == 1 else None
        if name == 'ke':  # kể chuyện: phím ngân, dây mỏng, tim đập
            put('mid', strings(c[1:4], L, 620, 1.0), s, .30, 0, .5); put('low', heart(), s, .62); ticks(s, .11, 1)
            if i % 2 == 0: motif(s, .34)
            else: put('mid', bell(c[4] + 12, 4), s + 2 * B, .24, .3, .8)
        if name == 'luat':  # phổ biến luật: trầm đi từng bước, trống mỗi đầu ô
            put('mid', strings(c[1:], L, 760, .5, .8, 4 / BAR * 2), s, .36, 0, .4); put('hit', drum(60, 1.3), s, .55, 0, .4); ticks(s, .17)
            for k in (0, 1.5, 2, 3, 3.5): put('low', bass(c[0], .5), s + k * B, .62)
        if name == 'soi':  # soi từng người: nhịp dồn, mỗi ô thêm một lớp
            m = min(1, i / max(1, n - 1)); ticks(s, .20, 4)
            for k in range(8): put('low', bass(c[0] + (12 if k in (3, 7) else 0), .3), s + k * B / 2, .56 + .12 * m)
            for k in (0, 2): put('hit', kick(), s + k * B, .66)
            for k, a in ((1.5, .3), (2.75, .34), (3.5, .46)): put('hit', drum(78, .7, .7), s + k * B, a * (.6 + .6 * m), -.2 if k < 3 else .25, .3)
            put('mid', strings([x + (12 if m > .5 else 0) for x in c[2:]], L, 900 + 900 * m, .3, .5, 8 / BAR * 2), s, .30 + .12 * m, 0, .4)
        if name == 'nghi':  # hai người cuối: chỉ còn tim và một nốt căng
            put('low', heart(), s, .95); put('low', heart(), s + 2 * B, .95); q = strings([81, 82], L + .02, 2600, .4 if i == 0 else .02, .05); put('mid', q, s, .085 + .05 * i / max(1, n), 0, .8)
        if name == 'lang' and i == 0: put('low', heart(), s + B, .5)
        if name == 'no':
            put('mid', strings([x + 12 for x in c[1:]], L, 2400, .12, .9), s, .52, 0, .5); motif(s, .50, 0)
            for k in (0, 1, 2, 3): put('hit', kick(), s + k * B, .70)
            for k, a in ((0, .6), (1.5, .4), (2.5, .45), (3, .5), (3.5, .6)): put('hit', drum(64, 1.0), s + k * B, a, .2 if k % 1 else -.1, .35)
            for k in range(8): put('low', bass(c[0], .32), s + k * B / 2, .60)
        if name == 'ket':
            put('mid', strings(c[1:4], L, 700, .8), s, .34, 0, .6); motif(s, .40) if i % 2 == 0 else None; put('low', heart(), s, .5)
        if name == 'den' and i == 0: put('low', boom(3.8), s, .9, 0, .2); put('mid', brass(37, 3.2), s, .42, 0, .8); put('mid', bell(80, 6), s + 1.5 * B, .34, 0, .9)
    # dồn hơi vào đoạn sau
    nxt = [k for k, _ in P['parts']][len(mark):len(mark) + 1]
    if nxt and nxt[0] in ('no', 'luat', 'soi', 'den'): k = min(2 * B if nxt[0] != 'no' else BAR, d * .8); put('mid', rise(k), t + d - k, .16 if nxt[0] != 'no' else .24, 0, .3)
    t += d; bar += int(np.ceil(n))

# ---- phòng vang lớn, tự sinh
q = tt(3.0); ir = rng.standard_normal((len(q), 2)) * (np.exp(-q * 2.5) * np.minimum(1, q / .012))[:, None]; ir = flt(flt(ir, 'low', 4800), 'high', 170); ir /= np.sqrt((ir ** 2).sum(0)).max()
wet = np.stack([fftconvolve(bus['wet'][:, k], ir[:, k])[:N] for k in (0, 1)], 1)
low = bus['low']; low = np.repeat(low.mean(1, keepdims=True), 2, 1)  # trầm nằm giữa
y = flt(low * .80 + flt(bus['mid'], 'high', 70) * 1.25 + bus['hit'] * .95 + wet * .62, 'high', 30)
y = y / max(1e-9, np.percentile(np.abs(y), 99.93)); y = np.where(np.abs(y) < .6, y, np.sign(y) * (.6 + .4 * np.tanh((np.abs(y) - .6) / .4))) if P.get('em') else np.tanh(y * .92); y = y / np.abs(y).max() * db(-1.5)
wavfile.write(sys.argv[2], SR, (y * 32767).astype(np.int16)); json.dump({'bar': BAR, 'beat': B, 'mark': mark, 'T': T}, open(sys.argv[2] + '.json', 'w'))
print('dài', round(T, 2), 's', mark)
