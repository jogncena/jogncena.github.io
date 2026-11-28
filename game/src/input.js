// Eingabe: Tastatur (WASD bewegen, Pfeile hauen) + Touch (zwei virtuelle Sticks)
const keys = new Set();
const pressed = new Set();
export const touch = { enabled: false, move: null, shoot: null, buttons: [] };

export function initInput(canvas) {
  addEventListener("keydown", (e) => {
    const k = e.key.toLowerCase();
    if (!keys.has(k)) pressed.add(k);
    keys.add(k);
    if (k.startsWith("arrow") || k === " ") e.preventDefault();
  });
  addEventListener("keyup", (e) => keys.delete(e.key.toLowerCase()));
  addEventListener("blur", () => keys.clear());

  const ptr = new Map();
  canvas.addEventListener("pointerdown", (e) => {
    if (e.pointerType === "mouse") { pressed.add("tap"); return; }
    touch.enabled = true;
    pressed.add("tap");
    const btn = touch.buttons.find((b) => Math.hypot(e.clientX - b.x, e.clientY - b.y) < b.r);
    if (btn) { pressed.add(btn.key); return; }
    const side = e.clientX < innerWidth / 2 ? "move" : "shoot";
    if (touch[side]) return;
    touch[side] = { id: e.pointerId, ox: e.clientX, oy: e.clientY, x: e.clientX, y: e.clientY };
    ptr.set(e.pointerId, side);
    canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener("pointermove", (e) => {
    const side = ptr.get(e.pointerId);
    if (side && touch[side]) { touch[side].x = e.clientX; touch[side].y = e.clientY; }
  });
  const end = (e) => { const side = ptr.get(e.pointerId); if (side) { touch[side] = null; ptr.delete(e.pointerId); } };
  canvas.addEventListener("pointerup", end);
  canvas.addEventListener("pointercancel", end);
}

export const down = (k) => keys.has(k);
export function wasPressed(...ks) { return ks.some((k) => pressed.has(k)); }
export function endFrame() { pressed.clear(); }

export function moveVector() {
  let x = 0, y = 0;
  if (down("a")) x -= 1; if (down("d")) x += 1; if (down("w")) y -= 1; if (down("s")) y += 1;
  if (touch.move) {
    const dx = touch.move.x - touch.move.ox, dy = touch.move.y - touch.move.oy, d = Math.hypot(dx, dy);
    if (d > 8) { x = dx / Math.max(d, 45); y = dy / Math.max(d, 45); }
  }
  const l = Math.hypot(x, y);
  return l > 1 ? { x: x / l, y: y / l } : { x, y };
}

let lastShootKey = null;
export function shootDir() {
  const map = { arrowup: "up", arrowdown: "down", arrowleft: "left", arrowright: "right", i: "up", k: "down", j: "left", l: "right" };
  for (const k of Object.keys(map)) if (pressed.has(k)) lastShootKey = k;
  if (lastShootKey && keys.has(lastShootKey)) return map[lastShootKey];
  for (const k of Object.keys(map)) if (keys.has(k)) { lastShootKey = k; return map[k]; }
  if (touch.shoot) {
    const dx = touch.shoot.x - touch.shoot.ox, dy = touch.shoot.y - touch.shoot.oy;
    if (Math.hypot(dx, dy) > 14) return Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? "right" : "left") : (dy > 0 ? "down" : "up");
  }
  return null;
}
