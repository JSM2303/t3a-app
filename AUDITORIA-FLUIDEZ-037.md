# T3A — prueba de fluidez sobre 0.3.7
Este parche experimental no modifica la versión oficial ni publica un instalador. Base: 0.3.7 Equipos Modestos.

## Cambios
- Planificador: acelera únicamente si existe partido y vista disponible; menús y salas sin partido mantienen rAF normal. Las cuotas manuales de 120–480 usan presupuesto fraccionario y coste observado, sin acumular deuda. La frecuencia nativa del monitor sigue siendo el mínimo: un límite inferior no reduce los rAF nativos. Sin límites (1100) y adaptativo (5000) conservan su estrategia.
- Entrada: las teclas normales no consultan el DOM del selector de cámaras; la construcción de cachés estáticas y vectoriales cede durante la prioridad de teclado. El manejador original y la conexión WebRTC quedan intactos.
- Cancha: menos arrays de propiedades de canvas por cuadro; se guardan copias en las claves persistentes. Conserva escala, fondo, líneas, texturas y geometría. El balón reutiliza sus coordenadas anteriores en vez de asignar un objeto por dibujo.
- Fotos: una actualización idéntica del registro no crea más Image ni invalida sprites, se conservan imágenes que no cambian; las referencias débiles permiten liberar sprites de jugadores que salieron. Desactivar fotos evita limpiar e inyectar el mismo registro repetidamente. Un fallo puede reintentarse.
- Se revisaron rutas de dibujo, eventos del teclado, planificación, estadísticas, grabación, menú, red, presentación nativa y cachés. No se alteran bot, cronograma, RECS, perfiles, cámara, físicas, extrapolación, prioridades de red ni presets gráficos.

## Probar sin publicar
1. Respalda la 0.3.7 actual y pega los archivos del ZIP en la raíz del repo.
2. Ejecuta probar_app.bat o en GitHub Actions usa el workflow de compilación 0.3.7 sin publicar.
3. Compara misma sala, mapa, cámara, ajustes y frecuencia de monitor: al menos 60 s por versión, con recorrido y patadas. Prueba solo y con jugadores; luego, con RECS, fotos y efectos normales activos.
4. Revisa Ajustes > Rendimiento: FPS dibujados, mínimo/promedio/máximo, espera de teclado P95, tecla → dibujo P95 y ping. Usa el mismo modo (adaptativo, Sin límites o 240) en ambas comparaciones. En un equipo modesto empieza con el modo ligero y 240 o 120 si lo necesitas.
5. Verifica perfil, cronograma, fotos y guardado/envío de RECS como regresión funcional.

## Límites
Las pruebas Node simulan planificador, caché, estado de fotos y entrada. No son mediciones de GPU ni latencia física tecla→pantalla. No hay una garantía de mejora en Windows ni de 800 FPS para todos los equipos. Este parche no cambia el ping ni el tiempo de viaje de los paquetes. Evalúa el P95 y los tirones, no sólo el contador. No se utilizó código de CerviApp.

Resultado local: 68 scripts de pruebas aprobados, sin fallos.
