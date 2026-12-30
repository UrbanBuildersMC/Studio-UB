// Nubes de bloques como en Minecraft. Las realistas son las pintadas en el cielo (sky.js): no pesan nada
import * as THREE from 'three';

const hash = (x, y, z) => { let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(z, 1440670441) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
// ruido que se repite cada «p» celdas, para que no haya cortes
function noise(x, y, z, p) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
  const s = t => t * t * (3 - 2 * t), u = s(x - xi), v = s(y - yi), w = s(z - zi), m = n => ((n % p) + p) % p;
  const at = (a, b, c) => hash(m(xi + a), m(yi + b), m(zi + c));
  const l = (a, b, t) => a + (b - a) * t;
  return l(l(l(at(0, 0, 0), at(1, 0, 0), u), l(at(0, 1, 0), at(1, 1, 0), u), v), l(l(at(0, 0, 1), at(1, 0, 1), u), l(at(0, 1, 1), at(1, 1, 1), u), v), w);
}
// Tipos disponibles: tamaño de celda, alto, pisos y forma
export const CLOUDS = {
  'mc': { label: 'Minecraft · Clásicas', cell: 12, h: 4, levels: 1, freq: 7, cut: 0.72 },
  'mc-peq': { label: 'Minecraft · Pequeñas sueltas', cell: 6, h: 3, levels: 1, freq: 3.2, cut: 0.77 },
  'mc-3d': { label: 'Minecraft · Esponjosas 3D', cell: 7, h: 6, levels: 6, freq: 4, cut: 0.82 },
  'mc-capas': { label: 'Minecraft · Dos capas', cell: 10, h: 4, levels: 1, freq: 6, cut: 0.74, layers: [0, 34] },
};

// Cuánto se apartan las nubes del rayo que va hacia la obra (solo en «Alrededor» y con la cámara por encima)
const CLEAR = `
uniform vec3 uCenter; uniform float uRadius, uBase, uClear;
float clearing(vec3 ro, vec3 rd) {
  if (uClear < 0.5 || ro.y < uBase) return 1.0;
  vec3 oc = uCenter - ro;
  float along = max(dot(oc, rd), 0.0);
  return smoothstep(uRadius, uRadius * 1.6, length(oc - rd * along));
}`;

let mcMaterial = null;
function blockMaterial() {
  return mcMaterial ||= new THREE.ShaderMaterial({
    transparent: true, depthWrite: true,
    uniforms: { uColor: { value: new THREE.Color(1, 1, 1) }, uCenter: { value: new THREE.Vector3() }, uRadius: { value: 1 }, uBase: { value: 0 }, uFar: { value: 1 }, uClear: { value: 1 }, uOpacity: { value: 0.84 } },
    vertexShader: 'attribute vec3 shade; varying vec3 vShade; varying vec3 vWorld; void main(){ vShade = shade; vec4 w = modelMatrix * vec4(position, 1.0); vWorld = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `uniform vec3 uColor; uniform float uFar, uOpacity; varying vec3 vShade; varying vec3 vWorld; ${CLEAR}
      void main() {
        vec3 rd = normalize(vWorld - cameraPosition);
        float a = uOpacity * clearing(cameraPosition, rd) * (1.0 - smoothstep(0.7, 1.0, length(vWorld.xz - uCenter.xz) / uFar));
        if (a < 0.01) discard;
        gl_FragColor = vec4(uColor * vShade, a);
      }`,
  });
}

function blockGeometry(style, area, o) {
  const CELL = style.cell * o.size, H = style.h * o.thick, L = style.levels, n = Math.min(style.levels > 1 ? 170 : 260, Math.ceil(area / CELL));
  const seed = o.seed * 17.3, f = style.freq;
  const solid = new Uint8Array(n * n * L);
  for (let y = 0, i = 0; y < L; y++) {
    // las esponjosas son anchas abajo y redondeadas arriba
    const shrink = L > 1 ? Math.pow(y / L, 1.6) * 0.3 + (y === 0 ? 0.04 : 0) : 0;
    for (let z = 0; z < n; z++) for (let x = 0; x < n; x++, i++) {
      const v = noise(x / f + seed, 0.5 + y * 0.35, z / f + seed, 512) * 0.7 + noise(x / (f * 0.36) + seed, 7.5 + y * 0.6, z / (f * 0.36), 512) * 0.3;
      solid[i] = v > style.cut - (o.amount - 0.45) * 0.42 - 0.19 + shrink ? 1 : 0;
    }
  }
  const on = (x, y, z) => x >= 0 && y >= 0 && z >= 0 && x < n && y < L && z < n && solid[(y * n + z) * n + x];
  const pos = [], shade = [], idx = [];
  const face = (p, k) => { const b = pos.length / 3; for (const v of p) { pos.push(...v); shade.push(k, k, k); } idx.push(b, b + 1, b + 2, b, b + 2, b + 3); };
  const off = -n * CELL / 2;
  for (const lift of style.layers || [0]) for (let y = 0; y < L; y++) for (let z = 0; z < n; z++) for (let x = 0; x < n; x++) {
    // la segunda capa usa las formas desplazadas para que no se repita
    const sx = lift ? (x + 23) % n : x;
    if (!on(sx, y, z)) continue;
    const a = off + x * CELL, b = a + CELL, c = off + z * CELL, d = c + CELL, lo = lift + y * H, hi = lo + H;
    if (!on(sx, y + 1, z)) face([[a, hi, c], [a, hi, d], [b, hi, d], [b, hi, c]], 1);
    if (!on(sx, y - 1, z)) face([[a, lo, c], [b, lo, c], [b, lo, d], [a, lo, d]], 0.68);
    if (!on(sx - 1, y, z)) face([[a, lo, c], [a, lo, d], [a, hi, d], [a, hi, c]], 0.84);
    if (!on(sx + 1, y, z)) face([[b, lo, d], [b, lo, c], [b, hi, c], [b, hi, d]], 0.84);
    if (!on(sx, y, z - 1)) face([[b, lo, c], [a, lo, c], [a, hi, c], [b, hi, c]], 0.77);
    if (!on(sx, y, z + 1)) face([[a, lo, d], [b, lo, d], [b, hi, d], [a, hi, d]], 0.77);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geometry.setAttribute('shade', new THREE.Float32BufferAttribute(shade, 3));
  geometry.setIndex(idx);
  return geometry;
}

// o = { amount, height, size, thick, opacity, x, z, seed, over }
export function makeClouds(type, vol, o) {
  const style = CLOUDS[type];
  if (!style) return null;
  const area = Math.min(9000, Math.max(vol.sx, vol.sz) * 3 + 900), base = vol.sy + o.height, cx = vol.sx / 2, cz = vol.sz / 2;
  const mesh = new THREE.Mesh(blockGeometry(style, area, o), blockMaterial());
  mesh.position.set(cx + o.x, base, cz + o.z);
  mesh.material.uniforms.uOpacity.value = o.opacity;
  mesh.material.uniforms.uFar.value = area / 2;
  mesh.frustumCulled = false;
  mesh.renderOrder = 5;
  const u = mesh.material.uniforms;
  u.uCenter.value.set(cx, vol.sy / 2, cz);
  u.uRadius.value = Math.hypot(vol.sx, vol.sz) * 0.5 + 6;
  u.uBase.value = base;
  u.uClear.value = o.over ? 0 : 1;
    return mesh;
}

