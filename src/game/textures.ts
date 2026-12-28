import * as THREE from 'three';
import { ProductId } from './types';

export interface MarketTextures {
  groundStreet: THREE.CanvasTexture;
  sidewalkTile: THREE.CanvasTexture;
  concreteWarm: THREE.CanvasTexture;
  concreteDamaged: THREE.CanvasTexture;
  concreteRubbleSlab: THREE.CanvasTexture;
  tarpWhite: THREE.CanvasTexture;
  woodPlank: THREE.CanvasTexture;
  shopFloorTile: THREE.CanvasTexture;
  shopWallTile: THREE.CanvasTexture;
  shutterMetal: THREE.CanvasTexture;
  umbrellaRedWhite: THREE.CanvasTexture;
  umbrellaBlueGreen: THREE.CanvasTexture;
  signDukhan: THREE.CanvasTexture;
  signDukhanGold: THREE.CanvasTexture;
  signBranch2: THREE.CanvasTexture;
  signRival: THREE.CanvasTexture;
  signSupplier: THREE.CanvasTexture;
  signBakery: THREE.CanvasTexture;
  signGrocery: THREE.CanvasTexture;
  signSpices: THREE.CanvasTexture;
  stoneFacade: THREE.CanvasTexture;
  clothBump: THREE.CanvasTexture;
  kufiyahPattern: THREE.CanvasTexture;
  tatreezBlackRed: THREE.CanvasTexture;
  tatreezBurgundy: THREE.CanvasTexture;
  signAbuAhmad: THREE.CanvasTexture;
  fridgeFront: THREE.CanvasTexture;
  snackRack: THREE.CanvasTexture;
  tarpBlue: THREE.CanvasTexture;
  flagPalestine: THREE.CanvasTexture;
  products: Record<ProductId, THREE.CanvasTexture>;
  dispose: () => void;
}

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  return [c, ctx];
}

function finalizeTexture(
  canvas: HTMLCanvasElement,
  anisotropy: number,
  repeatX = 1,
  repeatY = 1,
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.max(1, anisotropy);
  if (repeatX !== 1 || repeatY !== 1) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
  }
  tex.needsUpdate = true;
  return tex;
}

function createGroundStreet(anisotropy: number): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 512);
  ctx.fillStyle = '#9c8c78';
  ctx.fillRect(0, 0, 512, 512);

  // Subtle dusty asphalt & limestone patches
  for (let i = 0; i < 650; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const r = 2 + Math.random() * 14;
    const tone = Math.random() > 0.5 ? 'rgba(218, 198, 170, 0.16)' : 'rgba(72, 62, 52, 0.16)';
    ctx.fillStyle = tone;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Cracks / subtle stone seams
  ctx.strokeStyle = 'rgba(65, 55, 45, 0.25)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 12; i++) {
    let x = Math.random() * 512;
    let y = Math.random() * 512;
    ctx.beginPath();
    ctx.moveTo(x, y);
    for (let s = 0; s < 5; s++) {
      x += (Math.random() - 0.5) * 45;
      y += (Math.random() - 0.5) * 45;
      ctx.lineTo(x, y);
    }
    ctx.stroke();
  }

  // Dust specks
  for (let i = 0; i < 1200; i++) {
    ctx.fillStyle = Math.random() > 0.5 ? 'rgba(240,224,196,0.18)' : 'rgba(55,44,35,0.22)';
    ctx.fillRect(Math.random() * 512, Math.random() * 512, 2, 2);
  }
  return finalizeTexture(c, anisotropy, 12, 12);
}

function createSidewalkTile(anisotropy: number): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = '#c5b49b';
  ctx.fillRect(0, 0, 256, 256);
  ctx.strokeStyle = '#8d7d68';
  ctx.lineWidth = 3;
  for (let x = 0; x <= 256; x += 64) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 256);
    ctx.stroke();
  }
  for (let y = 0; y <= 256; y += 64) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(256, y);
    ctx.stroke();
  }
  for (let i = 0; i < 350; i++) {
    ctx.fillStyle = 'rgba(85,72,58,0.12)';
    ctx.fillRect(Math.random() * 256, Math.random() * 256, 3, 3);
  }
  return finalizeTexture(c, anisotropy, 6, 6);
}

function createConcrete(anisotropy: number, base: string, damaged: boolean): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, 256, 256);

  // Subtle horizontal plaster bands
  for (let y = 0; y < 256; y += 32) {
    ctx.fillStyle = y % 64 === 0 ? 'rgba(255,244,225,0.06)' : 'rgba(60,50,42,0.06)';
    ctx.fillRect(0, y, 256, 32);
  }

  for (let i = 0; i < 450; i++) {
    ctx.fillStyle = Math.random() > 0.45 ? 'rgba(55,48,40,0.13)' : 'rgba(245,232,212,0.12)';
    const s = 2 + Math.random() * 10;
    ctx.fillRect(Math.random() * 256, Math.random() * 256, s, s * 0.7);
  }

  if (damaged) {
    // Exposed cinderblock courses peeking through chipped plaster
    ctx.strokeStyle = 'rgba(65, 58, 52, 0.45)';
    ctx.fillStyle = 'rgba(116, 108, 98, 0.55)';
    for (let i = 0; i < 8; i++) {
      const px = Math.random() * 190;
      const py = Math.random() * 190;
      const pw = 42 + Math.random() * 44;
      const ph = 24 + Math.random() * 28;
      ctx.fillRect(px, py, pw, ph);
      ctx.lineWidth = 1.5;
      for (let by = py; by < py + ph; by += 10) {
        ctx.beginPath();
        ctx.moveTo(px, by);
        ctx.lineTo(px + pw, by);
        ctx.stroke();
      }
      for (let bx = px; bx < px + pw; bx += 20) {
        ctx.beginPath();
        ctx.moveTo(bx, py);
        ctx.lineTo(bx, py + ph);
        ctx.stroke();
      }
    }
    // Dusty dark spall & weathering patches
    for (let i = 0; i < 7; i++) {
      const gx = Math.random() * 256;
      const gy = Math.random() * 256;
      const r = 18 + Math.random() * 34;
      const grad = ctx.createRadialGradient(gx, gy, 2, gx, gy, r);
      grad.addColorStop(0, 'rgba(42, 37, 33, 0.42)');
      grad.addColorStop(1, 'rgba(42, 37, 33, 0)');
      ctx.fillStyle = grad;
      ctx.fillRect(gx - r, gy - r, r * 2, r * 2);
    }
    // Sharp structural cracks
    ctx.strokeStyle = 'rgba(30, 26, 22, 0.65)';
    ctx.lineWidth = 2.2;
    for (let i = 0; i < 14; i++) {
      let x = Math.random() * 256;
      let y = Math.random() * 256;
      ctx.beginPath();
      ctx.moveTo(x, y);
      for (let k = 0; k < 5; k++) {
        x += (Math.random() - 0.5) * 44;
        y += 8 + Math.random() * 24;
        ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
  }
  return finalizeTexture(c, anisotropy, 2, 2);
}

function createRubbleSlabTexture(anisotropy: number): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = '#9e968c';
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 900; i++) {
    const shade = Math.random();
    ctx.fillStyle =
      shade > 0.66
        ? 'rgba(220,210,196,0.28)'
        : shade > 0.33
          ? 'rgba(110,104,96,0.3)'
          : 'rgba(56,50,45,0.28)';
    const s = 2 + Math.random() * 7;
    ctx.fillRect(Math.random() * 256, Math.random() * 256, s, s * 0.8);
  }
  ctx.strokeStyle = 'rgba(40, 36, 32, 0.38)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 6; i++) {
    ctx.beginPath();
    ctx.moveTo(Math.random() * 256, Math.random() * 256);
    ctx.lineTo(Math.random() * 256, Math.random() * 256);
    ctx.stroke();
  }
  return finalizeTexture(c, anisotropy, 2, 2);
}

function createTarpWhite(anisotropy: number): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = '#ddd7cb';
  ctx.fillRect(0, 0, 256, 256);
  // Subtle fabric fold shadows
  for (let i = 0; i < 12; i++) {
    const x = i * 22 + Math.random() * 6;
    const grad = ctx.createLinearGradient(x, 0, x + 22, 0);
    grad.addColorStop(0, 'rgba(120,112,98,0.18)');
    grad.addColorStop(0.5, 'rgba(255,252,245,0.18)');
    grad.addColorStop(1, 'rgba(120,112,98,0.14)');
    ctx.fillStyle = grad;
    ctx.fillRect(x, 0, 24, 256);
  }
  // Dust stain near bottom edge
  const dust = ctx.createLinearGradient(0, 150, 0, 256);
  dust.addColorStop(0, 'rgba(130,116,96,0)');
  dust.addColorStop(1, 'rgba(130,116,96,0.38)');
  ctx.fillStyle = dust;
  ctx.fillRect(0, 150, 256, 106);
  return finalizeTexture(c, anisotropy, 1, 1);
}

function createStoneFacade(anisotropy: number): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = '#dec9ab';
  ctx.fillRect(0, 0, 256, 256);
  const rows = 8;
  const rh = 256 / rows;
  for (let r = 0; r < rows; r++) {
    const offset = r % 2 === 0 ? 0 : 32;
    for (let x = -32; x < 288; x += 64) {
      const shade = (Math.random() - 0.5) * 18;
      ctx.fillStyle = `rgb(${222 + shade}, ${201 + shade * 0.85}, ${171 + shade * 0.65})`;
      ctx.fillRect(x + offset + 2, r * rh + 2, 60, rh - 4);
      ctx.strokeStyle = 'rgba(128, 108, 84, 0.35)';
      ctx.lineWidth = 2;
      ctx.strokeRect(x + offset + 2, r * rh + 2, 60, rh - 4);
    }
  }
  return finalizeTexture(c, anisotropy, 2, 2);
}

function createClothBump(anisotropy: number): THREE.CanvasTexture {
  // Linear bump map mimicking fine woven cotton / linen threads
  const [c, ctx] = makeCanvas(128, 128);
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, 128, 128);
  for (let y = 0; y < 128; y += 4) {
    for (let x = 0; x < 128; x += 4) {
      const alt = ((x + y) / 4) % 2 === 0;
      ctx.fillStyle = alt ? '#a8a8a8' : '#5e5e5e';
      ctx.fillRect(x, y, 2, 4);
      ctx.fillStyle = alt ? '#666666' : '#9c9c9c';
      ctx.fillRect(x + 2, y, 2, 2);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.NoColorSpace;
  tex.anisotropy = Math.max(1, anisotropy);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  tex.needsUpdate = true;
  return tex;
}

function createKufiyahCloth(anisotropy: number): THREE.CanvasTexture {
  // Traditional crisp black-and-white geometric weave for kufiyah/scarf
  const [c, ctx] = makeCanvas(128, 128);
  ctx.fillStyle = '#f2ede2';
  ctx.fillRect(0, 0, 128, 128);
  ctx.strokeStyle = '#1f1d1a';
  ctx.lineWidth = 2.4;
  for (let i = -128; i < 256; i += 16) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i + 128, 128);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(i + 128, 0);
    ctx.lineTo(i, 128);
    ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(31, 29, 26, 0.35)';
  ctx.lineWidth = 4;
  ctx.strokeRect(4, 4, 120, 120);
  return finalizeTexture(c, anisotropy, 2, 2);
}

function createWoodPlank(anisotropy: number): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = '#9c6e44';
  ctx.fillRect(0, 0, 256, 256);
  const planks = 6;
  const h = 256 / planks;
  for (let i = 0; i < planks; i++) {
    const shade = (i % 2 === 0 ? 12 : -10) + (Math.random() * 12 - 6);
    ctx.fillStyle = `rgb(${156 + shade}, ${112 + shade * 0.7}, ${70 + shade * 0.5})`;
    ctx.fillRect(0, i * h, 256, h - 2);
    ctx.fillStyle = 'rgba(58,36,20,0.55)';
    ctx.fillRect(0, (i + 1) * h - 2, 256, 2);

    ctx.strokeStyle = 'rgba(85,52,26,0.22)';
    ctx.lineWidth = 1.5;
    for (let g = 0; g < 6; g++) {
      ctx.beginPath();
      const gy = i * h + 5 + Math.random() * (h - 10);
      ctx.moveTo(0, gy);
      ctx.bezierCurveTo(85, gy + (Math.random() - 0.5) * 6, 170, gy + (Math.random() - 0.5) * 6, 256, gy);
      ctx.stroke();
    }
  }
  return finalizeTexture(c, anisotropy, 1, 1);
}

function createShopFloorTile(anisotropy: number): THREE.CanvasTexture {
  // Inspired by reference WA0014 gray-white streaked marble/ceramic floor
  const [c, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = '#cfd1d4';
  ctx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 64) {
    for (let x = 0; x < 256; x += 64) {
      const dark = ((x + y) / 64) % 2 === 0;
      ctx.fillStyle = dark ? '#b8bcc2' : '#d7d9dc';
      ctx.fillRect(x, y, 64, 64);
      ctx.fillStyle = 'rgba(95, 102, 112, 0.16)';
      ctx.fillRect(x + 4, y + 10 + (x % 20), 56, 8);
      ctx.strokeStyle = '#7e838a';
      ctx.lineWidth = 2;
      ctx.strokeRect(x, y, 64, 64);
    }
  }
  return finalizeTexture(c, anisotropy, 3, 3);
}

function createShopWallTile(anisotropy: number): THREE.CanvasTexture {
  // Inspired by reference WA0014 soft beige ceramic wall tiles
  const [c, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = '#e5dacd';
  ctx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 64) {
    for (let x = 0; x < 256; x += 64) {
      ctx.fillStyle = Math.random() > 0.5 ? '#e6dbd0' : '#dfd2c4';
      ctx.fillRect(x + 2, y + 2, 60, 60);
      ctx.strokeStyle = 'rgba(130, 116, 100, 0.45)';
      ctx.lineWidth = 2;
      ctx.strokeRect(x, y, 64, 64);
    }
  }
  return finalizeTexture(c, anisotropy, 3, 2);
}

function createShutterMetal(anisotropy: number): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 256);
  for (let y = 0; y < 256; y += 16) {
    ctx.fillStyle = y % 32 === 0 ? '#788086' : '#5f676d';
    ctx.fillRect(0, y, 256, 10);
    ctx.fillStyle = '#9aa2a8';
    ctx.fillRect(0, y + 10, 256, 3);
    ctx.fillStyle = '#40464b';
    ctx.fillRect(0, y + 13, 256, 3);
  }
  return finalizeTexture(c, anisotropy, 2, 2);
}

function createUmbrella(anisotropy: number, colors: string[]): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 256);
  const cx = 128;
  const cy = 128;
  const slices = 8;
  for (let i = 0; i < slices; i++) {
    ctx.fillStyle = colors[i % colors.length];
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.arc(cx, cy, 190, (i * Math.PI * 2) / slices, ((i + 1) * Math.PI * 2) / slices);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = '#f5e6cc';
  ctx.beginPath();
  ctx.arc(cx, cy, 18, 0, Math.PI * 2);
  ctx.fill();
  return finalizeTexture(c, anisotropy, 1, 1);
}

function createSign(
  anisotropy: number,
  bg: string,
  border: string,
  title: string,
  subtitle: string,
  textColor: string,
): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 160);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 512, 160);

  ctx.strokeStyle = border;
  ctx.lineWidth = 10;
  ctx.strokeRect(8, 8, 496, 144);

  ctx.strokeStyle = 'rgba(255,235,190,0.35)';
  ctx.lineWidth = 3;
  ctx.strokeRect(20, 20, 472, 120);

  ctx.direction = 'rtl';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  ctx.fillStyle = textColor;
  ctx.font = 'bold 64px "Cairo", sans-serif';
  ctx.fillText(title, 256, 68);

  ctx.fillStyle = '#f2d08f';
  ctx.font = 'bold 26px "Tajawal", sans-serif';
  ctx.fillText(subtitle, 256, 118);

  return finalizeTexture(c, anisotropy, 1, 1);
}

function createAbuAhmadSign(anisotropy: number): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 160);
  // Weathered dark charcoal metal signboard matching the reference photo
  ctx.fillStyle = '#252320';
  ctx.fillRect(0, 0, 512, 160);

  for (let i = 0; i < 240; i++) {
    ctx.fillStyle = Math.random() > 0.5 ? 'rgba(130, 112, 92, 0.14)' : 'rgba(18, 16, 14, 0.25)';
    const w = 4 + Math.random() * 18;
    ctx.fillRect(Math.random() * 512, Math.random() * 160, w, 3 + Math.random() * 6);
  }
  ctx.strokeStyle = '#9c8356';
  ctx.lineWidth = 8;
  ctx.strokeRect(8, 8, 496, 144);
  ctx.strokeStyle = 'rgba(232, 200, 130, 0.35)';
  ctx.lineWidth = 2;
  ctx.strokeRect(18, 18, 476, 124);

  ctx.direction = 'rtl';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#f2dcb0';
  ctx.font = 'bold 64px "Cairo", sans-serif';
  ctx.fillText('بقالة أبو أحمد', 256, 68);
  ctx.fillStyle = '#dfb86c';
  ctx.font = 'bold 24px "Tajawal", sans-serif';
  ctx.fillText('مواد غذائية · مشروبات · مستلزمات يومية', 256, 118);

  return finalizeTexture(c, anisotropy, 1, 1);
}

function createTatreezBlackRed(anisotropy: number): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = '#18181b';
  ctx.fillRect(0, 0, 256, 256);

  // Subtle woven linen noise
  for (let i = 0; i < 500; i++) {
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.025)' : 'rgba(0,0,0,0.22)';
    ctx.fillRect(Math.random() * 256, Math.random() * 256, 3, 3);
  }

  // Classic Palestinian red cross-stitch vertical panels & diamonds
  const drawDiamond = (cx: number, cy: number, r: number, color: string) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(cx, cy - r);
    ctx.lineTo(cx + r, cy);
    ctx.lineTo(cx, cy + r);
    ctx.lineTo(cx - r, cy);
    ctx.closePath();
    ctx.fill();
  };

  // Central chest tatreez panel (qabbeh) + side vertical embroidery stripes
  ctx.fillStyle = 'rgba(182, 34, 34, 0.22)';
  ctx.fillRect(92, 0, 72, 165);
  ctx.fillRect(24, 0, 20, 256);
  ctx.fillRect(212, 0, 20, 256);

  for (let y = 12; y < 252; y += 22) {
    drawDiamond(34, y, 7, '#c82b2b');
    drawDiamond(34, y, 3, '#e8a23c');
    drawDiamond(222, y, 7, '#c82b2b');
    drawDiamond(222, y, 3, '#e8a23c');
    if (y < 165) {
      drawDiamond(128, y, 9, '#d62c2c');
      drawDiamond(128, y, 4, '#f0b848');
      drawDiamond(104, y + 8, 5, '#c22929');
      drawDiamond(152, y + 8, 5, '#c22929');
    }
  }
  // Bottom hem tatreez band
  ctx.fillStyle = '#a81e1e';
  ctx.fillRect(0, 224, 256, 10);
  ctx.fillStyle = '#d93232';
  for (let x = 8; x < 256; x += 20) {
    drawDiamond(x, 240, 7, '#cf2a2a');
    drawDiamond(x, 240, 3, '#f2c15a');
  }
  return finalizeTexture(c, anisotropy, 1, 1);
}

function createTatreezBurgundy(anisotropy: number): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = '#632234';
  ctx.fillRect(0, 0, 256, 256);

  for (let i = 0; i < 420; i++) {
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,215,220,0.04)' : 'rgba(25,6,12,0.12)';
    ctx.fillRect(Math.random() * 256, Math.random() * 256, 3, 4);
  }
  // Delicate rose-gold vertical floral embroidery strip
  ctx.strokeStyle = 'rgba(222, 168, 134, 0.72)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(128, 0);
  ctx.lineTo(128, 256);
  ctx.stroke();

  for (let y = 14; y < 256; y += 26) {
    ctx.fillStyle = '#e2a886';
    ctx.beginPath();
    ctx.arc(114, y, 4.5, 0, Math.PI * 2);
    ctx.arc(142, y, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#d98a8f';
    ctx.beginPath();
    ctx.arc(128, y + 10, 5, 0, Math.PI * 2);
    ctx.fill();
  }
  // Subtle embroidered bottom hem
  ctx.fillStyle = 'rgba(222, 168, 134, 0.55)';
  ctx.fillRect(0, 232, 256, 5);
  ctx.fillRect(0, 242, 256, 3);
  return finalizeTexture(c, anisotropy, 1, 1);
}

function createFridgeFront(anisotropy: number): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 512);
  // Iconic red commercial beverage cooler matching reference photo
  ctx.fillStyle = '#b91c1c';
  ctx.fillRect(0, 0, 256, 512);

  // Header sign bar
  ctx.fillStyle = '#991b1b';
  ctx.fillRect(14, 14, 228, 52);
  ctx.fillStyle = '#fef2f2';
  ctx.font = 'bold 26px "Cairo", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('مشروبات باردة', 128, 40);

  // Glass interior backing
  const grad = ctx.createLinearGradient(0, 78, 0, 448);
  grad.addColorStop(0, '#eef7ff');
  grad.addColorStop(1, '#c8dceb');
  ctx.fillStyle = grad;
  ctx.fillRect(20, 76, 216, 376);

  // 5 shelves of colorful soda/water/juice bottles
  const bottleColors = ['#e11d48', '#2563eb', '#16a34a', '#ea580c', '#eab308', '#0ea5e9', '#9333ea'];
  for (let row = 0; row < 5; row++) {
    const sy = 140 + row * 72;
    for (let col = 0; col < 6; col++) {
      const bx = 30 + col * 33;
      const bCol = bottleColors[(row * 3 + col) % bottleColors.length];
      ctx.fillStyle = bCol;
      ctx.fillRect(bx, sy - 46, 22, 42);
      ctx.fillStyle = 'rgba(255,255,255,0.65)';
      ctx.fillRect(bx + 3, sy - 30, 16, 10);
      ctx.fillStyle = '#1f2937';
      ctx.fillRect(bx + 6, sy - 54, 10, 8);
    }
    ctx.fillStyle = '#64748b';
    ctx.fillRect(20, sy - 3, 216, 6);
  }

  // Soft diagonal glass reflection streak
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  ctx.beginPath();
  ctx.moveTo(20, 76);
  ctx.lineTo(120, 76);
  ctx.lineTo(50, 452);
  ctx.lineTo(20, 452);
  ctx.closePath();
  ctx.fill();

  // Door frame & bottom grill
  ctx.strokeStyle = '#7f1d1d';
  ctx.lineWidth = 8;
  ctx.strokeRect(20, 76, 216, 376);
  ctx.fillStyle = '#27272a';
  for (let gy = 468; gy <= 496; gy += 8) {
    ctx.fillRect(28, gy, 200, 4);
  }
  return finalizeTexture(c, anisotropy, 1, 1);
}

function createSnackRackTexture(anisotropy: number): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 384);
  ctx.fillStyle = '#3b2d22';
  ctx.fillRect(0, 0, 256, 384);

  const bagPalette = ['#dc2626', '#f59e0b', '#2563eb', '#16a34a', '#ea580c', '#9333ea', '#e11d48', '#0891b2'];
  for (let r = 0; r < 5; r++) {
    for (let col = 0; col < 3; col++) {
      const bx = 14 + col * 78;
      const by = 14 + r * 72;
      ctx.fillStyle = bagPalette[(r * 3 + col) % bagPalette.length];
      ctx.fillRect(bx, by, 68, 60);
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      ctx.beginPath();
      ctx.ellipse(bx + 34, by + 30, 24, 14, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.3)';
      ctx.fillRect(bx, by, 68, 7);
    }
  }
  return finalizeTexture(c, anisotropy, 1, 1);
}

function createTarpBlue(anisotropy: number): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = '#2d5c88';
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 14; i++) {
    const x = i * 20;
    const grad = ctx.createLinearGradient(x, 0, x + 20, 0);
    grad.addColorStop(0, 'rgba(12,30,52,0.22)');
    grad.addColorStop(0.5, 'rgba(130,175,215,0.16)');
    grad.addColorStop(1, 'rgba(12,30,52,0.18)');
    ctx.fillStyle = grad;
    ctx.fillRect(x, 0, 22, 256);
  }
  const dust = ctx.createLinearGradient(0, 140, 0, 256);
  dust.addColorStop(0, 'rgba(160,145,120,0)');
  dust.addColorStop(1, 'rgba(160,145,120,0.34)');
  ctx.fillStyle = dust;
  ctx.fillRect(0, 140, 256, 116);
  return finalizeTexture(c, anisotropy, 1, 1);
}

function createPalestinianFlag(anisotropy: number): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 160);
  ctx.fillStyle = '#111111';
  ctx.fillRect(0, 0, 256, 54);
  ctx.fillStyle = '#f8f8f6';
  ctx.fillRect(0, 54, 256, 52);
  ctx.fillStyle = '#0e7a3b';
  ctx.fillRect(0, 106, 256, 54);
  ctx.fillStyle = '#c82026';
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(106, 80);
  ctx.lineTo(0, 160);
  ctx.closePath();
  ctx.fill();
  return finalizeTexture(c, anisotropy, 1, 1);
}

function createProductTexture(anisotropy: number, id: ProductId): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 256);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  switch (id) {
    case 'plus_papers':
      ctx.fillStyle = '#b98552';
      ctx.fillRect(0, 0, 256, 256);
      ctx.fillStyle = '#8b572a';
      ctx.fillRect(0, 0, 256, 48);
      ctx.fillStyle = '#f3e1c3';
      ctx.fillRect(14, 152, 228, 82);
      ctx.fillStyle = '#6c3c16';
      ctx.font = 'bold 54px "Cairo", sans-serif';
      ctx.fillText('بفرا PLUS', 128, 106);
      ctx.fillStyle = '#a22929';
      ctx.font = 'bold 26px "Tajawal", sans-serif';
      ctx.fillText('ورق لف بفرا', 128, 192);
      break;

    case 'karelia_royal':
      ctx.fillStyle = '#a31621';
      ctx.fillRect(0, 0, 256, 256);
      ctx.strokeStyle = '#e5bd67';
      ctx.lineWidth = 10;
      ctx.strokeRect(18, 18, 220, 220);
      ctx.fillStyle = '#e5bd67';
      ctx.font = 'bold 34px "Cairo", sans-serif';
      ctx.fillText('KARELIA', 128, 110);
      ctx.font = 'italic bold 48px Georgia, serif';
      ctx.fillStyle = '#f7df9d';
      ctx.fillText('Royal', 128, 165);
      break;

    case 'karelia_red':
      ctx.fillStyle = '#f4f2ee';
      ctx.fillRect(0, 0, 256, 256);
      ctx.fillStyle = '#b52822';
      ctx.fillRect(24, 92, 208, 74);
      ctx.strokeStyle = '#d8a64e';
      ctx.lineWidth = 5;
      ctx.strokeRect(20, 88, 216, 82);
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 36px "Cairo", sans-serif';
      ctx.fillText('KARELIA', 128, 120);
      ctx.font = 'bold 22px "Cairo", sans-serif';
      ctx.fillText('RED', 128, 148);
      break;

    case 'imperial_pack':
      ctx.fillStyle = '#5c1824';
      ctx.fillRect(0, 0, 256, 256);
      ctx.fillStyle = '#e6dec8';
      ctx.fillRect(14, 152, 228, 86);
      ctx.strokeStyle = '#d4af59';
      ctx.lineWidth = 6;
      ctx.strokeRect(16, 16, 224, 124);
      ctx.fillStyle = '#e2c278';
      ctx.font = 'bold 36px "Cairo", sans-serif';
      ctx.fillText('IMPERIAL', 128, 82);
      ctx.fillStyle = '#8b1e24';
      ctx.font = 'bold 28px "Cairo", sans-serif';
      ctx.fillText('تحذير صحي', 128, 195);
      break;

    case 'rolling_box':
      ctx.fillStyle = '#1f2328';
      ctx.fillRect(0, 0, 256, 256);
      ctx.strokeStyle = '#6f7782';
      ctx.lineWidth = 8;
      ctx.strokeRect(16, 16, 224, 224);
      ctx.fillStyle = '#d1d5db';
      ctx.fillRect(36, 98, 184, 26);
      ctx.fillStyle = '#9ca3af';
      ctx.font = 'bold 26px "Tajawal", sans-serif';
      ctx.fillText('ماكينة لف', 128, 175);
      break;

    case 'filters':
      ctx.fillStyle = '#e8d7b9';
      ctx.fillRect(0, 0, 256, 256);
      ctx.fillStyle = '#c9a66b';
      ctx.fillRect(0, 0, 256, 62);
      ctx.strokeStyle = '#96723b';
      ctx.lineWidth = 8;
      ctx.strokeRect(14, 14, 228, 228);
      ctx.fillStyle = '#fff9ef';
      ctx.beginPath();
      ctx.arc(82, 132, 20, 0, Math.PI * 2);
      ctx.arc(128, 132, 20, 0, Math.PI * 2);
      ctx.arc(174, 132, 20, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#4e3315';
      ctx.font = 'bold 34px "Cairo", sans-serif';
      ctx.fillText('فلاتر لف', 128, 198);
      break;

    case 'loose_tobacco':
      ctx.fillStyle = '#c88c2b';
      ctx.fillRect(0, 0, 256, 256);
      ctx.fillStyle = '#f2d9a0';
      ctx.fillRect(0, 26, 256, 44);
      ctx.fillStyle = '#8b5714';
      ctx.fillRect(0, 186, 256, 70);
      ctx.strokeStyle = '#6c3c16';
      ctx.lineWidth = 8;
      ctx.strokeRect(14, 14, 228, 228);
      ctx.fillStyle = 'rgba(255, 248, 228, 0.94)';
      ctx.fillRect(24, 86, 208, 86);
      ctx.fillStyle = '#4e280d';
      ctx.font = 'bold 34px "Cairo", sans-serif';
      ctx.fillText('سيجارة ضفة', 128, 118);
      ctx.fillStyle = '#a35b12';
      ctx.font = 'bold 26px "Tajawal", sans-serif';
      ctx.fillText('3 ₪ · لف يدوي', 128, 152);
      break;

    case 'green_cig':
      ctx.fillStyle = '#1f8a4c';
      ctx.fillRect(0, 0, 256, 256);
      ctx.fillStyle = '#d7f2df';
      ctx.fillRect(0, 26, 256, 44);
      ctx.fillStyle = '#0f542d';
      ctx.fillRect(0, 186, 256, 70);
      ctx.strokeStyle = '#a6e2ba';
      ctx.lineWidth = 8;
      ctx.strokeRect(14, 14, 228, 228);
      ctx.fillStyle = 'rgba(246, 255, 248, 0.94)';
      ctx.fillRect(20, 86, 216, 86);
      ctx.fillStyle = '#0e4d29';
      ctx.font = 'bold 32px "Cairo", sans-serif';
      ctx.fillText('سيجارة أخضر', 128, 118);
      ctx.fillStyle = '#1b7a43';
      ctx.font = 'bold 26px "Tajawal", sans-serif';
      ctx.fillText('1 ₪ · لف يدوي', 128, 152);
      break;

    case 'molokhia':
      ctx.fillStyle = '#187c4b';
      ctx.fillRect(0, 0, 256, 256);
      ctx.fillStyle = '#0f5633';
      ctx.fillRect(0, 180, 256, 76);
      ctx.fillStyle = '#b91f2a';
      ctx.fillRect(102, 0, 52, 48);
      ctx.fillStyle = '#f8f9f5';
      ctx.beginPath();
      ctx.ellipse(128, 118, 96, 52, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#12643b';
      ctx.font = 'bold 50px "Cairo", sans-serif';
      ctx.fillText('ملوخية', 128, 120);
      ctx.fillStyle = '#e5f2e9';
      ctx.font = 'bold 24px "Tajawal", sans-serif';
      ctx.fillText('دخان أخضر · ناشفة', 128, 218);
      break;

    case 'charcoal_box':
      ctx.fillStyle = '#1b1918';
      ctx.fillRect(0, 0, 256, 256);
      ctx.fillStyle = '#e8d7bc';
      ctx.fillRect(16, 16, 224, 112);
      ctx.fillStyle = '#1b1918';
      ctx.font = 'bold 30px "Cairo", sans-serif';
      ctx.fillText('Black & More', 128, 72);
      ctx.fillStyle = '#e8922d';
      ctx.font = 'bold 26px "Tajawal", sans-serif';
      ctx.fillText('فحم سهرة أصلي', 128, 192);
      break;

    case 'bug_drops':
      ctx.fillStyle = '#f3f5f8';
      ctx.fillRect(0, 0, 256, 256);
      ctx.fillStyle = '#1d4c8f';
      ctx.fillRect(0, 118, 256, 138);
      ctx.fillStyle = '#c59e5a';
      ctx.beginPath();
      ctx.arc(128, 56, 36, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#1d3257';
      ctx.font = 'bold 30px "Cairo", sans-serif';
      ctx.fillText('قطرة صراصير', 128, 100);
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 26px "Tajawal", sans-serif';
      ctx.fillText('مفعول كوميدي', 128, 185);
      break;
  }

  return finalizeTexture(c, anisotropy, 1, 1);
}

export function createMarketTextures(renderer: THREE.WebGLRenderer): MarketTextures {
  const aniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  const products = {} as Record<ProductId, THREE.CanvasTexture>;
  const ids: ProductId[] = [
    'plus_papers',
    'karelia_royal',
    'karelia_red',
    'imperial_pack',
    'rolling_box',
    'filters',
    'loose_tobacco',
    'green_cig',
    'molokhia',
    'charcoal_box',
    'bug_drops',
  ];
  for (const id of ids) {
    products[id] = createProductTexture(aniso, id);
  }

  const textures: MarketTextures = {
    groundStreet: createGroundStreet(aniso),
    sidewalkTile: createSidewalkTile(aniso),
    concreteWarm: createConcrete(aniso, '#d4c1a7', false),
    concreteDamaged: createConcrete(aniso, '#9f9486', true),
    concreteRubbleSlab: createRubbleSlabTexture(aniso),
    tarpWhite: createTarpWhite(aniso),
    woodPlank: createWoodPlank(aniso),
    shopFloorTile: createShopFloorTile(aniso),
    shopWallTile: createShopWallTile(aniso),
    shutterMetal: createShutterMetal(aniso),
    umbrellaRedWhite: createUmbrella(aniso, ['#c12d2d', '#f5ecdd']),
    umbrellaBlueGreen: createUmbrella(aniso, ['#1b6b88', '#2a8f63', '#f2e8d2']),
    signDukhan: createSign(aniso, '#201612', '#e8922d', 'دخان الليل', 'الأصلي · بسطة ومحل السوق', '#fff4dc'),
    signDukhanGold: createSign(aniso, '#23140e', '#f0b844', 'دخان الليل', 'المتجر الرئيسي · فرع الحارة', '#ffe8a8'),
    signBranch2: createSign(aniso, '#172922', '#e8b648', 'دخان الليل · ٢', 'الفرع الثاني بالسوق', '#fff4dc'),
    signRival: createSign(aniso, '#1f2b38', '#c89b4b', 'بسطة أبو العبد', 'جارك والمنافس الأول', '#f5efe1'),
    signSupplier: createSign(aniso, '#1c3b2c', '#e6c16d', 'عربة المورد', 'جملة وتوصيل للسوق', '#fef8eb'),
    signBakery: createSign(aniso, '#5c2e1c', '#f0c27d', 'فرن أبو محمد', 'خبز طازج وكعك بالسمسم', '#fff5e4'),
    signGrocery: createSign(aniso, '#1f4536', '#d8b46c', 'بقالة الحارة', 'خضار · مونة · بهارات', '#f7f3e8'),
    signSpices: createSign(aniso, '#4a2330', '#e8c47a', 'عطارة النور', 'قهوة · زعتر · سماق', '#fff4e0'),
    stoneFacade: createStoneFacade(aniso),
    clothBump: createClothBump(aniso),
    kufiyahPattern: createKufiyahCloth(aniso),
    tatreezBlackRed: createTatreezBlackRed(aniso),
    tatreezBurgundy: createTatreezBurgundy(aniso),
    signAbuAhmad: createAbuAhmadSign(aniso),
    fridgeFront: createFridgeFront(aniso),
    snackRack: createSnackRackTexture(aniso),
    tarpBlue: createTarpBlue(aniso),
    flagPalestine: createPalestinianFlag(aniso),
    products,
    dispose() {
      const vals = [
        this.groundStreet,
        this.sidewalkTile,
        this.concreteWarm,
        this.concreteDamaged,
        this.concreteRubbleSlab,
        this.tarpWhite,
        this.woodPlank,
        this.shopFloorTile,
        this.shopWallTile,
        this.shutterMetal,
        this.umbrellaRedWhite,
        this.umbrellaBlueGreen,
        this.signDukhan,
        this.signDukhanGold,
        this.signBranch2,
        this.signRival,
        this.signSupplier,
        this.signBakery,
        this.signGrocery,
        this.signSpices,
        this.stoneFacade,
        this.clothBump,
        this.kufiyahPattern,
        this.tatreezBlackRed,
        this.tatreezBurgundy,
        this.signAbuAhmad,
        this.fridgeFront,
        this.snackRack,
        this.tarpBlue,
        this.flagPalestine,
        ...Object.values(this.products),
      ];
      vals.forEach((t) => t.dispose());
    },
  };
  return textures;
}
