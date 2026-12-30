// Cielo equirectangular HDR: sirve de fondo y de luz ambiente
import * as THREE from 'three';

export const SKIES = {
  dia: { label: 'Día despejado', zen: [0.11, 0.29, 0.74], hor: [0.56, 0.73, 0.93], gnd: [0.27, 0.3, 0.33], sun: [1, 0.94, 0.84], sunPower: 3.2, amb: 1, clouds: 0.4, el: 46, az: 35 },
  dorada: { label: 'Hora dorada', zen: [0.16, 0.27, 0.58], hor: [0.98, 0.68, 0.38], gnd: [0.2, 0.15, 0.11], sun: [1, 0.68, 0.34], sunPower: 3.6, amb: 0.9, clouds: 0.4, el: 18, az: 55 },
  atardecer: { label: 'Atardecer', zen: [0.08, 0.11, 0.34], hor: [1.0, 0.42, 0.16], gnd: [0.11, 0.07, 0.07], sun: [1, 0.48, 0.18], sunPower: 3.2, amb: 0.85, clouds: 0.5, el: 8, az: 68 },
  rosa: { label: 'Cielo rosa', zen: [0.2, 0.2, 0.52], hor: [0.95, 0.5, 0.62], gnd: [0.16, 0.11, 0.14], sun: [1, 0.66, 0.66], sunPower: 2.4, amb: 1, clouds: 0.55, el: 14, az: -60 },
  amanecer: { label: 'Amanecer', zen: [0.2, 0.34, 0.66], hor: [0.95, 0.72, 0.58], gnd: [0.14, 0.11, 0.1], sun: [1, 0.78, 0.56], sunPower: 2.8, amb: 0.95, clouds: 0.3, el: 16, az: -70 },
  noche: { label: 'Noche estrellada', zen: [0.008, 0.016, 0.055], hor: [0.045, 0.072, 0.16], gnd: [0.016, 0.02, 0.035], sun: [0.55, 0.66, 1], sunPower: 0.7, amb: 1, clouds: 0.15, el: 38, az: -40, stars: true, moon: true },
  nublado: { label: 'Nublado', zen: [0.42, 0.47, 0.55], hor: [0.66, 0.69, 0.73], gnd: [0.2, 0.19, 0.18], sun: [1, 0.98, 0.95], sunPower: 0.7, amb: 1.2, clouds: 0.9, el: 60, az: 20 },
  tormenta: { label: 'Tormenta', zen: [0.07, 0.09, 0.13], hor: [0.24, 0.27, 0.32], gnd: [0.07, 0.07, 0.07], sun: [0.75, 0.82, 1], sunPower: 0.8, amb: 1, clouds: 1, el: 34, az: 30 },
  estudio: { label: 'Estudio', zen: [0.55, 0.55, 0.57], hor: [0.22, 0.22, 0.24], gnd: [0.1, 0.1, 0.11], sun: [1, 0.97, 0.93], sunPower: 2.4, amb: 1.2, clouds: 0, el: 50, az: 40 },
};

export function sunDirection(az, el) {
  const a = az * Math.PI / 180, e = el * Math.PI / 180;
  return new THREE.Vector3(Math.cos(e) * Math.sin(a), Math.sin(e), Math.cos(e) * Math.cos(a));
}

const hash = (x, y) => { let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
function noise(x, y) {
  const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi;
  const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
  return (hash(xi, yi) * (1 - u) + hash(xi + 1, yi) * u) * (1 - v) + (hash(xi, yi + 1) * (1 - u) + hash(xi + 1, yi + 1) * u) * v;
}
const fbm = (x, y) => noise(x, y) * 0.5 + noise(x * 2.1, y * 2.1) * 0.25 + noise(x * 4.3, y * 4.3) * 0.13 + noise(x * 8.9, y * 8.9) * 0.08 + noise(x * 18.3, y * 18.3) * 0.04;

// La versión grande se calcula por tramos para no congelar la página
export function makeSky(cfg, W = 1024) { const g = skyRows(cfg, W); let r; do r = g.next(); while (!r.done); return r.value; }
export async function makeSkyAsync(cfg, W, stale) {
  const g = skyRows(cfg, W);
  let last = performance.now();
  for (;;) {
    const r = g.next();
    if (r.done) return r.value;
    if (performance.now() - last > 10) { await new Promise(ok => setTimeout(ok, 6)); if (stale()) return null; last = performance.now(); }
  }
}
function* skyRows(cfg, W) {
  const H = W / 2, data = new Uint16Array(W * H * 4);
  const half = v => THREE.DataUtils.toHalfFloat(Math.min(v, 60000));
  const s = sunDirection(cfg.az, cfg.el);
  const sinT = new Float32Array(W), cosT = new Float32Array(W);
  for (let i = 0; i < W; i++) { const th = ((i + 0.5) / W - 0.5) * 2 * Math.PI; sinT[i] = Math.sin(th); cosT[i] = Math.cos(th); }
  const c = [0, 0, 0], one = half(1);
  for (let j = 0; j < H; j++) {
    if (j % 8 === 7) yield;
    const phi = ((j + 0.5) / H - 0.5) * Math.PI, y = Math.sin(phi), cy = Math.cos(phi);
    const t = y >= 0 ? Math.pow(1 - y, 3.5) : Math.min(1, -y * 1.1);
    for (let i = 0; i < W; i++) {
      const x = cy * cosT[i], z = cy * sinT[i];
      const d = x * s.x + y * s.y + z * s.z;
      if (y >= 0) {
        for (let k = 0; k < 3; k++) c[k] = cfg.zen[k] + (cfg.hor[k] - cfg.zen[k]) * t;
        if (d > 0) {
          const halo = (Math.pow(d, 60) * 0.5 + Math.pow(d, 6) * 0.12) * Math.min(1, cfg.sunPower / 2);
          for (let k = 0; k < 3; k++) c[k] += cfg.sun[k] * halo;
        }
        if (cfg.stars && y > 0.04) {
          const h = hash((i * 2048 / W) | 0, (j * 2048 / W) | 0);
          if (h > 0.9982) { const b = (h - 0.9982) * 900; c[0] += b; c[1] += b; c[2] += b; }
        }
        // disco del sol o la luna (solo visual)
        if (cfg.sunPower > 0.05 && d > 0.9994) {
          const b = Math.min(1, (d - 0.9994) / 0.00012) * (cfg.moon ? 1.6 : 14);
          for (let k = 0; k < 3; k++) c[k] += (cfg.moon ? 0.9 : cfg.sun[k]) * b;
        }
        if (cfg.clouds > 0 && y > 0.015) {
          const u = x / (y + 0.16) * 1.3 + 7, v = z / (y + 0.16) * 1.3 + 3;
          const n = fbm(u, v);
          let a = (n - (1 - cfg.clouds) * 0.62 - 0.2) * 3.4;
          if (a > 0) {
            a = Math.min(1, a) * Math.min(1, y * 7);
            // el borde hacia el sol queda iluminado y el interior en sombra
            const lit = Math.max(0, Math.min(1, 0.55 + (n - fbm(u + s.x * 0.12, v + s.z * 0.12)) * 5));
            for (let k = 0; k < 3; k++) {
              const cloud = cfg.hor[k] * 0.4 + cfg.zen[k] * 0.12 + cfg.sun[k] * Math.min(1.2, cfg.sunPower) * (0.18 + 0.62 * lit);
              c[k] += (cloud - c[k]) * a * 0.92;
            }
          }
        }
      } else {
        for (let k = 0; k < 3; k++) c[k] = cfg.hor[k] + (cfg.gnd[k] - cfg.hor[k]) * t;
      }
      const o = (j * W + i) * 4;
      data[o] = half(c[0] * cfg.skyPower); data[o + 1] = half(c[1] * cfg.skyPower); data[o + 2] = half(c[2] * cfg.skyPower); data[o + 3] = one;
    }
  }
  const tex = new THREE.DataTexture(data, W, H, THREE.RGBAFormat, THREE.HalfFloatType, THREE.EquirectangularReflectionMapping, THREE.RepeatWrapping, THREE.ClampToEdgeWrapping, THREE.LinearFilter, THREE.LinearFilter);
  tex.needsUpdate = true;
  return tex;
}
