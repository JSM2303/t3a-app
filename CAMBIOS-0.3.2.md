# T3A 0.3.2 — Respuesta y estabilidad
## Teclado
- Raw Input prioriza también los FPS fijos. Una señal anónima reserva brevemente el turno del navegador sin simular, interceptar ni reenviar teclas.
- Si la entrega DOM se retrasa, reduce temporalmente los dibujos extra; recupera el objetivo sin cambiar física, controles ni calidad gráfica configurada.
- Medición de espera P95 y máximo del teclado en todos los modos, incluido Monitor. No equivale a latencia física ni pulsación a pantalla.
## Conexión
- El modo ICE de cada conexión se fija al crearla. Los cambios de interfaz principal se aplican al salir de la sala, sin cambiar una ruta en pleno partido.
- Diagnóstico de ping P95, picos, familia local y remota, protocolo y modo efectivo. No registra direcciones IP.
- Comparación A/B de modos en Rendimiento con muestras de al menos 30 segundos de una conexión identificada; no modifica ajustes automáticamente.
- Se posponen las consultas periódicas opcionales de datos del club durante partidas o salas propias. Cronograma público, recs e inicio de sesión conservados.
## Gráficos y PC
- Selección de DirectX 11, OpenGL, Vulkan experimental, D3D11 sobre D3D12 experimental y Automático; reinicio necesario. No se anuncia un renderer DirectX 12 nativo.
- Prioridad alta opcional de los procesos propios de T3A, reversible; se conserva Normal por defecto, sin tiempo real.
- 1100 FPS sigue siendo un objetivo adaptativo de dibujos, no una garantía de frecuencia física.
- Comparador de rendimiento local: pruebas de 30–60 s con entradas reales, conserva resultados al reiniciar y recomienda mayor media de FPS entre las opciones de menor espera P95 y sin picos excesivos. Se cambia el motor manualmente, no durante una partida.
## Validación pendiente
- Las pruebas de JavaScript simulan temporizadores, eventos de entrada y estadísticas WebRTC. No miden latencia física, FPS o conectividad reales en Windows.
- Compilar sin publicar y comparar la misma sala, resolución y ajustes con 0.3.1. No publicar hasta verificar.
## Respuesta visual y cámara cercana
- Las teclas reales pueden adelantar el siguiente dibujo si existe margen, con límite y protección contra sobrecarga. No se simulan teclas, no se cambia la extrapolación ni se altera la física de la sala.
- El panel mide «Tecla → próximo dibujo» P95/máx. (desde el evento DOM hasta el dibujo de los jugadores; no mide el movimiento efectivo ni la presentación física).
- Nuevo ajuste Video «Optimizar cámara cercana», activado inicialmente: patrón de piso sin copia de pantalla y reutilización de decorados estáticos al desplazar la cámara; se omiten bloques fuera de pantalla. El detalle estático puede variar ligeramente por muestreo subpíxel. Se puede desactivar para comparar.
