// The big bridges as plain numbers: where the roads hang, how high they are, and what stands on them.
// marks.js builds the pictures from these same numbers; the car, the walkers and the traffic ask here what is under them.
// s runs along a bridge from its first tower, x across it. Pure (no graphics chip), so the city worker can use it too.
const { hypot, min, max, abs, sin, PI } = Math
const lerp = (a, b, t) => a + (b - a) * t
// rails: [x, height] of what stops a car beside the lanes on the main spans; piers: [from x, to x] that a tower fills at road height
const LIST = [
  { n: 'Brooklyn Bridge', A: [1727, 5438], B: [2204, 5579], sideA: 284, sideB: 284, appA: 420, appB: 460, w: 25.5, dy0: 30, dy1: 36.5, camber: 5, dk: 1.2,
    rails: [[-12.8, 4.4], [-4.6, 4.4], [4.6, 4.4], [12.8, 4.4]], piers: [[-30, -14.3], [-3.9, 3.9], [14.3, 30]], deep: 7.6, lanes: [-10.6, -7.6, 7.6, 10.6], walk: 1, flat: 110 },
  { n: 'Manhattan Bridge', A: [2170, 5012], B: [2570, 5247], sideA: 221, sideB: 221, appA: 440, appB: 560, w: 36, dy0: 36, dy1: 41, camber: 4, dk: 7.5,
    rails: [[-18, 3], [-6, 3], [6, 3], [18, 3]], piers: [[-19, -17.2], [-6.9, -6.1], [6.1, 6.9], [17.2, 19]], deep: 4, lanes: [-15, -11.5, -2, 2, 11.5, 15] },
  { n: 'Williamsburg Bridge', A: [3141, 3747], B: [3621, 3794], sideA: 180, sideB: 180, appA: 600, appB: 500, w: 36, dy0: 36, dy1: 41, camber: 3, dk: 3,
    rails: [[-17, 11], [-6, 11], [6, 11], [17, 11]], piers: [[-19, -17.2], [-6.9, -6.1], [6.1, 6.9], [17.2, 19]], deep: 6, lanes: [-15, -11.5, 11.5, 15] },
  { n: 'George Washington Bridge', A: [-2297, -10508], B: [-2916, -10406], sideA: 186, sideB: 198, appA: 640, appB: 470, w: 36, dy0: 63, dy1: 65, camber: 3, dk: 9,
    rails: [], piers: [[-19, -16.2], [16.2, 19]], deep: 8, lanes: [-15, -11, -7, -3, 3, 7, 11, 15] },
  { n: 'Verrazzano-Narrows Bridge', A: [4059, 16599], B: [3444, 17637], sideA: 370, sideB: 370, appA: 400, appB: 400, endA: 20, endB: 20, w: 31, dy0: 62, dy1: 69, camber: 5, dk: 7,
    rails: [], piers: [[-17, -14], [14, 17]], deep: 5, lanes: [-10, -6, 6, 10] },
  { n: 'Queensboro Bridge', A: [2001, -1146], B: [2735, -1197], queens: 1, w: 26, dk: 7, rails: [[-11.5, 14], [11.5, 14]], piers: [[-20, -10.6], [10.6, 20]], deep: 2.4, lanes: [-8.4, -5.2, 5.2, 8.4] },
]
const SOFT = 26 // metres over which a bend in the roadway is rounded off
export const WALK = 4.6 // how far the wooden promenade lies above the Brooklyn Bridge's roadway
for (const b of LIST) {
  const { A, B } = b, L = b.L = hypot(B[0] - A[0], B[1] - A[1]), d = b.d = [(B[0] - A[0]) / L, (B[1] - A[1]) / L]
  let raw
  if (b.queens) {
    b.s0 = -473; b.s1 = L + 100 + 140 + 420
    b.towers = [0, 360, 552, L + 100]
    raw = s => s < -143 ? 39 * max(0, 1 - (-143 - s) / 330) : s > L + 240 ? 39 * max(0, 1 - (s - L - 240) / 420) : 39
    b.main = [-143, L + 240]
  } else {
    const { sideA, sideB, appA, appB, dy0, dy1, endA = 0, endB = 0 } = b
    b.s0 = -sideA - appA; b.s1 = L + sideB + appB; b.towers = [0, L]; b.main = [-sideA, L + sideB]
    raw = s => s < -sideA ? lerp(dy0, endA, min(1, (-sideA - s) / appA)) : s > L + sideB ? lerp(dy0, endB, min(1, (s - L - sideB) / appB))
      : s < 0 ? dy0 + (dy1 - dy0) * (1 + s / sideA) : s > L ? dy0 + (dy1 - dy0) * (1 - (s - L) / sideB) : dy1 + b.camber * sin(s / L * PI)
  }
  const down0 = !b.endA, down1 = !b.endB
  if (down0) b.s0 -= SOFT; if (down1) b.s1 += SOFT
  // rounded, so that wheels roll over every bend, and set down flush with the street
  b.y = s => { let y = 0; for (let k = -4; k < 5; k++) y += raw(s + k * SOFT / 4) * (k === -4 || k === 4 ? .5 : 1); return y / 8 }
  b.pt = (x, s, y) => [A[0] + d[0] * s + d[1] * x, y, A[1] + d[1] * s - d[0] * x]
  b.slope = s => (b.y(s + 1) - b.y(s - 1)) / 2
  const c = [b.pt(-b.w, b.s0, 0), b.pt(b.w, b.s0, 0), b.pt(-b.w, b.s1, 0), b.pt(b.w, b.s1, 0)]
  b.bb = [min(...c.map(p => p[0])), min(...c.map(p => p[2])), max(...c.map(p => p[0])), max(...c.map(p => p[2]))]
  if (b.walk) {
    // The promenade: boards above the lanes on the spans. It comes down to the road between the two carriageways on both approaches,
    // and at each tower it parts and goes through the two arches.
    const [m0, m1] = b.main, f = b.flat
    b.up = s => WALK * (s < m0 ? max(0, 1 - (m0 - s) / f) : s > m1 ? max(0, 1 - (s - m1) / f) : 1)
    b.w0 = m0 - f; b.w1 = m1 + f
    b.near = s => min(abs(s), abs(s - L)) // metres to the nearest tower
    // inner and outer edge of the boards on one side
    b.boards = s => { const n = b.near(s); return n > 15 ? [0, 2.3] : n > 10.5 ? [0, lerp(7.1, 2.3, (n - 10.5) / 4.5)] : [4.2, 7.1] }
  }
}
export const decks = LIST
// ---- questions
const at = { b: null, s: 0, x: 0, y: 0 }
// the bridge whose roadway passes over or under this point, or null. The answer is shared: read it before asking again
export function deckOver(X, Z, m = .6) {
  for (const b of LIST) {
    const q = b.bb
    if (X < q[0] || X > q[2] || Z < q[1] || Z > q[3]) continue
    const rx = X - b.A[0], rz = Z - b.A[1], s = rx * b.d[0] + rz * b.d[1]
    if (s < b.s0 || s > b.s1) continue
    const x = rx * b.d[1] - rz * b.d[0]
    if (abs(x) > b.w / 2 + m) continue
    at.b = b; at.s = s; at.x = x; at.y = b.y(s)
    return at
  }
  return null
}
const onBoards = (b, s, x) => { if (!b.walk || s < b.w0 || s > b.w1) return false; const [i, o] = b.boards(s); return abs(x) >= i - .05 && abs(x) <= o }
// the highest surface of a bridge at this point that is not above y + up, or null. walk: feet may use the promenade as well
export function deckY(X, Z, y, up = .5, walk = false) {
  const q = deckOver(X, Z, 0)
  if (!q) return null
  const { b, s, x } = q, D = q.y
  if (walk && onBoards(b, s, x)) { const w = D + b.up(s); if (w <= y + up) return w }
  return D <= y + up ? D : null
}
// which way the road runs there, for a car heading along yaw: its direction, how far off the nearest lane it is, and the slope
const lane = { yaw: 0, off: 0, slope: 0, b: null }
export function deckLane(X, Z, yaw) {
  const q = deckOver(X, Z, 0)
  if (!q) return null
  const { b, s, x } = q, f = sin(yaw) * b.d[0] + Math.cos(yaw) * b.d[1], g = f < 0 ? -1 : 1
  let c = 1e9
  for (const l of b.lanes) if (abs(x - l) < abs(c)) c = x - l
  lane.b = b; lane.yaw = Math.atan2(b.d[0] * g, b.d[1] * g); lane.off = c * g; lane.slope = b.slope(s) * f
  return lane
}
// Does anything of a bridge that is not in the voxels stand between y0 and y1 at this point? The slab, the rails beside the lanes, the feet of the towers.
// Sets lo and hi: between these heights the numbers here count, and the coarse voxels of solid.js do not
export let lo = 1e9, hi = -1e9
export function deckHit(X, Z, y0, y1, walk = false) {
  lo = 1e9; hi = -1e9
  const q = deckOver(X, Z)
  if (!q) return false
  const { b, s, x } = q, D = q.y, a = abs(x), under = D < 6.5 ? -9 : D - b.dk
  lo = under - 2.2; hi = D + (walk ? 9 : 5)
  if (y1 > under && y0 < D - .45) return true
  const m = b.main, on = s > m[0] && s < m[1]
  if (y0 < D + .95 && a > b.w / 2 - .22) return true
  if (on) for (const [r, h] of b.rails) if (abs(x - r) < .24 && y0 < D + h && y1 > D - .3) return true
  for (const t of b.towers) if (abs(s - t) < b.deep) for (const [p, r] of b.piers) if (x > p && x < r) return true
  if (b.walk && s > b.w0 && s < b.w1) {
    const u = b.up(s), W = D + u, [i, o] = b.boards(s)
    // the boards themselves, a hand thick, and the rail along both edges. Where the promenade is low, a wall reaches from it down to the road
    if (a >= i && a <= o && y1 > (u < 2.6 ? D - 1 : W - .35) && y0 < W - .45) return true
    if (u > .3 && (abs(a - o) < .12 || i && abs(a - i) < .12) && y0 < W + 1.15 && y1 > W - .4) return true
  }
  return false
}
// ---- the right of way: buildings that stand where a roadway comes down are not there, and nothing of the street grows through a low ramp
const APRON = 34
export function inWay(xs, zs, top) {
  let a = 1e9, b = 1e9, c = -1e9, e = -1e9
  for (let i = 0; i < xs.length; i++) { a = min(a, xs[i]); c = max(c, xs[i]); b = min(b, zs[i]); e = max(e, zs[i]) }
  for (const k of LIST) {
    const q = k.bb, m = APRON + 4
    if (c < q[0] - m || a > q[2] + m || e < q[1] - m || b > q[3] + m) continue
    const hits = (X, Z) => {
      const rx = X - k.A[0], rz = Z - k.A[1], s = rx * k.d[0] + rz * k.d[1], x = rx * k.d[1] - rz * k.d[0]
      if (abs(x) > k.w / 2 + 2.5 || s < k.s0 - (k.endA ? 0 : APRON) || s > k.s1 + (k.endB ? 0 : APRON)) return false
      return top > k.y(min(k.s1, max(k.s0, s))) - k.dk - 1.5
    }
    for (let i = 0; i < xs.length; i++) {
      const j = (i + 1) % xs.length, l = hypot(xs[j] - xs[i], zs[j] - zs[i]), n = max(1, Math.ceil(l / 3))
      for (let t = 0; t < n; t++) if (hits(lerp(xs[i], xs[j], t / n), lerp(zs[i], zs[j], t / n))) return true
    }
    if (hits((a + c) / 2, (b + e) / 2)) return true
  }
  return false
}
// a thing of the street here would stand inside a ramp, or right in front of its end
export function inRamp(X, Z, h = 6) {
  for (const b of LIST) {
    const q = b.bb
    if (X < q[0] - 9 || X > q[2] + 9 || Z < q[1] - 9 || Z > q[3] + 9) continue
    const rx = X - b.A[0], rz = Z - b.A[1], s = rx * b.d[0] + rz * b.d[1], x = rx * b.d[1] - rz * b.d[0]
    if (abs(x) > b.w / 2 + 1.2 || s < b.s0 - 8 || s > b.s1 + 8) continue
    if (b.y(s) - b.dk < h) return b
  }
  return null
}
