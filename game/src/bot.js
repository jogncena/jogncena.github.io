// Test-Bot: spielt automatisch (nur für automatisierte Tests, ?bot in der URL)
import { TILE, IN_X0, IN_Y0, ROOM_W, ROOM_H, IN_X1, IN_Y1, COLS, ROWS } from "./util.js";

// Breitensuche über die Kacheln: liefert den nächsten Zwischenpunkt Richtung Ziel
function nextWaypoint(G, tx, ty) {
  const p = G.player, grid = G.room.grid;
  const tc = (x) => Math.max(0, Math.min(COLS - 1, Math.floor((x - IN_X0) / TILE)));
  const tr = (y) => Math.max(0, Math.min(ROWS - 1, Math.floor((y - IN_Y0) / TILE)));
  const sc = tc(p.x), sr = tr(p.y), gc = tc(tx), gr = tr(ty);
  if (sc === gc && sr === gr) return { x: tx, y: ty };
  const ok = (c, r) => c >= 0 && r >= 0 && c < COLS && r < ROWS && (grid[r][c] === "." || (c === gc && r === gr));
  const prev = new Map(), q = [[sc, sr]], key = (c, r) => c + "," + r;
  prev.set(key(sc, sr), null);
  while (q.length) {
    const [c, r] = q.shift();
    if (c === gc && r === gr) break;
    for (const [dc, dr] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nc = c + dc, nr = r + dr, k = key(nc, nr);
      if (!ok(nc, nr) || prev.has(k)) continue;
      prev.set(k, [c, r]); q.push([nc, nr]);
    }
  }
  if (!prev.has(key(gc, gr))) return { x: tx, y: ty };
  let cur = [gc, gr], path = [];
  while (cur && !(cur[0] === sc && cur[1] === sr)) { path.push(cur); cur = prev.get(key(cur[0], cur[1])); }
  const n = path[path.length - 1];
  if (path.length <= 1) return { x: tx, y: ty };
  const cx = IN_X0 + sc * TILE + TILE / 2, cy = IN_Y0 + sr * TILE + TILE / 2 + 4;
  // erst auf der Querachse zentrieren, dann in die Nachbarkachel
  if (n[0] !== sc && Math.abs(p.y - cy) > 5) return { x: p.x, y: cy };
  if (n[1] !== sr && Math.abs(p.x - cx) > 5) return { x: cx, y: p.y };
  return { x: IN_X0 + n[0] * TILE + TILE / 2, y: IN_Y0 + n[1] * TILE + TILE / 2 + 4 };
}

const DOOR_POS = { n: [ROOM_W / 2, IN_Y0 - 30], s: [ROOM_W / 2, IN_Y1 + 30], w: [IN_X0 - 30, ROOM_H / 2], e: [IN_X1 + 30, ROOM_H / 2] };

export function botStep(G) {
  const p = G.player, room = G.room;
  const inp = { move: { x: 0, y: 0 }, shoot: null, active: false };
  const go = (x, y) => { const dx = x - p.x, dy = y - p.y, d = Math.hypot(dx, dy) || 1; inp.move = { x: dx / d, y: dy / d }; };
  const nav = (x, y) => { const w = nextWaypoint(G, x, y); go(w.x, w.y); };
  const targets = G.enemies.filter((e) => !e.untargetable && !(e.spawnT > 0));
  if (targets.length) {
    const e = targets.reduce((a, b) => (Math.hypot(a.x - p.x, a.y - p.y) < Math.hypot(b.x - p.x, b.y - p.y) ? a : b));
    const dx = e.x - p.x, dy = e.y - p.y;
    const clear = (x0, y0, x1, y1) => { for (let k = 0; k <= 20; k++) { const x = x0 + (x1 - x0) * k / 20, y = y0 + (y1 - y0) * k / 20; const c = Math.floor((x - IN_X0) / TILE), r = Math.floor((y - IN_Y0) / TILE); const g = G.room.grid[r]?.[c]; if (g === "R" || g === "u") return false; } return true; };
    const vert = Math.abs(dx) < Math.abs(dy);
    if (vert ? clear(e.x, p.y, e.x, e.y) : clear(p.x, e.y, e.x, e.y)) {
      if (vert) { inp.shoot = dy > 0 ? "down" : "up"; go(e.x, p.y + (Math.abs(dy) < 120 ? -Math.sign(dy) * 60 : 0)); }
      else { inp.shoot = dx > 0 ? "right" : "left"; go(p.x + (Math.abs(dx) < 120 ? -Math.sign(dx) * 60 : 0), e.y); }
    } else { nav(e.x, e.y); inp.shoot = vert ? (dy > 0 ? "down" : "up") : (dx > 0 ? "right" : "left"); }
    if (Math.hypot(dx, dy) < 50) go(p.x - dx, p.y - dy);
    inp.active = Math.random() < 0.01;
    // seitlich ausweichen, wenn blockiert
    if (G.time % 2 < 0.4) inp.move = { x: -inp.move.y, y: inp.move.x };
  } else if (room.trapdoor) {
    const pd = (room.pedestals || []).find((x) => !x.taken && !x.price && !x.hearts);
    if (pd) nav(pd.x, pd.y); else nav(room.trapdoor.x, room.trapdoor.y);
  } else {
    const items = (room.pedestals || []).find((x) => !x.taken && !x.price && !x.hearts);
    const pick = G.pickups.find((k) => !k.taken);
    if (items) nav(items.x, items.y);
    else if (room.enc && !room.npcState) nav(G.botChoice === "dark" ? 490 : 230, 300);
    else if (pick && (pick.kind !== "fish" && pick.kind !== "halfFish" || p.hp < p.stats.maxHp)) nav(pick.x, pick.y);
    else {
      // nächste Tür: bevorzugt unbesuchte Räume, Bossraum zuletzt
      if (!G.botTarget || G.botTarget.room !== room) {
        G.botTarget = { room, dir: firstStep(G, room) };
      }
      const dir = G.botTarget.dir;
      if (dir) {
        const [tx, ty] = DOOR_POS[dir];
        // erst auf Türachse, dann durch
        const inner = { n: [ROOM_W / 2, IN_Y0 + 20], s: [ROOM_W / 2, IN_Y1 - 16], w: [IN_X0 + 20, ROOM_H / 2], e: [IN_X1 - 20, ROOM_H / 2] }[dir];
        const near = Math.hypot(p.x - inner[0], p.y - inner[1]) < 26 ||
          (dir === "n" && p.y < inner[1] && Math.abs(p.x - tx) < 12) || (dir === "s" && p.y > inner[1] && Math.abs(p.x - tx) < 12) ||
          (dir === "w" && p.x < inner[0] && Math.abs(p.y - ty) < 12) || (dir === "e" && p.x > inner[0] && Math.abs(p.y - ty) < 12);
        if (near) go(tx, ty); else nav(inner[0], inner[1]);
      }
    }
    // festgefahren? zufällig bewegen
    if (G.botStuck > 2.5) inp.move = { x: Math.cos(G.time * 3), y: Math.sin(G.time * 2.3) };
  }
  const moved = Math.hypot(p.x - (G.botLast?.x ?? 0), p.y - (G.botLast?.y ?? 0));
  G.botStuck = moved < 0.5 ? (G.botStuck || 0) + 1 / 60 : 0;
  if (G.botStuck > 4) G.botStuck = 0;
  G.botLast = { x: p.x, y: p.y };
  G.botInput = inp;
}
function firstStep(G, start) {
  // Breitensuche im Raumgraph: zum nächsten unbesuchten Raum (Boss zuletzt)
  const rooms = [...G.floor.rooms.values()];
  const othersLeft = rooms.some((r) => !r.visited && r.type !== "boss");
  const goal = (r) => (othersLeft ? !r.visited && r.type !== "boss" : r.type === "boss");
  const prev = new Map([[start, null]]), q = [start];
  while (q.length) {
    const r = q.shift();
    if (r !== start && goal(r)) {
      let cur = r; while (prev.get(cur).room !== start) cur = prev.get(cur).room;
      return prev.get(cur).dir;
    }
    for (const [dir, d] of Object.entries(r.doors)) {
      if (prev.has(d.to) || (d.locked && G.run.keys === 0)) continue;
      if (d.to.type === "boss" && othersLeft) continue;
      prev.set(d.to, { room: r, dir }); q.push(d.to);
    }
  }
  return Object.keys(start.doors)[0];
}
