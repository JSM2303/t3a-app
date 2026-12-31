# T3A 0.2.8 — candidata de prueba, NO publicar todavía
Parche acumulativo de 0.2.7 corregida. No es un instalador. Conserva camisetas T3A y /colors, mismos recursos, red, física y calidad de la 0.2.7. No se toca la versión 0.2.7 publicada ni su ZIP.

## Compilación
1. Publicar y guardar primero el commit estable 0.2.7 si corresponde. Crear una rama de prueba 0.2.8 desde ese commit.
2. Extraer este ZIP en la raíz de t3a-app (incluida .github). Reemplazar archivos, no borrar recursos. Commit y push de la rama de prueba.
3. Actions → Compilar T3A 0.2.8 (sin publicar) → Run workflow → rama con 0.2.8. Si GitHub muestra el nombre antiguo en la lista, seleccionar el workflow native-preview.yml y la rama de prueba (en esa rama está actualizado).
4. Descargar T3A-0.2.8-Instalador y extraer T3A-app-Setup-0.2.8.exe. No disparar Armar T3A app ni crear tag v0.2.8 hasta aprobarla.

## Cambio y pruebas
- Primera apertura 0.2.8: el perfil actual pasa una sola vez a pisadas apagadas y suelo rasgado activado. Se pueden restaurar las pisadas desde Ajustes → Cancha; las dos opciones no funcionan simultáneamente. El modo competitivo apaga ambas.
- El rasgado ocurre únicamente en césped identificado (los mapas sin material reconocido no reciben el nuevo efecto). Cada jugador puede marcar una vez cada ocho segundos si se mueve; si permanece quieto, se teletransporta o hay entrada pendiente no se crea una marca en ese momento. La vida es de 2,3 segundos, con desvanecimiento final. El sprite se reutiliza y no se crea un bitmap de tamaño de cancha.
- Comparar mismos ajustes (FPS objetivo, resolución, calidad, sala, cámara, pantalla completa y Raw Input), 60 segundos de juego con movimiento: 0.2.7 con pisadas, 0.2.8 con rasgado, 0.2.8 con ambos apagados. Anotar mínimo/promedio/máximo de FPS y sensación de controles. Repetir en cámara cercana y panorámica, también con varios jugadores.
- Confirmar que el primer raspón no aparece antes de 8 s, que es tenue y que no se repite continuamente. Probar /colors y gol, cambio de cámara y reinicio. No modificar extrapolación para esta comparación.
- La reducción de trabajo decorativo y la prioridad de entrada son cambios comprobados con pruebas simuladas; la latencia física de teclado a pantalla, calidad visual final y FPS reales necesitan las mediciones de Windows. No se ha medido una mejora de FPS ni de latencia real.
