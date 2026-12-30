import * as THREE from 'three';
import type { CollectibleCardDef } from '../data/cards';

// Generates bespoke front and back engraved CanvasTextures for any collectible card in the 3D inspector.
export function createCollectibleCardTextures(card: CollectibleCardDef): {
  frontMap: THREE.CanvasTexture;
  backMap: THREE.CanvasTexture;
  dispose: () => void;
} {
  const w = 640;
  const h = 896;

  const drawFrame = (ctx: CanvasRenderingContext2D, tier: CollectibleCardDef['tier'], accent: string) => {
    const strokeMain = tier === 'Sovereign' ? '#a88a63' : tier === 'Gilded' ? '#b89a70' : '#aaa5a5';
    ctx.strokeStyle = strokeMain;
    ctx.lineWidth = tier === 'Sovereign' ? 5 : 3.5;
    roundRect(ctx, 28, 28, w - 56, h - 56, 26);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(232,221,208,0.42)';
    ctx.lineWidth = 1.5;
    roundRect(ctx, 44, 44, w - 88, h - 88, 18);
    ctx.stroke();

    if (tier === 'Sovereign' || tier === 'Gilded') {
      ctx.strokeStyle = accent;
      ctx.lineWidth = 2;
      roundRect(ctx, 84, 96, w - 168, h - 192, 14);
      ctx.stroke();
    }

    // Corner filigree diamonds
    [
      [64, 64],
      [w - 64, 64],
      [64, h - 64],
      [w - 64, h - 64],
    ].forEach(([cx, cy]) => {
      ctx.fillStyle = strokeMain;
      ctx.beginPath();
      ctx.moveTo(cx, cy - 10);
      ctx.lineTo(cx + 8, cy);
      ctx.lineTo(cx, cy + 10);
      ctx.lineTo(cx - 8, cy);
      ctx.closePath();
      ctx.fill();
    });
  };

  // Front face
  const fc = document.createElement('canvas');
  fc.width = w;
  fc.height = h;
  const f = fc.getContext('2d')!;
  const grad = f.createRadialGradient(w / 2, h / 2, 40, w / 2, h / 2, h * 0.62);
  const bgMap = {
    hearts: ['#3b1018', '#17090d'],
    spades: ['#231e21', '#121012'],
    diamonds: ['#312419', '#16110e'],
    clubs: ['#2b1219', '#140c10'],
  };
  grad.addColorStop(0, bgMap[card.suit][0]);
  grad.addColorStop(1, bgMap[card.suit][1]);
  f.fillStyle = grad;
  f.fillRect(0, 0, w, h);

  drawFrame(f, card.tier, card.accentHex);

  // Subtle etched sun-ray halo
  f.save();
  f.strokeStyle = 'rgba(168,138,99,0.14)';
  f.lineWidth = 1.2;
  for (let i = 0; i < 36; i++) {
    const a = (i / 36) * Math.PI * 2;
    f.beginPath();
    f.moveTo(w / 2, h / 2 - 20);
    f.lineTo(w / 2 + Math.cos(a) * 260, h / 2 - 20 + Math.sin(a) * 260);
    f.stroke();
  }
  f.restore();

  // Concentric engraved medallion
  f.strokeStyle = card.tier === 'Onyx' ? 'rgba(170,165,165,0.45)' : 'rgba(168,138,99,0.6)';
  f.lineWidth = 2;
  f.beginPath();
  f.arc(w / 2, h / 2 - 20, 152, 0, Math.PI * 2);
  f.stroke();
  f.beginPath();
  f.ellipse(w / 2, h / 2 - 20, 128, 198, 0, 0, Math.PI * 2);
  f.stroke();

  // Main suit silhouette
  drawSuitPath(f, card.suit, w / 2, h / 2 - 24, card.isCrown ? 114 : 96);
  f.fillStyle = card.suit === 'hearts' ? '#871d27' : card.suit === 'diamonds' ? '#a88a63' : '#171315';
  f.fill();
  f.lineWidth = 5;
  f.strokeStyle = card.tier === 'Onyx' ? '#aaa5a5' : '#e8ddd0';
  f.stroke();

  // Subtle crown arch for Sovereign crown cards
  if (card.isCrown) {
    f.strokeStyle = '#a88a63';
    f.lineWidth = 3;
    f.beginPath();
    f.moveTo(w / 2 - 48, h / 2 - 156);
    f.lineTo(w / 2 - 34, h / 2 - 196);
    f.lineTo(w / 2, h / 2 - 166);
    f.lineTo(w / 2 + 34, h / 2 - 196);
    f.lineTo(w / 2 + 48, h / 2 - 156);
    f.closePath();
    f.stroke();
  }

  // Corner rank indices
  [
    [76, 98, false],
    [w - 76, h - 98, true],
  ].forEach(([x, y, flip]) => {
    f.save();
    f.translate(x as number, y as number);
    if (flip) f.rotate(Math.PI);
    f.fillStyle = '#e8ddd0';
    f.font = '600 48px "Cinzel", Georgia, serif';
    f.textAlign = 'center';
    f.textBaseline = 'middle';
    f.fillText(card.rank, 0, -14);
    drawSuitPath(f, card.suit, 0, 26, 14);
    f.fillStyle = card.accentHex;
    f.fill();
    f.restore();
  });

  // Card title etched cleanly at bottom
  f.fillStyle = '#e8ddd0';
  f.font = '500 32px "Cormorant Garamond", Georgia, serif';
  f.textAlign = 'center';
  f.fillText(card.title, w / 2, h - 114);

  // Back face revealing the hidden reverse inscription!
  const bc = document.createElement('canvas');
  bc.width = w;
  bc.height = h;
  const b = bc.getContext('2d')!;
  b.fillStyle = '#240910';
  b.fillRect(0, 0, w, h);

  // Faint diamond lattice
  b.save();
  roundRect(b, 56, 56, w - 112, h - 112, 18);
  b.clip();
  b.strokeStyle = 'rgba(168,138,99,0.2)';
  b.lineWidth = 1.2;
  for (let i = -h; i < w + h; i += 34) {
    b.beginPath();
    b.moveTo(i, 0);
    b.lineTo(i + h, h);
    b.stroke();
    b.beginPath();
    b.moveTo(i, h);
    b.lineTo(i + h, 0);
    b.stroke();
  }
  b.restore();

  drawFrame(b, card.tier, '#a88a63');

  // Reverse glyph seal
  b.beginPath();
  b.arc(w / 2, 232, 74, 0, Math.PI * 2);
  b.fillStyle = '#171315';
  b.fill();
  b.strokeStyle = '#a88a63';
  b.lineWidth = 3;
  b.stroke();

  b.fillStyle = '#e8ddd0';
  b.font = '600 32px "Cinzel", Georgia, serif';
  b.textAlign = 'center';
  b.textBaseline = 'middle';
  b.fillText(card.reverseGlyph, w / 2, 232);

  // Hidden inscription wrapped cleanly in Antique Ivory
  b.fillStyle = '#e8ddd0';
  b.font = 'italic 400 31px "Cormorant Garamond", Georgia, serif';
  wrapText(b, card.reverseInscription, w / 2, 412, w - 156, 44);

  b.fillStyle = '#a88a63';
  b.font = '400 18px "Cinzel", Georgia, serif';
  b.fillText(card.title, w / 2, h - 116);

  const frontMap = new THREE.CanvasTexture(fc);
  frontMap.colorSpace = THREE.SRGBColorSpace;
  frontMap.anisotropy = 4;
  const backMap = new THREE.CanvasTexture(bc);
  backMap.colorSpace = THREE.SRGBColorSpace;
  backMap.anisotropy = 4;

  return {
    frontMap,
    backMap,
    dispose: () => {
      frontMap.dispose();
      backMap.dispose();
    },
  };
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number): void {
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

function drawSuitPath(ctx: CanvasRenderingContext2D, suit: CollectibleCardDef['suit'], cx: number, cy: number, s: number): void {
  ctx.beginPath();
  if (suit === 'hearts') {
    ctx.moveTo(cx, cy + s * 1.02);
    ctx.bezierCurveTo(cx + s * 0.98, cy + s * 0.34, cx + s * 1.12, cy - s * 0.68, cx + s * 0.46, cy - s * 0.82);
    ctx.bezierCurveTo(cx + s * 0.14, cy - s * 0.88, cx + s * 0.04, cy - s * 0.56, cx, cy - s * 0.38);
    ctx.bezierCurveTo(cx - s * 0.04, cy - s * 0.56, cx - s * 0.14, cy - s * 0.88, cx - s * 0.46, cy - s * 0.82);
    ctx.bezierCurveTo(cx - s * 1.12, cy - s * 0.68, cx - s * 0.98, cy + s * 0.34, cx, cy + s * 1.02);
  } else if (suit === 'diamonds') {
    ctx.moveTo(cx, cy - s * 1.14);
    ctx.quadraticCurveTo(cx + s * 0.24, cy - s * 0.28, cx + s * 0.82, cy);
    ctx.quadraticCurveTo(cx + s * 0.24, cy + s * 0.28, cx, cy + s * 1.14);
    ctx.quadraticCurveTo(cx - s * 0.24, cy + s * 0.28, cx - s * 0.82, cy);
    ctx.quadraticCurveTo(cx - s * 0.24, cy - s * 0.28, cx, cy - s * 1.14);
  } else if (suit === 'spades') {
    ctx.moveTo(cx, cy - s * 1.14);
    ctx.bezierCurveTo(cx + s * 0.25, cy - s * 0.65, cx + s * 1.12, cy - s * 0.12, cx + s * 0.92, cy + s * 0.48);
    ctx.bezierCurveTo(cx + s * 0.78, cy + s * 0.86, cx + s * 0.30, cy + s * 0.82, cx + s * 0.14, cy + s * 0.48);
    ctx.quadraticCurveTo(cx + s * 0.18, cy + s * 0.90, cx + s * 0.48, cy + s * 1.08);
    ctx.lineTo(cx - s * 0.48, cy + s * 1.08);
    ctx.quadraticCurveTo(cx - s * 0.18, cy + s * 0.90, cx - s * 0.14, cy + s * 0.48);
    ctx.bezierCurveTo(cx - s * 0.30, cy + s * 0.82, cx - s * 0.78, cy + s * 0.86, cx - s * 0.92, cy + s * 0.48);
    ctx.bezierCurveTo(cx - s * 1.12, cy - s * 0.12, cx - s * 0.25, cy - s * 0.65, cx, cy - s * 1.14);
  } else {
    ctx.moveTo(cx - 0.34 * s, cy + 1.04 * s);
    ctx.quadraticCurveTo(cx - 0.14 * s, cy + 0.68 * s, cx - 0.14 * s, cy + 0.26 * s);
    ctx.bezierCurveTo(cx - 0.30 * s, cy + 0.58 * s, cx - 0.88 * s, cy + 0.56 * s, cx - 0.92 * s, cy + 0.10 * s);
    ctx.bezierCurveTo(cx - 0.96 * s, cy - 0.34 * s, cx - 0.44 * s, cy - 0.50 * s, cx - 0.24 * s, cy - 0.24 * s);
    ctx.bezierCurveTo(cx - 0.56 * s, cy - 0.54 * s, cx - 0.48 * s, cy - 1.06 * s, cx, cy - 1.06 * s);
    ctx.bezierCurveTo(cx + 0.48 * s, cy - 1.06 * s, cx + 0.56 * s, cy - 0.54 * s, cx + 0.24 * s, cy - 0.24 * s);
    ctx.bezierCurveTo(cx + 0.44 * s, cy - 0.50 * s, cx + 0.96 * s, cy - 0.34 * s, cx + 0.92 * s, cy + 0.10 * s);
    ctx.bezierCurveTo(cx + 0.88 * s, cy + 0.56 * s, cx + 0.30 * s, cy + 0.58 * s, cx + 0.14 * s, cy + 0.26 * s);
    ctx.quadraticCurveTo(cx + 0.14 * s, cy + 0.68 * s, cx + 0.34 * s, cy + 1.04 * s);
  }
  ctx.closePath();
}

function wrapText(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, maxWidth: number, lineHeight: number): void {
  const words = text.split(' ');
  let line = '';
  let curY = y;
  for (let i = 0; i < words.length; i++) {
    const test = line + words[i] + ' ';
    if (ctx.measureText(test).width > maxWidth && i > 0) {
      ctx.fillText(line.trim(), x, curY);
      line = words[i] + ' ';
      curY += lineHeight;
    } else {
      line = test;
    }
  }
  ctx.fillText(line.trim(), x, curY);
}
