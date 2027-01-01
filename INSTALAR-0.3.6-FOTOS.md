# Activación de fotos del club — T3A 0.3.6

Este ZIP contiene sólo los archivos nuevos y modificados respecto de 0.3.5.
Extraer sobre el repositorio restaurado a 0.3.5. No reemplazar ni borrar datos/cronograma.json, secretos, scripts o flujo de cronograma, ni nada de RECS.

1. Crea un canal de texto dedicado (por ejemplo #fotos-t3a) en el Discord de T3A, visible para los miembros autorizados. El bot actual necesita Ver canal y Leer historial de mensajes. No necesita publicar mensajes ni administrar roles.
2. Fija al inicio este aviso y pide a los jugadores que lo lean antes de escribir el comando:

   **!foto TU_NICK**: al enviar este comando autorizas la publicación de ese nick y el enlace de tu avatar de Discord (puede incluir tu ID de Discord) en el repositorio público de T3A, para mostrarlo en la ficha que tenga ese nick en la app. El nick no verifica la identidad dentro de Haxball. No se publica el resto de tu mensaje, tu token ni tus datos de acceso. Puedes retirar la entrada actual con **!quitarfoto**; el historial público de GitHub, copias externas y cachés pueden conservar la información. No borres el mensaje de retirada ni edites mensajes de comandos antiguos; el registro se reconstruye del historial. Sólo escribe el comando para tu propio nick. Para actualizar el avatar o el nick, vuelve a usar !foto.

3. En Discord Developer Portal → Bot, comprueba que Message Content Intent está activo. No regeneres el token. Con modo desarrollador, copia el ID del nuevo canal.
4. En GitHub → Settings → Secrets and variables → Actions, crea el secret **DISCORD_FOTOS_CANAL** con ese ID (distinto al de cronograma). No cambies **DISCORD_BOT_TOKEN** ni **DISCORD_CRONOGRAMA_CANAL**. En Variables crea **T3A_FOTOS_PUBLICAS** con valor **si** únicamente cuando el aviso esté fijado y aceptes que el registro sea público.
5. Sube los archivos del ZIP a main, incluyendo la carpeta oculta .github. El flujo **Sincronizar fotos T3A** lee exclusivamente el canal de fotos en Discord y actualiza sólo datos/fotos.json. Se ejecuta cada 15 minutos aproximadamente (GitHub puede retrasarlo), o manualmente con Run workflow. Prueba !foto JSM, ejecuta el flujo y verifica la entrada en datos/fotos.json. Prueba también !quitarfoto y comprueba su retirada. El bot no contesta en el canal; revisa el resultado del workflow. No es un comando slash /foto.
6. Prueba la app con probar_app.bat; reiníciala tras sincronizar. En partida se refresca en las revisiones existentes de la app (hasta unos 10 minutos entre consultas, y puede haber caché de GitHub). Ajustes → Cancha → Fotos en la cancha debe estar activo. Modo competitivo conserva su comportamiento sin fotos.
7. Si funciona, ejecuta Armar → Run workflow como antes. No se ha desplegado ni compilado el instalador desde aquí.

El registro admite 200 nicks; no superes 5.000 mensajes en el canal. Si falla una sincronización, el flujo conserva el registro previo; no publiques un registro parcial. Evita usar el canal como chat general. Cambios de avatar requieren un nuevo !foto. El nombre debe coincidir exactamente con el de Haxball. El primer registro activo de un nick (ignorando mayúsculas) tiene prioridad; el administrador puede resolver conflictos coordinando una retirada. No uses los avatares como prueba de identidad.

Para detener el flujo, desactiva T3A_FOTOS_PUBLICAS. Para retirar todas las fotos actuales, desactiva primero el flujo y luego sustituye datos/fotos.json por {"version":1,"fotos":[]}; el historial no se borra. No hay que modificar cronograma ni RECS.
