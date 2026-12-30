# T3A 0.2.6 · Alpha 11 — cámara y diagnóstico de partida

Parche acumulativo sobre la base 0.2.5. Conserva la versión interna 0.2.5, perfiles, física y recursos existentes. No es un EXE precompilado.

## Instalación
1. Haz un commit de respaldo. Extrae el ZIP sobre la raíz de t3a-app, reemplazando los archivos incluidos, incluida la carpeta oculta .github; conserva todos los demás.
2. GitHub Actions → **T3A 0.2.6 - GPU D3D11 Alpha 11** → Run workflow → main. Descarga el artefacto **T3A-0.2.6-Native-Alpha11** al finalizar.
3. Alternativa: COMPILAR-NATIVO.bat en Windows con Visual Studio C++ y SDK.

## Cambios
- Reutiliza los límites inversos de cámara y las franjas exactas de la textura panorámica cuando coinciden las transformaciones, dimensiones y configuración. Conserva la resolución, recorte, efectos, luces y ruta directa ante cambios o fallos.
- Pausa cuadros extra y medición al cubrir la sala con paneles, minimizar o perder foco; siguen las llamadas nativas del cliente. Al volver a la partida se recalibra la cadencia rAF; no se presupone que sea 60 ni se fuerza a 144 Hz.
- FPS y ping: historial de hasta 60 segundos completos de partida visible/enfocada. Descarta el intervalo parcial al cambiar de vista y conserva la última muestra para Rendimiento. Se indica su antigüedad. La cadencia rAF observada no equivale a los Hz físicos de la pantalla.
- Mantiene las protecciones de entrada, Raw Input opcional y presentación GPU opcional. No reactiva la copia directa de materiales retirada en Alpha 10.

## Prueba recomendada
Mismo mapa, tamaño de ventana y configuración que Alpha 10; objetivo 1100, resolución 100%, GPU dedicada, Raw Input OFF, presentación GPU OFF, modo competitivo OFF, cachés y efectos normales ON, tiempos de dibujo OFF. Juega 60 segundos por cámara (cercana, intermedia, lejana) por separado y consulta Rendimiento al terminar cada una. Para comparar estadísticas sin mezclar cámaras, inicia una partida nueva para cada cámara. No cambies de cámara durante la muestra. Anota mínimos, promedio, máximo y si hay tirones. Referencias puntuales Alpha 10: 617, 960 y 1061 dibujos/s. El objetivo es mejorar cercana sin perjudicar las otras.
Para diagnosticar, activa aparte Tiempos de dibujo y juega 30 s en cercana. En Rendimiento captura la cadencia rAF, estado/edad de muestra, perfil CPU y geometría/franjas de estadio. CPU de dibujo no mide duración GPU; para contrastar, conviene medir uso GPU durante partida con una herramienta externa.

## Validación
20 pruebas JavaScript portables en la base 0.2.5 con parche (incluye simulación de menú y reanudación, historial congelado y reutilización de geometría). No se ha compilado ni probado el ejecutable Windows ni medido FPS o latencia física en el equipo del usuario. No se garantiza una subida a 800–900 FPS.
