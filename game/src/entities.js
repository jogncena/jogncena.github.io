// Gegner- und Boss-Verhalten
import { TAU, rand, pick, clamp, angleTo, dist, IN_X0, IN_Y0, IN_X1, IN_Y1, ROOM_W } from "./util.js";
import { sfx } from "./audio.js";

const toward = (e, p) => angleTo(e, p);
function goAngle(G, e, a, speed, dt) { e.angle = a; return G.moveEntity(e, Math.cos(a) * speed * dt, Math.sin(a) * speed * dt); }
// Zum Spieler laufen – am Boden über das Wegfeld um Hindernisse herum
function chase(G, e, speed, dt, wobble = 0) {
  const w = G.flowTarget(e);
  const a = w ? Math.atan2(w.y - e.y, w.x - e.x) : toward(e, G.player) + wobble;
  return goAngle(G, e, a, speed, dt);
}

export const ENEMY_DEFS = {
  fly: { name: "Bremse", hp: 5, r: 8, flying: true, contact: 1,
    update(e, G, dt) { const a = toward(e, G.player) + Math.sin(G.time * 3 + e.id) * 0.9; goAngle(G, e, a, 58 * e.spd, dt); } },

  wasp: { name: "Wespe", hp: 5, r: 7, flying: true, contact: 1,
    update(e, G, dt) { const a = toward(e, G.player) + Math.sin(G.time * 5 + e.id) * 0.5; goAngle(G, e, a, 135 * e.spd, dt); } },

  crab: { name: "Krabbe", hp: 13, r: 14, contact: 1,
    init(e) { e.dirX = Math.random() < 0.5 ? -1 : 1; e.cd = rand(0.5, 1.5); },
    update(e, G, dt) {
      const p = G.player; e.cd -= dt;
      if (e.charging) {
        e.chargeT -= dt;
        const hit = G.moveEntity(e, e.dirX * 310 * e.spd * dt, 0);
        if (hit.x || e.chargeT <= 0) { e.charging = false; e.cd = 1.4; if (hit.x) { G.shakeIt(2); G.burst(e.x + e.dirX * 14, e.y - 8, "#ccbb99", 6, 80, 2); } }
        return;
      }
      if (Math.abs(p.y - e.y) < 22 && e.cd <= 0) { e.charging = true; e.chargeT = 1.3; e.dirX = Math.sign(p.x - e.x) || 1; return; }
      const hit = G.moveEntity(e, e.dirX * 45 * e.spd * dt, Math.sign(p.y - e.y) * 26 * e.spd * dt);
      if (hit.x || Math.random() < dt * 0.4) e.dirX *= -1;
    } },

  toad: { name: "Kröte", hp: 14, r: 13, contact: 1,
    init(e) { e.t = rand(0.3, 1.2); e.phase = "idle"; e.hops = 0; },
    update(e, G, dt) {
      e.t -= dt;
      if (e.phase === "idle" && e.t <= 0) {
        if (e.hops % 2 === 1) { e.phase = "charge"; e.t = 0.55; }
        else { const w = G.flowTarget(e); e.phase = "hop"; e.t = 0.45; e.hopA = toward(e, w || G.player) + rand(-0.4, 0.4); }
      } else if (e.phase === "hop") {
        e.hop = Math.sin((1 - e.t / 0.45) * Math.PI) * 16;
        goAngle(G, e, e.hopA, 150 * e.spd, dt);
        if (e.t <= 0) { e.hop = 0; e.phase = "idle"; e.t = rand(0.6, 1.1); e.hops++; }
      } else if (e.phase === "charge") {
        e.charge = 1 - e.t / 0.55;
        if (e.t <= 0) {
          e.charge = 0; e.phase = "idle"; e.t = 1; e.hops++;
          const a = toward(e, G.player), n = G.floorIndex >= 1 ? 3 : 1;
          for (let i = 0; i < n; i++) G.shootAt(e, a + (i - (n - 1) / 2) * 0.25, 200, {});
          sfx("shoot");
        }
      }
    } },

  gull: { name: "Möwe", hp: 9, r: 11, flying: true, contact: 1,
    init(e) { e.orbit = rand(0, TAU); e.t = rand(2, 3.5); },
    update(e, G, dt) {
      const p = G.player; e.t -= dt;
      if (e.diving) {
        goAngle(G, e, e.diveA, 330 * e.spd, dt);
        if (e.t <= 0) { e.diving = false; e.t = rand(2.2, 3.5); }
        return;
      }
      e.orbit += dt * 1.1;
      const tx = p.x + Math.cos(e.orbit) * 140, ty = p.y + Math.sin(e.orbit) * 100;
      goAngle(G, e, Math.atan2(ty - e.y, tx - e.x), 120 * e.spd, dt);
      if (e.t <= 0) { e.diving = true; e.diveA = toward(e, p); e.t = 0.75; sfx("swipe"); }
    } },

  wolf: { name: "Wolf", hp: 20, r: 13, contact: 1,
    init(e) { e.cd = rand(0.8, 1.8); },
    update(e, G, dt) {
      const p = G.player; e.cd -= dt;
      if (e.windup > 0) { e.windup -= dt; e.x += rand(-1, 1); if (e.windup <= 0) { e.lunging = 0.42; } return; }
      if (e.lunging > 0) { e.lunging -= dt; const h = goAngle(G, e, e.lockA, 430 * e.spd, dt); if (h.x || h.y) e.lunging = 0; if (e.lunging <= 0) { e.lunging = 0; e.cd = 1.6; } return; }
      const d = dist(e, p);
      if (d < 180 && e.cd <= 0) { e.windup = 0.38; e.lockA = toward(e, p); e.angle = e.lockA; return; }
      chase(G, e, (d > 120 ? 95 : 60) * e.spd, dt, Math.sin(G.time * 2 + e.id) * 0.4);
    } },

  owl: { name: "Eule", hp: 16, r: 12, flying: true, contact: 1,
    init(e) { e.t = rand(1.2, 2.2); },
    update(e, G, dt) {
      const p = G.player; e.t -= dt;
      const d = dist(e, p), a = toward(e, p);
      const want = d < 170 ? a + Math.PI : d > 230 ? a : a + Math.PI / 2;
      if (!(e.charge > 0)) goAngle(G, e, want, 70 * e.spd, dt);
      if (e.t <= 0 && !(e.charge > 0)) e.charge = 0.5;
      if (e.charge > 0) {
        e.charge -= dt;
        if (e.charge <= 0) {
          e.charge = 0; e.t = rand(1.8, 2.6);
          const n = G.floorIndex >= 2 ? 5 : 3;
          for (let i = 0; i < n; i++) G.shootAt(e, a + (i - (n - 1) / 2) * 0.24, 215, { kind: "feather", h: 22 });
          sfx("shoot");
        }
      }
    } },

  bat: { name: "Fledermaus", hp: 8, r: 9, flying: true, contact: 1,
    init(e) { e.t = 0; e.a = rand(0, TAU); },
    update(e, G, dt) {
      e.t -= dt;
      if (e.t <= 0) { e.t = rand(0.25, 0.55); e.a = toward(e, G.player) + rand(-1.4, 1.4); }
      const h = goAngle(G, e, e.a, 150 * e.spd, dt); if (h.x || h.y) e.t = 0;
    } },

  spider: { name: "Spinne", hp: 13, r: 12, contact: 1,
    init(e) { e.t = rand(0.4, 1); },
    update(e, G, dt) {
      e.t -= dt;
      if (e.jump > 0) {
        e.jump -= dt; const k = 1 - e.jump / 0.5;
        e.jumpH = Math.sin(k * Math.PI) * 22;
        G.moveEntity(e, (e.tx - e.sx) * dt / 0.5, (e.ty - e.sy) * dt / 0.5);
        if (e.jump <= 0) { e.jumpH = 0; e.t = rand(0.5, 0.9); }
        return;
      }
      if (e.t <= 0) {
        const w = G.flowTarget(e), tgt = w || G.player;
        const a = toward(e, tgt), d = w ? Math.min(dist(e, w) + 10, 100) : Math.min(dist(e, G.player) + 20, 160);
        e.sx = e.x; e.sy = e.y; e.tx = e.x + Math.cos(a) * d; e.ty = e.y + Math.sin(a) * d; e.jump = 0.5;
      }
    } },

  worm: { name: "Bleicher Wurm", hp: 22, r: 15, contact: 1,
    init(e) { e.state = "up"; e.t = 1.2; e.up = 0; },
    update(e, G, dt) {
      e.t -= dt;
      if (e.state === "buried") {
        e.untargetable = true; e.up = Math.max(0, e.up - dt * 4);
        if (e.target) goAngle(G, e, Math.atan2(e.target.y - e.y, e.target.x - e.x), 120, dt);
        if (e.t <= 0) { e.state = "rising"; e.t = 0.35; }
      } else if (e.state === "rising") {
        e.up = 1 - e.t / 0.35;
        if (e.t <= 0) {
          e.state = "up"; e.t = 1.3; e.untargetable = false; e.up = 1;
          const n = 6 + G.floorIndex; for (let i = 0; i < n; i++) G.shootAt(e, (i / n) * TAU + G.time, 170, { h: 40 });
          sfx("shoot"); G.burst(e.x, e.y, "#4a3a2a", 10, 100, 3);
        }
      } else {
        e.untargetable = false;
        if (e.t <= 0) { e.state = "buried"; e.t = 1.3; e.target = G.randomFreePoint(110, 220); }
      }
    } },

  rat: { name: "Ratte", hp: 6, r: 8, contact: 1,
    update(e, G, dt) { chase(G, e, 160 * e.spd, dt, Math.sin(G.time * 7 + e.id) * 0.45); } },

  saw: { name: "Sägedrohne", hp: 24, r: 15, flying: false, contact: 2,
    init(e) { e.vx = pick([-1, 1]) * 140; e.vy = pick([-1, 1]) * 140; },
    update(e, G, dt) {
      const h = G.moveEntity(e, e.vx * e.spd * dt, e.vy * e.spd * dt);
      if (h.x) { e.vx *= -1; G.burst(e.x, e.y - 12, "#ffd070", 5, 120, 1.5); }
      if (h.y) { e.vy *= -1; G.burst(e.x, e.y - 12, "#ffd070", 5, 120, 1.5); }
    } },

  flayed: { name: "Gehäuteter", hp: 34, r: 15, contact: 2,
    init(e) { e.trail = 0; },
    update(e, G, dt) {
      chase(G, e, (e.small ? 95 : 55) * e.spd, dt);
      e.trail -= dt; if (e.trail <= 0) { e.trail = 0.35; G.decal(e.x + rand(-4, 4), e.y, e.small ? 0.35 : 0.55); }
    },
    onDeath(e, G) { if (!e.small) for (let i = 0; i < 2; i++) G.spawnEnemy("flayed", e.x + (i ? 12 : -12), e.y, { small: true, hp: 10, r: 10 }); } },

  shade: { name: "Schatten", hp: 24, r: 12, flying: true, contact: 1,
    init(e) { e.t = rand(1, 2); e.alpha = 1; e.mode = "idle"; },
    update(e, G, dt) {
      e.t -= dt;
      if (e.mode === "idle") {
        goAngle(G, e, toward(e, G.player) + Math.PI / 2, 40, dt);
        if (e.t <= 0) { e.mode = "out"; e.t = 0.4; }
      } else if (e.mode === "out") {
        e.alpha = e.t / 0.4; e.untargetable = true;
        if (e.t <= 0) { const p = G.randomFreePoint(140, 230); e.x = p.x; e.y = p.y; e.mode = "in"; e.t = 0.4; }
      } else if (e.mode === "in") {
        e.alpha = 1 - e.t / 0.4;
        if (e.t <= 0) {
          e.alpha = 1; e.untargetable = false; e.mode = "idle"; e.t = rand(2.2, 3.2);
          G.shootAt(e, toward(e, G.player), 130, { kind: "shadow", homing: 1.4, life: 4, r: 8, h: 18 });
          if (G.floorIndex >= 4) G.shootAt(e, toward(e, G.player) + 0.5, 130, { kind: "shadow", homing: 1.1, life: 4, r: 7, h: 18 });
        }
      }
    } },
};

// ================================================================== BOSSE
export const BOSS_DEFS = {
  crabQueen: { name: "Die Panzerkönigin", hp: 260, r: 34, contact: 1,
    init(b) { b.mode = "align"; b.t = 1.2; b.summons = 0; b.dirX = 1; },
    update(b, G, dt) {
      const p = G.player, rage = b.hp < b.maxHp * 0.5; b.enraged = rage; const sp = rage ? 1.3 : 1;
      b.t -= dt;
      if (b.summons < 1 && b.hp < b.maxHp * 0.6 || b.summons < 2 && b.hp < b.maxHp * 0.3) {
        b.summons++; for (let i = 0; i < 2; i++) G.spawnEnemy("crab", b.x + (i ? 50 : -50), b.y + 30); sfx("bossRoar"); G.shakeIt(6);
      }
      if (b.mode === "align") {
        G.moveEntity(b, 0, clamp(p.y - b.y, -1, 1) * 110 * sp * dt);
        if (b.t <= 0) { b.mode = "charge"; b.charging = true; b.dirX = Math.sign(p.x - b.x) || 1; b.t = 2; sfx("roar"); }
      } else if (b.mode === "charge") {
        const h = G.moveEntity(b, b.dirX * 400 * sp * dt, 0);
        if (h.x || b.t <= 0) { b.charging = false; G.shakeIt(10); sfx("boom"); b.mode = "spray"; b.t = 1.1; b.shot = 0;
          for (let i = 0; i < 8; i++) G.burst(b.x + b.dirX * 40, b.y - 10, "#d8ccaa", 2, 160, 3);
        }
      } else if (b.mode === "spray") {
        b.shot -= dt;
        if (b.shot <= 0) {
          b.shot = rage ? 0.07 : 0.1;
          const a = toward(b, p) + rand(-0.55, 0.55);
          G.shootAt(b, a, rand(130, 190), { kind: "bubble", r: 8, decel: 0.35, life: 3.5, h: 20 });
        }
        if (b.t <= 0) { b.mode = "align"; b.t = rage ? 0.8 : 1.2; }
      }
    } },

  alphaWolf: { name: "Graufell, der Rudelführer", hp: 380, r: 24, contact: 1,
    init(b) { b.mode = "stalk"; b.t = 1.5; b.lunges = 0; },
    update(b, G, dt) {
      const p = G.player, rage = b.hp < b.maxHp * 0.5; b.t -= dt;
      if (b.howling > 0) b.howling -= dt;
      if (b.mode === "stalk") {
        goAngle(G, b, toward(b, p) + 1.2, 110, dt); b.angle = toward(b, p);
        if (b.t <= 0) {
          const wolves = G.enemies.filter((e) => e.type === "wolf").length;
          if (Math.random() < 0.3 && wolves < 3) { b.mode = "howl"; b.t = 1.1; b.howling = 1.1; sfx("bossRoar"); }
          else { b.mode = "windup"; b.t = rage ? 0.28 : 0.42; b.lunges = rage ? 4 : 3; b.lockA = toward(b, p); b.angle = b.lockA; }
        }
      } else if (b.mode === "howl") {
        if (b.t <= 0) { for (let i = 0; i < 2; i++) { const q = G.randomFreePoint(120, 260); G.spawnEnemy("wolf", q.x, q.y); } b.mode = "stalk"; b.t = 1.5; }
      } else if (b.mode === "windup") {
        b.x += rand(-1.5, 1.5);
        if (b.t <= 0) { b.mode = "lunge"; b.t = 0.36; b.lunging = 1; sfx("swipe"); }
      } else if (b.mode === "lunge") {
        const h = goAngle(G, b, b.lockA, 540, dt);
        if (h.x || h.y) G.shakeIt(4);
        if (b.t <= 0 || h.x || h.y) {
          b.lunging = 0; b.lunges--;
          if (b.lunges > 0) { b.mode = "windup"; b.t = rage ? 0.22 : 0.32; b.lockA = toward(b, p); b.angle = b.lockA; }
          else { b.mode = "stalk"; b.t = rage ? 1.0 : 1.6; if (rage) for (let i = 0; i < 8; i++) G.shootAt(b, i / 8 * TAU, 180, { kind: "spike", h: 16 }); }
        }
      }
    } },

  pike: { name: "Der Tiefenhecht", hp: 520, r: 30, contact: 2,
    init(b) { b.mode = "under"; b.t = 1.5; b.submerged = true; b.untargetable = true; b.flying = true; },
    update(b, G, dt) {
      const p = G.player, rage = b.hp < b.maxHp * 0.5; b.t -= dt;
      if (b.mode === "under") {
        b.submerged = true; b.untargetable = true; b.noContact = true;
        goAngle(G, b, toward(b, p), rage ? 190 : 150, dt);
        if (b.t <= 0) {
          b.mode = "surface"; b.t = 1.7; b.submerged = false; b.untargetable = false; b.noContact = false; b.mouth = 1;
          sfx("splash"); G.shakeIt(8); G.burst(b.x, b.y - 10, "#9ad0f0", 24, 220, 3);
          const n = rage ? 18 : 12;
          for (let i = 0; i < n; i++) G.shootAt(b, i / n * TAU, 190, { kind: "spike", h: 14 });
          if (rage) G.later(0.35, () => { if (!b.dead) for (let i = 0; i < n; i++) G.shootAt(b, i / n * TAU + 0.17, 150, { kind: "spike", h: 14 }); });
        }
      } else if (b.mode === "surface") {
        b.mouth = Math.max(0, (b.mouth || 0) - dt);
        b.angle = toward(b, p);
        if (b.t <= 0.9 && !b.lunged) { b.lunged = true; b.lockA = toward(b, p); sfx("roar"); }
        if (b.lunged && b.t > 0.3) { const h = goAngle(G, b, b.lockA, 470, dt); b.mouth = 0.8; if (h.x || h.y) { G.shakeIt(6); b.t = Math.min(b.t, 0.3); } }
        if (b.t <= 0) { b.mode = "under"; b.t = rage ? 1.3 : 1.9; b.lunged = false; sfx("splash"); }
      }
    } },

  trapper: { name: "Der Fallensteller", hp: 650, r: 22, contact: 2,
    init(b) { b.mode = "walk"; b.t = 1.2; b.target = { x: b.x, y: b.y }; b.aim = Math.PI / 2; b.muzzle = 0; },
    update(b, G, dt) {
      const p = G.player, rage = b.hp < b.maxHp * 0.5; b.enraged = rage; b.t -= dt;
      b.muzzle = Math.max(0, b.muzzle - dt * 5);
      b.aim = toward(b, p);
      if (b.mode === "walk") {
        b.moving = true;
        if (dist(b, b.target) < 10) b.target = G.randomFreePoint(100, 260);
        goAngle(G, b, Math.atan2(b.target.y - b.y, b.target.x - b.x), rage ? 95 : 70, dt);
        if (b.t <= 0) {
          b.moving = false;
          const r = Math.random();
          if (r < 0.5) { b.mode = "aim"; b.t = rage ? 0.4 : 0.6; b.shots = rage ? 3 : 2; G.telegraph({ x: b.x, y: b.y - 18, follow: b, len: 360, w: 3, dur: b.t, color: "255,60,40" }); }
          else if (r < 0.75) { b.mode = "traps"; b.t = 0.7; }
          else { b.mode = "net"; b.t = 0.5; }
        }
      } else if (b.mode === "aim") {
        if (b.t <= 0) {
          const n = rage ? 7 : 5;
          for (let i = 0; i < n; i++) G.shootAt(b, b.aim + (i - (n - 1) / 2) * 0.13 + rand(-0.03, 0.03), rand(300, 360), { kind: "pellet", r: 5, h: 18 });
          b.muzzle = 1; sfx("boom"); G.shakeIt(5); b.shots--;
          if (b.shots > 0) { b.t = rage ? 0.45 : 0.6; G.telegraph({ x: b.x, y: b.y - 18, follow: b, len: 360, w: 3, dur: b.t, color: "255,60,40" }); }
          else { b.mode = "walk"; b.t = rand(1.2, 2); }
        }
      } else if (b.mode === "traps") {
        if (b.t <= 0) {
          const n = rage ? 4 : 3;
          for (let i = 0; i < n; i++) { const a = rand(0, TAU), d = rand(40, 120); G.addHazard({ kind: "trap", x: clamp(p.x + Math.cos(a) * d, IN_X0 + 20, IN_X1 - 20), y: clamp(p.y + Math.sin(a) * d, IN_Y0 + 20, IN_Y1 - 20), armed: true, t: 0 }); }
          if (rage && G.enemies.filter((e) => e.type === "rat").length < 4) for (let i = 0; i < 2; i++) { const q = G.randomFreePoint(150, 300); G.spawnEnemy("rat", q.x, q.y); }
          sfx("key"); b.mode = "walk"; b.t = rand(1, 1.6);
        }
      } else if (b.mode === "net") {
        if (b.t <= 0) { G.shootAt(b, b.aim, 260, { kind: "net", r: 14, h: 18, net: true }); sfx("swipe"); b.mode = "walk"; b.t = rand(1, 1.8); }
      }
    } },

  hunger: { name: "Der Hunger", hp: 950, r: 58, contact: 2, stationary: true,
    init(b) { b.mode = "spiral"; b.t = 3; b.spin = 0; b.shot = 0; b.flying = true; },
    update(b, G, dt) {
      const p = G.player; b.t -= dt;
      b.phase2 = b.hp < b.maxHp * 0.5;
      b.look = toward(b, p); b.mouth = Math.max(0, (b.mouth || 0) - dt);
      const fast = b.phase2 ? 1.35 : 1;
      if (b.mode === "spiral") {
        b.spin += dt * (b.phase2 ? 1.9 : 1.4); b.shot -= dt;
        if (b.shot <= 0) {
          b.shot = 0.16 / fast; const arms = b.phase2 ? 3 : 2;
          for (let i = 0; i < arms; i++) G.shootAt(b, b.spin + i * TAU / arms, 150, { h: 40, r: 7 });
        }
        if (b.t <= 0) b.next();
      } else if (b.mode === "ring") {
        b.shot -= dt;
        if (b.shot <= 0) {
          b.shot = 0.7 / fast; b.rings--; b.mouth = 1; sfx("boom");
          const n = b.phase2 ? 22 : 16, off = Math.random();
          for (let i = 0; i < n; i++) G.shootAt(b, (i + off) / n * TAU, 160, { h: 40, r: 8 });
        }
        if (b.rings <= 0) b.next();
      } else if (b.mode === "tentacle") {
        if (b.t <= 0) b.next();
      } else if (b.mode === "summon") {
        if (b.t <= 0) b.next();
      }
    },
    next(b, G) {
      const opts = ["spiral", "ring", "tentacle", "summon"];
      let m = pick(opts);
      if (m === b.mode) m = opts[(opts.indexOf(m) + 1) % opts.length];
      if (m === "summon" && G.enemies.filter((e) => e.type === "shade").length >= 3) m = "ring";
      b.mode = m;
      if (m === "spiral") { b.t = 3; }
      if (m === "ring") { b.rings = b.phase2 ? 4 : 3; b.shot = 0.3; }
      if (m === "tentacle") {
        const n = b.phase2 ? 3 : 2; b.t = 1.6;
        for (let i = 0; i < n; i++) {
          const a = toward(b, G.player) + (i - (n - 1) / 2) * 0.5;
          G.telegraph({ x: b.x, y: b.y - 30, angle: a, len: 700, w: 30, dur: 0.9, color: "255,30,50", strike: 2, strikeDur: 0.3 });
        }
        sfx("bossRoar");
      }
      if (m === "summon") { b.t = 1.2; for (let i = 0; i < 2; i++) { const q = G.randomFreePoint(150, 300); G.spawnEnemy("shade", q.x, q.y); } sfx("dark"); }
    } },
};
