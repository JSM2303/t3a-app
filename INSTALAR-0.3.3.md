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

## Prueba adicional: rec automática
Este ZIP acumula también la optimización de rendimiento anterior. En Recs verifica que «Guardar automáticamente los partidos en mi PC» esté activado.
1. Entra a una sala externa y, opcionalmente, en Recs introduce tipo, rival y horario y pulsa Guardar rival y horario localmente (no requiere webhook).
2. Pide que inicien un partido. No pulses Grabar. Comprueba que el botón de grabación esté activo; termina un partido y comprueba el archivo HBR2 en Documentos/T3A app/Recs y su reproducción en Replays.
3. Inicia otro partido, confirma la salida a mitad del partido y comprueba una segunda grabación con el texto parcial. Repite cerrando la ventana normalmente; el cierre espera hasta tres segundos para que termine el guardado.
4. Prueba arrancar una grabación manual antes de comenzar, desactivar la opción y jugar en un anfitrión propio con script. No debe duplicar la grabación.
5. Replays → selecciona el archivo → Enviar rec para editar rival/horario y compartir con los capitanes. No actives el envío automático si solo quieres copias locales. Las recs automáticas parciales se quedan en el PC.
6. Comprueba que los clips, controles, FPS y demás ajustes mantienen su comportamiento. La detección y el guardado se probaron con botones/descargas simuladas, no en una sala real de Windows: no publiques antes de completar esta prueba.

## Corrección de rec automática en salas públicas
La primera prueba real mostró que el grabador manual funcionaba, pero la grabación automática no se activaba. Esta revisión captura la referencia al botón nativo cuando Haxball lo construye y escucha las transiciones del estado del motor, incluso con el menú cerrado. Conserva el respaldo DOM y de avisos del chat.
- Instala la compilación nueva (cierra completamente la anterior primero); en Recs mantén marcada la opción de guardado automático.
- Entra a una sala pública antes del inicio de un partido. No pulses Grabar. Debe aparecer «REC · Grabación automática iniciada» y el indicador en rojo. En Recs, la línea de estado debe decir «Grabación automática activa».
- Termina el partido. Espera a que el estado indique «Rec automática guardada» y revisa la última grabación en Replays.
- Si falla, captura la línea de estado de Recs. No publiques hasta comprobarlo en Windows. Si el motor de la sala no permite iniciar una rec nativa o cambia su estructura, la función debe informar el problema en lugar de ocultarlo.

## Corrección del permiso interno
Si Recs mostraba «No se autorizó el inicio de la grabación local» con la opción marcada, esta revisión corrige las respuestas síncronas de Electron. No se debe marcar «Tengo autorización para compartir las grabaciones» para guardar localmente. Repite la prueba en una sala pública; confirma el indicador rojo, la aparición del archivo HBR2 y que sea reproducible.
