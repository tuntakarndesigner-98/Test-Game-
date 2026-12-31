import * as THREE from 'three';

function seededRand(seed: number): () => number {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

export function createGlowSpriteTexture(): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  grad.addColorStop(0, 'rgba(255,255,255,1)');
  grad.addColorStop(0.22, 'rgba(255,255,255,0.75)');
  grad.addColorStop(0.55, 'rgba(255,255,255,0.2)');
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Neutral high-contrast asphalt road albedo map designed to be smoothly
 * tinted in real time by each world's roadColor without regenerating textures.
 */
export function createRoadTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const w = 512;
  const h = 512;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  const rand = seededRand(110);

  // Neutral bright asphalt base so material.color smoothly drives world road hue
  ctx.fillStyle = '#d4d6dc';
  ctx.fillRect(0, 0, w, h);

  // Crisp asphalt micro-gravel noise
  for (let i = 0; i < 6000; i++) {
    const x = rand() * w;
    const y = rand() * h;
    const shade = rand() > 0.5 ? 255 : 40;
    const alpha = rand() * 0.2;
    ctx.fillStyle = `rgba(${shade},${shade},${shade},${alpha})`;
    ctx.fillRect(x, y, 2, 2);
  }

  // Subtle tire wear lanes
  const gradL = ctx.createLinearGradient(0, 0, w, 0);
  gradL.addColorStop(0, 'rgba(255,255,255,0.16)');
  gradL.addColorStop(0.2, 'rgba(0,0,0,0.25)');
  gradL.addColorStop(0.32, 'rgba(255,255,255,0.08)');
  gradL.addColorStop(0.5, 'rgba(0,0,0,0.16)');
  gradL.addColorStop(0.68, 'rgba(255,255,255,0.08)');
  gradL.addColorStop(0.8, 'rgba(0,0,0,0.25)');
  gradL.addColorStop(1, 'rgba(255,255,255,0.16)');
  ctx.fillStyle = gradL;
  ctx.fillRect(0, 0, w, h);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 14);
  tex.anisotropy = maxAnisotropy;
  return tex;
}

/**
 * Separate alpha/emissive road lane stripe mask so stripes stay crisp bright white
 * while asphalt smoothly shifts tint across all 30 worlds!
 */
export function createRoadStripeTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const w = 512;
  const h = 512;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, w, h);

  // Solid crisp outer lane lines (matching reference image!)
  ctx.fillStyle = 'rgba(255,255,255,0.92)';
  ctx.fillRect(28, 0, 9, h);
  ctx.fillRect(w - 37, 0, 9, h);

  // Dashed center line
  const dashCount = 4;
  const seg = h / dashCount;
  ctx.fillStyle = 'rgba(255,255,255,0.96)';
  for (let i = 0; i < dashCount; i++) {
    ctx.fillRect(w / 2 - 5, i * seg + 18, 10, seg * 0.52);
  }

  // Subtle 3-lane guides
  ctx.fillStyle = 'rgba(255,255,255,0.2)';
  for (let i = 0; i < dashCount; i++) {
    ctx.fillRect(w * 0.34, i * seg + 28, 3, seg * 0.35);
    ctx.fillRect(w * 0.66, i * seg + 28, 3, seg * 0.35);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 14);
  tex.anisotropy = maxAnisotropy;
  return tex;
}

/**
 * Neutral high-detail Full Moon crater texture tinted smoothly via material.color
 */
export function createMoonTexture(): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const rand = seededRand(48);

  ctx.fillStyle = '#eef2f7';
  ctx.fillRect(0, 0, size, size);

  // Lunar maria (darker basalt plains)
  for (let i = 0; i < 30; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 35 + rand() * 88;
    const grad = ctx.createRadialGradient(x, y, r * 0.1, x, y, r);
    grad.addColorStop(0, 'rgba(30,38,52,0.38)');
    grad.addColorStop(1, 'rgba(30,38,52,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Craters with sunlit rims
  for (let i = 0; i < 120; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 3 + rand() * 24;
    ctx.fillStyle = 'rgba(20,26,38,0.22)';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.34)';
    ctx.lineWidth = Math.max(1, r * 0.1);
    ctx.beginPath();
    ctx.arc(x - r * 0.1, y - r * 0.1, r * 0.92, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Bright ejecta rays
  ctx.globalAlpha = 0.24;
  for (let i = 0; i < 4; i++) {
    const cx = size * (0.25 + rand() * 0.5);
    const cy = size * (0.25 + rand() * 0.5);
    for (let k = 0; k < 14; k++) {
      const ang = rand() * Math.PI * 2;
      const len = 30 + rand() * 110;
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + Math.cos(ang) * len, cy + Math.sin(ang) * len);
      ctx.stroke();
    }
  }
  ctx.globalAlpha = 1;

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Neutral detailed planet surface texture + separate cloud layer for smooth world tinting
 */
export function createPlanetTexture(): THREE.CanvasTexture {
  const w = 512;
  const h = 256;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  const rand = seededRand(202);

  // Neutral ocean/land brightness variation so tint smoothly transitions Earth -> Mars -> Titan!
  ctx.fillStyle = '#8aa0b8';
  ctx.fillRect(0, 0, w, h);

  // Continents
  for (let i = 0; i < 54; i++) {
    const x = rand() * w;
    const y = h * 0.12 + rand() * (h * 0.76);
    const rx = 18 + rand() * 58;
    const ry = 10 + rand() * 28;
    ctx.fillStyle = i % 2 === 0 ? '#5c7c66' : '#7a8a62';
    ctx.globalAlpha = 0.72 + rand() * 0.22;
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, rand() * Math.PI, 0, Math.PI * 2);
    ctx.fill();
  }

  // Swirling bright cloud bands
  for (let i = 0; i < 72; i++) {
    const x = rand() * w;
    const y = rand() * h;
    const rx = 22 + rand() * 82;
    const ry = 5 + rand() * 14;
    ctx.fillStyle = '#ffffff';
    ctx.globalAlpha = 0.2 + rand() * 0.3;
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, (rand() - 0.5) * 0.35, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  return tex;
}

/**
 * Neutral high-contrast stone hand texture tinted smoothly via material.color
 */
export function createStoneTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const rand = seededRand(887);

  ctx.fillStyle = '#a8aeb5';
  ctx.fillRect(0, 0, size, size);

  for (let i = 0; i < 3000; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const light = rand() > 0.5;
    ctx.fillStyle = light ? 'rgba(255,255,255,0.16)' : 'rgba(0,0,0,0.28)';
    ctx.fillRect(x, y, 2 + rand() * 3, 1 + rand() * 2);
  }
  ctx.strokeStyle = 'rgba(0,0,0,0.45)';
  for (let i = 0; i < 24; i++) {
    ctx.lineWidth = 0.8 + rand() * 1.4;
    ctx.beginPath();
    let x = rand() * size;
    let y = rand() * size;
    ctx.moveTo(x, y);
    for (let s = 0; s < 5; s++) {
      x += (rand() - 0.5) * 38;
      y += (rand() - 0.5) * 38;
      ctx.lineTo(x, y);
    }
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

export function createBrushedSilverTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const rand = seededRand(404);

  ctx.fillStyle = '#dce2ea';
  ctx.fillRect(0, 0, size, size);

  const cx = size / 2;
  const cy = size / 2;
  for (let r = 8; r < size * 0.72; r += 1.5) {
    const shade = 200 + Math.floor(rand() * 52);
    ctx.strokeStyle = `rgba(${shade},${shade + 2},${shade + 5},0.35)`;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}
