import { GAME_CONFIG } from "./config.js";
import { InputHandler } from "./input.js";
import { Game } from "./game.js";

function setupCanvas(canvas) {
  const dpr = window.devicePixelRatio || 1;
  canvas.width = GAME_CONFIG.WIDTH * dpr;
  canvas.height = GAME_CONFIG.HEIGHT * dpr;
  canvas.style.width = `${GAME_CONFIG.WIDTH}px`;
  canvas.style.height = `${GAME_CONFIG.HEIGHT}px`;

  const ctx = canvas.getContext("2d");
  ctx.scale(dpr, dpr);
  return ctx;
}

window.addEventListener("DOMContentLoaded", () => {
  const canvas = document.getElementById("game-canvas");
  if (!canvas) {
    throw new Error('Canvas element with id "game-canvas" not found.');
  }

  const ctx = setupCanvas(canvas);
  const input = new InputHandler(canvas);
  const game = new Game(canvas, ctx, input);

  game.start();
});
