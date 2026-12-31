# one passenger: skin, clothes, shoes, joints. Everything the game needs except her hair
from dress import *
B17 = {'root': 0, 'pelvis': 0, 'spine05': 0, 'spine04': 1, 'spine03': 1, 'spine02': 2, 'spine01': 2, 'clavicle': 2, 'breast': 2, 'neck01': 3, 'neck02': 3, 'upperarm': 5, 'lowerarm': 6, 'upperleg': 11, 'lowerleg': 12, 'foot': 13, 'toe': 13}
MIX = {'shoulder01': [(2, .5), (5, .5)], 'neck03': [(3, .5), (4, .5)]}
def seventeen(W):
    # the game's walking clips know 17 bones; the finer skeleton is folded into them
    o = np.zeros((len(W), 17))
    for i, b in enumerate(NAMES):
        r = b.endswith('.R'); m = next((v for k, v in MIX.items() if b.startswith(k)), None)
        if m is None:
            k = next((v for k, v in B17.items() if b.startswith(k)), None)
            if k is None: k = 7 if b.startswith(('wrist', 'finger', 'metacarpal')) else 4
            m = [(k, 1.)]
        for k, w in m:
            if r and k >= 5: k += 3
            o[:, k] += W[:, i] * w
    return o
MORPHS = ['blink', 'smile', 'brow', 'jaw', 'purse']
UNITS = [['eye-left-closure', 'eye-right-closure'], ['mouth-corner-puller'], ['eyebrows-left-up', 'eyebrows-right-up'], ['mouth-open'], ['mouth-pursing']]
class Figure: pass
HEEL = [.053, .054]; OUT_H = [0.69, 0.7, 0.71, 0.72, 0.73, 0.74, 0.75, 0.76, 0.77, 0.78, 0.79, 0.8, 0.81]; OUT_D = [[-0.0045, -0.0038, -0.0018, -0.0065, -0.0047, -0.0015, 0.0026, 0.0073, 0.0083, 0.0055, 0.0015, -0.0004, -0.0015], [0.0055, 0.004, 0.0043, 0.0036, 0.0054, 0.0071, 0.0092, 0.0113, 0.0091, 0.007, 0.005, 0.0013, -0.0018]]
def lining(v, who):
    # dresses are lined and cupped: the chest under them is one plain rounded form without any detail. A smooth surface is fitted
    # to the shape around the middle and replaces what is inside
    used = np.unique([i for f in G['body'] for i in f]); q = v.copy(); J = joints(v)
    for r in 'LR':
        c = J['breast.' + r][1]; i = used[np.linalg.norm(v[used] - c, axis=1) < .10]; tip = v[i][np.argmax(v[i][:, 2])]; d = np.linalg.norm(v[used] - tip, axis=1)
        i = used[d < .066]; x = (v[i] - tip) / .05; r_ = np.linalg.norm(v[i] - tip, axis=1); fit = r_ > .024; B = lambda x: np.stack([x[:, 0] ** a * x[:, 1] ** b for a in range(4) for b in range(4 - a)], 1)
        k = np.linalg.lstsq(B(x[fit]), x[fit][:, 2], rcond=None)[0]; m = 1 - smooth(.026, .050, r_); q[i, 2] = tip[2] + .05 * (x[:, 2] * (1 - m) + (B(x) @ k) * m)
    # the side outline measured on the character sheet, minus the outline this body has without it, in parts of the body height (outline.py prints them)
    h = (q[used, 1] + HEEL[who]) / (HEIGHT[who] + HEEL[who]); d = np.interp(h, OUT_H, OUT_D[who]) * smooth(.685, .715, h) * smooth(.82, .795, h) * (HEIGHT[who] + HEEL[who]) * 1.08; xt = abs(tip[0]); side = np.exp(-((abs(q[used, 0]) - xt) / .064) ** 2); q[used, 2] += d * side * smooth(tip[2] - .11, tip[2] - .045, q[used, 2])
    return q
def build(k, quick=False):
    v, s = body(k); W = weights(); v = lining(v, k); o = Figure(); o.k = k; J = joints(v)
    race = ['asian', 'caucasian'][k]; morph = [delta(['expression/units/' + race + '/' + u for u in U]) * s for U in UNITS]
    # a smile lifts the whole cheek: spread it, so it does not pinch beside the mouth
    fq = np.array([f if len(f) == 4 else f + [f[-1]] for f in G['body']]); ea = np.concatenate([fq[:, [i, (i + 1) % 4]] for i in range(4)]); ea = np.concatenate([ea, ea[:, ::-1]]); dg = np.bincount(ea[:, 0], minlength=len(V0))[:, None]; sm_ = morph[1].copy()
    for _ in range(14): ac = np.zeros_like(sm_); np.add.at(ac, ea[:, 0], sm_[ea[:, 1]]); sm_ = np.where(dg > 0, .4 * sm_ + .6 * ac / np.maximum(dg, 1), sm_)
    morph[1] = np.where(dg > 0, sm_, morph[1])
    # heels lift the foot; relaxed fingers curl
    mv = []
    for r in 'LR':
        sg = 1 if r == 'L' else -1
        mv += [(f'foot.{r}', [1, 0, 0], .50)] + [(f'toe{i}-1.{r}', [1, 0, 0], -.46) for i in range(1, 6)]
        w = J[f'wrist.{r}'][0]; along = J[f'finger3-1.{r}'][0] - w; acr = J[f'finger2-1.{r}'][0] - J[f'finger5-1.{r}'][0]; acr /= np.linalg.norm(acr)
        for i in range(2, 6):
            for j, a in ((1, .20 + .05 * i), (2, .30 + .04 * i), (3, .20)): mv.append((f'finger{i}-{j}.{r}', acr * sg, a))
        mv += [(f'finger1-2.{r}', acr * sg, .12), (f'finger1-3.{r}', acr * sg, .2)]
    q = pose(v, W, mv)
    # does the hand close or open? the fingertips must come nearer to the palm
    tip = np.linalg.norm(q[NAMESV('finger3-3.L', W)].mean(0) - J['wrist.L'][0]); tip0 = np.linalg.norm(v[NAMESV('finger3-3.L', W)].mean(0) - J['wrist.L'][0])
    F = [f for f in G['body']]; low = q[[i for f in F for i in f], 1].min(); q[:, 1] -= low + .022; v = q; J = joints(v); w17 = seventeen(W)
    L = dict(hip=J['upperleg01.L'][0][1], hipz=J['upperleg01.L'][0][2], neck=J['neck01'][0], ax=J['neck03'][0] - J['neck01'][0], sh=[J[f'upperarm01.{r}'][0] for r in 'LR'], el=[J[f'lowerarm01.{r}'][0] for r in 'LR'], knee=J['lowerleg01.L'][0][1], ank=[J[f'foot.{r}'][0] for r in 'LR'])
    L['ax'] = L['ax'] / np.linalg.norm(L['ax']); L['bust'] = J['breast.L'][1][1]
    torso = np.zeros(len(v), bool); torso[[i for f in F for i in f]] = True; core = torso & (w17[:, 5:11].sum(1) < .2)
    # waist: where the outline is smallest
    th = np.linspace(0, 6.2832, 73); ys = np.linspace(L['hip'] + .09, L['bust'] - .06, 24); per = [ring(v[core & (abs(v[:, 1] - y) < .02)][:, [0, 2]], np.array([0, L['hipz']]), th).sum() for y in ys]; L['waist'] = ys[int(np.argmin(per))]
    o.L = L; o.J = J
    # ---- the surface under the clothes, smooth
    def fields(p, w):
        a = (p - L['neck']) @ L['ax']; arm = [w[:, 5:8].sum(1), w[:, 8:11].sum(1)]; f = {}
        t = [((p - L['sh'][i]) @ (L['el'][i] - L['sh'][i])) / np.linalg.norm(L['el'][i] - L['sh'][i]) for i in (0, 1)]; ln = np.linalg.norm(L['el'][0] - L['sh'][0])
        nohead = .5 - w[:, 4] - w[:, 3] * .0
        if k == 0:
            f['top'] = np.minimum.reduce([.030 - a, p[:, 1] - (L['waist'] - .05), np.where(arm[0] > .5, .52 * ln - t[0], 1), np.where(arm[1] > .5, .52 * ln - t[1], 1), .55 - w[:, 11:].sum(1)])
        else:
            front = smooth(-.03, .06, p[:, 2] - L['hipz']); yt = L['bust'] - .012 + .040 * front + .008 * np.cos(p[:, 0] * 30) * front; noarm = (.42 - np.maximum(*arm)) * .05
            f['bodice'] = np.minimum.reduce([yt - p[:, 1], p[:, 1] - (L['waist'] - .05), noarm, .55 - w[:, 11:].sum(1)])
            yn = L['neck'][1] + .030; y0 = L['bust'] - .030
            for n, sg in (('bandA', 1), ('bandB', -1)):
                P0, P1 = np.array([.094 * sg, y0]), np.array([-.058 * sg, yn]); d = P1 - P0; l = np.linalg.norm(d); d /= l; q = p[:, :2] - P0; u = q @ d; e = q[:, 0] * d[1] - q[:, 1] * d[0]
                e = e - sg * .012 * np.sin(np.clip(u / l, 0, 1) * np.pi); h = .060 + (.0185 - .060) * smooth(.0, .80, u / l)
                f[n] = np.minimum.reduce([h - abs(e), u + .035, l + .012 - u, (p[:, 2] - L['neck'][2] + .004), .30 * (.62 - np.maximum(*arm)), 1 - w[:, 4] * 1.9]); f[n + 'u'] = e; f[n + 'v'] = u
            z = p - L['neck']; an = np.arctan2(abs(z[:, 0]), z[:, 2] - .004); f['nape'] = np.minimum.reduce([.0185 - abs(a - .030 + .010 * smooth(1.2, 2.8, an)), (an - .95) * .05, 1 - w[:, 5:].sum(1) * 9]); f['napeu'] = a
        return f
    o.fields = fields
    # the whole body once more, for cloth to lie on
    N1, R1 = split(F, len(v)); N2, R2 = split(R1.tolist(), N1.shape[0]); full = N2 @ (N1 @ v); fw = N2 @ (N1 @ w17); us, iv = np.unique(R2, return_inverse=True); full, fw, R2 = full[us], fw[us], iv.reshape(-1, 4); fn = normals(full, R2); ft = tris(R2); sk = Skin(full, fn); o.skin = sk; o.full = (full, fw, fn, ft); 
    foot = []
    for i in (0, 1):
        q = full[(fw[:, 13 + 3 * i] > .3) & (full[:, 1] < L['ank'][i][1] + .02)]; z0, z1 = q[:, 2].min(), q[q[:, 1] < .06][:, 2].max(); T = np.linspace(0, 1, 40); low = np.array([q[abs(q[:, 2] - z0 - t * (z1 - z0)) < .008][:, 1].min() for t in T]); foot.append((q, z0, z1, T, low))
    TOP = lambda l: np.interp(l, [-.1, .06, .16, .34, .52, .68, .755, .80, 1.2], [.052, .054, .046, .029, .021, .017, .022, .3, .3])
    inshoe = np.zeros(len(v), bool)
    for i, (q, z0, z1, T, low) in enumerate(foot): l = (v[:, 2] - z0) / (z1 - z0); inshoe |= (w17[:, 13 + 3 * i] > .5) & (v[:, 1] - np.interp(l, T, low) < TOP(l) - .004) & ((l < .70) | (l > .80))
    # skin that is well inside the clothes is left away
    f0 = fields(v, w17); cov = f0['top'] if k == 0 else np.maximum.reduce([f0['bodice'], f0['bandA'], f0['bandB']]); hem_ = L['knee'] + (.012 if k == 0 else .022); under = (v[:, 1] < L['waist'] + .02) & (v[:, 1] > hem_ + .20) & core
    gone = (cov > .024) | under | inshoe
    vis = [f for f in F if not all(gone[i] for i in f)]
    o.hem = hem_
    M1, Q1 = split(vis, len(v)); M2, Q2 = split(Q1.tolist(), M1.shape[0]); S = M2 @ M1; us, iv = np.unique(Q2, return_inverse=True); at = np.full(S.shape[0], -1); at[us] = np.arange(len(us)); S = S[us]; o.S = S; o.lods = [iv.reshape(-1, 4), at[Q1], at[np.array([f if len(f) == 4 else f + [f[-1]] for f in vis])]]
    o.p = S @ v; o.w = S @ w17; o.m = [S @ (m) for m in morph]; o.v = v; o.w0 = w17; o.mb = morph; o.Q1 = Q1; o.nf1 = len(Q1); o.vis = vis; o.scale = s
    ff = fields(full, fw); C = []
    zero = np.zeros((len(full), 2))
    tors = fw[:, 5:11].sum(1) < .35; yy = np.linspace(L['waist'] - .06, L['neck'][1] + .05, 60); tn = np.linspace(-np.pi, np.pi, 145); hc = np.array([0, L['hipz'] - .01]); RR = np.array([ring(full[tors & (abs(full[:, 1] - y) < .012)][:, [0, 2]], hc, tn) for y in yy])
    kk = np.hanning(19)[1:-1]; kk /= kk.sum(); RR = np.maximum(np.apply_along_axis(lambda a: np.convolve(np.pad(a, 8, 'edge'), kk, 'valid'), 0, RR), RR * .955)
    from scipy.interpolate import RegularGridInterpolator as RGI
    span = RGI((yy, tn), RR, bounds_error=False, fill_value=0)
    def layer(f, gap, kind, uv, rounds=25, pull=.6, taut=0):
        p, w, uv, n, t = cut(full, ft, f, fw, uv, fn); p = p + n * gap
        if taut:
            d = p[:, [0, 2]] - hc; r = np.linalg.norm(d, axis=1); to = span(np.stack([p[:, 1], np.arctan2(d[:, 0], d[:, 1])], 1)); m = taut * smooth(.35, .1, w[:, 5:11].sum(1)) * smooth(L['neck'][1] + .0, L['neck'][1] - .06, p[:, 1]) * smooth(-.03, .04, d[:, 1]); g = np.clip(to + gap - r, 0, .05) * m; p[:, [0, 2]] += d / r[:, None] * g[:, None]
        p = drape(p, t, sk, gap, 14 if taut else rounds, pull=pull); return hem(Mesh(p, w, uv, kind, t))
    ang = np.arctan2(full[:, 0], full[:, 2] - L['hipz'])
    if k == 0:
        r = np.hypot(full[:, 0], full[:, 2] - L['hipz']); uv = np.stack([ang * .135, full[:, 1]], 1)
        for i in (0, 1):
            A = L['el'][i] - L['sh'][i]; ln = np.linalg.norm(A); A = A / ln; z = full - L['sh'][i]; t = z @ A; z = z - t[:, None] * A; x = np.cross(A, [0, 0, 1.]); x /= np.linalg.norm(x); y = np.cross(A, x); a = np.arctan2(z @ x, z @ y); arm = fw[:, 5 + 3 * i] > .5; uv[arm] = np.stack([a * .05 + 2 + i, -t], 1)[arm]
        C.append(layer(ff['top'], .0030, 0, uv, 40, taut=.40)); C.append(skirt(full[(fw[:, 5:11].sum(1) < .2)], None, L, L['waist'] + .004, hem_, .060, 7, .010, 0, ease=.0045))
    else:
        C.append(layer(ff['bodice'], .0028, 4, np.stack([full[:, 1], ang * .13], 1), 40, taut=.40)); C.append(layer(ff['bandB'], .0050, 2, np.stack([ff['bandBu'], ff['bandBv']], 1), 40, taut=.40)); C.append(layer(ff['bandA'], .0092, 2, np.stack([ff['bandAu'], ff['bandAv']], 1), 40, taut=.40)); C.append(layer(ff['nape'], .0050, 2, np.stack([ff['napeu'], ang * .06], 1), 12))
        C.append(skirt(full[(fw[:, 5:11].sum(1) < .2)], None, L, L['waist'] + .030, hem_, .085, 44, .0062, 1, ease=.0065, sash=.058, N=440))
        # the draped bands around the upper arms
        for i, sg in ((0, 1), (1, -1)):
            A = L['el'][i] - L['sh'][i]; A /= np.linalg.norm(A); c = L['sh'][i] + A * .085; e1 = np.array([0, 0, 1.]) - A * A[2]; e1 /= np.linalg.norm(e1); e2 = np.cross(A, e1); e2 *= np.sign(e2 @ [sg, .9, 0]); N, M = 72, 22; P = []; U = []
            for j in range(M + 1):
                u = j / M - .5
                for h in range(N + 1):
                    a = h / N * 2 * np.pi; inn = max(0, -np.cos(a)); pl = .0032 * np.sin(u * 46 + 1.2 * np.sin(a * 2 + i)) * (1 - .4 * inn); r1 = .056 + .010 * abs(np.sin(a)) + pl; r2 = .053 + pl
                    q = c + e1 * np.sin(a) * r1 + e2 * np.cos(a) * r2 + A * (u * (.088 - .030 * inn) + .014 * np.cos(a) - .020 * inn) + np.array([0, -.010 * np.cos(a) * 0, 0]); P.append(q); U.append([u * .088, a * .055])
            P = np.array(P); a = (np.arange(M)[:, None] * (N + 1) + np.arange(N)[None]).ravel(); Q = np.stack([a, a + N + 1, a + N + 2, a + 1], 1); t = tris(Q); nn = tnormals(P, t); 
            if ((P - c - ((P - c) @ A)[:, None] * A) * nn).sum() < 0: t = t[:, ::-1]
            P = drape(P, t, sk, .006, 8, pull=.4); d, ix = sk.k.query(P, 6); wt = fw[ix].mean(1); C.append(hem(Mesh(P, wt / wt.sum(1, keepdims=True), np.array(U), 2, t)))
    # shoes: an outline drawn around every slice of the foot (so no toes show), closed to a soft point, cut open on top, with a heel under it
    for i in (0, 1):
        b = 13 + 3 * i; sel = fw[:, b] > .3; an = L['ank'][i]; fp, z0, z1, FT, flow = foot[i]; ln = z1 - z0; M, N = 64, 72; th = np.linspace(0, 2 * np.pi, N + 1); zs = np.linspace(z0 + .002, z1 - .004, M); R = []; Cc = []
        for z in zs:
            q = fp[abs(fp[:, 2] - z) < .006][:, :2]; lo = q[:, 1].min(); q = q[q[:, 1] < lo + .075]; c = np.array([(q[:, 0].min() + q[:, 0].max()) / 2, lo + min(.022, (q[:, 1].max() - lo) / 2)]); Cc.append(c); R.append(ring(q, c, th))
        g = np.hanning(13)[1:-1]; g /= g.sum(); sm = lambda A: np.apply_along_axis(lambda a: np.convolve(np.pad(a, 5, 'edge'), g, 'valid'), 0, A); R = np.maximum(sm(np.array(R)), .9 * np.array(R)) + .0024; Cc = sm(np.array(Cc)); P = []; T = np.linspace(0, 1, M)
        cx = np.interp(.75, T, Cc[:, 0])
        for z, c, r, t in zip(zs, Cc, R, T):
            f = smooth(.62, 1., t); xw = 1 - .26 * f ** 1.5; x = c[0] + (cx - c[0]) * f * .55 + r * np.sin(th) * xw; y = c[1] + r * np.cos(th); P.append(np.stack([x, y, np.full(N + 1, z + .020 * f ** 2)], 1))
        for e in np.linspace(0, 1, 9)[1:]:  # the toe closes in a round nose, the back of the heel the same way
            q = P[M - 1]; c = q[:-1].mean(0); a = e * np.pi / 2; P.append(np.stack([c[0] + (q[:, 0] - c[0]) * np.cos(a), c[1] + (q[:, 1] - c[1]) * np.cos(a) - .003 * np.sin(a), q[:, 2] + .015 * np.sin(a)], 1))
        q = P[0]; c = q[:-1].mean(0); back = [np.stack([c[0] + (q[:, 0] - c[0]) * np.cos(a), c[1] + (q[:, 1] - c[1]) * (.55 + .45 * np.cos(a)), q[:, 2] - .006 * np.sin(a)], 1) for a in np.linspace(np.pi / 2, 0, 7)[:-1]]; P = back + P; K = len(P); P = np.array(P)
        l = np.clip((P[:, :, 2] - z0) / ln, -.1, 1.2); low = P[:, :, 1].min(1, keepdims=True); top = TOP(l); f = (top - (P[:, :, 1] - low)).reshape(-1); P = P.reshape(-1, 3)
        a = (np.arange(K - 1)[:, None] * (N + 1) + np.arange(N)[None]).ravel(); t = tris(np.stack([a, a + N + 1, a + N + 2, a + 1], 1)); nn = tnormals(P, t); 
        if ((P - P.mean(0))[:, :2] * nn[:, :2]).sum() < 0: t = t[:, ::-1]
        p, t = cut(P, t, f); w = np.zeros((len(p), 17)); w[:, b] = 1; C.append(hem(Mesh(p, w, np.stack([p[:, 0], p[:, 2]], 1), 5, t)))
        hz = z0 + .027; hy = p[abs(p[:, 2] - hz) < .012][:, 1].min() + .007; P = []; sx = Cc[4][0]
        for j, y in enumerate(np.linspace(0, 1, 12)):
            u = j / 11; rx = (.0155 * (1 - u) ** 2.2 + .0072, .0190 * (1 - u) ** 2.2 + .0076)
            for a in np.linspace(0, 2 * np.pi, 21): zz = hz - .010 * u * (1 - u) - .004 * u + rx[1] * np.cos(a); up = np.interp((zz - z0) / ln, FT, flow) + .003; P.append([sx + rx[0] * np.sin(a), up + (-.022 - up) * u, zz])
        for a in np.linspace(0, 2 * np.pi, 21): P.append([sx, -.022, hz - .004])
        P = np.array(P); a = (np.arange(12)[:, None] * 21 + np.arange(20)[None]).ravel(); w = np.zeros((len(P), 17)); w[:, b] = 1; C.append(Mesh(P, w, P[:, [0, 2]], 5, tris(np.stack([a, a + 21, a + 22, a + 1], 1))))
    o.parts = C; m = C[0]
    for c in C[1:]: m = m.join(c)
    o.cloth = m
    p = {0: [0, L['hip'], L['hipz'] + .0], 1: J['spine04'][0], 2: J['spine02'][0], 3: J['neck01'][0], 4: J['head'][0]}
    for i, r in enumerate('LR'):
        b = 5 + 3 * i; p[b], p[b + 1], p[b + 2] = J[f'upperarm01.{r}'][0], J[f'lowerarm01.{r}'][0], J[f'wrist.{r}'][0]; b = 11 + 3 * i; p[b], p[b + 1], p[b + 2] = J[f'upperleg01.{r}'][0], J[f'lowerleg01.{r}'][0], J[f'foot.{r}'][0]; p[17 + i] = J[f'toe3-1.{r}'][0]
    o.piv = np.array([p[i] for i in range(19)]); o.piv[:5, 0] = 0
    o.eyes = [center(v, 'helper-l-eye'), center(v, 'helper-r-eye')]; hv = np.array(sorted({i for f in G['helper-l-eye'] for i in f})); o.R = float(np.linalg.norm(v[hv] - o.eyes[0], axis=1).min())
    o.mouth = center(v, 'joint-mouth'); f_ = np.load(ROOT / f'tools/women/face{k}.npz'); o.shift = (o.eyes[0] + o.eyes[1]) / 2 - f_['eye']; o.pA = f_['pA']; o.pt = f_['pt']; o.lm = f_['lm'].astype(float) + (o.eyes[0] + o.eyes[1]) / 2 - f_['eye']; o.rest = float(f_['smile']); o.mouth = np.array([0, o.lm[[13, 14]][:, 1].mean(), o.lm[[13, 14]][:, 2].mean()]); return o
def NAMESV(b, W): return W[:, NAMES.index(b)] > .5
