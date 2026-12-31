# T3A App 0.3.2 — Publicación
Parche incremental sobre 0.3.2 Respuesta Directa. Incluye sólo archivos de código,
pruebas de regresión y documentación. No contiene instalador ni credenciales.

1. Cierra T3A. En GitHub Desktop, pulsa Fetch origin y Pull origin si aparece.
2. Extrae el ZIP en la raíz de t3a-app, reemplazando archivos homónimos.
   No borres .git ni datos/cronograma.json. Conserva la carpeta pruebas.
3. Commit (T3A 0.3.2 - versión de publicación) y Push origin.
4. Ejecuta Actions > Compilar T3A 0.3.2 (sin publicar). Comprueba el instalador:
   menú Video, respuesta de teclas, entrada a salas, replays, clips, cronograma
   y Discord. Si todo funciona, ejecuta Armar T3A app en main para publicar.
5. Comprueba Releases: versión v0.3.2, instalador, blockmap y latest.yml.
   Las instalaciones anteriores podrán detectar la actualización si su
   configuración y versión publicada lo permiten.

Se conserva exactamente el motor del juego de Respuesta Directa, FPS y
opciones de cámara. Si estaba seleccionado Graphite D3D12 o Vulkan, la app
vuelve a Automática al iniciar; los modos Auto, DX11, D3D11 sobre D3D12 y
OpenGL se conservan. No se reinician los perfiles ni las grabaciones.
Las pruebas internas de Canvas, herramientas A/B, WGC, Raw y visor nativo
no aparecen en Ajustes ni se habilitan en la app empaquetada.
