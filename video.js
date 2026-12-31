// Opciones de video que Chromium toma al arrancar (Ajustes → Rendimiento → Video), con red de seguridad: mientras se prueba una
// queda una marca; si la app se cerró sola antes de los 20 segundos, la próxima vez arranca en Automática.
"use strict";
const fs = require("fs");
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
  if (fallo) { try { fs.unlinkSync(marca); } catch { /* ya */ } return { interruptores: [], volvio: ajustes.grafica !== "auto" || !!ajustes.placaPotente }; }
  const i = [];
  if (esD3D12(ajustes.grafica)) i.push(...switchesD3D12(ajustes.grafica));
  else if (ajustes.grafica !== "auto" && GRAFICAS.includes(ajustes.grafica)) { i.push(["use-gl", "angle"], ["use-angle", ajustes.grafica]); }
  if (ajustes.placaPotente === true) i.push(["force-high-performance-gpu"]);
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
  const skia=typeof aux.skiaBackendType==="string"?aux.skiaBackendType:"", canvas=estado.canvas_2d||"";
  const d3d12Confirmado=!software&&skia==="GraphiteDawnD3D12"&&/^enabled/.test(canvas)&&/^enabled/.test(estado.gpu_compositing||"");
  return {lista,activa,renderer,nvidia,nvidiaActiva,software,canvas,skia,d3d12Confirmado,composicion:estado.gpu_compositing||""};
}
async function detectarGpu(app){
  try{
    let i;try{i=await app.getGPUInfo("complete");}catch{i=await app.getGPUInfo("basic");}
    return resumirGpu(i,app.getGPUFeatureStatus());
  }catch{return null;}
}
module.exports = { esD3D12, falloGpuD3D12, switchesD3D12, prepararGpu, resumirGpu, detectarGpu, limpiarCaches, crearPrioridad, GRAFICAS, alArrancar, probar, anduvo, dondeEstaba };
