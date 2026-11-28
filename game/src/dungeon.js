// Ebenen-Generator: Raumraster, Sonderräume, Hindernis-Layouts, Gegner-Spawns
import { RNG, COLS, ROWS } from "./util.js";
import { FLOORS } from "./floors.js";

// . frei  R Fels  P Grube  T Dornen  U zerbrechlicher Krug
const LAYOUTS = [
  [".............", ".............", ".............", ".............", ".............", ".............", "............."],
  [".............", ".RR.......RR.", ".R.........R.", ".............", ".R.........R.", ".RR.......RR.", "............."],
  [".............", ".............", "....RRRRR....", "....R...R....", "....RRRRR....", ".............", "............."],
  [".............", "..R...R...R..", ".............", ".............", ".............", "..R...R...R..", "............."],
  [".............", ".PPP.....PPP.", ".PPP.....PPP.", ".............", ".PPP.....PPP.", ".PPP.....PPP.", "............."],
  [".............", ".............", "...PPPPPPP...", "...P.....P...", "...PPPPPPP...", ".............", "............."],
  ["U...........U", ".T.........T.", ".............", ".....RRR.....", ".............", ".T.........T.", "U...........U"],
  [".............", ".R..R...R..R.", ".............", "..T.......T..", ".............", ".R..R...R..R.", "............."],
  ["..R.......R..", "..R.......R..", "..R...U...R..", ".............", "..R...U...R..", "..R.......R..", "..R.......R.."],
  [".............", "....T...T....", "...TT...TT...", ".............", "...TT...TT...", "....T...T....", "............."],
  ["RR.........RR", "R...........R", ".............", ".............", ".............", "R...........R", "RR.........RR"],
  [".............", ".PP.......PP.", "..P.......P..", ".....RRR.....", "..P.......P..", ".PP.......PP.", "............."],
  ["U.U.......U.U", ".............", "....R...R....", ".............", "....R...R....", ".............", "U.U.......U.U"],
  [".............", "..RRR...RRR..", ".............", ".....PPP.....", ".............", "..RRR...RRR..", "............."],
];

const DIRS = { n: [0, -1], s: [0, 1], w: [-1, 0], e: [1, 0] };
const OPP = { n: "s", s: "n", w: "e", e: "w" };
export const DOOR_CELLS = { n: [6, 0], s: [6, ROWS - 1], w: [0, 3], e: [COLS - 1, 3] };

export function generateFloor(index, seed) {
  const rng = new RNG(seed * 7919 + index * 104729);
  const final = index === FLOORS.length - 1;
  const want = final ? 6 : 8 + index * 2;
  const specials = final ? ["boss", "treasure"] : index === 0 ? ["boss", "treasure", "shop", "encounter"] : ["boss", "treasure", "shop", "encounter", "shrine"];

  for (let attempt = 0; attempt < 300; attempt++) {
    const cells = new Map();
    const key = (x, y) => x + "," + y;
    const start = [4, 4];
    cells.set(key(...start), { gx: 4, gy: 4, dist: 0 });
    const queue = [[4, 4]];
    while (queue.length && cells.size < want) {
      const [x, y] = queue.shift();
      for (const d of rng.shuffle(Object.keys(DIRS))) {
        const nx = x + DIRS[d][0], ny = y + DIRS[d][1];
        if (nx < 0 || ny < 0 || nx > 8 || ny > 8 || cells.has(key(nx, ny))) continue;
        if (cells.size >= want || !rng.chance(0.5)) continue;
        let neigh = 0;
        for (const dd of Object.values(DIRS)) if (cells.has(key(nx + dd[0], ny + dd[1]))) neigh++;
        if (neigh > 1) continue;
        cells.set(key(nx, ny), { gx: nx, gy: ny, dist: cells.get(key(x, y)).dist + 1 });
        queue.push([nx, ny]);
      }
      if (!queue.length && cells.size < want) queue.push(...[...cells.values()].map((c) => [c.gx, c.gy]));
    }
    if (cells.size < want) continue;
    const neighbours = (c) => Object.keys(DIRS).filter((d) => cells.has(key(c.gx + DIRS[d][0], c.gy + DIRS[d][1])));
    const deadEnds = [...cells.values()].filter((c) => !(c.gx === 4 && c.gy === 4) && neighbours(c).length === 1).sort((a, b) => b.dist - a.dist);
    if (deadEnds.length < specials.length || deadEnds[0].dist < 3) continue;

    // Räume anlegen
    const rooms = new Map();
    for (const c of cells.values()) {
      rooms.set(key(c.gx, c.gy), {
        gx: c.gx, gy: c.gy, dist: c.dist, type: "normal", seed: rng.int(1, 1e9), doors: {},
        visited: false, seen: false, cleared: false, decals: [], pickups: [], urns: [],
      });
    }
    const startRoom = rooms.get(key(4, 4));
    startRoom.type = "start";
    specials.forEach((type, i) => { rooms.get(key(deadEnds[i].gx, deadEnds[i].gy)).type = type; });
    for (const room of rooms.values()) {
      for (const d of Object.keys(DIRS)) {
        const other = rooms.get(key(room.gx + DIRS[d][0], room.gy + DIRS[d][1]));
        if (other) room.doors[d] = { to: other, open: true, type: other.type === "start" ? "normal" : other.type, locked: false };
      }
    }
    // Schatzraum ab Ebene 2 verschlossen
    for (const room of rooms.values()) for (const d of Object.keys(room.doors)) {
      const door = room.doors[d];
      if (door.to.type === "treasure" && index >= 1) { door.locked = true; door.to.doors[OPP[d]].locked = true; }
      if (room.type !== "normal" && room.type !== "start" && door.to.type === "normal") door.type = room.type;
    }
    for (const room of rooms.values()) buildRoom(room, index, rng);
    return { index, rooms, start: startRoom, key };
  }
  throw new Error("Ebene konnte nicht generiert werden");
}

function emptyGrid() { return Array.from({ length: ROWS }, () => new Array(COLS).fill(".")); }

function buildRoom(room, floorIndex, rng) {
  const th = FLOORS[floorIndex];
  room.grid = emptyGrid();
  room.spawns = [];
  if (room.type === "normal") {
    let lay = rng.pick(LAYOUTS.slice(room.dist < 2 ? 0 : 1));
    if (rng.chance(0.15)) lay = LAYOUTS[0];
    const flipX = rng.chance(0.5), flipY = rng.chance(0.5);
    for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
      room.grid[r][c] = lay[flipY ? ROWS - 1 - r : r][flipX ? COLS - 1 - c : c];
    }
    // Türen freihalten
    for (const d of Object.keys(DOOR_CELLS)) {
      const [c, r] = DOOR_CELLS[d];
      for (let k = 0; k < 2; k++) {
        const cc = d === "w" ? c + k : d === "e" ? c - k : c, rr = d === "n" ? r + k : d === "s" ? r - k : r;
        room.grid[rr][cc] = ".";
      }
    }
    if (!connected(room.grid)) room.grid = emptyGrid();
    fillPockets(room.grid);
    // Gegner
    const free = [];
    for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
      if (room.grid[r][c] !== ".") continue;
      const nearDoor = Object.values(DOOR_CELLS).some(([dc, dr]) => Math.abs(dc - c) + Math.abs(dr - r) < 4);
      if (!nearDoor) free.push([c, r]);
    }
    rng.shuffle(free);
    const count = Math.min(free.length, rng.int(3, 5) + floorIndex + (room.dist > 3 ? 1 : 0));
    const groupType = rng.weighted(th.enemies);
    for (let i = 0; i < count; i++) {
      const type = rng.chance(0.55) ? groupType : rng.weighted(th.enemies);
      if (type === "wasp") { for (let k = 0; k < 2; k++) room.spawns.push({ type, c: free[i][0], r: free[i][1], ox: k * 10 }); continue; }
      room.spawns.push({ type, c: free[i][0], r: free[i][1] });
    }
  }
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) if (room.grid[r][c] === "U") { room.urns.push({ c, r, hp: 3 }); room.grid[r][c] = "u"; }
  if (room.type !== "normal" && room.type !== "boss") room.cleared = true;
  if (room.type === "start") room.cleared = true;
}

function connected(grid) {
  const pass = (c, r) => grid[r]?.[c] === "." || grid[r]?.[c] === "U";
  const seen = new Set(), stack = [DOOR_CELLS.n];
  while (stack.length) {
    const [c, r] = stack.pop(), k = c + "," + r;
    if (seen.has(k) || !pass(c, r)) continue;
    seen.add(k);
    stack.push([c + 1, r], [c - 1, r], [c, r + 1], [c, r - 1]);
  }
  return Object.values(DOOR_CELLS).every(([c, r]) => seen.has(c + "," + r));
}

// Abgeschlossene Taschen (von keiner Tür erreichbar) mit Fels füllen
function fillPockets(grid) {
  const pass = (c, r) => r >= 0 && c >= 0 && r < ROWS && c < COLS && (grid[r][c] === "." || grid[r][c] === "U" || grid[r][c] === "T");
  const seen = new Set(), stack = [DOOR_CELLS.n];
  while (stack.length) {
    const [c, r] = stack.pop(), k = c + "," + r;
    if (seen.has(k) || !pass(c, r)) continue;
    seen.add(k);
    stack.push([c + 1, r], [c - 1, r], [c, r + 1], [c, r - 1]);
  }
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) if (pass(c, r) && !seen.has(c + "," + r)) grid[r][c] = "R";
}
