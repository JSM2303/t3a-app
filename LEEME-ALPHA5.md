# T3A 0.2.6 · Alpha 5 — optimización de cancha cercana

Parche acumulativo para T3A 0.2.5 / Alpha 4. No es un EXE compilado ni un cliente nuevo. Mantiene el aspecto de T3A, los controles, mapas y conexión oficial existentes. La versión interna permanece en 0.2.5 para mantener package-lock y el actualizador. El artefacto de Windows se identifica como 0.2.6 Alpha 5.

## Instalar y compilar
1. Guarda un commit de respaldo. Descomprime este ZIP en la raíz del repositorio JSM2303/t3a-app, incluyendo .github, sobrescribiendo los archivos correspondientes. No elimines archivos originales no incluidos.
2. GitHub → Actions → T3A 0.2.6 - GPU D3D11 Alpha 5 → Run workflow, rama main. Descarga el artefacto T3A-0.2.6-Native-Alpha5. Alternativamente ejecuta COMPILAR-NATIVO.bat con Visual Studio C++ y SDK Windows moderno.
3. Abre el portable.

## Optimización
- La caché panorámica de Alpha 4 se mantiene.
- Nueva opción Ajustes → Video → Calidad en partido → Caché de cancha y laterales, activada por defecto y reversible.
- Al ocupar el césped al menos aproximadamente 45 % del viewport con cámara axial estable (40 ms), se prepara sólo el material de césped de T3A a resolución del lienzo. El trazado original del campo, sus límites, líneas y objetos sigue siendo el mismo; no se guarda la imagen del juego ni se toca su física. Reutiliza el patrón con una transformación inversa para muestrear a 1:1. Conserva el material, franjas y resolución seleccionados. No cachea cemento/parquet ni mapas sin césped.
- Los fotógrafos/cámaras decorativas y sus sombras en cada lateral se agrupan en una textura transparente recortada a la vista, cuando están quietos. Al celebrar un gol se usa dibujo directo, manteniendo su animación. Las redes, jugadores, balón y sus sombras dinámicas permanecen fuera de la caché.
- El cambio de cámara/zoom/ventana, espejo, material y ajustes invalida las texturas. Si falla OffscreenCanvas/ImageBitmap se vuelve al dibujo directo. La caché de césped se limita a 4,194,304 píxeles, los grupos laterales a 1,048,576 píxeles cada uno; el modo Caché visual compacta evita las cachés nuevas para ahorrar memoria.
- El monitor de Rendimiento muestra contadores de reutilización, construcciones y fallos del césped y laterales. Se añade P95 de tiempo de dibujo CPU por segundo medido (aproximación de histograma, no tiempo de GPU ni latencia total).
- La presentación GPU→GPU experimental se conserva pero se recomienda desactivarla para jugar y medir; el usuario observó menor rendimiento con ella. No se modifica la entrada del juego (Raw Input sólo diagnóstico) ni se sustituye Chromium por D3D11 puro. El renderizado nativo completo sigue pendiente.

## Comparación en el Lenovo LOQ con RTX 3050
Dejar resolución 100 %, calidad alta, 1100 (objetivo), GPU dedicada y todos los efectos encendidos; modo competitivo y presentación GPU→GPU desactivados. Mantener la caché panorámica activada.
1. Con Caché de cancha y laterales activada, probar las tres cámaras durante 30–60 segundos cada una, moviendo el jugador y haciendo disparos.
2. Repetir sin la caché de cancha y laterales, en las mismas condiciones. Comparar FPS, aspecto del césped y redes, fluidez al cambiar dirección.
3. Activar monitor de Rendimiento para consultar cachés y P95. Desactivar si aparece un artefacto, caída de rendimiento o si el zoom se ve distinto. P95 CPU es un límite superior aproximado del 95 % de los dibujos medidos; no equivale al tiempo físico de pantalla.
4. Si la caché resulta mejor, dejarla activa. Si no, conservar el dibujo directo. La aceleración y equivalencia visual final dependen de la GPU/Chromium.

Referencias de Alpha 4 sin presentación GPU→GPU (capturas puntuales): cámara cercana 508; intermedia 725; lejana 759 dibujos/s. Buscamos mejorar la cercana sin empeorar las otras, no una cifra garantizada.

## Validación
Pruebas JavaScript con lienzo simulado: 100 reutilizaciones del material y 200 de los grupos laterales en 100 dibujos tras calentamiento. En esa escena simulada, 37 operaciones de imagen (incluida sombra del balón) se redujeron a 3; esto no equivale a FPS. Verificadas invalidación por cámara, espejo, tamaño, festejo, ajustes y fallback. Pasaron 16 pruebas portables, entre ellas superficies, redes 3D y futsal, ambiente, configuración, replays, balón 3D, planificador y puente/presentación. No se ha compilado ni ejecutado el EXE en Windows; el rendimiento y la equivalencia visual reales deben confirmarse allí.
