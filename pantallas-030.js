"use strict";
// Únicamente interfaz: sin temporizador propio ni llamadas en el render del partido.
function pintarPerfil030(p,r){
  const nombre=p?.nombre||"Tu perfil";
  for(const id of ["perfilHeroName","perfilCartaNombre","perfilApodo"])$(id).textContent=nombre;
  for(const id of ["perfilHeroAvatar","perfilCartaAvatar","perfilMiniAvatar"])$(id).innerHTML=avatarHtml(p);
  const stats=[["▤","Partidos",r?.partidos],["⚽","Goles",r?.goles],["↗","Asistencias",r?.asistencias],["✋","Atajadas",r?.partidosAtajadas?r.atajadas:null],["☆","MVP",r?.mvps]];
  $("perfilKpis").innerHTML=stats.map(([i,k,v])=>'<div><span aria-hidden="true">'+i+'</span><div><small>'+esc(k)+'</small><b>'+esc(v??"—")+'</b></div></div>').join("");
  const h=r?.historial||[];
  $("perfilHistorial").innerHTML=h.length?'<table><thead><tr><th>Fecha</th><th>Sala</th><th>Resultado</th></tr></thead><tbody>'+h.map(m=>'<tr><td>'+esc(new Date(m.fecha).toLocaleDateString("es-CL"))+'</td><td>'+esc(m.sala)+'</td><td>Rojo '+esc(m.rojo)+' – '+esc(m.azul)+' Azul</td></tr>').join("")+'</tbody></table>':'<p class="nota">'+(p?"Aún no hay partidos completos registrados.":"Crea o importa un perfil para registrar partidos.")+'</p>';
  const k=kitsAj();
  $("perfilKits").replaceChildren(...["rojo","azul"].map(l=>{
    const b=document.createElement("button"); b.type="button"; b.className="perfil-kit"; b.title="Editar "+k[l].n;
    b.append(disco(k[l],108,"T3A"));const t=document.createElement("small");t.textContent=k[l].n;b.append(t);
    b.onclick=()=>{abrir("ajustes");irCat("camisetas");kitLado=l;pintarKits();};return b;
  }));
  $("perfilKitsNota").textContent=k.para==="no"?"Usas las camisetas de la sala.":"Camisetas locales configuradas para el juego.";
  $("perfilEditarNombre").disabled=$("perfilEditarAvatar").disabled=false;
}
function editarPerfil030(campo){
  const p=perfilElegido030();
  if(p){if(perfilEditado?.id!==p.id||$("editorPerfil").hidden)editarPerfil(p);}
  else if(!perfilEditado||$("editorPerfil").hidden){
    editarPerfil({nombre:aj.nickManual||"",avatar:"",bandera:"auto",extrapolacion:null,nota:"",clave:null});
    avisoPerfil("Completa tu apodo y guarda el perfil local. No necesitas vincular Discord.");
  }
  $("editorPerfil").scrollIntoView({block:"start"});$(campo).focus();
}
$("perfilEditarNombre").onclick=()=>editarPerfil030("pNombre");
$("perfilEditarAvatar").onclick=()=>editarPerfil030("pAvatar");
$("perfilEditarKits").onclick=()=>{abrir("ajustes");irCat("camisetas");};
let rendHist=[];
function pintarRendimiento030(d){
  const r=Object.fromEntries(d?.rendimiento||[]), c=Object.fromEntries(d?.conexion||[]);
  const fps=r["FPS dibujados (partido)"], mm=String(r["FPS mín. / prom. / máx."]||"").split(" / "), raw=r["Raw Input Windows"];
  const val=x=>x==null||x==="N/D"?"—":x;
  const kpis=[["FPS",val(fps)],["FPS mín.",val(mm[0])],["FPS prom.",val(mm[1])],["FPS máx.",val(mm[2])],["Ping",val(c["Ping actual (juego)"])],["CPU",val(r["CPU de T3A"])],["RAM",val(r["RAM de T3A (suma residente)"])],["GPU",val(r["Motor GPU más ocupado de T3A"]?.split(" · ")[0])],["Raw Input (Windows)",raw?.includes("eventos/s")?"● Activado":val(raw)]];
  $("rendKpis").innerHTML=kpis.map(([k,v],i)=>'<div class="'+(i===0?"rend-principal":i===8?"rend-raw":"")+'"><small>'+esc(k)+'</small><b>'+esc(v)+'</b></div>').join("");
  rendHist=(Array.isArray(d?.historialFPS)?d.historialFPS:[]).filter(n=>Number.isFinite(n)&&n>0).slice(-60).map(n=>1000/n);
  const canvas=$("rendFrameChart"),g=canvas.getContext("2d"),w=canvas.width,h=canvas.height;
  g.clearRect(0,0,w,h); const escala=Math.max(8,...rendHist)*1.05, left=56, right=w-8;
  g.font="12px sans-serif";g.fillStyle="#cfbca8";g.strokeStyle="#65413e";g.lineWidth=1;
  for(let i=0;i<3;i++){const y=8+i*(h-20)/2;g.beginPath();g.moveTo(left,y);g.lineTo(right,y);g.stroke();g.fillText((escala*(1-i/2)).toFixed(1)+" ms",0,y+4);}
  if(rendHist.length){g.strokeStyle="#e43c4b";g.lineWidth=2;g.beginPath();rendHist.forEach((v,i)=>{const x=left+i*(right-left)/Math.max(1,rendHist.length-1),y=8+(1-v/escala)*(h-20);i?g.lineTo(x,y):g.moveTo(x,y);});if(rendHist.length===1){g.lineTo(left+3,8+(1-rendHist[0]/escala)*(h-20));}g.stroke();}
  const prom=Number(mm[1]);$("rendFrameAvg").textContent=prom>0?(1000/prom).toFixed(2)+" ms (estim.)":"Sin muestra";
}
async function consultarResumen030(){
  if(relojMonitorT3A)return;
  try{const d=await river.monitorT3A(false);if(d&&abierta==="ajustes"&&catAjustes==="rendimiento"&&!relojMonitorT3A)pintarRendimiento030(d);}catch{}
}
function sincronizarRendimiento030(){
  $("rendFps").value=String(aj.fps??0);
  if(!$("rendFps").value)$("rendFps").value="0";
  const a=aj.calidadCancha||"alta",b=aj.calidadArena||"alta";
  $("rendCalidad").value=a===b&&["alta","media","baja"].includes(a)?a:"actual";
}
$("rendCancelar").onclick=sincronizarRendimiento030;
$("rendAplicar").onclick=async()=>{
  const fps=Number($("rendFps").value),calidad=$("rendCalidad").value;
  const cambios={fps};if(["alta","media","baja"].includes(calidad))Object.assign(cambios,{calidadCancha:calidad,calidadArena:calidad});
  await guardar(cambios);sincronizarRendimiento030();avisar("Configuración de rendimiento aplicada.");
};
pintarRendimiento030(null);
