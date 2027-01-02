"use strict";
const assert=require("node:assert/strict");
const {crearPlanificadorFluido}=require("../capa_sala");
function prueba({modo=true,compatible=true,fallo=false,hz=144}={}){
 let t=0,id=0,fin=false,pending=false,normales=0,prioritarios=0,abortados=0;
 const h=1000/hz, cola=new Map();
 function poner(fn,cuando,p=2){const k=++id;cola.set(k,{fn,cuando,p});return k;}
 class MessageChannel{constructor(){this.port1={};this.port2={postMessage:data=>poner(()=>this.port1.onmessage({data}),t+.15)};}}
 class TaskController{
   constructor({priority}){this.signal={priority,aborted:false};}
   setPriority(priority){assert(!this.signal.aborted);this.signal.priority=priority;prioritarios++;}
   abort(){if(!this.signal.aborted){this.signal.aborted=true;abortados++;}}
 }
 const env={MessageChannel,performance:{now:()=>t},navigator:{scheduling:{isInputPending:()=>pending}},
 requestAnimationFrame:fn=>{const n=(Math.floor((t+1e-7)/h)+1)*h;return poner(()=>fn(n),n,0);},
 cancelAnimationFrame:k=>cola.delete(k),setTimeout:(fn,ms)=>poner(fn,t+Math.max(ms,4)),clearTimeout:k=>cola.delete(k)};
 if(compatible){env.TaskController=TaskController;env.scheduler={postTask(fn,opts){
   if(fallo&&opts.signal)throw Error("fallo simulado");
   if(opts.signal){normales++;poner(()=>{if(!opts.signal.aborted)fn();},t+.15,()=>opts.signal.priority==="user-blocking"?1:3);}
   else poner(fn,t+.03,1);
   return {catch(){}};
 }};}
 const p=crearPlanificadorFluido(env,()=>true,()=>true,()=>true,()=>1100,()=>1,true,()=>true,()=>false,modo);
 function dib(){t+=.25;if(!fin)p.pedir(dib);}
 function avanzar(hasta){let pasos=0;while(cola.size){const prioridad=x=>typeof x.p==="function"?x.p():x.p;
   const [k,v]=[...cola].sort((a,b)=>a[1].cuando-b[1].cuando||prioridad(a[1])-prioridad(b[1])||a[0]-b[0])[0];
   if(v.cuando>hasta)break;cola.delete(k);t=Math.max(t,v.cuando);v.fn();assert(++pasos<100000);
 }}
 p.pedir(dib);avanzar(1000);const base=p.estado();
 for(let n=Math.ceil(1010/h);n*h<1900;n+=4)poner(()=>{const antes=p.estado().extras;p.entrada(2,true,true);assert.equal(p.estado().extras,antes);},n*h+.26,0);
 avanzar(2000);const final=p.estado();
 pending=true;avanzar(2100);assert.equal(p.estado().extras,final.extras);assert(p.estado().nativos>final.nativos);
 pending=false;poner(()=>p.enfriar(10),Math.ceil(2102/h)*h+.26,0);avanzar(2150);fin=true;avanzar(2200);assert.equal(cola.size,0);
 return {dibujos:final.extras+final.nativos-base.extras-base.nativos,nativos:final.nativos-base.nativos,final,normales,prioritarios,abortados};
}
for(const hz of [60,144,180]){
 const a=prueba({modo:false,hz}),b=prueba({hz});
 assert.equal(a.nativos,b.nativos);
 assert(b.dibujos>=a.dibujos*.99,"cuota sin regresión en este simulador");
 assert(b.final.colaCompatible&&!b.final.colaFallida);
 assert(b.final.promociones>0&&b.final.priorizados>0&&b.prioritarios>0);
 assert(b.final.tareasCola>0&&b.final.ejecutadasCola>0);
 assert(b.abortados>0,"cancelar tareas antiguas");
 const c=prueba({hz,compatible:false});assert(!c.final.colaCompatible);assert.equal(c.nativos,a.nativos);assert(c.dibujos>=a.dibujos*.99);
 const d=prueba({hz,fallo:true});assert(d.final.colaFallida&&d.final.fallosCola===1);assert.equal(d.nativos,a.nativos);assert(d.dibujos>=a.dibujos*.99);
 console.log(hz+" Hz",a.dibujos,"→",b.dibujos,"dibujos simulados, promoción y fallback OK");
}
