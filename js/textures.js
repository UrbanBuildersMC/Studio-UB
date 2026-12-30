// Texturas propias (16×16) generadas por código y lectura opcional de las texturas del juego o de un resource pack
import { unzipSync } from 'fflate';

const COLORS = {
  white: [233, 236, 236], orange: [240, 118, 19], magenta: [189, 68, 179], light_blue: [58, 175, 217], yellow: [248, 198, 39], lime: [112, 185, 25],
  pink: [237, 141, 172], gray: [62, 68, 71], light_gray: [142, 142, 134], cyan: [21, 137, 145], purple: [121, 42, 172], blue: [53, 57, 157],
  brown: [114, 71, 40], green: [84, 109, 27], red: [160, 39, 34], black: [20, 21, 25],
};
const TERRA = {
  white: [209, 178, 161], orange: [161, 83, 37], magenta: [149, 88, 108], light_blue: [113, 108, 137], yellow: [186, 133, 35], lime: [103, 117, 52],
  pink: [161, 78, 78], gray: [57, 42, 35], light_gray: [135, 106, 97], cyan: [86, 91, 91], purple: [118, 70, 86], blue: [74, 59, 91],
  brown: [77, 51, 35], green: [76, 83, 42], red: [143, 61, 46], black: [37, 22, 16],
};
const WOOD = {
  oak: [[162, 130, 78], [109, 85, 50]], spruce: [[114, 84, 48], [58, 37, 16]], birch: [[192, 175, 121], [216, 215, 210]], jungle: [[160, 115, 80], [85, 67, 25]],
  acacia: [[168, 90, 50], [103, 96, 86]], dark_oak: [[66, 43, 20], [60, 46, 26]], mangrove: [[117, 54, 48], [84, 66, 41]], cherry: [[226, 178, 172], [54, 33, 44]],
  pale_oak: [[227, 217, 216], [96, 90, 86]], bamboo: [[193, 173, 80], [127, 144, 58]], crimson: [[101, 48, 70], [92, 25, 29]], warped: [[43, 104, 99], [58, 58, 77]],
};
const FLAT = {
  stone: [125, 125, 125], smooth_stone: [158, 158, 158], cobblestone: [122, 121, 122], mossy_cobblestone: [110, 118, 94], andesite: [136, 136, 137], diorite: [189, 188, 189],
  granite: [149, 103, 85], deepslate: [80, 80, 82], cobbled_deepslate: [77, 77, 80], tuff: [108, 109, 102], calcite: [223, 224, 220], dripstone_block: [134, 107, 92],
  bedrock: [85, 85, 85], gravel: [131, 127, 126], sand: [219, 207, 163], red_sand: [190, 102, 33], sandstone: [216, 203, 155], red_sandstone: [181, 97, 31],
  dirt: [134, 96, 67], coarse_dirt: [119, 85, 59], rooted_dirt: [144, 103, 76], podzol: [91, 63, 24], mud: [60, 57, 60], packed_mud: [142, 106, 79], clay: [160, 166, 179],
  grass_block: [110, 150, 65], grass_path: [148, 121, 65], dirt_path: [148, 121, 65], farmland: [100, 66, 40], mycelium: [111, 98, 101], moss: [89, 109, 45],
  snow: [249, 254, 254], ice: [145, 183, 253], packed_ice: [141, 180, 250], blue_ice: [116, 167, 253], obsidian: [15, 11, 25], crying_obsidian: [50, 10, 90],
  netherrack: [97, 38, 38], soul_sand: [81, 62, 50], soul_soil: [75, 57, 46], basalt: [80, 81, 86], blackstone: [42, 36, 41], nether_brick: [44, 21, 26],
  red_nether_brick: [69, 7, 9], end_stone: [219, 222, 158], purpur: [169, 125, 169], quartz: [235, 229, 222], prismarine: [99, 156, 151], dark_prismarine: [51, 91, 75],
  brick: [150, 97, 83], stone_brick: [122, 121, 122], mud_brick: [137, 104, 79], resin: [210, 100, 20], amethyst: [133, 97, 191], sculk: [13, 30, 36],
  iron: [220, 220, 220], gold: [246, 208, 61], diamond: [98, 237, 228], emerald: [42, 203, 87], lapis: [30, 67, 140], redstone: [175, 24, 5], coal: [16, 15, 15],
  netherite: [66, 61, 63], copper: [192, 107, 79], exposed: [161, 125, 103], weathered: [108, 153, 110], oxidized: [82, 162, 132],
  glowstone: [190, 150, 90], sea_lantern: [172, 199, 190], shroomlight: [240, 146, 70], froglight: [245, 240, 180], magma: [142, 63, 31], lava: [212, 90, 18], water: [63, 118, 228],
  hay: [166, 139, 12], melon: [111, 144, 30], pumpkin: [198, 118, 24], cactus: [85, 127, 43], sponge: [195, 192, 74], tnt: [142, 62, 53], bone: [229, 225, 207],
  honey: [251, 185, 52], honeycomb: [229, 148, 29], slime: [112, 192, 91], terracotta: [152, 94, 67], bookshelf: [117, 90, 56], crafting_table: [120, 73, 42],
  furnace: [110, 109, 109], leaves: [72, 110, 42], mushroom_stem: [203, 196, 185], torch: [255, 196, 80], lantern: [106, 91, 83], chain: [55, 60, 75], iron_bars: [137, 139, 136],
  nether_wart: [115, 2, 2], warped_wart: [23, 120, 121], cobweb: [228, 233, 234], rail: [125, 110, 90], ladder: [125, 97, 56], vine: [55, 100, 30], redstone_wire: [170, 10, 0],
};
const FLOWER = { dandelion: [255, 236, 79], poppy: [237, 48, 44], blue_orchid: [47, 191, 249], allium: [190, 122, 250], azure_bluet: [230, 235, 240], red_tulip: [222, 50, 30], orange_tulip: [242, 120, 33], white_tulip: [240, 240, 240], pink_tulip: [235, 180, 235], oxeye_daisy: [235, 238, 240], cornflower: [70, 100, 230], lily_of_the_valley: [245, 250, 245], wither_rose: [30, 30, 25], sunflower: [250, 205, 30], lilac: [185, 135, 185], rose_bush: [200, 30, 30], peony: [230, 180, 240], torchflower: [230, 130, 40] };

function hash(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h >>> 0; }
function rng(seed) { return () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

export function colorOf(name) {
  if (FLOWER[name]) return FLOWER[name];
  if (FLAT[name]) return FLAT[name];
  let m = name.match(/^(light_blue|light_gray|white|orange|magenta|yellow|lime|pink|gray|cyan|purple|blue|brown|green|red|black)_(.*)$/);
  if (m && /wool|carpet|concrete|bed|banner|shulker|stained|candle/.test(m[2])) return COLORS[m[1]];
  if (m && /terracotta/.test(m[2])) return TERRA[m[1]];
  const wood = Object.keys(WOOD).sort((a, b) => b.length - a.length).find(w => new RegExp('(^|_)' + w + '(_|$)').test(name));
  if (wood) return /(_log|_stem|_hyphae|_wood)$/.test(name) && !name.startsWith('stripped') ? WOOD[wood][1] : WOOD[wood][0];
  const key = Object.keys(FLAT).sort((a, b) => b.length - a.length).find(k => name.includes(k));
  if (key) return FLAT[key];
  const h = hash(name);
  return [90 + (h & 127), 90 + ((h >> 8) & 127), 90 + ((h >> 16) & 127)];
}

// Dibuja una textura procedural para el nombre dado
function paint(name) {
  const c = document.createElement('canvas'); c.width = c.height = 16;
  const g = c.getContext('2d'), img = g.createImageData(16, 16), d = img.data, r = rng(hash(name));
  let base = colorOf(name.replace(/_(top|side|bottom|front|end)$/, ''));
  const px = (x, y, col, f = 1, a = 255) => { const i = (y * 16 + x) * 4; d[i] = col[0] * f; d[i + 1] = col[1] * f; d[i + 2] = col[2] * f; d[i + 3] = a; };
  const fill = (col, noise, a = 255) => { for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) px(x, y, col, 1 + (r() - 0.5) * noise, a); };
  const n = name;
  if (/glass/.test(n)) {
    const stained = /stained/.test(n), col = stained ? base : [200, 230, 238];
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
      const edge = x === 0 || y === 0 || x === 15 || y === 15;
      const shine = (x + y === 6 || x + y === 7) && x > 1 && y > 1;
      px(x, y, shine ? [255, 255, 255] : col, 1, edge ? 230 : shine ? 120 : stained ? 110 : 28);
    }
  } else if (/leaves/.test(n)) {
    if (/cherry/.test(n)) base = [230, 165, 195]; else if (/pale/.test(n)) base = [130, 135, 125]; else if (/azalea/.test(n)) base = [95, 125, 48];
    else if (/birch/.test(n)) base = [105, 137, 70]; else if (/spruce/.test(n)) base = [58, 90, 58]; else base = [70, 118, 38];
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) px(x, y, base, 0.55 + r() * 0.75, r() < 0.16 ? 0 : 255);
  } else if (/planks|bookshelf/.test(n)) {
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
      const row = y >> 2, seam = (y & 3) === 3 || x === ((row * 7 + 3) % 16);
      px(x, y, base, (seam ? 0.68 : 1) + (r() - 0.5) * 0.14 + (row % 2 ? -0.03 : 0.03));
    }
    if (n === 'bookshelf') for (let x = 1; x < 15; x++) { const col = [[140, 40, 35], [45, 90, 50], [40, 55, 120], [150, 120, 60]][(r() * 4) | 0]; for (let y = 1; y < 15; y++) if (y !== 7 && y !== 8) px(x, y, col, 0.8 + r() * 0.3); }
  } else if (/(_log|_stem|_wood|_hyphae)(_top|_end)?$/.test(n) && !/mushroom/.test(n)) {
    if (/_top$|_end$/.test(n)) {
      const inner = colorOf(n.replace(/_(log|stem|wood|hyphae).*$/, '_planks').replace('stripped_', ''));
      for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const k = Math.max(Math.abs(x - 7.5), Math.abs(y - 7.5)); px(x, y, k > 6.5 ? base : inner, (Math.floor(k) % 2 ? 0.86 : 1.04) + (r() - 0.5) * 0.08); }
    } else {
      const col = [...Array(16)].map(() => 0.78 + r() * 0.4);
      for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) px(x, y, base, col[x] + (r() - 0.5) * 0.18);
      if (n.startsWith('birch')) for (let i = 0; i < 14; i++) { const x = (r() * 13) | 0, y = (r() * 16) | 0; for (let k = 0; k < 3; k++) px(x + k, y, [40, 40, 35]); }
    }
  } else if (/brick|_tiles/.test(n)) {
    const tile = /tiles/.test(n), h = tile ? 4 : /stone_brick|end_stone|prismarine|blackstone|tuff|quartz/.test(n) ? 8 : 4;
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
      const row = Math.floor(y / h), seam = y % h === h - 1 || (x + (row % 2) * (tile ? 4 : h === 8 ? 8 : 4)) % (tile ? 8 : h === 8 ? 16 : 8) === 0;
      px(x, y, base, (seam ? (n === 'bricks' || n === 'brick' ? 1.35 : 0.68) : 1) + (r() - 0.5) * 0.14);
    }
  } else if (/cobble|gravel|bedrock/.test(n)) {
    const pts = [...Array(14)].map(() => [r() * 16, r() * 16, 0.75 + r() * 0.45]);
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
      let a = 99, b = 99, s = 1;
      for (const [qx, qy, f] of pts) { const dx = Math.min(Math.abs(x - qx), 16 - Math.abs(x - qx)), dy = Math.min(Math.abs(y - qy), 16 - Math.abs(y - qy)), k = Math.hypot(dx, dy); if (k < a) { b = a; a = k; s = f; } else if (k < b) b = k; }
      px(x, y, base, (b - a < 0.8 ? 0.62 : s) + (r() - 0.5) * 0.1);
    }
  } else if (/_ore$/.test(n)) {
    fill(/deepslate/.test(n) ? FLAT.deepslate : /nether/.test(n) ? FLAT.netherrack : FLAT.stone, 0.18);
    const key = n.match(/(coal|iron|gold|diamond|emerald|lapis|redstone|copper|quartz)/);
    for (let i = 0; i < 6; i++) { const x = 1 + ((r() * 12) | 0), y = 1 + ((r() * 12) | 0); for (const [a, b] of [[0, 0], [1, 0], [0, 1], [1, 1], [2, 1]]) px(x + a, y + b, FLAT[key ? key[1] : 'iron'], 0.85 + r() * 0.3); }
  } else if (/_block$|^(iron|gold|diamond|emerald|netherite)$/.test(n) && /iron|gold|diamond|emerald|netherite|lapis|redstone|copper/.test(n)) {
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) px(x, y, base, x === 0 || y === 0 ? 1.2 : x === 15 || y === 15 ? 0.7 : 1 + (r() - 0.5) * 0.06 + ((x + y) % 7 === 0 ? 0.08 : 0));
  } else if (/concrete$/.test(n)) fill(base, 0.04);
  else if (/wool|carpet/.test(n)) { for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) px(x, y, base, 0.94 + r() * 0.1 + (((x + y) >> 1) % 2 ? 0.04 : -0.03)); }
  else if (/glowstone|sea_lantern|shroomlight|froglight|lamp|magma|lava|jack_o/.test(n)) {
    if (/lamp/.test(n)) base = /_lit/.test(n) ? [232, 170, 95] : [95, 55, 30];
    const cells = [...Array(9)].map(() => [r() * 16, r() * 16, 0.75 + r() * 0.55]);
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { let best = 99, f = 1; for (const [qx, qy, s] of cells) { const k = Math.hypot(x - qx, y - qy); if (k < best) { best = k; f = s; } } px(x, y, base, f + (r() - 0.5) * 0.15); }
  } else if (/water/.test(n)) fill(FLAT.water, 0.12, 165);
  else if (/(^|_)ice$/.test(n)) fill(base, 0.08, n === 'ice' ? 190 : 255);
  else if (/sapling|flower|tulip|poppy|dandelion|orchid|allium|bluet|daisy|lilac|peony|rose|sunflower|short_grass|tall_grass|fern|dead_bush|seagrass|kelp|sugar_cane|wheat|carrots|potatoes|beetroots|mushroom$|fungus|roots|bush|vine|cobweb|azure|lily_of|petals|torchflower|sprouts|crop|_stem_crop/.test(n)) {
    const flower = FLOWER[n.replace(/_(top|bottom)$/, '')];
    const green = /dead/.test(n) ? [130, 95, 45] : /wheat/.test(n) ? [200, 175, 60] : /mushroom|fungus/.test(n) ? base : /crimson/.test(n) ? [140, 30, 40] : /warped/.test(n) ? [20, 130, 110] : [90, 140, 50];
    d.fill(0);
    if (/vine|cobweb/.test(n)) { for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) if (/cobweb/.test(n) ? (x === y || x === 15 - y || x === 8 || y === 8 || Math.round(Math.hypot(x - 8, y - 8)) === 5) : r() < 0.55) px(x, y, /cobweb/.test(n) ? base : green, 0.8 + r() * 0.4); }
    else if (/mushroom|fungus/.test(n)) { for (let y = 8; y < 16; y++) { px(7, y, [220, 210, 190]); px(8, y, [200, 190, 170]); } for (let y = 6; y < 10; y++) for (let x = 3 + (y === 6 ? 2 : 0); x < 13 - (y === 6 ? 2 : 0); x++) px(x, y, base, 0.9 + r() * 0.2); }
    else {
      const stems = flower ? 2 : 9;
      for (let s = 0; s < stems; s++) { let x = flower ? 7 + s : 2 + r() * 12; const top = flower ? 7 : 1 + r() * 8; for (let y = 15; y >= top; y--) { px(Math.max(0, Math.min(15, Math.round(x))), y, green, 0.75 + r() * 0.5); if (!flower) x += (r() - 0.5) * 1.2; } }
      if (flower) for (let y = 2; y < 9; y++) for (let x = 4; x < 12; x++) if (Math.hypot(x - 7.5, y - 5) < 3.6) px(x, y, flower, 0.85 + r() * 0.3);
    }
  } else if (/iron_bars|chain|ladder|rail$|redstone_wire/.test(n)) {
    d.fill(0);
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
      const on = /bars/.test(n) ? (x % 4 === 1 || y === 1 || y === 14) : /chain/.test(n) ? (x >= 6 && x <= 9 && !((x === 7 || x === 8) && y % 4 < 2)) : /ladder/.test(n) ? (x === 2 || x === 13 || y % 4 === 1) : /rail/.test(n) ? (x === 3 || x === 12 || y % 4 === 1 && x > 0 && x < 15) : (Math.abs(x - 7.5) < 1.5 || Math.abs(y - 7.5) < 1.5);
      if (on) px(x, y, base, 0.85 + r() * 0.3);
    }
  } else if (/door|trapdoor/.test(n)) {
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const frame = x < 2 || x > 13 || y < 2 || y > 13 || x === 7 || x === 8 || y === 7 || y === 8; px(x, y, base, (frame ? 0.85 : 1.08) + (r() - 0.5) * 0.12); }
  } else if (/terracotta/.test(n) && /glazed/.test(n)) {
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) px(x, y, ((x >> 2) + (y >> 2)) % 2 ? base : colorOf('white_wool'), 0.9 + ((x + y) % 4) * 0.06);
  } else if (/polished|smooth|cut_|chiseled|quartz|purpur/.test(n)) {
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) px(x, y, base, (x === 0 || y === 0 ? 1.1 : x === 15 || y === 15 ? 0.82 : 1) + (r() - 0.5) * 0.07);
  } else if (n === 'grass_block_side') {
    fill(FLAT.dirt, 0.25);
    for (let x = 0; x < 16; x++) { const h = 3 + ((r() * 3) | 0); for (let y = 0; y < h; y++) px(x, y, FLAT.grass_block, 0.9 + r() * 0.2); }
  } else if (/crafting|furnace|barrel|chest|anvil|loom|smoker|table/.test(n)) {
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) px(x, y, base, (x === 0 || y === 0 || x === 15 || y === 15 ? 0.62 : y === 5 ? 0.75 : 1) + (r() - 0.5) * 0.14);
    if (/chest/.test(n)) for (let y = 4; y < 8; y++) for (let x = 7; x < 9; x++) px(x, y, [200, 200, 190]);
    if (/furnace_front|smoker_front/.test(n)) for (let y = 8; y < 13; y++) for (let x = 4; x < 12; x++) px(x, y, [30, 28, 28]);
  } else if (/sandstone/.test(n)) { for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) px(x, y, base, (y === 3 || y === 12 ? 0.88 : 1) + (r() - 0.5) * 0.09); }
  else fill(base, /dirt|sand|netherrack|grass|snow|end_stone/.test(n) ? (/snow/.test(n) ? 0.04 : 0.22) : 0.14);
  g.putImageData(img, 0, 0);
  return c;
}

/* ───────── Paquete de recursos (.jar del juego o resource pack .zip) ───────── */
export class Assets {
  constructor() { this.files = Object.create(null); this.images = new Map(); this.procedural = new Map(); this.json = new Map(); this.loaded = false; }
  // Se pueden cargar varios; el último tiene prioridad (jar primero, pack después)
  load(u8) {
    const entries = unzipSync(u8, { filter: f => /^assets\/[^/]+\/(blockstates|models\/block|textures\/(block|blocks))\/.*\.(json|png)$/.test(f.name) });
    const n = Object.keys(entries).length;
    if (!n) throw new Error('Ese archivo no contiene texturas de bloques (se espera el .jar de Minecraft o un resource pack)');
    Object.assign(this.files, entries);
    this.images.clear(); this.json.clear(); this.loaded = true;
    return n;
  }
  getJSON(kind, ref) {
    let [ns, p] = ref.includes(':') ? ref.split(':') : ['minecraft', ref];
    const path = `assets/${ns}/${kind}/${p}.json`;
    if (!this.json.has(path)) {
      let v = null;
      if (this.files[path]) try { v = JSON.parse(new TextDecoder().decode(this.files[path])); } catch { v = null; }
      this.json.set(path, v);
    }
    return this.json.get(path);
  }
  // Decodifica antes de construir la geometría las texturas que se van a usar
  async prepare(keys) {
    await Promise.all([...keys].map(async key => {
      if (this.images.has(key)) return;
      let [ns, p] = key.includes(':') ? key.split(':') : ['minecraft', key];
      const data = this.files[`assets/${ns}/textures/${p.includes('/') ? p : 'block/' + p}.png`];
      if (!data) return;
      try {
        const bmp = await createImageBitmap(new Blob([data], { type: 'image/png' }));
        const c = document.createElement('canvas');
        c.width = bmp.width; c.height = Math.min(bmp.height, bmp.width); // primer fotograma de las animadas
        c.getContext('2d').drawImage(bmp, 0, 0);
        this.images.set(key, c);
      } catch { /* textura dañada: se usa la propia */ }
    }));
  }
  image(key) {
    const real = this.images.get(key);
    if (real) return real;
    if (!this.procedural.has(key)) this.procedural.set(key, paint(key.replace(/^minecraft:/, '').replace(/^blocks?\//, '')));
    return this.procedural.get(key);
  }
  has(key) { return this.images.has(key); }
}
