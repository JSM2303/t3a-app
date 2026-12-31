"use strict";
const assert=require("node:assert/strict"),vm=require("node:vm"),fs=require("node:fs");
const {engancharRespuesta}=require("../parches_juego");
const metodo='cambiar(){let a=0;this.keys.has("Up")&&(a|=1);this.keys.has("Down")&&(a|=2);if(a!=this.anterior){this.anterior=a;let b=new Mensaje;b.input=a;this.entregar(b)}}';
for(const espejo of [false,true]){
  const original=espejo?metodo.replace("b.input=a;","b.input=window.__RC?window.__RC.entrada(a,this):a;"):metodo;
  const N={},nuevo=engancharRespuesta(original,N);assert(N.respuestaEnganchada);
  const secuencia=[];
  const C=vm.runInNewContext('(class {constructor(){this.keys=new Set();this.anterior=0;} entregar(b){orden.push(b.input);} '+nuevo+'})',
    {Mensaje:class{},orden:secuencia,window:{__RC:{entrada:a=>a,entradaEntregada:()=>secuencia.push("después")}}});
  const c=new C();c.keys.add("Up");c.cambiar();c.cambiar();c.keys.clear();c.cambiar();
  assert.deepEqual(secuencia,[1,"después",0,"después"]);
  assert.equal(engancharRespuesta(original,{}, {respuestaOriginal:true}),nuevo);
  const ambig={};assert.equal(engancharRespuesta(original+original,ambig),original+original);assert(!ambig.respuestaEnganchada);
}
const cap=fs.readFileSync("capa_sala.js","utf8");
let t=100;const llamadas=[],ctx={N:{respuestaEnganchada:true},AB:{},sala:{},vistaDisponible:()=>true,
  document:{hasFocus:()=>true,activeElement:null},performance:{now:()=>t},fallas:0,aj:{fps:1100},prueba:null,modoFluido:()=>true,
  window:{__TP:{priorizarEntrada:()=>llamadas.push("visual")}},
  plan:{entrada:(...args)=>llamadas.push(["plan",...args])},fluido:{entrada:(...args)=>llamadas.push(["fluido",...args])}};
vm.createContext(ctx);
vm.runInContext(cap.slice(cap.indexOf("  const pendientesEntradaDibujo=[]"),cap.indexOf("  let prueba=null;")).replace("if(prueba&&!prueba.fin&&prueba.respuesta.length<4096)prueba.respuesta.push(demora);","")+
  cap.slice(cap.indexOf("  function entradaValida(e)"),cap.indexOf('  document.addEventListener("t3a-prioridad-raw"')),ctx);
ctx.e={isTrusted:true,target:null,timeStamp:99,eventPhase:1};
vm.runInContext("observarEntrada(e)",ctx);assert.equal(llamadas.length,0);
t=101;vm.runInContext("entradaEntregada()",ctx);
assert.deepEqual(llamadas,["visual",["fluido",1,true,true]]);
assert.equal(vm.runInContext("estadoEnvio().envio.p95",ctx),2);
t=103;vm.runInContext("confirmarDibujoEntrada(103)",ctx);
assert.equal(vm.runInContext("estadoEnvio().dibujo.p95",ctx),2);
assert.equal(vm.runInContext("estadoEnvio().total.p95",ctx),4);
assert.equal(vm.runInContext("estadoEntradaDibujo().p95",ctx),4);
// No se atribuyen envíos asíncronos a una tecla que ya terminó.
ctx.e.eventPhase=0;ctx.e.timeStamp=103;t=104;vm.runInContext("observarEntrada(e);entradaEntregada()",ctx);
assert.equal(vm.runInContext("estadoEnvio().envio.n",ctx),1);
assert(Number.isNaN(llamadas.at(-1)[1]));
// Monitor: sólo registra, no pide cuadros extra.
ctx.aj.fps=0;ctx.e.eventPhase=1;ctx.e.timeStamp=104;t=105;
vm.runInContext("observarEntrada(e);entradaEntregada()",ctx);assert.deepEqual(llamadas.at(-1),["plan",1,false]);
// Si no se detecta la rutina, conservar la captura anterior.
ctx.N.respuestaEnganchada=false;ctx.aj.fps=1100;ctx.e.timeStamp=105;t=106;vm.runInContext("observarEntrada(e)",ctx);
assert.deepEqual(llamadas.at(-1),["fluido",1,true,false]);
// A/B original procesa una sola vez antes de la entrega; hook posterior sólo mide.
ctx.N.respuestaEnganchada=true;ctx.AB.respuestaOriginal=true;ctx.e.timeStamp=106;t=107;
const prev=llamadas.length;vm.runInContext("observarEntrada(e)",ctx);
assert.equal(llamadas.length,prev+2);t=108;vm.runInContext("entradaEntregada()",ctx);
assert.equal(llamadas.length,prev+2);assert.equal(vm.runInContext("estadoEnvio().envio.n",ctx),3);
console.log("OK: nunca se duplica el envío de pulsación/liberación, hook exacto y fallback, medición posterior, Monitor, eventos asíncronos sin falsa atribución.");
