# T3A App 0.3.2 — respuesta directa

Parche incremental sobre la versión Optimización FPS, no sobre la 0.3.1.
No cambia el motor gráfico, objetivo de FPS, calidad visual, extrapolación,
física, protocolo de red, ni formatos HBR2/clips.

## Instalar
1. Cierra T3A App. En GitHub Desktop usa Fetch origin y, si aparece,
   Pull origin. Conserva una copia del repositorio si hay cambios locales.
2. Extrae el ZIP en la raíz del repositorio t3a-app, reemplazando los archivos
   homónimos y conservando la carpeta pruebas. Commit y Push origin.
3. Compila con el workflow de prueba 0.3.2 (sin publicar). No publiques hasta
   validar movimiento, liberación de teclas, diagonales, patada, chat, menú,
   grabación y reproducción de HBR2 y clips en Windows.

## Qué cambia
- Si se identifica un único método de cambio de controles, la capa captura
  los datos mínimos de la tecla, deja ejecutar al juego y luego mide y
  prioriza el próximo dibujo. No duplica ni adelanta mensajes de juego.
- Se evita trabajo cosmético antes de la entrega; las revisiones visuales
  programadas pueden ceder ante entrada pendiente, con espera acotada.
- Si el patrón nativo cambia, se conserva el observador anterior en lugar
  de aplicar un parche ambiguo. Las métricas nativas mostrarán N/D.
- Monitor (FPS 0) mantiene requestAnimationFrame y sincronización originales.

## Prueba A/B
Mantén tu configuración actual (por ejemplo D3D11 sobre D3D12 si es la que
funciona), misma resolución, cámara, sala, mapa, jugadores y extrapolación.
Cierra completamente la aplicación en cada cambio de variante.

Desde PowerShell, para iniciar el comportamiento original de respuesta
con el nuevo monitor de diagnóstico activo:
```powershell
$env:T3A_AB_RESPUESTA = "original"
& "C:\ruta\T3A app.exe"
```
Cierra la app y vuelve al comportamiento nuevo:
```powershell
Remove-Item Env:T3A_AB_RESPUESTA -ErrorAction SilentlyContinue
& "C:\ruta\T3A app.exe"
```
Ajusta la ruta al ejecutable instalado. No cambies otros parámetros A/B.

Para cada modo: entra a una sala, Ajustes > Rendimiento > Iniciar prueba,
cierra Ajustes y juega 30–60 s. Haz al menos 30 cambios reales de dirección,
incluyendo soltar teclas y arrancar de nuevo, y patadas. Vuelve a Rendimiento
> Ver resultado. Repite tres veces por modo y anota los valores; la app
conserva el último resultado por configuración. La etiqueta indica variante.
Compara especialmente tecla confirmada → dibujo P95 y sus dos tramos;
menor es mejor. No sumes percentiles. Revisa también estabilidad de FPS P10,
intervalo de dibujo y ping. Las recomendaciones sólo comparan resultados de
la misma variante y no aplican ajustes automáticamente.

La métrica mide tiempo de evento DOM a próxima llamada de dibujo tras el
método nativo de cambio de controles; no mide confirmación del host, cambio
de posición ni llegada de píxeles a la pantalla. Si se muestra N/D, no
atribuyas una mejora al nuevo hook. Para verificar el input lag físico,
filma simultáneamente tecla y pantalla a alta velocidad y compara el
primer movimiento visible desde reposo en múltiples intentos. El monitor
de 144 Hz presenta un refresco aproximadamente cada 6,94 ms.

Las pruebas automatizadas se realizan sobre el código local, no sobre la
GPU de Windows ni el juego en vivo. El efecto real debe verificarse allí.
