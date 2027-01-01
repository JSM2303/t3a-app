# Fluidez en futsal
## Cancha
- Cemento y parquet reutilizan sus dos mosaicos en todos los niveles de zoom, sin generar copias del tamaño de la pantalla.
- Los laterales conservan sus superficies estáticas al desplazarse la cámara, incluso en vistas medias y lejanas.
- Opción Césped T3A en mapas con pista nativa de futsal; usa el patrón local sin modificar geometría ni físicas.
## Rendimiento
- La geometría de las porterías se conserva cuando está activo el público lateral y las redes 3D están desactivadas.
- La detección local de contactos evita listas temporales y descarta distancias imposibles antes del cálculo exacto.
- Las franjas compactas del estadio se activan automáticamente con el render optimizado al omitir al menos un 18% de la pantalla. Sólo se rasterizan las franjas visibles con margen de filtro.
- La fase de la hinchada usa el mismo reloj decorativo que las luces (aprox. 30 Hz); el juego, cámara, teclado, FPS y grabación no se limitan a ese reloj.
- La cámara en movimiento evita calcular franjas que no llegarían a usarse; se detiene cualquier simulación antigua del lobby al entrar a la sala.
- El monitor informa superficie cacheada, píxeles transferidos y número de transferencias.
## Continuidad
- Se mantiene la respuesta directa del teclado, el motor gráfico elegido, los límites de FPS, la física, la conexión, la calidad gráfica y la grabación de recs y clips.
## Validación pendiente
- Comparar en Windows con la misma sala de futsal y los mismos ajustes. Las pruebas simuladas verifican reutilización, no FPS físicos.
## Grabación automática de partidos
- Guardado local HBR2 mediante el botón nativo, al empezar un partido y al terminar, detener o confirmar la salida. Activo por defecto y desactivable en Recs. No utiliza el grabador de vídeo ni altera FPS o controles.
- No inicia otra grabación si ya se graba manualmente o si el anfitrión T3A está grabando la misma sala. Las salas ajenas también son compatibles con el flujo nativo.
- Las grabaciones automáticas se guardan en Documentos/T3A app/Recs con fecha, horario, rival (si se configuró) y marca parcial cuando corresponde. No abren el panel al terminar.
- Rival y horario se pueden configurar en Recs sin webhook. Las recs locales se pueden abrir o enviar después desde Replays. No se envían sin la autorización existente; las automáticas parciales nunca se envían automáticamente.
- Validación en Windows: entrar a una sala externa, empezar sin pulsar Grabar, confirmar que el indicador está activo, terminar y reproducir el archivo. La grabación perdida por un fallo brusco del PC o desconexión no puede garantizarse.
## Corrección del inicio automático en salas públicas
- Captura temprana del botón nativo del grabador, con puente de eventos para los contextos aislados de Electron. La identidad de grabación ya no depende de la vista visible del juego.
- Señales de transición del motor para empezar y detener la rec; confirmación de activación nativa y respaldo DOM/chat. Sin captura de vídeo ni nuevo trabajo de grabación por frame.
- Recs muestra el estado de activación y el último archivo automático guardado; aviso visible al iniciar. La prueba real de Windows sigue pendiente.

## Corrección del permiso interno de rec automática
- Los dos mensajes síncronos de inicio y preparación del guardado responden exactamente una vez, después de validar el origen y los datos. No se envía una denegación provisional.
- Prueba de regresión con respuesta de un solo envío y controlador de rec conectado al IPC simulado. La validación en una sala real de Windows sigue pendiente.
