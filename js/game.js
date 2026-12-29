import { GAME_CONFIG } from "./config.js";
import { ManuscriptEnvironment } from "./manuscript.js";
import { AstrolabeUI } from "./astrolabe.js";

export class Game {
  constructor(canvas, ctx, input) {
    this.canvas = canvas;
    this.ctx = ctx;
    this.input = input;

    this.width = GAME_CONFIG.WIDTH;
    this.height = GAME_CONFIG.HEIGHT;

    this.environment = new ManuscriptEnvironment(this.width, this.height);
    this.astrolabe = new AstrolabeUI(this.width, this.height);

    this.isRunning = false;
    this.rafId = null;
    this.lastTimestamp = 0;
    this.elapsedTime = 0;
    this.fps = 0;
  }

  init() {
    this.astrolabe.reset();
    this.elapsedTime = 0;
    this.lastTimestamp = 0;
  }

  start() {
    if (this.isRunning) return;
    this.init();
    this.isRunning = true;
    this.rafId = requestAnimationFrame((ts) => this.loop(ts));
  }

  stop() {
    this.isRunning = false;
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  loop(timestamp) {
    if (!this.isRunning) return;

    if (this.lastTimestamp === 0) {
      this.lastTimestamp = timestamp;
    }

    const rawDt = (timestamp - this.lastTimestamp) / 1000;
    const dt = Math.min(rawDt, GAME_CONFIG.MAX_DELTA_TIME);
    this.lastTimestamp = timestamp;

    if (rawDt > 0) {
      this.fps = Math.round(1 / rawDt);
    }

    this.update(dt);
    this.render();
    this.input.endFrame();

    this.rafId = requestAnimationFrame((ts) => this.loop(ts));
  }

  update(dt) {
    this.elapsedTime += dt;
    this.astrolabe.update(dt, this.input);
  }

  render() {
    const ctx = this.ctx;

    // Render medieval illuminated manuscript environment
    this.environment.render(ctx, this.elapsedTime);

    // Render interactive astrolabe controls, altitude rings, alignment indicators & instructions
    this.astrolabe.render(ctx, this.input);

    // Minimal FPS tucked into top-left corner
    ctx.fillStyle = "rgba(74, 42, 22, 0.78)";
    ctx.font = 'italic 11px "Georgia", serif';
    ctx.textAlign = "left";
    ctx.fillText(`FPS: ${this.fps}`, 36, 36);
  }
}
