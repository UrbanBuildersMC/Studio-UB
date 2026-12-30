// Convierte un estado de bloque ("minecraft:oak_stairs[facing=east]") en caras (quads) listas para dibujar.
// Usa los modelos del juego si se cargó el .jar; si no, formas propias.

export const DIRS = ['down', 'up', 'north', 'south', 'west', 'east'];
export const NORMALS = [[0, -1, 0], [0, 1, 0], [0, 0, -1], [0, 0, 1], [-1, 0, 0], [1, 0, 0]];
export const OPP = [1, 0, 3, 2, 5, 4];

// Esquinas de cada cara en orden: arriba-izq, abajo-izq, abajo-der, arriba-der (vista desde fuera)
function corners(dir, a, b) {
  const [x0, y0, z0] = a, [x1, y1, z1] = b;
  switch (dir) {
    case 0: return [[x0, y0, z1], [x0, y0, z0], [x1, y0, z0], [x1, y0, z1]];
    case 1: return [[x0, y1, z0], [x0, y1, z1], [x1, y1, z1], [x1, y1, z0]];
    case 2: return [[x1, y1, z0], [x1, y0, z0], [x0, y0, z0], [x0, y1, z0]];
    case 3: return [[x0, y1, z1], [x0, y0, z1], [x1, y0, z1], [x1, y1, z1]];
    case 4: return [[x0, y1, z0], [x0, y0, z0], [x0, y0, z1], [x0, y1, z1]];
    default: return [[x1, y1, z1], [x1, y0, z1], [x1, y0, z0], [x1, y1, z0]];
  }
}
function autoUV(dir, p) {
  const [x, y, z] = p;
  switch (dir) {
    case 0: return [x, 16 - z];
    case 1: return [x, z];
    case 2: return [16 - x, 16 - y];
    case 3: return [x, 16 - y];
    case 4: return [z, 16 - y];
    default: return [16 - z, 16 - y];
  }
}
const rectUV = ([u0, v0, u1, v1]) => [[u0, v0], [u0, v1], [u1, v1], [u1, v0]];

function dirOf(n) {
  let best = 0, d = -9;
  NORMALS.forEach((m, i) => { const k = m[0] * n[0] + m[1] * n[1] + m[2] * n[2]; if (k > d) { d = k; best = i; } });
  return best;
}
function rotX(p, deg, c = 8) { let [x, y, z] = [p[0] - c, p[1] - c, p[2] - c]; for (let i = 0; i < ((deg / 90) & 3); i++) [y, z] = [z, -y]; return [x + c, y + c, z + c]; }
function rotY(p, deg, c = 8) { let [x, y, z] = [p[0] - c, p[1] - c, p[2] - c]; for (let i = 0; i < ((deg / 90) & 3); i++) [x, z] = [-z, x]; return [x + c, y + c, z + c]; }

// Rotación del estado de bloque completo
function rotateQuad(q, x, y, uvlock) {
  if (!x && !y) return q;
  const pos = q.pos.map(p => rotY(rotX(p, x), y));
  const n = rotY(rotX(q.normal, x, 0), y, 0);
  const dir = dirOf(n);
  return { ...q, pos, normal: n, cull: q.cull < 0 ? -1 : dirOf(rotY(rotX(NORMALS[q.cull], x, 0), y, 0)), uv: uvlock ? pos.map(p => autoUV(dir, p)) : q.uv };
}

function faceQuad(dir, from, to, tex, { uv, rot = 0, cull, tint = -1 } = {}) {
  const pos = corners(dir, from, to);
  let uvs = uv ? rectUV(uv) : pos.map(p => autoUV(dir, p));
  const k = (rot / 90) & 3;
  if (k) uvs = uvs.map((_, i) => uvs[(i + k) & 3]);
  const axis = [1, 1, 2, 2, 0, 0][dir];
  const onEdge = [from[1] <= 0, to[1] >= 16, from[2] <= 0, to[2] >= 16, from[0] <= 0, to[0] >= 16][dir];
  void axis;
  return { pos, uv: uvs, tex, tint, normal: NORMALS[dir].slice(), cull: cull !== undefined ? cull : onEdge ? dir : -1 };
}

/* ───────── Formas propias ───────── */
// caja(from, to, texturas) — texturas: nombre, o {top, bottom, side, north, ...}
function box(from, to, t, extra = {}) {
  const pick = d => typeof t === 'string' ? t : t[DIRS[d]] || (d === 1 ? t.top : d === 0 ? t.bottom || t.top : t.side) || t.side;
  return [0, 1, 2, 3, 4, 5].map(d => faceQuad(d, from, to, pick(d), extra));
}
function cross(tex, tint = -1) {
  const out = [];
  for (const [a, b] of [[[0.8, 0.8], [15.2, 15.2]], [[0.8, 15.2], [15.2, 0.8]]]) {
    const pos = [[a[0], 16, a[1]], [a[0], 0, a[1]], [b[0], 0, b[1]], [b[0], 16, b[1]]];
    const uv = rectUV([0, 0, 16, 16]);
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const n = [-(b[1] - a[1]) / len, 0, (b[0] - a[0]) / len];
    out.push({ pos, uv, tex, tint, normal: n, cull: -1 });
    // la cara trasera va un poco separada para que el trazador no la confunda con la delantera
    out.push({ pos: [pos[3], pos[2], pos[1], pos[0]].map(v => [v[0] - n[0] * 0.06, v[1], v[2] - n[2] * 0.06]), uv: [uv[3], uv[2], uv[1], uv[0]], tex, tint, normal: [-n[0], 0, -n[2]], cull: -1 });
  }
  return out;
}
const YROT = { north: 0, east: 90, south: 180, west: 270 };
const turn = (quads, deg) => quads.map(q => rotateQuad(q, 0, deg, true));
const turnKeepUV = (quads, deg) => quads.map(q => rotateQuad(q, 0, deg, false));

export function parseState(s) {
  const i = s.indexOf('[');
  const name = (i < 0 ? s : s.slice(0, i)).replace(/^minecraft:/, '');
  const props = {};
  if (i >= 0) for (const kv of s.slice(i + 1, -1).split(',')) { const [k, v] = kv.split('='); props[k] = v; }
  return { name, props };
}

const PLANT = /(_sapling|tulip|poppy|dandelion|blue_orchid|allium|azure_bluet|oxeye_daisy|cornflower|lily_of_the_valley|wither_rose|torchflower|^short_grass|^grass$|^tall_grass|fern$|dead_bush|^seagrass|tall_seagrass|^kelp|sugar_cane|^wheat$|carrots|potatoes|beetroots|_mushroom$|_fungus$|_roots$|cobweb|sunflower|lilac|rose_bush|peony|nether_sprouts|nether_wart$|sweet_berry_bush|_bush$|_crop$|_stem$|hanging_roots|spore_blossom|_coral$|_coral_fan$|_vines(_plant)?$|^fire|soul_fire|amethyst_cluster|_amethyst_bud|^pointed_dripstone|small_dripleaf|pitcher|bamboo_sapling|leaf_litter|dry_grass|flower$)/;

function baseTexture(name) {
  return name.replace(/^waxed_/, '').replace(/_(stairs|slab|fence_gate|fence|wall|button|pressure_plate)$/, '');
}
function materialTexture(name) {
  let b = baseTexture(name);
  if (/^(oak|spruce|birch|jungle|acacia|dark_oak|mangrove|cherry|pale_oak|bamboo|crimson|warped)$/.test(b)) return b + '_planks';
  if (b === 'brick') return 'bricks';
  if (/brick$|tile$/.test(b)) return b + 's';
  if (b === 'quartz' || b === 'smooth_quartz') return 'quartz_block_side';
  if (b === 'purpur') return 'purpur_block';
  if (b === 'smooth_sandstone') return 'sandstone_top';
  if (b === 'smooth_red_sandstone') return 'red_sandstone_top';
  if (b === 'petrified_oak') return 'oak_planks';
  if (b === 'snow') return 'snow';
  if (b === 'moss') return 'moss_block';
  return b;
}

function cubeTextures(name, p) {
  if (/(_log|_stem|_hyphae|_wood)$/.test(name) && !/mushroom/.test(name)) {
    const bark = name.replace(/_wood$/, '_log').replace(/_hyphae$/, '_stem');
    const top = /_wood$|_hyphae$/.test(name) ? bark : bark + '_top';
    return { top, side: bark, axis: p.axis };
  }
  switch (name) {
    case 'grass_block': return { top: 'grass_block_top', bottom: 'dirt', side: 'grass_block_side' };
    case 'podzol': return { top: 'podzol_top', bottom: 'dirt', side: 'podzol_side' };
    case 'mycelium': return { top: 'mycelium_top', bottom: 'dirt', side: 'mycelium_side' };
    case 'dirt_path': case 'grass_path': return { top: 'dirt_path_top', bottom: 'dirt', side: 'dirt_path_side' };
    case 'farmland': return { top: 'farmland', side: 'dirt' };
    case 'sandstone': return { top: 'sandstone_top', bottom: 'sandstone_bottom', side: 'sandstone' };
    case 'red_sandstone': return { top: 'red_sandstone_top', bottom: 'red_sandstone_bottom', side: 'red_sandstone' };
    case 'quartz_block': return { top: 'quartz_block_top', side: 'quartz_block_side' };
    case 'quartz_pillar': case 'purpur_pillar': case 'bone_block': case 'hay_block': case 'basalt': case 'polished_basalt': case 'deepslate': case 'muddy_mangrove_roots':
      return { top: name + '_top', side: name === 'deepslate' ? 'deepslate' : name + '_side', axis: p.axis };
    case 'tnt': return { top: 'tnt_top', bottom: 'tnt_bottom', side: 'tnt_side' };
    case 'melon': return { top: 'melon_top', side: 'melon_side' };
    case 'pumpkin': return { top: 'pumpkin_top', side: 'pumpkin_side' };
    case 'carved_pumpkin': case 'jack_o_lantern': return { top: 'pumpkin_top', side: 'pumpkin_side', [p.facing || 'north']: name === 'jack_o_lantern' ? 'jack_o_lantern' : 'carved_pumpkin' };
    case 'crafting_table': return { top: 'crafting_table_top', bottom: 'oak_planks', side: 'crafting_table_side' };
    case 'bookshelf': return { top: 'oak_planks', side: 'bookshelf' };
    case 'furnace': case 'smoker': case 'blast_furnace': return { top: name + '_top', side: name + '_side', [p.facing || 'north']: name + '_front' };
    case 'ancient_debris': return { top: 'ancient_debris_top', side: 'ancient_debris_side' };
    case 'redstone_lamp': return p.lit === 'true' ? 'redstone_lamp_lit' : 'redstone_lamp';
    case 'barrel': return { top: 'barrel_top', bottom: 'barrel_bottom', side: 'barrel_side' };
    case 'magma_block': return 'magma';
    case 'snow_block': return 'snow';
    case 'smooth_quartz': return 'quartz_block_side';
    case 'smooth_sandstone': return 'sandstone_top';
    case 'smooth_red_sandstone': return 'red_sandstone_top';
  }
  return name.replace(/^waxed_/, '').replace(/^infested_/, '');
}

function builtin(name, p) {
  const wall = d => p[d] && p[d] !== 'false' && p[d] !== 'none';
  if (name === 'water' || name === 'bubble_column') {
    const h = +p.level ? 12 : 14;
    return box([0, 0, 0], [16, p.above === '1' ? 16 : h, 16], 'water_still', { tint: 2 });
  }
  if (name === 'lava') return box([0, 0, 0], [16, p.above === '1' ? 16 : 14, 16], 'lava_still');
  if (/_stairs$/.test(name)) {
    const t = materialTexture(name), top = p.half === 'top', y0 = top ? 8 : 0, u0 = top ? 0 : 8;
    const shape = p.shape || 'straight';
    let q = box([0, y0, 0], [16, y0 + 8, 16], t);
    // En el marco "facing=east": la parte alta está en x 8..16; izquierda = norte
    const part = (x0, z0, x1, z1) => q.push(...box([x0, u0, z0], [x1, u0 + 8, z1], t));
    if (shape === 'straight') part(8, 0, 16, 16);
    else if (shape === 'outer_left') part(8, 0, 16, 8);
    else if (shape === 'outer_right') part(8, 8, 16, 16);
    else if (shape === 'inner_left') { part(8, 0, 16, 16); part(0, 0, 8, 8); }
    else { part(8, 0, 16, 16); part(0, 8, 8, 16); }
    return turn(q, (YROT[p.facing || 'east'] + 270) % 360);
  }
  if (/_slab$/.test(name)) {
    const t = materialTexture(name);
    return p.type === 'double' ? box([0, 0, 0], [16, 16, 16], t) : p.type === 'top' ? box([0, 8, 0], [16, 16, 16], t) : box([0, 0, 0], [16, 8, 16], t);
  }
  if (/_fence$/.test(name)) {
    const t = materialTexture(name), q = box([6, 0, 6], [10, 16, 10], t);
    for (const d in YROT) if (wall(d)) q.push(...turn([...box([7, 12, 0], [9, 15, 6], t), ...box([7, 6, 0], [9, 9, 6], t)], YROT[d]));
    return q;
  }
  if (/_wall$/.test(name) && !/banner|sign|torch|head|skull|fan/.test(name)) {
    const t = materialTexture(name), q = p.up === 'false' ? [] : box([4, 0, 4], [12, 16, 12], t);
    for (const d in YROT) if (wall(d)) q.push(...turn(box([5, 0, 0], [11, p[d] === 'tall' ? 16 : 14, 8], t), YROT[d]));
    return q.length ? q : box([4, 0, 4], [12, 16, 12], t);
  }
  if (/_pane$|^iron_bars$|copper_bars$/.test(name)) {
    const t = /_pane$/.test(name) ? name.replace(/_pane$/, '') : name;
    const q = box([7, 0, 7], [9, 16, 9], t);
    let any = false;
    for (const d in YROT) if (wall(d)) { any = true; q.push(...turn(box([7, 0, 0], [9, 16, 7], t), YROT[d])); }
    if (!any) return [...box([7, 0, 0], [9, 16, 16], t)];
    return q;
  }
  if (/_fence_gate$/.test(name)) {
    const t = materialTexture(name);
    let q = [...box([0, 5, 7], [2, 16, 9], t), ...box([14, 5, 7], [16, 16, 9], t)];
    if (p.open === 'true') q.push(...box([0, 6, 9], [2, 15, 15], t), ...box([14, 6, 9], [16, 15, 15], t));
    else q.push(...box([2, 6, 7], [14, 9, 9], t), ...box([2, 12, 7], [14, 15, 9], t), ...box([6, 9, 7], [10, 12, 9], t));
    return turn(q, (YROT[p.facing || 'south'] + 180) % 360);
  }
  if (/_trapdoor$/.test(name)) {
    if (p.open === 'true') return turnKeepUV(box([0, 0, 13], [16, 16, 16], name), YROT[p.facing || 'north']);
    return box([0, p.half === 'top' ? 13 : 0, 0], [16, p.half === 'top' ? 16 : 3, 16], name);
  }
  if (/_door$/.test(name)) {
    // facing = hacia dónde mira quien la colocó; la hoja cerrada queda en el lado opuesto
    let yaw = YROT[p.facing || 'north'];
    if (p.open === 'true') yaw = (yaw + (p.hinge === 'right' ? 270 : 90)) % 360;
    return turnKeepUV(box([0, 0, 13], [16, 16, 16], name + (p.half === 'upper' ? '_top' : '_bottom')), yaw);
  }
  if (/_carpet$/.test(name) || name === 'moss_carpet') return box([0, 0, 0], [16, 1, 16], name === 'moss_carpet' ? 'moss_block' : name.replace(/_carpet$/, '_wool'));
  if (name === 'snow') return box([0, 0, 0], [16, Math.min(16, 2 * (+p.layers || 1)), 16], 'snow');
  if (/_pressure_plate$/.test(name)) return box([1, 0, 1], [15, 1, 15], materialTexture(name).replace(/^(light|heavy)_weighted$/, m => m.startsWith('light') ? 'gold_block' : 'iron_block'));
  if (/_button$/.test(name)) {
    const t = materialTexture(name);
    let q = box([5, 0, 6], [11, 2, 10], t, { cull: -1 });
    if (p.face === 'ceiling') return box([5, 14, 6], [11, 16, 10], t);
    if (p.face === 'floor') return q;
    return turn(box([5, 6, 14], [11, 10, 16], t), YROT[p.facing || 'north']);
  }
  if (/torch$/.test(name)) {
    const t = /soul/.test(name) ? 'soul_torch' : /redstone/.test(name) ? (p.lit === 'false' ? 'redstone_torch_off' : 'redstone_torch') : /copper/.test(name) ? 'copper_torch' : 'torch';
    const wallT = /wall/.test(name);
    const stick = box([7, wallT ? 3 : 0, wallT ? 12 : 7], [9, wallT ? 13 : 10, wallT ? 14 : 9], 'oak_log', { cull: -1 });
    const tip = box([6.8, wallT ? 11 : 8, wallT ? 11.8 : 6.8], [9.2, wallT ? 13.5 : 10.5, wallT ? 14.2 : 9.2], 'glowstone', { cull: -1 }).map(q => ({ ...q, glow: t }));
    const q = [...stick, ...tip];
    return wallT ? turn(q, (YROT[p.facing || 'north'] + 0) % 360) : q;
  }
  if (/lantern$/.test(name) && !/sea_lantern|jack_o/.test(name)) {
    const y = p.hanging === 'true' ? 1 : 0;
    const t = /soul/.test(name) ? 'sea_lantern' : 'glowstone';
    const q = [...box([5, y, 5], [11, y + 1, 11], 'chain', { cull: -1 }), ...box([5.5, y + 1, 5.5], [10.5, y + 6, 10.5], t, { cull: -1 }), ...box([5, y + 6, 5], [11, y + 7, 11], 'blackstone', { cull: -1 }), ...box([6, y + 7, 6], [10, y + 9, 10], 'blackstone', { cull: -1 })];
    if (y) q.push(...box([7, 10, 7], [9, 16, 9], 'blackstone', { cull: -1 }));
    return q;
  }
  if (/chain$/.test(name)) {
    const q = box([6.8, 0, 6.8], [9.2, 16, 9.2], 'chain');
    return p.axis === 'x' ? q.map(v => rotateQuad(rotateQuad(v, 90, 0), 0, 90)) : p.axis === 'z' ? q.map(v => rotateQuad(v, 90, 0)) : q;
  }
  if (name === 'end_rod' || name === 'lightning_rod') {
    const t = name === 'end_rod' ? 'quartz_block_side' : 'copper_block';
    let q = [...box([7, 1, 7], [9, 16, 9], t), ...box([6, 0, 6], [10, 1, 10], 'purpur_block')];
    const f = p.facing || 'up';
    if (f === 'up') return q;
    if (f === 'down') return q.map(v => rotateQuad(v, 180, 0));
    return q.map(v => rotateQuad(rotateQuad(v, 90, 0), 0, (YROT[f] + 180) % 360));
  }
  if (name === 'ladder') return turnKeepUV([faceQuad(2, [0, 0, 15], [16, 16, 16], 'ladder', { cull: -1 })], YROT[p.facing || 'north']);
  if (name === 'vine' || name === 'glow_lichen' || name === 'sculk_vein' || name === 'resin_clump') {
    const q = [];
    for (const d in YROT) if (p[d] === 'true') q.push(...turnKeepUV([faceQuad(3, [0, 0, 0], [16, 16, 0.3], name, { cull: -1, tint: name === 'vine' ? 1 : -1 })], YROT[d]));
    if (p.up === 'true') q.push(faceQuad(0, [0, 15.7, 0], [16, 16, 16], name, { cull: -1, tint: name === 'vine' ? 1 : -1 }));
    if (p.down === 'true') q.push(faceQuad(1, [0, 0, 0], [16, 0.3, 16], name, { cull: -1 }));
    return q;
  }
  if (/rail$/.test(name)) {
    const q = [faceQuad(1, [0, 0, 0], [16, 1, 16], name, { cull: -1 })];
    return /east/.test(p.shape || '') && /west/.test(p.shape || '') ? turnKeepUV(q, 90) : q;
  }
  if (name === 'redstone_wire') return [faceQuad(1, [0, 0, 0], [16, 0.25, 16], 'redstone_wire', { cull: -1 })];
  if (name === 'lily_pad') return [faceQuad(1, [0, 0, 0], [16, 0.25, 16], 'lily_pad', { cull: -1, tint: 1 })];
  if (name === 'repeater' || name === 'comparator') return turn(box([0, 0, 0], [16, 2, 16], 'smooth_stone'), YROT[p.facing || 'north']);
  if (/_bed$/.test(name)) {
    const c = name.replace(/_bed$/, '') + '_wool';
    const q = [...box([0, 3, 0], [16, 9, 16], { side: c, top: c, bottom: 'oak_planks' })];
    for (const x of [0, 13]) q.push(...box([x, 0, p.part === 'head' ? 0 : 13], [x + 3, 3, p.part === 'head' ? 3 : 16], 'oak_planks'));
    if (p.part === 'head') q.push(...box([1, 9, 1], [15, 10.5, 8], 'white_wool'));
    return turn(q, YROT[p.facing || 'north']);
  }
  if (/chest$/.test(name)) return turn(box([1, 0, 1], [15, 14, 15], { side: 'oak_planks', north: 'chest', top: 'oak_planks' }), YROT[p.facing || 'north']);
  if (/(_sign)$/.test(name)) {
    const wood = name.replace(/_(wall_)?(hanging_)?sign$/, '') + '_planks';
    if (/hanging/.test(name)) return box([1, 0, 7], [15, 10, 9], wood);
    if (/wall/.test(name)) return turn(box([0, 4.5, 14], [16, 12.5, 16], wood), YROT[p.facing || 'north']);
    return turn([...box([7, 0, 7], [9, 9, 9], wood), ...box([0, 9, 7], [16, 17, 9], wood)], Math.round((+p.rotation || 0) / 4) * 90 % 360);
  }
  if (/_banner$/.test(name)) {
    const c = name.replace(/_(wall_)?banner$/, '') + '_wool';
    if (/wall/.test(name)) return turn(box([1, -12, 14], [15, 15, 15], c), YROT[p.facing || 'north']);
    return turn([...box([7, 0, 7], [9, 28, 9], 'oak_log'), ...box([1, 2, 9], [15, 28, 10], c)], Math.round((+p.rotation || 0) / 4) * 90 % 360);
  }
  if (/(head|skull)$/.test(name) && name !== 'piston_head') return box([4, 0, 4], [12, 8, 12], /creeper/.test(name) ? 'moss_block' : /zombie/.test(name) ? 'green_terracotta' : /skeleton/.test(name) ? 'bone_block_side' : 'brown_terracotta', { cull: -1 });
  if (/^(potted_|flower_pot)/.test(name)) {
    const q = box([5, 0, 5], [11, 6, 11], 'terracotta', { cull: -1 });
    if (name.startsWith('potted_')) q.push(...cross(name.slice(7)).map(c => ({ ...c, pos: c.pos.map(v => [4 + v[0] / 2, 6 + v[1] * 0.6, 4 + v[2] / 2]) })));
    return q;
  }
  if (name === 'cauldron' || /_cauldron$/.test(name) || name === 'composter' || name === 'hopper') {
    const t = name === 'composter' ? 'oak_planks' : 'blackstone';
    return [...box([0, 0, 0], [16, 3, 16], t), ...box([0, 3, 0], [2, 16, 16], t), ...box([14, 3, 0], [16, 16, 16], t), ...box([2, 3, 0], [14, 16, 2], t), ...box([2, 3, 14], [14, 16, 16], t)];
  }
  if (/candle$/.test(name)) { const t = name === 'candle' ? 'sand' : name.replace('_candle', '_wool'); return box([7, 0, 7], [9, 6, 9], t, { cull: -1 }); }
  if (/anvil$/.test(name)) return turn([...box([2, 0, 2], [14, 4, 14], 'blackstone'), ...box([5, 4, 4], [11, 10, 12], 'blackstone'), ...box([3, 10, 0], [13, 16, 16], 'blackstone')], YROT[p.facing || 'north']);
  if (name === 'enchanting_table') return box([0, 0, 0], [16, 12, 16], { side: 'obsidian', top: 'red_wool' });
  if (name === 'daylight_detector') return box([0, 0, 0], [16, 6, 16], 'oak_planks');
  if (name === 'cake') return box([1, 0, 1], [15, 8, 15], { side: 'pink_terracotta', top: 'white_wool' });
  if (name === 'lever') return [...box([5, 0, 4], [11, 3, 12], 'cobblestone'), ...box([7, 3, 7], [9, 11, 9], 'oak_log')];
  if (name === 'bamboo') return box([6.5, 0, 6.5], [9.5, 16, 9.5], 'bamboo_block', { cull: -1 });
  if (name === 'scaffolding') return [...box([0, 14, 0], [16, 16, 16], 'bamboo_planks'), ...[[0, 0], [14, 0], [0, 14], [14, 14]].flatMap(([x, z]) => box([x, 0, z], [x + 2, 14, z + 2], 'bamboo_planks'))];
  if (name === 'conduit' || name === 'decorated_pot') return box([3, 0, 3], [13, 14, 13], name === 'conduit' ? 'sand' : 'terracotta');
  if (name === 'bell') return box([4, 3, 4], [12, 13, 12], 'gold_block');
  if (name === 'campfire' || name === 'soul_campfire') return [...box([1, 0, 0], [5, 4, 16], 'spruce_log'), ...box([11, 0, 0], [15, 4, 16], 'spruce_log'), ...box([0, 3, 1], [16, 7, 5], 'spruce_log'), ...box([0, 3, 11], [16, 7, 15], 'spruce_log'), ...(p.lit === 'false' ? [] : box([5, 1, 5], [11, 12, 11], name === 'campfire' ? 'lava_still' : 'sea_lantern', { cull: -1 }))];
  if (name === 'stonecutter') return box([0, 0, 0], [16, 9, 16], 'smooth_stone');
  if (name === 'lectern') return [...box([0, 0, 0], [16, 2, 16], 'oak_planks'), ...box([4, 2, 4], [12, 14, 12], 'oak_planks'), ...box([1, 13, 2], [15, 16, 14], 'oak_planks')];
  if (name === 'grindstone') return box([4, 4, 2], [12, 16, 14], 'smooth_stone');
  if (name === 'cactus') return box([1, 0, 1], [15, 16, 15], { side: 'cactus_side', top: 'cactus_top' });
  if (PLANT.test(name)) {
    let t = name.replace(/^wall_/, '');
    if (p.half && /sunflower|lilac|rose_bush|peony|tall_grass|large_fern|tall_seagrass|pitcher_plant/.test(name)) t += p.half === 'upper' ? '_top' : '_bottom';
    if (name === 'grass') t = 'short_grass';
    if (name === 'wheat') t = 'wheat_stage' + (p.age || 7);
    if (/^(carrots|potatoes)$/.test(name)) t = name + '_stage' + Math.min(3, (+p.age || 7) >> 1);
    if (name === 'fire' || name === 'soul_fire') t = name + '_0';
    return cross(t, /grass|fern/.test(name) && !/dry/.test(name) ? 1 : -1);
  }
  const t = cubeTextures(name, p);
  const axis = typeof t === 'object' ? t.axis : null;
  let q = box([0, 0, 0], [16, 16, 16], t, { tint: name === 'grass_block' ? 3 : /leaves$/.test(name) && !/cherry|azalea|pale/.test(name) ? 4 : -1 });
  if (axis === 'x') q = q.map(v => rotateQuad(rotateQuad(v, 90, 0), 0, 90));
  if (axis === 'z') q = q.map(v => rotateQuad(v, 90, 0));
  return q;
}

/* ───────── Modelos del juego ───────── */
function resolveModel(assets, ref, depth = 0) {
  const m = assets.getJSON('models', ref.replace(/^(minecraft:)?/, ''));
  if (!m || depth > 12) return null;
  const parent = m.parent && !/builtin\//.test(m.parent) ? resolveModel(assets, m.parent, depth + 1) : null;
  return { textures: { ...(parent?.textures || {}), ...(m.textures || {}) }, elements: m.elements || parent?.elements || null };
}
function texRef(textures, ref) {
  for (let i = 0; i < 12 && ref; i++) {
    if (typeof ref === 'object') ref = ref.sprite;
    else if (ref[0] === '#') ref = textures[ref.slice(1)];
    else return ref.includes('/') ? ref.replace(/^minecraft:/, '') : 'block/' + ref;
  }
  return 'block/missing';
}
function modelQuads(assets, apply) {
  const model = resolveModel(assets, apply.model);
  if (!model?.elements) return null;
  const out = [];
  for (const el of model.elements) {
    for (const [face, f] of Object.entries(el.faces || {})) {
      const d = DIRS.indexOf(face);
      if (d < 0) continue;
      const cull = f.cullface ? DIRS.indexOf(f.cullface === 'bottom' ? 'down' : f.cullface) : -1;
      const q = faceQuad(d, el.from, el.to, texRef(model.textures, f.texture), { uv: f.uv, rot: f.rotation || 0, cull, tint: f.tintindex !== undefined ? 0 : -1 });
      const r = el.rotation;
      if (r && r.angle) {
        const a = r.angle * Math.PI / 180, c = Math.cos(a), s = Math.sin(a), o = r.origin || [8, 8, 8];
        const k = r.rescale ? 1 / Math.cos(a) : 1;
        const spin = (p, o, k) => {
          let [x, y, z] = [p[0] - o[0], p[1] - o[1], p[2] - o[2]];
          if (r.axis === 'y') { [x, z] = [x * c + z * s, -x * s + z * c]; x *= k; z *= k; }
          else if (r.axis === 'x') { [y, z] = [y * c - z * s, y * s + z * c]; y *= k; z *= k; }
          else { [x, y] = [x * c - y * s, x * s + y * c]; x *= k; y *= k; }
          return [x + o[0], y + o[1], z + o[2]];
        };
        q.pos = q.pos.map(p => spin(p, o, k));
        q.normal = spin(q.normal, [0, 0, 0], 1);
      }
      out.push(rotateQuad(q, apply.x || 0, apply.y || 0, apply.uvlock));
    }
  }
  return out;
}
const matches = (when, p) => {
  if (when.OR) return when.OR.some(w => matches(w, p));
  if (when.AND) return when.AND.every(w => matches(w, p));
  return Object.entries(when).every(([k, v]) => String(v).split('|').includes(String(p[k])));
};
function fromAssets(assets, name, p) {
  const bs = assets.getJSON('blockstates', name);
  if (!bs) return null;
  const pick = a => Array.isArray(a) ? a[0] : a;
  let applies = [];
  if (bs.variants) {
    let best = null, score = -1;
    for (const [key, val] of Object.entries(bs.variants)) {
      const conds = key && key !== 'normal' ? key.split(',').map(kv => kv.split('=')) : [];
      if (conds.some(([k, v]) => p[k] !== undefined && p[k] !== v)) continue;
      const s = conds.filter(([k, v]) => p[k] === v).length;
      if (s > score) { best = val; score = s; }
    }
    if (best) applies.push(pick(best));
  } else if (bs.multipart) {
    for (const part of bs.multipart) if (!part.when || matches(part.when, p)) applies.push(pick(part.apply));
  }
  const out = [];
  for (const a of applies) { const q = modelQuads(assets, a); if (q) out.push(...q); }
  return out.length ? out : null;
}

/* ───────── Propiedades de cada estado ───────── */
export function emissionOf(name, p) {
  if (/^(glowstone|sea_lantern|jack_o_lantern|shroomlight|beacon|conduit|lantern|copper_lantern|.*froglight|lava|fire|end_rod)$/.test(name) || /copper_lantern$/.test(name)) return [1, 0.82, 0.55];
  if (/^soul_(lantern|torch|wall_torch|fire|campfire)$/.test(name)) return [0.35, 0.85, 1];
  if (/^(torch|wall_torch|copper_torch|copper_wall_torch)$/.test(name)) return [1, 0.72, 0.38];
  if (name === 'campfire' && p.lit !== 'false') return [1, 0.6, 0.25];
  if (name === 'redstone_lamp' && p.lit === 'true') return [1, 0.7, 0.4];
  if (/redstone(_wall)?_torch$/.test(name) && p.lit !== 'false') return [1, 0.2, 0.1];
  if (/candle(_cake)?$/.test(name) && p.lit === 'true') return [1, 0.7, 0.35];
  if (/^(furnace|smoker|blast_furnace)$/.test(name) && p.lit === 'true') return [1, 0.6, 0.3];
  if (/copper_bulb$/.test(name) && p.lit === 'true') return [1, 0.75, 0.45];
  if (/^(crying_obsidian|nether_portal|amethyst_cluster|respawn_anchor)$/.test(name)) return [0.55, 0.2, 0.9];
  return null;
}

const NOT_FULL = /_(stairs|slab|fence|fence_gate|wall|pane|door|trapdoor|button|pressure_plate|carpet|sign|banner|bed|head|skull|candle)$|leaves$|glass|water|ice$|snow$|chest$|lantern$|torch$/;

export function blockInfo(state, assets) {
  const { name, props } = parseState(state);
  let quads = null;
  if (assets.loaded && !/^(water|lava|bubble_column)$/.test(name)) quads = fromAssets(assets, name, props);
  if (!quads) quads = builtin(name, props).map(q => ({ ...q, tex: 'block/' + q.tex }));
  if (props.waterlogged === 'true') quads = [...quads, ...box([0.02, 0, 0.02], [15.98, 14, 15.98], 'block/water_still', { tint: 2 })];
  const water = name === 'water' || name === 'bubble_column';
  const translucent = water || /stained_glass|tinted_glass|^ice$|slime_block|honey_block|nether_portal|frosted_ice/.test(name) || name === 'glass' || name === 'glass_pane';
  // ¿Tapa por completo las caras vecinas?
  let full = false;
  if (!translucent && !/leaves$/.test(name) && !/glass|spawner|mangrove_roots|copper_grate/.test(name)) {
    const covered = new Set();
    for (const q of quads) if (q.cull >= 0) {
      const xs = q.pos.map(v => v[0]), ys = q.pos.map(v => v[1]), zs = q.pos.map(v => v[2]);
      const span = a => Math.max(...a) - Math.min(...a);
      if ([span(xs), span(ys), span(zs)].filter(v => v >= 15.99).length >= 2) covered.add(q.cull);
    }
    full = covered.size === 6 && (name !== 'lava') && !(NOT_FULL.test(name) && !(/_slab$/.test(name) && props.type === 'double'));
  }
  return { name, props, quads, full, translucent, water, emission: emissionOf(name, props), leaves: /leaves$/.test(name) };
}
