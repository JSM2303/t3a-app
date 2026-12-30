# T3A 0.2.6 · Alpha 2 (presentación nativa integrada)

Parche acumulativo para el repositorio de T3A 0.2.5: incluye el visor anterior y un presentador nuevo. No es un instalador ya compilado. Conserva la versión interna 0.2.5 para no intervenir en el actualizador oficial ni alterar el lockfile. El artefacto de prueba se identifica como 0.2.6 Native Alpha 2.

## Compilar y probar
1. Guarda una copia/commit del repositorio. Descomprime este ZIP en la raíz de JSM2303/t3a-app, incluyendo .github, y sustituye los archivos coincidentes.
2. No borres archivos originales que no estén en este ZIP. Se necesitan las dependencias, recursos, fuentes y package-lock.json de la 0.2.5.
3. GitHub Actions → T3A 0.2.6 - Presentador D3D11 Alpha 2 → Run workflow → main.
4. Descarga el artifact T3A-0.2.6-Native-Alpha2 y ejecuta el portable. Alternativamente usa COMPILAR-NATIVO.bat en un Windows x64 con Node y herramientas de C++/CMake de Visual Studio.
5. Entra a una sala oficial, abre Ajustes → Rendimiento → Video → Presentación nativa D3D11 (Alpha 2) → Activar. Cierra el panel y vuelve a la cancha. La presentación se inicia con el foco en el juego y el ratón inactivo durante ~0,9 s. Al mover el ratón o abrir paneles se usa temporalmente la vista original.
6. F10 detiene la presentación cuando el complemento recibe Raw Input; también puedes desactivar desde Ajustes. Si se cierra, falla o deja de recibir cuadros, se restaura la vista original.
7. Prueba F11, cambios de cámara, chat, disparo, clics, salida de la sala, resoluciones y regreso al menú. Comprueba la última lectura de cuadros/s nativos y Raw Input en Ajustes. Si el presentador no se muestra, no es evidencia de que esté activo: usa la lectura de estado y prueba en 1920x1080.

## Qué cambia
- Nueva superficie hija Win32 D3D11 dentro de la ventana existente, sin otra ventana de partido.
- Presentación de los píxeles reales del WebContents (mapa, nombres, camisetas, HUD, chat, efectos y configuración vigente). No se sustituye la geometría con un estadio genérico.
- Transporte local vía tubería privada, sólo cuando se ha optado por la prueba y hay partida en primer plano. No guarda imágenes ni envía datos de partida a servicios externos. Hasta 2560x1440; sólo se muestra si el cuadro y el área física coinciden.
- Raw Input de Windows para diagnóstico agregado de teclado y F10. No reemplaza las pulsaciones del cliente, no almacena teclas, no las duplica y no modifica la conexión, física, predicción ni los paquetes oficiales.
- El visor táctico anterior permanece disponible como prueba independiente.

## Límites importantes
Esta es una prueba de **presentación**, no la sustitución completa del motor Canvas/Chromium por el motor nativo de geometría. Electron continúa dibujando la partida y enviando sus cuadros al presentador. El puente de CPU y la captura asíncrona pueden añadir latencia y carga. Se limita voluntariamente a ~30 capturas/s; no es recomendable para un partido competitivo y NO garantiza más FPS o menos input lag. El objetivo es verificar integración visual y retorno seguro antes de optimizar. La siguiente fase requiere una ruta GPU compartida o un renderizador autorizado de estado y mapa, y un puente de entrada nativa que preserve chat, atajos, foco y liberación de teclas.

## Validación
Se ejecutaron pruebas Node del protocolo y ciclo de vida, comprobación de sintaxis de JavaScript/HTML y tests C++ portables de encabezados y snapshots en Linux. La compilación Win32/D3D11 y la prueba real con la GPU y sala oficial quedan pendientes de GitHub Actions y Windows. No se ha probado el comportamiento de superposición, captura en DPI mixto ni Raw Input en hardware real.
