# T3A 0.2.6 · Alpha 7 — recuperación de rendimiento en Futsal
Parche acumulativo para el código de T3A 0.2.5 / Alpha 6. Mantiene la interfaz, la conexión oficial, mapas, física, controles, avatares y efectos existentes. No es un EXE compilado. La versión interna sigue siendo 0.2.5 para conservar package-lock y el actualizador.

## Instalar
1. Guarda un commit de respaldo. Descomprime este ZIP en la raíz del repositorio JSM2303/t3a-app, sobrescribiendo lo incluido (también .github). No borres los demás archivos.
2. Actions → T3A 0.2.6 - GPU D3D11 Alpha 7 → Run workflow, rama main. Descarga el artefacto T3A-0.2.6-Native-Alpha7. O usa COMPILAR-NATIVO.bat con Visual Studio C++ y SDK de Windows.
3. Abre el portable.

## Cambios
- Extensión de la caché de material T3A al cemento y parquet de las pistas hockey, incluidas pistas personalizadas compatibles. Dos slots independientes para los rellenos exterior e interior; conservan sus colores, patrones, escala y los paths originales de la sala. Al cambiar cámara, escala de resolución, mapa, espejo o ajustes se invalida sin estirar una vista anterior. La ruta anterior permanece como fallback. Para pista la caché se limita a dos superficies de hasta 2,097,152 píxeles cada una, y se activa desde el 8% de cobertura estimada (incluida cámara lejana). La caché de césped conserva sus límites de Alpha 5. No se cachea ni reconstruye la geometría oficial de mapas personalizados; los mapas sin material T3A compatible conservan dibujo directo.
- Protección de entrada revisada: dos demoras de teclado >=6 ms dentro de 500 ms reducen a la mitad el límite de cuadros extra durante 150 ms en vez de detenerlos. Una demora >12 ms suspende los extras por 120 ms y reduce el límite durante los 100 ms siguientes, sin reiniciar la estabilidad del monitor. Se mantiene el control de sobrecarga y la cesión si el navegador tiene entrada pendiente. No se cambia la física, el ping ni los controles oficiales.
- Raw Input independiente: Ajustes → Video → Equipo y gráficos → Raw Input independiente (diagnóstico). Inicia un modo del auxiliar Windows que sólo registra y cuenta eventos de teclado cuando T3A está en primer plano y sin paneles durante un partido. No inicializa WGC ni D3D11, ni opera la ventana gráfica, ni envía pulsaciones. Muestra la última lectura al regresar a ajustes. Se detiene al abrir paneles, perder foco o cerrar la app; si se mantiene habilitado se vuelve a iniciar al regresar al juego. Se desactiva al activar la presentación GPU. Es optativo, desactivado al abrir la aplicación.
- Raw Input todavía no sustituye la entrada del juego. Evitamos deliberadamente reenviar teclas por IPC o generar entradas sintéticas para no sumar otro recorrido de latencia ni provocar teclas dobles o interferencia con el chat.
- Se mantienen las optimizaciones Alpha 4/5/6 y los visores nativos. Presentación GPU→GPU sigue siendo experimental.

## Comparación
Alpha 5 en entrenamiento con césped: 602 / 889 / 1009 dibujos/s (cercana/intermedia/lejana). Alpha 6 en otro mapa de cemento y en sala online: 602 / 717 / 531. Son capturas puntuales no comparables directamente.

Para aislar la mejora, entra en la MISMA sala de Futsal, mismo mapa, misma resolución 100%, objetivo 1100, GPU dedicada, cachés activas y efectos encendidos. Presentación GPU→GPU y modo competitivo desactivados. Al principio deja Raw Input independiente desactivado para no agregar trabajo de diagnóstico. Haz 30–60 s por cámara en una partida en movimiento. Comprueba Rendimiento: FPS mínimo/promedio/máximo, Caché de cancha (materiales) con 2 capas si se reconoció la pista, CPU P95 y espera P95 del teclado. Repite opcionalmente con Raw Input independiente activado solo para medir. Los FPS reportados son dibujos del cliente, no frecuencia física del monitor.

La meta es recuperar los FPS anteriores y mejorar la estabilidad, sin prometer cifras. Los fallos detectados deben reportarse; la opción Caché de cancha y laterales permite desactivar la nueva ruta.

## Validación
18 pruebas JavaScript portables pasaron sobre una copia de 0.2.5 con el parche. Dos texturas de cemento reutilizadas 200 veces en 100 dibujos simulados, también parquet, espejo, cámara panorámica y fallback. Comprobados limitación temporal de extras, reanudación y prioridad del teclado en simulación; protocolo del modo Raw Input independiente probado con proceso simulado. No se ha compilado ni ejecutado el binario de Windows en este entorno; la equivalencia visual, el comportamiento de Raw Input y los FPS deben verificarse en el equipo real.
