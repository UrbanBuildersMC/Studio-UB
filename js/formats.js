// Lectura de NBT, esquemas (.schem, .schematic, .litematic, estructura .nbt) y mundos (.mca / .zip / carpeta)
import { gunzipSync, unzlibSync, unzipSync } from 'fflate';
import { legacyState } from './legacy.js';

// Solo se reserva memoria para las zonas de 16×16×16 que tienen bloques, así caben esquemas enormes
export const MAX_SECTIONS = typeof navigator !== 'undefined' && (navigator.deviceMemory < 8 || /Android|iPhone|iPad/i.test(navigator.userAgent)) ? 170000 : 380000;
const pause = () => new Promise(r => setTimeout(r));

const td = new TextDecoder();

export function parseNBT(buf) {
  const u8 = buf, dv = new DataView(u8.buffer, u8.byteOffset, u8.byteLength);
  let p = 0;
  const str = () => { const n = dv.getUint16(p); p += 2; const s = td.decode(u8.subarray(p, p + n)); p += n; return s; };
  function payload(t, depth) {
    if (depth > 512) throw new Error('NBT demasiado anidado');
    let v, n;
    switch (t) {
      case 1: v = dv.getInt8(p); p += 1; return v;
      case 2: v = dv.getInt16(p); p += 2; return v;
      case 3: v = dv.getInt32(p); p += 4; return v;
      case 4: v = dv.getBigInt64(p); p += 8; return v;
      case 5: v = dv.getFloat32(p); p += 4; return v;
      case 6: v = dv.getFloat64(p); p += 8; return v;
      case 7: n = dv.getInt32(p); p += 4; v = u8.subarray(p, p + n); p += n; return v;
      case 8: return str();
      case 9: {
        const it = u8[p++]; n = dv.getInt32(p); p += 4;
        const a = [];
        for (let i = 0; i < n; i++) a.push(payload(it, depth + 1));
        return a;
      }
      case 10: {
        const o = Object.create(null);
        for (;;) {
          const tt = u8[p++];
          if (!tt) return o;
          const k = str();
          o[k] = payload(tt, depth + 1);
        }
      }
      case 11: {
        n = dv.getInt32(p); p += 4;
        const a = new Int32Array(n);
        for (let i = 0; i < n; i++, p += 4) a[i] = dv.getInt32(p);
        return a;
      }
      case 12: {
        // long[] como pares de uint32 [bajo, alto] para leer bits rápido
        n = dv.getInt32(p); p += 4;
        const a = new Uint32Array(n * 2);
        for (let i = 0; i < n; i++, p += 8) { a[i * 2 + 1] = dv.getUint32(p); a[i * 2] = dv.getUint32(p + 4); }
        return a;
      }
      default: throw new Error('Archivo NBT no válido (etiqueta ' + t + ')');
    }
  }
  const t = u8[p++];
  if (t !== 10) throw new Error('El archivo no parece ser NBT de Minecraft');
  str();
  return payload(10, 0);
}

// Acepta un File/Blob o bytes. Usa el descompresor del navegador, que aguanta archivos muy grandes
export async function readMaybeGzip(src) {
  const blob = src instanceof Blob ? src : new Blob([src]);
  const head = new Uint8Array(await blob.slice(0, 2).arrayBuffer());
  if (head[0] === 0x1f && head[1] === 0x8b && typeof DecompressionStream !== 'undefined')
    return new Uint8Array(await new Response(blob.stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
  return inflateAuto(new Uint8Array(await blob.arrayBuffer()));
}

export function inflateAuto(u8) {
  if (u8[0] === 0x1f && u8[1] === 0x8b) return gunzipSync(u8);
  if (u8[0] === 0x78) return unzlibSync(u8);
  return u8;
}

export function stateString(name, props) {
  if (!name.includes(':')) name = 'minecraft:' + name;
  if (!props) return name;
  const keys = Object.keys(props).sort();
  return keys.length ? name + '[' + keys.map(k => k + '=' + props[k]).join(',') + ']' : name;
}

const AIR = /^minecraft:(air|cave_air|void_air|structure_void|light|barrier)(\[|$)/;
export const isAir = s => AIR.test(s);

export class Volume {
  constructor(sx, sy, sz) {
    if (!(sx > 0 && sy > 0 && sz > 0)) throw new Error('La construcción está vacía o el archivo no tiene tamaño');
    if (sx > 30000 || sz > 30000 || sy > 4096) throw new Error(`Tamaño no válido (${sx}×${sy}×${sz})`);
    this.sx = sx; this.sy = sy; this.sz = sz;
    this.ox = 0; this.oy = 0; this.oz = 0; // origen visible dentro del almacenamiento
    this.nx = Math.ceil(sx / 16); this.nz = Math.ceil(sz / 16); this.ny = Math.ceil(sy / 16);
    this.sections = new Array(this.nx * this.ny * this.nz);
    this.used = 0;
    this.palette = ['minecraft:air'];
    this.ids = new Map([['minecraft:air', 0]]);
  }
  id(state) {
    if (isAir(state)) return 0;
    let i = this.ids.get(state);
    if (i === undefined) { i = this.palette.length; this.palette.push(state); this.ids.set(state, i); }
    return i;
  }
  // put: coordenadas de almacenamiento (sin recorte)
  put(x, y, z, id) {
    const k = ((y >> 4) * this.nz + (z >> 4)) * this.nx + (x >> 4);
    let s = this.sections[k];
    if (!s) {
      if (!id) return;
      if (++this.used > MAX_SECTIONS) throw new Error('La construcción tiene demasiados bloques para la memoria del navegador. Divídela en varias partes.');
      s = this.sections[k] = new Uint8Array(4096);
    }
    if (id > 255 && s.BYTES_PER_ELEMENT === 1) s = this.sections[k] = Uint16Array.from(s);
    s[((y & 15) << 8) | ((z & 15) << 4) | (x & 15)] = id;
  }
  get(x, y, z) {
    if (x < 0 || y < 0 || z < 0 || x >= this.sx || y >= this.sy || z >= this.sz) return 0;
    x += this.ox; y += this.oy; z += this.oz;
    const s = this.sections[((y >> 4) * this.nz + (z >> 4)) * this.nx + (x >> 4)];
    return s ? s[((y & 15) << 8) | ((z & 15) << 4) | (x & 15)] : 0;
  }
  set(x, y, z, state) {
    if (x < 0 || y < 0 || z < 0 || x >= this.sx || y >= this.sy || z >= this.sz) return;
    this.put(x, y, z, this.id(state));
  }
  // Recorre los bloques visibles: fn(x, y, z, id)
  forEach(fn, onlySection) {
    for (let k = 0; k < this.sections.length; k++) {
      const s = this.sections[k];
      if (!s || onlySection !== undefined && k !== onlySection) continue;
      const bx = (k % this.nx) * 16 - this.ox, bz = (Math.floor(k / this.nx) % this.nz) * 16 - this.oz, by = Math.floor(k / (this.nx * this.nz)) * 16 - this.oy;
      if (bx >= this.sx || by >= this.sy || bz >= this.sz || bx + 16 <= 0 || by + 16 <= 0 || bz + 16 <= 0) continue;
      for (let i = 0; i < 4096; i++) {
        const v = s[i];
        if (!v) continue;
        const x = bx + (i & 15), y = by + (i >> 8), z = bz + ((i >> 4) & 15);
        if (x >= 0 && y >= 0 && z >= 0 && x < this.sx && y < this.sy && z < this.sz) fn(x, y, z, v);
      }
    }
  }
  // Recorre las secciones visibles con su recorte, para los bucles que necesitan ir muy rápido:
  // fn(datos, bx, by, bz, x0, x1, y0, y1, z0, z1, índice)
  eachSection(fn) {
    for (let k = 0; k < this.sections.length; k++) {
      const s = this.sections[k];
      if (!s) continue;
      const bx = (k % this.nx) * 16 - this.ox, bz = (Math.floor(k / this.nx) % this.nz) * 16 - this.oz, by = Math.floor(k / (this.nx * this.nz)) * 16 - this.oy;
      const x0 = Math.max(0, -bx), x1 = Math.min(16, this.sx - bx), y0 = Math.max(0, -by), y1 = Math.min(16, this.sy - by), z0 = Math.max(0, -bz), z1 = Math.min(16, this.sz - bz);
      if (x0 < x1 && y0 < y1 && z0 < z1) fn(s, bx, by, bz, x0, x1, y0, y1, z0, z1, k);
    }
  }
  count() { if (this.blocks === undefined) { let n = 0; this.forEach(() => n++); this.blocks = n; } return this.blocks; }
  // Vista recortada que comparte los mismos datos
  view(x, y, z, sx, sy, sz) {
    return Object.assign(Object.create(Volume.prototype), this, { ox: this.ox + x, oy: this.oy + y, oz: this.oz + z, sx, sy, sz, blocks: undefined });
  }
  trimmed() {
    let x0 = Infinity, y0 = Infinity, z0 = Infinity, x1 = -1, y1 = -1, z1 = -1;
    this.eachSection((s, bx, by, bz, a0, a1, b0, b1, c0, c1) => {
      // si la sección ya está dentro del marco no puede agrandarlo
      if (bx >= x0 && bx + 15 <= x1 && by >= y0 && by + 15 <= y1 && bz >= z0 && bz + 15 <= z1) return;
      for (let y = b0; y < b1; y++) for (let z = c0; z < c1; z++) for (let x = a0; x < a1; x++) {
        if (!s[(y << 8) | (z << 4) | x]) continue;
        const X = bx + x, Y = by + y, Z = bz + z;
        if (X < x0) x0 = X; if (X > x1) x1 = X;
        if (Y < y0) y0 = Y; if (Y > y1) y1 = Y;
        if (Z < z0) z0 = Z; if (Z > z1) z1 = Z;
      }
    });
    if (x1 < 0) throw new Error('No se encontró ningún bloque en el archivo o la zona elegida');
    return this.view(x0, y0, z0, x1 - x0 + 1, y1 - y0 + 1, z1 - z0 + 1);
  }
}

async function fromSponge(root, progress) {
  const s = root.Schematic || root;
  const w = s.Width & 0xffff, h = s.Height & 0xffff, l = s.Length & 0xffff;
  const blocks = s.Blocks && s.Blocks.Palette ? s.Blocks : null;
  const palette = blocks ? blocks.Palette : s.Palette;
  const data = blocks ? blocks.Data : s.BlockData;
  if (!palette || !data) throw new Error('El .schem no contiene bloques');
  const vol = new Volume(w, h, l);
  const map = [];
  for (const [k, v] of Object.entries(palette)) map[v] = vol.id(k.includes(':') ? k : 'minecraft:' + k);
  let p = 0;
  const lut = Int32Array.from({ length: map.length }, (_, i) => map[i] || 0), end = data.length;
  for (let y = 0; y < h; y++) { // el orden de Sponge es y, z, x
    if (y % 8 === 0) { progress(y / h); await pause(); }
    for (let z = 0; z < l; z++) {
      const row = (((y >> 4) * vol.nz + (z >> 4)) * vol.nx), at = ((y & 15) << 8) | ((z & 15) << 4);
      // se escribe directo en la sección: con cientos de millones de bloques se nota mucho
      let sec = null, secX = -1;
      for (let x = 0; x < w && p < end; x++) {
        let value = data[p++];
        if (value & 128) {
          value &= 127;
          let shift = 7, b;
          do { b = data[p++]; value |= (b & 127) << shift; shift += 7; } while (b & 128);
        }
        const v = lut[value];
        if (!v) continue;
        if ((x >> 4) !== secX) { secX = x >> 4; sec = vol.sections[row + secX]; }
        if (!sec || v > 255 && sec.BYTES_PER_ELEMENT === 1) { vol.put(x, y, z, v); sec = vol.sections[row + secX]; }
        else sec[at | (x & 15)] = v;
      }
    }
  }
  return vol;
}

async function fromMCEdit(s, progress) {
  const w = s.Width, h = s.Height, l = s.Length;
  const vol = new Volume(w, h, l);
  const ids = s.Blocks, meta = s.Data, add = s.AddBlocks;
  const cache = new Map();
  for (let i = 0; i < w * h * l; i++) {
    if ((i & 0x3fffff) === 0) { progress(i / (w * h * l)); await pause(); }
    let id = ids[i];
    if (add) id |= (((i & 1) ? add[i >> 1] >> 4 : add[i >> 1] & 15) & 15) << 8;
    if (!id) continue;
    const key = id * 16 + (meta[i] & 15);
    let v = cache.get(key);
    if (v === undefined) { v = vol.id(legacyState(id, meta[i] & 15)); cache.set(key, v); }
    vol.put(i % w, Math.floor(i / (w * l)), Math.floor(i / w) % l, v);
  }
  return vol;
}

// Lee un valor de `bits` bits desde un long[] empaquetado
function readBits(longs, bitPos, bits) {
  const w = bitPos >>> 5, off = bitPos & 31;
  let v = longs[w] >>> off;
  if (off + bits > 32) v |= longs[w + 1] << (32 - off);
  return v & ((1 << bits) - 1);
}

async function fromLitematic(root, progress) {
  const regs = Object.values(root.Regions).map(r => {
    const size = [r.Size.x, r.Size.y, r.Size.z];
    const min = [r.Position.x, r.Position.y, r.Position.z].map((p, i) => size[i] < 0 ? p + size[i] + 1 : p);
    return { r, min, abs: size.map(Math.abs) };
  });
  const lo = [0, 1, 2].map(i => Math.min(...regs.map(g => g.min[i])));
  const hi = [0, 1, 2].map(i => Math.max(...regs.map(g => g.min[i] + g.abs[i])));
  const vol = new Volume(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]);
  for (const { r, min, abs } of regs) {
    const pal = r.BlockStatePalette.map(e => vol.id(stateString(e.Name, e.Properties)));
    const bits = Math.max(2, 32 - Math.clz32(pal.length - 1));
    const [w, h, l] = abs;
    let bit = 0;
    const off = min.map((m, i) => m - lo[i]);
    for (let y = 0; y < h; y++) {
      if (y % 8 === 0) { progress(y / h); await pause(); }
      for (let z = 0; z < l; z++)
        for (let x = 0; x < w; x++, bit += bits) {
          // posiciones de bit que superan 2^32 en regiones gigantes
          const word = Math.floor(bit / 32), shift = bit - word * 32;
          let raw = r.BlockStates[word] >>> shift;
          if (shift + bits > 32) raw |= r.BlockStates[word + 1] << (32 - shift);
          const v = pal[raw & ((1 << bits) - 1)];
          if (v) vol.put(x + off[0], y + off[1], z + off[2], v);
        }
    }
  }
  return vol;
}

function fromStructure(root) {
  const [w, h, l] = root.size;
  const vol = new Volume(w, h, l);
  const pal = (root.palette || root.palettes[0]).map(e => stateString(e.Name, e.Properties));
  for (const b of root.blocks) vol.set(b.pos[0], b.pos[1], b.pos[2], pal[b.state]);
  return vol;
}

// Los formatos antiguos no guardan cómo se conectan vallas, cristales y muros ni la forma de las escaleras: se calcula
export function connectLegacy(vol) {
  const LINK = /_(fence|pane|wall)$|:iron_bars$/;
  const DIR = { north: [0, -1], east: [1, 0], south: [0, 1], west: [-1, 0] };
  const names = [], states = [];
  const sync = () => { for (let i = names.length; i < vol.palette.length; i++) { states[i] = vol.palette[i]; names[i] = states[i].split('[')[0]; } };
  sync();
  const linkable = i => LINK.test(names[i]);
  const stairs = i => /_stairs$/.test(names[i]) ? Object.fromEntries(states[i].slice(names[i].length + 1, -1).split(',').map(kv => kv.split('='))) : null;
  const solid = i => i && !linkable(i) && !/_(stairs|slab|door|trapdoor|button|carpet|pressure_plate|sapling|leaves|torch|sign)$|flower|grass$|torch|water|lava|rail|snow$/.test(names[i]);
  const changes = [];
  vol.forEach((x, y, z, i) => {
    const full = states[i];
    if (linkable(i) && !full.includes('[')) {
      const on = Object.entries(DIR).filter(([, [dx, dz]]) => { const n = vol.get(x + dx, y, z + dz); return linkable(n) || solid(n); }).map(([d]) => d + '=true');
      if (on.length) changes.push(x, y, z, `${full}[${on.sort().join(',')}]`);
      return;
    }
    const p = stairs(i);
    if (p && DIR[p.facing] && !p.shape) {
      const order = ['north', 'east', 'south', 'west'], f = order.indexOf(p.facing);
      const [dx, dz] = DIR[p.facing];
      const turnOf = q => !q || q.half !== p.half ? 0 : q.facing === order[(f + 3) % 4] ? -1 : q.facing === order[(f + 1) % 4] ? 1 : 0;
      const ahead = turnOf(stairs(vol.get(x + dx, y, z + dz))), behind = turnOf(stairs(vol.get(x - dx, y, z - dz)));
      const shape = ahead ? (ahead < 0 ? 'outer_left' : 'outer_right') : behind ? (behind < 0 ? 'inner_left' : 'inner_right') : null;
      if (shape) changes.push(x, y, z, full.slice(0, -1) + ',shape=' + shape + ']');
    }
  });
  // Se aplican al final para no alterar los vecinos mientras se leen
  for (let c = 0; c < changes.length; c += 4) vol.put(changes[c] + vol.ox, changes[c + 1] + vol.oy, changes[c + 2] + vol.oz, vol.id(changes[c + 3]));
  return vol;
}

export async function parseSchematic(src, progress = () => {}) {
  let u8;
  try { u8 = await readMaybeGzip(src); }
  catch (e) { throw new Error('No se pudo descomprimir el archivo: está dañado o no cabe en la memoria del equipo'); }
  const root = parseNBT(u8);
  let vol;
  if (root.Regions) vol = await fromLitematic(root, progress);
  else if (root.Schematic || root.BlockData || root.Palette && root.Width) vol = await fromSponge(root, progress);
  else if (root.Blocks && root.Data && root.Width) vol = connectLegacy(await fromMCEdit(root, progress));
  else if (root.size && root.blocks) vol = fromStructure(root);
  else throw new Error('Formato no reconocido. Usa .schem, .schematic, .litematic o .nbt');
  return vol.trimmed();
}

/* ───────── Mundos ───────── */

const REGION_RE = /(?:^|\/)region\/r\.(-?\d+)\.(-?\d+)\.mca$/;

// files: [{path, read: () => Promise<Uint8Array>}]
export function findDimensions(files) {
  const dims = new Map();
  for (const f of files) {
    const path = f.path.replace(/\\/g, '/');
    const m = path.match(REGION_RE);
    if (!m) continue;
    const dir = path.slice(0, path.lastIndexOf('region/'));
    let name = 'Mundo principal';
    if (/DIM-1\/$|the_nether\/$/.test(dir)) name = 'Nether';
    else if (/DIM1\/$|the_end\/$/.test(dir)) name = 'End';
    else if (/dimensions\//.test(dir) && !/minecraft\/overworld\/$/.test(dir)) name = dir.split('dimensions/')[1].replace(/\/$/, '');
    if (!dims.has(dir)) dims.set(dir, { name, regions: [] });
    dims.get(dir).regions.push({ rx: +m[1], rz: +m[2], read: f.read });
  }
  return [...dims.values()].sort((a, b) => (b.name === 'Mundo principal') - (a.name === 'Mundo principal'));
}

export function zipFiles(u8) {
  const entries = unzipSync(u8, { filter: f => /\.mca$/.test(f.name) && /(^|\/)region\//.test(f.name) });
  return Object.entries(entries).map(([path, data]) => ({ path, read: async () => data }));
}

// Índice de los chunks presentes en una región (sin descomprimirlos)
export async function regionChunks(region) {
  const u8 = await region.read();
  const out = [];
  if (u8.length < 8192) return out;
  for (let i = 0; i < 1024; i++) {
    const off = ((u8[i * 4] << 16) | (u8[i * 4 + 1] << 8) | u8[i * 4 + 2]) * 4096;
    if (!off || off + 5 > u8.length) continue;
    out.push({ cx: region.rx * 32 + (i % 32), cz: region.rz * 32 + (i >> 5), off, region });
  }
  return out;
}

function chunkNBT(u8, off) {
  const len = new DataView(u8.buffer, u8.byteOffset + off, 4).getUint32(0);
  const type = u8[off + 4];
  const body = u8.subarray(off + 5, off + 4 + len);
  if (type === 1) return parseNBT(gunzipSync(body));
  if (type === 2) return parseNBT(unzlibSync(body));
  if (type === 3) return parseNBT(body);
  throw new Error('compression');
}

// Devuelve las secciones de un chunk como {y, states:[...], idx:Uint16Array(4096)|null}
export function decodeChunk(u8, off) {
  const nbt = chunkNBT(u8, off);
  const level = nbt.Level || nbt;
  const dataVersion = nbt.DataVersion || 0;
  const sections = level.sections || level.Sections || [];
  const out = [];
  for (const s of sections) {
    const y = s.Y;
    if (s.Blocks) { // anterior a 1.13
      const states = [], seen = new Map(), idx = new Uint16Array(4096);
      for (let i = 0; i < 4096; i++) {
        let id = s.Blocks[i] & 255;
        if (s.Add) id |= ((s.Add[i >> 1] >> ((i & 1) * 4)) & 15) << 8;
        const meta = id ? (s.Data[i >> 1] >> ((i & 1) * 4)) & 15 : 0;
        const key = id * 16 + meta;
        let v = seen.get(key);
        if (v === undefined) { v = states.length; states.push(id ? legacyState(id, meta) : 'minecraft:air'); seen.set(key, v); }
        idx[i] = v;
      }
      out.push({ y, states, idx, legacy: true });
      continue;
    }
    const bs = s.block_states;
    const palette = bs ? bs.palette : s.Palette;
    const data = bs ? bs.data : s.BlockStates;
    if (!palette) continue;
    const states = palette.map(e => stateString(e.Name, e.Properties));
    if (states.length === 1 && isAir(states[0])) continue;
    const idx = new Uint16Array(4096);
    if (data && data.length) {
      const bits = Math.max(4, 32 - Math.clz32(states.length - 1));
      if (dataVersion >= 2527 || dataVersion === 0) {
        const per = Math.floor(64 / bits);
        for (let i = 0; i < 4096; i++) {
          const base = Math.floor(i / per) * 64 + (i % per) * bits;
          idx[i] = readBits(data, base, bits);
        }
      } else {
        for (let i = 0; i < 4096; i++) idx[i] = readBits(data, i * bits, bits);
      }
    }
    out.push({ y, states, idx });
  }
  return out;
}

const NATURAL = /^minecraft:(stone|deepslate|dirt|grass_block|coarse_dirt|rooted_dirt|gravel|sand|sandstone|granite|diorite|andesite|tuff|bedrock|water|lava|netherrack|end_stone|clay|mud|podzol|snow|snow_block|short_grass|grass|tall_grass|fern|large_fern|seagrass|tall_seagrass|kelp|kelp_plant|.*_ore)(\[|$)/;
export const isNatural = s => NATURAL.test(s);
