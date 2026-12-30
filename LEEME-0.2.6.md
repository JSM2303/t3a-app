# T3A app 0.2.6 — publicación

Parche acumulativo de Alpha 13 para la raíz del repositorio t3a-app 0.2.5 o su última Alpha. No contiene EXE precompilado. Conserva los archivos y recursos base; no borrar la carpeta del proyecto.

## Perfil de la versión
- La última comparación del usuario mostró 548 FPS dibujados con arcos unidos y 588 sin ellos en cámara cercana, en capturas puntuales; se elige la ruta sin unión. No demuestra promedios ni garantiza FPS.
- Caché de cancha y estadio ON; patrón original cercano ON; franjas compactas OFF; arcos unidos OFF; medición de dibujo por capas OFF. Se aplican incluso al cargar preferencias antiguas/importar ajustes. Se conservan preferencias normales de calidad, FPS, escala, entrada oficial y apariencia.
- Raw Input prioridad ON al abrir la app; sólo funciona cuando el helper Windows x64 puede ejecutarse y la sala está visible/enfocada. Si falta o falla, quedan los controles oficiales. La medición previa se conserva al ir a Ajustes.
- Los visores nativos, la presentación GPU→GPU y el diagnóstico completo permanecen en el código y el instalador, sin activarse los visores/presentación por defecto. Sus controles y los interruptores de pruebas están ocultos fuera del menú y de su buscador; se detiene el sondeo de los controles ocultos. El monitor público conserva FPS, ping, CPU, RAM, GPU y estado de Raw Input.
- Motor gráfico de Alpha 13, planificador, física y renderizador nativo sin cambios. No se ha modificado el proveedor de actualizaciones o identidad de instalación.

## Compilar y comprobar antes de publicar
1. Respaldar / guardar commit del estado anterior. Extraer el ZIP en la raíz del repo, reemplazando los archivos incluidos, también .github y package-lock.json. Mantener los demás recursos.
2. Actions → **Compilar T3A 0.2.6 (sin publicar)** → Run workflow, rama main. Compila ambos helpers nativos y ejecuta las pruebas de JS y C++.
3. Descargar el artefacto **T3A-0.2.6-Instalador**. Ejecutar T3A-app-Setup-0.2.6.exe. Confirmar versión 0.2.6, menú limpio, FPS y ping normales y Raw Input en Rendimiento después de mover el jugador en una sala.
4. Confirmar funcionamiento a 1100 de objetivo con los mismos ajustes de calidad, resolución y cámara que la prueba anterior. Probar disparos, tres cámaras, salir/entrar en sala, chat y cambio de foco.
5. Sólo después, ejecutar **Armar T3A app** (workflow publicado del repo) en la rama main, o crear el tag v0.2.6 con el commit correcto. El workflow compila e incluye los helpers nativos en el NSIS, y carga instalador, blockmap y latest.yml en Releases para las actualizaciones oficiales.
6. Alternativa local: armar_app.bat, con Node.js, CMake y herramientas C++ de Visual Studio + Windows SDK. COMPILAR-NATIVO.bat conserva la compilación portable de desarrollo.

## Validación en esta entrega
40 pruebas JS superadas localmente, incluidos los tests de versión/ocultación/Raw Input y regresión de Alpha 13. El código del motor, el compositor de cancha/estadio, el planificador y el helper nativo no se han modificado. No se ejecutó el workflow ni se compiló Windows desde este entorno, ni se publicó una release. La prueba real del instalador y FPS en Windows queda pendiente.
