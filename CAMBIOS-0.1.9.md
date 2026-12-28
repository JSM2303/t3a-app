# T3A app 0.1.9 — Replay cinematográfico y perfil competitivo

Base: 0.1.8 estable. Se conservan los estadios, marcador, fiestas, audio, ajustes de vídeo, FPS, estadísticas y MVP. No cambia la física ni los controles.

## 1. Repetición cinematográfica
- Nueva repetición de cinco segundos alrededor del gol, en ventana junto a la cancha: cámara virtual con seguimiento del balón, zoom progresivo y encuadre limitado a la imagen.
- El tramo final de 1,8 segundos se reproduce a 0,55× si la cámara lenta está activada. La duración total del vídeo puede rondar 6,5 segundos. Incluye resultado, color del equipo, indicador de velocidad y botón de cierre. El juego real continúa, sin bloqueo de teclado.
- Reutiliza los datos posicionales que la aplicación ya guarda. El render de replay se realiza en un lienzo independiente, a 24 FPS como máximo, con resolución moderada y cediendo cuadros a la entrada, protección de latencia y clips. No se añaden capturas durante el juego cuando la capa posicional está disponible.
- Ajustes → Cancha: repetición de gol, cinematográfica y cámara lenta. Sin parche de dibujo o con preferencia de movimiento reducido, se mantiene la alternativa clásica. Si no hay suficientes datos, no se inventa una repetición.
- Se limpia el buffer posicional al empezar otro partido, no se reproduce material del anterior.

## 2. Perfil competitivo
- Disponible en Perfiles, con historial separado para cada perfil guardado. Muestra puntos, rango, avance al siguiente, partidos, victorias/derrotas, porcentaje, goles, asistencias, atajadas, MVP, nota media, precisión y rachas.
- Rangos locales: Bronce (0), Plata (150), Oro (350), Platino (650), Diamante (1000), Aguja Élite (1500).
- Victoria +25, derrota -15, MVP +5; los puntos no bajan de cero. No es ELO ni ranking oficial de HaxBall: no hay servidor, sincronización ni verificación antitrampas.
- Sólo registra una victoria nativa o la derrota correspondiente en un encuentro observado desde el inicio, con perfil activo cuyo nick coincide con el jugador local, sin cambios de equipo observados y con participación de al menos la mitad del tiempo registrado. No puntúan espectadores, detenciones manuales, partidos parciales ni resultados repetidos.
- Historial reciente de 30 partidos en pantalla, hasta 300 registros por perfil en disco y acumulados persistentes. Guarda en el directorio de datos de T3A (competitivo.json), no en GitHub, sin claves de HaxBall ni información de otros jugadores.
- Ajustes → Cancha: Perfil competitivo, dependiente de estadísticas. Para comenzar, importá/creá y usá un perfil.

## Validación
- 14 pruebas anteriores más 2 nuevas: encuadre, tiempos, protección de entrada, persistencia, cálculo de rango, deduplicación, exclusión de datos parciales, cambio de equipo, identidad local y señal de fin del juego.
- Pendiente: probar en Electron/Windows, goles en salas reales, FPS con repeticiones y persistencia de resultados en el uso real. Los datos de rendimiento son estimados por la aplicación local.

## Revisión 0.1.9 corregida
- Replay: se captura el fondo nativo una sola vez y después se dibujan únicamente los discos con sprites y nombres almacenados. Interpolación temporal a 30 FPS de objetivo; encuadre, zoom y cámara lenta conservados. Ya no se congela por toda la ventana de protección de latencia. Si hay entradas pendientes se cede el cuadro. La repetición tiene un encuadre amplio propio, los avatares se reutilizan cuando están disponibles y los efectos complejos de cancha/gradas no se recalculan en el replay.
- MVP: se aceptan avisos nativos de victoria y texto directo/cacheado en español, inglés, portugués y turco. Si una sala con bot detiene un partido con al menos 10 segundos observados, marcador con goles y jugadores evaluables, puede mostrar un MVP local provisional. No se suman puntos competitivos hasta tener una victoria confirmada. La tarjeta permanece unos segundos incluso si se vuelve al lobby o empieza otro partido.
- Novedades: cuadro de cambios al abrir por primera vez cada versión/revisión, historial y acceso al pulsar el número de versión. Para una nueva publicación se puede agregar la entrada a novedades.js o incluir CAMBIOS-X.Y.Z.md; la aplicación lee ese documento si no tiene una entrada específica.
- Se mantiene el número 0.1.9 porque es una corrección de la misma versión. Si la versión anterior ya fue publicada, se necesitará un número superior para que el actualizador automático la detecte.
- Pendiente: verificar el comportamiento y los FPS en Windows y salas públicas reales.

## Revisión 0.1.9 — Cinemáticas HD
- Resolución del replay adaptada al tamaño visible y densidad de pantalla; hasta 1280×720 (según proporción) en la salida y hasta 1920×1080 en el fondo estático.
- El fondo se genera una sola vez con margen de resolución para el zoom de hasta 1,48×. Se recorta directamente al lienzo visible; las fichas y etiquetas se componen después a resolución de salida, sin ampliar toda la imagen ni copiar una escena intermedia.
- Avatares de 256×256 con foto original o texto redibujado cuando están disponibles; etiquetas prerenderizadas de 432×60. Se mantiene la interpolación, objetivo de 30 FPS y cesión a la entrada del usuario.
- Si la capa posicional no está disponible, se conserva la repetición clásica existente. Pendiente de medición de nitidez y rendimiento en Electron/Windows y salas reales.
