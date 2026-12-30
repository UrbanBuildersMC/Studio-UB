// Contenido del centro de ayuda (texto fijo de la aplicación)
export const HELP = [
['inicio', 'Primeros pasos', `
<p><b>UrbanBuilders RenderStudio</b> convierte tus construcciones de Minecraft en escenas 3D para iluminarlas y fotografiarlas. Todo ocurre en tu equipo: tus archivos no se suben a ningún servidor.</p>
<h4>Flujo recomendado</h4>
<ol><li><b>Sube</b> tu schematic o tu mundo.</li><li><b>Carga las texturas</b> de tu Minecraft para verlo igual que en el juego.</li><li><b>Elige un cielo</b> y mueve el sol.</li><li><b>Coloca la cámara</b> y escoge la lente.</li><li><b>Saca la foto</b> en el Estudio de fotos.</li></ol>
<h4>Partes de la pantalla</h4>
<ul><li><b>Barra superior:</b> subir archivos, modo de vista, ayuda y foto.</li><li><b>Vista 3D:</b> el marco claro muestra exactamente lo que saldrá en la imagen.</li><li><b>Panel derecho:</b> pestañas Cielo, Luces, Cámara, Imagen y Escena.</li><li><b>Barra inferior:</b> tamaño de la obra, bloques y avisos.</li></ul>
<p>El logo de arriba a la izquierda te devuelve al menú de inicio. Haz doble clic en el nombre de un deslizador para devolverlo a su valor inicial.</p>`],
['schematic', 'Subir Schematic', `
<p>El botón <b>Subir Schematic</b> (o arrastrar el archivo sobre la pantalla) acepta:</p>
<ul><li><b>.schem</b>: WorldEdit y FAWE (versiones 1, 2 y 3 del formato).</li><li><b>.schematic</b>: MCEdit y WorldEdit antiguo (hasta 1.12).</li><li><b>.litematic</b>: Litematica.</li><li><b>.nbt</b>: bloques de estructura.</li></ul>
<h4>Cómo exportarlo desde el juego</h4>
<ul><li><b>WorldEdit:</b> selecciona la obra, escribe <code>//copy</code> y luego <code>//schem save nombre</code>. El archivo queda en la carpeta <code>config/worldedit/schematics</code> o <code>plugins/WorldEdit/schematics</code>.</li><li><b>Litematica:</b> crea una selección y usa «Save schematic». Queda en <code>.minecraft/schematics</code>.</li></ul>
<h4>Schematics grandes</h4>
<p>El estudio solo reserva memoria para las zonas con bloques, así que caben obras muy extensas. El límite real lo pone la memoria de tu equipo y de tu tarjeta gráfica.</p>
<ul><li>Cierra otras pestañas y programas pesados antes de subirlo.</li><li>Usa un computador: el celular tiene un límite mucho menor.</li><li>Si avisa que hay demasiadas caras, baja el <b>Corte por altura</b> en la pestaña Escena o divide la obra en varios schematics.</li><li>Quitar terreno y relleno subterráneo antes de exportar ayuda mucho.</li></ul>`],
['mundo', 'Subir Mundo', `
<p>Con <b>Subir Mundo</b> puedes elegir la <b>carpeta del mundo</b> o un <b>.zip</b>. También funciona un archivo de región <code>.mca</code> suelto.</p>
<p>Los mundos están en <code>%appdata%\\.minecraft\\saves</code>. Para mundos pesados usa la carpeta: solo se leen las regiones que hagan falta.</p>
<h4>El mapa</h4>
<ul><li><b>Arrastra</b> para marcar el rectángulo de tu construcción.</li><li><b>Rueda</b> o botones para acercar y alejar.</li><li><b>Clic derecho</b> (o la casilla «Mover mapa») para desplazarte.</li><li><b>Dimensión:</b> mundo principal, Nether, End u otras.</li></ul>
<h4>Opciones</h4>
<ul><li><b>Altura mínima y máxima:</b> recortan la zona en vertical. Si la mínima es muy baja cargarás cuevas y roca que no se ven.</li><li><b>Quitar terreno natural:</b> elimina piedra, tierra, césped, arena y agua para dejar la obra limpia. Si construiste con esos bloques, déjalo sin marcar.</li></ul>`],
['texturas', 'Texturas', `
<p>Sin cargar nada se usan texturas propias, parecidas pero no idénticas. Para verlo como en el juego pulsa <b>Texturas</b>:</p>
<ol><li>Abre <code>%appdata%\\.minecraft\\versions</code>.</li><li>Entra en la carpeta de tu versión y elige el archivo <code>.jar</code>.</li><li>Si usas un resource pack, súbelo después (.zip). Lo último que cargues tiene prioridad.</li></ol>
<p>El .jar también trae las <b>formas reales</b> de los bloques. Hay que cargarlo cada vez que abras la página. No se envía a internet.</p>
<p>Los resource packs de 32×, 64× y 128× funcionan; los muy grandes consumen más memoria.</p>`],
['moverse', 'Moverse en 3D', `
<ul><li><b>Girar:</b> arrastrar con clic izquierdo (un dedo).</li><li><b>Desplazar:</b> clic derecho (dos dedos).</li><li><b>Acercar:</b> rueda (pellizco).</li><li><b>Volar:</b> <kbd>W</kbd> <kbd>A</kbd> <kbd>S</kbd> <kbd>D</kbd>, <kbd>E</kbd> sube, <kbd>Q</kbd> baja y <kbd>Shift</kbd> acelera.</li><li><b>Encuadrar todo:</b> <kbd>F</kbd>.</li><li><b>Enfocar:</b> doble clic sobre un bloque.</li></ul>
<p>Los botones flotantes <b>Iso, Frente, Lado y Planta</b> colocan la cámara en vistas exactas.</p>`],
['modos', 'Modos de vista', `
<h4>Sólido <kbd>1</kbd></h4><p>Todo en gris, como arcilla. Sirve para revisar volúmenes y formas sin que el color distraiga.</p>
<h4>Material <kbd>2</kbd></h4><p>Texturas con luz pareja, sin sombras del sol. El más rápido para revisar bloques.</p>
<h4>EEVEE <kbd>3</kbd></h4><p>Render en tiempo real con sol, sombras suaves, luz del cielo, reflejos en el agua, resplandor y desenfoque. Cuando dejas de mover la cámara, la imagen se va <b>afinando sola</b> (verás un contador). Es la mejor opción para trabajar y para exportar rápido.</p>
<h4>Cycles <kbd>4</kbd></h4><p>Trazado de rayos: la luz rebota de verdad entre paredes, el agua refracta y los bloques luminosos iluminan su entorno. Tarda más. Incluye un <b>filtro de ruido</b> que elimina los puntos.</p>
<ul><li><b>Muestras</b> (Imagen → Cycles): más muestras, imagen más limpia.</li><li><b>Rebotes:</b> 3 basta para exteriores; sube a 5 o 6 en interiores.</li><li><b>Filtro de ruido:</b> bájalo si quieres ver el resultado sin suavizar.</li></ul>
<p>Cycles es un motor propio del navegador, inspirado en el de Blender; los resultados no son idénticos a los de Blender.</p>`],
['cielo', 'Pestaña Cielo', `
<ul><li><b>Ambientes:</b> nueve cielos listos (día, hora dorada, atardecer, rosa, amanecer, noche, nublado, tormenta y estudio). Cada uno ajusta sol, color y nubes.</li><li><b>Giro del sol:</b> de qué lado llega la luz.</li><li><b>Altura del sol:</b> bajo da sombras largas y dramáticas; alto, luz de mediodía.</li><li><b>Fuerza del sol:</b> intensidad de la luz directa.</li><li><b>Color del sol:</b> cálido o frío.</li><li><b>Suavidad de sombra:</b> 0 marca bordes duros; valores altos los difuminan.</li><li><b>Luz del cielo:</b> cuánto aclara las zonas en sombra.</li><li><b>Niebla:</b> da profundidad en obras grandes (EEVEE).</li></ul>
<h4>Tu propio cielo</h4><p>Con <b>Subir cielo</b> puedes cargar un panorama 360°: un archivo <b>.hdr</b> (el que mejor ilumina) o una imagen 2:1 en JPG o PNG. «Giro del cielo» la rota. Si el panorama ya tiene sol, baja la fuerza del sol. «Quitar» vuelve a los cielos del estudio.</p>`],
['editar', 'Editar la obra', `<p>La pestaña <b>Editar</b> permite poner, quitar o cambiar bloques. Tu archivo original no se modifica: los cambios valen para tus renders mientras no recargues la página.</p>
<h4>Poner y quitar</h4><ul><li><b>Poner bloque:</b> elige uno de los de tu obra y haz clic en la cara donde quieres colocarlo.</li><li><b>Quitar bloque:</b> quita el que toques.</li><li><b>Brocha:</b> quita una bola de bloques; el tamaño se ajusta abajo.</li><li><b>Todos los de un tipo:</b> toca uno y desaparecen todos los iguales.</li><li><b>Borrar un área:</b> marca dos esquinas opuestas.</li><li><b>Recortar:</b> marca dos esquinas y solo queda lo de dentro. Sirve para ver en detalle una parte de una obra enorme.</li></ul>
<p>Con «Las áreas llegan hasta arriba», el área incluye todo lo que haya por encima.</p>
<h4>Bloques de la obra</h4><p>Lista todo lo que hay, con su cantidad. Puedes cambiar un tipo por otro o quitarlo con ✕. <b>Quitar terreno natural</b> borra piedra, tierra, césped, agua y similares.</p>
<p><b>Deshacer</b> (Ctrl+Z) revierte el último cambio. Pulsa Esc para soltar la herramienta.</p>`],
  ['luces', 'Pestaña Luces', `
<ul><li><b>Brillo de bloques:</b> antorchas, faroles, piedra luminosa, lámparas encendidas y lava emiten luz. De noche súbelo a 5 o 7.</li><li><b>Poner una luz:</b> pulsa el botón y haz clic en un bloque. Aparece una esfera que marca su posición; no sale en la foto.</li><li>Cada luz tiene <b>color</b>, <b>fuerza</b> y un botón para quitarla.</li></ul>
<p>Truco: una luz cálida dentro de la casa y el cielo de atardecer fuera crean un contraste muy atractivo.</p>`],
['camara', 'Pestaña Cámara', `
<h4>Modo jugador: fotos desde dentro</h4><p>Pulsa <b>Modo jugador</b> (abajo de la vista) y la cámara se pone a la altura de los ojos, como en el juego. Arrastra para mirar, camina con <kbd>W A S D</kbd> o las flechas, <kbd>Espacio</kbd> sube, <kbd>Q</kbd> baja y <kbd>Shift</kbd> corre. Haz doble clic en un bloque para ir allí; puedes atravesar paredes. <kbd>Esc</kbd> sale. Para un encuadre menos abierto, sube la distancia focal.</p>
<ul><li><b>Encuadre:</b> proporción de la foto.</li><li><b>Guía de tercios:</b> ayuda a componer; coloca lo importante sobre las líneas.</li><li><b>Proyección:</b> la perspectiva es natural; la ortográfica es ideal para vistas isométricas y planos.</li><li><b>Lente:</b> 14–24 mm es gran angular (interiores y obras monumentales); 35–50 mm, natural; 85–200 mm comprime la perspectiva y queda muy elegante.</li><li><b>Desenfoque:</b> difumina lo que está lejos del punto enfocado. Haz doble clic sobre un bloque para enfocarlo. Valores bajos dan efecto maqueta suave.</li><li><b>Guardar vista:</b> memoriza hasta seis posiciones de cámara.</li></ul>`],
['imagen', 'Imagen y estilos', `
<ul><li><b>Estilos:</b> Natural, Cinemático, Dorado, Invierno, Vívido, Ensueño, Dramático y Blanco y negro.</li><li><b>Tono:</b> «Natural» respeta los colores de las texturas; «Cine» aumenta el contraste; «Suave» aplana las luces fuertes.</li><li><b>Exposición:</b> brillo general. Si algo se ve quemado, bájala.</li><li><b>Contraste, saturación y calidez:</b> retoque de color.</li><li><b>Resplandor:</b> halo alrededor de las luces.</li><li><b>Viñeta:</b> oscurece las esquinas y lleva la mirada al centro.</li><li><b>Calidad:</b> muestras de EEVEE y ajustes de Cycles para la vista previa.</li></ul>
<p>Estos ajustes se aplican en EEVEE y Cycles.</p>`],
['escena', 'Escena y agua', `
<ul><li><b>Suelo:</b> ninguno, pradera, desierto, nieve, océano, estudio claro u oscuro.</li><li><b>Altura del suelo:</b> sube o baja el suelo o el nivel del mar. Puedes escribir la altura exacta o pulsar «Igualar al terreno de la obra».</li><li><b>Fondo:</b> cielo, color liso o transparente (para montar la obra sobre un diseño; exporta en PNG).</li><li><b>Nubes realistas en el cielo:</b> de despejado a cubierto, detrás de la construcción. No pesan.</li><li><b>Nubes 3D de Minecraft:</b> cuatro tipos de bloques. En <b>Alrededor</b> se apartan para no tapar la obra; en <b>Superpuestas</b> pasan por encima o a través de ella. Puedes cambiar altura, cantidad, opacidad, tamaño, grosor, posición y color.</li><li><b>Estilo del agua:</b> realista (olas, reflejos y color según la profundidad) o con la textura de Minecraft.</li><li><b>Color del agua y oleaje:</b> afectan el agua de tu obra y el océano.</li><li><b>Corte por altura:</b> oculta la parte superior para ver interiores o aligerar obras enormes.</li><li><b>Ver malla:</b> muestra la estructura 3D.</li></ul>
<p>El agua refleja el cielo y la construcción en EEVEE; en Cycles además deja ver el fondo por refracción.</p>`],
['fotos', 'Sacar fotos', `
<p>Pulsa <b>Sacar foto</b> (<kbd>P</kbd>) para abrir el Estudio.</p>
<h4>Tipo de toma</h4><ul><li><b>Foto:</b> lo que ves dentro del marco.</li><li><b>4 ángulos:</b> gira 90° cada vez y entrega un ZIP.</li><li><b>Lámina técnica:</b> perspectiva, frente, lado y planta en una sola hoja con medidas.</li><li><b>Video 360°:</b> MP4 de 6 segundos girando alrededor (Chrome o Edge).</li></ul>
<h4>Opciones</h4><ul><li><b>Formato y resolución:</b> de Full HD a 8K, según lo que permita tu equipo.</li><li><b>Motor:</b> EEVEE exporta en segundos; Cycles es más realista y más lento.</li><li><b>Calidad:</b> cantidad de muestras.</li><li><b>Estilo:</b> aplica un revelado de color.</li><li><b>Acabado:</b> limpia, con logo o póster con título.</li><li><b>Archivo:</b> PNG sin pérdida o JPG liviano.</li></ul>
<p>Al terminar verás la imagen; pulsa descargar. Mientras renderiza no minimices la ventana, porque el navegador frena las pestañas ocultas.</p>`],
['pro', 'Consejos de render', `
<ul><li>Usa <b>hora dorada</b> o <b>atardecer</b> con el sol de costado: marca relieves.</li><li>Lente de <b>60 a 100 mm</b> y cámara un poco elevada para un aspecto de maqueta elegante.</li><li>Cámara a la altura de la vista y gran angular para transmitir escala.</li><li>Deja aire alrededor de la obra y usa la guía de tercios.</li><li>De noche: brillo de bloques 6, resplandor 0,35 y algunas luces cálidas.</li><li>Islas y puertos: suelo «Océano» y ajusta su altura.</li><li>Primero encuadra en EEVEE y deja Cycles para la toma final.</li></ul>`],
['atajos', 'Atajos de teclado', `
<p><kbd>1</kbd> Sólido · <kbd>2</kbd> Material · <kbd>3</kbd> EEVEE · <kbd>4</kbd> Cycles</p><p><kbd>F</kbd> encuadrar · <kbd>P</kbd> estudio de fotos · <kbd>H</kbd> ayuda</p><p><kbd>W A S D Q E</kbd> volar · <kbd>Shift</kbd> rápido · <kbd>Esc</kbd> cancelar</p>`],
['problemas', 'Problemas frecuentes', `
<h4>La foto tiene puntos o grano</h4><p>En Cycles sube la calidad y deja el filtro de ruido activado. En EEVEE usa calidad Alta.</p>
<h4>Se ve muy brillante o quemada</h4><p>Elige el estilo «Natural», baja exposición, fuerza del sol, resplandor o brillo de bloques.</p>
<h4>Cycles va lento o no arranca</h4><p>Depende de la tarjeta gráfica. Baja rebotes y muestras, o usa EEVEE. En obras enormes Cycles no está disponible: usa EEVEE.</p>
<h4>El archivo no abre</h4><p>Comprueba la extensión y vuelve a exportarlo. Si es muy grande, divídelo.</p>
<h4>La tarjeta gráfica se llena</h4><p>Las fotos se calculan por partes y, si la tarjeta se llena, se reintenta con partes más pequeñas. Si aun así falla, cierra otras pestañas y programas, baja la resolución y activa la aceleración por hardware.</p><h4>Obras enormes</h4><p>Se cargan completas, bloque por bloque, sin simplificar. Pueden tardar varios minutos: ten paciencia y no cierres la pestaña. El tamaño máximo depende de la memoria de tu equipo. Si quieres que vaya más fluido, usa <b>Editar → Recortar</b> para trabajar con una zona.</p>
<h4>Faltan cuadros, soportes o animales</h4><p>Las entidades no se dibujan. Cofres, camas, letreros y estandartes se muestran simplificados.</p>`],
];
