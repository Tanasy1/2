// @ts-nocheck
// Rendering helpers for the expansion: new unit/structure shapes, rails,
// weather layers (snow & fog), scans, barrage markers and placement ghosts.
import { UNITS, TILE, rgbOf, COLORS, isArt, TER } from "./data";

const rgbCache = new Map();
export const rgbArr = (n) => {
  const s = rgbOf(n);
  let v = rgbCache.get(s);
  if (!v) rgbCache.set(s, (v = s.split(",").map(Number)));
  return v;
};

export const SNOW_COLORS = {
  [TER.Plains]: [118, 134, 150],
  [TER.Forest]: [52, 82, 82],
  [TER.Mountain]: [128, 136, 150],
  [TER.Peak]: [214, 224, 238],
  [TER.Swamp]: [88, 108, 118],
  [TER.Water]: [26, 48, 86],
  [TER.River]: [40, 92, 140],
  [TER.Bridge]: [150, 118, 72],
  [TER.Urban]: [112, 112, 124],
};

// Railways: sleepers + double rail line over the baked road layer
export function bakeRails(o, rail) {
  const PX = 8;
  const W = o.canvas.width / PX,
    H = o.canvas.height / PX;
  o.save();
  o.lineCap = "butt";
  o.strokeStyle = "rgba(30,24,16,0.85)";
  o.lineWidth = 3.4;
  o.beginPath();
  const segs = [];
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      if (!rail[y * W + x]) continue;
      for (const [dx, dy] of [[1, 0], [0, 1], [1, 1], [-1, 1]]) {
        const nx = x + dx,
          ny = y + dy;
        if (nx < 0 || ny < 0 || nx >= W || ny >= H || !rail[ny * W + nx]) continue;
        segs.push([x * PX + PX / 2, y * PX + PX / 2, nx * PX + PX / 2, ny * PX + PX / 2]);
      }
    }
  for (const s of segs) {
    o.moveTo(s[0], s[1]);
    o.lineTo(s[2], s[3]);
  }
  o.stroke();
  o.strokeStyle = "rgba(214,214,224,0.9)";
  o.lineWidth = 1.1;
  o.setLineDash([2.5, 2.5]);
  o.beginPath();
  for (const s of segs) {
    o.moveTo(s[0], s[1]);
    o.lineTo(s[2], s[3]);
  }
  o.stroke();
  o.restore();
}

const poly = (i, pts) => {
  pts.forEach(([x, y], k) => (k ? i.lineTo(x, y) : i.moveTo(x, y)));
  i.closePath();
};

export function drawNewShape(i, u, y, h, t) {
  const a = Math.atan2(u.hy, u.hx);
  switch (u.type) {
    case "ranger": {
      i.rotate(a);
      poly(i, [[-y * 1.0, -y * 1.0], [y * 1.25, 0], [-y * 1.0, y * 1.0], [-y * 0.35, 0]]);
      i.fill();
      i.stroke();
      i.rotate(-a);
      break;
    }
    case "scout": {
      for (let k = 0; k < 6; k++) {
        const g = k * 1.0472 + a;
        const px = Math.cos(g) * y * 1.15,
          py = Math.sin(g) * y * 1.15;
        k ? i.lineTo(px, py) : i.moveTo(px, py);
      }
      i.closePath();
      i.fill();
      i.stroke();
      i.beginPath();
      i.fillStyle = "rgba(255,255,255,0.8)";
      i.arc(Math.cos(a) * y * 0.45, Math.sin(a) * y * 0.45, y * 0.25, 0, 7);
      i.fill();
      break;
    }
    case "ltank": {
      i.rotate(a);
      if (i.roundRect) i.roundRect(-y * 1.05, -y * 0.8, y * 2.1, y * 1.6, y * 0.45);
      else i.rect(-y * 1.05, -y * 0.8, y * 2.1, y * 1.6);
      i.fill();
      i.stroke();
      i.beginPath();
      i.strokeStyle = "#06101a";
      i.lineWidth = 1.6;
      i.moveTo(0, 0);
      i.lineTo(y * 1.5, 0);
      i.stroke();
      i.beginPath();
      i.fillStyle = "rgba(0,0,0,0.35)";
      i.arc(0, 0, y * 0.4, 0, 7);
      i.fill();
      i.rotate(-a);
      break;
    }
    case "mlrs": {
      i.rotate(a);
      i.rect(-y * 0.9, -y * 0.8, y * 1.8, y * 1.6);
      i.fill();
      i.stroke();
      i.beginPath();
      i.strokeStyle = "rgba(0,0,0,0.6)";
      i.lineWidth = 1.2;
      for (const k of [-0.5, 0, 0.5]) {
        i.moveTo(-y * 0.5, k * y);
        i.lineTo(y * 1.35, k * y);
      }
      i.stroke();
      i.rotate(-a);
      break;
    }
    case "aa": {
      i.arc(0, y * 0.35, y * 1.05, Math.PI, 0);
      i.closePath();
      i.fill();
      i.stroke();
      i.beginPath();
      i.strokeStyle = "rgba(255,255,255,0.85)";
      i.lineWidth = 1.2;
      i.moveTo(-y * 0.4, -y * 0.2);
      i.lineTo(-y * 0.1, -y * 1.0);
      i.moveTo(y * 0.4, -y * 0.2);
      i.lineTo(y * 0.1, -y * 1.0);
      i.stroke();
      break;
    }
    case "bomber": {
      // ground shadow
      i.save();
      i.translate(4, 7);
      i.globalAlpha = 0.28;
      i.fillStyle = "#000";
      i.rotate(a);
      poly(i, [[y * 1.4, 0], [-y, -y * 1.3], [-y * 0.4, 0], [-y, y * 1.3]]);
      i.fill();
      i.restore();
      i.beginPath();
      i.rotate(a);
      poly(i, [[y * 1.4, 0], [-y, -y * 1.3], [-y * 0.4, 0], [-y, y * 1.3]]);
      i.fill();
      i.stroke();
      i.rotate(-a);
      break;
    }
    case "trench": {
      i.save();
      i.globalAlpha = u.buildT > 0 ? 0.4 : 0.85;
      i.fillStyle = "rgba(58,40,22,0.9)";
      i.strokeStyle = rgbaOf(u.owner, 0.9);
      i.lineWidth = 1.2;
      i.rect(-y * 1.25, -y * 0.38, y * 2.5, y * 0.76);
      i.fill();
      i.stroke();
      i.beginPath();
      i.strokeStyle = "rgba(0,0,0,0.5)";
      i.moveTo(-y * 0.9, 0);
      i.lineTo(y * 0.9, 0);
      i.stroke();
      i.restore();
      break;
    }
    case "bunker": {
      i.fillStyle = "rgba(14,20,30,0.95)";
      for (let k = 0; k < 8; k++) {
        const g = k * 0.7854 + 0.3927;
        const px = Math.cos(g) * y * 1.15,
          py = Math.sin(g) * y * 1.15;
        k ? i.lineTo(px, py) : i.moveTo(px, py);
      }
      i.closePath();
      i.fill();
      i.strokeStyle = COLORS[u.owner === 0 ? "p0" : "p1"];
      i.lineWidth = 2.2;
      i.stroke();
      i.beginPath();
      i.fillStyle = COLORS[u.owner === 0 ? "p0" : "p1"];
      i.arc(0, 0, y * 0.38, 0, 7);
      i.fill();
      // firing slit toward the heading
      i.beginPath();
      i.strokeStyle = "#fff";
      i.lineWidth = 1.4;
      i.moveTo(Math.cos(a) * y * 0.45, Math.sin(a) * y * 0.45);
      i.lineTo(Math.cos(a) * y * 1.15, Math.sin(a) * y * 1.15);
      i.stroke();
      break;
    }
    case "mine": {
      i.save();
      i.globalAlpha = 0.65;
      i.strokeStyle = rgbaOf(u.owner, 0.9);
      i.setLineDash([2, 3]);
      i.lineWidth = 1;
      i.arc(0, 0, y * 1.1, 0, 7);
      i.stroke();
      i.setLineDash([]);
      i.beginPath();
      for (let k = 0; k < Math.max(1, u.charges); k++) {
        const g = k * 2.094 + 0.5;
        const px = Math.cos(g) * y * 0.55,
          py = Math.sin(g) * y * 0.55;
        i.moveTo(px - 1.6, py - 1.6);
        i.lineTo(px + 1.6, py + 1.6);
        i.moveTo(px + 1.6, py - 1.6);
        i.lineTo(px - 1.6, py + 1.6);
      }
      i.stroke();
      i.restore();
      break;
    }
    case "barricade": {
      i.strokeStyle = "rgba(210,190,140,0.95)";
      i.lineWidth = 2;
      for (const k of [-1, 0, 1]) {
        i.moveTo(k * y * 0.8 - y * 0.35, -y * 0.8);
        i.lineTo(k * y * 0.8 + y * 0.35, y * 0.8);
        i.moveTo(k * y * 0.8 + y * 0.35, -y * 0.8);
        i.lineTo(k * y * 0.8 - y * 0.35, y * 0.8);
      }
      i.stroke();
      i.beginPath();
      i.strokeStyle = rgbaOf(u.owner, 0.8);
      i.lineWidth = 1;
      i.moveTo(-y * 1.5, 0);
      i.lineTo(y * 1.5, 0);
      i.stroke();
      break;
    }
  }
}
const rgbaOf = (o, a) => `rgba(${rgbOf(o)},${a})`;

export function drawUnitExtras(i, u, lod, t) {
  if (lod) return;
  const d = UNITS[u.type];
  const y = d.r * 1.15;
  i.save();
  i.translate(u.x, u.y);
  if (u.buildT > 0) {
    i.strokeStyle = "#fde68a";
    i.setLineDash([3, 3]);
    i.lineWidth = 1.2;
    i.beginPath();
    i.arc(0, 0, y + 5, 0, 7);
    i.stroke();
    i.setLineDash([]);
  }
  if (u.digT > 0) {
    i.strokeStyle = "rgba(134,239,172,0.95)";
    i.lineWidth = 1.8;
    i.beginPath();
    i.arc(0, 0, y + 6, 0, 7);
    i.stroke();
    i.fillStyle = "rgba(134,239,172,0.18)";
    i.fill();
  }
  if (u.btT > 0) {
    i.strokeStyle = "rgba(251,146,60,0.9)";
    i.lineWidth = 2.4;
    i.beginPath();
    for (let k = -1; k <= 1; k++) {
      i.moveTo(-u.hx * (y + 2) - u.hy * k * 3, -u.hy * (y + 2) + u.hx * k * 3);
      i.lineTo(-u.hx * (y + 12 + Math.sin(t * 30 + k) * 3) - u.hy * k * 3, -u.hy * (y + 12 + Math.sin(t * 30 + k) * 3) + u.hx * k * 3);
    }
    i.stroke();
  } else if (u.btRecov > 0) {
    i.strokeStyle = "rgba(148,163,184,0.7)";
    i.lineWidth = 1.2;
    i.setLineDash([1, 3]);
    i.beginPath();
    i.arc(0, 0, y + 7, 0, 7);
    i.stroke();
    i.setLineDash([]);
  }
  if (u.cmdT > 0) {
    i.strokeStyle = "rgba(253,230,138,0.55)";
    i.lineWidth = 1.6;
    i.setLineDash([6, 5]);
    i.lineDashOffset = -t * 20;
    i.beginPath();
    i.arc(0, 0, 140, 0, 7);
    i.stroke();
    i.setLineDash([]);
    i.lineDashOffset = 0;
  }
  if (isArt(u.type) && u.type !== "art" && u.rootT > 0) {
    i.strokeStyle = "#fde68a";
    i.lineWidth = 1.5;
    i.beginPath();
    i.arc(0, 0, y + 4, -1.5708, -1.5708 + Math.min(1, u.rootT / (d.rootTime || 2)) * 6.283);
    i.stroke();
  }
  if (u.work) {
    const tot = u.work.kind === "struct" ? UNITS[u.work.struct].build : u.work.kind === "bridge" ? 3 : 2;
    i.strokeStyle = "#fde68a";
    i.lineWidth = 2;
    i.beginPath();
    i.arc(0, 0, y + 5, -1.5708, -1.5708 + (1 - Math.max(0, u.work.t) / tot) * 6.283);
    i.stroke();
  }
  const rank = Math.min(3, Math.floor((u.kills || 0) / 3));
  if (rank > 0 && !d.static) {
    i.strokeStyle = "#fde047";
    i.lineWidth = 1.2;
    i.beginPath();
    for (let k = 0; k < rank; k++) {
      const yy = y + 5 + k * 2.6;
      i.moveTo(-3, yy + 1.6);
      i.lineTo(0, yy - 0.6);
      i.lineTo(3, yy + 1.6);
    }
    i.stroke();
  }
  if (u.stance === "def" && !d.static) {
    i.fillStyle = "#93c5fd";
    i.strokeStyle = "#06101a";
    i.lineWidth = 0.8;
    i.beginPath();
    i.moveTo(-y - 6, -y - 7);
    i.lineTo(-y - 1, -y - 7);
    i.lineTo(-y - 1, -y - 3);
    i.lineTo(-y - 3.5, -y - 0.5);
    i.lineTo(-y - 6, -y - 3);
    i.closePath();
    i.fill();
    i.stroke();
  }
  i.restore();
}

export function drawNodeExtras(i, n, t, explored) {
  if (!explored) return;
  i.save();
  i.translate(n.x, n.y);
  const col = n.owner === 0 ? COLORS.p0 : n.owner === 1 ? COLORS.p1 : COLORS.neutral;
  if (n.spec === "industrial") {
    i.fillStyle = col;
    i.strokeStyle = "#06101a";
    i.lineWidth = 0.8;
    i.beginPath();
    i.rect(8, -15, 3, 8);
    i.rect(12.5, -12, 3, 5);
    i.fill();
    i.stroke();
    i.fillStyle = "rgba(200,210,220,0.5)";
    i.beginPath();
    i.arc(9.5, -18 - Math.sin(t * 2) * 1, 2.2, 0, 7);
    i.fill();
  }
  if (n.type === "mine" && n.oil) {
    i.fillStyle = "rgba(15,15,20,0.9)";
    i.beginPath();
    i.arc(0, 0, 3.6, 0, 7);
    i.fill();
    i.strokeStyle = "#fbbf24";
    i.lineWidth = 1;
    i.stroke();
  }
  i.restore();
}

export function drawWorldExtras(i, w, h, t) {
  // recon scans
  for (const s of w.scans) {
    if (s.owner !== 0 && w.vis[0][w.tileOf(s.x, s.y)] !== 2) continue;
    const a = Math.min(1, s.t / 1.5);
    const pulse = 1 + 0.04 * Math.sin(t * 8);
    i.strokeStyle = rgbaOf(s.owner, 0.55 * a);
    i.lineWidth = 2;
    i.setLineDash([10, 8]);
    i.beginPath();
    i.arc(s.x, s.y, s.r * pulse, 0, 7);
    i.stroke();
    i.setLineDash([]);
    i.fillStyle = rgbaOf(s.owner, 0.05 * a);
    i.fill();
  }
  // incoming / outgoing barrages
  for (const s of w.strikes) {
    i.strokeStyle = s.owner === 0 ? "rgba(253,230,138,0.9)" : "rgba(248,113,113,0.95)";
    i.lineWidth = 1.5;
    i.setLineDash([4, 4]);
    i.beginPath();
    i.arc(s.x, s.y, s.rad + 8, 0, 7);
    i.moveTo(s.x - 8, s.y);
    i.lineTo(s.x + 8, s.y);
    i.moveTo(s.x, s.y - 8);
    i.lineTo(s.x, s.y + 8);
    i.stroke();
    i.setLineDash([]);
  }
  // range rings of selected artillery when targeting a barrage
  if (h.rings) {
    i.lineWidth = 1;
    for (const r of h.rings) {
      i.strokeStyle = "rgba(253,230,138,0.35)";
      i.setLineDash([6, 6]);
      i.beginPath();
      i.arc(r.x, r.y, r.r, 0, 7);
      i.stroke();
      if (r.min) {
        i.strokeStyle = "rgba(248,113,113,0.3)";
        i.beginPath();
        i.arc(r.x, r.y, r.min, 0, 7);
        i.stroke();
      }
      i.setLineDash([]);
    }
  }
  // placement ghost
  if (h.place) {
    const g = h.place;
    i.strokeStyle = g.ok ? "rgba(74,222,128,0.95)" : "rgba(248,113,113,0.95)";
    i.fillStyle = g.ok ? "rgba(74,222,128,0.18)" : "rgba(248,113,113,0.18)";
    i.lineWidth = 2;
    i.beginPath();
    i.arc(g.x, g.y, g.r, 0, 7);
    i.fill();
    i.setLineDash([4, 4]);
    i.stroke();
    i.setLineDash([]);
    if (g.label) {
      i.fillStyle = "#e2e8f0";
      i.font = "10px ui-sans-serif, system-ui";
      i.textAlign = "center";
      i.fillText(g.label, g.x, g.y - g.r - 4);
    }
  }
}

const fade = [1, 0, 0, 0, 0];
export function drawWeatherExtra(i, w, W, H, t) {
  for (let k = 0; k < 5; k++) fade[k] += ((w.weather === k ? 1 : 0) - fade[k]) * 0.04;
  const snow = fade[3],
    fog = fade[4];
  if (snow > 0.02) {
    i.fillStyle = `rgba(210,225,245,${0.07 * snow})`;
    i.fillRect(0, 0, W, H);
    i.fillStyle = `rgba(245,250,255,${0.85 * snow})`;
    const n = Math.floor(160 * snow);
    for (let k = 0; k < n; k++) {
      const sp = 28 + (k % 7) * 9;
      const x = (((k * 97.7 + t * (sp * 0.35) + Math.sin(t * 0.9 + k) * 12) % (W + 40)) + W + 40) % (W + 40) - 20;
      const yy = ((k * 53.3 + t * sp) % (H + 20)) - 10;
      const r = 0.9 + (k % 3) * 0.55;
      i.beginPath();
      i.arc(x, yy, r, 0, 7);
      i.fill();
    }
  }
  if (fog > 0.02) {
    i.fillStyle = `rgba(165,180,196,${0.2 * fog})`;
    i.fillRect(0, 0, W, H);
    for (let k = 0; k < 7; k++) {
      const cx = (((k * 311 + t * (8 + k * 2)) % (W + 400)) - 200),
        cy = (k * 173) % H;
      const g = i.createRadialGradient(cx, cy, 10, cx, cy, 260);
      g.addColorStop(0, `rgba(190,200,215,${0.25 * fog})`);
      g.addColorStop(1, "rgba(190,200,215,0)");
      i.fillStyle = g;
      i.fillRect(cx - 260, cy - 260, 520, 520);
    }
  }
}

export { TILE };
