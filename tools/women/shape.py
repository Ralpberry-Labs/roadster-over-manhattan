# who they are: the shape controls of each face and body
from base import *
FACE = [
 {'head/head-oval': .35, 'head/head-fat-incr': .04, 'cheek/*-cheek-volume-incr': .24, 'cheek/*-cheek-bones-incr': .25, 'chin/chin-triangle': .22, 'chin/chin-width-decr': .15, 'chin/chin-height-decr': .05,
  'nose/nose-scale-depth-incr': .30, 'nose/nose-greek-incr': .30, 'nose/nose-scale-horiz-decr': .32, 'nose/nose-point-width-decr': .30, 'nose/nose-width3-decr': .25, 'nose/nose-width2-decr': .12, 'nose/nose-base-up': .1,
  'mouth/mouth-scale-horiz-incr': .32, 'mouth/mouth-upperlip-volume-incr': .22, 'mouth/mouth-lowerlip-volume-incr': .15, 'mouth/mouth-angles-up': .28, 'mouth/mouth-cupidsbow-incr': .35, 'mouth/mouth-upperlip-height-incr': .15,
  'eyes/*-eye-scale-incr': .25, 'eyes/*-eye-corner2-up': .22, 'eyes/*-eye-height2-incr': .18, 'eyes/*-eye-eyefold-up': .25, 'eyebrows/eyebrows-trans-up': .15, 'forehead/forehead-scale-vert-incr': .0, 'neck/neck-scale-horiz-decr': .15, 'ears/*-ear-scale-decr': .25, 'eyes/*-eye-bag-decr': .3},
 {'head/head-oval': .30, 'head/head-round': .08, 'head/head-fat-incr': .06, 'cheek/*-cheek-volume-incr': .28, 'cheek/*-cheek-bones-incr': .32, 'chin/chin-width-decr': .14, 'chin/chin-prominent-decr': .10, 'chin/chin-bones-decr': .30,
  'nose/nose-scale-depth-decr': .38, 'nose/nose-scale-vert-decr': .06, 'nose/nose-scale-horiz-decr': .15, 'nose/nose-hump-decr': .25, 'nose/nose-point-up': .04, 'nose/nose-base-up': .10, 'nose/nose-width2-decr': .10, 'nose/nose-greek-decr': .15,
  'mouth/mouth-scale-horiz-incr': .12, 'mouth/mouth-upperlip-volume-incr': .42, 'mouth/mouth-lowerlip-volume-incr': .35, 'mouth/mouth-upperlip-height-incr': .40, 'mouth/mouth-lowerlip-height-incr': .22, 'mouth/mouth-cupidsbow-incr': .30, 'mouth/mouth-angles-up': .12,
  'eyes/*-eye-scale-incr': .32, 'eyes/*-eye-corner2-up': .18, 'eyes/*-eye-height2-incr': .15, 'eyes/*-eye-eyefold-up': .2, 'eyebrows/eyebrows-trans-up': .30, 'eyebrows/eyebrows-trans-backward': .35, 'forehead/forehead-temple-decr': .0, 'neck/neck-scale-horiz-decr': .12, 'ears/*-ear-scale-decr': .30, 'eyes/*-eye-bag-decr': .3}]
HEIGHT = [1.655, 1.665]
import os
def body(k, free=False):
    v = V0.copy()
    add(v, 'macrodetails/asian-female-young', [.66, .06][k]); add(v, 'macrodetails/caucasian-female-young', [.34, .94][k])
    add(v, 'macrodetails/universal-female-young-averagemuscle-averageweight', [.55, .66][k]); add(v, 'macrodetails/universal-female-young-averagemuscle-minweight', [.45, .34][k])
    add(v, 'macrodetails/proportions/female-young-averagemuscle-averageweight-idealproportions', .75)
    for s in 'lr':
        add(v, f'armslegs/{s}-upperarm-fat-decr', .35); add(v, f'armslegs/{s}-upperarm-muscle-decr', .25); add(v, f'armslegs/{s}-lowerarm-fat-decr', .2)
    for n, w in FACE[k].items():
        try: add(v, n, w)
        except FileNotFoundError: print('no such control', n)
    F = [i for f in G['body'] for i in f]; y0 = v[F, 1].min(); s = HEIGHT[k] / (v[F, 1].max() - y0)
    v[:, 1] -= y0; v *= s
    f = os.path.join(os.path.dirname(__file__), f'face{k}.npz')
    if not free and os.path.exists(f): v += np.load(f)['d']
    return v, s
