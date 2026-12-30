# T3A 0.2.5 — integración experimental D3D11

Este paquete de actualización se aplica encima del código de T3A App 0.2.5, no de T3A Native 0.2.6. No incluye vendor, recursos ni el cliente externo. Conserva los archivos no reemplazados, incluidos package-lock.json, .git y los workflows existentes.

## Qué funciona en el código
- La app conserva la vista Chromium/Electron y las funciones online ya existentes; no se altera la descarga, adaptación ni conexión del cliente.
- El nuevo botón Ajustes > Video > Equipo y gráficos > Vista táctica nativa solicita un proceso Win32/C++ con Direct3D 11. Usa la geometría original T3A Native del proyecto del usuario, no simula una nueva partida.
- Se lee únicamente el último cuadro ya disponible en la grabación de clips propia de la 0.2.5, con posiciones, radios, colores, límites y marcador. Si la grabación no está disponible, no se adivinan datos. La conexión entre Electron y el visor usa stdin privado, no un servidor ni puerto de red; los datos se validan en ambas capas. No se envían nombres, perfiles o autenticación.
- El visor es una ventana aparte, de solo lectura, con estadio T3A de referencia y posiciones escaladas conservando proporciones. No reproduce las geometrías personalizadas de las salas, cámara, decoraciones y avatares exactos. No es un sustituto jugable fiable de la cancha original. Cuando deja de recibir cuadros, desaparecen los discos y la ventana indica que espera datos.
- Raw Input funciona en el visor para el zoom local (+/- y 0) y un contador de eventos mientras el visor tiene foco. Las teclas de juego siguen en el cliente oficial; no hay captura global, envío de teclas, predicción ni extrapolación añadida en partidas oficiales.
- Electron sigue dibujando la vista online; sumar un visor puede consumir más recursos. No se promete un aumento de FPS. No hay dependencia WebView2 en la integración añadida.

## Compilar
1. Haz una copia de seguridad del repositorio de la 0.2.5.
2. Extrae y copia **el contenido** de este ZIP sobre el repositorio (no sobre el de la app nativa 0.2.6). Conserva .git y package-lock.json.
3. Commit y push. En Actions abre “T3A 0.2.5 - Visor D3D11 experimental” y pulsa Run workflow. No publica releases ni reemplaza el instalador oficial.
4. Descarga el artefacto T3A-0.2.5-Visor-D3D11-Experimental y ejecuta el portable. Cierra antes la app habitual; ambos usan el perfil de T3A existente. Haz copia del perfil si quieres conservar una copia intacta.
5. Alternativa local: COMPILAR-NATIVO.bat con Visual Studio Build Tools C++ x64, CMake y Node instalados.

## Probar
Entra a una sala que estés autorizado a usar, activa los clips de 0.2.5 y desactiva el modo competitivo (deshabilita esa grabación). Abre el visor desde Ajustes > Video, cierra Ajustes y vuelve al juego. Si la capa de clips ya no recibe datos porque el cliente cambió, el visor indicará "Esperando cuadros de clips". No ocultes el juego oficial: es el que debes usar para jugar. Puedes cerrar el visor desde Ajustes o su botón X.

## Estado
Pruebas portables de validación de mensajes y geometría ejecutadas en Linux, sintaxis JS comprobada. La compilación Win32/D3D11, Electron y el comportamiento real en salas dependen de la verificación en Windows. El archivo es una actualización de código, no un .exe compilado.
