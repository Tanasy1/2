// @ts-nocheck
import { pt, d } from "./rt";
import { CampaignScreen } from "./campaignUI";
import { loadCampaign, saveCampaign, applyResult } from "./campaignLogic";
import { setPlayerFaction } from "./data";
const setFactionPalette = (f) => setPlayerFaction(f);
import { genMap } from "./mapgen";
import { drawMapPreview } from "./render";
import { TIERS } from "./data";
import { DocsScreen } from "./docs";
import { GameScreen } from "./screen";
function MenuScreen({ onStart: z, onDocs: i, onCampaign }) {
  const [u, c] = pt.useState(() => 1 + Math.floor(Math.random() * 9999)),
    [o, r] = pt.useState("skirmish"),
    [h, y] = pt.useState(1),
    v = pt.useRef(null),
    p = pt.useMemo(() => genMap(u), [u]);
  pt.useEffect(() => {
    v.current && drawMapPreview(v.current, p);
  }, [p]);
  const A = [
        ["Ranked 1v1 / 2v2", "Lockstep netcode, Elo matchmaking, replays"],
    ["Map Editor", "Terrain brushes + seed sharing / Workshop"],
  ];
  return d.jsx("div", {
    className:
      "min-h-screen bg-[radial-gradient(ellipse_at_top,#0f1b2e,#05080f_70%)] px-4 py-8 text-slate-200",
    children: d.jsxs("div", {
      className: "mx-auto max-w-6xl",
      children: [
        d.jsxs("header", {
          className: "mb-8 flex flex-wrap items-end justify-between gap-4",
          children: [
            d.jsxs("div", {
              children: [
                d.jsxs("div", {
                  className: "flex items-center gap-3",
                  children: [
                    d.jsxs("svg", {
                      width: "38",
                      height: "38",
                      viewBox: "0 0 38 38",
                      children: [
                        d.jsx("circle", {
                          cx: "11",
                          cy: "19",
                          r: "6",
                          fill: "#39d0ff",
                        }),
                        d.jsx("circle", {
                          cx: "27",
                          cy: "12",
                          r: "4",
                          fill: "#ff5470",
                        }),
                        d.jsx("circle", {
                          cx: "27",
                          cy: "26",
                          r: "4",
                          fill: "#ff5470",
                        }),
                        d.jsx("circle", {
                          cx: "11",
                          cy: "19",
                          r: "10",
                          fill: "none",
                          stroke: "#39d0ff",
                          strokeOpacity: ".4",
                        }),
                      ],
                    }),
                    d.jsxs("h1", {
                      className:
                        "text-3xl font-black tracking-tight md:text-4xl",
                      children: [
                        "War of Dots ",
                        d.jsx("span", {
                          className: "text-cyan-300",
                          children: "Tactical Command",
                        }),
                      ],
                    }),
                  ],
                }),
                d.jsx("p", {
                  className: "mt-2 max-w-2xl text-sm text-slate-400",
                  children:
                    "A minimalist RTS with a deep spine: three-resource logistics, supply lines you can cut, fourteen division classes, field fortifications, a fuel economy and a persistent global campaign, procedural symmetric terrain, weather, and four tiers of adaptive AI.",
                }),
              ],
            }),
            d.jsx("button", {
              onClick: i,
              className:
                "rounded-lg border border-slate-600 px-4 py-2 text-sm font-semibold hover:border-cyan-400 hover:bg-slate-800",
              children: "Design document & formulas →",
            }),
          ],
        }),
        d.jsxs("div", {
          className: "grid gap-6 lg:grid-cols-[1fr_520px]",
          children: [
            d.jsxs("div", {
              className: "space-y-6",
              children: [
                d.jsxs("section", {
                  children: [
                    d.jsx("h2", {
                      className:
                        "mb-2 text-xs font-semibold uppercase tracking-[0.25em] text-slate-500",
                      children: "Mode",
                    }),
                    d.jsxs("div", {
                      className: "grid gap-3 sm:grid-cols-2",
                      children: [
                        [
                          [
                            "skirmish",
                            "Skirmish",
                            "Capture the enemy capital on a balanced, point-symmetric map.",
                          ],
                          [
                            "avalanche",
                            "Avalanche",
                            "One fortified capital against escalating AI waves. Hold as long as you can.",
                          ],
                        ].map(([M, b, k]) =>
                          d.jsxs(
                            "button",
                            {
                              onClick: () => r(M),
                              className: `rounded-xl border p-4 text-left transition ${o === M ? "border-cyan-400 bg-cyan-400/10" : "border-slate-700 bg-slate-900/60 hover:border-slate-500"}`,
                              children: [
                                d.jsx("div", {
                                  className: "font-bold",
                                  children: b,
                                }),
                                d.jsx("div", {
                                  className: "mt-1 text-xs text-slate-400",
                                  children: k,
                                }),
                              ],
                            },
                            M,
                          ),
                        ),
                        d.jsxs("button", {
                          onClick: onCampaign,
                          className:
                            "rounded-xl border border-amber-300/60 bg-amber-300/10 p-4 text-left transition hover:bg-amber-300/15 sm:col-span-2",
                          children: [
                            d.jsxs("div", {
                              className: "flex items-center justify-between font-bold",
                              children: [
                                "Global Campaign",
                                d.jsx("span", {
                                  className:
                                    "rounded bg-amber-300 px-1.5 py-0.5 text-[9px] uppercase tracking-wider text-slate-950",
                                  children: "new · persistent",
                                }),
                              ],
                            }),
                            d.jsx("div", {
                              className: "mt-1 text-xs text-slate-300",
                              children:
                                "Play Blue (Azure Federation) or Red (Crimson Dominion) across 24 regions: capture territory, manage industry, oil and reserves, fortify the front and conquer the enemy capital. Progress is saved.",
                            }),
                          ],
                        }),
                        A.map(([M, b]) =>
                          d.jsxs(
                            "div",
                            {
                              className:
                                "rounded-xl border border-dashed border-slate-800 bg-slate-900/30 p-3 text-left opacity-60 sm:col-span-1",
                              children: [
                                d.jsxs("div", {
                                  className:
                                    "flex items-center justify-between text-sm font-semibold",
                                  children: [
                                    M,
                                    d.jsx("span", {
                                      className:
                                        "rounded bg-slate-800 px-1.5 py-0.5 text-[9px] uppercase tracking-wider text-slate-400",
                                      children: "spec only",
                                    }),
                                  ],
                                }),
                                d.jsx("div", {
                                  className:
                                    "mt-0.5 text-[11px] text-slate-500",
                                  children: b,
                                }),
                              ],
                            },
                            M,
                          ),
                        ),
                      ],
                    }),
                  ],
                }),
                d.jsxs("section", {
                  className: o === "avalanche" ? "opacity-50" : "",
                  children: [
                    d.jsxs("h2", {
                      className:
                        "mb-2 text-xs font-semibold uppercase tracking-[0.25em] text-slate-500",
                      children: [
                        "AI opponent ",
                        o === "avalanche" && "(waves scale on their own)",
                      ],
                    }),
                    d.jsx("div", {
                      className: "grid gap-3 sm:grid-cols-2",
                      children: TIERS.map((M) =>
                        d.jsxs(
                          "button",
                          {
                            disabled: o === "avalanche",
                            onClick: () => y(M.id),
                            className: `rounded-xl border p-3 text-left transition ${h === M.id ? "bg-slate-800" : "border-slate-700 bg-slate-900/60 hover:border-slate-500"}`,
                            style:
                              h === M.id
                                ? {
                                    borderColor: M.color,
                                  }
                                : void 0,
                            children: [
                              d.jsxs("div", {
                                className: "flex items-center justify-between",
                                children: [
                                  d.jsx("b", {
                                    style: {
                                      color: M.color,
                                    },
                                    children: M.name,
                                  }),
                                  d.jsx("span", {
                                    className: "text-[10px] text-slate-500",
                                    children: M.sub,
                                  }),
                                ],
                              }),
                              d.jsx("div", {
                                className: "mt-1 text-xs text-slate-400",
                                children: M.desc,
                              }),
                            ],
                          },
                          M.id,
                        ),
                      ),
                    }),
                  ],
                }),
                d.jsxs("section", {
                  className: "flex flex-wrap items-center gap-3",
                  children: [
                    d.jsx("button", {
                      onClick: () => z(u, o, h),
                      className:
                        "rounded-xl bg-cyan-400 px-8 py-3 text-base font-black text-slate-950 shadow-lg shadow-cyan-500/20 transition hover:bg-cyan-300",
                      children: "DEPLOY",
                    }),
                    d.jsxs("span", {
                      className: "text-xs text-slate-500",
                      children: [
                        "Press ",
                        d.jsx("kbd", {
                          className: "rounded bg-slate-800 px-1",
                          children: "H",
                        }),
                        " in-game for the field manual.",
                      ],
                    }),
                  ],
                }),
              ],
            }),
            d.jsxs("section", {
              className:
                "rounded-2xl border border-slate-700 bg-slate-900/60 p-4",
              children: [
                d.jsxs("div", {
                  className: "mb-3 flex items-center justify-between gap-2",
                  children: [
                    d.jsx("h2", {
                      className:
                        "text-xs font-semibold uppercase tracking-[0.25em] text-slate-500",
                      children: "Map seed generator",
                    }),
                    d.jsxs("div", {
                      className: "flex items-center gap-2",
                      children: [
                        d.jsx("input", {
                          type: "number",
                          value: u,
                          onChange: (M) =>
                            c(Math.max(1, Math.floor(+M.target.value || 1))),
                          className:
                            "w-24 rounded border border-slate-600 bg-slate-950 px-2 py-1 text-sm tabular-nums outline-none focus:border-cyan-400",
                        }),
                        d.jsx("button", {
                          onClick: () =>
                            c(1 + Math.floor(Math.random() * 99999)),
                          className:
                            "rounded border border-slate-600 px-3 py-1 text-sm hover:border-cyan-400 hover:bg-slate-800",
                          children: "🎲 Random",
                        }),
                      ],
                    }),
                  ],
                }),
                d.jsx("canvas", {
                  ref: v,
                  width: 480,
                  height: 305,
                  className: "w-full rounded-lg border border-slate-800",
                }),
                d.jsx("div", {
                  className:
                    "mt-3 grid grid-cols-3 gap-x-3 gap-y-1 text-[11px] text-slate-400",
                  children: [
                    ["#2c3e34", "Plains"],
                    ["#1b3f2d", "Forest"],
                    ["#565b64", "Mountain"],
                    ["#8d939e", "Peak (impassable)"],
                    ["#324c4a", "Swamp"],
                    ["#112a4c", "Lake"],
                    ["#225684", "River"],
                    ["#967648", "Bridge / ford"],
                    ["#5e5a64", "Urban"],
                  ].map(([M, b]) =>
                    d.jsxs(
                      "span",
                      {
                        className: "flex items-center gap-1.5",
                        children: [
                          d.jsx("i", {
                            className: "inline-block h-2.5 w-2.5 rounded-sm",
                            style: {
                              background: M,
                            },
                          }),
                          b,
                        ],
                      },
                      b,
                    ),
                  ),
                }),
                d.jsx("p", {
                  className: "mt-3 text-[11px] leading-relaxed text-slate-500",
                  children:
                    "Maps are generated from layered Perlin noise, thermal erosion, downhill river tracing and biome masks. Point symmetry plus a connectivity repair pass guarantee equal pathing distance between both HQs.",
                }),
              ],
            }),
          ],
        }),
      ],
    }),
  });
}
function App() {
  const [z, i] = pt.useState({ k: "menu" });
  const [camp, setCampRaw] = pt.useState(() => loadCampaign());
  const setCamp = (s) => {
    saveCampaign(s);
    setCampRaw(s);
  };
  if (z.k === "docs") return d.jsx(DocsScreen, { onBack: () => i({ k: "menu" }) });
  if (z.k === "campaign")
    return d.jsx(CampaignScreen, {
      state: camp,
      setState: setCamp,
      existingSave: camp,
      onExit: () => i({ k: "menu" }),
      onBattle: (cfg, ctx) => {
        setFactionPalette(camp.faction);
        i({ k: "cgame", cfg, ctx, run: (z.run || 0) + 1 });
      },
    });
  if (z.k === "cgame") {
    const finish = (summary) => {
      setCamp(applyResult(camp, z.ctx, summary));
      setPlayerFaction("blue");
      i({ k: "campaign" });
    };
    return d.jsx(
      GameScreen,
      {
        seed: z.cfg.seed,
        mode: "skirmish",
        tier: z.cfg.tier,
        opts: z.cfg.opts,
        onResult: finish,
        // leaving mid-battle counts as a full retreat (defeat, units that survive are lost to the rout)
        onExit: () => {
          if (window.confirm("Abandon the battle? It counts as a defeat and your deployed divisions are lost.")) {
            finish({ winner: 1, survivors: {}, res: { ic: 0, rm: 0, fu: 0 } });
          }
        },
        onRestart: () => {},
      },
      z.run,
    );
  }
  if (z.k === "game") {
    const u = z;
    return d.jsx(
      GameScreen,
      {
        seed: u.seed,
        mode: u.mode,
        tier: u.tier,
        onExit: () => i({ k: "menu" }),
        onRestart: () => i({ ...u, run: u.run + 1 }),
      },
      u.run,
    );
  }
  return d.jsx(MenuScreen, {
    onStart: (u, c, o) => {
      setPlayerFaction("blue");
      i({ k: "game", seed: u, mode: c, tier: o, run: 0 });
    },
    onDocs: () => i({ k: "docs" }),
    onCampaign: () => i({ k: "campaign" }),
  });
}
export { App };
