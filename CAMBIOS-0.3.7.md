# T3A 0.3.7 · Respuesta y rendimiento
## Rendimiento
- El modo Sin límite adaptativo calcula los dibujos adicionales según el refresco y el coste medido de cada cuadro, reservando tiempo para la entrada, la red y el compositor.
- La instalación nueva parte del modo adaptativo; los FPS elegidos por quienes actualizan se conservan. Los objetivos fijos y el modo monitor siguen disponibles.
- Ajustes → Video detecta CPU, hilos, RAM, GPU y frecuencia cuando está disponible; ofrece una recomendación que sólo cambia FPS y protección de latencia al aceptarla.
## Modo equipos modestos (opcional)
- En Ajustes → Video, aplica un perfil reversible sin borrar la configuración normal.
- Escala temporal máxima del 50% por eje (hasta un 75% menos de píxeles internos respecto de 100%), cancha y balón simples, sin estadio ni efectos. Menús sin animaciones ni sombras.
- Objetivo máximo de 240 dibujos/s, respetando un objetivo inferior o el modo monitor. Presupuesto fraccionario y ajustado al coste medido; cede a entradas pendientes y sobrecarga. No limita el refresco nativo del monitor.
- Conserva fotos, camisetas y estadísticas si están habilitadas (las restricciones del modo competitivo son independientes), y no modifica cronograma, RECS nativas ni su integración Discord. Se pausan los clips y la repetición instantánea y se descarta su búfer; se recupera la configuración al apagar el modo.
- Recomendación orientativa para equipos de hasta cuatro hilos, menos de 6 GB de RAM o aceleración no confirmada por software. No cambia automáticamente la calidad. También se reduce la carga visual al abrir Entrenar.
## Perfiles
- Se puede editar el apodo o avatar incluso antes de crear el primer perfil local, sin vincular Discord.
- Se corrige la selección de perfiles y se conserva la extrapolación vacía.
## Continuidad
- En modo normal se mantienen las texturas, el estadio, los efectos y las cámaras. En ambos modos se mantienen las RECS, el cronograma y las fotos de Discord.
## Validación
- Pruebas de planificación simulada, hardware y perfiles. El rendimiento y la calidad visual deben comprobarse en Windows; no se promete un número de FPS para todos los equipos.
