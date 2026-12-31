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
