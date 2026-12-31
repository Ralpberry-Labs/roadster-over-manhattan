# hair as a groom: a few thousand guide curves grown from the scalp. They follow the parting, lie over one another, fall, rest on the
# shoulders, gather into locks and wave. The game draws tens of thousands of single hairs along them.
from figure import *
K = 24
def unit(a): return a / np.maximum(np.linalg.norm(a, axis=-1, keepdims=True), 1e-9)
def grow(o, seed=3):
    rng = np.random.default_rng(seed + o.k); k = o.k; p, w, n, _ = o.full; e = o.eyes[0] * [0, 1, 1]; hd = w[:, 4] > .5
    # a body to lie on: skin and dress together
    c = o.cloth; keep = np.isin(c.k, [0, 2, 4]); bp = np.concatenate([p, c.p[keep]]); bn = np.concatenate([n, tnormals(c.p, c.t)[keep]]); sk = Skin(bp, bn)
    C = np.array([0, e[1] + .012, .018]); q = p[hd]; qn = n[hd]; d = q - C; az = np.degrees(np.arctan2(abs(d[:, 0]), d[:, 2])); y = q[:, 1] - e[1]
    ear = ((abs(q[:, 0]) > .066) & (y < .022) & (y > -.052) & (q[:, 2] < .045) & (q[:, 2] > -.012))
    line = np.interp(az, [0, 18, 34, 50, 62, 72, 80, 96, 112, 140, 180], np.array([.064, .0655, .062, .052, .032, .006, -.004, .026, -.004, -.060, -.076]) - np.array([.006, .007, .008, .008, .006, .002, 0, 0, 0, 0, 0])) if k == 0 else np.interp(az, [0, 18, 34, 50, 62, 72, 80, 96, 112, 140, 180], np.array([.066, .067, .062, .050, .026, -.002, -.012, .016, -.010, -.062, -.078]) - np.array([.008, .009, .009, .008, .005, .002, 0, 0, 0, 0, 0]))
    scalp = (y > line) & ~ear & (abs(qn).sum(1) > 0); o.scalp = (C, line)
    # even spread of roots
    i = np.nonzero(scalp)[0]; i = rng.permutation(i); T = cKDTree(q[i]); r = .0043; ok = np.ones(len(i), bool); pick = []
    for j in range(len(i)):
        if ok[j]: pick.append(i[j]); ok[T.query_ball_point(q[i[j]], r * (.75 if q[i[j]][1] - e[1] > .05 else 1.05))] = False
    R = q[pick]; Rn = qn[pick]; Ra = np.degrees(np.arctan2(abs(R[:, 0]), (R - C)[:, 2])); Ry = R[:, 1] - e[1]; m = len(R)
    xp = [.019, .004][k]; part = xp + .004 * np.sin(R[:, 2] * 60); s = np.sign(R[:, 0] - part + rng.normal(0, .0012, m)); s[s == 0] = 1
    behind = (R[:, 2] < -.045); s = np.where(behind, np.sign(R[:, 0] + rng.normal(0, .02, m)), s)
    up = smooth(-.07, .115, Ry); D = .0025 + [.014, .013][k] * up ** 1.1 + rng.uniform(0, .006, m) * (up + .3); jit = rng.normal(0, 1, (m, 3)); lat = .06 + .94 * smooth(-.070, .010, R[:, 2]); ln_ = np.sin(R[:, 0] * 170 + 2 * np.sin(R[:, 2] * 90 + k)) * np.sin(R[:, 2] * 120 + 1.7 * np.sin(R[:, 0] * 80)) ; D += (.0035 + .0045 * ln_) * smooth(-.02, .06, Ry); dpt = np.where(R[:, 2] > -.05, abs(R[:, 0] - part), .05); D *= .42 + .58 * smooth(0, .040, dpt)
    front = Ra < 78; fr = np.where(front, 1., -1.); crown = np.array([0, e[1] + .050, -.088])
    if k == 0: Ln = np.where(front, .455, .50) - .05 * (rng.uniform(0, 1, m) ** 2) - .17 * rng.uniform(0, 1, m) ** 2.2; fwd = front & (rng.uniform(0, 1, m) < np.where(s > 0, .10, .94)); tie = np.zeros(m, bool); tend = (Ra < 66) & (Ry > .020) & (rng.uniform(0, 1, m) < np.where(s < 0, .50, 0)); fwd |= tend
    else:
        tend = (Ra > 26) & (Ra < 66) & (Ry < .070) & (rng.uniform(0, 1, m) < .26); tie = (Ry > -.012) & ~tend; Ln = np.where(tie, .43, .38) - .08 * rng.uniform(0, 1, m); Ln[tend] = .17 + .12 * rng.uniform(0, 1, tend.sum()); fwd = tend.copy(); D = np.where(tie, D * .80 + .001, D * .9)
    P = R + Rn * .0004; V = unit(Rn * .40 + np.stack([s * .6 * lat, 0 * s, -.5 + 0 * s], 1)); ds = .0045; S = int(.5 / ds) + 2; path = [P.copy()]; done = np.zeros(m, bool); hy = e[1] - .105
    face_w = .0590
    for it in range(S):
        a = it * ds; y = P[:, 1] - e[1]; tp = smooth(.035, .100, y); on = P[:, 1] > hy; sx = np.stack([s, 0 * s, 0 * s], 1)
        bk = smooth(-.01, .085, P[:, 2]) * (np.where(s > 0, 1.15, .62) if k == 0 else .95) * np.where(tend, .10, 1); d0 = sx * ((.02 + 1.05 * tp) * lat)[:, None] + np.array([0, -1., 0]) * (1 - .55 * tp)[:, None] + np.array([0, 0, -1.]) * (bk + .25 * tp)[:, None]
        if k == 1:
            g = crown - np.array([0, .022, 0]) * smooth(.06, .02, Ry)[:, None] - P; far = np.linalg.norm(g, axis=1); g[:, 1] -= .055 * smooth(.03, .10, far) * smooth(.055, .03, y) + .11 * smooth(.030, .075, P[:, 2]) * smooth(.012, .040, abs(P[:, 0])) * smooth(.012, .035, y); done |= tie & (far < .034); tt = tie & ~done; ar = unit(g); d0[tt] = (ar + sx * .30 * smooth(.05, .16, far)[:, None] * np.array([1, 0, 0]))[tt]; d0[done] = np.array([0, -1, -.10]) + sx[done] * .62 * np.clip(abs(jit[done, :1]), 0, 1.6) * smooth(.02, .16, e[1] + .02 - P[done, 1])[:, None] ** .5
        # below the jaw: in front of the shoulder or behind it
        nearsh = smooth(hy + .02, hy - .05, P[:, 1]) * smooth(hy - .15, hy - .07, P[:, 1]); fall = np.array([0, -1., 0]) + (sx * [0, .34][k] * np.clip(abs(jit[:, :1]), 0, 1.6) * smooth(hy - .16, hy + .02, P[:, 1])[:, None] if k == 1 else 0) + np.array([0, 0, 1.]) * (np.where(fwd, .72, -.80) * nearsh)[:, None] + sx * np.where(fwd, .12, .02)[:, None] * nearsh[:, None]
        t = np.where(on[:, None], d0, fall) + jit * .035; dist, ix = sk.k.query(P, 4); nn = unit(sk.n[ix].mean(1)); near = dist[:, 0] < D + .012; off = dist[:, 0] - D; t = np.where(near[:, None], t - nn * np.minimum(0, (t * nn).sum(1))[:, None] - nn * (np.maximum(0, (t * nn).sum(1)) * .9)[:, None], t) - nn * (np.clip(off / .012, 0, 1.6) * np.where(P[:, 1] > e[1] - [.030, .060][k], .8, np.where(P[:, 1] > hy, .10, .05 + .30 * smooth(hy - .06, hy - .13, P[:, 1]))))[:, None]
        V = unit(V * (1 - .30) + unit(t) * .30); P = P + V * ds; gap = D * smooth(0, np.where(dpt < .012, .012, .030), a + .004) + .0008; gap = np.where(P[:, 1] < hy, np.minimum(gap, .014 + .6 * D), gap)
        h = ((P[:, None] - sk.p[ix]) * sk.n[ix]).sum(-1).mean(1); P = np.where((h < gap)[:, None], sk.out(P, gap), P)
        # the face stays free
        inface = (P[:, 2] > .040) & (P[:, 1] < e[1] + np.where(tend, [.030, .020][k], .040)) & (P[:, 1] > hy); need = face_w + .004 * (1 + jit[:, 0]) + .010 * smooth(.05, .10, P[:, 2]) - .012 * smooth(e[1] - .03, hy, P[:, 1]) - .004 * tend; lack = np.where(inface, need - P[:, 0] * s, 0); P[:, 0] += s * np.clip(lack, 0, .0035)
        path.append(P.copy())
    path = np.stack(path, 1)  # m, S+1, 3
    for _ in range(3): path[:, 1:-1] = .25 * path[:, :-2] + .5 * path[:, 1:-1] + .25 * path[:, 2:]
    seg = np.r_[0, np.arange(1, S + 1)] * ds; al = np.concatenate([np.zeros((m, 1)), np.cumsum(np.linalg.norm(np.diff(path, axis=1), axis=2), 1)], 1); Gd = np.zeros((m, K, 3)); u = np.linspace(0, 1, K)
    for j in range(m): Gd[j] = np.stack([np.interp(u * min(Ln[j], al[j, -1]), al[j], path[j, :, x]) for x in range(3)], 1)
    # ---- locks: neighbours close up towards the tips and wave together
    group = (s > 0) * 1 + fwd * 2 + tie * 4 + tend * 8; mid = Gd[:, K // 2]; key = np.concatenate([R * [1, 1, 1], mid * .9], 1); cl = np.full(m, -1); cen = []
    for g in np.unique(group):
        i = np.nonzero(group == g)[0]; cnt = max(1, round(len(i) / [13, 9][k])); far = np.full(len(i), 1e9); c0 = i[0]; loc = [c0]
        for _ in range(cnt - 1): far = np.minimum(far, np.linalg.norm(key[i] - key[loc[-1]], axis=1)); loc.append(i[np.argmax(far)])
        a = cKDTree(key[loc]).query(key[i])[1]; cl[i] = a + len(cen); cen += loc
    cen = np.array(cen); nc = len(cen); mean = np.zeros((nc, K, 3)); np.add.at(mean, cl, Gd); mean /= np.bincount(cl, minlength=nc)[:, None, None]
    L_ = np.zeros(nc); np.add.at(L_, cl, Ln); L_ /= np.bincount(cl, minlength=nc); ph = rng.uniform(0, 6.28, nc); lam = rng.uniform(.095, .135, nc) if k == 0 else rng.uniform(.062, .088, nc); amp = rng.uniform(.012, .020, nc) if k == 0 else rng.uniform(.013, .022, nc)
    amp[np.isin(group[cen], np.unique(group[tend]))] *= .62; lam[np.isin(group[cen], np.unique(group[tend]))] *= .85; tight = rng.uniform(.52, .80, nc)
    # curls start where the hair leaves the head (or the tie)
    yy = mean[:, :, 1]; start = np.argmax(yy < e[1] + [-.005, .02][k], axis=1) / (K - 1); start = np.where(start == 0, .2, start)
    ten = unit(np.gradient(mean, axis=1)); dist, ix = sk.k.query(mean.reshape(-1, 3), 4); nn = unit(sk.n[ix].mean(1)).reshape(nc, K, 3); nn = unit(nn - ten * (nn * ten).sum(-1, keepdims=True)); bb = np.cross(ten, nn)
    ramp = smooth(0, 1, (u[None] - start[:, None] * .8) / .45); f = 6.2832 * u[None] * L_[:, None] / lam[:, None] + ph[:, None]; A = amp[:, None] * ramp; curl = [.45, .85][k]; off = bb * (A * np.cos(f))[..., None] + nn * (A * curl * (np.sin(f) + .35))[..., None]
    pull = (tight[cl][:, None] * smooth(.10, .95, u)[None] * .85)[..., None]; vary = 1 + .16 * jit[:, :1, None] * 1; G2 = Gd + (mean[cl] - Gd) * pull + off[cl] * vary
    for _ in range(2):
        q2 = G2[:, 2:].reshape(-1, 3); G2[:, 2:] = sk.out(q2, .0016).reshape(m, K - 2, 3)
    o.G = G2; o.cl = cl; o.gs = s; o.group = group; o.Ln = Ln; o.tie = tie
    # each guide's companions inside its own lock
    near = np.zeros((m, 4), int)
    for g in range(nc):
        i = np.nonzero(cl == g)[0]; d_, a = cKDTree(R[i]).query(R[i], min(4, len(i))); a = a.reshape(len(i), -1); near[i] = i[np.concatenate([a, np.repeat(a[:, -1:], 4 - a.shape[1], 1)], 1)]
    o.near = near; return o
def show(o, S, strands=16000, size=(620, 760)):
    # a quick picture: hairs as lines over the body
    from PIL import Image; import peek
    rng = np.random.default_rng(1); m = len(o.G); g = rng.integers(0, m, strands); g2 = o.near[g, rng.integers(0, 4, strands)]; a = rng.uniform(0, 1, strands)[:, None, None]; r = rng.normal(0, 1, (strands, 1, 3)) * .0022; tt = np.linspace(0, 1, K)[None, :, None]; H = o.G[g] * (1 - a * .8) + o.G[g2] * a * .8 + r * (1 - .3 * tt) * np.minimum(1, tt * 8)
    base = np.array([[.16, .085, .05], [.72, .50, .27]][o.k]); c = o.cloth; pal = np.array([[.6, .05, .09], [.45, .75, .9], [.5, .82, .95], [.3, .6, .8], [.42, .72, .88], [.35, .05, .07]]); L1 = o.lods[1]; Pm = np.concatenate([o.p, c.p]); Tm = np.concatenate([tris(L1), c.t + len(o.p)]); Cm = np.concatenate([np.tile([.8, .6, .5], (len(o.p), 1)), pal[c.k.astype(int)]]); ims = []
    for yaw in (0, .75, 1.57, 2.6, 3.14):
        ce = np.array([0, o.eyes[0][1] - .10, 0]); h = .62; W, HH = size; im = peek.draw(Pm, Tm, Cm, c=ce, h=h, yaw=yaw, size=size).astype(float) / 255; cy, sy = np.cos(yaw), np.sin(yaw); Rm = np.array([[cy, 0, -sy], [0, 1, 0], [sy, 0, cy]])
        zb = np.full((HH, W), -1e9); q = (Pm - ce) @ Rm.T; s = HH / h; t = q[Tm]; vv = np.concatenate([q[Tm].mean(1), q]); xi = (vv[:, 0] * s + W / 2).astype(int); yi = (HH / 2 - vv[:, 1] * s).astype(int); ok = (xi > 1) & (xi < W - 2) & (yi > 1) & (yi < HH - 2)
        for dx in (-1, 0, 1):
            for dy in (-1, 0, 1): np.maximum.at(zb, (yi[ok] + dy, xi[ok] + dx), vv[ok][:, 2] - .002)
        u = np.linspace(0, 1, K * 14); f = u * (K - 1); i0 = np.minimum(f.astype(int), K - 2); w = (f - i0)[None, :, None]; Q = (H[:, i0] * (1 - w) + H[:, i0 + 1] * w - ce) @ Rm.T; Tn = unit(np.gradient(Q, axis=1)); l = unit(np.array([.4, .6, .8])); sh = np.sqrt(np.clip(1 - (Tn @ l) ** 2, 0, 1)); hv = unit(l + [0, 0, 1]); sp_ = np.clip(1 - (Tn @ hv) ** 2, 0, 1) ** 40
        xi = (Q[..., 0] * s + W / 2).astype(int).ravel(); yi = (HH / 2 - Q[..., 1] * s).astype(int).ravel(); z = Q[..., 2].ravel(); col = (base * (.25 + .75 * sh[..., None]) * rng.uniform(.75, 1.2, (strands, 1, 1)) + sp_[..., None] * .22).reshape(-1, 3); ok = (xi >= 0) & (xi < W) & (yi >= 0) & (yi < HH); ok[ok] &= z[ok] > zb[yi[ok], xi[ok]]; od = np.argsort(z[ok]); im[yi[ok][od], xi[ok][od]] = np.clip(col[ok][od], 0, 1) ** (1 / 1.9); ims.append((im * 255).astype(np.uint8))
    peek.sheet(S, ims, 5)
