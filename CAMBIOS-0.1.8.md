# T3A app 0.1.8 — estadísticas y MVP

Base: última 0.1.7 (ajustes de Video). No cambia la física, las teclas, el ping, el estadio ni los ajustes de rendimiento.

## Estadísticas del partido
- Botón de barras en la barra de la sala. Consulta los datos en vivo sólo mientras el panel está abierto.
- Goles y autogoles, asistencias, atajadas detectadas, pases completados/observados, precisión, posesión, distancia en unidades del juego, tiempo y mapa de calor individual.
- Seleccionar el nombre de un jugador cambia su mapa de calor. Las estadísticas se reinician al comenzar otro encuentro.
- El registro es local y estimado: se observan los contactos y la trayectoria; no se necesita T3A BOT. No se adjudica un gol ambiguo. No se inventan atajadas cuando no se conocen los arcos del mapa. Si se entra tarde o faltan muestras, se etiqueta el registro como parcial.

## MVP
- Se selecciona por contribución (goles, asistencias, atajadas, autogoles y pases detectados). La nota parte de 6 y está limitada a 0–10.
- Se presenta una tarjeta propia de T3A con nombre, avatar de juego cuando está disponible, nota y contribuciones.
- Sólo se confirma tras una victoria nativa; una detención manual no otorga MVP. No se inventa MVP si no hay eventos evaluables.
- Ajustes → Cancha: activar/desactivar estadísticas y tarjeta MVP por separado.

## Rendimiento y validación
- Muestreo posicional cada 80 ms como máximo, reutilización de contactos existentes, mapa de calor de 12 × 6 por jugador, sin grabación de todos los fotogramas.
- No hay consultas de estadísticas desde el preload con el panel cerrado.
- Pruebas Node: 13 anteriores + prueba nueva de cálculo e integración del observador (goles consecutivos, asistencias, autogol, ambigüedad, posesión, pases, distancia, mapa de calor, atajadas, MVP, pausa, reinicio).
- Pendiente de comprobar en Electron/Windows, una sala online y mapas reales. Esta versión no garantiza una medición oficial ni mejora por sí sola el input lag.
