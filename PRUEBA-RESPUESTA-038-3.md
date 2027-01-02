# T3A 0.3.8 — prueba 3 experimental (no publicar)

Base: 0.3.7 con Prueba-Respuesta-2. Sobre esa carpeta extraer este ZIP.
Cerrar T3A por completo antes de cada inicio (también la bandeja).

- Control A: ejecutar probar_app.bat (cola experimental OFF).
- Prueba B: ejecutar probar_respuesta_3.bat (cola experimental ON).
- Cerrar entre ambos; no requiere compilar. Mismo mapa, cámara, pantalla completa, resolución, FPS adaptativo, calidad alta, sala y extrapolación. Mantener las demás configuraciones, jugar al menos 60 s con cambios de dirección y patadas. Repetir cada variante al menos tres veces si es posible.
- En Ajustes > Rendimiento > monitor detallado, comprobar Cola de entrada experimental: Activa, tareas ejecutadas/solicitadas, promociones, fallos. Si dice Fallback normal, la API no está disponible o falló y no se puede atribuir una diferencia al experimento.
- La cola opcional de trabajo de dibujo extra usa una única tarea de prioridad background, que se promueve a user-blocking después de un control real confirmado. No se genera ninguna tecla, no se cambia la predicción, física, red, FPS objetivo, cuota de dibujos ni protección de entrada. Los cuadros nativos no pasan por la cola. Las tareas obsoletas se invalidan y cancelan; fallback al método conocido si no funciona. La app instalada no activa esta opción experimental.
- Mantener el modo normal si se pierde rendimiento de forma repetible, hay saltos de imagen o la respuesta no mejora. No se requiere restaurar archivos: volver a probar_app.bat (sin variable experimental). No publicar todavía.
- Referencia de Prueba 2: 791 FPS promedio (665–975), P95/máx. teclado 4.2/9.9 ms, P95/máx. tecla→dibujo 7.4/10.4 ms, entrega→dibujo P95 4.2 ms, ping 19 ms. Objetivo de investigación: aproximar las métricas internas a 3 ms. No es garantía de latencia máxima ni de presentación física. En 144 Hz el periodo de pantalla es 6.94 ms; los FPS dibujados no miden la latencia de pantalla. Los percentiles no se suman.
