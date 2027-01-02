"use strict";
const assert=require("node:assert/strict");
const {crearPlanificadorFluido}=require("../capa_sala");
function sim({hz=144,prioridad=true,conTeclas=true,fallo=false,fps=0,coste=.52,cola=.35}={}){
  let t=0,seq=0,fin=false,activo=true,entradaPendiente=false,post=0,prioridadValida=true;
  const periodo=1000/hz,tareas=new Map(),demoras=[],esperando=[];
  function poner(fn,momento){const id=++seq;tareas.set(id,{fn,momento});return id;}
  class MessageChannel{constructor(){this.port1={};this.port2={postMessage:d=>poner(()=>this.port1.onmessage({data:d}),t+cola)};}}
  const env={MessageChannel,performance:{now:()=>t},navigator:{scheduling:{isInputPending:()=>entradaPendiente}},
    requestAnimationFrame:fn=>{const momento=(Math.floor((t+1e-7)/periodo)+1)*periodo;return poner(()=>fn(momento),momento);},
    cancelAnimationFrame:id=>tareas.delete(id),setTimeout:(fn,ms)=>poner(fn,t+Math.max(4,ms)),clearTimeout:id=>tareas.delete(id)};
  if(prioridad)env.scheduler={postTask(fn,opts){post++;prioridadValida&&=opts.priority==="user-blocking";if(fallo)throw Error("no disponible");
    poner(fn,t+.03);return {catch(){}};}};
  const p=crearPlanificadorFluido(env,()=>activo,()=>true,()=>false,()=>fps,()=>1,true,()=>fps===0);
  function dibujar(){t+=coste;while(esperando.length)demoras.push(t-esperando.shift());if(!fin)p.pedir(dibujar);}
  p.pedir(dibujar);
  function avanzar(hasta){let i=0;while(tareas.size){const [id,task]=[...tareas].sort((a,b)=>a[1].momento-b[1].momento||a[0]-b[0])[0];
    if(task.momento>hasta)break;tareas.delete(id);t=Math.max(t,task.momento);task.fn();assert(++i<100000,"no debe haber bucle ocupado");}}
  avanzar(1000);const base=p.estado();
  if(conTeclas)for(let n=0;n<100;n++){
    const momento=1005+n*19.3;
    poner(()=>{esperando.push(t);p.entrada(1,true,true);},momento);
  }
  avanzar(3000);const estado=p.estado();
  fin=true;avanzar(3100);assert.equal(tareas.size,0);assert(prioridadValida);
  const p95=demoras.length?demoras.sort((a,b)=>a-b)[Math.ceil(demoras.length*.95)-1]:null;
  return {dibujos:estado.nativos+estado.extras-base.nativos-base.extras,nativos:estado.nativos-base.nativos,
    priorizados:estado.priorizados,post,p95,p50:demoras.length?demoras[Math.ceil(demoras.length*.5)-1]:null,saltos:estado.saltos};
}
for(const hz of [60,144,180]){
  const a=sim({hz,prioridad:false,conTeclas:false}),b=sim({hz,conTeclas:false});
  assert.deepEqual(a,b,"sin entradas el flujo de dibujo no cambia");
  const c=sim({hz,prioridad:false}),d=sim({hz});
  assert(d.post>0&&d.priorizados>0);
  assert.equal(d.nativos,c.nativos,"no perder cuadros nativos");
  assert(d.dibujos>=c.dibujos*.99,"no perder más del 1% en este escenario simulado");
  assert(d.p95<=c.p95+.1,"no empeorar la respuesta simulada");
  const e=sim({hz,fallo:true});
  assert(e.post>0&&e.priorizados===0);assert.deepEqual([e.dibujos,e.nativos,e.p95],[c.dibujos,c.nativos,c.p95],"fallback sin duplicar dibujos");
  console.log(hz+" Hz | dibujos en 2 s:",c.dibujos,"→",d.dibujos,"| P95 simulado:",c.p95.toFixed(2),"→",d.p95.toFixed(2),"ms");
}
// Las cuotas manuales siguen limitadas, incluso con solicitudes urgentes.
for(const fps of [120,240,480]){
  const e=sim({fps,hz:144});
  assert(e.dibujos<=Math.max(144,fps)*2+2);
}
console.log("OK: prioridad sólo con control confirmado, igualdad sin entrada, límites, fallback y cuadros nativos. Medición simulada, no Windows.");
// Cola de tareas normales más lenta: caso donde la prioridad debe ser útil.
const normal=sim({hz:144,prioridad:false,cola:1.1}), urgente=sim({hz:144,cola:1.1});
assert(urgente.p95<=normal.p95+.1);
assert(urgente.p50<normal.p50);
assert(urgente.dibujos>=normal.dibujos*.99);
assert.equal(urgente.nativos,normal.nativos);
console.log("144 Hz, cola simulada de 1.1 ms:",normal.p95.toFixed(2),"→",urgente.p95.toFixed(2),"ms; mediana:",normal.p50.toFixed(2),"→",urgente.p50.toFixed(2),"ms; dibujos",normal.dibujos,"→",urgente.dibujos);
