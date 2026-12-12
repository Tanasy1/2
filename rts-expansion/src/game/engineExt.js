// @ts-nocheck
// ---------------------------------------------------------------------------
// Engine expansion. Layered on top of the original World class so every
// original system (supply flood-fill, influence, flow fields, AI API) keeps
// working; new systems plug in through prototype hooks.
// ---------------------------------------------------------------------------
import { World } from "./engine";
import {
  MAP_W,
  MAP_H,
  WORLD_W,
  WORLD_H,
  TER,
  TILE,
  UNITS,
  COUNTER,
  NODE_DEF,
  TECHS,
  BIOMES,
  DEPOT_TRAIN,
  isArt,
  isStatic,
  STRUCT_TYPES,
} from "./data";

const P = World.prototype;
const IC_LEVEL = [0, 1, 1.5, 2];
const RANGE_LEVEL = [0, 1, 1.25, 1.5];
const GARR = [0, 0.2, 0.4, 0.6];
const DAY_LEN = 240;
const VEHICLES = new Set(["mech", "armor", "ltank", "at", "art", "mlrs", "scout", "aa", "hq"]);
const HEAVY = new Set(["armor", "mlrs", "art", "ltank"]);
const fxPush = (w, o) => w.fx.length < 300 && w.fx.push(o);
const ring = (w, x, y, owner, t = 0.6) =>
  fxPush(w, { k: "ring", x, y, x2: 0, y2: 0, t, max: t, c: owner });

// ----------------------------------------------------------------- resources
P.canAfford = function (i, ic, rm, fu = 0) {
  if (this.mode === "avalanche" && i === 1) return true;
  const r = this.res[i];
  return r.ic >= ic && r.rm >= rm && r.fu >= fu;
};
P.pay = function (i, ic, rm, fu = 0) {
  if (this.mode === "avalanche" && i === 1) return;
  const r = this.res[i];
  r.ic -= ic;
  r.rm -= rm;
  r.fu -= fu;
};

P.enqueue = function (i, nodeId, type) {
  const node = this.nodes[nodeId];
  if (!node || node.owner !== i || node.building > 0 || node.queue.length >= 6) return false;
  if (node.type !== "city" && node.type !== "depot") return false;
  if (node.type === "depot" && !DEPOT_TRAIN.includes(type)) return false;
  const d = UNITS[type];
  if (!d || d.static) return false;
  if (!this.canAfford(i, d.ic, d.rm, d.fu)) {
    if (i === 0 && d.fu && this.res[i].fu < d.fu && this.res[i].ic >= d.ic && this.res[i].rm >= d.rm)
      this.log(`Not enough fuel for ${d.name} (${d.fu} FU) — hold an oil field.`, "#fca5a5");
    return false;
  }
  if (type === "hq") {
    const queued = this.nodes.reduce(
      (a, n) => a + (n.owner === i ? n.queue.filter((q) => q.type === "hq").length : 0),
      0,
    );
    if (this.count(i, "hq") + queued >= 1) {
      i === 0 && this.log("Only one Field HQ may be active.", "#fca5a5");
      return false;
    }
  }
  this.pay(i, d.ic, d.rm, d.fu);
  node.queue.push({ type, t: 0 });
  return true;
};
P.cancelQueue = function (i, nodeId, idx) {
  const n = this.nodes[nodeId];
  if (!n || n.owner !== i || !n.queue[idx]) return;
  const d = UNITS[n.queue[idx].type];
  const r = this.res[i];
  r.ic += d.ic;
  r.rm += d.rm;
  r.fu += d.fu;
  n.queue.splice(idx, 1);
};

P.supplyRange = function (n) {
  const base = n.type === "depot" ? NODE_DEF.depot.range : (n.capital ? NODE_DEF.capital.range : NODE_DEF.city.range) * RANGE_LEVEL[n.level];
  return base * (n.owner >= 0 && this.tech[n.owner].has("logistics") ? 1.15 : 1);
};

P.economy = function (dt) {
  const mult = this.opts.mult || [{}, {}];
  for (const u of [0, 1]) {
    const res = this.res[u];
    const t = this.tech[u];
    let ic = 0,
      rm = 0,
      fu = 0,
      sp = 0;
    for (const n of this.nodes) {
      if (n.owner !== u || n.building > 0) continue;
      if (n.type === "city") {
        const M = n.capital ? NODE_DEF.capital : NODE_DEF.city;
        ic += M.ic * IC_LEVEL[n.level];
        if (n.spec === "industrial") ic += NODE_DEF.industrial.ic * (1 + 0.25 * (n.level - 1));
        sp += M.sp * (n.level >= 2 ? 1.2 : 1);
        if (n.capital) fu += 0.4;
      } else if (n.type === "mine") {
        if (n.oil) {
          fu += NODE_DEF.oil.fu;
          rm += 0.5;
        } else rm += NODE_DEF.mine.rm;
      } else sp += NODE_DEF.depot.sp;
    }
    const diff = u === 1 && this.mode === "skirmish" ? (this.opts.aiIncome ?? TIERS_INCOME[this.tier]) : 1;
    let use = 0,
      icUp = 0,
      fuUse = 0;
    const fuK = t.has("motor") ? 0.75 : 1;
    for (const unit of this.units) {
      if (unit.owner !== u) continue;
      const d = UNITS[unit.type];
      if (d.upIC) icUp += d.upIC;
      if (d.static) continue;
      let m = 1;
      for (const b of this.nodes) {
        if (b.hub && b.owner === u && b.building <= 0 && Math.abs(b.x - unit.x) < 120 && Math.hypot(b.x - unit.x, b.y - unit.y) < 120) {
          m = 0.65;
          break;
        }
      }
      use += d.sp * m * (t.has("logistics") ? 0.8 : 1);
      if (d.fuUse) {
        const moving = d.air || Math.hypot(unit.vx, unit.vy) > 1;
        fuUse += d.fuUse * (moving ? 1 : 0.25) * fuK;
      }
    }
    if (this.mode === "avalanche" && u === 1) {
      res.icRate = res.rmRate = res.spGen = res.spUse = res.fuRate = res.fuUse = res.icUp = 0;
      res.shortage = false;
      res.fuShort = false;
      continue;
    }
    const mu = mult[u] || {};
    const icM = diff * (t.has("industry") ? 1.2 : 1) * (mu.ic ?? 1);
    res.icUp = icUp;
    res.icRate = ic * icM - icUp;
    res.rmRate = rm * diff * (mu.rm ?? 1);
    res.fuRate = fu * diff * (mu.fu ?? 1);
    res.fuUse = fuUse;
    res.spGen = sp;
    res.spUse = use;
    res.ic = Math.max(0, res.ic + res.icRate * dt);
    res.rm += res.rmRate * dt;
    res.fu = Math.max(0, Math.min(300, res.fu + (res.fuRate - fuUse) * dt));
    res.fuShort = res.fu <= 0.01 && fuUse > res.fuRate;
    const cap = 250 + 60 * this.nodes.filter((n) => n.owner === u && n.type === "city").length;
    res.sp = Math.max(0, Math.min(cap, res.sp + (sp - use) * dt));
    res.shortage = res.sp <= 0.01 && use > sp;
  }
};
const TIERS_INCOME = [0.8, 1, 1, 1.15];

P.production = function (dt) {
  const bf = this.tech[0] ? 1 : 1;
  for (const n of this.nodes) {
    if (n.building > 0) {
      n.building -= dt;
      if (n.building <= 0) {
        n.building = 0;
        n.owner === 0 && this.log("Supply Depot operational.", "#86efac");
      }
      continue;
    }
    if (n.owner < 0 || !n.queue.length) continue;
    const q = n.queue[0];
    const d = UNITS[q.type];
    const speed = (this.tech[n.owner].has("industry") ? 1 / 0.88 : 1) * (n.type === "depot" ? 1 / 1.3 : 1) * bf;
    q.t += dt * speed;
    if (q.t >= d.build) {
      if (this.count(n.owner) >= 320) {
        q.t = d.build;
        continue;
      }
      n.queue.shift();
      const u = this.spawn(n.owner, q.type, n.x, n.y);
      this.stats[n.owner].built++;
      n.rally && this.orderMove([u], n.rally.x, n.rally.y, "move");
    }
  }
};

// ------------------------------------------------------------------ doctrines
P.grantTech = function (owner, id, silent) {
  if (this.tech[owner].has(id)) return false;
  this.tech[owner].add(id);
  if (id === "plating")
    for (const u of this.units)
      if (u.owner === owner) {
        u.maxHp *= 1.12;
        u.hp *= 1.12;
      }
  if (id === "optics") this.rngMul[owner] = 1.1;
  if (!silent && owner === 0) this.log(`Doctrine adopted: ${TECHS[id].name}`, "#86efac");
  return true;
};
P.canResearch = function (owner, id) {
  const t = TECHS[id];
  return !!t && !this.tech[owner].has(id) && this.canAfford(owner, t.cost.ic, t.cost.rm, t.cost.fu);
};
P.research = function (owner, id) {
  if (!this.canResearch(owner, id)) return false;
  const t = TECHS[id];
  this.pay(owner, t.cost.ic, t.cost.rm, t.cost.fu);
  return this.grantTech(owner, id);
};

// ------------------------------------------------------------- field structures
P.structRule = function (owner, kind, x, y) {
  const d = UNITS[kind];
  if (!d) return "Unknown structure";
  if (!this.passable(x, y)) return "Cannot build on impassable ground.";
  if (!this.canAfford(owner, d.ic, d.rm, d.fu)) return `Needs ${d.ic} IC${d.rm ? " / " + d.rm + " RM" : ""}.`;
  const mine = this.units.filter((u) => u.owner === owner && isStatic(u.type));
  if (mine.length >= 40) return "Structure limit reached (40).";
  if (kind === "bunker" && mine.filter((u) => u.type === "bunker").length >= 10) return "Bunker limit reached (10).";
  if (kind !== "mine" && this.supply[owner][this.tileOf(x, y)] !== 1) return "Must be inside your supply network.";
  for (const n of this.nodes) if (Math.hypot(n.x - x, n.y - y) < 14) return "Too close to a strategic node.";
  return null;
};
P.placeStatic = function (owner, kind, x, y, o = {}) {
  const u = this.spawn(owner, kind, x, y);
  u.x = x;
  u.y = y;
  u.anchorX = x;
  u.anchorY = y;
  u.destX = x;
  u.destY = y;
  u.hx = owner === 0 ? 1 : -1;
  if (o.buildT) {
    u.buildT = o.buildT;
    u.hp = u.maxHp * 0.3;
  }
  return u;
};
P.updateStatic = function (i, dt) {
  const c = UNITS[i.type];
  i.dmgTimer -= dt;
  if (i.buildT > 0) {
    i.buildT -= dt;
    i.hp = Math.min(i.maxHp, i.hp + ((i.maxHp * 0.7) / Math.max(1, c.build)) * dt);
    return true;
  }
  if (c.kind === "mine") {
    let trig = null;
    this.near(i.x, i.y, 18, (h) => {
      if (trig || h.owner === i.owner || h.hp <= 0) return;
      const hd = UNITS[h.type];
      if (hd.static || hd.air) return;
      if (Math.hypot(h.x - i.x, h.y - i.y) < 12) trig = h;
    });
    if (trig) {
      i.charges--;
      i.revealed = this.time + 3;
      this.near(i.x, i.y, 34, (h) => {
        if (h.owner === i.owner || h.hp <= 0) return;
        const hd = UNITS[h.type];
        if (hd.static || hd.air) return;
        const dd = Math.hypot(h.x - i.x, h.y - i.y);
        if (dd > 26 + hd.r) return;
        this.hurt(i, h, (VEHICLES.has(h.type) ? 100 : 45) * (1 - 0.4 * Math.min(1, dd / 30)));
      });
      fxPush(this, { k: "boom", x: i.x, y: i.y, x2: i.x, y2: i.y, t: 0.5, max: 0.5, c: i.owner + 2 });
      if (i.charges <= 0) i.hp = 0;
    }
    return true;
  }
  if (c.kind === "passive") return true;
  return false; // turrets use the regular combat pipeline
};

P.buildAt = function (units, kind, x, y) {
  const owner = units[0]?.owner ?? 0;
  const engs = units.filter((u) => u.type === "eng" && u.hp > 0 && !u.work);
  if (!engs.length) return "Select combat engineers first.";
  const why = this.structRule(owner, kind, x, y);
  if (why) return why;
  let best = engs[0],
    bd = Infinity;
  for (const e of engs) {
    const dd = Math.hypot(e.x - x, e.y - y);
    if (dd < bd) {
      bd = dd;
      best = e;
    }
  }
  this.orderMove([best], x, y, "move");
  best.buildOrder = { kind, x, y };
  return null;
};
const origFinish = P.finishWork;
P.finishWork = function (i) {
  const w = i.work;
  if (w && w.kind === "struct") {
    i.work = null;
    this.placeStatic(i.owner, w.struct, w.tx, w.ty, { buildT: 0 });
    ring(this, w.tx, w.ty, i.owner);
    i.owner === 0 && this.log(`${UNITS[w.struct].name} completed.`, "#86efac");
    return;
  }
  return origFinish.call(this, i);
};

// AI helpers ---------------------------------------------------------------
P.aiResearch = function (owner) {
  for (const id of ["industry", "logistics", "plating", "optics", "motor"]) {
    const t = TECHS[id];
    if (!this.tech[owner].has(id) && this.res[owner].ic > t.cost.ic + 220 && this.research(owner, id)) return true;
  }
  return false;
};
P.aiDefenses = function (owner) {
  const enemy = this.nodes[1 - owner];
  for (const n of this.nodes) {
    if (n.owner !== owner || n.type !== "city" || n.building > 0) continue;
    const want = n.capital ? 2 : n.level >= 2 ? 1 : 0;
    let have = 0;
    for (const u of this.units) if (u.owner === owner && u.type === "bunker" && Math.hypot(u.x - n.x, u.y - n.y) < 70) have++;
    if (have >= want) continue;
    if (this.res[owner].ic < 260) return false;
    const dx = enemy.x - n.x,
      dy = enemy.y - n.y,
      dl = Math.hypot(dx, dy) || 1;
    const sx = -dy / dl,
      sy = dx / dl,
      side = have % 2 ? 1 : -1;
    const x = n.x + (dx / dl) * 40 + sx * side * 22,
      y = n.y + (dy / dl) * 40 + sy * side * 22;
    if (!this.passable(x, y) || this.structRule(owner, "bunker", x, y)) continue;
    const d = UNITS.bunker;
    this.pay(owner, d.ic, d.rm, 0);
    this.placeStatic(owner, "bunker", x, y, { buildT: 7 });
    return true;
  }
  return false;
};

// Starting fortifications (campaign garrisons). level 0..3
P.fortify = function (side, level) {
  if (!level) return;
  const n = this.nodes[side],
    e = this.nodes[1 - side];
  const dx = e.x - n.x,
    dy = e.y - n.y,
    dl = Math.hypot(dx, dy) || 1;
  const fx = dx / dl,
    fy = dy / dl,
    px = -fy,
    py = fx;
  const put = (kind, f, s) => {
    // try the ideal spot, then pull back / spread out until we find dry ground
    for (const sc of [1, 0.8, 0.62, 1.25, 0.48, 1.5])
      for (const k of [0, 1, -1, 2, -2]) {
        const x = n.x + fx * f * sc + px * (s * sc + k * 9),
          y = n.y + fy * f * sc + py * (s * sc + k * 9);
        if (!this.passable(x, y) || Math.hypot(x - n.x, y - n.y) < 20) continue;
        if (this.units.some((u) => isStatic(u.type) && Math.hypot(u.x - x, u.y - y) < 15)) continue;
        return this.placeStatic(side, kind, x, y);
      }
  };
  for (let k = 0; k < 2 + level; k++) put("trench", 46, (k - (1 + level) / 2) * 20);
  if (level >= 2) {
    put("bunker", 58, -26);
    put("bunker", 58, 26);
  }
  if (level >= 3) {
    put("bunker", 70, 0);
    for (let k = 0; k < 3; k++) put("barricade", 84, (k - 1) * 22);
    put("mine", 100, -18);
    put("mine", 100, 18);
  }
};

// ------------------------------------------------------------------ set-up
P.initForces = function (mode) {
  const o = this.opts;
  for (const side of [0, 1]) {
    const node = this.nodes[side];
    let list = [];
    if (o.forces && o.forces[side]) {
      for (const [t, n] of Object.entries(o.forces[side])) for (let k = 0; k < n; k++) list.push(t);
    } else {
      list = ["inf", "inf", "inf", "inf", "inf", "recon"];
      if (mode === "skirmish") list.push("mech");
      else if (side === 0) list.push("inf", "inf", "inf", "at", "at");
    }
    for (const t of list) this.spawn(side, t, node.x, node.y);
  }
  for (const side of [0, 1]) {
    if (o.res && o.res[side]) Object.assign(this.res[side], o.res[side]);
    for (const t of (o.tech && o.tech[side]) || []) this.grantTech(side, t, true);
    if (o.levels && o.levels[side]) this.nodes[side].level = o.levels[side];
  }
  if (o.fort) for (const side of [0, 1]) this.fortify(side, o.fort[side] | 0);
  if (BIOMES[this.biome]?.snow) {
    this.weather = 3;
    this.weatherT = 70;
  }
  if (o.timeLimit) {
    this.timeLimit = o.timeLimit;
    this.defender = o.defender ?? -1;
  }
};
P.summary = function () {
  const left = {};
  for (const u of this.units) if (u.owner === 0 && u.hp > 0 && !isStatic(u.type)) left[u.type] = (left[u.type] || 0) + 1;
  const r = this.res[0];
  return { winner: this.winner, survivors: left, res: { ic: r.ic, rm: r.rm, fu: r.fu }, stats: this.stats[0], time: this.time };
};

// ------------------------------------------------------------------ movement
P.pass = function (i, x, y) {
  return UNITS[i.type].air ? x >= 0 && y >= 0 && x < WORLD_W && y < WORLD_H : this.passable(x, y);
};
P.speedMod = function (i, tile) {
  const c = UNITS[i.type];
  if (i.digT > 0) return 0;
  let m = 1;
  if (i.btT > 0) m *= 1.5;
  else if (i.btRecov > 0) m *= 0.7;
  if (this.rail[tile] && !c.air) m *= 1.25;
  if (!c.air) {
    if (this.weather === 3) m *= HEAVY.has(i.type) ? 0.85 : 0.9;
    else if (this.weather === 4) m *= 0.95;
  }
  if (c.fuUse && !c.air) {
    if (this.tech[i.owner].has("motor")) m *= 1.1;
    if (this.res[i.owner].fuShort) m *= 0.7;
  } else if (c.air && this.res[i.owner].fuShort) m *= 0.6;
  return m;
};
const origGuide = P.guide;
P.guide = function (i, f, x, y) {
  if (UNITS[i.type].air) {
    const r = Math.hypot(x - i.x, y - i.y) || 1;
    return [(x - i.x) / r, (y - i.y) / r];
  }
  return origGuide.call(this, i, f, x, y);
};

P.orderMove = function (units, x, y, mode, next) {
  const h = this.nearestPassableTile(Math.max(2, Math.min(WORLD_W - 2, x)), Math.max(2, Math.min(WORLD_H - 2, y)));
  const field = this.getField(this.tileOf(h.x, h.y));
  const list = units.filter((p) => p.hp > 0 && !isStatic(p.type));
  const n = list.length;
  let cx = 0,
    cy = 0;
  for (const p of list) {
    cx += p.x;
    cy += p.y;
  }
  cx /= n || 1;
  cy /= n || 1;
  const dx = h.x - cx,
    dy = h.y - cy,
    dl = Math.hypot(dx, dy) || 1;
  const fx = dx / dl,
    fy = dy / dl,
    px = -fy,
    py = fx;
  const form = this.formation;
  list.forEach((p, A) => {
    let kx, ky;
    if (form === "line" && n > 1) {
      const sp = Math.min(11, 220 / n),
        off = (A - (n - 1) / 2) * sp;
      kx = h.x + px * off;
      ky = h.y + py * off;
    } else if (form === "wedge" && n > 1) {
      const row = Math.ceil(A / 2),
        side = A % 2 ? 1 : -1;
      kx = h.x + px * side * row * 10 - fx * row * 9;
      ky = h.y + py * side * row * 10 - fy * row * 9;
    } else if (form === "column" && n > 1) {
      kx = h.x - fx * A * 10;
      ky = h.y - fy * A * 10;
    } else {
      const ang = A * 2.39996,
        rad = A === 0 ? 0 : 7.5 * Math.sqrt(A);
      kx = h.x + Math.cos(ang) * rad;
      ky = h.y + Math.sin(ang) * rad;
    }
    if (!this.pass(p, kx, ky)) {
      kx = h.x;
      ky = h.y;
    }
    p.mode = mode;
    p.destX = h.x;
    p.destY = h.y;
    p.ownX = kx;
    p.ownY = ky;
    p.field = field;
    p.arriveR = 5;
    p.next = next ?? null;
    p.cycling = false;
    p.returnTo = null;
    p.target = -1;
    p.anchorX = kx;
    p.anchorY = ky;
    p.digT = 0;
    p.buildOrder = null;
    p.work && (p.work = null);
  });
};
const origStop = P.orderStop;
P.orderStop = function (units) {
  origStop.call(this, units);
  for (const u of units) {
    u.buildOrder = null;
    u.digT = 0;
  }
};
P.setStance = function (units, stance) {
  for (const u of units) if (!isStatic(u.type)) u.stance = stance;
};

// ------------------------------------------------------------------ abilities
const origAbility = P.ability;
P.ability = function (i, kind) {
  if (i.hp <= 0) return false;
  const c = UNITS[i.type];
  switch (kind) {
    case "formation":
      if ((i.type === "inf" || i.type === "ranger") && i.digCd <= 0 && i.digT <= 0) {
        i.digT = 10;
        i.digCd = 28;
        i.mode = "idle";
        i.field = null;
        i.anchorX = i.x;
        i.anchorY = i.y;
        ring(this, i.x, i.y, i.owner, 0.5);
        return true;
      }
      return false;
    case "scan":
      if ((i.type === "recon" || i.type === "scout") && i.scanCd <= 0) {
        this.scans.push({ owner: i.owner, x: i.x, y: i.y, r: 230, t: 6 });
        i.scanCd = i.type === "recon" ? 24 : 30;
        ring(this, i.x, i.y, i.owner, 0.9);
        this.tVis = 0;
        i.owner === 0 && this.log("Recon scan: area revealed for 6s.", "#9bd");
        return true;
      }
      return false;
    case "breakthrough":
      if ((i.type === "armor" || i.type === "ltank") && i.btCd <= 0 && i.btT <= 0) {
        i.btT = 5;
        i.btCd = 38;
        i.suppressed = 0;
        ring(this, i.x, i.y, i.owner, 0.5);
        return true;
      }
      return false;
    case "assault":
      if (i.type === "hq" && i.cmdCd <= 0) {
        i.cmdT = 10;
        i.cmdCd = 60;
        ring(this, i.x, i.y, i.owner, 1);
        i.owner === 0 && this.log("Coordinated assault! Aura +30% for 10s.", "#fde68a");
        return true;
      }
      return false;
    case "repair":
      if (i.type === "eng" && i.repCd <= 0) {
        if (!this.canAfford(i.owner, 30, 0)) {
          i.owner === 0 && this.log("Not enough IC (30).", "#fca5a5");
          return false;
        }
        this.pay(i.owner, 30, 0);
        i.repCd = 18;
        let n = 0;
        this.near(i.x, i.y, 75, (h) => {
          if (h.owner !== i.owner || h.hp <= 0 || Math.hypot(h.x - i.x, h.y - i.y) > 70) return;
          h.hp = Math.min(h.maxHp, h.hp + h.maxHp * 0.28);
          n++;
        });
        ring(this, i.x, i.y, i.owner, 0.8);
        i.owner === 0 && this.log(`Field repair: ${n} units patched.`, "#86efac");
        return true;
      }
      return false;
    default:
      return origAbility.call(this, i, kind);
  }
};
// Targeted artillery barrage
P.bombard = function (units, x, y) {
  let n = 0,
    cost = 0;
  const shooters = units.filter((u) => u.hp > 0 && isArt(u.type) && u.bombCd <= 0);
  for (const u of shooters) {
    const d = UNITS[u.type];
    const dist = Math.hypot(u.x - x, u.y - y);
    if (dist > d.range * this.artRange * this.rngMul[u.owner] || dist < (d.minRange || 50)) continue;
    const price = u.type === "mlrs" ? 25 : 15;
    if (!this.canAfford(u.owner, price, 0)) {
      u.owner === 0 && this.log(`Barrage needs ${price} IC per battery.`, "#fca5a5");
      break;
    }
    this.pay(u.owner, price, 0);
    cost += price;
    u.bombCd = u.type === "mlrs" ? 48 : 40;
    u.rootT = Math.max(u.rootT, 0.5);
    this.strikes.push({
      shooter: u,
      owner: u.owner,
      x,
      y,
      shells: u.type === "mlrs" ? 8 : 6,
      t: 0.8,
      gap: u.type === "mlrs" ? 0.4 : 0.6,
      rad: u.type === "mlrs" ? 34 : 26,
      dmg: d.dps * (u.type === "mlrs" ? 1.6 : 1.5),
    });
    n++;
  }
  if (n) {
    fxPush(this, { k: "ring", x, y, x2: 0, y2: 0, t: 1.2, max: 1.2, c: units[0].owner });
    units[0].owner === 0 && this.log(`Barrage called: ${n} batter${n > 1 ? "ies" : "y"} (${cost} IC).`, "#fde68a");
  } else if (units[0]?.owner === 0 && shooters.length === 0) this.log("No artillery ready for a barrage.", "#fca5a5");
  else if (units[0]?.owner === 0) this.log("Target is out of range / inside minimum range.", "#fca5a5");
  return n;
};

P.tickAbilities = function (i, dt) {
  i.digCd = Math.max(0, i.digCd - dt);
  i.btCd = Math.max(0, i.btCd - dt);
  i.scanCd = Math.max(0, i.scanCd - dt);
  i.repCd = Math.max(0, i.repCd - dt);
  i.cmdCd = Math.max(0, i.cmdCd - dt);
  i.cmdT = Math.max(0, i.cmdT - dt);
  i.bombCd = Math.max(0, i.bombCd - dt);
  if (i.btT > 0) {
    i.btT -= dt;
    if (i.btT <= 0) i.btRecov = 6;
  } else if (i.btRecov > 0) i.btRecov -= dt;
  if (i.digT > 0) {
    i.digT -= dt;
    i.mode = "idle";
    i.field = null;
  }
  if (i.buildOrder && !i.work && Math.hypot(i.buildOrder.x - i.x, i.buildOrder.y - i.y) < 24) {
    const bo = i.buildOrder;
    i.buildOrder = null;
    const d = UNITS[bo.kind];
    if (this.canAfford(i.owner, d.ic, d.rm, d.fu)) {
      this.pay(i.owner, d.ic, d.rm, d.fu);
      i.work = { kind: "struct", struct: bo.kind, t: d.build, tx: bo.x, ty: bo.y };
      i.mode = "idle";
      i.field = null;
    } else i.owner === 0 && this.log("Construction cancelled — not enough resources.", "#fca5a5");
  }
};

// ------------------------------------------------------------------ combat
P.dmgFactor = function (i, u) {
  const c = UNITS[u.type];
  let o = COUNTER[i.type]?.[u.type] ?? 1;
  const pen = i.type === "at" ? 1 : isArt(i.type) || i.type === "armor" ? 0.5 : i.type === "ltank" ? 0.3 : 0;
  o *= 1 - c.armor * (1 - pen);
  const h = this.terAt(u.x, u.y),
    art = isArt(i.type),
    footmen = u.type === "inf" || u.type === "ranger";
  h === TER.Mountain && (o /= 1.5);
  if (h === TER.Urban) {
    o *= art ? 0.4 : 0.8;
    footmen && (o /= 1.3);
  }
  h === TER.Forest && (o *= footmen ? 1 / 1.3 : 0.92);
  o /= 1 + u.garr;
  let v = 1 - 0.05 * Math.min(u.friendN, 5);
  if (i.friendN >= 3 * Math.max(1, i.enemyN)) v = 1;
  o *= v;
  o *= i.aura * (i.morale < 25 ? 0.75 : 1) * (i.suppressed > 0 ? 0.5 : 1);
  if (i.unsupT - 8 > 10) o *= 0.5;
  if (this.res[i.owner].shortage) o *= 0.8;
  // --- expansion modifiers
  o *= u.cover;
  if (u.digT > 0) o *= 0.55;
  if (u.stance === "def") o *= 0.88;
  if (i.stance === "aggr" && i.type !== "hq") o *= 1.04;
  if (i.btT > 0) o *= 1.35;
  if (i.digT > 0) o *= 0.9;
  o *= 1 + 0.08 * Math.min(3, Math.floor(i.kills / 3));
  if (art && this.weather === 4) o *= 0.9;
  if (UNITS[i.type].air) o *= this.weather === 2 ? 0.65 : this.weather === 4 ? 0.85 : 1;
  return o;
};
P.hurt = function (i, u, c) {
  if (u.hp <= 0) return;
  u.hp -= c;
  u.lastCombat = this.time;
  u.revealed = this.time + 2.5;
  u.morale = Math.max(0, u.morale - (c / u.maxHp) * 25);
  if (u.dmgTimer <= 0) {
    u.dmgTimer = 2;
    u.dmgAcc = 0;
  }
  u.dmgAcc += c;
  if (!UNITS[u.type].static && u.btT <= 0 && u.digT <= 0 && u.dmgAcc > 0.4 * u.maxHp && u.suppressed <= 0 && !u.anchored) {
    u.suppressed = 4;
    u.dmgAcc = 0;
  }
  if (u.hp <= 0) {
    this.stats[i.owner].kills++;
    this.stats[u.owner].lost++;
    i.kills = (i.kills || 0) + 1;
  }
};
P.acquire = function (i, chase) {
  const c = UNITS[i.type];
  if (c.dps <= 0) {
    i.target = -1;
    return;
  }
  const o = c.range * (isArt(i.type) ? this.artRange : 1) * this.rngMul[i.owner] * (i.digT > 0 ? 1.12 : 1);
  const r = chase ? Math.max(o, c.sight * 0.9) : o;
  let best = -1,
    bs = Infinity;
  this.near(i.x, i.y, r + 8, (v) => {
    if (v.owner === i.owner || v.hp <= 0 || !v.seen[i.owner]) return;
    const m = COUNTER[i.type]?.[v.type];
    if (!(m > 0)) return;
    const vd = UNITS[v.type];
    const p = Math.hypot(v.x - i.x, v.y - i.y);
    if (p > r + vd.r || (isArt(i.type) && p < (c.minRange || 50))) return;
    let s = p + (p > o ? 100 : 0);
    if (m >= 1.5) s -= 25;
    if (isArt(v.type)) s -= 12;
    if (vd.static && vd.dps === 0) s += 60;
    if (vd.air && i.type === "aa") s -= 40;
    if (s < bs) {
      bs = s;
      best = v.id;
    }
  });
  i.target = best;
};

// ------------------------------------------------------------------ perception
P.tickVis = function () {
  const nightK = 1 - 0.4 * this.night;
  const wx = [1, 1, 0.85, 0.8, 0.55][this.weather] ?? 1;
  const hasScan = [false, false];
  for (const sc of this.scans) hasScan[sc.owner] = true;
  for (const c of [0, 1]) {
    const o = this.vis[c],
      r = this.explored[c];
    o.fill(0);
    const cast = (tx, ty, rad, ignoreLos) => {
      const M = Math.ceil(rad);
      for (let b = Math.max(0, ty - M); b <= Math.min(MAP_H - 1, ty + M); b++)
        for (let k = Math.max(0, tx - M); k <= Math.min(MAP_W - 1, tx + M); k++) {
          const dx = k - tx,
            dy = b - ty;
          if (dx * dx + dy * dy > rad * rad) continue;
          const I = b * MAP_W + k;
          o[I] !== 2 && ((!ignoreLos && !this.los(tx, ty, k, b)) || (o[I] = 2));
        }
    };
    const optK = this.tech[c].has("optics") ? 1.08 : 1;
    for (const y of this.units) {
      if (y.owner !== c || y.buildT > 0) continue;
      const d = UNITS[y.type];
      const free = y.type === "recon" || d.air;
      let s = d.sight * (free ? 1 : nightK * wx) * optK;
      if (!free && this.terAt(y.x, y.y) === TER.Mountain) s *= 1.3;
      cast((y.x / TILE) | 0, (y.y / TILE) | 0, s / TILE, free);
    }
    for (const y of this.nodes) y.owner === c && y.building <= 0 && cast(y.tx, y.ty, 7, false);
    if (hasScan[c]) for (const sc of this.scans) if (sc.owner === c) cast((sc.x / TILE) | 0, (sc.y / TILE) | 0, sc.r / TILE, true);
    for (let y = 0; y < o.length; y++) o[y] === 2 ? (r[y] = 1) : r[y] && (o[y] = 1);
  }
  for (const c of this.units) {
    const tile = this.tileOf(c.x, c.y);
    const def = UNITS[c.type];
    for (const r of [0, 1]) {
      if (c.owner === r) {
        c.seen[r] = true;
        continue;
      }
      let h = this.vis[r][tile] === 2;
      if (h && c.revealed < this.time) {
        if (def.hidden) {
          let det = false;
          for (const sc of this.scans) if (sc.owner === r && Math.hypot(sc.x - c.x, sc.y - c.y) < sc.r) det = true;
          if (!det)
            this.near(c.x, c.y, 130, (v) => {
              if (det || v.owner !== r || v.hp <= 0) return;
              const p = Math.hypot(v.x - c.x, v.y - c.y);
              const lim = v.type === "recon" ? 120 : v.type === "eng" || v.type === "scout" ? 90 : 22;
              if (p < lim) det = true;
            });
          h = det;
        } else if (this.terrain[tile] === TER.Forest) {
          let det = false;
          for (const sc of this.scans) if (sc.owner === r && Math.hypot(sc.x - c.x, sc.y - c.y) < sc.r) det = true;
          const rad = c.type === "ranger" ? 24 : 45;
          if (!det)
            this.near(c.x, c.y, 130, (v) => {
              if (det || v.owner !== r || v.hp <= 0) return;
              const p = Math.hypot(v.x - c.x, v.y - c.y);
              if (p < rad || (v.type === "recon" && p < 120) || (v.type === "scout" && p < 85)) det = true;
            });
          h = det;
        }
      }
      c.seen[r] = h;
    }
  }
  this.visVer++;
};

P.tickUnitSlow = function () {
  const hqs = [[], []];
  for (const u of this.units) u.type === "hq" && u.hp > 0 && hqs[u.owner].push(u);
  for (const u of this.units) {
    let c = 0,
      o = 0,
      r = Infinity,
      cover = 1;
    this.near(u.x, u.y, 130, (h) => {
      if (h === u || h.hp <= 0) return;
      const y = Math.hypot(h.x - u.x, h.y - u.y);
      const hd = UNITS[h.type];
      if (h.owner === u.owner) {
        y < 34 && hd.dps > 5 && c++;
        if (hd.cover && h.buildT <= 0 && y < hd.coverR && hd.coverFor.includes(u.type)) cover = Math.min(cover, hd.cover);
      } else {
        if (!h.seen[u.owner]) return;
        if (hd.static && hd.dps === 0) return;
        y < 60 && o++;
        y < r && (r = y);
      }
    });
    u.friendN = c;
    u.enemyN = o;
    u.front = r < 130;
    u.cover = cover;
    u.aura = 1;
    for (const h of hqs[u.owner]) {
      const dd = Math.hypot(h.x - u.x, h.y - u.y);
      if (h !== u && dd < (h.cmdT > 0 ? 140 : 80)) {
        u.aura = h.cmdT > 0 ? 1.3 : 1.15;
        break;
      }
    }
    u.anchored = u.type === "hq" || u.aura > 1;
    u.garr = 0;
    u.healMult = u.aura > 1 ? 3 : 1;
    for (const h of this.nodes) {
      if (h.type !== "city" || h.owner !== u.owner || h.building > 0) continue;
      const y = Math.hypot(h.x - u.x, h.y - u.y);
      y < 48 && (u.garr = Math.max(u.garr, GARR[h.level]));
      y < 55 && (u.healMult = Math.max(u.healMult, 3 * (h.workshop ? 2 : 1)));
    }
  }
};

// ------------------------------------------------------------------ environment
P.updateWeather = function (dt) {
  this.daylight = 0.5 + 0.5 * Math.cos((2 * Math.PI * this.time) / DAY_LEN);
  this.night = Math.max(0, Math.min(1, (0.5 - this.daylight) * 4));
  this.weatherT -= dt;
  if (this.weatherT <= 0) {
    const w = (BIOMES[this.biome] || BIOMES.temperate).weather.slice();
    w[this.weather] *= 0.25;
    if (this.weather !== 0) w[0] = (w[0] || 0.3) * 1.8 + 0.1;
    const tot = w.reduce((a, b) => a + b, 0);
    let x = this.rand() * tot,
      k = 0;
    for (; k < w.length - 1; k++) {
      x -= w[k];
      if (x <= 0) break;
    }
    this.weather = k;
    this.weatherT = k === 0 ? 55 + this.rand() * 60 : k === 2 ? 25 + this.rand() * 20 : 35 + this.rand() * 45;
    const msg = [
      "Skies clearing.",
      "Rain begins — plains slowly turning to mud.",
      "Storm front arriving — artillery range cut, air power grounded, plains turning to mud.",
      "Snowfall — all ground movement slowed, sight reduced.",
      "Dense fog — vision −45%, artillery accuracy down; ambushes likely.",
    ][k];
    k > 0 && this.log(msg, "#93c5fd");
  }
  const rainy = this.weather === 1 || this.weather === 2;
  rainy
    ? (this.mud = Math.min(1, this.mud + dt * 0.012 * this.weather))
    : (this.mud = Math.max(0, this.mud - dt * (this.weather === 3 ? 0.02 : 0.01)));
};
Object.defineProperty(P, "artRange", {
  get() {
    return [1, 0.88, 0.75, 0.92, 0.85][this.weather] ?? 1;
  },
});

P.checkWin = function () {
  if (this.nodes[0].owner !== 0) {
    this.winner = 1;
    this.log(this.mode === "avalanche" ? `Capital has fallen after ${this.wave} waves.` : "Your capital has fallen.", "#fca5a5");
  } else if (this.mode === "skirmish" && this.nodes[1].owner !== 1) {
    this.winner = 0;
    this.log("Enemy capital captured. Victory!", "#86efac");
  } else if (this.timeLimit > 0 && this.time >= this.timeLimit) {
    if (this.defender === 0) {
      this.winner = 0;
      this.log("Assault repulsed — the line held. Victory!", "#86efac");
    } else {
      this.winner = 1;
      this.log("Time expired — the offensive stalled.", "#fca5a5");
    }
  }
};

// ------------------------------------------------------------------ per-frame extras
const origUpdate = P.update;
P.update = function (dt) {
  origUpdate.call(this, dt);
  if (this.winner >= 0 || dt <= 0) return;
  for (let k = this.scans.length - 1; k >= 0; k--) {
    this.scans[k].t -= dt;
    if (this.scans[k].t <= 0) this.scans.splice(k, 1);
  }
  for (let k = this.strikes.length - 1; k >= 0; k--) {
    const s = this.strikes[k];
    s.t -= dt;
    if (s.t > 0) continue;
    s.shells--;
    s.t = s.gap;
    const a = this.rand() * Math.PI * 2,
      rr = this.rand() * 34;
    const x = s.x + Math.cos(a) * rr,
      y = s.y + Math.sin(a) * rr;
    fxPush(this, { k: "boom", x, y, x2: s.shooter.x, y2: s.shooter.y, t: 0.5, max: 0.5, c: s.owner + 2 });
    this.near(x, y, s.rad + 8, (h) => {
      if (h.owner === s.owner || h.hp <= 0) return;
      const d = Math.hypot(h.x - x, h.y - y);
      if (d > s.rad + UNITS[h.type].r) return;
      this.hurt(s.shooter, h, s.dmg * this.dmgFactor(s.shooter, h) * (1 - 0.5 * Math.min(1, d / s.rad)));
    });
    if (s.shells <= 0) this.strikes.splice(k, 1);
  }
};

export { World };
