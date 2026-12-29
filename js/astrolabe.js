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

    // Three independent parchment-seal altitude rings
    this.rings = [
      {
        id: 0,
        name: "Outer (30°)",
        innerR: 112,
        outerR: 146,
        symbol: "☉",
        angle: 35,
        targetAngle: 0,
        fill: "rgba(232, 208, 158, 0.22)",
        stroke: "#d4af37",
      },
      {
        id: 1,
        name: "Middle (45°)",
        innerR: 72,
        outerR: 106,
        symbol: "☽",
        angle: 220,
        targetAngle: 0,
        fill: "rgba(214, 182, 126, 0.24)",
        stroke: "#e0c26b",
      },
      {
        id: 2,
        name: "Inner (75°)",
        innerR: 34,
        outerR: 66,
        symbol: "✦",
        angle: 140,
        targetAngle: 0,
        fill: "rgba(196, 158, 98, 0.26)",
        stroke: "#f0d47e",
      },
    ];

    this.selectedRing = 0; // 0 = Outer, 1 = Middle, 2 = Inner
    this.ringTolerance = 8; // degrees
    this.isAligned = false;
    this.alignedCount = 0;

    // Drag tracking for independent ring rotation
    this.draggingRing = -1;
    this.dragStartAngle = 0;
    this.ringStartAngle = 0;

    // Visible interactive buttons on the parchment margins
    this.buttons = [
      { id: "ring-0", x: 46, y: 182, w: 30, h: 24, label: "I", action: () => (this.selectedRing = 0) },
      { id: "ring-1", x: 81, y: 182, w: 30, h: 24, label: "II", action: () => (this.selectedRing = 1) },
      { id: "ring-2", x: 116, y: 182, w: 30, h: 24, label: "III", action: () => (this.selectedRing = 2) },
      { id: "rot-ccw", x: 46, y: 214, w: 48, h: 28, label: "⟲ Q", action: () => this.rotateSelected(-15) },
      { id: "rot-cw", x: 98, y: 214, w: 48, h: 28, label: "E ⟳", action: () => this.rotateSelected(15) },
      { id: "new-seal", x: 46, y: 318, w: 100, h: 28, label: "New Seal", action: () => this.randomizeTargets() },
      { id: "reset", x: 46, y: 354, w: 100, h: 28, label: "Reset (R)", action: () => this.reset() },
    ];
  }

  reset() {
    this.rings[0].angle = 35;
    this.rings[1].angle = 220;
    this.rings[2].angle = 140;
    for (const r of this.rings) r.targetAngle = 0;
    this.selectedRing = 0;
  }

  randomizeTargets() {
    for (const r of this.rings) {
      r.targetAngle = Math.floor(Math.random() * 24) * 15;
    }
  }

  rotateSelected(deg) {
    const ring = this.rings[this.selectedRing];
    ring.angle = normalizeDeg(ring.angle + deg);
  }

  getRingAtPoint(mx, my) {
    const dist = Math.hypot(mx - this.cx, my - this.cy);
    for (const ring of this.rings) {
      if (dist >= ring.innerR && dist <= ring.outerR) {
        return ring.id;
      }
    }
    return -1;
  }

  update(dt, input) {
    // Select ring with 1/2/3 or Tab
    if (input.wasKeyJustPressed("Digit1")) this.selectedRing = 0;
    if (input.wasKeyJustPressed("Digit2")) this.selectedRing = 1;
    if (input.wasKeyJustPressed("Digit3")) this.selectedRing = 2;
    if (input.wasKeyJustPressed("Tab")) {
      this.selectedRing = (this.selectedRing + 1) % this.rings.length;
    }

    // Rotate selected ring with keyboard
    const rotSpeed = 72; // deg/s
    if (input.isKeyDown("KeyQ") || input.isKeyDown("KeyA") || input.isKeyDown("ArrowLeft")) {
      this.rotateSelected(-rotSpeed * dt);
    }
    if (input.isKeyDown("KeyE") || input.isKeyDown("KeyD") || input.isKeyDown("ArrowRight")) {
      this.rotateSelected(rotSpeed * dt);
    }
    if (input.wasKeyJustPressed("KeyR")) {
      this.reset();
    }
    if (input.wasKeyJustPressed("Space") && this.isAligned) {
      this.alignedCount += 1;
      this.randomizeTargets();
    }

    // Mouse buttons & independent ring dragging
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
        const hitRing = this.getRingAtPoint(mx, my);
        if (hitRing !== -1) {
          this.selectedRing = hitRing;
          this.draggingRing = hitRing;
          this.dragStartAngle = (Math.atan2(my - this.cy, mx - this.cx) * 180) / Math.PI;
          this.ringStartAngle = this.rings[hitRing].angle;
        }
      }
    }

    if (!input.mouse.isDown) {
      this.draggingRing = -1;
    }

    if (this.draggingRing !== -1) {
      const currentAngle = (Math.atan2(my - this.cy, mx - this.cx) * 180) / Math.PI;
      const delta = currentAngle - this.dragStartAngle;
      this.rings[this.draggingRing].angle = normalizeDeg(this.ringStartAngle + delta);
    }

    // Check if all three rings are aligned with their seal targets
    this.isAligned = this.rings.every(
      (r) => shortestAngleDiff(r.angle, r.targetAngle) <= this.ringTolerance
    );
  }

  render(ctx, input) {
    this.drawAltitudeRings(ctx);
    this.drawCenterSealPin(ctx);
    this.drawLeftControls(ctx, input);
    this.drawRightAlignmentPanel(ctx);
    this.drawNavigationBar(ctx);
  }

  drawAltitudeRings(ctx) {
    ctx.save();
    ctx.translate(this.cx, this.cy);

    // Draw outer-to-inner parchment-seal altitude rings
    for (const ring of this.rings) {
      const isSelected = ring.id === this.selectedRing;
      const err = shortestAngleDiff(ring.angle, ring.targetAngle);
      const aligned = err <= this.ringTolerance;
      const midR = (ring.innerR + ring.outerR) / 2;

      // Target seal notch on the stationary frame
      const tRad = ((ring.targetAngle - 90) * Math.PI) / 180;
      ctx.save();
      ctx.strokeStyle = aligned ? "#68e0a0" : "rgba(255, 210, 115, 0.7)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(Math.cos(tRad) * (ring.outerR - 4), Math.sin(tRad) * (ring.outerR - 4));
      ctx.lineTo(Math.cos(tRad) * (ring.outerR + 5), Math.sin(tRad) * (ring.outerR + 5));
      ctx.stroke();
      ctx.restore();

      // Rotated ring body
      ctx.save();
      ctx.rotate((ring.angle * Math.PI) / 180);

      // Ring parchment band fill
      ctx.beginPath();
      ctx.arc(0, 0, ring.outerR, 0, TWO_PI);
      ctx.arc(0, 0, ring.innerR, 0, TWO_PI, true);
      ctx.fillStyle = aligned
        ? "rgba(88, 198, 142, 0.24)"
        : isSelected
          ? "rgba(245, 216, 138, 0.3)"
          : ring.fill;
      ctx.fill();

      // Ring borders
      ctx.strokeStyle = aligned ? "#68e0a0" : isSelected ? "#ffe38a" : ring.stroke;
      ctx.lineWidth = isSelected ? 2.4 : 1.4;
      ctx.beginPath();
      ctx.arc(0, 0, ring.outerR, 0, TWO_PI);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, 0, ring.innerR, 0, TWO_PI);
      ctx.stroke();

      // Rotating degree ticks engraved on each ring
      const tickCount = ring.id === 0 ? 36 : ring.id === 1 ? 24 : 16;
      ctx.strokeStyle = isSelected ? "rgba(255, 232, 160, 0.78)" : "rgba(224, 185, 86, 0.45)";
      ctx.lineWidth = 1;
      for (let i = 0; i < tickCount; i++) {
        const a = (i / tickCount) * TWO_PI;
        const innerTick = i % 3 === 0 ? ring.innerR + 2 : ring.outerR - 8;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * innerTick, Math.sin(a) * innerTick);
        ctx.lineTo(Math.cos(a) * (ring.outerR - 2), Math.sin(a) * (ring.outerR - 2));
        ctx.stroke();
      }

      // Wax/parchment seal emblem positioned at ring's top (0° local)
      ctx.fillStyle = aligned ? "#2f8f5b" : "#7a2319";
      ctx.strokeStyle = "#f5dc8c";
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(0, -midR, 11, 0, TWO_PI);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = "#fff1c7";
      ctx.font = 'bold 12px "Georgia", serif';
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(ring.symbol, 0, -midR);

      ctx.restore();
    }

    // Cardinal reference labels around outer rim
    const cardinals = [
      { label: "N 0°", a: 0 },
      { label: "E 90°", a: 90 },
      { label: "S 180°", a: 180 },
      { label: "W 270°", a: 270 },
    ];
    ctx.fillStyle = "#f5dc8c";
    ctx.font = 'bold 11px "Georgia", serif';
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    for (const c of cardinals) {
      const rad = ((c.a - 90) * Math.PI) / 180;
      ctx.fillText(c.label, Math.cos(rad) * (this.radius + 14), Math.sin(rad) * (this.radius + 14));
    }

    ctx.restore();
  }

  drawCenterSealPin(ctx) {
    ctx.save();
    ctx.translate(this.cx, this.cy);

    ctx.beginPath();
    ctx.arc(0, 0, 22, 0, TWO_PI);
    ctx.fillStyle = this.isAligned ? "#1f593b" : "#6e261b";
    ctx.fill();
    ctx.strokeStyle = this.isAligned ? "#68e0a0" : "#e0b956";
    ctx.lineWidth = 2.4;
    ctx.stroke();

    ctx.fillStyle = this.isAligned ? "#b8ffda" : "#f5dc8c";
    ctx.font = 'bold 15px "Georgia", serif';
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(this.isAligned ? "✦" : "☤", 0, 1);

    ctx.restore();
  }

  drawLeftControls(ctx, input) {
    const mx = input.mouse.x;
    const my = input.mouse.y;
    const activeRing = this.rings[this.selectedRing];

    ctx.save();
    ctx.fillStyle = "#5c2317";
    ctx.font = 'bold 12px "Georgia", serif';
    ctx.textAlign = "left";
    ctx.fillText("Astrolabe Controls", 44, 168);

    ctx.fillStyle = "rgba(74, 42, 22, 0.88)";
    ctx.font = 'italic 11px "Georgia", serif';
    ctx.fillText(`Active: ${activeRing.name}`, 46, 268);
    ctx.fillText(`Angle: ${Math.round(activeRing.angle)}°`, 46, 286);

    for (const btn of this.buttons) {
      const hovered = mx >= btn.x && mx <= btn.x + btn.w && my >= btn.y && my <= btn.y + btn.h;
      const isSelectedRingBtn = btn.id === `ring-${this.selectedRing}`;

      ctx.fillStyle = isSelectedRingBtn
        ? "#c89b3c"
        : hovered
          ? "#d9b664"
          : "#efe0bc";
      ctx.strokeStyle = isSelectedRingBtn || hovered ? "#5c2317" : "#8c6230";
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

    ctx.save();
    ctx.fillStyle = "#5c2317";
    ctx.font = 'bold 12px "Georgia", serif';
    ctx.textAlign = "left";
    ctx.fillText("Seal Alignment", x, 168);

    // Overall status badge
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
    ctx.fillText(this.isAligned ? "✦ SEAL OPEN ✦" : "UNALIGNED", x + 54, 196);

    // Per-ring alignment readout & meter bar
    ctx.textAlign = "left";
    this.rings.forEach((ring, i) => {
      const y = 232 + i * 38;
      const err = Math.round(shortestAngleDiff(ring.angle, ring.targetAngle));
      const aligned = err <= this.ringTolerance;
      const pct = Math.max(0, 1 - err / 90);

      ctx.fillStyle = aligned ? "#1f593b" : "rgba(74, 42, 22, 0.9)";
      ctx.font = 'italic 11px "Georgia", serif';
      ctx.fillText(`${ring.symbol} Ring ${i + 1}: Δ ${err}°`, x, y);
      this.drawMeterBar(ctx, x, y + 10, 108, 7, pct, aligned);
    });

    ctx.fillStyle = "#5c2317";
    ctx.font = 'bold 11px "Georgia", serif';
    ctx.fillText(`Seals Logged: ${this.alignedCount}`, x, 362);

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
      "Drag any ring directly (or press 1/2/3 & Q/E) to align each wax seal with its rim notch · Space to log",
      this.cx,
      this.height - 68
    );
    ctx.restore();
  }
}
