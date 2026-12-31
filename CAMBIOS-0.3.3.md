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
