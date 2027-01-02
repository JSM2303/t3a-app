const assert=require('node:assert/strict');
const {crearPlanificadorFluido}=require('../capa_sala.js');
let clock=0,serial=0,tasks=new Map(),active=true,common=true,cost=.6,refresh=1000/144,delay=0,done=false,inputPending=false,rafSkip=0;
function put(fn,t){const id=++serial;tasks.set(id,{fn,t});return id;}
class MessageChannel{constructor(){this.port1={};this.port2={postMessage:data=>put(()=>this.port1.onmessage({data}),clock+.15)};}}
const env={MessageChannel,navigator:{scheduling:{isInputPending:()=>inputPending}},performance:{now:()=>clock},requestAnimationFrame:fn=>{const t=(Math.floor((clock+1e-7)/refresh)+1)*refresh;const salto=rafSkip;rafSkip=0;return put(()=>fn(t+salto),t+salto);},cancelAnimationFrame:id=>tasks.delete(id),setTimeout:(fn,ms)=>put(fn,clock+Math.max(4,ms)+delay),clearTimeout:id=>tasks.delete(id)};
function run(until){let steps=0;while(tasks.size){const x=[...tasks].sort((a,b)=>a[1].t-b[1].t||a[0]-b[0])[0];if(x[1].t>until)break;tasks.delete(x[0]);clock=Math.max(clock,x[1].t);x[1].fn();if(++steps>1e5)throw Error("loop");}}
env.scheduler={postTask(fn){put(fn,clock+.03);return{catch(){}};}};
function caso(objetivo=1100,adaptativo=true){
  clock=0;tasks.clear();done=false;active=true;common=true;inputPending=false;cost=.25;refresh=1000/144;
  let red=1;
  const p=crearPlanificadorFluido(env,()=>active,()=>common,()=>true,()=>objetivo,()=>red,true,()=>adaptativo);
  function dib(){clock+=cost;if(!done)p.pedir(dib);}
  p.pedir(dib);run(500);
  function at(t,d){put(()=>{const before=p.estado().extras;p.entrada(d,true,true);assert.equal(p.estado().extras,before,"Nunca dibujar inline");},t);}
  function fin(){done=true;run(1300);assert.equal(tasks.size,0);}
  return {p,at,fin,red(v){red=v;}};
}
{
  const {p,at,fin}=caso();
  at(510,7);at(525,8);run(526);
  assert(p.estadoEntrada().reducido);assert(!p.estadoEntrada().freno);
  const antes=p.estado();
  for(let n=76;n<=83;n++)at(n*refresh+.28,2);
  run(585);assert(p.estadoEntrada().reducido);
  assert(p.estado().priorizados>antes.priorizados,"Debe poder priorizar durante reducción");
  assert(p.estado().extras-antes.extras<=6*(p.estado().nativos-antes.nativos+1),"Mantener cuota reducida a la mitad");
  const base=p.estado();
  at(590,2);at(605,2);run(606);
  assert(p.estadoEntrada().reducido);
  at(620,2);run(621);
  assert(!p.estadoEntrada().reducido);assert.equal(p.estado().recuperadas,1);
  assert(p.estado().nativos>base.nativos);
  at(700,15);run(701);assert(p.estadoEntrada().freno);
  const e=p.estado().extras;
  for(const t of [765,780,795,835,850,865,880,895,910])at(t,2);
  run(819);assert.equal(p.estado().extras,e);
  assert(p.estadoEntrada().freno);
  run(918);assert(p.estadoEntrada().reducido);assert.equal(p.estado().recuperadas,1);
  run(930);assert(!p.estadoEntrada().reducido);fin();
}
{
  const {p,at,fin}=caso(240,false);
  at(510,7);at(525,8);at(590,2);at(605,2);at(620,2);run(650);
  assert(p.estadoEntrada().reducido);assert.equal(p.estado().recuperadas,0);fin();
}
{
  const {p,at,fin,red}=caso();
  at(510,7);at(525,8);at(590,2);at(605,2);
  put(()=>red(.5),610);at(620,2);put(()=>red(1),625);at(630,2);run(640);
  assert(p.estadoEntrada().reducido);assert.equal(p.estado().recuperadas,0);
  fin();
}
console.log("OK: prioridad durante reducción leve, recuperación con evidencia, freno grave intacto, cuota fija y red protegidas.");
