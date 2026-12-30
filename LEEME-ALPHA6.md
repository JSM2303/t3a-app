# T3A 0.2.6 · Alpha 6 — objetos dinámicos y prioridad de entrada

Parche acumulativo sobre T3A 0.2.5 / Alpha 5. Mantiene el diseño, las salas oficiales, mapas, física, teclas y conexión originales. No es un nuevo juego ni un EXE compilado. La versión interna sigue siendo 0.2.5 para conservar el lock y el actualizador.

## Instalación
1. Guarda un commit de respaldo. Extrae este ZIP en la raíz de JSM2303/t3a-app, sobrescribiendo los archivos incluidos (también .github). Conserva los demás archivos del repositorio.
2. Actions → T3A 0.2.6 - GPU D3D11 Alpha 6 → Run workflow en main. Descarga el artefacto T3A-0.2.6-Native-Alpha6, o compila localmente con COMPILAR-NATIVO.bat y las herramientas C++/SDK de Windows.
3. Abre el portable.

## Cambios acumulativos
- Se conservan las cachés de Alpha 4/5, con resolución y materiales configurables.
- Cuando hay huellas de T3A, se calcula el rectángulo que contiene las huellas visibles al actualizar su textura existente (aprox. 12 Hz). Se reutiliza la misma textura, escala, tiempo de vida y opacidad, pero se dibuja sólo ese recorte con margen de filtrado. Si queda fuera del viewport no se dibuja. La textura completa sigue disponible para actualizaciones; no se afirma reducir su memoria.
- Se reutiliza una segunda textura pequeña de relieve para el espejo de cancha, evitando transformaciones por ficha por cuadro. Las sombras y el relieve conservan su aspecto.
- Se omiten los segmentos de estela de longitud cero (con remate recto no tienen píxeles). Se conserva el historial y sus tiempos. La pelota 3D mantiene los sprites originales de T3A y el contorno, sin traslación adicional por cuadro.
- El planificador de cuadros extra sigue cediendo ante las entradas pendientes. Con Priorizar estabilidad y latencia activado, dos eventos de teclado con 6 ms o más de demora dentro de 500 ms provocan una pausa de extras de 150 ms; una demora superior a 12 ms mantiene la protección existente de 650 ms. Los cuadros de refresco normales siguen funcionando; el manejo oficial de teclas permanece intacto. Sólo se observan eventos de teclado auténticos sin autorepetición, no se capturan sus contenidos ni se sintetizan entradas.
- Monitor de Rendimiento: P95 y máximo de espera de entrega de eventos DOM en los últimos 10 segundos, hasta 64 muestras, y número de pausas protectoras desde la actualización del planificador. No es latencia física del teclado ni de tecla a pantalla. Tampoco es ping.
- La presentación GPU→GPU Alpha 3 permanece como opción experimental; mantenerla desactivada para las pruebas y el juego normal. No sustituye al motor original por D3D11 puro. Raw Input sigue siendo diagnóstico en los visores nativos, sin sustituir la entrada oficial.

## Pruebas recomendadas
En el Lenovo LOQ RTX 3050, resolución al 100 %, objetivo 1100, GPU dedicada, todos los efectos encendidos, cachés activas, presentación GPU→GPU y modo competitivo desactivados. Mantener los mismos ajustes de Alpha 5.
- Probar 30–60 segundos por cámara (cercana/intermedia/lejana) en un partido en marcha, no únicamente en 00:00. Moverse y cambiar de dirección, patear y hacer algún gol.
- Repetir con varios jugadores si es posible. Revisar huellas, sombras, balón, redes, celebraciones y el espejo de cámara.
- Anotar FPS mínimos/promedio/máximos, P95 CPU y P95 de espera del teclado en Rendimiento; comparar con Alpha 5 en condiciones equivalentes.
- Repetir con Priorizar estabilidad y latencia desactivado sólo si se quiere aislar el efecto de la protección, después volver a activarlo.

Referencias puntuales de Alpha 5 aportadas por el usuario: 602 cercana, 889 intermedia, 1009 lejana (00:00, sin presentación GPU). El objetivo es elevar y estabilizar la cercana y reducir tirones durante juego real, no garantizar un número de FPS. El FPS del cliente mide dibujos y no imágenes físicas del monitor de 144 Hz.

## Validación
18 pruebas JavaScript portables pasaron al superponer el parche en una copia de 0.2.5. Se verificaron recorte de huellas, coordenadas y escala, descarte fuera de cámara, caducidad, reutilización de 100 relieves espejados, pausas y recuperación del planificador, ventana de medición, además de las regresiones anteriores. Las cifras de la escena simulada (740×420 a 22×22) son dimensiones del recorte y no un benchmark de GPU. No se ha compilado ni ejecutado Windows aquí; rendimiento, equivalencia visual y sensación en salas oficiales deben validarse en el equipo.
