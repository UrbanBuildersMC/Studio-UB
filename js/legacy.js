// IDs numéricos anteriores a 1.13 (usados por .schematic y mundos antiguos) → nombres actuales
const C = 'white orange magenta light_blue yellow lime pink gray light_gray cyan purple blue brown green red black'.split(' ');
const W = 'oak spruce birch jungle acacia dark_oak'.split(' ');

const simple = {
  2: 'grass_block', 4: 'cobblestone', 7: 'bedrock', 8: 'water', 9: 'water', 10: 'lava', 11: 'lava', 13: 'gravel', 14: 'gold_ore', 15: 'iron_ore', 16: 'coal_ore',
  20: 'glass', 21: 'lapis_ore', 22: 'lapis_block', 25: 'note_block', 30: 'cobweb', 32: 'dead_bush', 37: 'dandelion', 39: 'brown_mushroom', 40: 'red_mushroom',
  41: 'gold_block', 42: 'iron_block', 45: 'bricks', 46: 'tnt', 47: 'bookshelf', 48: 'mossy_cobblestone', 49: 'obsidian', 51: 'fire', 52: 'spawner', 56: 'diamond_ore',
  57: 'diamond_block', 58: 'crafting_table', 73: 'redstone_ore', 74: 'redstone_ore', 79: 'ice', 80: 'snow_block', 81: 'cactus', 82: 'clay', 83: 'sugar_cane', 84: 'jukebox',
  85: 'oak_fence', 87: 'netherrack', 88: 'soul_sand', 89: 'glowstone', 90: 'nether_portal', 101: 'iron_bars', 102: 'glass_pane', 103: 'melon', 110: 'mycelium',
  111: 'lily_pad', 112: 'nether_bricks', 113: 'nether_brick_fence', 116: 'enchanting_table', 117: 'brewing_stand', 118: 'cauldron', 121: 'end_stone', 122: 'dragon_egg',
  123: 'redstone_lamp', 124: 'redstone_lamp[lit=true]', 129: 'emerald_ore', 133: 'emerald_block', 138: 'beacon', 140: 'flower_pot', 152: 'redstone_block', 153: 'nether_quartz_ore',
  165: 'slime_block', 166: 'barrier', 169: 'sea_lantern', 172: 'terracotta', 173: 'coal_block', 174: 'packed_ice', 188: 'spruce_fence', 189: 'birch_fence', 190: 'jungle_fence',
  191: 'dark_oak_fence', 192: 'acacia_fence', 201: 'purpur_block', 206: 'end_stone_bricks', 208: 'dirt_path', 213: 'magma_block', 214: 'nether_wart_block', 215: 'red_nether_bricks',
};
const variants = {
  1: ['stone', 'granite', 'polished_granite', 'diorite', 'polished_diorite', 'andesite', 'polished_andesite'],
  3: ['dirt', 'coarse_dirt', 'podzol'],
  5: W.map(w => w + '_planks'),
  6: W.map(w => w + '_sapling'),
  12: ['sand', 'red_sand'],
  19: ['sponge', 'wet_sponge'],
  24: ['sandstone', 'chiseled_sandstone', 'cut_sandstone'],
  31: ['dead_bush', 'short_grass', 'fern'],
  35: C.map(c => c + '_wool'),
  38: ['poppy', 'blue_orchid', 'allium', 'azure_bluet', 'red_tulip', 'orange_tulip', 'white_tulip', 'pink_tulip', 'oxeye_daisy'],
  95: C.map(c => c + '_stained_glass'),
  97: ['stone', 'cobblestone', 'stone_bricks', 'mossy_stone_bricks', 'cracked_stone_bricks', 'chiseled_stone_bricks'],
  98: ['stone_bricks', 'mossy_stone_bricks', 'cracked_stone_bricks', 'chiseled_stone_bricks'],
  159: C.map(c => c + '_terracotta'),
  160: C.map(c => c + '_stained_glass_pane'),
  168: ['prismarine', 'prismarine_bricks', 'dark_prismarine'],
  171: C.map(c => c + '_carpet'),
  179: ['red_sandstone', 'chiseled_red_sandstone', 'cut_red_sandstone'],
  251: C.map(c => c + '_concrete'),
  252: C.map(c => c + '_concrete_powder'),
};
const stairs = { 53: 'oak', 67: 'cobblestone', 108: 'brick', 109: 'stone_brick', 114: 'nether_brick', 128: 'sandstone', 134: 'spruce', 135: 'birch', 136: 'jungle', 156: 'quartz', 163: 'acacia', 164: 'dark_oak', 180: 'red_sandstone', 203: 'purpur' };
const doors = { 64: 'oak', 71: 'iron', 193: 'spruce', 194: 'birch', 195: 'jungle', 196: 'acacia', 197: 'dark_oak' };
const gates = { 107: 'oak', 183: 'spruce', 184: 'birch', 185: 'jungle', 186: 'dark_oak', 187: 'acacia' };
const slab44 = ['smooth_stone', 'sandstone', 'oak', 'cobblestone', 'brick', 'stone_brick', 'nether_brick', 'quartz'];
const FACE6 = ['down', 'up', 'north', 'south', 'west', 'east'];
const HFACE = ['south', 'west', 'north', 'east'];
const at = (a, i) => a[i] || a[0];

export function legacyState(id, m) {
  const r = build(id, m);
  return 'minecraft:' + r;
}

function build(id, m) {
  if (variants[id]) return at(variants[id], m);
  if (stairs[id]) return `${stairs[id]}_stairs[facing=${['east', 'west', 'south', 'north'][m & 3]},half=${m & 4 ? 'top' : 'bottom'}]`;
  if (doors[id]) return m & 8
    ? `${doors[id]}_door[half=upper,hinge=${m & 1 ? 'right' : 'left'}]`
    : `${doors[id]}_door[facing=${['east', 'south', 'west', 'north'][m & 3]},half=lower,open=${!!(m & 4)}]`;
  if (gates[id]) return `${gates[id]}_fence_gate[facing=${HFACE[m & 3]},open=${!!(m & 4)}]`;
  switch (id) {
    case 17: case 162: {
      const w = id === 17 ? W[m & 3] : W[4 + (m & 1)];
      const a = m >> 2;
      return a === 3 ? `${w}_wood` : `${w}_log[axis=${['y', 'x', 'z'][a]}]`;
    }
    case 18: case 161: return `${id === 18 ? W[m & 3] : W[4 + (m & 1)]}_leaves`;
    case 23: return `dispenser[facing=${at(FACE6, m & 7)}]`;
    case 158: return `dropper[facing=${at(FACE6, m & 7)}]`;
    case 29: case 33: return `${id === 29 ? 'sticky_piston' : 'piston'}[facing=${at(FACE6, m & 7)}]`;
    case 26: return `red_bed[facing=${HFACE[m & 3]},part=${m & 8 ? 'head' : 'foot'}]`;
    case 27: case 28: case 66: case 157: return { 27: 'powered_rail', 28: 'detector_rail', 66: 'rail', 157: 'activator_rail' }[id] + `[shape=${m % 2 ? 'east_west' : 'north_south'}]`;
    case 43: return ['smooth_stone', 'sandstone', 'oak_planks', 'cobblestone', 'bricks', 'stone_bricks', 'nether_bricks', 'quartz_block'][m & 7];
    case 44: return `${slab44[m & 7]}_slab[type=${m & 8 ? 'top' : 'bottom'}]`;
    case 125: return at(W, m & 7) + '_planks';
    case 126: return `${at(W, m & 7)}_slab[type=${m & 8 ? 'top' : 'bottom'}]`;
    case 181: return 'red_sandstone';
    case 182: return `red_sandstone_slab[type=${m & 8 ? 'top' : 'bottom'}]`;
    case 204: return 'purpur_block';
    case 205: return `purpur_slab[type=${m & 8 ? 'top' : 'bottom'}]`;
    case 50: case 75: case 76: {
      const base = id === 50 ? 'torch' : 'redstone_torch';
      if (m >= 1 && m <= 4) return `${base.replace('torch', 'wall_torch')}[facing=${['east', 'west', 'south', 'north'][m - 1]}${id === 75 ? ',lit=false' : ''}]`;
      return base;
    }
    case 54: case 146: case 130: return `${id === 130 ? 'ender_chest' : id === 146 ? 'trapped_chest' : 'chest'}[facing=${at(['north', 'north', 'north', 'south', 'west', 'east'], m)}]`;
    case 55: return `redstone_wire[power=${m}]`;
    case 59: return `wheat[age=${m & 7}]`;
    case 60: return 'farmland';
    case 61: case 62: return `furnace[facing=${at(['north', 'north', 'north', 'south', 'west', 'east'], m)},lit=${id === 62}]`;
    case 63: return `oak_sign[rotation=${m}]`;
    case 68: return `oak_wall_sign[facing=${at(['north', 'north', 'north', 'south', 'west', 'east'], m)}]`;
    case 65: return `ladder[facing=${at(['north', 'north', 'north', 'south', 'west', 'east'], m)}]`;
    case 69: return 'lever';
    case 70: return 'stone_pressure_plate';
    case 72: return 'oak_pressure_plate';
    case 147: return 'light_weighted_pressure_plate';
    case 148: return 'heavy_weighted_pressure_plate';
    case 77: return 'stone_button';
    case 143: return 'oak_button';
    case 78: return `snow[layers=${(m & 7) + 1}]`;
    case 86: return `carved_pumpkin[facing=${HFACE[m & 3]}]`;
    case 91: return `jack_o_lantern[facing=${HFACE[m & 3]}]`;
    case 92: return 'cake';
    case 93: case 94: return `repeater[facing=${HFACE[m & 3]}]`;
    case 149: case 150: return `comparator[facing=${HFACE[m & 3]}]`;
    case 96: case 167: return `${id === 96 ? 'oak' : 'iron'}_trapdoor[facing=${['north', 'south', 'west', 'east'][m & 3]},half=${m & 8 ? 'top' : 'bottom'},open=${!!(m & 4)}]`;
    case 99: return 'brown_mushroom_block';
    case 100: return 'red_mushroom_block';
    case 106: return `vine[south=${!!(m & 1)},west=${!!(m & 2)},north=${!!(m & 4)},east=${!!(m & 8)}]`;
    case 139: return m === 1 ? 'mossy_cobblestone_wall' : 'cobblestone_wall';
    case 145: return `anvil[facing=${HFACE[m & 3]}]`;
    case 151: case 178: return 'daylight_detector';
    case 154: return 'hopper';
    case 155: return m === 1 ? 'chiseled_quartz_block' : m >= 2 ? `quartz_pillar[axis=${['y', 'x', 'z'][m - 2] || 'y'}]` : 'quartz_block';
    case 170: return `hay_block[axis=${['y', 'x', 'z'][m >> 2] || 'y'}]`;
    case 175: return m & 8 ? 'tall_grass[half=upper]' : ['sunflower', 'lilac', 'tall_grass', 'large_fern', 'rose_bush', 'peony'][m & 7] + '[half=lower]';
    case 198: return `end_rod[facing=${at(FACE6, m)}]`;
    case 202: return `purpur_pillar[axis=${['y', 'x', 'z'][m >> 2] || 'y'}]`;
    case 216: return `bone_block[axis=${['y', 'x', 'z'][m >> 2] || 'y'}]`;
  }
  if (id >= 219 && id <= 234) return C[id - 219] + '_shulker_box';
  if (id >= 235 && id <= 250) return C[id - 235] + '_glazed_terracotta';
  return simple[id] || 'stone';
}
