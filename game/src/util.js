// Hilfsfunktionen: Zufall, Mathe, Konstanten
export const TAU = Math.PI * 2;
export const TILE = 48;
export const COLS = 13;            // begehbare Kacheln pro Raum (Breite)
export const ROWS = 7;             // begehbare Kacheln pro Raum (Höhe)
export const ROOM_W = (COLS + 2) * TILE;   // 720 inkl. Wände
export const ROOM_H = (ROWS + 2) * TILE;   // 432
export const HUD_H = 76;
export const VIEW_W = ROOM_W;
export const VIEW_H = ROOM_H + HUD_H;
export const IN_X0 = TILE, IN_Y0 = TILE, IN_X1 = ROOM_W - TILE, IN_Y1 = ROOM_H - TILE;
export const DOOR_HALF = 34;       // halbe Breite der Türöffnung

export class RNG {
  constructor(seed) { this.s = seed >>> 0 || 1; }
  next() {
    let t = (this.s += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  range(a, b) { return a + this.next() * (b - a); }
  int(a, b) { return Math.floor(this.range(a, b + 1)); }
  pick(arr) { return arr[Math.floor(this.next() * arr.length)]; }
  chance(p) { return this.next() < p; }
  shuffle(arr) { for (let i = arr.length - 1; i > 0; i--) { const j = Math.floor(this.next() * (i + 1)); [arr[i], arr[j]] = [arr[j], arr[i]]; } return arr; }
  weighted(list) { // [[value, weight], ...]
    const total = list.reduce((s, [, w]) => s + w, 0);
    let r = this.next() * total;
    for (const [v, w] of list) { if ((r -= w) <= 0) return v; }
    return list[list.length - 1][0];
  }
}

export const rand = (a, b) => a + Math.random() * (b - a);
export const randi = (a, b) => Math.floor(rand(a, b + 1));
export const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
export const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
export const lerp = (a, b, t) => a + (b - a) * t;
export const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
export const angleTo = (a, b) => Math.atan2(b.y - a.y, b.x - a.x);
export const approach = (v, target, step) => (v < target ? Math.min(v + step, target) : Math.max(v - step, target));

export function hexToRgb(h) {
  const n = parseInt(h.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
export function mix(h1, h2, t) {
  const a = hexToRgb(h1), b = hexToRgb(h2);
  return `rgb(${Math.round(lerp(a[0], b[0], t))},${Math.round(lerp(a[1], b[1], t))},${Math.round(lerp(a[2], b[2], t))})`;
}
export function rgba(h, a) {
  const [r, g, b] = hexToRgb(h);
  return `rgba(${r},${g},${b},${a})`;
}
export function shade(h, f) { // f<0 dunkler, f>0 heller
  const [r, g, b] = hexToRgb(h);
  const t = f < 0 ? 0 : 255, k = Math.abs(f);
  return `rgb(${Math.round(lerp(r, t, k))},${Math.round(lerp(g, t, k))},${Math.round(lerp(b, t, k))})`;
}

export const tileCenter = (c, r) => ({ x: IN_X0 + c * TILE + TILE / 2, y: IN_Y0 + r * TILE + TILE / 2 });
export const toTile = (x, y) => ({ c: Math.floor((x - IN_X0) / TILE), r: Math.floor((y - IN_Y0) / TILE) });

export const storage = {
  get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* egal */ } },
};
