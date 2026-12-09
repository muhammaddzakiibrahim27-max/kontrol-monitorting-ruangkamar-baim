import * as THREE from 'three';
import type { AcFanSpeed, AcMode, TimeOfDay } from '../types/room';

function createCanvas(width: number, height: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Gagal membuat konteks 2D kanvas.');
  }
  return [canvas, ctx];
}

export function createWoodPlankTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const [canvas, ctx] = createCanvas(512, 512);
  ctx.fillStyle = '#d9b384';
  ctx.fillRect(0, 0, 512, 512);

  const plankRows = 8;
  const plankHeight = 512 / plankRows;

  for (let row = 0; row < plankRows; row++) {
    const y = row * plankHeight;
    const cols = 3;
    const offset = (row % 2) * 85;
    for (let col = -1; col <= cols; col++) {
      const x = col * (512 / cols) + offset;
      const w = 512 / cols;
      const shade = ((row * 7 + col * 13) % 5) - 2;
      const r = 216 + shade * 6;
      const g = 176 + shade * 5;
      const b = 128 + shade * 4;
      ctx.fillStyle = `rgb(${r}, ${g}, ${b})`;
      ctx.fillRect(x, y, w, plankHeight);

      // Serat kayu halus
      ctx.strokeStyle = 'rgba(138, 96, 52, 0.14)';
      ctx.lineWidth = 1;
      for (let gLine = 0; gLine < 5; gLine++) {
        const gy = y + 8 + gLine * (plankHeight / 5.5);
        ctx.beginPath();
        ctx.moveTo(x + 2, gy);
        ctx.bezierCurveTo(x + w * 0.3, gy + 2, x + w * 0.7, gy - 2, x + w - 2, gy);
        ctx.stroke();
      }

      // Nat antar papan
      ctx.strokeStyle = 'rgba(112, 78, 42, 0.38)';
      ctx.lineWidth = 2;
      ctx.strokeRect(x, y, w, plankHeight);
    }
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(2.5, 2.5);
  texture.anisotropy = maxAnisotropy;
  return texture;
}

export function createRugTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const [canvas, ctx] = createCanvas(512, 512);
  ctx.fillStyle = '#dde8ef';
  ctx.fillRect(0, 0, 512, 512);

  const cx = 256;
  const cy = 256;

  // Lingkaran luar krem lembut
  ctx.beginPath();
  ctx.arc(cx, cy, 250, 0, Math.PI * 2);
  ctx.fillStyle = '#f2efe9';
  ctx.fill();

  // Lingkaran tengah biru pucat
  ctx.beginPath();
  ctx.arc(cx, cy, 178, 0, Math.PI * 2);
  ctx.fillStyle = '#d7e6ef';
  ctx.fill();

  // Lingkaran dalam krem tipis
  ctx.beginPath();
  ctx.arc(cx, cy, 98, 0, Math.PI * 2);
  ctx.fillStyle = '#e8f0f4';
  ctx.fill();

  // Tekstur tenunan halus
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.12)';
  ctx.lineWidth = 1;
  for (let i = 0; i < 512; i += 6) {
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(512, i);
    ctx.stroke();
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = maxAnisotropy;
  return texture;
}

export function createCurtainTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const [canvas, ctx] = createCanvas(256, 256);
  ctx.fillStyle = '#e7edf0';
  ctx.fillRect(0, 0, 256, 256);

  const stripeW = 32;
  for (let x = 0; x < 256; x += stripeW * 2) {
    ctx.fillStyle = '#c5d7df';
    ctx.fillRect(x, 0, stripeW, 256);
  }

  // Efek lipatan vertikal halus
  const grad = ctx.createLinearGradient(0, 0, 256, 0);
  for (let i = 0; i <= 8; i++) {
    grad.addColorStop(i / 8, i % 2 === 0 ? 'rgba(0,0,0,0.06)' : 'rgba(255,255,255,0.08)');
  }
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.ClampToEdgeWrapping;
  texture.anisotropy = maxAnisotropy;
  return texture;
}

export function createSkyBackdropTexture(
  timeOfDay: TimeOfDay,
  maxAnisotropy: number,
): THREE.CanvasTexture {
  const [canvas, ctx] = createCanvas(512, 384);

  if (timeOfDay === 'night') {
    const skyGrad = ctx.createLinearGradient(0, 0, 0, 384);
    skyGrad.addColorStop(0, '#0a1430');
    skyGrad.addColorStop(0.65, '#132347');
    skyGrad.addColorStop(1, '#1b2c52');
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, 512, 384);

    // Bintang-bintang
    for (let i = 0; i < 65; i++) {
      const sx = ((i * 97) % 490) + 11;
      const sy = ((i * 53) % 240) + 12;
      const r = i % 5 === 0 ? 2.1 : 1.1;
      ctx.fillStyle = i % 3 === 0 ? 'rgba(255, 248, 214, 0.9)' : 'rgba(226, 232, 240, 0.75)';
      ctx.beginPath();
      ctx.arc(sx, sy, r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Bulan purnama hangat
    ctx.fillStyle = 'rgba(254, 243, 199, 0.16)';
    ctx.beginPath();
    ctx.arc(365, 92, 46, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#fef3c7';
    ctx.beginPath();
    ctx.arc(365, 92, 28, 0, Math.PI * 2);
    ctx.fill();

    // Siluet kota malam
    const buildings = [
      { x: 0, w: 68, h: 120 },
      { x: 65, w: 54, h: 155 },
      { x: 118, w: 72, h: 98 },
      { x: 188, w: 58, h: 142 },
      { x: 244, w: 80, h: 110 },
      { x: 320, w: 62, h: 162 },
      { x: 380, w: 74, h: 125 },
      { x: 452, w: 60, h: 145 },
    ];
    ctx.fillStyle = '#091124';
    for (const b of buildings) {
      ctx.fillRect(b.x, 384 - b.h, b.w, b.h);
      ctx.fillStyle = '#fbbf24';
      for (let wy = 384 - b.h + 16; wy < 368; wy += 22) {
        for (let wx = b.x + 12; wx < b.x + b.w - 14; wx += 18) {
          if ((wx + wy) % 3 === 0) {
            ctx.fillRect(wx, wy, 7, 9);
          }
        }
      }
      ctx.fillStyle = '#091124';
    }
  } else {
    const skyGrad = ctx.createLinearGradient(0, 0, 0, 384);
    skyGrad.addColorStop(0, '#59a9eb');
    skyGrad.addColorStop(0.6, '#93cef7');
    skyGrad.addColorStop(1, '#d7effd');
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, 512, 384);

    // Matahari cerah
    ctx.fillStyle = 'rgba(254, 240, 138, 0.35)';
    ctx.beginPath();
    ctx.arc(365, 86, 52, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#fef08a';
    ctx.beginPath();
    ctx.arc(365, 86, 28, 0, Math.PI * 2);
    ctx.fill();

    // Awan lembut
    const drawCloud = (cx: number, cy: number, s: number) => {
      ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
      ctx.beginPath();
      ctx.arc(cx, cy, 22 * s, 0, Math.PI * 2);
      ctx.arc(cx + 22 * s, cy - 8 * s, 26 * s, 0, Math.PI * 2);
      ctx.arc(cx + 48 * s, cy, 20 * s, 0, Math.PI * 2);
      ctx.fill();
    };
    drawCloud(84, 102, 1.1);
    drawCloud(215, 134, 0.85);

    // Siluet kota siang yang lembut
    const buildings = [
      { x: 0, w: 72, h: 90 },
      { x: 70, w: 62, h: 118 },
      { x: 130, w: 75, h: 80 },
      { x: 204, w: 64, h: 108 },
      { x: 266, w: 84, h: 88 },
      { x: 348, w: 68, h: 122 },
      { x: 414, w: 98, h: 95 },
    ];
    ctx.fillStyle = '#7ea3c4';
    for (const b of buildings) {
      ctx.fillRect(b.x, 384 - b.h, b.w, b.h);
    }
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = maxAnisotropy;
  return texture;
}

export function createClockFaceTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const [canvas, ctx] = createCanvas(256, 256);
  ctx.fillStyle = '#f8fafc';
  ctx.beginPath();
  ctx.arc(128, 128, 124, 0, Math.PI * 2);
  ctx.fill();

  for (let i = 0; i < 12; i++) {
    const angle = (i / 12) * Math.PI * 2;
    const r1 = i % 3 === 0 ? 92 : 100;
    const r2 = 112;
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = i % 3 === 0 ? 5 : 3;
    ctx.beginPath();
    ctx.moveTo(128 + Math.cos(angle) * r1, 128 + Math.sin(angle) * r1);
    ctx.lineTo(128 + Math.cos(angle) * r2, 128 + Math.sin(angle) * r2);
    ctx.stroke();
  }

  // Jarum jam & menit
  ctx.strokeStyle = '#0f172a';
  ctx.lineCap = 'round';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(128, 128);
  ctx.lineTo(128, 66);
  ctx.stroke();

  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(128, 128);
  ctx.lineTo(176, 152);
  ctx.stroke();

  ctx.fillStyle = '#0f172a';
  ctx.beginPath();
  ctx.arc(128, 128, 7, 0, Math.PI * 2);
  ctx.fill();

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = maxAnisotropy;
  return texture;
}

export function createMonitorScreenTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const [canvas, ctx] = createCanvas(512, 320);
  ctx.fillStyle = '#111827';
  ctx.fillRect(0, 0, 512, 320);

  // Bilah atas editor
  ctx.fillStyle = '#1f2937';
  ctx.fillRect(0, 0, 512, 32);
  ctx.fillStyle = '#ef4444';
  ctx.beginPath();
  ctx.arc(18, 16, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f59e0b';
  ctx.beginPath();
  ctx.arc(36, 16, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#10b981';
  ctx.beginPath();
  ctx.arc(54, 16, 5, 0, Math.PI * 2);
  ctx.fill();

  // Sidebar
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0, 32, 92, 288);

  // Baris kode warna-warni
  const palette = ['#60a5fa', '#34d399', '#fbbf24', '#c084fc', '#e2e8f0'];
  for (let row = 0; row < 14; row++) {
    const y = 52 + row * 18;
    const indent = (row % 3) * 18 + 112;
    const len1 = 48 + ((row * 37) % 120);
    const len2 = 34 + ((row * 23) % 90);
    ctx.fillStyle = palette[row % palette.length];
    ctx.fillRect(indent, y, len1, 7);
    ctx.fillStyle = palette[(row + 2) % palette.length];
    ctx.fillRect(indent + len1 + 12, y, len2, 7);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = maxAnisotropy;
  return texture;
}

export function createPaintingTexture(
  variant: 'mountain' | 'sun',
  maxAnisotropy: number,
): THREE.CanvasTexture {
  const [canvas, ctx] = createCanvas(256, 256);
  if (variant === 'mountain') {
    ctx.fillStyle = '#e7edf2';
    ctx.fillRect(0, 0, 256, 256);
    ctx.fillStyle = '#f4c078';
    ctx.beginPath();
    ctx.arc(188, 72, 24, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#5c7c70';
    ctx.beginPath();
    ctx.moveTo(0, 256);
    ctx.lineTo(92, 108);
    ctx.lineTo(185, 256);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#3d5a50';
    ctx.beginPath();
    ctx.moveTo(95, 256);
    ctx.lineTo(186, 128);
    ctx.lineTo(256, 256);
    ctx.closePath();
    ctx.fill();
  } else {
    ctx.fillStyle = '#f5efe6';
    ctx.fillRect(0, 0, 256, 256);
    ctx.fillStyle = '#d97742';
    ctx.beginPath();
    ctx.arc(128, 118, 56, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#2d3748';
    ctx.fillRect(36, 192, 184, 10);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = maxAnisotropy;
  return texture;
}

export interface AcDisplayController {
  texture: THREE.CanvasTexture;
  update: (on: boolean, targetTemp: number, mode: AcMode, fan: AcFanSpeed) => void;
}

export function createAcDisplayController(maxAnisotropy: number): AcDisplayController {
  const [canvas, ctx] = createCanvas(256, 96);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = maxAnisotropy;

  let lastKey = '';

  const update = (on: boolean, targetTemp: number, mode: AcMode, fan: AcFanSpeed) => {
    const key = `${on}|${targetTemp}|${mode}|${fan}`;
    if (key === lastKey) return;
    lastKey = key;

    // Panel gelap saat mati, tidak menampilkan suhu (sesuai kriteria penerimaan)
    ctx.fillStyle = '#090d14';
    ctx.fillRect(0, 0, 256, 96);

    if (on) {
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.35)';
      ctx.lineWidth = 3;
      ctx.strokeRect(4, 4, 248, 88);

      ctx.fillStyle = mode === 'fan' ? '#a5f3fc' : '#38bdf8';
      ctx.font = '700 48px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(`${targetTemp}°C`, 128, 44);

      const modeText = mode === 'cool' ? 'DINGIN' : mode === 'fan' ? 'KIPAS' : 'OTOMATIS';
      const fanText =
        fan === 'low' ? 'RENDAH' : fan === 'medium' ? 'SEDANG' : fan === 'high' ? 'TINGGI' : 'AUTO';
      ctx.fillStyle = '#94a3b8';
      ctx.font = '600 14px "Plus Jakarta Sans", sans-serif';
      ctx.fillText(`${modeText} · ${fanText}`, 128, 78);
    }

    texture.needsUpdate = true;
  };

  update(true, 24, 'cool', 'auto');

  return { texture, update };
}

export function createAirParticleTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = createCanvas(64, 64);
  const grad = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
  grad.addColorStop(0, 'rgba(207, 250, 254, 0.95)');
  grad.addColorStop(0.5, 'rgba(125, 211, 252, 0.45)');
  grad.addColorStop(1, 'rgba(125, 211, 252, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 64, 64);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}
