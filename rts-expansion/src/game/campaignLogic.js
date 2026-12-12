// @ts-nocheck
// ---------------------------------------------------------------------------
// Global campaign – pure state logic (map, economy, AI faction, battle glue)
// ---------------------------------------------------------------------------
import { UNITS, UNIT_TYPES, TECHS, TECH_IDS } from "./data";

const SAVE_KEY = "wod-campaign-v1";
const N = 12; // base regions per half

// ---- theatre map: 12 western regions mirrored to 12 eastern ones --------------
const BASE = [
  // name, mirror name, x, y, kind, mirrorKind, biome, mirrorBiome, income {ic,rm,fu}, mirrorIncome, def, note
  ["Port Azure", "Crimson Citadel", 80, 300, "capital", "capital", "urban", "urban", { ic: 6, rm: 1, fu: 1 }, { ic: 5, rm: 2, fu: 2 }, 4],
  ["Northreach", "Ashen Ridge", 170, 140, "mine", "mine", "mountain", "mountain", { ic: 1, rm: 2, fu: 0 }, { ic: 1, rm: 3, fu: 0 }, 2],
  ["Foundry Vale", "Black Derricks", 190, 300, "industrial", "oil", "urban", "temperate", { ic: 5, rm: 1, fu: 0 }, { ic: 1, rm: 1, fu: 4 }, 3],
  ["Southfields", "Bleakmoor", 170, 460, "farm", "marsh", "temperate", "swamp", { ic: 3, rm: 0, fu: 0 }, { ic: 2, rm: 1, fu: 1 }, 2],
  ["Frostpeak Pass", "Ember Pass", 300, 70, "pass", "pass", "arctic", "mountain", { ic: 0, rm: 1, fu: 0 }, { ic: 0, rm: 1, fu: 0 }, 3],
  ["Greywood", "Redwood", 290, 210, "forest", "forest", "forest", "forest", { ic: 2, rm: 1, fu: 0 }, { ic: 2, rm: 1, fu: 0 }, 2],
  ["Ironford", "Cobalt Junction", 300, 330, "rail", "rail", "temperate", "temperate", { ic: 3, rm: 1, fu: 0 }, { ic: 3, rm: 1, fu: 0 }, 3],
  ["Marshhaven", "Saltreach", 290, 480, "marsh", "marsh", "swamp", "swamp", { ic: 0, rm: 1, fu: 1 }, { ic: 0, rm: 1, fu: 1 }, 2],
  ["Highgate", "Stormgate", 430, 150, "fortress", "fortress", "mountain", "mountain", { ic: 2, rm: 1, fu: 0 }, { ic: 2, rm: 1, fu: 0 }, 5],
  ["Millbrook", "Harrowfield", 430, 270, "farm", "farm", "temperate", "temperate", { ic: 3, rm: 0, fu: 0 }, { ic: 3, rm: 0, fu: 0 }, 3],
  ["Cinderfall", "Slagheap", 430, 390, "industrial", "industrial", "urban", "urban", { ic: 4, rm: 2, fu: 0 }, { ic: 4, rm: 2, fu: 0 }, 3],
  ["Saltmarsh", "Tarpits", 420, 520, "oil", "oil", "swamp", "swamp", { ic: 0, rm: 1, fu: 3 }, { ic: 0, rm: 1, fu: 3 }, 3],
];
const BASE_LINKS = [
  [0, 1], [0, 2], [0, 3], [1, 2], [2, 3], [1, 4], [1, 5], [2, 5], [2, 6], [3, 7], [2, 7], [5, 6], [6, 7], [4, 5],
  [4, 8], [5, 8], [5, 9], [6, 9], [6, 10], [7, 10], [7, 11], [8, 9], [9, 10], [10, 11],
];
const CROSS = [[8, 23], [8, 22], [9, 22], [9, 21], [10, 21], [10, 20], [11, 20]];

export const REGIONS = [];
for (let k = 0; k < N; k++) {
  const b = BASE[k];
  REGIONS[k] = { id: k, name: b[0], x: b[2], y: b[3], kind: b[4], biome: b[6], inc: b[8], def: b[10], half: "blue" };
}
for (let k = 0; k < N; k++) {
  const b = BASE[k];
  REGIONS[k + N] = { id: k + N, name: b[1], x: 1000 - b[2], y: 600 - b[3], kind: b[5], biome: b[7], inc: b[9], def: b[10], half: "red" };
}
export const LINKS = [...BASE_LINKS, ...BASE_LINKS.map(([a, b]) => [a + N, b + N]), ...CROSS];
export const ADJ = REGIONS.map(() => []);
for (const [a, b] of LINKS) {
  ADJ[a].push(b);
  ADJ[b].push(a);
}
export const CAPITAL = { blue: 0, red: N };
export const KIND_ICON = { capital: "★", industrial: "⚙", oil: "◉", mine: "▲", farm: "▦", pass: "⌃", forest: "♣", rail: "╪", fortress: "♜", marsh: "≈" };
export const KIND_NAME = {
  capital: "Capital", industrial: "Industrial district", oil: "Oil field", mine: "Mining region", farm: "Farmland (supply)",
  pass: "Mountain pass (chokepoint)", forest: "Forest", rail: "Rail junction (+1 infantry / turn)", fortress: "Fortress (chokepoint)", marsh: "Marshland",
};
export const FACTIONS = {
  blue: {
    name: "Azure Federation", color: "#39d0ff", tag: "Industrial doctrine",
    perk: "+15% IC income. Starts with Logistics Corps doctrine and an infantry-heavy reserve.",
    goal: "Break the Stormgate fortress, then drive east along the Ironford rail line to storm the Crimson Citadel.",
    start: [0, 1, 2, 3], reserves: { inf: 8, ranger: 2, recon: 1, mech: 2, at: 2, eng: 1 }, tech: ["logistics"], treasury: { ic: 620, rm: 150, fu: 80 },
  },
  red: {
    name: "Crimson Dominion", color: "#ff5470", tag: "Iron doctrine",
    perk: "+20% RM and +25% fuel income. Begins with armor and artillery in reserve and the Black Derricks oil field.",
    goal: "Secure the oil of the Tarpits and Black Derricks, crush Highgate and march on Port Azure.",
    start: [12, 13, 14, 15], reserves: { inf: 6, mech: 2, armor: 1, at: 2, art: 1, recon: 1, eng: 1 }, tech: [], treasury: { ic: 520, rm: 220, fu: 150 },
  },
};
export const FACTION_MULT = { blue: { ic: 1.15 }, red: { rm: 1.2, fu: 1.25 } };
const other = (f) => (f === "blue" ? "red" : "blue");
export { other };
const DIFF = [
  { name: "Recruit", tier: 0, income: 0.8 },
  { name: "Commander", tier: 1, income: 1 },
  { name: "General", tier: 2, income: 1.1 },
  { name: "Grandmaster", tier: 3, income: 1.25 },
];
export { DIFF };

const val = (t) => UNITS[t].ic + UNITS[t].rm * 1.5 + UNITS[t].fu * 1.5;
export const forceValue = (f) => Object.entries(f).reduce((a, [t, n]) => a + val(t) * n, 0);
export const forceCount = (f) => Object.values(f).reduce((a, n) => a + n, 0);

const POOLS = {
  blue: [["inf", 0.32], ["ranger", 0.14], ["at", 0.12], ["art", 0.08], ["mech", 0.1], ["recon", 0.04], ["aa", 0.06], ["ltank", 0.07], ["eng", 0.03], ["armor", 0.04]],
  red: [["inf", 0.26], ["mech", 0.14], ["armor", 0.1], ["ltank", 0.1], ["at", 0.1], ["art", 0.1], ["mlrs", 0.04], ["recon", 0.04], ["bomber", 0.04], ["aa", 0.04], ["ranger", 0.04]],
  neutral: [["inf", 0.55], ["ranger", 0.1], ["at", 0.12], ["mech", 0.1], ["art", 0.05], ["recon", 0.04], ["eng", 0.04]],
};
export function makeForce(points, kind) {
  let budget = points * 110;
  const out = {};
  const pool = POOLS[kind];
  for (let g = 0; g < 120 && budget > 45; g++) {
    let r = Math.random(),
      t = pool[0][0];
    for (const [id, w] of pool) {
      r -= w;
      if (r <= 0) {
        t = id;
        break;
      }
    }
    const c = val(t);
    if (c > budget) continue;
    out[t] = (out[t] || 0) + 1;
    budget -= c;
  }
  if (!forceCount(out)) out.inf = 2;
  return out;
}

// ---- helpers ----------------------------------------------------------------
const clone = (s) => JSON.parse(JSON.stringify(s));
const OBJECTIVES = [
  {
    id: "fortress", text: "Capture a mountain fortress (Highgate / Stormgate)",
    check: (s, f) => REGIONS.some((r) => r.kind === "fortress" && s.owner[r.id] === f && s.everCaptured[f].includes(r.id)),
    reward: { ic: 250, rm: 80, fu: 0, tech: true }, label: "+250 IC, +80 RM, free doctrine",
  },
  {
    id: "econ", text: "Blue: hold 3 industrial regions · Red: hold 3 oil regions",
    check: (s, f) => REGIONS.filter((r) => s.owner[r.id] === f && r.kind === (f === "blue" ? "industrial" : "oil")).length >= 3,
    reward: { ic: 300, rm: 100, fu: 100 }, label: "+300 IC, +100 RM, +100 FU",
  },
  {
    id: "expand", text: "Hold 9 regions at once",
    check: (s, f) => s.owner.filter((o) => o === f).length >= 9,
    reward: { ic: 200, rm: 120, fu: 50 }, label: "+200 IC, +120 RM, +50 FU",
  },
];
export { OBJECTIVES };

export function newCampaign(faction, diff) {
  const F = FACTIONS[faction],
    E = FACTIONS[other(faction)];
  const owner = REGIONS.map(() => "neutral");
  F.start.forEach((i) => (owner[i] = faction));
  E.start.forEach((i) => (owner[i] = other(faction)));
  const garrison = REGIONS.map((r) => (owner[r.id] === "neutral" ? r.def : r.id === CAPITAL[owner[r.id]] ? 4 : 2));
  const s = {
    v: 1, faction, diff, turn: 1, owner, garrison,
    fort: REGIONS.map((r) => (r.id === CAPITAL.blue || r.id === CAPITAL.red ? 1 : 0)),
    factory: REGIONS.map(() => 0), rail: REGIONS.map(() => 0),
    treasury: { ...F.treasury }, reserves: { ...F.reserves }, tech: [...F.tech],
    foe: { treasury: { ...E.treasury }, pool: 7, tech: [], fortSpent: 0 },
    attacksLeft: 2, pending: null, over: null, doneObj: [], everCaptured: { blue: [], red: [] },
    stats: { battles: 0, won: 0, lost: 0, captured: 0, auto: 0 },
    log: [{ t: 1, msg: `${F.name} mobilises. ${F.goal}`, c: F.color }],
    battles: 0,
  };
  return s;
}

export const loadCampaign = () => {
  try {
    const t = localStorage.getItem(SAVE_KEY);
    return t ? JSON.parse(t) : null;
  } catch {
    return null;
  }
};
export const saveCampaign = (s) => {
  try {
    s ? localStorage.setItem(SAVE_KEY, JSON.stringify(s)) : localStorage.removeItem(SAVE_KEY);
  } catch {}
};

const owned = (s, f) => REGIONS.filter((r) => s.owner[r.id] === f);
export const ownedIds = owned;
export const reserveCap = (s, f = s.faction) => 24 + 3 * owned(s, f).length;

// regions connected to the capital through owned territory
export function connected(s, f) {
  const seen = new Set();
  const cap = CAPITAL[f];
  if (s.owner[cap] !== f) return seen;
  const q = [cap];
  seen.add(cap);
  while (q.length) {
    const c = q.pop();
    for (const n of ADJ[c]) if (s.owner[n] === f && !seen.has(n)) (seen.add(n), q.push(n));
  }
  return seen;
}
export function incomeOf(s, f) {
  const conn = connected(s, f);
  const m = FACTION_MULT[f] || {};
  const out = { ic: 0, rm: 0, fu: 0 };
  for (const r of owned(s, f)) {
    const k = conn.has(r.id) ? 1 : 0.4;
    const rail = 1 + 0.25 * s.rail[r.id];
    out.ic += (r.inc.ic * 12 * rail + s.factory[r.id] * 28) * k;
    out.rm += r.inc.rm * 6 * k * rail;
    out.fu += r.inc.fu * 6 * k * rail;
  }
  out.ic *= m.ic || 1;
  out.rm *= m.rm || 1;
  out.fu *= m.fu || 1;
  return out;
}
export function upkeepOf(s) {
  const n = forceCount(s.reserves);
  const forts = s.fort.reduce((a, b, i) => a + (s.owner[i] === s.faction ? b : 0), 0);
  return { ic: Math.round(n * 0.7 + forts * 6) };
}
export const logPush = (s, msg, c = "#cbd5e1") => {
  s.log.unshift({ t: s.turn, msg, c });
  if (s.log.length > 60) s.log.pop();
};

// ---- player economy actions -------------------------------------------------
const pay = (s, c) => {
  if (s.treasury.ic < (c.ic || 0) || s.treasury.rm < (c.rm || 0) || s.treasury.fu < (c.fu || 0)) return false;
  s.treasury.ic -= c.ic || 0;
  s.treasury.rm -= c.rm || 0;
  s.treasury.fu -= c.fu || 0;
  return true;
};
export const canPay = (s, c) => s.treasury.ic >= (c.ic || 0) && s.treasury.rm >= (c.rm || 0) && s.treasury.fu >= (c.fu || 0);
export const IMPROVE = {
  fort: { name: "Fortify", cost: (s, id) => ({ ic: 90 + 90 * s.fort[id], rm: 20 + 20 * s.fort[id] }), max: 3, desc: "+1 fortification level: more trenches, bunkers, barricades & mines in battle, stronger garrison. −6 IC upkeep/level." },
  factory: { name: "Factory", cost: () => ({ ic: 160, rm: 40 }), max: 1, desc: "+28 IC per turn (×faction bonus)." },
  rail: { name: "Railway", cost: () => ({ ic: 130, rm: 30 }), max: 1, desc: "+25% region income. Rails also speed units and stretch supply in battle." },
  garrison: { name: "Raise garrison", cost: () => ({ ic: 70, rm: 0 }), max: 8, desc: "+1 garrison strength (defends against raids; used as defenders when attacked)." },
};
export function improve(s0, id, what) {
  const s = clone(s0);
  if (s.owner[id] !== s.faction) return s0;
  const I = IMPROVE[what];
  const lvl = what === "garrison" ? s.garrison[id] : s[what][id];
  if (lvl >= I.max) return s0;
  if (!pay(s, I.cost(s, id))) return s0;
  what === "garrison" ? s.garrison[id]++ : s[what][id]++;
  logPush(s, `${REGIONS[id].name}: ${I.name} complete.`, "#86efac");
  return s;
}
export function recruit(s0, type, n = 1) {
  const s = clone(s0);
  const d = UNITS[type];
  for (let k = 0; k < n; k++) {
    if (forceCount(s.reserves) >= reserveCap(s)) break;
    if (type === "hq" && (s.reserves.hq || 0) >= 1) break;
    if (!pay(s, { ic: d.ic, rm: d.rm, fu: d.fu })) break;
    s.reserves[type] = (s.reserves[type] || 0) + 1;
  }
  return s;
}
export function buyTech(s0, id) {
  const s = clone(s0);
  if (s.tech.includes(id)) return s0;
  if (!pay(s, TECHS[id].cost)) return s0;
  s.tech.push(id);
  logPush(s, `Doctrine adopted: ${TECHS[id].name}`, "#86efac");
  return s;
}

// ---- battle preparation -----------------------------------------------------
export const DEPLOY_CAP = 36;
export function deployForce(reserves) {
  const types = Object.keys(reserves)
    .filter((t) => reserves[t] > 0)
    .sort((a, b) => val(b) - val(a));
  const dep = {};
  let n = 0;
  // round-robin so the deployed army keeps variety
  let again = true;
  while (n < DEPLOY_CAP && again) {
    again = false;
    for (const t of types) {
      if (n >= DEPLOY_CAP) break;
      if ((dep[t] || 0) < reserves[t]) {
        dep[t] = (dep[t] || 0) + 1;
        n++;
        again = true;
      }
    }
  }
  if (forceCount(dep) < 4) dep.inf = (dep.inf || 0) + (4 - forceCount(dep)); // emergency militia
  return dep;
}
const tierFor = (s, region, kind) => {
  const base = DIFF[s.diff].tier;
  let t = base + (region.def >= 5 ? 1 : 0) + (s.garrison[region.id] >= 7 ? 1 : 0) - (s.owner[region.id] === "neutral" ? 1 : 0);
  return Math.max(0, Math.min(3, t));
};
const regionSeed = (r) => 1 + ((r.id * 977 + Math.floor(Math.random() * 8000) + 11) % 9990);

// kind: 'attack' (player attacks region id) | 'defend' (AI attacks the player's region, ctx has force)
export function prepareBattle(s, kind, id, from, aiForce) {
  const r = REGIONS[id],
    me = s.faction,
    foe = other(me);
  const dep = deployForce(s.reserves);
  const commit = { ic: Math.min(s.treasury.ic, 380), rm: Math.min(s.treasury.rm, 130), fu: Math.min(s.treasury.fu, 90) };
  let enemyForce, fort0 = 0, fort1 = 0, tier, timeLimit, defender, title;
  if (kind === "attack") {
    const g = s.garrison[id] + (s.owner[id] === "neutral" ? 0 : 1);
    enemyForce = makeForce(g * 1.6, s.owner[id] === "neutral" ? "neutral" : foe);
    fort1 = s.owner[id] === "neutral" ? (r.def >= 5 ? 2 : r.def >= 3 ? 1 : 0) : s.fort[id];
    tier = tierFor(s, r);
    timeLimit = 1500;
    defender = 1;
    title = `Offensive · ${r.name}`;
  } else {
    enemyForce = aiForce;
    fort0 = s.fort[id];
    tier = Math.max(0, Math.min(3, DIFF[s.diff].tier));
    timeLimit = 780;
    defender = 0;
    title = `Defence · ${r.name}`;
  }
  const eg = forceValue(enemyForce);
  const foeTech = tier >= 3 ? ["industry", "logistics", "plating"] : tier === 2 ? ["logistics", "plating"] : tier === 1 ? ["logistics"] : [];
  const opts = {
    campaign: true, title,
    biome: r.biome,
    forces: { 0: dep, 1: enemyForce },
    res: [
      { ic: commit.ic, rm: commit.rm, fu: commit.fu, sp: 230 },
      { ic: 80 + eg * 0.35, rm: 30 + eg * 0.1, fu: 20 + eg * 0.06, sp: 230 },
    ],
    tech: [s.tech, foeTech],
    fort: [fort0, fort1],
    levels: [kind === "defend" ? 1 + Math.min(2, fort0) : 1, kind === "attack" ? 1 + Math.min(2, fort1) : 1],
    mult: [FACTION_MULT[me] || {}, FACTION_MULT[foe] || {}],
    aiIncome: DIFF[s.diff].income,
    timeLimit, defender,
  };
  return { seed: regionSeed(r), tier, opts, ctx: { kind, id, from, dep, commit, enemyForce } };
}

// ---- results ----------------------------------------------------------------
export function applyResult(s0, ctx, summary, auto = false) {
  const s = clone(s0);
  const me = s.faction,
    foe = other(me),
    r = REGIONS[ctx.id];
  const won = summary.winner === 0;
  // deployed units leave the reserve; survivors return (half if routed)
  for (const [t, n] of Object.entries(ctx.dep)) s.reserves[t] = Math.max(0, (s.reserves[t] || 0) - n);
  for (const [t, n] of Object.entries(summary.survivors)) {
    const back = won ? n : Math.floor(n * 0.5);
    if (back) s.reserves[t] = (s.reserves[t] || 0) + back;
  }
  for (const t of Object.keys(s.reserves)) if (!s.reserves[t]) delete s.reserves[t];
  // trim to cap (disband cheapest)
  while (forceCount(s.reserves) > reserveCap(s) + 6) {
    const t = Object.keys(s.reserves).sort((a, b) => val(a) - val(b))[0];
    s.reserves[t]--;
    if (!s.reserves[t]) delete s.reserves[t];
  }
  // resources: spent battle funds are gone, leftovers return
  const keep = won ? 1 : 0.6;
  s.treasury.ic = Math.max(0, s.treasury.ic - ctx.commit.ic + summary.res.ic * keep);
  s.treasury.rm = Math.max(0, s.treasury.rm - ctx.commit.rm + summary.res.rm * keep);
  s.treasury.fu = Math.max(0, s.treasury.fu - ctx.commit.fu + summary.res.fu * keep);
  s.stats.battles++;
  if (auto) s.stats.auto++;
  const ecost = Math.max(2, Math.round(forceValue(ctx.enemyForce) / 110));
  if (ctx.kind === "attack") {
    s.attacksLeft = Math.max(0, s.attacksLeft - 1);
    if (won) {
      const prev = s.owner[ctx.id];
      s.owner[ctx.id] = me;
      s.garrison[ctx.id] = 1;
      s.fort[ctx.id] = Math.max(0, s.fort[ctx.id] - 1);
      s.stats.won++;
      s.stats.captured++;
      if (!s.everCaptured[me].includes(ctx.id)) s.everCaptured[me].push(ctx.id);
      if (prev === foe) s.foe.pool = Math.max(0, s.foe.pool - ecost * 0.4);
      logPush(s, `Victory at ${r.name}${auto ? " (auto-resolved)" : ""}. Region captured.`, "#7dd3fc");
    } else {
      s.stats.lost++;
      s.garrison[ctx.id] = Math.max(1, s.garrison[ctx.id] - 1);
      logPush(s, `Assault on ${r.name} failed${auto ? " (auto-resolved)" : ""}. Survivors fall back.`, "#fca5a5");
    }
  } else {
    s.pending = null;
    if (won) {
      s.stats.won++;
      s.foe.pool = Math.max(0, s.foe.pool - ecost * 0.3);
      logPush(s, `${r.name} held! The ${FACTIONS[foe].name} offensive is broken.`, "#7dd3fc");
    } else {
      s.stats.lost++;
      s.owner[ctx.id] = foe;
      s.garrison[ctx.id] = 2;
      s.fort[ctx.id] = Math.max(0, s.fort[ctx.id] - 1);
      logPush(s, `${r.name} has fallen to the ${FACTIONS[foe].name}.`, "#fda4af");
    }
  }
  return afterChange(s);
}

function afterChange(s) {
  const me = s.faction,
    foe = other(me);
  if (s.owner[CAPITAL[me]] !== me) s.over = "defeat";
  else if (s.owner[CAPITAL[foe]] === me) s.over = "victory";
  // objectives
  for (const o of OBJECTIVES) {
    if (s.doneObj.includes(o.id)) continue;
    if (o.check(s, me)) {
      s.doneObj.push(o.id);
      s.treasury.ic += o.reward.ic;
      s.treasury.rm += o.reward.rm;
      s.treasury.fu += o.reward.fu;
      if (o.reward.tech) {
        const t = TECH_IDS.find((x) => !s.tech.includes(x));
        if (t) s.tech.push(t);
      }
      logPush(s, `Objective complete: ${o.text} — ${o.label}`, "#fde68a");
    }
  }
  return s;
}

// Probabilistic battle resolution (used for auto-resolve and AI-vs-neutral)
function removeValue(f, v) {
  const out = { ...f };
  let guard = 200;
  while (v > 0 && guard-- > 0) {
    const ts = Object.keys(out).filter((t) => out[t] > 0);
    if (!ts.length) break;
    const t = ts[Math.floor(Math.random() * ts.length)];
    out[t]--;
    v -= val(t);
  }
  return out;
}
export function autoResolve(s, ctx) {
  const dep = ctx.dep;
  const r = REGIONS[ctx.id];
  const myV = forceValue(dep);
  const foeV = forceValue(ctx.enemyForce);
  let mine = myV, theirs = foeV;
  if (ctx.kind === "attack") {
    mine *= 0.85;
    theirs *= 1 + 0.2 * (s.owner[ctx.id] === "neutral" ? (r.def >= 5 ? 2 : r.def >= 3 ? 1 : 0) : s.fort[ctx.id]);
  } else mine *= 1.15 + 0.2 * s.fort[ctx.id];
  const ratio = (mine + 1) / (theirs + 1);
  const p = Math.max(0.04, Math.min(0.96, 0.5 + (ratio - 1) * 0.55));
  const won = Math.random() < p;
  const loss = won ? Math.min(0.7, 0.18 + 0.32 / Math.max(0.6, ratio)) : 0.7;
  const rest = removeValue(dep, myV * loss);
  const spent = won ? 0.35 : 0.7;
  return {
    winner: won ? 0 : 1, survivors: rest,
    res: { ic: ctx.commit.ic * (1 - spent), rm: ctx.commit.rm * (1 - spent), fu: ctx.commit.fu * (1 - spent) },
    p,
  };
}
export const winChance = (s, ctx) => {
  const r = REGIONS[ctx.id];
  let mine = forceValue(ctx.dep), theirs = forceValue(ctx.enemyForce);
  if (ctx.kind === "attack") {
    mine *= 0.85;
    theirs *= 1 + 0.2 * (s.owner[ctx.id] === "neutral" ? (r.def >= 5 ? 2 : r.def >= 3 ? 1 : 0) : s.fort[ctx.id]);
  } else mine *= 1.15 + 0.2 * s.fort[ctx.id];
  return Math.max(0.04, Math.min(0.96, 0.5 + ((mine + 1) / (theirs + 1) - 1) * 0.55));
};

export function concede(s0, id) {
  const s = clone(s0);
  const foe = other(s.faction);
  s.pending = null;
  if (id === CAPITAL[s.faction]) return s0;
  s.owner[id] = foe;
  s.garrison[id] = 2;
  s.fort[id] = Math.max(0, s.fort[id] - 1);
  logPush(s, `${REGIONS[id].name} abandoned without a fight.`, "#fda4af");
  return afterChange(s);
}

// ---- turn processing --------------------------------------------------------
export function canAttack(s, id) {
  if (s.owner[id] === s.faction) return null;
  return ADJ[id].find((n) => s.owner[n] === s.faction) ?? null;
}
export function endTurn(s0) {
  const s = clone(s0);
  const me = s.faction,
    foe = other(me);
  // player income & upkeep
  const inc = incomeOf(s, me);
  const up = upkeepOf(s);
  s.treasury.ic = Math.max(0, s.treasury.ic + inc.ic - up.ic);
  s.treasury.rm += inc.rm;
  s.treasury.fu += inc.fu;
  for (const r of owned(s, me)) if (r.kind === "rail" && forceCount(s.reserves) < reserveCap(s)) s.reserves.inf = (s.reserves.inf || 0) + 1;
  // garrisons regenerate slowly
  for (const r of owned(s, me)) if (s.garrison[r.id] < 2) s.garrison[r.id]++;
  logPush(s, `Turn ${s.turn}: +${Math.round(inc.ic)} IC (−${up.ic} upkeep), +${Math.round(inc.rm)} RM, +${Math.round(inc.fu)} FU.`, "#9bd");
  s.attacksLeft = 2;
  // ---- opposing faction
  const d = DIFF[s.diff];
  const finc = incomeOf(s, foe);
  const E = s.foe;
  E.treasury.ic += finc.ic * d.income;
  E.treasury.rm += finc.rm * d.income;
  E.treasury.fu += finc.fu * d.income;
  E.pool += (finc.ic * d.income) / 60 + 0.5;
  // fortify the front / capital
  if (E.treasury.ic > 260) {
    const front = owned(s, foe)
      .filter((r) => s.fort[r.id] < 3 && (r.id === CAPITAL[foe] || ADJ[r.id].some((n) => s.owner[n] !== foe)))
      .sort((a, b) => s.fort[a.id] - s.fort[b.id])[0];
    if (front) {
      E.treasury.ic -= 150;
      s.fort[front.id]++;
    }
  }
  // reinforce garrisons on the front
  for (const r of owned(s, foe)) {
    const front = ADJ[r.id].some((n) => s.owner[n] !== foe);
    const want = (front ? 3 : 2) + (r.id === CAPITAL[foe] ? 2 : 0) + Math.floor(s.turn / 8);
    if (s.garrison[r.id] < want && E.pool > 1.2) {
      s.garrison[r.id]++;
      E.pool -= 1;
    }
  }
  // choose an offensive (every turn after turn 2, if enough strength)
  if (s.turn >= 2 && E.pool >= 6 && !s.pending) {
    let best = null;
    for (const r of REGIONS) {
      if (s.owner[r.id] === foe) continue;
      const from = ADJ[r.id].filter((n) => s.owner[n] === foe);
      if (!from.length) continue;
      const hostile = s.owner[r.id] === me;
      const strength = s.garrison[r.id] * 1.4 + s.fort[r.id] * 1.5;
      const worth = (hostile ? 7 : 3) + (r.id === CAPITAL[me] ? 14 : 0) + r.inc.ic * 0.6 + r.inc.fu * 0.8 + (r.kind === "fortress" ? 3 : 0);
      const score = worth - strength * 0.9 + Math.random() * 2;
      if (!best || score > best.score) best = { r, from: from[0], score, hostile };
    }
    if (best && best.score > 2.5) {
      const F = Math.min(E.pool, 6 + s.turn * 0.45 + d.tier * 1.2);
      if (best.hostile) {
        E.pool -= F * 0.6;
        s.pending = { id: best.r.id, from: best.from, points: F, force: makeForce(F, foe) };
        logPush(s, `ALERT: ${FACTIONS[foe].name} forces are attacking ${best.r.name}!`, "#fda4af");
      } else {
        // expansion into neutral land
        const need = s.garrison[best.r.id] * 1.4 + 2;
        if (F > need) {
          E.pool -= need * 0.5;
          s.owner[best.r.id] = foe;
          s.garrison[best.r.id] = 2;
          logPush(s, `${FACTIONS[foe].name} annexed ${best.r.name}.`, "#fda4af");
        } else E.pool -= F * 0.2;
      }
    }
  }
  s.turn++;
  return afterChange(s);
}
export const pendingForce = (s) => (s.pending ? makeForce(s.pending.points, other(s.faction)) : null);
