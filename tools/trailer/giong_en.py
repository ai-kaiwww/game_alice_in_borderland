# Thu lời tiếng Anh bằng Kokoro-82M (Apache 2.0, giọng có sẵn).  python giong_en.py <thư mục mô hình> <kịch bản.json> <thư mục làm việc>
import json, os, sys
import numpy as np, soundfile as sf
from scipy.signal import resample_poly
from kokoro_onnx import Kokoro
GI = {'ke': ('am_michael', 1.12), 'khai': ('am_puck', 1.08), 'moc': ('am_fenrir', 1.05), 'an': ('am_echo', 1.05), 'la': ('am_eric', 1.0), 'sau': ('af_sarah', 1.02)}
D, KB, W = sys.argv[1:4]; K = Kokoro(f'{D}/kokoro-v1.0.onnx', f'{D}/voices-v1.0.bin'); os.makedirs(f'{W}/giong', exist_ok=True); o = []
for l in json.load(open(KB)):
    v, k = GI[l['giong']]; x, sr = K.create(l['text'], voice=v, speed=k * l.get('nhanh', 1), lang='en-us'); x = resample_poly(np.asarray(x, float), 48000 // sr, 1); e = np.sqrt(np.convolve(x ** 2, np.ones(960) / 960, 'same')); on = np.where(e > .012 * max(1, e.max() / .2))[0]; a, b = max(0, on[0] - 700), min(len(x), on[-1] + 3400); x = x[a:b]; f = 300; x[:f] *= np.linspace(0, 1, f); x[-1800:] *= np.linspace(1, 0, 1800); sf.write(f"{W}/giong/{l['id']}.wav", x / np.abs(x).max() * .89, 48000); o.append(f"{l['id']} {len(x) / 48000:.2f}")
print(' '.join(o))
