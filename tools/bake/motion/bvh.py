"""Đọc BVH (dữ liệu CMU), tính vị trí khớp trong không gian; chỉ dùng numpy."""
import numpy as np
U = (1.0 / 0.45) * 2.54 / 100.0   # đơn vị CMU -> mét
def load(path):
    T = open(path, encoding='utf8', errors='replace').read().split(); i = 0; J = []; st = []; assert T[0] == 'HIERARCHY'; i = 1; end = False
    while T[i] != 'MOTION':
        t = T[i]
        if t in ('ROOT', 'JOINT'): J.append(dict(n=T[i + 1], p=st[-1] if st else -1, off=None, ch=[])); cur = len(J) - 1; i += 2
        elif t == 'End': J.append(dict(n=J[st[-1]]['n'] + '_end', p=st[-1], off=None, ch=[])); cur = len(J) - 1; i += 2
        elif t == '{': st.append(cur); i += 1
        elif t == '}': st.pop(); i += 1
        elif t == 'OFFSET': J[st[-1]]['off'] = np.array([float(x) for x in T[i + 1:i + 4]]) * U; i += 4
        elif t == 'CHANNELS': n = int(T[i + 1]); J[st[-1]]['ch'] = T[i + 2:i + 2 + n]; i += 2 + n
        else: raise ValueError(t)
    i += 1; assert T[i] == 'Frames:'; F = int(T[i + 1]); dt = float(T[i + 4]); D = np.array(T[i + 5:], float).reshape(F, -1)
    return J, D, dt
def rot(ax, a):
    c, s = np.cos(a), np.sin(a); o, z = np.ones_like(c), np.zeros_like(c)
    M = {'X': [[o, z, z], [z, c, -s], [z, s, c]], 'Y': [[c, z, s], [z, o, z], [-s, z, c]], 'Z': [[c, -s, z], [s, c, z], [z, z, o]]}[ax]
    return np.moveaxis(np.array(M), (0, 1), (-2, -1))
def fk(J, D):
    """-> R[khớp] (F,3,3) xoay thế giới, P[khớp] (F,3) vị trí thế giới"""
    F = len(D); k = 0; R, P = [], []
    for j in J:
        M = np.broadcast_to(np.eye(3), (F, 3, 3)).copy(); t = np.zeros((F, 3))
        for c in j['ch']:
            v = D[:, k]; k += 1
            if c.endswith('position'): t[:, 'XYZ'.index(c[0])] = v * U
            else: M = M @ rot(c[0], np.radians(v))
        if j['p'] < 0: R.append(M); P.append(t + j['off'])
        else: R.append(R[j['p']] @ M); P.append(P[j['p']] + (R[j['p']] @ (j['off'])[:, None])[..., 0] + t)
    return R, P
