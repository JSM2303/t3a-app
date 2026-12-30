# T3A 0.2.6 · Alpha 13 — arcos cercanos

Parche acumulativo para T3A 0.2.5; no es instalador ni EXE precompilado. Conserva los recursos existentes y la versión interna.

## Instalación
1. Guarda un commit de respaldo. Extrae este ZIP en la raíz del proyecto t3a-app, reemplazando los archivos incluidos (también .github); conserva los demás.
2. GitHub Actions → **T3A 0.2.6 - GPU D3D11 Alpha 13** → Run workflow → main. Descarga el artefacto **T3A-0.2.6-Native-Alpha13**.
3. Alternativa: COMPILAR-NATIVO.bat en Windows con Visual Studio C++ y SDK.

## Cambios
- Nuevos valores iniciales: franjas compactas OFF, patrón original cercano ON. En Alpha 12 se observó 595 dibujos/s en una captura de esa combinación, frente a 587 con ambos ON y 524 con sólo franjas ON; no todas las capturas se tomaron en las mismas condiciones de ventana y no son promedios. Se mantienen los valores explícitos guardados previamente; comprueba los interruptores.
- Reutiliza la decisión de ruta del césped por vista exacta, mapa y revisión de ajustes, sin eliminar el path real ni cambiar el patrón.
- Nuevo interruptor **Arcos y laterales unidos (cámara cercana)**, activado inicialmente. En cámara cercana (área proyectada de cancha de al menos 60%), con caché de cancha activa y estado de mezcla normal, cada arco quieto visible y sus fotógrafos se componen una vez a resolución de salida en una superficie local; luego se reutiliza. El área se recorta al lienzo, con márgenes y coordenadas enteras. No incluye fichas, balón, huellas o estadio. En caso de impacto, presión del balón, festejo, cámara no apta o fallo se conserva el dibujo anterior. Se invalida con cambios de vista y ajustes; límites de memoria y calentamiento de 40 ms.
- No se altera la física, red, extrapolación, sistema de entrada, cadencia, resolución ni ajustes de efectos. La composición extra puede producir pequeñas diferencias de mezcla o muestreo; se puede desactivar por separado. El diagnóstico agrupa el coste de la red quieta unida bajo Laterales.
- Rendimiento muestra **Arcos cercanos unidos**: grupos activos / reutilizaciones / construcciones. Son contadores, no mediciones GPU.

## Prueba A/B (cámara cercana)
Ajustes → Video: franjas compactas OFF, patrón original ON, caché de cancha/estadio ON, caché visual compacta OFF, calidad alta. Dejar copia directa y presentación GPU desactivadas, tiempos de dibujo OFF, mismo estado de Raw Input durante ambas pruebas. Mantener mismo mapa, tamaño de ventana (preferiblemente pantalla completa en ambas), zoom, escala y objetivo FPS 1100.
1. Arcos y laterales unidos OFF: nueva partida de 60 s, con movimiento y tiros.
2. Arcos y laterales unidos ON: repetir. Comparar FPS mínimo/promedio/máximo al terminar, confirmar que el contador de reutilizaciones aumenta y comprobar mallas, fotógrafos, goles y presión del balón. Después verificar cámaras intermedia y lejana.
Si hay menos FPS, artefactos o inestabilidad, desactivar sólo Arcos y laterales unidos. No se modifican configuraciones de Raw Input guardadas.

## Validación
20 pruebas JavaScript portables superadas sobre la base 0.2.5 + parche. En prueba simulada de cámara cercana, 5 a 3 llamadas drawImage (incluida la sombra del balón), 200 reutilizaciones en 100 dibujos, preservación de animación ante presión/impacto, espejo, cámara media, liberación y fallback. Las llamadas simuladas no representan FPS ni GPU real. No se compiló/ejecutó en Windows ni verificó equivalencia de imagen píxel a píxel; queda pendiente la comparación en el Lenovo RTX 3050.
