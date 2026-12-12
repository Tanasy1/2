// @ts-nocheck
import { UNITS, UNIT_TYPES, STRUCT_TYPES, TECHS, TECH_IDS } from "./data";
import { UnitIcon } from "./docs";

const H2 = ({ children }) => <h2 className="mb-2 mt-8 border-b border-slate-700 pb-1 text-lg font-bold text-cyan-300 first:mt-0">{children}</h2>;
const H3 = ({ children }) => <h3 className="mb-1 mt-5 text-sm font-semibold uppercase tracking-wider text-slate-300">{children}</h3>;
const P = ({ children }) => <p className="my-2 text-sm leading-relaxed text-slate-300">{children}</p>;
const Pre = ({ children }) => <pre className="my-3 overflow-x-auto rounded-lg border border-slate-700 bg-slate-950 p-3 text-[12px] leading-relaxed text-emerald-200">{children}</pre>;
const Table = ({ head, rows }) => (
  <div className="my-3 overflow-x-auto rounded-lg border border-slate-700">
    <table className="w-full text-left text-xs">
      <thead className="bg-slate-800 text-slate-300">
        <tr>{head.map((h) => <th key={h} className="px-2.5 py-1.5 font-semibold">{h}</th>)}</tr>
      </thead>
      <tbody>
        {rows.map((r, i) => (
          <tr key={i} className="border-t border-slate-800 odd:bg-slate-900/40">
            {r.map((c, j) => <td key={j} className="px-2.5 py-1.5 text-slate-300">{c}</td>)}
          </tr>
        ))}
      </tbody>
    </table>
  </div>
);

export function DocExpansion() {
  const newUnits = ["ranger", "scout", "ltank", "mlrs", "aa", "bomber"];
  return (
    <>
      <H2>8 · Expansion: campaign, fuel & field works</H2>
      <P>
        This build layers a persistent <b>global campaign</b>, larger maps, six new divisions, field fortifications, fuel logistics, doctrines, rails, snow &amp; fog and command abilities on top of the original engine. Everything below is playable.
      </P>

      <H3>Global campaign</H3>
      <Pre>{`Theatre of Dots: 24 regions on a point-symmetric graph (12 per faction half), 7 cross-links in the contested centre.
Factions   Azure Federation (blue, west)  +15% IC, Logistics Corps, infantry-heavy
           Crimson Dominion (red, east)   +20% RM, +25% FU, armor & artillery, Black Derricks oil
Turn       income (connected regions ×1.0, cut-off ×0.4) − reserve upkeep (0.7 IC/div) − fort upkeep (6 IC/level)
           2 offensives per turn · rail junction owner +1 infantry/turn · AI then recruits, fortifies and attacks
Battle     region biome → generated map (forest, highlands, arctic, marsh, industrial); fort level → trenches/bunkers/
           barricades/mines at start; reserves (≤36) deploy; committed funds ≤380 IC/130 RM/90 FU.
           Attack limit 25 min (stall = defeat) · Defence: survive 13 min or capture HQ.
Results    survivors return (half if routed) · leftovers return · losses permanent · capture flips the region
Victory    capture the enemy capital · Defeat: lose yours · objectives grant one-time rewards
Auto       win chance p = clamp(.5 + .55·(ratio − 1)), attacker ×0.85 power, defender ×(1.15 + .2·fort)`}</Pre>

      <H3>New divisions</H3>
      <Table
        head={["", "Division", "HP", "DPS", "Range", "Speed", "IC", "RM", "FU", "Role"]}
        rows={newUnits.map((t) => {
          const u = UNITS[t];
          return [<UnitIcon key={t} type={t} size={16} />, u.name, u.hp, u.dps, u.range, u.speed, u.ic, u.rm, u.fu, u.desc];
        })}
      />
      <H3>Field structures (built by engineers, inside supply — mines anywhere)</H3>
      <Table
        head={["", "Structure", "HP", "IC", "RM", "Build s", "Upkeep IC/s", "Effect"]}
        rows={STRUCT_TYPES.map((t) => {
          const u = UNITS[t];
          return [<UnitIcon key={t} type={t} size={16} />, u.name, u.hp, u.ic, u.rm, u.build, u.upIC, u.desc];
        })}
      />
      <H3>Abilities &amp; command</H3>
      <Pre>{`F  Dig in        inf/rangers: hold 10s, ×0.55 damage taken, +12% range            cd 28s
C  Scan          recon/scout: 230-radius reveal incl. forest & mines for 6s       cd 24/30s
V  Breakthrough  armor/light tank: +50% speed, +35% dmg, no suppression 5s, 6s −30%  cd 38s
W  Assault       HQ aura 80→140 range, +15%→+30% for 10s                          cd 60s
E  Repair        engineers: +28% HP to units/structures within 70 (30 IC)         cd 18s
Y  Barrage       art 6 shells / rockets 8 shells at a point (15 / 25 IC)          cd 40/48s
Z  Stance        Attack order: chase, ×1.04 dmg · Defense order: hold, ×0.88 damage taken
O  Formation     Mass · Line · Wedge · Column (applies to move orders)
Veterancy        every 3 kills: +8% damage (max 3 ranks, chevrons)`}</Pre>
      <H3>Economy additions</H3>
      <Pre>{`FU/s   = 0.4 (capital) + 1.6·(#oil fields) · burn: Σ fuUse·(moving ? 1 : .25)·(Motorization ? .75 : 1)
         stock 0 ⇒ vehicles ×0.7 speed, aircraft ×0.6
IC/s  += 2.2·(1 + .25·(level−1)) per industrial works (ranked as "Works") · −Σ structure upkeep
Rail     speed ×1.25 on top of road · supply flood cost ×0.4 on rail tiles · move cost ×0.45
Depot    forward barracks: trains inf / rangers / engineers / scouts / recon (+30% build time)`}</Pre>
      <H3>Doctrines</H3>
      <Table
        head={["Doctrine", "Cost", "Effect"]}
        rows={TECH_IDS.map((id) => [TECHS[id].name, `${TECHS[id].cost.ic} IC · ${TECHS[id].cost.rm} RM${TECHS[id].cost.fu ? ` · ${TECHS[id].cost.fu} FU` : ""}`, TECHS[id].desc])}
      />
      <H3>Environment</H3>
      <Pre>{`Weather FSM (biome-weighted): Clear · Rain · Storm · Snow · Fog      Mountains: +30% own sight
Snow   ground speed ×0.9 (heavy ×0.85), sight ×0.8, mud melts          Fog   sight ×0.55 (recon & air exempt), artillery ×0.9 accuracy, range ×0.85
Storm  artillery range ×0.75, bombers ×0.65 damage                     Biomes: temperate · forest · highlands · arctic · marsh · industrial
Map    140×90 tiles (+62% area), 2-4 chokepoint ridges with passes, up to 6 cities, 4 resource sites, railway trunk lines`}</Pre>
      <H3>Counter highlights</H3>
      <Pre>{`Bombers (air) → only AA (×3), and weakly inf / rangers / light tanks / mech, can hit them · armor, AT and artillery cannot
Rangers → ×1.35 vs infantry, ×1.5 vs artillery/rockets · ×0.35 vs armor · hidden in forest (detect radius 24)
Light tank → ×1.4 vs art/recon/engineers · AT ×2 · Bunker ×0.6 vs armor, ×1.2 vs recon · MLRS ×1.3 vs structures
Mines → 45 dmg (foot) / 100 (vehicle), 3 charges; revealed by engineers/recon within 90, scout 90, scans`}</Pre>
    </>
  );
}
export { UNIT_TYPES };
