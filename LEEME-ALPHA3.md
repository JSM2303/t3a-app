# T3A 0.2.6 · Alpha 3 — GPU→GPU + objetivo 1100

Parche acumulativo para el repositorio T3A 0.2.5 (también puede aplicarse sobre Alpha 2). Conserva originales no incluidos; no es un EXE ya compilado. El nombre del artefacto es 0.2.6 Alpha 3; la versión interna de la app sigue 0.2.5 para conservar el actualizador y package-lock.

## Compilar
1. Guarda un commit/copia de tu repositorio. Descomprime en la raíz de JSM2303/t3a-app, incluyendo .github. Sobrescribe archivos coincidentes; no borres originales ni package-lock.json.
2. Actions → T3A 0.2.6 - GPU D3D11 Alpha 3 → Run workflow → main. Descarga el artefacto T3A-0.2.6-Native-Alpha3. También puedes usar COMPILAR-NATIVO.bat en Windows x64 con Visual Studio C++ y SDK moderno (Windows 10/11 con Windows Graphics Capture).
3. Ejecuta el portable. Accede a una sala como antes.

## Prueba A — rendimiento del cliente
- Deja el presentador GPU desactivado. Ve a Ajustes → Video → FPS y sincronización → 1100 (objetivo).
- Conserva DirectX 11 y GPU dedicada; no cambies otros ajustes inicialmente. El modo de 1100 intenta realizar dibujos adicionales cooperativos, con margen estimado y prioridad a entradas, y reduce trabajo bajo carga. Es un objetivo aproximado, NO un límite exacto ni una garantía de 1100 FPS.
- Juega 30–60 segundos con tus gráficos habituales y observa el contador y la respuesta. Compara con 144 y con Sin límite adaptativo. Si se siente peor, vuelve a 144. El planificador de 1100 no fuerza cambios de física, juego, extrapolación, red o entrada. El modo competitivo conserva sus propias simplificaciones visuales.
- La cifra FPS en esa configuración proviene del contador de dibujos que ya existe en T3A, no de la cantidad de imágenes que físicamente muestra el panel. La prueba de reloj simulado a 144 Hz con coste artificial de 0,25 ms obtuvo 1089 dibujos en el primer segundo. No es un benchmark de GPU real.

## Prueba B — GPU→GPU
- Activa Presentación GPU→GPU D3D11 (Alpha 3) desde Ajustes → Video y cierra el panel. La vista se presenta sobre la misma ventana, con una superficie auxiliar sin barra de título, sin foco ni entrada en la barra de tareas.
- Windows Graphics Capture provee la textura D3D11 de la ventana del cliente original. CopySubresourceRegion copia el área correspondiente al buffer de presentación en la GPU; se usan flip discard, cola máxima de un cuadro y Present no bloqueante. Nunca se usan capturePage, toBitmap, Map ni lectura de píxeles en CPU en esta ruta. La sesión de captura es sólo local y no escribe ni transmite frames. El indicador de captura de Windows puede aparecer.
- Al mover el ratón sobre la ventana, abrir paneles, cambiar de foco o salir, se oculta o detiene. F10 solicita apagado mediante Raw Input, si está disponible; también se puede apagar en Ajustes. Si se produce error, incompatibilidad de DPI/recorte, falta de frames o falta de respuesta, aparece la vista original.
- Para evitar recursión, se excluye la superficie auxiliar de la captura del sistema; por ello OBS/capturas del sistema pueden registrar la ventana original durante la prueba, en vez de la superficie auxiliar. Los clips propios se mantienen en su camino original.
- En Ajustes se muestran cuadros del productor por segundo, Present exitosos de cuadros nuevos, descartes, GPU y eventos agregados Raw Input. La última lectura se conserva al abrir el panel. Un Present exitoso no prueba que un cuadro se haya mostrado físicamente.
- Compara con prueba A. Si GPU→GPU resulta más lento, no lo uses en partidos. Esta ruta NO puede crear 1100 imágenes nuevas si el productor/compositor no las genera; sigue siendo una capa de presentación, no el reemplazo del motor de geometría Chromium.

## Qué queda pendiente
Raw Input sólo mide eventos agregados y permite F10; no controla todavía al jugador. La entrada oficial se conserva para evitar teclas duplicadas, pérdidas de foco o chat roto. No cambia predicción, física ni conexión oficial. Un reemplazo completo del renderizador necesita una fuente autorizada de estado/escena y un puente de entrada que pueda validarse en el cliente; no se ha hecho aquí.

## Validación
Pruebas portables de geometría y contadores, snapshots y transporte/lifecycle, planificador adaptativo (incluida sobrecarga y prioridad de entrada), configuración y latencia local pasaron en Linux. La compilación C++ Win32, captura GPU, DPI, overlay, compatibilidad de la sesión real y medidas en la RTX 3050 requieren GitHub Actions y prueba en Windows. No afirmar 1100 FPS reales antes de ello.
