// @ts-nocheck
import { d, pt } from "./rt";
import { World } from "./engineExt";
import { AIController } from "./ai";
import { Renderer } from "./render";
import {
  WORLD_W,
  WORLD_H,
  TILE,
  UNITS,
  TIERS,
  COLORS,
  UNIT_TYPES,
} from "./data";
import { UnitIcon } from "./docs";
import { ExtraHud, handleExtKey, handleExtClick, computePlace, computeRings, HelpExtra } from "./hud";
import { isStatic, WEATHER_NAMES, DEPOT_TRAIN } from "./data";
const fmt0 = (z) => Math.floor(z).toString(),
  fmtTime = (z) =>
    `${Math.floor(z / 60)}:${String(Math.floor(z % 60)).padStart(2, "0")}`;
function createSession(z, i, u, opts = {}) {
  const c = new World(z, i, u, opts);
  return (
    i === "skirmish" && (c.ai = new AIController(c, 1, u)),
    {
      world: c,
      rend: new Renderer(c),
      cam: {
        x: 0,
        y: 0,
        z: 1,
      },
      keys: new Set(),
      box: null,
      speed: 1,
      paused: !1,
      pending: null,
      selNode: -1,
      groups: [],
      mouse: {
        x: 0,
        y: 0,
      },
      showSupply: !1,
      vw: 800,
      vh: 600,
      pan: null,
      lastClick: 0,
      time: 0,
      centered: !1,
      boxActive: !1,
    }
  );
}
function Btn({
  children: z,
  onClick: i,
  active: u,
  disabled: c,
  title: o,
  className: r = "",
}) {
  return d.jsx("button", {
    title: o,
    disabled: c,
    onClick: i,
    className: `rounded border px-2 py-1 text-[11px] font-medium transition ${c ? "cursor-not-allowed border-slate-800 bg-slate-900/60 text-slate-600" : u ? "border-cyan-300 bg-cyan-400/20 text-cyan-100" : "border-slate-600/70 bg-slate-800/80 text-slate-200 hover:border-cyan-400/70 hover:bg-slate-700/80"} ${r}`,
    children: z,
  });
}
function GameScreen({ seed: z, mode: i, tier: u, onExit: c, onRestart: o, opts: gopts, onResult }) {
  const [r] = pt.useState(() => createSession(z, i, u, gopts || {})),
    [, h] = pt.useReducer((T) => T + 1, 0),
    [y, v] = pt.useState(!1),
    p = pt.useRef(null),
    A = pt.useRef(null),
    M = pt.useRef(null),
    b = r.world,
    k = () => b.units.filter((T) => T.owner === 0 && T.hp > 0 && T.selected),
    V = () => {
      for (const T of b.units) T.selected = !1;
    },
    L = (T, U = !1) => {
      U || V();
      for (const Z of T) isStatic(Z.type) || (Z.selected = !0);
      ((r.selNode = -1), h());
    },
    I = (T, U) => ({
      x: r.cam.x + T / r.cam.z,
      y: r.cam.y + U / r.cam.z,
    }),
    le = (T, U) => {
      ((r.cam.x = T - r.vw / 2 / r.cam.z), (r.cam.y = U - r.vh / 2 / r.cam.z));
    },
    ee = () => {
      const T = r.cam;
      ((T.x = Math.max(-120, Math.min(WORLD_W - r.vw / T.z + 120, T.x))),
        (T.y = Math.max(-120, Math.min(WORLD_H - r.vh / T.z + 120, T.y))));
    },
    F = (T, U) =>
      b.fx.push({
        k: "ring",
        x: T,
        y: U,
        x2: 0,
        y2: 0,
        t: 0.5,
        max: 0.5,
        c: 0,
      }),
    W = (T, U, Z = !1) => {
      const He = k();
      if (!He.length) {
        const pe = r.selNode >= 0 ? b.nodes[r.selNode] : null;
        pe &&
          pe.owner === 0 &&
          (pe.type === "city" || pe.type === "depot") &&
          ((pe.rally = {
            x: T,
            y: U,
          }),
          b.log(`${pe.name}: rally point set`, "#9bd"),
          F(T, U),
          h());
        return;
      }
      let Qe = Z;
      for (const pe of b.units)
        pe.owner === 1 &&
          pe.seen[0] &&
          Math.hypot(pe.x - T, pe.y - U) < 16 &&
          (Qe = !0);
      for (const pe of b.nodes)
        pe.owner !== 0 &&
          b.explored[0][pe.ti] &&
          Math.hypot(pe.x - T, pe.y - U) < 20 &&
          (Qe = !0);
      (b.orderMove(He, T, U, Qe ? "amove" : "move"), F(T, U));
    },
    _ = () => {
      const T = k(),
        U = T.length
          ? T.filter((Z) => Z.hp / Z.maxHp < 0.6)
          : b.units.filter((Z) => Z.owner === 0 && Z.hp / Z.maxHp < 0.4);
      (b.orderCycle(U),
        b.log(
          U.length
            ? `Cycling ${U.length} wounded divisions to city rings`
            : "No wounded divisions to cycle",
          "#9bd",
        ),
        h());
    },
    K = (T) => {
      const U = k();
      if (T === "dash")
        U.filter((Z) => Z.type === "mech").forEach((Z) => b.ability(Z, "dash"));
      else {
        const Z = U.find((He) => He.type === "eng" && !He.work);
        Z && b.ability(Z, T);
      }
      h();
    },
    P = () => {
      (b.orderStop(k()), h());
    };
  pt.useEffect(() => {
    let T = 0,
      U = performance.now();
    const Z = A.current,
      He = M.current,
      Qe = Z.getContext("2d"),
      pe = He.getContext("2d"),
      st = Math.min(2, window.devicePixelRatio || 1),
      Je = () => {
        const De = p.current.getBoundingClientRect();
        if (
          ((Z.width = Math.floor(De.width * st)),
          (Z.height = Math.floor(De.height * st)),
          (r.vw = De.width),
          (r.vh = De.height),
          !r.centered)
        ) {
          r.centered = !0;
          const Fe = b.nodes[0];
          ((r.cam.z = Math.min(1.1, Math.max(0.6, De.width / 1100))),
            le(Fe.x, Fe.y));
        }
      };
    Je();
    const Yt = new ResizeObserver(Je);
    Yt.observe(p.current);
    const kt = (De) => {
      const Fe = Math.min(0.1, (De - U) / 1e3);
      ((U = De), (r.time += Fe));
      const xe = (640 * Fe) / r.cam.z,
        je = r.keys.has("shift");
      if (
        ((r.keys.has("arrowup") || (je && r.keys.has("w"))) && (r.cam.y -= xe),
        (r.keys.has("arrowdown") || (je && r.keys.has("s"))) && (r.cam.y += xe),
        (r.keys.has("arrowleft") || (je && r.keys.has("a"))) && (r.cam.x -= xe),
        (r.keys.has("arrowright") || (je && r.keys.has("d"))) &&
          (r.cam.x += xe),
        ee(),
        !r.paused && b.winner < 0)
      ) {
        let ct = Fe * r.speed;
        for (; ct > 1e-6;) {
          const ta = Math.min(ct, 0.05);
          (b.update(ta), (ct -= ta));
        }
      }
      (r.rend.draw(Qe, Z.width, Z.height, r.cam, st, {
        box: r.box,
        showSupply: r.showSupply,
        selNode: r.selNode,
        place: computePlace(r, I(r.mouse.x, r.mouse.y)),
        rings: computeRings(r),
        time: r.time,
        ghost:
          r.pending === "depot"
            ? (() => {
                const ct = I(r.mouse.x, r.mouse.y);
                return {
                  x: ct.x,
                  y: ct.y,
                  ok: b.canBuildDepot(0, ct.x, ct.y) && b.canAfford(0, 80, 20),
                  r: 16 * TILE * 0.8,
                };
              })()
            : null,
      }),
        r.rend.drawMinimap(pe, He.width, He.height, r.cam, r.vw, r.vh),
        (T = requestAnimationFrame(kt)));
    };
    T = requestAnimationFrame(kt);
    const We = window.setInterval(() => h(), 160),
      ut = (De) => {
        De.preventDefault();
        const Fe = Z.getBoundingClientRect(),
          xe = De.clientX - Fe.left,
          je = De.clientY - Fe.top,
          ct = I(xe, je);
        ((r.cam.z = Math.max(
          0.3,
          Math.min(2.6, r.cam.z * (De.deltaY < 0 ? 1.12 : 1 / 1.12)),
        )),
          (r.cam.x = ct.x - xe / r.cam.z),
          (r.cam.y = ct.y - je / r.cam.z));
      };
    Z.addEventListener("wheel", ut, {
      passive: !1,
    });
    const Ft = (De) => {
        const Fe = De.key.toLowerCase();
        if (De.target?.tagName !== "INPUT") {
          if ((r.keys.add(Fe), De.ctrlKey && /^[1-9]$/.test(Fe))) {
            (De.preventDefault(),
              (r.groups[+Fe] = k().map((xe) => xe.id)),
              b.log(`Control group ${Fe} set`, "#9bd"),
              h());
            return;
          }
          if (De.ctrlKey && Fe === "a") {
            (De.preventDefault(),
              L(b.units.filter((xe) => xe.owner === 0 && xe.type !== "recon")));
            return;
          }
          if (/^[1-9]$/.test(Fe)) {
            const xe = (r.groups[+Fe] || [])
              .map((je) => b.byId.get(je))
              .filter((je) => !!je && je.hp > 0);
            xe.length &&
              (L(xe),
              Date.now() - r.lastClick < 350 && le(xe[0].x, xe[0].y),
              (r.lastClick = Date.now()));
            return;
          }
          if (handleExtKey(r, Fe, De, h)) return;
          switch (Fe) {
            case "a":
              k().length && ((r.pending = "amove"), h());
              break;
            case "s":
              P();
              break;
            case "r":
              _();
              break;
            case "d":
              K("dash");
              break;
            case "b":
              K("bridge");
              break;
            case "t":
              K("trap");
              break;
            case "g":
              ((r.pending = r.pending === "depot" ? null : "depot"), h());
              break;
            case "l":
              ((r.showSupply = !r.showSupply), h());
              break;
            case "p":
              ((r.paused = !r.paused), h());
              break;
            case "h":
              v((xe) => !xe);
              break;
            case "=":
            case "+":
              ((r.speed = Math.min(3, r.speed + 1)), h());
              break;
            case "-":
              ((r.speed = Math.max(1, r.speed - 1)), h());
              break;
            case "q":
              L(
                b.units.filter(
                  (xe) =>
                    xe.owner === 0 &&
                    xe.hp > 0 &&
                    xe.type !== "recon" &&
                    xe.type !== "eng",
                ),
              );
              break;
            case " ": {
              De.preventDefault();
              const xe = k();
              xe.length ? le(xe[0].x, xe[0].y) : le(b.nodes[0].x, b.nodes[0].y);
              break;
            }
            case "tab": {
              De.preventDefault();
              const xe = b.nodes.filter(
                (je) => je.owner === 0 && je.type === "city",
              );
              if (xe.length) {
                const je = xe.findIndex((ta) => ta.id === r.selNode),
                  ct = xe[(je + 1) % xe.length];
                (V(), (r.selNode = ct.id), le(ct.x, ct.y), h());
              }
              break;
            }
            case "escape":
              (r.pending ? (r.pending = null) : (V(), (r.selNode = -1)), h());
              break;
          }
        }
      },
      $e = (De) => r.keys.delete(De.key.toLowerCase());
    return (
      window.addEventListener("keydown", Ft),
      window.addEventListener("keyup", $e),
      () => {
        (cancelAnimationFrame(T),
          clearInterval(We),
          Yt.disconnect(),
          Z.removeEventListener("wheel", ut),
          window.removeEventListener("keydown", Ft),
          window.removeEventListener("keyup", $e));
      }
    );
  }, []);
  const ie = (T) => {
      const U = A.current.getBoundingClientRect();
      return {
        x: T.clientX - U.left,
        y: T.clientY - U.top,
      };
    },
    Ge = (T) => {
      const U = ie(T);
      ((r.mouse = U), T.target.setPointerCapture?.(T.pointerId));
      const Z = I(U.x, U.y);
      if (T.button === 1) {
        r.pan = {
          x: T.clientX,
          y: T.clientY,
        };
        return;
      }
      if (T.button === 2) {
        if (r.pending) {
          ((r.pending = null), h());
          return;
        }
        W(Z.x, Z.y);
        return;
      }
      if (T.button === 0) {
        if (handleExtClick(r, Z, T, h)) return;
        if (r.pending === "amove") {
          (W(Z.x, Z.y, !0), (r.pending = null), h());
          return;
        }
        if (r.pending === "depot") {
          (b.buildDepot(0, Z.x, Z.y)
            ? T.shiftKey || (r.pending = null)
            : b.log(
                "Depot needs supplied ground, 6+ tiles from other nodes, and 80 IC / 20 RM.",
                "#fca5a5",
              ),
            h());
          return;
        }
        ((r.box = {
          x0: U.x,
          y0: U.y,
          x1: U.x,
          y1: U.y,
        }),
          (r.boxActive = !0));
      }
    },
    il = (T) => {
      const U = ie(T);
      ((r.mouse = U),
        r.pan &&
          ((r.cam.x -= (T.clientX - r.pan.x) / r.cam.z),
          (r.cam.y -= (T.clientY - r.pan.y) / r.cam.z),
          (r.pan = {
            x: T.clientX,
            y: T.clientY,
          })),
        r.boxActive && r.box && ((r.box.x1 = U.x), (r.box.y1 = U.y)));
    },
    bt = (T) => {
      const U = ie(T);
      if (T.button === 1) {
        r.pan = null;
        return;
      }
      if (T.button !== 0 || !r.boxActive || !r.box) return;
      const Z = r.box;
      if (
        ((r.box = null),
        (r.boxActive = !1),
        !(Math.abs(Z.x1 - Z.x0) < 5 && Math.abs(Z.y1 - Z.y0) < 5))
      ) {
        const We = I(Math.min(Z.x0, Z.x1), Math.min(Z.y0, Z.y1)),
          ut = I(Math.max(Z.x0, Z.x1), Math.max(Z.y0, Z.y1)),
          Ft = b.units.filter(
            ($e) =>
              $e.owner === 0 &&
              $e.hp > 0 &&
              $e.x >= We.x &&
              $e.x <= ut.x &&
              $e.y >= We.y &&
              $e.y <= ut.y,
          );
        L(Ft, T.shiftKey);
        return;
      }
      const Qe = I(U.x, U.y);
      let pe = null,
        st = 14 / Math.sqrt(r.cam.z);
      for (const We of b.units) {
        if (We.owner !== 0 || We.hp <= 0) continue;
        const ut = Math.hypot(We.x - Qe.x, We.y - Qe.y) - UNITS[We.type].r;
        ut < st && ((st = ut), (pe = We));
      }
      const Je = Date.now() - r.lastClick < 320;
      if (((r.lastClick = Date.now()), pe)) {
        if (Je) {
          const We = pe.type,
            ut = I(0, 0),
            Ft = I(r.vw, r.vh);
          L(
            b.units.filter(
              ($e) =>
                $e.owner === 0 &&
                $e.type === We &&
                $e.x > ut.x &&
                $e.x < Ft.x &&
                $e.y > ut.y &&
                $e.y < Ft.y,
            ),
            T.shiftKey,
          );
        } else T.shiftKey ? ((pe.selected = !pe.selected), h()) : L([pe]);
        return;
      }
      let Yt = -1,
        kt = 22;
      for (const We of b.nodes) {
        const ut = Math.hypot(We.x - Qe.x, We.y - Qe.y);
        ut < kt && b.explored[0][We.ti] && ((kt = ut), (Yt = We.id));
      }
      (V(), (r.selNode = Yt), h());
    },
    Xe = (T) => {
      const U = M.current.getBoundingClientRect();
      return {
        x: ((T.clientX - U.left) / U.width) * WORLD_W,
        y: ((T.clientY - U.top) / U.height) * WORLD_H,
      };
    },
    Et = (T) => {
      const U = Xe(T);
      if (T.button === 2) {
        W(U.x, U.y);
        return;
      }
      (T.target.setPointerCapture?.(T.pointerId), le(U.x, U.y));
    },
    xt = (T) => {
      if (T.buttons & 1) {
        const U = Xe(T);
        le(U.x, U.y);
      }
    },
    ke = b.res[0],
    O = k(),
    G = r.selNode >= 0 ? b.nodes[r.selNode] : null,
    ne =
      G && G.owner === 0 && (G.type === "city" || G.type === "depot")
        ? G
        : b.nodes[0].owner === 0
          ? b.nodes[0]
          : (b.nodes.find((T) => T.owner === 0 && T.type === "city") ?? null),
    ye = b.units.filter((T) => T.owner === 0),
    be = ye.filter((T) => T.unsupT > 8).length,
    g = ke.spGen - ke.spUse,
    x = WEATHER_NAMES[b.weather] ?? "☀ Clear",
    C = b.night > 0.5 ? "🌙 Night" : b.night > 0.05 ? "🌆 Dusk" : "☀ Day",
    q = b.logs.filter((T) => b.time - T.t < 14).slice(-6),
    Q = {};
  for (const T of O) (Q[T.type] ||= []).push(T);
  const J = O.length ? O.reduce((T, U) => T + U.hp / U.maxHp, 0) / O.length : 0;
  return d.jsxs("div", {
    className:
      "fixed inset-0 flex select-none flex-col bg-slate-950 text-slate-200",
    onContextMenu: (T) => T.preventDefault(),
    children: [
      d.jsxs("div", {
        ref: p,
        className: "relative min-h-0 flex-1 overflow-hidden",
        children: [
          d.jsx("canvas", {
            ref: A,
            className: "block h-full w-full touch-none",
            style: {
              cursor: r.pending ? "crosshair" : "default",
            },
            onPointerDown: Ge,
            onPointerMove: il,
            onPointerUp: bt,
          }),
          d.jsx(ExtraHud, { session: r, refresh: h }),
          d.jsxs("div", {
            className:
              "pointer-events-none absolute inset-x-0 top-0 flex flex-wrap items-start gap-2 p-2",
            children: [
              d.jsxs("div", {
                className:
                  "pointer-events-auto flex items-center gap-4 rounded-lg border border-slate-700/70 bg-slate-950/80 px-3 py-1.5 text-xs backdrop-blur",
                children: [
                  d.jsxs("div", {
                    title: "Industrial Capital — recruitment & upgrades",
                    children: [
                      d.jsx("span", {
                        className: "text-amber-300",
                        children: "IC",
                      }),
                      " ",
                      d.jsx("b", {
                        className: "text-sm tabular-nums",
                        children: fmt0(ke.ic),
                      }),
                      " ",
                      d.jsxs("span", {
                        className: "text-slate-500",
                        children: ["+", ke.icRate.toFixed(1), "/s"],
                      }),
                    ],
                  }),
                  d.jsxs("div", {
                    title: "Raw Materials — heavy divisions",
                    children: [
                      d.jsx("span", {
                        className: "text-orange-300",
                        children: "RM",
                      }),
                      " ",
                      d.jsx("b", {
                        className: "text-sm tabular-nums",
                        children: fmt0(ke.rm),
                      }),
                      " ",
                      d.jsxs("span", {
                        className: "text-slate-500",
                        children: ["+", ke.rmRate.toFixed(1), "/s"],
                      }),
                    ],
                  }),
                  d.jsxs("div", {
                    title: "Supply Points — upkeep stock",
                    children: [
                      d.jsx("span", {
                        className: "text-emerald-300",
                        children: "SP",
                      }),
                      " ",
                      d.jsx("b", {
                        className: "text-sm tabular-nums",
                        children: fmt0(ke.sp),
                      }),
                      " ",
                      d.jsxs("span", {
                        className:
                          g >= 0 ? "text-emerald-400" : "text-rose-400",
                        children: [g >= 0 ? "+" : "", g.toFixed(1), "/s"],
                      }),
                    ],
                  }),
                  d.jsxs("div", {
                    className: "text-slate-400",
                    children: [
                      "Army ",
                      d.jsx("b", {
                        className: "text-slate-100",
                        children: ye.length,
                      }),
                      " ",
                      d.jsx("span", {
                        className: "text-slate-600",
                        children: "vs",
                      }),
                      " ",
                      d.jsx("b", {
                        className: "text-rose-300",
                        children: b.count(1),
                      }),
                    ],
                  }),
                ],
              }),
              d.jsxs("div", {
                className:
                  "pointer-events-auto flex items-center gap-3 rounded-lg border border-slate-700/70 bg-slate-950/80 px-3 py-1.5 text-xs backdrop-blur",
                children: [
                  d.jsx("span", {
                    className: "font-mono text-sm",
                    children: fmtTime(b.time),
                  }),
                  d.jsx("span", {
                    children: C,
                  }),
                  d.jsx("span", {
                    children: x,
                  }),
                  b.mud > 0.05 &&
                    d.jsxs("span", {
                      className: "text-amber-700",
                      title: "Plains turning to mud: heavy units −25%",
                      children: ["Mud ", Math.round(b.mud * 100), "%"],
                    }),
                  i === "avalanche" &&
                    d.jsxs("span", {
                      className: "text-rose-300",
                      children: [
                        "Wave ",
                        d.jsx("b", {
                          children: b.wave,
                        }),
                        " · next ",
                        Math.max(0, Math.ceil(b.waveT)),
                        "s",
                      ],
                    }),
                  i === "skirmish" &&
                    d.jsxs("span", {
                      style: {
                        color: TIERS[u].color,
                      },
                      children: ["AI: ", TIERS[u].name],
                    }),
                ],
              }),
              d.jsxs("div", {
                className:
                  "pointer-events-auto ml-auto flex items-center gap-1 rounded-lg border border-slate-700/70 bg-slate-950/80 p-1.5 backdrop-blur",
                children: [
                  d.jsx(Btn, {
                    onClick: () => {
                      ((r.paused = !r.paused), h());
                    },
                    active: r.paused,
                    title: "Pause (P)",
                    children: r.paused ? "▶" : "⏸",
                  }),
                  [1, 2, 3].map((T) =>
                    d.jsxs(
                      Btn,
                      {
                        onClick: () => {
                          ((r.speed = T), h());
                        },
                        active: r.speed === T,
                        children: [T, "×"],
                      },
                      T,
                    ),
                  ),
                  d.jsx(Btn, {
                    onClick: () => {
                      ((r.showSupply = !r.showSupply), h());
                    },
                    active: r.showSupply,
                    title: "Show supply lines (L)",
                    children: "Supply",
                  }),
                  d.jsx(Btn, {
                    onClick: () => v(!0),
                    title: "Help (H)",
                    children: "?",
                  }),
                  d.jsx(Btn, {
                    onClick: c,
                    children: "Exit",
                  }),
                ],
              }),
            ],
          }),
          d.jsxs("div", {
            className:
              "pointer-events-none absolute left-2 top-14 flex flex-col gap-1",
            children: [
              ke.shortage &&
                d.jsx("div", {
                  className:
                    "rounded bg-rose-600/80 px-2 py-0.5 text-[11px] font-semibold",
                  children: "SUPPLY SHORTAGE — damage −20%, speed −15%",
                }),
              be > 0 &&
                d.jsxs("div", {
                  className:
                    "rounded bg-amber-600/80 px-2 py-0.5 text-[11px] font-semibold",
                  children: [
                    be,
                    " division",
                    be > 1 ? "s" : "",
                    " cut off from supply",
                  ],
                }),
              q.map((T, U) =>
                d.jsx(
                  "div",
                  {
                    className:
                      "max-w-md rounded bg-slate-950/70 px-2 py-0.5 text-[11px]",
                    style: {
                      color: T.c,
                    },
                    children: T.msg,
                  },
                  U,
                ),
              ),
            ],
          }),
          r.pending &&
            d.jsx("div", {
              className:
                "pointer-events-none absolute left-1/2 top-16 -translate-x-1/2 rounded-full bg-cyan-500/90 px-4 py-1 text-xs font-semibold text-slate-950",
              children:
                r.pending === "amove"
                  ? "Attack-move: left-click a destination (Esc to cancel)"
                  : "Place Supply Depot inside your supplied territory (Shift = repeat, Esc cancels)",
            }),
          r.paused &&
            b.winner < 0 &&
            d.jsx("div", {
              className:
                "pointer-events-none absolute inset-0 flex items-center justify-center",
              children: d.jsx("div", {
                className:
                  "rounded-xl bg-slate-950/80 px-8 py-4 text-2xl font-bold tracking-widest",
                children: "PAUSED",
              }),
            }),
          b.winner >= 0 &&
            d.jsx("div", {
              className:
                "absolute inset-0 flex items-center justify-center bg-slate-950/70 backdrop-blur-sm",
              children: d.jsxs("div", {
                className:
                  "w-[min(92vw,440px)] rounded-2xl border border-slate-600 bg-slate-900 p-6 text-center shadow-2xl",
                children: [
                  d.jsxs("div", {
                    className:
                      "text-xs uppercase tracking-[0.3em] text-slate-400",
                    children: [
                      gopts?.title ?? (i === "avalanche" ? "Avalanche" : "Skirmish"),
                      " · seed ",
                      z,
                    ],
                  }),
                  d.jsx("div", {
                    className: `mt-2 text-4xl font-black ${b.winner === 0 ? "text-cyan-300" : "text-rose-400"}`,
                    children:
                      i === "avalanche"
                        ? `Survived ${b.wave} wave${b.wave === 1 ? "" : "s"}`
                        : b.winner === 0
                          ? "VICTORY"
                          : "DEFEAT",
                  }),
                  d.jsx("div", {
                    className: "mt-4 grid grid-cols-4 gap-2 text-xs",
                    children: [
                      ["Time", fmtTime(b.time)],
                      ["Kills", b.stats[0].kills],
                      ["Lost", b.stats[0].lost],
                      ["Captured", b.stats[0].caps],
                    ].map(([T, U]) =>
                      d.jsxs(
                        "div",
                        {
                          className: "rounded bg-slate-800 p-2",
                          children: [
                            d.jsx("div", {
                              className: "text-slate-400",
                              children: T,
                            }),
                            d.jsx("div", {
                              className: "text-lg font-bold",
                              children: U,
                            }),
                          ],
                        },
                        T,
                      ),
                    ),
                  }),
                  d.jsxs("div", {
                    className: "mt-5 flex justify-center gap-3",
                    children: [
                      gopts?.campaign
                        ? d.jsx("button", {
                            onClick: () => onResult(b.summary()),
                            className:
                              "rounded-lg bg-cyan-400 px-5 py-2 text-sm font-bold text-slate-950 hover:bg-cyan-300",
                            children: "Return to campaign map →",
                          })
                        : d.jsx("button", {
                            onClick: o,
                            className:
                              "rounded-lg bg-cyan-400 px-5 py-2 text-sm font-bold text-slate-950 hover:bg-cyan-300",
                            children: "Rematch",
                          }),
                      gopts?.campaign
                        ? null
                        : d.jsx("button", {
                            onClick: c,
                            className:
                              "rounded-lg border border-slate-600 px-5 py-2 text-sm font-semibold hover:bg-slate-800",
                            children: "Main menu",
                          }),
                    ],
                  }),
                ],
              }),
            }),
          y &&
            d.jsx("div", {
              className:
                "absolute inset-0 flex items-center justify-center bg-slate-950/80 p-4",
              onClick: () => v(!1),
              children: d.jsxs("div", {
                className:
                  "max-h-full w-[min(94vw,760px)] overflow-auto rounded-2xl border border-slate-600 bg-slate-900 p-6 text-sm",
                onClick: (T) => T.stopPropagation(),
                children: [
                  d.jsxs("div", {
                    className: "mb-3 flex items-center justify-between",
                    children: [
                      d.jsx("h2", {
                        className: "text-lg font-bold",
                        children: "Field Manual",
                      }),
                      d.jsx(Btn, {
                        onClick: () => v(!1),
                        children: "Close",
                      }),
                    ],
                  }),
                  d.jsxs("div", {
                    className:
                      "grid gap-x-8 gap-y-1 text-[13px] md:grid-cols-2",
                    children: [
                      d.jsxs("div", {
                        children: [
                          d.jsx("h3", {
                            className: "mb-1 font-semibold text-cyan-300",
                            children: "Controls",
                          }),
                          d.jsxs("p", {
                            children: [
                              d.jsx("b", {
                                children: "Left-drag",
                              }),
                              " box select · ",
                              d.jsx("b", {
                                children: "click",
                              }),
                              " unit/city · ",
                              d.jsx("b", {
                                children: "double-click",
                              }),
                              " select same type",
                            ],
                          }),
                          d.jsxs("p", {
                            children: [
                              d.jsx("b", {
                                children: "Right-click",
                              }),
                              " move (on enemy = attack-move) · city selected = set rally",
                            ],
                          }),
                          d.jsxs("p", {
                            children: [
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
                              " cycle wounded to cities",
                            ],
                          }),
                          d.jsxs("p", {
                            children: [
                              d.jsx("b", {
                                children: "D",
                              }),
                              " Dash (mech) · ",
                              d.jsx("b", {
                                children: "B",
                              }),
                              " Pontoon bridge · ",
                              d.jsx("b", {
                                children: "T",
                              }),
                              " Tank trap (engineers)",
                            ],
                          }),
                          d.jsxs("p", {
                            children: [
                              d.jsx("b", {
                                children: "G",
                              }),
                              " build Supply Depot · ",
                              d.jsx("b", {
                                children: "L",
                              }),
                              " supply lines · ",
                              d.jsx("b", {
                                children: "Space",
                              }),
                              " centre · ",
                              d.jsx("b", {
                                children: "Tab",
                              }),
                              " next city",
                            ],
                          }),
                          d.jsxs("p", {
                            children: [
                              d.jsx("b", {
                                children: "Q",
                              }),
                              " select army · ",
                              d.jsx("b", {
                                children: "Ctrl+1-9",
                              }),
                              " set group · ",
                              d.jsx("b", {
                                children: "1-9",
                              }),
                              " recall",
                            ],
                          }),
                          d.jsxs("p", {
                            children: [
                              d.jsx("b", {
                                children: "Wheel",
                              }),
                              " zoom · ",
                              d.jsx("b", {
                                children: "Middle-drag",
                              }),
                              " / arrows / Shift+WASD pan · minimap click",
                            ],
                          }),
                          d.jsxs("p", {
                            children: [
                              d.jsx("b", {
                                children: "P",
                              }),
                              " pause · ",
                              d.jsx("b", {
                                children: "+/-",
                              }),
                              " speed · ",
                              d.jsx("b", {
                                children: "H",
                              }),
                              " help",
 ],
 }),
 d.jsx(HelpExtra, {}),
                        ],
                      }),
                      d.jsxs("div", {
                        children: [
                          d.jsx("h3", {
                            className: "mb-1 font-semibold text-cyan-300",
                            children: "Rules of thumb",
                          }),
                          d.jsx("p", {
                            children:
                              "• Stand units on a city/mine to capture it. Infantry capture 1.5× faster.",
                          }),
                          d.jsx("p", {
                            children:
                              "• IC from cities, RM from mines, SP from cities & depots. Every division costs SP upkeep.",
                          }),
                          d.jsxs("p", {
                            children: [
                              "• Supply flows from cities/depots through ",
                              d.jsx("i", {
                                children: "your",
                              }),
                              " territory (cyan tint). Enemy units cutting it for 8s leave you ",
                              d.jsx("b", {
                                className: "text-amber-300",
                                children: "unsupplied",
                              }),
                              ": −25% speed → −50% damage → attrition.",
                            ],
                          }),
                          d.jsx("p", {
                            children:
                              "• Push beyond supply range with Depots (G) or by capturing cities.",
                          }),
                          d.jsx("p", {
                            children:
                              "• AT crushes armor/mech; infantry & artillery crush AT; armor crushes infantry.",
                          }),
                          d.jsx("p", {
                            children:
                              "• Forests hide units; peaks block sight (not for Recon). Night cuts vision 40%. Rain makes mud.",
                          }),
                          d.jsx("p", {
                            children:
                              "• Cycle wounded units to cities (3× regen, 6× with Workshop) and send fresh ones forward.",
                          }),
                          d.jsx("p", {
                            children:
                              "• Units taking 40% HP in 2s are Suppressed and retreat unless near a Field HQ.",
                          }),
                          d.jsx("p", {
                            children:
                              "• Win: capture the enemy capital. Avalanche: survive escalating waves.",
                          }),
                        ],
                      }),
                    ],
                  }),
                ],
              }),
            }),
        ],
      }),
      d.jsxs("div", {
        className:
          "flex h-[178px] shrink-0 gap-2 border-t border-slate-700/80 bg-slate-950 p-2",
        children: [
          d.jsxs("div", {
            className:
              "relative shrink-0 overflow-hidden rounded-lg border border-slate-700",
            children: [
              d.jsx("canvas", {
                ref: M,
                width: 220,
                height: 140,
                className: "block cursor-pointer",
                onPointerDown: Et,
                onPointerMove: xt,
              }),
              d.jsxs("div", {
                className:
                  "pointer-events-none absolute bottom-1 left-1 flex gap-2 text-[9px] text-slate-300",
                children: [
                  d.jsx("span", {
                    style: {
                      color: COLORS.p0,
                    },
                    children: "■ you",
                  }),
                  d.jsx("span", {
                    style: {
                      color: COLORS.p1,
                    },
                    children: "■ foe",
                  }),
                ],
              }),
            ],
          }),
          d.jsx("div", {
            className:
              "min-w-0 flex-1 overflow-auto rounded-lg border border-slate-700 bg-slate-900/70 p-2.5",
            children:
              O.length > 0
                ? d.jsxs("div", {
                    className: "flex h-full flex-col gap-1.5",
                    children: [
                      d.jsxs("div", {
                        className:
                          "flex flex-wrap items-center gap-x-3 gap-y-1",
                        children: [
                          d.jsxs("b", {
                            className: "text-sm",
                            children: [O.length, " selected"],
                          }),
                          UNIT_TYPES.filter((T) => Q[T]).map((T) =>
                            d.jsxs(
                              "span",
                              {
                                className: "flex items-center gap-1 text-xs",
                                title: UNITS[T].desc,
                                children: [
                                  d.jsx(UnitIcon, {
                                    type: T,
                                    size: 16,
                                  }),
                                  UNITS[T].short,
                                  d.jsx("b", {
                                    children: Q[T].length,
                                  }),
                                ],
                              },
                              T,
                            ),
                          ),
                        ],
                      }),
                      d.jsxs("div", {
                        className:
                          "flex items-center gap-2 text-[11px] text-slate-400",
                        children: [
                          "HP ",
                          d.jsx("div", {
                            className:
                              "h-2 w-40 overflow-hidden rounded bg-slate-800",
                            children: d.jsx("div", {
                              className: "h-full",
                              style: {
                                width: `${J * 100}%`,
                                background:
                                  J > 0.55
                                    ? "#4ade80"
                                    : J > 0.25
                                      ? "#facc15"
                                      : "#f87171",
                              },
                            }),
                          }),
                          d.jsxs("span", {
                            children: [Math.round(J * 100), "%"],
                          }),
                          d.jsxs("span", {
                            children: [
                              "· supplied ",
                              O.filter((T) => T.unsupT <= 8).length,
                              "/",
                              O.length,
                            ],
                          }),
                          d.jsxs("span", {
                            children: [
                              "· suppressed ",
                              O.filter((T) => T.suppressed > 0).length,
                            ],
                          }),
                          d.jsxs("span", {
                            children: [
                              "· cycling ",
                              O.filter((T) => T.cycling).length,
                            ],
                          }),
                          d.jsxs("span", {
                            children: [
                              "· morale ",
                              Math.round(
                                O.reduce((T, U) => T + U.morale, 0) / O.length,
                              ),
                            ],
                          }),
                        ],
                      }),
                      Object.keys(Q).length === 1 &&
                        d.jsxs("div", {
                          className: "text-[11px] text-slate-400",
                          children: [
                            UNITS[O[0].type].name,
                            ": ",
                            UNITS[O[0].type].desc,
                          ],
                        }),
                      d.jsxs("div", {
                        className: "mt-auto flex flex-wrap gap-1.5",
                        children: [
                          d.jsx(Btn, {
                            onClick: () => {
                              ((r.pending = "amove"), h());
                            },
                            active: r.pending === "amove",
                            children: "⌖ Attack-move [A]",
                          }),
                          d.jsx(Btn, {
                            onClick: P,
                            children: "■ Stop [S]",
                          }),
                          d.jsx(Btn, {
                            onClick: _,
                            title:
                              "Pull wounded back to the nearest city ring; they return at 85% HP",
                            children: "⟲ Cycle wounded [R]",
                          }),
                          Q.mech &&
                            d.jsxs(Btn, {
                              onClick: () => K("dash"),
                              disabled: !Q.mech.some((T) => T.dashCd <= 0),
                              children: [
                                "➤ Dash [D]",
                                Q.mech.every((T) => T.dashCd > 0)
                                  ? ` ${Math.ceil(Math.min(...Q.mech.map((T) => T.dashCd)))}s`
                                  : "",
                              ],
                            }),
                          Q.eng &&
                            d.jsxs(d.Fragment, {
                              children: [
                                d.jsx(Btn, {
                                  onClick: () => K("bridge"),
                                  title: "40 IC · needs a river within 3 tiles",
                                  children: "≈ Pontoon bridge [B]",
                                }),
                                d.jsx(Btn, {
                                  onClick: () => K("trap"),
                                  title:
                                    "40 IC · slows enemy armored units 90% for 60s",
                                  children: "✕ Tank trap [T]",
                                }),
                              ],
                            }),
                        ],
                      }),
                    ],
                  })
                : G
                  ? d.jsxs("div", {
                      className: "flex h-full flex-col gap-1",
                      children: [
                        d.jsxs("div", {
                          className: "flex items-baseline gap-2",
                          children: [
                            d.jsx("b", {
                              className: "text-sm",
                              style: {
                                color:
                                  G.owner === 0
                                    ? COLORS.p0
                                    : G.owner === 1
                                      ? COLORS.p1
                                      : COLORS.neutral,
                              },
                              children: G.name,
                            }),
                            d.jsxs("span", {
                              className: "text-[11px] text-slate-400",
                              children: [
                                G.type === "city"
                                  ? (G.capital ? "Capital" : "City") +
                                    ` · Lv ${G.level}`
                                  : G.type === "mine"
                                    ? G.oil
                                      ? "Oil field"
                                      : "Mine"
                                    : "Supply depot",
                                " · ",
                                G.owner === 0
                                  ? "owned"
                                  : G.owner === 1
                                    ? "enemy"
                                    : "neutral",
                              ],
                            }),
                            G.building > 0 &&
                              d.jsxs("span", {
                                className: "text-[11px] text-amber-300",
                                children: [
                                  "under construction ",
                                  Math.ceil(G.building),
                                  "s",
                                ],
                              }),
                          ],
                        }),
                        d.jsxs("div", {
                          className: "text-[11px] text-slate-400",
                          children: [
                            G.type === "city" &&
                              `Yields ${((G.capital ? 4 : 2.5) * [0, 1, 1.5, 2][G.level]).toFixed(1)} IC/s · supply radius ${Math.round(b.supplyRange(G))} tiles · garrison defence +${[0, 20, 40, 60][G.level]}%`,
                            G.type === "mine" &&
                              "Yields 1.5 RM/s while held. Needed for armor, AT, artillery, HQ.",
                            G.type === "depot" &&
                              "Extends the supply network by 16 tiles. Yields 2.5 SP/s.",
                            G.progress > 0 &&
                              ` · capture ${Math.round(G.progress)}%`,
                          ],
                        }),
                        G.owner === 0 &&
                          G.type === "city" &&
                          d.jsx("div", {
                            className: "mt-auto flex flex-wrap gap-1.5",
                            children: ["fort", "hub", "shop"].map((T) => {
                              const U = b.upgradeCost(G, T),
                                Z =
                                  T === "fort"
                                    ? `Fortify → Lv${G.level + 1}`
                                    : T === "hub"
                                      ? "Logistic Hub"
                                      : "Repair Workshop",
                                He =
                                  T === "fort"
                                    ? "+50% IC per level, stronger garrison, +25% supply range"
                                    : T === "hub"
                                      ? "−35% SP upkeep for divisions within ~8 tiles"
                                      : "+100% repair speed out of combat";
                              return d.jsx(
                                Btn,
                                {
                                  title: He,
                                  disabled: !U || !b.canAfford(0, U.ic, U.rm),
                                  onClick: () => {
                                    (b.upgrade(0, G.id, T), h());
                                  },
                                  children: U
                                    ? `${Z} · ${U.ic} IC ${U.rm} RM`
                                    : `${Z} ✓`,
                                },
                                T,
                              );
                            }),
                          }),
                        G.owner === 0 &&
                          G.type === "city" &&
                          d.jsxs("div", {
                            className: "text-[10px] text-slate-500",
                            children: [
                              "Right-click the map to set a rally point",
                              G.rally ? " (set)" : "",
                              ". Recruit on the right →",
                            ],
                          }),
                      ],
                    })
                  : d.jsxs("div", {
                      className:
                        "flex h-full flex-col gap-1 text-[12px] text-slate-400",
                      children: [
                        d.jsx("b", {
                          className: "text-sm text-slate-200",
                          children: "Command overview",
                        }),
                        d.jsx("div", {
                          className: "flex flex-wrap gap-x-4 gap-y-1",
                          children: UNIT_TYPES.map((T) => {
                            const U = ye.filter((Z) => Z.type === T).length;
                            return U
                              ? d.jsxs(
                                  "span",
                                  {
                                    className: "flex items-center gap-1",
                                    children: [
                                      d.jsx(UnitIcon, {
                                        type: T,
                                        size: 15,
                                      }),
                                      UNITS[T].short,
                                      " ",
                                      d.jsx("b", {
                                        className: "text-slate-200",
                                        children: U,
                                      }),
                                    ],
                                  },
                                  T,
                                )
                              : null;
                          }),
                        }),
                        d.jsxs("div", {
                          children: [
                            "Cities ",
                            d.jsx("b", {
                              className: "text-slate-200",
                              children: b.nodes.filter(
                                (T) => T.owner === 0 && T.type === "city",
                              ).length,
                            }),
                            " · Mines ",
                            d.jsx("b", {
                              className: "text-slate-200",
                              children: b.nodes.filter(
                                (T) => T.owner === 0 && T.type === "mine",
                              ).length,
                            }),
                            " · Depots ",
                            d.jsx("b", {
                              className: "text-slate-200",
                              children: b.nodes.filter(
                                (T) => T.owner === 0 && T.type === "depot",
                              ).length,
                            }),
                          ],
                        }),
                        d.jsxs("div", {
                          className:
                            "mt-auto flex flex-wrap items-center gap-1.5",
                          children: [
                            d.jsx(Btn, {
                              onClick: () => {
                                ((r.pending =
                                  r.pending === "depot" ? null : "depot"),
                                  h());
                              },
                              active: r.pending === "depot",
                              title: "80 IC · 20 RM",
                              children: "▣ Build Supply Depot [G]",
                            }),
                            d.jsx(Btn, {
                              onClick: _,
                              children: "⟲ Cycle wounded [R]",
                            }),
                            d.jsx(Btn, {
                              onClick: () =>
                                L(
                                  b.units.filter(
                                    (T) =>
                                      T.owner === 0 &&
                                      T.type !== "recon" &&
                                      T.type !== "eng",
                                  ),
                                ),
                              children: "Select army [Q]",
                            }),
                            d.jsx("span", {
                              className: "text-[11px] text-slate-500",
                              children: "Press H for the field manual.",
                            }),
                          ],
                        }),
                      ],
                    }),
          }),
          d.jsx("div", {
            className:
              "w-[560px] shrink-0 rounded-lg border border-slate-700 bg-slate-900/70 p-2",
            children: ne
              ? d.jsxs(d.Fragment, {
                  children: [
                    d.jsxs("div", {
                      className:
                        "mb-1 flex items-center justify-between text-[11px]",
                      children: [
                        d.jsxs("span", {
                          className: "text-slate-400",
                          children: [
                            "Recruit at ",
                            d.jsx("b", {
                              className: "text-cyan-300",
                              children: ne.name,
                            }),
                          ],
                        }),
                        d.jsx("span", {
                          className: "text-slate-500",
                          children: "Shift-click ×5",
                        }),
                      ],
                    }),
                    d.jsx("div", {
                      className: "grid grid-cols-7 gap-1",
                      children: UNIT_TYPES.map((T) => {
                        const U = UNITS[T],
                          Z =
                            b.canAfford(0, U.ic, U.rm, U.fu) &&
                            ne.queue.length < 6 &&
                            (ne.type !== "depot" || DEPOT_TRAIN.includes(T));
                        return d.jsxs(
                          "button",
                          {
                            title: `${U.name}
${U.desc}
HP ${U.hp} · DPS ${U.dps} · Range ${U.range} · SP ${U.sp}/s · ${U.build}s`,
                            disabled: !Z,
                            onClick: (He) => {
                              const Qe = He.shiftKey ? 5 : 1;
                              for (
                                let pe = 0;
                                pe < Qe && b.enqueue(0, ne.id, T);
                                pe++
                              );
                              h();
                            },
                            className: `flex flex-col items-center rounded border py-1 text-[10px] leading-tight ${Z ? "border-slate-600 bg-slate-800 hover:border-cyan-400 hover:bg-slate-700" : "border-slate-800 bg-slate-900 opacity-50"}`,
                            children: [
                              d.jsx(UnitIcon, {
                                type: T,
                                size: 20,
                              }),
                              d.jsx("span", {
                                className: "font-semibold",
                                children: U.short,
                              }),
                              d.jsxs("span", {
                                className: "text-amber-300",
                                children: [
                                  U.ic,
                                  d.jsx("span", {
                                    className: "text-orange-300",
                                    children: U.rm ? ` · ${U.rm}` : "",
                                  }),
                                  U.fu ? d.jsx("span", { className: "text-yellow-300", children: ` · ${U.fu}` }) : null,
                                ],
                              }),
                            ],
                          },
                          T,
                        );
                      }),
                    }),
                    d.jsxs("div", {
                      className: "mt-1.5 flex min-h-[34px] flex-wrap gap-1",
                      children: [
                        ne.queue.map((T, U) =>
                          d.jsxs(
                            "button",
                            {
                              title: "Click to cancel (refund)",
                              onClick: () => {
                                (b.cancelQueue(0, ne.id, U), h());
                              },
                              className:
                                "relative flex h-8 w-9 items-center justify-center overflow-hidden rounded border border-slate-600 bg-slate-800",
                              children: [
                                d.jsx(UnitIcon, {
                                  type: T.type,
                                  size: 16,
                                }),
                                U === 0 &&
                                  d.jsx("div", {
                                    className:
                                      "absolute inset-x-0 bottom-0 h-1 bg-cyan-400",
                                    style: {
                                      width: `${Math.min(100, (T.t / UNITS[T.type].build) * 100)}%`,
                                    },
                                  }),
                              ],
                            },
                            U,
                          ),
                        ),
                        !ne.queue.length &&
                          d.jsx("span", {
                            className: "text-[11px] text-slate-500",
                            children: "Factory idle — queue divisions above.",
                          }),
                      ],
                    }),
                  ],
                })
              : d.jsx("div", {
                  className: "p-3 text-sm text-slate-400",
                  children:
                    "No city under your control — capture one to recruit.",
                }),
          }),
        ],
      }),
    ],
  });
}
export { GameScreen };
