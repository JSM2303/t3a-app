# T3A app 0.1.6 – GO3L y respuesta de entrada

- Nueva celebración del marcador: tres agujas metálicas disparadas en secuencia dan paso a GO3L (granate para el rojo, azul para el azul). Diseño propio de T3A, inspirado en el concepto de marcador animado. El efecto dura 3 segundos; no modifica resultados ni el reloj. Se quita automáticamente, al cambiar de tamaño de ventana, al reiniciar el partido y antes de un nuevo gol; respeta movimiento reducido.
- Se conserva la tarjeta de goleador HD, el avatar, el contador de anotaciones, los festejos en cancha, la animación de hinchada, la arena y el exterior. El cartel central de gol y las vallas celebran con GO3L.
- Modo Sin límite adaptativo: separa el extra del refresco cuando hay margen y adelanta su tarea después de una entrada reciente. Se comprueba si Chromium tiene entradas pendientes antes de dibujar extras (también cede en modos de FPS fijos). Pulsar o soltar teclas no ejecuta el render dentro del manejador. Se mantiene el canvas compuesto estable y el presupuesto de trabajo para no saturar la interfaz.
- Menos trabajo repetido: cálculo de la mediana del refresco espaciado, se evitan objetos de marcador sin cambios, no se recorta la iluminación ambiental cuando está enteramente fuera del terreno, el chat nuevo usa su observador dedicado sin recorrer toda la interfaz por cada mensaje. Los efectos de gol (no la animación CSS del marcador) se actualizan con un límite aproximado de 30 FPS.
- No se modifica la física, la extrapolación, la red, el mapa de teclas ni el comportamiento del juego. No se fuerza la desactivación global de VSync.
- Pruebas: `node pruebas/fps-fluido.cjs` incluye entradas pendientes, despertar anticipado y cancelación; `node pruebas/go3l.cjs` prueba las tres agujas, anclaje, colores, reemplazo y eliminación. Pruebas anteriores de estadio, redes, salas y tarjeta HD aprobadas. No se midió latencia física ni FPS en Windows real; comprobar en partido y entrenamiento antes de publicar.

## Revisión: marcador compacto, postes y tarjeta en salas públicas
- Marcador compacto original T3A, con dos fichas circulares, números grandes y reloj nativo centrado. Respeta tamaño, posición, nombres y colores de equipo configurados. En el gol, la banda del equipo anotador se anima, tres agujas cruzan hacia el otro lado, se lee GO3L y vuelve el resultado. No se reemplazan los valores nativos.
- Las tarjetas se crean en cada gol sin depender de que el host publique estadísticas. La capa observa contactos y patadas del partido, con registro por marcador y por jugador; si no llega un anuncio, la atribución es una estimación. Un anuncio compatible del host reemplaza la estimación sin sumar otra vez el gol. Si no hay información suficiente, muestra «Autor no identificado» en lugar de adjudicarlo arbitrariamente. Los autogoles no aumentan los goles a favor. Se muestra el avatar nativo cuando está disponible y se conserva la tarjeta también en el gol de victoria.
- El arco incorpora un marco frontal blanco detrás de las fichas de los postes, con remates cortos. Se mantienen la malla actual, su movimiento, los discos, la posición, el color y las colisiones reales del mapa. Incluye el cambio en las repeticiones.
- Se conserva el planificador de 0.1.6. Pruebas reproducibles: `node pruebas/go3l.cjs`, `node pruebas/gol-local.cjs`, `node pruebas/registro-goles.cjs`, `node pruebas/tarjeta-gol.cjs`, `node pruebas/red-futsal.cjs`. Las pruebas son simuladas; falta confirmar la posición del reloj y los postes y la captura local en salas reales de Windows/Electron.

## Revisión: escudo central y animación de 3 segundos
- Marcador en dos filas: equipos y escudo oficial de T3A arriba, puntuaciones y cronómetro nativo abajo. El reloj ocupa su propia celda y no se superpone al resultado.
- GO3L dura 3000 ms, con las tres agujas y la animación en la banda superior; escudo, reloj y puntos permanecen visibles. No agrega trabajo al bucle de renderizado del partido.
- Sin cambios en los postes, las tarjetas, los ajustes de FPS, la física ni el estadio.

## Revisión: marcador horizontal compacto
- Una sola fila: ficha/abreviatura izquierda, puntos, reloj nativo con escudo pequeño de T3A, puntos, ficha/abreviatura derecha. Fondo grafito con acentos de las camisetas y línea inferior de color.
- GO3L conserva su duración de 3000 ms; durante la celebración las alas muestran el equipo anotador y GO3L, con el reloj y escudo visibles. Se restituye el resultado automáticamente.
- Se mantienen todas las demás funciones de 0.1.6.

## Revisión: marcador y Arena T3A
- Se separa el degradado de las camisetas del color sólido de las alas del marcador. Se evita que una camiseta de varias franjas deje el fondo transparente.
- El reloj se refleja como texto desde el reloj nativo usando un observador de cambios, sin reparentar sus elementos internos ni duplicar dígitos; no se inventa tiempo ni se consulta por cuadro.
- Tres estilos originales a elegir en Ajustes → Marcador: T3A compacto, Transmisión y Esencial. Se mantiene GO3L de 3 s.
- Arena T3A: niveles con profundidad visual, escaleras y accesos, barandas, guías de luz y fichas de público con relieve. Todas estas mejoras se precalculan con las texturas existentes, no por fotograma. Se mantienen la cámara cenital, las calles, estacionamientos, el recibimiento y el césped. No se reutilizan archivos del ASAR de referencia.

## Revisión: superficies, pisadas y estadios
- Se quita el escudo exclusivamente del marcador: reloj centrado, puntos, fichas y GO3L de 3 segundos.
- Materiales originales T3A: pasto natural/sintético, franjas verticales/horizontales o sin franjas, cemento fino y parquet en mapas con pista nativa. No se sustituyen mapas personalizados de superficie desconocida.
- Pisadas visuales opcionales, con desvanecimiento, máximo 64 marcas y una textura dinámica actualizada como máximo cada 85 ms. No dejan marcas en teletransportes.
- Tres tribunas de diseño propio (cemento, arena nocturna y clásico); se conservan los fotogramas precalculados, bengalas, accesos y entorno urbano. Cuando se cambia el diseño, la arena anterior se mantiene mientras se prepara la nueva.
- Sin recursos de CerviApp. Falta comprobar el acabado y FPS en Windows/Electron.

## Revisión: tres arquitecturas T3A y marcador pulido
- Arena 360° (tres niveles continuos), Pabellón cubierto (dos graderías largas, cubierta y accesos laterales) y Clásico (cuatro tribunas separadas, esquinas abiertas y torres). Cambian la geometría, los accesos y la distribución del público, no sólo la paleta.
- Se mantienen las texturas precalculadas y el estadio anterior mientras se genera el nuevo; volver al estilo actual cancela una generación pendiente.
- Marcador horizontal sin escudo: bordes más suaves, fichas definidas, puntuaciones equilibradas, cronómetro en cápsula independiente y detalles de color de cada equipo. GO3L mantiene las tres agujas y los 3000 ms.
- Diseños originales; no se copiaron estadios ni recursos de terceros. Pendiente de validación visual y de rendimiento en Electron/Windows.
