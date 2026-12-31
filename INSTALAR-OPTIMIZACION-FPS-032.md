# T3A 0.3.2 — cámara cercana / FPS / respuesta

Parche incremental sobre **0.3.2 DX12 Diagnóstico**. No cambia la versión pública.
No reemplaza la física, el protocolo, la extrapolación, las recs HBR2 ni la codificación de clips.
No modifica cronograma, Discord ni secretos. No habilita Graphite por defecto.

## Instalar
1. Cierra T3A. En GitHub Desktop, Fetch origin y Pull origin si aparece.
2. Descomprime el ZIP; copia sus archivos a la raíz de t3a-app, conservando la carpeta pruebas.
3. Commit y Push. Actions → Compilar T3A 0.3.2 (sin publicar), o usa el flujo de compilación de prueba que ya tengas.
4. Instala la compilación de prueba. Mantén la opción gráfica **D3D11 sobre D3D12**; GPU dedicada, 100% de escala, calidad alta y la configuración visual habitual. Reinicia si cambias el motor.
5. Cámara cercana 4, objetivo 1100 FPS, protección de latencia/red activada, canvas de baja latencia apagado. Si 1100 produce tirones, compara también 480 y Monitor. No uses las variantes Graphite con imagen blanca.

## Cambios
- Una ruta de callback único sin array intermedio en el planificador. El lote de varios callbacks conserva el snapshot y cancelación. Menos llamadas repetidas al reloj y a los cálculos de margen. Conserva anclas rAF, la seguridad de input pendiente y las reservas de composición.
- Los patrones cercanos de cemento y parquet se congelan como mosaicos inmutables; fallback al canvas anterior. El patrón mantiene su escala, fase y calidad. En cámara cercana se evita reconstruir la clave de pantalla al desplazar la cámara.
- Se reutiliza la metadata de la última imagen y se evita una asignación en la observación de teclas. No se interceptan ni simulan pulsaciones.
- El estadio calcula límites de vistas axiales mediante aritmética sin construir matrices/puntos de inversión. Al verse sólo un lado, reduce el área dibujada del bitmap dentro del centro transparente, usando margen conservador y la escala original. Las vistas de esquina y transformaciones no axiales conservan la ruta anterior.
- Monitor muestra contadores nuevos; son operaciones/dibujos del cliente, no FPS físicos ni tiempos de GPU.

## Comparación A/B
El parche está habilitado por defecto. Para volver solamente al código de dibujo previo, cierra completamente la aplicación y abre PowerShell:
```powershell
$env:T3A_AB_DIBUJO = "original"
& "C:\ruta\a\T3A app.exe"
```
Para volver al modo nuevo, cierra completamente la app y ejecuta:
```powershell
Remove-Item Env:T3A_AB_DIBUJO -ErrorAction SilentlyContinue
& "C:\ruta\a\T3A app.exe"
```
Sustituye la ruta por la de tu ejecutable. Si haces la prueba desde el proyecto, puedes usar npm start.
El entorno se registra en la configuración de las pruebas. No cambia tus preferencias guardadas ni el backend.

## Medición
- Misma sala/host, mapa, cámara 4, resolución, efectos, teclado, extrapolación y modo de energía. Cierra otros clientes antes de medir. Primero 30–60 s calentando.
- Usa Ajustes → Rendimiento y la prueba de rendimiento del cliente; vuelve al juego y pulsa direcciones/cambios de sentido al menos 25 veces en 30–60 s. Repite tres veces cada variante, alternando A/B. Hazlo en movimiento y con jugadores; no compares una captura con la sala parada y una sala llena.
- Compara FPS promedio/P10, intervalo P95, CPU P95, demora DOM P95 y tecla→siguiente dibujo P95 (proxy, no movimiento visible). Ping, RTT ICE y brecha juego–RTT también cuentan. Para medir tecla→pantalla real, graba teclado y monitor con cámara de alta velocidad o usa hardware de medición; para cola GPU, ETW/PresentMon o herramienta equivalente.
- Verifica que la cancha se dibuje, que no existan parpadeos, que el marcador/chat/estadísticas sigan presentes y que puedas guardar/reproducir un .hbr2 y un clip de prueba.
- Las 55 pruebas Node existentes pasaron, incluyendo nuevos casos de cámara cercana, geometría espejada, reutilización de mosaicos, A/B y cancelación. No ejecutadas en Windows ni sobre la RTX 3050 real. No se garantiza 1100 FPS, ping fijo ni latencia cero.
