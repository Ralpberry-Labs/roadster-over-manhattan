# makes the face follow the drawn portrait: the same detector looks at the portrait and at a picture of the mesh, and the mesh is moved until both agree
import sys, warnings, os; warnings.filterwarnings('ignore'); os.environ['GLOG_minloglevel'] = '3'
from base import *
import shape, peek
from PIL import Image
from scipy.interpolate import RBFInterpolator
from scipy.spatial import cKDTree
import mediapipe as mp
def smooth(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
from mediapipe.tasks.python import vision, BaseOptions
SHEETS = os.path.join(os.environ.get('SHEETS', 'sheets'), 'passenger-0%d.png')
MODEL = os.path.expanduser('~/Projects/facesync/weights/mediapipe/face_landmarker.task')
det = vision.FaceLandmarker.create_from_options(vision.FaceLandmarkerOptions(base_options=BaseOptions(model_asset_path=MODEL), num_faces=1, min_face_detection_confidence=.2, min_face_presence_confidence=.2))
def look(im):
    im = np.ascontiguousarray(np.asarray(im)[:, :, :3].astype(np.uint8)); r = det.detect(mp.Image(image_format=mp.ImageFormat.SRGB, data=im)); h, w = im.shape[:2]
    return None if not r.face_landmarks else np.array([[l.x * w, -l.y * h, -l.z * w] for l in r.face_landmarks[0]])
def portrait(k):
    im = Image.open(SHEETS % (3 + k)).convert('RGB'); im = im.crop([(120, 30, 520, 430), (120, 20, 520, 420)][k]); return im.resize((1200, 1200), Image.LANCZOS)
SM = [.32, .0]
FB = np.array([f for f in G['body']]); FE = np.array(G['helper-l-eye'] + G['helper-r-eye'])
def eyes(v): return [v[np.unique([i for f in G[f'helper-{s}-eye'] for i in f])] for s in 'lr']
def coloured(v):
    # enough make-up for the detector to recognise a face
    f = lambda q: (lambda d: d / d.max())(np.linalg.norm(delta(q), axis=1)); lip = np.maximum(f('mouth/mouth-upperlip-volume-incr'), f('mouth/mouth-lowerlip-volume-incr')); col = np.tile([.80, .60, .50], (len(v), 1)); m = smooth(.4, .6, lip)[:, None]; col = col * (1 - m) + np.array([.66, .25, .24]) * m
    for s in 'lr':
        i = np.unique([i for f_ in G[f'helper-{s}-eye'] for i in f_]); c = (v[i].min(0) + v[i].max(0)) / 2; col[i] = [.85, .83, .80]; r = np.hypot(*(v[i] - c)[:, :2].T); col[i[(r < .0068) & (v[i, 2] > c[2])]] = [.12, .07, .05]
    e = (eyes(v)[0].max(0) + eyes(v)[0].min(0)) / 2; ax = abs(v[:, 0]); y = v[:, 1] - e[1]; b = (ax > .012) & (ax < .055) & (abs(y - np.interp(ax, [.012, .040, .055], [.019, .025, .020])) < .0035) & (v[:, 2] > .05); col[b] = [.25, .15, .1]; return col
def picture(v, R, k, size=700, h=.27):
    e = sum(x.mean(0) for x in eyes(v)) / 2; c = np.array([0, e[1] - .025, .06]); F = np.concatenate([FB[(v[FB].mean(1)[:, 1] > e[1] - .22)], FE]); M, Q = split(F, len(v)); return peek.draw((M @ v - c) @ R.T, Q, M @ coloured(v), (size, size), (0, 0, 0), h), c, h / size
def pin(L, v, R, c, px, size=700):
    # which point of the skin is under each landmark
    q = (v - c) @ R.T; xy = np.stack([(L[:, 0] - size / 2) * px, (L[:, 1] + size / 2) * px], 1); F = FB[(v[FB].mean(1)[:, 1] > c[1] - .15)]; T = np.concatenate([F[:, [0, 1, 2]], F[:, [0, 2, 3]]]); a, b, d = q[T[:, 0]], q[T[:, 1]], q[T[:, 2]]; D = (b[:, 1] - d[:, 1]) * (a[:, 0] - d[:, 0]) + (d[:, 0] - b[:, 0]) * (a[:, 1] - d[:, 1]); front = np.cross(b - a, d - a)[:, 2] > 1e-12; idx = np.zeros((len(L), 3), int); w = np.zeros((len(L), 3)); ok = np.zeros(len(L), bool)
    for i, (x, y) in enumerate(xy):
        u = ((b[:, 1] - d[:, 1]) * (x - d[:, 0]) + (d[:, 0] - b[:, 0]) * (y - d[:, 1])) / D; t = ((d[:, 1] - a[:, 1]) * (x - d[:, 0]) + (a[:, 0] - d[:, 0]) * (y - d[:, 1])) / D; m = front & (u > -.02) & (t > -.02) & (u + t < 1.02)
        if m.any(): j = np.nonzero(m)[0]; z = u[j] * a[j, 2] + t[j] * b[j, 2] + (1 - u[j] - t[j]) * d[j, 2]; j = j[np.argmax(z)]; idx[i] = T[j]; w[i] = [u[j], t[j], 1 - u[j] - t[j]]; ok[i] = True
        else: j = np.argmin(np.hypot(q[:len(v), 0] - x, q[:len(v), 1] - y) + np.where(np.isin(np.arange(len(v)), F), 0, 9)); idx[i] = j; w[i] = [1, 0, 0]
    return idx, w, ok
def pose(X, Y, W):
    # similarity that carries the points X onto Y
    W = W / W.sum(); mx, my = W @ X, W @ Y; U, s, Vt = np.linalg.svd(((Y - my) * W[:, None]).T @ (X - mx)); d = np.diag([1, 1, np.sign(np.linalg.det(U @ Vt))]); R = U @ d @ Vt; sc = np.trace(np.diag(s) @ d) / (W @ ((X - mx) ** 2).sum(1)); return sc, R, my - sc * R @ mx
LID = [33, 7, 163, 144, 145, 153, 154, 155, 133, 173, 157, 158, 159, 160, 161, 246, 263, 249, 390, 373, 374, 380, 381, 382, 362, 398, 384, 385, 386, 387, 388, 466]
LIPS = [61, 146, 91, 181, 84, 17, 314, 405, 321, 375, 291, 185, 40, 39, 37, 0, 267, 269, 270, 409, 78, 95, 88, 178, 87, 14, 317, 402, 318, 324, 308, 191, 80, 81, 82, 13, 312, 311, 310, 415]
OVAL = [10, 338, 297, 332, 284, 251, 389, 356, 454, 323, 361, 288, 397, 365, 379, 378, 400, 377, 152, 148, 176, 149, 150, 136, 172, 58, 132, 93, 234, 127, 162, 21, 54, 103, 67, 109]
BROW = [70, 63, 105, 66, 107, 55, 65, 52, 53, 46, 300, 293, 334, 296, 336, 285, 295, 282, 283, 276]
NOSE = [1, 2, 4, 5, 6, 19, 45, 48, 49, 51, 59, 60, 64, 75, 79, 94, 97, 98, 99, 102, 115, 122, 125, 129, 131, 134, 141, 168, 174, 188, 193, 195, 196, 197, 198, 203, 209, 217, 218, 219, 220, 235, 236, 237, 238, 239, 240, 241, 242, 248, 250, 275, 278, 279, 281, 289, 290, 294, 305, 309, 326, 327, 328, 331, 344, 351, 354, 358, 360, 363, 370, 392, 399, 412, 417, 419, 420, 423, 429, 437, 438, 439, 440, 455, 456, 457, 458, 459, 460, 461, 462]
def controls():
    # anatomical controls, left and right together
    T = MH / 'targets'; out = []; skip = ('images', 'age', 'nubian', 'pointed', 'cleft', 'trans-in', 'trans-out', 'dimples', 'laugh-lines', 'trans-forward', 'trans-backward', 'push', 'bag', 'invertedtri', 'diamond', 'square', 'rectangular', 'triangular', 'prognathism', 'jaw-drop', 'eyefold', 'head-scale-vert', 'head-trans', 'head-angle', 'back-scale', 'temple', 'hump', 'septum', 'flaring', 'epicanthus', 'compression', 'nose-trans', 'eyebrows-angle', 'greek', 'curve')
    for d in ('head', 'forehead', 'eyebrows', 'eyes', 'nose', 'mouth', 'chin', 'cheek'):
        for f in sorted((T / d).glob('*.target')):
            n = f.stem
            if n.startswith('r-') or any(x in n for x in skip) and not n.startswith('l-eye-trans'): continue
            out.append(d + '/' + ('*' + n[1:] if n.startswith('l-') else n))
    return out
LAM = float(os.environ.get('LAM', .014))
def fit(k, rounds=7, out=None):
    from scipy.optimize import lsq_linear
    P = look(portrait(k)); assert P is not None, 'no face in the portrait'; v0, sc0 = shape.body(k, free=True); C = controls(); B = []
    for n in C: x = np.zeros_like(V0); add(x, n); B.append(x * sc0)
    if k == 0: C.append('SMILE'); B.append(sum(delta(f'expression/units/{e_}/mouth-corner-puller') * w_ for e_, w_ in (('asian', .66), ('caucasian', .34))) * sc0)
    B = np.array(B); keep = np.abs(B).max((1, 2)) > 1e-5; B = B[keep]; C = [n for n, q in zip(C, keep) if q]; co = np.zeros(len(B)); warp = np.zeros_like(v0); R = np.eye(3); ims = []; best = (9e9,)
    W = np.full(468, .7); W[OVAL] = .45; W[NOSE] = 1.1; W[LID] = 1.7; W[LIPS] = 1.4; W[BROW] = .12
    for r in range(rounds + 1):
        v = v0 + np.einsum('i,ijk->jk', co, B) + warp; im, c, px = picture(v, R, k, 800); L = look(im)
        if L is None: raise SystemExit('the mesh was not recognised')
        idx, w, ok = pin(L[:468], v, R, c, px, 800); X = (v[idx] * w[..., None]).sum(1); Lm = np.c_[(L[:468, :2] + [-400, 400]) * px, L[:468, 2] * px]; wp = W.copy(); wp[OVAL] = .2
        sc, A, t = pose(Lm, P[:468], wp); Zm = ((P[:468] - t) @ A) / sc; D = Zm - Lm; E = np.linalg.norm(D[:, :2], axis=1) * 1000; print(k, r, 'mm off: all %.2f lids %.2f lips %.2f nose %.2f outline %.2f' % (E.mean(), E[LID].mean(), E[LIPS].mean(), E[NOSE].mean(), E[OVAL].mean()), 'controls %.1f' % co.sum(), flush=True); ims.append(im)
        score = E[LID].mean() + E[LIPS].mean() + E[NOSE].mean() + .5 * E.mean()
        if r > 2 and score < best[0]: best = (score, r, v.copy(), im, X + D @ R, X.copy(), co.copy(), (sc * A @ R, t - sc * A @ R @ c))
        if r == rounds: break
        if r < 2:
            # the detector guesses the nod badly; the drawn heads are nearly level
            U, _, Vt = np.linalg.svd(A @ R); R = U @ Vt; f_ = R[:, 2]; yaw = np.arctan2(f_[0], f_[2]); nod = np.arcsin(np.clip(-f_[1], -1, 1)); nod_ = np.clip(nod * .35, -.06, .06); cy, sy = np.cos(yaw), np.sin(yaw); Ry = np.array([[cy, 0, sy], [0, 1, 0], [-sy, 0, cy]]); rx = lambda a: np.array([[1, 0, 0], [0, np.cos(a), -np.sin(a)], [0, np.sin(a), np.cos(a)]]); roll = R @ (Ry @ rx(nod)).T; print(k, 'turn %.0f nod %.0f -> %.0f' % tuple(np.degrees([yaw, nod, nod_]))); R = roll @ Ry @ rx(nod_)
            if r == 0: continue
        wu = W.copy(); up = Lm[OVAL, 1] > np.median(Lm[OVAL, 1]); wu[np.array(OVAL)[up]] = .08; wu[~ok] *= .4; d3 = D @ R; dz = np.array([1, 1, .15]); ax = np.array([-1, 1, 1]); M = np.concatenate([X, X * ax]); DD = np.concatenate([d3, d3 * ax]); ww = np.concatenate([wu, wu])
        if r < rounds - 2:
            J = (B[:, idx] * w[None, ..., None]).sum(2); a1 = (J * dz * wu[None, :, None]).reshape(len(B), -1).T; b1 = (((d3 + (np.concatenate([d3, d3 * ax])[468:] * 0)) * dz + (J * dz * co[:, None, None]).sum(0)) * wu[:, None]).ravel(); lam = np.where([n == 'SMILE' for n in C], .003, LAM)
            s_ = lsq_linear(np.concatenate([a1, np.diag(lam)]), np.r_[b1, np.zeros(len(B))], (0, np.where([n == 'SMILE' for n in C], .17, .55))); co = .25 * co + .75 * s_.x if r > 1 else s_.x
        else:
            # what is left over: a soft correction, nowhere sharper than the skin over a bone
            e = c + [0, .025, 0]; body = np.unique(FB); q = v[body]; far = q[(q[:, 2] < -.02) & (q[:, 1] > e[1] - .06) | (abs(q[:, 0]) > .070) & (q[:, 2] < .05) & (q[:, 1] > e[1] - .06) | (q[:, 1] < e[1] - .165) & (q[:, 1] > e[1] - .30)][::7]; g = np.zeros_like(v); near = np.linalg.norm(v - [0, e[1] - .02, .02], axis=1) < .30; tr = cKDTree(np.concatenate([M, far])); val = np.concatenate([DD, 0 * far]); ow = np.r_[ww + .02, np.full(len(far), .3)]
            for sig, gain in ((.018, .8), (.010, .5)):
                have = np.zeros_like(val)
                def smoothat(q_, val_):
                    dd, ii = tr.query(q_, 60); kk = np.exp(-(dd / sig) ** 2) * ow[ii]; return (kk[..., None] * val_[ii]).sum(1) / (kk.sum(1, keepdims=True) + .02)
                g[near] += smoothat(v[near], val) * gain; val = val - smoothat(tr.data, val) * gain
            g *= smooth(e[1] - .19, e[1] - .11, v[:, 1])[:, None]
            for s_ in 'lr': i = np.unique([i for f_ in G[f'helper-{s_}-eye'] for i in f_]); g[i] = g[i].mean(0)
            warp = warp + g * [1, 1, .5]
    score, r, v, im, lm, X, co, pj = best; print(k, 'kept round', r, {n: round(float(x), 2) for n, x in sorted(zip(C, co), key=lambda q: -q[1])[:14]})
    sm = float(co[C.index('SMILE')]) if 'SMILE' in C else 0.; print(k, 'smile', round(sm, 2)); v = v - (B[C.index('SMILE')] * sm if sm else 0)
    dd = v - v0; fq = FB; ea = np.concatenate([fq[:, [i, (i + 1) % 4]] for i in range(4)]); ea = np.concatenate([ea, ea[:, ::-1]]); dg = np.bincount(ea[:, 0], minlength=len(v))[:, None]; ff = lambda q: (lambda d_: d_ / d_.max())(np.linalg.norm(delta(q), axis=1)); kp = smooth(.25, .6, np.maximum(ff('mouth/mouth-upperlip-volume-incr'), ff('mouth/mouth-lowerlip-volume-incr'))); e2 = [x.mean(0) for x in eyes(v)]; kp = np.maximum(kp, smooth(.021, .016, np.minimum(np.linalg.norm(v - e2[0], axis=1), np.linalg.norm(v - e2[1], axis=1))))[:, None]
    for _ in range(12): ac = np.zeros_like(dd); np.add.at(ac, ea[:, 0], dd[ea[:, 1]]); dd = np.where(dg > 0, dd * kp + (1 - kp) * (.4 * dd + .6 * ac / np.maximum(dg, 1)), dd)
    v = v0 + dd
    np.savez_compressed(ROOT / f'tools/women/face{k}.npz', smile=sm, d=(v - v0).astype('f4'), lm=lm.astype('f4'), pA=pj[0], pt=pj[1], eye=np.array([eyes(v)[0].mean(0), eyes(v)[1].mean(0)]).mean(0)); a = np.array(portrait(k).resize((800, 800))); peek.sheet(f'{out}{k}.jpg', [a, ims[1], im], 3); return P
if __name__ == '__main__': fit(int(sys.argv[1]), 8, sys.argv[2])
