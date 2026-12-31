# T3A 0.3.1 – despliegue gratuito de prueba
Esta actualización de hosting complementa la 0.3.1 aprobada. No cambia la física ni el motor gráfico ni los controles. El endpoint todavía no ha sido creado.
## 1. Subir cambios a GitHub
Copiar el contenido de este parche a la raíz del repositorio T3A actual, conservando las carpetas. No incluir contraseñas ni tokens. Commit y push; no crear un tag de release todavía.
## 2. Neon
Crear una cuenta y un proyecto en el plan Free dedicado a T3A. Elegir una región cercana a Render. Abrir Connect y copiar la cadena de conexión Postgres (preferir conexión directa, no pooled). La tabla t3a_social_estado se crea automáticamente. Guardar la cadena sólo como DATABASE_URL en Render, no en GitHub, la app, capturas de pantalla ni mensajes públicos.
## 3. Render
Crear un Web Service (Free) desde el repositorio T3A. Se puede usar el Blueprint render.yaml o configurar manualmente:
- Root Directory: social
- Runtime: Node
- Build command: npm install --omit=dev --no-audit --no-fund
- Start command: npm start
- Health Check Path: /health
- Variables de entorno: HOST=0.0.0.0, T3A_REQUERIR_BD=1, DATABASE_URL (secreto Neon).
- Plan: Free; sin disco ni complementos de pago; un único servicio; evitar despliegues durante partidas de grupo.
El endpoint HTTPS será la URL real asignada por Render. Confirmar /health devuelve {"ok":true}. Render gratuito duerme después de 15 min sin tráfico, puede demorar ~1 min al despertar y no garantiza disponibilidad 24/7. Nunca guardar datos en su disco efímero; Neon guarda las solicitudes y amistades. Los grupos y mensajes de la sesión permanecen en memoria y se pierden si el servidor reinicia, por diseño. Usar dentro de cuotas de los dos servicios.
## 4. Conectar app
Escribir la URL HTTPS real en grupos-config.json en la raíz del repositorio (sólo URL pública, sin /social ni secretos).
Compilar con GitHub Actions de prueba (sin publicar), probar con dos cuentas de Discord autorizadas. Si ya tienes una copia local de tu código: en PowerShell, $env:T3A_GRUPOS_URL="https://URL-REAL" antes de npm start; luego vuelve a compilar el instalador configurado para todos.
El cliente espera al servidor antes de abrir el permiso de Discord; no sondea mientras el usuario está desconectado.
## 5. Voz
El servidor sólo señaliza WebRTC, no retransmite audio. STUN es gratuito; si falla la conexión entre redes NAT restrictivas, hará falta TURN. No se incluye un servicio TURN externo ni se garantiza voz en toda red. Probar entre redes distintas. No publicar hasta verificar FPS, latencia del teclado, invitaciones, persistencia después de reiniciar y voz.
## Validación
Se prueban las operaciones de servicio, simulación de persistencia Postgres y arranque en frío, sin base de datos real. La instalación del paquete pg y la conexión real se verifican en el despliegue.
