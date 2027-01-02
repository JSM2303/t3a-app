# T3A 0.3.8 — prueba 4 experimental, no publicar

Base: 0.3.7 con Prueba-Respuesta-3. Extraer este ZIP sobre esa carpeta.
Cerrar T3A por completo antes de iniciar, incluida bandeja.

Control: probar_app.bat. Experimento: probar_respuesta_4.bat.
La cola background de prueba 3 queda desactivada durante la prueba 4.

Después de un control real confirmado con menos de 4 ms de espera, se intenta adelantar el siguiente dibujo pendiente mediante una microtarea (al terminar la pila JS, no en línea con el controlador). Máximo una solicitud por refresco, sólo en modo adaptativo o 1100. Se mantiene la tarea ordinaria como salida segura, ambas comparten identificador; nunca pueden ejecutar el mismo dibujo dos veces. Se respeta la cuota y margen existentes, no se modifica el refresco nativo, y se cede si hay entrada pendiente, falta margen o el navegador falla. Sin cambio en recepción, envío de controles, física, extrapolación, red, calidad gráfica, cronograma, recs, perfiles o fotos. La vía experimental no se activa al publicar.

En Ajustes > Rendimiento > monitor detallado, verificar Dibujo inmediato experimental: Activo, ejecutados/solicitudes, cedidos, caducados. Un resultado 0 ejecutados o No compatible no permite atribuir diferencias a esta vía.
Comparar en la MISMA sala (preferiblemente host propio), cámara, mapa, resolución, configuración, calidad alta y FPS adaptativo. Jugar 60 s con movimiento; repetir si es posible. Comparar con probar_app.bat. Referencia actual: 759 FPS promedio (142–897), teclado P95/máx. 2.6/3.8 ms, tecla→entrega 2.7 ms P95, entrega→dibujo 6.8 ms P95, tecla→dibujo 7.8 ms P95. La nueva vía busca reducir la última etapa, no cambiar la primera; no garantiza 3 ms máximos ni física de pantalla (144 Hz equivale a 6.94 ms por refresco). Las simulaciones no son mediciones Windows.
Si empeora el teclado, la imagen, los FPS o la sensación de control, cerrar y volver al probar_app.bat habitual; no necesita restaurar archivos.
