// @ts-nocheck
import { useState } from "react";
import { UNITS, TECHS, TECH_IDS, STRUCT_TYPES, isArt, isStatic, WEATHER_NAMES, COLORS } from "./data";

const FORMATIONS = [
  ["spiral", "Mass"],
  ["line", "Line"],
  ["wedge", "Wedge"],
  ["column", "Column"],
];

// id, hotkey, label, which unit types can do it, cooldown field, tooltip
const ABILITIES = [
  { id: "dash", key: "D", label: "Dash", types: ["mech"], cd: "dashCd", tip: "Mechanized: +40% speed for 4s (20s cooldown)." },
  { id: "formation", key: "F", label: "Dig in", types: ["inf", "ranger"], cd: "digCd", tip: "Defensive formation: hold position 10s, −45% damage taken, +12% range (28s cd)." },
  { id: "scan", key: "C", label: "Scan", types: ["recon", "scout"], cd: "scanCd", tip: "Reveals a 230 radius incl. forests & mines for 6s." },
  { id: "breakthrough", key: "V", label: "Breakthrough", types: ["armor", "ltank"], cd: "btCd", tip: "+50% speed, +35% damage, immune to suppression for 5s, then 6s exhausted (38s cd)." },
  { id: "assault", key: "W", label: "Assault", types: ["hq"], cd: "cmdCd", tip: "Coordinated assault: aura +30% damage/speed in 140 range for 10s (60s cd)." },
  { id: "repair", key: "E", label: "Repair", types: ["eng"], cd: "repCd", tip: "Field repair: heals 28% of max HP for units within 70 (30 IC, 18s cd)." },
  { id: "bridge", key: "B", label: "Bridge", types: ["eng"], cd: null, tip: "Pontoon bridge over a river within reach (40 IC)." },
  { id: "trap", key: "T", label: "Tank trap", types: ["eng"], cd: null, tip: "Slows enemy vehicles (40 IC)." },
  { id: "bombard", key: "Y", label: "Barrage", types: ["art", "mlrs"], cd: "bombCd", tip: "Targeted barrage (6-8 shells). Click a target in range. 15-25 IC per battery." },
];
const BUILDS = [
  ["trench", "J"],
  ["bunker", "K"],
  ["mine", "M"],
  ["barricade", "N"],
];

const selected = (b) => b.units.filter((u) => u.owner === 0 && u.hp > 0 && u.selected);

export function triggerAbility(r, id, h) {
  const b = r.world;
  const sel = selected(b);
  const ofTypes = (types) => sel.filter((u) => types.includes(u.type));
  if (id === "bombard") {
    if (ofTypes(["art", "mlrs"]).length) r.pending = r.pending === "bombard" ? null : "bombard";
    else b.log("Select artillery to call a barrage.", "#fca5a5");
  } else if (id.startsWith("build:")) {
    if (ofTypes(["eng"]).length) r.pending = r.pending === id ? null : id;
    else b.log("Select combat engineers to build structures.", "#fca5a5");
  } else if (id === "dash") ofTypes(["mech"]).forEach((u) => b.ability(u, "dash"));
  else if (id === "formation" || id === "breakthrough" || id === "assault") {
    const a = ABILITIES.find((x) => x.id === id);
    let n = 0;
    ofTypes(a.types).forEach((u) => b.ability(u, id) && n++);
    if (!n && ofTypes(a.types).length) b.log(`${a.label}: on cooldown.`, "#fca5a5");
  } else if (id === "scan" || id === "repair" || id === "bridge" || id === "trap") {
    const a = ABILITIES.find((x) => x.id === id);
    const cand = ofTypes(a.types).filter((u) => !u.work);
    const u = cand.find((x) => !a.cd || x[a.cd] <= 0) || cand[0];
    if (u) {
      if (!b.ability(u, id) && a.cd && u[a.cd] > 0) b.log(`${a.label}: ${Math.ceil(u[a.cd])}s cooldown.`, "#fca5a5");
    }
  } else if (id === "stance") {
    const on = sel.filter((u) => !isStatic(u.type));
    const to = on.every((u) => u.stance === "def") ? "aggr" : "def";
    b.setStance(on, to);
    b.log(to === "def" ? "Defense order: hold ground, −12% damage taken, no chasing." : "Attack order: pursue targets, +4% damage.", "#9bd");
  } else if (id === "formation-cycle") {
    const idx = FORMATIONS.findIndex((f) => f[0] === b.formation);
    b.formation = FORMATIONS[(idx + 1) % FORMATIONS.length][0];
    b.log(`Formation: ${FORMATIONS[(idx + 1) % FORMATIONS.length][1]}`, "#9bd");
  }
  h();
}

const KEYMAP = {
  f: "formation",
  c: "scan",
  v: "breakthrough",
  w: "assault",
  e: "repair",
  y: "bombard",
  z: "stance",
  o: "formation-cycle",
  j: "build:trench",
  k: "build:bunker",
  m: "build:mine",
  n: "build:barricade",
};
export function handleExtKey(r, key, e, h) {
  if (e.ctrlKey || e.metaKey || e.altKey) return false;
  if (e.shiftKey && (key === "w" || key === "a" || key === "s" || key === "d")) return false;
  const id = KEYMAP[key];
  if (!id) return false;
  triggerAbility(r, id, h);
  return true;
}
export function handleExtClick(r, p, e, h) {
  const b = r.world;
  if (!r.pending) return false;
  if (r.pending.startsWith("build:")) {
    const kind = r.pending.slice(6);
    const msg = b.buildAt(selected(b), kind, p.x, p.y);
    if (msg) b.log(msg, "#fca5a5");
    else if (!e.shiftKey) r.pending = null;
    h();
    return true;
  }
  if (r.pending === "bombard") {
    const n = b.bombard(selected(b).filter((u) => isArt(u.type)), p.x, p.y);
    if (n && !e.shiftKey) r.pending = null;
    h();
    return true;
  }
  return false;
}
export function computePlace(r, p) {
  const b = r.world;
  if (!r.pending) return null;
  if (r.pending.startsWith("build:")) {
    const kind = r.pending.slice(6);
    const d = UNITS[kind];
    return { x: p.x, y: p.y, ok: !b.structRule(0, kind, p.x, p.y), r: d.r * 1.5 + 6, label: d.name };
  }
  if (r.pending === "bombard") return { x: p.x, y: p.y, ok: true, r: 30, label: "Barrage" };
  return null;
}
export function computeRings(r) {
  if (r.pending !== "bombard") return null;
  return selected(r.world)
    .filter((u) => isArt(u.type))
    .map((u) => ({ x: u.x, y: u.y, r: UNITS[u.type].range * r.world.artRange * r.world.rngMul[0], min: UNITS[u.type].minRange || 50 }));
}

const WX_HINT = [
  "Clear — full visibility and range.",
  "Rain — plains turn to mud: heavy units slower.",
  "Storm — artillery range −25%, bombers −35%, mud builds fast.",
  "Snow — all ground movement −10-15%, sight −20%.",
  "Fog — sight −45%, artillery accuracy −10%. Rangers & mines excel.",
];

function Chip({ children, active, disabled, onClick, title, className = "" }) {
  return (
    <button
      title={title}
      disabled={disabled}
      onClick={onClick}
      className={`rounded border px-1.5 py-0.5 text-[10px] font-medium transition ${
        disabled
          ? "cursor-not-allowed border-slate-800 bg-slate-900/60 text-slate-600"
          : active
            ? "border-amber-300 bg-amber-400/20 text-amber-100"
            : "border-slate-600/70 bg-slate-800/80 text-slate-200 hover:border-cyan-400/70 hover:bg-slate-700/80"
      } ${className}`}
    >
      {children}
    </button>
  );
}

export function ExtraHud({ session: r, refresh: h }) {
  const [open, setOpen] = useState(true);
  const [techOpen, setTechOpen] = useState(false);
  const b = r.world;
  const res = b.res[0];
  const sel = selected(b);
  const types = new Set(sel.map((u) => u.type));
  const abil = ABILITIES.filter((a) => a.types.some((t) => types.has(t)));
  const engs = types.has("eng");
  const mobile = sel.filter((u) => !isStatic(u.type));
  const allDef = mobile.length > 0 && mobile.every((u) => u.stance === "def");
  const net = res.fuRate - res.fuUse;
  const vets = b.units.filter((u) => u.owner === 0 && (u.kills || 0) >= 3).length;
  const statics = b.units.filter((u) => u.owner === 0 && isStatic(u.type)).length;
  return (
    <div className="pointer-events-none absolute right-2 top-14 flex w-[236px] flex-col items-end gap-1.5 text-[11px]">
      <button
        onClick={() => setOpen(!open)}
        className="pointer-events-auto rounded border border-slate-700/70 bg-slate-950/80 px-2 py-0.5 text-[10px] uppercase tracking-widest text-slate-400 backdrop-blur hover:text-cyan-300"
      >
        {open ? "▾ Tactical panel" : "▸ Tactical panel"}
      </button>
      {open && (
        <>
          <div className="pointer-events-auto w-full rounded-lg border border-slate-700/70 bg-slate-950/80 p-2 backdrop-blur">
            <div className="flex items-center justify-between">
              <span title="Fuel — heavy vehicles & aircraft. Oil fields yield +1.6/s.">
                <span className="text-yellow-300">FU</span> <b className="text-sm tabular-nums">{Math.floor(res.fu)}</b>{" "}
                <span className={net >= 0 ? "text-emerald-400" : "text-rose-400"}>
                  {net >= 0 ? "+" : ""}
                  {net.toFixed(1)}/s
                </span>
                {res.fuShort && <span className="ml-1 text-rose-400">EMPTY</span>}
              </span>
              <span className="text-slate-500" title="IC upkeep for field structures">
                upkeep −{res.icUp.toFixed(2)} IC/s
              </span>
            </div>
            <div className="mt-1 text-[10px] leading-snug text-slate-400">{WX_HINT[b.weather]}</div>
            <div className="mt-1 flex justify-between text-[10px] text-slate-500">
              <span>
                {WEATHER_NAMES[b.weather]} · {b.night > 0.5 ? "Night" : b.night > 0.05 ? "Dusk" : "Day"}
              </span>
              <span>
                ★ vets {vets} · ⛨ works {statics}
              </span>
            </div>
          </div>

          <div className="pointer-events-auto w-full rounded-lg border border-slate-700/70 bg-slate-950/80 p-2 backdrop-blur">
            <div className="mb-1 flex items-center justify-between text-[10px] uppercase tracking-wider text-slate-500">
              <span>Orders [Z] · Formation [O]</span>
            </div>
            <div className="flex flex-wrap gap-1">
              <Chip
                active={allDef}
                disabled={!mobile.length}
                onClick={() => triggerAbility(r, "stance", h)}
                title="Attack order: pursue targets (+4% damage). Defense order: hold ground, −12% damage taken."
              >
                {allDef ? "🛡 Defend" : "⚔ Attack"}
              </Chip>
              {FORMATIONS.map(([id, name]) => (
                <Chip
                  key={id}
                  active={b.formation === id}
                  onClick={() => {
                    b.formation = id;
                    h();
                  }}
                  title="Move-order formation shape"
                >
                  {name}
                </Chip>
              ))}
            </div>
          </div>

          {abil.length > 0 && (
            <div className="pointer-events-auto w-full rounded-lg border border-slate-700/70 bg-slate-950/80 p-2 backdrop-blur">
              <div className="mb-1 text-[10px] uppercase tracking-wider text-slate-500">Abilities</div>
              <div className="flex flex-wrap gap-1">
                {abil.map((a) => {
                  const users = sel.filter((u) => a.types.includes(u.type));
                  const ready = a.cd ? users.filter((u) => u[a.cd] <= 0).length : users.length;
                  const minCd = a.cd ? Math.min(...users.map((u) => u[a.cd])) : 0;
                  return (
                    <Chip
                      key={a.id}
                      disabled={ready === 0}
                      active={r.pending === a.id}
                      onClick={() => triggerAbility(r, a.id, h)}
                      title={a.tip}
                    >
                      {a.label} <span className="text-slate-400">[{a.key}]</span>{" "}
                      {ready === 0 ? <span className="text-amber-300">{Math.ceil(minCd)}s</span> : <span className="text-emerald-300">{ready}</span>}
                    </Chip>
                  );
                })}
              </div>
            </div>
          )}

          {engs && (
            <div className="pointer-events-auto w-full rounded-lg border border-slate-700/70 bg-slate-950/80 p-2 backdrop-blur">
              <div className="mb-1 text-[10px] uppercase tracking-wider text-slate-500">Field works (engineers)</div>
              <div className="grid grid-cols-2 gap-1">
                {BUILDS.map(([id, key]) => {
                  const d = UNITS[id];
                  const ok = b.canAfford(0, d.ic, d.rm);
                  return (
                    <Chip
                      key={id}
                      disabled={!ok}
                      active={r.pending === "build:" + id}
                      onClick={() => triggerAbility(r, "build:" + id, h)}
                      title={`${d.name}: ${d.desc}\nUpkeep ${d.upIC} IC/s · ${d.build}s to build`}
                    >
                      {d.name} <span className="text-slate-400">[{key}]</span>
                      <div className="text-[9px] text-amber-300">
                        {d.ic} IC{d.rm ? ` · ${d.rm} RM` : ""}
                      </div>
                    </Chip>
                  );
                })}
              </div>
              {r.pending?.startsWith("build:") && <div className="mt-1 text-[10px] text-emerald-300">Click ground in supply to place · Shift = repeat · Esc</div>}
            </div>
          )}
          {r.pending === "bombard" && (
            <div className="pointer-events-auto w-full rounded-lg border border-amber-400/60 bg-slate-950/80 p-2 text-[10px] text-amber-200 backdrop-blur">
              Click a target inside the dashed range ring to call the barrage. Esc cancels.
            </div>
          )}

          <div className="pointer-events-auto w-full rounded-lg border border-slate-700/70 bg-slate-950/80 p-2 backdrop-blur">
            <button onClick={() => setTechOpen(!techOpen)} className="flex w-full items-center justify-between text-[10px] uppercase tracking-wider text-slate-400 hover:text-cyan-300">
              <span>Doctrines ({b.tech[0].size}/{TECH_IDS.length})</span>
              <span>{techOpen ? "▾" : "▸"}</span>
            </button>
            {techOpen && (
              <div className="mt-1.5 flex flex-col gap-1">
                {TECH_IDS.map((id) => {
                  const t = TECHS[id];
                  const owned = b.tech[0].has(id);
                  return (
                    <Chip
                      key={id}
                      disabled={owned || !b.canResearch(0, id)}
                      title={t.desc}
                      onClick={() => {
                        b.research(0, id);
                        h();
                      }}
                      className="text-left"
                    >
                      <span className={owned ? "text-emerald-300" : ""}>
                        {owned ? "✓ " : ""}
                        {t.name}
                      </span>
                      {!owned && (
                        <span className="ml-1 text-amber-300">
                          {t.cost.ic} IC · {t.cost.rm} RM{t.cost.fu ? ` · ${t.cost.fu} FU` : ""}
                        </span>
                      )}
                      <div className="text-[9px] font-normal text-slate-400">{t.desc}</div>
                    </Chip>
                  );
                })}
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}

export function HelpExtra() {
  const K = ({ children }) => <b>{children}</b>;
  return (
    <>
      <h3 className="mb-1 mt-3 font-semibold text-amber-300">Expansion controls</h3>
      <p>
        <K>F</K> dig in (inf/rangers) · <K>C</K> scan (recon/scout car) · <K>V</K> breakthrough (armor/light tank) · <K>W</K> HQ assault · <K>E</K> engineer repair
      </p>
      <p>
        <K>Y</K> artillery barrage, then click target · <K>Z</K> attack/defense order · <K>O</K> cycle formation (mass/line/wedge/column)
      </p>
      <p>
        Engineers: <K>J</K> trench · <K>K</K> bunker · <K>M</K> minefield · <K>N</K> barricade (inside your supply)
      </p>
      <p className="mt-1 text-slate-400">
        • Fuel (FU) comes from oil fields — armor, light tanks, rockets &amp; bombers need it to build and run.
        <br />• Industrial works yield +2.2 IC/s. Rails speed units and stretch supply 2.5×. Depots can train light units.
        <br />• AA beats bombers; rangers beat infantry in forest; mines & bunkers cost IC upkeep.
      </p>
    </>
  );
}

export { COLORS, STRUCT_TYPES };
