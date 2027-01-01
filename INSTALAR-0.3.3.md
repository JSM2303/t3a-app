# T3A 0.3.3 — prueba de rendimiento de futsal
Revisión acumulativa de 0.3.3: sirve sobre 0.3.2 Publicación Limpia o sobre el ZIP anterior 0.3.3 Futsal. No cambia la versión numerada. No contiene credenciales ni datos de cronograma.

1. En GitHub Desktop selecciona main, Fetch origin y Pull origin si aparece.
2. Extrae el ZIP sobre la raíz del repositorio local, reemplazando los archivos. Incluye la carpeta oculta .github.
3. Comprueba Changes y haz Commit to main, con el nombre "T3A 0.3.3 - Render optimizado". Push origin.
4. En GitHub Actions ejecuta "Compilar T3A 0.3.3 (sin publicar)" y descarga el instalador del artifact.
5. Compara con 0.3.2: misma sala, mapa, resolución, backend (por ejemplo, D3D11 sobre D3D12), límite FPS y ajustes visuales. Prueba cámara cercana y lejana, primero quieto y luego en juego con 14 jugadores. Observa FPS, tirones y respuesta de las teclas durante 60 s por vista. Comprueba una rec HBR2 y un clip.
6. Sólo si todo está correcto, ejecuta "Armar T3A app" para publicar.

En Ajustes → Cancha → Superficie futsal, puedes seleccionar Césped T3A. Se conserva la selección previa por defecto; sólo se aplica a mapas con pista nativa o identificada por el trazo, no a mapas sin fondo ni a superficies de diseño especial que no usen ese relleno.
Mantén el mismo backend y calidad al comparar. Primero compara con cemento para aislar el render; luego prueba el césped opcional. En el monitor revisa superficie de caché, transferencias y píxeles transferidos durante intervalos iguales (contadores acumulados), FPS y respuesta. Las pruebas de geometría simulada obtuvieron 27% y 44% menos píxeles transferidos por recomposición en dos zooms, no equivalen a aumento de FPS medido.
Si se observan costuras, parpadeos o caídas, guarda la captura. Para el diagnóstico A/B existe la variable de entorno T3A_AB_DIBUJO=original antes de iniciar la aplicación desde una terminal; cierra todas las instancias primero. Sin esa variable se usa la ruta optimizada. No publiques hasta validar aspecto, recs y clips en Windows.

El cambio reduce trabajo gráfico y asignaciones de CPU; no garantiza una cifra concreta de FPS. No cambia el ping ni la simulación del host.

## Prueba adicional: grabación por sesión
1. En Recs, mantén activada la grabación local automática. Entra a una sala externa antes de un partido; no pulses Grabar. Comprueba que el botón se ponga rojo.
2. Detén el partido, empieza otro y termina con victoria. Debe seguir rojo, sin generar archivos intermedios. Pulsa Guardar rec: debe aparecer el panel de envío y un HBR2 local reproducible. Comprueba que no se reactive solo en la misma sala.
3. Repite en otra sala, primero saliendo normalmente y luego haciendo que se cierre el host. Debe intentar guardar y abrir el panel. Comprueba que la copia aparece en Replays y se reproduce (la desconexión real puede destruir el grabador antes del guardado).
4. Comprueba con una cuenta del Primer Equipo sin los roles de capitán que el envío automático esté bloqueado. Con una cuenta que tenga uno de los dos roles de capitán y un webhook local configurado, completa rival y horario, marca autorización y activa el envío. Al cortar o cerrar la sala, comprueba una sola publicación y la copia local.
5. Prueba desactivar el envío antes de guardar, simular falta de red y repetir en otro host sin activar el envío: no debe publicarse nada automáticamente. La rec debe quedar disponible localmente.
6. Si usas el anfitrión T3A con script, prueba dos partidos, !rec y cierre del anfitrión. Se conserva el límite de seguridad de 100 minutos de su grabador (rotación local, sin envío automático por rotación).
7. Comprueba controles, clips y FPS. No publiques antes de validar en Windows. Conserva las grabaciones y la configuración local; no compartas el webhook con otros usuarios.
