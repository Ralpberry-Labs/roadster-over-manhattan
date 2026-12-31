# a small picture of a mesh, to check shapes without starting the game
import numpy as np
from PIL import Image
def tri(F): return np.concatenate([F[:, [0, 1, 2]], F[:, [0, 2, 3]]]) if F.shape[1] == 4 else F
def draw(p, F, col=None, size=(700, 700), c=(0, 0, 0), h=.3, yaw=0, pitch=0, light=(.4, .6, .8), wire=False):
    T = tri(F); W, H = size; cy, sy = np.cos(yaw), np.sin(yaw); cp, sp_ = np.cos(pitch), np.sin(pitch)
    R = np.array([[1, 0, 0], [0, cp, -sp_], [0, sp_, cp]]) @ np.array([[cy, 0, -sy], [0, 1, 0], [sy, 0, cy]])
    q = (p - np.array(c)) @ R.T; s = H / h; x = q[:, 0] * s + W / 2; y = H / 2 - q[:, 1] * s; z = q[:, 2]
    n = np.zeros_like(q); d = np.cross(q[T[:, 1]] - q[T[:, 0]], q[T[:, 2]] - q[T[:, 0]])
    for j in range(3): np.add.at(n, T[:, j], d)
    n /= np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-12)
    L = np.array(light); L = L / np.linalg.norm(L); sh = .25 + .75 * np.maximum(0, n @ L)
    C = (np.full((len(p), 3), .8) if col is None else np.asarray(col, float)[:, :3]) * sh[:, None]
    zb = np.full((H, W), -1e9); im = np.full((H, W, 3), .16)
    k = d[:, 2] > 0; T = T[k]
    X, Y, Z = x[T], y[T], z[T]
    ok = (X.max(1) > 0) & (X.min(1) < W) & (Y.max(1) > 0) & (Y.min(1) < H)
    for t in np.nonzero(ok)[0]:
        a, b, e = X[t], Y[t], Z[t]
        x0, x1, y0, y1 = max(0, int(a.min())), min(W - 1, int(a.max()) + 1), max(0, int(b.min())), min(H - 1, int(b.max()) + 1)
        if x1 < x0 or y1 < y0: continue
        g, j = np.meshgrid(np.arange(x0, x1 + 1) + .5, np.arange(y0, y1 + 1) + .5)
        D = (b[1] - b[2]) * (a[0] - a[2]) + (a[2] - a[1]) * (b[0] - b[2])
        if abs(D) < 1e-9: continue
        u = ((b[1] - b[2]) * (g - a[2]) + (a[2] - a[1]) * (j - b[2])) / D; v = ((b[2] - b[0]) * (g - a[2]) + (a[0] - a[2]) * (j - b[2])) / D; w = 1 - u - v
        m = (u >= -1e-6) & (v >= -1e-6) & (w >= -1e-6); zz = u * e[0] + v * e[1] + w * e[2]
        S = zb[y0:y1 + 1, x0:x1 + 1]; m &= zz > S
        if not m.any(): continue
        S[m] = zz[m]; cc = u[..., None] * C[T[t, 0]] + v[..., None] * C[T[t, 1]] + w[..., None] * C[T[t, 2]]
        if wire: cc = np.where((np.minimum(np.minimum(u, v), w) < .06)[..., None], cc * .5, cc)
        im[y0:y1 + 1, x0:x1 + 1][m] = cc[m]
    return (np.clip(im, 0, 1) ** (1 / 1.9) * 255).astype(np.uint8)
def sheet(path, ims, cols=4):
    h, w = ims[0].shape[:2]; r = -(-len(ims) // cols); o = np.zeros((h * r, w * cols, 3), np.uint8)
    for i, m in enumerate(ims): o[i // cols * h:(i // cols + 1) * h, i % cols * w:(i % cols + 1) * w] = m
    Image.fromarray(o).save(path, quality=88)
