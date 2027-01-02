// Diagnóstico local: no envía paquetes de prueba ni escribe archivos durante el partido.
const os=require("node:os");
const {execFile}=require("node:child_process");
function resumirProcesos(metricas,anterior,t,cores){
  const procesos=new Map();let ram=0,ramN=0,cpu=0,cpuN=0;
  for(const p of metricas){
    const k=p.pid+":"+p.creationTime,c=p.cpu?.cumulativeCPUUsage;
    if(Number.isFinite(p.memory?.workingSetSize)){ram+=p.memory.workingSetSize;ramN++;}
    if(Number.isFinite(c)){procesos.set(k,c);const a=anterior?.procesos.get(k);
      if(Number.isFinite(a)&&c>=a){cpu+=c-a;cpuN++;}}
  }
  const lapso=(t-(anterior?.t??t))/1000;
  return {t,procesos,ram:ramN?Math.round(ram/1024):null,cpu:lapso>=.5&&cpuN?Math.min(100,Math.max(0,Math.round(cpu/lapso/Math.max(1,cores)*1000)/10)):null};
}
function resumirMotores(filas,pids){
  const motores=new Map(),permitidos=new Set(pids);
  for(const f of filas){
    const m=String(f.Name||"").match(/^pid_(\d+)_(.+)$/i),v=Number(f.UtilizationPercentage);
    if(!m||!permitidos.has(Number(m[1]))||f.UtilizationPercentage==null||!Number.isFinite(v)||v<0)continue;
    motores.set(m[2],(motores.get(m[2])||0)+v);
  }
  return motores.size?Math.min(100,Math.round(Math.max(...motores.values()))):null;
}
function medirGpu(pids){
  if(process.platform!=="win32"||!pids.length)return Promise.resolve(null);
  pids=pids.filter(x=>Number.isSafeInteger(x)&&x>0);
  if(!pids.length)return Promise.resolve(null);
  const script="$ErrorActionPreference='Stop'; $ids=@("+pids.join(",")+"); Get-CimInstance -ClassName Win32_PerfFormattedData_GPUPerformanceCounters_GPUEngine | Where-Object { $_.Name -match '^pid_(\\d+)_' -and $ids -contains [int]$Matches[1] } | Select-Object Name,UtilizationPercentage | ConvertTo-Json -Compress";
  return new Promise(resolve=>execFile("powershell.exe",["-NoProfile","-NonInteractive","-Command",script],{windowsHide:true,timeout:5000,maxBuffer:256*1024},(err,out)=>{
    if(err)return resolve(null);
    try{const x=JSON.parse(out);resolve(resumirMotores(Array.isArray(x)?x:[x],pids));}catch{resolve(null);}
  }));
}
const finito=n=>typeof n==="number"&&Number.isFinite(n);
function resumirMuestras(v){
  const a=v.filter(finito);if(!a.length)return null;
  return {actual:a.at(-1),min:Math.min(...a),max:Math.max(...a),promedio:Math.round(a.reduce((s,x)=>s+x,0)/a.length),n:a.length};
}
function evaluarConexion(d){
  const p=d?.ping,local=d?.local,variacion=d?.variacion;
  if(!p||p.n<4)return {estado:"Midiendo / sin datos",consejo:"Entra a una sala y espera al menos cuatro muestras de ping. El diagnóstico no cambia tu configuración."};
  const inestable=(finito(variacion)&&variacion>=12)||p.max-p.min>=35;
  const alta=p.promedio>=100;
  const espera=(local?.activo&&local.demora>=12)||(d.entrada?.n>=5&&d.entrada.p95>=12);
  const brecha=d?.brecha,rtt=d?.rtt;
  if(brecha?.n>=3&&brecha.promedio>=40&&rtt?.promedio<100&&alta)return {estado:"Ping del juego superior al RTT ICE",consejo:"El ping del juego incluye componentes distintos del RTT WebRTC. Comprueba la prueba de reducción de cuadros y compara con los FPS del monitor en esta sala."};
  if(rtt?.n>=3&&rtt.promedio>=100&&alta)return {estado:"RTT de conexión elevado",consejo:"Compara las cuatro opciones de conexión saliendo y volviendo a entrar a la misma sala. Reducir FPS no acorta una ruta de red distante."};
  if(inestable)return {estado:"Ping variable",consejo:"Prueba cable Ethernet y compara Automática, Sólo IPv4 y Red principal en la misma sala, saliendo y volviendo a entrar. No subas la extrapolación para compensar inestabilidad."};
  if(espera)return {estado:"Espera local elevada",consejo:"Prueba modo competitivo o un límite de FPS estable. La extrapolación no arregla los tirones del equipo."};
  if(alta)return {estado:"Ping alto",consejo:"Busca un host más cercano. Si el ping se mantiene estable, compara tu extrapolación actual y cambios de 5–10 ms en entrenamiento o una sala de prueba."};
  return {estado:"Ping estable en la muestra",consejo:"Conserva tu extrapolación si se siente bien. Si quieres ajustarla, compara cambios pequeños de 5–10 ms; vuelve atrás si aparecen saltos."};
}
function crearMonitor(app,detectarGpu){
  let anterior=null,ultima=null,pids=[],gpu=null,gpuCuando=null,modelo=null,modeloCuando=0,leyendo=null,gpuPendiente=null;
  return async function consultar(solicitarGpu=false){
    const ahora=Date.now();
    if(!ultima||ahora-ultima.t>=1500){
      try{const m=app.getAppMetrics();pids=m.map(x=>x.pid);ultima=resumirProcesos(m,anterior,ahora,os.cpus().length);anterior=ultima;}catch{ultima=null;}
    }
    if((!modeloCuando||ahora-modeloCuando>60000)&&!leyendo){
      modeloCuando=ahora;leyendo=Promise.resolve().then(detectarGpu).then(x=>{modelo=x;}).catch(()=>{}).finally(()=>{leyendo=null;});
    }
    if(solicitarGpu&&(!gpuCuando||ahora-gpuCuando>=10000)){
      if(!gpuPendiente)gpuPendiente=medirGpu(pids).then(x=>{gpu=x;gpuCuando=Date.now();}).finally(()=>{gpuPendiente=null;});
      await gpuPendiente;
    }
    return {cpu:ultima?.cpu??null,ram:ultima?.ram??null,gpu,gpuCuando,modelo:modelo?.renderer||modelo?.activa?.map(x=>x.nombre||x.fabricante).join(" / ")||null,software:modelo?.software??null,windows:process.platform==="win32"};
  };
}
function presentar(d,s){
  const val=(v,u="")=>finito(v)?v+u:"N/D",f=d?.fps,p=d?.ping,r=d?.red,local=d?.local,entrada=d?.entrada,respuesta=d?.respuestaDibujo;
  const e=evaluarConexion(d);
  const gpuTexto=s.gpuCuando?val(s.gpu,"%")+" · "+Math.max(0,Math.round((Date.now()-s.gpuCuando)/1000))+" s atrás":"Medir manualmente";
  const perfil=d?.perfilCapas,filasPerfil=[];
  const etiquetas={canchaCompleta:"Cancha HD",fondo:"Fondo / material",estadio:"Estadio y efectos",huellas:"Huellas",red:"Redes",laterales:"Decorado lateral",sombras:"Sombras",pelota:"Balón",relieve:"Relieve",otros:"Otros (incl. cliente)"};
  const fmt=(n)=>finito(n)?n.toFixed(3):"N/D";
  for(const [vista,g] of Object.entries(perfil?.grupos||{})){
    if(!["cercana","intermedia","lejana","sinVista"].includes(vista))continue;
    filasPerfil.push(["Perfil CPU · "+vista, g.n+" muestras · prom. "+fmt(g.total?.prom)+" ms · P95 "+fmt(g.p95)+" ms"]);
    for(const n of Object.keys(etiquetas))if(g.capas?.[n])filasPerfil.push([vista+" · "+etiquetas[n],fmt(g.capas[n].prom)+" / "+fmt(g.capas[n].max)+" ms"]);
  }
  return {rendimiento:[
    ["FPS dibujados (partido)",val(f?.actual)],["Estado de la muestra",d?.muestraPartido?.activa?"En directo":d?.muestraPartido?.edad!=null?"Última partida · "+val(d.muestraPartido.edad," s atrás"):"Sin muestra"],["FPS mín. / prom. / máx.",f?[f.min,f.promedio,f.max].join(" / "):"N/D"],
    ["Muestras de FPS",val(f?.n," s aprox.")],["Caché cancha HD",d?.cacheCancha?.canchaHits!=null?(d.cacheCancha.canchaActiva?"Activa":"Directa")+" · "+d.cacheCancha.canchaHits+" reutilizados / "+d.cacheCancha.canchaBuild+" construcciones / "+d.cacheCancha.canchaFallos+" fallos · "+d.cacheCancha.canchaMovil+" en movimiento · "+val(d.cacheCancha.canchaSubpixel)+" subpíxel / "+val(d.cacheCancha.canchaReanclajes)+" reanclajes":"N/D"],["Caché panorámica",d?.cacheEstadio?(d.cacheEstadio.activo?"Activa":"Ruta directa")+" · "+val(d.cacheEstadio.aciertos)+" reutilizados / "+val(d.cacheEstadio.composiciones)+" composiciones / "+val(d.cacheEstadio.directos)+" directos / "+val(d.cacheEstadio.fallos)+" fallos":"N/D"],["Área transparente omitida (estadio)",val(d?.cacheEstadio?.pixelesEvitados,"%")],["Superficie caché estadio",d?.cacheEstadio?.pixelesCacheCompleta?Math.round(d.cacheEstadio.pixelesCache/d.cacheEstadio.pixelesCacheCompleta*100)+"% de pantalla · "+(d.cacheEstadio.franjasCompactas?"Franjas compactas":"Textura completa"):"N/D"],["Fallos de franjas",val(d?.cacheEstadio?.fallosFranjas)],["Estadio · píxeles transferidos (acumulado)",val(d?.cacheEstadio?.pixelesTransferidos)],["Estadio · transferencias / bandas recortadas",d?.cacheEstadio?val(d.cacheEstadio.transferencias)+" / "+val(d.cacheEstadio.bandasRecortadas):"N/D"],["Césped cercano · patrón original",val(d?.cacheCancha?.origenCercano)],["Material cercano · cuadros sin reconstruir clave",val(d?.cacheCancha?.materialCercaSinClave)],["Estadio · inversiones evitadas",val(d?.cacheEstadio?.inversionesEvitadas)],["Estadio · recortes directos",val(d?.cacheEstadio?.recortesDirectos)],["Geometría de estadio",d?.cacheEstadio?val(d.cacheEstadio.vistasReutilizadas)+" reutilizadas / "+val(d.cacheEstadio.vistasCalculadas)+" calculadas":"N/D"],["Franjas de estadio",d?.cacheEstadio?val(d.cacheEstadio.franjasReutilizadas)+" reutilizadas / "+val(d.cacheEstadio.franjasCalculadas)+" calculadas":"N/D"],["Cadencia rAF de partida / reducción",d?.planificador?val(d.planificador.hz," Hz")+" / "+Math.round(100*d.planificador.factor)+"% extras":"N/D"],["Saltos rAF / reducciones",d?.planificador?val(d.planificador.saltos)+" / "+val(d.planificador.limites):"N/D"],["Raw Input · señales / reservas",d?.planificador?val(d.planificador.pulsos)+" / "+val(d.planificador.reservas):"N/D"],["Dibujo CPU · prom. / máx.",d?.dibujo||"N/D"],["Dibujo CPU · P95",d?.tiempoP95||"N/D"],["Perfil por capas",perfil?.activo&&d?.muestraPartido?.activa!==false?"Activo (1 de 32 dibujos)":perfil?.edad!=null?"Detenido; últimas muestras":"Activa Tiempos de dibujo en Video"],["Última muestra del perfil",val(perfil?.edad," s atrás")],...filasPerfil,["Caché de cancha (materiales)",d?.cacheCancha?(d.cacheCancha.materialActivo?"Activa":"Directa")+" · "+val(d.cacheCancha.materialCapas)+" capas · "+val(d.cacheCancha.materialHits)+" reutilizados / "+val(d.cacheCancha.materialBuild)+" construcciones / "+val(d.cacheCancha.materialFallos)+" fallos":"N/D"],["Patrón de origen",d?.cacheCancha?val(d.cacheCancha.origenHits)+" reutilizados / "+val(d.cacheCancha.origenConsultas)+" consultas":"N/D"],["Caché de laterales",d?.cacheCancha?val(d.cacheCancha.lateralesActivos)+" grupos · "+val(d.cacheCancha.lateralesHits)+" reutilizados / "+val(d.cacheCancha.lateralesBuild)+" construcciones / "+val(d.cacheCancha.lateralesFallos)+" fallos":"N/D"],["Arcos cercanos unidos",d?.cacheCancha?val(d.cacheCancha.arcosUnidosActivos)+" grupos · "+val(d.cacheCancha.arcosUnidosHits)+" reutilizados / "+val(d.cacheCancha.arcosUnidosBuild)+" construcciones":"N/D"],["Espera local / pico",local?.activo?val(local.demora," ms")+" / "+val(local.pico," ms"):"N/D"],
    ["Teclado · espera P95 / máx.",entrada?.n?val(entrada.p95," ms")+" / "+val(entrada.max," ms")+" · "+entrada.n+" eventos":"N/D"],["Tecla → próximo dibujo P95 / máx.",respuesta?.n?val(respuesta.p95," ms")+" / "+val(respuesta.max," ms")+" · "+respuesta.n+" eventos":"N/D"],["Tecla → entrega nativa P95",d?.respuestaNativa?.envio?.n?val(d.respuestaNativa.envio.p95," ms")+" · "+d.respuestaNativa.envio.n+" cambios":d?.respuestaNativa?.enganchado?"Sin muestra de control":"Hook no disponible / A-B original"],["Entrega nativa → dibujo P95",d?.respuestaNativa?.dibujo?.n?val(d.respuestaNativa.dibujo.p95," ms")+" · "+d.respuestaNativa.dibujo.n+" cambios":"N/D"],["Tecla confirmada → dibujo P95",d?.respuestaNativa?.total?.n?val(d.respuestaNativa.total.p95," ms")+" · "+d.respuestaNativa.total.n+" cambios":"N/D"],["Intervenciones protectoras del teclado",val(entrada?.protecciones)],["Prioridad de dibujo",d?.planificador?.solicitudesPrioridad!=null?val(d.planificador.priorizados)+" ejecutados / "+val(d.planificador.solicitudesPrioridad)+" solicitudes · "+val(d.planificador.sinMargenEntrada)+" sin margen · "+val(d.planificador.recuperadas)+" recuperaciones leves":"N/D"],["Cola de entrada experimental",d?.planificador?.colaEntrada?(d.planificador.colaCompatible&&!d.planificador.colaFallida?"Activa":"Fallback normal")+" · "+val(d.planificador.ejecutadasCola)+"/"+val(d.planificador.tareasCola)+" tareas · "+val(d.planificador.promociones)+" promociones · "+val(d.planificador.fallosCola)+" fallos":"Desactivada"],["Dibujo inmediato experimental",d?.planificador?.dibujoInmediato?(d.planificador.microCompatible?"Activo":"No compatible")+" · "+val(d.planificador.microEjecutados)+"/"+val(d.planificador.microSolicitudes)+" ejecutados · "+val(d.planificador.microCedidos)+" cedidos · "+val(d.planificador.microCaducados)+" caducados":"Desactivado"],["Raw Input Windows",s.rawT3A?.activo&&s.rawT3A.rawOk?val(s.rawT3A.raw," eventos/s")+" · última lectura":s.rawT3A?.activo?"Esperando partida":"Desactivado"],["CPU de T3A",val(s.cpu,"%")],["RAM de T3A (suma residente)",val(s.ram," MB")],["GPU detectada",s.modelo||"Consultando / N/D"],["Motor GPU más ocupado de T3A",s.windows?gpuTexto:"N/D en este sistema"]
  ],conexion:[
    ["Ping actual (juego)",val(p?.actual," ms")],["Ping mín. / prom. / máx.",p?[p.min,p.promedio,p.max].join(" / ")+" ms":"N/D"],
    ["Variación media del ping",val(d?.variacion," ms")],["Ping P95 / picos",finito(p?.p95)?val(p.p95," ms")+" / "+val(p.picos)+" muestras": "N/D"],["Modo de conexión de la sala",r?.modo?({auto:"Automática",ipv4:"Sólo IPv4",principal:"Red principal",ipv4principal:"IPv4 + red principal"}[r.modo]||"N/D"):"N/D"],["Transporte",r?.protocolo?r.protocolo.toUpperCase():"N/D"],["Familia local / remota",r?.conexiones===1?(r.localFamilia||"N/D")+" / "+(r.remotaFamilia||"N/D"):"N/D"],["RTT WebRTC",val(r?.ms," ms")],["RTT WebRTC · promedio",d?.rtt?.n?val(d.rtt.promedio," ms")+" · "+d.rtt.n+" muestras":"N/D"],["Diferencia ping juego − RTT ICE",val(d?.brecha?.promedio," ms")],["Protección de conexión",d?.proteccionRed?({normal:"Normal",prueba:"Probando menos dibujos extra",protegido:"Reducción temporal tras mejora observada"}[d.proteccionRed.fase]||"N/D")+" · factor "+Math.round(100*d.proteccionRed.factor)+"%":"N/D"],["Última prueba de reducción",d?.proteccionRed?.resultado?val(d.proteccionRed.resultado.antes," ms")+" → "+val(d.proteccionRed.resultado.despues," ms")+(d.proteccionRed.resultado.confirmada?" · mejora observada":" · no concluyente"):"N/D"],["Ruta",r?.conexiones===1?(r.relay?"Relay":r.ipv6===true?"IPv6":r.ipv6===false?"IPv4":"WebRTC"):r?.conexiones>1?"Varias conexiones":"Sin conexión / N/D"],
    ["Descartes locales de envío",val(r?.descartes)],["Pérdida de paquetes / jitter real","N/D (no expuesto por el canal de datos)"],["Estabilidad",e.estado]
  ],consejo:e.consejo,nota:"Perfil por capas: tiempo CPU de ejecución/envío, no tiempo GPU. Últimas 120 muestras por cámara, una de cada 32 dibujos con Tiempos de dibujo activado. P95 CPU: límite superior aproximado para el 95 % de los dibujos del último segundo medido (no tiempo GPU ni input lag). FPS y ping: últimas 60 muestras completas de un segundo durante el partido visible y enfocado; sin menús. Cadencia rAF: frecuencia observada de llamadas del navegador, no Hz físicos del panel. FPS dibujados, no presentados. Variación del ping ≠ jitter de paquetes; espera local ≠ input lag total. Teclado: hasta 64 eventos reales en 10 s, demora de entrega DOM, no captura Raw Input ni latencia hasta pantalla. GPU: medición manual del motor más ocupado, no global."};
}
function presentarPublico(d,s){
  const r=presentar(d,s);
  const visibles=new Set(["FPS dibujados (partido)","Estado de la muestra","FPS mín. / prom. / máx.","Muestras de FPS","Caché cancha HD","Espera local / pico","Teclado · espera P95 / máx.","Tecla → próximo dibujo P95 / máx.","Tecla → entrega nativa P95","Entrega nativa → dibujo P95","Intervenciones protectoras del teclado","Prioridad de dibujo","Cola de entrada experimental","Dibujo inmediato experimental","Tecla confirmada → dibujo P95","CPU de T3A","RAM de T3A (suma residente)","GPU detectada","Motor GPU más ocupado de T3A"]);
  r.rendimiento=r.rendimiento.filter(([k])=>visibles.has(k));
  r.historialFPS=(Array.isArray(d?.historialFPS)?d.historialFPS:[]).filter(x=>finito(x)&&x>0).slice(-60);
  const p=d?.ping,red=d?.red;
  // La referencia A/B sólo admite muestras suficientes de una conexión verificable;
  // no se guarda IP, nombre de sala ni datos de otros jugadores.
  r.comparacion=d?.muestraRedValida===true&&p?.n>=30&&finito(p.p95)&&finito(p.promedio)&&finito(p.picos)&&red?.conexiones===1&&["auto","ipv4","principal","ipv4principal"].includes(red.modo)&&d?.muestraPartido?.edad<=60?
    {modo:red.modo,objetivoFPS:finito(d.objetivoFPS)?d.objetivoFPS:null,rtt:d.rtt?.n>=3&&finito(d.rtt.promedio)?d.rtt.promedio:null,promedio:p.promedio,p95:p.p95,picos:p.picos,n:p.n,variacion:finito(d.variacion)?d.variacion:null}:null;
  r.nota="FPS y ping: últimas 60 muestras completas de un segundo durante el partido visible y enfocado; sin menús. FPS dibujados, no presentados. Espera local no equivale a latencia total de entrada. Teclado P95: espera de entrega al DOM, no pulsación a pantalla. Próximo dibujo: desde el evento DOM hasta el dibujo del cliente, no confirma movimiento ni presentación física. Entrega nativa: regreso del manejador original del cambio de controles, no confirmación del host. RTT ICE es una estimación basada en STUN, no en cada paquete del juego; la diferencia no demuestra por sí sola demora local. Picos: muestras de ping al menos 30 ms sobre su mediana. GPU: medición manual del motor más ocupado.";
  return r;
}
// Sólo pruebas completadas; conserva las alternativas si el usuario prefiere otra.
function recomendarRendimiento(muestras){
  const validas=muestras.filter(m=>m&&m.segundos>=30&&m.teclas>=25&&[m.fps,m.fpsP10,m.p95,m.max].every(finito)&&m.fps>0&&m.fpsP10>0&&m.p95>=0&&m.max>=m.p95);
  if(!validas.length)return null;
  // Si todas las pruebas comparables tienen cambios nativos confirmados, priorizar el recorrido completo al dibujo.
  if(validas.every(m=>m.totalNativaN>=25&&finito(m.totalNativaP95)&&m.totalNativaP95>=0)){
    const mejor=Math.min(...validas.map(m=>m.totalNativaP95));
    return validas.filter(m=>m.totalNativaP95<=mejor+0.5).sort((a,b)=>a.totalNativaP95-b.totalNativaP95||a.p95-b.p95||b.fpsP10-a.fpsP10||b.fps-a.fps)[0];
  }
  const mejorP95=Math.min(...validas.map(m=>m.p95));
  const cercanas=validas.filter(m=>m.p95<=mejorP95+1);
  const mejorMax=Math.min(...cercanas.map(m=>m.max));
  return cercanas.filter(m=>m.max<=mejorMax+8).sort((a,b)=>b.fps-a.fps||b.fpsP10-a.fpsP10||a.p95-b.p95)[0];
}
module.exports={recomendarRendimiento,resumirProcesos,resumirMotores,resumirMuestras,evaluarConexion,crearMonitor,presentar,presentarPublico};
