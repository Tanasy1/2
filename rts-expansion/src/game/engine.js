// @ts-nocheck
import {
  MAP_W,
  MAP_H,
  WORLD_W,
  WORLD_H,
  TER,
  TILE,
  isBlocked,
  UNITS,
  COUNTER,
    NODE_DEF,
  TIERS,
  isArt,
  isStatic,
  isAir,
  CHASERS,
  NO_CAPTURE,
  MOVE_CLASS,
} from "./data";
import { genMap, stepCostOf } from "./mapgen";
import { makeRng } from "./noise";
import { buildField } from "./pathing";
const NTILES = MAP_W * MAP_H,
  CELL = 40,
  CELLS_X = Math.ceil(WORLD_W / CELL),
  CELLS_Y = Math.ceil(WORLD_H / CELL),
  DAY_LEN = 240,
  GARR = [0, 0.2, 0.4, 0.6],
  IC_LEVEL = [0, 1, 1.5, 2],
  RANGE_LEVEL = [0, 1, 1.25, 1.5];
function speedMult(z, i, u, c) {
  if (UNITS[z]?.air) return 1;
  z = MOVE_CLASS[z] ?? z;
  if (c) return z === "mech" ? 1.3 : 1.1;
  if (false) return z === "mech" ? 1.3 : 1.1;
  switch (i) {
    case TER.Forest:
      return z === "armor" || z === "art"
        ? 0.5
        : z === "mech"
          ? 0.65
          : z === "recon"
            ? 0.85
            : 0.7;
    case TER.Mountain:
      return z === "armor"
        ? 0.35
        : z === "art"
          ? 0.4
          : z === "mech"
            ? 0.5
            : z === "at"
              ? 0.55
              : z === "recon"
                ? 0.7
                : 0.6;
    case TER.Swamp:
      return z === "armor"
        ? 0.3
        : z === "art"
          ? 0.4
          : z === "mech" || z === "at"
            ? 0.5
            : z === "recon"
              ? 0.7
              : 0.6;
    default:
      return 1 - u * (z === "armor" || z === "art" ? 0.25 : 0.08);
  }
}
const mkRes = (z, i, u, fu = 0) => ({
  ic: z,
  rm: i,
  sp: u,
  fu,
  fuRate: 0,
  fuUse: 0,
  icUp: 0,
  fuShort: false,
  icRate: 0,
  rmRate: 0,
  spGen: 0,
  spUse: 0,
  shortage: !1,
});
class World {
  map;
  seed;
  mode;
  tier;
  terrain;
  road;
  terrainVer = 0;
  units = [];
  byId = new Map();
  nodes = [];
  traps = [];
  fx = [];
  time = 0;
  nextId = 1;
  res;
  vis = [new Uint8Array(NTILES), new Uint8Array(NTILES)];
  explored = [new Uint8Array(NTILES), new Uint8Array(NTILES)];
  visVer = 0;
  inf = [new Float32Array(NTILES), new Float32Array(NTILES)];
  supply = [new Uint8Array(NTILES), new Uint8Array(NTILES)];
  ctl = new Int8Array(NTILES).fill(-1);
  ctlVer = 0;
  weather = 0;
  weatherT = 80;
  mud = 0;
  daylight = 1;
  night = 0;
  winner = -1;
  logs = [];
  ai = null;
  wave = 0;
  waveT = 60;
  stats = [
    {
      kills: 0,
      lost: 0,
      caps: 0,
      built: 0,
    },
    {
      kills: 0,
      lost: 0,
      caps: 0,
      built: 0,
    },
  ];
  fields = new Map();
  rand;
  cells = [];
  tVis = 0;
  tInf = 0;
  tSlow = 0;
  sd = new Float32Array(NTILES);
  sStamp = new Int32Array(NTILES);
  stampCtr = 0;
  blockCache = [new Uint8Array(NTILES), new Uint8Array(NTILES)];
  rail = new Uint8Array(NTILES);
  opts = {};
  biome = "temperate";
  scans = [];
  strikes = [];
  tech = [new Set(), new Set()];
  rngMul = [1, 1];
  formation = "spiral";
  statics = 0;
  timeLimit = 0;
  defender = -1;
  objectiveLog = [];
  constructor(i, u, c, opts = {}) {
    this.opts = opts;
    this.biome = opts.biome || "temperate";
    ((this.seed = i),
      (this.mode = u),
      (this.tier = c),
      (this.map = genMap(i, { biome: opts.biome })),
      (this.rail = this.map.rail),
      (this.terrain = new Uint8Array(this.map.terrain)),
      (this.road = this.map.road),
      (this.rand = makeRng(i + 99)));
    for (let o = 0; o < CELLS_X * CELLS_Y; o++) this.cells.push([]);
    for (const o of this.map.nodes)
      this.nodes.push({
        id: this.nodes.length,
        type: o.type,
        x: (o.x + 0.5) * TILE,
        y: (o.y + 0.5) * TILE,
        tx: o.x,
        ty: o.y,
        ti: o.y * MAP_W + o.x,
        capital: o.capital,
        owner: o.owner,
        capBy: -1,
        progress: 0,
        level: 1,
        hub: !1,
        workshop: !1,
        oil: o.oil,
        spec: o.spec || null,
        name: o.name,
        queue: [],
        rally: null,
        building: 0,
      });
    if (u === "avalanche") {
      this.res = [mkRes(550, 220, 300, 160), mkRes(0, 0, 0, 0)];
      const o = this.nodes[0];
      ((o.level = 3),
        (o.hub = !0),
        (o.workshop = !0),
        (this.nodes[1].level = 3));
    } else this.res = [mkRes(420, 120, 220, 70), mkRes(420, 120, 220, 70)];
    this.initForces(u);
    (this.log(
      u === "avalanche"
        ? "Avalanche: hold your fortified capital. Wave 1 incoming…"
        : "Operation start. Capture cities, secure supply, destroy the enemy capital hold.",
      "#9bd",
    ),
      this.update(0.01));
  }
  log(i, u = "#cbd5e1") {
    (this.logs.push({
      t: this.time,
      msg: i,
      c: u,
    }),
      this.logs.length > 40 && this.logs.shift());
  }
  tileOf(i, u) {
    const c = Math.min(MAP_W - 1, Math.max(0, (i / TILE) | 0));
    return Math.min(MAP_H - 1, Math.max(0, (u / TILE) | 0)) * MAP_W + c;
  }
  terAt(i, u) {
    return this.terrain[this.tileOf(i, u)];
  }
  passable(i, u) {
    return (
      i >= 0 &&
      u >= 0 &&
      i < WORLD_W &&
      u < WORLD_H &&
      !isBlocked(this.terrain[this.tileOf(i, u)])
    );
  }
  near(i, u, c, o) {
    const r = Math.max(0, ((i - c) / CELL) | 0),
      h = Math.min(CELLS_X - 1, ((i + c) / CELL) | 0),
      y = Math.max(0, ((u - c) / CELL) | 0),
      v = Math.min(CELLS_Y - 1, ((u + c) / CELL) | 0);
    for (let p = y; p <= v; p++)
      for (let A = r; A <= h; A++) {
        const M = this.cells[p * CELLS_X + A];
        for (let b = 0; b < M.length; b++) o(M[b]);
      }
  }
  rebuildHash() {
    for (const i of this.cells) i.length = 0;
    for (const i of this.units) {
      const u = Math.min(CELLS_X - 1, Math.max(0, (i.x / CELL) | 0)),
        c = Math.min(CELLS_Y - 1, Math.max(0, (i.y / CELL) | 0));
      this.cells[c * CELLS_X + u].push(i);
    }
  }
  count(i, u) {
    let c = 0;
    for (const o of this.units)
      o.owner === i && o.hp > 0 && (!u || o.type === u) && c++;
    return c;
  }
  nearestOwnNode(i, u, c, o = !0) {
    let r = null,
      h = 1 / 0;
    for (const y of this.nodes) {
      if (y.owner !== i || y.building > 0 || (o && y.type !== "city")) continue;
      const v = Math.hypot(y.x - u, y.y - c);
      v < h && ((h = v), (r = y));
    }
    return r;
  }
  spawn(i, u, c, o) {
    const r = UNITS[u];
    let h = c,
      y = o;
    for (let A = 0; A < 10; A++) {
      const M = this.rand() * Math.PI * 2,
        b = 16 + this.rand() * 14;
      if (
        ((h = c + Math.cos(M) * b),
        (y = o + Math.sin(M) * b),
        this.passable(h, y))
      )
        break;
      ((h = c), (y = o));
    }
    const v = this.mode === "avalanche" && i === 1 ? 1 + 0.05 * this.wave : 1,
      p = {
        id: this.nextId++,
        owner: i,
        type: u,
        x: h,
        y,
        vx: 0,
        vy: 0,
        hx: i === 0 ? 1 : -1,
        hy: 0,
        hp: r.hp * v * (this.tech[i].has("plating") ? 1.12 : 1),
        maxHp: r.hp * v * (this.tech[i].has("plating") ? 1.12 : 1),
        mode: "idle",
        destX: h,
        destY: y,
        ownX: h,
        ownY: y,
        arriveR: 6,
        field: null,
        next: null,
        anchorX: h,
        anchorY: y,
        target: -1,
        tgtT: this.rand() * 0.3,
        lastCombat: -99,
        revealed: 0,
        morale: 100,
        unsupT: 0,
        supplied: !0,
        supSrc: -1,
        suppressed: 0,
        dmgAcc: 0,
        dmgTimer: 0,
        aura: 1,
        anchored: !1,
        friendN: 0,
        enemyN: 0,
        front: !1,
        garr: 0,
        healMult: 1,
        dashT: 0,
        dashCd: 0,
        rootT: 0,
        shellCd: 0.5,
        cycling: !1,
        returnTo: null,
        work: null,
        selected: !1,
        seen: [i === 0, i === 1],
        fxT: 0,
        born: this.time,
        inTrap: !1,
        kills: 0,
        digT: 0,
        digCd: 0,
        btT: 0,
        btRecov: 0,
        btCd: 0,
        scanCd: 0,
        repCd: 0,
        cmdT: 0,
        cmdCd: 0,
        stance: "aggr",
        cover: 1,
        buildOrder: null,
        buildT: 0,
        charges: r.charges || 0,
        bombCd: 0,
        detected: [false, false],
      };
    return (this.units.push(p), this.byId.set(p.id, p), p);
  }
  stepCost = (i) => {
    const u = stepCostOf(this.terrain[i]);
    return u === 1 / 0 ? u : Math.max(0.1, this.rail[i] ? u * 0.45 : this.road[i] ? u * 0.7 : u);
  };
  getField(i) {
    let u = this.fields.get(i);
    return (
      u ||
        ((u = buildField(this.stepCost, i)),
        this.fields.set(i, u),
        this.fields.size > 48 &&
          this.fields.delete(this.fields.keys().next().value)),
      u
    );
  }
  nearestPassableTile(i, u) {
    if (this.passable(i, u))
      return {
        x: i,
        y: u,
      };
    for (let c = 1; c < 14; c++)
      for (let o = 0; o < 16; o++) {
        const r = (o / 16) * Math.PI * 2,
          h = i + Math.cos(r) * c * TILE * 0.7,
          y = u + Math.sin(r) * c * TILE * 0.7;
        if (this.passable(h, y))
          return {
            x: h,
            y,
          };
      }
    return {
      x: i,
      y: u,
    };
  }
  orderMove(i, u, c, o, r) {
    const h = this.nearestPassableTile(
        Math.max(2, Math.min(WORLD_W - 2, u)),
        Math.max(2, Math.min(WORLD_H - 2, c)),
      ),
      y = this.getField(this.tileOf(h.x, h.y));
    i.filter((p) => p.hp > 0).forEach((p, A) => {
      const M = A * 2.39996,
        b = A === 0 ? 0 : 7.5 * Math.sqrt(A);
      let k = h.x + Math.cos(M) * b,
        V = h.y + Math.sin(M) * b;
      (this.passable(k, V) || ((k = h.x), (V = h.y)),
        (p.mode = o),
        (p.destX = h.x),
        (p.destY = h.y),
        (p.ownX = k),
        (p.ownY = V),
        (p.field = y),
        (p.arriveR = 5),
        (p.next = r ?? null),
        (p.cycling = !1),
        (p.returnTo = null),
        (p.target = -1),
        (p.anchorX = k),
        (p.anchorY = V),
        p.work && (p.work = null));
    });
  }
  orderStop(i) {
    for (const u of i)
      ((u.mode = "idle"),
        (u.field = null),
        (u.next = null),
        (u.cycling = !1),
        (u.anchorX = u.x),
        (u.anchorY = u.y),
        (u.work = null));
  }
  orderCycle(i) {
    for (const u of i) {
      if (u.hp <= 0 || u.cycling) continue;
      const c = this.nearestOwnNode(u.owner, u.x, u.y);
      c &&
        (u.mode !== "idle"
          ? (u.returnTo = {
              x: u.destX,
              y: u.destY,
              mode: "amove",
            })
          : (u.returnTo = {
              x: u.x,
              y: u.y,
              mode: "amove",
            }),
        (u.cycling = !0),
        (u.field = this.getField(c.ti)),
        (u.destX = c.x),
        (u.destY = c.y),
        (u.ownX = c.x + (this.rand() - 0.5) * 36),
        (u.ownY = c.y + (this.rand() - 0.5) * 36),
        this.passable(u.ownX, u.ownY) || ((u.ownX = c.x), (u.ownY = c.y)),
        (u.arriveR = 6),
        (u.mode = "move"),
        (u.next = null),
        (u.target = -1));
    }
  }
  cycleWounded(i, u = 0.35) {
    const c = this.units.filter(
      (o) =>
        o.owner === i &&
        o.hp > 0 &&
        o.hp / o.maxHp < u &&
        !o.cycling &&
        !isArt(o.type) && !isStatic(o.type),
    );
    return (this.orderCycle(c), c.length);
  }
  canAfford(i, u, c) {
    return this.mode === "avalanche" && i === 1
      ? !0
      : this.res[i].ic >= u && this.res[i].rm >= c;
  }
  pay(i, u, c) {
    (this.mode === "avalanche" && i === 1) ||
      ((this.res[i].ic -= u), (this.res[i].rm -= c));
  }
  enqueue(i, u, c) {
    const o = this.nodes[u];
    if (
      !o ||
      o.owner !== i ||
      o.type !== "city" ||
      o.building > 0 ||
      o.queue.length >= 6
    )
      return !1;
    const r = UNITS[c];
    if (!this.canAfford(i, r.ic, r.rm)) return !1;
    if (c === "hq") {
      const h = this.nodes.reduce(
        (y, v) =>
          y +
          (v.owner === i ? v.queue.filter((p) => p.type === "hq").length : 0),
        0,
      );
      if (this.count(i, "hq") + h >= 1)
        return (
          i === 0 && this.log("Only one Field HQ may be active.", "#fca5a5"),
          !1
        );
    }
    return (
      this.pay(i, r.ic, r.rm),
      o.queue.push({
        type: c,
        t: 0,
      }),
      !0
    );
  }
  cancelQueue(i, u, c) {
    const o = this.nodes[u];
    if (!o || o.owner !== i || !o.queue[c]) return;
    const r = UNITS[o.queue[c].type];
    ((this.res[i].ic += r.ic), (this.res[i].rm += r.rm), o.queue.splice(c, 1));
  }
  upgradeCost(i, u) {
    return u === "fort"
      ? i.level >= 3
        ? null
        : i.level === 1
          ? {
              ic: 150,
              rm: 40,
            }
          : {
              ic: 300,
              rm: 100,
            }
      : u === "hub"
        ? i.hub
          ? null
          : {
              ic: 120,
              rm: 20,
            }
        : i.workshop
          ? null
          : {
              ic: 100,
              rm: 30,
            };
  }
  upgrade(i, u, c) {
    const o = this.nodes[u];
    if (!o || o.owner !== i || o.type !== "city") return !1;
    const r = this.upgradeCost(o, c);
    return !r || !this.canAfford(i, r.ic, r.rm)
      ? !1
      : (this.pay(i, r.ic, r.rm),
        c === "fort"
          ? o.level++
          : c === "hub"
            ? (o.hub = !0)
            : (o.workshop = !0),
        i === 0 &&
          this.log(
            `${o.name}: ${c === "fort" ? "Fortified to Lv" + o.level : c === "hub" ? "Logistic Hub online" : "Repair Workshop online"}`,
            "#86efac",
          ),
        !0);
  }
  canBuildDepot(i, u, c) {
    return !this.passable(u, c) || this.supply[i][this.tileOf(u, c)] !== 1
      ? !1
      : this.nodes.every((o) => Math.hypot(o.x - u, o.y - c) > 80);
  }
  buildDepot(i, u, c) {
    if (!this.canAfford(i, 80, 20) || !this.canBuildDepot(i, u, c)) return !1;
    this.pay(i, 80, 20);
    const o = (u / TILE) | 0,
      r = (c / TILE) | 0;
    return (
      this.nodes.push({
        id: this.nodes.length,
        type: "depot",
        x: (o + 0.5) * TILE,
        y: (r + 0.5) * TILE,
        tx: o,
        ty: r,
        ti: r * MAP_W + o,
        capital: !1,
        owner: i,
        capBy: -1,
        progress: 0,
        level: 1,
        hub: !1,
        workshop: !1,
        oil: !1,
        name: "Supply Depot",
        queue: [],
        rally: null,
        building: 8,
      }),
      i === 0 && this.log("Supply Depot under construction…", "#86efac"),
      !0
    );
  }
  ability(i, u) {
    if (i.hp <= 0) return !1;
    if (u === "dash" && i.type === "mech" && i.dashCd <= 0)
      return ((i.dashT = 4), (i.dashCd = 20), !0);
    if (i.type === "eng" && !i.work) {
      if (!this.canAfford(i.owner, 40, 0))
        return (
          i.owner === 0 && this.log("Not enough IC (40).", "#fca5a5"),
          !1
        );
      if (u === "trap")
        return (
          this.pay(i.owner, 40, 0),
          (i.work = {
            kind: "trap",
            t: 2,
            tx: i.x,
            ty: i.y,
          }),
          !0
        );
      if (u === "bridge") {
        const c = (i.x / TILE) | 0,
          o = (i.y / TILE) | 0;
        let r = -1,
          h = 1 / 0;
        for (let y = o - 3; y <= o + 3; y++)
          for (let v = c - 3; v <= c + 3; v++) {
            if (
              v < 0 ||
              y < 0 ||
              v >= MAP_W ||
              y >= MAP_H ||
              this.terrain[y * MAP_W + v] !== TER.River
            )
              continue;
            const A = Math.hypot(v - c, y - o);
            A < h && ((h = A), (r = y * MAP_W + v));
          }
        return r < 0
          ? (i.owner === 0 &&
              this.log(
                "No river within reach for a pontoon bridge.",
                "#fca5a5",
              ),
            !1)
          : (this.pay(i.owner, 40, 0),
            (i.work = {
              kind: "bridge",
              t: 3,
              tx: r % MAP_W,
              ty: (r / MAP_W) | 0,
            }),
            (i.mode = "idle"),
            (i.field = null),
            !0);
      }
    }
    return !1;
  }
  finishWork(i) {
    const u = i.work;
    if (((i.work = null), u.kind === "trap"))
      (this.traps.push({
        x: i.x,
        y: i.y,
        owner: i.owner,
        t: 60,
      }),
        this.fx.push({
          k: "ring",
          x: i.x,
          y: i.y,
          x2: 0,
          y2: 0,
          t: 0.6,
          max: 0.6,
          c: i.owner,
        }));
    else {
      for (let c = u.ty - 1; c <= u.ty + 1; c++)
        for (let o = u.tx - 1; o <= u.tx + 1; o++)
          o < 0 ||
            c < 0 ||
            o >= MAP_W ||
            c >= MAP_H ||
            (this.terrain[c * MAP_W + o] === TER.River &&
              (this.terrain[c * MAP_W + o] = TER.Bridge));
      (this.terrainVer++,
        this.fields.clear(),
        i.owner === 0 && this.log("Pontoon bridge complete.", "#86efac"));
    }
  }
  dmgFactor(i, u) {
    const c = UNITS[u.type];
    let o = COUNTER[i.type][u.type];
    const r =
      i.type === "at" ? 1 : i.type === "art" || i.type === "armor" ? 0.5 : 0;
    o *= 1 - c.armor * (1 - r);
    const h = this.terAt(u.x, u.y),
      y = i.type === "art";
    (h === TER.Mountain && (o /= 1.5),
      h === TER.Urban && ((o *= y ? 0.4 : 0.8), u.type === "inf" && (o /= 1.3)),
      h === TER.Forest && (o *= u.type === "inf" ? 1 / 1.3 : 0.92),
      (o /= 1 + u.garr));
    let v = 1 - 0.05 * Math.min(u.friendN, 5);
    return (
      i.friendN >= 3 * Math.max(1, i.enemyN) && (v = 1),
      (o *= v),
      (o *= i.aura * (i.morale < 25 ? 0.75 : 1) * (i.suppressed > 0 ? 0.5 : 1)),
      i.unsupT - 8 > 10 && (o *= 0.5),
      this.res[i.owner].shortage && (o *= 0.8),
      o
    );
  }
  hurt(i, u, c) {
    u.hp <= 0 ||
      ((u.hp -= c),
      (u.lastCombat = this.time),
      (u.revealed = this.time + 2.5),
      (u.morale = Math.max(0, u.morale - (c / u.maxHp) * 25)),
      u.dmgTimer <= 0 && ((u.dmgTimer = 2), (u.dmgAcc = 0)),
      (u.dmgAcc += c),
      u.dmgAcc > 0.4 * u.maxHp &&
        u.suppressed <= 0 &&
        !u.anchored &&
        ((u.suppressed = 4), (u.dmgAcc = 0)),
      u.hp <= 0 && (this.stats[i.owner].kills++, this.stats[u.owner].lost++));
  }
  update(i) {
    for (let o = this.fx.length - 1; o >= 0; o--)
      ((this.fx[o].t -= i), this.fx[o].t <= 0 && this.fx.splice(o, 1));
    if (this.winner >= 0) return;
    ((this.time += i),
      this.updateWeather(i),
      this.rebuildHash(),
      (this.tVis -= i),
      (this.tInf -= i),
      (this.tSlow -= i),
      this.tVis <= 0 && ((this.tVis = 0.3), this.tickVis()),
      this.tInf <= 0 && ((this.tInf = 0.5), this.tickInfluence()),
      this.tSlow <= 0 && ((this.tSlow = 0.25), this.tickUnitSlow()),
      this.economy(i),
      this.captures(i),
      this.production(i),
      this.mode === "avalanche" && this.waves(i));
    for (const o of this.traps) o.t -= i;
    this.traps = this.traps.filter((o) => o.t > 0);
    const u = this.units;
    for (let o = 0; o < u.length; o++) u[o].hp > 0 && this.updateUnit(u[o], i);
    this.ai && this.ai.tick(i);
    let c = !1;
    for (const o of u)
      o.hp <= 0 &&
        ((c = !0),
        this.fx.push({
          k: "boom",
          x: o.x,
          y: o.y,
          x2: 0,
          y2: 0,
          t: 0.45,
          max: 0.45,
          c: o.owner,
        }));
    if (c) {
      this.units = u.filter((o) => o.hp > 0);
      for (const [o, r] of this.byId) r.hp <= 0 && this.byId.delete(o);
    }
    this.checkWin();
  }
  checkWin() {
    this.nodes[0].owner !== 0
      ? ((this.winner = 1),
        this.log(
          this.mode === "avalanche"
            ? `Capital has fallen after ${this.wave} waves.`
            : "Your capital has fallen.",
          "#fca5a5",
        ))
      : this.mode === "skirmish" &&
        this.nodes[1].owner !== 1 &&
        ((this.winner = 0),
        this.log("Enemy capital captured. Victory!", "#86efac"));
  }
  updateWeather(i) {
    if (
      ((this.daylight =
        0.5 + 0.5 * Math.cos((2 * Math.PI * this.time) / DAY_LEN)),
      (this.night = Math.max(0, Math.min(1, (0.5 - this.daylight) * 4))),
      (this.weatherT -= i),
      this.weatherT <= 0)
    ) {
      const u = this.rand();
      (this.weather === 0
        ? ((this.weather = u < 0.7 ? 1 : 2),
          (this.weatherT = 40 + this.rand() * 40))
        : this.weather === 1
          ? ((this.weather = u < 0.25 ? 2 : 0),
            (this.weatherT =
              this.weather === 2
                ? 30 + this.rand() * 20
                : 70 + this.rand() * 50))
          : ((this.weather = u < 0.5 ? 1 : 0),
            (this.weatherT = 40 + this.rand() * 40)),
        this.weather > 0 &&
          this.log(
            this.weather === 2
              ? "Storm front arriving — artillery range cut, plains turning to mud."
              : "Rain begins — plains slowly turning to mud.",
            "#93c5fd",
          ));
    }
    this.weather > 0
      ? (this.mud = Math.min(1, this.mud + i * 0.012 * this.weather))
      : (this.mud = Math.max(0, this.mud - i * 0.01));
  }
  get artRange() {
    return this.weather === 2 ? 0.75 : this.weather === 1 ? 0.88 : 1;
  }
  economy(i) {
    for (const u of [0, 1]) {
      const c = this.res[u];
      let o = 0,
        r = 0,
        h = 0;
      for (const A of this.nodes)
        if (!(A.owner !== u || A.building > 0))
          if (A.type === "city") {
            const M = A.capital ? NODE_DEF.capital : NODE_DEF.city;
            ((o += M.ic * IC_LEVEL[A.level]),
              (h += M.sp * (A.level >= 2 ? 1.2 : 1)));
          } else
            A.type === "mine"
              ? (r += NODE_DEF.mine.rm)
              : (h += NODE_DEF.depot.sp);
      const y =
        u === 1 && this.mode === "skirmish" ? TIERS[this.tier].income : 1;
      let v = 0;
      for (const A of this.units) {
        if (A.owner !== u) continue;
        let M = 1;
        for (const b of this.nodes)
          if (
            b.hub &&
            b.owner === u &&
            b.building <= 0 &&
            Math.abs(b.x - A.x) < 120 &&
            Math.hypot(b.x - A.x, b.y - A.y) < 120
          ) {
            M = 0.65;
            break;
          }
        v += UNITS[A.type].sp * M;
      }
      if (this.mode === "avalanche" && u === 1) {
        ((c.icRate = c.rmRate = c.spGen = c.spUse = 0), (c.shortage = !1));
        continue;
      }
      ((c.icRate = o * y),
        (c.rmRate = r * y),
        (c.spGen = h),
        (c.spUse = v),
        (c.ic += c.icRate * i),
        (c.rm += c.rmRate * i));
      const p =
        250 +
        60 *
          this.nodes.filter((A) => A.owner === u && A.type === "city").length;
      ((c.sp = Math.max(0, Math.min(p, c.sp + (h - v) * i))),
        (c.shortage = c.sp <= 0.01 && v > h));
    }
  }
  production(i) {
    for (const u of this.nodes) {
      if (u.building > 0) {
        ((u.building -= i),
          u.building <= 0 &&
            ((u.building = 0),
            u.owner === 0 && this.log("Supply Depot operational.", "#86efac")));
        continue;
      }
      if (u.owner < 0 || !u.queue.length) continue;
      const c = u.queue[0];
      if (((c.t += i), c.t >= UNITS[c.type].build)) {
        if (this.count(u.owner) >= 320) {
          c.t = UNITS[c.type].build;
          continue;
        }
        u.queue.shift();
        const o = this.spawn(u.owner, c.type, u.x, u.y);
        (this.stats[u.owner].built++,
          u.rally && this.orderMove([o], u.rally.x, u.rally.y, "move"));
      }
    }
  }
  captures(i) {
    for (const u of this.nodes) {
      if (u.building > 0) continue;
      const c = [0, 0];
      this.near(u.x, u.y, 24, (h) => {
        h.hp <= 0 ||
          Math.hypot(h.x - u.x, h.y - u.y) > 24 ||
          NO_CAPTURE.has(h.type) ||
          (c[h.owner] += h.type === "inf" ? 1.5 : 1);
      });
      const o = this.mode === "avalanche" && u.capital && u.owner === 1;
      let r = -1;
      if (
        (c[0] > 0 && c[1] === 0 ? (r = 0) : c[1] > 0 && c[0] === 0 && (r = 1),
        r >= 0 && r !== u.owner && !o)
      ) {
        const h = c[r] * 5 * i;
        if (u.capBy !== r)
          ((u.progress -= h),
            u.progress <= 0 && ((u.capBy = r), (u.progress = 0)));
        else if (((u.progress += h), u.progress >= 100)) {
          const y = u.owner;
          ((u.owner = r),
            (u.progress = 0),
            (u.capBy = -1),
            (u.queue = []),
            (u.rally = null),
            this.stats[r].caps++,
            u.type === "city" &&
              !u.capital &&
              (u.level = Math.max(1, u.level - 1)));
          const v = r === 0 ? "You captured" : "Enemy captured";
          this.log(
            `${v} ${u.name}${(y >= 0, "")}`,
            r === 0 ? "#7dd3fc" : "#fda4af",
          );
        }
      } else
        u.progress > 0 &&
          ((u.progress = Math.max(0, u.progress - (r === u.owner ? 8 : 2) * i)),
          u.progress === 0 && (u.capBy = -1));
    }
  }
  waves(i) {
    if (((this.waveT -= i), this.waveT > 0)) return;
    (this.wave++, (this.waveT = Math.max(28, 58 - this.wave * 2.2)));
    const u = this.wave,
      c = 3 + Math.floor(u * 1.7),
      o = ["inf", "inf"];
    (u >= 2 && o.push("mech", "recon"),
      u >= 3 && o.push("armor"),
      u >= 4 && o.push("at", "inf"),
      u >= 5 && o.push("ltank", "ranger"),
      u >= 6 && o.push("art", "armor"),
      u >= 8 && o.push("bomber", "mlrs"));
    const r = this.nodes[1],
      h = [];
    for (let v = 0; v < c; v++)
      h.push(this.spawn(1, o[Math.floor(this.rand() * o.length)], r.x, r.y));
    const y = this.nodes[0];
    (this.orderMove(
      h.filter((v) => v.type !== "recon"),
      y.x,
      y.y,
      "amove",
    ),
      this.orderMove(
        h.filter((v) => v.type === "recon"),
        y.x,
        y.y,
        "amove",
      ),
      this.log(`Wave ${u}: ${c} divisions advancing!`, "#fda4af"));
  }
  los(i, u, c, o) {
    const r = c - i,
      h = o - u,
      y = Math.max(Math.abs(r), Math.abs(h));
    for (let v = 1; v < y; v++) {
      const p = Math.round(i + (r * v) / y),
        A = Math.round(u + (h * v) / y);
      if (this.terrain[A * MAP_W + p] === TER.Peak) return !1;
    }
    return !0;
  }
  tickVis() {
    const i = 1 - 0.4 * this.night,
      u = this.weather === 2 ? 0.85 : 1;
    for (const c of [0, 1]) {
      const o = this.vis[c],
        r = this.explored[c];
      o.fill(0);
      const h = (y, v, p, A) => {
        const M = Math.ceil(p);
        for (let b = Math.max(0, v - M); b <= Math.min(MAP_H - 1, v + M); b++)
          for (
            let k = Math.max(0, y - M);
            k <= Math.min(MAP_W - 1, y + M);
            k++
          ) {
            const V = k - y,
              L = b - v;
            if (V * V + L * L > p * p) continue;
            const I = b * MAP_W + k;
            o[I] !== 2 && ((!A && !this.los(y, v, k, b)) || (o[I] = 2));
          }
      };
      for (const y of this.units) {
        if (y.owner !== c) continue;
        const v = y.type === "recon";
        h(
          (y.x / TILE) | 0,
          (y.y / TILE) | 0,
          (UNITS[y.type].sight * (v ? 1 : i * u)) / TILE,
          v,
        );
      }
      for (const y of this.nodes)
        y.owner === c && y.building <= 0 && h(y.tx, y.ty, 7, !1);
      for (let y = 0; y < NTILES; y++)
        o[y] === 2 ? (r[y] = 1) : r[y] && (o[y] = 1);
    }
    for (const c of this.units) {
      const o = this.tileOf(c.x, c.y);
      for (const r of [0, 1]) {
        if (c.owner === r) {
          c.seen[r] = !0;
          continue;
        }
        let h = this.vis[r][o] === 2;
        if (h && this.terrain[o] === TER.Forest && c.revealed < this.time) {
          let y = !1;
          (this.near(c.x, c.y, 120, (v) => {
            if (y || v.owner !== r || v.hp <= 0) return;
            const p = Math.hypot(v.x - c.x, v.y - c.y);
            (p < 45 || (v.type === "recon" && p < 120)) && (y = !0);
          }),
            (h = y));
        }
        c.seen[r] = h;
      }
    }
    this.visVer++;
  }
  splat(i, u, c, o, r) {
    const h = Math.ceil(o);
    for (let y = Math.max(0, c - h); y <= Math.min(MAP_H - 1, c + h); y++)
      for (let v = Math.max(0, u - h); v <= Math.min(MAP_W - 1, u + h); v++) {
        const p = Math.hypot(v - u, y - c);
        p < o && (i[y * MAP_W + v] += r * (1 - p / o));
      }
  }
  supplyRange(i) {
    return i.type === "depot"
      ? NODE_DEF.depot.range
      : (i.capital ? NODE_DEF.capital.range : NODE_DEF.city.range) *
          RANGE_LEVEL[i.level];
  }
  tickInfluence() {
    for (const u of [0, 1]) this.inf[u].fill(0);
    for (const u of this.nodes)
      u.owner >= 0 &&
        u.building <= 0 &&
        this.splat(
          this.inf[u.owner],
          u.tx,
          u.ty,
          9,
          u.type === "city" ? 3 : u.type === "depot" ? 2 : 1.2,
        );
    for (const u of this.units)
      this.splat(
        this.inf[u.owner],
        (u.x / TILE) | 0,
        (u.y / TILE) | 0,
        4,
        UNITS[u.type].power,
      );
    for (let u = 0; u < NTILES; u++) {
      const c = this.inf[0][u],
        o = this.inf[1][u];
      ((this.ctl[u] = c > o + 0.15 ? 0 : o > c + 0.15 ? 1 : -1),
        (this.blockCache[0][u] = o > c + 0.15 ? 1 : 0),
        (this.blockCache[1][u] = c > o + 0.15 ? 1 : 0));
    }
    this.ctlVer++;
    const i = [
      [1, 0, 1],
      [-1, 0, 1],
      [0, 1, 1],
      [0, -1, 1],
      [1, 1, 1.41],
      [1, -1, 1.41],
      [-1, 1, 1.41],
      [-1, -1, 1.41],
    ];
    for (const u of [0, 1]) {
      const c = this.supply[u],
        o = this.blockCache[u];
      c.fill(0);
      for (const r of this.nodes) {
        if (r.owner !== u || r.building > 0 || r.type === "mine") continue;
        const h = this.supplyRange(r);
        this.stampCtr++;
        const y = this.stampCtr,
          v = [r.ti];
        ((this.sd[r.ti] = 0), (this.sStamp[r.ti] = y), (c[r.ti] = 1));
        for (let p = 0; p < v.length; p++) {
          const A = v[p],
            M = A % MAP_W,
            b = (A / MAP_W) | 0;
          for (const [k, V, L] of i) {
            const I = M + k,
              le = b + V;
            if (I < 0 || le < 0 || I >= MAP_W || le >= MAP_H) continue;
            const ee = le * MAP_W + I;
            if (
              isBlocked(this.terrain[ee]) ||
              o[ee] ||
              (k !== 0 &&
                V !== 0 &&
                (isBlocked(this.terrain[b * MAP_W + I]) ||
                  isBlocked(this.terrain[le * MAP_W + M])))
            )
              continue;
            const F = this.sd[A] + L * (this.rail[ee] ? 0.4 : 1);
            F > h ||
              (this.sStamp[ee] === y && this.sd[ee] <= F) ||
              ((this.sStamp[ee] = y),
              (this.sd[ee] = F),
              (c[ee] = 1),
              v.push(ee));
          }
        }
      }
    }
    for (const u of this.units) {
      if (this.mode === "avalanche" && u.owner === 1) {
        u.supplied = !0;
        continue;
      }
      const c = this.supply[u.owner],
        o = (u.x / TILE) | 0,
        r = (u.y / TILE) | 0;
      let h = !1;
      for (let v = -1; v <= 1 && !h; v++)
        for (let p = -1; p <= 1; p++) {
          const A = o + p,
            M = r + v;
          if (A >= 0 && M >= 0 && A < MAP_W && M < MAP_H && c[M * MAP_W + A]) {
            h = !0;
            break;
          }
        }
      u.supplied = h;
      let y = 1 / 0;
      u.supSrc = -1;
      for (const v of this.nodes) {
        if (v.owner !== u.owner || v.building > 0 || v.type === "mine")
          continue;
        const p = Math.hypot(v.x - u.x, v.y - u.y);
        p < y && ((y = p), (u.supSrc = v.id));
      }
    }
  }
  tickUnitSlow() {
    const i = [[], []];
    for (const u of this.units)
      u.type === "hq" && u.hp > 0 && i[u.owner].push(u);
    for (const u of this.units) {
      let c = 0,
        o = 0,
        r = 1 / 0;
      (this.near(u.x, u.y, 130, (h) => {
        if (h === u || h.hp <= 0) return;
        const y = Math.hypot(h.x - u.x, h.y - u.y);
        if (h.owner === u.owner) y < 34 && UNITS[h.type].dps > 5 && c++;
        else {
          if (!h.seen[u.owner]) return;
          (y < 60 && o++, y < r && (r = y));
        }
      }),
        (u.friendN = c),
        (u.enemyN = o),
        (u.front = r < 130),
        (u.aura = 1));
      for (const h of i[u.owner])
        if (h !== u && Math.hypot(h.x - u.x, h.y - u.y) < 80) {
          u.aura = 1.15;
          break;
        }
      ((u.anchored = u.type === "hq" || u.aura > 1),
        (u.garr = 0),
        (u.healMult = u.aura > 1 ? 3 : 1));
      for (const h of this.nodes) {
        if (h.type !== "city" || h.owner !== u.owner || h.building > 0)
          continue;
        const y = Math.hypot(h.x - u.x, h.y - u.y);
        (y < 48 && (u.garr = Math.max(u.garr, GARR[h.level])),
          y < 55 &&
            (u.healMult = Math.max(u.healMult, 3 * (h.workshop ? 2 : 1))));
      }
    }
  }
  acquire(i, u) {
    const c = UNITS[i.type],
      o = c.range * (i.type === "art" ? this.artRange : 1),
      r = u ? Math.max(o, c.sight * 0.9) : o;
    let h = -1,
      y = 1 / 0;
    (this.near(i.x, i.y, r + 8, (v) => {
      if (v.owner === i.owner || v.hp <= 0 || !v.seen[i.owner]) return;
      const p = Math.hypot(v.x - i.x, v.y - i.y);
      if (p > r + UNITS[v.type].r || (i.type === "art" && p < 50)) return;
      let A = p + (p > o ? 100 : 0);
      (COUNTER[i.type][v.type] >= 1.5 && (A -= 25),
        v.type === "art" && (A -= 12),
        A < y && ((y = A), (h = v.id)));
    }),
      (i.target = h));
  }
  updateUnit(i, u) {
    const c = UNITS[i.type],
      o = this.time;
    if (c.static) {
      if (this.updateStatic(i, u)) return;
    } else this.tickAbilities(i, u);
    ((i.dmgTimer -= u),
      i.dmgTimer <= 0 && (i.dmgAcc = 0),
      (i.suppressed = Math.max(0, i.suppressed - u)),
      (i.dashT = Math.max(0, i.dashT - u)),
      (i.dashCd = Math.max(0, i.dashCd - u)),
      (i.fxT -= u),
      i.supplied
        ? ((i.unsupT = Math.max(0, i.unsupT - u * 2)),
          (i.morale = Math.min(100, i.morale + 3 * u)))
        : (i.unsupT += u));
    const r = i.unsupT - 8;
    let h = 1;
    if (
      (r > 0 && (h *= 0.75),
      r > 10 && (i.morale = Math.max(0, i.morale - 4 * u)),
      r > 30 && (i.hp -= i.maxHp * 0.012 * u),
      this.res[i.owner].shortage && (h *= 0.85),
      i.hp <= 0)
    ) {
      this.stats[1 - i.owner].kills++;
      return;
    }
    if (
      (i.supplied &&
        r <= 0 &&
        o - i.lastCombat > 4 &&
        i.hp < i.maxHp &&
        (i.hp = Math.min(i.maxHp, i.hp + i.maxHp * 0.006 * i.healMult * u)),
      i.work)
    ) {
      ((i.work.t -= u),
        i.work.t <= 0 && this.finishWork(i),
        this.separate(i, u));
      return;
    }
    i.tgtT -= u;
    const v =
      CHASERS.has(i.type) &&
      i.stance !== "def" &&
      !i.cycling &&
      i.suppressed <= 0 &&
      (i.mode === "amove" || i.mode === "idle");
    let p = i.target >= 0 ? this.byId.get(i.target) : void 0;
    (p && (p.hp <= 0 || !p.seen[i.owner]) && ((p = void 0), (i.target = -1)),
      (i.tgtT <= 0 || !p) &&
        i.tgtT <= 0 &&
        ((i.tgtT = 0.2 + this.rand() * 0.1),
        this.acquire(i, v),
        (p = i.target >= 0 ? this.byId.get(i.target) : void 0)));
    const A = c.range * (isArt(i.type) ? this.artRange : 1) * this.rngMul[i.owner],
      M = p ? Math.hypot(p.x - i.x, p.y - i.y) : 1 / 0;
    let b = 0,
      k = 0,
      V = !1,
      L = 1;
    if (i.suppressed > 0 && !i.anchored) {
      const ee = this.nearestOwnNode(i.owner, i.x, i.y);
      if (ee) {
        const F = this.guide(i, this.getField(ee.ti), ee.x, ee.y);
        ((b = F[0]), (k = F[1]), (V = !0), (L = 0.85));
      }
    } else if (i.cycling) {
      const ee = this.guide(i, i.field, i.ownX, i.ownY);
      if (Math.hypot(i.ownX - i.x, i.ownY - i.y) <= i.arriveR + 4) {
        if (((b = 0), (k = 0), i.hp > i.maxHp * 0.85)) {
          i.cycling = !1;
          const F = i.returnTo;
          ((i.returnTo = null),
            F ? this.orderMove([i], F.x, F.y, F.mode) : this.orderStop([i]));
        }
      } else ((b = ee[0]), (k = ee[1]), (V = !0));
    } else if (i.mode === "move" || i.mode === "amove") {
      if (i.mode === "amove" && p && M <= A * 0.9) V = !1;
      else if (i.mode === "amove" && p && v)
        ((b = (p.x - i.x) / M), (k = (p.y - i.y) / M), (V = !0));
      else if (Math.hypot(i.ownX - i.x, i.ownY - i.y) <= i.arriveR)
        this.arrive(i);
      else {
        const ee = this.guide(i, i.field, i.ownX, i.ownY);
        ((b = ee[0]), (k = ee[1]), (V = !0));
      }
    } else if (i.mode === "idle") {
      if (
        p &&
        v &&
        Math.hypot(p.x - i.anchorX, p.y - i.anchorY) < 170 &&
        M > A * 0.85
      )
        ((b = (p.x - i.x) / M), (k = (p.y - i.y) / M), (V = !0));
      else if (!p) {
        const ee = Math.hypot(i.anchorX - i.x, i.anchorY - i.y);
        ee > 12 &&
          !isArt(i.type) &&
          ((b = (i.anchorX - i.x) / ee),
          (k = (i.anchorY - i.y) / ee),
          (V = !0),
          (L = 0.8));
      }
    }
    const I = !!p && M <= A && !(isArt(i.type) && M < (c.minRange || 50));
    isArt(i.type) &&
      (I && !V
        ? (i.rootT = Math.min(c.rootTime || 2, i.rootT + u))
        : V
          ? ((i.rootT = Math.max(0, i.rootT - u)), i.rootT > 0 && (V = !1))
          : (i.rootT = Math.max(0, i.rootT - u * 0.2)));
    const le = this.tileOf(i.x, i.y);
    if (V) {
      let ee =
        c.speed *
        speedMult(i.type, this.terrain[le], this.mud, this.road[le]) *
        h *
        L *
        this.speedMod(i, le);
      if (
        (i.dashT > 0 && (ee *= 1.4),
        (ee *= i.aura),
        (i.inTrap = !1),
        i.type === "armor" || i.type === "mech" || i.type === "at")
      ) {
        for (const K of this.traps)
          if (K.owner !== i.owner && Math.hypot(K.x - i.x, K.y - i.y) < 20) {
            ((ee *= 0.1), (i.inTrap = !0));
            break;
          }
      }
      const F = Math.hypot(b, k) || 1;
      ((b /= F),
        (k /= F),
        (i.hx += (b - i.hx) * Math.min(1, u * 8)),
        (i.hy += (k - i.hy) * Math.min(1, u * 8)));
      const W = i.x + b * ee * u,
        _ = i.y + k * ee * u;
      (this.pass(i, W, _)
        ? ((i.x = W), (i.y = _))
        : this.pass(i, W, i.y)
          ? (i.x = W)
          : this.pass(i, i.x, _) && (i.y = _),
        (i.vx = b * ee),
        (i.vy = k * ee));
    } else if (((i.vx = 0), (i.vy = 0), p)) {
      const ee = M || 1;
      ((i.hx += ((p.x - i.x) / ee - i.hx) * Math.min(1, u * 6)),
        (i.hy += ((p.y - i.y) / ee - i.hy) * Math.min(1, u * 6)));
    }
    if ((this.separate(i, u), p && I && (!isArt(i.type) || i.rootT >= (c.rootTime || 2)))) {
      ((i.lastCombat = o), (i.revealed = o + 2.5));
      const ee = this.dmgFactor(i, p);
      let F = c.dps;
      if (p.type === "armor") {
        const W = i.x - p.x,
          _ = i.y - p.y,
          K = Math.hypot(W, _) || 1;
        (W / K) * p.hx + (_ / K) * p.hy > 0.5 &&
          (F = Math.max(F * 0.15, F - 2));
      }
      if (isArt(i.type)) {
        if (((i.shellCd -= u), i.shellCd <= 0)) {
          i.shellCd = c.shellCd || 1.6;
          const W = p.x,
            _ = p.y;
          (this.fx.push({
            k: "boom",
            x: W,
            y: _,
            x2: i.x,
            y2: i.y,
            t: 0.5,
            max: 0.5,
            c: i.owner + 2,
          }),
            this.near(W, _, (c.splash || 26) + 6, (K) => {
              if (K.owner === i.owner || K.hp <= 0) return;
              const P = Math.hypot(K.x - W, K.y - _);
              P > (c.splash || 26) + UNITS[K.type].r ||
                this.hurt(
                  i,
                  K,
                  F *
                    (c.shellMul || 1.6) *
                    this.dmgFactor(i, K) *
                    (1 - 0.5 * Math.min(1, P / ((c.splash || 26) + 4))),
                );
            }));
        }
      } else
        (this.hurt(i, p, F * u * ee),
          i.fxT <= 0 &&
            this.fx.length < 260 &&
            ((i.fxT = 0.28 + this.rand() * 0.2),
            this.fx.push({
              k: "line",
              x: i.x,
              y: i.y,
              x2: p.x,
              y2: p.y,
              t: 0.12,
              max: 0.12,
              c: i.owner,
            })));
    }
  }
  arrive(i) {
    if (i.next) {
      const u = i.next;
      ((i.next = null), this.orderMove([i], u.x, u.y, u.mode));
      return;
    }
    ((i.mode = "idle"), (i.field = null), (i.anchorX = i.x), (i.anchorY = i.y));
  }
  guide(i, u, c, o) {
    const r = Math.hypot(c - i.x, o - i.y) || 1,
      h = [(c - i.x) / r, (o - i.y) / r];
    if (!u || r < TILE * 1.8) return h;
    const y = this.tileOf(i.x, i.y);
    if (u.cost[y] === 1 / 0) return h;
    const v = u.dx[y],
      p = u.dy[y];
    if (v === 0 && p === 0) return h;
    const A = ((y % MAP_W) + v + 0.5) * TILE,
      M = (((y / MAP_W) | 0) + p + 0.5) * TILE,
      b = Math.hypot(A - i.x, M - i.y) || 1;
    return [(A - i.x) / b, (M - i.y) / b];
  }
  separate(i, u) {
    if (UNITS[i.type].static) return;
    let c = 0,
      o = 0;
    const r = UNITS[i.type].r;
    if (
      (this.near(i.x, i.y, 14, (h) => {
        if (h === i || h.hp <= 0) return;
        const y = i.x - h.x,
          v = i.y - h.y,
          p = y * y + v * v,
          A = (r + UNITS[h.type].r) * 1.35;
        if (p >= A * A) return;
        const M = Math.sqrt(p) || 0.01,
          b = (A - M) / A;
        ((c += (y / M) * b),
          (o += (v / M) * b),
          M < 0.02 && ((c += Math.random() - 0.5), (o += Math.random() - 0.5)));
      }),
      c || o)
    ) {
      const h = i.x + c * 60 * u,
        y = i.y + o * 60 * u;
      this.pass(i, h, y) && ((i.x = h), (i.y = y));
    }
  }
}
export { World };
