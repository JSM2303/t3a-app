# T3A 0.2.7 — candidata a publicación
Parche acumulativo de 0.2.6 (código fuente, no instalador). Es una versión interna 0.2.7 sin sufijo; no se ha publicado. Mantener los archivos y recursos ya existentes del repositorio.

## Cambios
- Sólo en la ruta de patrón original de césped cercano (cobertura >= 60%): se congela el mismo mosaico periódico pequeño en un ImageBitmap con superficie opaca. No es la copia directa de pantalla descartada en 0.2.6. Misma geometría, fase, dimensiones del mosaico, resolución y filtro del patrón. Si falla la transferencia o el patrón, usa el canvas anterior. La caché de mosaicos sigue limitada; los recursos inmutables descartados se liberan por el recolector cuando ya no hay referencias.
- En el estadio, con al menos 35% del área central omitible, se recorta la rasterización de la caché completa a las mismas franjas que ya dibujaba 0.2.6, con margen de 2 px. Las regiones finales de salida no cambian. Se evita reconstruir la caché cuando todos los efectos se encuentran fuera de la vista y no cambian la textura de hinchada, el festejo ni la geometría. No se aplica esa omisión de efectos a Monumental (su capa de efectos se reescala). Se conserva el fallback.
- No se reactiva el blit directo del césped, ni arcos unidos, ni las superficies de franjas compactas descartadas, ni presentación GPU→GPU. Raw Input, planificador, controles oficiales, físicas, recursos, identidad de instalación y actualización siguen intactos.
- Los contadores internos se conservan; sin nuevos interruptores visibles.

## Camisetas
- Las nuevas salas de T3A se inicializan una sola vez con las camisetas crema y rival oscura. Los admins conservan el comando oficial /colors y !t3a donde ya existía. Los perfiles existentes conservan su elección de camisetas; las camisetas locales son un respaldo para el color original sin personalizar.
- Ajustes → Juego → Colores de los equipos debe estar activado para ver los colores de sala. En salas externas, si un comando elige exactamente el color original antes de que se observe cualquier cambio, el cliente no puede distinguirlo del color original.
- Probar como admin: /colors red 0 FFFFFF 00AA44; /colors blue 60 FFFFFF 1122AA FFFFFF; comprobar jugadores y marcador en vivo; reiniciar partido, volver a cambiar, y crear una sala nueva para verificar los colores predeterminados.

## Instalar para probar sin publicar
1. Guardar un commit de respaldo de la 0.2.6 publicada. Preferiblemente usar una rama de prueba derivada de esa versión, para que main siga estable.
2. Extraer este ZIP en la raíz del repositorio t3a-app, reemplazando los archivos incluidos. No sustituir la carpeta del proyecto ni borrar los recursos. Incluye la carpeta oculta .github.
3. GitHub Desktop: commit y push de la rama de prueba (o main si se usa ese flujo).
4. Actions → Compilar T3A 0.2.7 (sin publicar) → Run workflow → seleccionar la rama con el commit 0.2.7. Descargar el artefacto T3A-0.2.7-Instalador y extraer el EXE T3A-app-Setup-0.2.7.exe.
5. No usar “Armar T3A app” ni crear el tag v0.2.7 hasta que se apruebe el rendimiento.

## Comparación
- Objetivo FPS 1100, calidad alta, escala 100%, misma cancha, cámara, resolución y modo pantalla completa/ventana que para 0.2.6. Raw Input activo, sin cambiar ajustes de apariencia.
- 60 segundos de movimiento y tiros en cámara cercana; descartar los primeros segundos de carga. Repetir en intermedia y lejana. Mirar FPS dibujados actuales y mínimo/promedio/máximo del partido; anotar sensación de respuesta, microtirones y aspecto visual de césped, redes y grada.
- Probar gol (efectos), presión de pelota contra red, cambio de zoom, espejo si se usa, chat y cambio de foco.
- Si no mejora o aparecen artefactos, no publicar. Reinstalar 0.2.6 desde la versión estable y conservar los perfiles (no borrar datos de la app).

## Validación
Pruebas automatizadas JS en base 0.2.5 con parche acumulativo, simulaciones de mosaico, fallback y recorte, no mediciones de GPU real. El instalador y el rendimiento en Windows RTX 3050 requieren la prueba del usuario. No se garantiza incremento de FPS ni equivalencia píxel a píxel.
