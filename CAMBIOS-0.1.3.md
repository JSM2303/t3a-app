# T3A app 0.1.3 – Presentación de partido

- Cancha original sin filtros, cambios de color ni viñeta.
- Sombras suaves bajo jugadores, pelota y figuras decorativas; textura reutilizada para reducir carga gráfica.
- Relieve óptico en las fichas y la pelota, compatible con camisetas y avatares.
- Arena T3A propia: tribunas facetadas de dos niveles, sectores rojo/azul, pasillos, barandas, iluminación y vallas del club. Sólo fuera del mapa y visible al alejar la cámara.
- Redes visuales con tejido de mayor detalle, profundidad y oscilación localizada durante el gol (si se reconoce la geometría del arco).
- Público y fotógrafos decorativos fuera de la cancha; se acercan en el festejo y vuelven a su lugar.
- Cartel de gol con marcador, color del equipo, goleador y asistencia si el servidor los anuncia.
- Presentación de victoria con resultado final, iluminación y confeti en el color del ganador.
- Ajustes de cancha independientes, opción de apagar pirotecnia y botones de prueba de gol/victoria.
- Incluye .gitignore para evitar subir node_modules o dist.
- Sin cambios en acceso por Discord, guardado de recs, bot, dependencias ni actualizador.

Alcance: efectos locales para las salas del Haxball oficial con las mejoras de T3A habilitadas. No son físicas nuevas ni cambian el partido. Los arcos no reconocidos y mapas sin espacio exterior visible pueden no mostrar las decoraciones. El registro del ganador depende de reconocer el anuncio visual original del juego; si no se reconoce, se conserva el original. El entrenamiento offline sigue usando su presentación anterior.

Validación: sintaxis JS, simulación de renderizado Canvas y eventos de gol/victoria. Pendiente de verificar en Electron real con una sala en Windows: gol de ambos colores, final por límite de goles y por tiempo, apagado manual, mapas usados por T3A y rendimiento.
