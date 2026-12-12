// @ts-nocheck
import { useMemo, useState } from "react";
import { UNITS, UNIT_TYPES, TECHS, TECH_IDS, BIOMES } from "./data";
import { UnitIcon } from "./docs";
import {
  REGIONS, LINKS, ADJ, CAPITAL, KIND_ICON, KIND_NAME, FACTIONS, DIFF, OBJECTIVES, IMPROVE, DEPLOY_CAP,
  other, newCampaign, incomeOf, upkeepOf, reserveCap, forceCount, forceValue, canPay, canAttack, improve, recruit, buyTech,
  prepareBattle, autoResolve, applyResult, winChance, concede, endTurn, connected, logPush,
} from "./campaignLogic";

const ownerColor = (o) => (o === "blue" ? FACTIONS.blue.color : o === "red" ? FACTIONS.red.color : "#8a97a8");
const fmtForce = (f) =>
  Object.entries(f)
    .sort((a, b) => b[1] - a[1])
    .map(([t, n]) => `${n}× ${UNITS[t].short}`)
    .join("  ");

function Btn({ children, onClick, disabled, active, title, className = "", tone }) {
  const t =
    tone === "go"
      ? "border-cyan-300 bg-cyan-400 text-slate-950 hover:bg-cyan-300 font-bold"
      : tone === "warn"
        ? "border-rose-400/70 bg-rose-500/20 text-rose-100 hover:bg-rose-500/30"
        : active
          ? "border-cyan-300 bg-cyan-400/20 text-cyan-100"
          : "border-slate-600/70 bg-slate-800/80 text-slate-200 hover:border-cyan-400/70 hover:bg-slate-700/80";
  return (
    <button
      title={title}
      disabled={disabled}
      onClick={onClick}
      className={`rounded border px-2.5 py-1 text-[12px] font-medium transition ${disabled ? "cursor-not-allowed !border-slate-800 !bg-slate-900/60 !text-slate-600 !font-medium" : t} ${className}`}
    >
      {children}
    </button>
  );
}
const Cost = ({ c }) => (
  <span className="tabular-nums">
    <span className="text-amber-300">{c.ic || 0} IC</span>
    {c.rm ? <span className="text-orange-300"> · {c.rm} RM</span> : null}
    {c.fu ? <span className="text-yellow-300"> · {c.fu} FU</span> : null}
  </span>
);

// ----------------------------------------------------------------------------
function Setup({ onStart, onExit, existing, onContinue }) {
  const [f, setF] = useState("blue");
  const [d, setD] = useState(1);
  return (
    <div className="min-h-screen bg-[radial-gradient(ellipse_at_top,#0f1b2e,#05080f_70%)] px-4 py-8 text-slate-200">
      <div className="mx-auto max-w-5xl">
        <div className="mb-6 flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-black tracking-tight">
              Global Campaign <span className="text-cyan-300">· Theatre of Dots</span>
            </h1>
            <p className="mt-1 max-w-3xl text-sm text-slate-400">
              24 regions, two factions, one war. Capture territory, manage industry, oil and reserves, fortify your front and fight every battle on a
              generated map shaped by the region you attack. Victories and defeats persist.
            </p>
          </div>
          <Btn onClick={onExit}>← Menu</Btn>
        </div>
        {existing && (
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-cyan-400/40 bg-cyan-400/5 p-4">
            <div className="text-sm">
              <b className="text-cyan-200">Saved war found</b> — {FACTIONS[existing.faction].name}, turn {existing.turn}, {existing.owner.filter((o) => o === existing.faction).length} regions held.
            </div>
            <Btn tone="go" onClick={onContinue}>Continue campaign →</Btn>
          </div>
        )}
        <h2 className="mb-2 text-xs font-semibold uppercase tracking-[0.25em] text-slate-500">Choose your faction</h2>
        <div className="grid gap-3 md:grid-cols-2">
          {["blue", "red"].map((k) => {
            const F = FACTIONS[k];
            return (
              <button
                key={k}
                onClick={() => setF(k)}
                className={`rounded-xl border p-4 text-left transition ${f === k ? "bg-slate-800/80" : "border-slate-700 bg-slate-900/60 hover:border-slate-500"}`}
                style={f === k ? { borderColor: F.color } : undefined}
              >
                <div className="flex items-center justify-between">
                  <b className="text-lg" style={{ color: F.color }}>{F.name}</b>
                  <span className="text-[10px] uppercase tracking-wider text-slate-500">{F.tag}</span>
                </div>
                <p className="mt-1 text-xs text-slate-300">{F.perk}</p>
                <p className="mt-2 text-xs text-slate-400"><b className="text-slate-300">Objective:</b> {F.goal}</p>
                <p className="mt-2 text-[11px] text-slate-500">
                  Starts in the {k === "blue" ? "west" : "east"} with 4 regions · capital {REGIONS[CAPITAL[k]].name}
                </p>
              </button>
            );
          })}
        </div>
        <h2 className="mb-2 mt-6 text-xs font-semibold uppercase tracking-[0.25em] text-slate-500">Enemy command</h2>
        <div className="grid gap-3 sm:grid-cols-4">
          {DIFF.map((x, i) => (
            <button key={i} onClick={() => setD(i)} className={`rounded-xl border p-3 text-left ${d === i ? "border-cyan-400 bg-cyan-400/10" : "border-slate-700 bg-slate-900/60 hover:border-slate-500"}`}>
              <b>{x.name}</b>
              <div className="text-[11px] text-slate-400">Battle AI tier {x.tier + 1} · income ×{x.income}</div>
            </button>
          ))}
        </div>
        <div className="mt-6 flex items-center gap-4">
          <Btn tone="go" className="!px-8 !py-3 !text-base" onClick={() => onStart(f, d)}>
            {existing ? "Start NEW campaign" : "Begin campaign"}
          </Btn>
          {existing && <span className="text-xs text-slate-500">Starting a new war overwrites the saved one.</span>}
        </div>
      </div>
    </div>
  );
}

// ----------------------------------------------------------------------------
export function CampaignScreen({ state: s, setState, onExit, onBattle, existingSave }) {
  const [sel, setSel] = useState(null);
  const [tab, setTab] = useState("region");
  const [setup, setSetup] = useState(!s);

  const me = s?.faction;
  const foe = me && other(me);
  const target = s && sel != null && s.owner[sel] !== me ? sel : null;
  const from = s && target != null ? canAttack(s, target) : null;

  // deterministic preview of the battle being offered
  const prepAtk = useMemo(
    () => (s && target != null && from != null ? prepareBattle(s, "attack", target, from) : null),
    [s?.turn, s?.stats.battles, target, from, s && JSON.stringify(s.reserves)], // eslint-disable-line
  );
  const prepDef = useMemo(
    () => (s && s.pending ? prepareBattle(s, "defend", s.pending.id, s.pending.from, s.pending.force) : null),
    [s?.pending, s && JSON.stringify(s.reserves)], // eslint-disable-line
  );

  if (setup || !s) {
    return (
      <Setup
        existing={existingSave}
        onExit={onExit}
        onContinue={() => {
          setState(existingSave);
          setSetup(false);
        }}
        onStart={(f, d) => {
          setState(newCampaign(f, d));
          setSetup(false);
          setSel(CAPITAL[f]);
        }}
      />
    );
  }

  const inc = incomeOf(s, me);
  const up = upkeepOf(s);
  const conn = connected(s, me);
  const cap = reserveCap(s);
  const nReserve = forceCount(s.reserves);
  const heldN = s.owner.filter((o) => o === me).length;
  const R = sel != null ? REGIONS[sel] : null;
  const blocked = !!s.pending || !!s.over;

  const doAttack = () => {
    const p = prepAtk;
    onBattle({ seed: p.seed, tier: p.tier, opts: p.opts }, p.ctx);
  };
  const doAuto = (p, kind) => {
    const sum = autoResolve(s, p.ctx);
    setState(applyResult(s, p.ctx, sum, true));
    if (kind === "attack") setSel(null);
  };

  const regionNode = (r) => {
    const o = s.owner[r.id];
    const col = ownerColor(o);
    const isCap = r.kind === "capital";
    const rad = isCap ? 34 : 27;
    const attackable = o !== me && canAttack(s, r.id) != null && !blocked && s.attacksLeft > 0;
    const underAttack = s.pending && s.pending.id === r.id;
    return (
      <g key={r.id} transform={`translate(${r.x},${r.y})`} className="cursor-pointer" onClick={() => setSel(r.id)}>
        {attackable && <circle r={rad + 7} fill="none" stroke="#fb7185" strokeWidth="2" strokeDasharray="5 5" opacity="0.8"><animate attributeName="stroke-dashoffset" from="0" to="20" dur="1.2s" repeatCount="indefinite" /></circle>}
        {underAttack && <circle r={rad + 10} fill="none" stroke="#f43f5e" strokeWidth="4"><animate attributeName="r" values={`${rad + 6};${rad + 18};${rad + 6}`} dur="1s" repeatCount="indefinite" /></circle>}
        <circle r={rad} fill={col} fillOpacity={o === "neutral" ? 0.12 : 0.22} stroke={col} strokeWidth={sel === r.id ? 4 : 2} />
        {sel === r.id && <circle r={rad + 5} fill="none" stroke="#fff" strokeWidth="1.5" strokeDasharray="3 4" />}
        <text textAnchor="middle" dy="7" fontSize={isCap ? 26 : 20} fill={col} style={{ pointerEvents: "none" }}>{KIND_ICON[r.kind]}</text>
        <text textAnchor="middle" y={rad + 15} fontSize="12.5" fill="#cbd5e1" style={{ pointerEvents: "none" }}>{r.name}</text>
        <g transform={`translate(${rad * 0.72},${-rad * 0.72})`} style={{ pointerEvents: "none" }}>
          <circle r="9" fill="#0b1220" stroke={col} />
          <text textAnchor="middle" dy="3.5" fontSize="10" fill="#e2e8f0">{s.garrison[r.id]}</text>
        </g>
        {[...Array(s.fort[r.id])].map((_, k) => (
          <rect key={k} x={-10 + k * 8} y={rad - 4} width="6" height="6" fill="#fde68a" stroke="#06101a" style={{ pointerEvents: "none" }} />
        ))}
        {s.factory[r.id] ? <text x={-rad} y={-rad * 0.5} fontSize="11" fill="#fbbf24" style={{ pointerEvents: "none" }}>⚙</text> : null}
        {s.rail[r.id] ? <text x={-rad - 2} y={rad * 0.7} fontSize="11" fill="#e2e8f0" style={{ pointerEvents: "none" }}>╪</text> : null}
        {o === me && !conn.has(r.id) && <text textAnchor="middle" y={-rad - 6} fontSize="10" fill="#f59e0b" style={{ pointerEvents: "none" }}>⚠ cut off</text>}
      </g>
    );
  };

  return (
    <div className="fixed inset-0 flex select-none flex-col bg-slate-950 text-slate-200">
      {/* header */}
      <div className="flex flex-wrap items-center gap-3 border-b border-slate-800 bg-slate-950/95 px-3 py-2 text-xs">
        <Btn onClick={onExit}>← Menu</Btn>
        <b className="text-sm" style={{ color: FACTIONS[me].color }}>{FACTIONS[me].name}</b>
        <span className="rounded bg-slate-800 px-2 py-0.5">Turn <b>{s.turn}</b></span>
        <span title="Industrial Capital"><span className="text-amber-300">IC</span> <b className="text-sm tabular-nums">{Math.floor(s.treasury.ic)}</b> <span className="text-slate-500">+{Math.round(inc.ic)}−{up.ic}</span></span>
        <span title="Raw Materials"><span className="text-orange-300">RM</span> <b className="text-sm tabular-nums">{Math.floor(s.treasury.rm)}</b> <span className="text-slate-500">+{Math.round(inc.rm)}</span></span>
        <span title="Fuel"><span className="text-yellow-300">FU</span> <b className="text-sm tabular-nums">{Math.floor(s.treasury.fu)}</b> <span className="text-slate-500">+{Math.round(inc.fu)}</span></span>
        <span title="Reserve divisions / cap (upkeep 0.7 IC each per turn)">Reserves <b>{nReserve}</b>/{cap}</span>
        <span>Regions <b>{heldN}</b>/24</span>
        <span className="text-slate-400">Offensives left <b className="text-slate-100">{s.attacksLeft}</b></span>
        <div className="ml-auto flex items-center gap-2">
          <span className="text-slate-500">War vs {DIFF[s.diff].name}</span>
          <Btn
            tone="go"
            disabled={blocked}
            onClick={() => {
              setState(endTurn(s));
              setTab("log");
            }}
          >
            End turn ▶
          </Btn>
        </div>
      </div>

      <div className="flex min-h-0 flex-1">
        {/* map */}
        <div className="relative min-w-0 flex-1 bg-[radial-gradient(ellipse_at_center,#0c1626,#05080f_75%)]">
          <svg viewBox="0 0 1000 600" className="h-full w-full" preserveAspectRatio="xMidYMid meet">
            <defs>
              <pattern id="gridp" width="40" height="40" patternUnits="userSpaceOnUse">
                <path d="M40 0H0V40" fill="none" stroke="#1e293b" strokeWidth="0.5" />
              </pattern>
            </defs>
            <rect width="1000" height="600" fill="url(#gridp)" opacity="0.6" />
            <text x="500" y="30" textAnchor="middle" fontSize="13" fill="#334155" letterSpacing="6">THE CONTESTED CENTRE</text>
            <line x1="500" y1="40" x2="500" y2="580" stroke="#1e293b" strokeDasharray="4 8" />
            {LINKS.map(([a, b], i) => {
              const A = REGIONS[a], B = REGIONS[b];
              const same = s.owner[a] === s.owner[b] && s.owner[a] !== "neutral";
              const rail = REGIONS[a].kind === "rail" || REGIONS[b].kind === "rail" || s.rail[a] || s.rail[b];
              return (
                <g key={i}>
                  <line x1={A.x} y1={A.y} x2={B.x} y2={B.y} stroke={same ? ownerColor(s.owner[a]) : "#334155"} strokeOpacity={same ? 0.55 : 0.9} strokeWidth={same ? 3 : 2} />
                  {rail && <line x1={A.x} y1={A.y} x2={B.x} y2={B.y} stroke="#e2e8f0" strokeOpacity="0.55" strokeWidth="1" strokeDasharray="2 5" />}
                </g>
              );
            })}
            {s.pending && (
              <line x1={REGIONS[s.pending.from].x} y1={REGIONS[s.pending.from].y} x2={REGIONS[s.pending.id].x} y2={REGIONS[s.pending.id].y} stroke="#f43f5e" strokeWidth="5" strokeDasharray="10 8" markerEnd="url(#arr)">
                <animate attributeName="stroke-dashoffset" from="0" to="-36" dur="0.8s" repeatCount="indefinite" />
              </line>
            )}
            {REGIONS.map(regionNode)}
          </svg>
          <div className="pointer-events-none absolute bottom-2 left-2 flex flex-wrap gap-3 rounded bg-slate-950/70 px-2 py-1 text-[10px] text-slate-400">
            <span style={{ color: FACTIONS.blue.color }}>● Azure</span>
            <span style={{ color: FACTIONS.red.color }}>● Crimson</span>
            <span>● Neutral</span>
            <span>number = garrison · ▪ = fortification</span>
            <span className="text-rose-300">dashed red ring = can attack</span>
          </div>
        </div>

        {/* side panel */}
        <div className="flex w-[360px] shrink-0 flex-col border-l border-slate-800 bg-slate-900/50">
          <div className="flex border-b border-slate-800 text-[12px]">
            {[["region", "Region"], ["army", "Army"], ["tech", "Doctrines"], ["log", "War log"]].map(([k, n]) => (
              <button key={k} onClick={() => setTab(k)} className={`flex-1 px-2 py-2 ${tab === k ? "border-b-2 border-cyan-300 bg-slate-800/60 font-semibold text-cyan-200" : "text-slate-400 hover:bg-slate-800/40"}`}>
                {n}
              </button>
            ))}
          </div>
          <div className="min-h-0 flex-1 overflow-auto p-3 text-[12px]">
            {tab === "region" && (
              <div>
                {!R ? (
                  <div className="text-slate-400">
                    Select a region on the map. Regions adjacent to your territory can be attacked ({s.attacksLeft} offensive{s.attacksLeft === 1 ? "" : "s"} left this turn).
                    <div className="mt-3 rounded border border-slate-700 bg-slate-950/50 p-2">
                      <b style={{ color: FACTIONS[me].color }}>{FACTIONS[me].name}</b>
                      <p className="mt-1 text-slate-400">{FACTIONS[me].goal}</p>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <b className="text-base" style={{ color: ownerColor(s.owner[R.id]) }}>{KIND_ICON[R.kind]} {R.name}</b>
                      <span className="text-[10px] uppercase tracking-wider text-slate-500">{s.owner[R.id] === me ? "yours" : s.owner[R.id] === "neutral" ? "neutral" : "enemy"}</span>
                    </div>
                    <div className="text-slate-400">{KIND_NAME[R.kind]} · {BIOMES[R.biome].name} terrain</div>
                    <div className="grid grid-cols-2 gap-1 text-[11px]">
                      <div className="rounded bg-slate-800/70 p-1.5">Income / turn<br /><b className="text-amber-300">{R.inc.ic * 12} IC</b> {R.inc.rm ? <b className="text-orange-300">{R.inc.rm * 6} RM </b> : null}{R.inc.fu ? <b className="text-yellow-300">{R.inc.fu * 6} FU</b> : null}</div>
                      <div className="rounded bg-slate-800/70 p-1.5">Garrison <b>{s.garrison[R.id]}</b> · Forts <b>{s.fort[R.id]}</b><br />Factory <b>{s.factory[R.id] ? "yes" : "no"}</b> · Rail <b>{s.rail[R.id] ? "yes" : "no"}</b></div>
                    </div>
                    <div className="text-[11px] text-slate-500">
                      Battle weather: {BIOMES[R.biome].snow ? "snow / fog" : R.biome === "swamp" ? "rain / fog" : R.biome === "mountain" ? "mixed, snow possible" : "rain / storm / fog"}. Linked to: {ADJ[R.id].map((n) => REGIONS[n].name).join(", ")}.
                    </div>

                    {s.owner[R.id] === me && (
                      <div className="space-y-1.5 border-t border-slate-800 pt-2">
                        <div className="text-[10px] uppercase tracking-wider text-slate-500">Develop region</div>
                        {Object.entries(IMPROVE).map(([k, I]) => {
                          const lvl = k === "garrison" ? s.garrison[R.id] : s[k][R.id];
                          const cost = I.cost(s, R.id);
                          return (
                            <div key={k} className="flex items-center justify-between gap-2 rounded bg-slate-800/50 p-1.5">
                              <div className="min-w-0">
                                <div className="font-semibold">{I.name} <span className="text-slate-500">{lvl}/{I.max}</span></div>
                                <div className="text-[10px] text-slate-500">{I.desc}</div>
                              </div>
                              <Btn disabled={lvl >= I.max || !canPay(s, cost) || blocked} onClick={() => setState(improve(s, R.id, k))} title={I.desc}>
                                {lvl >= I.max ? "max" : <Cost c={cost} />}
                              </Btn>
                            </div>
                          );
                        })}
                      </div>
                    )}

                    {s.owner[R.id] !== me && (
                      <div className="space-y-2 border-t border-slate-800 pt-2">
                        {from == null ? (
                          <div className="text-slate-500">Not adjacent to your territory — capture a neighbouring region first.</div>
                        ) : prepAtk ? (
                          <>
                            <div className="text-[10px] uppercase tracking-wider text-slate-500">Offensive from {REGIONS[from].name}</div>
                            <div className="rounded bg-slate-800/60 p-2 text-[11px]">
                              <div><b className="text-slate-300">Your assault force</b> ({forceCount(prepAtk.ctx.dep)}/{DEPLOY_CAP} cap)<br />{fmtForce(prepAtk.ctx.dep)}</div>
                              <div className="mt-1">Committed funds <Cost c={prepAtk.ctx.commit} /></div>
                              <div className="mt-1"><b className="text-rose-300">Defenders</b> ≈ {forceCount(prepAtk.ctx.enemyForce)} divisions · fort Lv{prepAtk.opts.fort[1]} · AI tier {prepAtk.tier + 1}<br /><span className="text-slate-400">{fmtForce(prepAtk.ctx.enemyForce)}</span></div>
                              <div className="mt-1 text-slate-400">Attack time limit 25 min. Unspent funds & survivors return; losses are permanent.</div>
                            </div>
                            <div className="flex gap-2">
                              <Btn tone="go" disabled={blocked || s.attacksLeft <= 0} onClick={doAttack}>⚔ Fight battle</Btn>
                              <Btn disabled={blocked || s.attacksLeft <= 0} onClick={() => doAuto(prepAtk, "attack")} title="Resolve quickly with a 15% attacker penalty">
                                Auto-resolve ({Math.round(winChance(s, prepAtk.ctx) * 100)}%)
                              </Btn>
                            </div>
                            {s.attacksLeft <= 0 && <div className="text-amber-300">No offensives left this turn — end turn.</div>}
                          </>
                        ) : null}
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            {tab === "army" && (
              <div className="space-y-2">
                <div className="flex justify-between text-slate-400">
                  <span>Strategic reserves <b className="text-slate-100">{nReserve}</b>/{cap}</span>
                  <span>Upkeep −{up.ic} IC/turn</span>
                </div>
                <div className="flex flex-wrap gap-x-3 gap-y-1">
                  {UNIT_TYPES.filter((t) => s.reserves[t]).map((t) => (
                    <span key={t} className="flex items-center gap-1"><UnitIcon type={t} size={15} color={FACTIONS[me].color} />{UNITS[t].short} <b>{s.reserves[t]}</b></span>
                  ))}
                </div>
                <div className="text-[10px] text-slate-500">Up to {DEPLOY_CAP} divisions deploy per battle (mixed). Recruit more here, or in battle with committed funds — survivors come home.</div>
                <div className="grid grid-cols-4 gap-1.5 pt-1">
                  {UNIT_TYPES.map((t) => {
                    const U = UNITS[t];
                    const c = { ic: U.ic, rm: U.rm, fu: U.fu };
                    const ok = canPay(s, c) && nReserve < cap && !(t === "hq" && (s.reserves.hq || 0) >= 1) && !blocked;
                    return (
                      <button
                        key={t}
                        disabled={!ok}
                        onClick={(e) => setState(recruit(s, t, e.shiftKey ? 5 : 1))}
                        title={`${U.name}\n${U.desc}\nHP ${U.hp} · DPS ${U.dps} · Range ${U.range}`}
                        className={`flex flex-col items-center rounded border py-1 text-[10px] leading-tight ${ok ? "border-slate-600 bg-slate-800 hover:border-cyan-400" : "border-slate-800 bg-slate-900 opacity-45"}`}
                      >
                        <UnitIcon type={t} size={20} color={FACTIONS[me].color} />
                        <b>{U.short}</b>
                        <span className="text-amber-300">{U.ic}</span>
                        <span className="text-[9px] text-slate-500">{U.rm ? U.rm + "RM" : ""}{U.fu ? " " + U.fu + "FU" : ""}</span>
                      </button>
                    );
                  })}
                </div>
                <div className="text-[10px] text-slate-500">Shift-click recruits ×5. Heavy vehicles & aircraft need fuel from oil regions.</div>
              </div>
            )}

            {tab === "tech" && (
              <div className="space-y-1.5">
                <div className="text-slate-400">Doctrines persist across the whole campaign and apply in every battle.</div>
                {TECH_IDS.map((id) => {
                  const t = TECHS[id];
                  const have = s.tech.includes(id);
                  return (
                    <div key={id} className="flex items-center justify-between gap-2 rounded bg-slate-800/50 p-2">
                      <div>
                        <div className={`font-semibold ${have ? "text-emerald-300" : ""}`}>{have ? "✓ " : ""}{t.name}</div>
                        <div className="text-[10px] text-slate-500">{t.desc}</div>
                      </div>
                      {!have && <Btn disabled={!canPay(s, t.cost) || blocked} onClick={() => setState(buyTech(s, id))}><Cost c={t.cost} /></Btn>}
                    </div>
                  );
                })}
              </div>
            )}

            {tab === "log" && (
              <div className="space-y-2">
                <div className="rounded border border-slate-700 bg-slate-950/50 p-2">
                  <div className="mb-1 text-[10px] uppercase tracking-wider text-slate-500">Strategic objectives</div>
                  {OBJECTIVES.map((o) => (
                    <div key={o.id} className={`mb-1 ${s.doneObj.includes(o.id) ? "text-emerald-300" : "text-slate-300"}`}>
                      {s.doneObj.includes(o.id) ? "✓" : "○"} {o.text}
                      <div className="text-[10px] text-slate-500">{o.label}</div>
                    </div>
                  ))}
                  <div className="mt-1 text-[10px] text-slate-500">
                    Record: {s.stats.won}W / {s.stats.lost}L · {s.stats.captured} captured · {s.stats.auto} auto-resolved
                  </div>
                </div>
                {s.log.map((l, i) => (
                  <div key={i} className="leading-snug" style={{ color: l.c }}>
                    <span className="mr-1 text-slate-600">T{l.t}</span>{l.msg}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* incoming attack */}
      {s.pending && !s.over && prepDef && (
        <div className="absolute inset-0 z-20 flex items-center justify-center bg-slate-950/80 p-4">
          <div className="w-[min(94vw,560px)] rounded-2xl border border-rose-500/60 bg-slate-900 p-6">
            <div className="text-xs uppercase tracking-[0.3em] text-rose-300">Enemy offensive</div>
            <div className="mt-1 text-2xl font-black">{REGIONS[s.pending.id].name} is under attack!</div>
            <p className="mt-2 text-sm text-slate-300">
              {FACTIONS[foe].name} launches from {REGIONS[s.pending.from].name} with about {forceCount(s.pending.force)} divisions.
            </p>
            <div className="mt-2 rounded bg-slate-800 p-2 text-xs text-slate-300">
              <div><b>Enemy force:</b> {fmtForce(s.pending.force)}</div>
              <div className="mt-1"><b>Your defence:</b> {fmtForce(prepDef.ctx.dep)} · fort Lv{s.fort[s.pending.id]} (trenches, bunkers & mines placed before the battle)</div>
              <div className="mt-1 text-slate-400">Survive 13 minutes or capture their HQ to hold the region.</div>
            </div>
            <div className="mt-4 flex flex-wrap gap-2">
              <Btn tone="go" onClick={() => onBattle({ seed: prepDef.seed, tier: prepDef.tier, opts: prepDef.opts }, prepDef.ctx)}>🛡 Defend (fight)</Btn>
              <Btn onClick={() => doAuto(prepDef, "defend")}>Auto-resolve ({Math.round(winChance(s, prepDef.ctx) * 100)}%)</Btn>
              <Btn tone="warn" disabled={s.pending.id === CAPITAL[me]} onClick={() => setState(concede(s, s.pending.id))} title="Abandon the region; keep your army">Concede region</Btn>
            </div>
          </div>
        </div>
      )}

      {s.over && (
        <div className="absolute inset-0 z-30 flex items-center justify-center bg-slate-950/85 p-4">
          <div className="w-[min(94vw,520px)] rounded-2xl border border-slate-600 bg-slate-900 p-8 text-center">
            <div className={`text-5xl font-black ${s.over === "victory" ? "text-cyan-300" : "text-rose-400"}`}>{s.over === "victory" ? "WAR WON" : "WAR LOST"}</div>
            <p className="mt-3 text-sm text-slate-300">
              {s.over === "victory" ? `The ${FACTIONS[foe].name} capital has fallen on turn ${s.turn}.` : `Your capital ${REGIONS[CAPITAL[me]].name} has fallen on turn ${s.turn}.`}
            </p>
            <p className="mt-1 text-xs text-slate-500">{s.stats.won} battles won · {s.stats.lost} lost · {s.stats.captured} regions captured</p>
            <div className="mt-5 flex justify-center gap-3">
              <Btn tone="go" onClick={() => { setState(null); setSetup(true); }}>New campaign</Btn>
              <Btn onClick={onExit}>Main menu</Btn>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
export { logPush };
