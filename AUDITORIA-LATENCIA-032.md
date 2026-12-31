# T3A 0.3.2 — auditoría de input lag, FPS y D3D12

Paquete acumulativo para el repositorio 0.3.1 con cronograma y recs (incluye las mejoras anteriores de 0.3.2). No contiene secretos, instalador, grabaciones ni datos/cronograma.json. Mantiene versión 0.3.2; compilar sin publicar.

## Hallazgos y cambios

- video.js: solicita GPU de alto rendimiento con el switch Chromium actual `force-high-performance-gpu`; no se fuerza ANGLE en Automático ni en DirectX 12 Graphite. DirectX 12 solicita Skia Graphite/Dawn D3D12, no D3D11On12. No convierte todo Chromium ni el juego a un motor D3D12 propio. La selección se valida con el backend Skia reportado y Canvas 2D habilitado; si Electron no expone el campo, se muestra no confirmado y no se guarda como prueba D3D12. La recuperación por arranque fallido anterior sigue vigente.
- parches_juego.js: A/B de entrada original elimina juntos el espejo visual y la inversión de teclas. La entrada habitual es una máscara de bits síncrona, no una espera. A/B reloj original no reemplaza rAF ni cancelAnimationFrame. No se hace petición HTTP por cuadro ni por pulsación: no-store se refiere a la carga del JS parcheado; el original se guarda en memoria de esa sesión. No modificar física, extrapolación, comunicación del host ni servidor.
- capa_sala.js: FPS 0 usa rAF nativo directamente; cancelación correspondiente. FPS positivos usan un solo planificador anclado a rAF, con extras cooperativos entre refrescos; la protección de congestión sacrifica extras, nunca aplaza teclas. Los modos con FPS extra no garantizan su objetivo. La ruta nativa no necesita guardia ni reserva Raw Input. El hook getContext puede probarse sin forzar Canvas 2D compuesto: no activar desynchronized a la fuerza; se respeta lo que solicita el juego. Se comprobó el orden: los callbacks del temporizador llegan después de la inicialización de guardia; no vimos una referencia anticipada reproducible. Se evita que fallos repetidos de una decoración apaguen el hook de captura de posiciones; se vuelve a reloj original tras tres errores acumulados. Si falla el propio hook de captura tres veces, clips ligeros sí se desactivan y el juego base continúa. Se conservan las grabaciones HBR2 del juego.
- main.js: Raw Input y presentador WGC apagados de fábrica; para medirlos, activar por separado. No cambiar V-Sync ni backgroundThrottling (evita alterar ciclo de vida de salas/ventanas). Actualizador y consulta periódica de próximos partidos sin trabajo nuevo durante sala, salvo transición necesaria; se preservan recordatorios.
- preload-juego.js: competitivo ya no impone 5000 FPS ni elimina la grabación ligera; se conserva el FPS seleccionado y se guardan posiciones para clips, no video continuo cuando la capa funciona. Exportación manual de clip permitida; la codificación puede consumir CPU/GPU, por eso no exportar durante un oficial ni durante medición. Repetición y clip automático siguen pausados en competitivo. Respaldo de capturas de replay sólo cuando se necesita, no antes de consultar la capa; polling de chat eliminado salvo A/B legacy; observer de pantallas y puntuación siguen; revisión de clips omite trabajo fuera de sala o con ajustes desactivados. No se cambian los manejadores originales de teclado.
- Cámara cercana: reutiliza caché de arcos y laterales inmóviles en todos los backends, sólo cuando encuadra, sin animación de red ni presión. Se preserva dibujo directo para la red dinámica y fallback ante errores. Así no se mezcla optimización de cámara con un cambio de API gráfica.
- El diagnóstico distingue espera del evento DOM, evento a próximo dibujo, intervalos de dibujo y tramo CPU del dibujo instrumentado. No equivale a latencia física ni al tiempo de ejecución real de GPU.

## Instalación
1. GitHub Desktop: Fetch origin y Pull origin si se ofrece. Haz un commit de respaldo de lo que ya tengas.
2. Extrae todo en la raíz del repo, reemplazando los archivos; conserva .git, datos/cronograma.json y tus configuraciones. `AUDITORIA-LATENCIA-032.diff` muestra exactamente los cambios respecto al último parche de conexión, sólo como referencia: no ejecutarlo adicionalmente.
3. Commit y Push. Ejecuta el workflow de compilar 0.3.2 **sin publicar**. Prueba el instalador de Windows. También puedes ejecutar `npm start` en la raíz si las dependencias ya están instaladas; Raw/WGC necesitan además los helpers nativos compilados.
4. En Video, Automático, FPS Monitor, escala 100%, prioridad Normal, misma extrapolación que Fluxball, sin VPN distinta. Juega 60 s, vuelve a Rendimiento → Encontrar el mejor rendimiento → Ver resultado. Por cada ronda, iniciar prueba dentro de la sala, volver al partido y pulsar/mover/patear mínimo 25 veces durante 30–60 s. La prueba conserva su ajuste A/B.

## Interruptores A/B (Windows PowerShell)

Cerrar T3A por completo, incluida bandeja si está activa, antes de cada arranque. Las variables sólo rigen el proceso que lanzas y se pueden eliminar: no cambian tus ajustes guardados. Configuración normal sin variables = A. En una consola nueva, desde la raíz del repo:

```powershell
Get-ChildItem Env:T3A_AB_* | Remove-Item
npm start
```

Para B, cerrar otra vez, ejecutar **una sola** variable y arrancar:
```powershell
Get-ChildItem Env:T3A_AB_* | Remove-Item
$env:T3A_AB_RELOJ = "original"
npm start
```

Si usas el instalador ya compilado, reemplaza `npm start` por `& "RUTA COMPLETA AL EJECUTABLE T3A app.exe"` (ruta real de tu instalación). No ejecutar dos clientes al mismo tiempo. Para regresar a A, cerrar y quitar variables con el primer comando.

| Prueba (una variable cada vez) | B | Qué aísla |
|---|---|---|
| Entrada (siempre jugar sin espejo para comparar) | T3A_AB_ENTRADA=original | no se inyecta espejo ni entrada |
| Reloj | T3A_AB_RELOJ=original | HaxBall usa rAF/cancel originales incluso si seleccionaste FPS extra |
| Planificador previo | T3A_AB_RELOJ=legacy | vuelve al esquema manual de FPS intermedios y al anterior para 1100/5000; no revierte otras correcciones |
| Canvas | T3A_AB_CANVAS=original | respeta desynchronized original; empezar a FPS Monitor |
| Raw Input | T3A_AB_RAW=1 | helper con señales prioritarias, sin presentador |
| Presentador | T3A_AB_PRESENTADOR=1 | WGC GPU→GPU; no combina con Raw. Verifica estado del helper |
| Apariencia | T3A_AB_CAPA=ligera | quita decoraciones costosas, conserva escala elegida y captura ligera |
| Avatar local | T3A_AB_FOTOS=original | evita hook global getContext/fillStyle de fotos |
| Guardia | T3A_AB_GUARDIA=off | desactiva timer de congestión; mantener protección del teclado |
| Caché cercana | T3A_AB_ARCOS=off | separa red y laterales en lugar de cachearlos juntos |
| Timers | T3A_AB_TIMERS=legacy | reintroduce polling de chat, revisión general periódica y tick de actualizador respecto a nueva base; no restaura capturas de video innecesarias |
| GPU | T3A_AB_GPU=auto | omite flags de backend y de preferencia GPU independientemente de selección guardada |

Para el rendimiento de GPU real, usa también el selector Video: Automático → DirectX 11 → DirectX 12 Graphite → D3D11 sobre D3D12. Reinicio y verificación de GPU en cada caso. Si no se confirma DirectX 12, no se considera esa prueba como D3D12. Mantén escala, resolución, efectos, número de jugadores, mapa, zoom, host, prioridad, Hz, conexión y extrapolación constantes. Dejar calentar 30 s. Haz A–B–A, idealmente tres repeticiones, y anota mediana. No cambies ajustes a mitad de prueba. Usa la misma sala privada o entrenamiento para input local; otra comparación en misma sala externa para ping. No probar en partido oficial.

## Qué medir
| Métrica | Interpretación |
|---|---|
| FPS dibujados promedio / P10 | cantidad de dibujos del cliente, no imágenes presentadas por el monitor |
| Intervalo de dibujo P95 | cola entre callbacks observados, incluye extras; para Monitor a 144 Hz ideal ~6.94 ms; los saltos altos indican irregularidad |
| CPU dibujo P95 | tramo inicio de dibujo→final del hook visual, no GPU ni presentación final |
| Teclado P95/máximo | evento→entrega DOM, no pulsación física→pantalla |
| Evento→próximo dibujo P95 | proxy local útil; no demuestra cuándo empezó a moverse la ficha ni cuándo apareció en pantalla |
| PresentMon (Windows) | tiempos entre presents y, si disponible, entre frames mostrados; filtra T3A y sus procesos GPU/renderer; no mezclar con WGC |
| GPUView/WPA (ETW) | cola CPU→GPU, tiempo ocupado y esperas del compositor; capturar 10–20 s en otra ronda, herramientas de perfil introducen carga. No inferir cola GPU del uso % ni del contador de FPS |
| Video de alta velocidad | grabar simultáneamente pulsación física y ficha moviéndose desde reposo, misma cámara y posición. 240 fps ≈4.17 ms por fotograma. Al menos 20 pulsaciones por caso, sin extrapolación diferente |
| Ping nativo/RTT ICE P95 y picos | diagnostica diferencia WebRTC/ruta o posible saturación local; no atribuir diferencia automáticamente a GPU |

A un monitor 144 Hz le corresponde un refresco de ~6.94 ms: 1100 dibujos/s no son 1100 imágenes visibles. No es posible prometer 0 ms de latencia de extremo a extremo. El ping del host es independiente de la GPU. Si empeora estabilidad, volver a Monitor/Automático, cerrar helpers y repetir. Verificar chat, teclado incluidas diagonales y liberación, goles/estadísticas, HBR2 nativa, clip manual y RECs Discord antes de publicar.

## Tres ajustes para afinar Hz
1. FPS: 0 (V-Sync / Monitor) como referencia; luego 480 y 1100 según P95, no sólo FPS promedio.
2. Escala: 100% inicial; probar 75% si GPU o cámara cercana limitan. Misma escala durante comparación.
3. Extrapolación: igual a Fluxball durante pruebas (p. ej. 20 ms si ese es tu valor habitual); no usarla para disfrazar una mala ruta.

## Verificación realizada
53 scripts Node completados correctamente, incluidos casos simulados de reloj, cancelación, fallback, caché, grabación ligera, backend D3D12 y métricas. Validación de sintaxis de los JS y scripts de la interfaz. No se ejecutó una partida en Electron/Windows ni se midió RTX 3050/Fluxball. Las pruebas unitarias no sustituyen la medición real. No publicar antes de validación en tu PC.
