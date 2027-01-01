# T3A 0.3.4 · Cámara HD
## Rendimiento
- Reutilización de la capa estática a resolución de salida. En vistas lejanas se conserva la ruta anterior; en cercanas reutiliza fondo con desplazamientos fraccionales 1:1 y reserva ampliada, dibujando los segmentos vectoriales a la posición exacta. El filtro de muestreo puede producir una diferencia sutil en la textura del fondo mientras se mueve la cámara. Cuando se detiene se reconstruye en la fase exacta, si hay margen de entrada.
- Reparado el bloqueo de caché cuando la cámara se detiene en una fase fraccional diferente. El diagnóstico añade reutilizaciones subpíxel y reanclajes.
- Reutilización de Path2D para los segmentos estáticos si la rutina nativa es compatible. Se rasterizan con la cámara actual y al tamaño original.
- Menos reconstrucciones: caché acotada, espera breve al cambiar mapa/zoom, y aplazamiento cuando hay entrada pendiente. Se conserva el dibujo nativo ante operaciones incompatibles.
- En equipos con al menos 8 GiB de RAM, configuración de semiespacio joven de V8 de hasta 32 MiB; se conserva el arranque seguro.
## Continuidad
- Misma resolución seleccionada, materiales, estadio, luces, avatares, físicas, controles y sincronización. Sin reducción automática de calidad ni flags globales agresivos de V-Sync.
- Conserva las grabaciones continuas de 0.3.3, clips y reglas de envío autorizado a Discord.
## Validación
- Pruebas automatizadas de caché y regresiones; falta la comprobación visual y de rendimiento en Windows con la RTX 3050. Meta: 800 FPS dibujados, no garantía.
