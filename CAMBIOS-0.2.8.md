# Césped y respuesta
- Suelo rasgado: pequeño raspón en el césped, como máximo uno cada 8 segundos por jugador en movimiento. Desaparece en 2,3 segundos; máximo 16 marcas simultáneas. No modifica la física.
- Las pisadas quedan apagadas por defecto y el rasgado activado. Ambas opciones siguen disponibles en Cancha y son excluyentes.
- Atlas de 160×160 con orientaciones reutilizables, sin rasterizar una capa de cancha para las marcas. Se reutiliza el cálculo de radio visible por matriz.
- Menos trabajo decorativo simultáneo con las entradas de teclado: se aplaza la creación de nuevas marcas ante señales Raw Input o entradas pendientes. El planificador, las teclas oficiales y las optimizaciones 0.2.7 permanecen.
