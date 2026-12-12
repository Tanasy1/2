// @ts-nocheck
import { UNITS, MAP_W, MAP_H, TILE, WORLD_W, WORLD_H } from "./data";
const AI_COMBAT = ["inf", "mech", "armor", "at", "art", "ranger", "ltank", "mlrs", "aa", "bomber"],
  unitValue = (z) =>
    (UNITS[z.type].ic + UNITS[z.type].rm * 1.5) *
    Math.max(0.15, z.hp / z.maxHp);
class AIController {
  constructor(i, u, c) {
    ((this.w = i), (this.p = u), (this.tier = c));
  }
  w;
  p;
  tier;
  acc = 0;
  roles = new Map();
  expand = new Map();
  lastDepot = -99;
  hold = !1;
  lastCommit = 0;
  tick(i) {
    this.acc += i;
    const u = [2.2, 1.4, 0.8, 0.45][this.tier];
    this.acc < u || ((this.acc = 0), this.think());
  }
  think() {
    const { w: i, p: u, tier: c } = this,
      o = 1 - u,
      r = i.units.filter((L) => L.owner === u && L.hp > 0),
      h = i.units.filter((L) => L.owner === o && L.hp > 0 && L.seen[u]),
      y = i.nodes.filter(
        (L) => L.owner === u && L.type === "city" && L.building <= 0,
      );
    if (!y.length) return;
    const v = i.nodes[o],
      p = i.nodes[u],
      A = y
        .slice()
        .sort(
          (L, I) =>
            Math.hypot(L.x - v.x, L.y - v.y) - Math.hypot(I.x - v.x, I.y - v.y),
        )[0];
    (this.produce(r, h, y, v),
      c >= 1 && this.upgrades(y, r, A, v),
      c >= 1 && this.extras(r, c),
      c >= 1 && this.cycle(r));
    for (const [L, I] of this.roles) {
      const le = i.byId.get(L);
      !le || le.hp <= 0
        ? this.roles.delete(L)
        : le.mode === "idle" &&
          i.time - I.t > 6 &&
          I.role !== "scout" &&
          this.roles.delete(L);
    }
    const M = r.filter((L) => AI_COMBAT.includes(L.type)),
      b = M.filter(
        (L) => L.mode === "idle" && !L.cycling && !this.roles.has(L.id),
      );
    if (c === 0) {
      this.simplePush(b, A);
      return;
    }
    this.expansion(r, p);
    const k = this.defend(M, h);
    if (c === 1) {
      k || this.commanderAttack(b);
      return;
    }
    if ((this.scouts(r), this.staging(b, A), this.followHQ(r, b), c >= 2))
      for (const L of r)
        L.type === "mech" &&
          L.mode === "amove" &&
          L.dashCd <= 0 &&
          L.front &&
          this.w.ability(L, "dash");
    if (k && c === 2) return;
    const V = b.filter((L) => Math.hypot(L.x - A.x, L.y - A.y) < 260);
    (c === 2 ? this.generalAttack(V, h, A) : this.grandmasterAttack(V, h, A),
      c === 3 && this.feints(r, A));
  }
    lastDef = -99;
  lastRes = -99;
  extras(units, tier) {
    const w = this.w,
      p = this.p;
    if (w.time - this.lastRes > 12) {
      this.lastRes = w.time;
      w.aiResearch(p);
    }
    if (tier >= 2 && w.time - this.lastDef > 30) {
      this.lastDef = w.time;
      w.aiDefenses(p);
    }
    for (const u of units) {
      if (u.hp <= 0) continue;
      if ((u.type === "armor" || u.type === "ltank") && tier >= 2 && u.mode === "amove" && u.front && u.btCd <= 0) w.ability(u, "breakthrough");
      if (u.type === "scout" && u.scanCd <= 0 && u.mode !== "idle") w.ability(u, "scan");
      if (u.type === "hq" && tier >= 2 && u.cmdCd <= 0 && u.front) w.ability(u, "assault");
      if (u.type === "ranger" && tier >= 2 && u.front && u.digCd <= 0 && u.mode === "idle") w.ability(u, "formation");
    }
  }
  weights(i) {
    const u = this.tier;
    if (u === 0)
      return {
        inf: 0.7,
 mech: 0.15,
 armor: 0.1,
 ranger: 0.05,
 };
    if (u === 1)
      return {
        inf: 0.4,
        mech: 0.17,
        armor: 0.15,
        at: 0.1,
        art: 0.08,
        recon: 0.04,
        ranger: 0.08,
        ltank: 0.07,
        aa: this.airThreat(i) ? 0.12 : 0.02,
      };
    if (u === 2)
      return {
        inf: 0.3,
        mech: 0.15,
        armor: 0.17,
        at: 0.13,
        art: 0.1,
        recon: 0.05,
        hq: 0.06,
        ranger: 0.08,
        ltank: 0.1,
        mlrs: 0.05,
        scout: 0.03,
        bomber: 0.04,
        aa: this.airThreat(i) ? 0.14 : 0.02,
      };
    const c = Math.max(
        1,
        i.filter((A) => AI_COMBAT.includes(A.type) || A.type === "recon")
          .length,
      ),
      o = (A) => i.filter((M) => M.type === A).length / c,
      r = o("inf"),
      h = o("mech"),
      y = o("armor"),
      v = o("at"),
      p = o("art");
    return {
      inf: 0.2 + 0.9 * v + 0.9 * p,
      at: 0.1 + 1.8 * (y + 0.7 * h),
      armor: 0.12 + 1 * r + 0.4 * p,
      mech: 0.12 + 0.4 * p + 0.2 * r,
      art: 0.08 + 0.5 * r + 0.4 * y,
      recon: 0.05,
      hq: 0.06,
      ranger: 0.1 + 0.4 * (y + h),
      ltank: 0.1 + 0.5 * r,
      mlrs: 0.05 + 0.4 * r,
      scout: 0.03,
      bomber: 0.05 + 0.5 * (p + y),
      aa: this.airThreat(i) ? 0.25 : 0.02,
    };
  }
  airThreat(enemies) {
    return enemies.some((e) => UNITS[e.type].air);
  }
  produce(i, u, c, o) {
    const { w: r, p: h, tier: y } = this,
      v = y === 0 ? 45 : 140;
    if (i.length >= v) return;
    const p = c
        .slice()
        .sort(
          (k, V) =>
            Math.hypot(k.x - o.x, k.y - o.y) - Math.hypot(V.x - o.x, V.y - o.y),
        ),
      A = this.weights(u),
      M = {
        recon: [0, 1, 2, 3][y],
        art: [0, 5, 8, 10][y],
        mlrs: [0, 0, 3, 6][y],
        bomber: [0, 0, 2, 4][y],
        scout: [0, 0, 1, 2][y],
        aa: [0, 1, 3, 5][y],
        ranger: [0, 4, 8, 12][y],
        ltank: [0, 4, 8, 12][y],
        hq: y >= 2 ? 1 : 0,
        eng: 0,
      },
      b = (k) =>
        r.nodes.reduce(
          (V, L) =>
            V +
            (L.owner === h ? L.queue.filter((I) => I.type === k).length : 0),
          0,
        );
    for (let k = 0; k < 4; k++) {
      const V = Object.entries(A).filter(([F]) => {
        const W = M[F];
        return (W !== void 0 && r.count(h, F) + b(F) >= W) ||
          (F === "hq" && i.length < 12)
          ? !1
          : r.canAfford(h, UNITS[F].ic, UNITS[F].rm, UNITS[F].fu);
      });
      if (!V.length) break;
      const L = V.reduce((F, [, W]) => F + W, 0);
      let I = Math.random() * L,
        le = V[0][0];
      for (const [F, W] of V)
        if (((I -= W), I <= 0)) {
          le = F;
          break;
        }
      const ee = p
        .filter((F) => F.queue.length < 2)
        .sort((F, W) => F.queue.length - W.queue.length)[0];
      if (!ee || !r.enqueue(h, ee.id, le)) break;
    }
  }
  upgrades(i, u, c, o) {
    const { w: r, p: h, tier: y } = this,
      v = r.res[h].ic,
      p = r.nodes[h];
    if (v > 330 + 100 * r.nodes[h].level) {
      const M = i
        .filter((b) => b.level < 3)
        .sort(
          (b, k) =>
            (k.capital ? 1 : 0) - (b.capital ? 1 : 0) || b.level - k.level,
        )[0];
      if (M && r.upgrade(h, M.id, "fort")) return;
    }
    (u.length > 14 && !p.hub && v > 220 && r.upgrade(h, p.id, "hub"),
      y >= 2 && v > 260 && !p.workshop && r.upgrade(h, p.id, "shop"),
      y >= 2 && v > 300 && !c.workshop && r.upgrade(h, c.id, "shop"));
    const A = r.res[h];
    if (
      y >= 2 &&
      r.time - this.lastDepot > 35 &&
      v > 240 &&
      (A.spGen < A.spUse * 1.1 || u.length > 18)
    ) {
      const M = o.x - c.x,
        b = o.y - c.y,
        k = Math.hypot(M, b) || 1;
      for (const V of [110, 90, 130, 70]) {
        const L = c.x + (M / k) * V,
          I = c.y + (b / k) * V;
        if (r.buildDepot(h, L, I)) {
          this.lastDepot = r.time;
          break;
        }
      }
    }
  }
  cycle(i) {
    const u = [0, 0.15, 0.35, 0.3][this.tier],
      c = i.filter(
        (o) =>
          !o.cycling &&
          o.type !== "hq" &&
          o.hp / o.maxHp < u &&
          (this.tier < 2 || o.front || o.hp / o.maxHp < 0.2),
      );
    c.length && this.w.orderCycle(c);
  }
  simplePush(i, u) {
    const c = 5 + Math.min(5, Math.floor(this.w.time / 150));
    if (i.length < c) return;
    const o = this.nearestEnemyNode(u.x, u.y, !0);
    o && this.w.orderMove(i, o.x, o.y, "amove");
  }
  nearestEnemyNode(i, u, c) {
    const o = 1 - this.p;
    let r = null,
      h = 1 / 0;
    for (const y of this.w.nodes) {
      if (y.owner !== o) continue;
      let v = Math.hypot(y.x - i, y.y - u);
      (c && y.type !== "city" && (v += 400), v < h && ((h = v), (r = y)));
    }
    return r;
  }
  expansion(i, u) {
    const { w: c } = this;
    for (const [p, A] of this.expand) {
      const M = c.nodes[p],
        b = A.filter((k) => (c.byId.get(k)?.hp ?? 0) > 0);
      M.owner === this.p || !b.length
        ? this.expand.delete(p)
        : this.expand.set(p, b);
    }
    const o = this.tier === 1 ? 2 : 3;
    if (this.expand.size >= o) return;
    const r = c.nodes
        .filter((p) => p.owner === -1 && !this.expand.has(p.id))
        .sort(
          (p, A) =>
            Math.hypot(p.x - u.x, p.y - u.y) - Math.hypot(A.x - u.x, A.y - u.y),
        ),
      h = i.filter(
        (p) =>
          (p.type === "inf" || p.type === "mech") &&
          p.mode === "idle" &&
          !p.cycling &&
          !this.roles.has(p.id),
      );
    if (!r.length || h.length < 4) return;
    const y = r[0],
      v = h
        .slice()
        .sort(
          (p, A) =>
            Math.hypot(p.x - y.x, p.y - y.y) - Math.hypot(A.x - y.x, A.y - y.y),
        )
        .slice(0, 2);
    (c.orderMove(v, y.x, y.y, "move"),
      this.expand.set(
        y.id,
        v.map((p) => p.id),
      ));
    for (const p of v)
      this.roles.set(p.id, {
        role: "raid",
        t: c.time + 30,
      });
  }
  defend(i, u) {
    const { w: c, p: o } = this;
    let r = null;
    for (const M of c.nodes) {
      if (M.owner !== o) continue;
      const b = u.filter(
        (k) =>
          Math.hypot(k.x - M.x, k.y - M.y) < (M.type === "city" ? 190 : 140),
      );
      b.length &&
        (!r || b.length > r.e.length) &&
        (r = {
          n: M,
          e: b,
        });
    }
    if (!r) return !1;
    const { n: h, e: y } = r,
      v = y.reduce((M, b) => M + b.x, 0) / y.length,
      p = y.reduce((M, b) => M + b.y, 0) / y.length,
      A = i.filter(
        (M) =>
          !M.cycling &&
          (M.mode === "idle" || (this.tier >= 2 && M.mode === "amove")) &&
          !this.roles.has(M.id) &&
          Math.hypot(M.x - h.x, M.y - h.y) < (this.tier === 1 ? 600 : 900),
      );
    if (A.length) {
      const M = A.filter(
        (b) => b.mode === "idle" || Math.hypot(b.destX - v, b.destY - p) > 90,
      );
      M.length && c.orderMove(M, v, p, "amove");
    }
    return !0;
  }
  commanderAttack(i) {
    const u = 8 + Math.floor(this.w.time / 240);
    if (i.length < u) return;
    const c = i.reduce((h, y) => h + y.x, 0) / i.length,
      o = i.reduce((h, y) => h + y.y, 0) / i.length,
      r = this.nearestEnemyNode(c, o, !0);
    r && this.w.orderMove(i, r.x, r.y, "amove");
  }
  scouts(i) {
    const { w: u, p: c } = this;
    for (const o of i) {
      if (o.type !== "recon" || o.cycling || o.mode !== "idle") continue;
      const r = u.explored[c];
      let h = 0,
        y = 0,
        v = !1;
      for (let p = 0; p < 40; p++) {
        const A = Math.floor(Math.random() * MAP_W),
          M = Math.floor(Math.random() * MAP_H);
        if (
          r[M * MAP_W + A] === 0 &&
          u.passable((A + 0.5) * TILE, (M + 0.5) * TILE)
        ) {
          ((h = A), (y = M), (v = !0));
          break;
        }
      }
      if (!v) {
        const p = u.nodes[1 - c];
        ((h = Math.floor(p.tx + (Math.random() - 0.5) * 30)),
          (y = Math.floor(p.ty + (Math.random() - 0.5) * 30)),
          (h = Math.max(1, Math.min(MAP_W - 2, h))),
          (y = Math.max(1, Math.min(MAP_H - 2, y))));
      }
      (u.orderMove([o], (h + 0.5) * TILE, (y + 0.5) * TILE, "move"),
        this.roles.set(o.id, {
          role: "scout",
          t: u.time,
        }));
    }
  }
  staging(i, u) {
    const c = i.filter(
      (o) => Math.hypot(o.x - u.x, o.y - u.y) > 150 && o.type !== "hq",
    );
    if (c.length) {
      const o = Math.random() * Math.PI * 2;
      this.w.orderMove(
        c,
        u.x + Math.cos(o) * 55,
        u.y + Math.sin(o) * 55,
        "amove",
      );
    }
  }
  followHQ(i, u) {
    const c = i.find((v) => v.type === "hq");
    if (!c || c.cycling) return;
    const o = i.filter(
        (v) =>
          AI_COMBAT.includes(v.type) &&
          v.mode === "amove" &&
          !this.roles.has(v.id),
      ),
      r = o.length ? o : u;
    if (!r.length) return;
    const h = r.reduce((v, p) => v + p.x, 0) / r.length,
      y = r.reduce((v, p) => v + p.y, 0) / r.length;
    Math.hypot(c.x - h, c.y - y) > 55 &&
      (c.mode === "idle" || Math.hypot(c.destX - h, c.destY - y) > 80) &&
      this.w.orderMove([c], h, y, "move");
  }
  strengthNear(i, u, c, o) {
    let r = 0;
    for (const h of o) Math.hypot(h.x - i, h.y - u) < c && (r += unitValue(h));
    return r;
  }
  pickTarget(i, u, c = []) {
    const o = 1 - this.p;
    let r = null,
      h = -1 / 0;
    for (const y of this.w.nodes) {
      if (y.owner !== o || c.includes(y.id)) continue;
      const p =
          this.w.explored[this.p][y.ti] > 0
            ? this.strengthNear(y.x, y.y, 220, i) *
              (1 + [0, 0.2, 0.4, 0.6][y.level] * 1.2)
            : 600,
        A = y.capital
          ? 3
          : y.type === "city"
            ? 2
            : y.type === "depot"
              ? 1.7
              : 1.2,
        M = Math.hypot(y.x - u.x, y.y - u.y),
        b = (A * 1e3) / (300 + p) / (1 + M / 700);
      b > h && ((h = b), (r = y));
    }
    return r;
  }
  perp(i, u, c, o) {
    const r = u.x - i.x,
      h = u.y - i.y,
      y = Math.hypot(r, h) || 1;
    return {
      x: (-h / y) * o * c,
      y: (r / y) * o * c,
    };
  }
  clampPoint(i, u) {
    return this.w.nearestPassableTile(
      Math.max(20, Math.min(WORLD_W - 20, i)),
      Math.max(20, Math.min(WORLD_H - 20, u)),
    );
  }
  generalAttack(i, u, c) {
    const { w: o } = this,
      r = 9 + Math.floor(o.time / 240);
    if (i.length < r) return;
    const h = this.pickTarget(u, c);
    if (!h) return;
    const y = i.filter((M) => M.type !== "hq"),
      v = y.filter((M, b) => b % 3 === 2 && y.length >= 10),
      p = y.filter((M) => !v.includes(M)),
      A = this.pickTarget(u, o.nodes[1 - this.p], [h.id]) ?? h;
    if ((o.orderMove(p, h.x, h.y, "amove"), v.length)) {
      const M = Math.random() < 0.5 ? -1 : 1,
        b = {
          x: (c.x + h.x) / 2,
          y: (c.y + h.y) / 2,
        },
        k = this.perp(c, h, M, 280),
        V = this.clampPoint(b.x + k.x, b.y + k.y);
      o.orderMove(v, V.x, V.y, "move", {
        x: A.x,
        y: A.y,
        mode: "amove",
      });
      for (const L of v)
        this.roles.set(L.id, {
          role: "flank",
          t: o.time + 25,
        });
    }
  }
  grandmasterAttack(i, u, c) {
    const { w: o } = this,
      r = i.filter((W) => W.type !== "hq");
    if (r.length < 7) return;
    const h = this.pickTarget(u, c);
    if (!h) return;
    const v = u
      .filter((W) => Math.hypot(W.x - h.x, W.y - h.y) < 300)
      .some((W) => W.type === "armor" || W.type === "mech");
    let p = 0;
    for (const W of r) p += unitValue(W) * (W.type === "at" && v ? 1.8 : 1);
    const A =
        this.strengthNear(h.x, h.y, 300, u) * (1 + [0, 0.2, 0.4, 0.6][h.level]),
      M = p / (A + 150);
    if (
      ((this.hold = M < 1.05 && r.length < 45),
      this.hold || o.time - this.lastCommit < 8)
    )
      return;
    this.lastCommit = o.time;
    const b = r.filter((W) => W.type === "mech").slice(0, 3),
      k = r.filter((W) => !b.includes(W)),
      V = k
        .filter((W, _) => _ % 6 === 1 && W.type !== "art")
        .slice(0, Math.floor(k.length * 0.15)),
      L = k.filter((W, _) => _ % 4 === 3 && !V.includes(W) && W.type !== "art"),
      I = k.filter((W) => !V.includes(W) && !L.includes(W)),
      le = u.filter((W) => Math.hypot(W.x - h.x, W.y - h.y) < 320);
    let ee = h.x,
      F = h.y;
    if (
      (le.length &&
        ((ee = le.reduce((W, _) => W + _.x + _.vx * 8, 0) / le.length),
        (F = le.reduce((W, _) => W + _.y + _.vy * 8, 0) / le.length)),
      o.orderMove(I, h.x, h.y, "amove"),
      L.length)
    ) {
      const W = Math.random() < 0.5 ? -1 : 1,
        _ = this.perp(
          c,
          {
            x: ee,
            y: F,
          },
          W,
          300,
        ),
        K = this.clampPoint(
          ee + _.x * 1.1 - (ee - c.x) * 0.25,
          F + _.y * 1.1 - (F - c.y) * 0.25,
        ),
        P = this.pickTarget(u, o.nodes[1 - this.p], [h.id]) ?? h;
      o.orderMove(L, K.x, K.y, "move", {
        x: P.x,
        y: P.y,
        mode: "amove",
      });
      for (const ie of L)
        this.roles.set(ie.id, {
          role: "flank",
          t: o.time + 30,
        });
    }
    if (V.length) {
      const W = this.pickTarget(u, c, [h.id]) ?? h,
        _ = W.x - c.x,
        K = W.y - c.y,
        P = Math.hypot(_, K) || 1,
        ie = this.clampPoint(W.x - (_ / P) * 330, W.y - (K / P) * 330);
      o.orderMove(V, ie.x, ie.y, "move");
      for (const Ge of V)
        this.roles.set(Ge.id, {
          role: "feint",
          t: o.time + 30,
        });
    }
    if (b.length) {
      const _ =
          o.nodes
            .filter(
              (ie) =>
                ie.owner === 1 - this.p &&
                (ie.type !== "city" || ie.capital === !1) &&
                ie.id !== h.id,
            )
            .sort(
              (ie, Ge) =>
                this.strengthNear(ie.x, ie.y, 200, u) -
                this.strengthNear(Ge.x, Ge.y, 200, u),
            )[0] ?? h,
        K = this.perp(c, _, Math.random() < 0.5 ? -1 : 1, 220),
        P = this.clampPoint((c.x + _.x) / 2 + K.x, (c.y + _.y) / 2 + K.y);
      o.orderMove(b, P.x, P.y, "move", {
        x: _.x,
        y: _.y,
        mode: "amove",
      });
      for (const ie of b)
        this.roles.set(ie.id, {
          role: "raid",
          t: o.time + 40,
        });
    }
  }
  feints(i, u) {
    const { w: c } = this;
    for (const o of i) {
      const r = this.roles.get(o.id);
      !r ||
        r.role !== "feint" ||
        (o.front &&
          o.mode === "idle" &&
          (c.orderMove([o], u.x, u.y, "move"), (r.t = c.time)));
    }
  }
}
export { AIController };
