# T3A 0.2.6 · Alpha 12 — cámara cercana

Parche acumulativo para T3A 0.2.5. Conserva versión interna, perfiles, recursos y física; no contiene un EXE precompilado.

## Instalación
1. Guarda un commit de respaldo. Extrae este ZIP en la raíz del proyecto t3a-app, reemplazando los archivos incluidos (también .github); conserva los demás.
2. GitHub Actions → **T3A 0.2.6 - GPU D3D11 Alpha 12** → Run workflow → main. Descarga el artefacto **T3A-0.2.6-Native-Alpha12** al finalizar.
3. Alternativa: COMPILAR-NATIVO.bat en Windows con Visual Studio C++ y SDK.

## Cambios
- La captura de Alpha 11 mostró 501, 1003 y 1037 dibujos/s en cercana, intermedia y lejana. El usuario confirmó estabilidad a 500 FPS cercana. No son medias de una prueba controlada.
- Sólo cuando las franjas permiten omitir al menos aproximadamente 35% del área central, la caché de estadio reserva superficies ajustadas a franjas visibles, con margen de dos píxeles y traslado entero; conserva resolución, animación, orden y sprites. La ruta de textura panorámica completa se conserva para las demás cámaras y como alternativa. Una falla cierra los bitmaps parciales y vuelve a la textura completa; no elimina efectos. En la prueba geométrica simulada, se omitió 45% del área transparente, reservando menos del 72% de píxeles de la superficie original. No es una medición de VRAM ni de FPS.
- Nuevo interruptor **Ajustes → Video → Franjas compactas (cámara cercana)**, activado por defecto. Desactivarlo recupera la ruta de caché panorámica completa, manteniendo las mejoras de diagnóstico Alpha 11; no equivale a revertir toda la versión a Alpha 10.
- Nuevo interruptor **Césped cercano: patrón original (prueba)**, desactivado por defecto. Sólo cuando la superficie proyectada del césped cubre al menos 60% del lienzo, utiliza el patrón original periódico en el path nativo sin generar la textura de pantalla intermedia. Mantiene la caché lateral, textura de origen y líneas; no altera la física ni reintroduce la copia directa de materiales. El muestreo GPU puede producir pequeñas diferencias visuales respecto del patrón precalculado. No afecta cemento/parquet.
- Rendimiento incluye superficie cacheada relativa a la pantalla, fallos de franjas y usos del patrón original cercano. Se conserva el historial de partida de Alpha 11 y las protecciones de entrada.

## Prueba A/B (cámara cercana)
Mantén objetivo 1100, resolución 100%, GPU dedicada, cachés de cancha y estadio activadas, modo competitivo OFF, Raw Input OFF, presentación GPU OFF, tiempos de dibujo OFF, calidad alta y efectos habituales. No cambies ventana/pantalla completa, mapa o cámara durante la prueba. Haz una nueva partida de 60 s con movimiento por cada configuración. Al terminar, entra en Rendimiento y fotografía FPS mínimo/promedio/máximo, superficie de caché y fallos.

| Prueba | Franjas compactas | Césped patrón original |
| --- | --- | --- |
| A: referencia de Alpha 11 | OFF | OFF |
| B: Alpha 12 por defecto | ON | OFF |
| C: aislamos material | OFF | ON |
| D: combinación (si B y C mejoran) | ON | ON |

Si las franjas no se aplican, Rendimiento dirá textura completa; si no se usa el patrón de origen, su contador no aumentará. Estos indicadores ayudan a interpretar la prueba. Comprueba que intermedia y lejana no empeoran. Si algún ajuste provoca bajones, desactívalo. El objetivo es mejorar los 501 dibujos/s cercanos, recuperar el orden de 600 y buscar 800–900 sin cambiar calidad, no una promesa.

## Validación
20 pruebas JavaScript portables en la base 0.2.5 con parche; se amplían caché de estadio y cancha con comparación de regiones destino, márgenes, áreas, espejo, liberación de bitmaps, fallo parcial, vuelta a caché completa, patrón cercano y mantenimiento de cachés laterales. No se ha compilado/ejecutado en Windows, ni medido FPS, tiempo GPU, imagen píxel a píxel o latencia física en el Lenovo. No hay garantía de aumento de FPS: más superficies pequeñas pueden tener sobrecoste de composición según el controlador, por eso los cambios pueden desactivarse por separado.
