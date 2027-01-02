// La capa de T3A en la cancha de las salas: lo que se dibuja adentro del lienzo de Haxball, en el mismo cuadro.
// `capaSala` viaja como texto adentro de game-min.js (la agrega parches_juego.js), así que no puede usar nada de afuera.
// Sólo mira el estado del juego y dibuja: no toca la física, ni lo que se manda a la sala, ni lo que ven los demás.
// N = cómo se llama cada cosa en esta versión de Haxball (los nombres cambian: los encuentra `encontrarNombres`).
// Si algo falla 3 veces, la capa se apaga sola y Haxball sigue dibujando como siempre.

const CAPA_BASE = { pastoRealista: false, pastoEstilo: "natural", pastoFranjas: "vertical", pisoFutsal: "cemento", pisadas: false, sueloRasgado: true, sombraFichas: true, relieveFichas: true, redT3A: true, genteT3A: true, festejoVisual: true, golVisual: true, toque: "no", toquePos: "arriba", estela: false, halo: false, haloColor: "#ffffff", haloTam: 25,
                    mini: false, miniPos: "abajo-der", miniTam: 220, miniOpacidad: 0.75, miniZoom: 1, pelota: "no", pelFoto: "", pelColor: "#ffffff", pelColor2: "#111111", lineas: 3, borde: 2, flechas: 1, lado: "no", falseo: false,
                    fps: 0, graba: false, conexion: "auto", camisetas: null, clipSeg: 30 };  // fps 0 = a la par del monitor, 5000 = sin límite · graba = guardar los últimos segundos (clips y repetición)

// Un solo despertar pendiente, cancelación independiente y salida segura al modo Monitor.
function crearPlanificador(env, rapido, fps, alDibujar) {
  const pendientes=new Map(), canal=new env.MessageChannel();
  let id=0, despertando=false, temporizador=null, siguiente=0, coste=.4, epoca=0;
  let rawHasta=0,ultimaDOM=-Infinity,ultimaTarde=-Infinity,frenoHasta=0,reducirHasta=0,pulsos=0,reservas=0,protecciones=0,cedidos=0;
  let urgenteHasta=0,ultimoDibujo=-Infinity,ultimoAdelanto=-Infinity,adelantados=0;
  const entradas=[];
  const ahora=()=>env.performance.now();
  function despertar(){
    if(despertando||temporizador!==null)return;
    let hay=false;for(const f of pendientes.values())if(f.raf==null){hay=true;break;}
    if(!hay)return;
    despertando=true;canal.port2.postMessage(epoca);
  }
  function cancelarEspera(){epoca++;despertando=false;if(temporizador!==null){env.clearTimeout(temporizador);temporizador=null;}}
  // Señal anónima de Windows: ceder hasta 2 ms, no generar ni interceptar teclas.
  function pulsoNativo(){
    const t=ahora();pulsos++;
    if(!rapido()||!(Number(fps())>0)||t-ultimaDOM<8||t<rawHasta||t<frenoHasta||!pendientes.size)return;
    rawHasta=t+2;reservas++;cancelarEspera();despertar();
  }
  function entrada(demora,proteger=true){
    const t=ahora();ultimaDOM=t;rawHasta=0;
    if(Number.isFinite(demora)&&demora>=0&&demora<=10000){
      entradas.push({t,demora});if(entradas.length>64)entradas.shift();
      if(proteger&&Number(fps())>0){
        if(demora<6&&t>=frenoHasta&&t>=reducirHasta)urgenteHasta=t+8;else urgenteHasta=0;
        if(demora>12){protecciones++;frenoHasta=Math.max(frenoHasta,t+120);reducirHasta=Math.max(reducirHasta,t+220);ultimaTarde=-Infinity;}
        else if(demora>=6){
          if(t-ultimaTarde<=500){protecciones++;reducirHasta=Math.max(reducirHasta,t+150);ultimaTarde=-Infinity;}
          else ultimaTarde=t;
        }
      }
    }
    if(proteger&&pendientes.size){cancelarEspera();despertar();}
  }
  function estadoEntrada(){
    const t=ahora(),v=entradas.filter(e=>t-e.t<=10000).map(e=>e.demora).sort((a,b)=>a-b);
    const r=n=>Math.round(n*10)/10;
    return {n:v.length,p95:v.length?r(v[Math.ceil(v.length*.95)-1]):null,max:v.length?r(v.at(-1)):null,protecciones,reducido:t<reducirHasta,freno:t<frenoHasta};
  }
  function reiniciarEntrada(){
    rawHasta=frenoHasta=reducirHasta=urgenteHasta=0;ultimoDibujo=ultimoAdelanto=-Infinity;adelantados=0;ultimaDOM=ultimaTarde=-Infinity;entradas.length=0;pulsos=reservas=protecciones=cedidos=0;
  }
  function nativo(){
    for(const [k,f] of pendientes){
      if(f.raf!=null)continue;
      f.raf=env.requestAnimationFrame(t=>{if(pendientes.delete(k))f.fn(t);});
    }
  }
  canal.port1.onmessage=({data})=>{
    if(data!==epoca)return;
    despertando=false;
    if(!pendientes.size)return;
    const t=ahora(),objetivo=Number(fps())*(t<reducirHasta?.5:1);
    if(!rapido()||!(objetivo>0)||t<frenoHasta){siguiente=0;nativo();return;}
    if(t<rawHasta){
      const token=epoca;temporizador=env.setTimeout(()=>{temporizador=null;if(token===epoca)despertar();},Math.max(1,rawHasta-t));return;
    }
    // Si hay eventos de entrada esperando, ceder al próximo cuadro nativo.
    try{if(env.navigator?.scheduling?.isInputPending?.()){cedidos++;siguiente=0;nativo();return;}}catch{}
    const falta=siguiente-ahora();
    // Un único dibujo adelantado por pulsación, respetando coste y protección.
    const puedeAdelantar=t<urgenteHasta&&t>=reducirHasta&&t-ultimoAdelanto>=8;
    const esperaSegura=Math.max(.8,coste*1.55)-(t-ultimoDibujo);
    const urgente=puedeAdelantar&&esperaSegura<=0;
    if(falta>.8&&!urgente){
      const espera=puedeAdelantar?Math.min(falta-.4,Math.max(1,esperaSegura)):falta-.4;
      temporizador=env.setTimeout(()=>{temporizador=null;despertar();},Math.max(1,espera));return;
    }
    let k,f;
    for(const [key,value] of pendientes)if(value.raf==null){k=key;f=value;break;}
    if(!f)return;
    pendientes.delete(k);
    const inicio=ahora();
    if(falta>.8&&urgente){ultimoAdelanto=inicio;adelantados++;}
    ultimoDibujo=inicio;urgenteHasta=0;
    try{f.fn(inicio);}finally{
      const duracion=Math.max(.05,ahora()-inicio);
      coste=coste*.88+duracion*.12;alDibujar(duracion);
      siguiente=inicio+Math.max(1000/objetivo,Math.min(40,coste*1.55),.8);
      despertar();
    }
  };
  return {
    pedir(fn){if(!rapido()||!(Number(fps())>0))return env.requestAnimationFrame(fn);
      const k=--id;pendientes.set(k,{fn,raf:null});despertar();return k;},
    cancelar(k){if(k>=0){env.cancelAnimationFrame(k);return;}
      const f=pendientes.get(k);if(f?.raf!=null)env.cancelAnimationFrame(f.raf);pendientes.delete(k);},
    actualizar(){cancelarEspera();
      siguiente=0;coste=.4;urgenteHasta=0;if(!rapido()||!(Number(fps())>0)||ahora()<frenoHasta)nativo();else despertar();},
    entrada,pulsoNativo,estadoEntrada,reiniciarEntrada,
    estado:()=>({pendientes:pendientes.size,coste,pulsos,reservas,cedidos,adelantados})
  };
}

// Modo 5000: ancla la presentación al monitor, pero intercala trabajo en tareas independientes.
 // MessageChannel evita el mínimo de 4 ms de los timers encadenados en Chromium/Windows.
function crearPlanificadorFluido(env, activo, canvasComun, turbo=()=>false, objetivo=()=>0, factorRed=()=>1, optimizado=true, adaptativo=()=>false, ligero=()=>false, colaEntrada=false, dibujoInmediato=false) {
  const pendientes=new Map(), canal=new env.MessageChannel();
  let id=-1000000000,raf=null,extra=null,epoca=0,ultimo=null,periodo=16.67,muestras=[],lentos=[],
      coste=.6,pico=.6,estable=0,frioHasta=0,fallos=0,nativos=0,extras=0,intermedios=0,ancla=0,mensaje=false,ultimaEntrada=-Infinity,cedidos=0,mediciones=0;
  let cuotaLigera=0,restoLigero=0;
  let mensajePrioritario=false,priorizados=0,reintentoEntrada=false,serialMensaje=0,prioridadFallida=false;
  let leveDesde=-Infinity,sanas=0,ultimaSana=-Infinity,recuperadas=0;
  let solicitudesPrioridad=0,sinMargenEntrada=0;
  // A/B: un único turno microtask por refresco, tras entrega confirmada,
  // sólo si el navegador puede avisar de entradas pendientes.
  const microCompatible=dibujoInmediato&&optimizado&&!colaEntrada&&typeof env.queueMicrotask==="function"&&typeof env.navigator?.scheduling?.isInputPending==="function";
  let microUsada=false,microSolicitudes=0,microEjecutados=0,microCedidos=0,microCaducados=0;
  // Experimento A/B: una única tarea de dibujo de prioridad modificable.
  const colaCompatible=colaEntrada&&optimizado&&typeof env.scheduler?.postTask==="function"&&typeof env.TaskController==="function";
  let controladorTarea=null,colaFallida=false,tareasCola=0,promociones=0,ejecutadasCola=0,fallosCola=0;
  function cancelarTareaCola(){const c=controladorTarea;controladorTarea=null;if(c)try{c.abort();}catch{}}
  let factor=1,recuperacion=0,ultimoSalto=-Infinity,saltos=0,limites=0,ultimaDOM=-Infinity,rawHasta=0,pulsos=0,reservas=0;
  const entradas=[];let ultimaTarde=-Infinity,proteccionesEntrada=0,entradaHasta=0,entradaFrenoHasta=0,urgenteHasta=0,extraUrgente=false;
  const ahora=()=>env.performance.now();
  const cuotaFija=()=>ligero()||(!adaptativo()&&Number(objetivo())>0&&Number(objetivo())<=480);
  const extremo=()=>Number(objetivo())===1100||adaptativo()||cuotaFija();
  function reducir(){factor=Math.max(.25,factor*.65);recuperacion=0;limites++;cancelarExtra();}
  function cancelarExtra(){epoca++;serialMensaje++;mensaje=false;mensajePrioritario=false;cancelarTareaCola();if(extra!==null){env.clearTimeout(extra);extra=null;}}
  function enfriar(ms=450){cancelarExtra();estable=0;frioHasta=Math.max(frioHasta,ahora()+ms);}
  function agendar(){if(raf===null&&pendientes.size)raf=env.requestAnimationFrame(principal);}
  function medirCoste(inicio){const dur=Math.max(.05,ahora()-inicio);coste=coste*.86+dur*.14;pico=Math.max(dur,pico*.90);}
  function dibujarUno(k,t){
    const f=pendientes.get(k);if(!f)return;
    pendientes.delete(k);
    const inicio=ahora();try{f(t);}finally{medirCoste(inicio);}
  }
  function dibujarPendientes(t){
    // El bucle normal mantiene un callback. Con varios, conservar la semántica
    // de snapshot de rAF: los callbacks recién registrados esperan otro turno.
    if(optimizado&&pendientes.size===1){dibujarUno(pendientes.keys().next().value,t);return true;}
    const lista=[...pendientes.keys()];dibujar(lista,t);return lista.length>0;
  }
  function dibujar(lista,t){
    if(!lista.length)return;
    const inicio=ahora();
    try{for(const k of lista){const f=pendientes.get(k);if(!f)continue;pendientes.delete(k);f(t);}}
    finally{const dur=Math.max(.05,ahora()-inicio);coste=coste*.86+dur*.14;pico=Math.max(dur,pico*.90);}
  }
  // Reserva tiempo para el compositor, el teclado y la próxima actualización.
  function margen(){return Math.max(.8,coste*1.22,pico*1.06)+Math.max(.65,periodo*.13);}
  function limiteExtras(){
    const n=Number(objetivo());
    // Modo adaptativo: dimensiona el trabajo por el coste observado y el refresco real.
    // Deja reserva al compositor, al teclado y a la siguiente actualización.
    const reserva=Math.max(1.1,periodo*.18);
    const fijo=n>0?Math.min(18,Math.max(0,Math.ceil(n*periodo/1000)-1)):(turbo()?6:2);
    const medido=()=>Math.min(18,Math.max(0,Math.floor((periodo-reserva)/Math.max(.45,coste*1.16,pico*.92))-1));
    const base=adaptativo()?medido():cuotaFija()?Math.min(cuotaLigera,medido()):fijo;
    const adaptado=extremo()?Math.min(base,Math.max(1,Math.floor(base*factor))):base;
    const presupuesto=Math.floor(adaptado*factorRed());
    return ahora()<entradaHasta?Math.floor(presupuesto/2):presupuesto;
  }
  function margenOriginal(){return activo()&&canvasComun()&&estable>=8&&ahora()>=frioHasta&&ahora()>=entradaFrenoHasta&&ahora()>=rawHasta&&
    pendientes.size&&(intermedios<limiteExtras()||
      (!cuotaFija()&&!extraUrgente&&ahora()<urgenteHasta&&ahora()>=entradaHasta&&factor===1&&factorRed()===1&&intermedios===limiteExtras()&&intermedios<18&&coste<periodo*.22&&pico<periodo*.35))&&ahora()+margen()<ancla+periodo;}
  function hayMargen(){
    if(!optimizado)return margenOriginal();
    if(!activo()||!canvasComun()||estable<8||!pendientes.size)return false;
    const t=ahora();
    if(t<frioHasta||t<entradaFrenoHasta||t<rawHasta||t+margen()>=ancla+periodo)return false;
    const n=limiteExtras();
    return intermedios<n||(!cuotaFija()&&!extraUrgente&&t<urgenteHasta&&t>=entradaHasta&&factor===1&&factorRed()===1&&intermedios===n&&intermedios<18&&coste<periodo*.22&&pico<periodo*.35);
  }
  // isInputPending es una pista del navegador, nunca sustituye los manejadores del juego.
  function entradaPendiente(){
    try{return env.navigator?.scheduling?.isInputPending?.()===true;}catch{return false;}
  }
  // Sólo el dibujo solicitado tras un cambio de control real puede adelantar
  // una tarea normal. Se conserva el presupuesto y la reserva del monitor.
  // No se ejecuta dentro del teclado ni se generan comandos del juego.
  function adelantarConfirmada(){
    if(!microCompatible||microUsada||!hayMargen()||cuotaFija())return false;
    microUsada=true;microSolicitudes++;
    // El turno normal permanece como salida segura. Ambos comparten un token,
    // por lo que no se ejecutan dos dibujos por la misma solicitud.
    const token=mensaje?serialMensaje:++serialMensaje;
    if(!mensaje){mensaje=true;canal.port2.postMessage(token);}
    try{
      env.queueMicrotask(()=>{
        if(token!==serialMensaje||!mensaje){microCaducados++;return;}
        ejecutarExtra(token,true,true);
      });
    }catch{microCedidos++;}
    return true;
  }
  function enviarExtra(prioritario=false){
    // Los cuadros nativos no pasan por esta cola. El dibujo extra ordinario
    // queda por debajo de la interacción del navegador; una entrada real
    // eleva la MISMA tarea, sin competir con un segundo MessageChannel.
    if(colaCompatible&&!colaFallida){
      if(!hayMargen())return;
      if(mensaje){
        if(prioritario&&controladorTarea&&!mensajePrioritario){
          try{controladorTarea.setPriority("user-blocking");mensajePrioritario=true;promociones++;}catch{fallosCola++;}
        }
        return;
      }
      const token=++serialMensaje;mensaje=true;mensajePrioritario=prioritario;
      let iniciado=false;
      const fallback=()=>{
        if(iniciado||token!==serialMensaje||!mensaje)return;
        controladorTarea=null;colaFallida=true;fallosCola++;mensajePrioritario=false;
        canal.port2.postMessage(token);
      };
      try{
        const c=new env.TaskController({priority:prioritario?"user-blocking":"background"});
        controladorTarea=c;tareasCola++;if(prioritario)promociones++;
        env.scheduler.postTask(()=>{
          iniciado=true;
          if(token!==serialMensaje||!mensaje)return;
          controladorTarea=null;ejecutadasCola++;
          ejecutarExtra(token,mensajePrioritario);
        },{signal:c.signal}).catch(fallback);
        return;
      }catch{fallback();return;}
    }
    const prioridad=prioritario&&optimizado&&!prioridadFallida&&typeof env.scheduler?.postTask==="function";
    if(mensaje&&(!prioridad||mensajePrioritario))return;
    if(!hayMargen())return;
    // Si ya hay un mensaje normal, no se cancela: las dos tareas comparten
    // un identificador y sólo la primera puede consumir el dibujo.
    const normalPendiente=mensaje;
    const token=normalPendiente?serialMensaje:++serialMensaje;
    mensaje=true;
    if(prioridad){
      mensajePrioritario=true;
      let iniciado=false;
      const fallback=()=>{
        if(iniciado)return;
        prioridadFallida=true;
        if(token!==serialMensaje||!mensaje)return;
        mensajePrioritario=false;
        if(!normalPendiente)canal.port2.postMessage(token);
      };
      try{
        env.scheduler.postTask(()=>{iniciado=true;ejecutarExtra(token,true);},{priority:"user-blocking"}).catch(fallback);
        return;
      }catch{fallback();return;}
    }
    canal.port2.postMessage(token);
  }
  function pedirExtra(urgente=false){
    if(mensaje||extra!==null||!hayMargen())return;
    const token=epoca,resto=ancla+periodo-ahora()-margen();
    // Competitivo: tareas cortas y cooperativas, sin espera artificial si sobra margen.
    if(adaptativo()||cuotaFija()||turbo()&&(extremo()||coste<periodo*.30&&pico<periodo*.40)){enviarExtra();return;}
    // Si hay tiempo, separar el extra del cuadro nativo aproximadamente medio refresco.
    // Al llegar una tecla se adelanta la tarea, no se ejecuta dentro de su manejador.
    const espera=intermedios===0?periodo*.44-(ahora()-ancla):1;
    const puedeEsperar=resto>Math.max(4.2,espera+.8);
    if(urgente||(intermedios===0&&!puedeEsperar)){enviarExtra();return;}
    if(puedeEsperar&&(intermedios===0||coste<periodo*.24&&pico<periodo*.33))
      extra=env.setTimeout(()=>{extra=null;if(epoca===token)enviarExtra();},Math.max(1,espera));
  }
  // Una señal Raw Input no contiene teclas y nunca las genera. Reserva como máximo
  // 2 ms para que Chromium entregue la entrada; si ya llegó al DOM, no hace nada.
  function pulsoNativo(){
    if(!activo()||!canvasComun())return;
    const t=ahora();pulsos++;
    if(t-ultimaDOM<8||t<rawHasta||!hayMargen())return;
    rawHasta=t+2;reservas++;cancelarExtra();
    const token=epoca;extra=env.setTimeout(()=>{extra=null;if(token===epoca)pedirExtra(true);},2);
  }
  function entrada(demora,proteger=true,confirmada=false){
    const t=ahora();ultimaDOM=t;rawHasta=0;
    const valida=Number.isFinite(demora)&&demora>=0&&demora<=10000;
    const prioritario=optimizado&&confirmada&&proteger&&valida&&demora<=12;
    if(valida){
      entradas.push({t,demora});if(entradas.length>64)entradas.shift();
      if(proteger&&demora>12){
        urgenteHasta=0;proteccionesEntrada++;ultimaTarde=-Infinity;cancelarExtra();
        entradaFrenoHasta=Math.max(entradaFrenoHasta,t+120);entradaHasta=Math.max(entradaHasta,t+220);
        leveDesde=-Infinity;sanas=0;ultimaSana=-Infinity;return;
      }
      if(demora>=6){
        sanas=0;ultimaSana=-Infinity;
        if(proteger&&t-ultimaTarde<=500){
          const grave=t<entradaHasta&&leveDesde===-Infinity;
          proteccionesEntrada++;ultimaTarde=-Infinity;entradaHasta=Math.max(entradaHasta,t+150);
          leveDesde=grave?-Infinity:t;urgenteHasta=0;
          // El comando confirmado ya salió. Puede anticipar un dibujo de
          // la cuota REDUCIDA (nunca añadir otro por encima de ella).
          if(!prioritario)return;
        }else ultimaTarde=t;
      }
      // Una reducción leve puede recuperarse antes sólo con evidencia de
      // tres entregas sanas separadas, 60 ms de protección cumplidos,
      // cadencia estable y sin congestión. Los frenos graves no se acortan.
      if(prioritario&&extremo()&&!cuotaFija()&&t<entradaHasta&&t>=entradaFrenoHasta&&
        Number.isFinite(leveDesde)&&t-leveDesde>=60&&estable>=8&&t>=frioHasta&&
        factor===1&&factorRed()===1&&t-ultimoSalto>500){
        if(demora<4){
          if(t-ultimaSana>=8){sanas++;ultimaSana=t;}
          if(sanas>=3){entradaHasta=0;leveDesde=-Infinity;sanas=0;ultimaSana=-Infinity;ultimaTarde=-Infinity;recuperadas++;}
        }else{sanas=0;ultimaSana=-Infinity;}
      }else{sanas=0;ultimaSana=-Infinity;if(t>=entradaHasta)leveDesde=-Infinity;}
      if(demora>=5){urgenteHasta=0;if(!confirmada)return;}
      if(proteger&&demora<5&&t>=entradaHasta&&t>=entradaFrenoHasta)urgenteHasta=t+Math.min(8,periodo);
    }
    if(adaptativo()&&confirmada&&!Number.isFinite(demora)&&proteger&&t>=entradaHasta&&t>=entradaFrenoHasta)urgenteHasta=t+Math.min(8,periodo);
    ultimaEntrada=t;
    if(prioritario)solicitudesPrioridad++;
    if(!hayMargen()){if(prioritario)sinMargenEntrada++;return;}
    if(extra!==null){env.clearTimeout(extra);extra=null;}
    if(prioritario){if(!(demora<4&&adelantarConfirmada()))enviarExtra(!(microCompatible&&!cuotaFija()));return;}
    pedirExtra(true);
  }
  function ejecutarExtra(data,prioritario=false,desdeMicro=false){
    if(data!==serialMensaje||!mensaje)return;
    if(desdeMicro){
      let libre=false;try{libre=env.navigator.scheduling.isInputPending()===false;}catch{}
      if(!libre||!hayMargen()){microCedidos++;return;}
    }
    mensaje=false;mensajePrioritario=false;
    if(!hayMargen())return;
    if(!desdeMicro&&entradaPendiente()){
      cedidos++;
      // Una sola nueva oportunidad cooperativa por refresco si una entrada
      // pendiente acaba de bloquear la tarea. Evita el timer encadenado de
      // 4 ms sin crear un bucle ocupado ni saltarse la cola de teclado.
      if(optimizado&&!reintentoEntrada&&ancla+periodo-ahora()-margen()>.35){
        reintentoEntrada=true;enviarExtra();return;
      }
      if(ancla+periodo-ahora()-margen()>4.3){const token=epoca;extra=env.setTimeout(()=>{extra=null;if(token===epoca)enviarExtra();},1);}
      return;
    }
    const k=pendientes.keys().next();if(k.done)return;
    if(intermedios>=limiteExtras())extraUrgente=true;
    if(prioritario)priorizados++;if(desdeMicro)microEjecutados++;
    urgenteHasta=0;if(optimizado)dibujarUno(k.value,ahora());else dibujar([k.value],ahora());extras++;intermedios++;
    if(ahora()>ancla+periodo){if(extremo())reducir();else enfriar(150);return;}
    if(ahora()>ancla+periodo*.92)return;
    agendar();pedirExtra();
  }
  canal.port1.onmessage=({data})=>ejecutarExtra(data);
  function recalibrar(){
    cancelarExtra();ultimo=null;muestras=[];lentos=[];periodo=16.67;estable=0;mediciones=0;
    // Una nueva vista no hereda el presupuesto ni las pausas del menú anterior.
    coste=pico=.6;factor=1;recuperacion=0;fallos=0;cuotaLigera=restoLigero=0;
    frioHasta=entradaHasta=entradaFrenoHasta=rawHasta=urgenteHasta=0;extraUrgente=false;reintentoEntrada=false;microUsada=false;leveDesde=-Infinity;sanas=0;ultimaSana=-Infinity;
    ultimaEntrada=ultimaDOM=ultimaTarde=ultimoSalto=-Infinity;
  }
  function principal(t){
    raf=null;cancelarExtra();ancla=ahora();intermedios=0;extraUrgente=false;urgenteHasta=0;reintentoEntrada=false;microUsada=false;
    if(!activo()){if(ultimo!==null)recalibrar();dibujarPendientes(t);agendar();return;}
    const delta=ultimo===null?0:t-ultimo;ultimo=t;
    if(delta>0){
      if(muestras.length>=8&&delta>periodo*1.50){
        fallos++;saltos++;
        // Un salto aislado no debe dejar el juego a frecuencia de monitor durante
        // medio segundo. Reducimos los extras; los saltos repetidos o graves sí enfrían.
        if(extremo()&&delta<periodo*2.5&&ahora()-ultimoSalto>500)reducir();
        else enfriar(extremo()?Math.min(600,180+fallos*60):Math.min(1500,250+fallos*100));
        ultimoSalto=ahora();
        if(delta<=45&&(!lentos.length||Math.abs(delta-lentos[lentos.length-1])<delta*.12))lentos.push(delta);
        else lentos=delta<=45?[delta]:[];
        if(lentos.length>=6){muestras=lentos.slice();periodo=[...lentos].sort((a,b)=>a-b)[3];lentos=[];fallos=0;frioHasta=ahora()+450;}
      }else if(delta>=1.5&&delta<=45){
        lentos=[];muestras.push(delta);if(muestras.length>20)muestras.shift();
        if(muestras.length<=8||++mediciones%8===0){const orden=[...muestras].sort((a,b)=>a-b);periodo=orden[Math.floor(orden.length*.5)];}
        if(delta<periodo*1.25){estable++;if(extremo()&&factor<1&&++recuperacion>=8){factor=Math.min(1,factor+.12);recuperacion=0;}if(estable%60===0)fallos=Math.max(0,fallos-1);}else estable=Math.max(0,estable-3);
      }
    }
    if(!activo())estable=0;
    if(cuotaFija()){
      // Reparte los extras fraccionarios sin acumular deuda por cuadros perdidos.
      const presupuesto=Math.max(0,Number(objetivo())*periodo/1000-1)+restoLigero;
      cuotaLigera=Math.min(18,Math.floor(presupuesto+1e-8));
      restoLigero=Math.max(0,presupuesto-cuotaLigera);
    }
    if(dibujarPendientes(t))nativos++;
    agendar();
    // Si el cuadro principal fue demasiado caro no entra otro, pero probamos de nuevo en el siguiente.
    pedirExtra(ahora()-ultimaEntrada<periodo*.5);
  }
  function estadoEntrada(){
    const t=ahora(),v=entradas.filter(e=>t-e.t<=10000).map(e=>e.demora).sort((a,b)=>a-b);
    const redondear=n=>Math.round(n*10)/10;
    return {n:v.length,p95:v.length?redondear(v[Math.ceil(v.length*.95)-1]):null,max:v.length?redondear(v.at(-1)):null,protecciones:proteccionesEntrada,reducido:t<entradaHasta,freno:t<entradaFrenoHasta};
  }
  return {
    pedir(fn){const k=--id;pendientes.set(k,fn);agendar();return k;},
    cancelar(k){pendientes.delete(k);if(!pendientes.size){if(raf!==null){env.cancelAnimationFrame(raf);raf=null;}cancelarExtra();}},
    actualizar(){recalibrar();entradas.length=0;proteccionesEntrada=0;saltos=limites=pulsos=reservas=priorizados=recuperadas=solicitudesPrioridad=sinMargenEntrada=tareasCola=promociones=ejecutadasCola=fallosCola=microSolicitudes=microEjecutados=microCedidos=microCaducados=0;agendar();},
    enfriar,entrada,estadoEntrada,pulsoNativo,recalibrar,
    congestión(ms,demora){if(extremo()&&demora<20){reducir();}else enfriar(extremo()?Math.min(700,ms):ms);},
    acelerando:()=>activo()&&ahora()>=frioHasta,
    estado:()=>({hz:muestras.length>=8?Math.round(1000/periodo):null,muestrasHz:muestras.length,coste,pico,nativos,extras,cedidos,saltos,limites,factor,pulsos,reservas,priorizados,recuperadas,solicitudesPrioridad,sinMargenEntrada,colaEntrada,colaCompatible,colaFallida,tareasCola,promociones,ejecutadasCola,fallosCola,dibujoInmediato,microCompatible,microSolicitudes,microEjecutados,microCedidos,microCaducados,acelerado:activo()&&ahora()>=frioHasta,frio:ahora()<frioHasta,pendientes:pendientes.size})
  };
}

// Mide espera de tareas locales, no ping. Sólo durante el juego y sin enviar paquetes.
function crearGuardianLatencia(env, alCongestion){
  const ahora=()=>env.performance.now(), periodo=200;
  let timer=null,esperado=0,ultimo=-Infinity,demora=0,pico=0,lentos=0,proteccionHasta=0;
  function parar(){if(timer!==null){env.clearTimeout(timer);timer=null;}lentos=0;ultimo=-Infinity;proteccionHasta=0;}
  function agendar(t){esperado=t+periodo;timer=env.setTimeout(medir,periodo);}
  function medir(){
    timer=null;const t=ahora();
    if(t-ultimo>1500){parar();return;}
    demora=Math.max(0,t-esperado);pico=Math.max(demora,pico*.86);
    lentos=demora>=9?lentos+1:0;
    // Un bloqueo grande o dos medianos: se pausa sólo la generación de cuadros extra.
    if(demora>=20||lentos>=2){const hasta=t+Math.min(2500,700+demora*18);
      if(hasta>proteccionHasta+150){proteccionHasta=hasta;alCongestion(hasta-t,demora);}
      lentos=0;
    }
    agendar(t);
  }
  return {latido(){const t=ahora();if(ultimo===-Infinity){demora=pico=0;proteccionHasta=0;}ultimo=t;if(timer===null)agendar(t);},parar,
    estado:()=>({demora:Math.round(demora),pico:Math.round(pico),proteccion:ahora()<proteccionHasta,activo:timer!==null})};
}

// Prueba local acotada: reduce sólo dibujos extra si el ping del juego supera
// repetidamente el RTT ICE. No modifica candidatos, tráfico, ni extrapolación.
function crearProtectorRed(reloj){
  let fase="normal",hasta=0,descanso=0,base=[],prueba=[],inicios=0,resultado=null;
  const med=a=>{const v=a.slice().sort((x,y)=>x-y);return v[Math.floor(v.length/2)];};
  function reset(){fase="normal";hasta=descanso=0;base=[];prueba=[];inicios=0;resultado=null;}
  function actualizar(t){
    if(fase!=="normal"&&t>=hasta){fase="normal";base=[];prueba=[];descanso=t+60000;}
  }
  function muestra(ping,rtt,habilitado){
    const t=reloj.now();actualizar(t);
    if(!habilitado){if(fase!=="normal"||base.length)reset();return;}
    if(!Number.isFinite(ping)||!Number.isFinite(rtt)||rtt<=0||ping<0){base=[];return;}
    if(fase==="prueba"){
      // descartar el primer intervalo tras el cambio de presupuesto.
      if(t<hasta-6000)return;
      prueba.push({ping,rtt});
      if(prueba.length<3)return;
      const b=med(base.map(x=>x.ping)),a=med(prueba.map(x=>x.ping)),r0=med(base.map(x=>x.rtt)),r1=med(prueba.map(x=>x.rtt));
      const mejora=b-a,estable=Math.abs(r0-r1)<=Math.max(12,r0*.2);
      resultado={antes:b,despues:a,rttAntes:r0,rttDespues:r1,mejora,confirmada:estable&&mejora>=25};
      if(resultado.confirmada){fase="protegido";hasta=t+30000;}
      else {fase="normal";descanso=t+60000;base=[];prueba=[];}
      return;
    }
    if(fase!=="normal"||t<descanso)return;
    if(ping>=100&&ping-rtt>=40){base.push({ping,rtt});if(base.length>3)base.shift();}
    else base=[];
    if(base.length===3){fase="prueba";hasta=t+10000;prueba=[];inicios++;}
  }
  return {muestra,reset,factor(){actualizar(reloj.now());return fase==="normal"?1:.5;},
    estado(){actualizar(reloj.now());return {fase,inicios,resultado,factor:fase==="normal"?1:.5};}};
}

// Lee el par seleccionado por el transporte; no envía datos de diagnóstico a la red.
function resumirRuta(datos){
  const transporte=[...datos.values()].find(x=>x.type==="transport"&&x.selectedCandidatePairId);
  const par=(transporte&&datos.get(transporte.selectedCandidatePairId))||[...datos.values()].find(x=>x.type==="candidate-pair"&&x.nominated&&x.state==="succeeded");
  if(!par)return {conexiones:1,ms:null};
  const mio=datos.get(par.localCandidateId)||{},suyo=datos.get(par.remoteCandidateId)||{};
  const familia=c=>{const a=c.address||c.ip||"";return a.includes(":")?"IPv6":/^\d{1,3}(\.\d{1,3}){3}$/.test(a)?"IPv4":null;};
  const local=familia(mio),remota=familia(suyo);const ip=remota||local;
  const protocolo=["udp","tcp"].includes(mio.protocol)?mio.protocol:["udp","tcp"].includes(suyo.protocol)?suyo.protocol:null;
  return {conexiones:1,ipv6:ip?ip==="IPv6":null,localFamilia:local,remotaFamilia:remota,protocolo,relay:mio.candidateType==="relay"||suyo.candidateType==="relay",
    tipo:suyo.candidateType||null,descartes:Number.isFinite(par.packetsDiscardedOnSend)?par.packetsDiscardedOnSend:null,ms:Number.isFinite(par.currentRoundTripTime)?Math.round(par.currentRoundTripTime*1000):null};
}

// Encuadre panorámico: usa los límites del mapa y la misma unidad de la arena.
function encuadrePanoramico(w,h,X,Y,arena=true,extX=X,extY=Y,ciudad=false){
  if(![w,h,X,Y].every(n=>Number.isFinite(n)&&n>0))return null;
  const u=Math.max(12,Math.min(X,Y)*.12),margen=arena?u*(ciudad?14.1:12.8):Math.max(20,u*.7);
  const bx=Math.max(X+margen,Number.isFinite(extX)?extX+u*.5:0);
  const by=Math.max(Y+margen,Number.isFinite(extY)?extY+u*.5:0);
  const k=Math.min(w*.94/(2*bx),h*.86/(2*by));
  return {k,x:w/2,y:h*.48,bx,by};
}

function capaSala(N, BASE, crearPlanificador, crearPlanificadorFluido, crearGuardianLatencia, resumirRuta, tiempoCine, encuadreCine, muestraCine, puntoCine, resolucionReplay, encuadrePanoramico, crearProtectorRed, AB) {
  "use strict";
  if (window.__RC) return;
  AB=AB||{};
  let aj = { ...BASE }, fallas = 0, fallasInicio=0, epocaFallas=0, panorama=false, panoramaZoom=1, zoomManual=1, panoramaDibujo=false;
  // La presentación de baja latencia puede mostrar un frame a medio dibujar
  // (cancha sin discos). Pedir un contexto compuesto cuando se usa la arena.
  // No cambia VSync del sistema ni el reloj adaptativo.
  if(!AB.canvasOriginal&&typeof HTMLCanvasElement!=="undefined"){
    const anterior=HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext=function(tipo,opciones,...resto){
      if(tipo==="2d"&&opciones?.desynchronized===true&&(aj.arenaT3A!==false||!!aj.fps))
        return anterior.call(this,tipo,{...opciones,desynchronized:false},...resto);
      return anterior.call(this,tipo,opciones,...resto);
    };
  }
  let sala = null, yo = null, toque = null, rastro = [];
  const color = (n) => "#" + ((n >>> 0) & 0xffffff).toString(16).padStart(6, "0");
  const pos = (disco) => disco[N.pos];
  const num = (v, min, max, def) => (Number.isFinite(+v) ? Math.min(max, Math.max(min, +v)) : def);

  // Un fallo de una decoración no apaga la captura de posiciones ni la identidad.
  // Tras tres fallos se bloquea sólo ese hook; el reloj deja de añadir cuadros extra.
  function cuidado(fn, critico=false) {
    let locales=0, epoca=-1;
    return function (...args) {
      if(epoca!==epocaFallas){epoca=epocaFallas;locales=0;}
      if(locales>=3)return undefined;
      try { return fn(...args); } catch(e) {
        locales++;fallas++;if(critico)fallasInicio++;
        if(locales===3)console.warn("T3A: hook desactivado; reloj original",e);
        return undefined;
      }
    };
  }
  const pelotaDe = (s) => s[N.juego][N.fisica][N.discos][0];
  const jugadoresEnCancha = (s) => s[N.jugadores].filter((j) => j[N.disco] != null);

  // quién la tocó último: el que está pegado a la pelota, o el que patea teniéndola al alcance (4, como en Haxball)
  function mirarToque(s, pelota) {
    const p = pos(pelota);
    let mejor = null, cerca = Infinity;
    // Sin array temporal de jugadores por muestra. La prueba por ejes
    // descarta contactos imposibles antes de hypot (misma distancia final).
    const radioPelota=pelota[N.radio];
    for (const j of s[N.jugadores]) {
      const disco=j[N.disco];if(disco==null)continue;
      const d=pos(disco), dx=d.x-p.x,dy=d.y-p.y,r=disco[N.radio],umbral=j[N.patea]?4:0.6;
      const alcance=r+radioPelota+umbral;
      if(Number.isFinite(alcance)&&alcance>=0&&(Math.abs(dx)>alcance+1e-7||Math.abs(dy)>alcance+1e-7))continue;
      const aire = Math.hypot(dx,dy) - r - radioPelota;
      if (aire < umbral && aire < cerca) { mejor = j; cerca = aire; }
    }
    if (mejor) toque = { id: mejor[N.id], nombre: String(mejor[N.nombre] || ""), color: color(mejor[N.equipo][N.color]) };
  }

  // cuál es el dibujo de mi jugador: para ponerle mi foto sólo a él, aunque haya otro con el mismo nick
  const mios = window.__rvMios = new WeakSet(), yaMarcado = new WeakMap(), marcaTiempo=new WeakMap();
  function marcarMio(dib, miId) {
    const t=performance.now(),prev=marcaTiempo.get(dib);if(prev&&prev.id===miId&&t-prev.t<200)return;marcaTiempo.set(dib,{id:miId,t});
    for (const m of Object.values(dib)) {
      const h = m instanceof Map ? m.get(miId) : null;
      if (!h || yaMarcado.get(dib) === h) continue;
      yaMarcado.set(dib, h);
      for (const x of Object.values(h)) if (x && x.canvas && x.canvas.width === 64) mios.add(x.canvas);
    }
  }
  // ---------- las camisetas que elegiste (camisetas.js) ----------
  // La sala manda: /colors tiene prioridad. Las camisetas locales sólo sustituyen el color original sin personalizar.
  let kits = null, miEquipo = 0, ultimaSala = null;
  // el mapa de la sala como texto .hbs, con la misma función con la que Haxball lo exporta. Si el que lo hizo no deja
  // guardarlo, Haxball lanza un error y acá tampoco se guarda.
  function mapa() {
    const s = ultimaSala, e = s && ((s[N.juego] && s[N.juego][N.estadio]) || s[N.estadio]);
    if (!e || !N.exportar) return { error: "sala" };
    try { return { texto: e[N.exportar]() }; } catch { return { error: "protegido" }; }
  }
  const stockCamiseta = [0, 0xE56E56, 0x5689E5];
  const nativoVisto = [false,false,false], kitReal = [null,null,null];
  let codigoKits = null;
  function reiniciarKits() {
    nativoVisto[1] = nativoVisto[2] = false;
    kitReal[1] = kitReal[2] = null;
    const st = document.documentElement.style;
    for (const lado of ["rojo","azul"]) {
      st.removeProperty("--rv-kit-real-"+lado);
      st.removeProperty("--rv-kit-real-tinta-"+lado);
    }
  }
  function verificarSalaKits() {
    const codigo = window.__rvSala?.c || null;
    if (codigoKits !== null && codigo !== codigoKits) reiniciarKits();
    codigoKits = codigo;
  }
  function mostrarKitReal(k,equipo) {
    const c = k[N.kitColores], a = k[N.kitAngulo], t = k[N.kitLetra];
    if (!c || !c.length) return;
    const previo = kitReal[equipo];
    if (previo && previo.a===a && previo.t===t && previo.c.length===c.length &&
        previo.c[0]===c[0] && previo.c[1]===c[1] && previo.c[2]===c[2]) return;
    kitReal[equipo] = {a,t,c:Array.from(c)};
    const lado = equipo===1?"rojo":"azul", st = document.documentElement.style;
    const fondo = c.length===1?color(c[0]):"linear-gradient("+(a*360/256+90)+"deg,"+
      Array.from(c,(n,i)=>color(n)+" "+(i*100/c.length)+"% "+((i+1)*100/c.length)+"%").join(",")+")";
    st.setProperty("--rv-kit-real-"+lado,fondo);
    st.setProperty("--rv-kit-real-tinta-"+lado,color(c[c.length-1]));
  }
  function camiseta(suya, equipo) {
    if (!kits || fallas >= 3 || (equipo !== 1 && equipo !== 2) || !suya) return suya;
    const c = suya[N.kitColores];
    if (!c || !c.length) return suya;
    const original = c.length===1 && c[0]===stockCamiseta[equipo] && suya[N.kitLetra]===0xffffff && suya[N.kitAngulo]===0;
    if (!original && !dibujandoAparte) nativoVisto[equipo] = true;
    let elegida = suya;
    if (original && !nativoVisto[equipo]) {
      if (kits.para === "mio") elegida = miEquipo ? (equipo === miEquipo ? kits.rojo : kits.azul) : suya;
      else elegida = equipo === 1 ? kits.rojo : kits.azul;
    }
    if (!dibujandoAparte) mostrarKitReal(elegida,equipo);
    return elegida;
  }
  function mirarEquipo(s) {
    const j = N.kitEquipo ? s[N.jugadores].find((x) => x[N.id] === yo) : null, eq = j && j[N.equipo] ? j[N.equipo][N.kitEquipo] : 0;
    if (eq !== miEquipo) { miEquipo = eq; document.documentElement.dataset.rvEquipo = eq; }
  }
  function armarKits(k) {
    if (!k || !N.kitAngulo || !["lados", "mio"].includes(k.para)) return null;
    const uno = (x) => ({ [N.kitAngulo]: x.a & 255, [N.kitLetra]: x.t & 0xffffff, [N.kitColores]: x.c.slice(0, 3).map((n) => n & 0xffffff) });
    try { return { para: k.para, rojo: uno(k.rojo), azul: uno(k.azul) }; } catch { return null; }
  }
  let diagnosticoHasta=0;
  let vistaPartidoActiva=window.__t3aVistaPartido!==false;
  const vistaDisponible=()=>vistaPartidoActiva&&!document.hidden;
  let dibujoInicio=null,dibujoDesde=0,dibujoSuma=0,dibujoMax=0,dibujoN=0,dibujoP95=null;
  const dibujoHist=new Uint32Array(129);
  function limpiarMedicion(){dibujoInicio=null;dibujoDesde=dibujoSuma=dibujoMax=dibujoN=0;dibujoP95=null;dibujoHist.fill(0);delete document.documentElement.dataset.t3aDibujo;}
  function finMedicion(){
    if(dibujoInicio===null)return;
    const t=performance.now(),ms=t-dibujoInicio;dibujoInicio=null;
    if(ms<0||ms>5000)return;
    if(!dibujoN)dibujoDesde=t;
    dibujoSuma+=ms;dibujoMax=Math.max(dibujoMax,ms);dibujoN++;dibujoHist[Math.min(128,Math.ceil(ms*8))]++;
    if(t-dibujoDesde>=1000){
      let acumulado=0,percentil=0;
      for(;percentil<128;percentil++){acumulado+=dibujoHist[percentil];if(acumulado>=Math.ceil(dibujoN*.95))break;}
      dibujoP95=percentil===128?"≥16 ms":(percentil/8).toFixed(3)+" ms";dibujoHist.fill(0);document.documentElement.dataset.t3aDibujo=(dibujoSuma/dibujoN).toFixed(1)+" / "+dibujoMax.toFixed(1)+" ms";dibujoSuma=dibujoMax=dibujoN=0;}
  }
  const escalasCompetitivas=new WeakMap();
  function aplicarEscalaCompetitiva(dib){
    if(!dib||!N.escala)return;
    const n=N.escala;let control=escalasCompetitivas.get(dib);
    if(aj.modoCompetitivo===true||aj.modoEquipoLigero===true){
      if(!control){
        const desc=Object.getOwnPropertyDescriptor(dib,n);
        if(!desc||!desc.configurable||!desc.writable||!Number.isFinite(desc.value))return;
        control={desc,valor:desc.value};
        Object.defineProperty(dib,n,{configurable:true,enumerable:desc.enumerable,
          get:()=>aj.modoEquipoLigero===true?Math.min(control.valor,Math.min(.5,aj.escalaPreferida||1)):aj.modoCompetitivo===true?Math.min(control.valor,Math.min(.75,aj.escalaPreferida||1)):control.valor,set:v=>{control.valor=v;}});
        escalasCompetitivas.set(dib,control);
      }
    }else if(control){
      Object.defineProperty(dib,n,{...control.desc,value:control.valor});
      escalasCompetitivas.delete(dib);
    }
  }
  let estadoRecNativo=null, dibujoRecNativo=null;
  const inicio = cuidado((s, miId, dibujador) => {
    if(prueba&&!prueba.fin&&dibujador!==aparte&&s[N.juego]&&vistaDisponible())prueba.cpuInicio=performance.now();
    if (dibujador !== aparte || !aparte) ultimaSala = s;
    if (dibujador && aj.modoCompetitivo!==true) marcarMio(dibujador, miId);
    if (dibujador === aparte) { window.__TP?.preparar(s); return; }  // sólo geometría, no el estado del partido
    if(kits) verificarSalaKits();
    if(enPantalla!==dibujador){zoomManual=1;panoramaZoom=1;panorama=false;}
    enPantalla = dibujador; panoramaDibujo=false;
    aplicarEscalaCompetitiva(dibujador);
    window.__TP?.perfilInicio?.(!!s[N.juego]&&vistaDisponible());
    if((aj.medirDibujo===true||(diagnosticoHasta&&diagnosticoHasta>performance.now()))&&s[N.juego]&&vistaDisponible())dibujoInicio=performance.now();else {diagnosticoHasta=0;if(dibujoN||dibujoInicio!==null||document.documentElement.dataset.t3aDibujo)limpiarMedicion();}
    if (yo !== miId) { yo = miId; window.__TE?.identidad(miId);document.documentElement.dataset.rvYo = miId; }  // para el VOS de la lista: hay quien juega con tu mismo nick
    if (aj.graba) guardarCuadro(s, dibujador);
    const juego = s[N.juego];
    // Una señal por transición real del motor; ningún IPC, DOM ni sondeo por frame.
    const jugandoRec=!!juego;
    if(jugandoRec!==estadoRecNativo||dibujoRecNativo!==dibujador){
      const primera=dibujoRecNativo!==dibujador||estadoRecNativo===null;
      dibujoRecNativo=dibujador;estadoRecNativo=jugandoRec;
      queueMicrotask(()=>{try{document.dispatchEvent(new CustomEvent("t3a-rec-partido",{detail:jugandoRec?(primera?"parcial":"inicio"):"fin"}));}catch{}});
    }
    if(juego&&vistaDisponible()&&aj.fps&&!AB.guardiaOff&&AB.reloj!=="original"&&aj.protegerLatencia!==false)guardia.latido();else guardia.parar();
    if (window.__RE) window.__RE.mirar(s, miId);
    window.__TP?.observar(s);
    mirarLado(s);
    if (kits && kits.para === "mio") mirarEquipo(s);
    if (juego == null) { if(fpsDesde)resetIntervalo(); sala = null; toque = null; rastro = []; intento = null; antesPelota=null;roll=0;giro=0; return; }
    if (aj.falseo && N.teclas) mirarFalseo(s);
    if (sala !== juego[N.fisica]) { if(sala===null && vistaDisponible())resetHistorial(); sala = juego[N.fisica]; rastro = []; }
    const pelota = pelotaDe(s), p = pos(pelota);
    if (aj.toque !== "no") mirarToque(s, pelota);
    if (aj.estela) {
      const u = rastro[rastro.length - 1];
      if (u && Math.hypot(u.x - p.x, u.y - p.y) > 120) rastro = [];  // saque: la pelota volvió al medio
      const t=performance.now();
      rastro.push({ x: p.x, y: p.y, t });
      while (rastro.length > 90 || (rastro.length && rastro[0].t < t - 450)) rastro.shift();
    } else if (rastro.length) rastro = [];
  },true);

  // ---------- jugar siempre del mismo lado ----------
  // El rojo ataca hacia la derecha y el azul hacia la izquierda. Si mi equipo arranca del otro lado del que elegí, la cancha
  // se dibuja espejada y mi izquierda se manda como derecha (la sala no se entera de nada).
  let dadoVuelta = false, teclado = null;
  const espejo = () => (dibujandoAparte ? vueltaAparte : dadoVuelta);
  function mirarLado(s) {
    let vuelta = false;
    if (!AB.entradaOriginal && aj.lado !== "no" && N.numEquipo) {
      const j = s[N.jugadores].find((x) => x[N.id] === yo), eq = j ? j[N.equipo][N.numEquipo] : 0;
      vuelta = (eq === 1 && aj.lado === "der") || (eq === 2 && aj.lado === "izq");
    }
    if (vuelta === dadoVuelta) return;
    dadoVuelta = vuelta;
    const t = teclado;
    // si cambió con una flecha apretada, se manda de nuevo para el lado que ahora corresponde
    if (t && t[N.ultimasTeclas] & 12) setTimeout(() => { if (t[N.ultimasTeclas] & 12) { t[N.ultimasTeclas] = -1; t[N.mandarTeclas](); } }, 0);
  }
  function entrada(teclas, quien) {
    teclado = quien;
    return dadoVuelta ? (teclas & ~12) | ((teclas & 4) << 1) | ((teclas & 8) >> 1) : teclas;
  }

  // ---------- avisar falseo ----------
  // Lo que ves adelanta lo que todavía no confirmó el host. Si en tu pantalla la patada salió y el host no la cuenta
  // (vuelve atrás, o pasa el tiempo sin que cuente), fue un falseo: borde rojo.
  let intento = null, usada = false, real = -1e9, aviso = -1e9;
  function mirarFalseo(s) {
    const j = s[N.jugadores].find((x) => x[N.id] === yo), t = performance.now();
    if (!j || !j[N.disco]) { intento = null; usada = false; return; }
    const tecla = (j[N.teclas] & 16) !== 0;
    if (!tecla) usada = false;  // cada vez que se aprieta vale una sola patada
    else if (!usada && !j[N.patea]) {  // en pantalla, la patada ya salió
      usada = true;
      if (!intento && t - real > 80) intento = { t, vuelta: 0 };
    }
    if (!intento) return;
    if (!tecla || !j[N.patea]) intento.vuelta = 0;
    else if (!intento.vuelta) intento.vuelta = t;  // volvió atrás: el host todavía me tiene sin patear
    if ((intento.vuelta && t - intento.vuelta > 80) || t - intento.t > 900) { aviso = t; intento = null; }
  }
  function pateo(j) {
    if(j&&!dibujandoAparte)window.__TP?.patada(j);
    if (!j || j[N.id] !== yo) return;
    real = performance.now(); intento = null;
  }

  // debajo de los discos, con las coordenadas de la cancha
  const abajo = cuidado((c, s) => {
    if(!dibujandoAparte) contextoReal=c;
    if (dibujandoAparte) {
      window.__TP?.redes(c,s);
      if(cineActivo){
        matrizAparte=c.getTransform();
        if(fondoCine){fondoCine.getContext("2d").drawImage(c.canvas,0,0);fondoDisponible=true;}
      }
      return;
    }
    const tmEstadio=window.__TP?.perfilMarca?.();
    if (window.__RE) window.__RE.dibujar(c, s);
    window.__TP?.perfilFin?.("estadio",tmEstadio);
    window.__TP?.dibujar(c, s);  // el estadio (estadio.js)
    const pelota = pelotaDe(s), r = pelota[N.radio];
    const largo = rastro.length;
    if (aj.estela && largo > 2) {
      c.save();
      c.lineCap = "butt";
      c.strokeStyle = toque && aj.toque !== "no" ? toque.color : color(pelota[N.color]);
      for (let i = 1; i < largo; i++) {
        // Con lineCap butt, los segmentos de longitud cero no aportan píxeles.
        if(rastro[i-1].x===rastro[i].x&&rastro[i-1].y===rastro[i].y)continue;
        c.globalAlpha = 0.5 * (i / largo) ** 2;
        c.lineWidth = Math.max(1, 2 * r * (i / largo));
        c.beginPath(); c.moveTo(rastro[i - 1].x, rastro[i - 1].y); c.lineTo(rastro[i].x, rastro[i].y); c.stroke();
      }
      c.restore();
    }
    if (aj.halo) {
      const j = s[N.jugadores].find((x) => x[N.id] === yo);
      if (j && j[N.disco]) {
        const d = j[N.disco];
        c.save();
        c.globalAlpha = 0.75; c.strokeStyle = aj.haloColor; c.lineWidth = 3;
        c.beginPath(); c.arc(pos(d).x, pos(d).y, Math.max(aj.haloTam, d[N.radio] + 4), 0, 2 * Math.PI); c.stroke();
        c.restore();
      }
    }
  });

  // ---------- la pelota a tu gusto: se dibuja justo encima de la de la sala, del mismo tamaño ----------
  let dibujoPelota = null, giro = 0, antesPelota = null;
  let esfera=null, esferaPedido=0, roll=0;
  const modoEsfera=()=>aj.pelota==="3d"||aj.pelota==="personalizada";
  // Proyección esférica ortográfica. Textura y luz se hornean en sprites de 96 px;
  // durante el partido sólo se selecciona un sprite y se dibuja una imagen.
  function prepararEsfera(){
    const pedido=++esferaPedido;
    esfera=null;roll=0;antesPelota=null;
    if(!modoEsfera())return;
    const T=96,K=24, textura=document.createElement("canvas");textura.width=textura.height=T;
    const tx=textura.getContext("2d",{willReadFrequently:true});
    const fondo=()=>{tx.fillStyle=aj.pelColor;tx.fillRect(0,0,T,T);tx.drawImage(armarPelota("clasica"),0,0,T,T);};
    const diferir=f=>typeof requestIdleCallback==="function"?requestIdleCallback(f,{timeout:300}):setTimeout(f,0);
    function construir(){
      if(pedido!==esferaPedido)return;
      try{
        const tex=tx.getImageData(0,0,T,T).data,mapa=[];
        for(let y=0;y<T;y++)for(let x=0;x<T;x++){
          const px=(x+.5-T/2)/(T/2),py=(y+.5-T/2)/(T/2),rr=px*px+py*py;
          if(rr>=1)continue;
          const z=Math.sqrt(1-rr),u=.5+Math.atan2(px,z)/Math.PI,v=.5+Math.asin(py)/Math.PI;
          const luz=.53+.47*Math.max(0,-px*.43-py*.48+z*.76);
          const brillo=36*Math.pow(Math.max(0,-px*.25-py*.32+z*.91),24);
          mapa.push([4*(y*T+x),u,Math.max(0,Math.min(T-1,Math.floor(v*T))),luz,brillo,Math.min(255,(1-Math.sqrt(rr))*T*128)]);
        }
        const cuadros=[];
        function uno(){
          if(pedido!==esferaPedido)return;
          try{
            const l=document.createElement("canvas");l.width=l.height=T;const g=l.getContext("2d"),im=g.createImageData(T,T),d=im.data;
            const fase=cuadros.length/K;
            for(const [i,u,y,luz,brillo,a] of mapa){
              const x=Math.floor((((u+fase)%1+1)%1)*T),j=(y*T+x)*4;
              d[i]=tex[j]*luz+brillo;d[i+1]=tex[j+1]*luz+brillo;d[i+2]=tex[j+2]*luz+brillo;d[i+3]=a;
            }
            g.putImageData(im,0,0);cuadros.push(l);
            if(cuadros.length<K)diferir(uno);else esfera=cuadros;
          }catch{esfera=null;}
        }
        diferir(uno);
      }catch{esfera=null;}
    }
    if(aj.pelota==="personalizada"&&aj.pelFoto){
      const im=new Image();im.onload=()=>{if(pedido!==esferaPedido)return;tx.fillStyle=aj.pelColor;tx.fillRect(0,0,T,T);tx.drawImage(im,0,0,T,T);diferir(construir);};
      im.onerror=()=>{if(pedido!==esferaPedido)return;fondo();diferir(construir);};im.src=aj.pelFoto;
    }else{fondo();diferir(construir);}
  }
  function armarPelota(modo=aj.pelota) {
    const l = document.createElement("canvas"), T = 96, m = T / 2, g = l.getContext("2d"); l.width = l.height = T;
    g.fillStyle = aj.pelColor; g.beginPath(); g.arc(m, m, m, 0, 7); g.fill(); g.save(); g.clip(); g.fillStyle = g.strokeStyle = aj.pelColor2;
    const punta = (x, y, r, n, adentro, a0) => { g.beginPath(); for (let i = 0; i < n * (adentro ? 2 : 1); i++) { const a = a0 + (i * 2 * Math.PI) / (n * (adentro ? 2 : 1)), q = adentro && i % 2 ? r * adentro : r; g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } g.closePath(); g.fill(); };
    if (modo === "clasica" || modo === "estrellas") {
      const e = modo === "estrellas";
      punta(m, m, e ? 19 : 16, 5, e ? 0.42 : 0, -Math.PI / 2);
      for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + (i * 2 * Math.PI) / 5; if (!e) { g.lineWidth = 4; g.beginPath(); g.moveTo(m + Math.cos(a) * 16, m + Math.sin(a) * 16); g.lineTo(m + Math.cos(a) * 34, m + Math.sin(a) * 34); g.stroke(); } punta(m + Math.cos(a) * 42, m + Math.sin(a) * 42, e ? 14 : 14, 5, e ? 0.42 : 0, a + (e ? 0 : Math.PI)); }
    } else if (modo === "banda") { g.translate(m, m); g.rotate(-Math.PI / 4); g.fillRect(-T, -T * 0.16, 2 * T, T * 0.32); }
    g.restore();
    return l;
  }
  function pintarPelota(c, pelota) {
    const p = pos(pelota), r = pelota[N.radio];
    if(!Number.isFinite(r)||r<=0||!p)return;
    dibujoPelota = dibujoPelota || armarPelota(modoEsfera()?"clasica":aj.pelota);
    if(!dibujandoAparte){
      if (antesPelota) { const dx=p.x-antesPelota.x,dy=p.y-antesPelota.y,d=Math.hypot(dx,dy);
        if(d<40){const signo=Math.sign(Math.abs(dx)>=Math.abs(dy)?dx:dy)||1;giro=(giro+(d/r)*.35*signo)%(2*Math.PI);roll=(roll+(d/r)*signo/(2*Math.PI))%1;}
      }
      if(antesPelota){antesPelota.x=p.x;antesPelota.y=p.y;}else antesPelota={x:p.x,y:p.y};
    }
    c.save();
    const es3d=modoEsfera()&&esfera;
    if(es3d){
      const n=esfera.length,i=Math.floor(((roll%1+1)%1)*n)%n;
      c.drawImage(esfera[i],p.x-r,p.y-r,2*r,2*r);
    }else{c.translate(p.x,p.y);c.rotate(giro);c.drawImage(dibujoPelota,-r,-r,2*r,2*r);}
    c.strokeStyle="#000";c.lineWidth=aj.borde;c.beginPath();c.arc(es3d?p.x:0,es3d?p.y:0,r,0,7);c.stroke();c.restore();
  }

  // arriba de todo: el aro del último toque, el cartel y el minimapa
  const arriba = cuidado((c, s, marcador, chat) => {
    const pelota = pelotaDe(s);
    const tmPelota=dibujandoAparte?null:window.__TP?.perfilMarca?.();
    if (aj.pelota !== "no") pintarPelota(c, pelota);  // también en los clips
    window.__TP?.perfilFin?.("pelota",tmPelota);
    if (dibujandoAparte) return;
    try {
    contarFPSReal(c,!!s[N.juego]);
    window.__TP?.principal(c);
    const tmRelieve=window.__TP?.perfilMarca?.();
    window.__TP?.arriba(c, s, enPantalla);
    window.__TP?.perfilFin?.("relieve",tmRelieve);
    if (toque && (aj.toque === "aro" || aj.toque === "ambos")) {
      c.save();
      c.strokeStyle = toque.color; c.lineWidth = 3;
      c.beginPath(); c.arc(pos(pelota).x, pos(pelota).y, pelota[N.radio] + 4, 0, 2 * Math.PI); c.stroke();
      c.restore();
    }
    if(!(aj.mini || (toque&&(aj.toque==="cartel"||aj.toque==="ambos")) || (aj.falseo && performance.now()-aviso<420)))return;
    c.save();
    c.resetTransform();
    const e = c.canvas.clientHeight ? c.canvas.height / c.canvas.clientHeight : 1;  // píxeles del lienzo por píxel de pantalla
    c.scale(e, e);
    // el rectángulo libre entre el marcador y el chat
    const zona = { w: c.canvas.width / e, desde: marcador / e, hasta: (c.canvas.height - chat) / e };
    if (toque && (aj.toque === "cartel" || aj.toque === "ambos")) cartel(c, zona);
    if (aj.mini) minimapa(c, s, zona);
    const hace = performance.now() - aviso;
    if (aj.falseo && hace < 420) {
      c.globalAlpha = Math.min(1, (420 - hace) / 260);
      c.strokeStyle = "#a5121a"; c.lineWidth = 12;
      c.strokeRect(0, zona.desde, zona.w, zona.hasta - zona.desde);
    }
    c.restore();
    } finally { window.__TP?.perfilCierre?.();if(dibujoInicio!==null)finMedicion();
      if(prueba&&!prueba.fin&&prueba.cpuInicio!==null){const ms=performance.now()-prueba.cpuInicio;if(ms>=0&&prueba.cpu.length<100000)prueba.cpu.push(ms);prueba.cpuInicio=null;} }
  });

  function lugar(donde, w, h, zona) {
    const [v, l] = donde.split("-");
    return { x: l === "izq" ? 14 : l === "der" ? zona.w - w - 14 : (zona.w - w) / 2,
             y: v === "arriba" ? zona.desde + 14 : zona.hasta - h - 14 };
  }

  function cartel(c, zona) {
    c.font = "600 14px 'Segoe UI', system-ui, sans-serif";
    const nombre = toque.nombre.length > 22 ? toque.nombre.slice(0, 21) + "…" : toque.nombre;
    const w = c.measureText(nombre).width + 40, h = 28, { x, y } = lugar(aj.toquePos, w, h, zona);
    c.fillStyle = "rgba(10,10,12,.72)";
    c.beginPath(); c.roundRect(x, y, w, h, 14); c.fill();
    c.fillStyle = toque.color; c.strokeStyle = "rgba(255,255,255,.85)"; c.lineWidth = 1.5;
    c.beginPath(); c.arc(x + 15, y + h / 2, 6, 0, 2 * Math.PI); c.fill(); c.stroke();
    c.fillStyle = "#fff"; c.textAlign = "left"; c.textBaseline = "middle";
    c.fillText(nombre, x + 28, y + h / 2 + 0.5);
  }

  function minimapa(c, s, zona) {
    const est = s[N.juego][N.estadio], ancho = est[N.limiteX] * 2, alto = est[N.limiteY] * 2;
    if (!(ancho > 0 && alto > 0)) return;
    const k = Math.min(aj.miniTam / ancho, zona.w * 0.45 / ancho, (zona.hasta - zona.desde) * 0.5 / alto);
    const w = ancho * k, h = alto * k, { x, y } = lugar(aj.miniPos, w, h, zona);
    c.globalAlpha = aj.miniOpacidad;
    c.fillStyle = "#14161a";
    c.beginPath(); c.roundRect(x, y, w, h, 8); c.fill();
    c.save();
    c.clip();
    // con zoom, sigue a la pelota sin salirse de la cancha
    const z = aj.miniZoom, kz = k * z, b = pos(pelotaDe(s)), tope = (v, max) => Math.max(-max, Math.min(max, v));
    c.translate(x + w / 2, y + h / 2); c.scale(espejo() ? -kz : kz, kz);
    if (z > 1) c.translate(-tope(b.x, (ancho / 2) * (1 - 1 / z)), -tope(b.y, (alto / 2) * (1 - 1 / z)));
    c.strokeStyle = "rgba(255,255,255,.55)"; c.lineWidth = 1.2 / kz;
    c.beginPath();
    for (const seg of est[N.segmentos]) {
      if (!seg[N.segVisible]) continue;
      const a = pos(seg[N.segDe]), b = pos(seg[N.segA]);
      if (0 * seg[N.segCurva] !== 0) { c.moveTo(a.x, a.y); c.lineTo(b.x, b.y); continue; }
      const m = seg[N.segCentro], r = Math.hypot(a.x - m.x, a.y - m.y), desde = Math.atan2(a.y - m.y, a.x - m.x);
      c.moveTo(a.x, a.y); c.arc(m.x, m.y, r, desde, Math.atan2(b.y - m.y, b.x - m.x));
    }
    c.stroke();
    const punto = (d, r, relleno, borde) => {
      c.beginPath(); c.arc(pos(d).x, pos(d).y, r / kz, 0, 2 * Math.PI);
      c.fillStyle = relleno; c.fill();
      if (borde) { c.strokeStyle = borde; c.lineWidth = 1.5 / kz; c.stroke(); }
    };
    for (const j of jugadoresEnCancha(s)) punto(j[N.disco], j[N.id] === yo ? 5 : 4, color(j[N.equipo][N.color]), j[N.id] === yo ? "#fff" : null);
    const pelota = pelotaDe(s);
    punto(pelota, 3, color(pelota[N.color]), "#000");
    c.restore();
  }

  // ---------- los últimos segundos, sin grabar video ----------
  // Grabar video todo el tiempo es lo que más pesaba (en una PC sin codificador en la placa lo comprime el procesador).
  // Acá se guardan sólo las posiciones de cada cuadro y, cada medio segundo, cómo está armada la sala (colores, camisetas,
  // zoom). El video se dibuja recién cuando hace falta, con el mismo dibujador de Haxball y la misma cámara.
  let SEGUNDOS = 38;  // lo que dura un clip y un poco más (el del gol se arma cuando termina la repetición)
  const CADA = 1000 / 60 - 1.5;
  let cuadros = [], molde = null, aparte = null, dibujandoAparte = false, vueltaAparte = false, principal = null, armando = false, registroEnJuego=false, relojGrabado=null,cineActivo=false,matrizAparte=null,fondoCine=null,fondoDisponible=false;

  const conProto = (o, cambios) => Object.assign(Object.create(Object.getPrototypeOf(o)), o, cambios);
  function armarMolde(s, dib) {
    const juego = s[N.juego], fis = juego[N.fisica], mapa = new Map();
    const discos = fis[N.discos].map((d) => {
      const p = pos(d), n = conProto(d, { [N.pos]: conProto(p, {}) });
      mapa.set(d, n);
      return n;
    });
    const jugadores = s[N.jugadores].map((j) => conProto(j, { [N.disco]: j[N.disco] ? mapa.get(j[N.disco]) || null : null }));
    const lienzo = lienzoDe(dib);
    const firmaReplay=discos.length+":"+jugadores.map(j=>j[N.id]+":"+discos.indexOf(j[N.disco])).join("|");
    return { t: performance.now(), discos, jugadores,firmaReplay, activos: jugadores.filter((j) => j[N.disco]), vuelta: dadoVuelta, estadio: juego[N.estadio],
             w: lienzo.width, h: lienzo.height, zoom: dib[N.zoom], alto: dib[N.alto], escala: dib[N.escala],
             sala: conProto(s, { [N.jugadores]: jugadores, [N.juego]: conProto(juego, { [N.fisica]: conProto(fis, { [N.discos]: discos }) }) }) };
  }
  const lienzoDe = (dib) => dib.__rvLienzo || (dib.__rvLienzo = Object.values(dib).find((v) => v instanceof HTMLCanvasElement));

  function guardarCuadro(s, dib) {
    const juego = s[N.juego], t = performance.now(), ult = cuadros[cuadros.length - 1];
    if(juego==null){registroEnJuego=false;return;}
    const reloj=Number(juego[N.tiempo]);
    if(!registroEnJuego||(Number.isFinite(reloj)&&Number.isFinite(relojGrabado)&&reloj<relojGrabado-1)){
      cuadros=[];molde=null;registroEnJuego=true;
    }else if(!dib||(ult&&t-ult.t<CADA))return;
    if(!dib)return;relojGrabado=reloj;
    principal = dib;
    const discos = juego[N.fisica][N.discos], jugs = s[N.jugadores], lienzo = lienzoDe(dib);
    let activos = 0;
    for (const j of jugs) if (j[N.disco]) activos++;
    if (!molde || t - molde.t > 500 || molde.discos.length !== discos.length || molde.jugadores.length !== jugs.length ||
        molde.activos.length !== activos || molde.estadio !== juego[N.estadio] || molde.h !== lienzo.height || molde.w !== lienzo.width ||
        molde.vuelta !== dadoVuelta || molde.zoom !== dib[N.zoom] || molde.alto !== dib[N.alto]) molde = armarMolde(s, dib);
    const d = new Float32Array(2 + discos.length * 2 + activos * 3 + 3);
    let i = 0;
    d[i++] = dib[N.camara].x; d[i++] = dib[N.camara].y;
    for (const x of discos) { const p = x[N.pos]; d[i++] = p.x; d[i++] = p.y; }
    for (const j of jugs) if (j[N.disco]) { d[i++] = j[N.patea] ? 1 : 0; d[i++] = j[N.espera1]; d[i++] = j[N.espera2]; }
    d[i++] = juego[N.golesRojo] | 0; d[i++] = juego[N.golesAzul] | 0; d[i++] = juego[N.tiempo] | 0;
    cuadros.push({ t, molde, d });
    if (cuadros.length > SEGUNDOS * 75) cuadros.splice(0, cuadros.length - SEGUNDOS * 60);  // se tiran de a muchos: cuesta menos
  }

  function dibujarCuadro(c, w, h) {
    if (!aparte || aparte.constructor !== principal.constructor) aparte = new principal.constructor(false);
    const m = c.molde, l = lienzoDe(aparte), d = c.d;
    if (l.width !== w || l.height !== h) { l.width = w; l.height = h; }
    aparte[N.zoom] = m.zoom; aparte[N.alto] = m.alto; aparte[N.escala] = m.escala * (h / m.h);
    aparte[N.marcador] = 0; aparte[N.chat] = 0;
    let i = 0;
    aparte[N.camara].x = d[i++]; aparte[N.camara].y = d[i++];
    for (const x of m.discos) { const p = x[N.pos]; p.x = d[i++]; p.y = d[i++]; }
    for (const j of m.activos) { j[N.patea] = d[i++] === 1; j[N.espera1] = d[i++]; j[N.espera2] = d[i++]; }
    aparte[N.reloj] = performance.now() + 5;  // sin tiempo pasado, la cámara se queda en la que se guardó
    dibujandoAparte = true; vueltaAparte = m.vuelta;
    try { aparte[N.dibujar](m.sala, yo); } finally { dibujandoAparte = false; }
    return l;
  }
  // los cuadros de los últimos `seg` segundos, a `fps` parejos
  function elegir(seg, fps, antes = 0) {
    if (!cuadros.length) return [];
    const fin = cuadros[cuadros.length - 1].t - antes * 1000, ini = Math.max(cuadros[0].t, fin - seg * 1000), out = [];
    let k = 0;
    for (let t = ini; t <= fin; t += 1000 / fps) {
      while (k < cuadros.length - 1 && cuadros[k + 1].t <= t) k++;
      out.push(cuadros[k]);
    }
    return out;
  }
  const esperar = (ms) => new Promise((r) => setTimeout(r, ms));

  // arma el clip: de a un cuadro cada tanto, para que el partido siga sin tirones mientras tanto
  // el marcador arriba del video, con tus nombres y camisetas (en la sala es parte de la página, no de la cancha)
  function pintarMarcador(g, w, d) {
    const [r, a, t] = d.slice(-3), vuelta = kits && kits.para === "mio" && miEquipo === 2, e = w / 1280;
    const nombre = (x) => String(x || "").slice(0, 14), noms = [nombre(aj.marRojo), nombre(aj.marAzul)], ks = kits ? [kits.rojo, kits.azul] : null;
    if (vuelta) { noms.reverse(); if (ks) ks.reverse(); }
    if (kits && kits.para === "mio" && !miEquipo) ks.length = 0;
    const cols = [0, 1].map((i) => (ks && ks[i] ? ks[i][N.kitColores].map(color) : [i ? "#5689e5" : "#e56e56"]));
    const partes = [[noms[0], 20], [cols[0]], [String(r), 27], ["-", 22], [String(a), 27], [cols[1]], [noms[1], 20], [`${String(Math.floor(t / 60)).padStart(2, "0")}:${String(t % 60).padStart(2, "0")}`, 20]].filter((p) => p[0].length);
    g.save(); g.scale(e, e); g.textBaseline = "middle"; g.textAlign = "left";
    const fuente = (n) => { g.font = `800 ${n + 3}px "River Barlow","Barlow Condensed",Arial,sans-serif`; }, ancho = (p) => { if (p.length < 2) return 18; fuente(p[1]); return g.measureText(p[0]).width; };
    const AIRE = 12, total = partes.reduce((x, p) => x + ancho(p) + AIRE, 28);
    let x = 640 - total / 2;
    g.fillStyle = "rgba(11,11,11,.86)"; g.beginPath(); g.roundRect(x, -12, total, 54, 12); g.fill(); x += 20;
    for (const p of partes) {
      const n = ancho(p);
      if (p.length < 2) { p[0].forEach((c, i) => { g.fillStyle = c; g.fillRect(x + (i * 18) / p[0].length, 12, 18 / p[0].length + 0.4, 18); }); }
      else { g.fillStyle = "#f3e6cc"; g.fillText(p[0], x, 22); }
      x += n + AIRE;
    }
    g.restore();
  }
  // op: alto (720 o 1080), marcador (sí/no), antes (que termine hace tantos segundos)
  async function clip(seg, fps, op = {}) {
    if (armando) return { ocupado: true };
    const lista = elegir(seg, fps, op.antes || 0);
    if (lista.length < fps) return null;
    armando = true;
    let codificador = null;
    try {
      const m = lista[lista.length - 1].molde, grande = op.alto === 1080;
      // en 1080 se dibuja de nuevo a ese tamaño aunque tu ventana sea más chica: queda nítido
      const k = grande ? Math.min(1920 / m.w, 1080 / m.h) : Math.min(1, 1280 / m.w, 720 / m.h);
      const w = Math.max(2, Math.round(m.w * k) & ~1), h = Math.max(2, Math.round(m.h * k) & ~1);
      const pedazos = [], codec = grande && fps > 30 ? "avc1.4d002a" : "avc1.4d0028";
      let descripcion = null, error = null, mezcla = null;
      if (op.marcador && N.golesRojo) { mezcla = document.createElement("canvas"); mezcla.width = w; mezcla.height = h; try { await document.fonts.load('800 20px "River Barlow"'); } catch { /* va con otra letra */ } }
      codificador = new VideoEncoder({
        output: (p, meta) => {
          if (meta?.decoderConfig?.description) descripcion = new Uint8Array(meta.decoderConfig.description).slice();
          const datos = new Uint8Array(p.byteLength); p.copyTo(datos);
          pedazos.push({ datos, tipo: p.type, ts: p.timestamp, dur: Math.round(1e6 / fps) });
        },
        error: (e) => { error = e; } });
      codificador.configure({ codec, width: w, height: h, bitrate: grande ? (fps > 30 ? 14e6 : 9e6) : 5e6, framerate: fps, avc: { format: "avc" } });
      for (let i = 0; i < lista.length && !error; i++) {
        let dibujo = dibujarCuadro(lista[i], w, h);
        if (mezcla) { const g = mezcla.getContext("2d"); g.drawImage(dibujo, 0, 0); pintarMarcador(g, w, lista[i].d); dibujo = mezcla; }
        const cuadro = new VideoFrame(dibujo, { timestamp: Math.round((i * 1e6) / fps) });
        codificador.encode(cuadro, { keyFrame: i % fps === 0 });
        cuadro.close();
        await esperar(aj.fps ? 12 : 8); // ceder tiempo al partido sin perder cuadros del clip
        while (codificador.encodeQueueSize > 2 && !error) await esperar(8);
      }
      if (error) throw error;
      await codificador.flush();
      return descripcion && pedazos.length ? { ancho: w, alto: h, codec, descripcion, pedazos } : null;
    } finally {
      armando = false;
      try { if (codificador && codificador.state !== "closed") codificador.close(); } catch { /* ya estaba */ }
    }
  }

  // la repetición del gol: los últimos segundos, dibujados en el lienzo que puso la app
  // En el replay se dibuja el fondo nativo UNA vez, sin cambiar la cámara del partido.
  function fondoReplay(c,est){
    if(!dibujandoAparte){
      if(!panorama||aj.camaraPanoramica===false){
        // Aumentar la matriz nativa alrededor del centro de la vista, sin depender
        // del campo zoom de Haxball (que puede recalcular o limitar su valor).
        if(zoomManual!==1){
          const m=c.getTransform(),x=c.canvas.width/2,y=c.canvas.height/2,z=zoomManual;
          c.setTransform(m.a*z,m.b*z,m.c*z,m.d*z,x+(m.e-x)*z,y+(m.f-y)*z);
          panoramaDibujo=true;
        }
        return;
      }
      try{
        const X=Number(est?.[N.limiteX]),Y=Number(est?.[N.limiteY]);
        const lim=window.__RE?.limites?.(est),p=encuadrePanoramico(c.canvas.width,c.canvas.height,X,Y,aj.arenaT3A!==false,lim?.mx,lim?.my,aj.ciudadT3A!==false);
        if(p){const k=p.k*panoramaZoom;c.setTransform(dadoVuelta?-k:k,0,0,k,p.x,p.y);panoramaDibujo=true;}
      }catch{ /* conservar la vista nativa */ }
      return;
    }
    if(!cineActivo)return;
    const X=Number(est?.[N.limiteX]),Y=Number(est?.[N.limiteY]);
    if(!(X>0&&Y>0))return;
    const w=c.canvas.width,h=c.canvas.height,k=Math.min(w/(2*X+12),h/(2*Y+12));
    c.setTransform(vueltaAparte?-k:k,0,0,k,w/2,h/2);
  }
  function spritesReplay(dib,lista){
    const fotos=new Map(),nombres=new Map();
    const jugadores=lista[lista.length-1].molde.activos;
    for(const j of jugadores){
      const id=j[N.id];
      for(const m of Object.values(dib||{})){
        if(!(m instanceof Map))continue;
        const h=m.get(id);if(!h)continue;
        const l=Object.values(h).map(x=>x?.canvas).filter(x=>x?.width===64&&x.height===64);
        if(l.length!==1)continue;
        const c=document.createElement("canvas");c.width=c.height=256;
        try{
          const g=c.getContext("2d"),original=l[0],hd=original.__t3aFotoHD,txt=original.__t3aTextoHD;
          g.imageSmoothingEnabled=true;g.imageSmoothingQuality="high";
          g.beginPath();g.arc(128,128,126,0,Math.PI*2);g.clip();
          if(hd?.foto?.naturalWidth&&hd.base){
            g.drawImage(hd.base,0,0,256,256);g.save();g.beginPath();g.arc(128,128,104,0,Math.PI*2);g.clip();
            const f=hd.foto,lado=Math.min(f.naturalWidth,f.naturalHeight);
            g.drawImage(f,(f.naturalWidth-lado)/2,(f.naturalHeight-lado)/2,lado,lado,24,24,208,208);g.restore();
          }else if(txt?.base&&txt.m){
            g.drawImage(txt.base,0,0,256,256);g.save();g.scale(4,4);
            g.transform(txt.m.a,txt.m.b,txt.m.c,txt.m.d,txt.m.e,txt.m.f);
            g.font=txt.font;g.textAlign=txt.align;g.textBaseline=txt.baseline;g.fillStyle=txt.fill;g.globalAlpha=txt.alpha;
            g.fillText(txt.texto,...txt.args);g.restore();
          }else g.drawImage(original.__t3aFoto||original,0,0,256,256);
          fotos.set(id,c);
        }catch{}
        break;
      }
      const n=document.createElement("canvas");n.width=432;n.height=60;
      const g=n.getContext("2d");g.font="600 36px Arial";g.textAlign="center";g.textBaseline="middle";g.fillStyle="#fff";g.strokeStyle="#151515";g.lineWidth=6;const nombre=String(j[N.nombre]||"").slice(0,22);g.strokeText(nombre,216,30,420);g.fillText(nombre,216,30,420);nombres.set(id,n);
    }
    return {fotos,nombres};
  }
  async function repetir(selector, seg, op={}){
    const destino=document.querySelector(selector);
    if(!destino||!principal||!cuadros.length)return false;
    const fin=cuadros[cuadros.length-1].t;
    const lista=cuadros.filter(c=>c.t>=fin-seg*1000&&c.molde.estadio===cuadros[cuadros.length-1].molde.estadio);
    if(lista.length<12||fin-lista[0].t<700||performance.now()-fin>2400)return false;
    const cine=op.cine===true&&typeof muestraCine==="function",lenta=op.lenta!==false;
    const m=lista[lista.length-1].molde;
    const {w,h,bw,bh}=resolucionReplay(destino.getBoundingClientRect().width,window.devicePixelRatio,m.h/m.w,cine);
    destino.width=w;destino.height=h;
    const g=destino.getContext("2d");g.imageSmoothingEnabled=true;g.imageSmoothingQuality="medium";
    let M=null;fondoCine=document.createElement("canvas");fondoCine.width=bw;fondoCine.height=bh;fondoDisponible=false;
    const fondo=fondoCine;
    // Un único fotograma nativo para capturar cancha, líneas y redes. El resto son sprites.
    try{
      cineActivo=true;matrizAparte=null;dibujarCuadro(lista[lista.length-1],bw,bh);M=matrizAparte;
    }finally{cineActivo=false;fondoCine=null;}
    if(!fondoDisponible||!M)return false;
    const {fotos,nombres}=spritesReplay(principal,lista),descriptores=new WeakMap();
    function discosDe(molde){
      if(descriptores.has(molde))return descriptores.get(molde);
      const js=new Map(molde.jugadores.filter(j=>j[N.disco]).map(j=>[j[N.disco],j]));
      const ds=molde.discos.map((d,i)=>{
        const j=js.get(d),id=j?.[N.id],r=d[N.radio];
        return {i:2+i*2,r:Number(r),color:color(j?j[N.equipo]?.[N.color]:d[N.color]),visible:Number.isFinite(r)&&r>0&&(j||d[N.color]!==-1),foto:fotos.get(id),nombre:j?nombres.get(id):null,balon:i===0};
      });descriptores.set(molde,ds);return ds;
    }
    const duracion=fin-lista[0].t,total=cine?tiempoCine(0,duracion,lenta).total:duracion;
    destino.dataset.duracion=String(Math.round(total));destino.dataset.fase="normal";
    const t0=performance.now();let anterior=null,ultimo=-Infinity,cuadrosDibujados=0;
    const paso=1000/30;
    for(;;){
      if(!destino.isConnected||document.hidden||!aj.graba)return false;
      const ahora=performance.now(),ms=Math.min(total,ahora-t0);
      if(ahora-ultimo<paso-2&&ms<total){await esperar(Math.max(4,paso-(ahora-ultimo)));continue;}
      // No congelar durante toda la ventana de protección. Sólo ceder si hay entrada pendiente.
      if(navigator.scheduling?.isInputPending?.()&&ms<total){await esperar(8);continue;}
      ultimo=ahora;const f=cine?tiempoCine(ms,duracion,lenta):{instante:ms,lenta:false};
      const muestra=muestraCine(lista,f.instante),ds=discosDe(muestra.x.molde);
      // Recortar sólo el fondo HD y dibujar las fichas directamente a la resolución
      // de salida: evita ampliar toda una escena de píxeles y una copia adicional.
      let corte={x:0,y:0,w:bw,h:bh};
      if(cine){
        const [x,y]=puntoCine(muestra,2),px=M.a*x+M.c*y+M.e,py=M.b*x+M.d*y+M.f;
        corte=anterior=encuadreCine(bw,bh,px,py,f.instante/Math.max(1,duracion),anterior);
      }
      const sx=w/corte.w,sy=h/corte.h,k=Math.hypot(M.a,M.b)*sx,etiqueta=w/480*(corte.zoom||1);
      g.drawImage(fondo,corte.x,corte.y,corte.w,corte.h,0,0,w,h);
      for(const d of ds){
        if(!d.visible)continue;
        const [x,y]=puntoCine(muestra,d.i);
        const px=(M.a*x+M.c*y+M.e-corte.x)*sx,py=(M.b*x+M.d*y+M.f-corte.y)*sy,r=Math.max(1,d.r*k);
        if(!Number.isFinite(px+py+r)||px<-r||px>w+r||py<-r||py>h+r)continue;
        if(d.foto)g.drawImage(d.foto,px-r,py-r,r*2,r*2);
        else if(d.balon&&aj.pelota!=="no"&&(esfera?.length||dibujoPelota)){g.drawImage(esfera?.[0]||dibujoPelota,px-r,py-r,r*2,r*2);}
        else{g.beginPath();g.arc(px,py,r,0,Math.PI*2);g.fillStyle=d.color;g.fill();g.lineWidth=Math.max(1,etiqueta);g.strokeStyle="#171717";g.stroke();}
        if(d.nombre&&r>=3*w/480)g.drawImage(d.nombre,px-36*etiqueta,py+r+.5*etiqueta,72*etiqueta,10*etiqueta);
      }
      if(cine){const banda=Math.round(h*.055);g.fillStyle="#080a0e";g.fillRect(0,0,w,banda);g.fillRect(0,h-banda,w,banda);}
      cuadrosDibujados++;
      if(destino.dataset.fase!==(f.lenta?"lenta":"normal"))destino.dataset.fase=f.lenta?"lenta":"normal";
      if(ms>=total)break;
      await esperar(Math.max(4,paso-(performance.now()-ahora)));
    }
    return cuadrosDibujados>0;
  }

  // ---------- más cuadros que los del monitor ----------
  // Haxball dibuja una vez por cuadro del monitor. Con esto dibuja hasta `fps` veces por segundo, así lo que llega a la
  // pantalla es más nuevo (menos delay). Entre cuadro y cuadro se devuelve el control: las teclas entran siempre primero.
  // Si llegan tarde, reduce temporalmente cuadros extra y se recupera sin intervención.
  let pausaHasta=0, dibujados=0, mostrados=0, contando=false, desdeCuenta=0, ultimoMonitor=0, intervaloMonitor=16.7, saltos=0;
  let enPantalla=null, contextoReal=null;
  const modoFluido=()=>!!aj.fps&&(AB.reloj!=="legacy"||aj.fps===5000||aj.fps===1100);
  const manualRapido=()=>!!sala&&!!aj.fps&&!modoFluido()&&vistaDisponible()&&performance.now()>=pausaHasta;
  const esFluido=()=>!!sala&&AB.reloj!=="original"&&fallas<3&&modoFluido()&&vistaDisponible();
  function contar(t) {
    if(!manualRapido()){contando=false;ultimoMonitor=0;return;}
    window.requestAnimationFrame(contar);
    if(!contando){contando=true;dibujados=mostrados=saltos=0;desdeCuenta=t;ultimoMonitor=t;return;}
    if(ultimoMonitor){
      const dt=t-ultimoMonitor;
      if(dt>0&&dt<intervaloMonitor*1.5)intervaloMonitor=intervaloMonitor*.92+dt*.08;
      if(dt>Math.max(intervaloMonitor*2.2,32))saltos++;
    }
    ultimoMonitor=t;mostrados++;
    if(t-desdeCuenta<1800||mostrados<4)return;
    if(saltos>=4 || (aj.fps>1000/intervaloMonitor*1.3 && dibujados<mostrados*1.18))pausaHasta=t+15000;
    dibujados=mostrados=saltos=0;desdeCuenta=t;
  }
  const protectorRed=crearProtectorRed(performance);
  let fpsReal=0,fpsDesde=0,fpsCuadros=0,ultimaMuestra=null;
  const histFPS=[],histPing=[],histRTT=[],histBrecha=[];let histConexion=null,ultimaRuta=null,ultimoSondeo=-Infinity,consultandoRed=false,epocaRed=0;
  function reiniciarRed(){epocaRed++;histRTT.length=histBrecha.length=0;ultimaRuta=null;ultimoSondeo=-Infinity;protectorRed.reset();}
  function muestrearRed(peer,ping,t){
    if(!peer||!Number.isFinite(ping)||consultandoRed||t-ultimoSondeo<1900)return;
    ultimoSondeo=t;consultandoRed=true;const epoca=epocaRed;
    // getStats lee contadores existentes; una consulta cada dos segundos, sin paquetes propios.
    Promise.resolve().then(red).then(r=>{
      if(epoca!==epocaRed||peer!==peerUnico()||!vistaDisponible()||performance.now()-t>1500||r?.conexiones!==1)return;
      ultimaRuta=r;
      if(!Number.isFinite(r.ms)||r.ms<=0)return;
      guardarMuestra(histRTT,r.ms);guardarMuestra(histBrecha,ping-r.ms);
      protectorRed.muestra(ping,r.ms,!!aj.fps&&aj.protegerLatencia!==false&&aj.priorizarRed!==false);
    }).catch(()=>{}).finally(()=>{consultandoRed=false;});
  }
  const pendientesEntradaDibujo=[],muestrasEntradaDibujo=[];
  let eventoControl=null;
  const muestrasEnvio=[],muestrasEnvioDibujo=[],muestrasTotalNativa=[],pendientesEnvioDibujo=[];
  function muestraRespuesta(lista,t,demora){
    if(!Number.isFinite(demora)||demora<0||demora>1000)return;
    lista.push({t,demora});if(lista.length>64)lista.shift();
  }
  function resumenRespuesta(lista){
    const t=performance.now(),v=lista.filter(x=>t-x.t<=10000).map(x=>x.demora).sort((a,b)=>a-b);
    const r=n=>Math.round(n*10)/10;
    return {n:v.length,p95:v.length?r(v[Math.ceil(v.length*.95)-1]):null,max:v.length?r(v.at(-1)):null};
  }
  function estadoEnvio(){return {enganchado:N.respuestaEnganchada===true,modo:AB.respuestaOriginal?"original":"directa",envio:resumenRespuesta(muestrasEnvio),dibujo:resumenRespuesta(muestrasEnvioDibujo),total:resumenRespuesta(muestrasTotalNativa)};}

  function anotarEntradaDibujo(t){pendientesEntradaDibujo.push(t);if(pendientesEntradaDibujo.length>32)pendientesEntradaDibujo.shift();}
  function confirmarDibujoEntrada(t){
    if(pendientesEnvioDibujo.length){
      for(const {envio:inicio,desde} of pendientesEnvioDibujo){
        muestraRespuesta(muestrasEnvioDibujo,t,t-inicio);
        muestraRespuesta(muestrasTotalNativa,t,t-desde);
        if(prueba&&!prueba.fin&&prueba.totalNativa.length<4096&&t-desde>=0&&t-desde<=1000)prueba.totalNativa.push(t-desde);
        if(prueba&&!prueba.fin&&prueba.postEnvio.length<4096&&t-inicio>=0&&t-inicio<=1000)prueba.postEnvio.push(t-inicio);
      }
      pendientesEnvioDibujo.length=0;
    }
    if(!pendientesEntradaDibujo.length)return;
    for(const inicio of pendientesEntradaDibujo){const demora=t-inicio;if(demora>=0&&demora<=1000){if(prueba&&!prueba.fin&&prueba.respuesta.length<4096)prueba.respuesta.push(demora);muestrasEntradaDibujo.push({t,demora});if(muestrasEntradaDibujo.length>64)muestrasEntradaDibujo.shift();}}
    pendientesEntradaDibujo.length=0;
  }
  function estadoEntradaDibujo(){
    const t=performance.now(),v=muestrasEntradaDibujo.filter(x=>t-x.t<=10000).map(x=>x.demora).sort((a,b)=>a-b),r=n=>Math.round(n*10)/10;
    return {n:v.length,p95:v.length?r(v[Math.ceil(v.length*.95)-1]):null,max:v.length?r(v.at(-1)):null};
  }
  let prueba=null;
  function pruebaRendimiento(accion){
    if(accion==="iniciar"){prueba={inicio:performance.now(),fps:[],entradas:[],respuesta:[],envios:[],postEnvio:[],totalNativa:[],intervalos:[],cpu:[],cpuInicio:null,ultimo:null,fin:false};resetIntervalo();return {estado:"midiendo"};}
    if(accion==="cancelar"){prueba=null;return {estado:"cancelada"};}
    if(!prueba)return {estado:"sin_prueba"};
    if(!prueba.fin&&performance.now()-prueba.inicio>300000){prueba=null;return {estado:"caducada"};}
    const f=prueba.fps.slice().sort((a,b)=>a-b),k=prueba.entradas.slice().sort((a,b)=>a-b);
    const p95=a=>a.length?Math.round(a.slice().sort((x,y)=>x-y)[Math.ceil(a.length*.95)-1]*10)/10:null;
    return {estado:prueba.fin?(k.length>=25?"lista":"insuficiente"):"midiendo",segundos:f.length,teclas:k.length,
      respuestaP95:p95(prueba.respuesta),envioP95:p95(prueba.envios),postEnvioP95:p95(prueba.postEnvio),totalNativaP95:p95(prueba.totalNativa),totalNativaN:prueba.totalNativa.length,envios:prueba.envios.length,intervaloP95:p95(prueba.intervalos),cpuP95:p95(prueba.cpu),fps:f.length?Math.round(f.reduce((a,b)=>a+b,0)/f.length):null,fpsP10:f.length?f[Math.max(0,Math.ceil(f.length*.1)-1)]:null,
      p95:k.length?Math.round(k[Math.ceil(k.length*.95)-1]*10)/10:null,max:k.length?Math.round(k.at(-1)*10)/10:null};
  }
  function resetIntervalo(){if(prueba){prueba.ultimo=null;prueba.cpuInicio=null;}pendientesEntradaDibujo.length=0;pendientesEnvioDibujo.length=0;eventoControl=null;fpsDesde=0;fpsCuadros=0;delete document.documentElement.dataset.t3aFpsReal;}
  function resetHistorial(){resetIntervalo();muestrasEntradaDibujo.length=0;muestrasEnvio.length=muestrasEnvioDibujo.length=muestrasTotalNativa.length=0;fpsReal=0;histFPS.length=histPing.length=0;reiniciarRed();histConexion=null;ultimaMuestra=null;plan.reiniciarEntrada();fluido.actualizar();}
  function guardarMuestra(a,v){if(!Number.isFinite(v))return;a.push(v);if(a.length>60)a.shift();}
  function resumirMuestras(a){return a.length?{actual:a.at(-1),min:Math.min(...a),max:Math.max(...a),promedio:Math.round(a.reduce((s,v)=>s+v,0)/a.length),n:a.length}:null;}
  async function diagnostico(){
    const activo=vistaDisponible()&&!!fpsDesde&&performance.now()-fpsDesde<3000;
    if(activo)diagnosticoHasta=performance.now()+4500;
    const peer=peerUnico();const ping=resumirMuestras(histPing);
    if(ping){const orden=histPing.slice().sort((a,b)=>a-b);ping.p95=orden[Math.ceil(orden.length*.95)-1];ping.picos=histPing.filter(n=>n>=orden[Math.floor(orden.length*.5)]+30).length;}
    const variacion=histPing.length>1?Math.round(histPing.slice(1).reduce((s,v,i)=>s+Math.abs(v-histPing[i]),0)/(histPing.length-1)*10)/10:null;
    return {fps:resumirMuestras(histFPS),historialFPS:histFPS.slice(-60),ping,variacion,muestraPartido:{activa:activo,edad:ultimaMuestra?Math.round((performance.now()-ultimaMuestra.t)/1000):null},
      dibujo:activo?(document.documentElement.dataset.t3aDibujo||null):ultimaMuestra?.dibujo??null,
      local:activo?guardia.estado():ultimaMuestra?.local??null,entrada:activo?estadoTeclado():ultimaMuestra?.entrada??null,planificador:activo?estadoPlan():ultimaMuestra?.planificador??null,respuestaDibujo:activo?estadoEntradaDibujo():ultimaMuestra?.respuestaDibujo??null,
      respuestaNativa:activo?estadoEnvio():ultimaMuestra?.respuestaNativa??estadoEnvio(),objetivoFPS:ultimaMuestra?.objetivoFPS??null,rtt:resumirMuestras(histRTT),brecha:resumirMuestras(histBrecha),proteccionRed:activo?protectorRed.estado():ultimaMuestra?.proteccionRed??protectorRed.estado(),
      cacheEstadio:window.__RE?.cacheEstado?.()||null,cacheCancha:window.__TP?.cacheEstado?.()||null,tiempoP95:activo?dibujoP95:ultimaMuestra?.p95??null,perfilCapas:window.__TP?.perfilEstado?.()||null,red:ultimaRuta&&peer&&peer===histConexion?ultimaRuta:await red(),muestraRedValida:!!peer&&peer===histConexion&&peer===peerUnico()};
  }
  function contarFPSReal(c,enJuego){
    if(!enJuego||!c.canvas?.isConnected||!vistaDisponible())return;
    const t=performance.now();
    confirmarDibujoEntrada(t);
    if(prueba&&!prueba.fin){if(prueba.ultimo!==null&&t-prueba.ultimo<1000&&prueba.intervalos.length<100000)prueba.intervalos.push(t-prueba.ultimo);prueba.ultimo=t;}
    if(!fpsDesde||t-fpsDesde>3000){fpsDesde=t;fpsCuadros=0;}
    fpsCuadros++;
    if(t-fpsDesde>=1000){fpsReal=Math.round(fpsCuadros*1000/(t-fpsDesde));fpsDesde=t;fpsCuadros=0;
      document.documentElement.dataset.t3aFpsReal=String(fpsReal);
      guardarMuestra(histFPS,fpsReal);
      if(prueba&&!prueba.fin&&t-prueba.inicio<=300000&&document.hasFocus()){
        prueba.fps.push(fpsReal);
        if((prueba.fps.length>=30&&prueba.entradas.length>=25)||prueba.fps.length>=60)prueba.fin=true;
      }
      const peer=peerUnico();if(peer!==histConexion){histPing.length=0;reiniciarRed();histConexion=peer;}
      const texto=document.querySelector('.stats-view [data-hook="ping"]')?.textContent;
      const coincidencia=texto?.match(/\d+/);if(coincidencia){const ping=Number(coincidencia[0]);guardarMuestra(histPing,ping);muestrearRed(peer,ping,t);}
      ultimaMuestra={t,objetivoFPS:aj.fps,respuestaNativa:estadoEnvio(),proteccionRed:protectorRed.estado(),respuestaDibujo:estadoEntradaDibujo(),planificador:estadoPlan(),entrada:estadoTeclado(),local:guardia.estado(),dibujo:document.documentElement.dataset.t3aDibujo||null,p95:dibujoP95};
    }
  }
  const infoCanvas=new WeakMap();
  function frena(){
    const ctx=contextoReal;
    if(!ctx||!ctx.canvas?.isConnected)return false;
    if(!infoCanvas.has(ctx)){
      // Los motores anteriores no exponen el atributo: en ese caso el canvas común es el predeterminado.
      const attrs=ctx.getContextAttributes?.();
      infoCanvas.set(ctx,attrs?.desynchronized!==true);
    }
    return infoCanvas.get(ctx);
  }
  const fluido=crearPlanificadorFluido(window,esFluido,frena,()=>aj.modoCompetitivo===true||aj.fps===1100,()=>AB.reloj==="legacy"?(aj.fps===1100?1100:0):(aj.fps===5000?0:aj.fps),()=>aj.priorizarRed===false||aj.protegerLatencia===false?1:protectorRed.factor(),!AB.dibujoOriginal,()=>aj.fps===5000&&AB.reloj!=="legacy",()=>aj.modoEquipoLigero===true&&AB.reloj!=="legacy",AB.colaEntrada===true,AB.dibujoInmediato===true);
  const rapido=()=>!AB.canvasOriginal&&(aj.arenaT3A!==false || !!aj.fps);
  const plan=crearPlanificador(window,()=>manualRapido()&&frena(),()=>aj.fps?Math.min(aj.fps,Math.max(1000/intervaloMonitor,aj.fps*(aj.priorizarRed===false||aj.protegerLatencia===false?1:protectorRed.factor()))):0,()=>{dibujados++;});
  const estadoTeclado=()=>AB.reloj!=="original"&&modoFluido()?fluido.estadoEntrada():plan.estadoEntrada();
  const estadoPlan=()=>modoFluido()?fluido.estado():{...plan.estado(),hz:Math.round(1000/intervaloMonitor),factor:plan.estadoEntrada().reducido?.5:1,saltos,limites:plan.estadoEntrada().protecciones};
  const guardia=crearGuardianLatencia(window,(ms,demora)=>{
    if(AB.guardiaOff||AB.reloj==="original"||aj.protegerLatencia===false||!aj.fps)return;
    if(modoFluido()){fluido.congestión(ms,demora);return;}
    const t=performance.now(),ya=t<pausaHasta;pausaHasta=Math.max(pausaHasta,t+ms);
    if(!ya)plan.actualizar();
  });
  function cuadro(fn){
    // Monitor y fallback: ruta original, sin MessageChannel ni temporizador.
    if(!aj.fps||AB.reloj==="original"||fallas>=3)return window.requestAnimationFrame(fn);
    if(modoFluido())return fluido.pedir(fn);
    if(manualRapido()&&frena()&&!contando)contar(performance.now());
    return plan.pedir(fn);
  }
  function cancelar(id){if(id < -1000000000)fluido.cancelar(id);else plan.cancelar(id);}
  function cambiarVista(){epocaRed++;ultimoSondeo=-Infinity;protectorRed.reset();resetIntervalo();guardia.parar();pausaHasta=0;ultimoMonitor=0;fluido.recalibrar();plan.reiniciarEntrada();plan.actualizar();if(!vistaDisponible()){diagnosticoHasta=0;window.__TP?.perfilInicio?.(false);}}
  function vistaPartido(si){si=!!si;if(si===vistaPartidoActiva)return;vistaPartidoActiva=si;cambiarVista();}
  document.addEventListener("visibilitychange",()=>{cambiarVista();if(document.hidden)fluido.enfriar(4000);});
  function entradaValida(e){
    if(!sala||!vistaDisponible()||!document.hasFocus()||e.repeat||!e.isTrusted||e.isComposing)return false;
    if(AB.dibujoOriginal)return ![e.target,document.activeElement].some(n=>n?.isContentEditable||n?.matches?.("input,textarea,select"));
    const a=e.target,b=document.activeElement;
    return !(a?.isContentEditable||a?.matches?.("input,textarea,select")||(a!==b&&(b?.isContentEditable||b?.matches?.("input,textarea,select"))));
  }
  function observarEntrada(e){
    if(N.respuestaEnganchada===true){
      eventoControl=null;
      // Antes de la entrada nativa sólo captura barata: nada de DOM,
      // diagnóstico, planificación de cuadros ni IPC en la ruta directa.
      if(!AB.respuestaOriginal){
        if(!sala||!vistaDisponible()||e.repeat||!e.isTrusted||e.isComposing)return;
        const demora=performance.now()-e.timeStamp;
        if(Number.isFinite(demora)&&demora>=0&&demora<=10000)eventoControl={e,demora};
        return;
      }
    }
    if(!entradaValida(e))return;
    const demora=performance.now()-e.timeStamp;if(!Number.isFinite(demora)||demora<0||demora>10000)return;
    if(N.respuestaEnganchada===true)eventoControl={e,demora};
    procesarEntrada(e.timeStamp,demora,false);
  }
  function entradaEntregada(){
    try{
      if(!N.respuestaEnganchada||!sala||!vistaDisponible()||fallas>=3)return;
      const candidato=eventoControl;eventoControl=null;
      // El juego también puede enviar al perder foco o por cambio de lado;
      // no atribuir esos envíos a una tecla anterior.
      if(!candidato||!candidato.e.eventPhase){
        // Algunos clientes entregan el cambio fuera del despacho DOM.
        // Dar prioridad al dibujo igualmente sin inventar una muestra de tecla.
        if(!AB.respuestaOriginal&&document.hasFocus()&&aj.fps&&AB.reloj!=="original"){
          if(aj.protegerLatencia!==false)window.__TP?.priorizarEntrada?.();
          if(modoFluido())fluido.entrada(NaN,aj.protegerLatencia!==false,true);
          else plan.entrada(NaN,aj.protegerLatencia!==false);
        }
        return;
      }
      if(!entradaValida(candidato.e))return;
      const t=performance.now(),desde=candidato.e.timeStamp;
      if(!Number.isFinite(t-desde)||t-desde<0||t-desde>1000)return;
      muestraRespuesta(muestrasEnvio,t,t-desde);
      if(prueba&&!prueba.fin&&prueba.envios.length<4096)prueba.envios.push(t-desde);
      pendientesEnvioDibujo.push({envio:t,desde});if(pendientesEnvioDibujo.length>32)pendientesEnvioDibujo.shift();
      if(!AB.respuestaOriginal)procesarEntrada(desde,candidato.demora,true);
    }catch{/* el comando nativo ya terminó; nunca propagar al juego */}
  }
  function procesarEntrada(desde,demora,confirmada){
    anotarEntradaDibujo(desde);
    if(prueba&&!prueba.fin&&performance.now()-prueba.inicio<=300000&&prueba.entradas.length<4096)prueba.entradas.push(demora);
    const proteger=aj.protegerLatencia!==false;
    if(proteger)window.__TP?.priorizarEntrada?.();
    if(!aj.fps||AB.reloj==="original"||fallas>=3){plan.entrada(demora,false);return;}
    if(modoFluido())fluido.entrada(demora,proteger,confirmada);
    else plan.entrada(demora,proteger);
  }
  document.addEventListener("t3a-prioridad-raw",()=>{
    if(!AB.raw||AB.reloj==="original"||!aj.fps||fallas>=3||!sala||!vistaDisponible()||!document.hasFocus()||aj.protegerLatencia===false)return;
    window.__TP?.priorizarEntrada?.();
    if(modoFluido())fluido.pulsoNativo();else if(aj.fps)plan.pulsoNativo();
  });
  window.addEventListener("keydown",observarEntrada,true);
  window.addEventListener("keyup",observarEntrada,true);
  // La vista se modifica sólo localmente; Ctrl +/- no cambian la física ni el zoom de la página.
  function direccionZoom(e){
    if(!e.ctrlKey||e.altKey||e.metaKey||e.isComposing)return 0;
    if(e.key==="+"||e.key==="="||e.code==="Equal"||e.code==="NumpadAdd"||e.keyCode===107||e.keyCode===187)return 1;
    if(e.key==="-"||e.key==="−"||e.code==="Minus"||e.code==="NumpadSubtract"||e.keyCode===109||e.keyCode===189)return -1;
    return 0;
  }
  function aplicarZoom(direccion){
    if(!enPantalla||!ultimaSala?.[N.juego]||!document.querySelector(".game-view"))return false;
    const factor=1+([10,20,30].includes(aj.pasoZoom)?aj.pasoZoom:20)/100;
    const cambiar=z=>Math.min(4,Math.max(.25,z*(direccion>0?factor:1/factor)));
    if(panorama)panoramaZoom=cambiar(panoramaZoom);else zoomManual=cambiar(zoomManual);
    return true;
  }
  // El preload recibe el teclado antes de Haxball y pide el cambio mediante un
  // evento DOM cancelable: la cancelación confirma que la capa lo recibió.
  document.addEventListener("t3a-zoom-mas",e=>{if(aplicarZoom(1))e.preventDefault();});
  document.addEventListener("t3a-zoom-menos",e=>{if(aplicarZoom(-1))e.preventDefault();});
  window.addEventListener("keydown",e=>{
    const direccion=direccionZoom(e);
    if(direccion){if(aplicarZoom(direccion)){e.preventDefault();e.stopImmediatePropagation();}return;}
    if(!/^[0-9]$/.test(e.key)||e.altKey||e.metaKey||e.ctrlKey||e.defaultPrevented||e.repeat||e.shiftKey||!document.querySelector(".game-view")||!ultimaSala?.[N.juego])return;
    const el=e.target,activo=document.activeElement;
    // Un botón enfocado no es un campo de escritura.
    if([el,activo].some(n=>n?.isContentEditable||n?.closest?.("textarea,select,input:not([type=button]):not([type=checkbox]):not([type=radio]),[contenteditable=true]")))return;
    panorama=e.key==="9"&&aj.camaraPanoramica!==false;panoramaZoom=1;zoomManual=1;
  },true);
  window.addEventListener("wheel",e=>{
    if(!aj.zoomRueda||!e.isTrusted||e.ctrlKey||e.altKey||e.metaKey||!e.deltaY||e.target!==contextoReal?.canvas)return;
    panorama=false;panoramaZoom=1;
    if(aplicarZoom(e.deltaY<0?1:-1))e.preventDefault();
  },{passive:false,capture:true});

  // ---------- la conexión con el host ----------
  // Haxball se conecta por el primer camino que anda, aunque haya otro mejor. Con «Sólo IPv4» no se ofrecen ni se prueban
  // los caminos IPv6 (en algunos proveedores andan peor). Vale desde la próxima sala. `red` dice por dónde está conectado.
  const Original = window.RTCPeerConnection, conexiones = new Map(), peersRec=new WeakSet();
  function avisarCierreRec(pc){
    // Solo una conexión que llegó a estar activa, nunca un candidato fallido.
    if(!peersRec.has(pc)||[...conexiones.keys()].some(p=>p!==pc&&p.connectionState==="connected"))return;
    peersRec.delete(pc);
    try{document.dispatchEvent(new Event("t3a-rec-cierre"));}catch{}
  }
  const esIPv6 = c=>String(c?.address||String(c?.candidate||"").trim().split(/\s+/)[4]||"").includes(":");
  const filtrar = (pc,c) => (conexiones.get(pc)==="ipv4"||conexiones.get(pc)==="ipv4principal")&&esIPv6(c);
  if (typeof Original === "function") {
    window.RTCPeerConnection = class extends Original {
      constructor(...a) {
        super(...a); conexiones.set(this,aj.conexion);
        this.addEventListener?.("connectionstatechange",()=>{
          if(this.connectionState==="connected")peersRec.add(this);
          else if(this.connectionState==="failed"||this.connectionState==="closed")avisarCierreRec(this);
        });
      }
      set onicecandidate(f) { super.onicecandidate = f && ((e) => { if (!filtrar(this,e.candidate)) f.call(this, e); }); }
      get onicecandidate() { return super.onicecandidate; }
      addIceCandidate(c, ...r) { return filtrar(this,c) ? Promise.resolve() : super.addIceCandidate(c, ...r); }
      close() { if(this.connectionState==="connected")peersRec.add(this);avisarCierreRec(this);conexiones.delete(this); super.close(); }
    };
  }
  function peerUnico(){let unico=null;for(const c of conexiones.keys()){if(c.connectionState!=="connected")continue;if(unico)return null;unico=c;}return unico;}
  async function red() {
    const vivas=[...conexiones.keys()].filter(c=>c.connectionState==="connected"),local=guardia.estado();
    local.proteccion=local.proteccion&&aj.protegerLatencia!==false&&!!aj.fps;
    if(vivas.length!==1)return {conexiones:vivas.length,local};
    try{const datos=new Map();(await vivas[0].getStats()).forEach(x=>datos.set(x.id,x));
      return {...resumirRuta(datos),modo:conexiones.get(vivas[0]),local};
    }catch{return {conexiones:1,ms:null,modo:conexiones.get(vivas[0]),local};}
  }

  // Vista táctica T3A: comparte únicamente el último cuadro ya registrado para clips.
  // No toca el cliente, su física, red, controles ni el dibujador original.
  function vistaNativa(){
    if(!registroEnJuego||!aj.graba||!cuadros.length)return null;
    const c=cuadros[cuadros.length-1],m=c.molde,d=c.d;
    if(performance.now()-c.t>500)return null;
    const hx=Number(m.estadio?.[N.limiteX]),hy=Number(m.estadio?.[N.limiteY]);
    if(!Number.isFinite(hx)||!Number.isFinite(hy)||hx<=0||hy<=0||m.discos.length>128)return null;
    const jugadores=new Map(m.jugadores.filter(j=>j[N.disco]).map(j=>[j[N.disco],j]));
    const discos=[];
    for(let i=0;i<m.discos.length;i++){
      const disco=m.discos[i],j=jugadores.get(disco);
      const r=Number(disco[N.radio]),tinte=j?j[N.equipo]?.[N.color]:disco[N.color];
      if(!Number.isFinite(r)||r<=0||(!j&&tinte===-1))continue;
      const x=d[2+i*2],y=d[3+i*2];
      if(![x,y].every(Number.isFinite))continue;
      discos.push({x,y,r,color:i===0?0xf5e5a2:(Number(tinte)>>>0)&0xffffff});
    }
    return {hx,hy,rojo:d[d.length-3],azul:d[d.length-2],segundos:d[d.length-1],discos};
  }
  window.__RC = {
    vistaNativa,vistaPartido,reiniciarKits,
    inicio, abajo, arriba, cuadro, cancelar, rapido, clip, repetir, red, diagnostico, pruebaRendimiento, espejo, entrada, entradaEntregada, pateo, camiseta, mapa,
    fondoReplay,
    repite:()=>aj.graba&&fallasInicio<3,
    graba: () => aj.graba && fallasInicio < 3 && typeof VideoEncoder !== "undefined",
    sinHalo: () => aj.halo && fallas < 3 && !dibujandoAparte,
    lineas: () => aj.lineas, borde: () => aj.borde, flechas: () => panoramaDibujo&&!dibujandoAparte?0:aj.flechas,
    ajustar(n) {
      const v = { ...BASE, ...(n || {}) };
      if (window.__RE) window.__RE.ajustar(n);
      if(v.camaraPanoramica===false)panorama=false;
      window.__TP?.ajustar(v);
      window.__TE?.ajustar(v);
      const cambiaFPS=v.fps!==aj.fps||v.modoCompetitivo!==aj.modoCompetitivo||v.modoEquipoLigero!==aj.modoEquipoLigero;
      if(v.medirDibujo!==true&&aj.medirDibujo===true)limpiarMedicion();
      const pelotaAnterior=[aj.pelota,aj.pelColor,aj.pelColor2,aj.pelFoto].join("|");
      if(cambiaFPS){pausaHasta=0;resetHistorial();}
      if(v.priorizarRed===false||v.protegerLatencia===false)protectorRed.reset();
      if (!v.graba) { cuadros = []; molde = null; aparte = null;registroEnJuego=false; }
      aj = { ...v,
        toque: ["no", "aro", "cartel", "ambos"].includes(v.toque) ? v.toque : "no",
        toquePos: /^(arriba|abajo)(-izq|-der)?$/.test(v.toquePos) ? v.toquePos : BASE.toquePos,
        miniPos: /^(arriba|abajo)(-izq|-der)?$/.test(v.miniPos) ? v.miniPos : BASE.miniPos,
        lado: ["no", "izq", "der"].includes(v.lado) ? v.lado : "no", falseo: v.falseo === true,
        haloColor: /^#[0-9a-f]{6}$/i.test(v.haloColor) ? v.haloColor : BASE.haloColor,
        haloTam: num(v.haloTam, 16, 60, 25), miniTam: num(v.miniTam, 120, 480, 220), miniOpacidad: num(v.miniOpacidad, 0.2, 1, 0.75), miniZoom: num(v.miniZoom, 1, 4, 1),
        pelota: ["no", "lisa", "clasica", "estrellas", "banda","3d","personalizada"].includes(v.pelota) ? v.pelota : "no", pelColor: /^#[0-9a-f]{6}$/i.test(v.pelColor) ? v.pelColor : BASE.pelColor, pelColor2: /^#[0-9a-f]{6}$/i.test(v.pelColor2) ? v.pelColor2 : BASE.pelColor2,
        pelFoto:typeof v.pelFoto==="string"&&v.pelFoto.length<500000&&/^data:image\/png;base64,[A-Za-z0-9+/=]+$/.test(v.pelFoto)?v.pelFoto:"",
        fps: v.fps ? num(v.fps, 60, 5000, 0) : 0, graba: v.graba === true, conexion: ["ipv4","principal","ipv4principal"].includes(v.conexion) ? v.conexion : "auto",
        lineas: num(v.lineas, 1, 8, 3), borde: num(v.borde, 0.5, 6, 2), flechas: num(v.flechas, 0.5, 3, 1) };
      if(enPantalla)aplicarEscalaCompetitiva(enPantalla);
      if(cambiaFPS){plan.actualizar();fluido.actualizar();}
      SEGUNDOS = num(v.clipSeg, 10, 60, 30) + 8;
      const nuevosKits = armarKits(v.camisetas);
      if (kits && !nuevosKits) reiniciarKits();
      kits = nuevosKits;
      if (aj.toque === "no") toque = null;
      if(pelotaAnterior!==[aj.pelota,aj.pelColor,aj.pelColor2,aj.pelFoto].join("|")){dibujoPelota=null;prepararEsfera();}
      fallas = fallasInicio = 0;epocaFallas++;
    },
    estado: () => ({ ab:AB, fallas, toque, rastro: rastro.length, yo, aj, kits, miEquipo, dadoVuelta, falseos: aviso, cuadros: cuadros.length, frenado:estadoTeclado().freno, enPausa: performance.now() < pausaHasta, planificador:plan.estado(),fluido:fluido.estado(),fpsReal,latenciaLocal:guardia.estado(),relojEnganchado:N.relojEnganchado, panorama, zoomManual, panoramaZoom }),
  };
  window.__RC.ajustar(window.__riverCapa);
}

// Busca en el código del juego cómo se llama cada cosa. Devuelve null si falta una (entonces la capa no se pone).
const ID = "([\\w$]+)";
const PISTAS = [
  // las flechas de los que quedan fuera de la pantalla recorren la pelota y todos los jugadores
  [`var d=a\\.${ID};if\\(null!=d\\)for\\(d=d\\.${ID}\\.${ID}\\[0\\],this\\.[\\w$]+\\(d\\.${ID},d\\.${ID},b,c\\),d=0,a=a\\.${ID};d<a\\.length;\\)` +
   `\\{let e=a\\[d\\];\\+\\+d;null!=e\\.${ID}&&this\\.[\\w$]+\\(e\\.[\\w$]+\\.[\\w$]+,e\\.${ID}\\.`,
   ["juego", "fisica", "discos", "pos", "color", "jugadores", "disco", "equipo"]],
  [`\\{0>a\\.${ID}\\|\\|\\(this\\.[\\w$]+\\.beginPath\\(\\)`, ["radio"]],
  [`let L=this\\.[\\w$]+\\.get\\(z\\.${ID}\\)`, ["id"]],
  [`!a\\.${ID}\\?"black":a\\.\\1&&0>=a\\.${ID}&&0<=a\\.${ID}\\?`, ["patea", "espera1", "espera2"]],
  // el dibujador: su reloj, su función y los números de la cámara
  [`${ID}\\(a,b\\)\\{var c=window\\.performance\\.now\\(\\);let d=\\(c-this\\.${ID}\\)\\/1E3;`, ["dibujar", "reloj"]],
  [`this\\.${ID}=1;this\\.${ID}=100;this\\.${ID}=35;this\\.${ID}=0;this\\.${ID}=1\\.5;this\\.${ID}=new `,
   ["escala", "chat", "marcador", "alto", "zoom", "camara"]],
  [`a\\.${ID}!=this\\.\\1&&\\(this\\.\\1=a\\.\\1,this\\.`, ["nombre"]],
  [`a>2\\*c\\.${ID}\\?this\\.`, ["limiteX"]],
  [`b>2\\*c\\.${ID}\\?this\\.`, ["limiteY"]],
  [`this\\.[\\w$]+\\.lineWidth=3;this\\.[\\w$]+\\(c\\.${ID}\\);`, ["estadio"]],
  [`if\\(null!=a\\)\\{var b=0;for\\(a=a\\.${ID};b<a\\.length;\\)this\\.[\\w$]+\\(a\\[b\\+\\+\\]\\)`, ["segmentos"]],
  [`\\{if\\(a\\.${ID}\\)\\{this\\.[\\w$]+\\.beginPath\\(\\);this\\.[\\w$]+\\.strokeStyle=[\\w$]+\\.[\\w$]+\\(a\\.[\\w$]+\\);var b=a\\.${ID}\\.[\\w$]+,c=a\\.${ID}\\.[\\w$]+;` +
   `if\\(0!=0\\*a\\.${ID}\\)[^;]*;else\\{a=a\\.${ID};`, ["segVisible", "segDe", "segA", "segCurva", "segCentro"]],
];
function encontrarNombres(js) {
  js = js.replace(/\n/g, "");  // el archivo viene cortado en renglones
  const N = {};
  for (const [pista, claves] of PISTAS) {
    const m = js.match(new RegExp(pista));
    if (!m) return null;
    claves.forEach((k, i) => { N[k] = m[i + 1]; });
  }
  return N;
}

module.exports = { capaSala, encontrarNombres, CAPA_BASE, crearPlanificador, crearPlanificadorFluido,crearGuardianLatencia,resumirRuta,encuadrePanoramico,crearProtectorRed };
