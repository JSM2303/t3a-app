# T3A 0.2.6 · Alpha 10 — estabilidad y diagnóstico de cámara

Parche acumulativo sobre T3A 0.2.5 / Alpha 9. La versión interna sigue siendo 0.2.5 para mantener package-lock y actualización. Es código para compilar, no un ejecutable ya construido.

## Instalación
1. Guarda un commit de respaldo. Extrae el ZIP en la raíz de t3a-app, sobrescribe los archivos incluidos (también .github) y conserva los demás.
2. GitHub Actions → **T3A 0.2.6 - GPU D3D11 Alpha 10** → Run workflow → main. Si termina correctamente, descarga el artefacto **T3A-0.2.6-Native-Alpha10**.
3. Alternativa: COMPILAR-NATIVO.bat con Visual Studio C++ y SDK de Windows.

## Cambios
- Retirada completa de la ruta experimental de copia directa 1:1 de Alpha 9 y de su interruptor. Aunque un perfil antiguo contenga blitCancha=true, ya no se utiliza.
- Las pruebas del usuario con la copia desactivada mostraron 610, 1004 y 1038 FPS (cerca, intermedia y lejos), sin los bajones a 200 de la prueba anterior. Son lecturas puntuales, no un benchmark controlado.
- Se conserva el patrón de material y el tamaño de textura originales. Reutiliza el objeto de patrón de origen cuando el material, mapa y transformaciones lineales coinciden exactamente. Se invalida al cambiar ajustes, mapa o escala. Evita recomponer la clave y consultar el patrón en cada dibujo estable.
- En los decorados laterales, compara las propiedades de cámara directamente: evita crear claves de texto y consultar el reloj en cada acierto. Se conserva el tiempo de espera antes de construir la caché, el recorte anterior y el fallback.
- Se mantienen las protecciones de Alpha 8 y Raw Input experimental independiente, la conectividad, los recursos y efectos existentes.
- Perfil CPU opcional: **Ajustes → Video → Tiempos de dibujo**. Mide una de cada 32 llamadas de dibujo durante una partida (últimas 120 por grupo de cámara). Los grupos se estiman según el área proyectada de la cancha, no el nombre del zoom. Distingue fondo/material, estadio y efectos, huellas, redes, laterales, sombras, balón, relieve y otros (incluye dibujo del cliente, lógica y sobrecoste de medición). Promedio, máximo y P95 total en ms. No sincroniza GPU ni lee píxeles. Al deshabilitar se conservan las últimas muestras hasta reactivar o cambiar de sesión. No mide tiempo GPU, latencia real ni cuadros físicamente mostrados.

## Cómo probar
A) Prueba de estabilidad: objetivo 1100, resolución 100%, GPU dedicada, presentación GPU→GPU y Raw Input desactivados, modo competitivo desactivado, todas las cachés y efectos habituales activados; Tiempos de dibujo DESACTIVADO. Juega 60 s por cámara, con movimiento, y compara con 610 / 1004 / 1038. Mantén el mismo mapa, resolución, ventana/pantalla completa y ajustes para comparar. Anota si aparecen bajones y su duración.
B) Diagnóstico separado: activa Tiempos de dibujo en Video; vuelve al partido y juega 20–30 s por cámara, sin cambiar otros ajustes. Desactívalo para conservar las muestras y entra en Ajustes → Rendimiento → Iniciar monitor. Captura los datos de Perfil CPU y sus capas, especialmente cercana, además de CPU, planificador y P95. El perfil mide coste de CPU/envío de comandos, no identifica por sí solo un cuello de GPU. La medición GPU manual puede ser útil por separado.
C) Vuelve a jugar con Tiempos de dibujo desactivado. No es necesario activar Raw Input ni presentación GPU para estas pruebas.

## Validación
19 pruebas JavaScript portables pasaron en una copia de 0.2.5 con el parche, incluidas comprobaciones de la antigua opción ignorada, 100 reutilizaciones exactas del patrón sin consultas adicionales, métricas por tres cámaras, suspensión, reinicio y visualización en monitor. Se verificó la sintaxis JS. No se ha compilado el ejecutable Windows ni se han medido FPS en una RTX 3050. Los cambios buscan reducir trabajo repetitivo; no garantizan aumentar los FPS a 800–900 ni eliminar todos los bajones.
