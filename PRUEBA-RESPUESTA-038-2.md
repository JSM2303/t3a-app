# Prueba 0.3.8 — respuesta 2 (no publicar todavía)

Base: versión 0.3.7 con Prueba-Respuesta anterior. Este ZIP sustituye únicamente capa_sala.js y monitor.js, incorpora prueba automatizada y este documento. Mantiene el número visible 0.3.7.

- Un cambio de control confirmado puede solicitar prioridad incluso durante una reducción leve, siempre dentro de la cuota reducida y de la reserva del monitor.
- En Sin límite adaptativo / objetivo 1100, se permite salir de una reducción leve después de 60 ms y tres entregas confirmadas de menos de 4 ms separadas por al menos 8 ms, únicamente con cadencia estable y sin reducción por carga o red. No acorta el freno grave: se conservan 120 ms sin extras y al menos 220 ms de reducción.
- Se conservan el FPS objetivo, margen de render, cuadros nativos, resolución, calidad gráfica, presentación GPU, física, extrapolación, red, cronograma, RECS, fotos de Discord y perfiles.
- En el monitor detallado aparece Prioridad de dibujo: dibujos ejecutados mediante prioridad, solicitudes, solicitudes sin margen al momento del evento y recuperaciones leves. Son contadores acumulados, no latencia física de pantalla.

## Comprobación
Guarda copias de capa_sala.js y monitor.js de la prueba anterior; extrae el ZIP sobre el repositorio y ejecuta probar_app.bat. Mantén sala, cámara, mapa, resolución, perfil Alto, FPS adaptativo y extrapolación iguales. Juega 60 segundos, moviendo la ficha y pateando; repite tres veces si es posible.

Referencia de la última captura: 743 FPS promedio (673–799), espera de teclado P95 2.5 ms, tecla→entrega nativa 2.6 ms, entrega→dibujo 6.2 ms, tecla→próximo dibujo 7 ms, 7 intervenciones protectoras y ping 19 ms. Los percentiles no son aditivos. El tiempo medido es hasta el dibujo del cliente, no hasta la pantalla.

Compara cada valor y sensación de control. Los tests de software simulan colas y protecciones, no prueban tiempos reales en Windows. Si los FPS caen significativamente de forma repetible o aparecen tirones, restaura los dos archivos anteriores. No publiques hasta comparar.
