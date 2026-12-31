# T3A 0.3.3 — prueba de rendimiento de futsal
Parche incremental sobre 0.3.2 Publicación Limpia. No contiene credenciales ni datos de cronograma.

1. En GitHub Desktop selecciona main, Fetch origin y Pull origin si aparece.
2. Extrae el ZIP sobre la raíz del repositorio local, reemplazando los archivos. Incluye la carpeta oculta .github.
3. Comprueba Changes y haz Commit to main, con el nombre "T3A 0.3.3 - Fluidez futsal". Push origin.
4. En GitHub Actions ejecuta "Compilar T3A 0.3.3 (sin publicar)" y descarga el instalador del artifact.
5. Compara con 0.3.2: misma sala, mapa, resolución, backend (por ejemplo, D3D11 sobre D3D12), límite FPS y ajustes visuales. Prueba cámara cercana y lejana, primero quieto y luego en juego con 14 jugadores. Observa FPS, tirones y respuesta de las teclas durante 60 s por vista. Comprueba una rec HBR2 y un clip.
6. Sólo si todo está correcto, ejecuta "Armar T3A app" para publicar.

El cambio reduce trabajo gráfico y asignaciones de CPU; no garantiza una cifra concreta de FPS. No cambia el ping ni la simulación del host.
