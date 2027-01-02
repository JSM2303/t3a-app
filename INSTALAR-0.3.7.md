# Prueba T3A 0.3.7

1. Cierra la aplicación. Guarda una copia de tu repositorio 0.3.6.
2. Extrae este ZIP sobre la raíz del repositorio, acepta reemplazar los archivos incluidos. No borres nada. No incluye datos del cronograma ni fotos del club.
3. Abre probar_app.bat (el archivo de prueba que ya tienes, sin cambios). Si prefieres GitHub, sube los cambios y ejecuta **Compilar T3A 0.3.7 (sin publicar)**. No uses Armar T3A app hasta verificar las pruebas reales.
4. Ajustes → Video → Verificar GPU. Prueba la recomendación y luego Sin límite adaptativo; si aparecen tirones, compara con Sin límites (objetivo 1100), 480 o monitor. Deja la calidad y escala que usabas.
5. Mide durante al menos 30 segundos en cada cámara, en el mismo mapa y sala, con la misma resolución, estadio y efectos. Compara FPS promedio, mínimos y tecla → próximo dibujo P95. No confundas dibujos con imágenes efectivamente presentadas.
6. En Perfiles, prueba Cambiar apodo o Avatar sin perfil local, Guarda y luego Usar perfil (esto recarga Haxball). Valida que el perfil exista, que el apodo se aplique y que la foto siga funcionando. No hace falta desvincular Discord.
7. Verifica que cronograma, fotos de Discord, RECS manuales y automáticas sigan como antes.

No se importó código de las aplicaciones ajenas. FPS Lite declara líneas finas y sugiere quitar el límite global del navegador, opción que previamente generó problemas de entrada en T3A; no se aplica. Performance-Plus es un RAR sólido no legible íntegramente en el entorno. No se ejecutaron extensiones ni se incluyeron sus archivos. El ASAR de CerviApp no permitió confirmar su implementación interna de rendimiento en los fragmentos legibles.

## Parche opcional: equipos modestos
Si ya tienes la 0.3.7 de prueba, extrae el ZIP de equipos modestos sobre la raíz del repositorio y acepta reemplazar solamente los archivos del parche. Mantén los datos sincronizados del club y la corrección del cronograma.
- Abre `probar_app.bat` o ejecuta **Compilar T3A 0.3.7 (sin publicar)** tras subir los cambios.
- Ajustes → Video → Equipo y gráficos → Modo equipos modestos. Está desactivado por defecto. Activa las mejoras de juego si las habías apagado; en ese caso vuelve a entrar a la sala.
- Para un PC con recursos limitados, compara el mismo mapa y cámara durante 60 segundos con el modo apagado y encendido. Si todavía hay tirones, elige Monitor o 120 FPS en Video. El objetivo es conservar fluidez, no generar un número alto a costa de la respuesta de la ficha.
- Verifica que se guarde una REC nativa durante un partido y que el cronograma y las fotos sigan visibles. Los clips de video y la repetición instantánea están disponibles nuevamente al desactivar el modo, pero no se recupera el búfer descartado.
- La escala de juego se restaura al desactivar el modo; si estás entrenando, vuelve a abrir Entrenar para aplicar el perfil.
- Las pruebas de código y simulación no equivalen a pruebas reales de FPS o latencia en hardware Windows.
