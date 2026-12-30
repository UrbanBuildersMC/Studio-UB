// Selector de zona de un mundo: mapa visto desde arriba y carga de los chunks elegidos
import { Volume, findDimensions, regionChunks, decodeChunk, isNatural, isAir, connectLegacy } from './formats.js';
import { colorOf } from './textures.js';

const $ = id => document.getElementById(id);
const tick = () => new Promise(r => setTimeout(r, 20));
let api;
const W = { dims: [], chunks: new Map(), tiles: new Map(), cache: new Map(), cx: 0, cz: 0, scale: 3, sel: null, drag: null, token: 0 };
let map, mg;

async function regionData(region) {
  if (!W.cache.has(region)) {
    if (W.cache.size > 12) W.cache.delete(W.cache.keys().next().value);
    W.cache.set(region, await region.read());
  }
  return W.cache.get(region);
}
export async function openWorld(files) {
  W.dims = findDimensions(files);
  if (!W.dims.length) throw new Error('No encontré archivos de región (.mca) en ese mundo. Elige la carpeta completa del mundo.');
  $('dim').replaceChildren(...W.dims.map((d, i) => new Option(d.name, i)));
  api.busy(null);
  $('worldDlg').showModal();
  await showDimension(0);
}
async function showDimension(i) {
  const token = ++W.token;
  W.chunks.clear(); W.tiles.clear(); W.cache.clear(); W.sel = null; updateSel(); drawMap();
  $('selInfo').textContent = 'Leyendo el mapa…';
  const dim = W.dims[i];
  $('yMin').value = dim.name === 'Mundo principal' ? 55 : 0;
  for (const region of dim.regions) {
    for (const c of await regionChunks(region)) W.chunks.set(c.cx + ',' + c.cz, c);
    W.cache.clear();
    if (token !== W.token) return;
  }
  if (!W.chunks.size) { $('selInfo').textContent = 'Esta dimensión está vacía.'; return; }
  const all = [...W.chunks.values()];
  const near = W.chunks.has('0,0') ? { cx: 0, cz: 0 } : all[all.length >> 1];
  W.cx = near.cx * 16; W.cz = near.cz * 16; W.scale = 3;
  $('selInfo').textContent = 'Arrastra un rectángulo sobre la zona que quieres renderizar.';
  drawMap(); paintTiles(token);
}
async function paintTiles(token) {
  const run = W.paintRun = (W.paintRun || 0) + 1;
  const half = 320 / W.scale + 16;
  const list = [...W.chunks.values()]
    .filter(c => !W.tiles.has(c.cx + ',' + c.cz) && Math.abs(c.cx * 16 + 8 - W.cx) < half && Math.abs(c.cz * 16 + 8 - W.cz) < half)
    .sort((a, b) => Math.hypot(a.cx * 16 - W.cx, a.cz * 16 - W.cz) - Math.hypot(b.cx * 16 - W.cx, b.cz * 16 - W.cz))
    .slice(0, 3000);
  let last = performance.now();
  for (const c of list) {
    if (token !== W.token || run !== W.paintRun || !$('worldDlg').open) return;
    const tile = document.createElement('canvas'); tile.width = tile.height = 16;
    const g = tile.getContext('2d');
    try {
      const sections = decodeChunk(await regionData(c.region), c.off).sort((a, b) => b.y - a.y);
      for (let z = 0; z < 16; z++) for (let x = 0; x < 16; x++) {
        column: for (const s of sections) for (let y = 15; y >= 0; y--) {
          const st = s.states[s.idx[y * 256 + z * 16 + x]];
          if (isAir(st)) continue;
          const col = colorOf(st.replace(/^minecraft:|\[.*$/g, ''));
          const f = Math.max(0.55, Math.min(1.35, 0.75 + (s.y * 16 + y - 60) / 120));
          g.fillStyle = `rgb(${col[0] * f | 0},${col[1] * f | 0},${col[2] * f | 0})`;
          g.fillRect(x, z, 1, 1);
          break column;
        }
      }
    } catch { g.fillRect(0, 0, 16, 16); }
    W.tiles.set(c.cx + ',' + c.cz, tile);
    if (performance.now() - last > 80) { drawMap(); await tick(); last = performance.now(); }
  }
  drawMap();
}
const toWorld = e => {
  const r = map.getBoundingClientRect(), side = Math.min(r.width, r.height);
  const px = (e.clientX - r.left - (r.width - side) / 2) / side * 640, pz = (e.clientY - r.top - (r.height - side) / 2) / side * 640;
  return [Math.floor(W.cx + (px - 320) / W.scale), Math.floor(W.cz + (pz - 320) / W.scale)];
};
const toMap = (x, z) => [(x - W.cx) * W.scale + 320, (z - W.cz) * W.scale + 320];
function drawMap() {
  mg.imageSmoothingEnabled = false;
  mg.clearRect(0, 0, 640, 640);
  for (const c of W.chunks.values()) {
    const [x, z] = toMap(c.cx * 16, c.cz * 16), s = 16 * W.scale;
    if (x > 640 || z > 640 || x + s < 0 || z + s < 0) continue;
    const t = W.tiles.get(c.cx + ',' + c.cz);
    if (t) mg.drawImage(t, x, z, s + 0.5, s + 0.5); else { mg.fillStyle = '#35302a'; mg.fillRect(x, z, s - 0.5, s - 0.5); }
  }
  if (W.sel) {
    const [x0, z0] = toMap(W.sel.x0, W.sel.z0), [x1, z1] = toMap(W.sel.x1 + 1, W.sel.z1 + 1);
    mg.fillStyle = 'rgba(255,170,20,.25)'; mg.strokeStyle = '#ffc21a'; mg.lineWidth = 2;
    mg.fillRect(x0, z0, x1 - x0, z1 - z0); mg.strokeRect(x0, z0, x1 - x0, z1 - z0);
  }
}
function updateSel() {
  const s = W.sel;
  $('wLoad').disabled = !s;
  if (s) $('selInfo').textContent = `Zona: ${s.x1 - s.x0 + 1} × ${s.z1 - s.z0 + 1} bloques (X ${s.x0} a ${s.x1}, Z ${s.z0} a ${s.z1})`;
}
const zoom = k => { W.scale = Math.max(0.2, Math.min(12, W.scale * k)); drawMap(); paintTiles(W.token); };

async function loadZone() {
  const s = W.sel, y0 = Math.round(+$('yMin').value), y1 = Math.round(+$('yMax').value), skip = $('noTerrain').checked;
  if (!s) return;
  if (!(y1 >= y0)) { $('selInfo').textContent = 'La altura máxima debe ser mayor que la mínima.'; return; }
  try {
    const v = new Volume(s.x1 - s.x0 + 1, y1 - y0 + 1, s.z1 - s.z0 + 1);
    $('worldDlg').close();
    api.busy('Cargando la zona…', 0); await tick();
    let done = 0, missing = 0, legacy = false;
    const total = ((s.x1 >> 4) - (s.x0 >> 4) + 1) * ((s.z1 >> 4) - (s.z0 >> 4) + 1);
    for (let cz = s.z0 >> 4; cz <= s.z1 >> 4; cz++) for (let cx = s.x0 >> 4; cx <= s.x1 >> 4; cx++, done++) {
      const c = W.chunks.get(cx + ',' + cz);
      if (!c) continue;
      let sections;
      try { sections = decodeChunk(await regionData(c.region), c.off); }
      catch (e) { console.warn(e); missing++; continue; }
      for (const sec of sections) {
        if (sec.legacy) legacy = true;
        const base = sec.y * 16;
        if (base + 15 < y0 || base > y1) continue;
        const ids = sec.states.map(st => skip && isNatural(st) ? 0 : v.id(st));
        for (let i = 0; i < 4096; i++) {
          const id = ids[sec.idx[i]];
          if (!id) continue;
          const x = cx * 16 + (i & 15) - s.x0, z = cz * 16 + ((i >> 4) & 15) - s.z0, y = base + (i >> 8) - y0;
          if (x >= 0 && x < v.sx && z >= 0 && z < v.sz && y >= 0 && y < v.sy) v.put(x, y, z, id);
        }
      }
      if (done % 16 === 0) { api.busy('Cargando la zona…', done / total); await tick(); }
    }
    let out = v.trimmed();
    if (legacy) out = connectLegacy(out);
    await api.setVolume(out);
    if (missing) api.status(`Atención: ${missing} chunks no se pudieron leer (compresión no compatible o dañados).`, true);
  } catch (e) { console.error(e); api.status(e.message, true); }
  finally { api.busy(null); }
}

export function initWorld(a) {
  api = a;
  map = $('map'); mg = map.getContext('2d');
  map.addEventListener('contextmenu', e => e.preventDefault());
  map.addEventListener('pointerdown', e => {
    map.setPointerCapture(e.pointerId);
    W.drag = e.button || $('panMap').checked ? { pan: true, x: e.clientX, y: e.clientY } : { from: toWorld(e) };
  });
  map.addEventListener('pointermove', e => {
    const d = W.drag;
    if (!d) return;
    if (d.pan) {
      const k = 640 / map.getBoundingClientRect().height / W.scale;
      W.cx -= (e.clientX - d.x) * k; W.cz -= (e.clientY - d.y) * k; d.x = e.clientX; d.y = e.clientY;
    } else {
      const [x, z] = toWorld(e), [a2, b] = d.from;
      W.sel = { x0: Math.min(a2, x), x1: Math.max(a2, x), z0: Math.min(b, z), z1: Math.max(b, z) };
      updateSel();
    }
    drawMap();
  });
  map.addEventListener('pointerup', () => { if (W.drag?.pan) paintTiles(W.token); W.drag = null; });
  map.addEventListener('wheel', e => { e.preventDefault(); zoom(e.deltaY < 0 ? 1.25 : 0.8); }, { passive: false });
  $('zIn').onclick = () => zoom(1.5);
  $('zOut').onclick = () => zoom(1 / 1.5);
  $('dim').onchange = e => showDimension(+e.target.value);
  $('wCancel').onclick = () => $('worldDlg').close();
  $('wLoad').onclick = loadZone;
}
