# measures a picture from the game against the drawn portrait: check.py 0|1 picture.jpg ...
import sys
from fit import *
def shape_of(L):
    # turned level and scaled to the distance between the outer corners of the eyes, so size and tilt do not matter
    p = L[:, :2]; a, b = p[33], p[263]; d = b - a; s = np.linalg.norm(d); c, si = d / s; R = np.array([[c, si], [-si, c]]); q = (p - (a + b) / 2) @ R.T / s; g = lambda i, j: np.linalg.norm(q[i] - q[j]); m = lambda i: q[i].mean(0)
    return {'eye width': (g(33, 133) + g(263, 362)) / 2, 'eye opening': (g(159, 145) + g(386, 374)) / 2, 'iris': (g(469, 471) + g(474, 476)) / 2, 'brow height': (m([70, 63, 105, 66, 107])[1] + m([300, 293, 334, 296, 336])[1]) / 2, 'brow thick': (g(105, 52) + g(334, 282)) / 2, 'nose width': g(129, 358), 'nose length': -m([2])[1], 'lips width': g(61, 291), 'upper lip': g(0, 13), 'lower lip': g(14, 17), 'mouth low': -m([13, 14])[1], 'chin low': -q[152][1], 'jaw width': g(172, 397), 'face width': g(234, 454), 'forehead': q[10][1]}
if __name__ == '__main__':
    k = int(sys.argv[1]); A = shape_of(look(portrait(k)))
    for f in sys.argv[2:]:
        im = Image.open(f).convert('RGB'); w, h = im.size; L = look(im)
        if L is None: L = look(im.crop((w // 4, 0, 3 * w // 4, h)))
        if L is None: print(f, 'no face found'); continue
        B = shape_of(L); print(f.split('/')[-1], ' '.join(f'{n} {B[n] / A[n] * 100:.0f}%' for n in A), '| mean off %.1f%%' % np.mean([abs(B[n] / A[n] - 1) * 100 for n in A]))
