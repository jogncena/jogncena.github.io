// Start + Spielschleife
import { Game } from "./game.js";

const canvas = document.getElementById("screen");
const game = new Game(canvas);
window.__G = game;   // für Tests / Debug

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  try {
    game.update(dt);
    game.render();
  } catch (err) {
    console.error(err);
    throw err;
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
