// Estudio de fotos: formatos, estilos, lámina con marca, varios ángulos y video 360°
import { E, S, renderImage, session, setView, orbit, maxSide, aspectOf, getCanvas, refreshPost, tick } from './engine.js';
import { tr } from './i18n.js';

const $ = id => document.getElementById(id);
export const LOOKS = {
  natural: { label: 'Natural', p: { tone: 1, exposure: 1, contrast: 1.04, saturation: 1.08, warmth: 0, bloom: 0.18, vignette: 0.18, mono: 0 } },
  cine: { label: 'Cinemático', p: { tone: 2, exposure: 1.05, contrast: 1.1, saturation: 1, warmth: 0.15, bloom: 0.3, vignette: 0.38, mono: 0 } },
  dorado: { label: 'Dorado', p: { tone: 1, exposure: 1.06, contrast: 1.05, saturation: 1.15, warmth: 0.6, bloom: 0.34, vignette: 0.24, mono: 0 } },
  frio: { label: 'Invierno', p: { tone: 1, exposure: 1.02, contrast: 1.07, saturation: 0.92, warmth: -0.6, bloom: 0.22, vignette: 0.24, mono: 0 } },
  vivo: { label: 'Vívido', p: { tone: 1, exposure: 1.05, contrast: 1.1, saturation: 1.42, warmth: 0.05, bloom: 0.16, vignette: 0.12, mono: 0 } },
  suave: { label: 'Ensueño', p: { tone: 3, exposure: 1.18, contrast: 0.96, saturation: 1.05, warmth: 0.2, bloom: 0.55, vignette: 0.14, mono: 0 } },
  drama: { label: 'Dramático', p: { tone: 2, exposure: 0.9, contrast: 1.24, saturation: 0.82, warmth: 0, bloom: 0.2, vignette: 0.5, mono: 0 } },
  bn: { label: 'Blanco y negro', p: { tone: 2, exposure: 1.05, contrast: 1.18, saturation: 0, warmth: 0, bloom: 0.2, vignette: 0.36, mono: 1 } },
};
const FORMATS = [['16:9', 'Panorámica 16:9'], ['21:9', 'Cine 21:9'], ['4:3', 'Clásica 4:3'], ['1:1', 'Cuadrada'], ['4:5', 'Retrato 4:5'], ['9:16', 'Historia 9:16'], ['view', 'Como la vista']];
const SIZES = [[1920, 'Full HD'], [2560, '2K'], [3840, '4K'], [5120, '5K'], [7680, '8K']];
const QUALITY = { eevee: [[16, 'Rápida'], [48, 'Buena'], [96, 'Alta'], [192, 'Máxima']], cycles: [[48, 'Borrador'], [128, 'Buena'], [256, 'Alta'], [768, 'Máxima']] };
const opt = { engine: 'eevee', size: 2560, quality: 1, shot: 'single', finish: 'clean', type: 'png', look: 'natural' };
let api, result = null, cancel = false, logo;

export function applyLook(k) {
  opt.look = k;
  Object.assign(S, LOOKS[k].p);
  api.syncControls(); refreshPost();
  for (const b of document.querySelectorAll('[data-look]')) b.classList.toggle('on', b.dataset.look === k);
}

function chips(el, items, get, set) {
  el.replaceChildren(...items.map(([v, label]) => {
    const b = document.createElement('button');
    b.type = 'button'; b.textContent = label; b.dataset.v = v;
    b.classList.toggle('on', String(get()) === String(v));
    b.onclick = () => { set(v); for (const c of el.children) c.classList.toggle('on', c === b); update(); };
    return b;
  }));
}
function dims(longSide = opt.size) {
  const c = getCanvas(), a = aspectOf(S.aspect, c.width / c.height);
  const long = Math.min(longSide, maxSide());
  const even = v => Math.max(2, Math.round(v / 2) * 2);
  return a >= 1 ? [even(long), even(long / a)] : [even(long * a), even(long)];
}
function update() {
  const [w, h] = opt.shot === 'video' ? dims(Math.min(opt.size, 1920)) : dims();
  const video = opt.shot === 'video';
  $('phEngineRow').hidden = video; $('phTypeRow').hidden = video; $('phFinishRow').hidden = video || opt.shot === 'sheet';
  const notes = {
    single: `Una imagen de ${w} × ${h} px con el encuadre que ves.`,
    angles: `Cuatro imágenes de ${w} × ${h} px girando alrededor de la obra, en un archivo ZIP.`,
    sheet: `Una lámina de presentación con cuatro vistas (actual, frente, lado y planta).`,
    video: `Video MP4 de 6 segundos girando 360°, ${w} × ${h} px, renderizado con EEVEE.`,
  };
  $('phNote').textContent = notes[opt.shot] + (opt.engine === 'cycles' && !video && opt.size > 2560 ? ' En Cycles, 4K o más puede tardar varios minutos.' : '');
}
export function openStudio() {
  if (!E.built) return;
  opt.engine = S.mode === 'cycles' && !E.built?.huge ? 'cycles' : 'eevee';
  chips($('phShot'), [['single', 'Foto'], ['angles', '4 ángulos'], ['sheet', 'Lámina técnica'], ['video', 'Video 360°']], () => opt.shot, v => opt.shot = v);
  chips($('phFormat'), FORMATS, () => S.aspect, v => { S.aspect = v; api.frameChanged(); });
  chips($('phSize'), SIZES.filter(s => s[0] <= maxSide()), () => opt.size, v => opt.size = +v);
  chips($('phEngine'), [['eevee', 'EEVEE (rápido)'], ['cycles', 'Cycles (realista)']], () => opt.engine, v => { opt.engine = v; quality(); });
  chips($('phLook'), Object.entries(LOOKS).map(([k, l]) => [k, l.label]), () => opt.look, applyLook);
  chips($('phFinish'), [['clean', 'Limpia'], ['mark', 'Con logo'], ['poster', 'Póster UrbanBuilders']], () => opt.finish, v => opt.finish = v);
  chips($('phType'), [['png', 'PNG (máxima calidad)'], ['jpg', 'JPG (liviana)']], () => opt.type, v => opt.type = v);
  const quality = () => chips($('phQuality'), QUALITY[opt.engine].map((q, i) => [i, q[1]]), () => opt.quality, v => opt.quality = +v);
  quality(); update();
  $('studio').showModal();
}

function decorate(src, finish, title) {
  if (finish === 'clean') return src;
  const w = src.width, h = src.height, u = Math.min(w, h) / 100;
  const c = document.createElement('canvas');
  const band = finish === 'poster' ? Math.round(u * 15) : 0, m = finish === 'poster' ? Math.round(u * 3.5) : 0;
  c.width = w + m * 2; c.height = h + m + band;
  const g = c.getContext('2d');
  if (finish === 'poster') {
    g.fillStyle = '#15120e'; g.fillRect(0, 0, c.width, c.height);
    g.drawImage(src, m, m);
    const grad = g.createLinearGradient(0, 0, c.width, 0);
    grad.addColorStop(0, '#ffc805'); grad.addColorStop(1, '#f46001');
    g.fillStyle = grad; g.fillRect(m, h + m + u * 0.9, w, Math.max(2, u * 0.45));
    const s = u * 9, y = h + m + band / 2 + u * 0.7;
    g.drawImage(logo, m, y - s / 2, s, s);
    g.textBaseline = 'middle'; g.fillStyle = '#fff';
    g.font = `400 ${u * 3.4}px Pixel, monospace`;
    g.fillText(title || tr('Mi construcción'), m + s + u * 2, y - u * 1.8, w * 0.6);
    g.fillStyle = grad; g.font = `700 ${u * 2.5}px Montserrat, system-ui, sans-serif`;
    g.fillText('UrbanBuilders · RenderStudio', m + s + u * 2, y + u * 2.8, w * 0.6);
  } else {
    g.drawImage(src, 0, 0);
    const s = u * 9, pad = u * 2.5;
    g.shadowColor = 'rgba(0,0,0,.55)'; g.shadowBlur = u * 1.5;
    g.drawImage(logo, w - s - pad, h - s - pad, s, s);
    g.fillStyle = '#fff'; g.font = `800 ${u * 2.8}px Montserrat, system-ui, sans-serif`; g.textAlign = 'right'; g.textBaseline = 'middle';
    g.fillText('UrbanBuilders', w - s - pad - u, h - s / 2 - pad);
  }
  return c;
}
const toBlob = (canvas, type) => new Promise((res, rej) => {
  let src = canvas;
  if (type === 'jpg') { src = document.createElement('canvas'); src.width = canvas.width; src.height = canvas.height; const g = src.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, src.width, src.height); g.drawImage(canvas, 0, 0); }
  src.toBlob(b => b ? res(b) : rej(new Error('el navegador no pudo crear la imagen; prueba una resolución menor')), type === 'jpg' ? 'image/jpeg' : 'image/png', 0.95);
});
const stamp = () => new Date().toISOString().slice(0, 19).replace(/[-:T]/g, '');

async function run() {
  const title = $('phTitle').value.trim(), spp = QUALITY[opt.engine][opt.quality][0];
  const slug = (title || 'construccion').replace(/[^\p{L}\p{N}]+/gu, '_').slice(0, 40);
  $('studio').close();
  cancel = false;
  const started = performance.now();
  const progress = (base, span, label) => (p, text) => api.busy(`${label}${text}`, base + p * span, () => cancel = true);
  try {
    await session(async () => {
      api.busy('Preparando…', 0, () => cancel = true); await tick();
      const cancelled = () => cancel;
      if (opt.shot === 'video') return video(slug);
      const [w, h] = dims();
      const render = (rw, rh, base, span, label) => renderImage({ w: rw, h: rh, engine: opt.engine, samples: spp, onProgress: progress(base, span, label), cancelled });
      if (opt.shot === 'single') {
        const img = await render(w, h, 0, 1, '');
        if (!img) return;
        const out = decorate(img, opt.finish, title);
        result = { blob: await toBlob(out, opt.type), name: `${slug}_${out.width}x${out.height}_${stamp()}.${opt.type}`, info: `${out.width} × ${out.height} px` };
      } else if (opt.shot === 'angles') {
        const files = {};
        for (let i = 0; i < 4; i++) {
          if (i) orbit(Math.PI / 2);
          const img = await render(w, h, i / 4, 0.25, `Ángulo ${i + 1}/4 · `);
          if (!img) return;
          files[`${slug}_angulo_${i + 1}.${opt.type}`] = new Uint8Array(await (await toBlob(decorate(img, opt.finish, title), opt.type)).arrayBuffer());
        }
        const { zipSync } = await import('fflate');
        result = { blob: new Blob([zipSync(files, { level: 0 })]), name: `${slug}_4_angulos_${stamp()}.zip`, info: '4 imágenes en un ZIP', preview: files[Object.keys(files)[0]] };
      } else {
        const shots = [], tw = Math.round(w / 2 / 2) * 2, th = Math.round(h / 2 / 2) * 2;
        const views = [['Perspectiva', null], ['Frente', 'front'], ['Lado', 'side'], ['Planta', 'top']];
        for (let i = 0; i < 4; i++) {
          const keep = S.aspect, lens = S.lens;
          // en modo jugador, las vistas exteriores usan una lente normal y no la gran angular
          if (views[i][1]) { if (E.player) S.lens = 45; setView(views[i][1]); }
          S.aspect = keep;
          const img = await render(tw, th, i / 4, 0.25, `${views[i][0]} · `);
          S.lens = lens;
          if (!img) return;
          shots.push(img);
        }
        const sheet = document.createElement('canvas'); sheet.width = tw * 2; sheet.height = th * 2;
        const g = sheet.getContext('2d');
        shots.forEach((img, i) => {
          const x = (i % 2) * tw, y = (i >> 1) * th, u = th / 100;
          g.drawImage(img, x, y);
          g.fillStyle = 'rgba(16,13,9,.75)'; g.fillRect(x + u * 2, y + u * 2, u * 22, u * 6);
          g.fillStyle = '#ffc21a'; g.font = `700 ${u * 3.4}px Montserrat, system-ui`; g.textBaseline = 'middle'; g.fillText(tr(views[i][0]), x + u * 3.5, y + u * 5.1);
          g.strokeStyle = '#15120e'; g.lineWidth = u; g.strokeRect(x, y, tw, th);
        });
        const d = E.vol, out = decorate(sheet, 'poster', `${title || tr('Lámina de obra')} — ${d.sx} × ${d.sy} × ${d.sz}`);
        result = { blob: await toBlob(out, opt.type), name: `${slug}_lamina_${stamp()}.${opt.type}`, info: `${out.width} × ${out.height} px` };
      }
    });
    api.busy(null);
    if (result && !cancel) showResult((performance.now() - started) / 1000);
  } catch (e) {
    console.error(e); api.busy(null); api.status('No se pudo exportar: ' + e.message, true);
  }
}

async function video(slug) {
  if (!window.VideoEncoder) throw new Error('este navegador no puede crear video. Usa Chrome o Edge actualizados.');
  const [w, h] = dims(Math.min(opt.size, 1920));
  let codec;
  for (const [c, mux] of [['avc1.640032', 'avc'], ['vp09.00.40.08', 'vp9']]) {
    const s = await VideoEncoder.isConfigSupported({ codec: c, width: w, height: h, bitrate: 14e6, framerate: 30 });
    if (s.supported) { codec = [c, mux]; break; }
  }
  if (!codec) throw new Error('este equipo no puede codificar video en esa resolución');
  const { Muxer, ArrayBufferTarget } = await import('mp4-muxer');
  const muxer = new Muxer({ target: new ArrayBufferTarget(), video: { codec: codec[1], width: w, height: h }, fastStart: 'in-memory' });
  let failed = null;
  const enc = new VideoEncoder({ output: (chunk, meta) => muxer.addVideoChunk(chunk, meta), error: e => failed = e });
  enc.configure({ codec: codec[0], width: w, height: h, bitrate: 14e6, framerate: 30 });
  const frames = 180;
  try {
    for (let i = 0; i < frames; i++) {
      if (cancel || failed) break;
      const img = await renderImage({ w, h, engine: 'eevee', samples: 10 });
      const frame = new VideoFrame(img, { timestamp: i * 1e6 / 30, duration: 1e6 / 30 });
      enc.encode(frame, { keyFrame: i % 30 === 0 });
      frame.close();
      orbit(Math.PI * 2 / frames);
      api.busy(`Video: cuadro ${i + 1}/${frames}`, (i + 1) / frames, () => cancel = true);
      await tick();
    }
    if (failed) throw failed;
    if (cancel) return;
    await enc.flush();
    muxer.finalize();
    result = { blob: new Blob([muxer.target.buffer], { type: 'video/mp4' }), name: `${slug}_360_${stamp()}.mp4`, info: `Video ${w} × ${h}`, video: true };
  } finally { if (enc.state !== 'closed') enc.close(); }
}

let previewURL = null;
function showResult(secs) {
  if (previewURL) URL.revokeObjectURL(previewURL);
  const img = $('photoImg'), vid = $('photoVideo');
  previewURL = URL.createObjectURL(result.preview ? new Blob([result.preview], { type: 'image/png' }) : result.blob);
  img.hidden = !!result.video; vid.hidden = !result.video;
  if (result.video) vid.src = previewURL; else img.src = previewURL;
  $('photoNote').textContent = `${result.info} · ${(result.blob.size / 1048576).toFixed(1)} MB · listo en ${secs.toFixed(0)} s`;
  $('photoSave').textContent = 'Descargar ' + result.name.split('.').pop().toUpperCase();
  $('photoDlg').showModal();
}

export function initPhoto(a) {
  api = a;
  logo = new Image(); logo.src = './img/logo.png';
  $('phRender').onclick = run;
  $('phClose').onclick = () => $('studio').close();
  $('photoClose').onclick = () => $('photoDlg').close();
  const downloads = window.claude?.use ? window.claude.use('downloads').catch(() => null) : Promise.resolve(null);
  $('photoSave').onclick = async () => {
    if (!result) return;
    if (!window.claude?.use) {
      const a2 = document.createElement('a'); a2.href = URL.createObjectURL(result.blob); a2.download = result.name; a2.click();
      setTimeout(() => URL.revokeObjectURL(a2.href), 8000); return;
    }
    const d = await downloads;
    if (!d) { $('photoNote').textContent = 'Aquí no se permite descargar. Mantén pulsada la imagen o usa clic derecho → Guardar.'; return; }
    try { await d.save({ filename: result.name, data: result.blob }); $('photoNote').textContent = 'Guardado.'; }
    catch (e) { $('photoNote').textContent = 'No se guardó. Puedes intentarlo otra vez.'; console.warn(e); }
  };
}
