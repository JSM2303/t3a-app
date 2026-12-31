# T3A 0.3.1 — solo recs
Para la 0.3.1 con el cronograma y Solo Recs ya instalados.
1. GitHub Desktop: Fetch origin y, si aparece, Pull origin.
2. Extrae este ZIP en la raíz de t3a-app manteniendo sus carpetas. No borres datos/cronograma.json ni .git; el cronograma sigue intacto.
3. Commit to main y Push origin.
4. Compilar T3A 0.3.1 (sin publicar), rama main. Instala el artefacto.
5. Conserva el webhook existente: no necesitas crear otro ni volver a configurar el cronograma. No compartas la URL.
6. En una sala externa, empieza y guarda una grabación como siempre. Escribe el rival y el horario (se propone la hora local, editable) y selecciona el tipo para enviarla desde el diálogo. Solo guardarla no requiere datos. Para el envío automático en esa sala, antes de guardar, abre Recs (barra superior), elige tipo, rival y horario, confirma permiso y activa. Si cambia el partido, desactiva y vuelve a configurar. Para salas propias que envían al finalizar, indica rival y horario antes de crear la sala. No se inicia la grabación automáticamente. Si la sala no se reconoce, usa el envío manual.
7. Comprueba el archivo .hbr2 en Discord y la copia local. Los anuncios se retiraron; no hay que crear webhooks de ofis ni amistosos.
Las pruebas locales simulan transporte y eventos. El usuario confirmó la conexión y la versión anterior de recs; quedan por comprobar los nuevos campos en Discord real y el rendimiento en Windows.
