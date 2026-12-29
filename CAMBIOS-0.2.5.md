# T3A App 0.2.5 — Arcos 3D e hinchada viva

## Arcos y redes
- Diseño original con fibras diagonales en rombo, tubos con iluminación y volumen, color de los postes del mapa, faldones laterales y tensores en las esquinas.
- Malla elástica con impacto localizado, amplitud proporcional a la velocidad observada, propagación, retroceso y disipación progresiva. No se cambia la posición ni la colisión de la pelota o los postes.
- Las replays HBR2 mantienen la animación sincronizada con sus fotogramas, incluida la pausa, la velocidad y la búsqueda de jugadas.
- Se conserva el interruptor de redes en Estadio. En modo competitivo las redes decorativas siguen desactivadas.

## Hinchada
- Fichas con colores, contorno y salto en fases, destellos blancos de espectadores y banderas animadas.
- Recibimiento en los dos fondos con bengalas cálidas, nubes blancas y fuentes de chispas en los cuatro estadios, respetando las opciones de efectos, intensidad y ocupación.
- Se conserva el recorte exterior al campo y el presupuesto de efectos. Sin efectos adicionales en modo competitivo.

## Corrección de la red (r2)
- Profundidad basada en el fondo real del arco cuando el mapa proporciona segmentos reconocibles; fallback proporcional y respuesta al balón para mapas curvos o protegidos.
- El tejido se ajusta al radio completo del disco, se mantiene bajo tensión si queda en reposo y superpone hilos sólo sobre la pelota cuando presiona la malla. La física nativa y las posiciones del balón no se cambian.
- Sombra interior degradada, recortada al contorno de la red incluso durante la deformación.

## Optimización
- Cada red en reposo se rasteriza en un bitmap HD reutilizable por geometría; sólo el arco impactado se dibuja temporalmente con vectores. El entramado se calcula una vez.
- Se mantiene el fondo estático de las repeticiones cinematográficas ligeras para evitar incrementar su coste; las replays completas HBR2 sí animan la malla.

## Validación
- Pruebas del entramado, cache, deformación, fuerza, rebote, retorno a reposo, física intacta, mapas futsal y una grabación HBR2 real generada.
- Diseño inspeccionado con render de Canvas local; queda pendiente la comprobación en Windows durante partidos de salas reales.
