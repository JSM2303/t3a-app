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
## Grabación continua por sala
- Desde el primer partido, se conserva un único HBR2 aunque haya victorias, cortes o reinicios. El usuario lo finaliza con Guardar rec o al salir; al cerrarse el host se intenta finalizar antes de perder la conexión, con respaldo de la interfaz.
- Si se corta manualmente, no se vuelve a iniciar automáticamente en la misma sala. En un anfitrión propio con script, !rec corta (y otro !rec inicia) y cerrar el anfitrión guarda. Se conserva el límite de seguridad del anfitrión (100 minutos de grabación, división local si se alcanza).
- La descarga local abre el mismo panel de envío de recs; si se autorizó el envío automático y el rol sigue confirmado, se comparte directamente. Una eventual copia parcial se identifica como tal. Un archivo puede contener varios partidos.
- El envío automático se verifica en el proceso principal con los dos roles de capitanes de Discord (al activar y al enviar); si falla la comprobación, no se publica y queda la copia local. La autorización es específica de una sala; ninguna clave o webhook se distribuye en el ZIP. El rol de acceso Primer Equipo sigue intacto.
- Se conserva la corrección del permiso IPC, con una sola respuesta por solicitud. No se añaden tareas por cuadro ni se modifican los FPS/controles/clips.
- Validación: pruebas simuladas de sala, cierre y roles; falta probar la grabación y desconexión real en Windows. Un cierre brusco del proceso o una desconexión que destruya el grabador antes de guardarlo puede perder datos.
