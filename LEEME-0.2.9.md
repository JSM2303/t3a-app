# T3A 0.2.9 — candidata de estabilidad (compilar sin publicar)
Parche acumulativo sobre la 0.2.8 conservada. No es un instalador. No aplicar cambios a los archivos o commits de 0.2.8: conservarlos aparte para comparar y volver a ellos si es necesario.

## Compilar
1. Guardar el commit de 0.2.8. Crear una rama de prueba 0.2.9 desde ese commit.
2. Extraer el ZIP en la raíz de t3a-app, reemplazando los archivos incluidos y conservando los demás recursos (incluida la carpeta oculta .github). Commit y Push origin.
3. Actions → workflow native-preview.yml (Compilar T3A 0.2.9 sin publicar) → Run workflow → seleccionar la rama de prueba 0.2.9. Si aparece el nombre anterior del workflow, usar el mismo archivo y elegir la rama correcta.
4. Cuando termine en verde, descargar el artefacto T3A-0.2.9-Instalador y extraer el ejecutable T3A-app-Setup-0.2.9.exe. No lanzar Armar T3A app ni crear tag v0.2.9 hasta aprobar esta candidata.

## Validación en Windows
- Usar idénticos ajustes en 0.2.8 y 0.2.9. Probar al menos 60 segundos por cámara cercana, intermedia y panorámica, con movimiento, goles y varios jugadores. Medir mínimo, promedio y máximo, reiniciando la ventana de medición entre casos; no incluir el menú en la muestra.
- Entrar y salir de Ajustes varias veces, cambiar sonido/chat, volver al partido, alternar ventanas y pantalla completa. Verificar que no haya pausas anómalas y que las texturas sigan visibles.
- Cambiar de mapa/estadio, de cámara y de resolución; alternar estilos de estadio rápidamente. Verificar que la configuración final prevalezca, incluyendo bengalas y redes.
- Confirmar controles, Raw Input por defecto, suelo rasgado tenue cada 8 s como máximo por jugador, /colors, clips, replay y modo competitivo.
- No cambiar extrapolación durante las comparaciones. La latencia de teclado a pantalla y los FPS reales necesitan medición en el equipo de juego. El contador de dibujos no representa necesariamente imágenes distintas mostradas por el monitor.

## Pruebas realizadas
42 scripts JavaScript completos y dos pruebas C++ portables (frame y gpu) pasan. Incluyen invalidación selectiva, 20 cambios de ajustes no gráficos sin reconstrucción de cancha/laterales, cancelación de arena obsoleta y recuperación del planificador sin anular nuevas protecciones de entrada. No se ha compilado el instalador de Windows ni medido el rendimiento real en GPU en este entorno.
