// @ts-nocheck
import { MAP_W, MAP_H } from "./data";
const N_TILES = MAP_W * MAP_H,
  DIRS8 = [
    [1, 0, 1],
    [-1, 0, 1],
    [0, 1, 1],
    [0, -1, 1],
    [1, 1, 1.4142],
    [1, -1, 1.4142],
    [-1, 1, 1.4142],
    [-1, -1, 1.4142],
  ];
class MinHeap {
  keys = [];
  vals = [];
  get size() {
    return this.keys.length;
  }
  push(i, u) {
    const c = this.keys,
      o = this.vals;
    let r = c.length;
    for (c.push(i), o.push(u); r > 0;) {
      const h = (r - 1) >> 1;
      if (c[h] <= i) break;
      ((c[r] = c[h]), (o[r] = o[h]), (r = h));
    }
    ((c[r] = i), (o[r] = u));
  }
  pop() {
    const i = this.keys,
      u = this.vals,
      c = u[0],
      o = i.pop(),
      r = u.pop(),
      h = i.length;
    if (h > 0) {
      let y = 0;
      for (;;) {
        let v = 2 * y + 1;
        if (v >= h || (v + 1 < h && i[v + 1] < i[v] && v++, i[v] >= o)) break;
        ((i[y] = i[v]), (u[y] = u[v]), (y = v));
      }
      ((i[y] = o), (u[y] = r));
    }
    return c;
  }
}
function buildField(z, i) {
  const u = new Float64Array(N_TILES).fill(1 / 0),
    c = new MinHeap();
  ((u[i] = 0), c.push(0, i));
  const o = new Float64Array(N_TILES);
  for (let y = 0; y < N_TILES; y++) o[y] = z(y);
  for (o[i] = Math.min(o[i], 1); c.size;) {
    const y = c.keys[0],
      v = c.pop();
    if (y > u[v]) continue;
    const p = v % MAP_W,
      A = (v / MAP_W) | 0;
    for (const [M, b, k] of DIRS8) {
      const V = p + M,
        L = A + b;
      if (V < 0 || L < 0 || V >= MAP_W || L >= MAP_H) continue;
      const I = L * MAP_W + V,
        le = o[I];
      if (
        le === 1 / 0 ||
        (M !== 0 &&
          b !== 0 &&
          (o[A * MAP_W + V] === 1 / 0 || o[L * MAP_W + p] === 1 / 0))
      )
        continue;
      const ee = y + k * le;
      ee < u[I] && ((u[I] = ee), c.push(ee, I));
    }
  }
  const r = new Int8Array(N_TILES),
    h = new Int8Array(N_TILES);
  for (let y = 0; y < N_TILES; y++) {
    if (u[y] === 1 / 0 || y === i) continue;
    const v = y % MAP_W,
      p = (y / MAP_W) | 0;
    let A = u[y],
      M = 0,
      b = 0;
    for (const [k, V] of DIRS8) {
      const L = v + k,
        I = p + V;
      if (L < 0 || I < 0 || L >= MAP_W || I >= MAP_H) continue;
      const le = I * MAP_W + L;
      u[le] >= A ||
        (k !== 0 &&
          V !== 0 &&
          (o[p * MAP_W + L] === 1 / 0 || o[I * MAP_W + v] === 1 / 0)) ||
        ((A = u[le]), (M = k), (b = V));
    }
    ((r[y] = M), (h[y] = b));
  }
  return {
    cost: u,
    dx: r,
    dy: h,
    dest: i,
  };
}
function tracePath(z, i, u = 600) {
  const c = [];
  let o = i;
  for (
    let r = 0;
    r < u && (c.push(o), !(o === z.dest || (z.dx[o] === 0 && z.dy[o] === 0)));
    r++
  )
    o = (((o / MAP_W) | 0) + z.dy[o]) * MAP_W + (o % MAP_W) + z.dx[o];
  return c;
}
export { buildField, tracePath };
