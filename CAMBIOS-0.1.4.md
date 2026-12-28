# T3A app 0.1.4 – Arcos y goleadores

- Se oculta el contorno negro original de los arcos cuando se reconoce su geometría y la red T3A está activa. Se conserva la malla, sus animaciones, los postes y la física original.
- La red también se dibuja en la repetición integrada; si no se reconoce el arco se mantiene el dibujo original.
- Tarjeta de gol ampliada, nombre del goleador, avatar/camiseta reales del renderizador y goles anotados en el partido. Si no se puede recuperar el avatar se muestra un guion.
- El contador se reinicia en cada partido, ignora autogoles y no atribuye goles sin un anuncio de la sala. Si se entra a un partido iniciado o faltan anuncios, se muestran los goles registrados, no un total inventado.
- Se mantienen la cancha, sombras, luces, público, grabaciones y configuración de la 0.1.3.
- Código listo para compilar; no incluye node_modules ni dist.

Corrección posterior:
- La tarjeta también se muestra en un autogol con el nombre y avatar del autor, la etiqueta AUTOGOL y sus goles a favor acumulados (sin sumar el autogol).
- El anfitrión actualiza el equipo del último toque si el mismo jugador pasa de rojo a azul o viceversa y toca de nuevo la pelota. Evita anunciar autogoles incorrectos por un equipo anterior.
- La versión interna se mantiene en 0.1.4 para sustituir la compilación de pruebas.

Validación local: sintaxis y pruebas simuladas de segmentos, avatar y registro de goleadores. Pendiente verificar con Electron en Windows y los mapas reales de T3A.

## Pasto y arena (ampliación)
- Ajustes → Mientras jugás: «Pasto realista», apagado por defecto. Textura de fibras original, cacheada, con franjas verticales de corte; sólo cambia el relleno de césped del mapa y conserva las marcas originales.
- Ajustes → Estadio: Arena T3A ampliada, tres niveles, multitud en rojo/blanco/negro, banderas con identidad T3A, confeti decorativo y carteles propios. «Bengalas de las tribunas» permite apagar las luces ambientales por separado.
- No se cambian la física, mapas, red, avatar, celebraciones, conteo de goles, bot, guardado de recs ni dependencias. El entrenamiento offline mantiene su renderer anterior.
- La nueva textura se utiliza sólo en superficies de tipo pasto reconocidas; los demás mapas conservan su superficie original.
- Probado localmente con Canvas simulado: conmutación del pasto, líneas de mapa, mapa protegido, hockey, render de la arena y goles consecutivos/autogoles. Pendiente verificar en Electron/Windows con el juego conectado y medir FPS reales.
