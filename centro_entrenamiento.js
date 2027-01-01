/* Centro de entrenamiento: utiliza la misma API local que el modo IA; el HUD no interfiere con Haxball online. */
(()=>{
"use strict";
const C=window.CentroMotor,el=id=>document.getElementById(id),centro=el("centro"),inicio=el("centroInicio"),partida=el("cePartida"),canvas=el("ceLienzo");
let motor=null,frame=0,ultimo=0,acum=0,pausado=false,guardado=false,cargando=false,perfil={},clave="invitado",config=null,mascara=0,tab="ejercicios",marcaHUD="",perfilListo=false;
let pintor=null,camara=1,zoomManual=1,mapaDibujo=null,ajVisual={},texturasCE=null;const vistas=new Map();
const teclasPulsadas=new Set();
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const crear=(tag,clase,texto)=>{const n=document.createElement(tag);if(clase)n.className=clase;if(texto!=null)n.textContent=texto;return n;};
const botonCE=(t,fn,sec=false)=>{const b=crear("button","ce-btn"+(sec?" secundaria":""),t);b.type="button";b.onclick=fn;return b;};
function historial(){
  const h=leer("centro.historial."+clave,[]);
  return Array.isArray(h)?h.filter(r=>r&&C.MODOS[r.modo]&&C.NIVELES[r.nivel]&&Number.isFinite(r.aciertos)&&Number.isFinite(r.realizados)&&r.realizados>0).slice(0,90):[];
}
function registrar(r){
  if(guardado||!r.realizados||r.realizados!==r.intentos)return;
  guardado=true;
  const lista=historial();
  // Session records are bounded and isolated by the active profile ID.
  lista.unshift({...r,mapaId:config?.mapaId,mapaNombre:motor?.mapa?.original?.name,fecha:Date.now()});guardar("centro.historial."+clave,lista.slice(0,90));
}
function mejor(m){
  const a=historial().filter(x=>x.modo===m&&x.nivel===Number(el("ceNivel").value)&&x.mapaId===el("ceMapa").value);
  return a.length?Math.max(...a.map(x=>x.precision)):null;
}
const circulo=(ctx,x,y,r,fill,stroke=null,ancho=1)=>{ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);if(fill){ctx.fillStyle=fill;ctx.fill();}if(stroke){ctx.lineWidth=ancho;ctx.strokeStyle=stroke;ctx.stroke();}};
// Conectar el mismo dibujador de Haxball y las capas visuales de T3A a los ejercicios locales.
const N={juego:"gameState",estadio:"stadium",limiteX:"width",limiteY:"height",segmentos:"segments",
  segVisible:"vis",segDe:"v0",segA:"v1",segPos:"pos",segCurva:"curveF",jugadores:"players",disco:"disc",
  fisica:"physicsState",discos:"discs",pos:"pos",radio:"radius",color:"color",id:"id",
  mapaLocal:()=>mapaDibujo};
function prepararVisual(){
  const base={pastoRealista:false,pastoEstilo:"natural",pastoFranjas:"vertical",pisoFutsal:"cemento",sombraFichas:true,relieveFichas:true,redT3A:true,pisadas:false,sueloRasgado:true,genteT3A:true,arenaEstilo:"monumental",pelota:"no"};
  ajVisual={...window.T3AEstadio.ESTADIO_BASE,...base,...(recursos?.visual||{})};
  // El centro usa el balón nativo del mapa; el relieve se aplica también al balón.
  ajVisual.pelota="no";
  window.__riverCapa=ajVisual;window.T3APresentacion(N);window.T3AEstadio.estadioSala(N,window.T3AEstadio.ESTADIO_BASE);
  window.__TP.ajustar(ajVisual);window.__RE.ajustar(ajVisual);
}
function mapaTexto(id){
  if(id==="classic")return apiHaxball().Utils.exportStadium(apiHaxball().Utils.getDefaultStadiums().find(s=>s.name==="Classic"));
  const m=recursos?.canchas?.[id];if(!m?.texto)throw Error("La cancha seleccionada no está disponible.");return m.texto;
}
function pintarObjetivos(g,s,modo){
  for(let i=0;i<s.objetivos.length;i++){
    const t=s.objetivos[i],hecho=i<s.indice,actual=i===s.indice;
    const color=hecho?"#54d395":actual?"#ffd37a":"#9caeaa";
    if(t.clase==="arco"){g.strokeStyle=color;g.lineWidth=5;g.beginPath();g.moveTo(t.x,Math.max(t.y0,t.y-t.r));g.lineTo(t.x,Math.min(t.y1,t.y+t.r));g.stroke();}
    else{circulo(g,t.x,t.y,t.r,hecho?"#55cf7b25":actual?"#ffce542b":"#ffffff0c",color,2);if(modo==="conduccion"){g.font="bold 16px system-ui";g.textAlign="center";g.textBaseline="middle";g.fillStyle=color;g.fillText(String(i+1),t.x,t.y);}}
  }
}
function crearPintor(c,e,previa=false){
  const kits=ajVisual.camisetasEntreno;
  if(kits&&kits.para!=="no"){
    const aplicar=(lado,k)=>{if(k?.c?.length)e.sala.setTeamColors(lado,k.a,[k.t,...k.c].map(x=>Number.parseInt(x.slice(1),16)),0);};
    aplicar(1,kits.rojo);if(kits.para==="lados")aplicar(2,kits.azul);
  }
  const d=new window.__dibujadorHaxball.exports(apiHaxball(),{canvas:c,images:texturasCE||(texturasCE=texturas()),paintGame:true,presentacionEstable:!previa,t3aVisual:{
    centroY:h=>previa?h/2:h*.53,
    fondo:(ctx,dib,fn,est)=>window.__TP.fondo(ctx,dib,fn,est),
    preparar:s=>previa?window.__TP.preparar(s):window.__TP.local(s),
    ocultarSegmento:seg=>window.__TP.ocultarSegmento(seg),
    debajo:(ctx,s)=>{if(!previa)window.__RE.dibujar(ctx,s);window.__TP.dibujar(ctx,s);pintarObjetivos(ctx,e.estado(),e.cfg.modo);},
    encima:(ctx,s)=>window.__TP.arriba(ctx,s,null)
  }});
  d.lowLatency=false;d.room=e.sala;d.initialize();d.followPlayerId=1;d.followMode=false;d.restrictCameraOrigin=false;
  d.currentPlayerDistinction=ajVisual.marcarVos!==false;d.showTeamColors=true;d.showAvatars=true;d.extrapolation=0;d.resolutionScale=previa?1:([1,.75,.5,.35,.25].includes(+ajVisual.escala)?+ajVisual.escala:1);
  return d;
}
function encuadrar(d,e,c,previa=false){
  const st=e.sala.state.stadium,ratio=window.devicePixelRatio||1;
  const w=previa?c.width/ratio:c.clientWidth,h=previa?c.height/ratio:c.clientHeight;
  const u=Math.max(12,Math.min(st.width,st.height)*.12);
  const margen=previa?12:camara===9&&ajVisual.arenaT3A?u*(ajVisual.ciudadT3A?14.1:12.8):16;
  d.followMode=!previa&&camara===3;d.restrictCameraOrigin=d.followMode;
  d.zoomCoeff=Math.max(.01,Math.min(w*.94/(2*(st.width+margen)),h*(previa ? .94 : .79)/(2*(st.height+margen))));
  if(d.followMode)d.zoomCoeff=Math.max(d.zoomCoeff,Math.min(1.25,w/820,h/450));else d.setOrigin?.({x:0,y:0});
  if(!previa)d.zoomCoeff*=zoomManual*(camara===2?1.25:1);
}
function ilustrar(c,modo){
  c.width=960;c.height=590;const g=c.getContext("2d");g.fillStyle="#20282d";g.fillRect(0,0,c.width,c.height);
  if(!perfilListo)return;
  const key=el("ceMapa").value+":"+modo+":"+el("ceNivel").value;
  if(vistas.has(key)){g.drawImage(vistas.get(key),0,0);return;}
  let e,d;
  try{
    const base=modo==="ia"?"libre":modo;
    e=C.crearEjercicio({API:apiHaxball(),modo:base,nivel:Number(el("ceNivel").value),intentos:5,perfil,mapa:mapaTexto(el("ceMapa").value),aleatorio:()=>.65});
    mapaDibujo=e.mapa.original;
    const foto=document.createElement("canvas");foto.width=960;foto.height=590;
    d=crearPintor(foto,e,true);encuadrar(d,e,foto,true);d.render();vistas.set(key,foto);g.drawImage(foto,0,0);
  }catch(err){console.warn("Vista previa T3A",err);}finally{d?.finalize();e?.cerrar();}
}
let modoMenu="arquero";
function tarjetas(){
  const cards=el("ceCards");cards.replaceChildren();
  const modos=[...Object.entries(C.MODOS),["ia",{nombre:"Partido contra IA",descripcion:"Configura un partido, formación, puestos y ping simulado."}]];
  if(!modos.some(([k])=>k===modoMenu))modoMenu=modos[0][0];
  const lista=crear("div","ce-mode-list");
  const iconos={arquero:"✋",definicion:"▧",pases:"↗",conduccion:"⤴",libre:"▤",ia:"⚽"};
  const subtitulos={arquero:"Reflejos, cobertura y atajadas",definicion:"Finalización y precisión",pases:"Circulación y conexión",conduccion:"Control y desplazamiento",libre:"Entrena sin restricciones",ia:"Partido local contra la IA"};
  for(const [modo,info] of modos){
    const b=botonCE(info.nombre,()=>{modoMenu=modo;tarjetas();},false);b.setAttribute("aria-pressed",String(modo===modoMenu));b.replaceChildren(crear("span","ce-mode-icon",iconos[modo]),(()=>{const t=crear("span","ce-mode-text");t.append(crear("b","",modo==="pases"?"Pases":info.nombre),crear("small","",subtitulos[modo]));return t;})(),crear("span","ce-chevron","›"));lista.append(b);
  }
  const info=modos.find(([k])=>k===modoMenu)[1],card=crear("article","ce-card"),c=crear("canvas","ce-ilustra");
  c.setAttribute("aria-label","Vista previa del ejercicio");ilustrar(c,modoMenu);
  const body=crear("div","ce-card-body");body.append(crear("h2","",modoMenu==="arquero"?"Arquero — atajadas":info.nombre),crear("p","",info.descripcion));
  const best=mejor(modoMenu);
  el("ceRecord").textContent=modoMenu==="ia"||modoMenu==="libre"?"—":best==null?"Sin marca":best+" %";
  card.append(body,c);cards.append(lista,card);
  const iniciar=el("ceStartSelected");iniciar.textContent=modoMenu==="ia"?"CONFIGURAR PARTIDO":"▶ EMPEZAR";
  iniciar.onclick=()=>modoMenu==="ia"?abrirIA():arrancar(modoMenu);
}
function metricas(dest,filas){const box=crear("div","ce-resumen");for(const [k,v] of filas){const a=crear("div");a.append(crear("small","",k),crear("b","",String(v)));box.append(a);}dest.replaceChildren(box);}
function pintarHistorial(){
  const l=historial(),tot=l.reduce((a,x)=>a+x.realizados,0),ok=l.reduce((a,x)=>a+x.aciertos,0);
  metricas(el("ceTotales"),[["SESIONES GUARDADAS",l.length],["ACIERTOS",ok+" / "+tot],["PRECISIÓN GLOBAL",tot?Math.round(ok/tot*100)+" %":"—"]]);
  const destino=el("ceHistorial");destino.replaceChildren();
  if(!l.length){destino.append(crear("p","ce-vacio","Completa un ejercicio para guardar tu primera marca."));return;}
  for(const r of l.slice(0,40)){
    const fila=crear("div","ce-fila"),nom=crear("div");nom.append(crear("b","",C.MODOS[r.modo].nombre),crear("div","",C.NIVELES[r.nivel]+(r.mapaNombre?" · "+r.mapaNombre:"")));
    const fecha=new Date(r.fecha);
    fila.append(nom,crear("span","",Number.isFinite(fecha.getTime())?fecha.toLocaleString("es-CL",{dateStyle:"short",timeStyle:"short"}):"—"),crear("b","",r.aciertos+" / "+r.realizados+" · "+r.precision+" %"),crear("span","","Racha "+r.rachaMax+" · "+r.segundos+" s"));
    const detalle=crear("details","ce-detalle"),sum=crear("summary","","Ver intentos y errores");detalle.append(sum);
    for(const [i,a] of (Array.isArray(r.resultados)?r.resultados:[]).entries()){const linea=crear("div","ce-intento-linea");linea.append(crear("b",a.ok?"ce-ok":"ce-mal",(i+1)+". "+(a.ok?"Acierto":"Fallo")),crear("span","",String(a.motivo||"—")),crear("span","",Number.isFinite(a.duracion)?(a.duracion/1000).toFixed(2)+" s":"—"));detalle.append(linea);}
    destino.append(fila,detalle);
  }
}
function cambiarTab(n){
  tab=n;el("ceEjercicios").hidden=n!=="ejercicios";el("ceProgreso").hidden=n!=="progreso";
  document.querySelectorAll("[data-ce-tab]").forEach(b=>b.setAttribute("aria-selected",String(b.dataset.ceTab===n)));
  if(n==="progreso")pintarHistorial();else tarjetas();
}
async function cargarPerfil(){
  if(perfilListo)return;
  try{if(!recursos)recursos=await puente.recursos();perfil=recursos?.perfil||{};clave=String(perfil.id||perfil.nombre||"invitado");perfilListo=true;
    prepararVisual();const selector=el("ceMapa"),elegido=leer("centro.mapa","x1x2_bazinga");
    selector.replaceChildren(new Option("Classic · pasto","classic"),...Object.entries(recursos?.canchas||{}).map(([id,m])=>new Option(m.nombre,id)));
    selector.value=[...selector.options].some(o=>o.value===elegido)?elegido:"classic";
  }catch(e){console.warn("Recursos del centro",e);}
  el("cePerfil").textContent="Perfil: "+(perfil.nombre||"Invitado");if(!inicio.hidden)cambiarTab(tab);
}
function abrirIA(){if(cargando)return;detener();centro.hidden=true;mostrarMenu("Partido contra la IA","Configura tu partido, formación y simulación de red.",menuInicial);}
function abrirCentro(){detener();jugando=false;cerrarSala();el("velo").hidden=true;centro.hidden=false;partida.hidden=true;inicio.hidden=false;cambiarTab(tab);cargarPerfil();}
function detener(){if(frame)cancelAnimationFrame(frame);frame=0;pintor?.finalize();pintor=null;window.__TP?.reiniciarPisadas?.();motor?.cerrar();motor=null;mascara=0;teclasPulsadas.clear();pausado=false;el("ceModal").hidden=true;marcaHUD="";}
function salirCentro(){detener();salir();}
function opcionesModal(titulo,sub,botones,datos=[]){
  el("ceModalTitulo").textContent=titulo;el("ceModalSub").textContent=sub;el("ceModalDatos").replaceChildren(...datos);el("ceModalBotones").replaceChildren(...botones);el("ceModal").hidden=false;
}
function final(){
  pausado=true;mascara=0;const r=motor.resumen();registrar(r);
  const nums=crear("div");metricas(nums,[["ACIERTOS",r.aciertos+" / "+r.realizados],["PRECISIÓN",r.precision+" %"],["MEJOR RACHA",r.rachaMax]]);
  const intentos=crear("div","ce-intentos");r.resultados.forEach((a,i)=>{const n=crear("span",a.ok?"ok":"",String(i+1));n.title=a.motivo;n.setAttribute("aria-label","Intento "+(i+1)+": "+a.motivo);intentos.append(n);});
  const notas=crear("p","",r.modo==="arquero"?(r.contactoMs!=null?"Tiempo medio del disparo al primer contacto en atajadas: "+r.contactoMs+" ms. No mide input lag.":"No se registró contacto exitoso."):(r.promedioMs!=null?"Tiempo medio por acierto: "+(r.promedioMs/1000).toFixed(2)+" s.":"Todavía no hay aciertos medidos."));
  const recomendacion=crear("p","",r.precision>=80?"Buen dominio de este nivel. Prueba el siguiente cuando quieras.":r.modo==="arquero"?"Mantén una posición centrada y ajusta la ficha tras ver la salida del balón.":r.modo==="conduccion"?"Reduce los cambios bruscos y mantén la ficha cerca del balón.":"Alinea tu ficha por detrás del balón antes de patear.");
  const fallos=r.resultados.filter(a=>!a.ok),motivos={};for(const a of fallos)motivos[a.motivo]=(motivos[a.motivo]||0)+1;
  const errores=crear("p","",fallos.length?"Errores: "+Object.entries(motivos).map(([k,v])=>k+" ×"+v).join(" · "):"Sin errores en esta sesión.");
  const repetir=()=>arrancar(r.modo,config);
  opcionesModal("Sesión completada",C.MODOS[r.modo].nombre+" · "+C.NIVELES[r.nivel],[botonCE("Centro",abrirCentro,true),botonCE("Ver progreso",()=>{abrirCentro();cambiarTab("progreso");},true),botonCE("Repetir",repetir)],[nums,intentos,errores,notas,recomendacion]);
}
function suspender(){pausado=true;mascara=0;teclasPulsadas.clear();if(frame)cancelAnimationFrame(frame);frame=0;}
function reanudar(){pausado=false;ultimo=performance.now();acum=0;el("ceModal").hidden=true;if(!frame&&motor)frame=requestAnimationFrame(loop);}
function pausaCE(){
  if(!motor||motor.estado().fase==="fin")return;
  if(pausado){reanudar();return;}
  suspender();opcionesModal("Entrenamiento en pausa","El cronómetro y el motor están detenidos.",[botonCE("Salir al centro",confirmarSalir,true),botonCE("Reiniciar",()=>arrancar(config.modo,config),true),botonCE("Continuar",pausaCE)]);
}
function confirmarSalir(){
  if(!motor||motor.cfg.modo==="libre"||motor.estado().fase==="fin"){abrirCentro();return;}
  suspender();
  opcionesModal("¿Salir del ejercicio?","Las sesiones incompletas no se agregan al historial.",[botonCE("Continuar",reanudar,true),botonCE("Salir",abrirCentro)]);
}
async function arrancar(modo,previa=null){
  if(cargando)return;cargando=true;detener();
  try{
    await cargarPerfil();
    config=previa||{...C.configuracion(modo,el("ceNivel").value,el("ceIntentos").value),mapaId:el("ceMapa").value};
    prepararVisual();motor=C.crearEjercicio({API:apiHaxball(),...config,perfil,mapa:mapaTexto(config.mapaId)});
    mapaDibujo=motor.mapa.original;camara=1;zoomManual=1;el("ceCamara").textContent="Cámara 1";guardado=false;pausado=false;
    inicio.hidden=true;partida.hidden=false;el("velo").hidden=true;
    el("ceModo").textContent=C.MODOS[modo].nombre;el("ceIndicacion").textContent=C.MODOS[modo].accion;
    el("ceNivelActivo").textContent=modo==="libre"?"Práctica libre":C.NIVELES[config.nivel]+" · "+config.intentos+" intentos";
    el("ceNivelActivo").textContent+=" · "+(el("ceMapa").selectedOptions[0]?.textContent||motor.mapa.original.name);
    pintor=crearPintor(canvas,motor);window.__RE.recibir();ultimo=performance.now();acum=0;ajustarCanvas();dibujar(motor.estado());frame=requestAnimationFrame(loop);
  }catch(e){detener();partida.hidden=true;inicio.hidden=false;el("cePerfil").textContent="No se pudo iniciar el ejercicio: "+String(e?.message||e).slice(0,180);}
  finally{cargando=false;}
}
function ajustarCanvas(){
  if(partida.hidden||!motor||!pintor)return;
  encuadrar(pintor,motor,canvas);if(pausado)dibujar(motor.estado());
}
function dibujar(s){
  if(!pintor||!motor)return;
  mapaDibujo=motor.mapa.original;pintor.render();
}
function cambiarCamara(){
  if(!motor)return;camara=[1,2,3,9][([1,2,3,9].indexOf(camara)+1)%4];zoomManual=1;el("ceCamara").textContent="Cámara "+camara;ajustarCanvas();
}
function hud(s){
  const aviso=s.fase==="preparando"?(config.modo==="arquero"?"Prepárate · balón a punto de salir":"Prepárate"):s.fase==="resultado"?(s.resultado.ok?"✓ ":"✕ ")+s.resultado.motivo:"";
  const tiempo=s.restante==null?"—":s.fase==="preparando"?"…":Math.ceil(s.restante)+" s";
  const a=config.modo==="libre"?"—":s.aciertos+" / "+s.resultados;
  const firma=[a,s.racha,tiempo,aviso].join("|");if(firma===marcaHUD)return;marcaHUD=firma;
  el("ceMarcador").textContent=a;el("ceRacha").textContent=config.modo==="libre"?"—":s.racha;el("ceTiempo").textContent=tiempo;el("ceAviso").textContent=aviso;
}
function loop(t){
  if(!motor)return;frame=requestAnimationFrame(loop);
  if(!pausado){acum+=clamp(t-ultimo,0,100);let n=0;
    while(acum>=1000/60&&n<5){motor.paso(mascara);acum-=1000/60;n++;}
    if(n===5)acum=0;
  }
  ultimo=t;
  const s=motor.estado();try{dibujar(s);}catch(e){suspender();opcionesModal("No se pudo dibujar la cancha",String(e?.message||e),[botonCE("Volver al centro",abrirCentro)]);return;}hud(s);if(s.fase==="fin"&&!guardado){final();cancelAnimationFrame(frame);frame=0;}
}
function recalcular(){mascara=0;for(const code of teclasPulsadas)mascara|=TECLAS[code]||0;}
addEventListener("keydown",e=>{
  if(centro.hidden||partida.hidden||!motor)return;
  if(e.code==="F11")return;
  if(e.ctrlKey&&!e.altKey&&!e.metaKey){const mas=e.key==="+"||e.key==="="||e.code==="Equal"||e.code==="NumpadAdd"||e.keyCode===107||e.keyCode===187,menos=e.key==="-"||e.key==="−"||e.code==="Minus"||e.code==="NumpadSubtract"||e.keyCode===109||e.keyCode===189;if(mas||menos){e.preventDefault();e.stopImmediatePropagation();zoomManual=Math.min(3,Math.max(.5,zoomManual*(mas?1.2:1/1.2)));ajustarCanvas();return;}}
  if(e.target?.closest?.("input,textarea,select,[contenteditable=true]"))return;
  if(!e.ctrlKey&&!e.altKey&&!e.metaKey&&/^(Digit|Numpad)[1239]$/.test(e.code)){e.preventDefault();e.stopImmediatePropagation();camara=Number(e.code.slice(-1));zoomManual=1;el("ceCamara").textContent="Cámara "+camara;ajustarCanvas();return;}
  if(e.code==="Escape"){e.preventDefault();e.stopImmediatePropagation();if(!e.repeat)pausaCE();return;}
  if(e.code==="KeyR"&&config.modo==="libre"&&!pausado){e.preventDefault();e.stopImmediatePropagation();motor.reiniciarLibre();return;}
  if(TECLAS[e.code]&&!pausado){e.preventDefault();e.stopImmediatePropagation();teclasPulsadas.add(e.code);recalcular();}
},true);
addEventListener("keyup",e=>{if(centro.hidden||partida.hidden||!motor)return;if(TECLAS[e.code]){teclasPulsadas.delete(e.code);recalcular();e.stopImmediatePropagation();}},true);
addEventListener("blur",()=>{mascara=0;teclasPulsadas.clear();});document.addEventListener("visibilitychange",()=>{if(document.hidden&&motor&&!pausado)pausaCE();});
addEventListener("resize",ajustarCanvas);
el("ceCamara").onclick=cambiarCamara;el("cePausa").onclick=pausaCE;el("ceVolver").onclick=confirmarSalir;el("ceSalir").onclick=salirCentro;el("volverCentro").onclick=abrirCentro;
document.querySelectorAll("[data-ce-tab]").forEach(b=>b.onclick=()=>cambiarTab(b.dataset.ceTab));
el("ceNivel").value=String(leer("centro.nivel",2));el("ceIntentos").value=String(leer("centro.intentos",10));
el("ceMapa").onchange=()=>{guardar("centro.mapa",el("ceMapa").value);vistas.clear();tarjetas();};
el("ceNivel").onchange=()=>{vistas.clear();guardar("centro.nivel",Number(el("ceNivel").value));tarjetas();};
el("ceIntentos").onchange=()=>guardar("centro.intentos",Number(el("ceIntentos").value));
abrirCentro();
})();
