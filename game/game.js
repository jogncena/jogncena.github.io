// Bärenfluss – grafischer Prototyp: ein Bär, ein Level, Fische einsammeln.
// Steuerung: WASD / Pfeiltasten, am Handy: irgendwo hintippen und ziehen (virtueller Stick).
"use strict";

const TILE = 16;
const SPEED = 72;                // Pixel pro Sekunde (logische Pixel)
const MIN_VIEW_TILES = 11;       // so viele Kacheln passen mindestens auf die kurze Bildschirmseite

// ------------------------------------------------------------------ Laden
const load = (src) => new Promise((ok, err) => { const i = new Image(); i.onload = () => ok(i); i.onerror = err; i.src = src; });
const loadJSON = (src) => fetch(src).then((r) => r.json());

// ------------------------------------------------------------------ Zufall mit Seed (gleiches Level bei jedem Start)
function rng(seed) {
  return () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
}

// ------------------------------------------------------------------ Level bauen
const W = 48, H = 32;

function buildLevel(R) {
  const ground = [];          // "grass" | "dirt" | "water" | "bridge"
  for (let y = 0; y < H; y++) ground.push(new Array(W).fill("grass"));
  const set = (x, y, v) => { if (x >= 0 && y >= 0 && x < W && y < H) ground[y][x] = v; };

  // Fluss (schlängelt sich von oben nach unten)
  const riverX = (y) => 30 + Math.round(3 * Math.sin(y / 5));
  for (let y = 0; y < H; y++) for (let dx = -1; dx <= 1; dx++) set(riverX(y) + dx, y, "water");
  // Teich
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++)
    if (((x + 0.5 - 11) / 4.6) ** 2 + ((y + 0.5 - 24) / 3.3) ** 2 <= 1) set(x, y, "water");
  // Weg + Brücke
  const pathY = 15;
  for (let x = 1; x < W - 1; x++) for (let dy = 0; dy < 2; dy++) {
    const y = pathY + dy + (x > 36 ? -Math.min(4, Math.floor((x - 36) / 2)) : 0);
    set(x, y, ground[y][x] === "water" ? "bridge" : "dirt");
  }
  for (let y = 17; y < 21; y++) set(15, y, "dirt"), set(16, y, "dirt");   // Abzweig zum Teich

  // Bodenvariante pro Kachel (Gras-Deko, Kiesel)
  const variant = ground.map((row) => row.map(() => R()));

  // Objekte
  const objects = [];
  const blocked = new Set();
  const free = (x, y) => x > 0 && y > 0 && x < W - 1 && y < H - 1 && ground[y][x] === "grass" && !blocked.has(x + "," + y);
  const place = (kind, x, y, foot = 1) => {
    objects.push({ kind, x: x * TILE + TILE / 2, y: (y + 1) * TILE - 2 });
    for (let i = 0; i < foot; i++) blocked.add(x + i + "," + y), blocked.add(x - i + "," + y);
  };
  // Waldrand
  for (let x = 0; x < W; x += 2) { place("tree", x, 1); place("tree", x + 1, H - 1); }
  for (let y = 3; y < H - 1; y += 2) { place("tree", 0, y); place("tree", W - 1, y); }
  const nearStart = (x, y) => Math.abs(x - 5) < 4 && Math.abs(y - 15) < 4;
  for (let i = 0; i < 400; i++) {
    const x = 2 + Math.floor(R() * (W - 4)), y = 3 + Math.floor(R() * (H - 5));
    if (!free(x, y) || nearStart(x, y)) continue;
    const near = (k) => { for (let dy = -k; dy <= k; dy++) for (let dx = -k; dx <= k; dx++) {
      const g = ground[y + dy]?.[x + dx]; if (g && g !== "grass") return true; } return false; };
    const r = R();
    if (r < 0.10 && !near(1)) place("tree", x, y, 2);
    else if (r < 0.16) place("rock", x, y);
    else if (r < 0.22) place("bush", x, y);
    else if (r < 0.25) place("stump", x, y);
  }
  // Schilf am Ufer, Seerosen im Teich
  for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) {
    if (ground[y][x] === "grass" && !blocked.has(x + "," + y) && ground[y][x + 1] === "water" && R() < 0.3) place("reeds", x, y);
    if (ground[y][x] === "water" && x < 20 && R() < 0.12) objects.push({ kind: "lily", x: x * TILE + 8, y: y * TILE + 12, flat: true });
  }

  // Fische: an Land, direkt am Wasser
  const fish = [];
  const spots = [];
  for (let y = 2; y < H - 2; y++) for (let x = 2; x < W - 2; x++) {
    if (!free(x, y)) continue;
    const byWater = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => ground[y + dy][x + dx] === "water");
    if (byWater) spots.push([x, y]);
  }
  for (let i = 0; i < 10 && spots.length; i++) {
    const [x, y] = spots.splice(Math.floor(R() * spots.length), 1)[0];
    fish.push({ x: x * TILE + 8, y: y * TILE + 12, gold: false, t: R() * 10 });
  }
  // Goldfisch hinter der Brücke
  fish.push({ x: 42 * TILE + 8, y: 7 * TILE + 12, gold: true, t: 0 });
  for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) blocked.delete(42 + dx + "," + (7 + dy));
  for (let i = objects.length - 1; i >= 0; i--) {
    const o = objects[i];
    if (Math.abs(o.x - (42 * TILE + 8)) < 24 && Math.abs(o.y - (7 * TILE + 12)) < 24 && o.kind !== "tree") objects.splice(i, 1);
  }

  return { ground, variant, objects, fish, start: { x: 5 * TILE, y: 16 * TILE + 10 } };
}

// Kollisionsboxen relativ zum Fußpunkt der Objekte
const SOLID = {
  tree: { w: 10, h: 6 }, rock: { w: 12, h: 7 }, bush: { w: 12, h: 6 }, stump: { w: 10, h: 6 }, reeds: { w: 8, h: 4 },
};

// ------------------------------------------------------------------ Spiel
(async function main() {
  const [bearImg, tilesImg, tilesMeta, objImg, objMeta, itemsImg, itemsMeta, fxImg, fxMeta] = await Promise.all([
    load("assets/bear_8dir.png"), load("assets/tiles.png"), loadJSON("assets/tiles.json"),
    load("assets/objects.png"), loadJSON("assets/objects.json"),
    load("assets/items.png"), loadJSON("assets/items.json"),
    load("assets/effects.png"), loadJSON("assets/effects.json"),
  ]);

  const screen = document.getElementById("screen");
  const sctx = screen.getContext("2d");
  const view = document.createElement("canvas");     // niedrige Auflösung, wird hochskaliert
  const ctx = view.getContext("2d");
  let scale = 3;

  function resize() {
    const dpr = window.devicePixelRatio || 1;
    screen.width = Math.round(innerWidth * dpr);
    screen.height = Math.round(innerHeight * dpr);
    scale = Math.max(1, Math.floor(Math.min(screen.width, screen.height) / (MIN_VIEW_TILES * TILE)));
    view.width = Math.ceil(screen.width / scale);
    view.height = Math.ceil(screen.height / scale);
    ctx.imageSmoothingEnabled = false;
    sctx.imageSmoothingEnabled = false;
  }
  addEventListener("resize", resize);
  resize();

  const level = buildLevel(rng(7));
  const player = { x: level.start.x, y: level.start.y, dir: 2, moving: false, walkT: 0, dustT: 0 };
  const effects = [];
  const popups = [];
  let caught = 0;
  const totalFish = level.fish.length;
  let time = 0;

  // ---------------- Eingabe
  const keys = new Set();
  addEventListener("keydown", (e) => { keys.add(e.key.toLowerCase()); if (e.key.startsWith("Arrow")) e.preventDefault(); });
  addEventListener("keyup", (e) => keys.delete(e.key.toLowerCase()));
  const stick = { active: false, ox: 0, oy: 0, x: 0, y: 0, id: null };
  screen.addEventListener("pointerdown", (e) => {
    stick.active = true; stick.id = e.pointerId; stick.ox = stick.x = e.clientX; stick.oy = stick.y = e.clientY;
    screen.setPointerCapture(e.pointerId);
  });
  screen.addEventListener("pointermove", (e) => { if (stick.active && e.pointerId === stick.id) { stick.x = e.clientX; stick.y = e.clientY; } });
  const endStick = (e) => { if (e.pointerId === stick.id) stick.active = false; };
  screen.addEventListener("pointerup", endStick);
  screen.addEventListener("pointercancel", endStick);

  function inputVector() {
    let x = 0, y = 0;
    if (keys.has("a") || keys.has("arrowleft")) x -= 1;
    if (keys.has("d") || keys.has("arrowright")) x += 1;
    if (keys.has("w") || keys.has("arrowup")) y -= 1;
    if (keys.has("s") || keys.has("arrowdown")) y += 1;
    if (stick.active) {
      const dx = stick.x - stick.ox, dy = stick.y - stick.oy, d = Math.hypot(dx, dy);
      if (d > 10) { x = dx / Math.max(d, 50); y = dy / Math.max(d, 50); }
    }
    const len = Math.hypot(x, y);
    return len > 1 ? { x: x / len, y: y / len } : { x, y };
  }

  // ---------------- Kollision
  const groundAt = (px, py) => level.ground[Math.floor(py / TILE)]?.[Math.floor(px / TILE)] ?? "water";
  function blockedAt(px, py) {
    const hw = 6, hh = 3;           // Fußbox des Bären
    for (const [cx, cy] of [[px - hw, py - hh], [px + hw, py - hh], [px - hw, py + hh], [px + hw, py + hh]])
      if (groundAt(cx, cy) === "water") return true;
    for (const o of level.objects) {
      const s = SOLID[o.kind]; if (!s) continue;
      if (Math.abs(px - o.x) < hw + s.w / 2 && Math.abs(py - (o.y - s.h / 2)) < hh + s.h / 2) return true;
    }
    return false;
  }

  // Blickrichtung: Reihenfolge im Sheet = unten, unten-rechts, rechts, oben-rechts, oben, oben-links, links, unten-links
  const dirFrom = (x, y) => ((Math.round((90 - Math.atan2(y, x) * 180 / Math.PI) / 45) % 8) + 8) % 8;

  // ---------------- Update
  function update(dt) {
    time += dt;
    const v = inputVector();
    player.moving = Math.hypot(v.x, v.y) > 0.1;
    if (player.moving) {
      player.dir = dirFrom(v.x, v.y);
      const nx = player.x + v.x * SPEED * dt, ny = player.y + v.y * SPEED * dt;
      if (!blockedAt(nx, player.y)) player.x = nx;
      if (!blockedAt(player.x, ny)) player.y = ny;
      player.walkT += dt;
      player.dustT -= dt;
      if (player.dustT <= 0) { player.dustT = 0.32; effects.push({ anim: "dust", x: player.x, y: player.y + 2, t: 0, sheet: "fx" }); }
    } else {
      player.walkT = 0;
    }

    for (let i = level.fish.length - 1; i >= 0; i--) {
      const f = level.fish[i];
      f.t += dt;
      if (Math.hypot(f.x - player.x, f.y - player.y) < 12) {
        level.fish.splice(i, 1);
        caught += f.gold ? 3 : 1;
        effects.push({ anim: "sparkle", x: f.x, y: f.y + 4, t: 0, sheet: "fx", life: 0.6 });
        popups.push({ text: f.gold ? "+3 Goldfisch!" : "+1", x: f.x, y: f.y - 14, t: 0, gold: f.gold });
      }
    }
    for (let i = effects.length - 1; i >= 0; i--) {
      const e = effects[i]; e.t += dt;
      const a = fxMeta.animations[e.anim];
      if (e.t > (e.life ?? a.frames / a.fps)) effects.splice(i, 1);
    }
    for (let i = popups.length - 1; i >= 0; i--) { popups[i].t += dt; if (popups[i].t > 1) popups.splice(i, 1); }
  }

  // ---------------- Zeichnen
  const T = tilesMeta.tiles, TC = tilesMeta.columns;
  function drawTile(name, dx, dy) {
    const i = T[name];
    ctx.drawImage(tilesImg, (i % TC) * TILE, Math.floor(i / TC) * TILE, TILE, TILE, dx, dy, TILE, TILE);
  }
  function drawObj(kind, x, y) {
    const m = objMeta[kind];
    ctx.drawImage(objImg, m.x, m.y, m.w, m.h, Math.round(x - m.w / 2), Math.round(y - m.h + 2), m.w, m.h);
  }
  function drawAnim(img, meta, anim, frame, x, y, flip = false) {
    const a = meta.animations[anim], fw = meta.frameWidth, fh = meta.frameHeight;
    ctx.save();
    ctx.translate(Math.round(x), Math.round(y));
    if (flip) ctx.scale(-1, 1);
    ctx.drawImage(img, (frame % a.frames) * fw, a.row * fh, fw, fh, -fw / 2, -fh / 2, fw, fh);
    ctx.restore();
  }

  function render() {
    const vw = view.width, vh = view.height;
    let camX = Math.round(player.x - vw / 2), camY = Math.round(player.y - 8 - vh / 2);
    camX = Math.max(0, Math.min(W * TILE - vw, camX));
    camY = Math.max(0, Math.min(H * TILE - vh, camY));
    if (vw > W * TILE) camX = Math.round((W * TILE - vw) / 2);
    if (vh > H * TILE) camY = Math.round((H * TILE - vh) / 2);

    ctx.fillStyle = "#14161c";
    ctx.fillRect(0, 0, vw, vh);
    ctx.save();
    ctx.translate(-camX, -camY);

    // Boden
    const x0 = Math.max(0, Math.floor(camX / TILE)), y0 = Math.max(0, Math.floor(camY / TILE));
    const x1 = Math.min(W - 1, Math.floor((camX + vw) / TILE)), y1 = Math.min(H - 1, Math.floor((camY + vh) / TILE));
    const waterFrame = Math.floor(time * 2);
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const g = level.ground[y][x], r = level.variant[y][x], px = x * TILE, py = y * TILE;
      if (g === "grass") drawTile(r < 0.62 ? "grass" : r < 0.8 ? "grass_tuft" : r < 0.94 ? "grass_flower" : "flowers", px, py);
      else if (g === "dirt") drawTile(r < 0.75 ? "dirt" : "dirt_pebbles", px, py);
      else if (g === "bridge") {
        drawTile("water_" + ((waterFrame + x + y) % 2), px, py);
        const up = level.ground[y - 1]?.[x] === "bridge", down = level.ground[y + 1]?.[x] === "bridge";
        drawTile(up && down ? "bridge_mid" : up ? "bridge_bottom" : down ? "bridge_top" : "bridge", px, py);
      }
      else {
        drawTile("water_" + ((waterFrame + x + y) % 2), px, py);
        const land = (dx, dy) => { const n = level.ground[y + dy]?.[x + dx]; return n && n !== "water" && n !== "bridge"; };
        if (land(0, -1)) drawTile("bank_top", px, py);
        if (land(-1, 0)) drawTile("foam_left", px, py);
        if (land(1, 0)) drawTile("foam_right", px, py);
        if (land(0, 1)) drawTile("foam_bottom", px, py);
      }
    }

    // flache Objekte (Seerosen) unter allem anderen
    for (const o of level.objects) if (o.flat) drawObj(o.kind, o.x, o.y + Math.round(Math.sin(time * 1.5 + o.x) * 0.6));

    // alles mit Höhe nach Y sortieren (Bär kann hinter Baumkronen laufen)
    const drawables = [];
    for (const o of level.objects) if (!o.flat) drawables.push({ y: o.y, draw: () => drawObj(o.kind, o.x, o.y) });
    for (const f of level.fish) drawables.push({ y: f.y, draw: () => {
      const anim = f.gold ? "golden_fish_float" : "fish_float";
      drawAnim(itemsImg, itemsMeta, anim, Math.floor(f.t * itemsMeta.animations[anim].fps), f.x, f.y - 6);
    } });
    for (const e of effects) if (e.anim === "dust") drawables.push({ y: e.y - 20, draw: () => {
      const a = fxMeta.animations[e.anim];
      drawAnim(fxImg, fxMeta, e.anim, Math.min(a.frames - 1, Math.floor(e.t * a.fps)), e.x, e.y - 14);
    } });
    drawables.push({ y: player.y, draw: drawPlayer });
    drawables.sort((a, b) => a.y - b.y);
    for (const d of drawables) d.draw();

    for (const e of effects) if (e.anim !== "dust") {
      const a = fxMeta.animations[e.anim];
      drawAnim(fxImg, fxMeta, e.anim, Math.floor(e.t * a.fps), e.x, e.y - 10);
    }
    ctx.restore();

    // hochskalieren
    sctx.drawImage(view, 0, 0, view.width * scale, view.height * scale);
    drawHUD(camX, camY);
  }

  function drawPlayer() {
    // Schatten
    ctx.fillStyle = "rgba(0,0,0,0.28)";
    ctx.beginPath();
    ctx.ellipse(Math.round(player.x), Math.round(player.y) + 1, 9, 3, 0, 0, Math.PI * 2);
    ctx.fill();
    // Laufen: kleines Hüpfen (bis es echte Lauf-Frames gibt)
    const step = Math.floor(player.walkT * 8);
    const bob = player.moving && step % 2 === 1 ? -1 : 0;
    const breathe = !player.moving && Math.floor(time * 1.6) % 2 === 1 ? 1 : 0;
    const dx = Math.round(player.x - 16), dy = Math.round(player.y - 31 + bob);
    if (breathe) {
      // Idle: oberen Teil 1 Pixel absenken = Atmen
      ctx.drawImage(bearImg, player.dir * 32, 0, 32, 20, dx, dy + 1, 32, 20);
      ctx.drawImage(bearImg, player.dir * 32, 20, 32, 12, dx, dy + 20, 32, 12);
    } else {
      ctx.drawImage(bearImg, player.dir * 32, 0, 32, 32, dx, dy, 32, 32);
    }
  }

  function drawHUD(camX, camY) {
    const s = scale;
    // Fisch-Zähler
    const icon = itemsMeta.animations.icons;
    const pad = 8 * s / 2 + 6;
    sctx.fillStyle = "rgba(20,22,28,0.6)";
    sctx.fillRect(pad - 4, pad - 4, 16 * s + 8 + 90 * Math.max(1, s / 3), 16 * s + 8);
    sctx.drawImage(itemsImg, 0, icon.row * 16, 16, 16, pad, pad, 16 * s, 16 * s);
    sctx.fillStyle = "#fff";
    sctx.font = `bold ${Math.round(7 * s)}px system-ui, sans-serif`;
    sctx.textBaseline = "middle";
    sctx.fillText(`${caught}`, pad + 16 * s + 6, pad + 8 * s);

    // Popups (+1)
    for (const p of popups) {
      sctx.globalAlpha = 1 - p.t;
      sctx.fillStyle = p.gold ? "#ffe066" : "#fff";
      sctx.font = `bold ${Math.round(5 * s)}px system-ui, sans-serif`;
      sctx.textAlign = "center";
      sctx.fillText(p.text, (p.x - camX) * s, (p.y - camY - p.t * 12) * s);
      sctx.textAlign = "left";
      sctx.globalAlpha = 1;
    }

    if (level.fish.length === 0) {
      sctx.fillStyle = "rgba(20,22,28,0.7)";
      const h = 22 * s;
      sctx.fillRect(0, screen.height / 2 - h / 2, screen.width, h);
      sctx.fillStyle = "#ffe066";
      sctx.font = `bold ${Math.round(8 * s)}px system-ui, sans-serif`;
      sctx.textAlign = "center";
      sctx.fillText("Alle Fische gefangen! 🐟", screen.width / 2, screen.height / 2);
      sctx.textAlign = "left";
    }

    // virtueller Stick
    if (stick.active) {
      const dpr = screen.width / innerWidth;
      sctx.strokeStyle = "rgba(255,255,255,0.35)";
      sctx.lineWidth = 3 * dpr;
      sctx.beginPath(); sctx.arc(stick.ox * dpr, stick.oy * dpr, 50 * dpr, 0, Math.PI * 2); sctx.stroke();
      const dx = stick.x - stick.ox, dy = stick.y - stick.oy, d = Math.min(50, Math.hypot(dx, dy)), a = Math.atan2(dy, dx);
      sctx.fillStyle = "rgba(255,255,255,0.45)";
      sctx.beginPath(); sctx.arc((stick.ox + Math.cos(a) * d) * dpr, (stick.oy + Math.sin(a) * d) * dpr, 22 * dpr, 0, Math.PI * 2); sctx.fill();
    }
  }

  // ---------------- Loop
  let last = performance.now();
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    update(dt);
    render();
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
  window.__game = { player, level, keys };   // für Tests
})();
