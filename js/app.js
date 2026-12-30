// Interfaz de UrbanBuilders RenderStudio
import { E, S, initEngine, setVolume, rebuild, setMode, setSky, setView, setProjection, resize, reset, updateLighting, updateGround, updateWater, updateWaterStyle, updateClouds, detectGround, setPlayer, teleport, setWire, refreshPost,
  loadSkyFile, clearCustomSky, restoreScene, addLight, editLight, removeLight, pick, focusAt, saveCamera, loadCamera, getCanvas, keys, cameraMoved } from './engine.js';
import { parseSchematic, zipFiles } from './formats.js';
import { SKIES } from './sky.js';
import { CLOUDS } from './clouds.js';
import { demoVolume } from './demo.js';
import { openWorld, initWorld } from './world.js';
import { openStudio, initPhoto, applyLook, LOOKS } from './photo.js';
import { HELP } from './help.js';
import { HELP_EN } from './help-en.js';
import { initI18n, onLang, getLang, loc } from './i18n.js';
import { edit, initEdit, resetEdit, setTool, blockList, removeType, replaceType, removeTerrain, undo, canUndo, hover, click as editClick } from './edit.js';

const $ = id => document.getElementById(id);
const tick = () => new Promise(r => setTimeout(r, 30));
const h = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };

function status(text, warn) { $('msg').textContent = text; $('msg').className = warn ? 'warn' : ''; }
let onCancel = null;
// Aviso de paciencia para archivos o construcciones muy grandes
let bigFile = false;
function busy(text, p, cancel) {
  const box = $('busy');
  box.hidden = text === null;
  if (text === null) return;
  $('busyText').textContent = text;
  $('busyNote').hidden = !(bigFile || E.vol && E.vol.sx * E.vol.sz > 250000);
  if (p === undefined) $('busyBar').removeAttribute('value'); else $('busyBar').value = p;
  onCancel = cancel || null;
  $('busyCancel').hidden = !cancel;
}
$('busyCancel').onclick = () => { onCancel?.(); $('busyText').textContent = 'Cancelando…'; };

function info() {
  const v = E.vol, b = E.built;
  if (!v || !b) return;
  $('info').textContent = `${v.sx} × ${v.sy} × ${v.sz} · ${v.count().toLocaleString(loc())} bloques · ${b.triangles.toLocaleString(loc())} triángulos · ${E.assets.loaded ? 'texturas del juego' : 'texturas del estudio'}`;
}

/* ───────── Paneles ───────── */
const range = (k, label, min, max, step, then, fmt) => ({ type: 'range', k, label, min, max, step, then, fmt });
const select = (k, label, options, then) => ({ type: 'select', k, label, options, then });
const color = (k, label, then) => ({ type: 'color', k, label, then });
const check = (k, label, then) => ({ type: 'check', k, label, then });
const hint = text => ({ type: 'hint', text });
const custom = build => ({ type: 'custom', build });
const pct = v => Math.round(v * 100) + '%', deg = v => Math.round(v) + '°';
let lightTimer = 0;
const light = () => { clearTimeout(lightTimer); lightTimer = setTimeout(updateLighting, 40); };
const post = () => refreshPost();
const DEFAULTS = { ...S };
let cloudTimer = 0;
const clouds = () => { clearTimeout(cloudTimer); cloudTimer = setTimeout(updateClouds, 60); };
function cloudType() { updateClouds(); renderPanel(); }
const blocks = v => v + ' bloques';
const maxGround = () => Math.max(128, (E.vol?.sy || 0) + 32);
const groundTools = () => {
  const exact = h('input', { type: 'number', id: 'groundExact', value: S.groundLevel, step: 0.5, min: -64, max: maxGround() });
  exact.onchange = () => { S.groundLevel = +exact.value || 0; updateGround(); renderPanel(); };
  return h('div', { className: 'f' }, h('div', { className: 'f line' }, h('label', { htmlFor: 'groundExact', textContent: 'Altura exacta' }), exact),
    h('button', { onclick: () => { S.groundLevel = detectGround(); if (S.ground === 'none') S.ground = 'grass'; updateGround(); renderPanel(); status(`Suelo colocado a la altura ${S.groundLevel}`); } }, 'Igualar al terreno de la obra'));
};

const SWATCH = { dia: ['#3f7fd6', '#bcd9f5'], dorada: ['#4a6bb0', '#ffc27a'], atardecer: ['#2b2c6b', '#ff7a2f'], rosa: ['#53508f', '#ff9bb4'], amanecer: ['#5a80c4', '#ffd0b0'], noche: ['#050a22', '#28386a'], nublado: ['#8b93a2', '#c9ccd2'], tormenta: ['#252b36', '#6c7482'], estudio: ['#d0d0d4', '#55555c'] };
const skyGrid = () => h('div', { className: 'grid three' }, ...Object.entries(SKIES).map(([k, s]) => {
  const sw = h('i'); sw.style.background = `linear-gradient(${SWATCH[k][0]},${SWATCH[k][1]})`;
  return h('button', { className: 'sw' + (S.sky === k ? ' on' : ''), onclick: () => { setSky(k); renderPanel(); } }, sw, s.label);
}));
const skyFile = () => {
  const input = h('input', { type: 'file', accept: '.hdr,.jpg,.jpeg,.png,.webp' });
  input.onchange = async () => {
    const f = input.files[0]; input.value = '';
    if (!f) return;
    try { busy('Cargando tu cielo…'); await tick(); await loadSkyFile(f); status('Cielo propio aplicado'); }
    catch (e) { console.error(e); status('No se pudo leer ese cielo: ' + e.message, true); }
    finally { busy(null); }
  };
  return h('div', { className: 'row' }, h('label', { className: 'btn' }, 'Subir cielo (HDR o imagen)', input), h('button', { onclick: () => { clearCustomSky(); status('Cielo del estudio'); } }, 'Quitar'));
};
const lightList = () => {
  const box = h('div', { className: 'f' });
  const add = h('button', { className: E.placing ? 'on' : 'primary', onclick: () => placing(!E.placing) }, E.placing ? 'Haz clic en un bloque…' : '＋ Poner una luz');
  box.append(add, ...E.userLights.map(l => {
    const c = h('input', { type: 'color', value: l.color, title: 'Color' });
    const p = h('input', { type: 'range', min: 1, max: 400, value: l.power, title: 'Fuerza' });
    c.oninput = p.oninput = () => editLight(l, c.value, +p.value);
    return h('div', { className: 'light' }, c, p, h('button', { title: 'Quitar luz', onclick: () => { removeLight(l); renderPanel(); } }, '✕'));
  }));
  return box;
};
const cams = [];
const camList = () => h('div', { className: 'f' },
  h('button', { onclick: () => { if (cams.length >= 6) cams.shift(); cams.push(saveCamera()); renderPanel(); } }, 'Guardar vista actual'),
  h('div', { className: 'grid three' }, ...cams.map((c, i) => h('button', { onclick: () => { loadCamera(c); renderPanel(); } }, 'Vista ' + (i + 1)))));
const looks = () => h('div', { className: 'grid' }, ...Object.entries(LOOKS).map(([k, l]) => { const b = h('button', { onclick: () => applyLook(k) }, l.label); b.dataset.look = k; return b; }));

const toolButtons = () => h('div', { className: 'grid' }, ...[['place', 'Poner bloque'], ['block', 'Quitar bloque'], ['brush', 'Brocha'], ['type', 'Todos los de un tipo'], ['area', 'Borrar un área'], ['keep', 'Recortar (conservar área)']].map(([t, l]) =>
  h('button', { className: edit.tool === t ? 'on' : '', onclick: () => { placing(false); setTool(t); renderPanel(); } }, l)));
const toolOptions = () => {
  const out = h('output', { textContent: edit.brush });
  const size = h('input', { type: 'range', id: 'brush', min: 1, max: 12, value: edit.brush });
  size.oninput = () => { edit.brush = +size.value; out.textContent = edit.brush; };
  const top = h('input', { type: 'checkbox', id: 'toTop', checked: edit.toTop });
  top.onchange = () => { edit.toTop = top.checked; };
  blockCache ||= blockList();
  const pickBlock = h('select', { id: 'placeBlock' }, ...blockCache.map(b => new Option(b.label, b.id)));
  if (edit.place) pickBlock.value = edit.place;
  pickBlock.onchange = () => { edit.place = +pickBlock.value; };
  return h('div', { className: 'f' }, h('label', { className: 't', htmlFor: 'placeBlock', textContent: 'Bloque para poner' }), pickBlock,
    h('label', { className: 't', htmlFor: 'brush' }, 'Tamaño de la brocha', out), size,
    h('div', { className: 'f line' }, h('label', { htmlFor: 'toTop', textContent: 'Las áreas llegan hasta arriba' }), top));
};
const editActions = () => h('div', { className: 'f' },
  h('button', { disabled: !canUndo(), onclick: () => undo() }, 'Deshacer (Ctrl+Z)'),
  h('button', { onclick: () => removeTerrain() }, 'Quitar terreno natural'));
let blockCache = null, blockFilter = '';
const blocksPanel = () => {
  blockCache ||= blockList();
  const box = h('div', { className: 'f' }), list = h('div', { className: 'blocks' });
  const search = h('input', { type: 'text', placeholder: 'Buscar bloque (en inglés)…', value: blockFilter });
  const fill = () => {
    const q = blockFilter.trim().toLowerCase();
    const found = blockCache.filter(b => b.label.includes(q));
    list.replaceChildren(...found.slice(0, 60).map(b => {
      const swap = h('select', { title: 'Cambiar por otro bloque de la obra' }, new Option('Cambiar…', ''), ...blockCache.filter(o => o !== b).map(o => new Option(o.label, o.id)));
      swap.onchange = () => { if (swap.value) replaceType(b.name, +swap.value); };
      return h('div', { className: 'block' }, h('span', {}, b.label, h('small', { textContent: b.count.toLocaleString(loc()) })), swap, h('button', { title: 'Quitar todos', onclick: () => removeType(b.name) }, '✕'));
    }));
    if (found.length > 60) list.append(h('p', { className: 'hint', textContent: `Hay ${found.length - 60} tipos más: usa el buscador.` }));
  };
  search.oninput = () => { blockFilter = search.value; fill(); };
  fill();
  box.append(search, list);
  return box;
};

const cloudShuffle = () => h('button', { onclick: () => { S.cloudSeed = (S.cloudSeed + 1) % 50; updateClouds(); } }, 'Otras formas');
const TABS = [
  { id: 'cielo', label: 'Cielo', icon: 'sun', title: 'Cielo y sol', desc: 'El ambiente y la dirección de la luz de tu render.', cards: [
    ['Ambientes', custom(skyGrid)],
    ['Sol', range('az', 'Giro del sol', -180, 180, 1, light, deg), range('el', 'Altura del sol', 2, 90, 1, light, deg), range('sunPower', 'Fuerza del sol', 0, 8, 0.1, light), color('sunColor', 'Color del sol', light), range('softness', 'Suavidad de sombra', 0, 8, 0.25, light)],
    ['Atmósfera', range('skyPower', 'Luz del cielo', 0, 2.5, 0.05, light, pct), range('fog', 'Niebla', 0, 1, 0.02, light, pct)],
    ['Tu propio cielo', custom(skyFile), range('skyTurn', 'Giro del cielo', -180, 180, 1, light, deg)],
  ] },
  { id: 'editar', label: 'Editar', icon: 'edit', title: 'Editar obra', desc: 'Quita o cambia bloques sin tocar tu archivo original.', cards: [
    ['Poner y quitar', custom(toolButtons), custom(toolOptions), hint('Arrastrar sigue girando la cámara; solo un clic pone o quita.')],
    ['Acciones', custom(editActions)],
    ['Bloques de la obra', custom(blocksPanel)],
  ] },
  { id: 'luces', label: 'Luces', icon: 'bulb', title: 'Luces', desc: 'Bloques luminosos y luces puestas por ti.', cards: [
    ['Bloques luminosos', range('glow', 'Brillo de bloques', 0, 12, 0.25, light), hint('Antorchas, faroles, piedra luminosa, lámparas y lava.')],
    ['Mis luces', custom(lightList), hint('La esfera marca la posición y no sale en la foto.')],
  ] },
  { id: 'camara', label: 'Cámara', icon: 'cam', title: 'Cámara', desc: 'Encuadre, lente y enfoque.', cards: [
    ['Composición', select('aspect', 'Encuadre', [['16:9', 'Panorámica 16:9'], ['21:9', 'Cine 21:9'], ['4:3', 'Clásica 4:3'], ['1:1', 'Cuadrada 1:1'], ['4:5', 'Retrato 4:5'], ['9:16', 'Historia 9:16'], ['view', 'Como la vista']], resize), check('thirds', 'Guía de tercios', resize)],
    ['Lente', select('projection', 'Proyección', [['persp', 'Perspectiva'], ['ortho', 'Ortográfica']], setProjection), range('lens', 'Distancia focal', 14, 200, 1, resize, v => v + ' mm'), range('aperture', 'Desenfoque', 0, 1, 0.02, cameraMoved, pct), hint('Doble clic sobre un bloque para enfocarlo.')],
    ['Vistas guardadas', custom(camList)],
  ] },
  { id: 'imagen', label: 'Imagen', icon: 'img', title: 'Imagen y calidad', desc: 'Revelado de color y calidad de la vista previa.', cards: [
    ['Estilos', custom(looks)],
    ['Color', select('tone', 'Tono', [[1, 'Natural'], [2, 'Cine'], [3, 'Suave']], post), range('exposure', 'Exposición', 0.3, 2.5, 0.02, post), range('contrast', 'Contraste', 0.7, 1.4, 0.01, post), range('saturation', 'Saturación', 0, 1.8, 0.02, post), range('warmth', 'Calidez', -1, 1, 0.05, post)],
    ['Efectos', range('bloom', 'Resplandor', 0, 1, 0.02, post, pct), range('vignette', 'Viñeta', 0, 0.8, 0.02, post, pct)],
    ['Calidad EEVEE', range('eeveeSamples', 'Muestras', 1, 128, 1, reset)],
    ['Calidad Cycles', range('cycSamples', 'Muestras', 16, 1024, 16, post), range('bounces', 'Rebotes de luz', 1, 8, 1, cameraMoved), range('denoise', 'Filtro de ruido', 0, 1, 0.05, post, pct)],
  ] },
  { id: 'escena', label: 'Escena', icon: 'scene', title: 'Escena', desc: 'Suelo, fondo, agua y recortes.', cards: [
    ['Entorno', select('ground', 'Suelo', [['none', 'Sin suelo'], ['grass', 'Pradera'], ['sand', 'Desierto'], ['snow', 'Nieve'], ['ocean', 'Océano'], ['studio', 'Estudio claro'], ['dark', 'Estudio oscuro']], updateGround), range('groundLevel', 'Altura del suelo', -64, maxGround, 0.5, updateGround), custom(groundTools), select('background', 'Fondo', [['sky', 'Cielo'], ['color', 'Color liso'], ['transparent', 'Transparente']], light), color('bgColor', 'Color de fondo', light)],
    ['Nubes', range('clouds', 'Nubes realistas en el cielo', 0, 1, 0.05, light, pct), select('cloudType', 'Nubes 3D de Minecraft', [['none', 'Sin nubes'], ...Object.entries(CLOUDS).map(([k, c]) => [k, c.label])], cloudType), select('cloudPlace', 'Posición', [['around', 'Alrededor (no tapan)'], ['over', 'Superpuestas']], clouds),
      range('cloudHeight', 'Altura sobre la obra', -300, 300, 2, clouds, blocks), range('cloudAmount', 'Cantidad', 0.05, 1, 0.05, clouds, pct), range('cloudOpacity', 'Opacidad', 0.1, 1, 0.05, clouds, pct)],
    ['Forma de las nubes', range('cloudSize', 'Tamaño', 0.3, 3, 0.1, clouds, pct), range('cloudThick', 'Grosor', 0.3, 3, 0.1, clouds, pct), range('cloudX', 'Mover este / oeste', -600, 600, 4, clouds, blocks), range('cloudZ', 'Mover norte / sur', -600, 600, 4, clouds, blocks), color('cloudColor', 'Color', clouds), custom(cloudShuffle), hint('Con «Superpuestas» las nubes pasan por encima (o a través) de la obra. La altura en negativo las baja.')],
    ['Agua', select('waterStyle', 'Estilo', [['real', 'Realista'], ['mc', 'Minecraft']], updateWaterStyle), color('waterColor', 'Color del agua', updateWater), range('waves', 'Oleaje (realista)', 0, 1, 0.05, updateWater, pct)],
    ['Construcción', range('cut', 'Corte por altura', 1, 100, 1, null, v => v + '%'), check('wire', 'Ver malla (alambre)', setWire)],
  ] },
];
let tab = 'cielo';
function control(c) {
  if (c.type === 'custom') return c.build();
  if (c.type === 'hint') return h('p', { className: 'hint', textContent: c.text });
  const id = 'c_' + c.k;
  if (c.type === 'range') {
    const show = v => c.fmt ? c.fmt(v) : String(Math.round(v * 100) / 100);
    const input = h('input', { type: 'range', id, min: c.min, max: typeof c.max === 'function' ? c.max() : c.max, step: c.step, value: S[c.k] });
    const out = h('output', { textContent: show(S[c.k]) });
    const apply = () => { S[c.k] = +input.value; out.textContent = show(S[c.k]); c.then?.(); };
    input.oninput = apply;
    if (c.k === 'cut') input.onchange = () => load(() => rebuild(false));
    const label = h('label', { className: 't', htmlFor: id, title: 'Doble clic para restablecer' }, c.label, out);
    label.ondblclick = () => { input.value = DEFAULTS[c.k]; apply(); input.dispatchEvent(new Event('change')); };
    return h('div', { className: 'f' }, label, input);
  }
  let input;
  if (c.type === 'select') {
    input = h('select', { id }, ...c.options.map(([v, l]) => new Option(l, v)));
    input.value = S[c.k];
    input.onchange = () => { S[c.k] = typeof DEFAULTS[c.k] === 'number' ? +input.value : input.value; c.then(); };
  } else if (c.type === 'color') {
    input = h('input', { type: 'color', id, value: S[c.k] });
    input.oninput = () => { S[c.k] = input.value; c.then(); };
  } else {
    input = h('input', { type: 'checkbox', id, checked: S[c.k] });
    input.onchange = () => { S[c.k] = input.checked; c.then(); };
  }
  return h('div', { className: 'f line' }, h('label', { htmlFor: id, textContent: c.label }), input);
}
function renderPanel() {
  const t = TABS.find(x => x.id === tab), top = $('panel').scrollTop, same = $('panel').dataset.tab === tab;
  $('panel').dataset.tab = tab;
  $('panel').replaceChildren(
    h('div', { className: 'ph' }, h('h2', { textContent: t.title }), h('button', { textContent: '?', title: 'Ayuda de este apartado', onclick: () => openHelp(tab) })),
    h('p', { className: 'desc', textContent: t.desc }),
    ...t.cards.map(([title, ...items]) => h('section', { className: 'card' }, h('h3', { textContent: title }), ...items.map(control))));
  $('panel').scrollTop = same ? top : 0;
  for (const b of $('tabs').children) b.classList.toggle('on', b.dataset.tab === tab);
}
for (const t of TABS) {
  const b = h('button', { onclick: () => { if (t.id !== 'editar' && edit.tool) setTool(edit.tool); if (t.id === 'editar') blockCache = null; tab = t.id; renderPanel(); } });
  b.dataset.tab = t.id;
  b.innerHTML = `<svg class="i"><use href="#i-${t.icon}"/></svg>${t.label}`; // texto fijo de la app
  $('tabs').append(b);
}

/* ───────── Ayuda ───────── */
function openHelp(id = 'inicio') {
  const help = getLang() === 'en' ? HELP_EN : HELP, entry = help.find(x => x[0] === id) || help[0];
  helpTopic = entry[0];
  $('helpBody').innerHTML = `<h3>${entry[1]}</h3>${entry[2]}`; // contenido fijo de la app
  $('helpBody').scrollTop = 0;
  for (const b of $('helpNav').children) b.classList.toggle('on', b.dataset.id === entry[0]);
  if (!$('help').open) $('help').showModal();
}
let helpTopic = 'inicio';
// la ayuda tiene su propio texto en cada idioma: el traductor no la toca
$('helpNav').dataset.noI18n = $('helpBody').dataset.noI18n = '';
function helpNav() {
  $('helpNav').replaceChildren(...(getLang() === 'en' ? HELP_EN : HELP).map(([id, title]) => { const b = h('button', { textContent: title, className: id === helpTopic ? 'on' : '', onclick: () => openHelp(id) }); b.dataset.id = id; return b; }));
}
helpNav();
$('helpClose').onclick = () => $('help').close();

/* ───────── Archivos ───────── */
async function load(job) {
  E.updating++;
  try {
    await job(); info();
    const b = E.built;
    status(b?.huge ? 'Obra enorme cargada completa. Usa EEVEE; Cycles no está disponible en este tamaño.' : 'Listo', !!b?.huge);
    return true;
  }
  catch (e) {
    console.error(e);
    const memory = e instanceof RangeError || /allocation|memory/i.test(e.message);
    status(memory ? 'No hay memoria suficiente para esta construcción. Cierra otras pestañas o súbela en partes.' : e.message, true);
    return false;
  } finally { bigFile = false; E.updating--; reset(); busy(null); }
}
function enter() {
  if (!E.home) return;
  E.home = false;
  const home = $('home');
  home.classList.add('out');
  document.body.classList.remove('en-inicio');
  clearTimeout(homeTimer);
  // primero empieza el fundido y después se prepara la vista, para que no se note el cambio
  requestAnimationFrame(() => requestAnimationFrame(() => { resize(); setView('iso'); }));
  homeTimer = setTimeout(() => { home.hidden = true; }, 380);
}
let homeTimer = 0;
function goHome() { clearTimeout(homeTimer); E.home = true; $('home').hidden = false; $('home').classList.remove('out'); document.body.classList.add('en-inicio'); }
async function useVolume(v) {
  enter();
  cams.length = 0;
  resetEdit();
  await setVolume(v);
  blockCache = null; info(); renderPanel();
}
const bytes = async f => new Uint8Array(await f.arrayBuffer());
async function openFiles(list) {
  if (!list.length) return;
  const first = list[0], name = first.name.toLowerCase();
  for (const d of document.querySelectorAll('dialog[open]')) d.close();
  // los esquemas van comprimidos: a partir de 1 MB ya son muchos bloques
  bigFile = !name.endsWith('.jar') && list.reduce((n, f) => n + f.size, 0) > (/\.(mca|zip)$/.test(name) ? 4e7 : 1e6);
  await load(async () => {
    if (list.some(f => /\.mca$/i.test(f.name))) {
      enter();
      const files = list.filter(f => /\.mca$/i.test(f.name)).map(f => ({ path: f.webkitRelativePath || 'region/' + f.name, read: () => bytes(f) }));
      return openWorld(files);
    }
    if (name.endsWith('.jar')) return packs(list);
    busy('Leyendo ' + first.name + '…'); await tick();
    if (name.endsWith('.zip')) {
      const files = zipFiles(await bytes(first));
      if (!files.length) return packs(list);
      enter(); return openWorld(files);
    }
    const v = await parseSchematic(first, p => busy('Leyendo ' + first.name + '…', p));
    await useVolume(v);
  });
}
async function packs(list) {
  busy('Cargando texturas…'); await tick();
  for (const f of list) E.assets.load(await bytes(f));
  await rebuild(false);
}
const take = input => { const l = [...input.files]; input.value = ''; return l; };
for (const i of document.querySelectorAll('.fSchem')) i.onchange = () => openFiles(take(i));
$('fDir').onchange = e => { const l = take(e.target); $('worldPick').close(); if (!l.some(f => /\.mca$/i.test(f.name))) return status('Esa carpeta no parece un mundo: no tiene archivos .mca', true), alertBox('Esa carpeta no tiene archivos de región (.mca). Elige la carpeta principal del mundo.'); openFiles(l); };
$('fZip').onchange = e => openFiles(take(e.target));
$('fPack').onchange = e => { const l = take(e.target); if (l.length) load(() => packs(l)); };
function alertBox(text) { busy(text, 0, () => busy(null)); $('busyCancel').textContent = 'Entendido'; $('busyCancel').addEventListener('click', () => { busy(null); $('busyCancel').textContent = 'Cancelar'; }, { once: true }); }
let dragDepth = 0;
addEventListener('dragenter', e => { e.preventDefault(); dragDepth++; if (!E.home) $('drop').hidden = false; });
addEventListener('dragover', e => e.preventDefault());
addEventListener('dragleave', () => { if (--dragDepth <= 0) $('drop').hidden = true; });
addEventListener('drop', e => { e.preventDefault(); dragDepth = 0; $('drop').hidden = true; openFiles([...e.dataTransfer.files]); });

/* ───────── Vista y teclado ───────── */
function placing(on) { if (on && edit.tool) setTool(edit.tool); E.placing = on; renderPanel(); status(on ? 'Haz clic sobre un bloque para poner la luz' : 'Listo'); }
function markMode() { for (const b of $('modes').children) b.classList.toggle('on', b.dataset.mode === S.mode); }
function mode(m) { if (!E.built) return; setMode(m); markMode(); }
$('modes').onclick = e => { const m = e.target.dataset.mode; if (m) mode(m); };
$('tools').onclick = e => { const v = e.target.dataset.v; if (v === 'player') setPlayer(!E.player); else if (v) setView(v); };
E.onPlayer = on => {
  $('tools').querySelector('[data-v=player]').classList.toggle('on', on);
  $('pad').hidden = !on; keys.clear(); renderPanel();
  status(on ? 'Modo jugador: arrastra para mirar, camina con WASD (Espacio sube, Q baja) y haz doble clic para ir a un bloque' : 'Listo');
};
// flechas en pantalla: se mantienen pulsadas
for (const b of $('pad').querySelectorAll('[data-key]')) {
  b.onpointerdown = e => { e.preventDefault(); b.setPointerCapture(e.pointerId); keys.add(b.dataset.key); };
  b.onpointerup = b.onpointercancel = b.onlostpointercapture = () => keys.delete(b.dataset.key);
}
$('brand').onclick = goHome;
$('bEnter').onclick = enter;
$('bPhoto').onclick = () => openStudio();
for (const b of document.querySelectorAll('.openHelp')) b.onclick = () => openHelp();
for (const b of document.querySelectorAll('.openWorld')) b.onclick = () => $('worldPick').showModal();
$('wpClose').onclick = () => $('worldPick').close();
addEventListener('keydown', e => {
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z' && !E.home && !e.target.matches?.('input[type=text]') && !document.querySelector('dialog[open]')) { e.preventDefault(); undo(); return; }
  if (e.target.matches?.('input[type=text],input[type=number],select') || document.querySelector('dialog[open]') || e.ctrlKey || e.metaKey || E.home || E.busy) return;
  const k = e.key.toLowerCase();
  if (k === ' ' && E.player) { e.preventDefault(); keys.add('e'); }
  else if (k === 'escape' && E.player && !E.placing && !edit.tool) setPlayer(false);
  else if (k.length === 1 && 'wasdqe'.includes(k) || k === 'shift') keys.add(k);
  else if (k.length === 1 && '1234'.includes(k)) mode(['solid', 'material', 'eevee', 'cycles'][+k - 1]);
  else if (k === 'f') setView('fit');
  else if (k === 'p') openStudio();
  else if (k === 'h') openHelp();
  else if (k === 'escape' && E.placing) placing(false);
  else if (k === 'escape' && edit.tool) { setTool(edit.tool); renderPanel(); }
});
addEventListener('keyup', e => { keys.delete(e.key === ' ' ? 'e' : e.key.toLowerCase()); if (e.key === 'Shift') keys.clear(); });
addEventListener('blur', () => keys.clear());

/* ───────── Arranque ───────── */
const embers = h('div', { className: 'embers' });
$('home').append(embers);
for (let i = 0; i < 18; i++) {
  const s = h('i', { className: 'ember' });
  s.style.left = (i * 5.7 + 2) % 100 + '%'; s.style.animationDelay = -(i * 1.9) % 11 + 's'; s.style.animationDuration = 9 + (i % 5) + 's';
  embers.append(s);
}
// las fuentes deben estar listas antes de dibujarlas en las láminas
for (const f of ['16px Pixel', '700 16px Montserrat', '800 16px Montserrat']) document.fonts.load(f);
E.onBusy = (t, p) => { if (t === null) { if (!E.busy) busy(null); } else if (!E.busy && !E.home) busy(t, p); };
E.onStatus = status;
E.onMode = markMode;
let lastSample = null;
E.onSamples = t => { if (t === lastSample) return; lastSample = t; $('samples').hidden = !t; if (t) $('samples').textContent = t; };
E.onFrame = f => {
  const el = $('frame');
  el.hidden = S.aspect === 'view' || E.home;
  Object.assign(el.style, { left: f.x + 'px', top: f.y + 'px', width: f.w + 'px', height: f.h + 'px' });
  el.classList.toggle('thirds', S.thirds);
};

try {
  const renderer = initEngine($('view'));
  const canvas = renderer.domElement;
  let down = null;
  canvas.addEventListener('pointerdown', e => { down = [e.clientX, e.clientY]; });
  canvas.addEventListener('pointerup', e => {
    if (!down || e.button !== 0 || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 6) return;
    if (edit.tool) return void editClick(e);
    if (!E.placing) return;
    const hit = pick(e);
    if (!hit) return;
    addLight(hit.point.clone().addScaledVector(hit.face.normal.clone().transformDirection(hit.object.matrixWorld), 0.8));
    placing(false);
  });
  canvas.addEventListener('pointermove', e => { if (!e.buttons) hover(e); });
  canvas.addEventListener('dblclick', e => { if (edit.tool) return; if (E.player) return teleport(e); const hit = pick(e); if (hit) { focusAt(hit.distance); status(`Enfoque a ${hit.distance.toFixed(1)} bloques`); } });
  canvas.addEventListener('webglcontextlost', e => {
    e.preventDefault();
    status('La tarjeta gráfica se llenó. Recuperando…', true);
  });
  canvas.addEventListener('webglcontextrestored', () => setTimeout(() => { if (!E.busy) { restoreScene(); markMode(); } status('Tarjeta gráfica recuperada. Si vuelve a pasar, cierra otras pestañas.', true); }, 200));
  initEdit({ status, changed: () => { blockCache = null; info(); renderPanel(); } });
  initWorld({ busy, status, setVolume: useVolume });
  initPhoto({ busy, status, frameChanged: () => { resize(); renderPanel(); }, syncControls: () => renderPanel() });
  // el cielo inicial se toma del ambiente
  renderPanel(); markMode();
  E.vol = demoVolume();
  setSky(S.sky); renderPanel();
  setVolume(E.vol).then(() => { info(); status('Obra de ejemplo. Sube la tuya cuando quieras.'); });
} catch (e) {
  console.error(e);
  const lead = $('home').querySelector('.lead');
  lead.textContent = e.noWebGL
    ? 'El navegador tiene bloqueados los gráficos 3D en este momento. Ciérralo por completo (todas las ventanas), vuelve a abrirlo y pulsa Reintentar.'
    : 'Algo falló al abrir el estudio: ' + e.message;
  $('bEnter').replaceWith(h('button', { className: 'primary', onclick: () => location.reload() }, 'Reintentar'));
}
onLang(() => {
  helpNav();
  if ($('help').open) openHelp(helpTopic);
  info();
});
initI18n();
window.__ub = { E, S, openFiles };
