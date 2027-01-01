# Actualizar T3A a 0.3.4
1. Guarda una copia de tu carpeta de código 0.3.3. Cierra la aplicación.
2. Extrae este ZIP encima de la carpeta del proyecto T3A app, reemplazando los archivos. Es una actualización acumulativa desde 0.3.3, no el instalador ni un proyecto independiente.
3. Ejecuta primero probar_app.bat (abre el código directamente sin compilar instalador). Si supera las pruebas, ejecuta armar_app.bat.
4. Instala y comprueba versión 0.3.4. No publiques aún si la cancha, controles o recs presentan problemas.

## Comparación de rendimiento
Mantén 100% de resolución, arena y texturas Alta, misma sala, número de jugadores y FPS objetivo 1100, mismo backend D3D11 sobre D3D12. No uses modo competitivo si quieres conservar los gráficos.
Prueba 60 segundos por cámara (1 y 4, además de panorámica) en Futsal y RS, incluyendo caminar y giros. Comprueba también que las texturas mantienen su nitidez al moverte y al detenerte. En Ajustes > Rendimiento revisa Caché cancha HD (reutilizados, subpíxel y reanclajes), FPS mín./prom./máx., teclado P95 y ping. Repite con Optimizar cámara cercana desactivado para comparar la ruta nativa, manteniendo el resto igual. El contador registra dibujos del cliente, no imágenes físicas del monitor.
Si aparece un fallo gráfico, desactiva Optimizar cámara cercana y vuelve a entrar a la sala. Conserva el modo Monitor sincronizado si el objetivo 1100 empeora la respuesta. Si hay fallo de arranque, usa --t3a-video-seguro (desactiva también el ajuste de memoria). No activar flags de VSync agresivos: en las pruebas previas causaron pantallas blancas o colas de entrada.
Comprueba grabación manual, automática continua, salida de sala y confirmación de envío. No probar envío automático con una cuenta sin los roles autorizados.
