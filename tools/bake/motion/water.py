"""Bơi ếch và đứng nước, dựng theo động học bơi thật bằng các mốc rồi nối cong trơn. Dùng đúng khung xương của An."""
import os, json, struct, numpy as np
from bake import B, PAR, SIDE, nz, T, axis, frame, quat, near, near_run, pack
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../..')
def rest():
    b = open(os.path.join(ROOT, 'public/models/ng/an.bin'), 'rb').read(); n = struct.unpack_from('<I', b)[0]; m = json.loads(b[4:4 + n])[0]; hand = ['Thumb', 'Index', 'Middle', 'Ring', 'Pinky']
    side = lambda s: [s + k for k in ['Shoulder', 'Arm', 'ForeArm', 'Hand'] + [f'Hand{f}{i}' for f in hand for i in (1, 2, 3)] + ['UpLeg', 'Leg', 'Foot', 'ToeBase']]; N = ['Hips', 'Spine', 'Spine1', 'Spine2', 'Neck', 'Head'] + side('Left') + side('Right'); J = dict(zip(N, np.array(m['J']))); Q = dict(zip(N, np.array(m['Q'])))
    from bake import mat
    off = {k: mat(Q[PAR[k]]).T @ (J[k] - J[PAR[k]]) for k in B if k != 'Hips'}; return J, off
def curve(keys, p, loop=True):
    """nối các mốc [thời điểm, giá trị…] bằng đường cong đơn điệu từng khúc (không vọt lố), lặp vòng"""
    K = np.array(keys, float); t, v = K[:, 0], K[:, 1:]; t = np.concatenate([t - 1, t, t + 1]); v = np.concatenate([v, v, v]); d = np.diff(v, axis=0) / np.diff(t)[:, None]; m = np.zeros_like(v); a, b = d[:-1], d[1:]; h0, h1 = np.diff(t)[:-1, None], np.diff(t)[1:, None]; w1, w2 = 2 * h1 + h0, h1 + 2 * h0; ok = a * b > 0; m[1:-1] = np.where(ok, (w1 + w2) / (w1 / np.where(ok, a, 1) + w2 / np.where(ok, b, 1)), 0)
    i = np.searchsorted(t, p, 'right') - 1; h = (t[i + 1] - t[i]); s = ((p - t[i]) / h)[:, None]; h = h[:, None]; return (2 * s ** 3 - 3 * s ** 2 + 1) * v[i] + (s ** 3 - 2 * s ** 2 + s) * h * m[i] + (-2 * s ** 3 + 3 * s ** 2) * v[i + 1] + (s ** 3 - s ** 2) * h * m[i + 1]
def ease(x, k=2):
    """làm mềm vòng lặp"""
    n = len(x); r = np.arange(-6, 7); g = np.exp(-0.5 * (r / k) ** 2); g /= g.sum(); return sum(w * np.roll(x, j, 0) for w, j in zip(g, r))
rx = lambda a: axis([1, 0, 0], a); ry = lambda a: axis([0, 1, 0], a); rz = lambda a: axis([0, 0, 1], a); D = np.pi / 180
class Body:
    def __init__(s, N): s.J, s.off = rest(); s.N = N; s.W = {}; s.P = {}
    def put(s, b, L):
        """đặt một đốt theo xoay cục bộ"""
        if b == 'Hips': s.W[b] = L; s.P[b] = np.zeros((s.N, 3)); return
        p = PAR[b]; s.W[b] = s.W[p] @ L; s.P[b] = s.P[p] + s.W[p] @ s.off[b]
    def arm(s, S, tgt, pole, twist):
        """cổ tay tới `tgt` (theo tầm với, trục thân: ngang ra ngoài, lên, tới trước), khuỷu ngả theo `pole`"""
        g = 1 if S == 'Left' else -1; A = s.P[S + 'Shoulder'] + s.W[S + 'Shoulder'] @ s.off[S + 'Arm']; s.P[S + 'Arm'] = A; l1, l2 = np.linalg.norm(s.off[S + 'ForeArm']), np.linalg.norm(s.off[S + 'Hand']); f = np.array([g, 1, 1.0]); d = tgt * f * (l1 + l2); r = np.linalg.norm(d, axis=1, keepdims=True); r2 = np.minimum(r, (l1 + l2) * 0.995); d = d / r * r2; pl = nz(pole * f); e = nz(d); pl = nz(pl - np.sum(pl * e, 1, keepdims=True) * e); ca = np.clip((l1 ** 2 + r2 ** 2 - l2 ** 2) / (2 * l1 * r2), -1, 1); E = A + (e * ca + pl * np.sqrt(1 - ca ** 2)) * l1; H = A + d; u, v = nz(E - A), nz(H - E); n = np.cross(u, v); n = nz(n + np.cross(-pl, e) * 0 + 1e-9); t0 = frame(np.array([[g, 0, 0.0]]), np.array([[0, -g, 0.0]]))
        s.W[S + 'Arm'] = frame(u, n) @ T(t0); s.W[S + 'ForeArm'] = frame(v, n) @ T(t0) @ rx(twist * 0.5); s.P[S + 'ForeArm'] = E; s.P[S + 'Hand'] = H; s.W[S + 'Hand'] = s.W[S + 'ForeArm'] @ rx(twist * 0.5)
    def leg(s, S, flex, abd, spin, knee, point, out):
        """gập đùi, dạng, xoay đùi (bàn chân ra ngoài), gập gối, duỗi mũi chân, xoay bàn chân"""
        g = 1 if S == 'Left' else -1; s.put(S + 'UpLeg', rx(-flex) @ rz(g * abd) @ ry(-g * spin)); s.put(S + 'Leg', rx(knee)); s.put(S + 'Foot', ry(g * out) @ rx(point)); s.put(S + 'ToeBase', rx(point * 0.25))
    def clip(s, name, T0, h, L=0.0):
        W = s.W; q = {b: (W[b] if b == 'Hips' else T(W[PAR[b]]) @ W[b]) for b in B}; Q = pack(q); J = s.J; leg = np.linalg.norm(J['LeftLeg'] - J['LeftUpLeg']) + np.linalg.norm(J['LeftFoot'] - J['LeftLeg']); print(f'{name:10s} dựng         {T0:.2f}s {s.N} khung'); return dict(n=name, T=T0, L=L, loop=1, q=Q, h=h / leg, c=np.zeros((s.N, 4)))
def swim(name='boi', T0=1.62, N=48):
    p = np.arange(N) / N; b = Body(N); K = lambda *k: ease(curve(k, p)); A = lambda *k: K(*k)[:, 0] * D
    # thân: lướt gần nằm ngang, lúc thu tay thì ngực nhô lên, hông chìm nhẹ
    pel = A([0, 9], [.30, 11], [.50, 17], [.64, 25], [.74, 24], [.88, 13]); arch = A([0, 3], [.32, 5], [.52, 13], [.65, 21], [.76, 16], [.90, 5]); face = A([0, 40], [.30, 52], [.50, 58], [.66, 50], [.80, 44], [.92, 36]); roll = 1.6 * D * np.sin(2 * np.pi * p + .6)
    b.put('Hips', rx(np.pi / 2 - pel) @ ry(roll)); 
    for k, w in (('Spine', .30), ('Spine1', .35), ('Spine2', .35)): b.put(k, rx(-arch * w))
    b.put('Neck', rx(-face * .48)); b.put('Head', rx(-face * .52))
    tgt = K([0, -.23, .03, .97], [.10, -.22, .01, .975], [.24, .02, -.02, .95], [.38, .50, -.10, .80], [.48, .66, -.26, .54], [.57, .42, -.46, .33], [.655, -.10, -.44, .32], [.73, -.24, -.28, .46], [.84, -.24, -.08, .80], [.93, -.23, .01, .95]); pole = nz(K([0, .7, -.55, 0], [.30, .8, .30, -.1], [.46, .85, .55, -.2], [.58, .85, -.05, -.5], [.68, .55, -.75, -.3], [.84, .6, -.8, 0])); tw = A([0, 6], [.26, -34], [.44, -10], [.58, 34], [.68, 48], [.82, 22], [.94, 8]); reach = A([0, 13], [.30, 9], [.52, -4], [.66, 6], [.82, 13])
    for S, g in (('Left', 1), ('Right', -1)):
        k = 1 if g > 0 else 0.985; b.put(S + 'Shoulder', ry(-g * reach) @ rz(g * reach * .55)); b.arm(S, tgt * k + (0 if g > 0 else np.array([.012, -.01, -.01])), pole, tw)
    fl = A([0, -5], [.30, -2], [.46, 5], [.58, 26], [.69, 47], [.77, 37], [.85, 16], [.93, 1]); ab = A([0, 2.5], [.32, 3], [.48, 6], [.60, 14], [.70, 22], [.79, 33], [.87, 25], [.94, 9]); sp = A([0, 0], [.50, -4], [.64, 6], [.73, 27], [.81, 24], [.90, 6]); kn = A([0, 5], [.30, 9], [.44, 32], [.56, 86], [.67, 121], [.75, 100], [.83, 48], [.91, 13]); pt = A([0, 62], [.36, 58], [.56, 30], [.69, -14], [.78, -8], [.88, 34], [.95, 58]); ou = A([0, 0], [.55, 4], [.70, 30], [.80, 26], [.92, 4])
    for S, j in (('Left', 0), ('Right', 1)): m = lambda x: np.roll(x, j); b.leg(S, m(fl), m(ab), m(sp), m(kn), m(pt), m(ou))
    # hông: chìm khi thu chân; thân vọt tới sau cú đạp rồi chậm lại lúc thu tay
    v = K([0, 1.42], [.14, 1.16], [.34, .92], [.50, 1.02], [.60, 1.06], [.71, .62], [.79, .72], [.90, 1.38])[:, 0]; z = np.cumsum(v / v.mean() - 1) / N * 1.6 * T0 * .9; z -= z.mean(); y = K([0, -.135], [.32, -.150], [.55, -.185], [.68, -.215], [.82, -.175], [.92, -.140])[:, 0]; h = np.stack([0 * p, y, z], 1); return b.clip(name, T0, h, 2.6)
def tread(name='dung_nuoc', T0=1.28, N=40):
    p = np.arange(N) / N; w = 2 * np.pi * p; b = Body(N); o = np.ones(N); b.put('Hips', rx((13 + 1.5 * np.sin(2 * w)) * D) @ ry(3 * D * np.sin(w)) @ rz(2 * D * np.sin(w + .4)))
    for k, a in (('Spine', -2), ('Spine1', -3), ('Spine2', -3)): b.put(k, rx((a + .7 * np.sin(2 * w + .5)) * D) @ ry(-1.4 * D * np.sin(w)))
    b.put('Neck', rx(-4 * D * o)); b.put('Head', rx((-5 + 1.2 * np.sin(2 * w + 1)) * D))
    for S, g, f in (('Left', 1, 0.0), ('Right', -1, .45)):
        a = w + f; b.put(S + 'Shoulder', rz(g * 4 * D * o)); tgt = np.stack([.46 + .27 * np.cos(a), -.44 + .045 * np.sin(2 * a), .56 + .10 * np.sin(a) - .10 * np.cos(a)], 1); pole = nz(np.stack([.8 * o, -.35 + .1 * np.sin(a), -.55 * o], 1)); b.arm(S, tgt, pole, (8 + 30 * np.sin(a)) * D)
    for S, f in (('Left', 0.0), ('Right', np.pi)):
        a = w + f; b.leg(S, (58 + 7 * np.sin(a)) * D, (25 + 5 * np.cos(a)) * D, (-4 + 27 * np.sin(a)) * D, (80 + 27 * np.cos(a)) * D, (18 + 24 * np.cos(a + .6)) * D, (10 + 8 * np.sin(a)) * D)
    h = np.stack([.012 * np.sin(w), -.575 + .014 * np.sin(2 * w + .8), .01 * np.sin(2 * w)], 1); return b.clip(name, T0, h)
