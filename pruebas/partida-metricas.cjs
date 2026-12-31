const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const cap=fs.readFileSync(require.resolve('../capa_sala'),'utf8');
const fuente=cap.slice(cap.indexOf('  let fpsReal=0,fpsDesde=0,fpsCuadros=0,'),cap.indexOf('  const infoCanvas='));
let time=10,visible=true,estadoHz=144,peer={};
const ctx={N:{respuestaEnganchada:false},AB:{},aj:{fps:480},protectorRed:require("../capa_sala").crearProtectorRed({now:()=>time}),performance:{now:()=>time},document:{hasFocus:()=>true,documentElement:{dataset:{}},querySelector:()=>({textContent:'2 ms'})},window:{},vistaDisponible:()=>visible,
  peerUnico:()=>peer,estadoTeclado:()=>({n:0}),estadoPlan:()=>({hz:estadoHz}),plan:{reiniciarEntrada(){}},fluido:{actualizar(){},estado:()=>({hz:estadoHz}),estadoEntrada:()=>({n:0})},guardia:{estado:()=>({activo:true,demora:1})},red:async()=>null,dibujoP95:null,diagnosticoHasta:0,
  canvas:{canvas:{isConnected:true}}};
vm.createContext(ctx);vm.runInContext(fuente,ctx);
const draw=(enJuego=true)=>vm.runInContext('contarFPSReal(canvas,'+enJuego+')',ctx);
const reset=()=>vm.runInContext('resetIntervalo()',ctx);
const diag=()=>vm.runInContext('diagnostico()',ctx);
(async()=>{
  for(let i=0;i<=1000;i++){if(i===1000)vm.runInContext("anotarEntradaDibujo(performance.now()-2)",ctx);draw();time++;}
  const live=await diag();assert(live.muestraPartido.activa);assert.equal(live.fps.n,1);assert.equal(live.planificador.hz,144);assert(live.muestraRedValida);assert.equal(live.ping.p95,2);assert.equal(live.respuestaDibujo.p95,2);assert.equal(live.respuestaDibujo.n,1);
  visible=false;reset();estadoHz=60;
  for(let i=0;i<300;i++){draw();time+=16;}
  const panel=await diag();assert(!panel.muestraPartido.activa);assert.deepEqual(panel.fps,live.fps);assert.equal(panel.planificador.hz,144);
  visible=true;reset();estadoHz=144;
  for(let i=0;i<=500;i++){draw();time+=2;}
  const vuelta=await diag();assert.equal(vuelta.fps.n,2);assert(vuelta.fps.min>=500);assert(vuelta.fps.max>=1000);
  peer={};assert(!(await diag()).muestraRedValida);for(let i=0;i<=500;i++){draw();time+=2;}assert((await diag()).muestraRedValida);assert.equal((await diag()).ping.n,1);
  reset();for(let i=0;i<200;i++){draw(false);time+=16;}
  assert.equal((await diag()).fps.n,3);
  visible=true;vm.runInContext('pruebaRendimiento("iniciar")',ctx);
  for(let i=0;i<31000;i++){draw();time++;if(i%500===0&&i<15000)vm.runInContext('prueba.entradas.push(2);anotarEntradaDibujo(performance.now()-2)',ctx);}
  const bench=vm.runInContext('pruebaRendimiento("estado")',ctx);
  assert.equal(bench.estado,"lista");assert(bench.segundos>=30);assert.equal(bench.p95,2);assert.equal(bench.intervaloP95,1);assert.equal(bench.respuestaP95,2);
  console.log('OK: muestra congelada en menú, reentrada sin intervalo mixto, sin medir fuera de partido.');
})().catch(e=>{console.error(e);process.exitCode=1;});
