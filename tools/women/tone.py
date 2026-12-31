# colours at the same places of the portrait and of a picture from the game: tone.py 0|1 picture.jpg
import sys
from fit import *
PL = {'cheek': [[50, 205], [280, 425]], 'forehead': [[151, 9], [151, 108], [151, 337]], 'nose': [[4, 5], [5, 195]], 'chin': [[199, 200]], 'undereye': [[119, 120], [348, 349]], 'upper lip': [[37, 82], [267, 312]], 'lower lip': [[84, 87], [314, 317], [17, 14]], 'brow': [[105, 52], [334, 282], [66, 65], [296, 295]]}
def lin(c): c = np.asarray(c, float) / 255; return np.where(c < .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4)
def tones(im):
    a = np.asarray(im.convert('RGB')); L = look(a)
    p = L[:, :2] * [1, -1]; s = np.linalg.norm(p[33] - p[263]); up = (p[10] - p[152]) / np.linalg.norm(p[10] - p[152]); rt = np.array([-up[1], up[0]])
    def at(q, r): x, y = np.asarray(q).astype(int); r = max(2, int(r * s)); return a[max(0, y - r):y + r + 1, max(0, x - r):x + r + 1].reshape(-1, 3)
    o = {n: lin(np.median(np.concatenate([at((p[i] + p[j]) / 2, .02 if n in ('brow', 'upper lip', 'lower lip') else .05) for i, j in v]), 0)) for n, v in PL.items()}
    ir = np.concatenate([a[int(q[1]), int(q[0])][None] for e, ring in ((468, (469, 471)), (473, (474, 476))) for t in (.55, .7) for w in ring for q in [p[e] * (1 - t) + p[w] * t]]); o['iris'] = lin(np.median(ir, 0))
    # hair: broad patches above the parting and beside the face
    f = np.linalg.norm(p[10] - p[152])
    for n, qs in (('hair top', [p[10] + up * f * .16 + rt * x * f for x in (-.25, -.15, .15, .25)]), ('hair side', [p[234] + (p[234] - p[454]) / np.linalg.norm(p[234] - p[454]) * f * .12, p[454] - (p[234] - p[454]) / np.linalg.norm(p[234] - p[454]) * f * .12]), ('hair low', [p[172] - up * f * .2 + (p[172] - p[397]) / np.linalg.norm(p[172] - p[397]) * f * .32, p[397] - up * f * .2 - (p[172] - p[397]) / np.linalg.norm(p[172] - p[397]) * f * .32])):
        o[n] = lin(np.mean(np.concatenate([at(q, .16) for q in qs]), 0))
    return o
if __name__ == '__main__':
    k = int(sys.argv[1]); A = tones(portrait(k)); B = tones(Image.open(sys.argv[2])); print(sys.argv[2])
    for n in A: print('%-10s sheet %s  game %s  sheet/game %s' % (n, np.round(A[n], 3), np.round(B[n], 3), np.round(A[n] / np.maximum(B[n], 1e-4), 2)))
