// Historial propio de T3A. Agregar una entrada por versión antes de publicar la nueva build.
const novedades={
  "0.1.2":{titulo:"Grabaciones y estabilidad",cambios:[["Grabaciones","Guardado local y subida manual."],["Bot","Separación del control local."]]},
  "0.1.3":{titulo:"Una cancha con identidad",cambios:[["Estadio","Gradas, redes y sombras de fichas."],["Festejos","Efectos de gol y victoria."]]},
  "0.1.4":{titulo:"Más realismo",cambios:[["Gol","Tarjetas con avatar y goles del encuentro."],["Superficies","Pasto realista y estadio configurable."]]},
  "0.1.5":{titulo:"Fluidez",cambios:[["Rendimiento","Mejoras en FPS y latencia local."],["Ambiente","Movimiento de gradas y exterior del estadio."]]},
  "0.1.6":{titulo:"GO3L",cambios:[["Marcador","Diseños y animación de tres agujas."],["Estadios","Opciones de cancha, pisadas y arcos."]]},
  "0.1.7":{titulo:"Personalización",cambios:[["Pelota","Balón 3D y textura personalizable."],["Video y sonido","Opciones de rendimiento, hinchada y controles de presentación."]]},
  "0.1.8":{titulo:"Estadísticas y MVP",cambios:[["Estadísticas","Goles, asistencias, posesión, pases y mapa de calor."],["MVP","Tarjeta del jugador destacado."]]},
  "0.1.9":{revision:"r3",titulo:"Replay y perfil competitivo",cambios:[["Repetición optimizada","Cámara lenta interpolada, fondo de alta resolución, avatares HD y zoom nítido sin redibujar la cancha completa."],["MVP en salas públicas","Más señales de victoria y MVP local en cierres por bot, sin puntos si no hay victoria confirmada."],["Perfil competitivo","Rangos, puntos e historial personal guardados localmente."],["Novedades","Este recuadro aparecerá al instalar una nueva versión."]]},
  "0.2.0":{revision:"r3",titulo:"T3A · Monumental",cambios:[["Cámara 1","Encuadre panorámico automático para ver la cancha completa y las tribunas. Cambia de cámara con 0 o 2–9."],["Monumental T3A","Nuevo estadio con dos anillos curvos, ciudad propia alrededor con avenidas, aceras continuas, plazas pavimentadas, edificios y aparcamientos y recibimiento de humo, bengalas y pirotecnia."],["Modo competitivo","Activa el trofeo de sala: escala máxima de 75 %, FPS adaptativos reforzados, sin estadio, efectos ni clips. Recupera tus opciones al salir. Conserva perfil, estadísticas y MVP."],["Perfil competitivo","Forma de los últimos diez partidos, puntos recientes y distancia al siguiente rango."],["Repeticiones HD","Se conserva la calidad mejorada de la versión anterior."]]},
  "0.2.1":{revision:"r2",titulo:"Diagnóstico, GPU y actualizaciones",cambios:[["GPU dedicada","Preferencia de alto rendimiento activa al iniciar, con diagnóstico del adaptador NVIDIA/AMD/Intel y recuperación si el arranque falla."],["Actualización automática","Busca versiones oficiales al iniciar y muestra Actualizar o Cancelar. Si aceptas, descarga, instala y reinicia fuera de salas. Si cancelas, no descarga."],["Monitor de rendimiento","FPS reales, mínimos y promedios, tiempos de dibujo, CPU, RAM y consulta manual del motor GPU."],["Asistente de conexión","Ping, variación, ruta WebRTC y recomendaciones de extrapolación sin modificar tus ajustes."],["Modo competitivo","Se conserva el perfil de rendimiento de 0.2.0 y las animaciones del estadio fuera del modo."]]},
  "0.2.2":{revision:"r3",titulo:"Centro de entrenamiento avanzado",cambios:[["Arquero","Ataja disparos de distintas velocidades y direcciones; registra aciertos y tiempos hasta el contacto."],["Definición y pases","Entrena la precisión en zonas y objetivos variables."],["Conducción","Completa circuitos con el balón bajo control."],["Progreso","Tres niveles, sesiones de 5, 10 o 20 intentos; registro por perfil."],["Práctica libre e IA","Practica sin límite o conserva el partido contra IA con sus ajustes."],["Estética de T3A","Mapas reales de Entrenar, mismas capas de estadio, canchas y fichas; cámaras panorámica, cancha completa y seguimiento."],["Estabilidad de entrenamiento","Presentación sincronizada del cuadro completo en ejercicios y partidos contra IA; sin redimensionamientos repetidos con DPI fraccional."]]},
  "0.2.3":{revision:"r2",titulo:"Tu estadio, tu identidad",cambios:[["Personalización","Colores de las tribunas e hinchadas, ocupación, banderas, papel picado y carteles configurables."],["Cámara 9","Vista panorámica completa; 1 vuelve a la vista normal. Ctrl + y Ctrl − ajustan el zoom de la cancha incluso con el teclado numérico; captura de atajos corregida."],["Rendimiento","Texturas cacheadas y reconstruidas solamente al cambiar los ajustes. Se mantiene el modo competitivo y la presentación estable de entrenamiento."]]},
  "0.2.4":{revision:"r6",titulo:"Centro de análisis táctico",cambios:[["Cámaras y redes de replay","Cámaras 0–9, zoom con Ctrl +/−, rueda configurable y deformación de la malla sincronizada con los goles grabados."],["Reproducción corregida","Reloj único de simulación, renderizador de T3A con modo competitivo y avisos de pausas, reanudación y cortes grabados."],["Gigliotti","Chat táctico local por jugador, con contexto de conversación, preguntas naturales, situaciones de juego, comparación de métricas y ejercicios; las respuestas se apoyan en datos observados."],["Replays","Biblioteca HBR2 y reproductor inmersivo: cancha a ventana completa, marcador, controles inferiores, marcas de goles y resumen sobre la cancha con estadísticas y Gigliotti."],["Análisis táctico","Posiciones medias, red de pases, ocupación colectiva, calor del balón y dominio territorial."],["Estadísticas avanzadas","Tiros y proyecciones a puerta, pases progresivos, recuperaciones, pérdidas, anchura y profundidad media."],["Evolución del encuentro","Posesión en intervalos de 15 segundos y goles detectados."],["Rendimiento","Muestreo local limitado; gráficos sólo al abrir el panel. Registro avanzado desactivable sin perder estadísticas básicas ni MVP."]]}
};
function notasArchivo(version){
  if(!/^\d+\.\d+\.\d+(?:-[a-z0-9.-]+)?$/i.test(version))return null;
  try{
    const texto=require("fs").readFileSync(require("path").join(__dirname,"CAMBIOS-"+version+".md"),"utf8");
    const titulo=(texto.match(/^# (.+)$/m)?.[1]||"Novedades de T3A").replace(/[*`]/g,"");
    let seccion="Cambios",cambios=[];
    for(const linea of texto.split(/\r?\n/)){
      if(/^##+ /.test(linea)){seccion=linea.replace(/^#+ /,"").replace(/[*`]/g,"");continue;}
      if(/^- /.test(linea)&&!/validaci|pruebas|pendiente/i.test(seccion))cambios.push([seccion,linea.slice(2).replace(/[*`]/g,"").slice(0,380)]);
      if(cambios.length>=8)break;
    }
    return {titulo,cambios};
  }catch{return null;}
}
function obtenerNovedades(version){
  const actual=novedades[version]||notasArchivo(version)||{titulo:"T3A app",cambios:[]};
  return {version,id:version+(actual.revision?"-"+actual.revision:""),...actual,historial:Object.entries(novedades).reverse().map(([version,d])=>({version,titulo:d.titulo,cambios:d.cambios}))};
}
module.exports={obtenerNovedades};
