// Kern des Spiels: Zustände, Räume, Kampf, Items, Darstellung
import {
  TAU, TILE, COLS, ROWS, ROOM_W, ROOM_H, HUD_H, VIEW_W, VIEW_H, IN_X0, IN_Y0, IN_X1, IN_Y1,
  RNG, rand, randi, pick, clamp, lerp, dist, angleTo, rgba, storage,
} from "./util.js";
import { FLOORS, ENCOUNTERS, ENDINGS, chooseEnding } from "./floors.js";
import { generateFloor, DOOR_CELLS } from "./dungeon.js";
import { ITEMS, ACTIVES, SYNERGIES, baseStats, itemPool } from "./items.js";
import { ENEMY_DEFS, BOSS_DEFS } from "./entities.js";
import * as A from "./art.js";
import { initAudio, sfx, setDrone, stopDrone, toggleMute } from "./audio.js";
import { initInput, moveVector, shootDir, wasPressed, endFrame, touch, down } from "./input.js";

const DIRV = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
const DOOR_CELL_OUT = { n: [6, -1], s: [6, ROWS], w: [-1, 3], e: [COLS, 3] };
const OPP = { n: "s", s: "n", w: "e", e: "w" };
const ROMAN = ["I", "II", "III", "IV", "V"];

export class Game {
  constructor(canvas) {
    this.cv = canvas;
    this.ctx = canvas.getContext("2d");
    this.state = "title";
    this.time = 0; this.stateT = 0;
    this.save = storage.get("baerenfluss", { endings: [], runs: 0, best: 0 });
    this.light = document.createElement("canvas");
    this.light.width = ROOM_W / 2; this.light.height = ROOM_H / 2;
    this.lctx = this.light.getContext("2d");
    this.ambient = [];
    initInput(canvas);
    addEventListener("resize", () => this.resize());
    this.resize();
    this.debug = new URLSearchParams(location.search);
  }

  // ================================================================ Layout
  resize() {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    this.dpr = dpr;
    const w = innerWidth, h = innerHeight;
    this.cv.width = Math.round(w * dpr); this.cv.height = Math.round(h * dpr);
    const portrait = h > w * 1.1;
    let scale, ox, oy;
    if (portrait) { scale = w / VIEW_W; ox = 0; oy = Math.max(0, Math.min(40, (h - VIEW_H * scale) * 0.15)); }
    else { scale = Math.min(w / VIEW_W, h / VIEW_H); ox = (w - VIEW_W * scale) / 2; oy = (h - VIEW_H * scale) / 2; }
    this.view = { scale, ox, oy, w, h, portrait };
    const ctrlTop = oy + VIEW_H * scale;
    touch.buttons = [
      { key: " ", x: w - 52, y: portrait ? ctrlTop + 46 : h - 150, r: 34, label: "active" },
      { key: "escape", x: portrait ? w / 2 : 34, y: portrait ? h - 30 : 34, r: 24, label: "pause" },
    ];
  }

  // ================================================================ Lauf & Ebenen
  newRun(seed = (Math.random() * 1e9) | 0) {
    this.runRng = new RNG(seed);
    this.delayed = []; this.room = null; this.cubs = []; this.reserved = []; this.boss = null; this.banner = null;
    this.run = { seed, time: 0, kills: 0, shells: 0, keys: 0, items: [], synergies: [], wildness: 0, compassion: 0, memories: 0, choices: [], floorsCleared: 0 };
    const s = baseStats();
    this.player = {
      x: ROOM_W / 2, y: ROOM_H / 2 + 40, vx: 0, vy: 0, r: 13, hp: s.maxHp, stats: s, dir: "down", fireCd: 0,
      attack: 0, attackDir: "down", inv: 0, walk: 0, moving: false, idleT: 0, active: { id: "roar", charge: 3 },
      rageT: 0, slowT: 0, rootT: 0, shotCount: 0, killCount: 0, flash: 0, trail: [],
    };
    this.save.runs++; storage.set("baerenfluss", this.save);
    // Debug: ?floor=3&items=hook,eye&god
    const d = this.debug;
    const startFloor = d.has("floor") ? clamp(+d.get("floor") - 1, 0, 4) : 0;
    if (d.has("items")) for (const id of d.get("items").split(",")) if (ITEMS[id]) this.giveItem(id, true);
    if (d.has("wild")) this.run.wildness = +d.get("wild");
    this.showStory(startFloor);
  }

  showStory(index) {
    this.nextFloor = index;
    this.state = "story"; this.stateT = 0;
    stopDrone();
  }

  startFloor(index) {
    this.floorIndex = index;
    this.theme = FLOORS[index];
    this.floor = generateFloor(index, this.run.seed);
    this.state = "play"; this.stateT = 0;
    this.ambient = [];
    setDrone(this.theme.drone);
    const p = this.player;
    p.x = ROOM_W / 2; p.y = ROOM_H / 2 + 20; p.vx = p.vy = 0;
    this.enterRoom(this.floor.start, null);
    this.banner = { title: this.theme.name, sub: `Ebene ${ROMAN[index]}`, t: 0, dur: 3, big: true };
    if (this.debug.has("boss")) { const b = [...this.floor.rooms.values()].find((r) => r.type === "boss"); this.enterRoom(b, "s"); }
  }

  // ================================================================ Räume
  enterRoom(room, fromDir) {
    if (this.room) this.storeRoom();
    this.room = room;
    room.visited = true; room.seen = true; room.botVisits = (room.botVisits || 0) + 1;
    for (const d of Object.values(room.doors)) d.to.seen = true;
    this.enemies = []; this.shots = []; this.eshots = []; this.particles = []; this.hazards = [];
    this.telegraphs = []; this.allies = []; this.delayed = this.delayed || [];
    this.pickups = room.pickups.map((p) => ({ ...p }));
    room.pickups = [];
    this.bg = A.renderRoomBackground(this.theme, room);
    this.decalCv = document.createElement("canvas");
    this.decalCv.width = ROOM_W * A.BG_RES; this.decalCv.height = ROOM_H * A.BG_RES;
    this.dctx = this.decalCv.getContext("2d"); this.dctx.scale(A.BG_RES, A.BG_RES);
    for (const d of room.decals) this.paintDecal(d);
    const p = this.player;
    if (fromDir) {
      const ent = OPP[fromDir];
      if (ent === "n") { p.x = ROOM_W / 2; p.y = IN_Y0 + 22; }
      if (ent === "s") { p.x = ROOM_W / 2; p.y = IN_Y1 - 14; }
      if (ent === "w") { p.x = IN_X0 + 22; p.y = ROOM_H / 2; }
      if (ent === "e") { p.x = IN_X1 - 22; p.y = ROOM_H / 2; }
    }
    p.trail = [];
    if (!room.init) this.initRoomContent(room);
    if (!room.cleared) {
      if (room.type === "boss") this.startBoss(room);
      else for (const s of room.spawns) {
        const c = { x: IN_X0 + s.c * TILE + TILE / 2 + (s.ox || 0), y: IN_Y0 + s.r * TILE + TILE / 2 + 8 };
        this.spawnEnemy(s.type, c.x, c.y);
      }
      if (this.enemies.length) sfx("door");
      else room.cleared = true;
    }
    if (room.type === "shrine" && !room.entered) sfx("dark");
    room.entered = true;
  }

  storeRoom() {
    this.room.pickups = this.pickups.filter((p) => !p.taken).map((p) => ({ ...p, vx: 0, vy: 0, z: 0 }));
  }

  initRoomContent(room) {
    room.init = true;
    room.pedestals = [];
    const rng = this.runRng, owned = this.run.items;
    const takeFrom = (pool) => {
      const opts = itemPool(pool, owned.concat(this.reserved || []));
      if (!opts.length) return "crabclaw";
      const id = rng.pick(opts); (this.reserved = this.reserved || []).push(id); return id;
    };
    if (room.type === "treasure") room.pedestals.push({ x: ROOM_W / 2, y: ROOM_H / 2 + 10, item: takeFrom("treasure"), kind: "gold" });
    if (room.type === "shop") {
      room.pedestals.push({ x: 220, y: 230, item: takeFrom("shop"), price: 15 });
      room.pedestals.push({ x: 320, y: 230, item: takeFrom("shop"), price: 15 });
      room.pedestals.push({ x: 420, y: 230, pickup: "fish", price: 3 });
      room.pedestals.push({ x: 510, y: 230, pickup: "key", price: 5 });
    }
    if (room.type === "shrine") {
      room.pedestals.push({ x: 290, y: 230, item: takeFrom("shrine"), kind: "dark", hearts: 1 });
      room.pedestals.push({ x: 430, y: 230, item: takeFrom("shrine"), kind: "dark", hearts: 1 });
      for (const pd of room.pedestals) pd.hearts = ITEMS[pd.item].dark || 1;
    }
    if (room.type === "encounter") {
      room.enc = ENCOUNTERS[this.floorIndex];
      room.npcState = null;
    }
  }

  startBoss(room) {
    const type = this.theme.boss, def = BOSS_DEFS[type];
    const scale = 1 + (this.run.wildness > 50 ? 0.1 : 0);
    const b = this.makeEnemy(type, ROOM_W / 2, type === "hunger" ? ROOM_H / 2 - 10 : IN_Y0 + 90, def, true);
    b.hp = b.maxHp = def.hp * scale;
    b.next = () => def.next(b, this);
    b.spawnT = 1.2;
    this.enemies.push(b);
    this.boss = b;
    this.state = "bossIntro"; this.stateT = 0;
    sfx("bossRoar");
  }

  // ================================================================ Erzeugen
  makeEnemy(type, x, y, def, boss = false, extra = {}) {
    const f = this.floorIndex;
    const e = {
      type, x, y, vx: 0, vy: 0, r: def.r, flying: !!def.flying, contact: def.contact || 1,
      hp: def.hp * (boss ? 1 : 1 + 0.18 * f), id: Math.random() * 1000, spd: 1 + 0.06 * f, flash: 0, spawnT: boss ? 1.2 : 0.6,
      stun: 0, slowT: 0, poisonT: 0, burnT: 0, dotTick: 0, angle: Math.PI / 2, boss, corrupt: !boss && f >= 3, def,
      ...extra,
    };
    if (f >= 3 && !boss) e.contact = Math.max(e.contact, 2);
    e.maxHp = e.hp;
    def.init?.(e, this);
    return e;
  }
  spawnEnemy(type, x, y, extra = {}) {
    const def = ENEMY_DEFS[type];
    x = clamp(x, IN_X0 + 16, IN_X1 - 16); y = clamp(y, IN_Y0 + 12, IN_Y1 - 8);
    const e = this.makeEnemy(type, x, y, def, false, extra);
    if (extra.hp) e.hp = e.maxHp = extra.hp;
    if (!e.flying && this.boxBlocked(e)) { const f = this.freeSpotNear(x, y); e.x = f.x; e.y = f.y + 6; }
    this.enemies.push(e);
    return e;
  }
  shootAt(e, a, speed, o = {}) {
    this.eshots.push({ x: e.x + Math.cos(a) * (e.r * 0.6), y: e.y + Math.sin(a) * (e.r * 0.4), vx: Math.cos(a) * speed, vy: Math.sin(a) * speed, r: o.r || 6, kind: o.kind || "blood", h: o.h ?? 14, life: o.life || 5, decel: o.decel || 0, homing: o.homing || 0, net: o.net, dmg: o.dmg || 1 });
  }
  freeSpotNear(x, y) {
    const c0 = clamp(Math.floor((x - IN_X0) / TILE), 0, COLS - 1), r0 = clamp(Math.floor((y - IN_Y0) / TILE), 0, ROWS - 1);
    let best = null, bd = 1e9;
    for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
      if (this.room.grid[r][c] !== ".") continue;
      const d = (c - c0) ** 2 + (r - r0) ** 2;
      if (d < bd) { bd = d; best = { c, r }; }
    }
    if (!best || bd === 0) return { x, y };
    return { x: IN_X0 + best.c * TILE + TILE / 2, y: IN_Y0 + best.r * TILE + TILE / 2 };
  }
  dropPickup(kind, x, y, burst = true) {
    ({ x, y } = this.freeSpotNear(x, y));
    this.pickups.push({ kind, x, y, vx: burst ? rand(-80, 80) : 0, vy: burst ? rand(-60, 60) : 0, z: burst ? 6 : 0, vz: burst ? 120 : 0, id: Math.random() * 100 });
  }
  later(t, fn) { this.delayed.push({ t, fn }); }
  telegraph(o) { this.telegraphs.push({ t: 0, ...o }); }
  addHazard(h) { this.hazards.push(h); }
  shakeIt(a) { this.shake = Math.max(this.shake || 0, a); }
  burst(x, y, color, n, spd, size = 2, grav = 0) {
    for (let i = 0; i < n; i++) {
      const a = rand(0, TAU), v = rand(spd * 0.3, spd);
      this.particles.push({ type: "dot", x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: rand(0.3, 0.7), max: 0.7, size: rand(size * 0.5, size * 1.3), color, grav });
    }
  }
  text(x, y, str, color = "#fff", size = 14) { this.particles.push({ type: "text", x, y, vx: 0, vy: -30, life: 1, max: 1, str, color, size }); }
  decal(x, y, s) {
    const d = { x, y, s: s * (0.6 + this.theme.gore * 0.5), seed: (Math.random() * 1e6) | 0 };
    this.room.decals.push(d); if (this.room.decals.length > 180) this.room.decals.shift();
    this.paintDecal(d);
  }
  paintDecal(d) { A.bloodDecal(this.dctx, d.x, d.y, d.s, d.seed); }
  randomFreePoint(minD, maxD) {
    const p = this.player;
    for (let i = 0; i < 60; i++) {
      const a = rand(0, TAU), d = rand(minD, maxD);
      const x = clamp(p.x + Math.cos(a) * d, IN_X0 + 24, IN_X1 - 24), y = clamp(p.y + Math.sin(a) * d, IN_Y0 + 24, IN_Y1 - 24);
      const c = Math.floor((x - IN_X0) / TILE), r = Math.floor((y - IN_Y0) / TILE);
      if (this.room.grid[r]?.[c] === "." && Math.hypot(x - p.x, y - p.y) > minD * 0.7) return { x, y };
    }
    return { x: ROOM_W / 2, y: ROOM_H / 2 };
  }

  // ================================================================ Kollision
  doorAtCell(c, r) {
    for (const d of Object.keys(DOOR_CELL_OUT)) { const [dc, dr] = DOOR_CELL_OUT[d]; if (dc === c && dr === r && this.room.doors[d]) return d; }
    return null;
  }
  doorOpen(d) { const door = this.room.doors[d]; return door && this.room.cleared && !door.locked; }
  tileBlocks(c, r, e) {
    if (c < 0 || c >= COLS || r < 0 || r >= ROWS) {
      if (e === this.player) {
        const d = this.doorAtCell(c, r);
        if (d) { if (this.doorOpen(d)) return false; if (this.room.doors[d].locked && this.room.cleared) this.bumpLocked = d; }
      }
      return true;
    }
    if (e.flying) return false;
    const k = this.room.grid[r][c];
    return k === "R" || k === "P" || k === "u";
  }
  boxBlocked(e) {
    const hw = e.r * 0.85, hh = e.r * 0.5;
    const c0 = Math.floor((e.x - hw - IN_X0) / TILE), c1 = Math.floor((e.x + hw - IN_X0) / TILE);
    const r0 = Math.floor((e.y - hh - IN_Y0) / TILE), r1 = Math.floor((e.y + hh - IN_Y0) / TILE);
    for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) if (this.tileBlocks(c, r, e)) return true;
    return false;
  }
  moveEntity(e, dx, dy) {
    const res = { x: false, y: false };
    const steps = Math.max(1, Math.ceil(Math.max(Math.abs(dx), Math.abs(dy)) / 8));
    for (let i = 0; i < steps; i++) {
      e.x += dx / steps; if (this.boxBlocked(e)) { e.x -= dx / steps; res.x = true; }
      e.y += dy / steps; if (this.boxBlocked(e)) { e.y -= dy / steps; res.y = true; }
    }
    return res;
  }
  // Wegfeld: Schritte von jeder Kachel bis zum Spieler (Bodengegner laufen um Felsen herum)
  updateFlow() {
    const p = this.player;
    const pc = clamp(Math.floor((p.x - IN_X0) / TILE), 0, COLS - 1), pr = clamp(Math.floor((p.y - IN_Y0) / TILE), 0, ROWS - 1);
    if (this.flow && this.flow.c === pc && this.flow.r === pr && this.flow.room === this.room) return;
    const d = Array.from({ length: ROWS }, () => new Array(COLS).fill(Infinity));
    const g = this.room.grid, q = [[pc, pr]]; d[pr][pc] = 0;
    while (q.length) {
      const [c, r] = q.shift();
      for (const [dc, dr] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nc = c + dc, nr = r + dr;
        if (nc < 0 || nr < 0 || nc >= COLS || nr >= ROWS || d[nr][nc] !== Infinity) continue;
        const k = g[nr][nc]; if (k === "R" || k === "P" || k === "u") continue;
        d[nr][nc] = d[r][c] + 1; q.push([nc, nr]);
      }
    }
    this.flow = { c: pc, r: pr, room: this.room, d };
  }
  flowTarget(e) {
    if (!this.flow || e.flying) return null;
    const c = Math.floor((e.x - IN_X0) / TILE), r = Math.floor((e.y - IN_Y0) / TILE), d = this.flow.d;
    const here = d[r]?.[c];
    if (here === undefined || here <= 1) return null;
    let best = null, bd = here;
    for (const [dc, dr] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const v = d[r + dr]?.[c + dc]; if (v !== undefined && v < bd) { bd = v; best = [c + dc, r + dr]; } }
    if (!best) return null;
    return { x: IN_X0 + best[0] * TILE + TILE / 2, y: IN_Y0 + best[1] * TILE + TILE / 2 + 6 };
  }
  shotBlocked(x, y, spectral) {
    if (x < IN_X0 || x > IN_X1 || y < IN_Y0 || y > IN_Y1) return "wall";
    const c = Math.floor((x - IN_X0) / TILE), r = Math.floor((y - IN_Y0) / TILE);
    const k = this.room.grid[r]?.[c];
    if (k === "u") return "urn";
    if (!spectral && k === "R") return "rock";
    return null;
  }

  // ================================================================ UPDATE
  update(dt) {
    this.time += dt; this.stateT += dt;
    if (wasPressed("m")) toggleMute();
    if (wasPressed("tap", " ", "enter", "arrowup", "arrowdown", "arrowleft", "arrowright", "w", "a", "s", "d")) initAudio();
    const s = this.state;
    if (s === "title") { this.updateAmbient(dt); if (this.stateT > 0.4 && wasPressed(" ", "enter", "tap")) this.newRun(this.debug.has("seed") ? +this.debug.get("seed") : undefined); }
    else if (s === "story") { if (this.stateT > 1.2 && wasPressed(" ", "enter", "tap")) this.startFloor(this.nextFloor); }
    else if (s === "bossIntro") { if (this.stateT > 2) this.state = "play"; this.updateParticles(dt); }
    else if (s === "play") {
      if (wasPressed("escape", "p")) { this.state = "pause"; }
      else if (this.trans) this.updateTransition(dt);
      else this.updatePlay(dt);
    }
    else if (s === "pause") { if (wasPressed("escape", "p", " ", "enter")) this.state = "play"; if (wasPressed("q")) { this.state = "title"; this.stateT = 0; stopDrone(); } }
    else if (s === "dead" || s === "ending") { this.updateParticles(dt); if (this.stateT > 2 && wasPressed(" ", "enter", "tap")) { this.state = "title"; this.stateT = 0; } }
    else if (s === "descend") { if (this.stateT > 1.6) this.showStory(this.floorIndex + 1); }
    endFrame();
  }

  updateTransition(dt) {
    const tr = this.trans; tr.t += dt;
    if (!tr.switched && tr.t >= tr.dur / 2) { tr.switched = true; this.enterRoom(tr.to, tr.dir); }
    if (tr.t >= tr.dur) this.trans = null;
  }

  updatePlay(dt) {
    this.run.time += dt;
    const p = this.player, st = p.stats;
    // verzögerte Aktionen
    for (let i = this.delayed.length - 1; i >= 0; i--) { const d = this.delayed[i]; d.t -= dt; if (d.t <= 0) { this.delayed.splice(i, 1); d.fn(); } }

    this.updatePlayer(dt);
    if (this.state !== "play") return;
    this.updateShots(dt);
    this.updateFlow();
    this.updateEnemies(dt);
    this.updateEnemyShots(dt);
    this.updateOrbitals(dt);
    this.updateAllies(dt);
    this.updatePickups(dt);
    this.updateHazards(dt);
    this.updateTelegraphs(dt);
    this.updateParticles(dt);
    this.updateAmbient(dt);
    this.shake = Math.max(0, (this.shake || 0) - dt * 30);
    if (this.banner) { this.banner.t += dt; if (this.banner.t > this.banner.dur) this.banner = null; }

    // Raum geschafft?
    if (!this.room.cleared && this.enemies.length === 0) this.clearRoom();
    // Falltür
    if (this.room.trapdoor && dist(p, this.room.trapdoor) < 24) {
      this.state = "descend"; this.stateT = 0; sfx("descend"); this.run.floorsCleared++;
    }
  }

  // ---------------------------------------------------------------- Spieler
  updatePlayer(dt) {
    const p = this.player, st = p.stats;
    p.inv = Math.max(0, p.inv - dt); p.flash = Math.max(0, p.flash - dt);
    if (this.debug.has("god")) p.inv = Math.max(p.inv, 0.05);
    p.attack = Math.max(0, p.attack - dt * 5); p.fireCd -= dt;
    p.rageT = Math.max(0, p.rageT - dt); p.slowT = Math.max(0, p.slowT - dt); p.rootT = Math.max(0, p.rootT - dt);
    const mv = this.botInput ? this.botInput.move : moveVector();
    let speed = st.speed + (p.rageT > 0 ? 60 : 0);
    if (p.slowT > 0) speed *= 0.45;
    if (p.rootT > 0) speed = 0;
    p.vx = lerp(p.vx, mv.x * speed, Math.min(1, dt * 14));
    p.vy = lerp(p.vy, mv.y * speed, Math.min(1, dt * 14));
    // Türhilfe: zur Türmitte schieben
    const assist = (cond, axis, target) => { if (cond) p[axis] += (target - p[axis]) * Math.min(1, dt * 12); };
    assist(mv.y < -0.5 && p.y < IN_Y0 + 20 && Math.abs(p.x - ROOM_W / 2) < 26 && this.room.doors.n, "x", ROOM_W / 2);
    assist(mv.y > 0.5 && p.y > IN_Y1 - 20 && Math.abs(p.x - ROOM_W / 2) < 26 && this.room.doors.s, "x", ROOM_W / 2);
    assist(mv.x < -0.5 && p.x < IN_X0 + 20 && Math.abs(p.y - ROOM_H / 2) < 26 && this.room.doors.w, "y", ROOM_H / 2);
    assist(mv.x > 0.5 && p.x > IN_X1 - 20 && Math.abs(p.y - ROOM_H / 2) < 26 && this.room.doors.e, "y", ROOM_H / 2);
    p.r = 13 * st.size;
    this.bumpLocked = null;
    this.moveEntity(p, p.vx * dt, p.vy * dt);
    if (this.bumpLocked) {
      if (this.run.keys > 0) {
        const d = this.bumpLocked, door = this.room.doors[d];
        this.run.keys--; door.locked = false; door.to.doors[OPP[d]].locked = false; sfx("key");
        this.text(p.x, p.y - 50, "Aufgeschlossen", "#f2d36a");
      } else if (!this.lockMsgT || this.time - this.lockMsgT > 2) { this.lockMsgT = this.time; this.text(p.x, p.y - 50, "Verschlossen – Schlüssel nötig", "#f2d36a", 12); }
    }
    p.moving = Math.hypot(p.vx, p.vy) > 20;
    if (p.moving) { p.walk += dt * 13; p.idleT = 0; } else p.idleT += dt;
    p.trail.push({ x: p.x, y: p.y }); if (p.trail.length > 60) p.trail.shift();

    // Hiebe
    const sd = this.botInput ? this.botInput.shoot : shootDir();
    if (sd) { p.dir = sd; p.idleT = 0; }
    else if (p.moving) p.dir = Math.abs(p.vx) > Math.abs(p.vy) ? (p.vx > 0 ? "right" : "left") : (p.vy > 0 ? "down" : "up");
    if (sd && p.fireCd <= 0) this.fire(sd);

    // Aktives Item
    if ((wasPressed(" ", "e", "shift") || this.botInput?.active) && p.active) this.useActive();

    // Dornen-Kacheln
    const c = Math.floor((p.x - IN_X0) / TILE), r = Math.floor((p.y - IN_Y0) / TILE);
    if (this.room.grid[r]?.[c] === "T") this.hurtPlayer(1, "Dornen");

    // Raumwechsel
    let dir = null;
    if (p.y < IN_Y0 - 16) dir = "n"; else if (p.y > IN_Y1 + 16) dir = "s"; else if (p.x < IN_X0 - 16) dir = "w"; else if (p.x > IN_X1 + 16) dir = "e";
    if (dir && this.room.doors[dir]) { this.trans = { t: 0, dur: 0.36, to: this.room.doors[dir].to, dir }; sfx("door"); }
  }

  fire(dir) {
    const p = this.player, st = p.stats;
    p.fireCd = st.fireDelay * (p.rageT > 0 ? 0.55 : 1);
    p.attack = 1; p.attackDir = dir; p.shotCount++;
    const [dx, dy] = DIRV[dir];
    const base = Math.atan2(dy, dx), n = st.multishot;
    const howl = st.howl && p.shotCount % 6 === 0;
    for (let i = 0; i < n; i++) {
      const a = base + (i - (n - 1) / 2) * 0.16;
      this.spawnShot(p.x + dx * 12, p.y + dy * 6, a, { howl });
    }
    sfx(howl ? "roar" : "swipe");
    for (const cub of this.cubs || []) cub.wantShoot = true;
  }

  spawnShot(x, y, a, o = {}) {
    const p = this.player, st = p.stats;
    const spd = st.shotSpeed * (o.speedMult || 1);
    let dmg = st.damage * st.dmgMult * (1 + this.run.wildness / 200) * (p.rageT > 0 ? 2 : 1) * (o.dmgMult || 1);
    if (st.bloodlust && p.hp <= 2) dmg *= 1.5;
    if (o.howl) dmg *= 2.5;
    this.shots.push({
      x, y, vx: Math.cos(a) * spd + p.vx * 0.3 * (o.inherit ?? 1), vy: Math.sin(a) * spd + p.vy * 0.3 * (o.inherit ?? 1),
      r: (o.r || 8) * st.shotSize * (o.howl ? 2 : 1) * clamp(0.85 + dmg / 25, 0.9, 1.6), dmg, traveled: 0, range: (o.range || st.range) * (o.howl ? 1.3 : 1),
      pierce: st.pierce || o.howl, homing: st.homing, bounce: st.bounce ? 3 : 0, poison: st.poison, burn: st.burn, slow: st.slow, chain: st.chain,
      split: o.isSplit ? 0 : st.split, boomerang: st.boomerang && !o.isSplit, spectral: st.spectral, hit: new Set(), life: 3, isSplit: o.isSplit,
    });
  }

  useActive() {
    const p = this.player, act = p.active, def = ACTIVES[act.id];
    if (act.charge < def.charge) { if (!this.noChargeT || this.time - this.noChargeT > 1) { this.noChargeT = this.time; this.text(p.x, p.y - 50, "Nicht aufgeladen", "#aaa", 12); } return; }
    act.charge = 0;
    if (act.id === "roar") {
      sfx("roar"); this.shakeIt(8);
      this.particles.push({ type: "ring", x: p.x, y: p.y - 20, r: 10, vr: 520, life: 0.5, max: 0.5, color: "255,255,255" });
      for (const e of this.enemies) { e.stun = e.boss ? 1 : 2.5; this.damageEnemy(e, 8, null); const a = angleTo(p, e); if (!e.boss) this.moveEntity(e, Math.cos(a) * 40, Math.sin(a) * 40); }
      this.eshots = [];
    } else if (act.id === "beehive") {
      sfx("buy");
      for (let i = 0; i < 6; i++) this.allies.push({ type: "bee", x: p.x + rand(-20, 20), y: p.y + rand(-20, 20), life: 9, cd: 0, id: Math.random() * 100 });
    } else if (act.id === "wildheart") {
      p.rageT = 6; this.addWild(5); sfx("bossRoar"); this.shakeIt(5);
    } else if (act.id === "net") {
      sfx("swipe"); this.eshots = [];
      for (const e of this.enemies) e.slowT = 4;
      this.particles.push({ type: "ring", x: p.x, y: p.y - 20, r: 10, vr: 600, life: 0.5, max: 0.5, color: "220,210,170" });
    }
  }

  // ---------------------------------------------------------------- Hiebe
  updateShots(dt) {
    const p = this.player;
    for (let i = this.shots.length - 1; i >= 0; i--) {
      const s = this.shots[i];
      s.life -= dt;
      if (s.homing && !s.returning) {
        let best = null, bd = 280;
        for (const e of this.enemies) { if (e.untargetable || e.spawnT > 0) continue; const d = dist(s, e); if (d < bd) { bd = d; best = e; } }
        if (best) {
          const sp = Math.hypot(s.vx, s.vy), cur = Math.atan2(s.vy, s.vx), want = angleTo(s, best);
          let diff = ((want - cur + Math.PI * 3) % TAU) - Math.PI;
          const na = cur + clamp(diff, -s.homing * dt * 2, s.homing * dt * 2);
          s.vx = Math.cos(na) * sp; s.vy = Math.sin(na) * sp;
        }
      }
      if (s.boomerang && !s.returning && s.traveled > s.range * 0.55) { s.returning = true; s.hit.clear(); }
      if (s.returning) {
        const sp = Math.hypot(s.vx, s.vy), a = angleTo(s, p);
        s.vx = lerp(s.vx, Math.cos(a) * sp, Math.min(1, dt * 6)); s.vy = lerp(s.vy, Math.sin(a) * sp, Math.min(1, dt * 6));
        if (dist(s, p) < 16) { this.shots.splice(i, 1); continue; }
      }
      const nx = s.x + s.vx * dt, ny = s.y + s.vy * dt;
      s.traveled += Math.hypot(s.vx, s.vy) * dt;
      const block = this.shotBlocked(nx, ny, s.spectral);
      if (block) {
        if (block === "urn") this.hitUrn(nx, ny);
        if (s.bounce > 0 && block !== "urn") {
          s.bounce--;
          if (this.shotBlocked(nx, s.y, s.spectral)) s.vx *= -1; else s.vy *= -1;
          if (this.player.stats.chainOnBounce) this.chainFrom(s, s.dmg * 0.6, null);
          sfx("zap");
          continue;
        }
        this.killShot(i, s); continue;
      }
      s.x = nx; s.y = ny;
      if (s.traveled > s.range && !s.returning) { this.killShot(i, s, true); continue; }
      if (s.life <= 0) { this.killShot(i, s, true); continue; }
      for (const e of this.enemies) {
        if (e.untargetable || e.spawnT > 0 || s.hit.has(e)) continue;
        if (Math.hypot(e.x - s.x, e.y - 8 - s.y) < e.r + s.r) {
          s.hit.add(e);
          this.damageEnemy(e, s.dmg, s);
          if (!s.pierce) { this.killShot(i, s); break; }
        }
      }
    }
  }
  killShot(i, s, fizzle = false) {
    this.shots.splice(i, 1);
    this.burst(s.x, s.y - 14, fizzle ? "rgba(255,255,255,0.5)" : "#fff8e0", fizzle ? 4 : 7, fizzle ? 50 : 110, 2);
    if (s.split && !fizzle) {
      const a = Math.atan2(s.vy, s.vx);
      for (let k = 0; k < s.split; k++) this.spawnShot(s.x - Math.cos(a) * 8, s.y - Math.sin(a) * 8, a + Math.PI + (k - (s.split - 1) / 2) * 0.7 + Math.PI, { isSplit: true, dmgMult: 0.5, r: 5, range: 140, inherit: 0 });
    }
  }
  hitUrn(x, y) {
    const c = Math.floor((x - IN_X0) / TILE), r = Math.floor((y - IN_Y0) / TILE);
    const u = this.room.urns.find((u) => u.c === c && u.r === r && u.hp > 0);
    if (!u) return;
    u.hp--; sfx("hit");
    const cx = IN_X0 + c * TILE + TILE / 2, cy = IN_Y0 + r * TILE + TILE / 2;
    this.burst(cx, cy - 10, "#8a5a3a", 5, 90, 2.5);
    if (u.hp <= 0) {
      this.room.grid[r][c] = ".";
      this.burst(cx, cy - 10, "#b0683a", 14, 160, 3);
      if (Math.random() < 0.55 + this.player.stats.luck * 0.08) this.dropPickup(this.rollPickup(), cx, cy + 6);
    }
  }

  // ---------------------------------------------------------------- Gegner
  updateEnemies(dt) {
    const p = this.player;
    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const e = this.enemies[i];
      e.flash = Math.max(0, e.flash - dt);
      if (e.spawnT > 0) { e.spawnT -= dt; continue; }
      e.slowT = Math.max(0, e.slowT - dt);
      // Gift / Feuer
      if (e.poisonT > 0 || e.burnT > 0) {
        e.dotTick -= dt;
        if (e.dotTick <= 0) {
          e.dotTick = 0.5; const base = p.stats.damage;
          if (e.poisonT > 0) { this.damageEnemy(e, base * 0.35, null, "#7ae050"); }
          if (e.burnT > 0) { this.damageEnemy(e, base * 0.45, null, "#ffa030"); this.burst(e.x, e.y - 16, "#ff9030", 3, 40, 2); }
        }
        e.poisonT -= dt; e.burnT -= dt;
        if (e.dead) continue;
      }
      if (e.stun > 0) { e.stun -= dt; continue; }
      const sdt = dt * (e.slowT > 0 ? 0.5 : 1);
      (e.boss ? BOSS_DEFS[e.type] : ENEMY_DEFS[e.type]).update(e, this, sdt);
      // Kontaktschaden
      if (!e.noContact && !e.untargetable && Math.hypot(e.x - p.x, e.y - p.y) < e.r + p.r * 0.75) {
        this.hurtPlayer(e.contact, e.def.name);
        if (p.stats.thorns && !e.boss) this.damageEnemy(e, 8, null);
      }
    }
  }

  damageEnemy(e, dmg, shot, color) {
    if (e.dead || e.untargetable) return;
    const st = this.player.stats;
    let crit = false;
    if (shot && Math.random() < st.crit) { dmg *= 2; crit = true; }
    dmg *= 1 + st.vuln;
    e.hp -= dmg; e.flash = 0.1;
    if (shot) {
      sfx("hit");
      const a = Math.atan2(shot.vy, shot.vx), kb = (e.boss ? 2 : 10) * st.knockback;
      if (!e.boss) this.moveEntity(e, Math.cos(a) * kb, Math.sin(a) * kb);
      this.burst(e.x, e.y - 12, this.floorIndex >= 3 ? "#8a0a10" : "#a01818", Math.round(3 + this.theme.gore * 3), 120, 2.4, 300);
      if (shot.poison) e.poisonT = 3;
      if (shot.burn) e.burnT = 2.2;
      if (shot.slow) e.slowT = 2.5;
      if (shot.chain) this.chainFrom(e, dmg * 0.5, e);
      if (st.lifesteal && Math.random() < st.lifesteal) this.heal(1, true);
      if (crit) this.text(e.x, e.y - 40, "KRIT", "#ffd040", 13);
    }
    if (e.hp <= 0) this.killEnemy(e);
  }

  chainFrom(src, dmg, exclude) {
    let best = null, bd = 160;
    for (const e of this.enemies) { if (e === exclude || e.dead || e.untargetable) continue; const d = dist(src, e); if (d < bd) { bd = d; best = e; } }
    if (!best) return;
    this.particles.push({ type: "bolt", x: src.x, y: src.y - 14, x2: best.x, y2: best.y - 14, life: 0.18, max: 0.18 });
    sfx("zap");
    this.damageEnemy(best, dmg, null, "#e8e070");
  }

  killEnemy(e) {
    if (e.dead) return;
    e.dead = true;
    const idx = this.enemies.indexOf(e); if (idx >= 0) this.enemies.splice(idx, 1);
    this.run.kills++;
    const g = this.theme.gore;
    sfx("kill"); this.shakeIt(e.boss ? 14 : 2 + g * 2);
    this.burst(e.x, e.y - 12, "#7a0a0e", Math.round((8 + 10 * g) * (e.boss ? 4 : 1)), 180 * (e.boss ? 1.5 : 1), 3, 380);
    if (this.floorIndex >= 2) for (let k = 0; k < Math.round(g * 2); k++) this.particles.push({ type: "chunk", x: e.x, y: e.y - 12, vx: rand(-140, 140), vy: rand(-160, -40), life: 0.9, max: 0.9, size: rand(3, 5), grav: 500 });
    this.decal(e.x, e.y, e.boss ? 2.6 : e.r / 12);
    e.def.onDeath?.(e, this);
    const st = this.player.stats;
    if (st.explodeOnDeath && (e.poisonT > 0 || e.burnT > 0)) {
      this.particles.push({ type: "ring", x: e.x, y: e.y - 10, r: 8, vr: 260, life: 0.3, max: 0.3, color: "160,230,80" });
      for (const o of [...this.enemies]) if (dist(o, e) < 80) this.damageEnemy(o, 12, null, "#a0e050");
      sfx("boom");
    }
    if (st.bloodlust) { this.player.killCount++; if (this.player.killCount % 15 === 0) { this.heal(1); this.text(this.player.x, this.player.y - 50, "Blutrausch", "#d01828"); } }
    if (e.boss) { this.onBossDeath(e); return; }
    if (Math.random() < 0.08 + st.luck * 0.03) this.dropPickup(this.rollPickup(), e.x, e.y);
  }

  rollPickup() {
    const l = this.player.stats.luck;
    const r = this.runRng;
    return r.weighted([["shell", 40], ["pearl", 6 + l * 2], ["fish", 12], ["halfFish", 16], ["key", 10 + l]]);
  }

  clearRoom() {
    const room = this.room;
    room.cleared = true;
    sfx("open");
    const act = this.player.active;
    if (act && act.charge < ACTIVES[act.id].charge) { act.charge++; }
    if (room.type === "normal" && Math.random() < 0.55 + this.player.stats.luck * 0.08) {
      this.dropPickup(this.rollPickup(), ROOM_W / 2, ROOM_H / 2);
    }
  }

  onBossDeath(b) {
    this.boss = null;
    this.room.cleared = true;
    this.telegraphs = []; this.eshots = [];
    for (const e of [...this.enemies]) this.killEnemy(e);
    sfx("bossRoar");
    if (this.floorIndex === FLOORS.length - 1) {
      this.later(2.2, () => this.finishGame());
      this.banner = { title: "Der Hunger verstummt…", sub: "", t: 0, dur: 2.2, big: true };
      return;
    }
    const id = this.takeItem("boss");
    this.room.pedestals.push({ x: ROOM_W / 2 - 70, y: ROOM_H / 2 + 10, item: id, kind: "stone" });
    this.room.trapdoor = { x: ROOM_W / 2 + 80, y: ROOM_H / 2 + 10 };
    this.dropPickup("fish", ROOM_W / 2, ROOM_H / 2 + 60);
    this.banner = { title: "Ebene bezwungen", sub: "Die Falltür führt tiefer hinab", t: 0, dur: 3 };
  }
  takeItem(pool) {
    const opts = itemPool(pool, this.run.items.concat(this.reserved || []));
    const id = opts.length ? this.runRng.pick(opts) : "crabclaw";
    (this.reserved = this.reserved || []).push(id);
    return id;
  }

  finishGame() {
    const key = chooseEnding(this.run);
    this.ending = key;
    if (!this.save.endings.includes(key)) this.save.endings.push(key);
    storage.set("baerenfluss", this.save);
    this.state = "ending"; this.stateT = 0;
    stopDrone();
  }

  // ---------------------------------------------------------------- Spieler-Schaden & Heilung
  hurtPlayer(n, source) {
    const p = this.player;
    if (p.inv > 0 || this.state !== "play") return;
    if (Math.random() < p.stats.armor) { p.inv = 0.6; this.text(p.x, p.y - 50, "Abgewehrt", "#c8d0ff"); return; }
    p.hp -= n; p.inv = 1.1; p.flash = 0.15;
    sfx("hurt"); this.shakeIt(9);
    this.burst(p.x, p.y - 20, "#a01818", 10, 140, 2.5, 300);
    if (p.stats.thorns) for (const e of this.enemies) if (dist(e, p) < 90 && !e.untargetable) this.damageEnemy(e, 10, null, "#e8dcc0");
    if (p.hp <= 0) {
      p.hp = 0; this.state = "dead"; this.stateT = 0; this.deathBy = source;
      this.save.best = Math.max(this.save.best, this.floorIndex + 1); storage.set("baerenfluss", this.save);
      stopDrone(); sfx("bossRoar");
    }
  }
  heal(n, quiet) {
    const p = this.player;
    const before = p.hp; p.hp = Math.min(p.stats.maxHp, p.hp + n);
    if (p.hp > before && !quiet) sfx("heal");
    return p.hp > before;
  }
  addWild(n) {
    this.run.wildness = clamp(this.run.wildness + n, 0, 100);
  }

  // ---------------------------------------------------------------- Items
  giveItem(id, silent = false) {
    const it = ITEMS[id];
    this.run.items.push(id);
    it.apply(this.player.stats, this);
    if (it.wild) this.addWild(it.wild);
    this.player.hp = Math.min(this.player.hp, this.player.stats.maxHp);
    if (!silent) { this.banner = { title: it.name, sub: it.desc, t: 0, dur: 2.6, item: id, dark: !!it.dark }; sfx(it.dark ? "dark" : "item"); }
    for (const syn of SYNERGIES) {
      if (this.run.synergies.includes(syn.id)) continue;
      if (syn.needs.every((n) => this.run.items.includes(n))) {
        this.run.synergies.push(syn.id);
        syn.apply(this.player.stats, this);
        if (syn.wild) this.addWild(syn.wild);
        if (!silent) this.later(1.4, () => { this.banner = { title: "Synergie: " + syn.name, sub: syn.needs.map((n) => ITEMS[n].name).join(" + "), t: 0, dur: 2.8, synergy: true }; sfx("synergy"); });
      }
    }
    this.syncFamiliars();
  }
  syncFamiliars() {
    const st = this.player.stats;
    this.cubs = this.cubs || [];
    while (this.cubs.length < st.cubs) this.cubs.push({ x: this.player.x, y: this.player.y, cd: 0, dir: "down", attack: 0 });
  }

  // ---------------------------------------------------------------- Begleiter & Orbitale
  updateOrbitals(dt) {
    const p = this.player, st = p.stats;
    this.orbitals = [];
    const nf = st.fireflies;
    for (let i = 0; i < nf; i++) { const a = this.time * 2.6 + (i / nf) * TAU; this.orbitals.push({ kind: "firefly", x: p.x + Math.cos(a) * 38, y: p.y - 4 + Math.sin(a) * 30, r: 6 }); }
    for (let i = 0; i < st.boneChain * 3; i++) { const a = -this.time * 1.8 + (i / (st.boneChain * 3)) * TAU; this.orbitals.push({ kind: "bone", x: p.x + Math.cos(a) * 52, y: p.y - 4 + Math.sin(a) * 40, r: 9, a }); }
    for (const o of this.orbitals) {
      for (let i = this.eshots.length - 1; i >= 0; i--) { const s = this.eshots[i]; if (Math.hypot(s.x - o.x, s.y - o.y) < s.r + o.r) { this.eshots.splice(i, 1); this.burst(s.x, s.y - 12, "#ffe", 4, 60, 1.5); } }
      if (o.kind === "firefly") for (const e of this.enemies) {
        if (e.untargetable || e.spawnT > 0) continue;
        if (Math.hypot(e.x - o.x, e.y - o.y) < e.r + o.r) { e.ffT = (e.ffT || 0) - dt; if (e.ffT <= 0) { e.ffT = 0.25; this.damageEnemy(e, st.fireflyDmg, null, "#f8f080"); } }
      }
    }
    // Bärenjunge folgen der Spur
    (this.cubs || []).forEach((cub, i) => {
      const tp = p.trail[Math.max(0, p.trail.length - 14 - i * 12)] || p;
      cub.x = lerp(cub.x, tp.x, Math.min(1, dt * 8)); cub.y = lerp(cub.y, tp.y, Math.min(1, dt * 8));
      cub.cd -= dt; cub.attack = Math.max(0, cub.attack - dt * 4);
      if (cub.wantShoot && cub.cd <= 0) {
        let best = null, bd = 400;
        for (const e of this.enemies) { if (e.untargetable || e.spawnT > 0) continue; const d = dist(cub, e); if (d < bd) { bd = d; best = e; } }
        if (best) {
          const a = angleTo(cub, best);
          cub.dir = Math.abs(Math.cos(a)) > Math.abs(Math.sin(a)) ? (Math.cos(a) > 0 ? "right" : "left") : (Math.sin(a) > 0 ? "down" : "up");
          for (let k = 0; k < st.cubShots; k++) this.spawnShot(cub.x, cub.y, a + (k - (st.cubShots - 1) / 2) * 0.25, { dmgMult: 0.45, r: 5, inherit: 0 });
          cub.cd = 0.7; cub.attack = 1;
        }
        cub.wantShoot = false;
      }
    });
  }
  updateAllies(dt) {
    for (let i = this.allies.length - 1; i >= 0; i--) {
      const b = this.allies[i]; b.life -= dt; b.cd -= dt;
      if (b.life <= 0) { this.allies.splice(i, 1); continue; }
      let best = null, bd = 1e9;
      for (const e of this.enemies) { if (e.untargetable || e.spawnT > 0) continue; const d = dist(b, e); if (d < bd) { bd = d; best = e; } }
      const tgt = best || this.player;
      const a = angleTo(b, tgt) + Math.sin(this.time * 9 + b.id) * 0.6;
      b.x += Math.cos(a) * 190 * dt; b.y += Math.sin(a) * 190 * dt;
      if (best && bd < best.r + 6 && b.cd <= 0) { b.cd = 0.45; this.damageEnemy(best, 4, null, "#f2c32a"); }
    }
  }

  // ---------------------------------------------------------------- Gegner-Geschosse
  updateEnemyShots(dt) {
    const p = this.player;
    for (let i = this.eshots.length - 1; i >= 0; i--) {
      const s = this.eshots[i];
      s.life -= dt;
      if (s.decel) { s.vx *= 1 - s.decel * dt; s.vy *= 1 - s.decel * dt; }
      if (s.homing) {
        const sp = Math.hypot(s.vx, s.vy), cur = Math.atan2(s.vy, s.vx), want = angleTo(s, p);
        const diff = ((want - cur + Math.PI * 3) % TAU) - Math.PI, na = cur + clamp(diff, -s.homing * dt, s.homing * dt);
        s.vx = Math.cos(na) * sp; s.vy = Math.sin(na) * sp;
      }
      s.x += s.vx * dt; s.y += s.vy * dt;
      if (s.life <= 0 || this.shotBlocked(s.x, s.y, false)) { this.eshots.splice(i, 1); this.burst(s.x, s.y - s.h, s.kind === "bubble" ? "#cfeaff" : "#7a0a10", 5, 70, 2); continue; }
      if (Math.hypot(s.x - p.x, s.y - p.y + 8) < s.r + 9 * p.stats.size) {
        this.eshots.splice(i, 1);
        if (s.net) { if (p.inv <= 0) { p.slowT = 2.4; this.text(p.x, p.y - 50, "Gefangen!", "#e8dcb0"); sfx("hit"); } }
        else this.hurtPlayer(s.dmg, "Geschoss");
      }
    }
  }

  updatePickups(dt) {
    const p = this.player, st = p.stats;
    for (const k of this.pickups) {
      if (k.taken) continue;
      k.vz = (k.vz || 0) - 500 * dt; k.z = Math.max(0, (k.z || 0) + k.vz * dt); if (k.z === 0) k.vz = 0;
      k.vx *= 1 - Math.min(1, dt * 5); k.vy *= 1 - Math.min(1, dt * 5);
      if (st.magnet && ["shell", "pearl", "key"].includes(k.kind)) { const a = angleTo(k, p), d = dist(k, p); if (d < 220) { k.vx += Math.cos(a) * 900 * dt; k.vy += Math.sin(a) * 900 * dt; } }
      const e = { x: k.x, y: k.y, r: 6 };
      this.moveEntity(e, k.vx * dt, k.vy * dt); k.x = e.x; k.y = e.y;
      if (dist(k, p) < 22) this.collect(k);
    }
    this.pickups = this.pickups.filter((k) => !k.taken);
    // Podeste / Shop
    for (const pd of this.room.pedestals || []) {
      if (pd.taken || dist(pd, p) > 26) continue;
      if (pd.price) {
        if (this.run.shells < pd.price) { if (!pd.msgT || this.time - pd.msgT > 1.5) { pd.msgT = this.time; this.text(pd.x, pd.y - 60, "Zu wenig Muscheln", "#e8a090", 12); } continue; }
        if (pd.pickup === "fish" && p.hp >= st.maxHp) continue;
        this.run.shells -= pd.price; sfx("buy");
      }
      if (pd.hearts) {
        if (st.maxHp <= pd.hearts * 2) { if (!pd.msgT || this.time - pd.msgT > 1.5) { pd.msgT = this.time; this.text(pd.x, pd.y - 60, "Dein Herz reicht nicht…", "#ff4060", 12); } continue; }
        st.maxHp -= pd.hearts * 2; p.hp = Math.min(p.hp, st.maxHp);
        this.burst(p.x, p.y - 20, "#c01020", 20, 160, 3);
      }
      pd.taken = true;
      if (pd.item) this.giveItem(pd.item);
      if (pd.pickup) this.collect({ kind: pd.pickup });
      if (this.room.type === "shrine") for (const o of this.room.pedestals) o.taken = true;
    }
    // Begegnung
    const enc = this.room.enc;
    if (enc && !this.room.npcState) {
      for (const side of ["left", "right"]) {
        const pad = { x: side === "left" ? 230 : 490, y: 300 };
        if (dist(pad, p) < 26) this.chooseEncounter(side);
      }
    }
  }

  collect(k) {
    const p = this.player, st = p.stats;
    if ((k.kind === "fish" || k.kind === "halfFish") && p.hp >= st.maxHp) return;
    k.taken = true;
    if (k.kind === "shell") { this.run.shells++; sfx("coin"); }
    if (k.kind === "pearl") { this.run.shells += 5; sfx("coin"); this.text(p.x, p.y - 50, "+5", "#f4f0ec"); }
    if (k.kind === "fish") { this.heal(2); }
    if (k.kind === "halfFish") { this.heal(1); }
    if (k.kind === "key") { this.run.keys++; sfx("key"); }
    if (k.kind === "goldFish") { this.heal(99); }
  }

  chooseEncounter(side) {
    const room = this.room, enc = room.enc, ch = enc[side], p = this.player, st = p.stats, run = this.run;
    room.npcState = ch.effect;
    run.choices.push(ch.effect);
    switch (ch.effect) {
      case "compassion": run.compassion++; st.luck += 1; sfx("heal"); break;
      case "takeFish": this.heal(99); this.addWild(12); sfx("dark"); break;
      case "freeWolf": p.hp = Math.max(1, p.hp - 1); run.compassion++; run.keys++; sfx("hurt"); break;
      case "devour": this.heal(99); st.damage += 0.7; this.addWild(25); sfx("kill"); this.decal(360, 190, 2.2); this.shakeIt(8); break;
      case "memory": run.memories++; run.compassion++; st.maxHp += 2; this.heal(2); sfx("synergy"); break;
      case "darkGift": this.addWild(10); room.pedestals.push({ x: 360, y: 200, item: "blackhoney", kind: "dark" }); sfx("dark"); break;
      case "freeCages": p.hp = Math.max(1, p.hp - 2); run.compassion++; sfx("door"); break;
      case "leaveCages": run.shells += 15; this.addWild(10); sfx("coin"); break;
    }
    this.banner = { title: ch.label, sub: enc.after[ch.effect], t: 0, dur: 4.5, story: true };
  }

  updateHazards(dt) {
    const p = this.player;
    for (const h of this.hazards) {
      h.t += dt;
      if (h.kind === "trap" && h.armed && h.t > 0.6 && dist(h, p) < 16) {
        h.armed = false; p.rootT = 0.8; this.hurtPlayer(2, "Bärenfalle"); sfx("boom");
      }
    }
    this.hazards = this.hazards.filter((h) => h.t < 14);
  }

  updateTelegraphs(dt) {
    const p = this.player;
    for (const tg of this.telegraphs) {
      tg.t += dt;
      if (tg.follow) { tg.x = tg.follow.x; tg.y = tg.follow.y - 18; tg.angle = tg.follow.aim ?? tg.angle; }
      if (tg.strike && tg.t >= tg.dur && tg.t < tg.dur + tg.strikeDur) {
        if (!tg.shook) { tg.shook = true; this.shakeIt(10); sfx("boom"); }
        const dx = Math.cos(tg.angle), dy = Math.sin(tg.angle), rx = p.x - tg.x, ry = p.y - 10 - tg.y;
        const along = rx * dx + ry * dy, perp = Math.abs(-rx * dy + ry * dx);
        if (along > 0 && along < tg.len && perp < tg.w / 2 + 8) this.hurtPlayer(tg.strike, "Tentakel");
      }
    }
    this.telegraphs = this.telegraphs.filter((tg) => tg.t < tg.dur + (tg.strikeDur || 0) + 0.15);
  }

  updateParticles(dt) {
    for (const q of this.particles || []) {
      q.life -= dt;
      if (q.type === "ring") q.r += q.vr * dt;
      q.x += (q.vx || 0) * dt; q.y += (q.vy || 0) * dt;
      if (q.grav) q.vy += q.grav * dt;
      if (q.type === "dot" || q.type === "chunk") { q.vx *= 1 - dt * 3; if (!q.grav) q.vy *= 1 - dt * 3; }
    }
    if (this.particles) this.particles = this.particles.filter((q) => q.life > 0);
  }

  updateAmbient(dt) {
    const kind = this.state === "title" ? "pollen" : this.theme?.particles;
    if (!kind) return;
    if (this.ambient.length < 40 && Math.random() < dt * 14) {
      const a = { kind, x: rand(0, ROOM_W), y: rand(-20, ROOM_H), vx: rand(-10, 10), vy: rand(-6, 6), life: rand(4, 9), t: 0, s: rand(1, 2.5), rot: rand(0, TAU) };
      if (kind === "leaves") { a.y = -10; a.vy = rand(20, 40); a.vx = rand(-20, 20); }
      if (kind === "drip") { a.y = rand(IN_Y0, IN_Y1); a.x = rand(IN_X0, IN_X1); a.vx = 0; a.vy = 0; a.life = 0.8; }
      if (kind === "ash") { a.vy = rand(10, 30); }
      if (kind === "spores") { a.vy = rand(-20, -5); }
      this.ambient.push(a);
    }
    for (const a of this.ambient) { a.t += dt; a.x += a.vx * dt + Math.sin(a.t * 2 + a.rot) * 6 * dt; a.y += a.vy * dt; a.rot += dt; }
    this.ambient = this.ambient.filter((a) => a.t < a.life);
  }

  // ================================================================ RENDER
  render() {
    const ctx = this.ctx, v = this.view, d = this.dpr;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = "#07060a"; ctx.fillRect(0, 0, this.cv.width, this.cv.height);
    ctx.setTransform(v.scale * d, 0, 0, v.scale * d, v.ox * d, v.oy * d);
    const s = this.state;
    if (s === "title") this.drawTitle(ctx);
    else if (s === "story") this.drawStory(ctx);
    else if (s === "ending") this.drawEnding(ctx);
    else {
      this.drawWorld(ctx);
      this.drawHUD(ctx);
      if (s === "pause") this.drawPause(ctx);
      if (s === "dead") this.drawDead(ctx);
      if (s === "bossIntro") this.drawBossIntro(ctx);
      if (s === "descend") { ctx.fillStyle = `rgba(0,0,0,${Math.min(1, this.stateT / 1.4)})`; ctx.fillRect(0, 0, VIEW_W, VIEW_H); }
    }
    ctx.setTransform(d, 0, 0, d, 0, 0);
    if (touch.enabled && (s === "play" || s === "pause")) this.drawTouch(ctx);
  }

  drawWorld(ctx) {
    const t = this.time, p = this.player, th = this.theme;
    ctx.save();
    ctx.beginPath(); ctx.rect(0, HUD_H, ROOM_W, ROOM_H); ctx.clip();
    const sh = this.shake || 0;
    ctx.translate(rand(-sh, sh) * 0.5, HUD_H + rand(-sh, sh) * 0.5);
    ctx.drawImage(this.bg, 0, 0, ROOM_W, ROOM_H);
    ctx.drawImage(this.decalCv, 0, 0, ROOM_W, ROOM_H);
    // Türen
    for (const dname of Object.keys(this.room.doors)) {
      const door = this.room.doors[dname];
      A.drawDoor(ctx, dname, { open: this.room.cleared && !door.locked, locked: door.locked, type: door.type }, th, t);
    }
    if (this.floorIndex === 0 && this.room.type === "start") this.drawControlsHint(ctx);
    if (this.room.trapdoor) A.drawTrapdoor(ctx, this.room.trapdoor.x, this.room.trapdoor.y, t, th);
    for (const h of this.hazards) if (h.kind === "trap") A.drawTrap(ctx, h.x, h.y, h.armed, t);
    this.drawTelegraphs(ctx);
    // Begegnungs-Felder
    const enc = this.room.enc;
    if (enc && !this.room.npcState) for (const side of ["left", "right"]) {
      const x = side === "left" ? 230 : 490, y = 300, col = side === "left" ? "120,190,255" : "255,70,70";
      ctx.fillStyle = `rgba(${col},${0.18 + 0.08 * Math.sin(t * 3)})`; ctx.beginPath(); ctx.ellipse(x, y, 30, 14, 0, 0, TAU); ctx.fill();
      ctx.strokeStyle = `rgba(${col},0.8)`; ctx.lineWidth = 2; ctx.stroke();
    }

    // sortierte Objekte
    const list = [];
    for (const u of this.room.urns) if (u.hp > 0) { const x = IN_X0 + u.c * TILE + TILE / 2, y = IN_Y0 + u.r * TILE + TILE / 2 + 14; list.push({ y, f: () => A.drawUrn(ctx, x, y, u.hp, th) }); }
    for (const pd of this.room.pedestals || []) {
      list.push({ y: pd.y, f: () => {
        A.drawPedestal(ctx, pd.x, pd.y, th, pd.kind);
        if (pd.taken) return;
        const bob = Math.sin(t * 2.5 + pd.x) * 3;
        ctx.save(); ctx.fillStyle = A_glow(ctx, pd.x, pd.y - 40, pd.kind === "dark" ? "255,40,60" : "255,240,180"); ctx.fillRect(pd.x - 40, pd.y - 80, 80, 80); ctx.restore();
        if (pd.item) A.drawItemIcon(ctx, pd.item, pd.x, pd.y - 38 + bob, 1.15, t);
        if (pd.pickup) A.drawPickup(ctx, { kind: pd.pickup, x: pd.x, y: pd.y - 22 + bob, id: 0 }, t);
        if (pd.price || pd.hearts) {
          ctx.font = "bold 13px 'Alegreya Sans', system-ui"; ctx.textAlign = "center";
          if (pd.price) { A.drawShell(ctx, pd.x - 12, pd.y + 16, 0.8); ctx.fillStyle = this.run.shells >= pd.price ? "#fff" : "#e88"; ctx.fillText(pd.price, pd.x + 6, pd.y + 21); }
          if (pd.hearts) { for (let k = 0; k < pd.hearts; k++) A.drawHeart(ctx, pd.x - (pd.hearts - 1) * 9 + k * 18, pd.y + 16, 0.9, 1); }
        }
      } });
    }
    if (enc) list.push({ y: 180, f: () => A.drawNPC(ctx, enc.npc, 360, 180, t, this.room.npcState) });
    for (const k of this.pickups) list.push({ y: k.y, f: () => A.drawPickup(ctx, k, t) });
    for (const e of this.enemies) list.push({ y: e.y + (e.flying ? 20 : 0), f: () => (e.boss ? A.drawBoss(ctx, e, t) : A.drawEnemy(ctx, e, t)) });
    for (const c of this.cubs || []) list.push({ y: c.y, f: () => A.drawBear(ctx, c.x, c.y, { dir: c.dir, moving: Math.hypot(p.vx, p.vy) > 20, walk: p.walk, t, scale: 0.55, attack: c.attack, attackDir: c.dir }) });
    for (const b of this.allies) list.push({ y: b.y + 30, f: () => A.drawEnemy(ctx, { type: "bee", x: b.x, y: b.y, id: b.id, flash: 0 }, t) });
    if (this.state !== "dead" || this.stateT < 0.1) list.push({ y: p.y, f: () => {
      if (p.inv > 0 && Math.floor(t * 20) % 2 === 0 && this.state === "play") return;
      A.drawBear(ctx, p.x, p.y, { dir: p.dir, moving: p.moving, walk: p.walk, t, attack: p.attack, attackDir: p.attackDir, flash: p.flash, wild: this.run.wildness / 100, scale: p.stats.size, rage: p.rageT > 0, holdFish: p.idleT > 2.5 });
      if (p.slowT > 0) A.drawNet(ctx, p.x, p.y - 22, 22, t);
    } });
    list.sort((a, b) => a.y - b.y);
    for (const o of list) o.f();

    for (const s of this.shots) A.drawClawShot(ctx, s, t);
    for (const s of this.eshots) A.drawEnemyShot(ctx, s, t);
    for (const o of this.orbitals || []) {
      if (o.kind === "firefly") { ctx.fillStyle = A_glow(ctx, o.x, o.y - 16, "250,240,140"); ctx.fillRect(o.x - 40, o.y - 56, 80, 80); ctx.fillStyle = "#fffbc0"; ctx.beginPath(); ctx.arc(o.x, o.y - 16, 3.2, 0, TAU); ctx.fill(); }
      else A.paintBone(ctx, o.x, o.y - 14, o.a + Math.PI / 2, 1.1);
    }
    this.drawParticles(ctx);
    this.drawAmbient(ctx);
    this.drawLighting(ctx);
    // Texte über dem Licht
    for (const q of this.particles) if (q.type === "text") {
      ctx.globalAlpha = clamp(q.life / q.max * 1.5, 0, 1);
      ctx.font = `bold ${q.size}px 'Alegreya Sans', system-ui`; ctx.textAlign = "center";
      ctx.lineWidth = 3; ctx.strokeStyle = "rgba(0,0,0,0.7)"; ctx.strokeText(q.str, q.x, q.y); ctx.fillStyle = q.color; ctx.fillText(q.str, q.x, q.y);
      ctx.globalAlpha = 1;
    }
    if (enc && !this.room.npcState) {
      for (const side of ["left", "right"]) {
        const x = side === "left" ? 230 : 490, y = 300;
        ctx.fillStyle = "#fff"; ctx.font = "bold 15px 'Cinzel', Georgia, serif"; ctx.textAlign = "center"; ctx.fillText(enc[side].label, x, y + 36);
        ctx.font = "12px 'Alegreya Sans', system-ui, sans-serif"; ctx.fillStyle = "rgba(255,255,255,0.8)";
        this.wrapText(ctx, enc[side].desc, x, y + 54, 200, 15);
      }
      ctx.fillStyle = "rgba(0,0,0,0.6)"; ctx.fillRect(IN_X0 + 20, IN_Y0 + 6, ROOM_W - 2 * IN_X0 - 40, 44);
      ctx.fillStyle = "#e8e0d0"; ctx.font = "italic 14px 'Alegreya Sans', system-ui"; ctx.textAlign = "center";
      this.wrapText(ctx, enc.text, ROOM_W / 2, IN_Y0 + 24, ROOM_W - 160, 17);
    }
    if (this.room.type === "shrine" && !this.room.shrineSeen) {
      ctx.fillStyle = "rgba(255,60,80,0.85)"; ctx.font = "italic 14px 'Alegreya Sans', system-ui"; ctx.textAlign = "center";
      ctx.fillText("Ein dunkler Schrein. Kraft – gegen ein Stück deines Herzens.", ROOM_W / 2, IN_Y0 + 30);
    }
    if (this.boss && this.state !== "bossIntro") this.drawBossBar(ctx);
    this.drawBanner(ctx);
    if (this.trans) { const k = this.trans.t / this.trans.dur; ctx.fillStyle = `rgba(0,0,0,${1 - Math.abs(k * 2 - 1)})`; ctx.fillRect(0, 0, ROOM_W, ROOM_H); }
    ctx.restore();
  }

  drawControlsHint(ctx) {
    ctx.save(); ctx.globalAlpha = 0.55; ctx.fillStyle = "#1a2410"; ctx.textAlign = "center";
    ctx.font = "bold 15px 'Alegreya Sans', system-ui";
    if (touch.enabled) { ctx.fillText("Linker Daumen: laufen   ·   Rechter Daumen: Prankenhieb", ROOM_W / 2, 150); }
    else {
      ctx.fillText("WASD laufen   ·   Pfeiltasten Prankenhieb", ROOM_W / 2, 140);
      ctx.fillText("Leertaste: aktives Item   ·   Esc: Pause   ·   M: Ton", ROOM_W / 2, 164);
    }
    ctx.restore();
  }

  drawTelegraphs(ctx) {
    for (const tg of this.telegraphs) {
      const striking = tg.strike && tg.t >= tg.dur;
      const k = Math.min(1, tg.t / tg.dur);
      ctx.save(); ctx.translate(tg.x, tg.y); ctx.rotate(tg.angle ?? 0);
      if (striking) {
        const g = ctx.createLinearGradient(0, -tg.w / 2, 0, tg.w / 2);
        g.addColorStop(0, "#3a0408"); g.addColorStop(0.5, "#b02030"); g.addColorStop(1, "#3a0408");
        ctx.fillStyle = g; ctx.fillRect(0, -tg.w / 2, tg.len, tg.w);
        for (let x = 20; x < tg.len; x += 26) { ctx.fillStyle = "#e8dcc4"; ctx.beginPath(); ctx.moveTo(x, -tg.w / 2); ctx.lineTo(x + 6, -tg.w / 2 - 8); ctx.lineTo(x + 12, -tg.w / 2); ctx.fill(); }
      } else {
        ctx.fillStyle = `rgba(${tg.color},${0.08 + 0.22 * k})`; ctx.fillRect(0, -tg.w / 2, tg.len, tg.w);
        ctx.strokeStyle = `rgba(${tg.color},${0.3 + 0.5 * k})`; ctx.lineWidth = 1.5; ctx.strokeRect(0, -tg.w / 2, tg.len, tg.w);
      }
      ctx.restore();
    }
  }

  drawParticles(ctx) {
    for (const q of this.particles) {
      const a = clamp(q.life / q.max, 0, 1);
      if (q.type === "dot") { ctx.globalAlpha = a; ctx.fillStyle = q.color; ctx.beginPath(); ctx.arc(q.x, q.y, q.size * (0.5 + a * 0.5), 0, TAU); ctx.fill(); }
      else if (q.type === "chunk") { ctx.globalAlpha = a; ctx.fillStyle = "#5a0a0e"; ctx.fillRect(q.x - q.size / 2, q.y - q.size / 2, q.size, q.size * 0.8); ctx.fillStyle = "#c8b8a0"; ctx.fillRect(q.x - 1, q.y - 1, 2, 2); }
      else if (q.type === "ring") { ctx.globalAlpha = a; ctx.strokeStyle = `rgba(${q.color},${a})`; ctx.lineWidth = 4 * a + 1; ctx.beginPath(); ctx.arc(q.x, q.y, q.r, 0, TAU); ctx.stroke(); }
      else if (q.type === "bolt") {
        ctx.globalAlpha = a; ctx.strokeStyle = "#fff8a0"; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(q.x, q.y);
        for (let i = 1; i < 6; i++) { const k = i / 6; ctx.lineTo(lerp(q.x, q.x2, k) + rand(-8, 8), lerp(q.y, q.y2, k) + rand(-8, 8)); }
        ctx.lineTo(q.x2, q.y2); ctx.stroke();
      }
    }
    ctx.globalAlpha = 1;
  }

  drawAmbient(ctx) {
    for (const a of this.ambient) {
      const al = Math.min(1, a.t, (a.life - a.t)) * 0.8;
      ctx.globalAlpha = Math.max(0, al);
      if (a.kind === "pollen") { ctx.fillStyle = "#fff6c0"; ctx.beginPath(); ctx.arc(a.x, a.y, a.s, 0, TAU); ctx.fill(); }
      else if (a.kind === "leaves") { ctx.save(); ctx.translate(a.x, a.y); ctx.rotate(a.rot); ctx.fillStyle = "#7a5a2c"; ctx.beginPath(); ctx.ellipse(0, 0, 5, 2.4, 0, 0, TAU); ctx.fill(); ctx.restore(); }
      else if (a.kind === "drip") { const k = a.t / a.life; ctx.strokeStyle = "rgba(170,210,240,0.6)"; ctx.beginPath(); ctx.ellipse(a.x, a.y, 3 + k * 12, 1.5 + k * 5, 0, 0, TAU); ctx.lineWidth = 1.2; ctx.stroke(); }
      else if (a.kind === "ash") { ctx.fillStyle = "#b8b0a8"; ctx.fillRect(a.x, a.y, a.s * 1.4, a.s); }
      else if (a.kind === "spores") { ctx.fillStyle = "#ff6070"; ctx.beginPath(); ctx.arc(a.x, a.y, a.s, 0, TAU); ctx.fill(); }
    }
    ctx.globalAlpha = 1;
  }

  drawLighting(ctx) {
    const th = this.theme, p = this.player;
    let dark = th.darkness;
    if (this.boss?.type === "hunger" && this.boss.phase2) dark = Math.min(0.9, dark + 0.1);
    if (dark > 0.02) {
      const l = this.lctx, S = 0.5;
      l.setTransform(1, 0, 0, 1, 0, 0);
      l.globalCompositeOperation = "source-over";
      l.clearRect(0, 0, this.light.width, this.light.height);
      l.fillStyle = `rgba(4,3,8,${dark})`; l.fillRect(0, 0, this.light.width, this.light.height);
      l.globalCompositeOperation = "destination-out";
      const hole = (x, y, r, a = 1) => {
        const g = l.createRadialGradient(x * S, y * S, 0, x * S, y * S, r * S);
        g.addColorStop(0, `rgba(0,0,0,${a})`); g.addColorStop(0.55, `rgba(0,0,0,${a * 0.7})`); g.addColorStop(1, "rgba(0,0,0,0)");
        l.fillStyle = g; l.fillRect((x - r) * S, (y - r) * S, r * 2 * S, r * 2 * S);
      };
      const flick = 1 + Math.sin(this.time * 9) * 0.02 + Math.sin(this.time * 23) * 0.015;
      hole(p.x, p.y - 20, (th.lightRadius + p.stats.lightBonus) * flick);
      for (const s of this.shots) hole(s.x, s.y - 14, 50, 0.6);
      for (const o of this.orbitals || []) if (o.kind === "firefly") hole(o.x, o.y - 16, 70, 0.8);
      for (const L of this.room.lights || []) hole(L.x, L.y, L.r * (L.flicker ? (Math.random() < 0.05 ? 0.3 : 1) : L.pulse ? 0.85 + 0.15 * Math.sin(this.time * 2) : 1), 0.8);
      for (const e of this.enemies) if (e.boss) hole(e.x, e.y - 20, 120, 0.5);
      for (const pd of this.room.pedestals || []) if (!pd.taken) hole(pd.x, pd.y - 30, 70, 0.7);
      if (this.room.trapdoor) hole(this.room.trapdoor.x, this.room.trapdoor.y, 60, 0.5);
      if (this.room.enc) { hole(360, 160, 110, 0.7); if (!this.room.npcState) { hole(230, 310, 70, 0.6); hole(490, 310, 70, 0.6); } }
      ctx.drawImage(this.light, 0, 0, ROOM_W, ROOM_H);
      // farbige Lichter
      ctx.save(); ctx.globalCompositeOperation = "lighter";
      for (const L of this.room.lights || []) {
        const g = ctx.createRadialGradient(L.x, L.y, 0, L.x, L.y, L.r);
        g.addColorStop(0, `rgba(${L.c},${0.16})`); g.addColorStop(1, `rgba(${L.c},0)`);
        ctx.fillStyle = g; ctx.fillRect(L.x - L.r, L.y - L.r, L.r * 2, L.r * 2);
      }
      ctx.restore();
    }
    if (th.tint) { ctx.fillStyle = th.tint; ctx.fillRect(0, 0, ROOM_W, ROOM_H); }
    const w = this.run.wildness / 100;
    const vg = ctx.createRadialGradient(ROOM_W / 2, ROOM_H / 2, ROOM_H * 0.35, ROOM_W / 2, ROOM_H / 2, ROOM_W * 0.62);
    vg.addColorStop(0, "rgba(0,0,0,0)"); vg.addColorStop(1, `rgba(${Math.round(40 * w)},0,0,${0.45 + 0.2 * th.darkness})`);
    ctx.fillStyle = vg; ctx.fillRect(0, 0, ROOM_W, ROOM_H);
    const p2 = this.player;
    if (p2.hp <= 2 && this.state === "play") { ctx.fillStyle = `rgba(160,0,0,${0.12 + 0.08 * Math.sin(this.time * 6)})`; ctx.fillRect(0, 0, ROOM_W, ROOM_H); }
  }

  drawBossBar(ctx) {
    const b = this.boss, w = 360, x = (ROOM_W - w) / 2, y = ROOM_H - 30;
    ctx.fillStyle = "rgba(0,0,0,0.65)"; ctx.fillRect(x - 6, y - 20, w + 12, 32);
    ctx.fillStyle = "#e8dcc4"; ctx.font = "bold 12px 'Cinzel', Georgia, serif"; ctx.textAlign = "center"; ctx.fillText(BOSS_DEFS[b.type].name, ROOM_W / 2, y - 6);
    ctx.fillStyle = "#2a0408"; ctx.fillRect(x, y, w, 7);
    ctx.fillStyle = "#c0182a"; ctx.fillRect(x, y, w * clamp(b.hp / b.maxHp, 0, 1), 7);
    ctx.strokeStyle = "#000"; ctx.lineWidth = 1; ctx.strokeRect(x, y, w, 7);
  }

  drawBanner(ctx) {
    const b = this.banner; if (!b) return;
    const a = Math.min(1, b.t * 4, (b.dur - b.t) * 2);
    ctx.save(); ctx.globalAlpha = Math.max(0, a);
    const y = b.big ? ROOM_H / 2 - 40 : 64;
    const h = b.sub ? 62 : 40;
    const g = ctx.createLinearGradient(0, y - 28, 0, y - 28 + h);
    g.addColorStop(0, "rgba(0,0,0,0)"); g.addColorStop(0.2, "rgba(0,0,0,0.65)"); g.addColorStop(0.8, "rgba(0,0,0,0.65)"); g.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = g; ctx.fillRect(0, y - 28, ROOM_W, h);
    ctx.textAlign = "center";
    ctx.fillStyle = b.dark ? "#ff4a5a" : b.synergy ? "#9ae8ff" : b.story ? "#c8dcff" : "#f4ead0";
    ctx.font = `bold ${b.big ? 30 : 22}px 'Cinzel', Georgia, serif`;
    ctx.fillText(b.title, ROOM_W / 2, y);
    if (b.sub) { ctx.font = "italic 15px 'Alegreya Sans', system-ui"; ctx.fillStyle = "rgba(240,235,220,0.9)"; this.wrapText(ctx, b.sub, ROOM_W / 2, y + 22, 520, 17); }
    ctx.restore();
  }

  // ---------------------------------------------------------------- HUD
  drawHUD(ctx) {
    const p = this.player, st = p.stats, run = this.run, t = this.time;
    const g = ctx.createLinearGradient(0, 0, 0, HUD_H);
    g.addColorStop(0, "#0d0b10"); g.addColorStop(1, "#16121a");
    ctx.fillStyle = g; ctx.fillRect(0, 0, VIEW_W, HUD_H);
    ctx.strokeStyle = "rgba(255,255,255,0.06)"; ctx.beginPath(); ctx.moveTo(0, HUD_H - 0.5); ctx.lineTo(VIEW_W, HUD_H - 0.5); ctx.stroke();
    // Herzen
    const hearts = st.maxHp / 2;
    for (let i = 0; i < hearts; i++) {
      const fill = clamp((p.hp - i * 2) / 2, 0, 1);
      const pulse = p.hp <= 2 && i === 0 ? 1 + Math.sin(t * 8) * 0.08 : 1;
      A.drawHeart(ctx, 20 + (i % 8) * 22, 18 + Math.floor(i / 8) * 20, 1.1 * pulse, fill);
    }
    // Muscheln & Schlüssel
    ctx.font = "bold 15px 'Alegreya Sans', system-ui"; ctx.textAlign = "left"; ctx.fillStyle = "#eee";
    A.drawShell(ctx, 20, 60, 1); ctx.fillText(run.shells, 32, 65);
    A.drawKey(ctx, 76, 60, 0.9); ctx.fillText(run.keys, 92, 65);
    // Aktives Item
    const ax = 214, ay = 12;
    ctx.fillStyle = "rgba(255,255,255,0.05)"; ctx.fillRect(ax, ay, 48, 48); ctx.strokeStyle = "rgba(255,255,255,0.15)"; ctx.strokeRect(ax, ay, 48, 48);
    if (p.active) {
      const def = ACTIVES[p.active.id], full = p.active.charge >= def.charge;
      if (full) { ctx.fillStyle = `rgba(255,230,150,${0.15 + 0.1 * Math.sin(t * 5)})`; ctx.fillRect(ax, ay, 48, 48); }
      A.drawItemIcon(ctx, p.active.id, ax + 24, ay + 24, 1.15, t);
      for (let i = 0; i < def.charge; i++) { ctx.fillStyle = i < p.active.charge ? "#f2d36a" : "#333"; ctx.fillRect(ax + 52, ay + 48 - (i + 1) * (48 / def.charge) + 1, 6, 48 / def.charge - 2); }
    }
    // Ebene + Wildheit
    ctx.textAlign = "center"; ctx.fillStyle = "#d8ccb8"; ctx.font = "bold 14px 'Cinzel', Georgia, serif";
    ctx.fillText(`${ROMAN[this.floorIndex]} · ${this.theme.name}`, 390, 26);
    const wx = 316, wy = 40, ww = 150;
    ctx.fillStyle = "#2a1014"; ctx.fillRect(wx, wy, ww, 6);
    const w = run.wildness / 100;
    ctx.fillStyle = w > 0.6 ? "#e01828" : w > 0.25 ? "#a83040" : "#6a4a50"; ctx.fillRect(wx, wy, ww * w, 6);
    ctx.font = "11px 'Alegreya Sans', system-ui"; ctx.fillStyle = "#b8a8a8"; ctx.fillText(`Wildheit ${Math.round(run.wildness)}`, wx + ww / 2, wy + 17);
    // Werte klein
    ctx.font = "11px 'Alegreya Sans', system-ui"; ctx.fillStyle = "#7a7080";
    ctx.fillText(`Schaden ${(st.damage * st.dmgMult).toFixed(1)}  ·  Tempo ${Math.round(st.speed)}  ·  Hiebe/s ${(1 / st.fireDelay).toFixed(1)}`, wx + ww / 2, wy + 31);
    this.drawMinimap(ctx);
  }

  drawMinimap(ctx) {
    const x0 = 548, y0 = 6, cw = 16, chh = 10, gap = 2, cur = this.room;
    ctx.fillStyle = "rgba(0,0,0,0.35)"; ctx.fillRect(x0 - 4, y0 - 2, 9 * (cw + gap) + 6, 5 * (chh + gap) + 6);
    for (const r of this.floor.rooms.values()) {
      if (!r.seen && !this.debug.has("map")) continue;
      const dx = r.gx - cur.gx, dy = r.gy - cur.gy;
      if (Math.abs(dx) > 4 || Math.abs(dy) > 2) continue;
      const x = x0 + (dx + 4) * (cw + gap), y = y0 + 2 + (dy + 2) * (chh + gap);
      ctx.fillStyle = r === cur ? "#f2ead8" : r.visited ? "#7a7280" : "#3a3440";
      ctx.fillRect(x, y, cw, chh);
      const icon = { boss: "#d02030", treasure: "#f2c44a", shop: "#4ab0e0", shrine: "#7a0a20", encounter: "#9ac8ff" }[r.type];
      if (icon) { ctx.fillStyle = icon; ctx.beginPath(); ctx.arc(x + cw / 2, y + chh / 2, 3, 0, TAU); ctx.fill(); }
    }
  }

  // ---------------------------------------------------------------- Bildschirme
  wrapText(ctx, text, x, y, maxW, lh) {
    const words = text.split(" "); let line = "", yy = y;
    for (const w of words) {
      const test = line ? line + " " + w : w;
      if (ctx.measureText(test).width > maxW && line) { ctx.fillText(line, x, yy); line = w; yy += lh; } else line = test;
    }
    if (line) ctx.fillText(line, x, yy);
    return yy;
  }

  drawTitle(ctx) {
    const t = this.time;
    const g = ctx.createLinearGradient(0, 0, 0, VIEW_H);
    g.addColorStop(0, "#0b1418"); g.addColorStop(0.55, "#14202a"); g.addColorStop(1, "#06080c");
    ctx.fillStyle = g; ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    // Fluss
    ctx.fillStyle = "rgba(60,110,150,0.25)";
    ctx.beginPath(); ctx.moveTo(0, 380); for (let x = 0; x <= VIEW_W; x += 20) ctx.lineTo(x, 380 + Math.sin(x / 60 + t) * 6); ctx.lineTo(VIEW_W, VIEW_H); ctx.lineTo(0, VIEW_H); ctx.fill();
    for (let i = 0; i < 12; i++) { const x = (i * 83 + t * 30) % VIEW_W; ctx.strokeStyle = "rgba(200,230,255,0.2)"; ctx.beginPath(); ctx.moveTo(x, 410 + (i % 3) * 25); ctx.lineTo(x + 30, 410 + (i % 3) * 25); ctx.stroke(); }
    // Mond
    ctx.fillStyle = "rgba(240,230,210,0.9)"; ctx.beginPath(); ctx.arc(590, 90, 34, 0, TAU); ctx.fill();
    ctx.fillStyle = "#0e171d"; ctx.beginPath(); ctx.arc(578, 82, 30, 0, TAU); ctx.fill();
    // Bäume
    for (let i = 0; i < 9; i++) { const x = i * 90 - 20; ctx.fillStyle = "#081012"; ctx.beginPath(); ctx.moveTo(x, 380); ctx.lineTo(x + 40, 200 + (i % 3) * 30); ctx.lineTo(x + 80, 380); ctx.fill(); }
    A.drawBear(ctx, 360, 380, { dir: "down", t, scale: 2.4, holdFish: true, wild: 0 });
    this.drawAmbient(ctx);
    ctx.textAlign = "center";
    ctx.fillStyle = "#f2e6c8"; ctx.font = "bold 58px 'Cinzel', Georgia, serif"; ctx.fillText("BÄRENFLUSS", 360, 110);
    ctx.fillStyle = "#c04050"; ctx.font = "italic 18px 'Alegreya Sans', Georgia, serif"; ctx.fillText("Der Hunger in der Tiefe", 360, 140);
    const a = 0.55 + 0.45 * Math.sin(t * 3);
    ctx.fillStyle = `rgba(255,255,255,${a})`; ctx.font = "bold 18px 'Alegreya Sans', system-ui";
    ctx.fillText(touch.enabled ? "Tippen zum Starten" : "Leertaste zum Starten", 360, 460);
    ctx.font = "13px 'Alegreya Sans', system-ui"; ctx.fillStyle = "#8a9aa8";
    ctx.fillText(`Enden gefunden: ${this.save.endings.length} / 4   ·   Tiefste Ebene: ${this.save.best || 0}`, 360, 488);
  }

  drawStory(ctx) {
    const f = FLOORS[this.nextFloor], t = this.stateT;
    ctx.fillStyle = "#050407"; ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    ctx.textAlign = "center";
    ctx.globalAlpha = Math.min(1, t * 1.5);
    ctx.fillStyle = "#8a7a6a"; ctx.font = "14px 'Cinzel', Georgia, serif"; ctx.fillText(`EBENE ${ROMAN[this.nextFloor]}`, 360, 130);
    ctx.fillStyle = this.nextFloor >= 3 ? "#d84050" : "#f2e6c8"; ctx.font = "bold 36px 'Cinzel', Georgia, serif"; ctx.fillText(f.name, 360, 172);
    ctx.font = "italic 18px 'Alegreya Sans', Georgia, serif";
    f.intro.forEach((line, i) => {
      ctx.globalAlpha = clamp((t - 0.6 - i * 0.9) * 1.2, 0, 1);
      ctx.fillStyle = "#d8d0c4"; this.wrapText(ctx, line, 360, 240 + i * 44, 560, 22);
    });
    ctx.globalAlpha = t > 1.2 ? 0.5 + 0.5 * Math.sin(this.time * 3) : 0;
    ctx.fillStyle = "#fff"; ctx.font = "14px 'Alegreya Sans', system-ui"; ctx.fillText(touch.enabled ? "Tippen" : "Leertaste", 360, 470);
    ctx.globalAlpha = 1;
  }

  drawBossIntro(ctx) {
    const k = this.stateT;
    ctx.fillStyle = `rgba(0,0,0,${Math.min(0.6, k)})`; ctx.fillRect(0, HUD_H, VIEW_W, ROOM_H);
    ctx.textAlign = "center"; ctx.globalAlpha = Math.min(1, k * 2, (2 - k) * 3);
    ctx.fillStyle = "#e02838"; ctx.font = "bold 36px 'Cinzel', Georgia, serif";
    ctx.fillText(BOSS_DEFS[this.boss.type].name, 360 + (k < 0.3 ? rand(-4, 4) : 0), HUD_H + ROOM_H / 2);
    ctx.globalAlpha = 1;
  }

  drawPause(ctx) {
    const p = this.player, st = p.stats, run = this.run;
    ctx.fillStyle = "rgba(5,4,8,0.88)"; ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    ctx.textAlign = "center"; ctx.fillStyle = "#f2e6c8"; ctx.font = "bold 30px 'Cinzel', Georgia, serif"; ctx.fillText("Pause", 360, 60);
    ctx.font = "14px 'Alegreya Sans', system-ui"; ctx.fillStyle = "#b8b0a8";
    const lines = [
      `Schaden ${(st.damage * st.dmgMult * (1 + run.wildness / 200)).toFixed(2)}   ·   Hiebe/s ${(1 / st.fireDelay).toFixed(2)}   ·   Reichweite ${Math.round(st.range)}   ·   Tempo ${Math.round(st.speed)}`,
      `Glück ${st.luck}   ·   Krit ${Math.round(st.crit * 100)}%   ·   Rüstung ${Math.round(st.armor * 100)}%   ·   Getötet ${run.kills}   ·   Zeit ${fmtTime(run.time)}`,
      `Mitgefühl ${run.compassion}   ·   Erinnerungen ${run.memories}   ·   Wildheit ${Math.round(run.wildness)}`,
    ];
    lines.forEach((l, i) => ctx.fillText(l, 360, 96 + i * 22));
    ctx.fillStyle = "#e8dcc4"; ctx.font = "bold 15px 'Cinzel', Georgia, serif"; ctx.fillText("Gesammelt", 360, 180);
    const per = 9;
    run.items.forEach((id, i) => {
      const x = 360 - (Math.min(run.items.length, per) - 1) * 35 + (i % per) * 70, y = 220 + Math.floor(i / per) * 66;
      A.drawItemIcon(ctx, id, x, y, 1.1, this.time);
      ctx.font = "10px 'Alegreya Sans', system-ui"; ctx.fillStyle = ITEMS[id].dark ? "#ff5a6a" : "#a8a0a0"; this.wrapText(ctx, ITEMS[id].name, x, y + 26, 64, 11);
    });
    if (run.synergies.length) {
      ctx.fillStyle = "#9ae8ff"; ctx.font = "13px 'Alegreya Sans', system-ui";
      ctx.fillText("Synergien: " + run.synergies.map((s) => SYNERGIES.find((x) => x.id === s).name).join(", "), 360, 370);
    }
    ctx.fillStyle = "#8a8090"; ctx.font = "13px 'Alegreya Sans', system-ui";
    ctx.fillText("Esc / Leertaste: weiter   ·   Q: Lauf aufgeben   ·   M: Ton an/aus", 360, 470);
  }

  drawDead(ctx) {
    const k = Math.min(1, this.stateT / 1.2), run = this.run;
    ctx.fillStyle = `rgba(30,0,4,${0.85 * k})`; ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    ctx.globalAlpha = k; ctx.textAlign = "center";
    ctx.fillStyle = "#e02838"; ctx.font = "bold 40px 'Cinzel', Georgia, serif"; ctx.fillText("Der Hunger hat dich geholt", 360, 150);
    ctx.fillStyle = "#d8ccc0"; ctx.font = "16px 'Alegreya Sans', system-ui";
    ctx.fillText(`Ebene ${ROMAN[this.floorIndex]} · ${this.theme.name}`, 360, 195);
    ctx.fillText(`Getötet von: ${this.deathBy || "?"}   ·   Gegner besiegt: ${run.kills}   ·   Zeit: ${fmtTime(run.time)}`, 360, 222);
    run.items.forEach((id, i) => A.drawItemIcon(ctx, id, 360 - (Math.min(run.items.length, 12) - 1) * 22 + (i % 12) * 44, 280 + Math.floor(i / 12) * 44, 1, this.time));
    if (this.stateT > 2) { ctx.fillStyle = `rgba(255,255,255,${0.5 + 0.5 * Math.sin(this.time * 3)})`; ctx.font = "bold 16px 'Alegreya Sans', system-ui"; ctx.fillText(touch.enabled ? "Tippen" : "Leertaste", 360, 440); }
    ctx.globalAlpha = 1;
  }

  drawEnding(ctx) {
    const e = ENDINGS[this.ending], t = this.stateT;
    const dark = this.ending === "beast";
    ctx.fillStyle = dark ? "#120206" : "#060a0e"; ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    if (!dark) { for (let i = 0; i < 30; i++) { ctx.fillStyle = `rgba(200,230,255,${0.2 + 0.2 * Math.sin(this.time + i)})`; ctx.fillRect((i * 97) % VIEW_W, (i * 53 + this.time * 10) % VIEW_H, 2, 2); } }
    ctx.textAlign = "center";
    ctx.globalAlpha = Math.min(1, t);
    ctx.fillStyle = dark ? "#e02838" : "#9ac8ff"; ctx.font = "13px 'Cinzel', Georgia, serif"; ctx.fillText(e.tag.toUpperCase(), 360, 90);
    ctx.fillStyle = "#f2e6c8"; ctx.font = "bold 38px 'Cinzel', Georgia, serif"; ctx.fillText(e.title, 360, 132);
    ctx.font = "italic 17px 'Alegreya Sans', Georgia, serif";
    e.text.forEach((line, i) => { ctx.globalAlpha = clamp(t - 1 - i * 1.4, 0, 1); ctx.fillStyle = "#d8d0c4"; this.wrapText(ctx, line, 360, 190 + i * 46, 580, 21); });
    ctx.globalAlpha = clamp(t - 2, 0, 1);
    A.drawBear(ctx, 360, 460, { dir: "down", t: this.time, scale: 1.2, wild: dark ? 1 : this.run.wildness / 100, holdFish: !dark });
    ctx.fillStyle = "#8a9aa8"; ctx.font = "13px 'Alegreya Sans', system-ui";
    ctx.fillText(`Enden gefunden: ${this.save.endings.length} / 4   ·   Zeit ${fmtTime(this.run.time)}   ·   Mitgefühl ${this.run.compassion}   ·   Wildheit ${Math.round(this.run.wildness)}`, 360, 490);
    ctx.globalAlpha = 1;
  }

  drawTouch(ctx) {
    const st = (s, col) => {
      if (!s) return;
      ctx.strokeStyle = `rgba(${col},0.35)`; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(s.ox, s.oy, 46, 0, TAU); ctx.stroke();
      const dx = s.x - s.ox, dy = s.y - s.oy, d = Math.min(46, Math.hypot(dx, dy)), a = Math.atan2(dy, dx);
      ctx.fillStyle = `rgba(${col},0.4)`; ctx.beginPath(); ctx.arc(s.ox + Math.cos(a) * d, s.oy + Math.sin(a) * d, 20, 0, TAU); ctx.fill();
    };
    st(touch.move, "255,255,255"); st(touch.shoot, "255,200,160");
    const v = this.view;
    if (!touch.move && v.portrait) { ctx.fillStyle = "rgba(255,255,255,0.25)"; ctx.font = "13px system-ui"; ctx.textAlign = "center"; ctx.fillText("laufen", v.w * 0.25, v.h - 80); ctx.fillText("hauen", v.w * 0.75, v.h - 80); }
    for (const b of touch.buttons) {
      ctx.fillStyle = "rgba(255,255,255,0.12)"; ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, TAU); ctx.fill();
      ctx.strokeStyle = "rgba(255,255,255,0.3)"; ctx.lineWidth = 2; ctx.stroke();
      if (b.label === "active" && this.player?.active) A.drawItemIcon(ctx, this.player.active.id, b.x, b.y, 1.1, this.time);
      if (b.label === "pause") { ctx.fillStyle = "rgba(255,255,255,0.7)"; ctx.fillRect(b.x - 6, b.y - 8, 4, 16); ctx.fillRect(b.x + 2, b.y - 8, 4, 16); }
    }
  }
}

function A_glow(ctx, x, y, col) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, 40);
  g.addColorStop(0, `rgba(${col},0.35)`); g.addColorStop(1, `rgba(${col},0)`);
  return g;
}
function fmtTime(s) { const m = Math.floor(s / 60), r = Math.floor(s % 60); return `${m}:${r < 10 ? "0" : ""}${r}`; }
