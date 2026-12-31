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
