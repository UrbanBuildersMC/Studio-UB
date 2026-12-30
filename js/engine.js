// Motor 3D: escena, luz, EEVEE (acumulación), Cycles (trazado de rayos) y renderizado a imagen
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { FullScreenQuad } from 'three/examples/jsm/postprocessing/Pass.js';
import { WebGLPathTracer, PhysicalCamera } from 'three-gpu-pathtracer';
import { Assets } from './textures.js';
import { buildMeshes, lowMemory } from './mesher.js';
import { SKIES, makeSky, makeSkyAsync, sunDirection } from './sky.js';
import { Post } from './post.js';
import { Denoiser, normalDepthMaterial } from './denoise.js';
import { waveNormalMap, Reflection } from './water.js';
import { loc } from './i18n.js';
import { makeClouds } from './clouds.js';

export const S = {
  mode: 'eevee', sky: 'dorada', az: 55, el: 18, sunPower: 3.6, sunColor: '#ffad57', softness: 2.5, skyPower: 1, clouds: 0.4, skyTurn: 0, fog: 0,
  glow: 3, tone: 1, exposure: 1, contrast: 1.04, saturation: 1.08, warmth: 0, bloom: 0.18, vignette: 0.18, mono: 0,
  ground: 'none', groundLevel: 0, background: 'sky', bgColor: '#2b2f3a', waterColor: '#2f6fd0', waterStyle: 'real', waves: 0.35, cloudType: 'none', cloudPlace: 'around', cloudAmount: 0.45, cloudHeight: 30, cloudSize: 1, cloudThick: 1, cloudOpacity: 0.9, cloudX: 0, cloudZ: 0, cloudSeed: 0, cloudColor: '#ffffff', cut: 100, wire: false,
  lens: 45, aperture: 0, projection: 'persp', aspect: '16:9', thirds: false, eeveeSamples: 48, cycSamples: 128, bounces: 3, denoise: 1,
};
// Los colores se eligen en sRGB y la escena trabaja en lineal
THREE.ColorManagement.enabled = false;
export const srgb = c => new THREE.Color(c).convertSRGBToLinear();
const sleep = ms => new Promise(r => setTimeout(r, ms));
export const tick = () => sleep(20);
const halton = (i, b) => { let f = 1, r = 0; while (i > 0) { f /= b; r += f * (i % b); i = Math.floor(i / b); } return r; };
export const lensFov = mm => 2 * Math.atan(12 / mm) * 180 / Math.PI;
export const aspectOf = (a, fallback) => a === 'view' ? fallback : a.split(':').reduce((x, y) => x / y);

export const E = {
  vol: null, built: null, userLights: [], placing: false, busy: false, updating: 0, home: true, assets: new Assets(),
  player: false, onStatus() {}, onSamples() {}, onBusy() {}, onPlayer() {},
};

let renderer, view, persp, ortho, camera, controls, post, denoiser, reflection, pmrem;
let scene, world, sun, skyLight, hemi, headlight, emitterGroup, ground = null, groundMesh = [];
let mats = null, chunkMeshes = [];
let clouds = null, weakGPU = false, shadowDirty = true, compRT = null, depthOnly = null, compQuad = null;
let skyTex = null, envSmall = null, envPM = null, skyKey = '', customSky = null, finalTimer = 0;
let pathTracer = null, cyc = null, ptDirty = true, ptCamDirty = true, ptBroken = false, ptStart = 0;
let sampleRT, accumA, accumB, blendMat, blendQuad, overlay;
let samples = 0, needShow = true, lastDenoise = 0, lastJitter = -1;

/* ───────── Inicio ───────── */
export function initEngine(viewEl) {
  view = viewEl;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: false, alpha: true, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
  } catch {
    // algunos equipos solo aceptan la tarjeta con las opciones por defecto
    try { renderer = new THREE.WebGLRenderer({ alpha: true, preserveDrawingBuffer: true }); }
    catch (e) { throw Object.assign(e, { noWebGL: true }); }
  }
  renderer.setPixelRatio(1);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputColorSpace = THREE.LinearSRGBColorSpace; // el posproceso convierte a sRGB
  view.prepend(renderer.domElement);
  persp = new PhysicalCamera(30, 1, 0.1, 20000);
  ortho = new THREE.OrthographicCamera(-10, 10, 10, -10, -10000, 20000);
  camera = persp;
  bindControls();
  viewEl.addEventListener('wheel', wheel, { capture: true, passive: false });
  post = new Post(renderer);
  denoiser = new Denoiser(renderer);
  reflection = new Reflection();
  pmrem = new THREE.PMREMGenerator(renderer);
  scene = new THREE.Scene();
  world = new THREE.Group();
  overlay = new THREE.Scene();
  const gl = renderer.getContext(), info = gl.getExtension('WEBGL_debug_renderer_info');
  weakGPU = /intel|uhd|hd graphics|iris|mali|adreno|powervr|swiftshader|llvmpipe|radeon(\(tm\))? (graphics|r[2-7]\b|vega)/i.test(info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : '');
  const size = Math.min(lowMemory() || weakGPU ? 2048 : 4096, renderer.capabilities.maxTextureSize);
  sun = new THREE.DirectionalLight(0xffffff, 3);
  skyLight = new THREE.DirectionalLight(0xffffff, 1);
  for (const [l, s] of [[sun, size], [skyLight, size / 2]]) {
    l.castShadow = true; l.shadow.mapSize.set(s, s); l.shadow.bias = -0.0003; l.shadow.normalBias = 0.05;
  }
  hemi = new THREE.HemisphereLight(0xffffff, 0x444444, 1);
  headlight = new THREE.DirectionalLight(0xffffff, 1.2);
  emitterGroup = new THREE.Group();
  scene.add(world, sun, sun.target, skyLight, skyLight.target, hemi, headlight, emitterGroup);
  const rt = { type: THREE.HalfFloatType };
  sampleRT = new THREE.WebGLRenderTarget(4, 4, { ...rt, samples: 4 });
  accumA = new THREE.WebGLRenderTarget(4, 4, { ...rt, depthBuffer: false });
  accumB = accumA.clone();
  blendMat = new THREE.ShaderMaterial({
    uniforms: { prev: { value: null }, cur: { value: null }, k: { value: 1 } }, depthTest: false, depthWrite: false, blending: THREE.NoBlending,
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: 'uniform sampler2D prev, cur; uniform float k; varying vec2 vUv; void main(){ gl_FragColor = k >= 1.0 ? texture2D(cur, vUv) : mix(texture2D(prev, vUv), texture2D(cur, vUv), k); }',
  });
  blendQuad = new FullScreenQuad(blendMat);
  new ResizeObserver(resize).observe(view);
  requestAnimationFrame(frame);
  return renderer;
}
export const getCanvas = () => renderer.domElement;
export const getCamera = () => camera;
export const getControls = () => controls;
export const triangles = () => E.built?.triangles || 0;

/* ───────── Cámara ───────── */
function bindControls(target) {
  controls?.dispose();
  controls = new OrbitControls(camera, renderer.domElement);
  controls.addEventListener('change', cameraMoved);
  controls.screenSpacePanning = true;
  if (target) controls.target.copy(target);
  controls.update();
}
export function reset() { shadowDirty = true; samples = 0; needShow = true; lastJitter = -1; }
export function cameraMoved() {
  ptCamDirty = true; samples = 0; needShow = true; lastJitter = -1;
  const near = nearPlane();
  if (Math.abs(near - persp.near) > persp.near * 0.2) { persp.near = near; persp.updateProjectionMatrix(); }
  if (E.player && S.aperture > 0) focusCenter();
}
// Plano cercano: muy corto al estar dentro de la obra, más largo desde lejos para que no parpadee
const nearPlane = () => E.player ? 0.06 : Math.max(0.05, Math.min(1.5, camera.position.distanceTo(controls.target) * 0.008));
export function frameRect() {
  const w = view.clientWidth || 1, h = view.clientHeight || 1;
  if (S.aspect === 'view' || E.home) return { x: 0, y: 0, w, h, aspect: w / h };
  const aspect = aspectOf(S.aspect), m = 14;
  let fw = w - m * 2, fh = fw / aspect;
  if (fh > h - m * 2) { fh = h - m * 2; fw = fh * aspect; }
  return { x: (w - fw) / 2, y: (h - fh) / 2, w: fw, h: fh, aspect };
}
function setCameraShape(aspect, vf) {
  persp.aspect = aspect;
  persp.near = nearPlane();
  persp.fov = 2 * Math.atan(Math.tan(lensFov(S.lens) * Math.PI / 360) * vf) * 180 / Math.PI;
  persp.updateProjectionMatrix();
  const half = (ortho.userData.half || 20) * vf;
  Object.assign(ortho, { left: -half * aspect, right: half * aspect, top: half, bottom: -half });
  ortho.updateProjectionMatrix();
}
export function resize() {
  if (E.busy) return;
  const w = Math.max(2, view.clientWidth), h = Math.max(2, view.clientHeight);
  let dpr = Math.min(window.devicePixelRatio || 1, S.mode === 'cycles' || weakGPU || E.built?.huge ? 1 : 1.5);
  if (w * h * dpr * dpr > 3.2e6) dpr = Math.sqrt(3.2e6 / (w * h));
  const W = Math.round(w * dpr), H = Math.round(h * dpr);
  renderer.setSize(W, H, false);
  Object.assign(renderer.domElement.style, { width: w + 'px', height: h + 'px' });
  for (const t of [sampleRT, accumA, accumB]) t.setSize(W, H);
  const f = frameRect();
  setCameraShape(w / h, h / f.h);
  E.onFrame?.(f);
  cameraMoved();
}
export function setView(name) {
  const vol = E.vol;
  if (!vol) return;
  if (E.player && !E.busy) setPlayer(false, false);
  const c = new THREE.Vector3(vol.sx / 2, vol.sy * 0.45, vol.sz / 2);
  const dirs = { iso: [0.75, 0.55, 1], front: [0, 0.12, 1], side: [1, 0.12, 0], top: [0, 1, 0.001], hero: [-0.8, 0.28, 1] };
  const d = new THREE.Vector3(...(dirs[name] || camera.position.clone().sub(controls.target).toArray())).normalize();
  const { aspect } = frameRect();
  const right = new THREE.Vector3().crossVectors(new THREE.Vector3(0, 1, 0), d).normalize(), top = new THREE.Vector3().crossVectors(d, right);
  const tv = Math.tan(lensFov(S.lens) * Math.PI / 360), th = tv * aspect;
  let dist = 0, half = 1;
  for (let i = 0; i < 8; i++) {
    const p = new THREE.Vector3((i & 1) * vol.sx, ((i >> 1) & 1) * vol.sy, ((i >> 2) & 1) * vol.sz).sub(c);
    dist = Math.max(dist, p.dot(d) + Math.max(Math.abs(p.dot(right)) / th, Math.abs(p.dot(top)) / tv));
    half = Math.max(half, Math.abs(p.dot(top)), Math.abs(p.dot(right)) / aspect);
  }
  controls.target.copy(c);
  camera.position.copy(c).addScaledVector(d, dist * 1.03);
  ortho.userData.half = half * 1.05;
  ortho.zoom = persp.zoom = 1;
  persp.focusDistance = persp.position.distanceTo(c);
  controls.update(); resize();
}
export function setProjection() {
  const next = S.projection === 'ortho' ? ortho : persp;
  if (next !== camera) {
    next.position.copy(camera.position);
    const t = controls.target.clone();
    if (next === ortho) ortho.userData.half = camera.position.distanceTo(t) * Math.tan(persp.fov * Math.PI / 360);
    camera = next;
    bindControls(t);
    ptDirty = true;
  }
  resize();
}
export const saveCamera = () => ({ p: camera.position.clone(), t: controls.target.clone(), z: camera.zoom, lens: S.lens, projection: S.projection, half: ortho.userData.half });
export function loadCamera(c) {
  if (E.player) setPlayer(false, false);
  S.projection = c.projection; S.lens = c.lens; setProjection(); ortho.userData.half = c.half;
  camera.position.copy(c.p); controls.target.copy(c.t); camera.zoom = c.z; controls.update(); resize();
}
export function orbit(angle) {
  const t = controls.target, p = camera.position.clone().sub(t);
  p.applyAxisAngle(new THREE.Vector3(0, 1, 0), angle);
  camera.position.copy(t).add(p); camera.lookAt(t); camera.updateMatrixWorld(); cameraMoved();
}
/* ───────── Modo jugador: la cámara a la altura de los ojos, para fotos desde dentro ───────── */
const EYES = 1.62;
let beforePlayer = null;
function lookFrom(pos, dir) {
  camera.position.copy(pos);
  controls.target.copy(pos).addScaledVector(dir, 0.02); // girar sobre uno mismo
  controls.update(); cameraMoved();
}
const heading = () => {
  const d = camera.getWorldDirection(new THREE.Vector3()); d.y = 0;
  return d.lengthSq() > 1e-4 ? d.normalize() : d.set(0, 0, -1);
};
function centerHit() {
  const r = renderer.domElement.getBoundingClientRect();
  return rayBlock({ clientX: r.left + r.width / 2, clientY: r.top + r.height / 2 });
}
function focusCenter() {
  const hit = centerHit();
  if (hit) persp.focusDistance = Math.max(0.5, camera.position.distanceTo(new THREE.Vector3(...hit.cell).addScalar(0.5)) - 0.5);
}
// Un hueco donde quepa una persona, lo más cerca posible del centro y a la altura del terreno
function spawnPoint() {
  const v = E.vol, cx = v.sx >> 1, cz = v.sz >> 1, g = Math.max(0, Math.ceil(detectGround()));
  const free = (x, y, z) => y >= v.sy || !v.get(x, y, z);
  for (let r = 0; r <= 40; r++) for (let dz = -r; dz <= r; dz++) for (let dx = -r; dx <= r; dx++) {
    const x = cx + dx, z = cz + dz;
    if (Math.max(Math.abs(dx), Math.abs(dz)) !== r || x < 0 || z < 0 || x >= v.sx || z >= v.sz) continue;
    for (let y = g; y <= g + 3; y++) if (y > 0 && !free(x, y - 1, z) && free(x, y, z) && free(x, y + 1, z)) return new THREE.Vector3(x + 0.5, y + EYES, z + 0.5);
  }
  return new THREE.Vector3(cx + 0.5, v.sy + EYES, cz + 0.5);
}
export function setPlayer(on, restore = true) {
  if (!E.built || on === E.player) return;
  if (on) {
    if (camera !== persp) { S.projection = 'persp'; setProjection(); }
    beforePlayer = { camera: saveCamera(), lens: S.lens };
    const dir = heading(), pos = spawnPoint();
    E.player = true; S.lens = 18;
    controls.enableZoom = controls.enablePan = false; controls.rotateSpeed = 0.45;
    persp.zoom = 1; persp.focusDistance = 6;
    lookFrom(pos, dir);
  } else {
    E.player = false;
    controls.enableZoom = controls.enablePan = true; controls.rotateSpeed = 1;
    const b = beforePlayer;
    S.lens = b.lens;
    if (restore) { camera.position.copy(b.camera.p); controls.target.copy(b.camera.t); camera.zoom = b.camera.z; controls.update(); }
  }
  resize();
  E.onPlayer(on);
}
// Doble clic en modo jugador: ir a ese bloque
export function teleport(ev) {
  const hit = rayBlock(ev);
  if (!hit) return;
  const [x, y, z] = hit.cell, n = hit.prev.map((p, i) => p - hit.cell[i]), dir = camera.getWorldDirection(new THREE.Vector3());
  const pos = n[1] === 1 ? new THREE.Vector3(x + 0.5, y + 1 + EYES, z + 0.5) : new THREE.Vector3(x + 0.5 + n[0] * 1.5, y + 0.5 + n[1] * 1.5, z + 0.5 + n[2] * 1.5);
  // junto a una pared: quedar de pie en el suelo que haya debajo
  if (n[1] === 0) {
    const v = E.builtVol, px = Math.floor(pos.x), pz = Math.floor(pos.z);
    for (let k = y; k > y - 6 && k > 0; k--) if (px >= 0 && pz >= 0 && px < v.sx && pz < v.sz && v.get(px, k - 1, pz) && !v.get(px, k, pz)) { pos.y = k + EYES; break; }
  }
  lookFrom(pos, dir);
}
function move(m) { camera.position.add(m); controls.target.add(m); controls.update(); cameraMoved(); }
// La rueda avanza de verdad: en modo jugador siempre, y en la vista normal al estar ya muy cerca
function wheel(e) {
  if (!E.built || E.busy) return;
  const amount = Math.min(1, Math.abs(e.deltaY) / 100) * (e.deltaY < 0 ? 1 : -1);
  if (!E.player && (camera !== persp || amount <= 0 || camera.position.distanceTo(controls.target) > 14)) return;
  e.preventDefault(); e.stopPropagation();
  const r = renderer.domElement.getBoundingClientRect(), ray = new THREE.Raycaster();
  camera.updateMatrixWorld();
  ray.setFromCamera(E.player ? new THREE.Vector2() : new THREE.Vector2((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1), camera);
  move(ray.ray.direction.clone().multiplyScalar(amount * 1.2));
}
export function fly(keys, dt) {
  const f = E.player ? heading() : camera.getWorldDirection(new THREE.Vector3());
  const r = new THREE.Vector3().crossVectors(f, camera.up).normalize(), m = new THREE.Vector3();
  if (keys.has('w')) m.add(f); if (keys.has('s')) m.sub(f);
  if (keys.has('d')) m.add(r); if (keys.has('a')) m.sub(r);
  if (keys.has('e')) m.y += 1; if (keys.has('q')) m.y -= 1;
  if (!m.lengthSq()) return;
  const fast = keys.has('shift');
  move(m.normalize().multiplyScalar(dt * (E.player ? (fast ? 14 : 5) : fast ? 60 : 18)));
}
export function pick(ev) {
  // en obras enormes la geometría ya solo está en la tarjeta: se busca el bloque en el mapa
  if (E.built?.huge) {
    const hit = rayBlock(ev);
    if (!hit) return undefined;
    const normal = new THREE.Vector3(...hit.prev.map((p, i) => p - hit.cell[i]));
    const point = new THREE.Vector3(...hit.cell).addScalar(0.5).addScaledVector(normal, 0.5);
    return { point, distance: camera.position.distanceTo(point), face: { normal }, object: world };
  }
  const r = renderer.domElement.getBoundingClientRect();
  const ray = new THREE.Raycaster();
  camera.updateMatrixWorld();
  ray.setFromCamera(new THREE.Vector2((ev.clientX - r.left) / r.width * 2 - 1, -(ev.clientY - r.top) / r.height * 2 + 1), camera);
  return ray.intersectObjects([...chunkMeshes, ...groundMesh], false)[0];
}
export function focusAt(distance) { persp.focusDistance = distance; ptCamDirty = true; reset(); }

/* ───────── Materiales y construcción ───────── */
function disposeMats() { if (mats) for (const set of Object.values(mats)) for (const m of Object.values(set)) m.dispose(); }
// Textura de agua de Minecraft: un dibujo de 16 × 16 por bloque, en grises para poder teñirla
let mcWater = null, mcWaterFrom = null;
function mcWaterMap() {
  const img = E.assets.image('block/water_still');
  if (mcWater && mcWaterFrom === img) return mcWater;
  const c = document.createElement('canvas'); c.width = c.height = img.width;
  const g = c.getContext('2d');
  g.drawImage(img, 0, 0, img.width, img.width, 0, 0, img.width, img.width);
  const data = g.getImageData(0, 0, c.width, c.height), d = data.data;
  let sum = 0;
  for (let i = 0; i < d.length; i += 4) sum += d[i] * 0.3 + d[i + 1] * 0.6 + d[i + 2] * 0.1;
  const mean = sum / (d.length / 4) || 1, own = !E.assets.has('block/water_still');
  for (let i = 0; i < d.length; i += 4) {
    let l = Math.max(0, Math.min(255, 205 + ((d[i] * 0.3 + d[i + 1] * 0.6 + d[i + 2] * 0.1) / mean - 1) * 330));
    if (own) {
      // sin texturas del juego: vetas claras como las del agua de Minecraft
      const x = (i / 4) % c.width / c.width * Math.PI * 2, y = Math.floor(i / 4 / c.width) / c.height * Math.PI * 2;
      const v = Math.sin(x + 2 * y + Math.sin(2 * x)) + Math.sin(3 * x - y + Math.sin(y * 2));
      l = v > 1.1 ? 255 : v > 0.3 ? 222 : v > -0.8 ? 196 : 170;
    }
    d[i] = d[i + 1] = d[i + 2] = l; d[i + 3] = 255;
  }
  g.putImageData(data, 0, 0);
  mcWater?.dispose();
  mcWater = new THREE.CanvasTexture(c); mcWaterFrom = img;
  mcWater.colorSpace = THREE.SRGBColorSpace; mcWater.wrapS = mcWater.wrapT = THREE.RepeatWrapping;
  mcWater.magFilter = THREE.NearestFilter; mcWater.repeat.set(8, 8);
  return mcWater;
}
function waterMaterial() {
  if (S.waterStyle === 'mc') return new THREE.MeshStandardMaterial({ color: srgb(S.waterColor), map: mcWaterMap(), roughness: 0.85, metalness: 0, transparent: true, opacity: 0.72, depthWrite: false });
  const m = new THREE.MeshStandardMaterial({ color: srgb(S.waterColor), roughness: 0.2, metalness: 0, transparent: true, opacity: 0.74, depthWrite: false, normalMap: waveNormalMap() });
  m.normalScale.set(S.waves, S.waves);
  reflection.patch(m, true);
  return m;
}
function makeMaterials() {
  disposeMats();
  const { map, emissiveMap } = E.built;
  const common = { map, vertexColors: true };
  mats = {
    pbr: {
      solid: new THREE.MeshStandardMaterial({ ...common, alphaTest: 0.5, roughness: 0.92, emissive: 0xffffff, emissiveMap }),
      glass: new THREE.MeshStandardMaterial({ ...common, transparent: true, depthWrite: false, roughness: 0.12, emissive: 0xffffff, emissiveMap }),
      water: waterMaterial(),
    },
    flat: {
      solid: new THREE.MeshLambertMaterial({ ...common, alphaTest: 0.5 }),
      glass: new THREE.MeshLambertMaterial({ ...common, transparent: true, depthWrite: false }),
      water: new THREE.MeshLambertMaterial({ color: srgb(S.waterColor), map: S.waterStyle === 'mc' ? mcWaterMap() : null, transparent: true, opacity: 0.7, depthWrite: false }),
    },
    clay: {
      solid: new THREE.MeshLambertMaterial({ color: srgb(0x9a9ca2), map, alphaTest: 0.5 }),
      glass: new THREE.MeshLambertMaterial({ color: srgb(0x9a9ca2), transparent: true, opacity: 0.35, depthWrite: false }),
      water: new THREE.MeshLambertMaterial({ color: srgb(0x77808c), transparent: true, opacity: 0.5, depthWrite: false }),
    },
  };
  // En sólido el color es liso: la textura solo recorta hojas y plantas
  mats.clay.solid.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', 'diffuseColor.a *= texture2D(map, vMapUv).a;'); };
  mats.clay.solid.customProgramCacheKey = () => 'clay';
}
function applyMode() {
  if (!E.built) return;
  const set = S.mode === 'solid' ? mats.clay : S.mode === 'material' ? mats.flat : mats.pbr;
  for (const m of chunkMeshes) {
    const kind = m.userData.kind;
    m.material = set[kind];
    m.geometry.setAttribute('color', m.geometry.userData.ao);
    m.material.wireframe = S.wire;
    m.castShadow = kind === 'solid';
    m.receiveShadow = true;
  }
  updateLighting();
}

function addChunks(list) {
  for (const { kind, geometry, zone, origin } of list) {
    const m = new THREE.Mesh(geometry, mats.pbr[kind]);
    if (origin) { m.position.set(...origin); m.scale.setScalar(1 / 16); }
    m.userData.kind = kind; m.userData.zone = zone;
    m.renderOrder = kind === 'water' ? 1 : kind === 'glass' ? 2 : 0;
    chunkMeshes.push(m); world.add(m);
  }
}

// Actualiza solo las zonas donde cambiaron bloques. list = [x, y, z, idAnterior, ...]
export async function applyEdit(list) {
  await building;
  const b = E.built;
  const keys = b.update(list, E.builtVol);
  if (!keys) return rebuild(false);
  if (!keys.size) return;
  const big = keys.size > 8;
  if (big) { E.onBusy('Actualizando la obra…', 0); await tick(); }
  // mientras se rehacen zonas no se dibuja: la vista anterior se queda quieta y todo va a la obra
  E.updating++;
  try {
    const made = await b.remesh(keys, p => { if (big) E.onBusy('Actualizando la obra…', p); });
    if (!made) return rebuild(false);
    chunkMeshes = chunkMeshes.filter(m => {
      if (!keys.has(m.userData.zone)) return true;
      world.remove(m); m.geometry.dispose(); return false;
    });
    disposeCycles();
    addChunks(made);
    updateEmitterLights(); applyMode();
  } finally { E.updating--; reset(); if (big) E.onBusy(null); }
}

// Primer bloque que toca el rayo del ratón (recorre la cuadrícula, rápido con cualquier tamaño)
export function rayBlock(ev) {
  const vol = E.builtVol;
  if (!vol) return null;
  const r = renderer.domElement.getBoundingClientRect(), ray = new THREE.Raycaster();
  camera.updateMatrixWorld();
  ray.setFromCamera(new THREE.Vector2((ev.clientX - r.left) / r.width * 2 - 1, -(ev.clientY - r.top) / r.height * 2 + 1), camera);
  const o = ray.ray.origin.toArray(), d = ray.ray.direction.toArray(), dim = [vol.sx, vol.sy, vol.sz];
  let near = 0, far = Infinity;
  for (let i = 0; i < 3; i++) {
    const inv = 1 / (d[i] || 1e-9), a = -o[i] * inv, b = (dim[i] - o[i]) * inv;
    near = Math.max(near, Math.min(a, b)); far = Math.min(far, Math.max(a, b));
  }
  if (near > far) return null;
  const cell = [], step = [], next = [], delta = [];
  for (let i = 0; i < 3; i++) {
    const p = o[i] + d[i] * (near + 1e-4);
    cell[i] = Math.max(0, Math.min(dim[i] - 1, Math.floor(p)));
    step[i] = d[i] > 0 ? 1 : -1;
    delta[i] = Math.abs(1 / (d[i] || 1e-9));
    next[i] = near + Math.abs((cell[i] + (d[i] > 0 ? 1 : 0) - p) / (d[i] || 1e-9));
  }
  // «prev» es el hueco anterior al bloque tocado: ahí se coloca uno nuevo
  let entry = 0;
  for (let i = 1; i < 3; i++) {
    const at = k => (d[k] > 0 ? -o[k] : dim[k] - o[k]) / (d[k] || 1e-9);
    if (at(i) > at(entry)) entry = i;
  }
  let prev = [...cell];
  prev[entry] -= step[entry];
  for (;;) {
    const id = vol.get(cell[0], cell[1], cell[2]);
    if (id) return { cell: [...cell], id, prev };
    prev = [...cell];
    const i = next[0] < next[1] ? (next[0] < next[2] ? 0 : 2) : (next[1] < next[2] ? 1 : 2);
    cell[i] += step[i]; next[i] += delta[i];
    if (cell[i] < 0 || cell[i] >= dim[i]) return null;
  }
}

// Recuadros de selección: se dibujan encima, sin reiniciar el render
export function showBoxes(boxes) {
  if (!overlay) return;
  for (const l of overlay.children) l.geometry.dispose();
  overlay.clear();
  for (const b of boxes) {
    const g = new THREE.BoxGeometry(b[3] - b[0] + 1.04, b[4] - b[1] + 1.04, b[5] - b[2] + 1.04);
    const lines = new THREE.LineSegments(new THREE.EdgesGeometry(g), new THREE.LineBasicMaterial({ color: 0xffd23c, depthTest: false }));
    lines.position.set((b[0] + b[3] + 1) / 2, (b[1] + b[4] + 1) / 2, (b[2] + b[5] + 1) / 2);
    g.dispose(); overlay.add(lines);
  }
  needShow = true;
}
function drawOverlay() {
  if (!overlay.children.length) return;
  renderer.autoClear = false;
  renderer.setRenderTarget(null);
  renderer.render(overlay, camera);
  renderer.autoClear = true;
}

let building = Promise.resolve();
export function rebuild(reframe) {
  building = building.then(async () => {
    const vol = E.vol;
    if (!vol) return;
    // sin dibujar mientras se construye: todo el equipo trabaja en la obra
    E.updating++;
    try {
      E.onBusy('Construyendo en 3D…', 0); await tick();
      const h = S.cut >= 100 ? vol.sy : Math.max(1, Math.round(vol.sy * S.cut / 100));
      // Libera la geometría anterior antes de crear la nueva
      for (const m of chunkMeshes) { world.remove(m); m.geometry.dispose(); }
      chunkMeshes = []; disposeCycles();
      const next = await buildMeshes(h === vol.sy ? vol : vol.view(0, 0, 0, vol.sx, h, vol.sz), E.assets, (p, label) => E.onBusy(label || 'Construyendo en 3D…', p));
      E.built?.map.dispose(); E.built?.emissiveMap.dispose();
      E.built = next;
      E.builtVol = h === vol.sy ? vol : vol.view(0, 0, 0, vol.sx, h, vol.sz);
      makeMaterials();
      addChunks(next.list);
      updateEmitterLights(); updateGround(); updateClouds();
      if (reframe) setView('iso');
      applyMode();
    } finally { E.updating--; reset(); E.onBusy(null); }
  });
  const p = building;
  building = building.catch(() => {});
  return p;
}
export async function setVolume(v) {
  setPlayer(false, false);
  E.vol = v; S.cut = 100;
  for (const l of [...E.userLights]) removeLight(l);
  await rebuild(true);
}

/* ───────── Cielo y luz ───────── */
export function skyConfig() {
  const s = SKIES[S.sky], c = new THREE.Color(S.sunColor);
  return { ...s, az: S.az, el: S.el, sunPower: S.sunPower, sun: [c.r, c.g, c.b], skyPower: S.skyPower, clouds: S.clouds };
}
export async function loadSkyFile(file) {
  let tex;
  if (/\.hdr$/i.test(file.name)) {
    const { RGBELoader } = await import('three/addons/loaders/RGBELoader.js');
    const data = new RGBELoader().parse(await file.arrayBuffer());
    tex = new THREE.DataTexture(data.data, data.width, data.height, THREE.RGBAFormat, data.type);
    tex.flipY = true; tex.minFilter = tex.magFilter = THREE.LinearFilter;
  } else {
    const bmp = await createImageBitmap(file);
    const c = document.createElement('canvas');
    c.width = Math.min(4096, bmp.width); c.height = Math.round(c.width / 2);
    c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
    tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  }
  tex.mapping = THREE.EquirectangularReflectionMapping;
  tex.wrapS = THREE.RepeatWrapping;
  tex.needsUpdate = true;
  customSky?.dispose(); customSky = tex; skyKey = '';
  S.background = 'sky';
  updateLighting();
}
export function clearCustomSky() { customSky?.dispose(); customSky = null; skyKey = ''; updateLighting(); }
function refreshSky(quick) {
  const cfg = skyConfig(), key = customSky ? 'custom' + customSky.uuid : JSON.stringify(cfg);
  if (key === skyKey) return;
  skyKey = key;
  skyTex?.dispose(); envSmall?.dispose(); envPM?.dispose();
  skyTex = envSmall = null;
  clearTimeout(finalTimer);
  if (customSky) { envPM = pmrem.fromEquirectangular(customSky); return; }
  envSmall = makeSky(cfg, 512);
  envPM = pmrem.fromEquirectangular(envSmall);
  // primero una versión rápida y, al soltar los controles, la de alta resolución
  finalTimer = setTimeout(async () => {
    const tex = await makeSkyAsync(cfg, 2048, () => skyKey !== key);
    if (!tex) return;
    if (skyKey !== key) return tex.dispose();
    skyTex = tex;
    // si se está exportando se deja para la próxima actualización
    if (!E.busy) updateLighting();
  }, quick ? 450 : 60);
}
export function updateLighting() {
  refreshSky(true);
  const cfg = skyConfig();
  const real = S.mode === 'eevee' || S.mode === 'cycles';
  if (!real) { scene.background = srgb(0x26241f); scene.environment = null; scene.fog = null; }
  else {
    scene.background = S.background === 'transparent' ? null : S.background === 'color' ? srgb(S.bgColor) : customSky || skyTex || envSmall;
    scene.environment = envPM.texture;
    const fog = new THREE.Color(cfg.hor[0] * S.skyPower, cfg.hor[1] * S.skyPower, cfg.hor[2] * S.skyPower);
    scene.fog = S.fog > 0 ? new THREE.FogExp2(fog, S.fog * S.fog * 0.02) : null;
  }
  scene.backgroundRotation.y = scene.environmentRotation.y = S.skyTurn * Math.PI / 180;
  sun.visible = skyLight.visible = S.mode === 'eevee';
  hemi.visible = headlight.visible = !real;
  hemi.groundColor.set(S.mode === 'solid' ? 0x333338 : 0x8a8580); hemi.intensity = S.mode === 'solid' ? 1.3 : 2.4;
  headlight.intensity = S.mode === 'solid' ? 1.1 : 0.9;
  sun.color.setRGB(cfg.sun[0], cfg.sun[1], cfg.sun[2]);
  sun.intensity = S.sunPower;
  const sc = [0, 1, 2].map(k => cfg.zen[k] * 0.45 + cfg.hor[k] * 0.55), top = Math.max(...sc, 0.001);
  skyLight.color.setRGB(sc[0] / top, sc[1] / top, sc[2] / top);
  skyLight.intensity = Math.min(1, top * 2.2) * cfg.amb * S.skyPower * 0.9;
  scene.environmentIntensity = customSky ? 0.8 : 0.55 * cfg.amb;
  const vol = E.vol;
  if (vol) {
    const c = new THREE.Vector3(vol.sx / 2, vol.sy / 2, vol.sz / 2), r = Math.hypot(vol.sx, vol.sy, vol.sz) / 2 + 4;
    for (const l of [sun, skyLight]) {
      l.target.position.copy(c);
      Object.assign(l.shadow.camera, { left: -r, right: r, top: r, bottom: -r, near: 0.5, far: r * 4 });
      l.shadow.camera.updateProjectionMatrix();
    }
    sun.position.copy(sunDirection(S.az, S.el)).multiplyScalar(r * 2).add(c);
    skyLight.position.set(0, r * 2, 0).add(c);
  }
  lightClouds();
  if (mats) for (const k of ['solid', 'glass']) mats.pbr[k].emissiveIntensity = S.glow * 0.55;
  emitterGroup.visible = S.mode === 'eevee';
  for (const l of emitterGroup.children) l.intensity = l.userData.base * S.glow;
  for (const l of E.userLights) { l.light.visible = real; l.helper.visible = S.mode !== 'cycles'; }
  ptDirty = true; reset();
}
export function setSky(key) {
  const s = SKIES[key];
  Object.assign(S, { sky: key, az: s.az, el: s.el, sunPower: s.sunPower, clouds: s.clouds, sunColor: '#' + new THREE.Color(...s.sun).getHexString(THREE.LinearSRGBColorSpace) });
  if (key === 'noche') S.glow = 6;
  if (customSky) clearCustomSky(); else updateLighting();
}
export function updateClouds() {
  // el material se reutiliza (no hay que recompilar al mover un deslizador); la forma se rehace
  if (clouds) { clouds.removeFromParent(); clouds.geometry.dispose(); clouds = null; }
  if (E.vol && E.built) clouds = makeClouds(S.cloudType, E.vol, { amount: S.cloudAmount, height: S.cloudHeight, size: S.cloudSize, thick: S.cloudThick, opacity: S.cloudOpacity, x: S.cloudX, z: S.cloudZ, seed: S.cloudSeed, over: S.cloudPlace === 'over' });
  if (clouds) scene.add(clouds);
  lightClouds(); reset();
}
function lightClouds() {
  if (!clouds) return;
  const cfg = skyConfig(), u = clouds.material.uniforms, k = S.skyPower, tint = srgb(S.cloudColor).toArray();
  const sun = cfg.sun.map(v => v * Math.min(1.3, S.sunPower * 0.32)), sky = [0, 1, 2].map(i => (cfg.hor[i] * 0.55 + cfg.zen[i] * 0.45) * k);
  clouds.visible = S.mode === 'eevee' || S.mode === 'cycles';
  u.uColor.value.setRGB(...[0, 1, 2].map(i => Math.min(1.15, sky[i] * 0.55 + sun[i] * 0.55 + cfg.hor[i] * 0.18 * k) * tint[i]));
}
export function updateWaterStyle() { if (mats) { makeMaterials(); applyMode(); ptDirty = true; disposeCycles(); updateGround(); } }
export function updateWater() {
  if (!mats) return;
  for (const set of [mats.pbr, mats.flat]) set.water.color.copy(srgb(S.waterColor));
  mats.pbr.water.normalScale.set(S.waves, S.waves);
  updateGround(); updateLighting();
}

// Altura del terreno más repetida en la obra (mirando una muestra de columnas)
export function detectGround() {
  const v = E.vol;
  if (!v) return 0;
  const land = Uint8Array.from(v.palette, s => /grass_block|dirt|podzol|mycelium|sand|gravel|stone|snow|water|path|terracotta|deepslate|moss|mud/.test(s) && !/slab|stairs|wall|brick|button|pressure/.test(s) ? 1 : 0);
  const count = new Map(), step = Math.max(1, Math.floor(Math.sqrt(v.sx * v.sz / 20000)));
  for (let z = 0; z < v.sz; z += step) for (let x = 0; x < v.sx; x += step) {
    let y = v.sy - 1;
    while (y >= 0 && !land[v.get(x, y, z)]) y--;
    if (y >= 0) count.set(y + 1, (count.get(y + 1) || 0) + 1);
  }
  let best = 0, most = 0;
  for (const [y, n] of count) if (n > most) { most = n; best = y; }
  // un pelín por debajo de la superficie, para no tapar el agua que esté a ras del terreno
  return best ? Math.round((best - 0.12) * 100) / 100 : 0;
}
export function updateGround() {
  if (ground) { scene.remove(ground); ground.geometry.dispose(); ground.material.map?.dispose(); ground.material.normalMap?.dispose(); ground.material.dispose(); ground = null; groundMesh = []; }
  const kind = S.ground, vol = E.vol;
  ptDirty = true; reset();
  if (kind === 'none' || !vol || !E.built) return;
  const size = Math.ceil(Math.max(vol.sx, vol.sz) * 10 + 300);
  const material = new THREE.MeshStandardMaterial({ roughness: kind === 'ocean' ? 0.24 : kind === 'dark' ? 0.25 : 0.95 });
  if (kind === 'grass' || kind === 'sand' || kind === 'snow') {
    const key = { grass: 'block/grass_block_top', sand: 'block/sand', snow: 'block/snow' }[kind];
    const map = new THREE.CanvasTexture(E.assets.image(key));
    map.colorSpace = THREE.SRGBColorSpace; map.wrapS = map.wrapT = THREE.RepeatWrapping;
    map.magFilter = THREE.NearestFilter; map.repeat.set(size, size); map.updateMatrix();
    material.map = map;
    if (kind === 'grass' && E.assets.has(key)) material.color.copy(srgb(0x82ba59));
  } else if (kind === 'ocean' && S.waterStyle === 'mc') {
    const map = mcWaterMap().clone(); map.repeat.set(size, size); map.needsUpdate = true;
    material.map = map; material.roughness = 0.6;
    material.color.copy(srgb(S.waterColor)).multiplyScalar(0.8);
  } else if (kind === 'ocean') {
    const n = waveNormalMap().clone(); n.repeat.set(size / 12, size / 12); n.updateMatrix(); n.needsUpdate = true;
    material.normalMap = n; material.normalScale.set(S.waves * 1.3, S.waves * 1.3);
    material.color.copy(srgb(S.waterColor)).multiplyScalar(0.55);
    reflection.patch(material);
  } else material.color.copy(srgb({ studio: 0xc9c9cd, dark: 0x222227 }[kind]));
  ground = new THREE.Mesh(new THREE.PlaneGeometry(size, size), material);
  ground.rotation.x = -Math.PI / 2;
  ground.position.set(vol.sx / 2, S.groundLevel - 0.03, vol.sz / 2);
  ground.receiveShadow = true;
  ground.userData.kind = 'ground';
  groundMesh = [ground];
  scene.add(ground);
}

function updateEmitterLights() {
  emitterGroup.clear();
  const list = E.built.emitters;
  if (!list.length) return;
  let cell = 4, groups;
  do {
    groups = new Map();
    for (const e of list) {
      const k = `${Math.floor(e.x / cell)},${Math.floor(e.y / cell)},${Math.floor(e.z / cell)},${e.color}`;
      let g = groups.get(k);
      if (!g) groups.set(k, g = { x: 0, y: 0, z: 0, n: 0, color: e.color });
      g.x += e.x; g.y += e.y; g.z += e.z; g.n++;
    }
    cell *= 1.6;
  } while (groups.size > 16 && cell < 400);
  for (const g of [...groups.values()].sort((a, b) => b.n - a.n).slice(0, 16)) {
    const l = new THREE.PointLight(new THREE.Color(...g.color), 1, 16, 1.6);
    l.position.set(g.x / g.n, g.y / g.n + 0.45, g.z / g.n);
    l.userData.base = Math.min(10, 3 * Math.sqrt(g.n));
    emitterGroup.add(l);
  }
}

/* ───────── Luces del usuario ───────── */
export function addLight(pos, color = '#ffc37a', power = 30) {
  const light = new THREE.PointLight(srgb(color), power, 20 + power / 3, 2);
  light.position.copy(pos);
  const helper = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 8), new THREE.MeshBasicMaterial({ color: light.color }));
  helper.position.copy(pos);
  scene.add(light, helper);
  const entry = { light, helper, color, power };
  E.userLights.push(entry);
  updateLighting();
  return entry;
}
export function editLight(e, color, power) {
  e.color = color; e.power = power;
  e.light.color.copy(srgb(color)); e.helper.material.color.copy(e.light.color);
  e.light.intensity = power; e.light.distance = 20 + power / 3;
  ptDirty = true; reset();
}
export function removeLight(e) {
  scene.remove(e.light, e.helper);
  E.userLights.splice(E.userLights.indexOf(e), 1);
  ptDirty = true; reset();
}

export function setMode(m) {
  S.mode = m;
  if (m === 'cycles') { ptDirty = true; ptBroken = false; }
  applyMode(); resize();
}
export const setWire = () => applyMode();

/* ───────── EEVEE ───────── */
function reflectionHeight() {
  if (S.ground === 'ocean') return S.groundLevel - 0.03;
  return E.built?.waterY ?? null;
}
// Una muestra con pequeñas variaciones: al promediarlas salen bordes finos, sombras suaves, luz de cielo y desenfoque
function eeveeSample(n, w, h, tile) {
  const persCam = camera === persp;
  const jx = n ? halton(n, 2) - 0.5 : 0, jy = n ? halton(n, 3) - 0.5 : 0;
  const sunPos = sun.position.clone(), skyPos = skyLight.position.clone();
  const camPos = camera.position.clone();
  if (S.mode === 'eevee' && E.vol) {
    const r = sunPos.clone().sub(sun.target.position).length();
    if (n) {
      const a = halton(n, 5) * Math.PI * 2, q = Math.sqrt(halton(n, 7)) * S.softness * 0.012 * r;
      const dir = sunDirection(S.az, S.el), side = new THREE.Vector3(-dir.z, 0, dir.x).normalize(), up = new THREE.Vector3().crossVectors(dir, side);
      sun.position.addScaledVector(side, Math.cos(a) * q).addScaledVector(up, Math.sin(a) * q);
      const u = halton(n, 11), v = halton(n, 13) * Math.PI * 2, rad = Math.sqrt(u) * 0.94;
      skyLight.position.copy(skyLight.target.position).add(new THREE.Vector3(Math.cos(v) * rad, Math.sqrt(1 - rad * rad), Math.sin(v) * rad).multiplyScalar(r));
    }
  }
  if (tile) camera.setViewOffset(tile.fw, tile.fh, tile.x + jx, tile.y + jy, w, h);
  else camera.setViewOffset(w, h, jx, jy, w, h);
  if (S.aperture > 0 && persCam && n) {
    // desenfoque: se mueve la cámara dentro de la "lente" manteniendo fijo el plano de enfoque
    const focus = persp.focusDistance, R = S.aperture * S.aperture * focus * 0.035;
    const a = halton(n, 17) * Math.PI * 2, q = Math.sqrt(halton(n, 19)) * R, ox = Math.cos(a) * q, oy = Math.sin(a) * q;
    camera.updateMatrixWorld();
    const right = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 0), up = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 1);
    camera.position.addScaledVector(right, ox).addScaledVector(up, oy);
    camera.projectionMatrix.elements[8] -= camera.projectionMatrix.elements[0] * ox / focus;
    camera.projectionMatrix.elements[9] -= camera.projectionMatrix.elements[5] * oy / focus;
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
  }
  camera.updateMatrixWorld();
  headlight.position.copy(camera.position).sub(controls.target);
  const height = S.mode === 'eevee' && !S.wire ? reflectionHeight() : null;
  renderer.setClearColor(0, 0);
  renderer.shadowMap.autoUpdate = false;
  renderer.shadowMap.needsUpdate = shadowDirty || n > 0 || !!tile || E.busy;
  shadowDirty = false;
  // en obras enormes el reflejo espera a que la cámara se quede quieta
  const moving = n === 0 && E.built.huge && !E.busy;
  if (height !== null && !moving && camera.position.y > height) {
    const hidden = [...chunkMeshes.filter(m => m.userData.kind === 'water' && m.visible), ...(ground && S.ground === 'ocean' ? [ground] : [])];
    reflection.render(renderer, scene, camera, height, w, h, hidden, tile);
  } else reflection.uniforms.reflectOn.value = 0;
  renderer.setRenderTarget(sampleRT); renderer.clear(); renderer.render(scene, camera);
  camera.position.copy(camPos); camera.clearViewOffset(); camera.updateMatrixWorld();
  sun.position.copy(sunPos); skyLight.position.copy(skyPos);
  blendMat.uniforms.prev.value = accumA.texture; blendMat.uniforms.cur.value = sampleRT.texture; blendMat.uniforms.k.value = 1 / (n + 1);
  renderer.setRenderTarget(accumB); blendQuad.render(renderer);
  [accumA, accumB] = [accumB, accumA];
  renderer.setRenderTarget(null);
}

export function postParams(forExport) {
  if (S.mode === 'solid' || S.mode === 'material') return { bloom: 0, exposure: 1, contrast: 1, saturation: 1, vignette: 0, warmth: 0, filmic: 0, sharpen: 0 };
  return { bloom: S.bloom, exposure: S.exposure * (S.mode === 'cycles' ? 1.35 : 1), contrast: S.contrast, saturation: S.mono ? 0 : S.saturation, vignette: S.vignette, warmth: S.warmth, filmic: S.tone, sharpen: forExport ? 0.22 : 0 };
}

/* ───────── Cycles ───────── */
function disposeCycles() {
  if (!cyc) return;
  for (const o of cyc.owned) o.dispose();
  cyc = null; ptDirty = true;
}
const toFloat = a => { const out = new Float32Array(a.count * a.itemSize); for (let i = 0; i < a.count; i++) for (let k = 0; k < a.itemSize; k++) out[i * a.itemSize + k] = a.getComponent(i, k); return new THREE.BufferAttribute(out, a.itemSize); };
function buildCycles() {
  disposeCycles();
  if (E.built.huge) throw new Error('en obras de este tamaño Cycles no cabe en la memoria de la tarjeta gráfica. Usa EEVEE.');
  const limit = (navigator.deviceMemory && navigator.deviceMemory < 8) ? 2.5e6 : 6e6;
  if (triangles() > limit) throw new Error(`esta construcción es muy grande para Cycles (${triangles().toLocaleString(loc())} triángulos). Usa EEVEE o baja el «Corte por altura».`);
  const owned = [], keep = o => (owned.push(o), o);
  const s = new THREE.Scene();
  const { map, emissiveMap } = E.built;
  const common = { map, vertexColors: true };
  const pt = {
    solid: keep(new THREE.MeshStandardMaterial({ ...common, alphaTest: 0.5, roughness: 0.92, emissive: 0xffffff, emissiveMap, emissiveIntensity: S.glow * 1.5 })),
    glass: keep(new THREE.MeshStandardMaterial({ ...common, transparent: true, roughness: 0.1, emissive: 0xffffff, emissiveMap, emissiveIntensity: S.glow * 1.5 })),
    water: keep(S.waterStyle === 'mc' ? new THREE.MeshStandardMaterial({ color: srgb(S.waterColor), map: mcWaterMap(), roughness: 0.6, transparent: true, opacity: 0.75 })
      : new THREE.MeshPhysicalMaterial({ color: srgb(S.waterColor).lerp(new THREE.Color(1, 1, 1), 0.22), roughness: 0.02, transmission: 1, ior: 1.33, normalMap: waveNormalMap(), normalScale: new THREE.Vector2(S.waves, S.waves) })),
  };
  const albedo = {
    solid: keep(new THREE.MeshBasicMaterial({ ...common, alphaTest: 0.5, fog: false })),
    glass: keep(new THREE.MeshBasicMaterial({ fog: false })), water: keep(new THREE.MeshBasicMaterial({ fog: false })),
  };
  const nd = { solid: keep(normalDepthMaterial(map, 0.5)), glass: keep(normalDepthMaterial(map, 0)), water: keep(normalDepthMaterial(map, 0)) };
  const add = (geometry, material, a, n) => {
    const m = new THREE.Mesh(geometry, material);
    m.userData = { albedoMat: a, ndMat: n };
    s.add(m);
    return m;
  };
  for (const mesh of chunkMeshes) {
    const src = mesh.geometry, k = mesh.userData.kind, g = keep(new THREE.BufferGeometry());
    g.setAttribute('position', src.attributes.position);
    g.setAttribute('uv', src.attributes.uv);
    g.setAttribute('normal', toFloat(src.attributes.normal));
    g.setAttribute('color', toFloat(src.userData.tint));
    g.setIndex(src.index);
    add(g, pt[k], albedo[k], nd[k]);
  }
  if (ground) {
    const g = keep(new THREE.PlaneGeometry(ground.geometry.parameters.width, ground.geometry.parameters.height));
    g.setAttribute('color', new THREE.Float32BufferAttribute(new Array(12).fill(1), 3));
    let material = ground.material;
    if (S.ground === 'ocean' && S.waterStyle !== 'mc') material = keep(new THREE.MeshPhysicalMaterial({ color: srgb(S.waterColor).multiplyScalar(0.3), roughness: 0.14, ior: 1.33, specularIntensity: 1, clearcoat: 1, clearcoatRoughness: 0.12, normalMap: ground.material.normalMap, normalScale: ground.material.normalScale }));
    const flat = keep(new THREE.MeshBasicMaterial({ color: S.ground === 'ocean' && S.waterStyle !== 'mc' ? 0xffffff : material.color, map: material.map || null, fog: false }));
    const m = add(g, material, flat, keep(normalDepthMaterial(map, 0)));
    m.rotation.copy(ground.rotation); m.position.copy(ground.position);
  }
  // Sol como luz directa (sin chispas) y su suavidad se logra moviéndolo un poco en cada muestra
  const sunC = new THREE.DirectionalLight(sun.color, S.sunPower);
  sunC.position.copy(sun.position); sunC.target.position.copy(sun.target.position);
  s.add(sunC, sunC.target);
  for (const u of E.userLights) { const l = u.light.clone(); s.add(l); }
  s.background = scene.background;
  s.environment = customSky || envSmall || skyTex;
  s.environmentIntensity = customSky ? 1.3 : SKIES[S.sky].amb * 1.75; // compensa la oclusión real del trazado
  s.backgroundRotation.copy(scene.backgroundRotation); s.environmentRotation.copy(scene.environmentRotation);
  s.updateMatrixWorld(true);
  cyc = { scene: s, sun: sunC, base: sunC.position.clone(), owned };
}
function ensurePathTracer() {
  if (pathTracer) return pathTracer;
  pathTracer = new WebGLPathTracer(renderer);
  Object.assign(pathTracer, { renderToCanvas: false, renderDelay: 0, fadeDuration: 0, minSamples: 0, dynamicLowRes: false, rasterizeScene: false, synchronizeRenderSize: true, filterGlossyFactor: 1 });
  pathTracer.tiles.set(2, 2);
  const arr = pathTracer._pathTracer.material.textures;
  arr.magFilter = THREE.NearestFilter; arr.minFilter = THREE.NearestFilter;
  return pathTracer;
}
function syncPathTracer() {
  const pt = ensurePathTracer();
  pt.bounces = S.bounces; pt.transmissiveBounces = 10;
  if (ptDirty || !cyc) {
    buildCycles();
    pt.textureSize.set(E.built.atlasSize[0], E.built.atlasSize[1]);
    pt.setScene(cyc.scene, camera);
    ptDirty = false; ptCamDirty = false; lastJitter = -1; denoiser.ready = false;
  } else if (ptCamDirty) { pt.updateCamera(); ptCamDirty = false; denoiser.ready = false; lastJitter = -1; }
}
function cyclesStep() {
  const n = Math.floor(pathTracer.samples);
  if (n !== lastJitter) {
    lastJitter = n;
    const r = cyc.base.clone().sub(cyc.sun.target.position).length();
    const a = halton(n + 1, 2) * Math.PI * 2, q = Math.sqrt(halton(n + 1, 3)) * S.softness * 0.012 * r;
    const dir = sunDirection(S.az, S.el), side = new THREE.Vector3(-dir.z, 0, dir.x).normalize(), up = new THREE.Vector3().crossVectors(dir, side);
    cyc.sun.position.copy(cyc.base).addScaledVector(side, Math.cos(a) * q).addScaledVector(up, Math.sin(a) * q);
    cyc.sun.updateMatrixWorld();
    // se actualiza la dirección sin reiniciar la acumulación
    const lights = cyc.scene.children.filter(o => o.isLight).sort((x, y) => x.uuid < y.uuid ? 1 : x.uuid > y.uuid ? -1 : 0);
    pathTracer._pathTracer.material.lights.updateFrom(lights, []);
  }
  persp.bokehSize = S.aperture * S.aperture * 900;
  pathTracer.renderSample();
}
function cyclesImage(w, h) {
  return withClouds(denoised(w, h), w, h);
}
// El trazador no sabe dibujar nubes: se ponen encima, respetando lo que la obra tapa
function withClouds(texture, w, h) {
  if (!clouds) return texture;
  if (!compRT) {
    compRT = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType });
    depthOnly ||= new THREE.MeshBasicMaterial({ colorWrite: false, side: THREE.DoubleSide });
    compQuad = new FullScreenQuad(new THREE.MeshBasicMaterial({ depthTest: false, depthWrite: false, toneMapped: false }));
  }
  compRT.setSize(w, h);
  const back = cyc.scene.background, auto = renderer.autoClear;
  renderer.autoClear = false;
  renderer.setRenderTarget(compRT); renderer.clear();
  compQuad.material.map = texture; compQuad.render(renderer);
  cyc.scene.background = null; cyc.scene.overrideMaterial = depthOnly;
  renderer.render(cyc.scene, camera);
  cyc.scene.background = back; cyc.scene.overrideMaterial = null;
  const home = clouds.parent, shown = clouds.visible;
  const holder = new THREE.Scene(); holder.add(clouds); clouds.visible = true;
  renderer.render(holder, camera);
  home.add(clouds); clouds.visible = shown;
  renderer.autoClear = auto; renderer.setRenderTarget(null);
  return compRT.texture;
}
function denoised(w, h) {
  if (S.denoise <= 0) return pathTracer.target.texture;
  denoiser.resize(w, h);
  if (!denoiser.ready) denoiser.guides(cyc.scene, camera);
  const blur = S.aperture > 0 && camera === persp;
  return denoiser.run(pathTracer.target.texture, pathTracer.samples, S.denoise * (blur ? 0.6 : 1), blur ? 0 : 1);
}

/* ───────── Bucle ───────── */
let lastT = performance.now();
export const keys = new Set();
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.1, (now - lastT) / 1000); lastT = now;
  if (E.busy || E.updating || !E.built || document.hidden) return;
  if (renderer.getContext().isContextLost()) return;
  if (E.home && (samples >= 3 || S.mode !== 'eevee')) return;
  if (keys.size) fly(keys, dt);
  const W = renderer.domElement.width, H = renderer.domElement.height;
  if (S.mode === 'cycles' && !ptBroken) {
    try {
      syncPathTracer();
      const max = S.cycSamples;
      if (pathTracer.samples < 1) ptStart = now;
      let drew = false;
      if (pathTracer.samples < max) { cyclesStep(); drew = true; }
      // el filtro de ruido se refresca cada poco para no frenar el cálculo
      if (needShow || drew && (now - lastDenoise > 350 || pathTracer.samples >= max) && pathTracer.samples >= 1) {
        post.render(cyclesImage(W, H), W, H, postParams(false));
        drawOverlay();
        lastDenoise = now; needShow = false;
      }
      E.onSamples(pathTracer.isCompiling ? 'Preparando Cycles (la primera vez tarda un poco)…' : `Cycles · ${Math.floor(Math.min(pathTracer.samples, max))}/${max} muestras · ${((now - ptStart) / 1000).toFixed(0)} s`);
    } catch (e) {
      console.error(e); ptBroken = true; E.onStatus('Cycles no disponible: ' + e.message, true); setMode('eevee'); E.onMode?.();
    }
    return;
  }
  const max = S.mode === 'eevee' ? (E.built.huge ? Math.min(16, S.eeveeSamples) : S.eeveeSamples) : 8;
  if (samples < max) {
    eeveeSample(samples, W, H); samples++;
    post.render(accumA.texture, W, H, postParams(false));
    drawOverlay();
  } else if (needShow) { post.render(accumA.texture, W, H, postParams(false)); drawOverlay(); }
  needShow = false;
  E.onSamples(S.mode === 'eevee' && samples < max ? `EEVEE · ${samples}/${max}` : null);
}
export const refreshPost = () => { needShow = true; };

/* ───────── Renderizar a imagen ───────── */
async function gpuDone() {
  const gl = renderer.getContext(), sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
  gl.flush();
  do { await sleep(0); } while (gl.clientWaitSync(sync, 0, 0) === gl.TIMEOUT_EXPIRED);
  gl.deleteSync(sync);
}
// Lee una parte de la imagen ya revelada
function readImage(texture, w, h, params) {
  const out = new THREE.WebGLRenderTarget(w, h, { depthBuffer: false });
  post.render(texture, w, h, params, out);
  const px = new Uint8Array(w * h * 4);
  renderer.readRenderTargetPixels(out, 0, 0, w, h, px);
  renderer.setRenderTarget(null);
  out.dispose();
  const img = new ImageData(w, h), d = img.data, row = w * 4;
  for (let y = 0; y < h; y++) d.set(px.subarray((h - 1 - y) * row, (h - y) * row), y * row);
  for (let i = 3; i < d.length; i += 4) { const a = d[i]; if (a > 0 && a < 255) for (let k = 1; k < 4; k++) d[i - k] = Math.min(255, d[i - k] * 255 / a); }
  return img;
}
export function maxSide() { return Math.min(renderer.capabilities.maxTextureSize, lowMemory() ? 3840 : 7680); }
// Prepara la escena para exportar y la restaura al terminar
export async function session(job) {
  if (E.busy) return;
  E.busy = true;
  const saved = saveCamera();
  for (const l of E.userLights) l.helper.visible = false;
  renderer.domElement.style.visibility = 'hidden';
  try { return await job(); }
  finally {
    E.busy = false;
    camera.position.copy(saved.p); controls.target.copy(saved.t); camera.lookAt(controls.target); ortho.userData.half = saved.half; camera.zoom = saved.z;
    if (pathTracer) pathTracer.tiles.set(2, 2);
    denoiser.dispose();
    renderer.domElement.style.visibility = '';
    for (const l of E.userLights) l.helper.visible = S.mode !== 'cycles';
    ptCamDirty = true; resize();
  }
}

// La imagen se calcula por partes para que la tarjeta gráfica nunca tenga que guardarla entera
let tileScale = 1;
function tilesFor(w, h, engine) {
  const size = Math.max(384, Math.round((engine === 'cycles' ? (lowMemory() || weakGPU ? 768 : 1280) : (lowMemory() || weakGPU ? 1024 : 2048)) * tileScale));
  if (w <= size && h <= size) return [{ x: 0, y: 0, w, h, rx: 0, ry: 0, rw: w, rh: h }];
  const margin = 96, core = size - margin * 2, out = [];
  for (let y = 0; y < h; y += core) for (let x = 0; x < w; x += core) {
    const cw = Math.min(core, w - x), ch = Math.min(core, h - y);
    const rx = Math.max(0, x - margin), ry = Math.max(0, y - margin);
    out.push({ x, y, w: cw, h: ch, rx, ry, rw: Math.min(w, x + cw + margin) - rx, rh: Math.min(h, y + ch + margin) - ry });
  }
  return out;
}
const lost = () => renderer.getContext().isContextLost();

export async function renderImage(job) {
  for (let attempt = 0; ; attempt++) {
    try {
      const out = await renderTiles(job);
      if (!lost()) return out;
    } catch (e) {
      if (!lost()) throw e;
    }
    if (attempt >= 2) break;
    // la tarjeta se quedó sin memoria: se espera a que vuelva y se reintenta con partes más pequeñas
    tileScale *= 0.6;
    job.onProgress?.(0, 'La tarjeta gráfica se llenó: reintentando con partes más pequeñas…');
    for (let i = 0; i < 100 && lost(); i++) await sleep(100);
    if (lost()) break;
    await sleep(300);
  }
  throw new Error('la tarjeta gráfica se quedó sin memoria. Recarga la página, cierra otras pestañas o programas y vuelve a intentar.');
}

async function renderTiles({ w, h, engine, samples: spp, onProgress = () => {}, cancelled = () => false }) {
  const prevMode = S.mode;
  if (prevMode !== engine) { S.mode = engine; applyMode(); }
  const full = document.createElement('canvas'); full.width = w; full.height = h;
  const g = full.getContext('2d');
  try {
    const tiles = tilesFor(w, h, engine), many = tiles.length > 1;
    const msaa = Math.max(tiles[0].rw, tiles[0].rh) > 1700 && lowMemory() ? 2 : 4;
    sampleRT.dispose(); sampleRT.samples = msaa;
    for (const [index, t] of tiles.entries()) {
      if (cancelled()) return null;
      const part = many ? ` · parte ${index + 1}/${tiles.length}` : '';
      const progress = (p, text) => onProgress((index + p) / tiles.length, text + part);
      setCameraShape(w / h, 1);
      camera.updateMatrixWorld();
      let texture;
      if (engine === 'cycles') {
        renderer.setSize(t.rw, t.rh, false);
        camera.setViewOffset(w, h, t.rx, t.ry, t.rw, t.rh);
        syncPathTracer();
        const n = Math.max(2, Math.ceil(Math.sqrt(t.rw * t.rh / 5e5)));
        pathTracer.tiles.set(n, n);
        pathTracer.updateCamera(); pathTracer.reset(); lastJitter = -1; denoiser.ready = false;
        let batch = 1;
        while (pathTracer.samples < spp - 1e-3) {
          if (cancelled()) return null;
          if (lost()) throw new Error('contexto perdido');
          const t0 = performance.now();
          for (let i = 0; i < batch && pathTracer.samples < spp - 1e-3; i++) cyclesStep();
          await gpuDone();
          const ms = performance.now() - t0;
          // ajusta el tamaño del lote para aprovechar la tarjeta sin congelar la página
          batch = Math.max(1, Math.min(64, Math.round(batch * Math.min(2, 90 / Math.max(1, ms)))));
          progress(pathTracer.samples / spp, pathTracer.isCompiling ? 'Preparando Cycles…' : `Cycles: ${Math.floor(pathTracer.samples)}/${spp} muestras`);
        }
        progress(1, 'Quitando ruido…'); await tick();
        texture = cyclesImage(t.rw, t.rh);
      } else {
        for (const r of [sampleRT, accumA, accumB]) r.setSize(t.rw, t.rh);
        const n = engine === 'eevee' ? spp : 8;
        for (let i = 0; i < n; i++) {
          if (cancelled()) return null;
          if (lost()) throw new Error('contexto perdido');
          eeveeSample(i, t.rw, t.rh, { fw: w, fh: h, x: t.rx, y: t.ry });
          if (i % 4 === 3 || t.rw * t.rh > 3e6) { await gpuDone(); progress((i + 1) / n, `Renderizando ${i + 1}/${n}`); }
        }
        texture = accumA.texture;
      }
      const params = { ...postParams(true), region: [t.rx / w, 1 - (t.ry + t.rh) / h, t.rw / w, t.rh / h] };
      g.putImageData(readImage(texture, t.rw, t.rh, params), t.rx, t.ry, t.x - t.rx, t.y - t.ry, t.w, t.h);
    }
    return full;
  } finally {
    camera.clearViewOffset();
    sampleRT.dispose(); sampleRT.samples = 4;
    if (prevMode !== engine) { S.mode = prevMode; applyMode(); }
  }
}

// Recupera la escena si el navegador reinició la tarjeta gráfica
export function restoreScene() {
  // las obras enormes no guardan copia de la geometría: hay que rehacerla
  if (E.built?.huge) rebuild(false);
  skyKey = ''; ptDirty = true; disposeCycles(); pathTracer = null; denoiser.dispose(); post.w = post.h = 0;
  if (S.mode === 'cycles') { S.mode = 'eevee'; }
  applyMode(); resize();
}
