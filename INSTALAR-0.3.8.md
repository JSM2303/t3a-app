# Publicación T3A 0.3.8
Este paquete de actualización toma como base la Prueba 4 ya probada por JSM. No cambia su planificador ni sus protecciones. Sólo activa por defecto el mismo modo al iniciar, actualiza la versión y las novedades, y agrega una prueba de configuración oficial.
1. Cierra T3A y actualiza la copia local del repositorio main.
2. Extrae el ZIP en la raíz de t3a-app, reemplazando archivos, incluyendo la carpeta oculta .github. No borres archivos ni reemplaces la carpeta datos.
3. Ejecuta probar_app.bat: ahora debe activar el mismo modo de probar_respuesta_4.bat y mostrar 0.3.8.
4. En Rendimiento, confirma "Dibujo inmediato experimental: Activo" y "Cola de entrada experimental: Desactivada" tras jugar. Si no es compatible, el planificador usa su respaldo normal.
5. Commit y Push origin. En GitHub Actions puedes compilar primero con "Compilar T3A 0.3.8 (sin publicar)" o publicar con "Armar T3A app" → Run workflow → main.
6. Comprueba que se haya creado la release v0.3.8 con T3A-app-Setup-0.3.8.exe y latest.yml.
La comparación local previa sigue disponible ejecutando probar_respuesta_base.bat. No publica ni modifica los ajustes guardados. Los antiguos .bat de pruebas siguen siendo herramientas de desarrollo.
