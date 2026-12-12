// @ts-nocheck
import { d, pt } from "./rt";
import { DocExpansion } from "./docsExt";
import { UNIT_TYPES, UNITS, COUNTER, TIERS } from "./data";
function UnitIcon({ type: z, color: i = "#39d0ff", size: u = 20 }) {
  const c = {
    fill: i,
    stroke: "#06101a",
    strokeWidth: 1,
  };
  let o;
  switch (z) {
    case "inf":
      o = d.jsx("circle", {
        cx: "10",
        cy: "10",
        r: "5.5",
        ...c,
      });
      break;
    case "mech":
      o = d.jsxs(d.Fragment, {
        children: [
          d.jsx("circle", {
            cx: "10",
            cy: "10",
            r: "5",
            ...c,
          }),
          d.jsx("circle", {
            cx: "10",
            cy: "10",
            r: "8",
            fill: "none",
            stroke: i,
            strokeWidth: "1.3",
          }),
        ],
      });
      break;
    case "armor":
      o = d.jsx("rect", {
        x: "3.5",
        y: "3.5",
        width: "13",
        height: "13",
        ...c,
      });
      break;
    case "at":
      o = d.jsx("polygon", {
        points: "10,3 17,16 3,16",
        ...c,
      });
      break;
    case "art":
      o = d.jsx("polygon", {
        points: "10,2 17,10 10,18 3,10",
        ...c,
      });
      break;
    case "recon":
      o = d.jsxs(d.Fragment, {
        children: [
          d.jsx("circle", {
            cx: "10",
            cy: "10",
            r: "3.2",
            ...c,
          }),
          d.jsx("circle", {
            cx: "10",
            cy: "10",
            r: "7",
            fill: "none",
            stroke: i,
            strokeWidth: "1",
            opacity: "0.6",
          }),
        ],
      });
      break;
    case "eng":
      o = d.jsx("path", {
        d: "M7.5 2.5h5v5h5v5h-5v5h-5v-5h-5v-5h5z",
        ...c,
      });
      break;
    case "hq":
      o = d.jsxs(d.Fragment, {
        children: [
          d.jsx("circle", {
            cx: "10",
            cy: "10",
            r: "5.5",
            ...c,
          }),
          d.jsx("circle", {
            cx: "10",
            cy: "10",
            r: "8.5",
            fill: "none",
            stroke: i,
            strokeWidth: "1.2",
          }),
          d.jsx("polygon", {
            points:
              "10,5.5 11.3,8.8 14.8,9 12,11.2 13,14.6 10,12.6 7,14.6 8,11.2 5.2,9 8.7,8.8",
            fill: "#fff",
          }),
        ],
      });
      break;
    case "ranger":
      o = d.jsx("polygon", { points: "3,3 17,10 3,17 8,10", ...c });
      break;
    case "scout":
      o = d.jsx("polygon", { points: "10,2.5 16.5,6.2 16.5,13.8 10,17.5 3.5,13.8 3.5,6.2", ...c });
      break;
    case "ltank":
      o = d.jsxs(d.Fragment, {
        children: [
          d.jsx("rect", { x: "2.5", y: "5", width: "15", height: "10", rx: "3.5", ...c }),
          d.jsx("line", { x1: "10", y1: "10", x2: "19", y2: "10", stroke: i, strokeWidth: "1.8" }),
        ],
      });
      break;
    case "mlrs":
      o = d.jsxs(d.Fragment, {
        children: [
          d.jsx("rect", { x: "3", y: "4", width: "14", height: "12", ...c }),
          d.jsx("path", { d: "M5 7h11M5 10h11M5 13h11", stroke: "#06101a", strokeWidth: "1.2" }),
        ],
      });
      break;
    case "aa":
      o = d.jsxs(d.Fragment, {
        children: [
          d.jsx("path", { d: "M3 14a7 7 0 0 1 14 0z", ...c }),
          d.jsx("path", { d: "M7 10l1.5-6M13 10l-1.5-6", stroke: "#fff", strokeWidth: "1.3" }),
        ],
      });
      break;
    case "bomber":
      o = d.jsx("polygon", { points: "19,10 3,2.5 8,10 3,17.5", ...c });
      break;
    case "trench":
      o = d.jsx("rect", { x: "2", y: "7", width: "16", height: "6", fill: "#5a3d1e", stroke: i, strokeWidth: "1.3" });
      break;
    case "bunker":
      o = d.jsx("polygon", { points: "6,2.5 14,2.5 17.5,6 17.5,14 14,17.5 6,17.5 2.5,14 2.5,6", ...c });
      break;
    case "mine":
      o = d.jsx("circle", { cx: "10", cy: "10", r: "6.5", fill: "none", stroke: i, strokeDasharray: "2 2.5" });
      break;
    case "barricade":
      o = d.jsx("path", { d: "M3 4l5 12M8 4L3 16M12 4l5 12M17 4l-5 12", stroke: i, strokeWidth: "1.6" });
      break;
  }
  return d.jsx("svg", {
    width: u,
    height: u,
    viewBox: "0 0 20 20",
    className: "shrink-0",
    children: o,
  });
}
const Pre = ({ children: z }) =>
    d.jsx("pre", {
      className:
        "my-3 overflow-x-auto rounded-lg border border-slate-700 bg-slate-950 p-3 text-[12px] leading-relaxed text-emerald-200",
      children: z,
    }),
  H2 = ({ children: z }) =>
    d.jsx("h2", {
      className:
        "mb-2 mt-8 border-b border-slate-700 pb-1 text-lg font-bold text-cyan-300 first:mt-0",
      children: z,
    }),
  H3 = ({ children: z }) =>
    d.jsx("h3", {
      className:
        "mb-1 mt-5 text-sm font-semibold uppercase tracking-wider text-slate-300",
      children: z,
    }),
  P = ({ children: z }) =>
    d.jsx("p", {
      className: "my-2 text-sm leading-relaxed text-slate-300",
      children: z,
    }),
  Table = ({ head: z, rows: i }) =>
    d.jsx("div", {
      className: "my-3 overflow-x-auto rounded-lg border border-slate-700",
      children: d.jsxs("table", {
        className: "w-full text-left text-xs",
        children: [
          d.jsx("thead", {
            className: "bg-slate-800 text-slate-300",
            children: d.jsx("tr", {
              children: z.map((u) =>
                d.jsx(
                  "th",
                  {
                    className: "px-2.5 py-1.5 font-semibold",
                    children: u,
                  },
                  u,
                ),
              ),
            }),
          }),
          d.jsx("tbody", {
            children: i.map((u, c) =>
              d.jsx(
                "tr",
                {
                  className: "border-t border-slate-800 odd:bg-slate-900/40",
                  children: u.map((o, r) =>
                    d.jsx(
                      "td",
                      {
                        className: "px-2.5 py-1.5 text-slate-300",
                        children: o,
                      },
                      r,
                    ),
                  ),
                },
                c,
              ),
            ),
          }),
        ],
      }),
    });
function DocOverview() {
  return d.jsxs(d.Fragment, {
    children: [
      d.jsx(H2, {
        children: "1 · Executive summary",
      }),
      d.jsxs(P, {
        children: [
          d.jsx("b", {
            children: "War of Dots: Tactical Command",
          }),
          " keeps the instant, vector-clean feel of minimalist dot RTS games (smooth movement, readable frontlines, cycling wounded units) and layers on logistics, asymmetric divisions, procedural terrain and adaptive AI. Everything in this build is playable; items marked ",
          d.jsx("i", {
            children: "spec",
          }),
          " are specified here but not coded.",
        ],
      }),
      d.jsx(H3, {
        children: "Pillars → where they live in the code",
      }),
      d.jsx(Table, {
        head: ["Pillar", "Implementation", "File"],
        rows: [
          [
            "Fluid minimalist combat",
            "Continuous dps model, flow-field steering, separation, cycling, suppression, frontline vectors",
            "engine.ts · render.ts",
          ],
          [
            "Deep macro & logistics",
            "IC / RM / SP, supply flood-fill gated by influence, node upgrades, depots, production queues",
            "engine.ts",
          ],
          [
            "Realistic topography",
            "Perlin + ridge noise, erosion, rivers, biomes, symmetric city/mine placement, weather & day/night",
            "mapgen.ts · engine.ts",
          ],
          [
            "Adaptive AI",
            "Four tiers on a shared command API, influence/strength scoring, counter-building, exchange ratios",
            "ai.ts",
          ],
        ],
      }),
      d.jsx(H3, {
        children: "Feature status",
      }),
      d.jsx(Table, {
        head: ["Feature", "Status"],
        rows: [
          ["Skirmish vs AI (4 tiers)", "✅ playable"],
          ["Avalanche / survival waves", "✅ playable"],
          [
            "Seed generator + live map preview",
            "✅ playable (acts as the editor-lite)",
          ],
          ["Global campaign (24 regions, Blue vs Red)", "✅ playable — see Expansion tab"],
          [
            "Ranked 1v1 / 2v2, replays",
            "📐 spec (§7) — engine is deterministic-ready (fixed substeps, seeded RNG)",
          ],
          ["Manual terrain brush editor / Workshop", "📐 spec (§7)"],
        ],
      }),
      d.jsx(H3, {
        children: "Controls",
      }),
      d.jsxs(P, {
        children: [
          "Left-drag select · right-click move (on enemy = attack-move) · ",
          d.jsx("b", {
            children: "A",
          }),
          " attack-move · ",
          d.jsx("b", {
            children: "S",
          }),
          " stop · ",
          d.jsx("b", {
            children: "R",
          }),
          " cycle wounded · ",
          d.jsx("b", {
            children: "D",
          }),
          " dash · ",
          d.jsx("b", {
            children: "B",
          }),
          " bridge · ",
          d.jsx("b", {
            children: "T",
          }),
          " tank trap · ",
          d.jsx("b", {
            children: "G",
          }),
          " depot · ",
          d.jsx("b", {
            children: "L",
          }),
          " supply lines · ",
          d.jsx("b", {
            children: "Q",
          }),
          " select army · ",
          d.jsx("b", {
            children: "Ctrl+1-9",
          }),
          " groups · wheel zoom · ",
          d.jsx("b", {
            children: "H",
          }),
          " in-game manual.",
        ],
      }),
    ],
  });
}
function DocEconomy() {
  return d.jsxs(d.Fragment, {
    children: [
      d.jsx(H2, {
        children: "2 · Economy & logistics — formulas",
      }),
      d.jsx(Pre, {
        children: `Income (per second, player p, difficulty multiplier m_p; humans m=1)
  IC/s  = m · Σ_cities  base · L_ic[level]        base: capital 4.0, city 2.5      L_ic = [1, 1.5, 2.0]
  RM/s  = m · 1.5 · (#mines held)
  SP gen= Σ_cities (capital 3.0 | city 1.2) · (level≥2 ? 1.2 : 1)  +  2.5 · (#depots)

Upkeep & stock
  SP use = Σ_units  upkeep[type] · (hub within 120 units ? 0.65 : 1)
  SP(t+dt) = clamp( SP + (gen − use)·dt ,  0 ,  250 + 60·#cities )
  Shortage  ⇔  SP = 0 ∧ use > gen   ⇒  damage ×0.8, speed ×0.85 for the whole army

Difficulty income m: Recruit 0.80 · Commander 1.00 · General 1.00 · Grandmaster 1.15

Capture (node n, nearby divisions U within 24 units, uncontested)
  rate = 5 · Σ w_u  per second,  w = 1.5 (infantry) | 1 (others) | 0 (recon, artillery, HQ)
  progress ↓ if capturer ≠ current capBy, flips owner at 100. Contested ⇒ frozen. Decays when abandoned.
  Captured cities lose one fortification level.

Upgrades (selected city)
  Fortify Lv2 150 IC + 40 RM · Lv3 300 IC + 100 RM   → IC ×1.5 / ×2.0, garrison +40% / +60%, supply range ×1.25 / ×1.5
  Logistic Hub 120 IC + 20 RM                        → −35% SP upkeep within 120 units
  Repair Workshop 100 IC + 30 RM                     → heal multiplier ×2 near the city
  Supply Depot 80 IC + 20 RM (8 s build, must sit on supplied ground, >80 units from any node)`,
      }),
      d.jsx(H3, {
        children: "Supply lines & attrition",
      }),
      d.jsx(Pre, {
        children: `Territorial influence (recomputed every 0.5 s on the 110×70 tile grid)
  I_p(tile) = Σ_nodes_p  w_n · max(0, 1 − d/9)   +   Σ_units_p  power_u · max(0, 1 − d/4)
      w_city 3.0 · w_depot 2.0 · w_mine 1.2          power: inf .5, mech .8, armor 1.6, AT .7, art .6, recon .2, eng .3, HQ .8
  tile is BLOCKED for p  ⇔  I_q > I_p + 0.15      (enemy-dominated; supply cannot pass)

Supply network = bounded Dijkstra flood from every held city/depot
  reach(tile) ⇔ pathCost ≤ R_node over passable, un-blocked tiles       (8-neighbour, diagonals 1.41)
  R = base · [1, 1.25, 1.5][level]     base: capital 22 · city 18 · depot 16   (tiles)
  A division is "supplied" if its 3×3 tile neighbourhood intersects the network.

Unsupplied timeline  (t_cut = seconds disconnected,  ue = t_cut − 8)
  ue ≤ 0          grace
  ue > 0          speed ×0.75, regeneration off
  ue > 10         damage ×0.50, morale −4/s
  ue > 30         attrition: HP −1.2 % of max / s until reconnected
  reconnected: t_cut decays at 2× real time.
Encirclement works because enemy units add influence: ≥ 3 surrounding squads flip tiles to BLOCKED and sever the flood.`,
      }),
    ],
  });
}
function DocCombat() {
  const z = UNIT_TYPES;
  return d.jsxs(d.Fragment, {
    children: [
      d.jsx(H2, {
        children: "3 · Division roster",
      }),
      d.jsx(Table, {
        head: [
          "",
          "Division",
          "HP",
          "DPS",
          "Range",
          "Sight",
          "Speed",
          "Armor",
          "IC",
          "RM",
          "SP/s",
          "Build s",
        ],
        rows: UNIT_TYPES.map((i) => {
          const u = UNITS[i];
          return [
            d.jsx(
              UnitIcon,
              {
                type: i,
                size: 18,
              },
              i,
            ),
            d.jsxs(
              "span",
              {
                title: u.desc,
                children: [
                  d.jsx("b", {
                    children: u.name,
                  }),
                  " ",
                  d.jsxs("span", {
                    className: "text-slate-500",
                    children: ["(", u.shape, ")"],
                  }),
                ],
              },
              "n",
            ),
            u.hp,
            u.dps,
            u.range,
            u.sight,
            u.speed,
            u.armor,
            u.ic,
            u.rm,
            u.sp,
            u.build,
          ];
        }),
      }),
      d.jsx(Table, {
        head: ["Division", "Special rules (as implemented)"],
        rows: UNIT_TYPES.map((i) => [UNITS[i].name, UNITS[i].desc]),
      }),
      d.jsx(H3, {
        children: "Counter matrix  M[attacker → defender]",
      }),
      d.jsx("div", {
        className: "my-3 overflow-x-auto rounded-lg border border-slate-700",
        children: d.jsxs("table", {
          className: "w-full text-center text-xs",
          children: [
            d.jsx("thead", {
              className: "bg-slate-800",
              children: d.jsxs("tr", {
                children: [
                  d.jsx("th", {
                    className: "px-2 py-1.5 text-left",
                    children: "atk ↓ / def →",
                  }),
                  z.map((i) =>
                    d.jsx(
                      "th",
                      {
                        className: "px-2 py-1.5",
                        children: UNITS[i].short,
                      },
                      i,
                    ),
                  ),
                ],
              }),
            }),
            d.jsx("tbody", {
              children: z.map((i) =>
                d.jsxs(
                  "tr",
                  {
                    className: "border-t border-slate-800",
                    children: [
                      d.jsx("td", {
                        className: "px-2 py-1.5 text-left font-semibold",
                        children: UNITS[i].short,
                      }),
                      z.map((u) => {
                        const c = COUNTER[i][u];
                        return d.jsx(
                          "td",
                          {
                            className: "px-2 py-1.5 font-mono",
                            style: {
                              background:
                                c >= 1.5
                                  ? "rgba(74,222,128,.22)"
                                  : c <= 0.6
                                    ? "rgba(248,113,113,.18)"
                                    : "transparent",
                            },
                            children: c,
                          },
                          u,
                        );
                      }),
                    ],
                  },
                  i,
                ),
              ),
            }),
          ],
        }),
      }),
      d.jsx(H3, {
        children: "Damage formula (per second, continuous)",
      }),
      d.jsx(Pre, {
        children: `dps_eff = dps_a                                   (if defender is Armor and attacker within ±60° of its heading: max(0.15·dps, dps − 2))

F = M[a][d]
  · (1 − armor_d · (1 − pen_a))                    pen: AT 1.0 · artillery 0.5 · armor 0.5 · others 0
  · C_terrain(d)                                   Mountain 1/1.5 · Urban 0.8 (0.4 vs artillery; ×1/1.3 more for infantry)
                                                   Forest: infantry 1/1.3, others 0.92
  / (1 + garrison_d)                               own city within 48 units: [0, .2, .4, .6][level]
  · L_line                                         1 − 0.05·min(adjacent friendly fighters, 5)  — voided if attacker's local ratio ≥ 3:1
  · aura_a                                         1.15 near a Field HQ
  · morale_a                                       0.75 below 25 morale
  · suppressed_a                                   0.5 while suppressed
  · unsupplied_a                                   0.5 when ue > 10
  · shortage_a                                     0.8 when SP stock empty

ΔHP_d = dps_eff · F · dt
Artillery: rooted (2 s), shell every 1.6 s, splash radius 26 with falloff (1 − 0.5·d/30), min range 50,
           range × [1, 0.88, 0.75] for clear / rain / storm.

Shock: Σ damage within a 2 s window > 0.4·maxHP ∧ not HQ-anchored  ⇒  Suppressed 4 s
       (fire rate ×0.5, forced retreat toward nearest city at 0.85 speed).
Regen: HP += 0.6 % · maxHP · mult · dt  when supplied, ue ≤ 0, 4 s out of combat
       mult = 1 · 3 (near city / HQ) · 6 (city with Workshop)`,
      }),
    ],
  });
}
function DocTerrain() {
  return d.jsxs(d.Fragment, {
    children: [
      d.jsx(H2, {
        children: "4 · Procedural topography",
      }),
      d.jsx(Pre, {
        children: `Heightmap     h = 0.62·fbm(p·3.4) + 0.38·ridge(p·2.6) − 0.22·max(0, 1 − dist_to_HQ/16)
Erosion       6 thermal passes: if (h_i − h_lowNeighbour) > 0.028 move 0.35·(Δ − 0.028) downhill
Bands         percentile thresholds → water < p11 ≤ plains < p80 ≤ mountain < p92.5 ≤ impassable peak
Hydrology     4–6 sources on highlands; steepest-descent 4-connected trace to lakes/map edge (4-connected, so units cannot slip
              diagonally through); widened downstream; bridges/fords every 17–24 tiles
Biomes        swamp: low ∧ wet · forest: fbm(p·7.5) > 0.56 ∧ moisture > 0.44 · plains otherwise
Placement     cities: score = 2·nearWater(3) + 2·(1 − h) + noise; ≥ 12 tiles apart, flattened + urban core
              mines: within 2 tiles of mountains, ≥ 10 tiles from other nodes
Connectivity  Dijkstra from HQ A with carve costs (peak 25, water 14, river 8): carve a minimal pass to every node (mountain passes!)
Roads         shortest-path links between nearest hubs (mech ×1.3 speed)
Symmetry      terrain[N−1−i] = terrain[i]  (180° rotation)  ⇒ identical path distance for both HQs
              + repair loop: any node still unreachable after mirroring is carved on the master half.
              Verified on 60 seeds: 0 unreachable nodes, distance(A→node) == distance(B→mirror node).`,
      }),
      d.jsx(H3, {
        children: "Movement multipliers τ(type, tile)",
      }),
      d.jsx(Table, {
        head: [
          "Terrain",
          "Inf/Eng/HQ",
          "Mech",
          "Armor",
          "AT",
          "Art",
          "Recon",
          "Other effects",
        ],
        rows: [
          [
            "Plains / Urban / Bridge",
            "1.0",
            "1.0",
            "1.0",
            "1.0",
            "1.0",
            "1.0",
            "Mud: heavy ×(1−0.25·mud), others ×(1−0.08·mud)",
          ],
          [
            "Road",
            "1.1",
            "1.3",
            "1.1",
            "1.1",
            "1.1",
            "1.1",
            "overrides mud/forest",
          ],
          [
            "Forest",
            "0.7",
            "0.65",
            "0.5",
            "0.7",
            "0.5",
            "0.85",
            "hides units unless detected; inf +30% defence",
          ],
          [
            "Mountain",
            "0.6",
            "0.5",
            "0.35",
            "0.55",
            "0.4",
            "0.7",
            "+50% cover (÷1.5 damage)",
          ],
          ["Swamp", "0.6", "0.5", "0.3", "0.5", "0.4", "0.7", ""],
          [
            "River / Lake / Peak",
            "✕",
            "✕",
            "✕",
            "✕",
            "✕",
            "✕",
            "bridge (engineer, 3 s) converts river tiles; peaks block sight",
          ],
        ],
      }),
      d.jsx(H3, {
        children: "Weather, day & night",
      }),
      d.jsx(Pre, {
        children: `daylight = ½ + ½·cos(2π·t / 240 s)       night n = clamp(4·(½ − daylight), 0, 1)
sight_radius = sight · (1 − 0.40·n) · (storm ? 0.85 : 1)         recon is exempt and ignores occlusion
weather FSM: Clear ─(70%)→ Rain ─(25%)→ Storm ─(50%)→ Rain/Clear ...  durations 30–120 s
mud' = mud + 0.012·level·dt while raining, − 0.010·dt when dry     (visible as a brown wash on plains)
Line of sight: Bresenham between tiles, a Peak tile blocks (non-recon). Forest units are visible only if
  a friendly unit is within 45, a recon within 120, or they fired in the last 2.5 s.`,
      }),
    ],
  });
}
function DocAI() {
  return d.jsxs(d.Fragment, {
    children: [
      d.jsx(H2, {
        children: "5 · AI architecture",
      }),
      d.jsxs(P, {
        children: [
          "All AIs issue the same commands a human can (enqueue, upgrade, build depot, move/attack-move, cycle, ability) and see the world only through their own fog-of-war (",
          d.jsx("code", {
            children: "unit.seen[owner]",
          }),
          "). Think-interval shrinks with tier, simulating APM.",
        ],
      }),
      d.jsx(Table, {
        head: ["Tier", "Think", "Strategy", "Tactics & micro"],
        rows: TIERS.map((z, i) => [
          d.jsx(
            "b",
            {
              style: {
                color: z.color,
              },
              children: z.name,
            },
            "n",
          ),
          ["2.2 s", "1.4 s", "0.8 s", "0.45 s"][i],
          [
            "Direct attack",
            "Economic expansion",
            "Flank & encircle",
            "Dynamic strategy",
          ][i],
          z.desc,
        ]),
      }),
      d.jsx(Pre, {
        children: `Recruit      wave = idle army ≥ 5 + ⌊t/150⌋ (cap 10) → attack-move to nearest enemy city. No cycling. Weights inf .7 mech .2 armor .1.
Commander    + expansion squads (2 inf) to nearest neutral node (≤ 2 concurrent)  + defend: enemies within 190 of a city pull
             all idle army  + cycle at HP < 15%  + upgrades (fortify, hub)  + threshold 8 + ⌊t/240⌋.
General      + staging at the forward city  + recon scouting of unexplored tiles  + Field HQ follows the main body
             + forward depots when SP gen < 1.1·use  + dash with mech  + cycle at HP < 35% (front-line units only)
             + target scoring (below)  + split: ⅓ of army flanks via a perpendicular waypoint then raids the enemy rear node.
Grandmaster  + counter-building weights  + exchange-ratio gate  + 4-way split (main / predictive flank / feint / raiders)
             + feints retreat on contact to lure defenders  + supply raids on the least-guarded mine/depot.

Target score for enemy node n (General / Grandmaster)
  strength(n) = Σ value(u) for visible enemy units within 220 · (1 + 1.2·garrison[level])     (unexplored ⇒ 600)
  value(u)    = (IC + 1.5·RM) · hp/maxHp
  score(n)    = 1000·V_n / (300 + strength(n)) / (1 + dist(n, staging)/700)      V: capital 3 · city 2 · depot 1.7 · mine 1.2
  → highest score wins (weak, valuable, close).

Grandmaster counter-weights  f_x = share of visible enemy divisions of type x
  w_inf   = 0.20 + 0.9·f_at + 0.9·f_art            (infantry punish AT & artillery)
  w_at    = 0.10 + 1.8·(f_armor + 0.7·f_mech)      (hard counter to heavies)
  w_armor = 0.12 + 1.0·f_inf + 0.4·f_art
  w_mech  = 0.12 + 0.4·f_art + 0.2·f_inf
  w_art   = 0.08 + 0.5·f_inf + 0.4·f_armor         w_recon = w_hq = 0.05
  pick type ∝ w among affordable, capped (recon 3, art 10, HQ 1).

Exchange ratio gate
  myPow = Σ value(u) · (AT vs. armored defenders ? 1.8 : 1)       enPow = strength(target, r=300)·(1 + garrison)
  ratio = myPow / (enPow + 150)      commit if ratio ≥ 1.05 or army ≥ 45, else keep massing at staging.
Predictive flank
  P* = mean over defenders (pos + 8 s · velocity);  waypoint = P* ± 300·⊥(staging→P*)  ⇒ arrives behind the defenders' future line.`,
      }),
    ],
  });
}
function DocArch() {
  return d.jsxs(d.Fragment, {
    children: [
      d.jsx(H2, {
        children: "6 · Technical architecture",
      }),
      d.jsx(H3, {
        children: "Main loop & modules",
      }),
      d.jsx(Pre, {
        children: `requestAnimationFrame(frame)
  dt = min(0.1, Δt) · gameSpeed
  while dt > 0:  world.update(min(dt, 0.05))                      ← fixed-ish substep (deterministic-ready)
      rebuildSpatialHash()                                         ← 40-unit cells, O(n)
      every 0.30 s tickVis()        fog of war + unit.seen flags
      every 0.50 s tickInfluence()  influence maps → control → supply flood → unit.supplied
      every 0.25 s tickUnitSlow()   neighbour counts, HQ aura, garrison, front flag
      economy · captures · production · waves
      for each unit: updateUnit()   supply FSM → target → movement intent → separation → attack
      ai.tick(dt)                   commands go through the same API as the player
      cleanup(dead) · checkWin()
  renderer.draw(world, camera)  →  terrain / mud / territory / nodes / supply lines / frontline / units / fx / fog / weather
  React HUD re-renders at ~6 Hz from a read-only view of the world`,
      }),
      d.jsx(H3, {
        children: "Flow-field navigation",
      }),
      d.jsx(Pre, {
        children: `buildField(stepCost, destTile):                      (pathing.ts)
  Dijkstra (binary heap) from the destination over 8 neighbours, no corner-cutting through blocked tiles
  cost[i]  = integration field         stepCost = terrain(1 | forest 1.5 | mountain 1.9 | swamp 2.2) × (road 0.7)
  dir[i]   = argmin over neighbours of cost  → Int8 (dx, dy)       one field per destination tile, LRU cache of 48
  Invalidate cache when terrain mutates (pontoon bridge).

Steering (per unit, per frame):
  goal = own formation slot (spiral: r = 7.5·√k, θ = k·2.39996) around the clicked tile
  if |goal − p| < 1.8 tiles  → seek goal directly        else  seek centre of the next tile pointed to by dir[tile(p)]
  v = v0·τ·modifiers;  heading smoothed;  axis-separated collision against impassable tiles;  separation push from hash neighbours
Dynamic A* equivalent: because fields are re-integrated only on terrain change, 1 field serves any number of units (O(1) per unit).
Scale-out: fields are independent ⇒ jobifiable (Unity Burst jobs / Godot threads); target 2 000 units @ 60 fps.`,
      }),
      d.jsx(H3, {
        children: "State machines",
      }),
      d.jsx(Pre, {
        children: `Unit behaviour           Idle ⇄ Move ⇄ AttackMove → (target in 0.9·range) Hold&Fire → (target dead) resume
                         any → Suppressed (shock)  → Retreat to city       (HQ-anchored units are immune)
                         any → Cycling (R key / AI) → at node & HP ≥ 85% → return to stored order
                         Engineer → Work(bridge 3 s | trap 2 s) → Idle
Artillery root           Unrooted ──target in range & stationary──▶ Rooting(0→2 s) ──▶ Rooted/Firing
                         Rooted ──move order──▶ Unrooting(2→0 s) ──▶ Unrooted
Supply                   Supplied ──cut──▶ Grace(8 s) ──▶ T1 (−25% speed) ──10 s──▶ T2 (−50% dmg) ──20 s──▶ T3 attrition
Node capture             Owned ─enemy-only presence─▶ drain current owner (capBy≠p) → capBy = p → fill to 100 → flip
Weather                  Clear ⇄ Rain ⇄ Storm      Day ⇄ Dusk ⇄ Night (continuous)
Game                     Running ⇄ Paused → Victory | Defeat (capital lost) | Avalanche wave counter`,
      }),
      d.jsx(H3, {
        children: "Rendering",
      }),
      d.jsx(Pre, {
        children: `Static layers are baked once into offscreen canvases (8 px/tile): terrain + hill-shade + roads, mud mask.
Dynamic tile layers (fog: 110×70 RGBA, territory tint) are written to 1 px/tile canvases and bilinear-scaled ⇒ soft edges at no cost.
Units: primitive vector shapes (circle / ring / square / triangle / diamond / pulse / cross / star-ring); below zoom 0.55 they LOD to 2-px quads.
Frontline vectors: links between adjacent 'front' units (≤ 32 units apart) from the spatial hash.
Accessibility: high-contrast cyan vs. red, shape-coded classes (never colour-only), HP bars, status rings (amber = unsupplied, yellow = suppressed).`,
      }),
      d.jsx(H3, {
        children: "Production engine mapping (Unity DOTS / Godot 4)",
      }),
      d.jsx(Table, {
        head: ["Concept", "This prototype", "DOTS / ECS"],
        rows: [
          [
            "Unit state",
            "plain structs in an array",
            "IComponentData: Transform, Health, Order, Supply, Morale, Weapon",
          ],
          [
            "Spatial queries",
            "uniform hash grid",
            "NativeParallelMultiHashMap, rebuilt per frame in a job",
          ],
          [
            "Flow field",
            "Dijkstra + LRU cache",
            "IJob per destination, Burst-compiled, double-buffered",
          ],
          [
            "Fog / influence",
            "Typed arrays",
            "Compute shader or IJobParallelFor over tiles",
          ],
          [
            "Render",
            "Canvas 2D",
            "GPU instancing / MultiMesh (1 draw call per class)",
          ],
          [
            "AI",
            "think-interval objects",
            "Utility-AI systems at 2–10 Hz, influence maps shared as blob assets",
          ],
        ],
      }),
      d.jsx(H2, {
        children: "7 · Roadmap specs (not in this build)",
      }),
      d.jsx(Pre, {
        children: `Global Campaign   Hex/Voronoi sector graph; each sector = seeded map (§4) with persistent garrisons; IC carries over;
                  AI faction personalities choose tier & composition priors; territory shields supply to adjacent sectors.
Ranked PvP        Deterministic lockstep (fixed 20 Hz sim, integer RNG, command-only network traffic ≈ 1 KB/s);
                  Elo K=32 with provisional 10 games; replay = seed + command log (instant replays at any speed).
Map Editor        Brushes: raise/lower, river path, biome paint, node placement; symmetry assist (180°) + validator that runs
                  the same reachability / equal-distance checks used in mapgen; Workshop = JSON {seed, patches[]}.
Perf budget       2 000 units: hash 0.3 ms · flow steering 1.2 ms · targeting (staggered 5 Hz) 1 ms · influence/supply 1.5 ms @ 2 Hz.`,
      }),
    ],
  });
}
const DOC_TABS = [
  ["Overview", DocOverview],
  ["Economy", DocEconomy],
  ["Divisions & Combat", DocCombat],
  ["Terrain", DocTerrain],
  ["AI", DocAI],
  ["Architecture", DocArch],
  ["Expansion", DocExpansion],
];
function DocsScreen({ onBack: z }) {
  const [i, u] = pt.useState(0),
    c = DOC_TABS[i][1];
  return d.jsxs("div", {
    className: "min-h-screen bg-slate-950 text-slate-200",
    children: [
      d.jsx("div", {
        className:
          "sticky top-0 z-10 border-b border-slate-800 bg-slate-950/95 backdrop-blur",
        children: d.jsxs("div", {
          className:
            "mx-auto flex max-w-5xl flex-wrap items-center gap-2 px-4 py-3",
          children: [
            d.jsx("button", {
              onClick: z,
              className:
                "rounded border border-slate-600 px-3 py-1 text-sm hover:border-cyan-400 hover:bg-slate-800",
              children: "← Menu",
            }),
            d.jsx("span", {
              className: "mr-3 font-bold",
              children: "Design document",
            }),
            DOC_TABS.map(([o], r) =>
              d.jsx(
                "button",
                {
                  onClick: () => u(r),
                  className: `rounded px-3 py-1 text-sm ${i === r ? "bg-cyan-400 font-semibold text-slate-950" : "text-slate-300 hover:bg-slate-800"}`,
                  children: o,
                },
                o,
              ),
            ),
          ],
        }),
      }),
      d.jsx("div", {
        className: "mx-auto max-w-5xl px-4 pb-20 pt-6",
        children: d.jsx(c, {}),
      }),
    ],
  });
}
export { UnitIcon, DocsScreen };
