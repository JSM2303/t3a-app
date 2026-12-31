"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm"),os=require("node:os"),path=require("node:path");
const video=require("../video"),perfil=require("../ajustes_perfil");
const marca=path.join(os.tmpdir(),"t3a-test-no-existe-"+process.pid);
assert.deepEqual(video.alArrancar({grafica:"d3d12",placaPotente:true},marca).interruptores,[
 ["enable-skia-graphite"],["skia-graphite-dawn-backend","d3d12"],["disable-direct-composition"],["force-high-performance-gpu"]]);
assert.deepEqual(perfil.limpiarApp({grafica:"d3d12"}),{grafica:"d3d12"});
const info={auxAttributes:{glRenderer:"ANGLE NVIDIA Direct3D11",skiaBackendType:"GraphiteDawnD3D12"}};
assert(video.resumirGpu(info,{"2d_canvas":"enabled",gpu_compositing:"enabled"}).d3d12Confirmado);
assert(!video.resumirGpu(info,{"2d_canvas":"unavailable_software"}).d3d12Confirmado);
assert(!video.resumirGpu({auxAttributes:{glRenderer:"ANGLE Direct3D12"}},{"2d_canvas":"enabled",gpu_compositing:"enabled"}).d3d12Confirmado);
// Ejecuta las funciones reales de enrutamiento del reloj en un entorno sin tiempo artificial.
const cap=fs.readFileSync("capa_sala.js","utf8");
let raf=0,extras=0,manual=0,can=0;
const c={aj:{fps:0},AB:{reloj:"anclado"},fallas:0,window:{requestAnimationFrame:()=>++raf},modoFluido:()=>true,
 fluido:{pedir:()=>{extras++;return -1000000001;},cancelar:()=>can++},manualRapido:()=>false,frena:()=>true,
 plan:{pedir:()=>{manual++;return -1;},cancelar:()=>can++}};
vm.createContext(c);
vm.runInContext(cap.slice(cap.indexOf("  function cuadro(fn)"),cap.indexOf("  function cambiarVista()")),c);
assert.equal(vm.runInContext("cuadro(()=>{})",c),1);assert.equal(extras,0);assert.equal(manual,0);
c.aj.fps=1100;assert.equal(vm.runInContext("cuadro(()=>{})",c),-1000000001);assert.equal(extras,1);
c.AB.reloj="original";assert.equal(vm.runInContext("cuadro(()=>{})",c),2);assert.equal(extras,1);
c.AB.reloj="anclado";c.fallas=3;assert.equal(vm.runInContext("cuadro(()=>{})",c),3);assert.equal(extras,1);
vm.runInContext("cancelar(-1000000001);cancelar(3)",c);assert.equal(can,2);
// El apagado de una decoración no detiene el hook de captura.
const f={fallas:0,fallasInicio:0,epocaFallas:0,console:{warn(){}},n:0};
vm.createContext(f);vm.runInContext(cap.slice(cap.indexOf("  function cuidado(fn"),cap.indexOf("  const pelotaDe"))+";const v=cuidado(()=>{throw Error('decor')});const grab=cuidado(()=>{n++},true);v();v();v();v();grab();",f);
assert.equal(f.fallas,3);assert.equal(f.fallasInicio,0);assert.equal(f.n,1);
vm.runInContext("epocaFallas++;v();grab()",f);assert.equal(f.fallas,4);assert.equal(f.n,2);
const par=fs.readFileSync("parches_juego.js","utf8");
assert(par.includes('if(ab.entradaOriginal)return js'));assert(par.includes('if(campos.size&&ab.reloj!=="original")'));
const pre=fs.readFileSync("preload-juego.js","utf8");
assert(pre.includes('fps:Number(ajustes.fps)||0'));assert(pre.includes('capaConsultada&&!capaRepite'));
console.log("OK: selección D3D12 y diagnóstico no ambiguo, FPS Monitor sin scheduler, fallback, fallos visuales aislados y A/B.");
