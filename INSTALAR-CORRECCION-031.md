# Actualización incremental 0.3.1 (sobre la versión Cronograma ya probada)
1. En GitHub Desktop, Fetch origin y Pull origin antes de copiar (GitHub Actions actualiza datos/cronograma.json).
2. Extrae este ZIP en la raíz de t3a-app, manteniendo las carpetas scripts y pruebas, y sobrescribe solo estos archivos. No modifica datos/cronograma.json, .git, .github, el motor ni el input.
3. Revisa los cambios, Commit to main y Push origin.
4. Borra en Discord solo tu mensaje temporal de prueba (conserva el anuncio de descanso). Ejecuta Sincronizar cronograma T3A. En datos/cronograma.json debe verse estado sin_actividad y hasta 2027-01-01 para el aviso del 31/12/2026.
5. Ejecuta Compilar T3A 0.3.1 (sin publicar). Descarga el instalador e instala la nueva compilación. Al entrar al lobby o actualizar, debe aparecer No hay actividad programada para hoy.
6. Para los anuncios y recs reales, sigue el apartado Discord de LEEME-0.3.1.md. No compartas credenciales. Realiza las pruebas con canales y partidas de prueba autorizados.

49 scripts de pruebas locales ejecutados correctamente. Envíos de Discord simulados; prueba real de webhooks y FPS/input lag en Windows pendiente. Sin cambios a binarios o motor.
