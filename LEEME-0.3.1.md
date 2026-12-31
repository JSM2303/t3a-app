# 0.3.1 — Discord
Base: 0.3.0 aprobada (relieve HD). No contiene grupos, Neon ni Render.
## Migración si copiaste la versión de grupos
Antes de extraer este ZIP sobre el repositorio, elimina exclusivamente:
- carpeta social/
- grupos-cliente.cjs, grupos-config.json, grupos-ui.js, grupos.css
- pruebas/grupos-031.cjs, pruebas/grupos-hosting.cjs, pruebas/grupos-ui-031.cjs
- render.yaml, LEEME-HOSTING-031.md

No elimines .git, .github, ajustes de usuario o archivos de replays. Extrae el ZIP en el repositorio, sobrescribe archivos, revisa cambios, commit y push. En GitHub Actions ejecuta Compilar T3A 0.3.1 (sin publicar), descarga el instalador del artifact y prueba antes de publicar.
## Discord: solo recs
Los anuncios de partidos se retiraron por decisión del usuario. Solo hace falta un webhook del canal #recs (Ajustes del servidor > Integraciones > Webhooks). Copia directamente la URL en Ajustes > Discord > Publicaciones T3A Bot > Recs > Guardar. Pulsa Probar. No pases la URL ni el token por chat o GitHub.
Desde cualquier sala, inicia y guarda la grabación de Haxball normalmente. La rec se guarda en Documentos/T3A app/Recs y el diálogo permite seleccionar Oficial, Amistoso o Entrenamiento para enviarla. Si no hay webhook se conserva la opción manual.
Para automatizar, estando dentro de una sala reconocida, abre Recs en el menú superior, confirma permiso para compartir las recs, selecciona el tipo y pulsa Activar envío al guardar. La autorización dura solo esa sala/sesión, no inicia grabaciones y no se activa en otras salas. Si T3A no detecta el código de la sala, utiliza el diálogo manual; la función de mejoras del juego debe estar habilitada para detectar la sala. Si el anfitrión propio ya envía automáticamente, no habilites otro envío. En pantalla completa, sal de pantalla completa o entra a Ajustes > Discord > Configurar envío de recs.
En las salas propias Ofis y Amis, sigue disponible Enviar rec al finalizar con victoria. Los cortes/reinicios se guardan localmente. El archivo debe tener cabecera HBR2 y no superar 10 MB; si falla el envío, queda guardado. Sin reintentos automáticos, revisa el canal antes de reenviar. Webhook cifrado en Windows. No se publica el enlace de la sala ni se anuncia el partido.
No se ha probado el envío real ni medido FPS/input lag en Windows. Las pruebas locales simulan el transporte y los eventos de descarga.

## Cronograma desde Discord
En el lobby, solamente fecha, horarios y rivales. Se conservan las salas recientes en la lista de salas original. El lobby no contiene un bucle de actualización: consulta GitHub al entrar y con el botón Actualizar, con límite de frecuencia.
1. En Discord Developer Portal crea o usa una aplicación de bot autorizada. En Bot activa Message Content Intent. Invita el bot al servidor con permiso Ver canal y Leer historial de mensajes, limitado al canal del cronograma. No requiere rol administrador ni iniciar el bot en tu PC.
2. En Discord activa modo desarrollador y copia el ID del canal del cronograma.
3. En GitHub > Settings > Secrets and variables > Actions > Secrets, crea DISCORD_BOT_TOKEN y DISCORD_CRONOGRAMA_CANAL (token del bot e ID del canal respectivamente). No coloques el token en el repositorio.
4. En la pestaña Variables de Actions crea T3A_CRONOGRAMA_PUBLICO con valor si. Esta variable autoriza sincronizar fecha, horarios y rivales al repositorio público. No se copian mensajes completos, reacciones ni menciones.
5. Actions > Sincronizar cronograma T3A > Run workflow. Después actualiza el lobby. Se programa cada 15 minutos, sujeto a las demoras y límites de GitHub Actions. No hace falta recompilar cada día.
6. El mensaje debe incluir CRONOGRAMA y líneas como 1️⃣ 22:00: AMIS/INTERNO o 2️⃣ 22:30: OFI VS EXILED. Los horarios se muestran tal como se escriben. Las fechas se interpretan según America/Santiago a partir de la última edición o publicación. No se publican enlaces ni claves y se evita trasladar texto libre no reconocido. Usa el canal solo para horarios públicos. No se trasladan roles o reacciones.
La primera sincronización real y visualización en el lobby fueron verificadas por el usuario. Los días sin actividad se reconocen por frases explícitas como HOY Y MAÑANA NADA DE ACTIVIDAD; el aviso dura hasta el día siguiente en hora chilena. Si no hay un cronograma vigente, se muestra esperando nuevo cronograma. No se vuelcan los textos del anuncio. Tras borrar el cronograma de prueba, ejecuta el workflow nuevamente para recuperar el aviso real. Los mensajes sin formato reconocido no se publican como partidos.
El cronograma ya fue verificado en Discord, GitHub y el lobby. Para probar esta revisión, compila la 0.3.1 sin publicar, crea el webhook solo para el canal de recs y prueba primero una grabación manual de una sala externa, luego activa el envío al guardar y verifica que aparezca el adjunto y se conserve la copia local. No se ha probado el envío real ni medido FPS en Windows.
