# T3A APP 0.3.0 — candidato completo
Código fuente completo de la app, sobre 0.2.9. No es un instalador Windows ni una publicación.

## Instalar los cambios
1. Conserva una copia de tu repositorio actual y de tus cambios locales.
2. Descomprime este ZIP fuera de tu repositorio. Copia su contenido a la raíz de t3a-app, incluyendo .github y .gitignore, sin borrar la carpeta .git original. Revisa los cambios de GitHub Desktop.
3. Commit y Push origin a main. En GitHub Actions selecciona **Compilar T3A 0.3.0 (sin publicar)** y ejecuta Run workflow. Descarga el artefacto T3A-0.3.0-Instalador sólo si todas las etapas pasan.
4. Prueba el instalador en Windows antes de publicar. No se ha publicado nada desde esta entrega.

## Pruebas antes de aprobar
- Jugar: lobby, escudo, enlace válido/inválido, recientes, selección y entrada por doble clic o botón.
- Perfiles, ajustes, crear sala con captcha, replays reales, clips, entrenamiento y retorno a Haxball.
- Comparar cámara cercana, media y lejana durante 60 s cada una, mismas opciones, resolución y mapa de 0.2.9.
- Comprobar movimiento, patada, transición menú/partido, Raw Input y estabilidad del teclado. Medir FPS y mínimos/tiempos de cuadro, no sólo máximos.
- La interfaz se probó con pruebas JS y el puente IPC simulado. No se dispuso de navegador ejecutable ni Windows para el render visual, instalación, FPS o input lag reales.

## Decisiones
- El fondo estático se muestra sólo en el lobby. No hay simulación ni temporizador de dibujo del lobby.
- Las estadísticas y salas son las reales, no los números de la maqueta.
- Invitar copia un enlace; no existe sistema de grupos sincronizados.
- Vista previa de sala ilustrativa; configuración del mapa/límites dentro de Haxball.
- El motor original, Raw Input y controles de partido no se modificaron. Los archivos base se mantienen.

## Repetición rápida del teclado (Windows)
- Ajustes → Controles → Respuesta del teclado (Windows). Consulta el estado, acepta el cambio temporal global y activa si quieres probarlo.
- Perfil inicial: aceptación 1 ms, inicio de repetición 150 ms, intervalo 30 ms, sin filtro de rebotes. Puedes ajustar los dos últimos dentro de sus límites.
- Esta función es de accesibilidad y afecta todo Windows, no solo Haxball. No reduce por sí sola el tiempo físico de una pulsación; si el juego usa estado de tecla o Raw Input, la repetición puede ser irrelevante. Compara pulsaciones cortas y mantenidas, cambios de dirección y disparos; restaura si notas teclas perdidas o peor respuesta.
- No hay modificación al iniciar T3A. Se guarda una copia de los valores antes de aplicar. Al cerrar completamente la app se intenta restaurarlos; tras un cierre forzado, conserva la copia y usa Restaurar configuración al volver. Si Windows ha cambiado por fuera de T3A, tendrás que confirmar una restauración explícita.
- Implementación propia mediante SystemParametersInfoW; no contiene el ejecutable FilterKeysSetter ni modifica permanentemente el registro. El auxiliar nativo termina tras cada consulta/cambio. No se ha comprobado la aplicación real del perfil en Windows ni su impacto sobre latencia/FPS. Prueba antes de publicar.
