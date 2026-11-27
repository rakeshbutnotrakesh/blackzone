import * as THREE from 'three';
import { EnvironmentBiome } from '../types/game';

const textureCache = new Map<string, THREE.CanvasTexture>();

export function getTerrainTexture(biome: EnvironmentBiome, maxAniso = 4): THREE.CanvasTexture {
  const key = `terrain_${biome}`;
  const existing = textureCache.get(key);
  if (existing) return existing;

  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const palette: Record<EnvironmentBiome, { base: string; alt: string; accent: string; grid: boolean }> = {
    [EnvironmentBiome.URBAN_WARFARE]: { base: '#34383b', alt: '#272a2d', accent: '#4a4e52', grid: true },
    [EnvironmentBiome.DESERT_COMBAT]: { base: '#9d8a64', alt: '#857350', accent: '#b8a57d', grid: false },
    [EnvironmentBiome.DENSE_FOREST]: { base: '#2f3d28', alt: '#24301e', accent: '#3d4c31', grid: false },
    [EnvironmentBiome.ARCTIC_MILITARY]: { base: '#bfc8cf', alt: '#a7b4be', accent: '#d6dee3', grid: false },
    [EnvironmentBiome.INDUSTRIAL_RUINS]: { base: '#383b3c', alt: '#2b2e30', accent: '#55493f', grid: true },
    [EnvironmentBiome.UNDERGROUND_BUNKER]: { base: '#2c3135', alt: '#222629', accent: '#3d4348', grid: true },
    [EnvironmentBiome.COASTAL_OPERATIONS]: { base: '#494e4a', alt: '#373c39', accent: '#6d6958', grid: true },
    [EnvironmentBiome.MOUNTAIN_WARFARE]: { base: '#4e5250', alt: '#3d4140', accent: '#757b79', grid: false },
    [EnvironmentBiome.NUCLEAR_EXCLUSION]: { base: '#3a3b30', alt: '#2b2c23', accent: '#5c593e', grid: false },
    [EnvironmentBiome.ABANDONED_MEGACITY]: { base: '#2c3034', alt: '#212428', accent: '#454a4f', grid: true },
  };

  const p = palette[biome];
  ctx.fillStyle = p.base;
  ctx.fillRect(0, 0, size, size);

  // Organic grit & tactical terrain mottling
  for (let i = 0; i < 2200; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const r = 1 + Math.random() * 6;
    ctx.fillStyle = i % 3 === 0 ? p.accent : p.alt;
    ctx.globalAlpha = 0.14 + Math.random() * 0.22;
    ctx.fillRect(x, y, r, r);
  }
  ctx.globalAlpha = 1;

  if (p.grid) {
    ctx.strokeStyle = 'rgba(0,0,0,0.28)';
    ctx.lineWidth = 2;
    for (let g = 0; g <= size; g += 128) {
      ctx.beginPath();
      ctx.moveTo(g, 0);
      ctx.lineTo(g, size);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, g);
      ctx.lineTo(size, g);
      ctx.stroke();
    }
    // Cracks
    ctx.strokeStyle = 'rgba(18,20,22,0.45)';
    ctx.lineWidth = 1.5;
    for (let c = 0; c < 18; c++) {
      let cx = Math.random() * size;
      let cy = Math.random() * size;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      for (let s = 0; s < 5; s++) {
        cx += (Math.random() - 0.5) * 44;
        cy += (Math.random() - 0.5) * 44;
        ctx.lineTo(cx, cy);
      }
      ctx.stroke();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(24, 24);
  tex.anisotropy = maxAniso;
  textureCache.set(key, tex);
  return tex;
}

export function getConcreteTexture(maxAniso = 4): THREE.CanvasTexture {
  const key = 'concrete_wall';
  const existing = textureCache.get(key);
  if (existing) return existing;

  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#585e62';
  ctx.fillRect(0, 0, size, size);

  for (let i = 0; i < 900; i++) {
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.09)';
    ctx.fillRect(Math.random() * size, Math.random() * size, 2 + Math.random() * 5, 2 + Math.random() * 5);
  }

  // Rebar & panel seams
  ctx.strokeStyle = 'rgba(20,22,24,0.38)';
  ctx.lineWidth = 2;
  ctx.strokeRect(4, 4, size - 8, size - 8);
  ctx.beginPath();
  ctx.moveTo(0, size / 2);
  ctx.lineTo(size, size / 2);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = maxAniso;
  textureCache.set(key, tex);
  return tex;
}

export function getCrateTexture(accentHex: string, maxAniso = 4): THREE.CanvasTexture {
  const key = `crate_${accentHex}`;
  const existing = textureCache.get(key);
  if (existing) return existing;

  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#363d33';
  ctx.fillRect(0, 0, size, size);

  ctx.strokeStyle = '#1b1f1a';
  ctx.lineWidth = 10;
  ctx.strokeRect(6, 6, size - 12, size - 12);

  // Horizontal ribs
  ctx.fillStyle = '#292f27';
  ctx.fillRect(16, 48, size - 32, 16);
  ctx.fillRect(16, size - 64, size - 32, 16);

  // Rarity tactical stripe
  ctx.fillStyle = accentHex;
  ctx.fillRect(16, size / 2 - 12, size - 32, 24);

  // Military stencil text
  ctx.fillStyle = '#111411';
  ctx.font = 'bold 20px monospace';
  ctx.fillText('SUPPLY // NATO', 34, size / 2 + 7);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  textureCache.set(key, tex);
  return tex;
}

export function getContactShadowTexture(): THREE.CanvasTexture {
  const key = 'contact_shadow';
  const existing = textureCache.get(key);
  if (existing) return existing;

  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createRadialGradient(size / 2, size / 2, 4, size / 2, size / 2, size / 2);
  grad.addColorStop(0, 'rgba(0,0,0,0.62)');
  grad.addColorStop(0.55, 'rgba(0,0,0,0.28)');
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  textureCache.set(key, tex);
  return tex;
}

export function getHazardStripeTexture(maxAniso = 4): THREE.CanvasTexture {
  const key = 'hazard_stripe';
  const existing = textureCache.get(key);
  if (existing) return existing;

  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#242729';
  ctx.fillRect(0, 0, size, size);
  ctx.fillStyle = '#d4861e';
  for (let i = -size; i < size * 2; i += 32) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i + 16, 0);
    ctx.lineTo(i - 32 + 16, size);
    ctx.lineTo(i - 32, size);
    ctx.closePath();
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 1);
  tex.anisotropy = maxAniso;
  textureCache.set(key, tex);
  return tex;
}
