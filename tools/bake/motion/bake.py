"""Nung chuyển động người thật (CMU Graphics Lab Motion Capture Database, mocap.cs.cmu.edu) thành public/models/motion.bin.
   python -I bake.py <thư mục chứa .bvh> <ra motion.bin>
   Khung xương đích: mọi đốt lúc nghỉ (dáng chữ T) có trục trùng trục thế giới, nên xoay thế giới của đốt = xoay so với dáng chữ T."""
import sys, os, json, struct, numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from bvh import load, fk
SIDE = ['Shoulder', 'Arm', 'ForeArm', 'Hand', 'UpLeg', 'Leg', 'Foot', 'ToeBase']
B = ['Hips', 'Spine', 'Spine1', 'Spine2', 'Neck', 'Head'] + ['Left' + s for s in SIDE] + ['Right' + s for s in SIDE]
PAR = dict(Spine='Hips', Spine1='Spine', Spine2='Spine1', Neck='Spine2', Head='Neck')
for s in ('Left', 'Right'): PAR.update({s + 'Shoulder': 'Spine2', s + 'Arm': s + 'Shoulder', s + 'ForeArm': s + 'Arm', s + 'Hand': s + 'ForeArm', s + 'UpLeg': 'Hips', s + 'Leg': s + 'UpLeg', s + 'Foot': s + 'Leg', s + 'ToeBase': s + 'Foot'})
nz = lambda v: v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-9)
T = lambda M: np.swapaxes(M, -1, -2)
def yaw(a): c, s = np.cos(a), np.sin(a); z, o = np.zeros_like(c), np.ones_like(c); return np.moveaxis(np.array([[c, z, s], [z, o, z], [-s, z, c]]), (0, 1), (-2, -1))
def axis(u, a):
    u = nz(np.asarray(u, float)); K = np.array([[0, -u[2], u[1]], [u[2], 0, -u[0]], [-u[1], u[0], 0]]); a = np.asarray(a, float)[..., None, None]; return np.eye(3) + np.sin(a) * K + (1 - np.cos(a)) * (K @ K)
def between(a, b):
    a, b = nz(np.asarray(a, float)), nz(np.asarray(b, float)); v = np.cross(a, b); c = a @ b; K = np.array([[0, -v[2], v[1]], [v[2], 0, -v[0]], [-v[1], v[0], 0]]); return np.eye(3) + K + K @ K / (1 + c)
def frame(x, n):
    """khung trực chuẩn: trục 1 = x, trục 2 = n (đã chỉnh vuông góc)"""
    x = nz(x); n = nz(n - np.sum(n * x, -1, keepdims=True) * x); return np.stack([x, n, np.cross(x, n)], -1)
def quat(M):
    m = M.reshape(-1, 3, 3); q = np.empty((len(m), 4)); K = np.empty((len(m), 4, 4)); t = lambda i, j: m[:, i, j]
    K[:, 0, 0] = t(0, 0) - t(1, 1) - t(2, 2); K[:, 1, 1] = t(1, 1) - t(0, 0) - t(2, 2); K[:, 2, 2] = t(2, 2) - t(0, 0) - t(1, 1); K[:, 3, 3] = t(0, 0) + t(1, 1) + t(2, 2)
    K[:, 0, 1] = K[:, 1, 0] = t(0, 1) + t(1, 0); K[:, 0, 2] = K[:, 2, 0] = t(0, 2) + t(2, 0); K[:, 1, 2] = K[:, 2, 1] = t(1, 2) + t(2, 1); K[:, 0, 3] = K[:, 3, 0] = t(2, 1) - t(1, 2); K[:, 1, 3] = K[:, 3, 1] = t(0, 2) - t(2, 0); K[:, 2, 3] = K[:, 3, 2] = t(1, 0) - t(0, 1)
    w, v = np.linalg.eigh(K); q = v[:, :, -1]; q = q * np.sign(q[:, 3:4] + 1e-12); return q.reshape(M.shape[:-2] + (4,))
def mat(q):
    x, y, z, w = np.moveaxis(nz(q), -1, 0); return np.moveaxis(np.array([[1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w)], [2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w)], [2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)]]), (0, 1), (-2, -1))
def near(q, r): return q * np.where(np.sum(q * r, -1, keepdims=True) < 0, -1, 1)
def mean(R): q = quat(R); q = near(q, q[len(q) // 2]); return mat(np.linalg.eigh(np.einsum('ni,nj->ij', q, q))[1][:, -1])
def soft(x, s):
    if s <= 0: return x
    r = int(np.ceil(s * 3)); k = np.exp(-0.5 * (np.arange(-r, r + 1) / s) ** 2); k /= k.sum(); p = np.pad(x, [(r, r)] + [(0, 0)] * (x.ndim - 1), 'edge'); return np.apply_along_axis(lambda c: np.convolve(c, k, 'valid'), 0, p)
class Take:
    """Một đoạn ghi: vị trí khớp và xoay thế giới của khung xương đích, 120 hình/giây."""
    def __init__(s, path, keep=None):
        J, D, dt = load(path); D = D[1:]; D = D[int(keep[0] / dt):int(keep[1] / dt)] if keep else D; R, P = fk(J, D); n = [j['n'] for j in J]; s.dt = dt; s.F = len(D); s.P = P = {k: soft(P[i], 1.4) for i, k in enumerate(n)}; s.R = R = {k: mat(soft(near_run(quat(R[i])), 1.4)) for i, k in enumerate(n)}; off = {j['n']: j['off'] for j in J}; s.off = off
        s.leg = np.linalg.norm(off['LeftLeg']) + np.linalg.norm(off['LeftFoot']); s.mid = (P['LeftUpLeg'] + P['RightUpLeg']) / 2; W = s.W = {}
        W['Hips'] = R['Hips']; W['Spine'] = R['LowerBack']; W['Spine1'] = R['Spine']; W['Spine2'] = R['Spine1']; W['Neck'] = R['Neck1']; W['Head'] = R['Head']
        for S, sg in (('Left', 1), ('Right', -1)):
            M = between([0, -1, 0], off[S + 'Leg']); W[S + 'UpLeg'] = R[S + 'UpLeg'] @ M; W[S + 'Leg'] = R[S + 'Leg'] @ between([0, -1, 0], off[S + 'Foot'])
            # tay: dựng lại từ vai, khuỷu, cổ tay để bản lề khuỷu luôn đúng chiều; tay gần thẳng thì mượn trục của đoạn ghi
            A, E, H = P[S + 'Arm'], P[S + 'ForeArm'], P[S + 'Hand']; u, f = nz(E - A), nz(H - E); n0 = np.cross(u, f); k = np.clip((np.linalg.norm(n0, axis=1) - 0.10) / 0.20, 0, 1)[:, None]; g = R[S + 'Arm'] @ np.array([0, -1.0 * sg, 0]); hint = nz(nz(n0) * k + nz(g) * np.where(np.sum(g * n0, 1, keepdims=True) < 0, -1, 1) * (1 - k) + 1e-6)
            t0 = frame(np.array([[sg, 0, 0.0]]), np.array([[0, -sg, 0.0]])); W[S + 'Arm'] = frame(u, hint) @ T(t0); W[S + 'ForeArm'] = frame(f, hint) @ T(t0)
    def turn(s, a):
        """quay cả đoạn quanh trục đứng"""
        Y = yaw(np.asarray(a, float)); s.mid = (Y @ s.mid[..., None])[..., 0]; s.P = {k: (Y @ v[..., None])[..., 0] for k, v in s.P.items()}; s.W = {k: Y @ v for k, v in s.W.items()}; s.R = {k: Y @ v for k, v in s.R.items()}
    def feet(s):
        """gót, mũi chân: lúc nào chạm đất; chỉnh bàn chân nằm phẳng đúng lúc đứng trụ"""
        s.hit = {}; s.gy = {}
        for S in ('Left', 'Right'):
            a, t = s.P[S + 'Foot'], s.P[S + 'ToeBase']; va, vt = (np.linalg.norm(np.gradient(q, s.dt, axis=0), axis=1) for q in (a, t)); la, lt = va < np.percentile(va, 30), vt < np.percentile(vt, 30); ya = np.median(a[la, 1]); yt = np.median(t[lt, 1]); s.gy[S] = ya
            ref = max(0.35, 0.16 * np.percentile(np.linalg.norm(np.gradient(s.mid, s.dt, axis=0), axis=1), 60)); h = (a[:, 1] < ya + 0.045) & (va < ref * 2.2); b = (t[:, 1] < yt + 0.035) & (vt < ref * 2.0); flat = h & b & (va < ref) & (vt < ref)
            if flat.sum() < 4: flat = (va + vt) <= np.percentile(va + vt, 8)
            d = t - a; psi = np.arctan2(*(d[flat].mean(0)[[0, 2]])); Rf, Rt = mean(s.R[S + 'Foot'][flat]), mean(s.R[S + 'ToeBase'][flat]); s.W[S + 'Foot'] = s.R[S + 'Foot'] @ T(Rf) @ yaw(psi); s.W[S + 'ToeBase'] = s.R[S + 'ToeBase'] @ T(Rt) @ yaw(psi); s.hit[S] = np.stack([soft(h.astype(float), 2.0), soft(b.astype(float), 2.0)], 1)
    def local(s, neck=True, clav=0.6):
        W = s.W; L = {}
        for S in ('Left', 'Right'):
            rel = T(s.R['Spine1']) @ s.R[S + 'Shoulder']; m = mean(rel); d = quat(T(np.broadcast_to(m, rel.shape)) @ rel); d = near(d, np.array([0, 0, 0, 1.0])); d[:, :3] *= clav; W[S + 'Shoulder'] = W['Spine2'] @ mat(d); W[S + 'Hand'] = W[S + 'ForeArm']
        for b in B: L[b] = W[b] if b == 'Hips' else T(W[PAR[b]]) @ W[b]
        return L
    def hips(s): y = (s.gy['Left'] + s.gy['Right']) / 2 if hasattr(s, 'gy') else 0; return (s.mid - np.array([0, y, 0])) / s.leg
def near_run(q):
    q = q.copy(); d = np.sum(q[1:] * q[:-1], 1); q[1:] *= np.cumprod(np.where(d < 0, -1, 1))[:, None]; return q
def at(x, t):
    """lấy mẫu tại thời điểm lẻ (đơn vị khung)"""
    t = np.clip(t, 0, len(x) - 1.001); i = t.astype(int); f = (t - i).reshape((-1,) + (1,) * (x.ndim - 1)); return x[i] * (1 - f) + x[i + 1] * f
def qmul(a, b): x, y, z, w = np.moveaxis(a, -1, 0); X, Y, Z, W = np.moveaxis(b, -1, 0); return np.stack([w * X + x * W + y * Z - z * Y, w * Y - x * Z + y * W + z * X, w * Z + x * Y - y * X + z * W, w * W - x * X - y * Y - z * Z], -1)
def closed(q, h, k0, n):
    """khép vòng: độ lệch giữa khung đầu và khung cuối được rải đều cả đoạn, hai mép trùng khít"""
    a, b = at(q, np.array([k0, k0 + n], float)); e = qmul(b, a * np.array([-1, -1, -1, 1])); e = e * np.where(e[..., 3:4] < 0, -1, 1); l = np.linalg.norm(e[..., :3], axis=-1, keepdims=True); g = 2 * np.arctan2(l, e[..., 3:4]); ax = e[..., :3] / np.maximum(l, 1e-9); u = 0.5 - (np.arange(len(q)) - k0)[:, None, None] / n; q = qmul(np.concatenate([ax * np.sin(g * u / 2), np.cos(g * u / 2)], -1), q); c, d = at(h, np.array([k0, k0 + n], float)); return q, h + (d - c) * u[:, 0]
def ring(x, s, quats=False):
    """làm mượt nhẹ trên vòng khép kín"""
    r = int(np.ceil(s * 3)); k = np.exp(-0.5 * (np.arange(-r, r + 1) / s) ** 2); k /= k.sum(); o = np.zeros_like(x)
    for i, w in zip(range(-r, r + 1), k): y = np.roll(x, -i, 0); o += w * (near(y, x) if quats else y)
    return o
def pack(L): return np.stack([near_run(quat(L[b])) for b in B], 1)
def cycle(path, name, N=48, keep=None, level=True):
    s = Take(path, keep); m = s.mid; d = m[-1] - m[0]; s.turn(-np.arctan2(d[0], d[2])); s.feet(); q = pack(s.local()); h = s.hips(); z = h[:, 2]
    # độ dài chu kỳ: dáng lặp lại giống nhất
    f = np.concatenate([(s.P[k] - s.mid) for k in ('LeftFoot', 'RightFoot', 'LeftHand', 'RightHand', 'LeftLeg', 'RightLeg')], 1); best = min(((np.mean(np.linalg.norm(f[k:] - f[:-k], axis=1)), k) for k in range(int(0.5 / s.dt), min(int(1.65 / s.dt), len(f) - 20))), key=lambda e: e[0] + 0.00002 * e[1]); Tn = best[1]
    c = np.maximum(s.hit['Left'][:, 0], s.hit['Left'][:, 1]) > 0.5; on = np.where(~c[:-1] & c[1:])[0] + 1; on = [k for k in on if k + Tn < len(f) - 2] or [int(np.argmax((s.P['LeftFoot'] - s.mid)[:len(f) - Tn - 2, 2]))]
    n_c = max(1, min(3, int((len(f) - 2 - on[0]) // Tn))); k0 = on[0]; ph = np.arange(N) / N; Q = np.zeros((N, len(B), 4)); H = np.zeros((N, 3)); C = np.zeros((N, 4)); w_t = 0; v = (z[min(len(z) - 1, k0 + n_c * Tn)] - z[k0]) / (min(len(z) - 1, k0 + n_c * Tn) - k0); xl = np.polyfit(np.arange(len(h)), h[:, 0], 1); hh = h.copy(); hh[:, 2] -= v * np.arange(len(h)); hh[:, 0] -= np.polyval(xl, np.arange(len(h))); hits = np.concatenate([s.hit['Left'], s.hit['Right']], 1); ref = None; q, hh = closed(q, hh, k0, n_c * Tn)
    over = max(6, min(int(0.30 * Tn), len(f) - 2 - (k0 + n_c * Tn)))   # chồng mép để nối vòng cho liền
    for j in range(n_c + 1):
        t = k0 + (ph + j) * Tn; w = np.ones(N) if 0 < j < n_c else (np.clip(ph * Tn / over, 0, 1) if j == 0 else 1 - np.clip(ph * Tn / over, 0, 1)); w = w * w * (3 - 2 * w) if (j == 0 or j == n_c) else w; w = np.where(t <= len(f) - 2, w, 0); a = at(q, t); ref = a if ref is None else ref; Q += near(a, ref) * w[:, None, None]; H += at(hh, t) * w[:, None]; C += at(hits, t) * w[:, None]; w_t = w_t + w
    Q = nz(ring(nz(Q), 0.8, True)); H = ring(H / w_t[:, None], 0.8); C /= w_t[:, None]; H[:, 0] -= H[:, 0].mean(); H[:, 2] -= H[:, 2].mean(); Q = straight(Q) if level else Q
    st = [float(np.mean(np.maximum(C[:, 2 * i], C[:, 2 * i + 1]) > 0.5)) for i in (0, 1)]; print(f"{name:10s} {os.path.basename(path):12s} T={Tn*s.dt:.3f}s v={v/s.dt*s.leg:.2f} m/s sải*={v*Tn:.3f} chân trụ {st[0]:.2f}/{st[1]:.2f} lệch lặp {best[0]*100:.1f}cm vòng {n_c} hông {H[:,1].mean():.3f}±{(H[:,1].max()-H[:,1].min())/2*s.leg*100:.1f}cm nối {np.degrees(2*np.arccos(np.clip(np.abs(np.sum(Q[0]*Q[-1],-1)),0,1))).max():.1f}°")
    return dict(n=name, T=Tn * s.dt, L=float(v * Tn), loop=1, q=Q, h=H, c=C)
def straight(Q):
    """đầu nhìn thẳng, không ngửa không gục: bỏ phần nghiêng trung bình của đầu và cổ"""
    W = {'Hips': mat(Q[:, 0])}
    for i, b in enumerate(B[1:6], 1): W[b] = W[PAR[b]] @ mat(Q[:, i])
    fw = W['Head'][..., 2].mean(0); p = np.arctan2(fw[1], fw[2]); y = np.arctan2(fw[0], fw[2]); fix = axis([1, 0, 0], p + 0.03) @ yaw(-y); half = mat(nz(quat(fix) + np.array([0, 0, 0, 1.0]))); Q = Q.copy()
    N0 = W['Spine2']; nk = half @ W['Neck']; hd = fix @ W['Head']; Q[:, 4] = near(quat(T(N0) @ nk), Q[:, 4]); Q[:, 5] = near(quat(T(nk) @ hd), Q[:, 5]); return Q
def upright(Q, H, back, chest, want=0.06):
    """đứng chờ: đưa hai chân về ngay dưới hông (người ghi hình hay ưỡn hông ra trước), bàn chân giữ nguyên hướng"""
    d = back - want; r = np.array([-np.sin(d / 2), 0, 0, np.cos(d / 2)]); inv = np.array([-1, -1, -1, 1]); W = Q[:, 0]; Q = Q.copy()
    for s in ('Left', 'Right'):
        a, b, c = (B.index(s + n) for n in ('UpLeg', 'Leg', 'Foot')); up = qmul(W, Q[:, a]); leg = qmul(up, Q[:, b]); foot = qmul(leg, Q[:, c]); R = np.broadcast_to(r, up.shape); up2 = qmul(R, up); leg2 = qmul(R, leg); Q[:, a] = near(qmul(W * inv, up2), Q[:, a]); Q[:, c] = near(qmul(leg2 * inv, foot), Q[:, c])
    e = (np.clip(chest, 0.028, 0.095) - chest) * 0.85; q = np.array([np.sin(e / 2), 0, 0, np.cos(e / 2)]); Q[:, 1] = near(qmul(np.broadcast_to(q, Q[:, 1].shape), Q[:, 1]), Q[:, 1])
    H = H.copy(); H[:, 2] -= H[:, 2].mean() - want + 0.045; return Q, H
def shot(path, name, t0, t1, fps=30, face=None, marks=None, loop=0, over=0.0, level=False):
    """đoạn cử động chơi một lần (nhặt đồ) hoặc đứng chờ lặp vòng"""
    s = Take(path, (max(0, t0 - 0.2), t1 + over + 0.2)); s.feet(); i0 = int(min(0.2, t0) / s.dt); R = s.R['Hips'][i0:i0 + int((t1 - t0) / s.dt)] if loop else s.R['Hips'][i0:i0 + 20]; fw = R[..., 2].mean(0); a = -np.arctan2(fw[0], fw[2]); s.turn(a); s.feet(); q = pack(s.local()); h = s.hips(); hits = np.concatenate([s.hit['Left'], s.hit['Right']], 1); n = int(round((t1 - t0) * fps)); t = i0 + np.arange(n + (0 if loop else 1)) / fps / s.dt; Q = at(q, t); H = at(h, t); C = at(hits, t)
    if loop and over: k = int(over * fps); w = np.linspace(1, 0, k, endpoint=False); w = (w * w * (3 - 2 * w)); t2 = t[:k] + (t1 - t0) / s.dt; Q[:k] = nz(near(at(q, t2), Q[:k]) * w[:, None, None] + Q[:k] * (1 - w)[:, None, None]); H[:k] = at(h, t2) * w[:, None] + H[:k] * (1 - w)[:, None]
    back = float((s.mid[i0:i0 + int((t1 - t0) / s.dt), 2] - (s.P['LeftFoot'] + s.P['RightFoot'])[i0:i0 + int((t1 - t0) / s.dt), 2] / 2).mean() / s.leg)
    if loop: Q = ring(nz(Q), 0.8, True); H = ring(H, 0.8)
    Q = nz(Q); fm = (s.P['LeftFoot'] + s.P['RightFoot'])[:, [0, 2]] / 2 / s.leg; fm = fm[i0:i0 + int((t1 - t0) / s.dt)].mean(0) if loop else fm[i0:i0 + 10].mean(0); H = H - np.array([fm[0], 0, fm[1] + 0.045]); chest = float((s.P['LeftArm'] + s.P['RightArm'])[i0:i0 + int((t1 - t0) / s.dt), 2].mean() / 2 - s.mid[i0:i0 + int((t1 - t0) / s.dt), 2].mean()) / s.leg; Q, H = upright(Q, H, back, chest) if loop else (Q, H); Q = straight(Q) if level else Q; print(f"{name:10s} {os.path.basename(path):12s} {t1-t0:.2f}s hông trước cổ chân {back:.3f} {len(Q)} khung hông {H[:,1].min():.2f}–{H[:,1].max():.2f}"); return dict(n=name, T=(t1 - t0), L=0, loop=loop, q=Q, h=H, c=C, m=marks or [])
def act(path, name, t0, t1, fps=60, face=None, rise=False, sm=0.10):
    """động tác hành động chơi một lần (nhảy, lộn, trượt, giằng co): tách đường đi của người ra khỏi dáng, giữ đúng lúc chân chạm đất.
    p: quãng đường đã đi theo từng mốc đều nhau (tính theo độ dài chân), điều khiển nhân vật đi theo đúng đường này."""
    s = Take(path, (max(0, t0 - 0.2), t1 + 0.2)); i0 = int(min(0.2, t0) / s.dt); i1 = min(len(s.mid) - 2, i0 + int((t1 - t0) / s.dt)); d = s.mid[i1] - s.mid[i0]
    if np.hypot(d[0], d[2]) < 0.9 or face is not None: fw = s.R['Hips'][i0:i0 + 12][..., 2].mean(0); a = -np.arctan2(fw[0], fw[2]) + np.radians(face or 0)
    else: a = -np.arctan2(d[0], d[2])
    s.turn(a); s.feet(); gy = np.percentile(np.minimum(s.P['LeftToeBase'][:, 1], s.P['RightToeBase'][:, 1])[i0:i1], 6); ank = np.median([s.P[k + 'Foot'][0:12, 1].min() - np.minimum(s.P[k + 'ToeBase'][0:12, 1].min(), gy) for k in ('Left', 'Right')]); base = gy + np.clip(ank, 0.03, 0.09)
    q = pack(s.local()); h = (s.mid - np.array([0, base, 0])) / s.leg; hits = np.concatenate([s.hit['Left'], s.hit['Right']], 1); n = int(round((t1 - t0) * fps)); t = i0 + np.arange(n + 1) / fps / s.dt; t = np.clip(t, 0, len(h) - 2); root = np.stack([soft(h[:, 0], sm / s.dt), soft(h[:, 2], sm / s.dt)], 1); h = h.copy(); h[:, 0] -= root[:, 0]; h[:, 2] -= root[:, 1]; h[:, 2] -= 0.02
    R = at(root, t); R = R - R[0]; Q = nz(at(q, t)); H = at(h, t); C = at(hits, t); up = None
    if rise: y = soft(H[:, 1], 9); up = y - y[0]; H[:, 1] = H[:, 1] - up + 0.0; C[:] = 0
    k = np.linspace(0, n, 25); pz = np.interp(k, np.arange(n + 1), R[:, 1]); px = np.interp(k, np.arange(n + 1), R[:, 0]); o = dict(n=name, T=(t1 - t0), L=float(R[-1, 1]), loop=0, q=Q, h=H, c=C, p=[round(float(v), 3) for v in pz], x=[round(float(v), 3) for v in px])
    if rise: o['y'] = [round(float(v), 3) for v in np.interp(k, np.arange(n + 1), up)]
    print(f"{name:10s} {os.path.basename(path):12s} {t1-t0:.2f}s đi {R[-1,1]*s.leg:.2f}m lệch ngang {R[-1,0]*s.leg:.2f}m hông {H[:,1].min():.2f}–{H[:,1].max():.2f} chạm đất {C[:,:2].max(1).mean():.2f}/{C[:,2:].max(1).mean():.2f}"); return o
def write(out, clips):
    head = []; body = b''
    for c in clips:
        n = len(c['q']); q = np.round(np.clip(c['q'], -1, 1) * 32767).astype('<i2'); h = np.round(np.clip(c['h'], -4, 4) * 8000).astype('<i2'); k = np.round(np.clip(c['c'], 0, 1) * 255).astype('u1'); head.append(dict(n=c['n'], f=n, T=round(c['T'], 4), L=round(c['L'], 4), loop=c['loop'], m=c.get('m', []), o=len(body), **{k: c[k] for k in ('p', 'x', 'y') if k in c})); body += q.tobytes() + h.tobytes() + k.tobytes(); body += b'\0' * (-len(body) % 4)
    j = json.dumps(dict(b=B, c=head), separators=(',', ':')).encode(); j += b' ' * (-len(j) % 4); open(out, 'wb').write(struct.pack('<4sI', b'MOT1', len(j)) + j + body); print('ra', out, round((len(j) + len(body)) / 1024), 'KB', len(clips), 'đoạn')
