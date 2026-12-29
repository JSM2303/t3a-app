# T3A app 0.2.2 — Centro de entrenamiento avanzado

## Ejercicios locales
- Arquero: disparos variables con tres dificultades. Registra goles recibidos, atajadas confirmadas y tiempo del disparo al primer contacto en aciertos (no input lag).
- Definición: golpea el balón hacia la zona indicada del arco; objetivo y posición variables.
- Pases: envía el balón mediante una patada hacia el objetivo circular.
- Conducción: atraviesa tres objetivos en orden manteniendo el balón cerca de la ficha.
- Práctica libre: sin cronómetro, con R para reposicionar el balón.
- Partido contra IA: conserva todas las opciones anteriores, incluyendo ping simulado, extrapolación, formaciones y posiciones.
- Los ejercicios usan una cancha de entrenamiento original y el motor local existente; sin conexión ni cambios en las salas online.

## Progreso
- Dificultad Inicial, Intermedio y Experto; 5, 10 o 20 intentos por sesión.
- Registro local por perfil activo: aciertos, precisión, rachas, tiempos y resultados de cada intento. Las sesiones incompletas no se guardan.
- Resumen al finalizar, mejores marcas por ejercicio y dificultad e historial de sesiones. No modifica el rango competitivo online.

## Rendimiento
- Fondo de cancha cacheado al cambiar tamaño; un solo bucle de animación, simulación fija a 60 pasos/s y máximo cinco pasos de recuperación por cuadro.
- Se detiene el motor al salir y se congela al pausar.
- Preserva los cambios de 0.2.1, incluyendo actualización y monitor de rendimiento.

## Validación
- 24 pruebas de Node ejecutadas correctamente, incluidas pruebas de la física del sandbox y resultados de los ejercicios. Se verificaron sintaxis y enlaces de archivos del nuevo panel. Pendiente prueba visual y de interacción en Electron/Windows.

## Revisión visual
- Los ejercicios usan el dibujador local de Haxball y las capas de presentación y estadio existentes de T3A.
- Selección de Classic y mapas Futsal incluidos, con geometría y física de cada mapa; tres cámaras y previsualizaciones reales.
- Respeta la configuración de superficie, estadio, sombras y modo competitivo; se mantiene el historial.
- Prueba panorámica compatible con LF y CRLF en GitHub Actions.

## Estabilidad de imagen (r3)
- Entrenamientos y partidos contra IA: canvas sincronizado, render en un búfer reutilizable y una sola presentación del cuadro terminado. Se conserva el último cuadro si la ventana está oculta o el dibujo falla.
- Tamaño del lienzo y capa de efectos en píxeles enteros; sin borrados repetidos por DPI fraccional o eventos de resize.
- Sin modificar física, estadios, configuración visual, historial o controles.
