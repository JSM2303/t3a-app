# T3A 0.2.6 · Alpha 9 — material de cancha eficiente

Parche acumulativo sobre T3A 0.2.5 / Alpha 8. La versión interna continúa en 0.2.5 para conservar package-lock y actualización. No es un ejecutable compilado ni un juego nuevo.

## Instalación
1. Guarda un commit de respaldo. Extrae el ZIP en la raíz del repositorio t3a-app, sobrescribiendo los archivos incluidos (también .github). Conserva todos los demás.
2. En GitHub Actions abre **T3A 0.2.6 - GPU D3D11 Alpha 9**, Run workflow, rama main. Descarga el artefacto **T3A-0.2.6-Native-Alpha9** cuando finalice correctamente.
3. Alternativa: COMPILAR-NATIVO.bat, con Visual Studio C++ y SDK de Windows.

## Cambios
- Copia directa 1:1 de la textura ya almacenada de césped, cemento o parquet cuando el material cubre gran parte de la cámara. Respeta el trazado y recorte de la cancha; no reduce resolución ni modifica mapas, física o controles oficiales.
- Se conserva la ruta de patrones anterior para cámaras donde no conviene la copia o cuando hay un contexto incompatible. Si falla una copia, se deshabilita la ruta rápida hasta ajustar la configuración.
- Menos comprobaciones de transformación y creación de objetos durante la reutilización del material.
- Ajustes → Video: **Copia directa de material (Alpha 9)**, activada inicialmente. Se puede apagar por separado para hacer una comparación con la ruta anterior. La caché de cancha debe permanecer encendida.
- Ajustes → Rendimiento: **Material · copia directa** informa copias, ruta anterior y fallos.
- Se conserva el planificador de Alpha 8 y sus protecciones; Raw Input sigue siendo experimental y no sustituye los controles oficiales. No se cambió la decoración ni se desactivaron efectos. Puede haber pequeñas diferencias de rasterización en bordes.

## Prueba
En la misma sala de prueba y mapa, pantalla completa, objetivo 1100, escala 100%, GPU dedicada, cachés y efectos activados, modo competitivo desactivado. Mantén GPU→GPU y Raw Input desactivados. 
1. Juega durante 60 segundos en cámara cercana con copia directa activada. Anota FPS mínimo, promedio y máximo, tirones y capturas de Rendimiento.
2. Repite exactamente con copia directa desactivada. No cambies otros ajustes.
3. Actívala de nuevo y prueba cámara intermedia y panorámica durante 60 segundos cada una. En las vistas lejanas es normal que se use la ruta anterior.
4. Si notas pérdida de calidad, artefactos o empeoramiento, desactiva sólo copia directa. En la cámara cercana verifica que el contador de copias aumente.

Objetivo: acercar la cámara cercana (589–591 FPS observados en Alpha 8) al rango de 700–900 dibujos/s sin volver a los bajones a 60. No se garantiza ese resultado. Los dibujos del cliente no equivalen a imágenes físicas presentadas por el monitor.

## Validación
19 pruebas JavaScript portables pasaron sobre la base 0.2.5 con el parche. Pruebas de píxeles adicionales en Canvas/Skia por CPU con materiales sintéticos, recortes y cámara espejada: error promedio máximo de canal de hasta 0.407/255; error máximo absoluto hasta 6/255. En una prueba sintética local de 120 dibujos a 1280x720, la ruta de patrón de césped tardó 2.7–3.4 s y la directa 0.57–0.60 s. Esta prueba no corresponde al renderer GPU de Electron ni a FPS reales de Windows. El ejecutable nativo no se ha compilado aquí; falta confirmar rendimiento y apariencia en tu equipo.
