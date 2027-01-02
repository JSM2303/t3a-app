const assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const {crearPrioridad,limpiarCaches}=require('../video'),perfil=require('../ajustes_perfil');
const llamados=[],prioridades=new Map([[42,0],[44,0],[45,5]]);
const mock={constants:{priority:{PRIORITY_HIGH:-14,PRIORITY_ABOVE_NORMAL:-7,PRIORITY_NORMAL:0}},getPriority:p=>prioridades.get(p),setPriority:(p,v)=>{llamados.push([p,v]);prioridades.set(p,v);}};
let hijos=[{pid:44,type:'Tab'},{pid:45,type:'GPU'},{pid:77,type:'Utility'}];
const pc=crearPrioridad(mock,()=>hijos,42);
assert.equal(pc.aplicar('superior'),3);assert.deepEqual(llamados,[[42,-7],[44,-7],[45,-7]]);
pc.aplicar('superior');assert.equal(llamados.length,3);
pc.aplicar('alta');assert.equal(prioridades.get(42),-14);assert.equal(prioridades.get(45),-14);pc.aplicar('superior');assert.equal(prioridades.get(42),-7);
assert.equal(pc.aplicar('normal'),0);assert.equal(prioridades.get(45),5);assert(!prioridades.has(77));
const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'t3a-video-test-'));
try{
 fs.mkdirSync(path.join(tmp,'GPUCache'));fs.writeFileSync(path.join(tmp,'GPUCache','temp'),'a');fs.writeFileSync(path.join(tmp,'ajustes.json'),'{}');fs.mkdirSync(path.join(tmp,'Local Storage'));
 assert.deepEqual(limpiarCaches(tmp).borrados,['GPUCache']);assert(fs.existsSync(path.join(tmp,'ajustes.json')));assert(fs.existsSync(path.join(tmp,'Local Storage')));
}finally{fs.rmSync(tmp,{recursive:true,force:true});}
const cfg={escala:.25,fps:144,prioridadVideo:'superior',calidadArena:'baja',calidadCancha:'media',pantallaActiva:true,menuLigero:true,cacheCompacta:true,medirDibujo:true,zoomRueda:true,pasoZoom:30};
assert.deepEqual(perfil.importar(perfil.exportar(cfg,{},'0.1.7')).app,cfg);
assert.equal(perfil.fabrica().video.app.fps,5000);assert.equal(perfil.fabrica().video.app.calidadArena,'alta');assert(!perfil.fabrica().rendimiento.app.fps);
assert.deepEqual(perfil.limpiarApp({fps:1234,calidadArena:'mal',pasoZoom:90}),{});
const html=fs.readFileSync(path.join(__dirname,'../interfaz.html'),'utf8');
const ids=[...html.matchAll(/\bid="([^"]+)"/g)].map(x=>x[1]).filter(x=>!x.includes('$'));
for(const id of ['fpsModo','escala','calidadCancha','calidadArena','optCacheCompacta','prioridadVideo','pasoZoom','optZoomRueda','limpiarCacheVideo'])assert.equal(ids.filter(x=>x===id).length,1);
assert(html.includes('data-cat="video"')&&html.includes('data-ir="video"'));
console.log('OK: prioridad limitada y reversible, limpieza acotada, guardado y restablecimiento de Video.');
const {prepararGpu,alArrancar,probar,anduvo,resumirGpu}=require('../video');
const conf={placaPotente:false,grafica:"auto"};assert(prepararGpu(conf));assert(conf.placaPotente);conf.placaPotente=false;assert(!prepararGpu(conf));assert(!conf.placaPotente);
const marca=path.join(os.tmpdir(),"t3a-gpu-"+process.pid);
try{
 conf.placaPotente=true;assert.deepEqual(alArrancar(conf,marca).interruptores,[["force-high-performance-gpu"]]);
 for(const backend of ["d3d11","d3d11on12","vulkan","gl"]){conf.grafica=backend;assert.deepEqual(alArrancar(conf,marca).interruptores,[["use-gl","angle"],["use-angle",backend],["force-high-performance-gpu"]]);assert.deepEqual(perfil.limpiarApp({grafica:backend,prioridadVideo:"alta"}),{grafica:backend==="vulkan"?"auto":backend,prioridadVideo:"alta"});}conf.grafica="auto";
 probar(marca);assert(alArrancar(conf,marca,()=>false).volvio);assert(!fs.existsSync(marca));anduvo(marca);
}finally{fs.rmSync(marca,{force:true});}
const info={gpuDevice:[{vendorId:32902,active:true},{vendorId:4318,active:false}],auxAttributes:{glRenderer:"ANGLE (Intel UHD)"}};
assert(!resumirGpu(info).nvidiaActiva);assert(resumirGpu(info).nvidia);
info.auxAttributes.glRenderer="ANGLE (NVIDIA GeForce RTX 3050 Direct3D11)";assert(resumirGpu(info).nvidiaActiva);
info.auxAttributes.softwareRendering=true;assert(!resumirGpu(info).nvidiaActiva);
assert.equal(perfil.fabrica().video.app.placaPotente,true);
console.log("OK: GPU dedicada por defecto, migración única, fallback seguro y diagnóstico sin confundir presencia y uso.");

for(const modo of ["d3d12","d3d12original","vulkan","desconocido",undefined])assert.equal(require("../video").graficaPublica(modo),"auto");
for(const modo of ["auto","d3d11","d3d11on12","gl"])assert.equal(require("../video").graficaPublica(modo),modo);
const {recomendarHardware,detectarHardware}=require("../video");
assert.equal(recomendarHardware({hilos:12,ramGB:16,gpu:{software:false,canvas:"enabled"}}).fps,5000);
assert.equal(recomendarHardware({hilos:4,ramGB:4,gpu:{canvas:"enabled"}}).fps,240);
assert.equal(recomendarHardware({hilos:12,ramGB:16,gpu:{software:true}}).fps,0);
assert.equal(recomendarHardware({hilos:12,ramGB:16,gpu:{canvas:"disabled_software"}}).fps,0);
assert.equal(recomendarHardware({hilos:12,ramGB:16,gpu:null}).fps,240);
const pcDetectado=detectarHardware({cpus:()=>Array(12).fill({model:"CPU de prueba"}),totalmem:()=>16*1073741824},{size:{width:1920,height:1080},displayFrequency:180},{canvas:"enabled"});
assert.deepEqual([pcDetectado.hilos,pcDetectado.ramGB,pcDetectado.hz,pcDetectado.recomendacion.fps],[12,16,180,5000]);
assert.equal(detectarHardware({cpus:()=>[],totalmem:()=>0},null,null).hz,null);
console.log("OK: recomendación de equipo local, GPU por software y datos faltantes.");
