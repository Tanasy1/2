// @ts-nocheck
import { MAP_W, MAP_H, TER, isBlocked, BIOMES } from "./data";
import { makeRng, makeNoise } from "./noise";
import { buildField, tracePath } from "./pathing";
const NT = MAP_W * MAP_H,
  HALF = NT / 2,
  idx = (z, i) => i * MAP_W + z,
  CITY_NAMES = [
    "Aldervale",
    "Brackwater",
    "Corvin",
    "Dunmere",
    "Eastfold",
    "Fenhollow",
    "Greywick",
    "Highmarch",
    "Ironford",
    "Juniper",
    "Kestrel",
    "Lowmoor",
    "Marrow",
    "Northgate",
    "Oakheart",
    "Pinecrest",
    "Quarry Rise",
    "Redcliff",
    "Stonebridge",
    "Thornfield",
  ];
function stepCostOf(z) {
  switch (z) {
    case TER.Forest:
      return 1.5;
    case TER.Mountain:
      return 1.9;
    case TER.Swamp:
      return 2.2;
    case TER.Peak:
    case TER.Water:
    case TER.River:
      return 1 / 0;
    default:
      return 1;
  }
}
function mirror(z) {
  for (let i = 0; i < HALF; i++) z[NT - 1 - i] = z[i];
}
function genMap(z, opts = {}) {
  const biome = BIOMES[opts.biome] || BIOMES.temperate;
  const i = makeRng(z * 7919 + 13),
    u = makeNoise(z),
    c = makeNoise(z ^ 2654435769),
    o = new Float32Array(NT),
    r = new Float32Array(NT),
    h = {
      x: 14, y: Math.round(MAP_H * 0.43),
    },
    y = {
      x: MAP_W - 1 - h.x,
      y: MAP_H - 1 - h.y,
    };
  for (let g = 0; g < MAP_H; g++)
    for (let x = 0; x < MAP_W; x++) {
      const C = x / MAP_W,
        q = g / MAP_H,
        Q = u.fbm(C * 3.4 + 3, q * 3.4 + 7) * 0.5 + 0.5,
        J = u.ridge(C * 2.6 + 9, q * 2.6 + 1);
      let T = 0.62 * Q + 0.38 * J;
      const U = Math.hypot(x - h.x, g - h.y) / 16,
        Z = Math.hypot(x - y.x, g - y.y) / 16;
      ((T -= 0.22 * Math.max(0, 1 - Math.min(U, Z))),
        (o[idx(x, g)] = T),
        (r[idx(x, g)] = c.fbm(C * 4.2, q * 4.2) * 0.5 + 0.5));
    }
  mirror(o);
  for (let g = 0; g < 6; g++) {
    const x = new Float32Array(o);
    for (let C = 1; C < MAP_H - 1; C++)
      for (let q = 1; q < MAP_W - 1; q++) {
        const Q = idx(q, C);
        let J = Q,
          T = o[Q];
        for (const Z of [Q - 1, Q + 1, Q - MAP_W, Q + MAP_W])
          o[Z] < T && ((T = o[Z]), (J = Z));
        const U = o[Q] - T;
        if (U > 0.028) {
          const Z = 0.35 * (U - 0.028);
          ((x[Q] -= Z), (x[J] += Z));
        }
      }
    o.set(x);
  }
  (mirror(o), mirror(r));
  const v = Array.from(o).sort((g, x) => g - x),
    p = v[Math.floor(NT * (biome.swamp ? 0.14 : 0.11))],
    A = v[Math.floor(NT * (biome.mountain ?? 0.8))],
    M = v[Math.floor(NT * (biome.mountain ? 0.955 : 0.925))],
    b = new Uint8Array(NT);
  for (let g = 0; g < NT; g++) {
    const x = o[g];
    b[g] =
      x < p
        ? TER.Water
        : x >= M
          ? TER.Peak
          : x >= A
            ? TER.Mountain
            : TER.Plains;
  }
  const k = [];
  for (let g = 3; g < MAP_H / 2 - 3; g++)
    for (let x = 3; x < MAP_W - 3; x++) {
      const C = idx(x, g);
      o[C] > A - 0.01 && o[C] < M + 0.02 && k.push(C);
    }
  const V = [],
    L = 5 + Math.floor(i() * 3);
  for (let g = 0; g < 400 && V.length < L && k.length; g++) {
    const x = k[Math.floor(i() * k.length)],
      C = x % MAP_W,
      q = (x / MAP_W) | 0;
    V.every((Q) => Math.hypot((Q % MAP_W) - C, ((Q / MAP_W) | 0) - q) > 16) &&
      V.push(x);
  }
  const I = [];
  for (const g of V) {
    const x = [],
      C = new Set();
    let q = g % MAP_W,
      Q = (g / MAP_W) | 0;
    for (let J = 0; J < 320; J++) {
      const T = idx(q, Q);
      if ((x.push(T), C.add(T), b[T] === TER.Water && J > 2)) break;
      let U = 1 / 0,
        Z = -1,
        He = -1;
      for (const [Qe, pe] of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ]) {
        const st = q + Qe,
          Je = Q + pe;
        if (st < 1 || Je < 1 || st >= MAP_W - 1 || Je >= MAP_H - 1) continue;
        const Yt = idx(st, Je);
        if (C.has(Yt)) continue;
        const kt = o[Yt] + i() * 0.004;
        kt < U && ((U = kt), (Z = st), (He = Je));
      }
      if (Z < 0) break;
      ((q = Z), (Q = He));
    }
    I.push(x);
  }
  for (const g of I)
    g.forEach((x, C) => {
      if (
        b[x] !== TER.Water &&
        ((b[x] = TER.River), (o[x] -= 0.02), C > g.length * 0.45)
      ) {
        const q = x % MAP_W,
          Q = (x / MAP_W) | 0,
          J =
            C % 2
              ? idx(Math.min(MAP_W - 2, q + 1), Q)
              : idx(q, Math.min(MAP_H - 2, Q + 1));
        b[J] !== TER.Water && (b[J] = TER.River);
      }
    });
  for (const g of I)
    for (
      let x = 9 + Math.floor(i() * 8);
      x < g.length;
      x += 17 + Math.floor(i() * 8)
    ) {
      const C = g[x];
      if (b[C] !== TER.Water) {
        b[C] = TER.Bridge;
        for (const q of [C - 1, C + 1, C - MAP_W, C + MAP_W])
          b[q] === TER.River && (b[q] = TER.Bridge);
      }
    }
  for (let g = 0; g < MAP_H; g++)
    for (let x = 0; x < MAP_W; x++) {
      const C = idx(x, g);
      if (b[C] !== TER.Plains) continue;
      const q =
        c.fbm((x / MAP_W) * 7.5 + 11, (g / MAP_H) * 7.5 + 5) * 0.5 + 0.5;
      o[C] < p + (biome.swamp ? 0.1 : 0.07) && r[C] > (biome.swamp ?? 0.47)
        ? (b[C] = TER.Swamp)
        : q > (biome.forest ?? 0.56) && r[C] > (biome.forest ? 0.36 : 0.44) && (b[C] = TER.Forest);
    }
  const le = (g, x, C, q) => {
    for (
      let Q = Math.max(0, x - C - 1);
      Q <= Math.min(MAP_H - 1, x + C + 1);
      Q++
    )
      for (
        let J = Math.max(0, g - C - 1);
        J <= Math.min(MAP_W - 1, g + C + 1);
        J++
      ) {
        const T = Math.hypot(J - g, Q - x),
          U = idx(J, Q);
        T <= q ? (b[U] = TER.Urban) : T <= C && (b[U] = TER.Plains);
      }
  };
  // Chokepoint ridges: Peak cores with Mountain flanks and deliberate passes.
  // (connectivity carving below keeps every node reachable)
  const ridgeCount = 2 + Math.floor(i() * 3);
  for (let rr = 0; rr < ridgeCount; rr++) {
    const cx = 30 + i() * (MAP_W - 60),
      cy = 10 + i() * (MAP_H / 2 - 20);
    if (Math.hypot(cx - h.x, cy - h.y) < 22) continue;
    const ang = i() * Math.PI,
      len = 14 + i() * 12,
      pass = (0.25 + i() * 0.5) * len - len / 2;
    for (let s = -len / 2; s <= len / 2; s += 0.5) {
      if (Math.abs(s - pass) < 2.4) continue;
      const rx = Math.round(cx + Math.cos(ang) * s),
        ry = Math.round(cy + Math.sin(ang) * s);
      for (const [ox, oy] of [[0, 0], [1, 0], [0, 1], [-1, 0], [0, -1]]) {
        const tx = rx + ox,
          ty = ry + oy;
        if (tx < 3 || ty < 3 || tx >= MAP_W - 3 || ty >= MAP_H / 2 - 2) continue;
        const k2 = idx(tx, ty),
          t0 = b[k2];
        if (t0 === TER.Water || t0 === TER.River || t0 === TER.Bridge) continue;
        if (ox === 0 && oy === 0) b[k2] = TER.Peak;
        else if (b[k2] !== TER.Peak) b[k2] = TER.Mountain;
      }
    }
  }
  le(h.x, h.y, 4, 1.6);
  const ee = (g, x, C) => {
      for (let q = x - C; q <= x + C; q++)
        for (let Q = g - C; Q <= g + C; Q++) {
          if (Q < 0 || q < 0 || Q >= MAP_W || q >= MAP_H) continue;
          const J = b[idx(Q, q)];
          if (J === TER.Water || J === TER.River) return !0;
        }
      return !1;
    },
    F = [h],
    W = (g, x, C) =>
      F.every((q) => Math.hypot(q.x - g, q.y - x) >= C) &&
      Math.hypot(g - y.x, x - y.y) >= 14 &&
      Math.hypot(g - (MAP_W - 1 - g), x - (MAP_H - 1 - x)) >= 16,
    _ = [];
  for (let g = 3; g < MAP_H / 2 - 5; g++)
    for (let x = 3; x < MAP_W - 4; x++) {
      const C = b[idx(x, g)];
      if (C !== TER.Plains && C !== TER.Forest) continue;
      const q = (ee(x, g, 3) ? 2 : 0) + (1 - o[idx(x, g)]) * 2 + i() * 2.5;
      _.push({
        x,
        y: g,
        s: q,
      });
    }
  _.sort((g, x) => x.s - g.s);
  const K = [];
  for (const g of [12, 10, 8]) {
    for (const x of _) {
      if (K.length >= (biome.cities ?? 6)) break;
      W(x.x, x.y, g) && (K.push(x), F.push(x));
    }
    if (K.length >= 4) break;
  }
  const P = [];
  for (let g = 3; g < MAP_H / 2 - 4; g++)
    for (let x = 3; x < MAP_W - 4; x++) {
      const C = b[idx(x, g)];
      if (isBlocked(C) || C === TER.Swamp) continue;
      let q = !1;
      for (let Q = g - 2; Q <= g + 2 && !q; Q++)
        for (let J = x - 2; J <= x + 2; J++) {
          const T = b[idx(J, Q)];
          if (T === TER.Mountain || T === TER.Peak) {
            q = !0;
            break;
          }
        }
      q &&
        P.push({
          x,
          y: g,
          s: i(),
        });
    }
  P.sort((g, x) => x.s - g.s);
  const ie = [];
  for (const g of [10, 8]) {
    for (const x of P) {
      if (ie.length >= 4) break;
      W(x.x, x.y, g) && (ie.push(x), F.push(x));
    }
    if (ie.length >= 2) break;
  }
  for (const g of K) le(g.x, g.y, 3, 1.5);
  for (const g of ie) {
    b[idx(g.x, g.y)] = TER.Plains;
    for (const x of [
      idx(g.x - 1, g.y),
      idx(g.x + 1, g.y),
      idx(g.x, g.y - 1),
      idx(g.x, g.y + 1),
    ])
      (isBlocked(b[x]) || b[x] === TER.Swamp) && (b[x] = TER.Plains);
  }
  const Ge = (g) => {
      const x = b[g];
      return x === TER.Peak
        ? 25
        : x === TER.Water
          ? 14
          : x === TER.River
            ? 8
            : stepCostOf(x);
    },
    il = buildField(Ge, idx(h.x, h.y)),
    bt = [
      ...K,
      ...ie,
      {
        x: MAP_W / 2 - 1,
        y: MAP_H / 2 - 1,
      },
      {
        x: MAP_W / 2,
        y: MAP_H / 2 - 1,
      },
    ],
    Xe = (g) => {
      const x = b[g];
      x === TER.Peak
        ? (b[g] = TER.Mountain)
        : (x === TER.Water || x === TER.River) && (b[g] = TER.Bridge);
    };
  for (const g of bt) {
    const x = tracePath(il, idx(g.x, g.y), 900);
    for (let C = 0; C < x.length; C++)
      if ((Xe(x[C]), C > 0)) {
        const q = x[C - 1],
          Q = x[C],
          J = q % MAP_W,
          T = (q / MAP_W) | 0,
          U = Q % MAP_W,
          Z = (Q / MAP_W) | 0;
        J !== U && T !== Z && (Xe(idx(U, T)), Xe(idx(J, Z)));
      }
  }
  const Et = new Uint8Array(NT),
    Rl = new Uint8Array(NT),
    xt = (g) => stepCostOf(b[g]),
    ke = [h, ...K, ...ie],
    O = (g, x, rail) => {
      const C = buildField(xt, idx(x.x, x.y));
      for (const q of tracePath(C, idx(g.x, g.y), 900)) ((Et[q] = 1), rail && (Rl[q] = 1));
    };
  (ke.forEach((g, x) => {
    let C = null,
      q = 1 / 0;
    (ke.forEach((Q, J) => {
      if (J === x) return;
      const T = Math.hypot(Q.x - g.x, Q.y - g.y);
      T < q && ((q = T), (C = Q));
    }),
      C && O(g, C, x === 0 || C === h));
  }),
    O(h, {
      x: MAP_W / 2 - 1,
      y: MAP_H / 2 - 1,
    }, true),
    mirror(b),
    mirror(Rl),
    mirror(Et),
    mirror(o));
  const G = [
    y,
    ...K,
    ...ie,
    ...K.map((g) => ({
      x: MAP_W - 1 - g.x,
      y: MAP_H - 1 - g.y,
    })),
    ...ie.map((g) => ({
      x: MAP_W - 1 - g.x,
      y: MAP_H - 1 - g.y,
    })),
  ];
  for (let g = 0; g < 4; g++) {
    const x = buildField(Ge, idx(h.x, h.y)),
      C = buildField(xt, idx(h.x, h.y)),
      q = G.filter((J) => C.cost[idx(J.x, J.y)] === 1 / 0);
    if (!q.length) break;
    const Q = (J) => Xe(J < HALF ? J : NT - 1 - J);
    for (const J of q) {
      const T = tracePath(x, idx(J.x, J.y), 1200);
      for (let U = 0; U < T.length; U++)
        if ((Q(T[U]), U > 0)) {
          const Z = T[U - 1],
            He = T[U],
            Qe = Z % MAP_W,
            pe = (Z / MAP_W) | 0,
            st = He % MAP_W,
            Je = (He / MAP_W) | 0;
          Qe !== st && pe !== Je && (Q(idx(st, pe)), Q(idx(Qe, Je)));
        }
    }
    mirror(b);
  }
  const ne = [];
  let ye = 0;
  const be = (g, x, C, q, Q, R) => {
    const J = q
      ? "Capital"
      : g === "city"
        ? CITY_NAMES[ye++ % CITY_NAMES.length] + (R ? " Works" : "")
        : Q
          ? `Oil Field ${ye++}`
          : `Mine ${ye++}`;
    (ne.push({
      type: g,
      x,
      y: C,
      capital: q,
      owner: q ? 0 : -1,
      oil: Q,
      spec: R || null,
      name: J,
    }),
      ne.push({
        type: g,
        x: MAP_W - 1 - x,
        y: MAP_H - 1 - C,
        capital: q,
        owner: q ? 1 : -1,
        oil: Q,
        spec: R || null,
        name: q ? "Enemy Capital" : J + " II",
      }));
  };
  be("city", h.x, h.y, !0, !1);
  K.forEach((g, x) => be("city", g.x, g.y, !1, !1, x === 1 ? "industrial" : null));
  return (
    ie.forEach((g, x) => be("mine", g.x, g.y, !1, x % 2 === 1)),
    {
      seed: z,
      terrain: b,
      height: o,
      road: Et,
      rail: Rl,
      biome: opts.biome || "temperate",
      nodes: ne,
      spawn: [h, y],
    }
  );
}
export { genMap, stepCostOf };
