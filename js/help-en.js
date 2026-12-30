// Help center content in English (fixed application text)
export const HELP_EN = [
['inicio', 'Getting started', `
<p><b>UrbanBuilders RenderStudio</b> turns your Minecraft builds into 3D scenes you can light and photograph. Everything happens on your computer: your files are not uploaded to any server.</p>
<h4>Recommended workflow</h4>
<ol><li><b>Upload</b> your schematic or world.</li><li><b>Load the textures</b> from your Minecraft to see it just like in the game.</li><li><b>Pick a sky</b> and move the sun.</li><li><b>Place the camera</b> and choose the lens.</li><li><b>Take the photo</b> in the Photo studio.</li></ol>
<h4>Parts of the screen</h4>
<ul><li><b>Top bar:</b> upload files, view mode, help and photo.</li><li><b>3D view:</b> the light frame shows exactly what will be in the image.</li><li><b>Right panel:</b> Sky, Edit, Lights, Camera, Image and Scene tabs.</li><li><b>Bottom bar:</b> build size, blocks and notices.</li></ul>
<p>The logo at the top left takes you back to the start menu. Double-click a slider's name to reset it.</p>`],
['schematic', 'Upload Schematic', `
<p>The <b>Upload Schematic</b> button (or dragging the file onto the screen) accepts:</p>
<ul><li><b>.schem</b>: WorldEdit and FAWE (format versions 1, 2 and 3).</li><li><b>.schematic</b>: MCEdit and old WorldEdit (up to 1.12).</li><li><b>.litematic</b>: Litematica.</li><li><b>.nbt</b>: structure blocks.</li></ul>
<h4>How to export it from the game</h4>
<ul><li><b>WorldEdit:</b> select the build, type <code>//copy</code> and then <code>//schem save name</code>. The file is saved in <code>config/worldedit/schematics</code> or <code>plugins/WorldEdit/schematics</code>.</li><li><b>Litematica:</b> create a selection and use “Save schematic”. It is saved in <code>.minecraft/schematics</code>.</li></ul>
<h4>Large schematics</h4>
<p>The studio only reserves memory for areas that have blocks, so very wide builds fit. They load block by block, with nothing simplified, and can take several minutes. The real limit is your computer's memory and graphics card.</p>
<ul><li>Close other tabs and heavy programs before uploading.</li><li>Use a computer: phones have a much lower limit.</li><li>If it says there are too many faces, lower the <b>Height cut</b> in the Scene tab or split the build into several schematics.</li><li>Removing terrain and underground fill before exporting helps a lot.</li></ul>`],
['mundo', 'Upload World', `
<p>With <b>Upload World</b> you can choose the <b>world folder</b> or a <b>.zip</b>. A single <code>.mca</code> region file also works.</p>
<p>Worlds are in <code>%appdata%\\.minecraft\\saves</code>. For heavy worlds use the folder: only the regions needed are read.</p>
<h4>The map</h4>
<ul><li><b>Drag</b> to mark the rectangle around your build.</li><li><b>Wheel</b> or buttons to zoom in and out.</li><li><b>Right click</b> (or the “Drag to move the map” box) to pan.</li><li><b>Dimension:</b> Overworld, Nether, End or others.</li></ul>
<h4>Options</h4>
<ul><li><b>Minimum and maximum height:</b> cut the area vertically. A very low minimum will load caves and rock you can't see.</li><li><b>Remove natural terrain:</b> removes stone, dirt, grass, sand and water to leave the build clean. If you built with those blocks, leave it unchecked.</li></ul>`],
['texturas', 'Textures', `
<p>Without loading anything, built-in textures are used: similar but not identical. To see it as in the game press <b>Textures</b>:</p>
<ol><li>Open <code>%appdata%\\.minecraft\\versions</code>.</li><li>Enter your version's folder and choose the <code>.jar</code> file.</li><li>If you use a resource pack, upload it afterwards (.zip). The last one loaded takes priority.</li></ol>
<p>The .jar also contains the <b>real shapes</b> of the blocks. You have to load it each time you open the page. It is not sent over the internet.</p>
<p>32×, 64× and 128× resource packs work; very large ones use more memory.</p>`],
['moverse', 'Moving in 3D', `
<ul><li><b>Rotate:</b> drag with the left button (one finger).</li><li><b>Pan:</b> right click (two fingers).</li><li><b>Zoom:</b> wheel (pinch).</li><li><b>Fly:</b> <kbd>W</kbd> <kbd>A</kbd> <kbd>S</kbd> <kbd>D</kbd>, <kbd>E</kbd> up, <kbd>Q</kbd> down and <kbd>Shift</kbd> to speed up.</li><li><b>Frame everything:</b> <kbd>F</kbd>.</li><li><b>Focus:</b> double-click a block.</li></ul>
<p>The floating <b>Iso, Front, Side and Top</b> buttons put the camera in exact views.</p>`],
['modos', 'View modes', `
<h4>Solid <kbd>1</kbd></h4><p>Everything in grey, like clay. Useful to check volumes and shapes without color.</p>
<h4>Material <kbd>2</kbd></h4><p>Textures with even light and no sun shadows. The fastest way to check blocks.</p>
<h4>EEVEE <kbd>3</kbd></h4><p>Real-time render with sun, soft shadows, sky light, water reflections, bloom and depth of field. When you stop moving the camera the image <b>refines itself</b> (you'll see a counter). The best option for working and exporting quickly.</p>
<h4>Cycles <kbd>4</kbd></h4><p>Ray tracing: light really bounces between walls, water refracts and glowing blocks light their surroundings. It takes longer and includes a <b>denoiser</b> that removes the speckles. Not available for huge builds.</p>
<ul><li><b>Samples</b> (Image → Cycles): more samples, cleaner image.</li><li><b>Bounces:</b> 3 is enough outdoors; raise to 5 or 6 indoors.</li><li><b>Denoise:</b> lower it to see the result without smoothing.</li></ul>
<p>Cycles is the browser's own engine, inspired by Blender's; results are not identical to Blender's.</p>`],
['cielo', 'Sky tab', `
<ul><li><b>Moods:</b> nine ready-made skies (day, golden hour, sunset, pink, sunrise, night, overcast, storm and studio). Each one sets sun, color and clouds.</li><li><b>Sun rotation:</b> which side the light comes from.</li><li><b>Sun height:</b> low gives long dramatic shadows; high, midday light.</li><li><b>Sun strength:</b> intensity of direct light.</li><li><b>Sun color:</b> warm or cool.</li><li><b>Shadow softness:</b> 0 gives hard edges; high values blur them.</li><li><b>Sky light:</b> how much shaded areas are brightened.</li><li><b>Fog:</b> adds depth to large builds (EEVEE).</li></ul>
<h4>Your own sky</h4><p>With <b>Upload sky</b> you can load a 360° panorama: an <b>.hdr</b> file (lights best) or a 2:1 JPG or PNG image. “Sky rotation” turns it. If the panorama already has a sun, lower the sun strength. “Remove” goes back to the studio skies.</p>`],
['editar', 'Editing the build', `<p>The <b>Edit</b> tab lets you place, remove or swap blocks. Your original file is not modified: changes apply to your renders until you reload the page.</p>
<h4>Place and remove</h4><ul><li><b>Place block:</b> choose one from your build and click the face where you want it.</li><li><b>Remove block:</b> removes the one you touch.</li><li><b>Brush:</b> removes a ball of blocks; set its size below.</li><li><b>All of one type:</b> touch one and all identical ones disappear.</li><li><b>Erase an area:</b> mark two opposite corners.</li><li><b>Crop:</b> mark two corners and only what's inside remains. Useful to see part of a huge build in detail.</li></ul>
<p>With “Areas reach the top”, the area includes everything above it.</p>
<h4>Blocks in the build</h4><p>Lists everything with its count. You can swap one type for another or remove it with ✕. <b>Remove natural terrain</b> deletes stone, dirt, grass, water and similar.</p>
<p><b>Undo</b> (Ctrl+Z) reverts the last change. Press Esc to drop the tool.</p>`],
['luces', 'Lights tab', `
<ul><li><b>Block glow:</b> torches, lanterns, glowstone, lit lamps and lava emit light. At night raise it to 5 or 7.</li><li><b>Add a light:</b> press the button and click a block. A sphere marks its position; it won't appear in the photo.</li><li>Each light has <b>color</b>, <b>strength</b> and a remove button.</li></ul>
<p>Tip: a warm light inside the house and a sunset sky outside create a very attractive contrast.</p>`],
['camara', 'Camera tab', `
<h4>Player mode: photos from inside</h4><p>Press <b>Player mode</b> (bottom of the view) and the camera moves to eye level, like in the game. Drag to look, walk with <kbd>W A S D</kbd> or the arrows, <kbd>Space</kbd> up, <kbd>Q</kbd> down and <kbd>Shift</kbd> to run. Double-click a block to go there; you can pass through walls. <kbd>Esc</kbd> exits. For a narrower framing, raise the focal length.</p>
<ul><li><b>Framing:</b> photo aspect ratio.</li><li><b>Rule of thirds:</b> helps composition; put important things on the lines.</li><li><b>Projection:</b> perspective looks natural; orthographic is ideal for isometric views and plans.</li><li><b>Lens:</b> 14–24 mm is wide angle (interiors and monumental builds); 35–50 mm, natural; 85–200 mm compresses perspective and looks very elegant.</li><li><b>Depth of field:</b> blurs what is far from the focus point. Double-click a block to focus it. Low values give a soft miniature effect.</li><li><b>Save view:</b> remembers up to six camera positions.</li></ul>`],
['imagen', 'Image and looks', `
<ul><li><b>Looks:</b> Natural, Cinematic, Golden, Winter, Vivid, Dreamy, Dramatic and Black and white.</li><li><b>Tone:</b> “Natural” keeps the texture colors; “Cinema” raises contrast; “Soft” flattens strong highlights.</li><li><b>Exposure:</b> overall brightness. If something looks burnt, lower it.</li><li><b>Contrast, saturation and warmth:</b> color tweaks.</li><li><b>Bloom:</b> halo around lights.</li><li><b>Vignette:</b> darkens the corners and draws the eye to the center.</li><li><b>Quality:</b> EEVEE samples and Cycles settings for the preview.</li></ul>
<p>These settings apply to EEVEE and Cycles.</p>`],
['escena', 'Scene and water', `
<ul><li><b>Ground:</b> none, grassland, desert, snow, ocean, light or dark studio.</li><li><b>Ground height:</b> raise or lower the ground or sea level. You can type the exact height or press “Match the build's terrain”.</li><li><b>Background:</b> sky, solid color or transparent (to place the build on a design; exports as PNG).</li><li><b>Realistic sky clouds:</b> from clear to covered, behind the build. They cost nothing.</li><li><b>Minecraft 3D clouds:</b> four block types. <b>Around</b> keeps them out of the way; <b>Overlapping</b> passes them over or through the build. You can change height, amount, opacity, size, thickness, position and color.</li><li><b>Water style:</b> realistic (waves, reflections and color by depth) or with the Minecraft texture.</li><li><b>Water color and waves:</b> affect your build's water and the ocean.</li><li><b>Height cut:</b> hides the upper part to see interiors or lighten huge builds.</li><li><b>Wireframe:</b> shows the 3D structure.</li></ul>
<p>Water reflects the sky and the build in EEVEE; in Cycles you can also see the bottom through refraction.</p>`],
['fotos', 'Taking photos', `
<p>Press <b>Take photo</b> (<kbd>P</kbd>) to open the Studio.</p>
<h4>Shot type</h4><ul><li><b>Photo:</b> what you see inside the frame.</li><li><b>4 angles:</b> rotates 90° each time and gives you a ZIP.</li><li><b>Technical sheet:</b> perspective, front, side and top on one page with dimensions.</li><li><b>360° video:</b> 6-second MP4 rotating around (Chrome or Edge).</li></ul>
<h4>Options</h4><ul><li><b>Format and resolution:</b> from Full HD to 8K, depending on your computer.</li><li><b>Engine:</b> EEVEE exports in seconds; Cycles is more realistic and slower.</li><li><b>Quality:</b> number of samples.</li><li><b>Style:</b> applies a color grade.</li><li><b>Finish:</b> clean, with logo or poster with title.</li><li><b>File:</b> lossless PNG or small JPG.</li></ul>
<p>When it finishes you'll see the image; press download. While rendering don't minimize the window, because the browser slows down hidden tabs.</p>`],
['pro', 'Render tips', `
<ul><li>Use <b>golden hour</b> or <b>sunset</b> with the sun from the side: it brings out relief.</li><li>A <b>60 to 100 mm</b> lens and a slightly raised camera give an elegant miniature look.</li><li>Camera at eye level and wide angle to convey scale.</li><li>Leave space around the build and use the rule of thirds.</li><li>At night: block glow 6, bloom 0.35 and a few warm lights.</li><li>Islands and ports: “Ocean” ground and adjust its height.</li><li>Frame in EEVEE first and keep Cycles for the final shot.</li></ul>`],
['atajos', 'Keyboard shortcuts', `
<p><kbd>1</kbd> Solid · <kbd>2</kbd> Material · <kbd>3</kbd> EEVEE · <kbd>4</kbd> Cycles</p><p><kbd>F</kbd> frame all · <kbd>P</kbd> photo studio · <kbd>H</kbd> help</p><p><kbd>W A S D Q E</kbd> fly · <kbd>Shift</kbd> fast · <kbd>Esc</kbd> cancel</p>`],
['problemas', 'Common problems', `
<h4>The photo has dots or grain</h4><p>In Cycles raise the quality and keep the denoiser on. In EEVEE use High quality.</p>
<h4>It looks too bright or burnt</h4><p>Choose the “Natural” look and lower exposure, sun strength, bloom or block glow.</p>
<h4>Cycles is slow or won't start</h4><p>It depends on the graphics card. Lower bounces and samples, or use EEVEE. Cycles is not available for huge builds: use EEVEE.</p>
<h4>The file won't open</h4><p>Check the extension and export it again. If it is very large, split it.</p>
<h4>The graphics card fills up</h4><p>Photos are computed in tiles and, if the card fills up, they are retried with smaller ones. If it still fails, close other tabs and programs, lower the resolution and turn on hardware acceleration.</p><h4>Huge builds</h4><p>They load in full, block by block, with nothing simplified. It can take several minutes: be patient and don't close the tab. The maximum size depends on your computer's memory. For smoother work use <b>Edit → Crop</b> to work on one area.</p>
<h4>Paintings, stands or animals are missing</h4><p>Entities are not drawn. Chests, beds, signs and banners are shown simplified.</p>`],
];
