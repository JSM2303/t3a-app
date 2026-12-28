# T3A app 0.1.5 – Rendimiento y estabilidad

- Corrección del panel de Ajustes en pantalla completa: la tuerca abre el panel sin salir del partido ni reducir el tamaño de la cancha. El foco vuelve al juego al cerrarlo.
- Planificador de FPS adaptativo: un único despertar pendiente; conserva las solicitudes y cancelaciones independientes. El cambio a Monitor no deja temporizadores activos. Control de carga, pausas de seguridad y prioridad al hilo de eventos; no se alteran la física, el protocolo de red ni las teclas del juego.
- Capa gráfica: rutas de red inmóvil cacheadas, descarte de sombras, relieve, fotógrafos y mallas fuera de cámara; se evitan transformaciones y lecturas de layout innecesarias cuando no hay HUD superpuesto.
- Arena: precálculo en worker cuando Chromium lo permite (con alternativa local), vallas cacheadas, recorte de la imagen al área visible y descarte de bengalas fuera de cámara. Conserva el diseño, paleta y efectos de 0.1.4.
- Interfaz: las actualizaciones de ping/FPS/reloj no vuelven a recorrer toda la interfaz; el marcador de goles se atiende por separado. Menos cambios de estilos, consultas de sala y reajustes nativos repetidos.
- Clips: se comprueba el método de captura antes de iniciar el respaldo de vídeo y se espacian los cuadros de la codificación sin cambiar el número de cuadros del clip. Las grabaciones de partida continúan disponibles.
- Se mantienen las preferencias existentes, pasto realista, estadio, festejos, avatar, goles/autogoles y los demás ajustes de 0.1.4. Modo Monitor sigue siendo la recomendación para máxima estabilidad. Sin límite pasa a ser adaptativo, no un bucle que sature la CPU.

### Segunda revisión: FPS y redes de futsal
- «Sin límite adaptativo» conserva el refresco del monitor y permite hasta dos cuadros adicionales por refresco mediante tareas separadas de MessageChannel y, si cabe, un temporizador. El presupuesto real del render, el margen del compositor y la respuesta de teclas limitan la cantidad. 144 Hz pueden admitir más de 144 cuadros dibujados/s; no significa que la pantalla refresque físicamente más rápido.
- El modo usa el canvas común mientras esté seleccionado para evitar recreaciones y colas en el de baja latencia. No usa interruptores globales que desactiven VSync. El enganche de reloj ya no exige un número fijo de coincidencias; sólo sustituye los relojes con cancelación identificada.
- El contador de FPS en este modo mide cuadros que pasan por la rutina de dibujo de la cancha conectada, no el objetivo ni una cifra artificial. Las opciones y estadísticas originales siguen disponibles.
- La red de T3A ahora oculta el contorno exterior nativo de los arcos blancos de futsal y otros estadios, además del negro. Conserva las líneas de campo, de meta, los postes y la física. Los resultados geométricos se cachean y las medidas se ajustan a los postes.
- Pruebas reproducibles: `node pruebas/fps-fluido.cjs` (simulación a 144 y 60 Hz, incluyendo coste de dibujo de 2,4 ms y temporizadores de 4 ms) y `node pruebas/red-futsal.cjs` (18 segmentos de tres mapas incluidos, preservación de marcas de cancha).

Validación local: sintaxis de JS e interfaz; pruebas simuladas del planificador, panel en pantalla completa, cambio a Monitor, textura, estadio y anotaciones. Pendiente medir FPS, latencia de entrada y estabilidad de vídeo en Electron/Windows con Haxball real; los resultados también dependen del equipo, configuración y red.


### Corrección del apartado Jugar
- Al elegir una sala de la lista, favoritas o recientes, o abrir un enlace, se espera el resultado de la navegación y se cierra el panel Jugar si se abrió correctamente. Devuelve el foco a la vista del juego. Ante un fallo, conserva el panel y permite reintentar.
- Se aceptan códigos de sala de longitud variable y se informa de enlaces inválidos. Se evita lanzar varias navegaciones por clics repetidos y que una actualización anterior de la lista pise una más reciente.
- Prueba reproducible: `node pruebas/salas.cjs` (manejadores e IPC simulados; conexiones reales en Electron/Windows pendientes).


### Presentación y ambiente T3A
- Tarjeta de gol rediseñada como elemento HTML a resolución nativa: avatar de hasta 112 px CSS, nombre, contador del partido y asistencia. Mantiene el caso de autogol y contador parcial. Captura HD de 256×256 a partir del texto original del avatar cuando es accesible, o la foto original del club; el sprite nativo de 64×64 sigue siendo el respaldo, sin inventar detalle.
- Gradas con hinchas que saltan, banderas que ondean, grupos iluminados, bengalas y humo. Recibimiento de 5,5 s al inicio del partido y al entrar a uno en curso, si la configuración lo permite. Las partículas se recortan fuera del terreno del mapa para no impedir jugar.
- La textura estática de la arena se conserva; la capa de ambiente se recalcula como máximo 20 veces/s y se reutiliza al renderizar los cuadros del juego. Se puede desactivar Hinchada animada o Bengalas de las tribunas por separado. Respeta movimiento reducido.
- Validado con `node pruebas/ambiente.cjs`, `node pruebas/tarjeta-gol.cjs` y pruebas previas; falta comprobar apariencia y rendimiento real en Windows/Electron.


### Hinchada completa y exterior del estadio
- Todas las fichas de las gradas saltan en tres fases de movimiento. Las cabezas están prerrenderizadas por sectores y las sombras permanecen en su posición; la capa se compone hasta 20 veces/s, no se dibujan individualmente miles de espectadores por cuadro del juego.
- Las bengalas de bienvenida salen de espectadores reales distribuidos en ocho sectores; las chispas y el humo quedan fuera del terreno de juego. La iluminación habitual es más discreta y no tiene humo permanente.
- Se añade una textura exterior original: veredas, calles de doble vía, marcas viales, cruces peatonales, autos estacionados, árboles y accesos. Se dibuja solamente cuando la cámara alcanza el exterior; no cambia el tamaño de la cancha ni el zoom elegido por el jugador.
- Se conservan el diseño de la tarjeta HD, los ajustes y las correcciones de la versión anterior. Pruebas simuladas: 11.366 hinchas en tres capas y 24 lanzadores en el mapa de prueba, actualización a 20 Hz, preferencias y exterior. Pendiente comprobación visual y medición de rendimiento en Electron/Windows.

### Estabilidad de cancha al iniciar
- Se evita el canvas de baja latencia mientras está activa la arena o un modo de FPS extra: en estos modos se entrega el cuadro completo al compositor, en vez de exponer dibujos parciales. No se cambia el VSync global ni el planificador adaptativo.
- La arena completa con todas las fichas y banderas se precalcula en ocho fotogramas inmutables dentro del worker, más un fotograma de reposo. Durante el partido se elige una imagen terminada; ya no se limpia ni recompone la gran textura transparente mientras se dibuja la cancha. La alternativa sin worker difiere el precálculo fuera de la rutina de dibujo cuando Chromium lo permite.
- Bengalas y humo de bienvenida se combinan en sprites pequeños; se descartan los que quedan fuera de cámara. Se conserva el entorno urbano y la hinchada animada. El cartel de recibimiento se actualiza a 30 Hz, sin duplicar luces de pantalla completa cuando la arena ya tiene sus propias bengalas.
- Pruebas lógicas: animación, reposo, 24 lanzadores, texturas no modificadas durante cientos de cuadros, avatar HD, planificador, redes, selección de salas y tarjeta de gol. Pendiente confirmar el parpadeo y los FPS reales en Windows/Electron.
