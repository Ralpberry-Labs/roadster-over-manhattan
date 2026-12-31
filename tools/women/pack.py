# writes data/women.bin: both passengers with skin, face shapes, clothes, hair guides, brows, lashes, teeth and jewellery
import os
import sys, warnings, gzip; warnings.filterwarnings('ignore')
from hair import *
PS = 16000.
def i16(a, s=1.): return np.clip(np.round(np.asarray(a) * s), -32767, 32767).astype('<i2')
def u8(a): return np.clip(np.round(np.asarray(a) * 255), 0, 255).astype('u1')
def top4(w):
    i = np.argsort(-w, 1)[:, :4]; b = np.take_along_axis(w, i, 1); b /= b.sum(1, keepdims=True); q = np.floor(b * 255 + .5).astype(int); q[:, 0] += 255 - q.sum(1); return i.astype('u1'), q.astype('u1')
def g(d, r): return np.exp(-(d / r) ** 2)
def weldn(p, t):
    k = np.round(p * 2e5).astype(np.int64); _, inv = np.unique(k, axis=0, return_inverse=True); inv = inv.ravel(); n = np.zeros((inv.max() + 1, 3)); d = np.cross(p[t[:, 1]] - p[t[:, 0]], p[t[:, 2]] - p[t[:, 0]])
    for j in range(3): np.add.at(n, inv[t[:, j]], d)
    return unit(n)[inv]
def clear(o):
    # lids lie on the eye, also where the clear dome in front of the iris stands out
    for e in o.eyes:
        r = o.p - e; l = np.linalg.norm(r, axis=1); c_ = r[:, 2] / np.maximum(l, 1e-9); need = o.R + .0004 + .0017 * smooth(.50, .80, c_); i = (l < need) & (l > o.R - .0035) & (c_ > .15); o.p[i] = e + r[i] / l[i][:, None] * need[i][:, None]
def skinmesh(o):
    # the head gets every corner, the body a quarter of them; where the two meet, the finer edge lies exactly on the coarser one
    k = o.k; Q2, Q1, _ = o.lods; nf = len(Q1); fw = o.w[Q1].mean(1); hf = (fw[:, 4] > .02) | (o.p[Q1].mean(1)[:, 1] > o.L['neck'][1] + .03) & (fw[:, 5:].sum(1) < .3); Qh = np.concatenate([Q2[j * nf:(j + 1) * nf][hf] for j in range(4)]); Qb = Q1[~hf]; p = o.p.copy(); n = normals(o.p, Q2); m = [x.copy() for x in o.m]
    eh = {tuple(sorted(e)) for e in np.concatenate([Q1[hf][:, [i, (i + 1) % 4]] for i in range(4)]).tolist()}; eb = {tuple(sorted(e)) for e in np.concatenate([Qb[:, [i, (i + 1) % 4]] for i in range(4)]).tolist()}
    mids = {}
    for j in range(4):
        q = Q2[j * nf:(j + 1) * nf][hf]; c = Q1[hf]
        for r in range(len(q)): mids[tuple(sorted((c[r, j], c[r, (j + 1) % 4])))] = q[r, 1]
    for e in eh & eb:
        i = mids[e]; p[i] = (p[e[0]] + p[e[1]]) / 2; n[i] = unit(n[e[0]] + n[e[1]])
        for x in m: x[i] = (x[e[0]] + x[e[1]]) / 2
    # normals of the changed faces
    mn = [normals(o.p + x, Q2) - n for x in (o.m[0], o.m[1], o.m[3])]
    use = np.unique(Qh); rest = np.setdiff1d(np.unique(Qb), use); order = np.r_[use, rest]; at = np.full(len(p), -1); at[order] = np.arange(len(order)); nh = len(use)
    p, n, w = p[order], n[order], o.w[order]; m = [x[order] for x in m]; mn = [x[order] for x in mn]; Qh, Qb = at[Qh], at[Qb]
    # ---- what is where on the skin
    e = o.eyes; ey = e[0][1]; ax = abs(p[:, 0]); mo = o.mouth; headw = w[:, 4]; ps = p + m[1] * o.rest; lip = np.where((ps[:, 2] > mo[2] - .030) & (headw > .5), region(ps, o.lm, LIPO, .0011), 0); brow = np.where((p[:, 2] > .03) & (headw > .5), np.maximum(region(p + [0, .0013, 0], o.lm, BRL, .0026), region(p + [0, .0013, 0], o.lm, BRR, .0026)) * smooth(.060, .046, ax), 0)
    line = np.interp(np.degrees(np.arctan2(ax, p[:, 2] - .018)), [0, 18, 34, 50, 62, 72, 80, 96, 112, 140, 180], np.array([.0645, .066, .062, .051, .029, .002, -.008, .021, -.007, -.061, -.077]) - [.007, .008, .0085, .008, .0055, .002, 0, 0, 0, 0, 0]); ear = (ax > .066) & (p[:, 1] - ey < .022) & (p[:, 1] - ey > -.052) & (p[:, 2] < .045) & (p[:, 2] > -.012)
    scalp = smooth(-.004, .009, p[:, 1] - ey - line) * headw * ~ear
    lines = [lash(o, s, u) for s in 'lr' for u in '21']; up = cKDTree(np.concatenate([lines[0][0], lines[2][0]])); lo = cKDTree(np.concatenate([lines[1][0], lines[3][0]])); du, dl = up.query(p)[0], lo.query(p)[0]; re = np.minimum(np.linalg.norm(p - e[0], axis=1), np.linalg.norm(p - e[1], axis=1)); wet = np.clip(1 - np.minimum(du, dl) / .0011, 0, 1) * smooth(o.R + .0012, o.R + .0004, re); liner = np.maximum(g(du, [.0015, .0023][k]), [.35, .55][k] * g(dl, .0009))
    nose = p[(ax < .012) & (p[:, 1] < ey - .015) & (p[:, 1] > mo[1] + .01)]; nose = nose[np.argmax(nose[:, 2])]; cheek = np.array([.043, ey * .52 + mo[1] * .48, .085]); q = np.stack([ax, p[:, 1], p[:, 2]], 1); Dc = np.linalg.norm((q - cheek) * [1, 1.15, .7], axis=1)
    tips = []; blood = .22 * g(Dc, .024) + .16 * g(np.linalg.norm(p - nose, axis=1), .014) + .34 * (ear & (ax > .069)) + .22 * g(np.linalg.norm((q - [0, mo[1], mo[2]]) * [.6, 1, .4], axis=1), .022) * (1 - lip); nail = np.zeros(len(p)); W = weights(); J = o.J
    for r, b in (('L', 7), ('R', 10)):
        hand = w[:, b]; blood += .20 * hand
        for i in range(1, 6):
            A, B = J[f'finger{i}-3.{r}']; d = unit(B - A); L_ = np.linalg.norm(B - A); t = (p - A) @ d / L_; rad = np.linalg.norm(p - A - ((p - A) @ d)[:, None] * d, axis=1); near = (rad < .011) & (t > -.2) & (t < 1.5) & (hand > .5)
            K_ = J[f'finger{i}-1.{r}'][0]; blood += .32 * g(np.linalg.norm(p - K_, axis=1), .010) * hand + .22 * smooth(.2, .9, t) * near
            acr = unit(J[f'finger2-1.{r}'][0] - J[f'finger5-1.{r}'][0]); dor = unit(np.cross(d, acr)); dor = dor * (1 if dor[1] > 0 else -1)
            if i == 1: dor = unit(dor + acr * 1.1 * 1)
            nail = np.maximum(nail, near * smooth(.50, .60, t) * smooth(.52, .66, n @ dor))
    for b, r in (('lowerarm01', .035), ('lowerleg01', .045)):
        for s in 'LR': blood += .22 * g(np.linalg.norm(p - J[b + '.' + s][0], axis=1), r * 1.4)
    under = g(np.linalg.norm((q - [.030, ey - .0145, .105]) * [.6, 1.5, .4], axis=1), .010); mel = .10 + .14 * under + .05 * g(np.linalg.norm((q - [.030, ey + .010, .110]) * [.7, 1, .4], axis=1), .011)
    oil = np.clip(.25 + .5 * g(np.linalg.norm((q - [0, ey + .045, .115]) * [.55, 1, .5], axis=1), .030) + .55 * g(ax, .010) * headw * (p[:, 2] > .10) + .35 * g(np.linalg.norm(q - [0, mo[1] - .032, .10], axis=1), .016), 0, 1); pore = np.where(headw > .5, .42 + .4 * g(Dc, .034) + .4 * g(np.linalg.norm(p - nose, axis=1), .018), .30)
    thin = np.clip(.9 * ear + .55 * g(np.linalg.norm((p - nose) * [.8, 1, 1.4], axis=1), .012) + .5 * (w[:, 7] + w[:, 10]) * .6 + .5 * lip, 0, 1)
    A = np.stack([lip, brow, scalp, wet], 1); B = np.stack([np.clip(blood, 0, 1), mel, oil, pore], 1); C = np.stack([liner, nail, thin, 0 * lip], 1)
    # ---- teeth and tongue, joined on
    v = o.v; add_p = []
    for name, kind in (('helper-upper-teeth', .25), ('helper-lower-teeth', .25), ('helper-tongue', .5)):
        f = G[name]; M, Q = split(f, len(v)); us, iv = np.unique(Q, return_inverse=True); iv = iv.reshape(-1, 4); pp = (M @ v)[us]; nn = normals(pp, iv); mm = [(M @ x)[us] for x in o.mb]; z = len(us); ww = np.zeros((z, 17)); ww[:, 4] = 1; yy = (pp[:, 1] - pp[:, 1].min()) / np.ptp(pp[:, 1]); 
        cc = np.zeros((z, 4)); cc[:, 3] = kind; cc[:, 0] = yy; add_p.append((pp, nn, ww, mm, cc, iv))
    hp = [p[:nh]] + [a[0] for a in add_p]; hn = [n[:nh]] + [a[1] for a in add_p]; hw = [w[:nh]] + [a[2] for a in add_p]; off = nh; Qs = [Qh]
    for a in add_p: Qs.append(a[5] + off); off += len(a[0])
    ex = off - nh; Z = np.zeros((ex, 4)); shift = lambda q: np.where(q >= nh, q + ex, q)
    tint = np.concatenate([complexion(o, p[:nh], n[:nh], p[:nh] + m[1][:nh] * o.rest), np.ones((ex, 3))]); print('complexion', tint.min(0).round(2), tint.max(0).round(2))
    P = np.concatenate(hp + [p[nh:]]); N = np.concatenate(hn + [n[nh:]]); Wt = np.concatenate(hw + [w[nh:]]); A = np.concatenate([A[:nh], Z, A[nh:]]); B = np.concatenate([B[:nh], Z, B[nh:]]); C = np.concatenate([C[:nh]] + [a[4] for a in add_p] + [C[nh:]]); H = off
    ms = [np.concatenate([m[i][:nh]] + [a[3][i] for a in add_p]) for i in range(5)]; mns = [np.concatenate([x[:nh], np.zeros((ex, 3))]) for x in mn]
    return dict(p=P, n=N, w=Wt, A=A, B=B, C=C, H=H, m=ms, mn=mns, tint=tint, Qh=np.concatenate(Qs), Qb=shift(Qb), Ql=None)
LIPO = [61, 185, 40, 39, 37, 0, 267, 269, 270, 409, 291, 375, 321, 405, 314, 17, 84, 181, 91, 146]; BRL = [276, 283, 282, 295, 285, 336, 296, 334, 293, 300]; BRR = [46, 53, 52, 65, 55, 107, 66, 105, 63, 70]
def outline(lm, ix, n=120):
    # both halves of the face averaged, then rounded
    q = lm[ix][:, :2]; mir = {tuple(LIPO): lambda j: (10 - j) % 20}.get(tuple(ix)); q = (q + np.stack([q[[mir(j) for j in range(len(ix))]] * [-1, 1]], 0)[0]) / 2 if mir else (q + lm[BRR if ix is BRL else BRL][:, :2] * [-1, 1]) / 2
    c = np.concatenate([q, q[:1]]); u = np.linspace(0, len(q), n + 1)[:-1]; i = u.astype(int); f = (u - i)[:, None]; N = len(q); g = lambda j: q[(i + j) % N]; return .5 * (2 * g(0) + (g(1) - g(-1)) * f + (2 * g(-1) - 5 * g(0) + 4 * g(1) - g(2)) * f * f + (3 * g(0) - g(-1) - 3 * g(1) + g(2)) * f ** 3)
def region(p, lm, ix, soft):
    # 1 inside an outline seen from the front, fading over its edge
    q = outline(lm, ix); near = np.nonzero((abs(p[:, 0] - q[:, 0].mean()) < np.ptp(q[:, 0]) / 2 + .01) & (abs(p[:, 1] - q[:, 1].mean()) < np.ptp(q[:, 1]) / 2 + .01))[0]; x = p[near, :2]; a, b = q, np.roll(q, -1, 0); d = b - a; t = np.clip(((x[:, None] - a) * d).sum(-1) / ((d ** 2).sum(-1) + 1e-12), 0, 1); dist = np.linalg.norm(x[:, None] - a - t[..., None] * d, axis=-1).min(1)
    ins = ((a[:, 1] > x[:, 1:2]) != (b[:, 1] > x[:, 1:2])) & (x[:, :1] < (b[:, 0] - a[:, 0]) * (x[:, 1:2] - a[:, 1]) / (b[:, 1] - a[:, 1] + 1e-12) + a[:, 0]); s_ = np.where(ins.sum(1) % 2 == 1, dist, -dist); r = np.zeros(len(p)); r[near] = smooth(-soft, soft, s_); return r
SHEETS = os.path.join(os.environ.get('SHEETS', 'sheets'), 'passenger-0%d.png')
def complexion(o, p, n, rest):
    # how the colour of the skin changes over the face in the portrait, light and shadow taken out: only hue and richness, softened to a few millimetres
    from PIL import Image
    from scipy.ndimage import gaussian_filter as gf
    f = ROOT / f'tools/women/tint{o.k}.npz'; k = o.k
    try: im = Image.open(SHEETS % (3 + k)).convert('RGB').crop([(120, 30, 520, 430), (120, 20, 520, 420)][k]).resize((1200, 1200), Image.LANCZOS)
    except FileNotFoundError: im = None
    if im is None: return np.load(f)['t']
    a = (np.asarray(im) / 255.) ** 2.2; Y = a @ [.25, .60, .15]; q = ((rest - o.shift) @ o.pA.T + o.pt)[:, :2] * [1, -1]; lmk = ((o.lm - o.shift) @ o.pA.T + o.pt)[:, :2] * [1, -1]
    ce = lmk[[50, 280, 205, 425, 151, 9, 4]]; ref = np.median([np.median(a[int(y) - 9:int(y) + 9, int(x) - 9:int(x) + 9], (0, 1)) for x, y in ce], 0); ch = np.log(np.maximum(a, 1e-4) / np.maximum(Y, 1e-4)[..., None]); rc = np.log(ref / (ref @ [.25, .60, .15])); near = np.exp(-(((ch - rc) / [.10, .07, .20]) ** 2).sum(-1)); near *= Y > .10
    mm = np.linalg.norm(o.pA[0]) / 1000; yy, xx = np.mgrid[0:1200, 0:1200]; keep = near
    for ix, gr in ((LIPO, 4), (BRL, 5), (BRR, 5), ([33, 160, 158, 133, 153, 144], 7), ([263, 387, 385, 362, 380, 373], 7)):
        c = lmk[ix].mean(0); r_ = np.ptp(lmk[ix], 0) / 2 + gr * mm; keep = keep * (((xx - c[0]) / r_[0]) ** 2 + ((yy - c[1]) / r_[1]) ** 2 > 1)
    sg = 3.2 * mm; w = gf(keep, sg); t = np.stack([gf((ch[..., j] - rc[j]) * keep, sg) / (w + .02) for j in range(3)], -1); L = np.log(np.maximum(Y, 1e-4)); det = (gf(L * keep, sg * .8) / (gf(keep, sg * .8) + .02) - gf(L * keep, sg * 4) / (gf(keep, sg * 4) + .02)) * np.clip(w * 3 - 1, 0, 1); t += np.clip(det, -.12, .08)[..., None] * [.35, .55, .60]
    def at(q): i = np.clip(q.astype(int), 0, 1199); return t[i[:, 1], i[:, 0]], w[i[:, 1], i[:, 0]] * ((q > 1).all(1) & (q < 1198).all(1))
    face = n @ (o.pA[2] / np.linalg.norm(o.pA[2])); mi = (rest * [-1, 1, 1] - o.shift * [-1, 1, 1]); q2 = (mi @ o.pA.T + o.pt)[:, :2] * [1, -1]; nf = (n * [-1, 1, 1]) @ (o.pA[2] / np.linalg.norm(o.pA[2])); t1, w1 = at(q); t2, w2 = at(q2); w1 = w1 * np.clip(face * 1.6 - .3, 0, 1); w2 = w2 * np.clip(nf * 1.6 - .3, 0, 1); T_ = (t1 * w1[:, None] + t2 * w2[:, None]) / (w1 + w2 + .15)[:, None]; T_ = np.exp(np.clip(T_, -.5, .5)); np.savez_compressed(f, t=T_.astype('f4')); return T_
def lash(o, side, which):
    # the edge of the lid: where, looking from the front, skin ends and the eyeball begins
    key = (side, which); o.lid = getattr(o, 'lid', {})
    if key in o.lid: return o.lid[key]
    e = o.eyes[0 if side == 'l' else 1]; sg = 1 if side == 'l' else -1; p = o.p; Q = o.lods[0]; T = np.concatenate([Q[:, [0, 1, 2]], Q[:, [0, 2, 3]]]); c = p[T].mean(1); T = T[(np.linalg.norm(c - e, axis=1) < .034) & (c[:, 2] > e[2] - .004)]; P_ = p[T]; ys = np.linspace(-.013, .013, 521) + e[1]; xs = np.linspace(-.020, .020, 161); top, bot, use_ = [], [], []
    for x in xs:
        X = P_[:, :, 0] - (e[0] + x * sg); cr = (X.min(1) < 0) & (X.max(1) > 0); q, d = P_[cr], X[cr]; zz = np.full(len(ys), -9.)
        for t_, dx in zip(q, d):
            h = [t_[i] + (t_[j] - t_[i]) * (dx[i] / (dx[i] - dx[j])) for i, j in ((0, 1), (1, 2), (2, 0)) if dx[i] * dx[j] < 0]
            if len(h) == 2:
                (y0, z0), (y1, z1) = sorted([(h[0][1], h[0][2]), (h[1][1], h[1][2])]); i0, i1 = np.searchsorted(ys, [y0, y1]); 
                if i1 > i0: zz[i0:i1] = np.maximum(zz[i0:i1], z0 + (z1 - z0) * (ys[i0:i1] - y0) / (y1 - y0 + 1e-12))
        r2 = o.R ** 2 - x * x - (ys - e[1]) ** 2; ez = np.where(r2 > 0, e[2] + np.sqrt(np.maximum(r2, 0)), -8.); see = np.nonzero(ez > zz)[0]
        if len(see) > 6: top.append([e[0] + x * sg, ys[see[-1]], zz[min(see[-1] + 1, 520)]]); bot.append([e[0] + x * sg, ys[see[0]], zz[max(see[0] - 1, 0)]])
    A_ = np.array(top if which == '2' else bot); A_ = A_[np.argsort(abs(A_[:, 0]))]; l = np.r_[0, np.cumsum(np.linalg.norm(np.diff(A_[:, :2], axis=0), axis=1))]; s_ = np.linspace(0, l[-1], 97); L_ = np.stack([np.interp(s_, l, A_[:, j]) for j in range(3)], 1); sm = lambda a_: np.apply_along_axis(lambda q: np.convolve(np.pad(q, 5, 'edge'), np.ones(11) / 11, 'valid'), 0, a_); L_ = sm(L_)
    d, i = cKDTree(p).query(L_, 6); w_ = 1 / (d + 2e-4); w_ /= w_.sum(1, keepdims=True); o.lid[key] = (L_, [sm((m[i] * w_[..., None]).sum(1)) for m in o.m]); return o.lid[key]
def fibres(o):
    rng = np.random.default_rng(8 + o.k); out = []; hd = o.w[:, 4] > .9; hp = o.p[hd]; hn = normals(o.p, o.lods[0])[hd]; hm = [m[hd] for m in o.m]; fr = np.nonzero((hn[:, 2] > .15) & (hp[:, 2] > .04))[0]; T = cKDTree(hp[fr][:, :2])
    for s, side in ((1, 'l'), (-1, 'r')):
        e = o.eyes[0 if s > 0 else 1]; bo = outline(o.lm, BRL); x0, x1 = bo[:, 0].min(), bo[:, 0].max(); xs = np.linspace(x0, x1, 25); top = np.zeros(25); bot = np.zeros(25)
        for j_, x_ in enumerate(xs): c_ = bo[abs(bo[:, 0] - np.clip(x_, x0 + .001, x1 - .001)) < .0022, 1]; top[j_], bot[j_] = c_.max(), c_.min()
        ctr = (top + bot) / 2; ctr = ctr - [.0012, .0010][o.k] - .0016 * np.exp(-((np.linspace(0, 1, 25) - .68) / .22) ** 2); hf = np.maximum((top - bot) / 2, .0012) * [1.12, 1.35][o.k] * np.interp(np.linspace(0, 1, 25), [0, .1, .7, 1], [.90, 1.05, .85, .35])
        for _ in range([950, 1050][o.k]):
            u = rng.uniform(0, 1) ** .95; x = x0 + u * (x1 - x0) + rng.normal(0, .0005); q = np.clip(rng.normal(0, .5), -1, 1); y = np.interp(x, xs, ctr) + q * np.interp(x, xs, hf) - .0008; j = fr[T.query([x * s, y])[1]]; p = hp[j]; n = hn[j]; run = np.interp(x + .003, xs, ctr) - np.interp(x - .003, xs, ctr); slope = run / .006 + np.interp(u, [0, .12, .45, 1], [1.0, .60, .20, .0]) - q * np.interp(u, [0, .3, 1], [.1, .42, .30]); d = np.array([s * (1. if u > .05 else .4), slope, 0]) + rng.normal(0, .09, 3); d = unit(d - n * (d @ n)); d = unit(d + n * .24); L_ = np.interp(u, [0, .12, .5, 1], [.0042, .0060, .0070, .0050]) * rng.uniform(.75, 1.15)
            if x > x1 - .0035 and rng.uniform() < .7: continue
            out.append([*(p + n * .00005), L_, *d, 112e-6 * rng.uniform(.75, 1.2), *(-n * .17 + np.array([s * .10, -.10, 0])), 1 + rng.uniform(0, .97), *hm[0][j], 0, *hm[2][j], 0, *hm[1][j], 0])
        # eyeliner: short strokes along the edge of the upper lid, thicker to the outside
        P, Ms = lash(o, side, '2')
        for i in range(6, 97, 2):
            u = i / 96; j = min(i + 3, 96); r = unit(P[i] - e); d = P[j] - P[i] if j > i else np.array([s * .001, .0002, 0]); d = unit(d + np.array([0, .10 if u > .9 else 0, 0])); wd = [.00125, .00190][o.k] * np.interp(u, [0, .3, .8, 1], [.45, .8, 1.15, 1.2]); L_ = [.0022, .0052][o.k] if i > 92 else .0021
            if i > 88: d = unit(d * .75 + np.array([s * .8, [.12, .38][o.k], -.25]))
            out.append([*(P[i] + r * .0004 + [0, wd * .10, .0011]), L_, *d, wd, *(d * 0), 2.02 + .0001 * i, *Ms[0][i], 0., *Ms[2][i], 0, *Ms[1][i], 0])
        for which, cnt, ln, up in (('2', [150, 200][o.k], [.0066, .0088][o.k], 1), ('1', 46, .0028, -1)):
            P, Ms = lash(o, side, which)
            for _ in range(cnt):
                u = np.clip(rng.uniform(.06, .99), .04, 1); uc = (np.floor(u * 32) + .5) / 32; u = u * .45 + .55 * uc; f = u * 96; i = int(min(f, 95)); w = f - i; at = lambda a: a[i] * (1 - w) + a[i + 1] * w; p = at(P); r = unit(p - e); d = unit(r * .8 + np.array([s * (uc + (uc - u) * 2.2 - .36) * 1.35, (.05 if up > 0 else -.45), .55]) + rng.normal(0, .022, 3)); L_ = ln * np.interp(u, [0, .2, .7, 1], [.50, .85, 1.05, .80]) * (.80 + .30 * ((uc * 7919) % 1)) * rng.uniform(.86, 1.06)
                out.append([*(p - r * .0001), L_, *d, (155e-6 if up > 0 else 75e-6), *np.array([0, .80 * up, -.14]), 2 + rng.uniform(0, .97), *at(Ms[0]), 1.0 if up > 0 else .12, *at(Ms[2]), 0, *at(Ms[1]), 0])
    a = np.array(out, '<f4'); return a[np.argsort(a[:, 11] >= 2, kind='stable')]
def solid(P, Q, bone, kind, uv=None):
    P = np.asarray(P, float); w = np.zeros((len(P), 17)); w[:, bone] = 1; return Mesh(P, w, np.zeros((len(P), 2)) if uv is None else uv, kind, np.asarray(Q))
def ball(c, r, bone, kind, n=10, uv=None, sq=(1, 1, 1)):
    a = np.linspace(0, np.pi, n + 1); b = np.linspace(0, 2 * np.pi, 2 * n + 1); P = np.array([[np.sin(i) * np.sin(j) * r * sq[0], np.cos(i) * r * sq[1], np.sin(i) * np.cos(j) * r * sq[2]] for i in a for j in b]) + c; m = 2 * n + 1; q = (np.arange(n)[:, None] * m + np.arange(m - 1)[None]).ravel(); return solid(P, tris(np.stack([q, q + m, q + m + 1, q + 1], 1)), bone, kind, None if uv is None else np.tile(uv, (len(P), 1)))
def tube(path, r, bone, kind, n=10, closed=True, uv=None):
    C = np.asarray(path); N = len(C); t = unit(np.roll(C, -1, 0) - np.roll(C, 1, 0)); up = unit(np.cross(t, t[N // 4] + [.013, .031, .007])); y = np.cross(up, t); a = np.linspace(0, 2 * np.pi, n + 1); P = np.concatenate([C[i] + r * (np.cos(a)[:, None] * up[i] + np.sin(a)[:, None] * y[i]) for i in range(N)]); q = []
    for i in range(N if closed else N - 1):
        j = (i + 1) % N
        for h in range(n): q += [[i * (n + 1) + h, j * (n + 1) + h, j * (n + 1) + h + 1], [i * (n + 1) + h, j * (n + 1) + h + 1, i * (n + 1) + h + 1]]
    q = np.array(q); nn = tnormals(P, q); flip = ((P - np.repeat(C, n + 1, 0)) * nn).sum() < 0; return solid(P, q[:, ::-1] if flip else q, bone, kind, None if uv is None else np.tile(uv, (len(P), 1)))
def jewels(o):
    # kinds: 6 gold, 7 crystal, 8 red stone, 9 dark strap, 10 white dial
    c = []; hd = o.w[:, 4] > .9; p = o.p[hd]
    for s in (1, -1):
        q = p[(p[:, 0] * s > .066) & (p[:, 2] < .04) & (p[:, 2] > -.02) & (p[:, 1] < o.eyes[0][1] - .015)]; lobe = q[np.argmin(q[:, 1])] + [0, .0045, 0]; lobe = q[np.argmin(np.linalg.norm(q - lobe - [s * .004, 0, .002], axis=1))]
        L_ = lobe + [s * .0012, 0, .0006]
        if o.k == 0:
            c += [ball(L_, .0024, 4, 6, 8, (.0, 0)), tube([L_ + [0, -.0095 - .0065 * np.cos(a), .0065 * np.sin(a)] for a in np.linspace(0, 6.283, 29)[:-1]], .0007, 4, 6, 8, uv=(.010, 0)), ball(L_ + [0, -.0095, 0], .0044, 4, 8, 9, (.010, 0), (.55, 1, 1)), ball(L_ + [0, -.0205, 0], .0026, 4, 6, 8, (.020, 0)), ball(L_ + [0, -.0285, 0], .0040, 4, 8, 9, (.028, 0), (.7, 1.45, .7))]
        else:
            c.append(ball(L_, .0030, 4, 7, 6, (0, 0)))
            for r, n in ((1, 3), (2, 4), (3, 3), (4, 2), (5, 1)):
                for i in range(n): c.append(ball(L_ + [0, -.0072 * r - .001, (i - (n - 1) / 2) * .0058], .0026 if r < 5 else .0036, 4, 7, 5, (.0072 * r, 0), (.6, 1.25 if r < 5 else 1.7, 1)))
            c.append(tube([L_ + [0, -.020 - .017 * np.cos(a), .0128 * np.sin(a) * (1.1 - .35 * (1 - np.cos(a)) * .5)] for a in np.linspace(0, 6.283, 37)[:-1]], .0005, 4, 6, 6, uv=(.02, 0)))
    if o.k == 0:  # a small gold watch on the left wrist, a thin bangle on the right
        full, fw, fn, ft = o.full
        for s, b, wd in ((0, 6, 'watch'), (1, 9, 'bangle')):
            r = 'LR'[s]; W0 = o.J[f'wrist.{r}'][0]; E = o.J[f'lowerarm01.{r}'][0]; d = unit(E - W0); at = W0 + d * (.022 if wd == 'watch' else .018); sel = (abs((full - at) @ d) < .004) & (np.linalg.norm(full - at, axis=1) < .05); q = full[sel]; ce = q.mean(0); ex = unit(np.cross(d, [0, 0, 1.])); ez = np.cross(ex, d); th = np.linspace(-np.pi, np.pi, 49)[:-1]; R = ring(np.stack([(q - ce) @ ex, (q - ce) @ ez], 1), np.zeros(2), th); kk = np.ones(9) / 9; R = np.convolve(np.r_[R[-4:], R, R[:4]], kk, 'valid')
            ringp = lambda dr, sh: np.array([ce + ex * np.sin(a) * (x + dr) + ez * np.cos(a) * (x + dr) + d * sh for a, x in zip(th, R)])
            if wd == 'bangle': c += [tube(ringp(.0030, 0), .0014, b, 6, 10)]
            else:
                c += [tube(ringp(.0014, z), .0013, b, 6, 8) for z in (-.0034, -.0012, .0012, .0034)]
                dor = unit(np.cross(d, unit(o.J[f'finger2-1.{r}'][0] - o.J[f'finger5-1.{r}'][0]))); dor = dor * (1 if dor[1] > 0 else -1); rr = np.interp(0, [0], [R[np.argmax([(ex * np.sin(a) + ez * np.cos(a)) @ dor for a in th])]]); m = ce + dor * (rr + .0022); x = unit(np.cross(dor, d)); n = 32
                disc = lambda rad, h: np.array([m + dor * h + (x * np.sin(a) + d * np.cos(a)) * rad for a in np.linspace(0, 6.2832, n + 1)]); rows = [disc(.0118, -.0012), disc(.0125, .0022), disc(.0118, .0034), disc(.0106, .0036)]; P = np.concatenate(rows); q = np.concatenate([np.stack([i * (n + 1) + np.arange(n), (i + 1) * (n + 1) + np.arange(n), (i + 1) * (n + 1) + np.arange(n) + 1, i * (n + 1) + np.arange(n) + 1], 1) for i in range(3)]); t = tris(q)
                if ((P - m) * tnormals(P, t)).sum() < 0: t = t[:, ::-1]
                c.append(solid(P, t, b, 6)); D = np.concatenate([disc(.0106, .0033), [m + dor * .0033]]); t = np.stack([np.arange(n), np.arange(n) + 1, np.full(n, n + 1)], 1)
                if (tnormals(D, t)[-1] @ dor) < 0: t = t[:, ::-1]
                c.append(solid(D, t, b, 10, np.concatenate([np.stack([np.sin(np.linspace(0, 6.2832, n + 1)), np.cos(np.linspace(0, 6.2832, n + 1))], 1), [[0, 0]]])))
    m = c[0]
    for x in c[1:]: m = m.join(x)
    return m
if __name__ == '__main__':
    head = []; blob = bytearray()
    def put(a):
        a = np.ascontiguousarray(a); a = a.astype(a.dtype.newbyteorder('<')); 
        while len(blob) % 4: blob.append(0)
        o = len(blob); blob.extend(a.tobytes()); return [o, a.size, {'i2': 's', 'u1': 'b', 'u4': 'i', 'f4': 'f', 'u2': 'h', 'i1': 'c'}[a.dtype.str[1:]]]
    for k in (0, 1):
        o = build(k); clear(o); grow(o); m = skinmesh(o); S = {}
        S['p'] = put(i16(np.c_[m['p'], np.zeros(len(m['p']))], PS)); S['n'] = put(i16(np.c_[m['n'], np.zeros(len(m['p']))], 32767)); i, w = top4(m['w']); S['bi'], S['bw'] = put(i), put(w); S['A'], S['B'], S['C'] = put(u8(m['A'])), put(u8(m['B'])), put(u8(m['C'])); ms = []
        for j, x in enumerate(m['m']): s = float(abs(x).max()) or 1; ms.append(s); S[f'm{j}'] = put(np.round(np.c_[x / s, m['tint'][:, j] * .5 if j < 3 else 0 * x[:, 0]] * 32767).astype('<i2'))
        for j, x in enumerate(m['mn']): S[f'q{j}'] = put(np.round(np.clip(np.c_[x, 0 * x[:, 0]], -1, 1) * 127).astype('i1'))
        S['fh'], S['fb'] = put(m['Qh'].astype('<u4')), put(m['Qb'].astype('<u4')); c = o.cloth.join(jewels(o)); n = weldn(c.p, c.t); sway = np.zeros(len(c.p)); sk = np.isin(c.k, [0, 1, 3]) & (c.p[:, 1] < o.L['waist']) & (c.w[:, 5:11].sum(1) < .1); sway[sk] = np.clip((o.L['waist'] - c.p[sk, 1]) / (o.L['waist'] - o.hem), 0, 1)
        S['cp'] = put(i16(np.c_[c.p, np.zeros(len(c.p))], PS)); S['cn'] = put(i16(np.c_[n, np.zeros(len(n))], 32767)); i, w = top4(c.w); S['cbi'], S['cbw'] = put(i), put(w); S['cu'] = put(c.uv.astype('<f4')); S['ck'] = put(np.stack([c.k, sway * 255, 0 * sway, 0 * sway], 1).round().astype('u1')); S['ct'] = put(c.t.astype('<u4'))
        S['g'] = put(i16(o.G.reshape(-1, 3), PS)); S['gn'] = put(o.near.astype('<u2')); S['gl'] = put(o.cl.astype('<u2')); S['st'] = put(fibres(o))
        W0 = o.w0; body_ = np.unique([i for f in G['body'] for i in f]); hand = [o.v[body_][W0[body_][:, b] > .9][::3].round(4).tolist() for b in (7, 10)]
        head.append(dict(S=S, ms=ms, H=int(m['H']), ng=len(o.G), K=K, piv=o.piv.round(5).tolist(), h=HEIGHT[k], rest=o.rest, eyes=[e.round(5).tolist() for e in o.eyes], R=o.R, mouth=o.mouth.round(5).tolist(), hand=hand, waist=float(o.L['waist']), hem=float(o.hem), neck=o.L['neck'].round(5).tolist())); print(k, 'skin', len(m['p']), 'head', m['H'], 'cloth', len(c.p), 'tris', len(m['Qh']) * 2, len(m['Qb']) * 2, len(c.t), 'guides', len(o.G), 'eye', np.round(o.eyes[0], 4), 'R', round(o.R, 5))
    j = json.dumps(head, separators=(',', ':')).encode(); j += b' ' * (-(len(j) + 4) % 4); raw = len(j).to_bytes(4, 'little') + j + bytes(blob); z = gzip.compress(raw, 7, mtime=0); (ROOT / 'data/women.bin').write_bytes(z); print('data/women.bin', len(raw) / 1e6, '->', len(z) / 1e6, 'MB')
