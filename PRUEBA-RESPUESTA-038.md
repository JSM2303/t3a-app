# Prueba 0.3.8 — respuesta, sin cambios gráficos
Base: 0.3.7 con el parche Prueba-Fluidez. Se mantiene el número de versión 0.3.7 durante la prueba y no se publica.
Sólo se modifica el planificador de capa_sala.js. No se cambian los límites/cuotas de FPS, reserva del monitor, política de protección de teclado y red, física, extrapolación, presentación de GPU, resolución, efectos, cronograma, RECS ni fotos/perfiles.

## Qué cambia
- Un control real (ya entregado al manejador nativo, con espera del DOM menor a 5 ms y protección activa) puede pedir una tarea prioritaria de dibujo. Las tareas normal y prioritaria comparten un identificador; sólo la primera consume el dibujo. No se simula ninguna pulsación ni se llama al renderer desde el evento.
- Se conservan la cuota existente, la ventana segura del monitor y las protecciones de carga. Los dibujos ceden si hay entrada pendiente. La tarea tiene fallback a MessageChannel si no se admite o falla.
- Si hay entrada pendiente, se intenta una sola oportunidad cooperativa adicional por refresco antes del temporizador ordinario, evitando esperas artificiales cuando la cola ya se vació. No es un bucle de espera activa.

## Pruebas de software (simuladas)
69 scripts aprobados, 0 fallos. Comparación de planificador a 60/144/180 Hz: mismo número de dibujos sin eventos; ningún cuadro nativo perdido en los casos simulados con entradas. En 144 Hz, escenario simulado con cola de 1.1 ms: mediana de entrega→fin de dibujo 1.47→0.55 ms, P95 2.08→2.08 ms, 1152 dibujos en dos segundos en ambos casos. Son resultados de un modelo de tareas, no mediciones de Windows ni de presentación de GPU. Los FPS y el P95 reales deben comprobarse.

## Instalación y comprobación
1. Guarda copia de capa_sala.js de la 0.3.7 con Prueba-Fluidez. Copia este ZIP sobre ese repositorio.
2. Ejecuta probar_app.bat; no hace falta publicar ni compilar instalador.
3. Mantén exactamente la misma sala, mapa, cámara, calidad Alta, Sin límite adaptativo y extrapolación. Juega al menos 60 s en la sala, con movimientos y patadas. Compara con la anterior (idealmente, tres repeticiones por variante).
4. Ajustes > Rendimiento > Monitor de rendimiento y conexión > Iniciar monitor. Compara promedio/min/máx FPS, espera DOM P95, entrega nativa→dibujo P95 y tecla→próximo dibujo P95. Referencia de usuario: 757 FPS promedio (662–974), espera DOM 3.6 ms, entrega→dibujo 6.6 ms, tecla→dibujo 7.5 ms, ping 20 ms.
5. Acepta solamente si la respuesta mejora y el rendimiento no empeora más allá de la variabilidad normal de las mediciones. Si bajan los FPS o no mejora la respuesta, restaura el capa_sala.js anterior.
No se ha activado Raw Input ni cambiado el backend GPU en esta prueba, para aislar el efecto.
