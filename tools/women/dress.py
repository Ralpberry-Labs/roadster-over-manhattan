# their clothes: cut from the smooth surface of the body itself, laid over it and drawn tight, so cloth and body always fit
from shape import *
from scipy.spatial import cKDTree
def smooth(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def tris(Q): return np.concatenate([Q[:, [0, 1, 2]], Q[:, [0, 2, 3]]])
class Mesh:
    # p places, w weights of the 17 bones, uv metres along and across the cloth, k which kind of cloth, t triangles
    def __init__(s, p, w, uv, k, t): s.p, s.w, s.uv, s.k, s.t = p, w, uv, np.broadcast_to(np.asarray(k, float), len(p)).copy(), t
    def join(a, b): return Mesh(np.concatenate([a.p, b.p]), np.concatenate([a.w, b.w]), np.concatenate([a.uv, b.uv]), np.concatenate([a.k, b.k]), np.concatenate([a.t, b.t + len(a.p)]))
def tnormals(p, t):
    n = np.zeros_like(p); d = np.cross(p[t[:, 1]] - p[t[:, 0]], p[t[:, 2]] - p[t[:, 0]])
    for j in range(3): np.add.at(n, t[:, j], d)
    return n / np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-12)
def cut(p, t, f, *more):
    # keeps the part of a surface where f > 0, with a clean edge along f = 0. more: values per point that go along
    s = f[t] > 0; n = s.sum(1); keep = [t[n == 3]]; A = [p, *more]; cache = {}; new = []
    def mid(a, b):
        k = (min(a, b), max(a, b))
        if k not in cache: cache[k] = len(p) + len(new); new.append((a, b, f[a] / (f[a] - f[b])))
        return cache[k]
    extra = []
    for q, c in zip(t[(n == 1) | (n == 2)], n[(n == 1) | (n == 2)]):
        g = [f[i] > 0 for i in q]; o = g.index(True) if c == 1 else g.index(False); a, b, e = q[o], q[(o + 1) % 3], q[(o + 2) % 3]
        if c == 1: extra.append((a, mid(a, b), mid(a, e)))
        else: m, r = mid(a, b), mid(a, e); extra += [(m, b, e), (m, e, r)]
    if new:
        i = np.array([x[:2] for x in new]); u = np.array([x[2] for x in new])[:, None]
        A = [np.concatenate([a, (a[i[:, 0]] * (1 - (u if a.ndim > 1 else u[:, 0])) + a[i[:, 1]] * (u if a.ndim > 1 else u[:, 0]))]) for a in A]
    T = np.concatenate(keep + ([np.array(extra)] if extra else []))
    u, inv = np.unique(T, return_inverse=True)
    return [a[u] for a in A] + [inv.reshape(-1, 3)]
def rims(t):
    e = np.concatenate([t[:, [0, 1]], t[:, [1, 2]], t[:, [2, 0]]]); s = np.sort(e, 1); _, i, c = np.unique(s, axis=0, return_index=True, return_counts=True)
    return e[i[c == 1]]
def lap(t, n):
    e = np.concatenate([t[:, [0, 1]], t[:, [1, 2]], t[:, [2, 0]]]); e = np.concatenate([e, e[:, ::-1]]); M = sp.csr_matrix((np.ones(len(e)), (e[:, 0], e[:, 1])), (n, n)); M.data[:] = 1
    return sp.diags(1 / np.maximum(np.asarray(M.sum(1)).ravel(), 1)) @ M
class Skin:
    # the surface under the cloth: how far outside of it is a point?
    def __init__(s, p, n): s.p, s.n, s.k = p, n, cKDTree(p)
    def out(s, q, gap):
        d, i = s.k.query(q, 3); w = 1 / (d + 1e-4); w /= w.sum(1, keepdims=True)
        n = (s.n[i] * w[..., None]).sum(1); n /= np.linalg.norm(n, axis=1, keepdims=True); h = ((q[:, None] - s.p[i]) * s.n[i]).sum(-1); h = (h * w).sum(1)
        return q + n * np.maximum(0, gap - h)[:, None]
def drape(p, t, skin, gap, rounds=25, free=None, pull=.6):
    # cloth spans hollows: smoothed again and again, but never through the skin
    L = lap(t, len(p)); r = rims(t); rim = np.zeros(len(p), bool); rim[r.ravel()] = True
    R = sp.csr_matrix((np.ones(len(r) * 2), (np.r_[r[:, 0], r[:, 1]], np.r_[r[:, 1], r[:, 0]])), (len(p), len(p))); R = sp.diags(1 / np.maximum(np.asarray(R.sum(1)).ravel(), 1)) @ R
    for _ in range(rounds):
        q = L @ p; q[rim] = (R @ p)[rim]; w = pull if free is None else pull * free[:, None]; p = p * (1 - w) + q * w; p = skin.out(p, gap)
    return p
def hem(m, depth=.0022):
    # turns the edge of the cloth inwards so that it has thickness
    r = rims(m.t); n = tnormals(m.p, m.t); i = np.unique(r); j = {a: len(m.p) + k for k, a in enumerate(i)}
    q = [(a, b) for a, b in r]; T = np.array([[b, a, j[a]] for a, b in q] + [[b, j[a], j[b]] for a, b in q])
    return Mesh(np.concatenate([m.p, m.p[i] - n[i] * depth]), np.concatenate([m.w, m.w[i]]), np.concatenate([m.uv, m.uv[i]]), np.concatenate([m.k, m.k[i]]), np.concatenate([m.t, T]))
def hull(P):
    P = P[np.lexsort((P[:, 1], P[:, 0]))]
    def half(Q):
        o = []
        for q in Q:
            while len(o) > 1 and (o[-1][0] - o[-2][0]) * (q[1] - o[-2][1]) - (o[-1][1] - o[-2][1]) * (q[0] - o[-2][0]) <= 0: o.pop()
            o.append(q)
        return o[:-1]
    return np.array(half(P) + half(P[::-1]))
def ring(P, c, th):
    # distance from c to the outline of the points P in each direction th
    H = hull(P) - c; K = np.roll(H, -1, 0); d = np.stack([np.sin(th), np.cos(th)], 1); r = np.zeros(len(th)); e = K - H
    den = d[:, None, 0] * e[None, :, 1] - d[:, None, 1] * e[None, :, 0]; den = np.where(abs(den) < 1e-12, 1e-12, den)
    t = (H[None, :, 0] * e[None, :, 1] - H[None, :, 1] * e[None, :, 0]) / den; u = (H[None, :, 0] * d[:, None, 1] - H[None, :, 1] * d[:, None, 0]) / den
    t = np.where((u >= -1e-9) & (u <= 1 + 1e-9) & (t > 0), t, 0); return t.max(1)
def skirt(p, leg, L, top, end, flare, pleats, amp, kind, N=288, M=64, ease=.004, sash=0, seed=1):
    # p: points of torso and legs. From `top` down to `end`; every ring is at least as wide as the body, and widens towards the hem
    rng = np.random.default_rng(seed); th = np.linspace(0, 2 * np.pi, N + 1); c = np.array([0, L['hipz']]); ys = top + (end - top) * np.linspace(0, 1, M + 1) ** 1.0
    R = []
    for y in ys: k = abs(p[:, 1] - y) < .012; R.append(ring(p[k][:, [0, 2]], c, th))
    R = np.array(R); g = np.array([[1, 2, 3, 2, 1]]).T / 9.
    R = np.apply_along_axis(lambda a: np.convolve(np.pad(a, 2, 'edge'), g[:, 0], 'valid'), 0, R)
    # cloth falls straight from the widest point above it, and never turns back in
    out = np.maximum.accumulate(R, 0); g2 = np.hanning(11)[1:-1]; g2 /= g2.sum()
    out = np.apply_along_axis(lambda a: np.convolve(np.pad(a, 4, 'edge'), g2, 'valid'), 0, out); out = np.maximum(out, R)
    drop = np.clip((L['waist'] - ys - .02) / (L['waist'] - end), 0, 1)[:, None]
    out = out + ease + flare * drop ** 1.15
    # folds: many narrow ones for chiffon, a few soft ones for heavy silk
    ph = rng.uniform(0, 6.28, 6); wob = .10 * np.sin(3 * th + ph[0]) + .08 * np.sin(5 * th + ph[1]) + .05 * np.sin(11 * th + ph[2])
    wave = np.sin(pleats * (th + wob * .35) + .5 * np.sin(2 * th + ph[3])); wave = np.sign(wave) * abs(wave) ** .8
    wave2 = np.sin(pleats * .37 * th + ph[4]) * .6; fold = amp * np.clip((drop - .03) / .97, 0, 1) ** .8 * (wave + wave2)
    if sash: fold *= smooth(L['waist'] - sash * .5, L['waist'] - sash * .5 - .05, ys)[:, None]
    out = out + fold + amp * drop * .6
    X = c[0] + out * np.sin(th); Z = c[1] + out * np.cos(th); Y = np.repeat(ys[:, None], N + 1, 1) + (.006 * np.sin(4 * th + ph[5]) * drop)
    P = np.stack([X, Y, Z], -1).reshape(-1, 3); a = np.arange(M)[:, None] * (N + 1) + np.arange(N)[None]; a = a.ravel(); Q = np.stack([a, a + N + 1, a + N + 2, a + 1], 1)
    x = P[:, 0]; y = P[:, 1]; W = np.zeros((len(P), 17)); down = smooth(L['hip'] + .055, L['hip'] - .085, y); side = smooth(-.065, .065, x)
    up = smooth(L['waist'] - .03, L['waist'] + .05, y); W[:, 0] = (1 - down) * (1 - up * .7); W[:, 1] = (1 - down) * up * .7; W[:, 11] = down * side; W[:, 14] = down * (1 - side)
    r = np.linalg.norm(P[:, [0, 2]] - c, axis=1).reshape(M + 1, N + 1); arc = (th[None] - np.pi) * (r.mean(1, keepdims=True))
    uv = np.stack([np.repeat(th[None] / (2 * np.pi), M + 1, 0) if pleats > 12 else arc, np.repeat(ys[:, None], N + 1, 1)], -1).reshape(-1, 2)
    K = np.full(len(P), float(kind))
    if sash: K[abs(P[:, 1] - L['waist']) < sash * .5] = 3
    return Mesh(P, W, uv, K, tris(Q))
