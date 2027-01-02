"use strict";
const assert=require("node:assert/strict");
const {crearPlanificadorFluido}=require("../capa_sala");
function sim({modo=true,compatible=true,entradaPendiente=false,fallo=false,hz=144,fijo=false}={}){
  let t=0,seq=0,fin=false,activo=true,pending=false,guardas=0,ultimoMicro=-1,espera=[],latencias=[];
  const cola=new Map(),micros=[],h=1000/hz;
  function poner(fn,cuando){const k=++seq;cola.set(k,{fn,cuando});return k;}
  class MessageChannel{constructor(){this.port1={};this.port2={postMessage:data=>poner(()=>this.port1.onmessage({data}),t+.75)};}}
  const env={MessageChannel,performance:{now:()=>t},navigator:{scheduling:{isInputPending:()=>{if(fallo)throw Error("API");return pending;}}},
    requestAnimationFrame:fn=>{const n=(Math.floor((t+1e-7)/h)+1)*h;return poner(()=>fn(n),n);},
    cancelAnimationFrame:k=>cola.delete(k),setTimeout:(fn,ms)=>poner(fn,t+Math.max(ms,4)),clearTimeout:k=>cola.delete(k)};
  if(compatible)env.queueMicrotask=fn=>{guardas++;micros.push(fn);};
  const p=crearPlanificadorFluido(env,()=>activo,()=>true,()=>true,()=>fijo?240:1100,()=>1,true,()=>!fijo,()=>false,false,modo);
  function dib(){t+=.25;while(espera.length)latencias.push(t-espera.shift());if(!fin)p.pedir(dib);}
  function avanzar(hasta){
    let pasos=0;while(cola.size){const [k,v]=[...cola].sort((a,b)=>a[1].cuando-b[1].cuando||a[0]-b[0])[0];
      if(v.cuando>hasta)break;cola.delete(k);t=Math.max(t,v.cuando);v.fn();
      while(micros.length){const antes=p.estado().microEjecutados;micros.shift()();
        if(p.estado().microEjecutados>antes){const ciclo=Math.floor(t/h);assert.notEqual(ciclo,ultimoMicro,"Sólo una ejecución por refresco");ultimoMicro=ciclo;}}
      assert(++pasos<100000);
    }
  }
  p.pedir(dib);avanzar(1000);const base=p.estado();
  for(let n=Math.ceil(1010/h);n*h<2900;n+=3)poner(()=>{
    pending=entradaPendiente;const antes=p.estado().extras;espera.push(t);p.entrada(2,true,true);p.entrada(2,true,true);
    assert.equal(p.estado().extras,antes,"Nada inline en el manejador");
    if(entradaPendiente)poner(()=>pending=false,t+.8);
  },n*h+.28);
  avanzar(3000);const final=p.estado();
  p.entrada(15,true,true);const frenado=p.estado();avanzar(3110);assert.equal(p.estado().extras,frenado.extras);
  fin=true;avanzar(3300);assert.equal(cola.size,0);assert.equal(micros.length,0);
  latencias.sort((a,b)=>a-b);
  return {final,nativos:final.nativos-base.nativos,dibujos:final.nativos+final.extras-base.nativos-base.extras,p95:latencias[Math.ceil(latencias.length*.95)-1],guardas};
}
for(const hz of [60,144,180]){
  const a=sim({modo:false,hz}),b=sim({hz});
  assert.equal(b.nativos,a.nativos);
  assert(b.dibujos>=a.dibujos*.99,"no perder cuota en simulador");
  assert(b.final.microEjecutados>0&&b.final.microSolicitudes>0);
  assert(b.p95<a.p95,"latencia interna simulada menor");
  const c=sim({hz,entradaPendiente:true});assert(c.final.microCedidos>0&&c.final.microEjecutados===0);
  const d=sim({hz,compatible:false});assert(d.final.microEjecutados===0&&!d.final.microCompatible);assert.equal(d.dibujos,a.dibujos);
  const e=sim({hz,fallo:true});assert.equal(e.final.microEjecutados,0);assert(e.final.microCedidos>0);
  const f=sim({hz,fijo:true});assert.equal(f.guardas,0);assert(f.dibujos<=Math.max(240,hz)*2+2);
  console.log(hz+" Hz: P95 simulado",a.p95.toFixed(2),"→",b.p95.toFixed(2),"ms, dibujos",a.dibujos,"→",b.dibujos);
}
