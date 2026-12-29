// Entrenador conversacional local. Autocontenido: también se inyecta en el juego.
// No infiere acciones, intención, posición fija ni rendimiento de red desde datos que no los miden.
function gigliotti(d,id,pregunta="",historial=[]){
  const p=d?.jugadores?.find(j=>String(j.id)===String(id));
  if(!p)return "Selecciona un jugador con estadísticas disponibles.";
  const adv=d.avanzado, a=adv?.jugadores?.find(j=>String(j.id)===String(p.id)&&j.equipo===p.equipo);
  const norm=v=>String(v??"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/[^a-z0-9ñ%]+/g," ").trim().slice(0,350);
  const q=norm(pregunta), prev=Array.isArray(historial)?historial.slice(-8).filter(x=>typeof x==="string").map(norm):[];
  const num=v=>typeof v==="number"&&Number.isFinite(v), existe=(...v)=>v.every(num), count=v=>num(v)?Math.round(v):"sin dato";
  const pct=(x,y)=>existe(x,y)&&y>0?Math.round(100*x/y):null, prec=num(p.precision)?p.precision:pct(p.aciertos,p.pases);
  const tiempo=v=>num(v)?Math.floor(v/60)+" min "+Math.round(v%60)+" s":"sin dato";
  const own=p.equipo, other=own==="rojo"?"azul":"rojo", mates=(d.jugadores||[]).filter(j=>j.equipo===own&&j.id!==p.id);
  const team=adv?.equipos?.[own], rival=adv?.equipos?.[other], partial=!!(d.parcial||adv?.parcial), short=num(p.segundos)&&p.segundos<20;
  const hasPass=existe(p.pases,p.aciertos)&&p.pases>=5, lowPass=hasPass&&prec<65;
  const shotOK=!!(adv?.arcos&&a&&existe(a.tiros,a.aPuerta)), shotPct=shotOK?pct(a.aPuerta,a.tiros):null;
  const passData=existe(p.pases,p.aciertos)?`Completaste ${p.aciertos} de ${p.pases} transiciones de pase${prec===null?"":" ("+prec+"%)"}.`:"No tengo datos de pases.";
  const shotData=shotOK?`Registré ${a.aPuerta} de ${a.tiros} tiros estimados a puerta${shotPct===null?"":" ("+shotPct+"%)"}.`:"No hay suficientes datos de tiros a puerta verificables en este mapa.";
  const recoveryData=a&&existe(a.recuperaciones,a.perdidas)?`Registré ${a.recuperaciones} recuperaciones y ${a.perdidas} pérdidas estimadas.`:"No tengo datos avanzados de recuperaciones y pérdidas.";
  const observed=short?"Muestra corta: toma las sugerencias como práctica, no como diagnóstico definitivo. ":partial?"Registro parcial: solo evalúo lo observado. ":"";
  // Las frases se reconocen por conceptos y combinaciones, no por una única palabra.
  const topics={
    vision:/\b(mirar|miro|mira|observar|observo|escane\w*|vision|panorama|levantar la cabeza|leer el juego|lectura|mirada|anticipo|anticipar|anticipacion|prever|ver el mapa|ver la cancha|veo la cancha|ver mas|mirar mas|mirar el|mirar la|balon todo el|pelota todo el)\b/,
    keeper:/\b(arquero|arqueros|portero|porteros|gk|keeper|ataj\w*|tapadas?|salvar el arco|achicar|achique|cerrar angulos|bajo los palos|sacar del arco)\b/,
    pass:/\b(pas(?:e\w*|ar|ando|as|o)|precision|preciso|asist\w*|repartir|entregar|distribu\w*|circulacion|juego asociado|triangul\w*|paredes?|toques? de primera)\b/,
    shot:/\b(tir\w*|remat\w*|defin\w*|dispar\w*|goles?|goleador|anot\w*|finaliz\w*|punteria|chut\w*|pate\w*|efectividad|marcar un gol)\b/,
    defend:/\b(defen\w*|recuper\w*|perdid\w*|perdi\w*|perder|pierdo|robar|robos?|marcaje|marcar al|marco|presion\w*|presionar|intercept\w*|cobertur\w*|bloque\w*|retroced\w*|repliegue|mano a mano|1v1|uno contra uno|duelos?)\b/,
    position:/\b(sin balon|sin pelota|posic\w*|ubic\w*|calor|movim\w*|espacio\w*|desmarc\w*|banda\w*|centro|rotacion\w*|rotar|zona\w*|distancia|moverme|estatico|parado|profundidad|amplitud|acompan\w*)\b/,
    control:/\b(control\w*|condu\w*|dribl\w*|regat\w*|gambet\w*|retener|dominar|recepcion|recibir|primer toque|manejar|pelota pegada|balon pegado|me quitan|me roban|autopase|rebote)\b/,
    decision:/\b(decisi\w*|decid\w*|cuando|arriesg\w*|arriesgar|apurar\w*|apurado|calma|paciencia|rapido|velocidad mental|reaccion\w*|timing|jugar simple|jugar facil|equivoc\w*|error\w*|fall\w*|forzar|nervios\w*|concentr\w*)\b/,
    team:/\b(equipo|companero\w*|colectiv\w*|contrario|rival\w*|formacion|estrateg\w*|organiza\w*|comunica\w*|tactica|capitan|ganar|perdimos|ganamos|empat\w*|resultado)\b/,
    grade:/\b(nota|mvp|rendimiento|valoraci\w*|calific\w*|puntuaci\w*|jugue|juego bien|juego mal|buen jugador|mal jugador|soy bueno|soy malo|aporte|impacto|desempen\w*)\b/,
    possession:/\b(posesion|tenencia|particip\w*|toques|contactos|tocar mas|tocar menos|involucr\w*|tengo poco la pelota|tiempo con la pelota)\b/,
    role:/\b(puesto|rol|delanter\w*|pivot|pivote|ala|cierre|lateral|mediocamp\w*|volante|x7|x5|x4|x3|x2|x1|futsal|futbol sala|jugar de)\b/,
    technical:/\b(lag|ping|fps|input lag|latencia|extrapol\w*|delay|tiron\w*|internet|conexion|tecla\w*|input|monitor|pc|computador\w*)\b/
  };
  const detect=s=>Object.keys(topics).filter(k=>topics[k].test(s));
  const previous=prev.slice().reverse().find(s=>detect(s).length)||"";
  const priorTopics=detect(previous);
  const follow=/\b(porque|por que|como|cual|cuanto|cuando|eso|esto|entonces|ejemplo|explica\w*|mas detalle|que hago|que haria|como lo|y si|y que|y como|a que|deberia|debo|puedo)\b/.test(q);
  const practice=/\b(entren\w*|practic\w*|ejercicio\w*|rutina|plan|drill|simul\w*)\b/.test(q);
  const quantify=/\b(cuant\w*|porcentaje|estadistica\w*|numeros?|datos|tasa|ratio|cifra\w*)\b/.test(q);
  const why=/\b(porque|por que|motivo|razon|causa|explic\w*)\b/.test(q);
  const compare=/\b(compar\w*|mejor(?: \w+){0,3} que|peor(?: \w+){0,3} que|mas(?: \w+){0,3} que|menos(?: \w+){0,3} que|promedio|ranking|quien es mejor|quien fue mejor|respecto)\b/.test(q);
  const general=/\b(mejor\w*|consej\w*|analiz\w*|analic\w*|fortal\w*|debil\w*|prioridad|resumen|opinion|recom\w*|punto\w* debil|que tal|como me fue|como estoy|que me falta|que me falto|que hice bien|que hice mal|que hice|feedback)\b/.test(q);
  const exercise={
    vision:"Antes de recibir, localiza dos compañeros y un rival. Repite diez recepciones intentando decidir el siguiente pase antes del contacto; revisa después si elegiste una salida libre.",
    pass:"Completa diez envíos cortos, alterna dos receptores y busca después diez pases diagonales. Repite hasta mejorar respecto de tu propia primera tanda.",
    shot:"Realiza diez remates desde cada lado del arco; alterna poste cercano y lejano, anota cuántos van a puerta y repite con presión.",
    defend:"En práctica, enfrenta diez avances, mantén la línea entre balón y arco, retrasa el ataque y busca recuperar sin abandonar el centro.",
    keeper:"Practica diez disparos por ángulo y luego diez situaciones de uno contra uno; enfócate en colocarte antes de que salga el remate.",
    position:"En un entrenamiento, alterna apoyo atrás y desmarque diagonal. Después de cada pase, cambia de zona para ofrecer otra línea de pase. Mira luego el mapa de calor.",
    control:"En conducción, recorre un circuito sin perder la pelota, recibe desde ambos lados y sal con un toque corto hacia un espacio libre. Haz tres series de diez intentos.",
    decision:"Practica posesión con dos opciones de pase: una segura y otra arriesgada. Antes de cada toque decide si avanzar o conservar; revisa los errores sin juzgar por el resultado.",
    team:"Ensaya tres situaciones con tus compañeros: salida bajo presión, pérdida y repliegue, y ataque con amplitud. Acuerden quién cubre si otro se adelanta.",
    possession:"Practica ofrecerte en diagonal y devolver de primera cuando no haya espacio. Intenta participar más sin perseguir todos los balones.",
    role:"Alterna dos puestos en práctica y observa qué decisiones y coberturas funcionan mejor; no evalúes un puesto por goles solamente.",
    grade:"Repite una sesión de pases o definición y compara los resultados de tu propia práctica, en lugar de perseguir una nota."
  };
  function answer(k,mode="normal"){
    switch(k){
      case "vision":return (mode==="why"?"Ver tus opciones antes de recibir reduce el tiempo de decisión y te ayuda a evitar pases forzados. ":"Sí, conviene mirar más la cancha: no sigas solo la pelota. ")+"Antes de recibir, identifica compañeros libres, rivales y espacios; al recibir, ejecuta la opción más segura. "+(lowPass?passData+" Puede ayudarte a mejorar esa precisión, aunque el registro no mide tu mirada ni demuestra que esa sea la causa.":"La grabación no registra hacia dónde miras, así que no puedo afirmar que te falte visión.");
      case "pass":return passData+" "+(!hasPass?"La muestra es pequeña; prioriza apoyos cercanos y pases sencillos.":lowPass?"Te conviene decidir antes del contacto, buscar una línea libre y evitar forzar pases entre rivales.":"Es una buena base en esta muestra. Alterna pases seguros y progresivos según el espacio.")+(num(a?.progresivos)?" Detecté "+a.progresivos+" pases progresivos estimados.":"")+(mode==="why"?" No sé si los fallos se debieron a presión, dirección o decisión: las transiciones no miden intención.":"");
      case "shot":return shotData+" "+(shotOK&&a.tiros>=4&&shotPct<50?"Busca un mejor ángulo y controla el balón antes de rematar.":shotOK&&a.tiros>=4?"La dirección de tiro parece una fortaleza en esta muestra; trabaja la selección del momento.":"Practica definición desde distintos ángulos antes de juzgar tu puntería.")+" Goles atribuidos: "+count(p.goles)+".";
      case "defend":return recoveryData+" "+(a&&num(a.perdidas)&&num(a.recuperaciones)&&a.perdidas>=4&&a.perdidas>a.recuperaciones?"Al recuperar, busca una salida segura antes de arriesgar la posesión. ":"Cuando defiendas, temporiza antes de disputar. ")+"Protege el centro, cierra líneas de pase y cubre al compañero que presiona. No puedo saber quién causó cada gol recibido solo con estos totales.";
      case "keeper":return "Atajadas detectadas: "+count(p.atajadas)+". Si juegas de arquero, ubícate entre balón y centro del arco, ajusta el ángulo sin salir de más, evita anticiparte al remate y busca una salida segura al recuperar. No puedo confirmar tu puesto ni calcular un porcentaje de atajadas porque no registro todos los disparos recibidos.";
      case "position":{const loc=existe(a?.x,a?.y)?("Tu posición media está "+(Math.abs(a.y)>.35?"cerca de una banda":"en un sector central")+(num(team?.direccion)&&team.direccion!==0&&Math.abs(a.x)>.33?", en el tercio "+(a.x*team.direccion>0?"ofensivo":"defensivo"):"")+". "):"No hay posiciones medias suficientes. ";return loc+"Muévete para crear líneas de pase, evita quedar en la misma línea que tu compañero y conserva una cobertura si otro avanza. La posición media no demuestra que estés bien o mal ubicado.";}
      case "control":return "Recibe con espacio para el siguiente toque; no patees automáticamente y protege el balón alejándolo del rival. Si te presionan, juega de primera cuando haya un apoyo libre. "+recoveryData+" Las pérdidas son estimaciones; no mido directamente la calidad de cada control o regate.";
      case "decision":return "Decide antes de recibir: si hay un compañero libre, pasa; si tienes espacio, avanza; si el rival te cierra, conserva o reinicia la jugada. "+(lowPass?passData+" Empieza por reducir los envíos forzados.":"Evalúa la elección por las opciones disponibles, no solo por el resultado.")+" No mido tus reacciones mentales ni puedo identificar cada error concreto.";
      case "team":{const score=existe(d.score?.[own],d.score?.[other])?`El marcador registrado para tu equipo fue ${d.score[own]}–${d.score[other]}. `:"";const pp=pct(d.posesion?.[own],d.segundos);return score+(pp!==null?"La posesión observada de tu equipo fue "+pp+"% del tiempo registrado. ":"")+(num(team?.ancho)?"Amplitud media del equipo: "+team.ancho+"% de la cancha. ":"")+"Mantengan apoyos escalonados, amplitud cuando tengan el balón y una cobertura cuando alguien presione. No atribuyo el resultado a un solo jugador.";}
      case "grade":return "Tu nota local es "+(num(p.nota)?p.nota+"/10":"no disponible")+", con "+(num(p.goles)?p.goles+" gol"+(p.goles===1?"":"es"):"goles sin dato")+", "+count(p.asistencias)+" asistencias y "+(num(p.autogoles)?p.autogoles+" autogoles atribuidos":"autogoles sin dato")+". "+passData+" La nota no es oficial ni ajustada por puesto; un arquero o cierre puede aportar mucho sin marcar.";
      case "possession":{const pp=pct(p.posesion,p.segundos);return "Toques detectados: "+count(p.toques)+". "+(pp===null?"No tengo una proporción de posesión individual verificable.":"Tu posesión estimada fue "+pp+"% de tus segundos observados. ")+"Participa ofreciendo apoyo, no persiguiendo la pelota; a veces abrir espacio o cubrir es más valioso que tocar más.";}
      case "role":return "En futsal, el cierre protege la salida y las coberturas; las alas dan amplitud y apoyos diagonales; el pivote fija rivales y ofrece descarga; el arquero protege el arco y distribuye. Ajusta estos principios al mapa y al número de jugadores. "+(num(a?.x)&&num(a?.y)?"Puedo ver tu posición media, pero no confirmar tu rol. ":"")+"Dime qué puesto juegas y qué situación quieres mejorar.";
      case "technical":return "No puedo medir tu ping, FPS, extrapolación o input lag desde estas estadísticas del partido. Si notas retraso, comprueba el indicador de rendimiento y haz pruebas de conexión y FPS fuera de partidos competitivos; cambia una opción a la vez para distinguir red de renderizado.";
      default:return "";
    }
  }
  const declaredKeeper=[...prev,q].some(v=>/\b(soy (?:el |un )?(?:arquero|portero|gk)|juego (?:de|como) (?:arquero|portero|gk)|mi puesto es (?:arquero|portero|gk))\b/.test(v));
  const priority=declaredKeeper?"keeper":lowPass?"pass":shotOK&&a.tiros>=4&&shotPct<50?"shot":a&&existe(a.perdidas,a.recuperaciones)&&a.perdidas>=4&&a.perdidas>a.recuperaciones?"defend":existe(a?.x,a?.y)?"position":"vision";
  const summary=()=>{const strong=[];if(hasPass&&prec>=80)strong.push("precisión de pase de "+prec+"%");if(num(p.goles)&&p.goles>0)strong.push(p.goles+" gol"+(p.goles===1?" atribuido":"es atribuidos"));if(num(p.asistencias)&&p.asistencias>0)strong.push(p.asistencias+" asistencia"+(p.asistencias===1?"":"s"));if(a&&existe(a.recuperaciones,a.perdidas)&&a.recuperaciones>a.perdidas)strong.push(a.recuperaciones+" recuperaciones frente a "+a.perdidas+" pérdidas");return p.nombre+", "+(strong.length?"destaco "+strong.join(", ")+". ":"no tengo evidencia suficiente para afirmar una fortaleza concreta. ")+"Mi prioridad sería "+({pass:"mejorar la selección de pase",shot:"mejorar la puntería",defend:"conservar la pelota después de recuperar",keeper:"trabajar el cierre de ángulos y la salida segura como arquero",position:"revisar tus apoyos y ocupación del espacio",vision:"trabajar la lectura de juego"}[priority])+". "+answer(priority)+"\nPara practicar: "+exercise[priority];};
  // Comparación sobre datos registrados, por nombre o con compañeros. No proclama un ganador global.
  function comparison(ks){
    const named=(d.jugadores||[]).filter(j=>j.id!==p.id&&norm(j.nombre).length>=2&&(" "+q+" ").includes(" "+norm(j.nombre)+" "));
    const list=named.length?named:mates.filter(j=>num(j.segundos)&&j.segundos>=20);
    if(!list.length)return "No tengo otro jugador con datos comparables. Selecciona otro jugador o indica su nombre.";
    const k=ks.includes("shot")?"shot":ks.includes("defend")?"defend":ks.includes("keeper")?"keeper":ks.includes("grade")?"grade":"pass";
    const metric=j=>{if(k==="shot"){const z=adv?.jugadores?.find(x=>x.id===j.id&&x.equipo===j.equipo);return adv?.arcos&&z?.tiros>=4?pct(z.aPuerta,z.tiros):null;}if(k==="defend"){const z=adv?.jugadores?.find(x=>x.id===j.id&&x.equipo===j.equipo);return num(z?.recuperaciones)?z.recuperaciones:null;}return k==="pass"?j.pases>=5?pct(j.aciertos,j.pases):null:k==="keeper"?num(j.atajadas)?j.atajadas:null:num(j.nota)?j.nota:null;};
    const v=metric(p), others=list.map(j=>({nombre:j.nombre,v:metric(j)})).filter(j=>num(j.v)).slice(0,12);
    if(!num(v)||!others.length)return "No hay muestras comparables suficientes para esa métrica.";
    const label={pass:"precisión de pase",shot:"tiros estimados a puerta",defend:"recuperaciones",keeper:"atajadas detectadas",grade:"nota local"}[k],unit=["pass","shot"].includes(k)?"%":"";
    return "En "+label+": tú "+v+unit+"; "+(named.length?others.map(j=>j.nombre+" "+j.v+unit).join(", "):"promedio de "+others.length+" compañeros "+Math.round(others.reduce((s,j)=>s+j.v,0)/others.length*10)/10+unit)+". Esta comparación no determina quién es mejor jugador: el puesto, tiempo en cancha y contexto son distintos.";
  }
  if(/^(hola|buenas|buenos dias|hey|que tal|hola gigliotti)( gigliotti)?$/.test(q))return "¡Hola, "+p.nombre+"! Cuéntame qué quieres trabajar o qué te pasó en el partido. Puedo ayudarte a interpretarlo y proponerte ejercicios.";
  if(/^(gracias|muchas gracias|vale gracias|ok gracias|perfecto|genial|entendido|dale|ok|bueno)( gigliotti)?$/.test(q))return "¡De nada! Trabaja una mejora a la vez. Si quieres, podemos revisar cómo practicarla.";
  if(/\b(quien eres|que eres|como funcionas|eres una ia|eres inteligencia)\b/.test(q))return "Soy Gigliotti, tu asistente táctico local de T3A. Interpreto estadísticas y preguntas de juego con reglas conversacionales; no soy un modelo generativo ni veo todo lo que ocurre en tu pantalla.";
  if(/\b(minuto|segundo|momento|jugada exacta|en que jugada|cuando perdi|cuando falle)\b/.test(q)&&/\b(error|fall\w*|perd\w*|pas\w*|tir\w*|jugada|defin\w*)\b/.test(q))return "No tengo marcas temporales individuales de cada error, pase o pérdida. Ve a la repetición, busca la jugada y dime qué ocurrió: puedo ayudarte a valorar las opciones sin inventar el minuto.";
  if(/\b(que paso|que ocurrio|que hice|que sucedio)\b/.test(q)&&/\b(minuto|segundo|jugada)\b/.test(q))return "No tengo un registro exhaustivo de cada jugada con tiempo individual. Abre la replay en ese momento y explícame dónde estaban tú, el balón y los rivales; te ayudaré a evaluar las opciones.";
  if(/\b(que es|que significa|que son|como se calcula)\b/.test(q)){
    if(/\b(progresiv\w*)\b/.test(q))return "Un pase progresivo es una transición completada que avanza hacia el arco rival. T3A estima los avances de al menos el 20% del semilargo del campo, si conoce la dirección del ataque. No mide la intención del jugador.";
    if(/\b(precision|aciertos?|pases?)\b/.test(q))return "La precisión es aciertos divididos por transiciones de pase observadas, multiplicado por 100. No todas las patadas son pases: T3A infiere las transiciones por contactos consecutivos. "+passData;
    if(/\b(posesion|tenencia)\b/.test(q))return "La posesión es una estimación del tiempo controlado según el último contacto reciente y el equipo en cancha; no equivale a una medición oficial del control del balón.";
    if(/\b(mvp|nota|calificacion)\b/.test(q))return "La nota comienza en 6 y suma goles, asistencias, atajadas y aciertos; resta autogoles y transiciones no completadas. El MVP local destaca la nota más alta entre jugadores con participación registrada. No está ajustado por puesto.";
    if(/\b(recuperacion|recuperaciones|perdida|perdidas)\b/.test(q))return "Una recuperación se estima cuando el contacto cambia de equipo; una pérdida es la transición no completada hacia un rival. No todas las pérdidas son errores voluntarios ni todos los robos son recuperaciones tácticas.";
  }
  if(/\b(no me pasan|no me dan pases|no me llega la pelota|no me llega el balon|no me dan la pelota|no recibo|me ignoran)\b/.test(q))return observed+"No te quedes esperando en la misma línea del rival. Ofrécete en diagonal, crea un ángulo visible y cambia de zona cuando se cierre la línea. Avisa con calma a tus compañeros si necesitan una salida. "+(num(p.toques)?"Registré "+p.toques+" toques, pero no sé cuántas veces estuviste libre sin recibir.":"No puedo medir cuántas veces estuviste libre sin recibir.");
  if(/\b(no tengo a nadie libre|ningun companero libre|nadie esta libre|no hay pase|no tengo pase|sin opciones|no tengo opciones|me encierran|me ahogan)\b/.test(q))return "Si no hay pase claro, no fuerces uno al centro. Protege el balón, muévete hacia una zona segura y reinicia con un apoyo atrás si aparece. Sin salida y cerca de tu arco, prioriza alejar el peligro. No puedo saber qué opción exacta estaba abierta sin ver esa jugada.";
  if(/\b(me presionan|bajo presion|me vienen encima|me apuran|me roban siempre)\b/.test(q))return observed+"Prepara la salida antes de recibir. Con presión cerca, usa un toque corto hacia el lado libre o descarga de primera; si no hay apoyo, protege y espera. Evita girar hacia el rival. "+recoveryData+" No puedo identificar qué pérdidas ocurrieron específicamente bajo presión.";
  if(/\b(uno contra dos|1v2|dos contra uno|2v1|2 contra 1|1 contra 2|superioridad|inferioridad)\b/.test(q))return "Si atacas en superioridad, atrae al defensor y pasa cuando comprometa su posición; el compañero debe ofrecer un ángulo de apoyo. Si defiendes en inferioridad, protege el centro, temporiza y evita lanzarte al primer rival. En ambos casos, adapta la decisión a la distancia al arco.";
  if(/\b(autogol\w*|gol en contra|me hice un gol|me meti un gol)\b/.test(q))return observed+"Autogoles atribuidos: "+count(p.autogoles)+". Al defender cerca de tu arco, evita dirigir despejes por el centro o hacia un poste propio; busca la banda o un apoyo seguro. Un autogol detectado no demuestra por sí solo que toda la responsabilidad sea tuya.";
  if(/\b(me meten goles|me hacen goles|recibo muchos goles|salgo demasiado|salir del arco|salgo del arco|cuando salir)\b/.test(q))return observed+"Si eres arquero, sal cuando puedas llegar con ventaja al balón y tengas cobertura. Si el rival ya controla, reduce el ángulo sin comprometerte demasiado y mantén una línea de retorno. "+answer("keeper")+" Revisa los goles recibidos uno por uno: la causa puede ser colectiva.";
  if(/\b(quien me pas|quien me dio|a quien le pas|con quien conect|mejor socio|mas pases con|mas pases me)\w*\b/.test(q)){
    const incoming=/\b(quien me|mas pases me)\b/.test(q), edges=Array.isArray(adv?.red)?adv.red.filter(e=>e.equipo===own&&String(incoming?e.hasta:e.desde)===String(p.id)).sort((x,y)=>y.n-x.n):[];
    if(!edges.length)return "No hay conexiones de pase suficientes en esta muestra para identificar un socio.";
    const top=edges.slice(0,3).map(e=>{const j=d.jugadores.find(j=>String(j.id)===String(incoming?e.desde:e.hasta));return (j?.nombre||"jugador")+" ("+count(e.n)+")";});
    return observed+(incoming?"Tus principales conexiones de pases recibidos detectadas: ":"Tus principales conexiones de pases completados detectadas: ")+top.join(", ")+". La red contiene las conexiones registradas, no todas las oportunidades.";
  }
  if(/\b(vamos ganando|vamos perdiendo|ultimo minuto|queda poco tiempo|proteger el resultado|mantener la ventaja|buscar el empate)\b/.test(q))return "Con ventaja, prioriza posesión segura y cobertura; no te encierres persiguiendo la pelota. Si necesitas empatar, aumenta apoyos y amplitud sin abandonar toda la defensa. En los últimos instantes, evita regalar transiciones. El marcador no dice por sí solo cuándo conviene arriesgar.";
  if(/\b(me bloqueo|me pongo nervioso|me pongo nerviosa|me frustro|me da miedo|me desconcentro|tilt|me enojo)\b/.test(q))return "Después de un fallo, vuelve a una decisión sencilla: recupera tu posición y ofrece un apoyo. No intentes compensarlo forzando una jugada difícil. En práctica, simula situaciones con presión y evalúa tus decisiones, no solo los goles. No puedo medir tu estado mental desde los datos.";
  if(/\b(toco mucho|toco poco|pido mucho|pido poco|debo tocar mas|debo tocar menos)\b/.test(q))return observed+answer("possession");
  if(/\b(puesto me recom|que puesto|en que puesto|me conviene jugar de|mejor posicion|mas ofensivo|mas defensivo)\w*\b/.test(q))return observed+"No te asignaría un puesto solo por la nota. "+answer("position")+" "+answer("role")+" Si me dices si prefieres construir juego, recuperar, definir o atajar, podemos diseñar una práctica.";
  let ks=detect(q);
  // Input gestual propio de Haxball: distinguir pregunta de pase y visión.
  if(ks.includes("vision")&&ks.includes("position")&&/\b(mirar|mirada|vision|leer|escane\w*)\b/.test(q))ks=ks.filter(k=>k!=="position");
  if(ks.includes("keeper")&&ks.includes("shot")&&!/\b(mis tiros|mis goles|remat\w*|defin\w*)\b/.test(q))ks=ks.filter(k=>k!=="shot");
  if(ks.length===0&&(!general||practice||compare)&&(follow||practice||compare))ks=priorTopics.length?priorTopics.slice(0,2):[];
  // "¿Por qué?" después de un análisis general utiliza su prioridad no repetida.
  if(ks.length===0&&(!general||practice)&&(follow||practice)&&prev.length&&prev.some(s=>/\b(mejor\w*|analiz\w*|consej\w*)\b/.test(s)))ks=[priority];
  if(compare)return observed+comparison(ks);
  if((quantify||/\b(tiempo en cancha|tiempo jugado|cuanto jugue)\b/.test(q))&&/\b(tiempo|minutos|segundos|jugue)\b/.test(q)&&!ks.includes("possession"))return observed+"Tiempo observado en cancha: "+tiempo(p.segundos)+". No incluye necesariamente todo el tiempo de la grabación.";
  if(quantify&&ks.includes("pass"))return observed+passData+(num(a?.progresivos)?" Pases progresivos estimados: "+a.progresivos+".":"");
  if(quantify&&ks.includes("shot"))return observed+shotData+" Goles atribuidos: "+count(p.goles)+".";
  if(quantify&&ks.includes("defend"))return observed+recoveryData;
  if(quantify&&ks.includes("keeper"))return observed+"Atajadas detectadas: "+count(p.atajadas)+". No puedo calcular la tasa de atajadas sin todos los tiros recibidos.";
  if(practice){const selected=ks.filter(k=>exercise[k]);if(!selected.length)selected.push(priority);return observed+"Te propongo "+(selected.length>1?"estos ejercicios:":"este ejercicio:")+"\n"+selected.slice(0,3).map(k=>exercise[k]).join("\n");}
  if(!ks.length&&(!q||general))return observed+summary();
  if(ks.length){
    if(follow&&prev.length&&/\b(no funciona|no me funciona|no me sale|sigo fallando|otra forma|otra opcion|otro consejo|otra manera)\b/.test(q)){const k=ks[0];return observed+"Prueba una alternativa más simple: "+(exercise[k]||exercise[priority])+" Empieza sin presión y luego aumenta la dificultad. Si me cuentas qué parte no te sale, podemos ajustar el ejercicio.";}
    // En una frase extensa, tratar varios temas sin repetir el diagnóstico.
    const meaningful=ks.filter(k=>!(k==="decision"&&ks.length>1&&!/\b(decisi\w*|decid\w*|riesgo|apurar\w*|nervios\w*)\b/.test(q)));
    ks=meaningful.length?meaningful:ks;
    if(why&&ks.length===1){const k=ks[0];if(k==="grade")return observed+"La nota tiene una base de 6 y pondera goles, asistencias, atajadas, autogoles y transiciones de pase. "+passData+" No describe todo tu aporte sin balón ni demuestra que hayas jugado mal.";if(k==="pass"||k==="vision")return observed+answer(k,"why");if(previous&&exercise[k])return observed+"La idea es mejorar una decisión que sí puedes practicar, no culparte por el resultado. "+exercise[k]+" No puedo demostrar una causa concreta solo con estas estadísticas.";}
    if(follow&&previous&&q.length<45&&/\b(ejemplo|como lo hago|como hago eso|que hago entonces|mas detalle|explica)\b/.test(q)&&exercise[ks[0]])return observed+"Concretamente: "+exercise[ks[0]];
    return observed+ks.slice(0,3).map(k=>answer(k,why?"why":"normal")).filter(Boolean).join("\n");
  }
  if(/\b(que hago|como juego|que cambio|que debo|que puedo|por que|y ahora|entonces|como deberia|como puedo|que harias|que haria)\b/.test(q))return observed+"Si te refieres a tu rendimiento, empezaría por esta prioridad: "+answer(priority)+" Si hablas de una jugada concreta, dime qué hiciste y qué opciones tenías.";
  return "No entendí exactamente la situación. ¿Te refieres a algo que pasó durante el partido, a tu forma de jugar o a un ejercicio? Cuéntame qué ocurrió y qué quieres conseguir; te ayudaré con los datos que sí tengo.";
}
module.exports={gigliotti};
