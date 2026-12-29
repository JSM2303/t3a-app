# T3A app 0.2.1 — GPU, actualizaciones y diagnóstico

## GPU dedicada
- Se solicita el adaptador de alto rendimiento antes de iniciar Chromium, tanto en instalaciones nuevas como en la primera apertura tras actualizar desde 0.2.0.
- Ajustes → Video muestra el adaptador detectado por Chromium y su motor de renderizado; permite verificar y abrir las preferencias gráficas de Windows.
- Se conserva la opción de apagar la preferencia y el arranque seguro si falla el motor. No se cambia el registro de Windows, no se desactiva la GPU integrada y no se fuerza el controlador si Windows lo impide.

## Actualizaciones automáticas
- Se comprueban las versiones estables de GitHub Releases al arrancar y periódicamente. Se muestra un aviso con Actualizar y Cancelar. Sólo si el usuario acepta comienza la descarga fuera de salas, entrenamiento, hosting y visor; si se entra a jugar, se pausa y vuelve a intentar al salir.
- Al aceptar, la aplicación instalada descarga, instala y vuelve a abrirse. Cancelar no descarga ni instala, ni vuelve a mostrar el mismo aviso durante esa sesión. En Ajustes se puede volver a buscar.
- Se conserva el instalador NSIS, los metadatos latest.yml, el repositorio de publicación y el identificador de la app. No hay actualización desde el ZIP de código sin compilar.
- La primera instalación de 0.2.1 desde 0.2.0 usa el flujo de actualización de la versión anterior. No requiere desinstalar ni borrar los ajustes.

## Monitor de rendimiento y conexión
- En partida, un clic en FPS/PING abre el diagnóstico; doble clic conserva el envío de cifras al chat. En Ajustes → Rendimiento hay un monitor con inicio y parada.
- FPS dibujados, mínimos, promedio y máximos de las últimas 60 muestras por segundo; tiempo de dibujo CPU y espera local. CPU y memoria residente de T3A, no de toda la PC.
- GPU detectada por Chromium; medición manual del motor GPU más ocupado de T3A mediante contadores de Windows si están disponibles. No se consulta PowerShell en segundo plano.
- Ping nativo del juego, variación entre muestras, RTT y ruta WebRTC, descartes locales de envío si se exponen. La pérdida de paquetes y el jitter real del canal de datos no se inventan: N/D.
- El asistente propone cambios pequeños de extrapolación y medidas según el ping o la espera local; no aplica cambios por sí solo. Se conserva el modo competitivo y el diseño.
- La lectura del sistema y WebRTC se hace sólo con el monitor abierto; el historial de FPS/ping añade una lectura por segundo al contador existente. 
   
## Validación
- Pruebas automatizadas del controlador de actualizaciones y la selección/diagnóstico gráfico; falta validar en Windows con el instalador de GitHub, y confirmar el adaptador real en hardware NVIDIA.
