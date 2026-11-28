// Alle Grafiken als Vektorzeichnungen (Canvas 2D). Kein Pixel-Look, beliebig skalierbar.
import { TAU, TILE, COLS, ROWS, ROOM_W, ROOM_H, IN_X0, IN_Y0, DOOR_HALF, RNG, shade, rgba, mix, clamp } from "./util.js";

export const BG_RES = 2;   // Raum-Hintergründe werden in doppelter Auflösung vorgerendert

// ------------------------------------------------------------------ kleine Helfer
function ell(ctx, x, y, rx, ry, rot = 0) { ctx.beginPath(); ctx.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), rot, 0, TAU); }
function circ(ctx, x, y, r) { ctx.beginPath(); ctx.arc(x, y, Math.max(0.1, r), 0, TAU); }
function fillEll(ctx, x, y, rx, ry, c, rot = 0) { ell(ctx, x, y, rx, ry, rot); ctx.fillStyle = c; ctx.fill(); }
function fillCirc(ctx, x, y, r, c) { circ(ctx, x, y, r); ctx.fillStyle = c; ctx.fill(); }
function stroke(ctx, c, w) { ctx.strokeStyle = c; ctx.lineWidth = w; ctx.stroke(); }
function radial(ctx, x, y, r0, r1, stops, ox = 0, oy = 0) {
  const g = ctx.createRadialGradient(x + ox, y + oy, r0, x, y, r1);
  stops.forEach(([o, c]) => g.addColorStop(o, c));
  return g;
}
function line(ctx, x0, y0, x1, y1, c, w) { ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); stroke(ctx, c, w); }
function blob(ctx, x, y, r, rng, n = 9, jag = 0.25) {
  ctx.beginPath();
  for (let i = 0; i <= n; i++) {
    const a = (i / n) * TAU, rr = r * (1 - jag / 2 + rng.next() * jag);
    const px = x + Math.cos(a) * rr, py = y + Math.sin(a) * rr * 0.85;
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.closePath();
}
const OUT = "#1c120c";
const W = (e, c) => (e && e.flash > 0 ? "#ffffff" : c);   // Treffer-Blitz

export function shadow(ctx, x, y, rx, ry, a = 0.3) { fillEll(ctx, x, y, rx, ry, `rgba(0,0,0,${a})`); }

// ================================================================== RAUM-HINTERGRUND
export function renderRoomBackground(theme, room) {
  const cv = document.createElement("canvas");
  cv.width = ROOM_W * BG_RES; cv.height = ROOM_H * BG_RES;
  const ctx = cv.getContext("2d");
  ctx.scale(BG_RES, BG_RES);
  const rng = new RNG(room.seed);
  room.lights = [];
  paintFloor(ctx, theme, rng, room);
  // Hindernisse
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
    const k = room.grid[r][c], x = IN_X0 + c * TILE, y = IN_Y0 + r * TILE;
    if (k === "P") paintPit(ctx, theme, x, y, room, c, r, rng);
  }
  innerShadow(ctx);
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
    const k = room.grid[r][c], x = IN_X0 + c * TILE, y = IN_Y0 + r * TILE;
    if (k === "R") paintRock(ctx, theme, x, y, rng);
    if (k === "T") paintThorns(ctx, theme, x, y, rng);
  }
  paintWalls(ctx, theme, rng, room);
  return cv;
}

function softPatches(ctx, rng, n, colors, rmin, rmax, alpha) {
  for (let i = 0; i < n; i++) {
    const x = rng.range(IN_X0, IN_X0 + COLS * TILE), y = rng.range(IN_Y0, IN_Y0 + ROWS * TILE), r = rng.range(rmin, rmax);
    const c = rng.pick(colors);
    ctx.fillStyle = radial(ctx, x, y, 0, r, [[0, rgba(c, alpha)], [1, rgba(c, 0)]]);
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }
}

function paintFloor(ctx, th, rng, room) {
  const f = th.floor;
  const X0 = IN_X0, Y0 = IN_Y0, X1 = IN_X0 + COLS * TILE, Y1 = IN_Y0 + ROWS * TILE;
  ctx.fillStyle = f.base;
  ctx.fillRect(X0 - 10, Y0 - 10, X1 - X0 + 20, Y1 - Y0 + 20);
  softPatches(ctx, rng, 26, [f.light, f.dark, f.accent], 40, 130, 0.35);
  ctx.save();
  ctx.beginPath(); ctx.rect(X0, Y0, X1 - X0, Y1 - Y0); ctx.clip();

  if (f.detail === "grass") {
    softPatches(ctx, rng, 4, ["#7a5f3a"], 40, 80, 0.45); // Matsch
    for (let i = 0; i < 1600; i++) {
      const x = rng.range(X0, X1), y = rng.range(Y0, Y1), h = rng.range(3, 9), lean = rng.range(-3, 3);
      ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + lean * 0.3, y - h * 0.6, x + lean, y - h);
      stroke(ctx, rng.pick([f.light, f.dark, "#9fbf6a", "#5d7a3e"]), rng.range(0.8, 1.6));
    }
    for (let i = 0; i < 30; i++) {
      const x = rng.range(X0, X1), y = rng.range(Y0, Y1);
      fillEll(ctx, x + 1, y + 1.5, 4, 2.5, "rgba(0,0,0,0.25)");
      fillEll(ctx, x, y, 4, 2.8, rng.pick(["#9a9a8c", "#b3ab98", "#8a8577"]));
      fillEll(ctx, x - 1.2, y - 1, 1.6, 1, "rgba(255,255,255,0.45)");
    }
    for (let i = 0; i < 45; i++) {
      const x = rng.range(X0, X1), y = rng.range(Y0, Y1), c = rng.pick(["#f4f0e0", "#f2d35a", "#e58aa0", "#b9a3ef"]);
      for (let k = 0; k < 5; k++) fillCirc(ctx, x + Math.cos(k * 1.26) * 2, y + Math.sin(k * 1.26) * 2, 1.4, c);
      fillCirc(ctx, x, y, 1.1, "#f7c948");
    }
  } else if (f.detail === "leaves") {
    for (let i = 0; i < 10; i++) {
      ctx.fillStyle = rgba("#3c5a2a", 0.5); blob(ctx, rng.range(X0, X1), rng.range(Y0, Y1), rng.range(18, 40), rng, 10, 0.5); ctx.fill();
    }
    for (let i = 0; i < 420; i++) {
      const x = rng.range(X0, X1), y = rng.range(Y0, Y1), a = rng.range(0, TAU), s = rng.range(3, 6.5);
      const c = rng.pick(["#7a5a2c", "#8c4a22", "#5e4a26", "#a0702e", "#4a5a2a", "#6b2f1c"]);
      fillEll(ctx, x, y, s, s * 0.45, c, a);
      line(ctx, x - Math.cos(a) * s, y - Math.sin(a) * s, x + Math.cos(a) * s, y + Math.sin(a) * s, "rgba(0,0,0,0.25)", 0.6);
    }
    for (let i = 0; i < 16; i++) {
      const x = rng.range(X0, X1), y = rng.range(Y0, Y1), a = rng.range(0, TAU), l = rng.range(10, 26);
      line(ctx, x, y, x + Math.cos(a) * l, y + Math.sin(a) * l, "#3a2a18", rng.range(1.5, 2.5));
    }
    for (let i = 0; i < 8; i++) {
      const x = rng.range(X0, X1), y = rng.range(Y0, Y1);
      fillEll(ctx, x, y + 3, 1.5, 3, "#d8ccb0"); fillEll(ctx, x, y, 4, 2.6, "#a33a2a"); fillCirc(ctx, x - 1.5, y - 0.6, 0.8, "#f0e0d0");
    }
  } else if (f.detail === "stone") {
    ctx.fillStyle = f.dark; ctx.fillRect(X0, Y0, X1 - X0, Y1 - Y0);
    const s = 24;
    for (let y = Y0; y < Y1; y += s) for (let x = X0 - (((y - Y0) / s) % 2) * 12; x < X1; x += s) {
      const c = mix(f.base, rng.pick([f.light, f.dark, f.accent]), rng.range(0, 0.35));
      ctx.beginPath();
      const j = () => rng.range(-2, 2);
      ctx.moveTo(x + 2 + j(), y + 2 + j()); ctx.lineTo(x + s - 2 + j(), y + 2 + j());
      ctx.lineTo(x + s - 2 + j(), y + s - 2 + j()); ctx.lineTo(x + 2 + j(), y + s - 2 + j()); ctx.closePath();
      ctx.fillStyle = c; ctx.fill();
      line(ctx, x + 3, y + 3, x + s - 4, y + 3, "rgba(255,255,255,0.08)", 1);
    }
    for (let i = 0; i < 14; i++) {
      let x = rng.range(X0, X1), y = rng.range(Y0, Y1);
      ctx.beginPath(); ctx.moveTo(x, y);
      for (let k = 0; k < 4; k++) { x += rng.range(-10, 10); y += rng.range(-10, 10); ctx.lineTo(x, y); }
      stroke(ctx, "rgba(0,0,0,0.45)", 1);
    }
    for (let i = 0; i < 4; i++) {
      const x = rng.range(X0 + 30, X1 - 30), y = rng.range(Y0 + 30, Y1 - 30), rx = rng.range(14, 34);
      fillEll(ctx, x, y, rx, rx * 0.55, "rgba(20,40,70,0.65)");
      ell(ctx, x, y, rx, rx * 0.55); stroke(ctx, "rgba(150,200,230,0.25)", 1.2);
      fillEll(ctx, x - rx * 0.3, y - rx * 0.15, rx * 0.3, rx * 0.08, "rgba(200,230,255,0.25)");
    }
    // leuchtende Pilze (auch Lichtquellen)
    for (let i = 0; i < 5; i++) {
      const edge = rng.int(0, 3);
      const x = edge === 0 ? rng.range(X0 + 6, X0 + 30) : edge === 1 ? rng.range(X1 - 30, X1 - 6) : rng.range(X0 + 20, X1 - 20);
      const y = edge === 2 ? rng.range(Y0 + 6, Y0 + 24) : edge === 3 ? rng.range(Y1 - 24, Y1 - 6) : rng.range(Y0 + 20, Y1 - 20);
      for (let k = 0; k < 4; k++) {
        const mx = x + rng.range(-9, 9), my = y + rng.range(-6, 6), r = rng.range(2.5, 4.5);
        fillEll(ctx, mx, my + r, 1.2, r, "#cfe8e8");
        fillEll(ctx, mx, my, r, r * 0.6, "#5ff0e6"); fillEll(ctx, mx - r * 0.3, my - r * 0.2, r * 0.35, r * 0.2, "#e8fffd");
      }
      room.lights.push({ x, y, r: 70, c: "95,240,230", a: 0.5 });
    }
  } else if (f.detail === "factory") {
    for (let y = Y0; y < Y1; y += TILE) for (let x = X0; x < X1; x += TILE) {
      ctx.fillStyle = mix(f.base, rng.pick([f.light, f.dark]), rng.range(0, 0.3)); ctx.fillRect(x + 1, y + 1, TILE - 2, TILE - 2);
      line(ctx, x, y, x + TILE, y, "rgba(0,0,0,0.5)", 1.5); line(ctx, x, y, x, y + TILE, "rgba(0,0,0,0.5)", 1.5);
      line(ctx, x + 2, y + 2, x + TILE - 2, y + 2, "rgba(255,255,255,0.06)", 1);
      for (const [bx, by] of [[5, 5], [TILE - 5, 5], [5, TILE - 5], [TILE - 5, TILE - 5]]) fillCirc(ctx, x + bx, y + by, 1.3, "rgba(0,0,0,0.4)");
    }
    softPatches(ctx, rng, 10, ["#8a4a1e", "#6a3a14"], 20, 60, 0.5);  // Rost
    for (let i = 0; i < 3; i++) {
      const x = rng.range(X0 + 40, X1 - 80), y = rng.range(Y0 + 30, Y1 - 50);
      ctx.fillStyle = "#1d1c1b"; ctx.fillRect(x, y, 40, 26);
      for (let k = 0; k < 6; k++) { ctx.fillStyle = "#0a0a0a"; ctx.fillRect(x + 4 + k * 6, y + 4, 3, 18); }
      ctx.strokeStyle = "#5a5754"; ctx.lineWidth = 2; ctx.strokeRect(x, y, 40, 26);
    }
    for (let i = 0; i < Math.round(4 * th.gore); i++) bloodSmear(ctx, rng, rng.range(X0, X1), rng.range(Y0, Y1), rng.range(0.6, 1.4));
    for (let i = 0; i < 4; i++) {
      const x = rng.range(X0, X1), y = rng.range(Y0, Y1);
      fillEll(ctx, x, y, rng.range(15, 30), rng.range(8, 14), "rgba(10,10,14,0.55)");
    }
    // Hängelampen (rote Lichtquellen)
    for (let i = 0; i < 2; i++) room.lights.push({ x: rng.range(X0 + 80, X1 - 80), y: rng.range(Y0 + 40, Y1 - 40), r: 150, c: "255,90,60", a: 0.55, flicker: true });
  } else if (f.detail === "flesh") {
    for (let i = 0; i < 26; i++) {
      let x = rng.range(X0, X1), y = rng.range(Y0, Y1);
      ctx.beginPath(); ctx.moveTo(x, y);
      for (let k = 0; k < 4; k++) {
        const nx = x + rng.range(-60, 60), ny = y + rng.range(-40, 40);
        ctx.quadraticCurveTo(x + rng.range(-30, 30), y + rng.range(-30, 30), nx, ny); x = nx; y = ny;
      }
      stroke(ctx, rgba("#8a1a24", 0.8), rng.range(2, 4.5));
      ctx.stroke(); stroke(ctx, rgba("#c04050", 0.35), 1);
    }
    for (let i = 0; i < 40; i++) {
      const x = rng.range(X0, X1), y = rng.range(Y0, Y1), r = rng.range(2, 6);
      fillCirc(ctx, x, y, r, "#7a2a30"); fillCirc(ctx, x - r * 0.3, y - r * 0.3, r * 0.4, "rgba(255,200,200,0.4)");
    }
    for (let i = 0; i < Math.round(5 * th.gore); i++) bloodSmear(ctx, rng, rng.range(X0, X1), rng.range(Y0, Y1), rng.range(0.8, 1.6));
    for (let i = 0; i < 3; i++) room.lights.push({ x: rng.range(X0 + 60, X1 - 60), y: rng.range(Y0 + 40, Y1 - 40), r: 110, c: "255,40,60", a: 0.35, pulse: true });
  }
  // Knochen/Blut je nach Brutalität
  const bones = Math.round(th.gore * 3 * rng.next());
  for (let i = 0; i < bones; i++) paintBone(ctx, rng.range(X0 + 20, X1 - 20), rng.range(Y0 + 20, Y1 - 20), rng.range(0, TAU), rng.range(0.7, 1.2));
  ctx.restore();
}

function bloodSmear(ctx, rng, x, y, s) {
  ctx.fillStyle = rgba("#5a0c10", 0.75);
  blob(ctx, x, y, 12 * s, rng, 11, 0.6); ctx.fill();
  for (let i = 0; i < 6; i++) fillCirc(ctx, x + rng.range(-24, 24) * s, y + rng.range(-16, 16) * s, rng.range(1, 3.5) * s, rgba("#5a0c10", 0.7));
  const a = rng.range(0, TAU);
  ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(a) * 40 * s, y + Math.sin(a) * 40 * s);
  stroke(ctx, rgba("#4a0a0e", 0.5), 5 * s);
}

export function paintBone(ctx, x, y, a, s) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(a); ctx.scale(s, s);
  ctx.fillStyle = "#d9cfb8"; ctx.strokeStyle = "#5a5040"; ctx.lineWidth = 1;
  ctx.fillRect(-8, -1.6, 16, 3.2); ctx.strokeRect(-8, -1.6, 16, 3.2);
  for (const sx of [-8, 8]) for (const sy of [-2, 2]) { circ(ctx, sx, sy, 2.6); ctx.fill(); ctx.stroke(); }
  ctx.fillRect(-8, -1.4, 16, 2.8);
  ctx.restore();
}

function innerShadow(ctx) {
  const X0 = IN_X0, Y0 = IN_Y0, X1 = IN_X0 + COLS * TILE, Y1 = IN_Y0 + ROWS * TILE, d = 26;
  const sides = [
    [X0, Y0, X1 - X0, d, ctx.createLinearGradient(0, Y0, 0, Y0 + d)],
    [X0, Y1 - d, X1 - X0, d, ctx.createLinearGradient(0, Y1, 0, Y1 - d)],
    [X0, Y0, d, Y1 - Y0, ctx.createLinearGradient(X0, 0, X0 + d, 0)],
    [X1 - d, Y0, d, Y1 - Y0, ctx.createLinearGradient(X1, 0, X1 - d, 0)],
  ];
  for (const [x, y, w, h, g] of sides) { g.addColorStop(0, "rgba(0,0,0,0.5)"); g.addColorStop(1, "rgba(0,0,0,0)"); ctx.fillStyle = g; ctx.fillRect(x, y, w, h); }
}

function paintRock(ctx, th, x, y, rng) {
  const cx = x + TILE / 2, cy = y + TILE / 2 + 2, st = th.wall.style;
  shadow(ctx, cx + 3, cy + 12, 21, 8, 0.4);
  if (st === "brick") { // Metallkiste
    ctx.fillStyle = "#5c5348"; ctx.fillRect(x + 5, y + 4, 38, 38);
    ctx.fillStyle = "#6f6558"; ctx.fillRect(x + 5, y + 4, 38, 10);
    ctx.strokeStyle = "#2a241e"; ctx.lineWidth = 2; ctx.strokeRect(x + 5, y + 4, 38, 38);
    line(ctx, x + 7, y + 16, x + 41, y + 40, "#3a332c", 3); line(ctx, x + 41, y + 16, x + 7, y + 40, "#3a332c", 3);
    softPatches(ctx, rng, 0, [], 0, 0, 0);
    fillEll(ctx, x + 30, y + 30, 6, 4, "rgba(130,60,20,0.5)");
    return;
  }
  if (st === "flesh") { // Knochenhaufen
    for (let i = 0; i < 6; i++) paintBone(ctx, cx + rng.range(-10, 10), cy + rng.range(-8, 8), rng.range(0, TAU), rng.range(0.9, 1.3));
    fillCirc(ctx, cx, cy - 6, 9, "#e0d6c0"); circ(ctx, cx, cy - 6, 9); stroke(ctx, "#4a4034", 1.5);
    fillEll(ctx, cx - 3.5, cy - 7, 2.6, 3, "#1a0a0a"); fillEll(ctx, cx + 3.5, cy - 7, 2.6, 3, "#1a0a0a");
    return;
  }
  const base = st === "bank" ? "#8d8a7c" : st === "forest" ? "#5d6150" : "#4e5262";
  ctx.fillStyle = radial(ctx, cx, cy, 2, 24, [[0, shade(base, 0.35)], [0.6, base], [1, shade(base, -0.4)]], -7, -9);
  blob(ctx, cx, cy, 20, rng, 10, 0.25); ctx.fill(); stroke(ctx, "#1e1d1a", 2);
  for (let i = 0; i < 3; i++) {
    let px = cx + rng.range(-10, 10), py = cy + rng.range(-8, 8);
    ctx.beginPath(); ctx.moveTo(px, py); px += rng.range(-7, 7); py += rng.range(-7, 7); ctx.lineTo(px, py);
    stroke(ctx, "rgba(0,0,0,0.35)", 1.2);
  }
  if (st === "forest" || st === "bank") {
    ctx.fillStyle = rgba(st === "forest" ? "#4f7a32" : "#7aa04a", 0.85);
    blob(ctx, cx - 4, cy - 10, 10, rng, 8, 0.5); ctx.fill();
  }
  if (st === "cave") {
    for (let i = 0; i < 2; i++) {
      const kx = cx + rng.range(-8, 8), ky = cy - 6;
      ctx.beginPath(); ctx.moveTo(kx - 4, ky + 6); ctx.lineTo(kx, ky - 10); ctx.lineTo(kx + 4, ky + 6); ctx.closePath();
      ctx.fillStyle = "rgba(120,200,230,0.8)"; ctx.fill(); stroke(ctx, "rgba(20,40,60,0.8)", 1);
    }
  }
}

function paintPit(ctx, th, x, y, room, c, r, rng) {
  const isP = (cc, rr) => room.grid[rr]?.[cc] === "P";
  const inset = 3;
  const x0 = x + (isP(c - 1, r) ? 0 : inset), y0 = y + (isP(c, r - 1) ? 0 : inset);
  const x1 = x + TILE - (isP(c + 1, r) ? 0 : inset), y1 = y + TILE - (isP(c, r + 1) ? 0 : inset);
  const water = th.id === "ufer";
  ctx.fillStyle = water ? "#22506e" : th.id === "schlund" ? "#1a0206" : "#07070a";
  ctx.fillRect(x0, y0, x1 - x0, y1 - y0);
  if (!isP(c, r - 1)) {
    const g = ctx.createLinearGradient(0, y0, 0, y0 + 16);
    g.addColorStop(0, water ? "rgba(10,25,40,0.9)" : "rgba(40,30,25,0.95)"); g.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = g; ctx.fillRect(x0, y0, x1 - x0, 16);
    line(ctx, x0, y0, x1, y0, water ? "#d8f0ff" : th.wall.top, 2);
  }
  if (water) for (let i = 0; i < 3; i++) {
    const wx = rng.range(x0 + 6, x1 - 14), wy = rng.range(y0 + 10, y1 - 6);
    line(ctx, wx, wy, wx + 8, wy, "rgba(180,220,255,0.35)", 1.2);
  }
  ctx.strokeStyle = "rgba(0,0,0,0.6)"; ctx.lineWidth = 1.5;
  if (!isP(c - 1, r)) line(ctx, x0, y0, x0, y1, "rgba(0,0,0,0.6)", 1.5);
  if (!isP(c + 1, r)) line(ctx, x1, y0, x1, y1, "rgba(0,0,0,0.6)", 1.5);
  if (!isP(c, r + 1)) line(ctx, x0, y1, x1, y1, water ? "rgba(200,235,255,0.5)" : "rgba(255,255,255,0.15)", 1.5);
}

function paintThorns(ctx, th, x, y, rng) {
  const cx = x + TILE / 2, cy = y + TILE / 2;
  if (th.wall.style === "brick") { // Stacheldraht
    for (let k = 0; k < 3; k++) {
      ctx.beginPath();
      for (let i = 0; i <= 12; i++) { const px = x + 4 + i * 3.4, py = cy + Math.sin(i * 1.3 + k) * 8 + (k - 1) * 6; i ? ctx.lineTo(px, py) : ctx.moveTo(px, py); }
      stroke(ctx, "#8a8a8a", 1.6);
    }
    for (let i = 0; i < 8; i++) { const px = x + 6 + i * 5, py = cy + rng.range(-10, 10); line(ctx, px - 3, py - 3, px + 3, py + 3, "#bbb", 1.2); line(ctx, px + 3, py - 3, px - 3, py + 3, "#bbb", 1.2); }
    return;
  }
  if (th.wall.style === "flesh") { // Zähne
    for (let i = 0; i < 6; i++) {
      const px = x + 6 + (i % 3) * 14 + rng.range(-2, 2), py = y + 14 + Math.floor(i / 3) * 18;
      ctx.beginPath(); ctx.moveTo(px - 6, py + 8); ctx.lineTo(px, py - 8); ctx.lineTo(px + 6, py + 8); ctx.closePath();
      ctx.fillStyle = "#e8dcc0"; ctx.fill(); stroke(ctx, "#5a3a30", 1.4);
    }
    return;
  }
  shadow(ctx, cx, cy + 10, 20, 7, 0.35);
  ctx.fillStyle = th.id === "ufer" ? "#3f5a28" : "#2a3a1e";
  blob(ctx, cx, cy, 19, rng, 12, 0.45); ctx.fill(); stroke(ctx, "#121a0c", 1.6);
  for (let i = 0; i < 14; i++) {
    const a = rng.range(0, TAU), r0 = rng.range(4, 14), px = cx + Math.cos(a) * r0, py = cy + Math.sin(a) * r0 * 0.85;
    const dx = Math.cos(a) * 7, dy = Math.sin(a) * 7;
    ctx.beginPath(); ctx.moveTo(px - dy * 0.25, py + dx * 0.25); ctx.lineTo(px + dx, py + dy); ctx.lineTo(px + dy * 0.25, py - dx * 0.25);
    ctx.fillStyle = "#d8cfa8"; ctx.fill();
  }
  if (th.id === "ufer") for (let i = 0; i < 4; i++) fillCirc(ctx, cx + rng.range(-12, 12), cy + rng.range(-10, 10), 2.3, "#5a2a6a");
}

function paintWalls(ctx, th, rng, room) {
  const w = th.wall, T = TILE;
  // Rahmen füllen
  ctx.save();
  ctx.beginPath(); ctx.rect(0, 0, ROOM_W, ROOM_H); ctx.rect(T, T, ROOM_W - 2 * T, ROOM_H - 2 * T); ctx.clip("evenodd");
  ctx.fillStyle = w.base; ctx.fillRect(0, 0, ROOM_W, ROOM_H);
  // Kantenverlauf (Tiefe)
  const edges = [
    [0, 0, ROOM_W, T, ctx.createLinearGradient(0, 0, 0, T)],
    [0, ROOM_H - T, ROOM_W, T, ctx.createLinearGradient(0, ROOM_H, 0, ROOM_H - T)],
    [0, 0, T, ROOM_H, ctx.createLinearGradient(0, 0, T, 0)],
    [ROOM_W - T, 0, T, ROOM_H, ctx.createLinearGradient(ROOM_W, 0, ROOM_W - T, 0)],
  ];
  for (const [x, y, ww, hh, g] of edges) { g.addColorStop(0, rgba(w.top, 1)); g.addColorStop(0.45, rgba(w.base, 0.2)); g.addColorStop(1, rgba(w.dark, 0.85)); ctx.fillStyle = g; ctx.fillRect(x, y, ww, hh); }

  const along = (fn, step) => {
    for (let x = 0; x < ROOM_W; x += step) { fn(x + rng.range(-4, 4), rng.range(2, T - 4), "h"); fn(x + rng.range(-4, 4), ROOM_H - rng.range(4, T - 2), "h"); }
    for (let y = T; y < ROOM_H - T; y += step) { fn(rng.range(2, T - 4), y + rng.range(-4, 4), "v"); fn(ROOM_W - rng.range(4, T - 2), y + rng.range(-4, 4), "v"); }
  };
  if (w.style === "bank") {
    along((x, y) => { const r = rng.range(5, 10); fillEll(ctx, x, y, r, r * 0.75, rng.pick(["#8d8a7c", "#a19c8a", "#6f6a5e"])); ell(ctx, x, y, r, r * 0.75); stroke(ctx, "rgba(0,0,0,0.4)", 1); }, 22);
    along((x, y) => { for (let k = 0; k < 6; k++) { const a = rng.range(0, TAU); line(ctx, x, y, x + Math.cos(a) * 7, y + Math.sin(a) * 7 - 3, rng.pick(["#7aa84c", "#5f8a3a", "#9cc46a"]), 1.5); } }, 14);
    for (let i = 0; i < 14; i++) { // Wurzeln an der Innenkante
      const side = rng.int(0, 1), x = rng.range(T, ROOM_W - T), y0 = side ? T : ROOM_H - T;
      ctx.beginPath(); ctx.moveTo(x, y0); ctx.quadraticCurveTo(x + rng.range(-8, 8), y0 + (side ? 6 : -6), x + rng.range(-12, 12), y0 + (side ? 12 : -12));
      stroke(ctx, "#3b2a1a", 2);
    }
  } else if (w.style === "forest") {
    along((x, y) => { const r = rng.range(12, 22); ctx.fillStyle = radial(ctx, x, y, 2, r, [[0, "#3e5a2c"], [1, "#16200f"]], -r * 0.3, -r * 0.3); blob(ctx, x, y, r, rng, 10, 0.4); ctx.fill(); }, 20);
    along((x, y) => { fillCirc(ctx, x, y, rng.range(4, 7), "#2a1d12"); }, 46);
    for (let i = 0; i < 16; i++) {
      const side = rng.int(0, 3);
      let x = side < 2 ? rng.range(T, ROOM_W - T) : side === 2 ? T : ROOM_W - T;
      let y = side < 2 ? (side === 0 ? T : ROOM_H - T) : rng.range(T, ROOM_H - T);
      const dx = side === 2 ? 1 : side === 3 ? -1 : 0, dy = side === 0 ? 1 : side === 1 ? -1 : 0;
      ctx.beginPath(); ctx.moveTo(x - dx * 8, y - dy * 8);
      ctx.quadraticCurveTo(x + dx * 8 + dy * rng.range(-10, 10), y + dy * 8 + dx * rng.range(-10, 10), x + dx * 16 + dy * rng.range(-16, 16), y + dy * 16 + dx * rng.range(-16, 16));
      stroke(ctx, "#2e2216", 3); stroke(ctx, "#4a3826", 1.2);
    }
  } else if (w.style === "cave") {
    along((x, y) => {
      const r = rng.range(10, 20);
      ctx.fillStyle = radial(ctx, x, y, 1, r, [[0, "#5a5e6e"], [0.7, "#363944"], [1, "#1c1d24"]], -r * 0.35, -r * 0.4);
      blob(ctx, x, y, r, rng, 7, 0.35); ctx.fill(); stroke(ctx, "rgba(0,0,0,0.5)", 1.2);
    }, 18);
    for (let i = 0; i < 10; i++) { // Tropfsteine
      const x = rng.range(T, ROOM_W - T), y = T - 2;
      ctx.beginPath(); ctx.moveTo(x - 5, y - 6); ctx.lineTo(x, y + rng.range(6, 14)); ctx.lineTo(x + 5, y - 6); ctx.closePath();
      ctx.fillStyle = "#4a4d5a"; ctx.fill(); stroke(ctx, "#1a1b20", 1);
    }
  } else if (w.style === "brick") {
    const bw = 22, bh = 11;
    for (let y = 0; y < ROOM_H; y += bh) for (let x = -((y / bh) % 2) * 11; x < ROOM_W; x += bw) {
      ctx.fillStyle = mix(w.base, rng.pick([w.top, w.dark, "#6a3a2a"]), rng.range(0, 0.45));
      ctx.fillRect(x + 1, y + 1, bw - 2, bh - 2);
    }
    ctx.fillStyle = "rgba(0,0,0,0.35)"; ctx.fillRect(0, 0, ROOM_W, ROOM_H);
    // Rohre
    for (const yy of [12, 30]) { ctx.fillStyle = "#6a6660"; ctx.fillRect(0, yy, ROOM_W, 7); line(ctx, 0, yy + 1.5, ROOM_W, yy + 1.5, "rgba(255,255,255,0.25)", 1.2); line(ctx, 0, yy + 7, ROOM_W, yy + 7, "rgba(0,0,0,0.5)", 1.2); }
    for (let x = 30; x < ROOM_W; x += 90) { ctx.fillStyle = "#4a4640"; ctx.fillRect(x, 10, 8, 30); }
    for (let i = 0; i < 6; i++) { const x = rng.range(T, ROOM_W - T); ctx.fillStyle = rgba("#7a3a14", 0.6); ctx.fillRect(x, 37, 4, rng.range(8, 20)); }
    for (let i = 0; i < 5; i++) { // Ketten mit Haken
      const x = rng.range(T + 20, ROOM_W - T - 20);
      for (let k = 0; k < 4; k++) { ell(ctx, x, 40 + k * 5, 2, 3); stroke(ctx, "#8a8680", 1.3); }
      ctx.beginPath(); ctx.arc(x + 3, 62, 4, Math.PI, 0.3 * Math.PI, true); stroke(ctx, "#b0aba4", 1.6);
    }
  } else if (w.style === "flesh") {
    along((x, y) => { const r = rng.range(10, 18); ctx.fillStyle = radial(ctx, x, y, 1, r, [[0, "#8a2a34"], [1, "#2a080c"]], -r * 0.3, -r * 0.3); blob(ctx, x, y, r, rng, 9, 0.35); ctx.fill(); }, 18);
    // Rippen
    for (let x = 40; x < ROOM_W - 30; x += 46) {
      for (const [yy, dir] of [[4, 1], [ROOM_H - 4, -1]]) {
        ctx.beginPath(); ctx.moveTo(x - 14, yy); ctx.quadraticCurveTo(x, yy + dir * 50, x + 14, yy);
        stroke(ctx, "#d8c8a8", 5); stroke(ctx, "#8a7a60", 1.2);
      }
    }
    // Zähne an der Innenkante
    for (let x = T; x < ROOM_W - T; x += 12) {
      for (const [yy, dir] of [[T, 1], [ROOM_H - T, -1]]) {
        ctx.beginPath(); ctx.moveTo(x, yy - dir * 2); ctx.lineTo(x + 6, yy + dir * rng.range(6, 11)); ctx.lineTo(x + 12, yy - dir * 2); ctx.closePath();
        ctx.fillStyle = "#e6dcc4"; ctx.fill(); stroke(ctx, "#4a2a24", 1);
      }
    }
  }
  ctx.restore();
  // Außenkante
  ctx.strokeStyle = "rgba(0,0,0,0.6)"; ctx.lineWidth = 3; ctx.strokeRect(1.5, 1.5, ROOM_W - 3, ROOM_H - 3);
  ctx.strokeStyle = rgba(w.dark, 0.9); ctx.lineWidth = 2; ctx.strokeRect(T, T, ROOM_W - 2 * T, ROOM_H - 2 * T);
}

// ================================================================== TÜREN
export function drawDoor(ctx, side, door, theme, t) {
  // door: {open, locked, type}
  const T = TILE;
  let cx, cy, rot;
  if (side === "n") { cx = ROOM_W / 2; cy = T / 2; rot = 0; }
  if (side === "s") { cx = ROOM_W / 2; cy = ROOM_H - T / 2; rot = Math.PI; }
  if (side === "w") { cx = T / 2; cy = ROOM_H / 2; rot = -Math.PI / 2; }
  if (side === "e") { cx = ROOM_W - T / 2; cy = ROOM_H / 2; rot = Math.PI / 2; }
  ctx.save(); ctx.translate(cx, cy); ctx.rotate(rot);
  const hw = DOOR_HALF, frame = { normal: theme.wall.dark, treasure: "#c9a13a", shop: "#3a8ab0", boss: "#7a1010", shrine: "#3a0a14", encounter: "#3a6ac0" }[door.type] || theme.wall.dark;
  // Durchgang
  const g = ctx.createLinearGradient(0, -T / 2, 0, T / 2);
  g.addColorStop(0, "#000"); g.addColorStop(1, door.type === "shrine" ? "#3a0610" : "#16110c");
  ctx.fillStyle = g; ctx.fillRect(-hw, -T / 2 - 2, hw * 2, T + 2);
  // Rahmen
  ctx.fillStyle = frame;
  ctx.fillRect(-hw - 9, -T / 2, 10, T + 2); ctx.fillRect(hw - 1, -T / 2, 10, T + 2);
  ctx.fillRect(-hw - 9, -T / 2 - 1, hw * 2 + 18, 8);
  ctx.strokeStyle = "rgba(0,0,0,0.6)"; ctx.lineWidth = 1.5;
  ctx.strokeRect(-hw - 9, -T / 2, 10, T + 2); ctx.strokeRect(hw - 1, -T / 2, 10, T + 2);
  if (door.type === "boss") { // Zähne + Totenkopf
    for (let i = -hw; i < hw; i += 9) { ctx.beginPath(); ctx.moveTo(i, -T / 2 + 6); ctx.lineTo(i + 4.5, -T / 2 + 16); ctx.lineTo(i + 9, -T / 2 + 6); ctx.fillStyle = "#e8dcc4"; ctx.fill(); }
    fillCirc(ctx, 0, -T / 2 - 4, 9, "#e8dcc4"); fillCirc(ctx, -3.5, -T / 2 - 5, 2.6, "#300"); fillCirc(ctx, 3.5, -T / 2 - 5, 2.6, "#300");
  }
  if (door.type === "treasure") { fillCirc(ctx, 0, -T / 2 + 2, 6, "#f2d36a"); circ(ctx, 0, -T / 2 + 2, 6); stroke(ctx, "#7a5a10", 1.5); }
  if (door.type === "shop") drawShell(ctx, 0, -T / 2 + 1, 1.1, t);
  if (door.type === "encounter") { fillCirc(ctx, 0, -T / 2 + 2, 6, "#9ac8ff"); ctx.fillStyle = "#123"; ctx.font = "bold 10px Georgia"; ctx.textAlign = "center"; ctx.fillText("?", 0, -T / 2 + 6); }
  if (door.type === "shrine") { ctx.fillStyle = `rgba(255,30,60,${0.25 + 0.15 * Math.sin(t * 3)})`; ctx.fillRect(-hw, -T / 2, hw * 2, T); fillCirc(ctx, 0, -T / 2 + 2, 6, "#5a0a14"); }

  if (!door.open) {
    // geschlossen: Holzbohlen / Gitter
    const bars = theme.wall.style === "brick" || theme.wall.style === "cave";
    if (bars) {
      for (let i = -hw + 6; i < hw; i += 11) { ctx.fillStyle = "#5c5a58"; ctx.fillRect(i, -T / 2 + 2, 5, T - 4); line(ctx, i + 1, -T / 2 + 2, i + 1, T / 2 - 2, "rgba(255,255,255,0.3)", 1); }
      ctx.fillStyle = "#3a3836"; ctx.fillRect(-hw, -4, hw * 2, 7);
    } else if (theme.wall.style === "flesh") {
      ctx.fillStyle = "#6a1a24"; ctx.fillRect(-hw, -T / 2, hw * 2, T);
      for (let i = -hw; i < hw; i += 8) { ctx.beginPath(); ctx.moveTo(i, -4); ctx.lineTo(i + 4, 8); ctx.lineTo(i + 8, -4); ctx.fillStyle = "#e8dcc4"; ctx.fill(); }
      line(ctx, -hw, -4, hw, -4, "#2a0508", 2);
    } else {
      for (let i = -hw; i < hw; i += 12) {
        ctx.fillStyle = shade("#6a4a2c", ((i / 12) % 2) * 0.1); ctx.fillRect(i + 1, -T / 2 + 2, 11, T - 4);
        line(ctx, i + 1, -T / 2 + 2, i + 1, T / 2 - 2, "#2a1a0c", 1.5);
      }
      ctx.fillStyle = "#3a2a18"; ctx.fillRect(-hw, -T / 2 + 10, hw * 2, 5); ctx.fillRect(-hw, T / 2 - 15, hw * 2, 5);
    }
    if (door.locked) {
      ctx.fillStyle = "#c9a13a"; ctx.fillRect(-8, -2, 16, 13); circ(ctx, 0, -3, 6); stroke(ctx, "#c9a13a", 3);
      fillCirc(ctx, 0, 3, 2.2, "#3a2a08");
    }
  }
  ctx.restore();
}

// ================================================================== BÄR
const FUR = { light: "#b67a45", base: "#8b5631", dark: "#5c341c" };
export function drawBear(ctx, x, y, o) {
  const s = o.scale || 1, wild = o.wild || 0, fl = o.flash > 0;
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  if (o.rage) { ctx.fillStyle = radial(ctx, 0, -22, 4, 46, [[0, "rgba(255,40,30,0.35)"], [1, "rgba(255,40,30,0)"]]); ctx.fillRect(-50, -70, 100, 100); }
  shadow(ctx, 0, 1, 21, 7, 0.33);
  const flip = o.dir === "left"; if (flip) ctx.scale(-1, 1);
  const d = flip ? "right" : o.dir;
  const moving = o.moving, ph = o.walk || 0;
  const bob = moving ? -Math.abs(Math.sin(ph)) * 2.2 : Math.sin((o.t || 0) * 2.2) * 0.7;
  const base = fl ? "#fff" : mix(FUR.base, "#4a2216", wild * 0.6), light = fl ? "#fff" : mix(FUR.light, "#7a3a22", wild * 0.6), dark = fl ? "#ddd" : mix(FUR.dark, "#2a0e08", wild * 0.6);
  const muzzle = fl ? "#fff" : "#e2bf8a";
  const furGrad = (cx, cy, r) => radial(ctx, cx, cy, 1, r, [[0, light], [0.55, base], [1, dark]], -r * 0.35, -r * 0.45);
  const lp = moving ? Math.sin(ph) * 3.2 : 0;

  const paw = (px, py, c = base) => { fillEll(ctx, px, py, 6.5, 5, c); ell(ctx, px, py, 6.5, 5); stroke(ctx, OUT, 2); };
  // Hinterbeine
  if (d === "right") { paw(-11 - lp, -3, dark); paw(7 + lp, -3, dark); }
  else if (d === "up") { paw(-10, -3 + lp, base); paw(10, -3 - lp, base); }
  // Körper
  const bx = 0, by = -17 + bob, brx = d === "right" ? 19 : 17, bry = d === "right" ? 13.5 : 15;
  ctx.fillStyle = furGrad(bx, by, 20); ell(ctx, bx, by, brx, bry); ctx.fill(); stroke(ctx, OUT, 2.5);
  // Fell-Strähnen
  ctx.strokeStyle = rgba("#2a160c", 0.35); ctx.lineWidth = 1.2;
  for (let i = -2; i <= 2; i++) { ctx.beginPath(); ctx.moveTo(bx + i * 6, by + 6); ctx.quadraticCurveTo(bx + i * 6 + 2, by + 10, bx + i * 6, by + 12); ctx.stroke(); }
  if (d === "down") fillEll(ctx, 0, by + 5, 9, 7, fl ? "#fff" : rgba("#d8a66c", 0.55));
  if (d === "up") { fillCirc(ctx, 0, by + 13, 4.5, dark); circ(ctx, 0, by + 13, 4.5); stroke(ctx, OUT, 1.6); }
  // Narben (Wildheit)
  if (wild > 0.25 && !fl) {
    ctx.strokeStyle = "rgba(220,120,120,0.85)"; ctx.lineWidth = 1.6;
    for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(-9 + i * 4, by - 8); ctx.lineTo(-3 + i * 4, by + 2); ctx.stroke(); }
  }
  // Vorderbeine
  if (d === "down") { paw(-10, -3 + lp); paw(10, -3 - lp); }
  else if (d === "right") { paw(-6 + lp, -1); paw(12 - lp, -1); }

  // Kopf
  const hx = d === "right" ? 8 : 0, hy = -37 + bob;
  const ear = (ex, ey) => { fillCirc(ctx, ex, ey, 6.8, base); circ(ctx, ex, ey, 6.8); stroke(ctx, OUT, 2.2); fillCirc(ctx, ex, ey + 0.5, 3.4, fl ? "#fff" : "#c98a6a"); };
  if (d === "right") ear(hx - 6, hy - 11); else { ear(hx - 11.5, hy - 10); ear(hx + 11.5, hy - 10); }
  ctx.fillStyle = furGrad(hx, hy, 17); ell(ctx, hx, hy, 16.5, 14.5); ctx.fill(); stroke(ctx, OUT, 2.5);
  const eyeC = wild > 0.55 ? "#d61a1a" : "#140a06";
  const eye = (ex, ey) => {
    fillEll(ctx, ex, ey, 2.6, 3, fl ? "#999" : eyeC);
    fillCirc(ctx, ex - 0.8, ey - 1.1, 0.95, "#fff");
    if (wild > 0.55 && !fl) { ctx.fillStyle = "rgba(255,40,30,0.35)"; circ(ctx, ex, ey, 5); ctx.fill(); }
  };
  const brow = (ex, ey, dir) => { if (wild > 0.4 || o.angry) line(ctx, ex - 3.5 * dir, ey - 5.5, ex + 3 * dir, ey - 3.2, OUT, 2); };
  if (d === "down") {
    fillEll(ctx, 0, hy + 5, 8.5, 6.2, muzzle); ell(ctx, 0, hy + 5, 8.5, 6.2); stroke(ctx, rgba(OUT, 0.5), 1.2);
    fillEll(ctx, 0, hy + 2, 3.8, 2.7, "#1a0f0a"); fillEll(ctx, -1, hy + 1.2, 1.3, 0.8, "rgba(255,255,255,0.6)");
    ctx.beginPath(); ctx.moveTo(0, hy + 4.5); ctx.lineTo(0, hy + 6.5); ctx.moveTo(-3, hy + 7.5); ctx.quadraticCurveTo(0, hy + 9.5, 3, hy + 7.5); stroke(ctx, "#3a2014", 1.3);
    if (wild > 0.7 && !fl) { ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.moveTo(-3, hy + 8); ctx.lineTo(-2, hy + 11); ctx.lineTo(-1, hy + 8); ctx.moveTo(1, hy + 8); ctx.lineTo(2, hy + 11); ctx.lineTo(3, hy + 8); ctx.fill(); }
    eye(-6.5, hy - 2.5); eye(6.5, hy - 2.5); brow(-6.5, hy - 2.5, 1); brow(6.5, hy - 2.5, -1);
  } else if (d === "right") {
    fillEll(ctx, hx + 13, hy + 4, 7.5, 5.5, muzzle); ell(ctx, hx + 13, hy + 4, 7.5, 5.5); stroke(ctx, OUT, 2);
    fillEll(ctx, hx + 19.5, hy + 1.8, 3, 2.4, "#1a0f0a");
    line(ctx, hx + 13, hy + 7.5, hx + 17, hy + 7.5, "#3a2014", 1.2);
    eye(hx + 5, hy - 3); brow(hx + 5, hy - 3, -1);
  }
  // Pranke beim Angriff
  if (o.attack > 0) {
    const ad = o.attackDir || d, k = 1 - o.attack;            // 0..1 Verlauf
    let vx = 0, vy = 0;
    if (ad === "down") vy = 1; else if (ad === "up") vy = -1; else vx = 1;     // links ist gespiegelt
    const px = bx + vx * 20 + -vy * (k * 24 - 12), py = by - 4 + vy * 16 + vx * (k * 20 - 10) - (ad === "up" ? 14 : 0);
    ctx.globalAlpha = 0.5 * o.attack; ctx.beginPath();
    ctx.arc(bx + vx * 8, by - 4 + vy * 6, 24, Math.atan2(vy, vx) - 1.1, Math.atan2(vy, vx) + 1.1);
    stroke(ctx, "#fff", 3); ctx.globalAlpha = 1;
    fillEll(ctx, px, py, 7.5, 6.5, base); ell(ctx, px, py, 7.5, 6.5); stroke(ctx, OUT, 2);
    for (let i = -1; i <= 1; i++) {
      const cx = px + vx * 6 + -vy * i * 3.4, cy = py + vy * 6 + vx * i * 3.4;
      line(ctx, cx, cy, cx + vx * 5 - vy * i, cy + vy * 5 + vx * i, "#f3e8cc", 2);
    }
  } else if (o.holdFish && d === "down") {
    drawFish(ctx, 0, -12 + bob, 0.85, "#8fb6d4");
    paw(-12, -12 + bob); paw(12, -12 + bob);
  }
  ctx.restore();
}

// ================================================================== GEGNER
export function drawEnemy(ctx, e, t) {
  const f = ENEMY_ART[e.type];
  if (!f) { fillCirc(ctx, e.x, e.y - 10, e.r, "#f0f"); return; }
  ctx.save();
  if (e.spawnT > 0) { ctx.globalAlpha = 1 - e.spawnT / 0.6; }
  f(ctx, e, t);
  ctx.restore();
}

const ENEMY_ART = {
  fly(ctx, e, t) {
    const h = 16 + Math.sin(t * 6 + e.id) * 3;
    shadow(ctx, e.x, e.y, 7, 2.5, 0.25);
    const x = e.x, y = e.y - h, wf = Math.sin(t * 50 + e.id) * 0.5 + 0.6;
    fillEll(ctx, x - 6, y - 4, 7, 4 * wf, "rgba(220,230,255,0.55)", -0.4); fillEll(ctx, x + 6, y - 4, 7, 4 * wf, "rgba(220,230,255,0.55)", 0.4);
    fillEll(ctx, x, y, 6.5, 6, W(e, e.corrupt ? "#3a0a10" : "#2a2a30")); ell(ctx, x, y, 6.5, 6); stroke(ctx, "#000", 1.4);
    fillCirc(ctx, x - 2.6, y - 1.5, 2, "#c01818"); fillCirc(ctx, x + 2.6, y - 1.5, 2, "#c01818");
    line(ctx, x, y + 5, x, y + 8, "#000", 1.2);
  },
  wasp(ctx, e, t) {
    const h = 14 + Math.sin(t * 8 + e.id) * 2;
    shadow(ctx, e.x, e.y, 7, 2.5, 0.25);
    ctx.save(); ctx.translate(e.x, e.y - h); ctx.rotate(e.angle || 0);
    const wf = Math.sin(t * 55 + e.id) * 0.5 + 0.6;
    fillEll(ctx, -2, -6, 6, 3 * wf, "rgba(230,240,255,0.6)", -0.5); fillEll(ctx, -2, 6, 6, 3 * wf, "rgba(230,240,255,0.6)", 0.5);
    fillEll(ctx, -4, 0, 7, 4.5, W(e, "#e8b820")); ell(ctx, -4, 0, 7, 4.5); stroke(ctx, "#000", 1.3);
    for (const sx of [-7, -3]) line(ctx, sx, -4, sx, 4, "#111", 2);
    line(ctx, -11, 0, -15, 0, "#111", 1.6);
    fillCirc(ctx, 5, 0, 3.8, W(e, "#222")); fillCirc(ctx, 6.5, -1.6, 1.2, "#c33"); fillCirc(ctx, 6.5, 1.6, 1.2, "#c33");
    ctx.restore();
  },
  crab(ctx, e, t) {
    const x = e.x, y = e.y - 10, s = 1, leg = Math.sin(t * (e.charging ? 30 : 12) + e.id) * 3;
    shadow(ctx, x, e.y, 18, 5.5, 0.32);
    for (const side of [-1, 1]) for (let i = 0; i < 3; i++) {
      const lx = x + side * 11, ly = y - 3 + i * 4;
      ctx.beginPath(); ctx.moveTo(lx, ly); ctx.lineTo(lx + side * 7, ly - 3 + (i % 2 ? leg : -leg)); ctx.lineTo(lx + side * 11, ly + 4);
      stroke(ctx, "#4a120c", 3.2); stroke(ctx, W(e, "#c8452e"), 1.8);
    }
    const shell = W(e, e.corrupt ? "#7a1414" : "#cf4a2c");
    ctx.fillStyle = e.flash > 0 ? "#fff" : radial(ctx, x, y, 1, 16, [[0, shade(shell, 0.3)], [1, shade(shell, -0.35)]], -5, -5);
    ell(ctx, x, y, 15 * s, 10.5 * s); ctx.fill(); stroke(ctx, "#3a0c08", 2);
    for (let i = -1; i <= 1; i++) fillCirc(ctx, x + i * 6, y - 3, 1.4, rgba("#ffd0b0", 0.6));
    for (const side of [-1, 1]) {
      const cx = x + side * 15, cy = y + 7 + (e.charging ? -2 : 0);
      fillEll(ctx, cx, cy, 6.5, 5.2, shell, side * 0.4); ell(ctx, cx, cy, 6.5, 5.2, side * 0.4); stroke(ctx, "#3a0c08", 1.8);
      line(ctx, cx, cy + 1, cx + side * 3, cy + 5, "#3a0c08", 1.6);
      line(ctx, x + side * 4, y - 8, x + side * 5, y - 13, "#3a0c08", 1.6);
      fillCirc(ctx, x + side * 5, y - 14, 2.6, "#111"); fillCirc(ctx, x + side * 5 - 0.6, y - 14.8, 0.8, "#fff");
    }
  },
  toad(ctx, e, t) {
    const hop = e.hop || 0, x = e.x, y = e.y - 10 - hop;
    shadow(ctx, e.x, e.y, 16 - hop * 0.2, 5, 0.32);
    const c = W(e, e.corrupt ? "#4a5a2a" : "#6a8a3a");
    for (const side of [-1, 1]) { fillEll(ctx, x + side * 12, y + 7, 6, 4, shade(c, -0.2)); }
    ctx.fillStyle = e.flash > 0 ? "#fff" : radial(ctx, x, y, 1, 17, [[0, shade(c, 0.25)], [1, shade(c, -0.4)]], -5, -6);
    ell(ctx, x, y, 15, 12); ctx.fill(); stroke(ctx, "#1a2208", 2);
    for (let i = 0; i < 6; i++) fillCirc(ctx, x + Math.cos(i * 2.1) * 8, y + Math.sin(i * 2.1) * 6, 1.8, rgba("#2a3a10", 0.6));
    if (e.charge > 0) { fillEll(ctx, x, y + 8, 7 * e.charge + 2, 5 * e.charge + 1, W(e, "#e8d890")); }
    for (const side of [-1, 1]) {
      fillCirc(ctx, x + side * 6.5, y - 8, 4.6, W(e, "#d8c040")); circ(ctx, x + side * 6.5, y - 8, 4.6); stroke(ctx, "#1a2208", 1.6);
      fillEll(ctx, x + side * 6.5, y - 8, 3.2, 1.1, "#111");
    }
  },
  gull(ctx, e, t) {
    const h = e.diving ? 6 : 26 + Math.sin(t * 3 + e.id) * 3;
    shadow(ctx, e.x, e.y, 12, 4, 0.22);
    ctx.save(); ctx.translate(e.x, e.y - h); ctx.rotate((e.angle || 0) - Math.PI / 2);
    const span = e.diving ? 0.45 : 0.7 + Math.sin(t * 9 + e.id) * 0.3;
    for (const side of [-1, 1]) {
      ctx.beginPath(); ctx.moveTo(side * 4, -2); ctx.lineTo(side * 24 * span, -6); ctx.lineTo(side * 30 * span, 2); ctx.lineTo(side * 4, 6); ctx.closePath();
      ctx.fillStyle = W(e, "#c4ccd4"); ctx.fill(); stroke(ctx, "#3a3e44", 1.4);
      ctx.beginPath(); ctx.moveTo(side * 22 * span, -5.5); ctx.lineTo(side * 30 * span, 2); ctx.lineTo(side * 20 * span, 3); ctx.closePath(); ctx.fillStyle = "#2a2a30"; ctx.fill();
    }
    fillEll(ctx, 0, 0, 5.5, 11, W(e, "#f4f6f8")); ell(ctx, 0, 0, 5.5, 11); stroke(ctx, "#3a3e44", 1.4);
    fillCirc(ctx, 0, 10, 4.2, W(e, "#fff")); circ(ctx, 0, 10, 4.2); stroke(ctx, "#3a3e44", 1.2);
    ctx.beginPath(); ctx.moveTo(-1.6, 13); ctx.lineTo(0, 18); ctx.lineTo(1.6, 13); ctx.fillStyle = "#f0a020"; ctx.fill();
    fillCirc(ctx, -2, 10, 0.9, e.corrupt ? "#f00" : "#111"); fillCirc(ctx, 2, 10, 0.9, e.corrupt ? "#f00" : "#111");
    ctx.restore();
  },
  wolf(ctx, e, t) {
    const x = e.x, y = e.y - 10, a = e.angle || 0, run = Math.sin(t * (e.lunging ? 28 : 14) + e.id);
    shadow(ctx, e.x, e.y, 20, 6, 0.32);
    ctx.save(); ctx.translate(x, y); ctx.scale(e.big ? 1.7 : 1, e.big ? 1.7 : 1); ctx.rotate(a);
    const fur = W(e, e.big ? "#4a4a52" : e.corrupt ? "#3a2a2a" : "#7a7a80"), dk = W(e, e.big ? "#2a2a30" : "#4a4a50");
    for (const [lx, ly, p] of [[8, -7, run], [8, 7, -run], [-8, -7, -run], [-8, 7, run]]) fillEll(ctx, lx + p * 3, ly, 4, 2.6, dk);
    ctx.beginPath(); ctx.moveTo(-14, 0); ctx.quadraticCurveTo(-24, run * 4, -27, run * 2); stroke(ctx, dk, 5);
    ctx.fillStyle = e.flash > 0 ? "#fff" : radial(ctx, 0, 0, 1, 18, [[0, shade(fur, 0.2)], [1, shade(fur, -0.35)]], -4, -6);
    ell(ctx, 0, 0, 16, 9); ctx.fill(); stroke(ctx, "#111", 1.8);
    ctx.fillStyle = fur; circ(ctx, 15, 0, 7.5); ctx.fill(); stroke(ctx, "#111", 1.8);
    ctx.beginPath(); ctx.moveTo(19, -3.5); ctx.lineTo(27, 0); ctx.lineTo(19, 3.5); ctx.closePath(); ctx.fillStyle = shade(fur, 0.15); ctx.fill(); stroke(ctx, "#111", 1.4);
    fillCirc(ctx, 27, 0, 1.6, "#111");
    for (const side of [-1, 1]) { ctx.beginPath(); ctx.moveTo(11, side * 3); ctx.lineTo(9, side * 10); ctx.lineTo(15, side * 6); ctx.closePath(); ctx.fillStyle = dk; ctx.fill(); stroke(ctx, "#111", 1.2); }
    const ec = e.corrupt || e.big ? "#ff3020" : "#f0d040";
    fillCirc(ctx, 18, -3, 1.5, ec); fillCirc(ctx, 18, 3, 1.5, ec);
    if (e.big) { line(ctx, 12, -6, 20, 4, "rgba(220,120,120,0.9)", 1.4); }
    if (e.lunging) { ctx.beginPath(); ctx.moveTo(26, -2); ctx.lineTo(29, 0); ctx.lineTo(26, 2); ctx.fillStyle = "#fff"; ctx.fill(); }
    ctx.restore();
  },
  owl(ctx, e, t) {
    const h = 20 + Math.sin(t * 2 + e.id) * 4, x = e.x, y = e.y - h;
    shadow(ctx, e.x, e.y, 12, 4, 0.25);
    const flap = Math.sin(t * 12 + e.id) * 4;
    const c = W(e, e.corrupt ? "#3a2a24" : "#6a5034");
    for (const side of [-1, 1]) { fillEll(ctx, x + side * 13, y + 2 - flap * side * 0.2, 7, 12, shade(c, -0.25), side * (0.5 + flap * 0.04)); }
    ctx.fillStyle = e.flash > 0 ? "#fff" : radial(ctx, x, y, 1, 16, [[0, shade(c, 0.25)], [1, shade(c, -0.35)]], -4, -5);
    ell(ctx, x, y, 13, 15); ctx.fill(); stroke(ctx, "#1a0f08", 2);
    fillEll(ctx, x, y - 3, 10.5, 8.5, W(e, "#d8c4a0"));
    for (const side of [-1, 1]) {
      ctx.beginPath(); ctx.moveTo(x + side * 6, y - 12); ctx.lineTo(x + side * 10, y - 21); ctx.lineTo(x + side * 11, y - 10); ctx.fillStyle = c; ctx.fill(); stroke(ctx, "#1a0f08", 1.4);
      fillCirc(ctx, x + side * 5, y - 4, 4.2, e.charge > 0 ? "#ff5020" : "#f0a020"); fillCirc(ctx, x + side * 5, y - 4, 2.1, "#111");
    }
    ctx.beginPath(); ctx.moveTo(x - 2, y + 1); ctx.lineTo(x, y + 5); ctx.lineTo(x + 2, y + 1); ctx.fillStyle = "#3a2a18"; ctx.fill();
    for (let i = 0; i < 5; i++) line(ctx, x - 6 + i * 3, y + 8, x - 5 + i * 3, y + 11, rgba("#1a0f08", 0.5), 1);
  },
  bat(ctx, e, t) {
    const h = 22 + Math.sin(t * 5 + e.id) * 4, x = e.x, y = e.y - h;
    shadow(ctx, e.x, e.y, 9, 3, 0.22);
    const f = Math.sin(t * 22 + e.id);
    const c = W(e, e.corrupt ? "#3a0a1a" : "#3a2a44");
    for (const side of [-1, 1]) {
      ctx.beginPath(); ctx.moveTo(x + side * 4, y - 2); ctx.lineTo(x + side * 14, y - 8 - f * 6); ctx.lineTo(x + side * 22, y - 2 - f * 4);
      ctx.lineTo(x + side * 17, y + 3); ctx.lineTo(x + side * 12, y + 1); ctx.lineTo(x + side * 7, y + 5); ctx.closePath();
      ctx.fillStyle = shade(c, 0.1); ctx.fill(); stroke(ctx, "#0a0610", 1.4);
    }
    fillEll(ctx, x, y, 6, 7, c); ell(ctx, x, y, 6, 7); stroke(ctx, "#0a0610", 1.4);
    for (const side of [-1, 1]) { ctx.beginPath(); ctx.moveTo(x + side * 2, y - 5); ctx.lineTo(x + side * 4, y - 11); ctx.lineTo(x + side * 5, y - 4); ctx.fillStyle = c; ctx.fill(); }
    fillCirc(ctx, x - 2.2, y - 1.5, 1.5, "#ff3040"); fillCirc(ctx, x + 2.2, y - 1.5, 1.5, "#ff3040");
  },
  spider(ctx, e, t) {
    const h = e.jumpH || 0, x = e.x, y = e.y - 10 - h;
    shadow(ctx, e.x, e.y, 15 - h * 0.15, 5, 0.32);
    const lw = Math.sin(t * 16 + e.id) * 2;
    const c = W(e, e.corrupt ? "#2a0a0a" : "#2a2222");
    for (const side of [-1, 1]) for (let i = 0; i < 4; i++) {
      const a = (-0.9 + i * 0.6), lx = x + side * 4, ly = y - 2 + i * 1.5;
      const kx = lx + side * Math.cos(a) * 10, ky = ly + Math.sin(a) * 9 - 6 + (i % 2 ? lw : -lw);
      ctx.beginPath(); ctx.moveTo(lx, ly); ctx.lineTo(kx, ky); ctx.lineTo(kx + side * 6, ky + 11); stroke(ctx, "#0a0606", 2.4);
    }
    fillEll(ctx, x, y + 5, 10, 9, c); ell(ctx, x, y + 5, 10, 9); stroke(ctx, "#000", 1.6);
    ctx.beginPath(); ctx.moveTo(x, y + 1); ctx.lineTo(x - 3, y + 5); ctx.lineTo(x, y + 9); ctx.lineTo(x + 3, y + 5); ctx.closePath(); ctx.fillStyle = "#c01818"; ctx.fill();
    fillCirc(ctx, x, y - 6, 6, c); circ(ctx, x, y - 6, 6); stroke(ctx, "#000", 1.4);
    for (const [ex, ey] of [[-2, -8], [2, -8], [-3.5, -6], [3.5, -6]]) fillCirc(ctx, x + ex, y + ey, 1, "#ff4030");
  },
  worm(ctx, e, t) {
    const x = e.x, y = e.y;
    fillEll(ctx, x, y - 2, 18, 7, "#1a1410"); ell(ctx, x, y - 2, 18, 7); stroke(ctx, "#4a3a2a", 2);
    for (let i = 0; i < 6; i++) fillCirc(ctx, x + Math.cos(i) * 18, y - 2 + Math.sin(i) * 7, 2.5, "#4a3a2a");
    const up = e.up || 0;
    if (up <= 0.02) return;
    const segs = 5, segH = 9 * up;
    for (let i = 0; i < segs; i++) {
      const sy = y - 4 - i * segH, sx = x + Math.sin(t * 4 + i * 0.7) * 2 * up, r = 10 - i * 0.6;
      ctx.fillStyle = W(e, i % 2 ? "#e8c8c0" : "#d8b0a8"); ell(ctx, sx, sy, r, r * 0.8); ctx.fill(); stroke(ctx, "#5a3a34", 1.6);
    }
    const tx = x + Math.sin(t * 4 + 3.5) * 2 * up, ty = y - 4 - segs * segH;
    fillCirc(ctx, tx, ty, 8, W(e, "#f0d8d0")); circ(ctx, tx, ty, 8); stroke(ctx, "#5a3a34", 1.6);
    fillCirc(ctx, tx, ty, 5, "#3a0a0a");
    for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; line(ctx, tx + Math.cos(a) * 5, ty + Math.sin(a) * 5, tx + Math.cos(a) * 2.5, ty + Math.sin(a) * 2.5, "#f4f0e0", 1.3); }
  },
  rat(ctx, e, t) {
    const x = e.x, y = e.y - 6, a = e.angle || 0, run = Math.sin(t * 24 + e.id);
    shadow(ctx, e.x, e.y, 11, 3.5, 0.3);
    ctx.save(); ctx.translate(x, y); ctx.rotate(a);
    ctx.beginPath(); ctx.moveTo(-9, 0); ctx.quadraticCurveTo(-18, run * 6, -24, run * 3); stroke(ctx, W(e, "#d89a9a"), 2);
    for (const [lx, ly, p] of [[5, -5, run], [5, 5, -run], [-5, -5, -run], [-5, 5, run]]) fillEll(ctx, lx + p * 2, ly, 2.5, 1.6, "#d89a9a");
    const c = W(e, e.corrupt ? "#3a2a26" : "#6a5a50");
    fillEll(ctx, 0, 0, 10, 6, c); ell(ctx, 0, 0, 10, 6); stroke(ctx, "#140c08", 1.5);
    ctx.beginPath(); ctx.moveTo(6, -4); ctx.quadraticCurveTo(16, 0, 6, 4); ctx.fillStyle = c; ctx.fill(); stroke(ctx, "#140c08", 1.4);
    fillCirc(ctx, 6, -5, 2.6, "#c88a8a"); fillCirc(ctx, 6, 5, 2.6, "#c88a8a");
    fillCirc(ctx, 10, -2, 1.1, "#ff2020"); fillCirc(ctx, 10, 2, 1.1, "#ff2020"); fillCirc(ctx, 14, 0, 1.3, "#e88");
    ctx.restore();
  },
  saw(ctx, e, t) {
    const x = e.x, y = e.y - 12;
    shadow(ctx, e.x, e.y, 15, 4.5, 0.3);
    ctx.save(); ctx.translate(x, y); ctx.rotate(t * 18);
    ctx.beginPath();
    for (let i = 0; i < 16; i++) { const a = i / 16 * TAU; ctx.lineTo(Math.cos(a) * 17, Math.sin(a) * 17); ctx.lineTo(Math.cos(a + 0.2) * 12, Math.sin(a + 0.2) * 12); }
    ctx.closePath(); ctx.fillStyle = W(e, "#b8bcc4"); ctx.fill(); stroke(ctx, "#2a2c30", 1.5);
    fillCirc(ctx, 0, 0, 9, "#6a6e76"); circ(ctx, 0, 0, 9); stroke(ctx, "#2a2c30", 1.5);
    for (let i = 0; i < 4; i++) { const a = i / 4 * TAU; fillCirc(ctx, Math.cos(a) * 5, Math.sin(a) * 5, 1.3, "#2a2c30"); }
    ctx.restore();
    ctx.fillStyle = rgba("#7a0a0a", 0.6); ell(ctx, x + 4, y + 3, 6, 3); ctx.fill();
    fillCirc(ctx, x, y, 2.6, Math.sin(t * 10) > 0 ? "#ff2020" : "#600");
  },
  flayed(ctx, e, t) {
    const x = e.x, y = e.y - 14, sway = Math.sin(t * 3 + e.id) * 2, small = e.small ? 0.6 : 1;
    shadow(ctx, e.x, e.y, 18 * small, 6 * small, 0.35);
    ctx.save(); ctx.translate(x, y); ctx.scale(small, small);
    const m = W(e, "#9a2a2a");
    for (const side of [-1, 1]) {
      ctx.beginPath(); ctx.moveTo(side * 10, -4); ctx.quadraticCurveTo(side * 20, 6 + sway * side, side * 15, 16); stroke(ctx, "#3a0808", 6); stroke(ctx, m, 4);
      for (let k = 0; k < 3; k++) line(ctx, side * 15, 16, side * (13 + k * 2.5), 21, "#e8dcc4", 1.3);
    }
    ctx.fillStyle = e.flash > 0 ? "#fff" : radial(ctx, 0, 0, 1, 20, [[0, "#c84a4a"], [0.6, "#8a1e22"], [1, "#4a0a0e"]], -5, -6);
    ell(ctx, 0, 2, 15, 17); ctx.fill(); stroke(ctx, "#2a0406", 2);
    ctx.strokeStyle = "rgba(240,220,200,0.55)"; ctx.lineWidth = 1;
    for (let i = -2; i <= 2; i++) { ctx.beginPath(); ctx.moveTo(i * 5, -10); ctx.quadraticCurveTo(i * 6 + 2, 2, i * 4, 16); ctx.stroke(); }
    for (let i = 0; i < 4; i++) fillEll(ctx, 0, -8 + i * 6, 3, 2, "#e8dcc4");
    fillCirc(ctx, sway, -18, 9, W(e, "#a83030")); circ(ctx, sway, -18, 9); stroke(ctx, "#2a0406", 1.8);
    fillCirc(ctx, sway - 3.5, -19, 2.8, "#f4f0e8"); fillCirc(ctx, sway + 3.5, -19, 2.8, "#f4f0e8");
    fillCirc(ctx, sway - 3.5, -19, 1, "#300"); fillCirc(ctx, sway + 3.5, -19, 1, "#300");
    ctx.beginPath(); ctx.moveTo(sway - 4, -13); ctx.lineTo(sway + 4, -13); stroke(ctx, "#200", 1.5);
    for (let i = -3; i <= 3; i += 2) line(ctx, sway + i, -14, sway + i, -11.5, "#e8dcc4", 1);
    ctx.restore();
  },
  shade(ctx, e, t) {
    const x = e.x, y = e.y - 18, a = e.alpha ?? 1;
    ctx.globalAlpha *= a;
    shadow(ctx, e.x, e.y, 14, 4, 0.4);
    for (let i = 0; i < 7; i++) {
      const ox = Math.sin(t * 3 + i * 1.7 + e.id) * 6, oy = Math.cos(t * 2.4 + i * 2.1) * 6 + i * 1.5 - 4;
      fillCirc(ctx, x + ox, y + oy, 11 - i * 0.6, e.flash > 0 ? "rgba(255,255,255,0.8)" : `rgba(${10 + i * 4},0,${12 + i * 3},0.55)`);
    }
    fillCirc(ctx, x - 4, y - 5, 2.6, "#ffe0e0"); fillCirc(ctx, x + 4, y - 5, 2.6, "#ffe0e0");
    fillCirc(ctx, x - 4, y - 5, 5, "rgba(255,60,60,0.25)"); fillCirc(ctx, x + 4, y - 5, 5, "rgba(255,60,60,0.25)");
  },
  bee(ctx, e, t) {
    const x = e.x, y = e.y - 10;
    const wf = Math.sin(t * 60 + e.id) * 0.5 + 0.6;
    fillEll(ctx, x - 3, y - 4, 4, 2.4 * wf, "rgba(255,255,255,0.7)"); fillEll(ctx, x + 3, y - 4, 4, 2.4 * wf, "rgba(255,255,255,0.7)");
    fillEll(ctx, x, y, 4.5, 3.5, "#f2c32a"); line(ctx, x - 1, y - 3, x - 1, y + 3, "#222", 1.4); line(ctx, x + 2, y - 3, x + 2, y + 3, "#222", 1.4);
  },
  cubFamiliar(ctx, e, t) {
    drawBear(ctx, e.x, e.y, { dir: e.dir || "down", moving: true, walk: t * 10, t, scale: 0.55, attack: e.attack || 0, attackDir: e.dir });
  },
};

// ================================================================== BOSSE
export function drawBoss(ctx, b, t) {
  const f = BOSS_ART[b.type];
  ctx.save();
  if (b.spawnT > 0) ctx.globalAlpha = 1 - b.spawnT / 1.2;
  f(ctx, b, t);
  ctx.restore();
}

const BOSS_ART = {
  crabQueen(ctx, b, t) {
    const x = b.x, y = b.y - 18, leg = Math.sin(t * (b.charging ? 26 : 8)) * 5;
    shadow(ctx, x, b.y, 46, 12, 0.4);
    for (const side of [-1, 1]) for (let i = 0; i < 4; i++) {
      const lx = x + side * 28, ly = y - 8 + i * 7;
      ctx.beginPath(); ctx.moveTo(lx, ly); ctx.lineTo(lx + side * 16, ly - 6 + (i % 2 ? leg : -leg)); ctx.lineTo(lx + side * 24, ly + 10);
      stroke(ctx, "#3a0c08", 6); stroke(ctx, W(b, "#b83a22"), 3.5);
    }
    const sc = W(b, b.enraged ? "#a01818" : "#c4442a");
    ctx.fillStyle = b.flash > 0 ? "#fff" : radial(ctx, x, y, 2, 40, [[0, shade(sc, 0.35)], [0.7, sc], [1, shade(sc, -0.45)]], -12, -14);
    ell(ctx, x, y, 38, 26); ctx.fill(); stroke(ctx, "#2a0806", 3);
    for (let i = 0; i < 7; i++) { // Krone
      const a = -Math.PI / 2 + (i - 3) * 0.32, px = x + Math.cos(a) * 30, py = y + Math.sin(a) * 20;
      ctx.beginPath(); ctx.moveTo(px - 5, py + 3); ctx.lineTo(px + Math.cos(a) * 11, py + Math.sin(a) * 11 - 3); ctx.lineTo(px + 5, py + 3); ctx.closePath();
      ctx.fillStyle = W(b, "#e8c060"); ctx.fill(); stroke(ctx, "#5a3a08", 1.4);
    }
    for (let i = 0; i < 9; i++) { const px = x + Math.cos(i * 2.4) * 22, py = y + Math.sin(i * 2.4) * 13; fillCirc(ctx, px, py, 3, "#d8d0b8"); fillCirc(ctx, px, py, 1.4, "#6a6250"); }
    for (const side of [-1, 1]) {
      const open = b.charging ? 0.6 : 0.25 + Math.sin(t * 3) * 0.1;
      const cx = x + side * 38, cy = y + 20;
      ctx.save(); ctx.translate(cx, cy); ctx.rotate(side * 0.3);
      fillEll(ctx, 0, 0, 16, 12, sc); ell(ctx, 0, 0, 16, 12); stroke(ctx, "#2a0806", 2.6);
      ctx.beginPath(); ctx.moveTo(side * 4, 4); ctx.lineTo(side * 18, 14 + open * 10); ctx.lineTo(side * 10, 4); ctx.fillStyle = shade(sc, -0.2); ctx.fill(); stroke(ctx, "#2a0806", 2);
      ctx.restore();
      line(ctx, x + side * 10, y - 22, x + side * 13, y - 34, "#2a0806", 2.6);
      fillCirc(ctx, x + side * 13, y - 36, 5, "#111"); fillCirc(ctx, x + side * 12, y - 37.5, 1.6, b.enraged ? "#f33" : "#fff");
    }
  },
  alphaWolf(ctx, b, t) {
    ENEMY_ART.wolf(ctx, { ...b, big: true }, t);
    if (b.howling > 0) { for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.arc(b.x, b.y - 20, 30 + i * 14 + (t * 60) % 14, 0, TAU); stroke(ctx, `rgba(200,200,255,${0.3 - i * 0.08})`, 2); } }
  },
  pike(ctx, b, t) {
    if (b.submerged) {
      ctx.save(); ctx.translate(b.x, b.y); ctx.rotate(b.angle || 0);
      fillEll(ctx, 0, 0, 52, 15, "rgba(0,0,0,0.45)");
      ctx.restore();
      for (let i = 0; i < 3; i++) { ell(ctx, b.x, b.y, 30 + ((t * 40 + i * 15) % 45), 10 + ((t * 14 + i * 5) % 15)); stroke(ctx, `rgba(150,200,230,${0.25 - i * 0.07})`, 1.5); }
      return;
    }
    const x = b.x, y = b.y - 16;
    shadow(ctx, b.x, b.y, 50, 12, 0.4);
    ctx.save(); ctx.translate(x, y); ctx.rotate(b.angle || 0);
    const wig = Math.sin(t * 10) * 4;
    ctx.beginPath(); ctx.moveTo(-46, 0); ctx.lineTo(-64, -14 + wig); ctx.lineTo(-60, 0); ctx.lineTo(-64, 14 + wig); ctx.closePath();
    ctx.fillStyle = W(b, "#4a5a2a"); ctx.fill(); stroke(ctx, "#121808", 2);
    const body = W(b, "#6a7a3a");
    ctx.fillStyle = b.flash > 0 ? "#fff" : radial(ctx, 0, 0, 2, 54, [[0, "#9aa85a"], [0.6, body], [1, "#2a3410"]], -6, -10);
    ell(ctx, 0, 0, 52, 15); ctx.fill(); stroke(ctx, "#121808", 2.5);
    for (let i = -3; i <= 3; i++) { ctx.beginPath(); ctx.moveTo(i * 12, -14); ctx.quadraticCurveTo(i * 12 + 4, 0, i * 12, 14); stroke(ctx, rgba("#2a3410", 0.6), 2); }
    fillEll(ctx, 0, 6, 36, 5, rgba("#e8e8c0", b.flash > 0 ? 0 : 0.35));
    ctx.beginPath(); ctx.moveTo(-10, -14); ctx.lineTo(-22, -24); ctx.lineTo(-30, -13); ctx.fillStyle = "#3a4818"; ctx.fill();
    // Maul
    const open = b.mouth || 0;
    ctx.beginPath(); ctx.moveTo(40, -9); ctx.lineTo(66, -4 - open * 8); ctx.lineTo(66, 4 + open * 8); ctx.lineTo(40, 9); ctx.closePath();
    ctx.fillStyle = W(b, "#5a6a2a"); ctx.fill(); stroke(ctx, "#121808", 2);
    if (open > 0.1) { fillEll(ctx, 56, 0, 9, 4 * open + 1, "#3a0808"); for (let i = 0; i < 5; i++) { line(ctx, 46 + i * 4, -3 - open * 5, 47 + i * 4, -open * 2, "#fff", 1.4); line(ctx, 46 + i * 4, 3 + open * 5, 47 + i * 4, open * 2, "#fff", 1.4); } }
    fillCirc(ctx, 40, -6, 4, "#e8d060"); fillCirc(ctx, 40.6, -6, 2, "#111");
    ctx.restore();
  },
  trapper(ctx, b, t) {
    const x = b.x, y = b.y - 22, aim = b.aim || 0, step = Math.sin(t * 8) * (b.moving ? 3 : 0);
    shadow(ctx, b.x, b.y, 28, 9, 0.45);
    // Laterne-Licht
    ctx.fillStyle = radial(ctx, x - 20, y + 4, 2, 60, [[0, "rgba(255,200,100,0.25)"], [1, "rgba(255,200,100,0)"]]); ctx.fillRect(x - 80, y - 60, 120, 120);
    fillEll(ctx, x - 9, b.y - 6 + step, 7, 5, "#2a2018"); fillEll(ctx, x + 9, b.y - 6 - step, 7, 5, "#2a2018");
    const coat = W(b, "#4a3a28");
    ctx.fillStyle = b.flash > 0 ? "#fff" : radial(ctx, x, y + 6, 2, 30, [[0, "#6a5438"], [1, "#2a2014"]], -6, -8);
    ell(ctx, x, y + 6, 24, 20); ctx.fill(); stroke(ctx, "#140e08", 2.5);
    // Felle am Gürtel
    for (let i = 0; i < 4; i++) { const px = x - 15 + i * 10; fillEll(ctx, px, y + 22, 4, 7, ["#8b5631", "#9a8a7a", "#6a4a2a", "#c8a070"][i]); line(ctx, px, y + 15, px, y + 17, "#1a1008", 1.4); }
    // Gewehr
    ctx.save(); ctx.translate(x + 8, y + 4); ctx.rotate(aim);
    ctx.fillStyle = "#3a2a1a"; ctx.fillRect(0, -3, 18, 6); ctx.fillStyle = "#2a2a2e"; ctx.fillRect(14, -2.5, 30, 5);
    line(ctx, 14, -1, 44, -1, "rgba(255,255,255,0.2)", 1);
    if (b.muzzle > 0) { fillCirc(ctx, 48, 0, 8 * b.muzzle, "#ffd060"); fillCirc(ctx, 48, 0, 4 * b.muzzle, "#fff"); }
    fillEll(ctx, 10, 0, 5, 4.5, "#c8a080");
    ctx.restore();
    // Laterne
    line(ctx, x - 18, y + 2, x - 20, y + 10, "#222", 1.5);
    fillEll(ctx, x - 20, y + 14, 4, 5.5, "#ffcc66"); ctx.strokeStyle = "#222"; ctx.strokeRect(x - 24, y + 9, 8, 11);
    // Hut
    fillEll(ctx, x, y - 6, 22, 16, W(b, "#3a2c1c")); ell(ctx, x, y - 6, 22, 16); stroke(ctx, "#140e08", 2.2);
    fillEll(ctx, x, y - 9, 12, 9, W(b, "#4a3a26")); ell(ctx, x, y - 9, 12, 9); stroke(ctx, "#140e08", 1.8);
    line(ctx, x - 11, y - 5, x + 11, y - 5, "#7a1a10", 2.5);
    // Augen im Schatten
    fillCirc(ctx, x - 5, y + 5, 1.6, b.enraged ? "#ff3020" : "#e8e0c0"); fillCirc(ctx, x + 5, y + 5, 1.6, b.enraged ? "#ff3020" : "#e8e0c0");
  },
  hunger(ctx, b, t) {
    const x = b.x, y = b.y - 40, pulse = 1 + Math.sin(t * 2.2) * 0.04, R = 62 * pulse;
    shadow(ctx, b.x, b.y + 10, 80, 18, 0.5);
    // Tentakel
    for (let i = 0; i < 8; i++) {
      const a = i / 8 * TAU + t * 0.3, len = 70 + Math.sin(t * 2 + i) * 18;
      ctx.beginPath(); ctx.moveTo(x + Math.cos(a) * R * 0.8, y + Math.sin(a) * R * 0.7);
      ctx.quadraticCurveTo(x + Math.cos(a + 0.5) * (R + len * 0.6), y + Math.sin(a + 0.5) * (R + len * 0.5), x + Math.cos(a + Math.sin(t + i) * 0.4) * (R + len), y + Math.sin(a + Math.sin(t + i) * 0.4) * (R + len) * 0.8);
      stroke(ctx, "#2a0408", 10); stroke(ctx, W(b, "#7a1a24"), 6);
    }
    ctx.fillStyle = b.flash > 0 ? "#fff" : radial(ctx, x, y, 4, R, [[0, "#b03040"], [0.6, "#6a1220"], [1, "#2a0408"]], -18, -20);
    blob(ctx, x, y, R, new RNG(7), 14, 0.12); ctx.fill(); stroke(ctx, "#140204", 3);
    // Adern
    for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + Math.cos(i) * 30, y + Math.sin(i * 1.3) * 20, x + Math.cos(i * 1.1) * R * 0.9, y + Math.sin(i * 1.1) * R * 0.75); stroke(ctx, "rgba(40,0,10,0.5)", 2); }
    // Augen
    const eyes = b.phase2 ? 7 : 4;
    for (let i = 0; i < eyes; i++) {
      const a = i / eyes * TAU + 0.4, ex = x + Math.cos(a) * R * 0.55, ey = y - 10 + Math.sin(a) * R * 0.4;
      const open = 0.5 + 0.5 * Math.sin(t * 1.5 + i * 2);
      fillEll(ctx, ex, ey, 8, 6 * open + 0.5, "#f0e8d8");
      if (open > 0.2) { fillCirc(ctx, ex + Math.cos(b.look || 0) * 2.5, ey + Math.sin(b.look || 0) * 2, 3.2 * open, "#a00"); fillCirc(ctx, ex + Math.cos(b.look || 0) * 2.5, ey + Math.sin(b.look || 0) * 2, 1.4 * open, "#000"); }
      ell(ctx, ex, ey, 8, 6 * open + 0.5); stroke(ctx, "#2a0408", 1.5);
    }
    // Maul
    const m = 0.4 + (b.mouth || 0) * 0.6;
    fillEll(ctx, x, y + 22, 26, 12 * m, "#0a0002");
    for (let i = 0; i < 10; i++) {
      const px = x - 22 + i * 4.9;
      ctx.beginPath(); ctx.moveTo(px - 2.4, y + 22 - 11 * m); ctx.lineTo(px, y + 22 - 4 * m); ctx.lineTo(px + 2.4, y + 22 - 11 * m); ctx.fillStyle = "#efe4c8"; ctx.fill();
      ctx.beginPath(); ctx.moveTo(px - 2.4, y + 22 + 11 * m); ctx.lineTo(px, y + 22 + 4 * m); ctx.lineTo(px + 2.4, y + 22 + 11 * m); ctx.fill();
    }
  },
};

// ================================================================== NPCs
let echoCv = null;
export function drawNPC(ctx, kind, x, y, t, state) {
  if (kind === "otter") {
    shadow(ctx, x, y, 14, 4.5, 0.3);
    ctx.beginPath(); ctx.moveTo(x + 8, y - 4); ctx.quadraticCurveTo(x + 24, y - 2, x + 22, y + 4); stroke(ctx, "#4a3020", 5);
    fillEll(ctx, x, y - 14, 10, 14, "#6a4a30"); ell(ctx, x, y - 14, 10, 14); stroke(ctx, OUT, 2);
    fillEll(ctx, x, y - 10, 6, 8, "#c8a880");
    fillCirc(ctx, x, y - 30, 9, "#6a4a30"); circ(ctx, x, y - 30, 9); stroke(ctx, OUT, 2);
    fillEll(ctx, x, y - 27, 6, 4.5, "#d8c0a0"); fillEll(ctx, x, y - 29, 2.2, 1.6, "#111");
    fillCirc(ctx, x - 4, y - 33, 1.5, "#111"); fillCirc(ctx, x + 4, y - 33, 1.5, "#111");
    for (const s of [-1, 1]) { line(ctx, x + s * 3, y - 27, x + s * 11, y - 28, "rgba(255,255,255,0.6)", 0.8); }
    if (state !== "takeFish") drawFish(ctx, x, y - 14, 0.55, "#8fb6d4");
  } else if (kind === "wolfPup") {
    const free = state === "freeWolf", gone = state === "devour";
    if (!gone) ENEMY_ART.wolf(ctx, { x, y, angle: free ? -Math.PI / 2 : 0.2, id: 1, flash: 0 }, free ? t : 0);
    else { for (let i = 0; i < 6; i++) paintBone(ctx, x + Math.cos(i) * 12, y - 6 + Math.sin(i * 2) * 6, i, 1); bloodDecal(ctx, x, y, 1.4, 3); }
    for (const s of [-1, 1]) {
      const px = x + s * 34, py = y + 8;
      shadow(ctx, px, py, 8, 3, 0.3);
      fillEll(ctx, px, py - 6, 7, 6, "#8a8a90"); circ(ctx, px + s * 2, py - 13, 5); ctx.fillStyle = "#9a9aa0"; ctx.fill(); stroke(ctx, "#111", 1.2);
      fillCirc(ctx, px + s * 2 - 2, py - 14, 1, "#111"); fillCirc(ctx, px + s * 2 + 2, py - 14, 1, "#111");
    }
    if (!state) { // Schlinge
      ctx.beginPath(); ctx.moveTo(x - 30, y - 30); ctx.lineTo(x + 6, y - 10); ctx.lineTo(x + 30, y - 32); stroke(ctx, "#b8b8b0", 1.4);
      ell(ctx, x + 6, y - 10, 6, 4); stroke(ctx, "#b8b8b0", 1.4);
    }
  } else if (kind === "echo") {
    if (state === "darkGift") return;
    const a = state === "memory" ? 0.25 : 0.55 + Math.sin(t * 2) * 0.15;
    if (!echoCv) { echoCv = document.createElement("canvas"); echoCv.width = 120; echoCv.height = 120; }
    const ec = echoCv.getContext("2d");
    ec.setTransform(1, 0, 0, 1, 0, 0); ec.globalCompositeOperation = "source-over"; ec.clearRect(0, 0, 120, 120);
    drawBear(ec, 60, 100, { dir: "down", t, scale: 1.25 });
    ec.globalCompositeOperation = "source-atop"; ec.fillStyle = "rgba(150,200,255,0.8)"; ec.fillRect(0, 0, 120, 120);
    ctx.save(); ctx.globalAlpha = a;
    ctx.fillStyle = radial(ctx, x, y - 30, 4, 70, [[0, "rgba(150,200,255,0.6)"], [1, "rgba(150,200,255,0)"]]); ctx.fillRect(x - 80, y - 100, 160, 160);
    ctx.drawImage(echoCv, x - 60, y - 100);
    ctx.restore();
  } else if (kind === "cages") {
    for (let i = 0; i < 3; i++) for (let j = 0; j < 2 - (i === 1 ? 0 : 1) + 1; j++) {
      const cx = x - 48 + i * 34, cy = y - 10 - j * 30;
      if (state === "freeCages") { ctx.save(); ctx.translate(cx, cy); ctx.rotate(0.3 * (i - 1)); }
      else { ctx.save(); ctx.translate(cx, cy); }
      ctx.fillStyle = "#1a1614"; ctx.fillRect(-15, -14, 30, 28);
      if (state !== "freeCages") { const ec = ["#ffc040", "#80ff60", "#ff8040"][(i + j) % 3]; fillCirc(ctx, -4, -2, 1.8, ec); fillCirc(ctx, 4, -2, 1.8, ec); }
      ctx.strokeStyle = "#8a8680"; ctx.lineWidth = 2; ctx.strokeRect(-15, -14, 30, 28);
      if (state !== "freeCages") for (let k = -10; k <= 10; k += 5) line(ctx, k, -14, k, 14, "#8a8680", 1.5);
      ctx.restore();
    }
  }
}

// ================================================================== PROJEKTILE
export function drawClawShot(ctx, s, t) {
  const r = s.r, a = Math.atan2(s.vy, s.vx);
  const col = s.burn ? "255,140,40" : s.poison ? "120,230,80" : s.slow ? "140,220,255" : s.chain ? "230,230,120" : s.spectral ? "200,210,255" : "255,240,220";
  ctx.save(); ctx.translate(s.x, s.y - 14); ctx.rotate(a);
  ctx.globalAlpha = s.spectral ? 0.6 : 1;
  ctx.fillStyle = radial(ctx, 0, 0, 0, r * 2.2, [[0, `rgba(${col},0.45)`], [1, `rgba(${col},0)`]]); ctx.fillRect(-r * 2.2, -r * 2.2, r * 4.4, r * 4.4);
  for (let i = -1; i <= 1; i++) {
    ctx.beginPath(); ctx.arc(-r * 0.6, i * r * 0.45, r, -1.0, 1.0);
    ctx.strokeStyle = `rgba(${col},0.95)`; ctx.lineWidth = Math.max(1.5, r * 0.28); ctx.lineCap = "round"; ctx.stroke();
    ctx.strokeStyle = "rgba(255,255,255,0.95)"; ctx.lineWidth = Math.max(0.8, r * 0.12); ctx.stroke();
  }
  ctx.restore();
  shadow(ctx, s.x, s.y, r * 0.8, r * 0.3, 0.2);
}

export function drawEnemyShot(ctx, s, t) {
  const k = s.kind || "blood";
  shadow(ctx, s.x, s.y, s.r * 0.8, s.r * 0.3, 0.25);
  const y = s.y - (s.h ?? 12);
  if (k === "bubble") {
    fillCirc(ctx, s.x, y, s.r, "rgba(170,220,255,0.35)"); circ(ctx, s.x, y, s.r); stroke(ctx, "rgba(220,240,255,0.9)", 1.5);
    fillCirc(ctx, s.x - s.r * 0.35, y - s.r * 0.35, s.r * 0.25, "#fff");
  } else if (k === "feather") {
    ctx.save(); ctx.translate(s.x, y); ctx.rotate(Math.atan2(s.vy, s.vx));
    fillEll(ctx, 0, 0, s.r * 1.6, s.r * 0.6, "#c8b090"); line(ctx, -s.r * 1.8, 0, s.r * 1.6, 0, "#5a4028", 1.2); ctx.restore();
  } else if (k === "spike") {
    ctx.save(); ctx.translate(s.x, y); ctx.rotate(Math.atan2(s.vy, s.vx));
    ctx.beginPath(); ctx.moveTo(s.r * 1.6, 0); ctx.lineTo(-s.r, -s.r * 0.6); ctx.lineTo(-s.r, s.r * 0.6); ctx.closePath(); ctx.fillStyle = "#ece4cc"; ctx.fill(); stroke(ctx, "#5a4a3a", 1.2); ctx.restore();
  } else if (k === "net") {
    drawNet(ctx, s.x, y, s.r, s.life * 4);
  } else if (k === "pellet") {
    fillCirc(ctx, s.x, y, s.r + 2, "rgba(255,200,80,0.3)"); fillCirc(ctx, s.x, y, s.r, "#3a3a3a"); fillCirc(ctx, s.x - 1, y - 1, s.r * 0.4, "#aaa");
  } else if (k === "shadow") {
    fillCirc(ctx, s.x, y, s.r + 4, "rgba(120,0,40,0.3)"); fillCirc(ctx, s.x, y, s.r, "#1a0008"); circ(ctx, s.x, y, s.r); stroke(ctx, "#ff3060", 1.5);
  } else {
    ctx.fillStyle = radial(ctx, s.x, y, 0.5, s.r, [[0, "#ff6060"], [0.6, "#a00e14"], [1, "#4a0408"]], -s.r * 0.3, -s.r * 0.35);
    circ(ctx, s.x, y, s.r); ctx.fill(); stroke(ctx, "#2a0002", 1.4);
    fillCirc(ctx, s.x - s.r * 0.35, y - s.r * 0.4, s.r * 0.25, "rgba(255,255,255,0.7)");
  }
}

// ================================================================== PICKUPS & ITEMS
export function drawShell(ctx, x, y, s = 1) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  ctx.beginPath(); ctx.moveTo(0, 5);
  for (let i = 0; i <= 6; i++) { const a = Math.PI + (i / 6) * Math.PI; ctx.lineTo(Math.cos(a) * 7, Math.sin(a) * 6 - 1); }
  ctx.closePath();
  ctx.fillStyle = radial(ctx, 0, -2, 0.5, 8, [[0, "#fff4e8"], [1, "#e8a090"]]); ctx.fill(); stroke(ctx, "#7a4038", 1.2);
  for (let i = 1; i < 6; i++) { const a = Math.PI + (i / 6) * Math.PI; line(ctx, 0, 4, Math.cos(a) * 6, Math.sin(a) * 5 - 1, "rgba(122,64,56,0.6)", 0.8); }
  ctx.fillStyle = "#e8a090"; ctx.fillRect(-2.5, 3, 5, 3); ctx.strokeRect(-2.5, 3, 5, 3);
  ctx.restore();
}
export function drawFish(ctx, x, y, s = 1, c = "#8fb6d4", flip = false) {
  ctx.save(); ctx.translate(x, y); ctx.scale(flip ? -s : s, s);
  ctx.beginPath(); ctx.moveTo(-9, 0); ctx.lineTo(-16, -6); ctx.lineTo(-15, 0); ctx.lineTo(-16, 6); ctx.closePath(); ctx.fillStyle = "#e8826a"; ctx.fill(); stroke(ctx, OUT, 1.4);
  ctx.fillStyle = radial(ctx, 0, 0, 0.5, 13, [[0, "#e8f4fa"], [0.5, c], [1, shade(c, -0.35)]], -2, -3);
  ell(ctx, 0, 0, 12, 5.8); ctx.fill(); stroke(ctx, OUT, 1.6);
  fillEll(ctx, 1, 2.5, 8, 2, "rgba(255,255,255,0.45)");
  ctx.beginPath(); ctx.moveTo(-3, -5); ctx.lineTo(1, -9); ctx.lineTo(4, -5); ctx.fillStyle = "#e8826a"; ctx.fill();
  fillCirc(ctx, 7, -1.2, 1.5, "#111"); line(ctx, 4.5, -4, 4.5, 3.5, rgba(OUT, 0.4), 0.8);
  ctx.restore();
}
export function drawPickup(ctx, p, t) {
  const bob = Math.sin(t * 4 + p.id) * 1.5, y = p.y - 8 - (p.z || 0) + bob;
  shadow(ctx, p.x, p.y, 8, 3, 0.25);
  if (p.kind === "shell") drawShell(ctx, p.x, y, 1.15);
  else if (p.kind === "pearl") { fillCirc(ctx, p.x, y, 6, "#f4f0ec"); ctx.fillStyle = radial(ctx, p.x, y, 0.5, 6, [[0, "#fff"], [1, "#c8bcc8"]], -2, -2); circ(ctx, p.x, y, 6); ctx.fill(); stroke(ctx, "#6a6070", 1.2); }
  else if (p.kind === "fish") drawFish(ctx, p.x, y, 0.95);
  else if (p.kind === "halfFish") { ctx.save(); ctx.beginPath(); ctx.rect(p.x - 20, y - 10, 20, 20); ctx.clip(); drawFish(ctx, p.x + 2, y, 0.95); ctx.restore(); line(ctx, p.x, y - 5, p.x, y + 5, "#c04040", 2); }
  else if (p.kind === "key") drawKey(ctx, p.x, y, 1);
  else if (p.kind === "goldFish") drawFish(ctx, p.x, y, 1, "#f2c44a");
}
export function drawKey(ctx, x, y, s) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.rotate(-0.6);
  ctx.fillStyle = "#e8dcc0"; ctx.strokeStyle = "#5a4a34"; ctx.lineWidth = 1.2;
  circ(ctx, -7, 0, 4.5); ctx.fill(); ctx.stroke(); fillCirc(ctx, -7, 0, 1.6, "#5a4a34");
  ctx.fillRect(-3, -1.6, 13, 3.2); ctx.strokeRect(-3, -1.6, 13, 3.2);
  ctx.fillRect(6, 1.4, 2.5, 4); ctx.fillRect(9.5, 1.4, 2.5, 3);
  ctx.restore();
}
export function drawHeart(ctx, x, y, s, fill) { // fill: 0, 0.5, 1
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  const path = () => { ctx.beginPath(); ctx.moveTo(0, 6); ctx.bezierCurveTo(-10, -1, -7, -9, 0, -4); ctx.bezierCurveTo(7, -9, 10, -1, 0, 6); ctx.closePath(); };
  path(); ctx.fillStyle = "#2a0a0e"; ctx.fill();
  if (fill > 0) {
    ctx.save(); if (fill < 1) { ctx.beginPath(); ctx.rect(-10, -10, 10, 20); ctx.clip(); }
    path(); ctx.fillStyle = radial(ctx, 0, 0, 0.5, 9, [[0, "#ff6a6a"], [1, "#b0101c"]], -3, -3); ctx.fill(); ctx.restore();
  }
  path(); stroke(ctx, "#140204", 1.6);
  ctx.restore();
}

export function drawPedestal(ctx, x, y, theme, kind = "stone") {
  shadow(ctx, x, y + 2, 20, 7, 0.4);
  const c = kind === "dark" ? "#3a0e14" : kind === "gold" ? "#8a7a5a" : "#6a6660";
  ctx.fillStyle = c; ctx.fillRect(x - 15, y - 16, 30, 18);
  fillEll(ctx, x, y + 2, 15, 5, shade(c, -0.3)); fillEll(ctx, x, y - 16, 16, 6, shade(c, 0.25));
  ell(ctx, x, y - 16, 16, 6); stroke(ctx, "#1a1612", 1.5);
  line(ctx, x - 15, y - 16, x - 15, y + 2, "#1a1612", 1.5); line(ctx, x + 15, y - 16, x + 15, y + 2, "#1a1612", 1.5);
  if (kind === "dark") for (let i = 0; i < 3; i++) fillCirc(ctx, x - 8 + i * 8, y - 6, 1.6, "#ff2040");
}

export function drawTrapdoor(ctx, x, y, t, theme) {
  fillEll(ctx, x, y, 34, 22, "#000");
  ctx.fillStyle = radial(ctx, x, y, 2, 34, [[0, "rgba(0,0,0,1)"], [0.7, "rgba(20,10,10,1)"], [1, theme.wall.dark]]);
  ell(ctx, x, y, 34, 22); ctx.fill(); stroke(ctx, "#3a2a18", 4);
  for (let i = 0; i < 3; i++) { ell(ctx, x, y, 30 - ((t * 12 + i * 10) % 30), 19 - ((t * 7.6 + i * 6.3) % 19)); stroke(ctx, `rgba(160,40,40,${0.25})`, 1); }
}

export function bloodDecal(ctx, x, y, s, seed, color = "#5a0a0e") {
  const rng = new RNG(seed);
  ctx.fillStyle = rgba(color, 0.8);
  blob(ctx, x, y, 7 * s, rng, 10, 0.7); ctx.fill();
  for (let i = 0; i < 5 + s * 3; i++) fillCirc(ctx, x + rng.range(-18, 18) * s, y + rng.range(-10, 10) * s, rng.range(1, 3) * s, rgba(color, 0.75));
}

// ------------------------------------------------------------------ Item-Symbole
export function drawItemIcon(ctx, id, x, y, s = 1, t = 0) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  const f = ICONS[id] || ICONS._default;
  f(ctx, t);
  ctx.restore();
}
const ICONS = {
  _default(ctx) { fillCirc(ctx, 0, 0, 9, "#888"); },
  hook(ctx) { ctx.beginPath(); ctx.moveTo(0, -12); ctx.lineTo(0, 4); ctx.arc(-5, 4, 5, 0, Math.PI, false); ctx.lineTo(-11, 0); stroke(ctx, "#1a1410", 5); stroke(ctx, "#b06a3a", 3); fillCirc(ctx, 0, -12, 3, "#8a5a3a"); },
  fisheye(ctx) { fillEll(ctx, 0, 0, 12, 9, "#e8f0f0"); ell(ctx, 0, 0, 12, 9); stroke(ctx, "#1a2a3a", 2); fillCirc(ctx, 0, 0, 6, "#e0a020"); fillCirc(ctx, 0, 0, 3.2, "#111"); fillCirc(ctx, -2, -2, 1.4, "#fff"); },
  trident(ctx) { line(ctx, 0, 13, 0, -6, "#5a4a3a", 3); ctx.beginPath(); ctx.moveTo(-9, -12); ctx.lineTo(-9, -4); ctx.quadraticCurveTo(0, 2, 9, -4); ctx.lineTo(9, -12); ctx.moveTo(0, -14); ctx.lineTo(0, -4); stroke(ctx, "#1a1a1a", 4); stroke(ctx, "#d8d8e0", 2.2); },
  twinclaw(ctx) { for (const s of [-1, 1]) { for (let i = -1; i <= 1; i++) { ctx.beginPath(); ctx.arc(s * 5 - 6, i * 4, 9, -0.7, 0.7); stroke(ctx, "#1a1410", 3.4); stroke(ctx, "#f3e8cc", 2); } } },
  crabclaw(ctx) { fillEll(ctx, -2, 3, 10, 8, "#cf4a2c", -0.4); ell(ctx, -2, 3, 10, 8, -0.4); stroke(ctx, "#3a0c08", 2); ctx.beginPath(); ctx.moveTo(2, -2); ctx.lineTo(10, -13); ctx.lineTo(6, -1); ctx.fillStyle = "#cf4a2c"; ctx.fill(); stroke(ctx, "#3a0c08", 1.6); },
  fin(ctx) { ctx.beginPath(); ctx.moveTo(-10, 8); ctx.quadraticCurveTo(-6, -12, 10, -10); ctx.quadraticCurveTo(2, -2, 8, 8); ctx.closePath(); ctx.fillStyle = "#4aa0d0"; ctx.fill(); stroke(ctx, "#123a5a", 2); for (let i = 0; i < 4; i++) line(ctx, -6 + i * 4, 6, -2 + i * 4, -6, "rgba(255,255,255,0.4)", 1); },
  beavertooth(ctx) { ctx.fillStyle = "#f0d070"; ctx.fillRect(-9, -10, 8, 20); ctx.fillRect(1, -10, 8, 20); ctx.strokeStyle = "#6a4a10"; ctx.lineWidth = 2; ctx.strokeRect(-9, -10, 8, 20); ctx.strokeRect(1, -10, 8, 20); },
  pebble(ctx) { fillEll(ctx, 0, 2, 11, 8, "#9a9a8c"); ell(ctx, 0, 2, 11, 8); stroke(ctx, "#2a2a24", 2); fillEll(ctx, -4, -1, 4, 2, "rgba(255,255,255,0.5)"); ctx.beginPath(); ctx.arc(0, -6, 8, Math.PI * 1.1, Math.PI * 1.9); stroke(ctx, "#fff", 1.4); },
  jelly(ctx, t) { fillEll(ctx, 0, -3, 11, 8, "rgba(140,230,120,0.8)"); ell(ctx, 0, -3, 11, 8); stroke(ctx, "#1a4a1a", 2); for (let i = -2; i <= 2; i++) { ctx.beginPath(); ctx.moveTo(i * 4, 4); ctx.quadraticCurveTo(i * 4 + 3, 9, i * 4, 14); stroke(ctx, "#6ad04a", 1.8); } },
  firefly(ctx, t) { ctx.fillStyle = "rgba(200,230,255,0.4)"; ctx.fillRect(-8, -10, 16, 22); ctx.strokeStyle = "#8aa"; ctx.lineWidth = 1.6; ctx.strokeRect(-8, -10, 16, 22); ctx.fillStyle = "#5a4a3a"; ctx.fillRect(-9, -13, 18, 4); for (let i = 0; i < 3; i++) fillCirc(ctx, Math.sin(t * 3 + i * 2) * 4, Math.cos(t * 2 + i) * 5, 2.2, "#f8f080"); },
  belly(ctx) { fillEll(ctx, 0, 1, 12, 11, "#a86a3c"); ell(ctx, 0, 1, 12, 11); stroke(ctx, "#2a160c", 2); fillEll(ctx, 0, 3, 7, 6, "#e2bf8a"); fillCirc(ctx, 0, 4, 1.2, "#6a4020"); },
  eel(ctx, t) { ctx.beginPath(); for (let i = 0; i <= 20; i++) { const x = -12 + i * 1.2, y = Math.sin(i * 0.6 + t * 4) * 5; i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); } stroke(ctx, "#1a2a10", 6); stroke(ctx, "#6a8a3a", 4); fillCirc(ctx, 12, Math.sin(12.6 + t * 4) * 5, 1.4, "#ff0"); line(ctx, -2, -12, 2, -4, "#ffe060", 2); line(ctx, 2, -4, -1, -2, "#ffe060", 2); },
  furcoat(ctx) { fillEll(ctx, 0, 0, 12, 11, "#8b5631"); ell(ctx, 0, 0, 12, 11); stroke(ctx, "#2a160c", 2); for (let i = 0; i < 8; i++) line(ctx, -8 + i * 2.2, -6, -9 + i * 2.2, 6, "rgba(40,20,10,0.5)", 1.2); fillCirc(ctx, 0, -11, 4, "#e2bf8a"); },
  moonstone(ctx) { fillCirc(ctx, 0, 0, 11, "#cfd8ff"); circ(ctx, 0, 0, 11); stroke(ctx, "#3a4070", 2); fillCirc(ctx, 4, -3, 8, "rgba(60,70,130,0.5)"); fillCirc(ctx, -4, -4, 2, "#fff"); },
  icefish(ctx) { drawFish(ctx, 0, 0, 0.85, "#bfefff"); for (let i = 0; i < 3; i++) line(ctx, -4 + i * 5, -9, -4 + i * 5, -14, "#e8ffff", 1.5); },
  flint(ctx, t) { ctx.beginPath(); ctx.moveTo(-10, 8); ctx.lineTo(-6, -6); ctx.lineTo(4, -10); ctx.lineTo(10, 2); ctx.lineTo(2, 10); ctx.closePath(); ctx.fillStyle = "#4a4a50"; ctx.fill(); stroke(ctx, "#111", 2); fillCirc(ctx, 6, -10, 3 + Math.sin(t * 10), "#ffa030"); fillCirc(ctx, 6, -10, 1.6, "#fff4a0"); },
  eagle(ctx) { ctx.beginPath(); ctx.moveTo(-10, 12); ctx.quadraticCurveTo(-6, -8, 8, -13); ctx.quadraticCurveTo(4, 2, -10, 12); ctx.fillStyle = "#e8dcc0"; ctx.fill(); stroke(ctx, "#4a3a2a", 1.6); line(ctx, -10, 12, 6, -10, "#4a3a2a", 1.2); },
  splitclaw(ctx) { for (const a of [-0.5, 0, 0.5]) { ctx.save(); ctx.rotate(a); ctx.beginPath(); ctx.arc(0, -2, 10, -2.1, -1.0); stroke(ctx, "#1a1410", 3.4); stroke(ctx, "#f3e8cc", 2); ctx.restore(); } fillCirc(ctx, 0, 6, 3, "#f3e8cc"); },
  shell(ctx) { drawShell(ctx, 0, 0, 1.8); ctx.beginPath(); ctx.arc(0, 0, 13, 0.3, 2.2); stroke(ctx, "#fff", 1.5); },
  cub(ctx, t) { drawBear(ctx, 0, 12, { dir: "down", t, scale: 0.5 }); },
  soulsalmon(ctx) { ctx.globalAlpha = 0.75; drawFish(ctx, 0, 0, 1, "#b8c8ff"); ctx.globalAlpha = 1; for (let i = 0; i < 3; i++) fillCirc(ctx, -14 - i * 4, 4 - i * 2, 2 - i * 0.5, "rgba(200,210,255,0.6)"); },
  bonechain(ctx) { for (let i = 0; i < 3; i++) paintBone(ctx, -8 + i * 8, Math.sin(i) * 4, i * 0.8, 0.7); },
  goldscale(ctx) { ctx.beginPath(); ctx.moveTo(0, -12); ctx.quadraticCurveTo(12, -4, 0, 12); ctx.quadraticCurveTo(-12, -4, 0, -12); ctx.fillStyle = "#f2c44a"; ctx.fill(); stroke(ctx, "#7a5a10", 2); line(ctx, 0, -8, 0, 8, "rgba(255,255,255,0.6)", 1.4); },
  magnet(ctx) { ctx.beginPath(); ctx.arc(0, 0, 9, Math.PI, 0); ctx.lineTo(9, 10); ctx.moveTo(-9, 0); ctx.lineTo(-9, 10); stroke(ctx, "#1a1a1a", 7); stroke(ctx, "#c83030", 5); ctx.fillStyle = "#ddd"; ctx.fillRect(-11.5, 6, 5, 5); ctx.fillRect(6.5, 6, 5, 5); },
  thorns(ctx) { fillEll(ctx, 0, 0, 11, 10, "#6a4a2a"); ell(ctx, 0, 0, 11, 10); stroke(ctx, "#1a0e06", 2); for (let i = 0; i < 10; i++) { const a = i / 10 * TAU; line(ctx, Math.cos(a) * 10, Math.sin(a) * 9, Math.cos(a) * 15, Math.sin(a) * 14, "#e8dcc0", 2); } },
  giant(ctx) { drawBear(ctx, 0, 13, { dir: "down", scale: 0.62 }); ctx.beginPath(); ctx.moveTo(-14, -10); ctx.lineTo(-14, -16); ctx.lineTo(-8, -16); ctx.moveTo(14, -10); ctx.lineTo(14, -16); ctx.lineTo(8, -16); stroke(ctx, "#fff", 2); },
  tiny(ctx) { drawBear(ctx, 0, 6, { dir: "down", scale: 0.3 }); ctx.beginPath(); ctx.moveTo(-12, -12); ctx.lineTo(-7, -7); ctx.moveTo(12, -12); ctx.lineTo(7, -7); stroke(ctx, "#fff", 2); },
  howl(ctx) { ctx.beginPath(); ctx.arc(-4, 2, 8, -Math.PI / 2, Math.PI / 2); ctx.fillStyle = "#7a7a80"; ctx.fill(); for (let i = 1; i <= 3; i++) { ctx.beginPath(); ctx.arc(-2, 0, 4 + i * 4, -0.8, 0.8); stroke(ctx, "#c8d0ff", 1.6); } fillCirc(ctx, -8, -10, 5, "#f4f0d0"); },
  bloodlust(ctx) { for (let i = -1; i <= 1; i++) { ctx.beginPath(); ctx.moveTo(-8 + i * 5, -12); ctx.quadraticCurveTo(i * 5, 0, 6 + i * 5, 12); stroke(ctx, "#2a0002", 4); stroke(ctx, "#d01828", 2.4); } fillCirc(ctx, 8, 12, 2, "#d01828"); },
  lantern(ctx, t) { fillCirc(ctx, 0, 2, 13, `rgba(255,210,120,${0.25 + 0.1 * Math.sin(t * 5)})`); ctx.fillStyle = "#ffd880"; ctx.fillRect(-6, -6, 12, 14); ctx.strokeStyle = "#2a2a2a"; ctx.lineWidth = 2; ctx.strokeRect(-6, -6, 12, 14); ctx.beginPath(); ctx.arc(0, -8, 5, Math.PI, 0); ctx.stroke(); },
  salmonroe(ctx) { for (let i = 0; i < 7; i++) { const a = i / 7 * TAU; fillCirc(ctx, Math.cos(a) * 6, Math.sin(a) * 6, 4, "#ff7a50"); fillCirc(ctx, Math.cos(a) * 6 - 1, Math.sin(a) * 6 - 1, 1.2, "#ffe0c0"); } fillCirc(ctx, 0, 0, 4, "#ff7a50"); },
  blackhoney(ctx) { ctx.fillStyle = "#2a1a10"; ctx.beginPath(); ctx.moveTo(-9, -6); ctx.lineTo(-10, 10); ctx.quadraticCurveTo(0, 15, 10, 10); ctx.lineTo(9, -6); ctx.closePath(); ctx.fill(); stroke(ctx, "#000", 2); ctx.fillStyle = "#6a2020"; ctx.fillRect(-10, -11, 20, 6); fillCirc(ctx, -3, 3, 2, "rgba(255,60,60,0.6)"); },
  rage(ctx) { fillCirc(ctx, 0, 0, 11, "#7a0a10"); ctx.beginPath(); ctx.moveTo(-6, -4); ctx.lineTo(-1, -1); ctx.moveTo(6, -4); ctx.lineTo(1, -1); stroke(ctx, "#000", 2.4); fillCirc(ctx, -4, 1, 2, "#ff3030"); fillCirc(ctx, 4, 1, 2, "#ff3030"); line(ctx, -5, 6, 5, 6, "#000", 2); },
  hungerfang(ctx) { ctx.beginPath(); ctx.moveTo(-5, -12); ctx.quadraticCurveTo(-8, 4, 0, 13); ctx.quadraticCurveTo(6, 2, 5, -12); ctx.closePath(); ctx.fillStyle = "#ece0c8"; ctx.fill(); stroke(ctx, "#3a2a1a", 2); fillEll(ctx, 1, 8, 3, 5, "rgba(160,0,10,0.8)"); },
  skinmask(ctx) { fillEll(ctx, 0, 0, 12, 13, "#8b5631"); ell(ctx, 0, 0, 12, 13); stroke(ctx, "#1a0a04", 2); fillEll(ctx, -4.5, -2, 3, 2.4, "#000"); fillEll(ctx, 4.5, -2, 3, 2.4, "#000"); for (let i = 0; i < 4; i++) line(ctx, -6 + i * 4, 6, -6 + i * 4, 10, "#a01010", 1.4); },
  deadeye(ctx) { fillEll(ctx, 0, 0, 12, 9, "#d8d0c0"); ell(ctx, 0, 0, 12, 9); stroke(ctx, "#2a0a0a", 2); fillCirc(ctx, 0, 0, 5, "#600"); fillCirc(ctx, 0, 0, 2, "#ff2020"); for (let i = 0; i < 4; i++) line(ctx, -10 + i * 2, 4, -6 + i * 2, 8, "#a01010", 1); },
  roar(ctx) { fillCirc(ctx, -3, 0, 9, "#8b5631"); fillEll(ctx, 2, 3, 6, 5, "#3a0808"); for (let i = 1; i <= 3; i++) { ctx.beginPath(); ctx.arc(0, 2, 6 + i * 4, -0.9, 0.9); stroke(ctx, "#fff", 1.8); } },
  beehive(ctx) { fillEll(ctx, 0, 2, 10, 12, "#e0a830"); ell(ctx, 0, 2, 10, 12); stroke(ctx, "#5a3a08", 2); for (let i = -2; i <= 2; i++) line(ctx, -9, 2 + i * 4, 9, 2 + i * 4, "#8a5a10", 1.2); fillEll(ctx, 0, 8, 3, 2, "#2a1a04"); },
  wildheart(ctx, t) { drawHeart(ctx, 0, 0, 1.4 + Math.sin(t * 8) * 0.08, 1); for (let i = 0; i < 3; i++) line(ctx, -6 + i * 5, -10, -3 + i * 5, 2, "#1a0204", 1.6); },
  net(ctx) { for (let i = -2; i <= 2; i++) { line(ctx, i * 5, -11, i * 5, 11, "#c8b890", 1.4); line(ctx, -11, i * 5, 11, i * 5, "#c8b890", 1.4); } circ(ctx, 0, 0, 12); stroke(ctx, "#5a4a2a", 2); },
};

// ------------------------------------------------------------------ Krüge, Fallen
export function drawUrn(ctx, x, y, hp, theme) {
  shadow(ctx, x, y + 2, 15, 5, 0.35);
  const st = theme.wall.style;
  if (st === "brick" || st === "flesh") { // Blechfass / Fleischsack
    const c = st === "brick" ? "#5a6a70" : "#8a3a3a";
    ctx.fillStyle = radial(ctx, x, y - 14, 1, 18, [[0, shade(c, 0.3)], [1, shade(c, -0.4)]], -5, -4);
    ctx.fillRect(x - 13, y - 30, 26, 30); ctx.strokeStyle = "#141414"; ctx.lineWidth = 2; ctx.strokeRect(x - 13, y - 30, 26, 30);
    fillEll(ctx, x, y - 30, 13, 4.5, shade(c, 0.15)); ell(ctx, x, y - 30, 13, 4.5); stroke(ctx, "#141414", 2);
    if (st === "brick") { line(ctx, x - 13, y - 20, x + 13, y - 20, "#2a3034", 2); line(ctx, x - 13, y - 9, x + 13, y - 9, "#2a3034", 2); fillCirc(ctx, x - 3, y - 15, 3.4, "#d8b030"); }
  } else {
    const c = "#b0683a";
    ctx.fillStyle = radial(ctx, x, y - 13, 1, 17, [[0, "#d8925a"], [0.6, c], [1, "#5a2e14"]], -5, -5);
    ell(ctx, x, y - 13, 14, 13); ctx.fill(); stroke(ctx, "#2a1408", 2);
    fillEll(ctx, x, y - 27, 7, 3.2, "#6a3818"); ell(ctx, x, y - 27, 7, 3.2); stroke(ctx, "#2a1408", 1.8);
    line(ctx, x - 12, y - 14, x + 12, y - 14, rgba("#2a1408", 0.4), 1.6);
  }
  if (hp < 3) { line(ctx, x - 4, y - 22, x + 1, y - 12, "#140a04", 1.5); line(ctx, x + 1, y - 12, x - 2, y - 6, "#140a04", 1.5); }
  if (hp < 2) { line(ctx, x + 6, y - 20, x + 3, y - 10, "#140a04", 1.5); }
}

export function drawTrap(ctx, x, y, armed, t) {
  shadow(ctx, x, y, 16, 5, 0.3);
  ell(ctx, x, y - 2, 15, 8); stroke(ctx, "#3a3a3e", 3); stroke(ctx, "#8a8a90", 1.2);
  const n = 9;
  for (let i = 0; i < n; i++) {
    const a = i / n * TAU, open = armed ? 1 : 0.2;
    const bx = x + Math.cos(a) * 15, by = y - 2 + Math.sin(a) * 8;
    ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(x + Math.cos(a) * 15 * (1 - 0.55 * open), y - 2 + Math.sin(a) * 8 * (1 - 0.55 * open) - (armed ? 0 : 6));
    stroke(ctx, "#c8c8cc", 2);
  }
  fillEll(ctx, x, y - 2, 4, 2.5, armed ? "#6a6a70" : "#7a1010");
  if (!armed) for (let i = 0; i < 4; i++) fillCirc(ctx, x + Math.cos(i * 1.6) * 8, y + Math.sin(i * 1.6) * 4, 1.6, "#7a1010");
}

export function drawNet(ctx, x, y, r, a) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(a);
  circ(ctx, 0, 0, r); ctx.fillStyle = "rgba(200,190,150,0.15)"; ctx.fill(); stroke(ctx, "#8a7a50", 2);
  ctx.save(); ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.clip();
  for (let i = -r; i <= r; i += 6) { line(ctx, i, -r, i + 4, r, "rgba(220,210,170,0.8)", 1); line(ctx, -r, i, r, i - 4, "rgba(220,210,170,0.8)", 1); }
  ctx.restore();
  for (let i = 0; i < 6; i++) fillCirc(ctx, Math.cos(i / 6 * TAU) * r, Math.sin(i / 6 * TAU) * r, 2, "#5a4a2a");
  ctx.restore();
}
