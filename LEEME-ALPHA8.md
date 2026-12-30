# T3A 0.2.6 · Alpha 8 — estabilidad y prioridad de entrada

Parche acumulativo sobre T3A 0.2.5 / Alpha 7. La versión interna sigue siendo 0.2.5 para mantener package-lock y actualización. Conserva las salas oficiales y los recursos originales de T3A; no es un nuevo juego ni un ejecutable ya compilado.

## Instalar
1. Guarda un commit de respaldo. Extrae el ZIP en la raíz de JSM2303/t3a-app, sobrescribiendo los archivos incluidos (también .github). No borres los demás.
2. En Actions, selecciona **T3A 0.2.6 - GPU D3D11 Alpha 8**, Run workflow, rama main. Descarga el artefacto T3A-0.2.6-Native-Alpha8.
3. Alternativamente, ejecuta COMPILAR-NATIVO.bat con Visual Studio C++ y SDK de Windows instalados.

## Cambios
- El objetivo 1100 aprovecha el margen medido para los cuadros adicionales, sin la antigua barrera fija de coste en la ruta rápida. Se conserva la reserva de tiempo para entrada, compositor y refresco; no se fuerza una cola de tareas cuando falta margen.
- Un salto aislado del refresco reduce el presupuesto adicional al 65% del anterior, con un suelo del 25%; tras ocho refrescos estables aumenta 12 puntos porcentuales hasta recuperarse. Las caídas repetidas o graves siguen activando una pausa protectora. Para el objetivo 1100 la congestión moderada del guardián local también reduce el presupuesto y una congestión grave conserva una pausa de hasta 700 ms. El resto de los modos mantiene su comportamiento anterior. La protección por demora de teclado sigue activa.
- En la cámara cercana, la caché de decoración del estadio evita copiar las zonas transparentes centrales cuando ocupan al menos 30% de la salida. Copia franjas de la textura existente 1:1, con un margen conservador alrededor del campo, sin reducir resolución ni eliminar efectos. En la vista panorámica mantiene la ruta anterior cuando no conviene el recorte. No modifica el lienzo del juego, líneas, jugadores ni física. Prueba geométrica: se omite un 45% de la superficie en una vista cercana simulada.
- Ajustes → Video → Equipo y gráficos → Raw Input independiente (Alpha 8): **Sólo medición**, **Prioridad experimental**, **Desactivar**. El modo prioridad recibe señales anónimas del teclado nativo (máximo una cada 8 ms) mientras la ventana T3A está enfocada y sin paneles. No transmite códigos de teclas ni texto. La capa de T3A reserva hasta 2 ms de presupuesto de cuadros extra si no se recibió ya un evento DOM reciente. El planificador puede reanudar antes cuando llega el evento DOM. No inyecta, duplica ni reemplaza las teclas del cliente oficial. No es control nativo directo. La ruta IPC puede no aportar una mejora; por eso es optativa y separada de la medición sola. Se detiene al perder foco, abrir paneles, salir del partido o activar GPU→GPU.
- Rendimiento: área transparente omitida, Hz estimados del reloj de refresco, factor de presupuesto, saltos de refresco/reducciones y señales/reservas Raw Input. Los contadores son del planificador, no muestras de latencia total hasta pantalla.

## Prueba recomendada
Primero con GPU→GPU y Raw Input desactivados, objetivo 1100, resolución 100%, GPU dedicada, cachés y efectos activados, modo competitivo desactivado. En la misma sala y mapa, mueve el jugador y el balón durante 60 segundos por cada cámara. Anota FPS mínimo/promedio/máximo y si aparecen los bajones de 900 a 500 o 60. Captura Ajustes → Rendimiento; revisa saltos, reducciones y espera local. Repite la cámara problemática con Raw Input en Prioridad experimental. Compara espera P95 de teclado, mínimo de FPS y sensación de movimiento; si empeora, desactiva la prioridad. La presentación GPU→GPU debe quedarse desactivada.

Los FPS del indicador de T3A cuentan dibujos, no imágenes físicas del monitor. 700–900 dibujos/s estable es el objetivo, no una garantía. Una caída a 60 puede deberse a la protección del planificador, cambios de refresco, GPU, CPU u otros procesos; el nuevo diagnóstico ayuda a distinguirlo.

## Validación
18 pruebas JavaScript portables pasaron sobre una copia de 0.2.5 con el parche, incluidas pruebas nuevas de recorte, salto aislado y recuperación, congestión grave, reserva Raw Input y señales anónimas. La prueba de objetivo 1100 simuló 1089 dibujos en un segundo con coste artificial de 0.25 ms; no equivale a medir Windows. El binario nativo no se ha compilado ni ejecutado aquí. Falta verificar la apariencia real, el rendimiento y la prioridad de entrada en Windows.
