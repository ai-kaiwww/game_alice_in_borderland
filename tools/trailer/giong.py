# Đọc lời bằng VieNeu-TTS v3 Turbo (Apache 2.0, giọng có sẵn được phép dùng cho video đăng công khai), chạy ngay trên máy.
# python giong.py <loi.json> <thư mục ra> [phần/tổng]
# loi.json: [{"id": "n01", "voice": "Thanh Bình", "text": "...", "temp": 0.8, "take": 3}, ...]
# Mỗi câu đọc vài lần, chấm từng lần (độ dài hợp lý, không khoảng lặng dài, không vỡ tiếng) rồi giữ lần tốt nhất.
import json, os, sys
HOME = os.path.expanduser('~/Library/Caches/vang-trailer/giong')
os.environ.setdefault('HF_HOME', HOME + '/hf'); os.environ['HF_HUB_DISABLE_TELEMETRY'] = '1'; os.environ['HF_HUB_DISABLE_XET'] = '1'
if '--tai' not in sys.argv: os.environ['HF_HUB_OFFLINE'] = '1'
import numpy as np, soundfile as sf
from vieneu import Vieneu

SR = 48000; L = json.load(open(sys.argv[1])); OUT = sys.argv[2]; os.makedirs(OUT, exist_ok=True)
if len(sys.argv) > 3 and '/' in sys.argv[3]: a, b = map(int, sys.argv[3].split('/')); L = L[a::b]

def trim(x):
    e = np.sqrt(np.convolve(x ** 2, np.ones(960) / 960, 'same')); on = np.where(e > max(.004, e.max() * .025))[0]
    if not len(on): return x[:1], 0, 0
    i, j = max(0, on[0] - 1400), min(len(x), on[-1] + 4300); x = x[i:j].copy(); k = 480; x[:k] *= np.linspace(0, 1, k); x[-1900:] *= np.linspace(1, 0, 1900)
    q = e[on[0]:on[-1]] < e.max() * .03; gap = run = 0
    for v in q: run = run + 1 if v else 0; gap = max(gap, run)
    return x, gap / SR, (on[-1] - on[0]) / SR

tts = Vieneu()
for l in L:
    n = len([w for w in l['text'].replace('.', ' ').replace(',', ' ').replace('?', ' ').replace('!', ' ').split() if not w.startswith('[')]); best = None
    for k in range(l.get('take', 2)):
        np.random.seed(1000 + 37 * k + l.get('seed', 0)); x = np.asarray(tts.infer(l['text'], voice=l['voice'], temperature=l.get('temp', .8)), dtype=np.float64).squeeze(); x, gap, d = trim(x)
        rate = n / max(.1, d); clip = float((np.abs(x) > .985).mean()); bad = abs(np.log(rate / l.get('rate', 4.0))) * 1.0 + max(0, gap - .75) * 1.5 + clip * 200
        if best is None or bad < best[0]: best = (bad, x, d, rate, gap, k)
    bad, x, d, rate, gap, k = best; x = x / (np.sqrt((x ** 2).mean()) + 1e-9) * .1; x = x / max(1, np.abs(x).max() / .97); sf.write(f"{OUT}/{l['id']}.wav", x, SR, subtype='PCM_16'); print(f"{l['id']:<8}{l['voice']:<12} {d:5.2f}s {rate:4.1f} tiếng/giây, lặng dài nhất {gap:.2f}s, lần {k}", flush=True)
