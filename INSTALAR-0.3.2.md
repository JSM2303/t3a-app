# T3A APP 0.3.2 — parche incremental
Base: T3A 0.3.1 con cronograma y recs con rival y horario.
1. GitHub Desktop: Fetch origin y Pull origin si aparece.
2. Extrae este ZIP en la raíz de t3a-app, aceptando reemplazar archivos. No borres .git, datos/cronograma.json, ajustes ni tus recs.
3. Commit y Push origin. En GitHub Actions, ejecuta **Compilar T3A 0.3.2 (sin publicar)**. Descarga el instalador de la compilación.
4. Prueba en Windows antes de publicar. El webhook existente, acceso por rol y cronograma se conservan.
## Verificación
- En una sala de prueba, compara 0.3.1 y 0.3.2 con los mismos ajustes, misma sala y monitor. Comprueba flechas, diagonales, patear, soltar teclas, cambiar el foco, escribir en el chat y volver al partido.
- Prueba FPS Monitor, 480, 1100 y Sin límite adaptativo. En Ajustes → Rendimiento, inicia el monitor tras jugar; observa espera del teclado P95/máx., FPS, ping P95 y picos. El tiempo DOM no es el retardo físico hasta pantalla.
- Para probar la red, juega al menos 30 segundos en una misma sala. Guarda referencia A en Rendimiento → Diagnóstico y conexión. Cambia el modo, sal y vuelve a entrar en esa misma sala; juega otros 30 segundos y compara. Si no conecta, vuelve a Automática. No se cambia la ruta automáticamente.
- En Video prueba DirectX 11 primero. Si cambias el motor, reinicia y verifica GPU detectada; Vulkan y D3D11 sobre D3D12 son experimentales. Prueba prioridad alta sólo si lo necesitas; vuelve a Normal si empeoran los tirones o el audio.
- En Rendimiento → Encontrar el mejor rendimiento, inicia una prueba dentro de una sala, juega 30–60 s con el teclado y vuelve a Ver resultado. Repite con otra configuración en la misma cancha/jugadores y compara. Conserva escala, calidad, efectos y condiciones al comparar motores. Los resultados quedan en el perfil local.
- Comprueba cronograma y subida de recs, perfiles y acceso Discord. Si algo falla, reinstala la versión pública 0.3.1; no publiques la 0.3.2 todavía.
- Para cámara cercana, mantén «Optimizar cámara cercana» y «Priorizar latencia» activados. Compara el mismo zoom con el nuevo ajuste apagado/encendido, durante 30–60 s, con movimientos, giros y patadas. En Rendimiento revisa también «Tecla → próximo dibujo P95 / máx.» (no equivale a latencia física).
## Probar el ping frente a Fluxball
1. Entra al mismo host con T3A y Fluxball por separado, misma red y sin VPN diferente. En T3A selecciona Automática y FPS Monitor, juega 30–60 s. Abre Diagnóstico y conexión y guarda referencia A.
2. Repite con 1100 FPS, sin cambiar red ni gráficos. Compara RTT y ping, y mira «Última prueba de reducción».
3. En caso de RTT alto, prueba Sólo IPv4, Red principal y luego IPv4 + red principal (sal y vuelve a entrar para cada modo). Conserva el que mida mejor y vuelva a conectar; si falla, vuelve a Automática. Algunas rutas pueden no estar disponibles.
4. No se verificó el resultado en Windows ni la conectividad real con Fluxball; no publiques hasta probar.

## Auditoría de latencia + DirectX 12
Sigue también AUDITORIA-LATENCIA-032.md para las pruebas A/B, el nuevo modo experimental DirectX 12 Graphite y los criterios de comparación. Raw Input queda apagado por defecto; se prueba opcionalmente. FPS Monitor conserva el reloj original también en modo competitivo. No publicar hasta medir en Windows.
