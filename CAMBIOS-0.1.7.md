# T3A app 0.1.7
- Balón 3D y modo Imagen 3D, en Ajustes → Cancha → Pelota. El balón rota visualmente según su desplazamiento, conserva su radio, posición y colisiones reales. La proyección esférica y el sombreado se precalculan en 24 sprites de 96 × 96 con tareas separadas; no se proyecta ni se leen píxeles por cuadro. El modo de sala y las opciones anteriores se mantienen.
- Importación local PNG/JPG/JPEG/WebP/GIF/BMP mediante selector de imagen existente (recorte cuadrado y normalización PNG de 128 px). No se envía la imagen a otros jugadores; queda guardada en los ajustes de la PC. Puede quitarse.
- Ambiente original de público T3A, con un loop OGG de 14,75 s y volumen independiente (28% por defecto, multiplicado por volumen del juego). Se detiene al salir o finalizar, respeta silencio y se puede apagar. Se conservan los cantos locales configurables.
- Sonido de patada original, más redondo y con menos agudos (WAV mono de 0,35 s): reemplaza el recurso de patada nativo en el cliente al recargar Haxball, sin tocar teclas ni fuerza de patada. También disponible al cargar Entrenar.
- Sonidos nuevos generados para T3A; no contienen recursos de CerviApp ni HaxOfi. El package.json aportado sólo identifica HaxOfi 2.0.1.
- Conserva las funciones y el planificador de 0.1.6. Pruebas de regresión y de sprites/sonidos en Node; la vista del balón se verificó con un lienzo real. Falta validar en una sala real de Electron Windows: carga del sonido nativo, escucha, FPS y sensación de juego.

## Corrección de estabilidad (0.1.7)
- Priorizar estabilidad y latencia (activado por defecto): una medición local cada 200 ms detecta demoras en las tareas del navegador. Ante un pico grande o dos medianos, cede temporalmente cuadros adicionales, manteniendo la frecuencia nativa y recuperándose automáticamente. No se utilizan parámetros de red arbitrarios ni se cambia la simulación.
- El HUD conserva los números nativos de ping, pico y FPS, sin modificar el gráfico. Actualiza textos existentes cada 250 ms, en lugar de recrear el HTML ante cada cambio. No se inventan paquetes perdidos ni se maquilla el ping.
- Clic en FPS/ping: ruta WebRTC seleccionada y RTT (si está disponible), separados de la espera local y su pico reciente. La espera local es un indicador de saturación, no una medición extremo a extremo del input lag.
- Redes estáticas y figuras exteriores precalculadas; redes animadas conservadas; las tribunas no se generan mientras están completamente fuera de cámara, y las vallas fuera de vista no se dibujan.
- Pruebas de regresión, simulación de saturación y selección de ruta, y render real de caché visual. No se pudo verificar el ping, los FPS ni el input lag en una sala de Windows. Los problemas del host, Wi-Fi o ruta del ISP necesitan diagnóstico externo.

## Estadios vivos y marcadores (0.1.7)
- Tres arenas de diseño original T3A: hinchas con saltos más marcados, banderas ondulantes, luces pulsantes suaves, bengalas intermitentes durante el juego, humo que se expande hacia las gradas y chispas en recibimiento y goles. No se usan recursos de otras aplicaciones.
- Estadio y Marcador cuentan con apartados propios en Ajustes; Sonido conserva su apartado independiente. Se pueden activar por separado las luces, bengalas, humo, chispas, movimiento, recibimiento y festejo de tribuna; elegir intensidad suave/equilibrada/intensa y color de bengalas. Se conservan los controles de audio, volumen y patada suave.
- Seis marcadores seleccionables: Compacto, Transmisión, Esencial, Élite, Doble nivel y Metal deportivo. Personalizables en tamaño, posición, fondo, nombres, camisetas y acento del reloj. Conservan el reloj nativo, resultado real y GO3L de 3 segundos.
- Los efectos usan sprites pequeños e inmutables; se prepara la lista a 30 Hz y se limita a 18/34/48 efectos según intensidad. Las gradas mantienen sus fotogramas precalculados y se recortan los efectos fuera de la cancha; no se toca la física ni el guardián de latencia.
- Se arregla el restablecimiento independiente de las opciones por sección, sin borrar preferencias de otra sección. Exportación admite hasta 120 opciones de capa.
- Doce pruebas de regresión superadas, incluyendo los nuevos controles y límites; comprobación de escena con lienzo real. Falta medir rendimiento y probar los estilos en Electron Windows y sala real.

## Apartado Video (0.1.7)
- Nuevo apartado independiente en Ajustes con tarjetas adaptables: Cámara y fluidez, Equipo y gráficos, Calidad en partido, Interfaz y ventana. Estadio, Marcador y Sonido conservan sus apartados. Conexión y extrapolación se mantienen en Rendimiento y Juego.
- Modos de vista y controles nativos de Haxball, zoom local opcional con rueda (pasos de 10/20/30%), resolución 100/75/50/25%, FPS Monitor, 120/144/165/240/360/480 y Sin límite adaptativo. Se conserva el planificador y el protector de latencia. El modo Monitor es el sincronizado; no se deshabilita VSync de Chromium.
- Calidad independiente de texturas de cancha y estadio (alta/media/baja). Se conservan geometría, física, redes y efectos. Texturas en media y baja reducen su dimensión a 75% y 50%; la grada se precalcula y conserva la anterior mientras carga.
- Caché visual compacta opcional: cinco fotogramas de hinchada en lugar de ocho y menos variantes de texturas. No se modifican parámetros de recolección de memoria de V8.
- Tiempos de dibujo opcionales (promedio y máximo CPU reciente) del inicio del dibujo al final de la capa de presentación. No miden la GPU, el ping ni el input lag extremo a extremo.
- Prioridad de Windows normal / por encima de normal (reversible y limitada a los procesos T3A), mantener pantalla encendida, menús ligeros, GPU potente, motor gráfico y limpieza acotada de caché gráfica al reiniciar, con confirmación. No se borran credenciales, configuración ni clips.
- Valores de fábrica iguales a la edición estable: alta calidad, FPS Monitor, escala 100%, protección activa, prioridad normal. Las opciones nuevas que pueden alterar la experiencia están desactivadas.
- Trece pruebas de regresión, incluidas calidad, caché, prioridad simulada, guardado y limpieza segura. HTML y JavaScript comprobados estáticamente; el navegador local no pudo arrancar. Falta probar en Electron para Windows (rueda, prioridad, bloqueo de pantalla, limpieza real, FPS y visualización).
