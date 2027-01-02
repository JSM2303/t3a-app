// Opciones de video que Chromium toma al arrancar (Ajustes → Rendimiento → Video), con red de seguridad: mientras se prueba una
// queda una marca; si la app se cerró sola antes de los 20 segundos, la próxima vez arranca en Automática.
"use strict";
const fs = require("fs");
const GRAFICAS_PUBLICAS = Object.freeze(["auto","d3d11","d3d11on12","gl"]);
const graficaPublica = modo => GRAFICAS_PUBLICAS.includes(modo)?modo:"auto";
const GRAFICAS = ["auto", "d3d11", "d3d12", "d3d12original", "d3d11on12", "vulkan", "gl"];
// Migración una sola vez: activa GPU dedicada también en instalaciones anteriores.
function prepararGpu(ajustes){
  if(ajustes.gpuPreferencia021===true)return false;
  ajustes.placaPotente=true;ajustes.gpuPreferencia021=true;return true;
}
const vive = (pid) => { try { process.kill(pid, 0); return true; } catch (e) { return e.code === "EPERM"; } };
const esD3D12 = (modo) => modo === "d3d12" || modo === "d3d12original";
// D3D12 sigue siendo Graphite/Dawn. Sólo cambia la ruta de presentación.
// No se desactiva GPU compositing, rasterización acelerada, seguridad ni VSync.
function switchesD3D12(modo) {
  const i = [["enable-skia-graphite"], ["skia-graphite-dawn-backend","d3d12"]];
  if (modo === "d3d12") i.push(["disable-direct-composition"]);
  return i;
}
const falloGpuD3D12 = (modo, detalle) => esD3D12(modo) && detalle?.type === "GPU" &&
  ["abnormal-exit","killed","crashed","oom","launch-failed","integrity-failure"].includes(detalle.reason);
// devuelve {interruptores, volvio}: qué pasarle a Chromium, y si hubo que volver a Automática
function alArrancar(ajustes, marca, sigueVivo = vive) {
  let fallo = false;
  try { const pid = Number(fs.readFileSync(marca, "utf8")); fallo = !(pid > 0 && pid !== process.pid && sigueVivo(pid)); } catch { /* terminó bien */ }
  if (fallo) { try { fs.unlinkSync(marca); } catch { /* ya */ } return { interruptores: [], volvio: ajustes.grafica !== "auto" || !!ajustes.placaPotente || ajustes.memoriaFluida===true }; }
  const i = [];
  if (esD3D12(ajustes.grafica)) i.push(...switchesD3D12(ajustes.grafica));
  else if (ajustes.grafica !== "auto" && GRAFICAS.includes(ajustes.grafica)) { i.push(["use-gl", "angle"], ["use-angle", ajustes.grafica]); }
  if (ajustes.placaPotente === true) i.push(["force-high-performance-gpu"]);
  if(ajustes.memoriaFluida===true && require("os").totalmem()>=8*1024**3)i.push(["js-flags","--max-semi-space-size=32"]);
  return { interruptores: i, volvio: false };
}
const probar = (marca) => { try { fs.writeFileSync(marca, String(process.pid)); } catch { /* sin marca */ } };
const anduvo = (marca) => { try { fs.unlinkSync(marca); } catch { /* no había */ } };
// dónde estaba la ventana la última vez, si todavía entra en alguna pantalla
function dondeEstaba(g, pantallas) {
  if (!g || ![g.x, g.y, g.width, g.height].every(Number.isFinite) || g.width < 1000 || g.height < 620) return null;
  const entra = pantallas.some((p) => { const a = p.workArea, w = Math.min(g.x + g.width, a.x + a.width) - Math.max(g.x, a.x), arriba = g.y >= a.y - 10 && g.y < a.y + a.height - 80; return w > 200 && arriba; });
  return entra ? { x: Math.round(g.x), y: Math.round(g.y), width: Math.round(g.width), height: Math.round(g.height) } : null;
}
// Limita prioridad a Browser/Renderer/GPU de esta instancia. Sólo cambia procesos nuevos o previamente cambiados.
function crearPrioridad(os,metricas,pid=process.pid){
  const previos=new Map();
  function aplicar(modo){
    const objetivo=modo==="alta"?os.constants.priority.PRIORITY_HIGH:modo==="superior"?os.constants.priority.PRIORITY_ABOVE_NORMAL:null;
    const vivos=new Set([pid]);
    try{for(const m of metricas()) if(["Browser","Tab","GPU","Renderer"].includes(m.type)&&Number.isInteger(m.pid)&&m.pid>0)vivos.add(m.pid);}catch{}
    for(const p of previos.keys())if(!vivos.has(p))previos.delete(p);
    for(const p of vivos){
      if(Number.isInteger(objetivo)){try{const anterior=previos.get(p);if(anterior?.aplicada===objetivo)continue;const original=anterior?anterior.original:os.getPriority(p);os.setPriority(p,objetivo);previos.set(p,{original,aplicada:objetivo});}catch{}}
      else if(previos.has(p)){try{os.setPriority(p,previos.get(p).original);previos.delete(p);}catch{}}
    }
    return previos.size;
  }
  return {aplicar};
}
// Sólo directorios de caché gráfica que pertenecen al perfil de T3A. Nunca borrar Local Storage, cookies ni archivos de usuario.
function limpiarCaches(dir){
  const path=require("path"), borrados=[], fallos=[];
  for(const nombre of ["GPUCache","DawnCache","DawnGraphiteCache","DawnWebGPUCache","ShaderCache","GrShaderCache"]){
    const p=path.join(dir,nombre);
    try{if(!fs.existsSync(p))continue;const st=fs.lstatSync(p);if(st.isSymbolicLink()||!st.isDirectory()){fallos.push(nombre);continue;}fs.rmSync(p,{recursive:true,force:true});borrados.push(nombre);}catch{fallos.push(nombre);}
  }
  return {borrados,fallos};
}
// Datos observados por Chromium, sin asumir que la GPU solicitada es la que Windows asignó.
function resumirGpu(info={},estado={}){
  const vendor=n=>({4318:"NVIDIA",32902:"Intel",4098:"AMD",5140:"Microsoft"})[Number(n)]||"Desconocida";
  const lista=Array.isArray(info.gpuDevice)?info.gpuDevice.map(d=>({fabricante:vendor(d.vendorId),activo:d.active===true,
    nombre:typeof d.deviceString==="string"?d.deviceString.slice(0,120):""})):[];
  const aux=info.auxAttributes||{},renderer=typeof aux.glRenderer==="string"?aux.glRenderer.slice(0,240):"";
  const activa=lista.filter(d=>d.activo),nvidia=lista.some(d=>d.fabricante==="NVIDIA")||/NVIDIA/i.test(renderer);
  const software=aux.softwareRendering===true||/SwiftShader|Microsoft Basic Render Driver|llvmpipe/i.test(renderer);
  const nvidiaActiva=!software&&(/NVIDIA/i.test(renderer)||(!renderer&&activa.some(d=>d.fabricante==="NVIDIA")));
  const skia=typeof aux.skiaBackendType==="string"?aux.skiaBackendType:"", canvas=typeof estado["2d_canvas"]==="string"?estado["2d_canvas"]:"";
  const d3d12Confirmado=!software&&skia==="GraphiteDawnD3D12"&&/^enabled/.test(canvas)&&/^enabled/.test(estado.gpu_compositing||"");
  return {lista,activa,renderer,nvidia,nvidiaActiva,software,canvas,skia,d3d12Confirmado,composicion:estado.gpu_compositing||""};
}
async function detectarGpu(app){
  try{
    let i;try{i=await app.getGPUInfo("complete");}catch{i=await app.getGPUInfo("basic");}
    return resumirGpu(i,app.getGPUFeatureStatus());
  }catch{return null;}
}
// Prueba local, sin assets ni hooks de T3A. Comprueba visualmente el Canvas común,
 // el desincronizado y la reutilización/decodificación de imágenes. No es un benchmark.
function escenaDiagnostico(){
  const txt=document.getElementById("estado"), origen=document.createElement("canvas");
  origen.width=origen.height=32;
  const g=origen.getContext("2d");
  if(!g){txt.textContent="No se pudo crear Canvas 2D.";return;}
  g.fillStyle="#ffcf48";g.fillRect(0,0,32,32);
  g.fillStyle="#36455b";g.fillRect(0,0,16,16);g.fillRect(16,16,16,16);
  const img=document.getElementById("imagen");
  let imagenLista=false;
  img.onload=()=>{imagenLista=true;txt.textContent="La imagen PNG se decodificó. Confirma visualmente que las dos tarjetas se dibujan y se mueven sin parpadeos.";};
  img.onerror=()=>{txt.textContent="No se pudo decodificar la imagen PNG de prueba.";};
  try{img.src=origen.toDataURL("image/png");}catch{txt.textContent="No se pudo exportar el Canvas de prueba.";}
  const celdas=[["normal",false],["directo",true]].map(([id,desynchronized])=>{
    const c=document.getElementById(id),ctx=c.getContext("2d",{desynchronized});
    document.getElementById(id+"estado").textContent=ctx?"Canvas creado · desynchronized efectivo: "+(ctx.getContextAttributes?.().desynchronized??"N/D"):"No se pudo crear Canvas";
    return ctx?{c,ctx,patron:ctx.createPattern(origen,"repeat")}:null;
  });
  function cuadro(t){
    for(const unidad of celdas){
      if(!unidad)continue;
      const {c,ctx,patron}=unidad;
      ctx.fillStyle="#16253b";ctx.fillRect(0,0,c.width,c.height);
      ctx.fillStyle="#20c997";ctx.fillRect(12,12,76,68);
      if(patron){ctx.fillStyle=patron;ctx.fillRect(12,90,180,68);}
      ctx.drawImage(origen,100,12,64,64);
      if(imagenLista)ctx.drawImage(img,178,12,64,64);
      ctx.fillStyle="#f5f5f5";ctx.font="18px sans-serif";ctx.fillText("Canvas visible",12,185);
      ctx.fillStyle="#e45756";ctx.fillRect(12+(t/5)%Math.max(1,c.width-64),199,42,20);
    }
    requestAnimationFrame(cuadro);
  }
  requestAnimationFrame(cuadro);
}
function htmlPruebaCanvas(){
  return '<!doctype html><html lang="es"><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="default-src \'none\'; style-src \'unsafe-inline\'; script-src \'unsafe-inline\'; img-src data:"><title>T3A · Diagnóstico Canvas</title><style>body{margin:28px;background:#101824;color:#eee;font:16px system-ui}main{display:flex;flex-wrap:wrap;gap:16px}section{background:#243247;padding:16px;border-radius:10px}canvas{display:block;width:320px;max-width:100%;height:auto;border:1px solid #777}small{display:block;margin-bottom:10px}img{width:48px;height:48px;vertical-align:middle;image-rendering:pixelated}p{line-height:1.5}</style><h1>Prueba gráfica de T3A</h1><p>Debes ver dos tarjetas oscuras, un cuadrado verde, mosaico amarillo, texto y una barra roja en movimiento. La imagen PNG debe ser amarilla y gris: <img id="imagen" alt="PNG"></p><main><section><h2>Canvas 2D normal</h2><small id="normalestado"></small><canvas id="normal" width="320" height="232"></canvas></section><section><h2>Canvas de baja latencia</h2><small id="directoestado"></small><canvas id="directo" width="320" height="232"></canvas></section></main><p id="estado">Preparando PNG…</p><p>Cierra esta ventana para detener la animación. No mide FPS de HaxBall.</p><script>('+escenaDiagnostico.toString()+')();</script></html>';
}
// Perfil reversible: se aplica sólo a la copia enviada al juego, nunca a los ajustes guardados.
const VISUAL_LIGERO=Object.freeze({
  arenaT3A:false,estadio:"no",redT3A:false,sombraFichas:false,relieveFichas:false,
  pastoRealista:false,pisoFutsal:"no",pisadas:false,sueloRasgado:false,genteT3A:false,
  estela:false,halo:false,mini:false,toque:"no",falseo:false,pelota:"no",pelFoto:"",
  movimientoTribuna:false,lucesTribuna:false,bengalasTribuna:false,humoTribuna:false,chispasTribuna:false,
  festejoVisual:false,golVisual:false,victoriaVisual:false,fuegosBienvenida:false,pirotecnia:false,hinchadaT3A:false
});
function aplicarModoLigero(a){
  if(a.modoEquipoLigero!==true)return a;
  const fps=Number(a.fps);
  return {...a,fps:fps===0?0:Number.isFinite(fps)&&fps>=60?Math.min(240,fps):240,
    protegerLatencia:true,priorizarRed:true,cacheCompacta:true,calidadCancha:"baja",calidadArena:"baja",
    pelFoto:"",clips:false,repeticionGol:false,festejoGol:false,festejoVictoria:false,
    fuegosBienvenida:false,pirotecnia:false,capa:{...a.capa,...VISUAL_LIGERO}};
}
// Recomendación local, orientativa: no mide la potencia real de la GPU.
function recomendarHardware({hilos=0,ramGB=0,gpu=null}={}){
  if(gpu?.software||/^(disabled|unavailable)/i.test(gpu?.canvas||""))
    return {fps:0,modoEquipoLigero:true,mensaje:"Monitor sincronizado: la aceleración de Canvas no está confirmada. Revisa el controlador o la GPU de Windows."};
  if((hilos>0&&hilos<=4)||(ramGB>0&&ramGB<6)||!gpu)
    return {fps:240,modoEquipoLigero:!!((hilos>0&&hilos<=4)||(ramGB>0&&ramGB<6)),mensaje:"240 FPS como punto de partida conservador. Si el equipo responde bien, prueba el modo adaptativo."};
  return {fps:5000,mensaje:"Sin límite adaptativo: aprovecha el margen real del equipo y reduce trabajo extra si la entrada se retrasa."};
}
function detectarHardware(os,pantalla,gpu){
  const cpus=os.cpus()||[],hilos=cpus.length;
  const ramGB=Math.round(os.totalmem()/1073741824*10)/10;
  const cpu=String(cpus[0]?.model||"").trim().slice(0,150);
  const hz=Number(pantalla?.displayFrequency)||null;
  const resolucion=pantalla?.size?{ancho:pantalla.size.width,alto:pantalla.size.height}:null;
  return {cpu,hilos,ramGB,hz,resolucion,recomendacion:recomendarHardware({hilos,ramGB,gpu})};
}
module.exports = { VISUAL_LIGERO, aplicarModoLigero, recomendarHardware, detectarHardware, GRAFICAS_PUBLICAS, graficaPublica, htmlPruebaCanvas, esD3D12, falloGpuD3D12, switchesD3D12, prepararGpu, resumirGpu, detectarGpu, limpiarCaches, crearPrioridad, GRAFICAS, alArrancar, probar, anduvo, dondeEstaba };
