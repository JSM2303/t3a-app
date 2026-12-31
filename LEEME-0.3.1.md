# 0.3.1 — Discord
Base: 0.3.0 aprobada (relieve HD). No contiene grupos, Neon ni Render.
## Migración si copiaste la versión de grupos
Antes de extraer este ZIP sobre el repositorio, elimina exclusivamente:
- carpeta social/
- grupos-cliente.cjs, grupos-config.json, grupos-ui.js, grupos.css
- pruebas/grupos-031.cjs, pruebas/grupos-hosting.cjs, pruebas/grupos-ui-031.cjs
- render.yaml, LEEME-HOSTING-031.md

No elimines .git, .github, ajustes de usuario o archivos de replays. Extrae el ZIP en el repositorio, sobrescribe archivos, revisa cambios, commit y push. En GitHub Actions ejecuta Compilar T3A 0.3.1 (sin publicar), descarga el instalador del artifact y prueba antes de publicar.
## Discord
En el servidor, crea webhooks de canales de texto #ofis, #amistosos y #recs (Ajustes del servidor > Integraciones > Webhooks), nombre T3A Bot y avatar del club. Copia cada URL directamente en Ajustes > Discord > Publicaciones T3A Bot > Guardar. Prueba cada uno. No pases los webhooks por chat ni los guardes en GitHub. Solo los hosts autorizados necesitan configurarlos. No se requieren servicios externos ni proceso de bot persistente. Son webhooks, no un bot de comandos.
En Crear sala (Ofis o Amis), elige si deseas anunciar el enlace o enviar la rec al terminar con victoria. Los enlaces privados no son publicados sin tu autorización; nunca se incluye la contraseña. Las grabaciones de cortes/reinicios se guardan localmente y se pueden enviar desde el diálogo. Grabaciones de más de 10 MB requieren publicación manual. Los envíos no se reintentan automáticamente; si se pierde la respuesta, revisa Discord antes de volver a enviar. Los webhooks se guardan cifrados localmente. Quitar un webhook lo elimina de la configuración local, no de Discord.
No se ha probado contra un servidor real ni medido FPS/input lag en Windows.

## Cronograma desde Discord
En el lobby, solamente fecha, horarios y rivales. Se conservan las salas recientes en la lista de salas original. El lobby no contiene un bucle de actualización: consulta GitHub al entrar y con el botón Actualizar, con límite de frecuencia.
1. En Discord Developer Portal crea o usa una aplicación de bot autorizada. En Bot activa Message Content Intent. Invita el bot al servidor con permiso Ver canal y Leer historial de mensajes, limitado al canal del cronograma. No requiere rol administrador ni iniciar el bot en tu PC.
2. En Discord activa modo desarrollador y copia el ID del canal del cronograma.
3. En GitHub > Settings > Secrets and variables > Actions > Secrets, crea DISCORD_BOT_TOKEN y DISCORD_CRONOGRAMA_CANAL (token del bot e ID del canal respectivamente). No coloques el token en el repositorio.
4. En la pestaña Variables de Actions crea T3A_CRONOGRAMA_PUBLICO con valor si. Esta variable autoriza sincronizar fecha, horarios y rivales al repositorio público. No se copian mensajes completos, reacciones ni menciones.
5. Actions > Sincronizar cronograma T3A > Run workflow. Después actualiza el lobby. Se programa cada 15 minutos, sujeto a las demoras y límites de GitHub Actions. No hace falta recompilar cada día.
6. El mensaje debe incluir CRONOGRAMA y líneas como 1️⃣ 22:00: AMIS/INTERNO o 2️⃣ 22:30: OFI VS EXILED. Los horarios se muestran tal como se escriben. Las fechas se interpretan según America/Santiago a partir de la última edición o publicación. No se publican enlaces ni claves y se evita trasladar texto libre no reconocido. Usa el canal solo para horarios públicos. No se trasladan roles o reacciones.
La prueba real requiere que el usuario configure el bot y efectúe la primera sincronización; no se ha medido aún FPS en Windows.
