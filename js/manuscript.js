/**
 * Procedural Medieval Illuminated Manuscript Environment
 * Renders parchment, decorative borders, ancient symbols, handwritten marginalia,
 * and illustrated celestial objects onto the HTML5 Canvas.
 */

const MARGINALIA_NOTES = [
  { x: 46, y: 120, rot: -0.04, text: "Nota bene:" },
  { x: 44, y: 138, rot: -0.03, text: "Astra regunt" },
  { x: 48, y: 154, rot: -0.02, text: "cursus caeli" },
  { x: 46, y: 270, rot: 0.03, text: "vide folio XIV" },
  { x: 44, y: 288, rot: 0.02, text: "solis & lunae" },
  { x: 46, y: 405, rot: -0.03, text: "☿  ♄  ♃  ♂" },
  { x: 44, y: 423, rot: -0.02, text: "ordo antiquus" },

  { x: 834, y: 122, rot: 0.03, text: "De sphaera" },
  { x: 836, y: 138, rot: 0.02, text: "mundi et motu" },
  { x: 832, y: 266, rot: -0.03, text: "cap. VII —" },
  { x: 836, y: 282, rot: -0.02, text: "eclypsis solis" },
  { x: 834, y: 402, rot: 0.02, text: "anno domini" },
  { x: 838, y: 420, rot: 0.03, text: "M·CCC·XLII" },
];

const ANCIENT_SYMBOLS = ["☉", "☽", "☿", "♀", "♂", "♃", "♄", "☍", "△", "□", "⚹", "✧"];

// Deterministic pseudo-random helper so parchment grain never flickers
function mulberry32(seed) {
  return function () {
    let t = (seed += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export class ManuscriptEnvironment {
  constructor(width, height) {
    this.width = width;
    this.height = height;

    this.staticCanvas = document.createElement("canvas");
    this.staticCanvas.width = width;
    this.staticCanvas.height = height;
    this.staticCtx = this.staticCanvas.getContext("2d");

    // Twinkling stars in the central illuminated plate
    const rand = mulberry32(1342);
    this.stars = Array.from({ length: 42 }, () => {
      const angle = rand() * Math.PI * 2;
      const dist = 70 + rand() * 140;
      return {
        x: width / 2 + Math.cos(angle) * dist * 1.45,
        y: height / 2 + Math.sin(angle) * dist * 0.9,
        size: 1.5 + rand() * 3.5,
        phase: rand() * Math.PI * 2,
        speed: 0.8 + rand() * 1.8,
        fourPoint: rand() > 0.55,
      };
    });

    this.buildStaticLayer();
  }

  buildStaticLayer() {
    const ctx = this.staticCtx;
    const w = this.width;
    const h = this.height;
    const rand = mulberry32(777);

    // 1. Aged parchment base gradient
    const bgGrad = ctx.createRadialGradient(w * 0.5, h * 0.45, 40, w * 0.5, h * 0.5, w * 0.65);
    bgGrad.addColorStop(0, "#f4e6c3");
    bgGrad.addColorStop(0.55, "#e6cf9f");
    bgGrad.addColorStop(0.85, "#caa76e");
    bgGrad.addColorStop(1, "#9a7342");
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, w, h);

    // 2. Parchment fibers & subtle age speckles
    for (let i = 0; i < 900; i++) {
      const x = rand() * w;
      const y = rand() * h;
      const len = 3 + rand() * 14;
      const ang = rand() * Math.PI * 2;
      ctx.strokeStyle =
        rand() > 0.5 ? "rgba(120, 82, 40, 0.045)" : "rgba(255, 245, 214, 0.08)";
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len);
      ctx.stroke();
    }

    // Soft tea-stain blotches
    for (let i = 0; i < 14; i++) {
      const x = rand() * w;
      const y = rand() * h;
      const r = 30 + rand() * 90;
      const stain = ctx.createRadialGradient(x, y, 4, x, y, r);
      stain.addColorStop(0, "rgba(140, 92, 38, 0.07)");
      stain.addColorStop(1, "rgba(140, 92, 38, 0)");
      ctx.fillStyle = stain;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }

    // 3. Faint ruled scriptorium lines in the margins
    ctx.strokeStyle = "rgba(130, 86, 42, 0.16)";
    ctx.lineWidth = 0.7;
    for (let y = 78; y <= h - 78; y += 22) {
      ctx.beginPath();
      ctx.moveTo(32, y);
      ctx.lineTo(148, y);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(w - 148, y);
      ctx.lineTo(w - 32, y);
      ctx.stroke();
    }

    // 4. Central celestial indigo/lapis-lazuli illumination frame
    const cx = w / 2;
    const cy = h / 2;
    const plateW = 580;
    const plateH = 380;
    const px = cx - plateW / 2;
    const py = cy - plateH / 2;

    const skyGrad = ctx.createRadialGradient(cx, cy, 20, cx, cy, 310);
    skyGrad.addColorStop(0, "#233966");
    skyGrad.addColorStop(0.65, "#19284a");
    skyGrad.addColorStop(1, "#101a30");
    ctx.fillStyle = skyGrad;
    ctx.fillRect(px, py, plateW, plateH);

    // Subtle parchment border around the lapis plate
    ctx.strokeStyle = "#c99a3a";
    ctx.lineWidth = 5;
    ctx.strokeRect(px, py, plateW, plateH);
    ctx.strokeStyle = "#5c2a1e";
    ctx.lineWidth = 1.5;
    ctx.strokeRect(px - 6, py - 6, plateW + 12, plateH + 12);

    // Inner filigree corners on the lapis plate
    this.drawCornerFlourish(ctx, px + 8, py + 8, 1, 1);
    this.drawCornerFlourish(ctx, px + plateW - 8, py + 8, -1, 1);
    this.drawCornerFlourish(ctx, px + 8, py + plateH - 8, 1, -1);
    this.drawCornerFlourish(ctx, px + plateW - 8, py + plateH - 8, -1, -1);

    // 5. Decorative outer illuminated border
    this.drawOuterBorder(ctx, w, h);

    // 6. Header title band & ancient symbols
    ctx.fillStyle = "#5c2317";
    ctx.font = 'bold 20px "Georgia", "Times New Roman", serif';
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("CHRONICLE  ASTROLABE", cx, 42);

    ctx.fillStyle = "#7a5324";
    ctx.font = 'italic 12px "Georgia", "Times New Roman", serif';
    ctx.fillText("Tabula Caelestis — Liber Primus", cx, 62);

    // Ancient symbol frieze along bottom border
    ctx.fillStyle = "#4b2b18";
    ctx.font = '18px "Georgia", "Segoe UI Symbol", serif';
    const symbolSpacing = (plateW - 40) / (ANCIENT_SYMBOLS.length - 1);
    ANCIENT_SYMBOLS.forEach((sym, i) => {
      const sx = px + 20 + i * symbolSpacing;
      ctx.fillText(sym, sx, h - 42);
    });

    // 7. Handwritten marginalia
    this.drawMarginalia(ctx);

    // 8. Soft burned-edge vignette
    const vignette = ctx.createRadialGradient(cx, cy, w * 0.34, cx, cy, w * 0.62);
    vignette.addColorStop(0, "rgba(0,0,0,0)");
    vignette.addColorStop(1, "rgba(58, 34, 14, 0.42)");
    ctx.fillStyle = vignette;
    ctx.fillRect(0, 0, w, h);
  }

  drawOuterBorder(ctx, w, h) {
    const pad = 14;
    // Deep crimson + gold double frame
    ctx.strokeStyle = "#6e261b";
    ctx.lineWidth = 4;
    ctx.strokeRect(pad, pad, w - pad * 2, h - pad * 2);

    ctx.strokeStyle = "#c89b3c";
    ctx.lineWidth = 2;
    ctx.strokeRect(pad + 6, pad + 6, w - (pad + 6) * 2, h - (pad + 6) * 2);

    ctx.strokeStyle = "#243d6b";
    ctx.lineWidth = 1.5;
    ctx.strokeRect(pad + 11, pad + 11, w - (pad + 11) * 2, h - (pad + 11) * 2);

    // Corner illuminated medallions
    const corners = [
      [pad + 6, pad + 6],
      [w - pad - 6, pad + 6],
      [pad + 6, h - pad - 6],
      [w - pad - 6, h - pad - 6],
    ];
    for (const [cx, cy] of corners) {
      ctx.beginPath();
      ctx.arc(cx, cy, 12, 0, Math.PI * 2);
      ctx.fillStyle = "#c89b3c";
      ctx.fill();
      ctx.strokeStyle = "#5c2317";
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(cx, cy, 5, 0, Math.PI * 2);
      ctx.fillStyle = "#1f3561";
      ctx.fill();
    }

    // Small gold leaf dots along the inner frame edge
    ctx.fillStyle = "#b8872b";
    for (let x = 60; x <= w - 60; x += 36) {
      ctx.beginPath();
      ctx.arc(x, pad + 6, 2.2, 0, Math.PI * 2);
      ctx.arc(x, h - pad - 6, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
    for (let y = 60; y <= h - 60; y += 36) {
      ctx.beginPath();
      ctx.arc(pad + 6, y, 2.2, 0, Math.PI * 2);
      ctx.arc(w - pad - 6, y, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  drawCornerFlourish(ctx, x, y, dx, dy) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(dx, dy);
    ctx.strokeStyle = "#e0b956";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(0, 26);
    ctx.quadraticCurveTo(0, 0, 26, 0);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(4, 16);
    ctx.quadraticCurveTo(4, 4, 16, 4);
    ctx.stroke();

    ctx.fillStyle = "#e0b956";
    ctx.beginPath();
    ctx.arc(8, 8, 2.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  drawMarginalia(ctx) {
    ctx.save();
    ctx.fillStyle = "rgba(74, 42, 22, 0.78)";
    ctx.font = 'italic 13px "Georgia", "Palatino Linotype", serif';
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";

    for (const note of MARGINALIA_NOTES) {
      ctx.save();
      ctx.translate(note.x, note.y);
      ctx.rotate(note.rot);
      ctx.fillText(note.text, 0, 0);
      ctx.restore();
    }

    // Illuminated drop-cap manicule/pointer in left margin
    ctx.fillStyle = "#7a2319";
    ctx.font = 'bold 26px "Georgia", serif';
    ctx.fillText("✦", 68, 92);
    ctx.fillText("❦", 872, 92);

    ctx.fillStyle = "#203661";
    ctx.font = 'bold 22px "Georgia", serif';
    ctx.fillText("☤", 68, 466);
    ctx.fillText("✦", 872, 466);
    ctx.restore();
  }

  render(ctx, elapsedTime) {
    // Draw cached parchment, borders, symbols, and marginalia
    ctx.drawImage(this.staticCanvas, 0, 0);

    const cx = this.width / 2;
    const cy = this.height / 2;

    // Animated twinkling stars inside the celestial plate
    for (const star of this.stars) {
      const alpha = 0.45 + 0.55 * Math.sin(elapsedTime * star.speed + star.phase);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = "#f5dc8c";
      ctx.translate(star.x, star.y);
      if (star.fourPoint) {
        const s = star.size * 1.5;
        ctx.beginPath();
        ctx.moveTo(0, -s);
        ctx.lineTo(s * 0.25, -s * 0.25);
        ctx.lineTo(s, 0);
        ctx.lineTo(s * 0.25, s * 0.25);
        ctx.lineTo(0, s);
        ctx.lineTo(-s * 0.25, s * 0.25);
        ctx.lineTo(-s, 0);
        ctx.lineTo(-s * 0.25, -s * 0.25);
        ctx.closePath();
        ctx.fill();
      } else {
        ctx.beginPath();
        ctx.arc(0, 0, star.size * 0.55, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // Rotating golden astrolabe rings
    this.drawAstrolabeRings(ctx, cx, cy, elapsedTime);

    // Illustrated Sun (top-left of celestial plate) & Crescent Moon (bottom-right)
    this.drawIllustratedSun(ctx, cx - 205, cy - 110, elapsedTime);
    this.drawCrescentMoon(ctx, cx + 205, cy + 108, elapsedTime);
  }

  drawAstrolabeRings(ctx, cx, cy, t) {
    ctx.save();
    ctx.translate(cx, cy);

    // Outer zodiac ring
    ctx.strokeStyle = "rgba(224, 185, 86, 0.5)";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(0, 0, 152, 0, Math.PI * 2);
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(0, 0, 134, 0, Math.PI * 2);
    ctx.stroke();

    // Rotating degree ticks
    ctx.save();
    ctx.rotate(t * 0.08);
    ctx.strokeStyle = "rgba(245, 220, 140, 0.45)";
    ctx.lineWidth = 1;
    for (let i = 0; i < 36; i++) {
      const a = (i / 36) * Math.PI * 2;
      const r1 = i % 3 === 0 ? 134 : 140;
      const r2 = 152;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * r1, Math.sin(a) * r1);
      ctx.lineTo(Math.cos(a) * r2, Math.sin(a) * r2);
      ctx.stroke();
    }
    ctx.restore();

    // Inner counter-rotating ecliptic ring
    ctx.save();
    ctx.rotate(-t * 0.14);
    ctx.strokeStyle = "rgba(212, 175, 55, 0.35)";
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.ellipse(0, 0, 112, 68, Math.PI / 6, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    // Center compass rose
    ctx.strokeStyle = "rgba(245, 220, 140, 0.25)";
    ctx.beginPath();
    ctx.moveTo(-165, 0);
    ctx.lineTo(165, 0);
    ctx.moveTo(0, -165);
    ctx.lineTo(0, 165);
    ctx.stroke();

    ctx.restore();
  }

  drawIllustratedSun(ctx, x, y, t) {
    ctx.save();
    ctx.translate(x, y);

    // Subtle warm glow
    const glow = ctx.createRadialGradient(0, 0, 8, 0, 0, 52);
    glow.addColorStop(0, "rgba(250, 210, 100, 0.45)");
    glow.addColorStop(1, "rgba(250, 210, 100, 0)");
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, 0, 52, 0, Math.PI * 2);
    ctx.fill();

    // Alternating straight and wavy medieval sun rays
    ctx.save();
    ctx.rotate(t * 0.12);
    const rays = 12;
    for (let i = 0; i < rays; i++) {
      const a = (i / rays) * Math.PI * 2;
      ctx.save();
      ctx.rotate(a);
      ctx.fillStyle = i % 2 === 0 ? "#e6b84c" : "#c98b2c";
      ctx.beginPath();
      ctx.moveTo(20, -4);
      ctx.lineTo(42, 0);
      ctx.lineTo(20, 4);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();

    // Sun disk
    ctx.beginPath();
    ctx.arc(0, 0, 22, 0, Math.PI * 2);
    ctx.fillStyle = "#f2cf66";
    ctx.fill();
    ctx.strokeStyle = "#8a5a19";
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.restore();
  }

  drawCrescentMoon(ctx, x, y, t) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(Math.sin(t * 0.4) * 0.05);

    // Soft silver glow
    const glow = ctx.createRadialGradient(0, 0, 6, 0, 0, 46);
    glow.addColorStop(0, "rgba(220, 232, 255, 0.35)");
    glow.addColorStop(1, "rgba(220, 232, 255, 0)");
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, 0, 46, 0, Math.PI * 2);
    ctx.fill();

    // Crescent shape
    ctx.fillStyle = "#e8eef7";
    ctx.strokeStyle = "#8b9bb8";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(0, 0, 24, 0.4, Math.PI * 2 - 0.4);
    ctx.arc(9, 0, 19, Math.PI * 2 - 0.65, 0.65, true);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.restore();
  }
}
