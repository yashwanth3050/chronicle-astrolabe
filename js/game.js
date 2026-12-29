import { GAME_CONFIG } from "./config.js";

export class Game {
  constructor(canvas, ctx, input) {
    this.canvas = canvas;
    this.ctx = ctx;
    this.input = input;

    this.width = GAME_CONFIG.WIDTH;
    this.height = GAME_CONFIG.HEIGHT;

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

    // Clear canvas
    ctx.fillStyle = GAME_CONFIG.BACKGROUND_COLOR;
    ctx.fillRect(0, 0, this.width, this.height);

    // Subtle background grid
    ctx.strokeStyle = "rgba(255, 255, 255, 0.04)";
    ctx.lineWidth = 1;
    const step = 48;
    for (let x = step; x < this.width; x += step) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, this.height);
      ctx.stroke();
    }
    for (let y = step; y < this.height; y += step) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(this.width, y);
      ctx.stroke();
    }

    // Draw player placeholder
    ctx.beginPath();
    ctx.arc(this.player.x, this.player.y, this.player.radius, 0, Math.PI * 2);
    ctx.fillStyle = this.player.color;
    ctx.fill();
    ctx.strokeStyle = "#f5e39c";
    ctx.lineWidth = 2;
    ctx.stroke();

    // Minimal HUD
    ctx.fillStyle = "rgba(230, 233, 242, 0.85)";
    ctx.font = "14px system-ui, -apple-system, sans-serif";
    ctx.fillText(`FPS: ${this.fps}`, 16, 26);
    ctx.fillText("Move: WASD / Arrows  |  Reset: R", 16, 48);
    ctx.fillText(
      `Mouse: ${Math.round(this.input.mouse.x)}, ${Math.round(this.input.mouse.y)}`,
      16,
      this.height - 16
    );
  }
}
