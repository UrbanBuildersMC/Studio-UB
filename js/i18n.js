// Español / inglés. La interfaz se escribe en español y aquí se traduce lo que se muestra,
// así se puede cambiar de idioma en cualquier momento sin recargar ni perder la obra abierta.
let lang = 'es';
try { if (localStorage.getItem('ub-lang') === 'en') lang = 'en'; } catch { /* sin almacenamiento: español */ }
export const getLang = () => lang;
export const loc = () => lang === 'en' ? 'en-US' : 'es';

const EN = {
  'Modo jugador': 'Player mode', 'Fotos desde dentro de la construcción': 'Photos from inside the build', 'Avanzar': 'Forward', 'Retroceder': 'Back', 'Subir': 'Up', 'Bajar': 'Down',
  'Modo jugador: arrastra para mirar, camina con WASD (Espacio sube, Q baja) y haz doble clic para ir a un bloque': 'Player mode: drag to look, walk with WASD (Space up, Q down) and double-click to go to a block',
  'Nubes realistas en el cielo': 'Realistic sky clouds', 'Nubes 3D de Minecraft': 'Minecraft 3D clouds',
  'Doble clic para restablecer': 'Double-click to reset',
  // barra, inicio y ventanas
  'Menú de inicio': 'Start menu', 'Subir Schematic': 'Upload Schematic', 'Subir Mundo': 'Upload World', 'El .jar de tu Minecraft o un resource pack': "Your Minecraft .jar or a resource pack",
  'Texturas': 'Textures', 'Modo de vista': 'View mode', 'Tecla 1': 'Key 1', 'Tecla 2': 'Key 2', 'Tecla 3': 'Key 3', 'Tecla 4': 'Key 4', 'Tecla H': 'Key H', 'Tecla P': 'Key P', 'Tecla F': 'Key F',
  'Sólido': 'Solid', 'Ayuda': 'Help', 'Sacar foto': 'Take photo', 'Frente': 'Front', 'Lado': 'Side', 'Planta': 'Top', 'Encuadrar': 'Frame all',
  'Suelta tu construcción aquí': 'Drop your build here', 'Apartados': 'Sections', 'Logo de UrbanBuilders': 'UrbanBuilders logo',
  'Estudio profesional de renders y cinemáticas de Minecraft': 'Professional Minecraft render and cinematic studio',
  'Transformamos mundos de bloques en obras de arte cinematográficas.': 'We turn block worlds into cinematic works of art.',
  'Entrar al estudio': 'Enter the studio', 'Reintentar': 'Try again',
  'Cargando…': 'Loading…', 'Cancelar': 'Cancel', 'Cancelando…': 'Cancelling…', 'Entendido': 'Got it',
  'Debido a la gran cantidad de bloques, esto puede tardar unos minutos. Ten paciencia y no cierres la página.': 'Because of the large number of blocks, this may take a few minutes. Please be patient and keep the page open.',
  'Elige cómo tienes tu mundo. La carpeta es lo mejor para mundos grandes.': 'Choose how your world is stored. The folder works best for large worlds.',
  'Carpeta del mundo': 'World folder', 'Archivo .zip o .mca': '.zip or .mca file',
  'Elige la zona de tu mundo': 'Choose the area of your world', 'Dimensión': 'Dimension', 'Mundo principal': 'Overworld', 'Alejar': 'Zoom out', 'Acercar': 'Zoom in', 'Mover mapa al arrastrar': 'Drag to move the map',
  'Altura mínima': 'Minimum height', 'Altura máxima': 'Maximum height', 'Quitar terreno natural (piedra, tierra, césped, agua…)': 'Remove natural terrain (stone, dirt, grass, water…)',
  'Aún no has elegido zona.': 'No area selected yet.', 'Cargar zona': 'Load area',
  'Estudio de fotos': 'Photo studio', 'Tipo de toma': 'Shot type', 'Formato': 'Format', 'Resolución': 'Resolution', 'Motor': 'Engine', 'Estilo': 'Style', 'Acabado': 'Finish', 'Título': 'Title', 'Nombre de tu construcción': 'Name of your build',
  'Archivo': 'File', 'Cerrar': 'Close', 'Renderizar': 'Render', 'Tu render': 'Your render', 'Render de la construcción': 'Render of the build', 'Descargar': 'Download', 'Centro de ayuda': 'Help center',
  // paneles
  'Cielo': 'Sky', 'Editar': 'Edit', 'Luces': 'Lights', 'Cámara': 'Camera', 'Imagen': 'Image', 'Escena': 'Scene',
  'Cielo y sol': 'Sky and sun', 'El ambiente y la dirección de la luz de tu render.': 'The mood and light direction of your render.', 'Ayuda de este apartado': 'Help for this section',
  'Ambientes': 'Moods', 'Sol': 'Sun', 'Giro del sol': 'Sun rotation', 'Altura del sol': 'Sun height', 'Fuerza del sol': 'Sun strength', 'Color del sol': 'Sun color', 'Suavidad de sombra': 'Shadow softness',
  'Atmósfera': 'Atmosphere', 'Luz del cielo': 'Sky light', 'Niebla': 'Fog', 'Tu propio cielo': 'Your own sky', 'Giro del cielo': 'Sky rotation',
  'Subir cielo (HDR o imagen)': 'Upload sky (HDR or image)', 'Quitar': 'Remove', 'Cargando tu cielo…': 'Loading your sky…', 'Cielo propio aplicado': 'Custom sky applied', 'Cielo del estudio': 'Studio sky',
  'Día despejado': 'Clear day', 'Hora dorada': 'Golden hour', 'Atardecer': 'Sunset', 'Cielo rosa': 'Pink sky', 'Amanecer': 'Sunrise', 'Noche estrellada': 'Starry night', 'Nublado': 'Overcast', 'Tormenta': 'Storm', 'Estudio': 'Studio',
  'Editar obra': 'Edit build', 'Quita o cambia bloques sin tocar tu archivo original.': 'Remove or change blocks without touching your original file.',
  'Poner y quitar': 'Place and remove', 'Arrastrar sigue girando la cámara; solo un clic pone o quita.': 'Dragging still rotates the camera; only a click places or removes.',
  'Acciones': 'Actions', 'Bloques de la obra': 'Blocks in the build', 'Poner bloque': 'Place block', 'Quitar bloque': 'Remove block', 'Brocha': 'Brush', 'Todos los de un tipo': 'All of one type', 'Borrar un área': 'Erase an area', 'Recortar (conservar área)': 'Crop (keep area)',
  'Bloque para poner': 'Block to place', 'Tamaño de la brocha': 'Brush size', 'Las áreas llegan hasta arriba': 'Areas reach the top', 'Deshacer (Ctrl+Z)': 'Undo (Ctrl+Z)', 'Quitar terreno natural': 'Remove natural terrain',
  'Buscar bloque (en inglés)…': 'Search block…', 'Cambiar por otro bloque de la obra': 'Swap for another block in the build', 'Cambiar…': 'Swap…', 'Quitar todos': 'Remove all', 'Otras formas': 'Other shapes',
  'Bloques luminosos y luces puestas por ti.': 'Glowing blocks and lights you add.', 'Bloques luminosos': 'Glowing blocks', 'Brillo de bloques': 'Block glow', 'Antorchas, faroles, piedra luminosa, lámparas y lava.': 'Torches, lanterns, glowstone, lamps and lava.',
  'Mis luces': 'My lights', 'La esfera marca la posición y no sale en la foto.': "The sphere marks the position and won't appear in the photo.", '＋ Poner una luz': '＋ Add a light', 'Haz clic en un bloque…': 'Click a block…', 'Color': 'Color', 'Fuerza': 'Strength', 'Quitar luz': 'Remove light',
  'Encuadre, lente y enfoque.': 'Framing, lens and focus.', 'Composición': 'Composition', 'Encuadre': 'Framing', 'Panorámica 16:9': 'Widescreen 16:9', 'Cine 21:9': 'Cinema 21:9', 'Clásica 4:3': 'Classic 4:3', 'Cuadrada 1:1': 'Square 1:1', 'Cuadrada': 'Square', 'Retrato 4:5': 'Portrait 4:5', 'Historia 9:16': 'Story 9:16', 'Como la vista': 'Same as view', 'Guía de tercios': 'Rule of thirds',
  'Lente': 'Lens', 'Proyección': 'Projection', 'Perspectiva': 'Perspective', 'Ortográfica': 'Orthographic', 'Distancia focal': 'Focal length', 'Desenfoque': 'Depth of field', 'Doble clic sobre un bloque para enfocarlo.': 'Double-click a block to focus on it.',
  'Vistas guardadas': 'Saved views', 'Guardar vista actual': 'Save current view',
  'Imagen y calidad': 'Image and quality', 'Revelado de color y calidad de la vista previa.': 'Color grading and preview quality.', 'Estilos': 'Looks', 'Tono': 'Tone', 'Cine': 'Cinema', 'Suave': 'Soft', 'Exposición': 'Exposure', 'Contraste': 'Contrast', 'Saturación': 'Saturation', 'Calidez': 'Warmth',
  'Efectos': 'Effects', 'Resplandor': 'Bloom', 'Viñeta': 'Vignette', 'Calidad EEVEE': 'EEVEE quality', 'Calidad Cycles': 'Cycles quality', 'Muestras': 'Samples', 'Rebotes de luz': 'Light bounces', 'Filtro de ruido': 'Denoise',
  'Cinemático': 'Cinematic', 'Dorado': 'Golden', 'Invierno': 'Winter', 'Vívido': 'Vivid', 'Ensueño': 'Dreamy', 'Dramático': 'Dramatic', 'Blanco y negro': 'Black and white',
  'Suelo, fondo, agua y recortes.': 'Ground, background, water and cuts.', 'Entorno': 'Environment', 'Suelo': 'Ground', 'Sin suelo': 'No ground', 'Pradera': 'Grassland', 'Desierto': 'Desert', 'Nieve': 'Snow', 'Océano': 'Ocean', 'Estudio claro': 'Light studio', 'Estudio oscuro': 'Dark studio',
  'Altura del suelo': 'Ground height', 'Altura exacta': 'Exact height', 'Igualar al terreno de la obra': "Match the build's terrain", 'Fondo': 'Background', 'Color liso': 'Solid color', 'Transparente': 'Transparent', 'Color de fondo': 'Background color',
  'Nubes': 'Clouds', 'Tipo de nubes': 'Cloud type', 'Sin nubes': 'No clouds', 'Posición': 'Position', 'Alrededor (no tapan)': 'Around (no covering)', 'Superpuestas': 'Overlapping', 'Ligera': 'Light', 'Media': 'Medium', 'Alta': 'High',
  'Altura sobre la obra': 'Height above the build', 'Cantidad': 'Amount', 'Opacidad': 'Opacity', 'Forma de las nubes': 'Cloud shape', 'Tamaño': 'Size', 'Grosor': 'Thickness', 'Mover este / oeste': 'Move east / west', 'Mover norte / sur': 'Move north / south',
  'Con «Superpuestas» las nubes pasan por encima (o a través) de la obra. La altura en negativo las baja.': 'With “Overlapping”, clouds pass over (or through) the build. A negative height lowers them.',
  'Minecraft · Clásicas': 'Minecraft · Classic', 'Minecraft · Pequeñas sueltas': 'Minecraft · Small scattered', 'Minecraft · Esponjosas 3D': 'Minecraft · Fluffy 3D', 'Minecraft · Dos capas': 'Minecraft · Two layers',
  'Agua': 'Water', 'Realista': 'Realistic', 'Color del agua': 'Water color', 'Oleaje (realista)': 'Waves (realistic)', 'Construcción': 'Build', 'Corte por altura': 'Height cut', 'Ver malla (alambre)': 'Show wireframe',
  // estudio de fotos
  'Foto': 'Photo', '4 ángulos': '4 angles', 'Lámina técnica': 'Technical sheet', 'Video 360°': '360° video', 'EEVEE (rápido)': 'EEVEE (fast)', 'Cycles (realista)': 'Cycles (realistic)',
  'Limpia': 'Clean', 'Con logo': 'With logo', 'Póster UrbanBuilders': 'UrbanBuilders poster', 'PNG (máxima calidad)': 'PNG (best quality)', 'JPG (liviana)': 'JPG (small file)',
  'Rápida': 'Fast', 'Buena': 'Good', 'Máxima': 'Maximum', 'Borrador': 'Draft',
  'Una lámina de presentación con cuatro vistas (actual, frente, lado y planta).': 'A presentation sheet with four views (current, front, side and top).',
  'Mi construcción': 'My build', 'Lámina de obra': 'Build sheet', '4 imágenes en un ZIP': '4 images in a ZIP', 'Preparando…': 'Preparing…', 'Preparando Cycles…': 'Preparing Cycles…', 'Quitando ruido…': 'Removing noise…',
  'Aquí no se permite descargar. Mantén pulsada la imagen o usa clic derecho → Guardar.': "Downloads aren't allowed here. Long-press the image or right-click → Save.",
  'Guardado.': 'Saved.', 'No se guardó. Puedes intentarlo otra vez.': 'Not saved. You can try again.',
  'La tarjeta gráfica se llenó: reintentando con partes más pequeñas…': 'The graphics card filled up: retrying with smaller tiles…',
  // avisos
  'Listo': 'Ready', 'Obra de ejemplo. Sube la tuya cuando quieras.': 'Sample build. Upload yours whenever you like.',
  'Obra enorme cargada completa. Usa EEVEE; Cycles no está disponible en este tamaño.': "Huge build loaded in full. Use EEVEE; Cycles isn't available at this size.",
  'No hay memoria suficiente para esta construcción. Cierra otras pestañas o súbela en partes.': 'Not enough memory for this build. Close other tabs or upload it in parts.',
  'No hay memoria suficiente para esta construcción. Cierra otras pestañas o ábrela en un equipo con más memoria.': 'Not enough memory for this build. Close other tabs or open it on a computer with more memory.',
  'Construyendo en 3D…': 'Building in 3D…', 'Analizando los bloques…': 'Analyzing blocks…', 'Ocultando lo que no se ve…': 'Hiding what cannot be seen…', 'Creando la geometría…': 'Creating geometry…', 'Actualizando la obra…': 'Updating the build…', 'Cargando texturas…': 'Loading textures…', 'Cargando la zona…': 'Loading the area…',
  'Preparando Cycles (la primera vez tarda un poco)…': 'Preparing Cycles (the first time takes a moment)…',
  'Esa carpeta no parece un mundo: no tiene archivos .mca': "That folder doesn't look like a world: it has no .mca files",
  'Esa carpeta no tiene archivos de región (.mca). Elige la carpeta principal del mundo.': 'That folder has no region files (.mca). Choose the main world folder.',
  'Haz clic sobre un bloque para poner la luz': 'Click a block to place the light',
  'La tarjeta gráfica se llenó. Recuperando…': 'The graphics card filled up. Recovering…',
  'Tarjeta gráfica recuperada. Si vuelve a pasar, cierra otras pestañas.': 'Graphics card recovered. If it happens again, close other tabs.',
  'El navegador tiene bloqueados los gráficos 3D en este momento. Ciérralo por completo (todas las ventanas), vuelve a abrirlo y pulsa Reintentar.': 'The browser is blocking 3D graphics right now. Close it completely (all windows), open it again and press Try again.',
  'Haz clic en la cara de un bloque para poner otro al lado': 'Click the face of a block to place another next to it', 'Haz clic en un bloque para quitarlo': 'Click a block to remove it',
  'Haz clic para quitar todo lo que cubra la brocha': 'Click to remove everything under the brush', 'Haz clic en un bloque para quitar todos los de su tipo': 'Click a block to remove all blocks of its type',
  'Haz clic en la primera esquina': 'Click the first corner', 'Haz clic en la primera esquina de la parte que quieres conservar': 'Click the first corner of the part you want to keep', 'Esc para terminar': 'Esc to finish',
  'Ahora haz clic en la esquina opuesta': 'Now click the opposite corner', 'Bloque puesto': 'Block placed', '«Deshacer» para volver': '“Undo” to go back', 'Cambio deshecho': 'Change undone', 'No había nada que quitar ahí': 'There was nothing to remove there',
  'Ahí no se puede: queda fuera de los límites de la obra': "Not there: it's outside the build's limits", 'Pon el «Corte por altura» al 100% para construir más arriba': 'Set “Height cut” to 100% to build higher',
  'Leyendo el mapa…': 'Reading the map…', 'Esta dimensión está vacía.': 'This dimension is empty.', 'Arrastra un rectángulo sobre la zona que quieres renderizar.': 'Drag a rectangle over the area you want to render.', 'La altura máxima debe ser mayor que la mínima.': 'Maximum height must be greater than minimum height.',
  'texturas del juego': 'game textures', 'texturas del estudio': 'studio textures',
  // errores
  'El paquete de texturas es demasiado grande. Usa uno de menor resolución.': 'The texture pack is too large. Use a lower resolution one.',
  'Ese archivo no contiene texturas de bloques (se espera el .jar de Minecraft o un resource pack)': "That file has no block textures (expected the Minecraft .jar or a resource pack)",
  'NBT demasiado anidado': 'NBT nested too deeply', 'El archivo no parece ser NBT de Minecraft': "The file doesn't look like Minecraft NBT",
  'La construcción está vacía o el archivo no tiene tamaño': 'The build is empty or the file has no size',
  'La construcción tiene demasiados bloques para la memoria del navegador. Divídela en varias partes.': "The build has too many blocks for the browser's memory. Split it into parts.",
  'No se encontró ningún bloque en el archivo o la zona elegida': 'No blocks were found in the file or selected area', 'El .schem no contiene bloques': 'The .schem has no blocks',
  'No se pudo descomprimir el archivo: está dañado o no cabe en la memoria del equipo': "Couldn't decompress the file: it's damaged or doesn't fit in memory",
  'Formato no reconocido. Usa .schem, .schematic, .litematic o .nbt': 'Unrecognized format. Use .schem, .schematic, .litematic or .nbt',
  'No encontré archivos de región (.mca) en ese mundo. Elige la carpeta completa del mundo.': 'No region files (.mca) found in that world. Choose the whole world folder.',
  'este navegador no puede crear video. Usa Chrome o Edge actualizados.': "this browser can't create video. Use an up-to-date Chrome or Edge.",
  'este equipo no puede codificar video en esa resolución': "this computer can't encode video at that resolution",
  'el navegador no pudo crear la imagen; prueba una resolución menor': "the browser couldn't create the image; try a lower resolution",
  'la tarjeta gráfica se quedó sin memoria. Recarga la página, cierra otras pestañas o programas y vuelve a intentar.': 'the graphics card ran out of memory. Reload the page, close other tabs or programs and try again.',
  'en obras de este tamaño Cycles no cabe en la memoria de la tarjeta gráfica. Usa EEVEE.': "at this size Cycles doesn't fit in graphics memory. Use EEVEE.",
};

// textos con números o nombres dentro
const PATTERNS = [
  [/^(\d+ × \d+ × \d+) · ([\d.,]+) bloques$/, '$1 · $2 blocks'], [/^([\d.,]+) bloques$/, '$1 blocks'], [/^(-?\d+) bloques$/, '$1 blocks'], [/^([\d.,]+) triángulos$/, '$1 triangles'],
  [/^Leyendo (.+)…$/, 'Reading $1…'], [/^(\d+)\/(\d+) muestras$/, '$1/$2 samples'], [/^Cycles: (\d+)\/(\d+) muestras$/, 'Cycles: $1/$2 samples'], [/^Renderizando (\d+)\/(\d+)$/, 'Rendering $1/$2'], [/^parte (\d+)\/(\d+)$/, 'part $1/$2'],
  [/^Ángulo (\d+)\/4$/, 'Angle $1/4'], [/^Video: cuadro (\d+)\/(\d+)$/, 'Video: frame $1/$2'], [/^listo en (\d+) s$/, 'done in $1 s'],
  [/^Suelo colocado a la altura (.+)$/, 'Ground set at height $1'], [/^Enfoque a (.+) bloques$/, 'Focus at $1 blocks'], [/^Vista (\d+)$/, 'View $1'],
  [/^Hay (\d+) tipos más: usa el buscador\.$/, '$1 more types: use the search box.'], [/^([\d.,]+) bloques cambiados$/, '$1 blocks changed'],
  [/^Atención: (\d+) chunks no se pudieron leer \(compresión no compatible o dañados\)\.$/, 'Warning: $1 chunks could not be read (unsupported compression or damaged).'],
  [/^Zona: (\d+) × (\d+) bloques \(X (-?\d+) a (-?\d+), Z (-?\d+) a (-?\d+)\)$/, 'Area: $1 × $2 blocks (X $3 to $4, Z $5 to $6)'],
  [/^Una imagen de (\d+) × (\d+) px con el encuadre que ves\.$/, 'One $1 × $2 px image with the framing you see.'],
  [/^Cuatro imágenes de (\d+) × (\d+) px girando alrededor de la obra, en un archivo ZIP\.$/, 'Four $1 × $2 px images rotating around the build, in a ZIP file.'],
  [/^Video MP4 de 6 segundos girando 360°, (\d+) × (\d+) px, renderizado con EEVEE\.$/, '6-second MP4 video rotating 360°, $1 × $2 px, rendered with EEVEE.'],
  [/^(.*) En Cycles, 4K o más puede tardar varios minutos\.$/, (m, a) => tr(a) + ' With Cycles, 4K or higher can take several minutes.'],
  [/^Descargar (\w+)$/, 'Download $1'], [/^Video (\d+ × \d+)$/, 'Video $1'],
  [/^Tamaño no válido \((.+)\)$/, 'Invalid size ($1)'], [/^Archivo NBT no válido \(etiqueta (\d+)\)$/, 'Invalid NBT file (tag $1)'],
  [/^Esta obra tiene más caras visibles de las que caben en la memoria de este equipo \(más de (\d+) millones\)\. .+$/, "This build has more visible faces than this computer's memory can hold (over $1 million). Open it on a computer with more memory or split it into parts."],
  [/^esta construcción es muy grande para Cycles \((.+) triángulos\)\. .+$/, 'this build is too large for Cycles ($1 triangles). Use EEVEE or lower the “Height cut”.'],
  [/^(No se pudo exportar|No se pudo leer ese cielo|Cycles no disponible|Algo falló al abrir el estudio): (.+)$/, (m, a, b) => ({ 'No se pudo exportar': 'Export failed', 'No se pudo leer ese cielo': "Couldn't read that sky", 'Cycles no disponible': 'Cycles unavailable', 'Algo falló al abrir el estudio': 'Something failed while opening the studio' })[a] + ': ' + tr(b)],
];

export function tr(text) {
  if (lang !== 'en' || !text) return text;
  const s = String(text).trim();
  if (!s) return text;
  let out = Object.hasOwn(EN, s) ? EN[s] : null;
  if (out === null) for (const [re, to] of PATTERNS) if (re.test(s)) { out = s.replace(re, to); break; }
  // frases compuestas: «parte · parte · parte»
  if (out === null && s.includes(' · ')) out = s.split(' · ').map(tr).join(' · ');
  if (out === null && s.endsWith(' ·')) out = tr(s.slice(0, -2)) + ' ·';
  return out === null ? text : String(text).replace(s, () => out);
}

/* ───────── Aplicar a la página ───────── */
const ATTRS = ['title', 'placeholder', 'aria-label', 'alt'];
const memory = new WeakMap(); // nodo → { clave: [original en español, lo que se muestra] }
function put(node, key, current, write) {
  let slots = memory.get(node);
  if (!slots) memory.set(node, slots = {});
  let slot = slots[key];
  // si el texto no es el que pusimos, es uno nuevo de la aplicación
  if (!slot || current !== slot[1]) slot = slots[key] = [current, current];
  const next = tr(slot[0]);
  if (next !== current) write(next);
  slot[1] = next;
}
function walk(node) {
  if (node.nodeType === 3) {
    if (node.parentNode && !node.parentNode.closest?.('script,style,[data-no-i18n]')) put(node, 'text', node.nodeValue, v => { node.nodeValue = v; });
    return;
  }
  if (node.nodeType !== 1 || node.matches('script,style,[data-no-i18n]')) return;
  for (const a of ATTRS) if (node.hasAttribute(a)) put(node, a, node.getAttribute(a), v => node.setAttribute(a, v));
  for (const child of node.childNodes) walk(child);
}
const listeners = [];
export const onLang = fn => listeners.push(fn);
export function setLang(next) {
  lang = next === 'en' ? 'en' : 'es';
  try { localStorage.setItem('ub-lang', lang); } catch { /* solo dura esta visita */ }
  document.documentElement.lang = lang;
  for (const b of document.querySelectorAll('[data-lang]')) b.classList.toggle('on', b.dataset.lang === lang);
  walk(document.body);
  for (const fn of listeners) fn(lang);
}
export function initI18n() {
  new MutationObserver(records => {
    for (const r of records) {
      if (r.type === 'childList') for (const n of r.addedNodes) walk(n);
      else if (r.type === 'characterData') walk(r.target);
      else if (r.target.hasAttribute(r.attributeName)) walk(r.target);
    }
  }).observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ATTRS });
  for (const b of document.querySelectorAll('[data-lang]')) b.onclick = () => setLang(b.dataset.lang);
  setLang(lang);
}
