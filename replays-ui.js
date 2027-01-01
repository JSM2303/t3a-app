"use strict";
(()=>{const $=id=>document.getElementById(id), root=$("replays"),msg=s=>$("recStatus").textContent=s;
let datos=[],selected=null,detalle=null,token=0,rep=null,raf=0,apiScript=null,seeking=false,zoom=1,camara=1,pasoZoom=20,zoomRueda=false,resumeSummary=0,renderDirty=true,lastPaint=-1,lastPaintAt=0,resizeObserver=null,pintor=null,reloj=null,estado=null,destino=null;
const time=ms=>{if(!Number.isFinite(ms))return "—";const s=Math.floor(ms/1000);return Math.floor(s/60)+":"+String(s%60).padStart(2,"0");};
const el=(tag,txt,cls)=>{const x=document.createElement(tag);if(txt!=null)x.textContent=txt;if(cls)x.className=cls;return x;};
function stop(){
 cancelAnimationFrame(raf);raf=0;pintor?.finalizar();pintor=null;reloj=null;estado=null;destino=null;resizeObserver?.disconnect();resizeObserver=null;rep?.destroy();rep=null;seeking=false;resumeSummary=0;renderDirty=true;lastPaint=-1;lastPaintAt=0;
 $("recOverlay").hidden=true;$("recOpenSummary").setAttribute("aria-expanded","false");$("recOverlayBody").replaceChildren();$("recGoalMarks").replaceChildren();$("recPlayer").hidden=true;$("recLibrary").hidden=false;root.classList.remove("rec-playing");
}
const vistas=new Map(),clave=f=>f.id+":"+f.fecha+":"+f.size;
function showList(){
 const list=$("recList"),q=$("recSearch").value.toLowerCase(),orden=$("recSort").value;
 const items=datos.filter(x=>x.nombre.toLowerCase().includes(q)).sort((a,b)=>orden==="old"?a.fecha-b.fecha:orden==="name"?a.nombre.localeCompare(b.nombre):orden==="duration"?(b.duration||0)-(a.duration||0):b.fecha-a.fecha);
 $("recCount").textContent=items.length+" replays";list.replaceChildren();
 for(const f of items){const b=el("button",null,"rec-card");b.setAttribute("aria-selected",String(f.id===selected?.id));const area=el("div",null,"rec-card-preview"),v=vistas.get(clave(f));
  if(v?.preview){const canvas=el("canvas");canvas.width=320;canvas.height=182;draw(canvas,v.preview);area.append(canvas);}else area.append(el("span","Vista al seleccionar","rec-card-placeholder"));
  if(v?.score)area.append(el("span","●  "+v.score.rojo+" – "+v.score.azul+"  ●","rec-card-score"));
  area.append(el("span","▣ "+time(f.duration),"rec-card-duration"));
  b.append(area,el("b",f.nombre.replace(/\.hbr2$/i,"")),el("small",new Date(f.fecha).toLocaleString()));b.onclick=()=>select(f);list.append(b);
 }
 if(!items.length)list.append(el("p","No se encontraron archivos .hbr2.","rec-muted"));
}
function apply(l){if(!l)return;datos=l.archivos||[];$("recPaths").textContent=l.carpetas.join("\n");const f=datos.find(x=>x.id===(l.seleccion||selected?.id))||datos[0];if(f)select(f);else{selected=null;detalle=null;$("recTitle").textContent="Selecciona una grabación";$("recDetail").hidden=true;showList();msg("");}}
async function refresh(accion="lista"){const n=++token;msg("Buscando grabaciones…");try{const l=await river.replays(accion);if(n===token&&!root.hidden){if(l)apply(l);else msg("");}}catch(e){if(n===token)msg(e.message);}}
async function select(f){stop();selected=f;detalle=null;const n=++token;showList();$("recTitle").textContent=f.nombre;$("recDetail").hidden=false;$("recMeta").textContent=time(f.duration)+" · "+new Date(f.fecha).toLocaleString();$("recPlay").disabled=true;$("recPlayPreview").disabled=true;$("recAnalyze").disabled=true;$("recReportDetails").open=false;$("recPreviewTime").textContent="0:00 / "+time(f.duration);$("recReport").replaceChildren();const c=$("recPreview").getContext("2d");c.clearRect(0,0,960,452);msg("Analizando grabación…");try{const d=await river.replays("detalle",f.id);if(n!==token||root.hidden)return;detalle=d;vistas.set(clave(f),{preview:d.preview,score:d.stats?.score});if(vistas.size>18)vistas.delete(vistas.keys().next().value);showList();draw($("recPreview"),d.preview);report(d);if(d.stats?.score)$("recMeta").textContent+=" · "+d.stats.score.rojo+" – "+d.stats.score.azul;$("recPlay").disabled=false;$("recPlayPreview").disabled=false;$("recAnalyze").disabled=false;msg("");}catch(e){if(n===token)msg("No se pudo analizar: "+e.message);}}
function report(d){const r=$("recReport"),s=d.stats;r.replaceChildren();if(!s){r.append(el("p","No se detectó un partido en esta grabación.","rec-note"));return;}
 const score=el("div",null,"rec-score");score.append(el("span",s.score.rojo,"red"),el("span","–"),el("span",s.score.azul,"blue"));r.append(score,el("p",`Último partido detectado · ${d.partidos} partido(s) en la grabación · ${s.estado==="finalizado"?"Finalizado":"Detenido o incompleto"}`,"rec-note"));
 const m=s.mvp||s.mvpProvisional; if(m)r.append(el("p",(s.mvp?"MVP local: ":"Destacado provisional: ")+m.nombre+" · "+m.nota.toFixed(1)+"/10"));
 const grid=el("div",null,"rec-summary"),g=el("div"),p=el("div");g.append(el("h3","Goles de la grabación"));const ul=el("ul",null,"rec-goals");for(const o of d.goals){const li=el("li");li.append(el("span",time(o.ms)),el("span",(o.equipo==="rojo"?"🔴 ":"🔵 ")+(o.autor||"Sin autor detectado")+(o.propio?" (en contra)":"")+(o.asistente?" · asist. "+o.asistente:"")+" · P"+o.partido),el("b",o.score.rojo+"–"+o.score.azul));li.onclick=()=>play(o.ms);li.style.cursor="pointer";ul.append(li);}if(!d.goals.length)ul.append(el("li","Sin goles detectados."));g.append(ul);
 p.append(el("h3","Estadísticas del último partido"));const table=el("table"),head=el("tr");for(const k of ["Jugador","G","A","Pases","Nota"])head.append(el("th",k));table.append(head);for(const j of s.jugadores){const tr=el("tr");for(const k of [j.nombre,j.goles,j.asistencias,j.aciertos+"/"+j.pases,j.nota.toFixed(1)])tr.append(el("td",k));table.append(tr);}const wrap=el("div",null,"rec-table");wrap.append(table);p.append(wrap);grid.append(g,p);r.append(grid,el("p","Goles y contactos calculados a partir de la simulación de la grabación; atribuciones y MVP son estimaciones locales. No se otorgan puntos competitivos.","rec-note"));chat(r,s);}
function chat(parent,s){if(!s.jugadores.length)return;const box=el("div",null,"rec-chat"),sel=el("select"),log=el("div",null,"rec-chat-log"),form=el("form",null,"rec-controls"),input=el("input"),send=el("button","Enviar");input.placeholder="¿En qué puedo mejorar?";input.maxLength=350;input.style.flex="1";send.type="submit";sel.setAttribute("aria-label","Jugador");for(const j of s.jugadores){const o=el("option",j.nombre+" · "+j.equipo);o.value=j.id;sel.append(o);}let gen=0,historial=[],ocupado=false;
 const say=(who,txt)=>{log.append(el("div",who+": "+txt));while(log.children.length>24)log.firstElementChild.remove();log.scrollTop=log.scrollHeight;};const reset=()=>{gen++;historial=[];ocupado=false;input.disabled=false;send.disabled=false;log.replaceChildren();say("Gigliotti","¡Hola! Cuéntame qué ocurrió en tu partido o qué quieres mejorar. Puedo seguir tus preguntas y proponerte ejercicios.");};reset();sel.onchange=reset;form.append(input,send);form.onsubmit=async e=>{e.preventDefault();const q=input.value.trim().slice(0,350);if(!q||ocupado)return;const n=gen,f=selected?.id,h=historial.slice(-8);ocupado=true;input.disabled=true;send.disabled=true;input.value="";say("Tú",q);try{const a=await river.replays("coach",f,{id:sel.value,pregunta:q,historial:h});if(n===gen&&f===selected?.id&&log.isConnected){if(typeof a==="string"){historial.push(q);historial=historial.slice(-8);say("Gigliotti",a);}else say("Gigliotti","No hay datos disponibles.");}}catch(e){if(n===gen&&f===selected?.id&&log.isConnected)say("Gigliotti",e.message);}finally{if(n===gen&&f===selected?.id&&log.isConnected){ocupado=false;input.disabled=false;send.disabled=false;input.focus();}}};box.append(el("h3","Gigliotti · Chat táctico"),sel,log,form);parent.append(box);}
function sortedGoals(){return (detalle?.goals||[]).filter(o=>Number.isFinite(o.ms)&&o.ms>=0).slice().sort((a,b)=>a.ms-b.ms);}
function goalLabel(o){return time(o.ms)+" · "+(o.autor||"Sin autor detectado")+(o.propio?" (en contra)":"")+" · "+o.score.rojo+"–"+o.score.azul;}
function setButton(){const b=$("recToggle"),playing=rep&&rep.getSpeed()>0;b.textContent=playing?"Ⅱ":"▶";b.setAttribute("aria-label",playing?"Pausar":"Reproducir");}
function setZoom(next){zoom=Math.min(4,Math.max(.25,next));$("recZoomFit").textContent=Math.round(zoom*100)+"%";renderDirty=true;}
function cambiarZoom(dir){const factor=1+pasoZoom/100;setZoom(zoom*(dir>0?factor:1/factor));}
function setCamera(n){if(!Number.isInteger(n)||n<0||n>9)return;camara=n;$("recCamera").value=String(n);setZoom(1);}
function actualTime(){return Math.max(0,Math.min(rep?.length()||0,rep?.getTime()||0));}
function timeline(t){if(!rep)return;const v=Math.max(0,Math.min(rep.length(),t));$("recSeek").style.setProperty("--rec-progress",(rep.length()?v/rep.length()*100:0)+"%");const txt=time(v)+" / "+time(rep.length());if($("recTime").textContent!==txt)$("recTime").textContent=txt;}
function seek(ms){if(!rep)return;const v=Math.max(0,Math.min(rep.length(),ms));const atras=v<actualTime();if(atras)estado?.reiniciar();destino=v;pintor?.limpiar(atras);rep.setTime(v);$("recSeek").value=v;timeline(v);renderDirty=true;lastPaint=-1;}
function jumpGoal(o){if(!rep)return;const pausedAtSummary=!$("recOverlay").hidden;seek(Math.max(0,o.ms-2000));if(pausedAtSummary)closeSummary();}
function buildMarks(){const r=$("recGoalMarks");r.replaceChildren();const len=rep?.length()||0;if(!len)return;const gs=sortedGoals();for(const o of gs){if(o.ms>len)continue;const b=el("button",null,"rec-goal-mark "+(o.equipo==="azul"?"blue":"red"));b.type="button";b.style.left=(o.ms/len*100)+"%";b.title=goalLabel(o);b.setAttribute("aria-label","Ver gol: "+goalLabel(o));b.onclick=()=>jumpGoal(o);r.append(b);}}
function jumpAdjacent(dir){if(!rep)return;const t=actualTime(),gs=sortedGoals();const g=dir<0?gs.slice().reverse().find(o=>o.ms<t-2500):gs.find(o=>o.ms>t+2500);if(g)jumpGoal(g);else seek(t+dir*10000);}
function summaryHeader(){const s=detalle?.stats,r=$("recOverlayScore");r.replaceChildren();$("recOverlayMeta").textContent=detalle?.preview?.name||selected?.nombre||"Grabación";if(!s){r.append(el("p","No se detectó un partido en esta grabación.","rec-muted"));return;}
 const score=el("div",null,"rec-score");score.append(el("span",s.score.rojo,"red"),el("span","–"),el("span",s.score.azul,"blue"));r.append(score);
 const m=s.mvp||s.mvpProvisional;if(m){const tag=el("div",null,"rec-mvp");tag.append(el("b",s.mvp?"MVP LOCAL":"DESTACADO PROVISIONAL"),el("span",m.nombre+" · "+Number(m.nota).toFixed(1)+"/10"));r.append(tag);}
 r.append(el("p","Último partido detectado · "+(detalle.partidos||1)+" partido(s) en la grabación","rec-note"));
}
function summaryTab(tab){const r=$("recOverlayBody");r.replaceChildren();document.querySelectorAll("[data-rec-tab]").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.recTab===tab)));const s=detalle?.stats;
 if(tab==="goals"){
  const ul=el("ul",null,"rec-goals");for(const o of sortedGoals()){const li=el("li"),b=el("button");b.type="button";b.title="Ir a la jugada";b.setAttribute("aria-label","Ver gol: "+goalLabel(o));const dot=el("span",null,"rec-goal-dot "+(o.equipo==="azul"?"blue":"red")),name=el("span",null,"rec-goal-name");name.append(el("span",(o.autor||"Sin autor detectado")+(o.propio?" (en contra)":"")));if(o.asistente||detalle.partidos>1)name.append(el("small",(o.asistente?"Asist. "+o.asistente:"")+(o.asistente&&detalle.partidos>1?" · ":"")+(detalle.partidos>1?"Partido "+o.partido:"")));b.append(el("time",time(o.ms)),dot,name,el("b",o.score.rojo+"–"+o.score.azul));b.onclick=()=>jumpGoal(o);li.append(b);ul.append(li);}if(!ul.children.length)r.append(el("p","Sin goles detectados.","rec-muted"));else r.append(ul);return;}
 if(!s){r.append(el("p","Estadísticas no disponibles.","rec-muted"));return;}
 if(tab==="coach"){chat(r,s);return;}
 const table=el("table"),head=el("tr");for(const k of ["Jugador","G","A","Pases","Nota"])head.append(el("th",k));table.append(head);for(const j of s.jugadores){const tr=el("tr");for(const k of [j.nombre,j.goles,j.asistencias,j.aciertos+"/"+j.pases,Number(j.nota).toFixed(1)])tr.append(el("td",k));table.append(tr);}const wrap=el("div",null,"rec-table");wrap.append(table);r.append(wrap);
}
function openSummary(){if(!rep||!$("recOverlay").hidden)return;resumeSummary=rep.getSpeed();rep.setSpeed(0);setButton();summaryHeader();summaryTab("goals");$("recOverlay").hidden=false;$("recOpenSummary").setAttribute("aria-expanded","true");$("recCloseSummary").focus();}
function closeSummary(){if($("recOverlay").hidden)return;$("recOverlay").hidden=true;$("recOpenSummary").setAttribute("aria-expanded","false");if(rep&&resumeSummary>0&&actualTime()<rep.length()-1)rep.setSpeed(resumeSummary);resumeSummary=0;setButton();$("recOpenSummary").focus();}
function resizeCanvas(){renderDirty=true;if(pintor)return;const canvas=$("recCanvas"),r=canvas.getBoundingClientRect();if(!r.width||!r.height)return;const dpr=Math.min(2,window.devicePixelRatio||1,Math.sqrt(4800000/(r.width*r.height)));const w=Math.max(1,Math.round(r.width*dpr)),h=Math.max(1,Math.round(r.height*dpr));if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;renderDirty=true;}}
function color(n){return Number.isInteger(n)&&n>=0?"#"+(n>>>0).toString(16).padStart(6,"0").slice(-6):null;}
function stadium(s){return {name:s.name,width:s.width,height:s.height,bgWidth:s.bgWidth,bgHeight:s.bgHeight,bgType:s.bgType,bgColor:color(s.bgColor),radius:s.bgKickOffRadius,segments:s.segments.filter(v=>v.vis).map(v=>[v.v0.pos.x,v.v0.pos.y,v.v1.pos.x,v.v1.pos.y,Number.isFinite(v.curveF)?v.arcCenter.x:null,Number.isFinite(v.curveF)?v.arcCenter.y:null,v.curveF>0,color(v.color)]),goals:s.goals.map(g=>[g.p0.x,g.p0.y,g.p1.x,g.p1.y,g.team.id])};}
const fondos=new WeakMap();
function draw(canvas,m,state,scale=1){
 if(!m)return;const c=canvas.getContext("2d"),w=canvas.width,h=canvas.height,X=Math.max(m.width||420,m.bgWidth||0),Y=Math.max(m.height||200,m.bgHeight||0),k=Math.min(w/(2*X+36),h/(2*Y+36))*scale;
 let cached=fondos.get(canvas);
 if(!cached||cached.map!==m||cached.w!==w||cached.h!==h||cached.k!==k){
  const surface=cached?.surface||document.createElement("canvas");surface.width=w;surface.height=h;const b=surface.getContext("2d");b.fillStyle=m.bgType===0?(m.bgColor||"#515554"):"#25362c";b.fillRect(0,0,w,h);b.setTransform(k,0,0,k,w/2,h/2);
  const bx=m.bgWidth||X,by=m.bgHeight||Y;
  b.fillStyle=m.bgColor||(m.bgType===2?"#686e71":"#426841");b.fillRect(-X,-Y,2*X,2*Y);
  if(m.bgType===1||m.bgType===2){if(m.bgType===1){b.fillStyle="rgba(255,255,255,.045)";for(let j=0;j<10;j+=2)b.fillRect(-bx+j*bx/5,-by,bx/5,by*2);}b.strokeStyle="#e3e8d9";b.lineWidth=2;b.strokeRect(-bx,-by,bx*2,by*2);b.beginPath();b.moveTo(0,-by);b.lineTo(0,by);b.stroke();if(m.radius>0){b.beginPath();b.arc(0,0,m.radius,0,Math.PI*2);b.stroke();}}
  for(const v of m.segments){if(!v[7])continue;b.strokeStyle=v[7];b.lineWidth=2;b.beginPath();if(v[4]!==null&&v[5]!==null){const rad=Math.hypot(v[0]-v[4],v[1]-v[5]);if(rad>0&&Number.isFinite(rad))b.arc(v[4],v[5],rad,Math.atan2(v[1]-v[5],v[0]-v[4]),Math.atan2(v[3]-v[5],v[2]-v[4]),!v[6]);}else{b.moveTo(v[0],v[1]);b.lineTo(v[2],v[3]);}b.stroke();}
  for(const g of m.goals){b.strokeStyle=g[4]===1?"#eaa4a2":"#a4c4ed";b.lineWidth=2;b.beginPath();b.moveTo(g[0],g[1]);b.lineTo(g[2],g[3]);b.stroke();}
  cached={surface,map:m,w,h,k};fondos.set(canvas,cached);
 }
 c.setTransform(1,0,0,1,0,0);c.drawImage(cached.surface,0,0);c.setTransform(k,0,0,k,w/2,h/2);
 if(!state?.gameState){for(const d of m.fichas||[]){c.beginPath();c.fillStyle=d[3];c.arc(d[0],d[1],d[2],0,Math.PI*2);c.fill();c.strokeStyle="#151014";c.lineWidth=1.4;c.stroke();}return;}
 const ps=state.players.filter(p=>p.disc&&p.team.id),byDisc=new Map(ps.map(p=>[p.disc,p]));
 for(const d of state.gameState.physicsState.discs){if(!d?.pos||!(d.radius>0))continue;const p=byDisc.get(d),r=d.radius,x=d.pos.x,y=d.pos.y,kit=p?state.teamColors?.[p.team.id]:null,colors=kit?.inner?.map(color).filter(Boolean)||[],fill=p?(colors[0]||(p.team.id===1?"#c84543":"#407ecc")):color(d.color);if(!fill)continue;
  c.fillStyle="#0005";c.beginPath();c.arc(x+r*.13,y+r*.2,r,0,Math.PI*2);c.fill();
  c.fillStyle=fill;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill();
  if(p&&colors.length>1){c.save();c.clip();c.translate(x,y);c.rotate((kit.angle||0)*Math.PI/128);const dw=2*r/colors.length;colors.forEach((v,i)=>{c.fillStyle=v;c.fillRect(-r+i*dw,-r,dw,2*r);});c.restore();}
  c.strokeStyle="#14191d";c.lineWidth=Math.max(.7,1.6);c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.stroke();
  if(p){c.textAlign="center";c.textBaseline="middle";c.font="bold "+Math.max(8,r*.9)+"px system-ui";c.fillStyle=color(kit?.text)||"#fff";c.fillText(String(p.headlessAvatar??p.avatar??"").slice(0,2),x,y);
   c.font=Math.max(9,Math.min(13,12/k))+"px system-ui";c.lineJoin="round";c.lineWidth=2/k;c.strokeStyle="#0b1014bb";c.fillStyle="#fff";const name=String(p.name||"").slice(0,24);c.strokeText(name,x,y+r+8);c.fillText(name,x,y+r+8);
  }
 }
}
async function loadAPI(){if(window.abcHaxballAPI)return;if(!apiScript)apiScript=new Promise((resolve,reject)=>{const s=document.createElement("script");s.src="vendor/haxball-api.js";s.onload=resolve;s.onerror=()=>{apiScript=null;reject(Error("No se pudo cargar el reproductor."));};document.head.append(s);});return apiScript;}
async function play(ms=0){
 if(!selected||!detalle)return;if(rep){seek(Math.max(0,ms-2000));return;}
 const f=selected.id,n=++token;stop();msg("Preparando reproducción…");
 try{await loadAPI();const [d,visual]=await Promise.all([river.replays("datos",f),river.replays("visual")]);if(n!==token||root.hidden)return;
  reloj=window.T3AReplayMotor.relojReplay();estado=window.T3AReplayMotor.estadoReplay();
  const API=window.abcHaxballAPI({setTimeout,clearTimeout,setInterval,clearInterval,console,performance:reloj.performance,requestAnimationFrame:reloj.requestAnimationFrame,cancelAnimationFrame:reloj.cancelAnimationFrame,JSON5:{parse:JSON.parse,stringify:JSON.stringify},pako:{inflateRaw:()=>new Uint8Array(d.raw)},crypto:window.crypto},{proxy:{WebSocketChangeOriginAllowed:true}});
  const evento=tipo=>{estado?.evento(tipo,actualTime());if(tipo==="inicio"||tipo==="corte")pintor?.limpiar();renderDirty=true;};
  rep=API.Replay.read(new Uint8Array(d.header),{onGameStart:()=>evento("inicio"),onGameStop:()=>evento("corte"),onGameEnd:()=>evento("fin"),onGamePauseChange:paused=>{if(!paused)evento("reanudar");renderDirty=true;},onTeamGoal:(team,id,goal,ballId,ball)=>{pintor?.gol(team,goal,ball,rep?.getCurrentFrameNo()??0);renderDirty=true;},onDestinationTimeReached:()=>{destino=null;renderDirty=true;},onEnd:()=>{setButton();renderDirty=true;}},{requestAnimationFrame:reloj.requestAnimationFrame,cancelAnimationFrame:reloj.cancelAnimationFrame});
  rep.onDestinationTimeReached=()=>{destino=null;renderDirty=true;};rep.onEnd=()=>{setButton();renderDirty=true;};
  $("recLibrary").hidden=true;$("recPlayer").hidden=false;root.classList.add("rec-playing");root.scrollTop=0;$("recMatchName").textContent=selected.nombre.replace(/\.hbr2$/i,"");$("recSeek").max=Math.max(1,rep.length());$("recSeek").value=0;$("recSpeed").value="1";$("recLiveRed").textContent="0";$("recLiveBlue").textContent="0";$("recLiveClock").textContent="0:00";
  try{pintor=window.T3AReplayVisual?.crearPintor(API,rep,$("recCanvas"),visual||{});}catch(e){console.warn("Replay: no se pudo iniciar el dibujador T3A",e);}
  pasoZoom=[10,20,30].includes(+visual?.pasoZoom)?+visual.pasoZoom:20;zoomRueda=visual?.zoomRueda===true;setCamera(1);resizeCanvas();if(typeof ResizeObserver==="function"){resizeObserver=new ResizeObserver(resizeCanvas);resizeObserver.observe($("recCanvas"));}
  buildMarks();rep.setSpeed(1);setButton();if(ms>0)seek(Math.max(0,ms-2000));timeline(actualTime());msg("");let lastSt=null,m=null,lastGame=false,lastStatus="";
  function render(now=0){if(!rep)return;try{
    reloj.avanzar(now);
    const st=rep.state,t=actualTime(),frame=rep.getCurrentFrameNo?.()??t,g=st.gameState;
    if(lastSt!==st.stadium){lastSt=st.stadium;m=stadium(lastSt);renderDirty=true;}
    if(destino!==null&&Math.abs(t-destino)<1){destino=null;renderDirty=true;}
    if(destino===null&&(renderDirty||frame!==lastPaint)){
      if(g&&pintor){try{pintor.dibujar(zoom,camara);}catch(e){console.warn("Replay: dibujador T3A, usando respaldo",e);pintor.finalizar();pintor=null;resizeCanvas();draw($("recCanvas"),m,st,zoom);}}
      else if(!pintor||!lastGame||lastPaint===-1){if(pintor){const c=$("recCanvas"),r=c.getBoundingClientRect(),dpr=Math.min(2,window.devicePixelRatio||1);c.width=Math.max(1,Math.round(r.width*dpr));c.height=Math.max(1,Math.round(r.height*dpr));}draw($("recCanvas"),m,st,zoom);}
      // Tras un corte se conserva el último cuadro del partido, con aviso inequívoco.
      lastGame=!!g||lastGame;lastPaint=frame;renderDirty=false;
    }
    const label=estado.etiqueta(g,t,destino!==null,t>=rep.length()-1)||(!rep.getSpeed()?"Reproducción en pausa":"");
    if(label!==lastStatus){lastStatus=label;const status=$("recMatchState");status.textContent=label;status.hidden=!label;}
    if(now-lastPaintAt>80||lastPaintAt===0){lastPaintAt=now;
      if(g&&destino===null){const red=String(g.redScore),blue=String(g.blueScore),clock=time(g.timeElapsed*1000);if($("recLiveRed").textContent!==red)$("recLiveRed").textContent=red;if($("recLiveBlue").textContent!==blue)$("recLiveBlue").textContent=blue;if($("recLiveClock").textContent!==clock)$("recLiveClock").textContent=clock;}
      if(!seeking&&destino===null){$("recSeek").value=t;timeline(t);}
    }
    if(t>=rep.length()-1&&rep.getSpeed()>0&&destino===null){rep.setSpeed(0);setButton();}
    raf=requestAnimationFrame(render);
   }catch(e){console.error("Replay: fallo de simulación",e);stop();msg("No se pudo reproducir esta grabación: "+String(e.message||e).slice(0,120));}}
  $("recMatchState").hidden=true;render(performance.now());$("recToggle").focus();
 }catch(e){if(n===token){stop();msg(e.message||"No se pudo reproducir.");}}
}
window.abrirReplays=()=>{if(abierta)cerrar();if(!document.getElementById("visor").hidden)cerrarVisor();window.cerrarInicio?.();root.hidden=false;$("navReplays").classList.add("activo");river.visor(true);refresh();};
window.cerrarReplays=()=>{token++;stop();root.hidden=true;$("navReplays").classList.remove("activo");river.replays("cancelar").catch(()=>{});river.visor(false);};
$("navReplays").onclick=()=>root.hidden?abrirReplays():cerrarReplays();$("recClose").onclick=cerrarReplays;$("recRefresh").onclick=()=>refresh();$("recFolder").onclick=()=>refresh("carpeta");$("recFile").onclick=()=>refresh("archivo");$("recSearch").oninput=showList;$("recSort").onchange=showList;$("recClips").onclick=$("recAllClips").onclick=()=>abrirVisor();$("recPlayPreview").onclick=()=>play();$("recAnalyze").onclick=()=>{$("recReportDetails").open=true;$("recReportDetails").scrollIntoView({block:"nearest"});};$("recShare").onclick=async()=>{if(selected)try{const rec=await river.replays("compartir",selected.id);window.mostrarRec(rec);}catch(e){msg(e.message);}};$("recOpenFolder").onclick=async()=>{if(selected)try{await river.replays("abrir-carpeta",selected.id);}catch(e){msg(e.message);}};$("recPlay").onclick=()=>play();$("recBack").onclick=()=>{token++;stop();msg("");};
function toggle(){if(!rep)return;if(rep.getSpeed()>0)rep.setSpeed(0);else{if(actualTime()>=rep.length()-1)seek(0);rep.setSpeed(Number($("recSpeed").value));}setButton();}
$("recToggle").onclick=toggle;$("recPrev").onclick=()=>jumpAdjacent(-1);$("recNext").onclick=()=>jumpAdjacent(1);
$("recSpeed").onchange=()=>{if(rep?.getSpeed()>0)rep.setSpeed(Number($("recSpeed").value));};
$("recSeek").oninput=()=>{seeking=true;timeline(Number($("recSeek").value));};$("recSeek").onchange=()=>{seek(Number($("recSeek").value));seeking=false;};$("recSeek").onblur=()=>{if(seeking){seek(Number($("recSeek").value));seeking=false;}};
$("recZoomOut").onclick=()=>cambiarZoom(-1);$("recZoomIn").onclick=()=>cambiarZoom(1);$("recZoomFit").onclick=()=>setZoom(1);
$("recCamera").onchange=()=>{setCamera(Number($("recCamera").value));$("recCamera").blur?.();};
$("recCanvas").onwheel=e=>{if(rep&&zoomRueda&&!e.ctrlKey&&!e.altKey&&!e.metaKey&&e.deltaY){e.preventDefault();cambiarZoom(e.deltaY<0?1:-1);}};
$("recOpenSummary").onclick=openSummary;$("recCloseSummary").onclick=closeSummary;$("recOverlay").onclick=e=>{if(e.target===$("recOverlay"))closeSummary();};document.querySelectorAll("[data-rec-tab]").forEach(b=>b.onclick=()=>summaryTab(b.dataset.recTab));
window.addEventListener("resize",()=>{if(rep)resizeCanvas();});
document.addEventListener("keydown",e=>{if(root.hidden)return;
 if(e.key==="Escape"){e.preventDefault();e.stopImmediatePropagation();if(!$("recOverlay").hidden)closeSummary();else if(rep){token++;stop();msg("");}else cerrarReplays();return;}
 if(!rep)return;
 if(!$("recOverlay").hidden){if(e.key==="Tab"){const card=$("recOverlay").querySelector(".rec-overlay-card"),nodes=[...card.querySelectorAll("button:not([disabled]),select:not([disabled]),input:not([disabled]),[tabindex='0']")].filter(x=>x.getClientRects().length);if(nodes.length){const first=nodes[0],last=nodes.at(-1);if(e.shiftKey&&(document.activeElement===first||!card.contains(document.activeElement))){e.preventDefault();last.focus();}else if(!e.shiftKey&&(document.activeElement===last||!card.contains(document.activeElement))){e.preventDefault();first.focus();}}}return;}
 if(e.target?.isContentEditable||["TEXTAREA"].includes(e.target?.tagName)||(e.target?.tagName==="INPUT"&&e.target.type!=="range"))return;
 const dir=window.T3AReplayMotor.direccionZoom(e);
 if(dir){e.preventDefault();e.stopImmediatePropagation();cambiarZoom(dir);return;}
 if(e.target?.tagName==="SELECT")return;
 if(!e.ctrlKey&&!e.altKey&&!e.metaKey&&!e.shiftKey&&/^[0-9]$/.test(e.key)){e.preventDefault();e.stopImmediatePropagation();setCamera(Number(e.key));return;}
 if(e.target?.tagName==="INPUT")return;
 if(e.key===" "&&e.target?.tagName!=="BUTTON"){e.preventDefault();toggle();}
 else if(e.key==="ArrowLeft"||e.key==="ArrowRight"){e.preventDefault();seek(actualTime()+(e.key==="ArrowLeft"?-5000:5000));}

},true);
})();
