// Edición de la obra: quitar bloques con clic, brocha, área o por tipo, reemplazar y deshacer
import { E, applyEdit, rayBlock, showBoxes } from './engine.js';
import { isNatural } from './formats.js';
import { loc } from './i18n.js';

export const edit = { tool: null, brush: 2, toTop: true, corner: null, place: 0 };
let history = [], api, busy = false;

export function initEdit(a) { api = a; }
export function resetEdit() { history = []; edit.place = 0; edit.tool = null; edit.corner = null; showBoxes([]); }
export const canUndo = () => history.length > 0;
export const blockLabel = s => s.split('[')[0].replace('minecraft:', '').replace(/_/g, ' ');

export function setTool(t) {
  edit.tool = edit.tool === t ? null : t;
  edit.corner = null; showBoxes([]);
  const help = { place: 'Haz clic en la cara de un bloque para poner otro al lado', block: 'Haz clic en un bloque para quitarlo', brush: 'Haz clic para quitar todo lo que cubra la brocha', type: 'Haz clic en un bloque para quitar todos los de su tipo', area: 'Haz clic en la primera esquina', keep: 'Haz clic en la primera esquina de la parte que quieres conservar' };
  api.status(edit.tool ? help[edit.tool] + ' · Esc para terminar' : 'Listo');
}

// Lista de tipos de bloque presentes, del más usado al menos usado
// Se cuenta una vez y luego se ajusta con cada cambio (en obras enormes contar tarda)
function countsOf(v) {
  if (!v.counts) { v.counts = new Map(); v.forEach((x, y, z, id) => v.counts.set(id, (v.counts.get(id) || 0) + 1)); }
  return v.counts;
}
// Ajusta las cuentas con los ids de antes y de después, sin volver a leer la obra
function track(v, list, after) {
  const counts = countsOf(v), tally = new Int32Array(v.palette.length);
  let total = v.count();
  for (let i = 0; i < list.length; i += 4) {
    const before = after.before ? after.before[i / 4] : list[i + 3], now = after.before ? list[i + 3] : after.id;
    if (before) { tally[before]--; total--; }
    if (now) { tally[now]++; total++; }
  }
  for (let id = 0; id < tally.length; id++) if (tally[id]) counts.set(id, (counts.get(id) || 0) + tally[id]);
  v.blocks = total;
}
export function blockList() {
  const v = E.vol;
  if (!v) return [];
  const by = new Map();
  for (const [id, n] of countsOf(v)) {
    if (n <= 0) continue;
    const name = v.palette[id].split('[')[0];
    const e = by.get(name) || { name, label: blockLabel(name), count: 0, id };
    e.count += n; by.set(name, e);
  }
  return [...by.values()].sort((a, b) => b.count - a.count);
}

// Guarda los cambios en un arreglo compacto (pueden ser millones de bloques)
function cellList() {
  let a = new Int32Array(4096), n = 0;
  return {
    add(x, y, z, id) { if (n + 4 > a.length) { const b = new Int32Array(a.length * 2); b.set(a); a = b; } a[n++] = x; a[n++] = y; a[n++] = z; a[n++] = id; },
    done: () => a.slice(0, n),
  };
}
async function commit(v, list, newId) {
  if (!list.length) return 0;
  countsOf(v); v.count();
  for (let i = 0; i < list.length; i += 4) v.put(list[i] + v.ox, list[i + 1] + v.oy, list[i + 2] + v.oz, newId);
  history.push(list);
  // no se guarda historial sin límite
  let total = history.reduce((n, h) => n + h.length, 0);
  while (history.length > 1 && (history.length > 40 || total > 4e7)) total -= history.shift().length;
  track(v, list, { id: newId });
  await applyEdit(list);
  api.changed();
  return list.length / 4;
}
// match(x,y,z,id) decide qué cambia; box limita el recorrido
async function change(match, newId = 0, box) {
  const v = E.vol;
  if (busy || !v) return 0;
  busy = true;
  try {
    const cells = cellList();
    const test = (x, y, z, id) => { if (id !== newId && match(x, y, z, id)) cells.add(x, y, z, id); };
    if (box) {
      for (let y = box[1]; y <= box[4]; y++) for (let z = box[2]; z <= box[5]; z++) for (let x = box[0]; x <= box[3]; x++) { const id = v.get(x, y, z); if (id) test(x, y, z, id); }
    } else v.forEach(test);
    return await commit(v, cells.done(), newId);
  } finally { busy = false; }
}
async function place(cell) {
  const v = E.vol, [x, y, z] = cell, id = edit.place || blockList()[0]?.id;
  if (busy || !v || !id) return;
  if (x < 0 || z < 0 || y < 0 || x >= v.sx || z >= v.sz) return api.status('Ahí no se puede: queda fuera de los límites de la obra', true);
  if (y >= v.sy) {
    if (E.builtVol !== v) return api.status('Pon el «Corte por altura» al 100% para construir más arriba', true);
    v.sy = y + 1;
  }
  busy = true;
  try {
    const before = v.get(x, y, z);
    if (before === id) return;
    await commit(v, Int32Array.of(x, y, z, before), id);
    api.status('Bloque puesto · «Deshacer» para volver');
  } finally { busy = false; }
}

export async function undo() {
  const v = E.vol, list = history.pop();
  if (!v || !list || busy) return;
  busy = true;
  try {
    const before = new Int32Array(list.length / 4);
    countsOf(v); v.count();
    for (let i = 0; i < list.length; i += 4) { before[i / 4] = v.get(list[i], list[i + 1], list[i + 2]); v.put(list[i] + v.ox, list[i + 1] + v.oy, list[i + 2] + v.oz, list[i + 3]); }
    track(v, list, { before });
    await applyEdit(list);
    api.changed(); api.status('Cambio deshecho');
  } finally { busy = false; }
}

const removed = n => api.status(n ? `${n.toLocaleString(loc())} bloques cambiados · «Deshacer» para volver` : 'No había nada que quitar ahí');
// Se decide una vez por tipo de bloque, no una vez por bloque
const mask = test => Uint8Array.from(E.vol.palette, s => test(s) ? 1 : 0);
const ofType = name => { const m = mask(s => s.split('[')[0] === name); return (x, y, z, id) => m[id]; };
export const removeType = async name => removed(await change(ofType(name)));
export const replaceType = async (name, newId) => removed(await change(ofType(name), newId));
export const removeTerrain = async () => { const m = mask(isNatural); removed(await change((x, y, z, id) => m[id])); };

const clamp = (v, hi) => Math.max(0, Math.min(hi - 1, v));
function brushBox(c) {
  const r = edit.brush - 1, v = E.vol;
  return [clamp(c[0] - r, v.sx), clamp(c[1] - r, v.sy), clamp(c[2] - r, v.sz), clamp(c[0] + r, v.sx), clamp(c[1] + r, v.sy), clamp(c[2] + r, v.sz)];
}
function areaBox(a, b) {
  return [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.min(a[2], b[2]), Math.max(a[0], b[0]), edit.toTop ? E.vol.sy - 1 : Math.max(a[1], b[1]), Math.max(a[2], b[2])];
}
const boxFor = c => edit.tool === 'brush' ? brushBox(c) : (edit.tool === 'area' || edit.tool === 'keep') && edit.corner ? areaBox(edit.corner, c) : [...c, ...c];

export function hover(ev) {
  if (!edit.tool || busy) return;
  const hit = rayBlock(ev);
  showBoxes(hit ? [boxFor(edit.tool === 'place' ? hit.prev : hit.cell)] : edit.corner ? [[...edit.corner, ...edit.corner]] : []);
}

export async function click(ev) {
  if (!edit.tool || busy) return;
  const hit = rayBlock(ev);
  if (!hit) return;
  const c = hit.cell, t = edit.tool;
  showBoxes([]);
  if (t === 'place') await place(hit.prev);
  else if (t === 'block') removed(await change(() => true, 0, [...c, ...c]));
  else if (t === 'brush') {
    const r = edit.brush - 0.5;
    removed(await change((x, y, z) => (x - c[0]) ** 2 + (y - c[1]) ** 2 + (z - c[2]) ** 2 <= r * r, 0, brushBox(c)));
  } else if (t === 'type') await removeType(E.vol.palette[hit.id].split('[')[0]);
  else if (!edit.corner) {
    edit.corner = c; showBoxes([boxFor(c)]);
    api.status('Ahora haz clic en la esquina opuesta');
  } else {
    const box = areaBox(edit.corner, c);
    edit.corner = null;
    if (t === 'area') removed(await change(() => true, 0, box));
    else removed(await change((x, y, z) => x < box[0] || x > box[3] || y < box[1] || y > box[4] || z < box[2] || z > box[5]));
  }
}
