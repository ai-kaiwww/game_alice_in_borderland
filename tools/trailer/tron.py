# Xử lý giọng đọc cho ra chất phim và trộn với nhạc: dùng chung cho bản nghe thử và bản cuối.
import numpy as np, soundfile as sf
from scipy.signal import butter, sosfilt, sosfiltfilt, fftconvolve, resample_poly
from scipy.ndimage import gaussian_filter1d, maximum_filter1d
SR = 48000
db = lambda x: 10 ** (x / 20)
flt = lambda x, kind, f, o=2: sosfilt(butter(o, np.array(f) / (SR / 2), kind, output='sos'), x)
_r = np.random.default_rng(5); _q = np.arange(int(1.1 * SR)) / SR
_ir = np.stack([flt(flt(_r.standard_normal(len(_q)) * np.exp(-_q * 6.2) * np.minimum(1, _q / .018), 'high', 260), 'low', 5200) for _ in (0, 1)], 1); _ir /= np.sqrt((_ir ** 2).sum(0)).max()

def f0(x):  # cao độ trung vị và độ lên xuống (nửa cung), để so giọng bằng số
    y = resample_poly(x, 1, 6); s = SR // 6; n = 512; P = []
    for i in range(0, len(y) - n, 160):
        w = y[i:i + n] * np.hanning(n)
        if np.sqrt((w ** 2).mean()) < .012: continue
        a = np.correlate(w, w, 'full')[n - 1:]; lo, hi = s // 380, s // 65; k = lo + int(np.argmax(a[lo:hi]))
        if a[k] > .45 * a[0]: P.append(s / k)
    P = np.array(P); return float(np.median(P)), float(np.std(12 * np.log2(P / np.median(P))))

def film(x, warm=1.0, room=.10, whisper=False):
    """Lọc ù, thêm ấm và rõ lời, nén nhẹ, khử xì, chút không gian. Trả về stereo, độ to đều nhau."""
    x = flt(np.asarray(x, float), 'high', 72); low = flt(x, 'low', 190); air = flt(x, 'high', 3200); x = x + low * .38 * warm + air * .30
    s = flt(x, 'band', [5600, 9800]); e = gaussian_filter1d(np.abs(s), 160); g = 1 / (1 + np.maximum(0, e / .035 - 1) * .8); x = x - s * (1 - g)
    e = np.sqrt(gaussian_filter1d(x ** 2, 480)); lv = 20 * np.log10(e + 1e-6); c = np.maximum(0, lv + 23) * .55; x = x * db(-gaussian_filter1d(c, 300)); x = np.tanh(x * 1.7) / 1.7
    on = np.sqrt(gaussian_filter1d(x ** 2, 2400)) > .012; x = x / (np.sqrt((x[on] ** 2).mean()) + 1e-9) * db(-19); y = np.stack([x, x], 1); y = np.vstack([y, np.zeros((len(_ir), 2))]); w = np.stack([fftconvolve(y[:, k], _ir[:, k])[:len(y)] for k in (0, 1)], 1); return y + w * room

def duck(voice, depth=9.0):  # nhạc nhường lời, nhấc lên lại khi dứt câu
    e = maximum_filter1d(np.abs(voice).max(1)[::48], 240); e = gaussian_filter1d(np.clip((e - .012) / .05, 0, 1), 70); return db(-depth * np.interp(np.arange(len(voice)), np.arange(len(e)) * 48, e))[:, None]

def limit(y, top=-1.8):
    pk = maximum_filter1d(np.abs(y).max(1), 481); return y * gaussian_filter1d(np.minimum(1, db(top) / np.maximum(pk, 1e-6)), 110)[:, None]
