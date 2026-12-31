# T3A 0.3.2 — Diagnóstico gráfico DX12
Parche incremental sobre **0.3.2 DirectX12 Prueba**, no sobre 0.3.1. Copiar sobre la raíz del repositorio y compilar sin publicar. No modifica tus perfiles, cachés, preferencias de FPS ni archivos de recs.

## Qué cambia
- El estado Canvas se lee desde `getGPUFeatureStatus()["2d_canvas"]`, como documenta Electron: https://www.electronjs.org/docs/latest/api/structures/gpu-feature-status/ . Antes se consultaba un campo incorrecto.
- Verificar GPU informa Canvas 2D y composición por separado, además del backend GraphiteDawnD3D12.
- Ajustes > Video: botones **Probar Canvas** y **HaxBall limpio**. La prueba visual se abre en una ventana aislada, con sesión temporal, sin preload ni protocolo parcheado. El juego limpio abre la página oficial, no utiliza el perfil/credenciales T3A ni sus parches. Cierra la ventana después de probar; no es un benchmark.
- Conserva las dos variantes de Graphite y los mecanismos de recuperación anteriores. No se cambia el motor de entrada, VSync, renderizado de la partida ni calidad visual.

## Prueba (no recompilar entre pasos)
1. DirectX 12 · Graphite (presentación alternativa), GPU dedicada, 100% y FPS **Monitor (sincronizado)**; reiniciar si cambias motor. Pulsa Verificar GPU y toma captura.
2. Cierra Ajustes y prueba T3A con FPS Monitor. Si el blanco se va, repetir con 1100 y ver si reaparece. Si persiste, sigue.
3. Sal de la sala y abre Ajustes > Video > Probar Canvas. Deberían verse dos paneles con cuadrados verdes, mosaicos amarillos/grises y barras rojas animadas. Toma captura. Cierra.
4. Pulsa HaxBall limpio. Si aparece la pantalla de HaxBall, entra a una sala de prueba con un nick temporal y sin iniciar sesión en servicios externos. Comprueba la cancha y toma captura. Cierra.
5. Interpretación:
   - Si falla Canvas local: investigar Graphite/Canvas/driver fuera del mod.
   - Si Canvas normal funciona pero baja latencia falla: investigar la opción desynchronized y su ruta de presentación.
   - Si Canvas funciona pero falla HaxBall limpio: investigar una interacción de HaxBall con Chromium, sin atribuir el fallo al mod.
   - Si ambos funcionan y T3A falla: investigar los hooks y la composición de las vistas T3A (no es prueba definitiva de cuál de los dos).
   - Si sólo falla con FPS extra: aislar el scheduler.
6. Si no puedes navegar por la app, usa el EXE con `--t3a-video-seguro` después de cerrar la instancia anterior, como en el parche previo, o cambia a D3D11 sobre D3D12.

Pruebas de Node incluidas. El diagnóstico muestra resultados visuales sólo al ejecutar Electron en Windows. No se promete una reparación del fallo gráfico hasta reproducirlo.
