# T3A app 0.2.0 — Monumental

## Cámara 1 panorámica
- Al pulsar 1 durante el partido, el campo y las tribunas se centran y encuadran automáticamente a partir de los límites del mapa y el tamaño del lienzo, incluyendo la explanada alrededor.
- 0 y 2–9 vuelven al manejo de cámara nativo. La rueda de zoom también sale del encuadre si está activada. No intercepta el texto del chat, ni modifica la física, las teclas de movimiento o la red.
- Se puede apagar desde Ajustes → Cancha. Requiere los parches de T3A y mapas con límites válidos.

## Estadio Monumental T3A
- Cuarto diseño original: dos anillos de tribunas, coronación clara, pasillos burdeos, focos diagonales, bancos, túneles y público local/visitante por sectores. Se mantienen los tres diseños anteriores y las elecciones explícitas del usuario.
- Recepción con humo voluminoso, bengalas y fuentes de chispas. Distribución de efectos por tipo/tribuna bajo presupuesto fijo; el campo se mantiene limpio. Texturas estáticas y público precalculados; efectos del Monumental compuestos a ~30 Hz en una capa auxiliar reutilizada, independiente de los FPS del juego.
- Se conserva el exterior urbano, la calidad gráfica seleccionable y las preferencias de movimiento reducido.

## Modo competitivo
- Botón de trofeo en la sala y opción en Cancha y Perfiles. Reduce distracciones: efectos y animaciones de tribuna, pisadas, festejos superpuestos, repeticiones y clips automáticos mientras está activo. No modifica preferencias guardadas ni la física, el ping o la frecuencia configurada. Mantiene las herramientas de grabación manual, estadísticas y MVP según sus respectivos ajustes.
- Perfil competitivo local con forma de últimos diez partidos, nota media, puntos recientes y puntos restantes al siguiente rango. Se mantiene el historial y la fórmula de puntos previa; no hay matchmaking o ranking oficial en línea.
- Se mantienen las cinemáticas HD cuando el modo competitivo está apagado, y la ventana de novedades por versión.

## Validación
- Pruebas automáticas de encuadre, composición de estadio, ajustes, historial y novedades. Pendiente: prueba de cámara 1, nitidez y FPS en Windows con el juego real, especialmente en mapas personalizados.

## Revisión r2 · Ciudad y rendimiento competitivo
- Ciudad original alrededor del recinto: avenidas, cruces, plazas, edificios y aparcamientos. Se puede desactivar en Ajustes → Estadio.
- Recibimiento más intenso con bengalas más amplias, humo volumétrico simulado y ráfagas de pirotecnia de los hinchas, con sprites precalculados y composición limitada a la tribuna.
- Modo competitivo reversible: límite adaptativo reforzado, escala de dibujo nativa temporal al 75 % como máximo (respeta una menor), estadio y cosméticos apagados, sin hinchada ni clips automáticos, estadísticas y MVP conservados.
- Se mantiene el motor de juego y las conexiones originales. El rendimiento real depende del equipo, el monitor y la sala.
- Las comprobaciones automatizadas no sustituyen pruebas reales de FPS, resolución e input lag en Windows con Electron.

## Revisión r3 · Exterior urbano
- Pavimento neutro continuo, aceras y plazas con árboles en jardineras en lugar de superficies verdes vacías.
- Cámara 1 un poco más próxima al recinto; se mantiene la ciudad y la cancha completa.
- Se conservan las animaciones y el modo competitivo de r2, sin coste adicional de dibujo dinámico.
