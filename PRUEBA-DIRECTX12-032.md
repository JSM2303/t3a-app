# T3A 0.3.2 · Prueba de DirectX 12 (presentación alternativa)

Parche incremental para la versión **0.3.2 Auditoría D3D12** que ya estás compilando/probando. Copia el contenido del ZIP sobre la raíz de tu repositorio, reemplazando los archivos coincidentes. No cambia la versión ni publica nada.

## Qué cambia
- DirectX 12 · Graphite (presentación alternativa): conserva Graphite/Dawn D3D12 y pide a Chromium no usar DirectComposition (`--disable-direct-composition`). Es una hipótesis para la pantalla blanca y los parpadeos, no una reparación verificada en Windows. Chromium podría elegir otra ruta, fallar o bajar a otro backend.
- DirectX 12 · Graphite (original): restaura los flags anteriores, como referencia A/B. No es necesario volver a probarlo si ya falla.
- No se cambian física, input, extrapolación, FPS, calidad de cancha, clips, texturas, resolución ni VSync. No se desactiva la aceleración gráfica.
- Si Chromium reporta que su proceso GPU terminó anormalmente en DX12, se prepara Automático para el próximo inicio. No se reinicia en medio de la partida. Se conserva el respaldo previo de arranque.
- La prueba de rendimiento requiere GraphiteDawnD3D12, Canvas 2D y composición acelerados; antes de medir pide confirmar visualmente que se ve la cancha/menú. Se separan resultados de la revisión anterior para no compararlos como si fueran el mismo motor. Esta confirmación es manual y no detecta automáticamente parpadeos.
- La GPU que informa ANGLE no identifica de manera independiente el adaptador exacto de Dawn: la etiqueta Graphite confirma su backend, no todos los componentes gráficos de la aplicación.

## Prueba en el Lenovo LOQ con RTX 3050
1. Cierra T3A, incluso el icono en la bandeja. Copia el parche y compila con "Compilar T3A 0.3.1 (sin publicar)" / workflow de prueba que vienes usando, no con publicación.
2. Instala/inicia la nueva compilación. Ajustes > Video > DirectX 12 · Graphite (presentación alternativa). Reinicia.
3. Pulsa Verificar GPU. Debe indicar Skia: GraphiteDawnD3D12 y Graphite D3D12 confirmado. Si no lo confirma, no atribuyas sus FPS a D3D12.
4. Comprueba el lobby, abre y cierra Ajustes varias veces; entra a una sala privada y juega a FPS Monitor primero, con resolución 100% y las texturas actuales. Revisa las fichas, líneas, arcos, estadio y fondos.
5. Si se ve bien, selecciona 1100 (objetivo), prueba cámara cercana y lejana, y mide 30–60 segundos moviéndote; FPS promedio, P10 y P95 de evento a próximo dibujo. Guarda una rec .hbr2 y un clip de prueba.
6. Compara con D3D11 sobre D3D12 usando el mismo host, cámara y opciones. Tu pantalla presenta 144 Hz; el contador FPS no mide cuadros físicos ni latencia de tecla a pantalla.

## Recuperación si queda blanco
Cierra completamente T3A desde el Administrador de tareas si fuera necesario. Desde PowerShell, ejecuta el EXE instalado indicando su ruta real:
```powershell
& "C:\ruta\T3A app.exe" --t3a-video-seguro
```
También puedes crear un acceso directo temporal y añadir ` --t3a-video-seguro` al final del destino después de las comillas. Esto selecciona Automático sin forzar GPU dedicada; conserva perfiles, grabaciones y demás ajustes. Después de la recuperación, abre normalmente. Si la presentación alternativa no funciona, no insistir con flags que deshabilitan la seguridad o fuerzan software: vuelve a D3D11 sobre D3D12.

## Referencias técnicas
- Chromium: ui/gl/direct_composition_support.h (switch disable-direct-composition).
- Chromium: components/viz/service/display_embedder/skia_output_device_dawn.cc (ruta de presentación Dawn).
- Chromium: gpu/ipc/service/gpu_init.cc (identificación del backend Graphite).

Se probaron los scripts de Node en el workspace. El resultado visual y rendimiento real sólo se pueden validar con Electron/Windows y su GPU.
