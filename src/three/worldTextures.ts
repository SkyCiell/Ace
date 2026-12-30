import * as THREE from 'three';
import type { HeartsSymbol, DiamondsPlate } from '../puzzles/puzzleLogic';

export function createSymbolFaceTexture(symbol: HeartsSymbol): THREE.CanvasTexture {
  const sz = 256;
  const c = document.createElement('canvas');
  c.width = sz;
  c.height = sz;
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = '#250a11';
  ctx.fillRect(0, 0, sz, sz);
  ctx.strokeStyle = '#a88a63';
  ctx.lineWidth = 5;
  ctx.strokeRect(12, 12, sz - 24, sz - 24);

  ctx.strokeStyle = '#e8ddd0';
  ctx.lineWidth = 6;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  if (symbol === 'Thorn') {
    ctx.moveTo(128, 38);
    ctx.lineTo(156, 118);
    ctx.lineTo(128, 178);
    ctx.lineTo(100, 118);
    ctx.closePath();
    ctx.moveTo(128, 92);
    ctx.lineTo(74, 78);
    ctx.moveTo(128, 126);
    ctx.lineTo(182, 112);
  } else if (symbol === 'Chalice') {
    ctx.moveTo(82, 52);
    ctx.lineTo(174, 52);
    ctx.lineTo(160, 108);
    ctx.quadraticCurveTo(128, 134, 96, 108);
    ctx.closePath();
    ctx.moveTo(128, 122);
    ctx.lineTo(128, 176);
    ctx.moveTo(96, 176);
    ctx.lineTo(160, 176);
  } else if (symbol === 'Ash') {
    ctx.moveTo(128, 42);
    ctx.bezierCurveTo(168, 90, 176, 128, 168, 152);
    ctx.bezierCurveTo(154, 182, 102, 182, 88, 152);
    ctx.bezierCurveTo(80, 128, 88, 90, 128, 42);
  } else if (symbol === 'Rose') {
    ctx.arc(128, 96, 36, 0, Math.PI * 2);
    ctx.moveTo(128, 132);
    ctx.lineTo(128, 180);
    ctx.moveTo(128, 154);
    ctx.lineTo(94, 136);
    ctx.moveTo(128, 160);
    ctx.lineTo(162, 140);
  } else if (symbol === 'Wax') {
    ctx.arc(128, 112, 48, 0, Math.PI * 2);
    ctx.moveTo(152, 112);
    ctx.arc(128, 112, 24, 0, Math.PI * 2);
  } else {
    ctx.arc(98, 112, 28, 0, Math.PI * 2);
    ctx.moveTo(126, 112);
    ctx.lineTo(186, 112);
    ctx.moveTo(162, 112);
    ctx.lineTo(162, 138);
    ctx.moveTo(180, 112);
    ctx.lineTo(180, 132);
  }
  ctx.stroke();

  ctx.fillStyle = '#a88a63';
  ctx.font = '600 32px "Cinzel", Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText(symbol.toUpperCase(), 128, 224);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

export function createArchivePlateTexture(plate: DiamondsPlate): THREE.CanvasTexture {
  const w = 320;
  const h = 448;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;

  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, '#322419');
  g.addColorStop(1, '#191311');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);

  ctx.strokeStyle = '#a88a63';
  ctx.lineWidth = 6;
  ctx.strokeRect(18, 18, w - 36, h - 36);
  ctx.strokeStyle = 'rgba(232,221,208,0.45)';
  ctx.lineWidth = 2;
  ctx.strokeRect(34, 34, w - 68, h - 68);

  // Simple engraved geometric relic emblem per plate
  ctx.strokeStyle = '#e8ddd0';
  ctx.lineWidth = 5;
  ctx.beginPath();
  if (plate === 'Mirror') {
    ctx.ellipse(w / 2, 185, 58, 86, 0, 0, Math.PI * 2);
    ctx.moveTo(w / 2, 271);
    ctx.lineTo(w / 2, 316);
  } else if (plate === 'Key') {
    ctx.arc(w / 2 - 44, 200, 34, 0, Math.PI * 2);
    ctx.moveTo(w / 2 - 10, 200);
    ctx.lineTo(w / 2 + 86, 200);
    ctx.moveTo(w / 2 + 54, 200);
    ctx.lineTo(w / 2 + 54, 236);
    ctx.moveTo(w / 2 + 78, 200);
    ctx.lineTo(w / 2 + 78, 226);
  } else if (plate === 'Scale') {
    ctx.moveTo(w / 2 - 78, 160);
    ctx.lineTo(w / 2 + 78, 160);
    ctx.moveTo(w / 2, 128);
    ctx.lineTo(w / 2, 268);
    ctx.moveTo(w / 2 - 40, 268);
    ctx.lineTo(w / 2 + 40, 268);
    ctx.moveTo(w / 2 - 96, 212);
    ctx.lineTo(w / 2 - 58, 212);
    ctx.moveTo(w / 2 + 58, 212);
    ctx.lineTo(w / 2 + 96, 212);
  } else {
    ctx.moveTo(w / 2 - 72, 240);
    ctx.lineTo(w / 2 - 80, 150);
    ctx.lineTo(w / 2 - 32, 194);
    ctx.lineTo(w / 2, 126);
    ctx.lineTo(w / 2 + 32, 194);
    ctx.lineTo(w / 2 + 80, 150);
    ctx.lineTo(w / 2 + 72, 240);
    ctx.closePath();
  }
  ctx.stroke();

  ctx.fillStyle = '#e8ddd0';
  ctx.font = '600 40px "Cinzel", Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText(plate.toUpperCase(), w / 2, 376);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

export function createWaystoneTexture(dir: 'East' | 'South' | 'North', landmark: string): THREE.CanvasTexture {
  const sz = 256;
  const c = document.createElement('canvas');
  c.width = sz;
  c.height = sz;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#1b1116';
  ctx.fillRect(0, 0, sz, sz);
  ctx.strokeStyle = '#a88a63';
  ctx.lineWidth = 5;
  ctx.strokeRect(10, 10, sz - 20, sz - 20);

  ctx.fillStyle = '#e8ddd0';
  ctx.font = '600 42px "Cinzel", Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText(dir[0], sz / 2, 92);

  ctx.fillStyle = '#a88a63';
  ctx.font = '500 26px "Cormorant Garamond", Georgia, serif';
  ctx.fillText(dir, sz / 2, 144);

  ctx.fillStyle = '#e8ddd0';
  ctx.font = 'italic 400 24px "Cormorant Garamond", Georgia, serif';
  ctx.fillText(landmark, sz / 2, 192);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}
