// @ts-nocheck
import {
  TER,
  MAP_W,
  MAP_H,
  COLORS,
  WORLD_W,
  WORLD_H,
  TILE,
    UNITS,
  rgbOf,
} from "./data";
import {
  rgbArr,
  SNOW_COLORS,
  bakeRails,
  drawNewShape,
  drawUnitExtras,
  drawNodeExtras,
  drawWorldExtras,
  drawWeatherExtra,
} from "./renderFx";
const PX = 8,
  TER_COLORS = {
    [TER.Plains]: [44, 62, 52],
    [TER.Forest]: [27, 63, 45],
    [TER.Mountain]: [86, 91, 100],
    [TER.Peak]: [141, 147, 158],
    [TER.Swamp]: [50, 76, 74],
    [TER.Water]: [17, 42, 76],
    [TER.River]: [34, 86, 132],
    [TER.Bridge]: [150, 118, 72],
    [TER.Urban]: [94, 90, 100],
  };
function hash(z) {
  let i = z * 374761393;
  return ((i = (i ^ (i >> 13)) * 1274126177), ((i ^ (i >> 16)) & 255) / 255);
}
function bakeTerrain(z, i, u, c, rail, biome) {
  const PAL = biome === "arctic" ? SNOW_COLORS : TER_COLORS;
  ((z.width = MAP_W * PX), (z.height = MAP_H * PX));
  const o = z.getContext("2d"),
    r = (h) => {
      const y = h % MAP_W,
        v = (h / MAP_W) | 0;
      return y < 1 || v < 1 || y >= MAP_W - 1 || v >= MAP_H - 1
        ? 0
        : (u[h + 1] - u[h - 1] + u[h + MAP_W] - u[h - MAP_W]) * 2.4;
    };
  for (let h = 0; h < MAP_H; h++)
    for (let y = 0; y < MAP_W; y++) {
      const v = h * MAP_W + y,
        p = i[v],
        A = PAL[p] ?? PAL[0];
      let M = 1 + (hash(v) - 0.5) * 0.09;
      if (
        ((p === TER.Mountain || p === TER.Peak || p === TER.Forest) &&
          (M += Math.max(-0.22, Math.min(0.22, -r(v)))),
        (o.fillStyle = `rgb(${Math.min(255, A[0] * M) | 0},${Math.min(255, A[1] * M) | 0},${Math.min(255, A[2] * M) | 0})`),
        o.fillRect(y * PX, h * PX, PX, PX),
        p === TER.Forest)
      )
        ((o.fillStyle = "rgba(10,40,26,0.55)"),
          o.beginPath(),
          o.arc(y * PX + 2.5, h * PX + 3, 1.7, 0, 7),
          o.arc(y * PX + 5.5, h * PX + 5, 1.7, 0, 7),
          o.fill());
      else if (p === TER.Peak)
        ((o.fillStyle = "rgba(255,255,255,0.18)"),
          o.beginPath(),
          o.moveTo(y * PX + 4, h * PX + 1),
          o.lineTo(y * PX + 7, h * PX + 7),
          o.lineTo(y * PX + 1, h * PX + 7),
          o.fill());
      else if (p === TER.Mountain)
        ((o.strokeStyle = "rgba(0,0,0,0.18)"),
          (o.lineWidth = 0.8),
          o.beginPath(),
          o.moveTo(y * PX + 1, h * PX + 6),
          o.lineTo(y * PX + 4, h * PX + 2),
          o.lineTo(y * PX + 7, h * PX + 6),
          o.stroke());
      else if (p === TER.Swamp)
        ((o.strokeStyle = "rgba(20,60,70,0.7)"),
          (o.lineWidth = 0.8),
          o.beginPath(),
          o.moveTo(y * PX + 1, h * PX + 3),
          o.lineTo(y * PX + 4, h * PX + 3),
          o.moveTo(y * PX + 3, h * PX + 6),
          o.lineTo(y * PX + 7, h * PX + 6),
          o.stroke());
      else if (p === TER.Bridge) {
        ((o.strokeStyle = "rgba(60,40,20,0.7)"),
          (o.lineWidth = 0.8),
          o.beginPath());
        for (let b = 1; b < PX; b += 2)
          (o.moveTo(y * PX + b, h * PX), o.lineTo(y * PX + b, h * PX + PX));
        o.stroke();
      }
    }
  ((o.strokeStyle = "rgba(176,164,120,0.55)"),
    (o.lineWidth = 1.6),
    (o.lineCap = "round"),
    o.beginPath());
  for (let h = 0; h < MAP_H; h++)
    for (let y = 0; y < MAP_W; y++) {
      if (!c[h * MAP_W + y]) continue;
      const v = y * PX + PX / 2,
        p = h * PX + PX / 2;
      for (const [A, M] of [
        [1, 0],
        [0, 1],
        [1, 1],
        [-1, 1],
      ]) {
        const b = y + A,
          k = h + M;
        b < 0 ||
          k < 0 ||
          b >= MAP_W ||
          k >= MAP_H ||
          (c[k * MAP_W + b] &&
            (o.moveTo(v, p), o.lineTo(b * PX + PX / 2, k * PX + PX / 2)));
      }
      (o.moveTo(v, p), o.lineTo(v + 0.1, p));
    }
  o.stroke();
  rail && bakeRails(o, rail);
}
function drawMapPreview(z, i) {
  const u = document.createElement("canvas");
  bakeTerrain(u, i.terrain, i.height, i.road, i.rail, i.biome);
  const c = z.getContext("2d");
  ((c.imageSmoothingEnabled = !0), c.drawImage(u, 0, 0, z.width, z.height));
  const o = z.width / MAP_W,
    r = z.height / MAP_H;
  for (const h of i.nodes) {
    const y = (h.x + 0.5) * o,
      v = (h.y + 0.5) * r;
    ((c.fillStyle = h.capital
      ? h.owner === 0
        ? COLORS.p0
        : COLORS.p1
      : h.type === "city"
        ? "#e2e8f0"
        : "#fbbf24"),
      (c.strokeStyle = "#020617"),
      (c.lineWidth = 1.5),
      c.beginPath(),
      h.type === "city"
        ? c.rect(
            y - (h.capital ? 5 : 3.5),
            v - (h.capital ? 5 : 3.5),
            h.capital ? 10 : 7,
            h.capital ? 10 : 7,
          )
        : (c.moveTo(y, v - 4.5),
          c.lineTo(y + 4.5, v + 3.5),
          c.lineTo(y - 4.5, v + 3.5),
          c.closePath()),
      c.stroke(),
      c.fill());
  }
}
class Renderer {
  constructor(i) {
    ((this.w = i),
      (this.fogC.width = this.ctlC.width = MAP_W),
      (this.fogC.height = this.ctlC.height = MAP_H),
      this.refreshTerrain());
  }
  w;
  terrainC = document.createElement("canvas");
  mudC = document.createElement("canvas");
  fogC = document.createElement("canvas");
  ctlC = document.createElement("canvas");
  tVer = -1;
  fVer = -1;
  cVer = -1;
  refreshTerrain() {
    const i = this.w;
    (bakeTerrain(this.terrainC, i.terrain, i.map.height, i.road, i.rail, i.biome),
      (this.mudC.width = MAP_W),
      (this.mudC.height = MAP_H));
    const u = this.mudC.getContext("2d"),
      c = u.createImageData(MAP_W, MAP_H);
    for (let o = 0; o < MAP_W * MAP_H; o++)
      i.terrain[o] === TER.Plains &&
        !i.road[o] &&
        ((c.data[o * 4] = 92),
        (c.data[o * 4 + 1] = 64),
        (c.data[o * 4 + 2] = 38),
        (c.data[o * 4 + 3] = 255));
    (u.putImageData(c, 0, 0), (this.tVer = i.terrainVer));
  }
  refreshFog() {
    const i = this.w,
      u = this.fogC.getContext("2d"),
      c = u.createImageData(MAP_W, MAP_H),
      o = i.vis[0];
    for (let r = 0; r < MAP_W * MAP_H; r++)
      ((c.data[r * 4] = 4),
        (c.data[r * 4 + 1] = 7),
        (c.data[r * 4 + 2] = 14),
        (c.data[r * 4 + 3] = o[r] === 2 ? 0 : o[r] === 1 ? 135 : 238));
    (u.putImageData(c, 0, 0), (this.fVer = i.visVer));
  }
  refreshCtl() {
    const i = this.w,
      u = this.ctlC.getContext("2d"),
      c = u.createImageData(MAP_W, MAP_H);
    for (let o = 0; o < MAP_W * MAP_H; o++) {
      const r = i.ctl[o];
      r < 0 ||
        !i.explored[0][o] ||
        (r === 0
          ? ((c.data[o * 4] = rgbArr(0)[0]),
            (c.data[o * 4 + 1] = rgbArr(0)[1]),
            (c.data[o * 4 + 2] = rgbArr(0)[2]))
          : ((c.data[o * 4] = rgbArr(1)[0]),
            (c.data[o * 4 + 1] = rgbArr(1)[1]),
            (c.data[o * 4 + 2] = rgbArr(1)[2])),
        (c.data[o * 4 + 3] = 34));
    }
    (u.putImageData(c, 0, 0), (this.cVer = i.ctlVer));
  }
  draw(i, u, c, o, r, h) {
    const y = this.w;
    (this.tVer !== y.terrainVer && this.refreshTerrain(),
      this.fVer !== y.visVer && this.refreshFog(),
      this.cVer !== y.ctlVer && this.refreshCtl(),
      i.setTransform(1, 0, 0, 1, 0, 0),
      (i.fillStyle = "#05080f"),
      i.fillRect(0, 0, u, c));
    const v = o.z * r;
    (i.setTransform(v, 0, 0, v, -o.x * v, -o.y * v),
      (i.imageSmoothingEnabled = !0),
      i.drawImage(this.terrainC, 0, 0, WORLD_W, WORLD_H),
      y.mud > 0.02 &&
        ((i.globalAlpha = y.mud * 0.5),
        i.drawImage(this.mudC, 0, 0, WORLD_W, WORLD_H),
        (i.globalAlpha = 1)),
      i.drawImage(this.ctlC, 0, 0, WORLD_W, WORLD_H));
    const p = o.x - 40,
      A = o.y - 40,
      M = o.x + u / v + 40,
      b = o.y + c / v + 40,
      k = (_, K) => _ > p && _ < M && K > A && K < b,
      V = h.time;
    if (h.selNode >= 0) {
      const _ = y.nodes[h.selNode];
      _ &&
        _.owner === 0 &&
        _.type !== "mine" &&
        ((i.strokeStyle = "rgba(74,222,128,0.5)"),
        i.setLineDash([6, 6]),
        (i.lineWidth = 1.5),
        i.beginPath(),
        i.arc(_.x, _.y, y.supplyRange(_) * TILE * 0.8, 0, 7),
        i.stroke(),
        i.setLineDash([]));
    }
    for (const _ of y.nodes) this.drawNode(i, _, o.z, V, h.selNode === _.id);
    for (const _ of y.traps) {
      if (_.owner !== 0 && y.vis[0][y.tileOf(_.x, _.y)] !== 2) continue;
      const K = _.owner === 0 ? COLORS.p0 : COLORS.p1;
      ((i.strokeStyle = K),
        (i.globalAlpha = 0.7),
        (i.lineWidth = 1.5),
        i.beginPath(),
        i.arc(_.x, _.y, 14, 0, 7));
      for (const P of [0, 1, 2]) {
        const ie = P * 1.047 + 0.5;
        (i.moveTo(_.x - Math.cos(ie) * 9, _.y - Math.sin(ie) * 9),
          i.lineTo(_.x + Math.cos(ie) * 9, _.y + Math.sin(ie) * 9));
      }
      (i.stroke(), (i.globalAlpha = 1));
    }
    const I = y.units
        .filter((_) => _.owner === 0)
        .filter((_) => _.type === "recon"),
      le = (_) => _.owner === 0 || _.seen[0];
    i.lineWidth = 1;
    for (const _ of y.units) {
      if (!le(_) || _.supSrc < 0 || !k(_.x, _.y)) continue;
      const K = _.owner === 0;
      if (
        (K && !(_.selected || h.showSupply)) ||
        (!K && !I.some((ie) => Math.hypot(ie.x - _.x, ie.y - _.y) < 220))
      )
        continue;
      const P = y.nodes[_.supSrc];
      ((i.strokeStyle = _.supplied
        ? K
          ? "rgba(74,222,128,0.35)"
          : "rgba(251,113,133,0.55)"
        : "rgba(245,158,11,0.55)"),
        i.setLineDash(K && _.supplied ? [] : [4, 4]),
        i.beginPath(),
        i.moveTo(_.x, _.y),
        i.lineTo(P.x, P.y),
        i.stroke());
    }
    (i.setLineDash([]), (i.lineWidth = 1.6));
    for (const _ of y.units)
      !_.front ||
        !le(_) ||
        !k(_.x, _.y) ||
        ((i.strokeStyle =
          `rgba(${rgbOf(_.owner)},0.55)`),
        y.near(_.x, _.y, 32, (K) => {
          K.owner !== _.owner ||
            !K.front ||
            K.id <= _.id ||
            Math.hypot(K.x - _.x, K.y - _.y) > 32 ||
            (i.beginPath(), i.moveTo(_.x, _.y), i.lineTo(K.x, K.y), i.stroke());
        }));
    const ee = o.z < 0.55;
    for (const _ of y.units)
      !le(_) || !k(_.x, _.y) || this.drawUnit(i, _, ee, V);
    for (const _ of y.fx) {
      const K = Math.max(0, _.t / _.max),
        P = rgbOf(_.c % 2);
      if (_.k === "line")
        ((i.strokeStyle = `rgba(${P},${K})`),
          (i.lineWidth = 1.2),
          i.beginPath(),
          i.moveTo(_.x, _.y),
          i.lineTo(_.x2, _.y2),
          i.stroke());
      else if (_.k === "boom") {
        const ie = _.c >= 2,
          Ge = (ie ? 26 : 9) * (1 - K * 0.6) + 2;
        ((i.strokeStyle = `rgba(${ie ? "255,200,87" : P},${K})`),
          (i.lineWidth = ie ? 2.2 : 1.4),
          i.beginPath(),
          i.arc(_.x, _.y, Ge, 0, 7),
          i.stroke(),
          ie &&
            ((i.fillStyle = `rgba(255,170,60,${K * 0.25})`),
            i.fill(),
            K > 0.6 &&
              ((i.strokeStyle = `rgba(${P},0.4)`),
              i.beginPath(),
              i.moveTo(_.x2, _.y2),
              i.lineTo(_.x, _.y),
              i.stroke())));
      } else
        ((i.strokeStyle = `rgba(${P},${K})`),
          (i.lineWidth = 2),
          i.beginPath(),
          i.arc(_.x, _.y, 24 * (1 - K) + 4, 0, 7),
          i.stroke());
    }
    drawWorldExtras(i, y, h, V);
    (h.ghost &&
      ((i.strokeStyle = h.ghost.ok
        ? "rgba(74,222,128,0.9)"
        : "rgba(248,113,113,0.9)"),
      (i.fillStyle = h.ghost.ok
        ? "rgba(74,222,128,0.2)"
        : "rgba(248,113,113,0.2)"),
      (i.lineWidth = 2),
      i.beginPath(),
      i.rect(h.ghost.x - 7, h.ghost.y - 7, 14, 14),
      i.fill(),
      i.stroke(),
      i.setLineDash([5, 5]),
      i.beginPath(),
      i.arc(h.ghost.x, h.ghost.y, h.ghost.r, 0, 7),
      i.stroke(),
      i.setLineDash([])),
      (i.imageSmoothingEnabled = !0),
      i.drawImage(this.fogC, 0, 0, WORLD_W, WORLD_H),
      i.setTransform(r, 0, 0, r, 0, 0));
    const F = u / r,
      W = c / r;
    if (
      (y.night > 0.01 &&
        ((i.fillStyle = `rgba(6,10,44,${0.5 * y.night})`),
        i.fillRect(0, 0, F, W)),
      y.weather === 1 || y.weather === 2)
    ) {
      ((i.fillStyle = `rgba(15,25,45,${0.1 * y.weather})`),
        i.fillRect(0, 0, F, W),
        (i.strokeStyle = "rgba(170,200,255,0.25)"),
        (i.lineWidth = 1),
        i.beginPath());
      const _ = 70 * y.weather;
      for (let K = 0; K < _; K++) {
        const P = ((K * 137.5 + V * 160) % (F + 60)) - 30,
          ie = ((K * 91.3 + V * 520) % (W + 40)) - 20;
        (i.moveTo(P, ie), i.lineTo(P - 5, ie + 14));
      }
      i.stroke();
    }
    drawWeatherExtra(i, y, F, W, V);
    if (h.box) {
      const _ = h.box;
      ((i.strokeStyle = "rgba(125,211,252,0.9)"),
        (i.fillStyle = "rgba(125,211,252,0.1)"),
        (i.lineWidth = 1),
        i.fillRect(
          Math.min(_.x0, _.x1),
          Math.min(_.y0, _.y1),
          Math.abs(_.x1 - _.x0),
          Math.abs(_.y1 - _.y0),
        ),
        i.strokeRect(
          Math.min(_.x0, _.x1),
          Math.min(_.y0, _.y1),
          Math.abs(_.x1 - _.x0),
          Math.abs(_.y1 - _.y0),
        ));
    }
  }
  drawNode(i, u, c, o, r) {
    const h =
      u.owner === 0 ? COLORS.p0 : u.owner === 1 ? COLORS.p1 : COLORS.neutral;
    if (this.w.explored[0][u.ti] > 0) {
      if (
        (i.save(),
        i.translate(u.x, u.y),
        (i.globalAlpha = u.building > 0 ? 0.5 : 1),
        (i.lineWidth = 2),
        (i.strokeStyle = h),
        (i.fillStyle = "rgba(5,10,20,0.85)"),
        u.type === "city")
      ) {
        const v = u.capital ? 9 : 6.5 + u.level * 0.7;
        (i.beginPath(),
          i.rect(-v, -v, v * 2, v * 2),
          i.fill(),
          i.stroke(),
          (i.fillStyle = h),
          i.beginPath(),
          i.rect(-v * 0.4, -v * 0.4, v * 0.8, v * 0.8),
          i.fill(),
          u.capital &&
            (i.beginPath(),
            i.arc(0, 0, v + 4, 0, 7),
            (i.lineWidth = 1),
            i.stroke()));
        for (let p = 0; p < u.level; p++)
          ((i.fillStyle = "#fde68a"), i.fillRect(-v + p * 4.5, v + 2, 3, 3));
        (u.hub &&
          ((i.fillStyle = "#4ade80"),
          i.beginPath(),
          i.arc(v, -v, 3, 0, 7),
          i.fill()),
          u.workshop &&
            ((i.fillStyle = "#fbbf24"), i.fillRect(-v - 3, -v - 3, 5, 5)));
      } else if (u.type === "mine") {
        if ((i.beginPath(), u.oil)) {
          for (let v = 0; v < 6; v++) {
            const p = (v / 6) * 6.283;
            i.lineTo(Math.cos(p) * 7, Math.sin(p) * 7);
          }
          i.closePath();
        } else
          (i.moveTo(0, -8), i.lineTo(8, 6), i.lineTo(-8, 6), i.closePath());
        (i.fill(),
          i.stroke(),
          (i.fillStyle = "#fbbf24"),
          i.beginPath(),
          i.arc(0, u.oil ? 0 : 1.5, 2, 0, 7),
          i.fill());
      } else
        (i.beginPath(),
          i.rect(-5, -5, 10, 10),
          i.fill(),
          i.stroke(),
          (i.strokeStyle = "#4ade80"),
          (i.lineWidth = 1.5),
          i.beginPath(),
          i.moveTo(-3, 0),
          i.lineTo(3, 0),
          i.moveTo(0, -3),
          i.lineTo(0, 3),
          i.stroke());
      if (
        ((i.globalAlpha = 1),
        u.progress > 0 &&
          u.capBy >= 0 &&
          ((i.strokeStyle = u.capBy === 0 ? COLORS.p0 : COLORS.p1),
          (i.lineWidth = 3),
          i.beginPath(),
          i.arc(
            0,
            0,
            15,
            -Math.PI / 2,
            -Math.PI / 2 + (u.progress / 100) * Math.PI * 2,
          ),
          i.stroke()),
        u.queue.length && u.owner === 0)
      ) {
        const v = u.queue[0];
        ((i.strokeStyle = "#fde68a"),
          (i.lineWidth = 2),
          i.beginPath(),
          i.moveTo(-9, 17),
          i.lineTo(-9 + 18 * Math.min(1, v.t / UNITS[v.type].build), 17),
          i.stroke());
      }
      (r &&
        ((i.strokeStyle = "#fff"),
        (i.lineWidth = 1.5),
        i.setLineDash([3, 3]),
        i.beginPath(),
        i.arc(0, 0, 20 + Math.sin(o * 5), 0, 7),
        i.stroke(),
        i.setLineDash([])),
        c > 0.75 &&
          u.type !== "depot" &&
          ((i.fillStyle = "rgba(226,232,240,0.75)"),
          (i.font = "9px ui-sans-serif, system-ui"),
          (i.textAlign = "center"),
          i.fillText(u.name, 0, -(u.capital ? 17 : 13))),
        i.restore());
    }
  }
  drawUnit(i, u, c, o) {
    const r = UNITS[u.type],
      h = u.owner === 0 ? COLORS.p0 : COLORS.p1,
      y = r.r * 1.15;
    if (c) {
      i.fillStyle = h;
      const p = Math.max(2, y * 1.4);
      (i.fillRect(u.x - p / 2, u.y - p / 2, p, p),
        u.selected &&
          ((i.strokeStyle = "#fff"),
          (i.lineWidth = 1),
          i.strokeRect(u.x - p, u.y - p, p * 2, p * 2)));
      return;
    }
    (i.save(),
      i.translate(u.x, u.y),
      u.type === "hq" &&
        ((i.strokeStyle = h),
        (i.globalAlpha = 0.18),
        i.setLineDash([4, 6]),
        (i.lineWidth = 1),
        i.beginPath(),
        i.arc(0, 0, 80, 0, 7),
        i.stroke(),
        i.setLineDash([]),
        (i.globalAlpha = 1)),
      u.dashT > 0 &&
        ((i.strokeStyle = h),
        (i.globalAlpha = 0.5),
        (i.lineWidth = 2),
        i.beginPath(),
        i.moveTo(0, 0),
        i.lineTo(-u.hx * 14, -u.hy * 14),
        i.stroke(),
        (i.globalAlpha = 1)),
      (i.fillStyle = h),
      (i.strokeStyle = "#06101a"),
      (i.lineWidth = 1.2));
    const v = u.morale < 25 ? 0.6 : 1;
    switch (((i.globalAlpha = v), i.beginPath(), u.type)) {
      case "inf":
        (i.arc(0, 0, y, 0, 7), i.fill(), i.stroke());
        break;
      case "mech":
        (i.arc(0, 0, y, 0, 7),
          i.fill(),
          i.stroke(),
          i.beginPath(),
          (i.strokeStyle = h),
          (i.lineWidth = 1.3),
          i.arc(0, 0, y + 2.4, 0, 7),
          i.stroke());
        break;
      case "armor":
        (i.rect(-y, -y, y * 2, y * 2),
          i.fill(),
          i.stroke(),
          (i.fillStyle = "rgba(0,0,0,0.35)"),
          i.fillRect(-y * 0.35, -y * 0.35, y * 0.7, y * 0.7));
        break;
      case "at": {
        const p = Math.atan2(u.hy, u.hx);
        for (let A = 0; A < 3; A++) {
          const M = p + A * 2.094;
          i.lineTo(Math.cos(M) * y * 1.3, Math.sin(M) * y * 1.3);
        }
        (i.closePath(), i.fill(), i.stroke());
        break;
      }
      case "art":
        (i.moveTo(0, -y * 1.3),
          i.lineTo(y * 1.1, 0),
          i.lineTo(0, y * 1.3),
          i.lineTo(-y * 1.1, 0),
          i.closePath(),
          i.fill(),
          i.stroke());
        break;
      case "recon": {
        const p = 1 + 0.35 * Math.sin(o * 6 + u.id);
        (i.arc(0, 0, y * 0.8, 0, 7),
          i.fill(),
          i.stroke(),
          i.beginPath(),
          (i.strokeStyle = h),
          (i.globalAlpha = 0.5 * v),
          (i.lineWidth = 1),
          i.arc(0, 0, y * 0.8 + 3 * p, 0, 7),
          i.stroke());
        break;
      }
      case "eng": {
        const p = y * 0.55;
        (i.rect(-p, -y * 1.2, p * 2, y * 2.4),
          i.rect(-y * 1.2, -p, y * 2.4, p * 2),
          i.fill(),
          i.stroke());
        break;
      }
      case "hq": {
        (i.arc(0, 0, y, 0, 7),
          i.fill(),
          i.stroke(),
          i.beginPath(),
          (i.strokeStyle = "#fff"),
          (i.lineWidth = 1.2));
        for (let p = 0; p < 5; p++) {
          const A = -1.5708 + p * 1.2566,
            M = A + 0.6283;
          (i.lineTo(Math.cos(A) * y * 0.8, Math.sin(A) * y * 0.8),
            i.lineTo(Math.cos(M) * y * 0.35, Math.sin(M) * y * 0.35));
        }
        (i.closePath(),
          i.stroke(),
          i.beginPath(),
          (i.strokeStyle = h),
          i.arc(0, 0, y + 3, 0, 7),
          i.stroke());
        break;
      }
      default:
        drawNewShape(i, u, y, h, o);
    }
    if (
      ((i.globalAlpha = 1),
      u.type === "art" &&
        u.rootT > 0 &&
        ((i.strokeStyle = "#fde68a"),
        (i.lineWidth = 1.5),
        i.beginPath(),
        i.arc(0, 0, y + 4, -1.5708, -1.5708 + Math.min(1, u.rootT / 2) * 6.283),
        i.stroke()),
      u.suppressed > 0 &&
        ((i.strokeStyle = "#facc15"),
        (i.lineWidth = 1.5),
        i.setLineDash([2, 2]),
        i.beginPath(),
        i.arc(0, 0, y + 5, 0, 7),
        i.stroke(),
        i.setLineDash([])),
      u.unsupT > 8 &&
        ((i.strokeStyle = "#f59e0b"),
        (i.lineWidth = 1.5),
        i.beginPath(),
        i.arc(0, 0, y + 3.5, 0.3, 2.2),
        i.stroke()),
      u.cycling && ((i.fillStyle = "#4ade80"), i.fillRect(-1.5, -y - 9, 3, 3)),
      u.selected &&
        ((i.strokeStyle = "#fff"),
        (i.lineWidth = 1.3),
        i.beginPath(),
        i.arc(0, 0, y + 4.5, 0, 7),
        i.stroke()),
      u.hp < u.maxHp - 0.5 || u.selected)
    ) {
      const p = Math.max(10, y * 2.2),
        A = Math.max(0, u.hp / u.maxHp);
      ((i.fillStyle = "rgba(0,0,0,0.65)"),
        i.fillRect(-p / 2, -y - 6, p, 2.6),
        (i.fillStyle = A > 0.55 ? "#4ade80" : A > 0.25 ? "#facc15" : "#f87171"),
        i.fillRect(-p / 2, -y - 6, p * A, 2.6));
    }
    i.restore();
  }
  drawMinimap(i, u, c, o, r, h) {
    const y = this.w;
    (i.setTransform(1, 0, 0, 1, 0, 0),
      (i.fillStyle = "#05080f"),
      i.fillRect(0, 0, u, c),
      (i.imageSmoothingEnabled = !0),
      i.drawImage(this.terrainC, 0, 0, u, c),
      i.drawImage(this.ctlC, 0, 0, u, c));
    const v = u / WORLD_W,
      p = c / WORLD_H;
    for (const A of y.nodes) {
      if (!y.explored[0][A.ti]) continue;
      i.fillStyle =
        A.owner === 0 ? COLORS.p0 : A.owner === 1 ? COLORS.p1 : "#cbd5e1";
      const M = A.capital ? 6 : A.type === "city" ? 4 : 3;
      i.fillRect(A.x * v - M / 2, A.y * p - M / 2, M, M);
    }
    for (const A of y.units)
      (A.owner === 1 && !A.seen[0]) ||
        ((i.fillStyle = A.owner === 0 ? COLORS.p0 : COLORS.p1),
        i.fillRect(A.x * v - 1, A.y * p - 1, 2, 2));
    (i.drawImage(this.fogC, 0, 0, u, c),
      (i.strokeStyle = "#fff"),
      (i.lineWidth = 1),
      i.strokeRect(o.x * v, o.y * p, (r / o.z) * v, (h / o.z) * p));
  }
}
// --- expansion hooks: extra overlays drawn after the original passes
const _drawUnit = Renderer.prototype.drawUnit;
Renderer.prototype.drawUnit = function (i, u, lod, t) {
  _drawUnit.call(this, i, u, lod, t);
  drawUnitExtras(i, u, lod, t);
};
const _drawNode = Renderer.prototype.drawNode;
Renderer.prototype.drawNode = function (i, n, z, t, sel) {
  _drawNode.call(this, i, n, z, t, sel);
  drawNodeExtras(i, n, t, this.w.explored[0][n.ti] > 0);
};
export { Renderer, drawMapPreview };
