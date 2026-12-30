import * as THREE from 'three';

export interface CardTextureSet {
  frontMap: THREE.CanvasTexture;
  frontRoughness: THREE.CanvasTexture;
  frontMetalness: THREE.CanvasTexture;
  frontBump: THREE.CanvasTexture;
  backMap: THREE.CanvasTexture;
  backRoughness: THREE.CanvasTexture;
  backMetalness: THREE.CanvasTexture;
  backBump: THREE.CanvasTexture;
  suitMaps: Record<'hearts' | 'spades' | 'diamonds' | 'clubs', THREE.CanvasTexture>;
  dispose: () => void;
}

export interface SurfaceTextureSet {
  map: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
  dispose: () => void;
}

const CARD_W = 1024;
const CARD_H = 1434;

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  if (!ctx) {
    throw new Error('2D canvas context unavailable for procedural textures.');
  }
  return [c, ctx];
}

function addLinenGrain(ctx: CanvasRenderingContext2D, w: number, h: number, strength = 0.045): void {
  ctx.save();
  ctx.globalAlpha = strength;
  ctx.strokeStyle = '#e8ddd0';
  ctx.lineWidth = 1;
  for (let y = 0; y < h; y += 6) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();
  }
  ctx.globalAlpha = strength * 0.8;
  for (let x = 0; x < w; x += 6) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, h);
    ctx.stroke();
  }
  ctx.restore();
}

function traceSpade(ctx: CanvasRenderingContext2D, cx: number, cy: number, s: number): void {
  ctx.beginPath();
  ctx.moveTo(cx, cy - s * 1.16);
  ctx.bezierCurveTo(cx + s * 0.25, cy - s * 0.65, cx + s * 1.12, cy - s * 0.12, cx + s * 0.92, cy + s * 0.48);
  ctx.bezierCurveTo(cx + s * 0.78, cy + s * 0.86, cx + s * 0.30, cy + s * 0.82, cx + s * 0.14, cy + s * 0.48);
  ctx.quadraticCurveTo(cx + s * 0.18, cy + s * 0.90, cx + s * 0.48, cy + s * 1.08);
  ctx.lineTo(cx - s * 0.48, cy + s * 1.08);
  ctx.quadraticCurveTo(cx - s * 0.18, cy + s * 0.90, cx - s * 0.14, cy + s * 0.48);
  ctx.bezierCurveTo(cx - s * 0.30, cy + s * 0.82, cx - s * 0.78, cy + s * 0.86, cx - s * 0.92, cy + s * 0.48);
  ctx.bezierCurveTo(cx - s * 1.12, cy - s * 0.12, cx - s * 0.25, cy - s * 0.65, cx, cy - s * 1.16);
  ctx.closePath();
}

function traceHeart(ctx: CanvasRenderingContext2D, cx: number, cy: number, s: number): void {
  ctx.beginPath();
  ctx.moveTo(cx, cy + s * 1.02);
  ctx.bezierCurveTo(cx + s * 0.98, cy + s * 0.34, cx + s * 1.12, cy - s * 0.68, cx + s * 0.46, cy - s * 0.82);
  ctx.bezierCurveTo(cx + s * 0.14, cy - s * 0.88, cx + s * 0.04, cy - s * 0.56, cx, cy - s * 0.38);
  ctx.bezierCurveTo(cx - s * 0.04, cy - s * 0.56, cx - s * 0.14, cy - s * 0.88, cx - s * 0.46, cy - s * 0.82);
  ctx.bezierCurveTo(cx - s * 1.12, cy - s * 0.68, cx - s * 0.98, cy + s * 0.34, cx, cy + s * 1.02);
  ctx.closePath();
}

function traceDiamond(ctx: CanvasRenderingContext2D, cx: number, cy: number, s: number): void {
  ctx.beginPath();
  ctx.moveTo(cx, cy - s * 1.16);
  ctx.quadraticCurveTo(cx + s * 0.24, cy - s * 0.28, cx + s * 0.84, cy);
  ctx.quadraticCurveTo(cx + s * 0.24, cy + s * 0.28, cx, cy + s * 1.16);
  ctx.quadraticCurveTo(cx - s * 0.24, cy + s * 0.28, cx - s * 0.84, cy);
  ctx.quadraticCurveTo(cx - s * 0.24, cy - s * 0.28, cx, cy - s * 1.16);
  ctx.closePath();
}

function traceClub(ctx: CanvasRenderingContext2D, cx: number, cy: number, s: number): void {
  // Continuous cubic-bezier trefoil contour without self-intersecting rings
  ctx.beginPath();
  ctx.moveTo(cx - 0.34 * s, cy + 1.04 * s);
  ctx.quadraticCurveTo(cx - 0.14 * s, cy + 0.68 * s, cx - 0.14 * s, cy + 0.26 * s);
  ctx.bezierCurveTo(cx - 0.30 * s, cy + 0.58 * s, cx - 0.88 * s, cy + 0.56 * s, cx - 0.92 * s, cy + 0.10 * s);
  ctx.bezierCurveTo(cx - 0.96 * s, cy - 0.34 * s, cx - 0.44 * s, cy - 0.50 * s, cx - 0.24 * s, cy - 0.24 * s);
  ctx.bezierCurveTo(cx - 0.56 * s, cy - 0.54 * s, cx - 0.48 * s, cy - 1.06 * s, cx, cy - 1.06 * s);
  ctx.bezierCurveTo(cx + 0.48 * s, cy - 1.06 * s, cx + 0.56 * s, cy - 0.54 * s, cx + 0.24 * s, cy - 0.24 * s);
  ctx.bezierCurveTo(cx + 0.44 * s, cy - 0.50 * s, cx + 0.96 * s, cy - 0.34 * s, cx + 0.92 * s, cy + 0.10 * s);
  ctx.bezierCurveTo(cx + 0.88 * s, cy + 0.56 * s, cx + 0.30 * s, cy + 0.58 * s, cx + 0.14 * s, cy + 0.26 * s);
  ctx.quadraticCurveTo(cx + 0.14 * s, cy + 0.68 * s, cx + 0.34 * s, cy + 1.04 * s);
  ctx.closePath();
}

function drawSuit(
  ctx: CanvasRenderingContext2D,
  suit: 'hearts' | 'spades' | 'diamonds' | 'clubs',
  cx: number,
  cy: number,
  s: number,
): void {
  if (suit === 'spades') traceSpade(ctx, cx, cy, s);
  else if (suit === 'hearts') traceHeart(ctx, cx, cy, s);
  else if (suit === 'diamonds') traceDiamond(ctx, cx, cy, s);
  else traceClub(ctx, cx, cy, s);
}

function drawCornerFlourish(ctx: CanvasRenderingContext2D, x: number, y: number, sx: number, sy: number, color: string): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(sx, sy);
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = 3.2;

  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.bezierCurveTo(64, 4, 118, 22, 134, 62);
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.bezierCurveTo(4, 64, 22, 118, 62, 134);
  ctx.stroke();

  ctx.lineWidth = 2.0;
  ctx.beginPath();
  ctx.moveTo(16, 16);
  ctx.bezierCurveTo(56, 14, 92, 42, 82, 74);
  ctx.bezierCurveTo(74, 94, 46, 94, 42, 74);
  ctx.bezierCurveTo(38, 56, 56, 50, 62, 62);
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(16, 16);
  ctx.bezierCurveTo(14, 56, 42, 92, 74, 82);
  ctx.stroke();

  // Tiny engraved rosette dot
  ctx.beginPath();
  ctx.arc(24, 24, 6, 0, Math.PI * 2);
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(86, 18);
  ctx.lineTo(100, 12);
  ctx.lineTo(94, 26);
  ctx.closePath();
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(18, 86);
  ctx.lineTo(12, 100);
  ctx.lineTo(26, 94);
  ctx.closePath();
  ctx.fill();

  ctx.restore();
}

function drawRoundedRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number): void {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function drawVictorianFrame(
  ctx: CanvasRenderingContext2D,
  metalCtx: CanvasRenderingContext2D | null,
  bumpCtx: CanvasRenderingContext2D | null,
  gold: string,
  ivory: string,
  accent: string,
): void {
  // Double engraved hairline outer frame
  const drawFrameOn = (c: CanvasRenderingContext2D, primary: string, secondary: string, w1: number, w2: number) => {
    c.strokeStyle = primary;
    c.lineWidth = w1;
    drawRoundedRect(c, 48, 48, CARD_W - 96, CARD_H - 96, 42);
    c.stroke();

    c.strokeStyle = secondary;
    c.lineWidth = w2;
    drawRoundedRect(c, 68, 68, CARD_W - 136, CARD_H - 136, 30);
    c.stroke();

    // Inner scalloped / gothic border
    c.strokeStyle = primary;
    c.lineWidth = w1 * 0.72;
    drawRoundedRect(c, 152, 168, CARD_W - 304, CARD_H - 336, 20);
    c.stroke();

    // Diamond bead edging between frames
    c.fillStyle = primary;
    for (let x = 180; x <= CARD_W - 180; x += 28) {
      c.beginPath();
      c.moveTo(x, 148);
      c.lineTo(x + 5, 154);
      c.lineTo(x, 160);
      c.lineTo(x - 5, 154);
      c.closePath();
      c.fill();

      c.beginPath();
      c.moveTo(x, CARD_H - 160);
      c.lineTo(x + 5, CARD_H - 154);
      c.lineTo(x, CARD_H - 148);
      c.lineTo(x - 5, CARD_H - 154);
      c.closePath();
      c.fill();
    }

    drawCornerFlourish(c, 162, 178, 1, 1, primary);
    drawCornerFlourish(c, CARD_W - 162, 178, -1, 1, primary);
    drawCornerFlourish(c, 162, CARD_H - 178, 1, -1, primary);
    drawCornerFlourish(c, CARD_W - 162, CARD_H - 178, -1, -1, primary);

    // Side pointed clasps
    [152, CARD_W - 152].forEach((mx, i) => {
      const dir = i === 0 ? 1 : -1;
      c.fillStyle = primary;
      c.beginPath();
      c.moveTo(mx, CARD_H / 2 - 44);
      c.lineTo(mx + dir * 24, CARD_H / 2);
      c.lineTo(mx, CARD_H / 2 + 44);
      c.lineTo(mx - dir * 10, CARD_H / 2);
      c.closePath();
      c.fill();
    });
  };

  drawFrameOn(ctx, gold, ivory, 4.5, 1.8);
  if (metalCtx) drawFrameOn(metalCtx, '#e8e8e8', '#888888', 5.0, 2.0);
  if (bumpCtx) drawFrameOn(bumpCtx, '#ffffff', '#c0c0c0', 5.0, 2.2);

  // Subtle crimson corner diamond pips
  ctx.fillStyle = accent;
  [
    [CARD_W / 2, 114],
    [CARD_W / 2, CARD_H - 114],
  ].forEach(([cx, cy]) => {
    ctx.beginPath();
    ctx.moveTo(cx, cy - 16);
    ctx.lineTo(cx + 12, cy);
    ctx.lineTo(cx, cy + 16);
    ctx.lineTo(cx - 12, cy);
    ctx.closePath();
    ctx.fill();
  });
}

function drawSpadeAceFront(): {
  map: THREE.CanvasTexture;
  roughness: THREE.CanvasTexture;
  metalness: THREE.CanvasTexture;
  bump: THREE.CanvasTexture;
} {
  const [c, ctx] = makeCanvas(CARD_W, CARD_H);
  const [rc, rCtx] = makeCanvas(CARD_W, CARD_H);
  const [mc, mCtx] = makeCanvas(CARD_W, CARD_H);
  const [bc, bCtx] = makeCanvas(CARD_W, CARD_H);

  // Base maps: rich obsidian-burgundy cardstock
  const bg = ctx.createRadialGradient(CARD_W / 2, CARD_H / 2, 80, CARD_W / 2, CARD_H / 2, CARD_H * 0.62);
  bg.addColorStop(0, '#360f17');
  bg.addColorStop(0.56, '#1f0b10');
  bg.addColorStop(1, '#140e11');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, CARD_W, CARD_H);

  // Outer antique ivory bevel band right near card edge
  ctx.strokeStyle = 'rgba(232, 221, 208, 0.14)';
  ctx.lineWidth = 18;
  drawRoundedRect(ctx, 18, 18, CARD_W - 36, CARD_H - 36, 52);
  ctx.stroke();

  rCtx.fillStyle = '#b4b4b4';
  rCtx.fillRect(0, 0, CARD_W, CARD_H);
  mCtx.fillStyle = '#0c0c0c';
  mCtx.fillRect(0, 0, CARD_W, CARD_H);
  bCtx.fillStyle = '#404040';
  bCtx.fillRect(0, 0, CARD_W, CARD_H);

  addLinenGrain(ctx, CARD_W, CARD_H, 0.035);
  addLinenGrain(bCtx, CARD_W, CARD_H, 0.12);

  // Faint radial sun-rays etched inside the center panel
  ctx.save();
  ctx.beginPath();
  drawRoundedRect(ctx, 152, 168, CARD_W - 304, CARD_H - 336, 20);
  ctx.clip();
  ctx.strokeStyle = 'rgba(168, 138, 99, 0.14)';
  ctx.lineWidth = 1.5;
  for (let i = 0; i < 48; i++) {
    const a = (i / 48) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(CARD_W / 2, CARD_H / 2);
    ctx.lineTo(CARD_W / 2 + Math.cos(a) * 680, CARD_H / 2 + Math.sin(a) * 680);
    ctx.stroke();
  }
  ctx.restore();

  // Victorian engraved lacework concentric mandorla
  const drawMandorla = (target: CanvasRenderingContext2D, color: string, lw: number) => {
    target.save();
    target.strokeStyle = color;
    target.lineWidth = lw;
    target.beginPath();
    target.ellipse(CARD_W / 2, CARD_H / 2, 260, 390, 0, 0, Math.PI * 2);
    target.stroke();
    target.lineWidth = lw * 0.65;
    target.beginPath();
    target.ellipse(CARD_W / 2, CARD_H / 2, 282, 412, 0, 0, Math.PI * 2);
    target.stroke();
    // Pointed gothic top & bottom lancets
    target.beginPath();
    target.moveTo(CARD_W / 2, 232);
    target.quadraticCurveTo(CARD_W / 2 + 230, CARD_H / 2, CARD_W / 2, CARD_H - 232);
    target.quadraticCurveTo(CARD_W / 2 - 230, CARD_H / 2, CARD_W / 2, 232);
    target.stroke();
    target.restore();
  };
  drawMandorla(ctx, '#a88a63', 3.0);
  drawMandorla(mCtx, '#c8c8c8', 3.0);
  drawMandorla(bCtx, '#dadada', 3.0);

  // Outer gilded frame
  drawVictorianFrame(ctx, mCtx, bCtx, '#a88a63', '#e8ddd0', '#871d27');

  // Giant engraved Ace of Spades centerpiece
  ctx.save();
  traceSpade(ctx, CARD_W / 2, CARD_H / 2 - 12, 224);
  const spadeFill = ctx.createLinearGradient(0, CARD_H / 2 - 260, 0, CARD_H / 2 + 260);
  spadeFill.addColorStop(0, '#171315');
  spadeFill.addColorStop(0.55, '#120a0d');
  spadeFill.addColorStop(1, '#260b11');
  ctx.fillStyle = spadeFill;
  ctx.fill();
  ctx.lineWidth = 10;
  ctx.strokeStyle = '#a88a63';
  ctx.stroke();

  // Inner crimson bevel rim inside spade
  traceSpade(ctx, CARD_W / 2, CARD_H / 2 - 12, 198);
  ctx.lineWidth = 3.2;
  ctx.strokeStyle = '#871d27';
  ctx.stroke();

  // Baroque filigree rings etched inside the spade silhouette
  ctx.save();
  traceSpade(ctx, CARD_W / 2, CARD_H / 2 - 12, 192);
  ctx.clip();
  ctx.strokeStyle = 'rgba(168, 138, 99, 0.72)';
  ctx.lineWidth = 2.0;
  for (let r = 28; r <= 240; r += 26) {
    ctx.beginPath();
    ctx.arc(CARD_W / 2, CARD_H / 2 + 18, r, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(232, 221, 208, 0.42)';
  ctx.lineWidth = 1.6;
  for (let i = 0; i < 16; i++) {
    const angle = (i / 16) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(CARD_W / 2, CARD_H / 2 + 18);
    ctx.lineTo(CARD_W / 2 + Math.cos(angle) * 240, CARD_H / 2 + 18 + Math.sin(angle) * 240);
    ctx.stroke();
  }
  // Tiny crimson rose core inside center of spade
  traceSpade(ctx, CARD_W / 2, CARD_H / 2 + 24, 62);
  ctx.fillStyle = '#871d27';
  ctx.fill();
  ctx.strokeStyle = '#e8ddd0';
  ctx.lineWidth = 2.5;
  ctx.stroke();
  ctx.restore();
  ctx.restore();

  // Reflect gold spade contour onto roughness/metalness/bump maps
  const embossSpade = (target: CanvasRenderingContext2D, fill: string, stroke: string) => {
    traceSpade(target, CARD_W / 2, CARD_H / 2 - 12, 224);
    target.fillStyle = fill;
    target.fill();
    target.lineWidth = 11;
    target.strokeStyle = stroke;
    target.stroke();
  };
  embossSpade(rCtx, '#505050', '#242424');
  embossSpade(mCtx, '#2a2a2a', '#ffffff');
  embossSpade(bCtx, '#b8b8b8', '#ffffff');

  // Corner indices: crisp engraved A + mini spade
  const drawIndex = (x: number, y: number, flip: boolean) => {
    ctx.save();
    ctx.translate(x, y);
    if (flip) ctx.rotate(Math.PI);
    ctx.fillStyle = '#e8ddd0';
    ctx.font = '600 94px "Cinzel", Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('A', 0, -24);
    traceSpade(ctx, 0, 52, 26);
    ctx.fillStyle = '#a88a63';
    ctx.fill();
    ctx.strokeStyle = '#e8ddd0';
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.restore();

    mCtx.save();
    mCtx.translate(x, y);
    if (flip) mCtx.rotate(Math.PI);
    mCtx.fillStyle = '#d0d0d0';
    mCtx.font = '600 94px "Cinzel", Georgia, serif';
    mCtx.textAlign = 'center';
    mCtx.textBaseline = 'middle';
    mCtx.fillText('A', 0, -24);
    traceSpade(mCtx, 0, 52, 26);
    mCtx.fillStyle = '#ffffff';
    mCtx.fill();
    mCtx.restore();

    bCtx.save();
    bCtx.translate(x, y);
    if (flip) bCtx.rotate(Math.PI);
    bCtx.fillStyle = '#ffffff';
    bCtx.font = '600 94px "Cinzel", Georgia, serif';
    bCtx.textAlign = 'center';
    bCtx.textBaseline = 'middle';
    bCtx.fillText('A', 0, -24);
    traceSpade(bCtx, 0, 52, 26);
    bCtx.fill();
    bCtx.restore();
  };

  drawIndex(108, 134, false);
  drawIndex(CARD_W - 108, CARD_H - 134, true);

  // Subtle engraved wordmark beneath centerpiece
  ctx.fillStyle = '#a88a63';
  ctx.font = '500 32px "Cinzel", Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('ACE', CARD_W / 2, CARD_H - 216);

  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;

  const roughness = new THREE.CanvasTexture(rc);
  const metalness = new THREE.CanvasTexture(mc);
  const bump = new THREE.CanvasTexture(bc);

  return { map, roughness, metalness, bump };
}

function drawCardBack(): {
  map: THREE.CanvasTexture;
  roughness: THREE.CanvasTexture;
  metalness: THREE.CanvasTexture;
  bump: THREE.CanvasTexture;
} {
  const [c, ctx] = makeCanvas(CARD_W, CARD_H);
  const [rc, rCtx] = makeCanvas(CARD_W, CARD_H);
  const [mc, mCtx] = makeCanvas(CARD_W, CARD_H);
  const [bc, bCtx] = makeCanvas(CARD_W, CARD_H);

  ctx.fillStyle = '#250910';
  ctx.fillRect(0, 0, CARD_W, CARD_H);
  rCtx.fillStyle = '#a8a8a8';
  rCtx.fillRect(0, 0, CARD_W, CARD_H);
  mCtx.fillStyle = '#121212';
  mCtx.fillRect(0, 0, CARD_W, CARD_H);
  bCtx.fillStyle = '#383838';
  bCtx.fillRect(0, 0, CARD_W, CARD_H);

  addLinenGrain(ctx, CARD_W, CARD_H, 0.03);
  addLinenGrain(bCtx, CARD_W, CARD_H, 0.1);

  // Outer crimson lattice background clipped inside inner panel
  const drawLattice = (target: CanvasRenderingContext2D, color: string, lw: number) => {
    target.save();
    drawRoundedRect(target, 96, 96, CARD_W - 192, CARD_H - 192, 26);
    target.clip();
    target.strokeStyle = color;
    target.lineWidth = lw;
    const step = 44;
    for (let i = -CARD_H; i < CARD_W + CARD_H; i += step) {
      target.beginPath();
      target.moveTo(i, 0);
      target.lineTo(i + CARD_H, CARD_H);
      target.stroke();

      target.beginPath();
      target.moveTo(i, CARD_H);
      target.lineTo(i + CARD_H, 0);
      target.stroke();
    }
    target.restore();
  };

  drawLattice(ctx, 'rgba(168, 138, 99, 0.28)', 1.8);
  drawLattice(mCtx, '#707070', 1.6);
  drawLattice(bCtx, '#989898', 1.6);

  // Borders
  ctx.strokeStyle = '#a88a63';
  ctx.lineWidth = 5;
  drawRoundedRect(ctx, 50, 50, CARD_W - 100, CARD_H - 100, 42);
  ctx.stroke();
  ctx.strokeStyle = '#e8ddd0';
  ctx.lineWidth = 2;
  drawRoundedRect(ctx, 78, 78, CARD_W - 156, CARD_H - 156, 30);
  ctx.stroke();
  ctx.strokeStyle = '#a88a63';
  ctx.lineWidth = 3.5;
  drawRoundedRect(ctx, 96, 96, CARD_W - 192, CARD_H - 192, 26);
  ctx.stroke();

  mCtx.strokeStyle = '#ececec';
  mCtx.lineWidth = 6;
  drawRoundedRect(mCtx, 50, 50, CARD_W - 100, CARD_H - 100, 42);
  mCtx.stroke();
  bCtx.strokeStyle = '#ffffff';
  bCtx.lineWidth = 6;
  drawRoundedRect(bCtx, 50, 50, CARD_W - 100, CARD_H - 100, 42);
  bCtx.stroke();

  // Central gothic rose-window medallion
  const cx = CARD_W / 2;
  const cy = CARD_H / 2;
  const drawRose = (target: CanvasRenderingContext2D, c1: string, c2: string, fill: string) => {
    target.save();
    target.translate(cx, cy);
    target.beginPath();
    target.arc(0, 0, 210, 0, Math.PI * 2);
    target.fillStyle = fill;
    target.fill();
    target.strokeStyle = c1;
    target.lineWidth = 5;
    target.stroke();

    target.beginPath();
    target.arc(0, 0, 178, 0, Math.PI * 2);
    target.strokeStyle = c2;
    target.lineWidth = 2;
    target.stroke();

    for (let i = 0; i < 12; i++) {
      target.save();
      target.rotate((i / 12) * Math.PI * 2);
      target.beginPath();
      target.moveTo(0, -172);
      target.quadraticCurveTo(38, -110, 0, -48);
      target.quadraticCurveTo(-38, -110, 0, -172);
      target.strokeStyle = c1;
      target.lineWidth = 2.6;
      target.stroke();
      target.restore();
    }

    target.beginPath();
    target.arc(0, 0, 44, 0, Math.PI * 2);
    target.fillStyle = c2;
    target.fill();
    target.restore();
  };

  drawRose(ctx, '#a88a63', '#871d27', '#171315');
  drawRose(mCtx, '#ffffff', '#606060', '#181818');
  drawRose(bCtx, '#ffffff', '#d0d0d0', '#505050');
  rCtx.beginPath();
  rCtx.arc(cx, cy, 210, 0, Math.PI * 2);
  rCtx.fillStyle = '#383838';
  rCtx.fill();

  // Mirrored top and bottom crest arches
  [275, CARD_H - 275].forEach((py, idx) => {
    const dir = idx === 0 ? 1 : -1;
    ctx.save();
    ctx.translate(cx, py);
    ctx.scale(1, dir);
    ctx.strokeStyle = '#a88a63';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, 96, Math.PI, 0, false);
    ctx.stroke();
    traceDiamond(ctx, 0, -24, 34);
    ctx.fillStyle = '#871d27';
    ctx.fill();
    ctx.strokeStyle = '#e8ddd0';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();

    mCtx.save();
    mCtx.translate(cx, py);
    mCtx.scale(1, dir);
    mCtx.strokeStyle = '#f0f0f0';
    mCtx.lineWidth = 3.5;
    mCtx.beginPath();
    mCtx.arc(0, 0, 96, Math.PI, 0, false);
    mCtx.stroke();
    mCtx.restore();
  });

  drawCornerFlourish(ctx, 114, 114, 1, 1, '#a88a63');
  drawCornerFlourish(ctx, CARD_W - 114, 114, -1, 1, '#a88a63');
  drawCornerFlourish(ctx, 114, CARD_H - 114, 1, -1, '#a88a63');
  drawCornerFlourish(ctx, CARD_W - 114, CARD_H - 114, -1, -1, '#a88a63');

  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;

  const roughness = new THREE.CanvasTexture(rc);
  const metalness = new THREE.CanvasTexture(mc);
  const bump = new THREE.CanvasTexture(bc);

  return { map, roughness, metalness, bump };
}

function drawSuitCard(suit: 'hearts' | 'spades' | 'diamonds' | 'clubs'): THREE.CanvasTexture {
  const w = 512;
  const h = 716;
  const [c, ctx] = makeCanvas(w, h);

  const schemes = {
    hearts: { bg0: '#3b1018', bg1: '#1b090e', pip: '#871d27', rim: '#b87980', frame: '#a88a63', letter: 'H' },
    spades: { bg0: '#221e21', bg1: '#131012', pip: '#171315', rim: '#aaa5a5', frame: '#aaa5a5', letter: 'A' },
    diamonds: { bg0: '#2d2118', bg1: '#18120f', pip: '#a88a63', rim: '#e8ddd0', frame: '#a88a63', letter: 'D' },
    clubs: { bg0: '#281118', bg1: '#150d11', pip: '#3b1018', rim: '#b87980', frame: '#a88a63', letter: 'C' },
  };
  const s = schemes[suit];

  const grad = ctx.createRadialGradient(w / 2, h / 2, 24, w / 2, h / 2, h * 0.6);
  grad.addColorStop(0, s.bg0);
  grad.addColorStop(1, s.bg1);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  addLinenGrain(ctx, w, h, 0.03);

  ctx.strokeStyle = s.frame;
  ctx.lineWidth = 3;
  drawRoundedRect(ctx, 26, 26, w - 52, h - 52, 22);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(232, 221, 208, 0.35)';
  ctx.lineWidth = 1.2;
  drawRoundedRect(ctx, 42, 42, w - 84, h - 84, 14);
  ctx.stroke();

  // Concentric halo
  ctx.strokeStyle = 'rgba(168, 138, 99, 0.25)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(w / 2, h / 2, 142, 0, Math.PI * 2);
  ctx.stroke();

  // Main emblem
  drawSuit(ctx, suit, w / 2, h / 2, 108);
  ctx.fillStyle = s.pip;
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = s.rim;
  ctx.stroke();

  // Top-left & bottom-right mini suit pips
  [
    [68, 86, false],
    [w - 68, h - 86, true],
  ].forEach(([x, y, flip]) => {
    ctx.save();
    ctx.translate(x as number, y as number);
    if (flip) ctx.rotate(Math.PI);
    drawSuit(ctx, suit, 0, 0, 18);
    ctx.fillStyle = s.rim;
    ctx.fill();
    ctx.restore();
  });

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

export function createCardTextureSet(): CardTextureSet {
  const front = drawSpadeAceFront();
  const back = drawCardBack();
  const suitMaps = {
    hearts: drawSuitCard('hearts'),
    spades: drawSuitCard('spades'),
    diamonds: drawSuitCard('diamonds'),
    clubs: drawSuitCard('clubs'),
  };

  return {
    frontMap: front.map,
    frontRoughness: front.roughness,
    frontMetalness: front.metalness,
    frontBump: front.bump,
    backMap: back.map,
    backRoughness: back.roughness,
    backMetalness: back.metalness,
    backBump: back.bump,
    suitMaps,
    dispose: () => {
      front.map.dispose();
      front.roughness.dispose();
      front.metalness.dispose();
      front.bump.dispose();
      back.map.dispose();
      back.roughness.dispose();
      back.metalness.dispose();
      back.bump.dispose();
      suitMaps.hearts.dispose();
      suitMaps.spades.dispose();
      suitMaps.diamonds.dispose();
      suitMaps.clubs.dispose();
    },
  };
}

export function createMarbleSurface(baseHex: string, veinHex: string, repeatX = 4, repeatY = 4): SurfaceTextureSet {
  const sz = 512;
  const [c, ctx] = makeCanvas(sz, sz);
  const [rc, rCtx] = makeCanvas(sz, sz);
  const [bc, bCtx] = makeCanvas(sz, sz);

  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, sz, sz);
  // Keep stone roughness values high because Three.js multiplies roughness * roughnessMap
  rCtx.fillStyle = '#a8a8a8';
  rCtx.fillRect(0, 0, sz, sz);
  bCtx.fillStyle = '#707070';
  bCtx.fillRect(0, 0, sz, sz);

  // Layered veins using seeded pseudo-random strokes
  let seed = 4219;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  for (let v = 0; v < 26; v++) {
    let x = rand() * sz;
    let y = rand() * sz;
    ctx.beginPath();
    bCtx.beginPath();
    rCtx.beginPath();
    ctx.moveTo(x, y);
    bCtx.moveTo(x, y);
    rCtx.moveTo(x, y);
    for (let s = 0; s < 14; s++) {
      x += (rand() - 0.3) * 58;
      y += (rand() - 0.45) * 44;
      ctx.lineTo(x, y);
      bCtx.lineTo(x, y);
      rCtx.lineTo(x, y);
    }
    const lw = 0.8 + rand() * 3.2;
    ctx.strokeStyle = veinHex;
    ctx.globalAlpha = 0.1 + rand() * 0.24;
    ctx.lineWidth = lw;
    ctx.stroke();

    bCtx.strokeStyle = '#999999';
    bCtx.globalAlpha = 0.22;
    bCtx.lineWidth = lw;
    bCtx.stroke();

    rCtx.strokeStyle = '#787878';
    rCtx.globalAlpha = 0.25;
    rCtx.lineWidth = lw;
    rCtx.stroke();
  }
  ctx.globalAlpha = 1;
  bCtx.globalAlpha = 1;
  rCtx.globalAlpha = 1;

  const prep = (canvas: HTMLCanvasElement, isColor: boolean) => {
    const t = new THREE.CanvasTexture(canvas);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(repeatX, repeatY);
    if (isColor) t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    return t;
  };

  const map = prep(c, true);
  const roughnessMap = prep(rc, false);
  const bumpMap = prep(bc, false);
  return {
    map,
    roughnessMap,
    bumpMap,
    dispose: () => {
      map.dispose();
      roughnessMap.dispose();
      bumpMap.dispose();
    },
  };
}

export function createDiamondParquetSurface(repeatX = 6, repeatY = 6): SurfaceTextureSet {
  const sz = 512;
  const [c, ctx] = makeCanvas(sz, sz);
  const [rc, rCtx] = makeCanvas(sz, sz);
  const [bc, bCtx] = makeCanvas(sz, sz);

  ctx.fillStyle = '#191416';
  ctx.fillRect(0, 0, sz, sz);
  rCtx.fillStyle = '#a4a4a4';
  rCtx.fillRect(0, 0, sz, sz);
  bCtx.fillStyle = '#505050';
  bCtx.fillRect(0, 0, sz, sz);

  const half = sz / 2;
  // Alternating antique ivory and obsidian inlaid diamonds bordered in champagne gold
  const drawQuad = (cx: number, cy: number, color: string, rough: string) => {
    ctx.beginPath();
    ctx.moveTo(cx, cy - half / 2 + 6);
    ctx.lineTo(cx + half / 2 - 6, cy);
    ctx.lineTo(cx, cy + half / 2 - 6);
    ctx.lineTo(cx - half / 2 + 6, cy);
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();
    ctx.strokeStyle = '#a88a63';
    ctx.lineWidth = 4;
    ctx.stroke();

    rCtx.beginPath();
    rCtx.moveTo(cx, cy - half / 2 + 6);
    rCtx.lineTo(cx + half / 2 - 6, cy);
    rCtx.lineTo(cx, cy + half / 2 - 6);
    rCtx.lineTo(cx - half / 2 + 6, cy);
    rCtx.closePath();
    rCtx.fillStyle = rough;
    rCtx.fill();
    rCtx.strokeStyle = '#707070';
    rCtx.lineWidth = 4;
    rCtx.stroke();

    bCtx.beginPath();
    bCtx.moveTo(cx, cy - half / 2 + 6);
    bCtx.lineTo(cx + half / 2 - 6, cy);
    bCtx.lineTo(cx, cy + half / 2 - 6);
    bCtx.lineTo(cx - half / 2 + 6, cy);
    bCtx.closePath();
    bCtx.strokeStyle = '#e0e0e0';
    bCtx.lineWidth = 6;
    bCtx.stroke();
  };

  drawQuad(half / 2, half / 2, '#2d2320', '#9a9a9a');
  drawQuad(half * 1.5, half / 2, '#4a3a30', '#b8b8b8');
  drawQuad(half / 2, half * 1.5, '#4a3a30', '#b8b8b8');
  drawQuad(half * 1.5, half * 1.5, '#2d2320', '#9a9a9a');

  const prep = (canvas: HTMLCanvasElement, isColor: boolean) => {
    const t = new THREE.CanvasTexture(canvas);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(repeatX, repeatY);
    if (isColor) t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    return t;
  };

  const map = prep(c, true);
  const roughnessMap = prep(rc, false);
  const bumpMap = prep(bc, false);
  return {
    map,
    roughnessMap,
    bumpMap,
    dispose: () => {
      map.dispose();
      roughnessMap.dispose();
      bumpMap.dispose();
    },
  };
}
