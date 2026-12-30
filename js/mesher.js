// Construye la geometría 3D por zonas: descarta caras ocultas, calcula sombreado de rincones y arma el atlas
import * as THREE from 'three';
import { blockInfo, NORMALS } from './models.js';
import { Volume } from './formats.js';

const TINTS = { grass: [0.51, 0.73, 0.35], foliage: [0.38, 0.62, 0.2], water: [0.25, 0.46, 0.89], none: [1, 1, 1] };
function tintFor(q, info) {
  if (q.tint < 0) return TINTS.none;
  const n = info.name;
  if (q.tint === 2) return TINTS.water;
  if (q.tint === 3) return q.tex.endsWith('grass_block_top') ? TINTS.grass : TINTS.none;
  if (q.tint === 4) return TINTS.none;
  if (n === 'spruce_leaves') return [0.38, 0.6, 0.38];
  if (n === 'birch_leaves') return [0.5, 0.65, 0.33];
  if (/leaves|vine/.test(n)) return TINTS.foliage;
  if (n === 'redstone_wire') return [0.75, 0.05, 0];
  if (n === 'lily_pad') return [0.13, 0.5, 0.19];
  return TINTS.grass;
}
const byte = v => Math.round(Math.pow(v, 2.2) * 255);

// Buffer que crece sin pasar por arreglos normales de JavaScript
class Buf {
  constructor(Type) { this.a = new Type(512); this.n = 0; }
  room(k) { if (this.n + k > this.a.length) { const b = new this.a.constructor(Math.max(this.a.length * 2, this.n + k)); b.set(this.a); this.a = b; } }
  done() { return this.a.slice(0, this.n); }
}
const newGroup = () => ({ pos: new Buf(Float32Array), nor: new Buf(Int8Array), uv: new Buf(Float32Array), col: new Buf(Uint8Array), ao: new Buf(Uint8Array), idx: new Buf(Uint32Array), v: 0 });

// Formato compacto para obras enormes: menos de la mitad de memoria y la misma geometría, bloque por bloque.
// Las posiciones se guardan en dieciseisavos de bloque desde la esquina de su zona
const PIECE = 16000;
const quadIndex = new THREE.BufferAttribute(Uint16Array.from({ length: PIECE * 6 }, (_, i) => Math.floor(i / 6) * 4 + [0, 1, 2, 0, 2, 3][i % 6]), 1);
function release() { this.array = null; }
function toCompact(g, water, origin) {
  const out = [], pos = g.pos.a, nor = g.nor.a, uv = g.uv.a, ao = g.ao.a, idx = g.idx.a, quads = g.v / 4;
  for (let from = 0; from < quads; from += PIECE) {
    const n = Math.min(PIECE, quads - from);
    const P = new Int16Array(n * 16), N = new Int8Array(n * 16), U = water ? new Float32Array(n * 8) : new Uint16Array(n * 8), A = new Uint8Array(n * 16);
    for (let q = 0; q < n; q++) {
      const base = (from + q) * 4, turn = idx[(from + q) * 6] - base; // la diagonal se elige girando los vértices
      for (let c = 0; c < 4; c++) {
        const i = base + (c + turn) % 4, o = q * 4 + c;
        for (let k = 0; k < 3; k++) { P[o * 4 + k] = Math.round((pos[i * 3 + k] - origin[k]) * 16); N[o * 4 + k] = nor[i * 3 + k]; A[o * 4 + k] = ao[i * 3 + k]; }
        A[o * 4 + 3] = 255;
        for (let k = 0; k < 2; k++) U[o * 2 + k] = water ? uv[i * 2 + k] : Math.round(uv[i * 2 + k] * 65535);
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(P, 4));
    geo.setAttribute('normal', new THREE.BufferAttribute(N, 4, true));
    geo.setAttribute('uv', new THREE.BufferAttribute(U, 2, !water));
    geo.userData.ao = new THREE.BufferAttribute(A, 4, true);
    geo.setAttribute('color', geo.userData.ao);
    geo.setIndex(quadIndex);
    geo.setDrawRange(0, n * 6);
    geo.computeBoundingSphere();
    geo.computeBoundingBox();
    // una vez en la tarjeta gráfica, la copia en la memoria del equipo sobra
    for (const at of Object.values(geo.attributes)) at.onUpload(release);
    geo.userData.compact = true;
    out.push(geo);
  }
  return out;
}
function toGeometry(g) {
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(g.pos.done(), 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(g.nor.done(), 3, true));
  geo.setAttribute('uv', new THREE.BufferAttribute(g.uv.done(), 2));
  geo.userData.ao = new THREE.BufferAttribute(g.ao.done(), 3, true);
  geo.userData.tint = new THREE.BufferAttribute(g.col.done(), 3, true);
  geo.setAttribute('color', geo.userData.ao);
  geo.setIndex(new THREE.BufferAttribute(g.idx.done(), 1));
  geo.computeBoundingSphere();
  geo.computeBoundingBox();
  return geo;
}

export const lowMemory = () => !!(navigator.deviceMemory && navigator.deviceMemory < 8) || /Mobi|Android|iPad|iPhone/.test(navigator.userAgent);
export const maxQuads = () => lowMemory() ? 1.6e6 : 4.2e6;
// Tope real en formato compacto (caras visibles). Más allá el navegador se cierra
export const hugeQuads = () => lowMemory() ? 9e6 : 34e6;

// Mapa compacto de la obra: 0 = hueco sin acceso, 1 = bloque macizo, 2 = aire al que se llega desde fuera.
// Sirve para saltarse de golpe todo lo que no se ve (interiores, cuevas y huecos cerrados)
async function makeGrid(vv, infos, breathe) {
  const { sx, sy, sz } = vv, gy = sy + 16, layer = sx * sz, g = new Uint8Array(layer * gy), top = new Int16Array(layer).fill(-1);
  const full = Uint8Array.from(infos, i => blocksView(i) ? 1 : 0), list = [];
  vv.eachSection((...args) => list.push(args));
  let count = 0;
  for (const [s, bx, by, bz, x0, x1, y0, y1, z0, z1] of list) {
    for (let y = y0; y < y1; y++) for (let z = z0; z < z1; z++) {
      const Y = by + y, row = (bz + z) * sx + bx, from = (y << 8) | (z << 4);
      for (let x = x0; x < x1; x++) {
        if (!full[s[from | x]]) continue;
        g[Y * layer + row + x] = 1;
        if (Y > top[row + x]) top[row + x] = Y;
      }
    }
    if ((++count & 255) === 0) await breathe(count / list.length * 0.6);
  }
  // por encima de lo más alto de cada columna todo es aire: se rellena capa a capa, que es mucho más rápido
  let lo = 32767, hi = -1;
  for (let c = 0; c < layer; c++) { if (top[c] < lo) lo = top[c]; if (top[c] > hi) hi = top[c]; }
  for (let y = Math.max(0, lo + 1); y <= hi; y++) {
    for (let c = 0, i = y * layer; c < layer; c++, i++) if (y > top[c]) g[i] = 2;
  }
  g.fill(2, (hi + 1) * layer);
  await breathe(0.7);
  let stack = new Int32Array(1 << 16), n = 0, steps = 0;
  const push = i => { if (n === stack.length) { const b = new Int32Array(n * 2); b.set(stack); stack = b; } stack[n++] = i; };
  for (let z = 0; z < sz; z++) {
    for (let x = 0; x < sx; x++) {
      const c = z * sx + x, h = top[c];
      if (x === 0 || z === 0 || x === sx - 1 || z === sz - 1) {
        for (let y = 0, i = c; y < sy; y++, i += layer) if (g[i] !== 1) { g[i] = 2; push(i); }
      } else {
        // solo hace falta partir desde donde algún vecino es más bajo que esta columna: ahí puede haber huecos
        const high = Math.min(sy - 1, Math.max(top[c - 1], top[c + 1], top[c - sx], top[c + sx]));
        for (let y = h + 1; y <= high; y++) push(y * layer + c);
      }
    }
    if ((z & 63) === 0) await breathe(0.7);
  }
  const visit = i => { if (!g[i]) { g[i] = 2; push(i); } };
  while (n) {
    const i = stack[--n], x = i % sx, q = (i - x) / sx, z = q % sz, y = (q - z) / sz;
    if (x > 0) visit(i - 1); if (x < sx - 1) visit(i + 1);
    if (z > 0) visit(i - sx); if (z < sz - 1) visit(i + sx);
    if (y > 0) visit(i - layer); if (y < gy - 1) visit(i + layer);
    if ((++steps & 0x3ffff) === 0) await breathe(0);
  }
  return { g, sx, sy: gy, sz, layer };
}
// ¿Tapa la vista? Por cristales y hojas se ve lo de dentro, así que no cuentan
function blocksView(i) { return !!i && i.full && !i.translucent && !i.leaves; }
// ¿Este bloque puede verse desde fuera?
function exposed(G, vv, x, y, z) {
  if (x === 0 || z === 0 || x === vv.sx - 1 || z === vv.sz - 1 || y >= vv.sy - 1) return true;
  const g = G.g, i = y * G.layer + z * G.sx + x;
  return g[i] === 2 || g[i + 1] === 2 || g[i - 1] === 2 || g[i + G.sx] === 2 || g[i - G.sx] === 2 || g[i + G.layer] === 2 || y > 0 && g[i - G.layer] === 2;
}

export async function buildMeshes(vol, assets, onProgress = () => {}) {
  // Qué estados aparecen de verdad
  const used = new Uint8Array(vol.palette.length);
  let blocks = 0, last = performance.now(), phase = 'Analizando los bloques…';
  const breathe = async p => { if (performance.now() - last > 60) { onProgress(p, phase); await new Promise(r => setTimeout(r)); last = performance.now(); } };
  const sections = [];
  vol.eachSection((...args) => sections.push(args));
  let seen = 0;
  for (const [data, , , , x0, x1, y0, y1, z0, z1] of sections) {
    for (let y = y0; y < y1; y++) for (let z = z0; z < z1; z++) for (let x = x0, from = (y << 8) | (z << 4); x < x1; x++) { const v = data[from | x]; if (v) { used[v] = 1; blocks++; } }
    if ((++seen & 255) === 0) await breathe(seen / sections.length);
  }
  vol.blocks = blocks;

  const infos = vol.palette.map((s, i) => used[i] ? blockInfo(s, assets) : null);
  const texKeys = new Set();
  for (const info of infos) if (info) { for (const q of info.quads) texKeys.add(q.tex); info.cube = info.full && !info.translucent && info.quads.length === 6 && info.quads.every(q => q.cull >= 0); }
  texKeys.add('block/grass_block_top');
  await assets.prepare(texKeys);

  // Atlas de texturas
  const keys = [...texKeys].sort();
  let tile = 16;
  for (const k of keys) if (assets.has(k)) tile = Math.max(tile, Math.min(128, assets.image(k).width));
  const pad = Math.max(2, tile >> 3), cell = tile + pad * 2;
  const cols = Math.ceil(Math.sqrt(keys.length || 1)), rows = Math.ceil((keys.length || 1) / cols);
  const aw = cols * cell, ah = rows * cell;
  if (aw > 8192) throw new Error('El paquete de texturas es demasiado grande. Usa uno de menor resolución.');
  const atlas = document.createElement('canvas'); atlas.width = aw; atlas.height = ah;
  const glow = document.createElement('canvas'); glow.width = aw; glow.height = ah;
  const g = atlas.getContext('2d', { willReadFrequently: true }), gg = glow.getContext('2d');
  g.imageSmoothingEnabled = false; gg.imageSmoothingEnabled = false;
  gg.fillStyle = '#000'; gg.fillRect(0, 0, aw, ah);
  const slot = new Map();
  keys.forEach((k, i) => {
    const x = (i % cols) * cell + pad, y = Math.floor(i / cols) * cell + pad, img = assets.image(k);
    const w = img.width, h = img.height;
    for (const [sx, sw, dx, dw] of [[0, 1, -pad, pad], [0, w, 0, tile], [w - 1, 1, tile, pad]])
      for (const [sy, sh, dy, dh] of [[0, 1, -pad, pad], [0, h, 0, tile], [h - 1, 1, tile, pad]])
        g.drawImage(img, sx, sy, sw, sh, x + dx, y + dy, dw, dh);
    slot.set(k, [x, y]);
  });

  // Emisión: textura × color de luz
  const emissiveKeys = new Map();
  for (const info of infos) {
    if (!info?.emission) continue;
    for (const q of info.quads) {
      const torch = /torch/.test(info.name);
      if (torch && assets.loaded && /torch/.test(q.tex)) emissiveKeys.set(q.tex, { color: info.emission, threshold: 0.55 });
      else if (torch) { if (q.glow) emissiveKeys.set(q.tex, { color: info.emission, threshold: 0 }); }
      else if (/campfire/.test(info.name) && /log/.test(q.tex) && !/lit/.test(q.tex)) continue;
      else if (/lantern$/.test(info.name) && /chain|blackstone/.test(q.tex)) continue;
      else emissiveKeys.set(q.tex, { color: info.emission, threshold: /furnace|smoker|candle/.test(info.name) ? 0.6 : 0.2 });
    }
  }
  for (const [k, e] of emissiveKeys) {
    const at = slot.get(k);
    if (!at) continue;
    const [x, y] = at;
    const src = g.getImageData(x - pad, y - pad, cell, cell), d = src.data;
    for (let i = 0; i < d.length; i += 4) {
      const lum = (d[i] * 0.3 + d[i + 1] * 0.6 + d[i + 2] * 0.1) / 255;
      const f = d[i + 3] < 20 || lum < e.threshold ? 0 : 1;
      for (let c = 0; c < 3; c++) d[i + c] = f * Math.min(255, (d[i + c] * 0.5 + 128 * lum) * e.color[c] * 1.3);
      d[i + 3] = 255;
    }
    gg.putImageData(src, x - pad, y - pad);
  }

  const wet = i => i.water || i.props.waterlogged === 'true';
  const limit = maxQuads();

  // ¿Se dibuja esta cara? (vv = volumen, reach = aire exterior cuando la obra es enorme)
  const shows = (vv, info, q, x, y, z, G, huge) => {
    if (q.cull < 0) return true;
    const o = NORMALS[q.cull], X = x + o[0], Y = y + o[1], Z = z + o[2];
    if (huge) {
      if (Y < 0) return false;
      if (G && X >= 0 && Z >= 0 && X < vv.sx && Y < vv.sy && Z < vv.sz && G.g[Y * G.layer + Z * G.sx + X] !== 2) return false;
    }
    const n = vv.get(X, Y, Z);
    if (!n) return true;
    const ni = infos[n];
    if (ni.full && !(ni.translucent && !info.translucent)) return false;
    if (info.water && wet(ni)) return false;
    if (q.tex === 'block/water_still' && wet(ni)) return false;
    if (info.translucent && !info.water && ni.name === info.name) return false;
    return !(info.name === 'lava' && ni.name === 'lava');
  };
  const countFaces = async (vv, G, huge, max = limit) => {
    let n = 0;
    for (let k = 0; k < vv.sections.length && n <= limit; k++) {
      if (!vv.sections[k]) continue;
      vv.forEach((x, y, z, v) => {
        if (G && !exposed(G, vv, x, y, z)) return;
        const info = infos[v];
        // atajo para los bloques macizos (casi todos): basta con mirar los seis vecinos en el mapa
        if (G && info.cube) {
          const g = G.g, i = y * G.layer + z * G.sx + x;
          n += (x === 0 || g[i - 1] === 2) + (x === vv.sx - 1 || g[i + 1] === 2) + (z === 0 || g[i - G.sx] === 2) + (z === vv.sz - 1 || g[i + G.sx] === 2) + (y > 0 && g[i - G.layer] === 2) + (y === vv.sy - 1 || g[i + G.layer] === 2);
          return;
        }
        for (const q of info.quads) if (shows(vv, info, q, x, y, z, G, huge)) n++;
      }, k);
      await breathe(0);
    }
    return n;
  };

  // Las obras enormes usan el formato compacto. Nunca se simplifica: se carga bloque por bloque
  let huge = false, G = null;
  const source = vol, scale = 1;
  if (blocks * 6 > limit) {
    phase = 'Ocultando lo que no se ve…'; onProgress(0, phase); await new Promise(r => setTimeout(r));
    try { G = await makeGrid(vol, infos, breathe); }
    catch (e) { throw e instanceof RangeError ? new Error('No hay memoria suficiente para esta construcción. Cierra otras pestañas o ábrela en un equipo con más memoria.') : e; }
    const cap = hugeQuads(), faces = await countFaces(vol, G, true, cap);
    if (faces > cap) throw new Error(`Esta obra tiene más caras visibles de las que caben en la memoria de este equipo (más de ${Math.round(cap / 1e6)} millones). Ábrela en un equipo con más memoria o divídela en partes.`);
    huge = faces > limit;
    if (!huge) G = null; // cabe en el formato normal, con cuevas incluidas
  }
  phase = 'Creando la geometría…';

  // La obra se divide en cubos: la tarjeta gráfica solo dibuja lo que se ve y al editar solo se rehacen los tocados
  const SIZE = huge ? 64 : 48;
  const zoneKey = (x, y, z) => (((z / SIZE) | 0) * 1024 + ((x / SIZE) | 0)) * 128 + ((y / SIZE) | 0);
  const depthOf = (x, y, z) => { let d = 0; while (d < 8 && y - d >= 0) { const b = vv.get(x, y - d, z); if (!b || !wet(infos[b])) break; d++; } return d * scale; };
  // profundidad media en una esquina (para que el agua cambie de tono suavemente)
  const cornerDepth = (cx, y, cz) => { let sum = 0, n = 0; for (let a = -1; a <= 0; a++) for (let b = -1; b <= 0; b++) { const d = depthOf(cx + a, y, cz + b); if (d) { sum += d; n++; } } return n ? Math.min(1, (sum / n - 1) / 6) : 0; };
  const waterLevels = new Map();
  let quadsTotal = 0, x, y, z, v, zone, vv = source;
  const fullAt = (x, y, z) => { const v = vv.get(x, y, z); return v !== 0 && infos[v].full; };
  const ao = [1, 1, 1, 1];
  const emit = () => {
    const info = infos[v];
    let visible = false;
    for (const q of info.quads) {
      if (!shows(vv, info, q, x, y, z, G, huge)) continue;
      const isWater = q.tex === 'block/water_still';
      let pos = q.pos;
      if (isWater || info.name === 'lava') {
        const up = vv.get(x, y + 1, z);
        if (up && (isWater ? wet(infos[up]) : infos[up].name === 'lava')) {
          if (q.normal[1] > 0.9) continue;
          pos = pos.map(p => p[1] > 8 ? [p[0], 16, p[2]] : p);
        }
      }
      visible = true;
      const key = isWater ? 'water' : info.translucent ? 'glass' : 'solid';
      const gr = zone.groups[key] || (zone.groups[key] = newGroup());
      const at = slot.get(q.tex);
      const tint = isWater ? TINTS.water : tintFor(q, info);
      ao[0] = ao[1] = ao[2] = ao[3] = 1;
      if (q.cull >= 0 && !info.translucent && !isWater && !info.emission) {
        const n = NORMALS[q.cull], axis = n[0] ? 0 : n[1] ? 1 : 2, a = (axis + 1) % 3, b = (axis + 2) % 3;
        for (let c = 0; c < 4; c++) {
          const p = pos[c], u = [x + n[0], y + n[1], z + n[2]];
          const da = p[a] > 8 ? 1 : -1, db = p[b] > 8 ? 1 : -1;
          u[a] += da; const s1 = fullAt(u[0], u[1], u[2]);
          u[b] += db; const s3 = fullAt(u[0], u[1], u[2]);
          u[a] -= da; const s2 = fullAt(u[0], u[1], u[2]);
          ao[c] = [0.5, 0.66, 0.82, 1][s1 && s2 ? 0 : 3 - (s1 + s2 + s3)];
        }
      }
      const P = gr.pos, N = gr.nor, U = gr.uv, C = gr.col, A = gr.ao, I = gr.idx;
      P.room(12); N.room(12); U.room(8); C.room(12); A.room(12); I.room(6);
      const nx = Math.round(q.normal[0] * 127), ny = Math.round(q.normal[1] * 127), nz = Math.round(q.normal[2] * 127);
      const cr = byte(tint[0]), cg = byte(tint[1]), cb = byte(tint[2]);
      for (let c = 0; c < 4; c++) {
        const p = pos[c], wx = x + p[0] / 16, wy = y + p[1] / 16, wz = z + p[2] / 16;
        P.a[P.n++] = wx; P.a[P.n++] = wy; P.a[P.n++] = wz;
        N.a[N.n++] = nx; N.a[N.n++] = ny; N.a[N.n++] = nz;
        if (isWater) {
          // coordenadas del mundo para que las olas sean continuas
          if (Math.abs(q.normal[1]) > 0.9) { U.a[U.n++] = wx / 8; U.a[U.n++] = -wz / 8; }
          else { U.a[U.n++] = (wx + wz) / 8; U.a[U.n++] = wy / 8; }
        } else {
          U.a[U.n++] = (at[0] + Math.min(15.98, Math.max(0.02, q.uv[c][0])) / 16 * tile) / aw;
          U.a[U.n++] = 1 - (at[1] + Math.min(15.98, Math.max(0.02, q.uv[c][1])) / 16 * tile) / ah;
        }
        const k = Math.pow(ao[c], 2.2);
        if (isWater) {
          // en el agua estos datos guardan la profundidad
          const d = Math.round(cornerDepth(x + Math.round(p[0] / 16), y, z + Math.round(p[2] / 16)) * 255);
          C.a[C.n++] = cr; C.a[C.n++] = cg; C.a[C.n++] = cb;
          A.a[A.n++] = d; A.a[A.n++] = d; A.a[A.n++] = d;
        } else {
          C.a[C.n++] = cr; C.a[C.n++] = cg; C.a[C.n++] = cb;
          A.a[A.n++] = Math.round(cr * k); A.a[A.n++] = Math.round(cg * k); A.a[A.n++] = Math.round(cb * k);
        }
      }
      if (isWater && q.normal[1] > 0.9) { const h = y + pos[0][1] / 16; waterLevels.set(h, (waterLevels.get(h) || 0) + 1); }
      const b = gr.v, flip = ao[0] + ao[2] < ao[1] + ao[3];
      for (const o of flip ? [1, 2, 3, 1, 3, 0] : [0, 1, 2, 0, 2, 3]) I.a[I.n++] = b + o;
      gr.v += 4;
      quadsTotal++;
    }
    if (visible && info.emission && zone.emitters.length < 4000) zone.emitters.push({ x: (x + 0.5) * scale, y: (y + 0.6) * scale, z: (z + 0.5) * scale, color: info.emission, name: info.name });
  };

  const zones = new Map();
  let lastKey = -1, lastZone = null;
  const visit = (bx, by, bz, id) => {
    if (G && !exposed(G, vv, bx, by, bz)) return;
    x = bx; y = by; z = bz; v = id;
    const k = zoneKey(x, y, z);
    if (k !== lastKey) {
      lastKey = k; lastZone = zones.get(k);
      if (!lastZone) zones.set(k, lastZone = { groups: {}, emitters: [] });
    }
    zone = lastZone; emit();
  };
  const quadsOf = zn => Object.values(zn.groups).reduce((n, g) => n + g.v / 4, 0);
  const originOf = key => [(Math.floor(key / 128) % 1024) * SIZE, (key % 128) * SIZE, Math.floor(key / 131072) * SIZE];
  const meshesOf = (key, zn) => Object.entries(zn.groups).flatMap(([kind, gr]) => {
    if (!huge) return [{ kind, zone: key, geometry: toGeometry(gr) }];
    const origin = originOf(key);
    return toCompact(gr, kind === 'water', origin).map(geometry => ({ kind, zone: key, geometry, origin }));
  });
  const zoneInfo = new Map(), list = [];
  // cada columna de zonas se convierte en cuanto está lista, para no acumular memoria temporal
  const flush = () => {
    for (const [key, zn] of zones) {
      zoneInfo.set(key, { emitters: zn.emitters, quads: quadsOf(zn) });
      for (const m of meshesOf(key, zn)) list.push(m);
    }
    zones.clear(); lastKey = -1; lastZone = null;
  };
  const columnOf = k => { const bx = (k % source.nx) * 16 - source.ox, bz = (Math.floor(k / source.nx) % source.nz) * 16 - source.oz; return Math.floor(Math.max(0, bz) / SIZE) * 4096 + Math.floor(Math.max(0, bx) / SIZE); };
  const sectionKeys = [];
  for (let k = 0; k < source.sections.length; k++) if (source.sections[k]) sectionKeys.push(k);
  sectionKeys.sort((a, b) => columnOf(a) - columnOf(b) || a - b);
  let done = 0, column = -1;
  for (const k of sectionKeys) {
    // solo con secciones alineadas a las zonas es seguro cerrar una columna
    if (columnOf(k) !== column) { if (column >= 0 && !source.ox && !source.oz) flush(); column = columnOf(k); }
    source.forEach(visit, k);
    await breathe(++done / sectionKeys.length);
  }
  flush();

  // Vuelve a construir solo las zonas tocadas. Devuelve null si hace falta rehacer todo
  const remesh = async (keys, onStep) => {
    const out = [];
    let count = 0, pause = performance.now();
    for (const key of keys) {
      const a = Math.floor(key / 128) % 1024, b = key % 128, c = Math.floor(key / 131072);
      zone = { groups: {}, emitters: [] };
      const before = quadsTotal;
      for (let Y = b * SIZE; Y < Math.min(vv.sy, (b + 1) * SIZE); Y++)
        for (let Z = c * SIZE; Z < Math.min(vv.sz, (c + 1) * SIZE); Z++)
          for (let X = a * SIZE; X < Math.min(vv.sx, (a + 1) * SIZE); X++) {
            if (G && !exposed(G, vv, X, Y, Z)) continue;
            const id = vv.get(X, Y, Z);
            if (!id) continue;
            if (!infos[id]) return null;
            x = X; y = Y; z = Z; v = id;
            emit();
          }
      quadsTotal = before + quadsOf(zone) - (zoneInfo.get(key)?.quads || 0);
      zoneInfo.set(key, { emitters: zone.emitters, quads: quadsOf(zone) });
      out.push(...meshesOf(key, zone));
      count++;
      if (performance.now() - pause > 60) { onStep?.(count / keys.size); await new Promise(r => setTimeout(r)); pause = performance.now(); }
    }
    return out;
  };

  // Aplica los cambios al mapa (y a la copia reducida) y dice qué zonas hay que rehacer. edits = [x, y, z, idAnterior, ...]
  const update = (edits, original) => {
    const keys = new Set();
    let changed = [];
    for (let i = 0; i < edits.length; i += 4) {
      if (edits[i + 1] >= vv.sy) continue;
      const b = vv.get(edits[i], edits[i + 1], edits[i + 2]);
      if (b && !infos[b]) return null;
      changed.push(edits[i], edits[i + 1], edits[i + 2]);
    }
    if (G && vv.sy > G.sy - 1) return null;
    let lastAdded = -1;
    const near = (X, Y, Z) => {
      if (X < 0 || Y < 0 || Z < 0 || X >= vv.sx || Y >= vv.sy || Z >= vv.sz) return;
      const k = zoneKey(X, Y, Z);
      if (k !== lastAdded) keys.add(lastAdded = k);
    };
    // la zona del bloque y, solo si está en un borde, la de al lado
    const around = (X, Y, Z) => {
      near(X, Y, Z);
      const a = X % SIZE, b = Y % SIZE, c = Z % SIZE;
      if (a === 0) near(X - 1, Y, Z); else if (a === SIZE - 1) near(X + 1, Y, Z);
      if (b === 0) near(X, Y - 1, Z); else if (b === SIZE - 1) near(X, Y + 1, Z);
      if (c === 0) near(X, Y, Z - 1); else if (c === SIZE - 1) near(X, Y, Z + 1);
    };
    const open = [];
    for (let i = 0; i < changed.length; i += 3) {
      const X = changed[i], Y = changed[i + 1], Z = changed[i + 2];
      around(X, Y, Z);
      if (!G) continue;
      const at = Y * G.layer + Z * G.sx + X, b = vv.get(X, Y, Z);
      if (b && blocksView(infos[b])) G.g[at] = 1; else { if (G.g[at] === 1) G.g[at] = 0; open.push(at); }
    }
    if (G) {
      // lo que queda destapado al quitar bloques pasa a verse
      const g = G.g, stack = [];
      for (const at of open) {
        const X = at % G.sx, q = (at - X) / G.sx, Z = q % G.sz, Y = (q - Z) / G.sz;
        if (g[at] === 2 || X === 0 || Z === 0 || X === G.sx - 1 || Z === G.sz - 1 || g[at - 1] === 2 || g[at + 1] === 2 || g[at - G.sx] === 2 || g[at + G.sx] === 2 || g[at + G.layer] === 2 || g[at - G.layer] === 2) { g[at] = 2; stack.push(at); }
      }
      for (let steps = 0; stack.length && steps < 400000; steps++) {
        const at = stack.pop(), X = at % G.sx, q = (at - X) / G.sx, Z = q % G.sz, Y = (q - Z) / G.sz;
        around(X, Y, Z);
        if (X > 0 && !g[at - 1]) { g[at - 1] = 2; stack.push(at - 1); }
        if (X < G.sx - 1 && !g[at + 1]) { g[at + 1] = 2; stack.push(at + 1); }
        if (Z > 0 && !g[at - G.sx]) { g[at - G.sx] = 2; stack.push(at - G.sx); }
        if (Z < G.sz - 1 && !g[at + G.sx]) { g[at + G.sx] = 2; stack.push(at + G.sx); }
        if (Y > 0 && !g[at - G.layer]) { g[at - G.layer] = 2; stack.push(at - G.layer); }
        if (Y < vv.sy && !g[at + G.layer]) { g[at + G.layer] = 2; stack.push(at + G.layer); }
      }
    }
    return keys;
  };

  const map = new THREE.CanvasTexture(atlas), emissiveMap = new THREE.CanvasTexture(glow);
  for (const t of [map, emissiveMap]) {
    t.colorSpace = THREE.SRGBColorSpace; t.magFilter = THREE.NearestFilter; t.minFilter = THREE.NearestFilter; t.generateMipmaps = false;
  }
  let waterY = null, best = 0;
  for (const [h, n] of waterLevels) if (n > best) { best = n; waterY = h; }
  return {
    map, emissiveMap, atlasSize: [aw, ah], list, scale, huge, remesh, update,
    waterY: waterY === null ? null : waterY * scale,
    get triangles() { return quadsTotal * 2; },
    get emitters() { return [...zoneInfo.values()].flatMap(z => z.emitters); },
  };
}
