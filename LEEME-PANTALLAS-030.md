# T3A APP 0.3.0 — actualización de pantallas
Incluye lobby anterior, perfil con carta y camisetas, rendimiento, centro de entrenamiento y biblioteca de replays rediseñada. Escudo original: recursos/logo.png. El fondo de estadio es una imagen estática.
- Estadísticas, historial y camisetas proceden de la configuración y registros locales.
- El gráfico estima 1000/FPS por muestra, no frametime exacto ni input lag.
- Los replays muestran miniatura y resultado cuando se analizan. Los archivos de clips no contienen un vínculo fiable a un partido, por lo que se muestran en su biblioteca independiente.
- Se mantiene el teclado Windows opcional de la entrega anterior, Raw Input y la configuración del motor. No se modificó la física ni el dibujador de partidas; únicamente se añade la copia de hasta 60 muestras FPS al diagnóstico.
- Pruebas Node ejecutadas en Linux. Validación visual Electron/Windows y medición de FPS/input en el equipo pendientes.
- Compilar: copiar los archivos al proyecto, revisar cambios en GitHub Desktop, commit y push; ejecutar Actions → Compilar T3A 0.3.0 (sin publicar), rama main. Descargar artifact de instalador y probar antes de publicar.

## Revisión visual de fichas y escala
- Las fichas de camisetas de los menús usan un lienzo 3×, bisel y relieve estáticos; conservan los colores y ángulo de la camiseta seleccionada. Se mide la letra y se recorta dentro del círculo.
- Escala de los contenidos de menús al 90 % para ventanas de escritorio; no se modifica el zoom de la cancha ni el de la reproducción de replays. En ventanas pequeñas se conserva la escala original para mantener la legibilidad.
- Sin cambios en el dibujador de partidas, la física, la configuración de FPS, Raw Input ni el teclado.
- Comprobar en Windows después de compilar: aspecto de perfil y otros menús, rendimiento e input.
