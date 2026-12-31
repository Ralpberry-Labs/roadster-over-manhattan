# The two passengers, from an anatomical body: shape controls, a skeleton, smooth surfaces. Metres, +z ahead, +y up, +x to her left.
import numpy as np, json
from pathlib import Path
from functools import lru_cache
import scipy.sparse as sp
ROOT = Path(__file__).resolve().parents[2]
MH = ROOT / 'data/mh/makehuman/data'

def load():
    V, G, cur = [], {}, None
    for line in open(MH / '3dobjs/base.obj'):
        a = line.split()
        if not a: continue
        if a[0] == 'v': V.append([float(x) for x in a[1:4]])
        elif a[0] == 'g': cur = G.setdefault(a[1], [])
        elif a[0] == 'f': cur.append([int(x.split('/')[0]) - 1 for x in a[1:]])
    return np.array(V) * .1, {k: v for k, v in G.items()}
V0, G = load()
@lru_cache(None)
def target(name):
    i, d = [], []
    for line in open(MH / 'targets' / (name + '.target')):
        a = line.split()
        if a and a[0].isdigit(): i.append(int(a[0])); d.append([float(x) for x in a[1:4]])
    return np.array(i, int), np.array(d).reshape(-1, 3) * .1
def add(v, name, w=1.):
    for n in ([name.replace('*', s) for s in 'lr'] if '*' in name else [name]):
        i, d = target(n)
        if len(i): v[i] += d * w
def delta(names):
    v = np.zeros_like(V0)
    for n in names if isinstance(names, (list, tuple)) else [names]: add(v, n)
    return v
def center(v, g): return v[sorted({i for f in G[g] for i in f})].mean(0)

# ---- smooth surfaces: each round splits every face in four. Kept as matrices, so anything stored per point can follow
def split(faces, n):
    F = np.array([f if len(f) == 4 else f + [f[-1]] for f in faces])
    e = np.stack([F, np.roll(F, -1, 1)], -1).reshape(-1, 2)
    own = np.repeat(np.arange(len(F)), 4)
    k = e[:, 0] != e[:, 1]
    s = np.sort(e, 1); key = s[:, 0].astype(np.int64) * n + s[:, 1]
    u, inv, cnt = np.unique(key[k], return_inverse=True, return_counts=True)
    E = np.stack([u // n, u % n], 1); ne = len(E); nf = len(F)
    eid = np.full(len(e), -1); eid[k] = inv
    # face points
    fp = sp.csr_matrix((np.full(nf * 4, .25), (np.repeat(np.arange(nf), 4), F.ravel())), (nf, n))
    # edge points
    ef = sp.csr_matrix((np.ones(k.sum()), (inv, own[k])), (ne, nf))
    mid = sp.csr_matrix((np.full(ne * 2, .5), (np.repeat(np.arange(ne), 2), E.ravel())), (ne, n))
    inner = cnt == 2
    ep = sp.diags(np.where(inner, .5, 1.)) @ mid + sp.diags(np.where(inner, .25, 0.)) @ (ef @ fp)
    # old points
    val = np.bincount(E.ravel(), minlength=n).astype(float); val[val == 0] = 1
    rim = np.zeros(n, bool); rim[E[~inner].ravel()] = True
    ve = sp.csr_matrix((np.ones(ne * 2), (E.ravel(), np.repeat(np.arange(ne), 2))), (n, ne))
    vf = sp.csr_matrix((np.ones(nf * 4), (F.ravel(), np.repeat(np.arange(nf), 4))), (n, nf))
    fv = np.asarray(vf.sum(1)).ravel(); fv[fv == 0] = 1
    I = sp.identity(n, format='csr')
    a = sp.diags(1 / val) @ (sp.diags(1 / fv) @ vf @ fp) + sp.diags(2 / val) @ (sp.diags(1 / val) @ ve @ mid) + sp.diags((val - 3) / val) @ I
    re = ve @ sp.diags((~inner).astype(float)) @ mid
    rs = np.asarray((ve @ sp.diags((~inner).astype(float))).sum(1)).ravel(); rs[rs == 0] = 1
    b = .5 * I + .5 * (sp.diags(1 / rs) @ re)
    used = np.bincount(F.ravel(), minlength=n) > 0
    vp = sp.diags((~rim & used).astype(float)) @ a + sp.diags((rim | ~used).astype(float)) @ sp.csr_matrix(sp.diags((rim).astype(float)) @ b + sp.diags((~used).astype(float)) @ I)
    M = sp.vstack([vp, ep, fp]).tocsr()
    q = eid.reshape(-1, 4); prev = np.roll(q, 1, 1)
    out = []
    for j in range(4):
        # a triangle keeps its last corner only once
        ok = (F[:, j] != F[:, (j + 1) % 4]) if j == 2 else np.ones(nf, bool)
        nx = q[:, j].copy(); pv = prev[:, j].copy()
        if j == 3:
            ok = F[:, 3] != F[:, 2]
        tri = F[:, 3] == F[:, 2]
        if j == 2: ok = np.ones(nf, bool); nx = np.where(tri, q[:, 3], nx)
        if j == 0: pv = q[:, 3]
        out.append(np.stack([F[:, j], n + nx, n + ne + np.arange(nf), n + pv], 1)[ok])
    return M, np.concatenate(out)
def normals(p, F):
    n = np.zeros_like(p); d = np.cross(p[F[:, 2]] - p[F[:, 0]], p[F[:, 3]] - p[F[:, 1]])
    for j in range(4): np.add.at(n, F[:, j], d)
    return n / np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-12)

# ---- skeleton
SK = json.load(open(MH / 'rigs/default.mhskel')); WT = json.load(open(MH / 'rigs/default_weights.mhw'))['weights']
NAMES = list(SK['bones'])
def joints(v):
    J = {k: v[np.array(i)].mean(0) for k, i in SK['joints'].items()}
    return {b: (J[q['head']], J[q['tail']]) for b, q in SK['bones'].items()}
def weights():
    W = np.zeros((len(V0), len(NAMES)))
    for b, l in WT.items():
        for i, w in l: W[i, NAMES.index(b)] = w
    s = W.sum(1); W[s > 0] /= s[s > 0, None]
    return W
def kids(b): return [b] + [k for c, q in SK['bones'].items() if q['parent'] == b for k in kids(c)]
def rot(ax, a):
    ax = np.array(ax, float); ax /= np.linalg.norm(ax); K = np.array([[0, -ax[2], ax[1]], [ax[2], 0, -ax[0]], [-ax[1], ax[0], 0]])
    return np.eye(3) + np.sin(a) * K + (1 - np.cos(a)) * K @ K
def pose(v, W, moves):
    # moves: [(bone, axis, angle)] applied from the body outwards
    n = len(NAMES); R = [np.eye(3)] * n; t = [np.zeros(3)] * n; J = joints(v)
    for b, ax, a in moves:
        r = rot(ax, a); i = NAMES.index(b); c = R[i] @ J[b][0] + t[i]
        for k in kids(b): k = NAMES.index(k); R[k] = r @ R[k]; t[k] = r @ (t[k] - c) + c
    out = np.zeros_like(v); use = W.sum(1) > 0
    for i in range(n):
        w = W[:, i]; k = w > 0
        if k.any(): out[k] += w[k, None] * (v[k] @ R[i].T + t[i])
    out[~use] = v[~use]
    return out
