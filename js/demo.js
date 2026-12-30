// Escena de ejemplo generada por código: una casita con jardín, para probar el editor sin subir nada
import { Volume } from './formats.js';

export function demoVolume() {
  const v = new Volume(33, 22, 31);
  const set = (x, y, z, s) => v.set(x, y, z, 'minecraft:' + s);
  const fill = (x0, y0, z0, x1, y1, z1, s) => { for (let y = y0; y <= y1; y++) for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) set(x, y, z, typeof s === 'function' ? s(x, y, z) : s); };
  const rnd = (x, z) => { const n = Math.sin(x * 127.1 + z * 311.7) * 43758.5453; return n - Math.floor(n); };
  fill(0, 0, 0, 32, 0, 30, 'dirt');
  fill(0, 1, 0, 32, 1, 30, 'grass_block');
  // estanque
  for (let x = 2; x < 12; x++) for (let z = 20; z < 29; z++) if (((x - 6.5) / 4.6) ** 2 + ((z - 24) / 3.8) ** 2 < 1) { set(x, 1, z, 'water'); set(x, 0, z, 'sand'); }
  // camino
  for (let z = 19; z < 31; z++) for (let x = 15; x <= 17; x++) set(x + (z > 25 ? 1 : 0), 1, z, rnd(x, z) < 0.3 ? 'cobblestone' : 'dirt_path');
  // casa
  fill(9, 2, 8, 23, 2, 18, 'stone_bricks');
  fill(10, 2, 9, 22, 2, 17, 'spruce_planks');
  for (let y = 3; y <= 7; y++) {
    fill(9, y, 8, 23, y, 8, 'oak_planks'); fill(9, y, 18, 23, y, 18, 'oak_planks');
    fill(9, y, 9, 9, y, 17, 'oak_planks'); fill(23, y, 9, 23, y, 17, 'oak_planks');
    for (const [x, z] of [[9, 8], [23, 8], [9, 18], [23, 18], [14, 18], [18, 18], [16, 8]]) set(x, y, z, 'spruce_log[axis=y]');
  }
  for (const x of [11, 12, 20, 21]) for (const y of [4, 5]) { set(x, y, 18, 'glass_pane[east=true,west=true]'); set(x, y, 8, 'glass_pane[east=true,west=true]'); }
  for (const z of [11, 12, 14, 15]) for (const y of [4, 5]) { set(9, y, z, 'glass_pane[north=true,south=true]'); set(23, y, z, 'glass_pane[north=true,south=true]'); }
  set(16, 3, 18, 'dark_oak_door[facing=north,half=lower,hinge=left,open=false]');
  set(16, 4, 18, 'dark_oak_door[facing=north,half=upper,hinge=left,open=false]');
  set(15, 4, 19, 'wall_torch[facing=south]'); set(17, 4, 19, 'wall_torch[facing=south]');
  // tejado a dos aguas
  for (let i = 0; i <= 6; i++) {
    const y = 8 + i, a = 7 + i, b = 19 - i;
    if (a < b) {
      fill(8, y, a, 24, y, a, 'dark_oak_stairs[facing=south,half=bottom]');
      fill(8, y, b, 24, y, b, 'dark_oak_stairs[facing=north,half=bottom]');
      for (const x of [9, 23]) fill(x, y, a + 1, x, y, b - 1, 'white_terracotta');
    } else fill(8, y, a, 24, y, a, 'dark_oak_slab[type=bottom]');
  }
  for (const x of [9, 23]) { set(x, 10, 13, 'glass'); set(x, 8, 13, 'spruce_log[axis=y]'); }
  // chimenea
  fill(20, 3, 9, 21, 15, 10, (x, y) => y % 4 === 1 ? 'mossy_cobblestone' : 'cobblestone');
  // interior iluminado
  for (const x of [12, 20]) set(x, 7, 13, 'glowstone');
  fill(10, 3, 9, 13, 5, 9, 'bookshelf');
  // valla y faroles
  for (let x = 1; x < 32; x++) if (x < 14 || x > 19) set(x, 2, 29, 'oak_fence[east=true,west=true]');
  for (const x of [14, 19]) { fill(x, 2, 29, x, 4, 29, 'oak_fence'); set(x, 5, 29, 'lantern'); }
  // árboles
  for (const [tx, tz, h] of [[4, 6, 7], [28, 22, 6], [29, 5, 5]]) {
    for (let y = h - 1; y <= h + 3; y++) {
      const r = y > h + 1 ? 1.6 : 3.1;
      for (let x = -3; x <= 3; x++) for (let z = -3; z <= 3; z++) if (Math.hypot(x, z) < r - (rnd(x + y, z + tx) < 0.25 ? 0.8 : 0)) set(tx + x, y + 2, tz + z, 'oak_leaves');
    }
    fill(tx, 2, tz, tx, h + 2, tz, 'oak_log[axis=y]');
  }
  // flores y hierba
  for (let x = 0; x < 33; x++) for (let z = 0; z < 31; z++) {
    if (v.get(x, 2, z) || !/grass_block/.test(v.palette[v.get(x, 1, z)])) continue;
    const r = rnd(x, z);
    if (r < 0.1) set(x, 2, z, 'short_grass'); else if (r < 0.12) set(x, 2, z, 'poppy'); else if (r < 0.14) set(x, 2, z, 'dandelion'); else if (r < 0.15) set(x, 2, z, 'cornflower');
  }
  return v;
}
