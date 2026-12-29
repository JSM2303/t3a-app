# T3A 0.2.4 — Centro de análisis táctico

- En el botón de estadísticas de sala: Resumen, Análisis táctico y Estadísticas avanzadas.
- Posiciones medias y conexiones de pases completados, mapas de calor del equipo y del balón.
- Dominio territorial durante la posesión por tercio, amplitud y profundidad medias del equipo.
- Tiros estimados y a puerta, mapa de tiros observados, pases progresivos, recuperaciones y pérdidas.
- Posesión por tramos de 15 segundos con marcas de gol, análisis local de jugadores y equipos.
- Observaciones automáticas del equipo cuando hay suficientes muestras; acceso desde el menú de sala al informe del partido actual o último jugado en esa sala.
- El registro avanzado se puede desactivar independientemente de las estadísticas básicas y el MVP.
- Los cálculos dependen de contactos y trayectorias observados; sin arcos válidos no se infiere dirección ni progresión. Los registros parciales se identifican.
- Se conserva la 0.2.3, incluido el zoom corregido. Sólo se dibujan los gráficos al abrir el panel, con muestreo acotado.

## Replays y Gigliotti
- Biblioteca de archivos HBR2 v3: Recs de T3A y Descargas por defecto; cambia la carpeta o abre un archivo.
- Selección, búsqueda, duración, cancha del último partido, goles observados, estadísticas del último partido y MVP local si hay datos suficientes.
- Reproductor local con pausa, velocidad y salto temporal. Los goles registrados permiten saltar a la jugada.
- Gigliotti: conversación por jugador en Centro de análisis y en las replays; asesor local basado en reglas, no modelo generativo, sin API ni envío de estadísticas.
- Procesamiento de las grabaciones en worker separado; sólo bajo demanda. No altera el perfil competitivo.
- Validación con grabación HBR2 sintética de prueba y pruebas Node. Pendiente validación visual del instalador Windows con grabaciones de salas reales.

## Revisión 3 — Gigliotti conversacional
- Entiende expresiones naturales sobre visión de cancha, presión, apoyos, decisiones, control, defensa, ataque, roles, rendimiento y situaciones específicas.
- Conserva hasta ocho preguntas previas de cada conversación mientras esté abierta; responde seguimientos y reinicia el contexto al seleccionar otro jugador.
- Respuestas situacionales, explicaciones, comparaciones basadas en métricas disponibles y ejercicios concretos; sin repetir el diagnóstico principal.
- No inventa cómo miraba el jugador, decisiones exactas, minutos de errores ni mediciones de ping/FPS. Asesor local por reglas, sin modelo generativo.
- Mismo motor en replays y análisis en sala; solo calcula al recibir una pregunta, sin red ni trabajo adicional por fotograma.

## Revisión 4 — Reproductor inmersivo
- La reproducción ocupa toda la zona de contenido de T3A, sin la barra de biblioteca, con cancha adaptable a la ventana y zoom.
- Marcador en tiempo real, avatares del partido y colores de equipo registrados, controles inferiores para pausa, velocidad, posicionamiento y salida.
- Los goles detectados aparecen en la línea de tiempo; al elegir uno se salta dos segundos antes del evento sin volver a abrir ni descomprimir la grabación.
- Resumen superpuesto sin abandonar la cancha: goles, asistencias atribuidas cuando hay trazas, marcador del último partido y MVP local o destacado provisional; pestañas de estadísticas y Gigliotti.
- Abrir el resumen pausa la grabación y cerrarlo restaura el estado previo. Los tiempos de gol se alinean al frame de replay, no a la suma de callbacks.
- Canvas ajustado a DPI, fondo estático cacheado y redibujo de fichas sólo si cambia frame, mapa, zoom o tamaño. Las escenas no incorporan efectos pesados.
- Pruebas automatizadas del reproductor con DOM simulado y archivo HBR2 sintético; falta comprobación visual en Windows con grabaciones reales.

### Revisión de reproducción (r5)
- Un solo reloj controla el simulador HBR2 antes del dibujo; reproduce pausas grabadas y continúa por cortes y nuevos partidos sin confundir la duración del archivo con el reloj del encuentro.
- Visualización con el dibujador nativo y las capas de T3A (tribunas, estadio personalizado, redes, texturas, pisadas y relieve), usando los ajustes actuales. Modo competitivo: sin cargas decorativas y escala máxima del 75%.
- Presentación en búfer estable; avisos de inicio, pausa, cuenta de reanudación, corte y final, separados de la pausa del visor. Búsqueda de jugadas con estado de carga.
- Pruebas con HBR2 generado, movimiento físico, pausa/reinicio, búsqueda, velocidad y renderizador real con Canvas simulado. Pendiente comprobar con la grabación del usuario y GPU Windows; el balón usa su apariencia nativa grabada.

### Revisión de cámaras y redes (r6)
- La red de T3A se deforma en el arco que recibe el gol, centrada en la altura del impacto; usa los fotogramas reales del HBR2, por lo que la onda queda congelada al pausar, se reconstruye al retroceder y sigue la velocidad de reproducción.
- Selector de cámaras con accesos 0–9: 1 normal, 2–8 acercamientos progresivos siguiendo la pelota, 9 panorámica del estadio y exterior, 0 restringida. Ctrl +/−, teclado numérico, botones y rueda según ajustes; cambiar cámara no altera la simulación. En competitivo se conserva la cancha simple y el 75% de resolución máximo; las redes decorativas permanecen desactivadas.
- Pruebas de gol HBR2 real en el renderer con Canvas simulado, arco correcto, pausa de la onda, retroceso, final y cambio de cámara; encuadres en cinco dimensiones de cancha y cuatro ventanas. Pendiente validación visual en Windows.
