# T3A 0.2.6 · Alpha 4 — caché panorámica

Parche acumulativo para T3A 0.2.5 / Alpha 3. **No es un EXE compilado ni un cliente nuevo.** Conserva el aspecto T3A y la conexión a las salas oficiales existentes. La versión interna permanece en 0.2.5 para mantener package-lock y el comportamiento del actualizador. El portable y el workflow se identifican como 0.2.6 Alpha 4.

## Instalar y compilar
1. Guarda un commit de respaldo. Descomprime el ZIP en la raíz de tu repositorio JSM2303/t3a-app, incluyendo .github, y sobrescribe los archivos correspondientes. No borres ningún archivo original no incluido.
2. GitHub → Actions → **T3A 0.2.6 - GPU D3D11 Alpha 4** → Run workflow, rama main. Descarga el artefacto **T3A-0.2.6-Native-Alpha4**. Alternativamente, ejecuta COMPILAR-NATIVO.bat en Windows x64 con el SDK moderno y Visual Studio C++.
3. Abre el portable e ingresa a una sala como antes.

## Qué cambia
- Caché panorámica activada de fábrica, reversible en Ajustes → Video → Calidad en partido. Reutiliza únicamente una composición transparente de ciudad, estadio, hinchada, vallas y efectos de T3A a la resolución actual. No reduce texturas ni cantidad de hinchas.
- Actualiza la composición cuando cambia la fase de la hinchada, los efectos (cadencia original de aproximadamente 30 Hz), el festejo o los ajustes. No se cambia la frecuencia de los jugadores, balón, física, red ni marcador.
- Una cámara que se mueve, un zoom, cambio de escala, ajuste o cambio de mapa usa el dibujo directo. Tras 24 ms de transformación idéntica puede volver a la caché. También usa dibujo directo con estados de composición especiales, vistas cercanas o superficies superiores a 8,294,400 píxeles.
- Usa OffscreenCanvas e ImageBitmap sin leer píxeles; libera la textura anterior y vuelve a la ruta directa si falla. La aceleración efectiva depende de Chromium y la GPU.
- En Ajustes → Rendimiento, el monitor muestra «Caché panorámica»: estado y contadores acumulados reutilizados, composiciones, directos y fallos.
- Conserva el objetivo anterior de 1100 dibujos/s, la presentación GPU→GPU experimental Alpha 3 y Raw Input diagnóstico, no controlador de juego. No se cambia la conexión oficial ni se elimina Chromium.

## Comparación recomendada
En una misma sala, resolución 100%, calidad alta, modo competitivo desactivado, misma cámara panorámica, GPU dedicada y 1100 (objetivo):
1. Desactiva el presentador GPU→GPU para medir sólo el productor. Deja la caché panorámica desactivada y juega 30 s. Anota FPS y tiempos CPU del monitor.
2. Activa la caché, vuelve al partido, deja 30 s y compara. Prueba también con cámara cercana y durante zoom.
3. Si hay artefactos o baja el rendimiento, desactiva la caché. No cambies varias opciones a la vez.
4. Opcional: prueba el presentador GPU→GPU por separado. Sus Present/s y cuadros nuevos no son equivalentes a dibujos por segundo ni a Hz del monitor.

## Verificación
Pruebas de lógica con canvas simulado: en 100 dibujos consecutivos de una cámara estática, se reutilizó la textura 95 veces (5 recomposiciones en el intervalo, incluyendo la transición de fase); se comprueba invalidación, resize, zoom, desactivación, festejo y fallback. El conteo no mide FPS físicos ni rendimiento de GPU. También se comprueban las funciones originales de ambiente y los tests de configuración, scheduler, puente y presentación. La compilación nativa, equivalencia visual en vivo y beneficio real deben verificarse en Windows. No hay una garantía de 1100 FPS.
