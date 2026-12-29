import { GAME_CONFIG } from "./config.js";
import { ManuscriptEnvironment } from "./manuscript.js";

export class Game {
  constructor(canvas, ctx, input) {
    this.canvas = canvas;
    this.ctx = ctx;
    this.input = input;

    this.width = GAME_CONFIG.WIDTH;
    this.height = GAME_CONFIG.HEIGHT;

    this.environment = new ManuscriptEnvironment(this.width, this.height);

    this.isRunning = false;
    this.rafId = null;
    this.lastTimestamp = 0;
    this.elapsedTime = 0;
    this.fps = 0;

    // Basic placeholder entity to verify input and rendering loop
    this.player = {
      x: this.width / 2,
      y: this.height / 2,
      radius: 18,
      speed: 240,
      color: "#d4af37",
    };
  }

  init() {
    this.player.x = this.width / 2;
    this.player.y = this.height / 2;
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

    let dx = 0;
    let dy = 0;

    if (this.input.isKeyDown("ArrowLeft") || this.input.isKeyDown("KeyA")) dx -= 1;
    if (this.input.isKeyDown("ArrowRight") || this.input.isKeyDown("KeyD")) dx += 1;
    if (this.input.isKeyDown("ArrowUp") || this.input.isKeyDown("KeyW")) dy -= 1;
    if (this.input.isKeyDown("ArrowDown") || this.input.isKeyDown("KeyS")) dy += 1;

    if (dx !== 0 && dy !== 0) {
      const inv = 1 / Math.SQRT2;
      dx *= inv;
      dy *= inv;
    }

    this.player.x += dx * this.player.speed * dt;
    this.player.y += dy * this.player.speed * dt;

    // Keep player inside canvas bounds
    const r = this.player.radius;
    this.player.x = Math.max(r, Math.min(this.width - r, this.player.x));
    this.player.y = Math.max(r, Math.min(this.height - r, this.player.y));

    if (this.input.wasKeyJustPressed("KeyR")) {
      this.init();
    }
  }

  render() {
    const ctx = this.ctx;

    // Render medieval illuminated manuscript environment
    this.environment.render(ctx, this.elapsedTime);

    // Draw player placeholder (small gilded astrolabe pointer)
    ctx.beginPath();
    ctx.arc(this.player.x, this.player.y, this.player.radius, 0, Math.PI * 2);
    ctx.fillStyle = this.player.color;
    ctx.fill();
    ctx.strokeStyle = "#f5e39c";
    ctx.lineWidth = 2;
    ctx.stroke();

    // Minimal HUD tucked into the top corners of the parchment
    ctx.fillStyle = "rgba(74, 42, 22, 0.8)";
    ctx.font = 'italic 12px "Georgia", serif';
    ctx.textAlign = "left";
    ctx.fillText(`FPS: ${this.fps}`, 36, 36);
    ctx.textAlign = "right";
    ctx.fillText("WASD / Arrows  ·  Reset: R", this.width - 36, 36);
    ctx.textAlign = "left";
  }
}
