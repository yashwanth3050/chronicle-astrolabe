/**
 * Interactive Astrolabe Player Interface
 * Includes altitude rings, rotatable alidade & rete, target alignment indicators,
 * visible clickable controls, and navigation instructions.
 */

const TWO_PI = Math.PI * 2;

function normalizeDeg(deg) {
  let d = deg % 360;
  if (d < 0) d += 360;
  return d;
}

function shortestAngleDiff(a, b) {
  let diff = normalizeDeg(a - b);
  if (diff > 180) diff -= 360;
  return Math.abs(diff);
}

export class AstrolabeUI {
  constructor(width, height) {
    this.width = width;
    this.height = height;
    this.cx = width / 2;
    this.cy = height / 2;
    this.radius = 152;

    // Player-controlled astrolabe state
    this.alidadeAngle = 0; // degrees (0 = North/Top, clockwise)
    this.altitude = 45; // degrees (10..85)
    this.targetAngle = 128; // target bearing
    this.targetAltitude = 60; // target altitude

    this.angleTolerance = 6; // degrees
    this.altitudeTolerance = 5; // degrees
    this.isAligned = false;
    this.alignedCount = 0;
    this.alignmentHold = 0; // seconds held in alignment

    this.dragging = false;

    // Visible interactive buttons on the parchment margins
    this.buttons = [
      { id: "rot-ccw", x: 52, y: 185, w: 42, h: 28, label: "⟲ Q", action: () => this.rotate(-12) },
      { id: "rot-cw", x: 100, y: 185, w: 42, h: 28, label: "E ⟳", action: () => this.rotate(12) },
      { id: "alt-down", x: 52, y: 222, w: 42, h: 28, label: "− S", action: () => this.adjustAltitude(-5) },
      { id: "alt-up", x: 100, y: 222, w: 42, h: 28, label: "W +", action: () => this.adjustAltitude(5) },
      { id: "new-target", x: 52, y: 318, w: 90, h: 28, label: "New Star", action: () => this.randomizeTarget() },
      { id: "reset", x: 52, y: 354, w: 90, h: 28, label: "Reset (R)", action: () => this.reset() },
    ];
  }

  reset() {
    this.alidadeAngle = 0;
    this.altitude = 45;
    this.alignmentHold = 0;
    this.targetAngle = 128;
    this.targetAltitude = 60;
  }

  randomizeTarget() {
    this.targetAngle = Math.floor(Math.random() * 36) * 10;
    this.targetAltitude = 20 + Math.floor(Math.random() * 13) * 5;
    this.alignmentHold = 0;
  }

  rotate(deg) {
    this.alidadeAngle = normalizeDeg(this.alidadeAngle + deg);
  }

  adjustAltitude(deg) {
    this.altitude = Math.max(10, Math.min(85, this.altitude + deg));
  }

  altitudeToRadius(alt) {
    // 90° = center, 0° = outer rim
    return ((90 - alt) / 90) * this.radius;
  }

  update(dt, input) {
    // Keyboard continuous controls
    const rotSpeed = 68; // deg/s
    const altSpeed = 32; // deg/s

    if (input.isKeyDown("KeyQ") || input.isKeyDown("KeyA") || input.isKeyDown("ArrowLeft")) {
      this.rotate(-rotSpeed * dt);
    }
    if (input.isKeyDown("KeyE") || input.isKeyDown("KeyD") || input.isKeyDown("ArrowRight")) {
      this.rotate(rotSpeed * dt);
    }
    if (input.isKeyDown("KeyW") || input.isKeyDown("ArrowUp")) {
      this.adjustAltitude(altSpeed * dt);
    }
    if (input.isKeyDown("KeyS") || input.isKeyDown("ArrowDown")) {
      this.adjustAltitude(-altSpeed * dt);
    }
    if (input.wasKeyJustPressed("KeyR")) {
      this.reset();
    }
    if (input.wasKeyJustPressed("Space") && this.isAligned) {
      this.alignedCount += 1;
      this.randomizeTarget();
    }

    // Mouse click handling for buttons & direct astrolabe dragging
    const mx = input.mouse.x;
    const my = input.mouse.y;

    if (input.mouse.justClicked) {
      let hitButton = false;
      for (const btn of this.buttons) {
        if (mx >= btn.x && mx <= btn.x + btn.w && my >= btn.y && my <= btn.y + btn.h) {
          btn.action();
          hitButton = true;
          break;
        }
      }

      if (!hitButton) {
        const dist = Math.hypot(mx - this.cx, my - this.cy);
        if (dist <= this.radius + 20) {
          this.dragging = true;
        }
      }
    }

    if (!input.mouse.isDown) {
      this.dragging = false;
    }

    if (this.dragging) {
      const dx = mx - this.cx;
      const dy = my - this.cy;
      const angleRad = Math.atan2(dy, dx) + Math.PI / 2;
      this.alidadeAngle = normalizeDeg((angleRad * 180) / Math.PI);

      const dist = Math.min(this.radius, Math.hypot(dx, dy));
      this.altitude = Math.max(10, Math.min(85, 90 - (dist / this.radius) * 90));
    }

    // Compute alignment state
    const angleErr = shortestAngleDiff(this.alidadeAngle, this.targetAngle);
    const altErr = Math.abs(this.altitude - this.targetAltitude);
    this.isAligned = angleErr <= this.angleTolerance && altErr <= this.altitudeTolerance;

    if (this.isAligned) {
      this.alignmentHold += dt;
    } else {
      this.alignmentHold = Math.max(0, this.alignmentHold - dt * 2);
    }
  }

  render(ctx, input) {
    this.drawAltitudeRings(ctx);
    this.drawTargetStar(ctx);
    this.drawAlidade(ctx);
    this.drawLeftControls(ctx, input);
    this.drawRightAlignmentPanel(ctx);
    this.drawNavigationBar(ctx);
  }

  drawAltitudeRings(ctx) {
    ctx.save();
    ctx.translate(this.cx, this.cy);

    const ringAlts = [15, 30, 45, 60, 75];
    ctx.font = 'italic 10px "Georgia", serif';
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";

    for (const alt of ringAlts) {
      const r = this.altitudeToRadius(alt);
      const isHighlighted = Math.abs(this.altitude - alt) < 3;

      ctx.strokeStyle = isHighlighted
        ? "rgba(255, 224, 128, 0.72)"
        : "rgba(224, 185, 86, 0.28)";
      ctx.lineWidth = isHighlighted ? 1.8 : 1;
      ctx.setLineDash(alt === 45 ? [5, 4] : []);
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, TWO_PI);
      ctx.stroke();

      ctx.fillStyle = "rgba(245, 225, 165, 0.72)";
      ctx.fillText(`${alt}°`, 0, -r + 8);
    }
    ctx.setLineDash([]);

    // Active player altitude ring
    const activeR = this.altitudeToRadius(this.altitude);
    ctx.strokeStyle = this.isAligned
      ? "rgba(104, 224, 160, 0.85)"
      : "rgba(122, 198, 255, 0.75)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, activeR, 0, TWO_PI);
    ctx.stroke();

    // Cardinal bearing labels around outer rim
    const cardinals = [
      { label: "N 0°", a: 0 },
      { label: "E 90°", a: 90 },
      { label: "S 180°", a: 180 },
      { label: "W 270°", a: 270 },
    ];
    ctx.fillStyle = "#f5dc8c";
    ctx.font = 'bold 11px "Georgia", serif';
    for (const c of cardinals) {
      const rad = ((c.a - 90) * Math.PI) / 180;
      ctx.fillText(c.label, Math.cos(rad) * (this.radius + 18), Math.sin(rad) * (this.radius + 18));
    }

    ctx.restore();
  }

  drawTargetStar(ctx) {
    const rad = ((this.targetAngle - 90) * Math.PI) / 180;
    const r = this.altitudeToRadius(this.targetAltitude);
    const tx = this.cx + Math.cos(rad) * r;
    const ty = this.cy + Math.sin(rad) * r;

    ctx.save();
    ctx.translate(tx, ty);

    // Glow
    const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, 22);
    glow.addColorStop(
      0,
      this.isAligned ? "rgba(104, 224, 160, 0.85)" : "rgba(255, 200, 90, 0.75)"
    );
    glow.addColorStop(1, "rgba(255, 200, 90, 0)");
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, 0, 22, 0, TWO_PI);
    ctx.fill();

    // Target reticle ring
    ctx.strokeStyle = this.isAligned ? "#68e0a0" : "rgba(255, 210, 115, 0.85)";
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(0, 0, 11, 0, TWO_PI);
    ctx.stroke();

    // 4-point star
    ctx.fillStyle = this.isAligned ? "#b8ffda" : "#fff0be";
    ctx.beginPath();
    ctx.moveTo(0, -8);
    ctx.lineTo(2.2, -2.2);
    ctx.lineTo(8, 0);
    ctx.lineTo(2.2, 2.2);
    ctx.lineTo(0, 8);
    ctx.lineTo(-2.2, 2.2);
    ctx.lineTo(-8, 0);
    ctx.lineTo(-2.2, -2.2);
    ctx.closePath();
    ctx.fill();

    ctx.restore();
  }

  drawAlidade(ctx) {
    const rad = ((this.alidadeAngle - 90) * Math.PI) / 180;
    const activeR = this.altitudeToRadius(this.altitude);
    const px = Math.cos(rad) * activeR;
    const py = Math.sin(rad) * activeR;

    ctx.save();
    ctx.translate(this.cx, this.cy);

    // Alidade sighting bar
    ctx.save();
    ctx.rotate(rad);
    ctx.strokeStyle = this.isAligned ? "#68e0a0" : "#e6be58";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-this.radius * 0.72, 0);
    ctx.lineTo(this.radius, 0);
    ctx.stroke();

    // Pointer tip
    ctx.fillStyle = this.isAligned ? "#68e0a0" : "#f5dc8c";
    ctx.beginPath();
    ctx.moveTo(this.radius + 8, 0);
    ctx.lineTo(this.radius - 6, -5);
    ctx.lineTo(this.radius - 6, 5);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // Active altitude sight node
    ctx.beginPath();
    ctx.arc(px, py, 6.5, 0, TWO_PI);
    ctx.fillStyle = this.isAligned ? "#68e0a0" : "#7ac6ff";
    ctx.fill();
    ctx.strokeStyle = "#141d33";
    ctx.lineWidth = 2;
    ctx.stroke();

    // Center pin
    ctx.beginPath();
    ctx.arc(0, 0, 7, 0, TWO_PI);
    ctx.fillStyle = "#c89b3c";
    ctx.fill();
    ctx.strokeStyle = "#5c2317";
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.restore();
  }

  drawLeftControls(ctx, input) {
    const mx = input.mouse.x;
    const my = input.mouse.y;

    ctx.save();
    ctx.fillStyle = "#5c2317";
    ctx.font = 'bold 12px "Georgia", serif';
    ctx.textAlign = "left";
    ctx.fillText("Astrolabe Controls", 44, 168);

    ctx.fillStyle = "rgba(74, 42, 22, 0.85)";
    ctx.font = 'italic 11px "Georgia", serif';
    ctx.fillText(`Bearing: ${Math.round(this.alidadeAngle)}°`, 46, 268);
    ctx.fillText(`Altitude: ${Math.round(this.altitude)}°`, 46, 286);

    for (const btn of this.buttons) {
      const hovered = mx >= btn.x && mx <= btn.x + btn.w && my >= btn.y && my <= btn.y + btn.h;

      ctx.fillStyle = hovered ? "#d9b664" : "#efe0bc";
      ctx.strokeStyle = hovered ? "#5c2317" : "#8c6230";
      ctx.lineWidth = 1.5;

      ctx.beginPath();
      ctx.roundRect(btn.x, btn.y, btn.w, btn.h, 4);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = "#3e2211";
      ctx.font = 'bold 11px "Georgia", serif';
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(btn.label, btn.x + btn.w / 2, btn.y + btn.h / 2);
    }

    ctx.restore();
  }

  drawRightAlignmentPanel(ctx) {
    const x = 824;
    const angleErr = Math.round(shortestAngleDiff(this.alidadeAngle, this.targetAngle));
    const altErr = Math.round(Math.abs(this.altitude - this.targetAltitude));

    ctx.save();
    ctx.fillStyle = "#5c2317";
    ctx.font = 'bold 12px "Georgia", serif';
    ctx.textAlign = "left";
    ctx.fillText("Alignment Status", x, 168);

    // Status badge
    ctx.fillStyle = this.isAligned ? "#1f593b" : "#5c2c1e";
    ctx.beginPath();
    ctx.roundRect(x, 182, 108, 28, 4);
    ctx.fill();
    ctx.strokeStyle = "#c89b3c";
    ctx.lineWidth = 1.4;
    ctx.stroke();

    ctx.fillStyle = this.isAligned ? "#b8ffda" : "#f5dc8c";
    ctx.font = 'bold 11px "Georgia", serif';
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(this.isAligned ? "✦ ALIGNED ✦" : "CALIBRATING", x + 54, 196);

    // Target readings & error deltas
    ctx.textAlign = "left";
    ctx.fillStyle = "rgba(74, 42, 22, 0.9)";
    ctx.font = 'italic 11px "Georgia", serif';
    ctx.fillText(`Target Az: ${Math.round(this.targetAngle)}°`, x, 232);
    ctx.fillText(`Target Alt: ${Math.round(this.targetAltitude)}°`, x, 250);
    ctx.fillText(`Δ Azimuth: ${angleErr}°`, x, 276);
    ctx.fillText(`Δ Altitude: ${altErr}°`, x, 294);

    // Alignment meter bars
    const azPct = Math.max(0, 1 - angleErr / 60);
    const altPct = Math.max(0, 1 - altErr / 45);
    this.drawMeterBar(ctx, x, 316, 108, 8, azPct, this.isAligned);
    this.drawMeterBar(ctx, x, 332, 108, 8, altPct, this.isAligned);

    ctx.fillStyle = "#5c2317";
    ctx.font = 'bold 11px "Georgia", serif';
    ctx.fillText(`Charts Logged: ${this.alignedCount}`, x, 362);

    if (this.isAligned) {
      ctx.fillStyle = "#1f593b";
      ctx.font = 'italic 11px "Georgia", serif';
      ctx.fillText("Press SPACE to log", x, 382);
    }

    ctx.restore();
  }

  drawMeterBar(ctx, x, y, w, h, pct, aligned) {
    ctx.fillStyle = "rgba(74, 42, 22, 0.2)";
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = aligned ? "#2f8f5b" : "#b8862b";
    ctx.fillRect(x, y, w * pct, h);
    ctx.strokeStyle = "#6e4720";
    ctx.lineWidth = 1;
    ctx.strokeRect(x, y, w, h);
  }

  drawNavigationBar(ctx) {
    ctx.save();
    ctx.fillStyle = "rgba(74, 42, 22, 0.88)";
    ctx.font = 'italic 11px "Georgia", serif';
    ctx.textAlign = "center";
    ctx.fillText(
      "Drag astrolabe or use Q/E (A/D) to rotate alidade · W/S to adjust altitude · Align with star & press Space to log",
      this.cx,
      this.height - 68
    );
    ctx.restore();
  }
}
