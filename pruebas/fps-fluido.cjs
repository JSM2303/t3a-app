const assert=require('node:assert/strict');
const {crearPlanificadorFluido}=require('../capa_sala.js');
let clock=0,serial=0,tasks=new Map(),active=true,common=true,cost=.6,refresh=1000/144,delay=0,done=false,inputPending=false,rafSkip=0;
function put(fn,t){const id=++serial;tasks.set(id,{fn,t});return id;}
class MessageChannel{constructor(){this.port1={};this.port2={postMessage:data=>put(()=>this.port1.onmessage({data}),clock+.15)};}}
const env={MessageChannel,navigator:{scheduling:{isInputPending:()=>inputPending}},performance:{now:()=>clock},requestAnimationFrame:fn=>{const t=(Math.floor((clock+1e-7)/refresh)+1)*refresh;const salto=rafSkip;rafSkip=0;return put(()=>fn(t+salto),t+salto);},cancelAnimationFrame:id=>tasks.delete(id),setTimeout:(fn,ms)=>put(fn,clock+Math.max(4,ms)+delay),clearTimeout:id=>tasks.delete(id)};
const p=crearPlanificadorFluido(env,()=>active,()=>common);
let last=-1;function draw(t){assert(t>=last-1e-6);last=t;clock+=cost;if(!done)p.pedir(draw);}
function run(until){let steps=0;while(tasks.size){const x=[...tasks].sort((a,b)=>a[1].t-b[1].t||a[0]-b[0])[0];if(x[1].t>until)break;tasks.delete(x[0]);clock=Math.max(clock,x[1].t);x[1].fn();if(++steps>1e5)throw Error("loop");}}
p.pedir(draw);run(1000);const a=p.estado();assert.equal(a.hz,144);assert(a.nativos>=140&&a.nativos<=145);assert(a.extras>120&&a.extras<=2*a.nativos);
cost=2.4;run(2000);const b=p.estado();assert(b.extras-a.extras>90);assert(b.nativos-a.nativos>=140);
cost=5.5;run(3000);const c=p.estado();assert(c.extras-b.extras<5);
cost=.6;run(4000);assert(p.estado().extras-c.extras>90);
p.enfriar(600);const x=p.estado().extras;run(4500);assert.equal(p.estado().extras,x);
run(5500);assert(p.estado().extras>x);
common=false;const y=p.estado().extras;run(5800);assert.equal(p.estado().extras,y);
common=true;refresh=1000/60;run(7500);assert.equal(p.estado().hz,60);
const z=p.estado().extras;run(8500);assert(p.estado().extras>z);
// A queued input takes precedence over an extra frame, while monitor frames continue.
inputPending=true;const ip=p.estado();run(8750);assert.equal(p.estado().extras,ip.extras);assert(p.estado().nativos>ip.nativos);assert(p.estado().cedidos>ip.cedidos);
inputPending=false;const previo=p.estado().extras;p.entrada();p.entrada();assert.equal(p.estado().extras,previo);run(8950);assert(p.estado().extras>previo);
active=false;p.actualizar();const w=p.estado().extras;run(9000);assert.equal(p.estado().extras,w);
done=true;run(9100);assert.equal(p.estado().pendientes,0);assert.equal(tasks.size,0);
console.log("144 Hz, coste 0.6 ms",a,"\nCoste 2.4 ms: extras/seg",b.extras-a.extras,"\nSobrecarga, recuperación, teclado, canvas, cambio a 60 Hz, cancelación: OK");

// Modo competitivo: más cuadros con margen y prioridad permanente a las entradas.
clock=0;tasks.clear();active=true;done=false;common=true;cost=.32;refresh=1000/144;last=-1;
const turbo=crearPlanificadorFluido(env,()=>true,()=>true,()=>true);
function d(t){clock+=cost;if(!done)turbo.pedir(d);}
turbo.pedir(d);run(1000);const q=turbo.estado();assert(q.extras>q.nativos*2);assert(q.extras<=q.nativos*6);
inputPending=true;run(1200);assert.equal(turbo.estado().extras,q.extras);
inputPending=false;done=true;run(1250);assert.equal(tasks.size,0);
console.log("OK: modo competitivo, tareas cooperativas adicionales y prioridad de entrada.");

// Objetivo 1100: nunca confundir el número elegido con cuadros reales; mantiene
// límites de presupuesto, prioridad de entrada, y descenso bajo carga.
clock=0;tasks.clear();active=true;done=false;common=true;cost=.25;refresh=1000/144;last=-1;
const extremo=crearPlanificadorFluido(env,()=>active,()=>true,()=>true,()=>1100);
function dx(t){clock+=cost;if(!done)extremo.pedir(dx);}
extremo.pedir(dx);run(1000);
const fast=extremo.estado();assert(fast.extras>fast.nativos*6);assert(fast.extras<=fast.nativos*7);
inputPending=true;run(1200);const cede=extremo.estado();assert.equal(cede.extras,fast.extras);assert(cede.nativos>fast.nativos);
inputPending=false;cost=6;run(1800);const lento=extremo.estado();assert(lento.extras-cede.extras<10);
done=true;run(1900);assert.equal(tasks.size,0);
console.log("Objetivo 1100 simulado a 144 Hz:",fast.nativos+fast.extras,"dibujos, no FPS medidos en Windows; prioridad y sobrecarga OK.");

// Espera DOM real (simulada aquí) y pausas protectoras sin generar teclas.
clock=0;tasks.clear();done=false;active=true;cost=.25;
const teclado=crearPlanificadorFluido(env,()=>true,()=>true,()=>true,()=>1100);
function dk(){clock+=cost;if(!done)teclado.pedir(dk);}
teclado.pedir(dk);run(500);
teclado.entrada(2);teclado.entrada(7);run(520);teclado.entrada(8);
assert(teclado.estadoEntrada().reducido);assert(!teclado.estadoEntrada().freno);assert.equal(teclado.estadoEntrada().protecciones,1);
assert.equal(teclado.estadoEntrada().p95,8);
const antesPausa=teclado.estado();run(630);
assert(teclado.estado().extras>antesPausa.extras);assert(teclado.estado().extras-antesPausa.extras<=4*(teclado.estado().nativos-antesPausa.nativos+1));assert(teclado.estado().nativos>antesPausa.nativos);
run(1000);assert(teclado.estado().extras>antesPausa.extras);
teclado.entrada(13,false);assert(!teclado.estado().frio);
teclado.entrada(14,true);assert(teclado.estadoEntrada().freno);
const grave=teclado.estado().extras;run(1100);assert.equal(teclado.estado().extras,grave);run(1300);assert(teclado.estado().extras>grave);
assert.equal(teclado.estadoEntrada().protecciones,2);
for(let i=0;i<100;i++)teclado.entrada(0,false);
assert.equal(teclado.estadoEntrada().n,64);assert.equal(teclado.estadoEntrada().max,0);
done=true;run(11000);clock+=10001;assert.equal(teclado.estadoEntrada().n,0);
teclado.actualizar();assert.equal(teclado.estadoEntrada().protecciones,0);
console.log('OK: espera de teclado, pausa anticipada, recuperación, opción de protección y ventana de muestras.');

// An isolated missed refresh reduces extra frames, rather than stopping all.
clock=0;tasks.clear();done=false;active=true;cost=.25;refresh=1000/144;
const adapt=crearPlanificadorFluido(env,()=>true,()=>true,()=>true,()=>1100);
function da(){clock+=cost;if(!done)adapt.pedir(da);}
adapt.pedir(da);run(300);const base=adapt.estado();rafSkip=refresh;
run(330);const caida=adapt.estado();assert(caida.saltos>base.saltos);assert(caida.factor<1);assert(!caida.frio);
run(650);assert.equal(adapt.estado().factor,1);
adapt.congestión(800,10);assert(adapt.estado().factor<1);assert(!adapt.estado().frio);
run(850);assert.equal(adapt.estado().factor,1);
adapt.congestión(1500,50);assert(adapt.estado().frio);run(1600);assert(!adapt.estado().frio);
done=true;run(1700);assert.equal(tasks.size,0);
console.log('OK: salto aislado, reducción gradual, recuperación, congestión grave.');
// Anonymous raw signal affects scheduling only; DOM release cancels reservation.
clock=0;tasks.clear();done=false;cost=.25;
const pulso=crearPlanificadorFluido(env,()=>true,()=>true,()=>true,()=>1100);
function dp(){clock+=cost;if(!done)pulso.pedir(dp);}
pulso.pedir(dp);run(300);
let start=(Math.floor(clock/refresh)+1)*refresh;
put(()=>pulso.pulsoNativo(),start+.5);
put(()=>pulso.entrada(1),start+1);
run(start+2);
assert.equal(pulso.estado().pulsos,1);assert.equal(pulso.estado().reservas,1);
pulso.pulsoNativo();assert.equal(pulso.estado().reservas,1);
done=true;run(start+50);assert.equal(tasks.size,0);
console.log('OK: señal anónima cede presupuesto, DOM reciente no duplica la reserva.');
// El panel no contamina los intervalos de partida, ni permite dibujos extra.
clock=0;tasks.clear();done=false;active=true;cost=.25;refresh=1000/144;
const vistas=crearPlanificadorFluido(env,()=>active,()=>true,()=>true,()=>1100);
function dv(){clock+=cost;if(!done)vistas.pedir(dv);}
vistas.pedir(dv);run(500);assert.equal(vistas.estado().hz,144);
active=false;vistas.recalibrar();refresh=1000/60;const prev=vistas.estado();run(1500);
assert.equal(vistas.estado().hz,null);assert.equal(vistas.estado().extras,prev.extras);assert.equal(vistas.estado().saltos,prev.saltos);
active=true;vistas.recalibrar();refresh=1000/144;run(2000);assert.equal(vistas.estado().hz,144);assert(vistas.estado().extras>prev.extras);
done=true;run(2100);assert.equal(tasks.size,0);
console.log("OK: menú a 60 Hz excluido, nueva calibración de partida a 144 Hz.");

// 0.2.9: no arrastrar bloqueos del menú; una entrada nueva vuelve a proteger.
clock=0;tasks.clear();done=false;active=true;cost=.25;
const regreso=crearPlanificadorFluido(env,()=>active,()=>true,()=>true,()=>1100);
function dr(){clock+=cost;if(!done)regreso.pedir(dr);}
regreso.pedir(dr);run(300);regreso.entrada(14,true);regreso.congestión(1500,50);
assert(regreso.estado().frio);assert(regreso.estadoEntrada().freno);
active=false;regreso.recalibrar();assert(!regreso.estado().frio);assert(!regreso.estadoEntrada().freno);
const e0=regreso.estado().extras;run(340);assert.equal(regreso.estado().extras,e0);
active=true;regreso.recalibrar();run(480);assert(regreso.estado().extras>e0);assert.equal(regreso.estadoEntrada().protecciones,1);
regreso.entrada(14,true);const e1=regreso.estado().extras;run(540);assert.equal(regreso.estado().extras,e1);
done=true;run(600);assert.equal(tasks.size,0);
console.log("OK: retorno limpio de vista y protección de una entrada nueva.");

// La prueba de conexión reduce extras, no interrumpe los rAF de monitor.
clock=0;tasks.clear();done=false;active=true;common=true;cost=.25;refresh=1000/144;
let factorRed=1;
const conRed=crearPlanificadorFluido(env,()=>true,()=>true,()=>true,()=>1100,()=>factorRed);
function dibujoConRed(){clock+=cost;if(!done)conRed.pedir(dibujoConRed);}
conRed.pedir(dibujoConRed);run(1000);const ra=conRed.estado();
factorRed=.5;run(2000);const rb=conRed.estado();
assert(rb.nativos-ra.nativos>=140);assert(rb.extras-ra.extras<ra.extras*.75);
factorRed=1;run(3000);const rc=conRed.estado();assert(rc.extras-rb.extras>rb.extras-ra.extras);
done=true;run(3100);assert.equal(tasks.size,0);
console.log("OK: protección de red reduce sólo extras y recupera objetivo.");

// A/B: native batches retain cancellation and newly registered callbacks
// are never executed inline, including the single-callback optimization.
for(const optimizado of [false,true]){
  clock=0;tasks.clear();let orden=[],tercero;
  const a=crearPlanificadorFluido(env,()=>false,()=>true,()=>false,()=>0,()=>1,optimizado);
  a.pedir(()=>{orden.push("uno");a.cancelar(tercero);a.pedir(()=>orden.push("nuevo"));});
  tercero=a.pedir(()=>orden.push("cancelado"));
  run(refresh+.01);assert.deepEqual(orden,["uno"]);
  run(2*refresh+.01);assert.deepEqual(orden,["uno","nuevo"]);
  assert.equal(a.estado().pendientes,0);
}
console.log("OK: A/B del camino de callback único, cancelación y snapshot nativo.");

// 0.3.7: presupuesto medido, sin espera fija, en equipos y refrescos distintos.
for(const hz of [60,144,180]){
  clock=0;tasks.clear();active=true;done=false;common=true;inputPending=false;cost=.4;refresh=1000/hz;
  const auto=crearPlanificadorFluido(env,()=>active,()=>common,()=>false,()=>0,()=>1,true,()=>true);
  function dAuto(){clock+=cost;if(!done)auto.pedir(dAuto);}
  auto.pedir(dAuto);run(1000);const rapido=auto.estado();
  assert(rapido.extras>rapido.nativos*2,"El adaptativo no debe quedar limitado a dos extras");
  assert(rapido.nativos>=hz-2&&rapido.nativos<=hz+1);
  inputPending=true;run(1250);const cede=auto.estado();assert.equal(cede.extras,rapido.extras);assert(cede.nativos>rapido.nativos);
  inputPending=false;cost=refresh*.42;run(2250);const medio=auto.estado();
  assert(medio.extras-cede.extras<rapido.extras*.55);
  cost=refresh*.8;run(3250);const lento=auto.estado();assert(lento.extras-medio.extras<10);
  cost=.4;run(4250);assert(auto.estado().extras-lento.extras>rapido.nativos*2);
  auto.entrada(15,true);const pausa=auto.estado().extras;run(4350);assert.equal(auto.estado().extras,pausa);
  run(4600);assert(auto.estado().extras>pausa);
  done=true;run(4700);assert.equal(tasks.size,0);
  console.log("Adaptativo simulado",hz,"Hz:",rapido.nativos+rapido.extras,"dibujos en 1 s; protección y recuperación OK.");
}

// Equipo modesto: cuota fraccionaria, carga medida, entrada antes de cuadros adicionales.
for(const hz of [60,144,180]){
  clock=0;tasks.clear();active=true;done=false;common=true;inputPending=false;cost=.4;refresh=1000/hz;
  const ligero=crearPlanificadorFluido(env,()=>active,()=>common,()=>false,()=>240,()=>1,true,()=>false,()=>true);
  function dib(){clock+=cost;if(!done)ligero.pedir(dib);}
  ligero.pedir(dib);run(1500);const a=ligero.estado();run(2500);const b=ligero.estado();
  assert(b.nativos+b.extras-a.nativos-a.extras>=235);
  assert(b.nativos+b.extras-a.nativos-a.extras<=242);
  inputPending=true;run(2750);const c=ligero.estado();assert.equal(c.extras,b.extras);assert(c.nativos>b.nativos);
  inputPending=false;cost=refresh*.8;run(3750);const d=ligero.estado();assert(d.extras-c.extras<10);
  cost=.4;run(4750);assert(ligero.estado().extras>d.extras);
  done=true;run(4850);assert.equal(tasks.size,0);
  console.log("OK: ligero",hz,"Hz: cuota de 240, prioridad de entrada, carga y recuperación.");
}

// Cuotas manuales: no redondear cada refresco hacia arriba (240 a 144 Hz no son 288).
for(const hz of [60,144,180])for(const objetivo of [120,240,360,480]){
  clock=0;tasks.clear();active=true;done=false;common=true;inputPending=false;cost=.15;refresh=1000/hz;
  const fija=crearPlanificadorFluido(env,()=>active,()=>common,()=>false,()=>objetivo);
  function df(){clock+=cost;if(!done)fija.pedir(df);}
  fija.pedir(df);run(1500);const a=fija.estado();run(3500);const b=fija.estado();
  const dibujos=(b.nativos+b.extras-a.nativos-a.extras)/2,esperado=Math.max(hz,objetivo);
  assert(Math.abs(dibujos-esperado)<=2, hz+" Hz / "+objetivo+": "+dibujos);
  inputPending=true;run(3750);const c=fija.estado();assert.equal(c.extras,b.extras);
  inputPending=false;cost=refresh*.8;run(4750);const d=fija.estado();assert(d.extras-c.extras<10);
  cost=.15;run(5750);const e=fija.estado();assert((e.extras-d.extras)+(e.nativos-d.nativos)<=esperado+2);
  done=true;run(5850);assert.equal(tasks.size,0);
}
console.log("OK: cuotas manuales 120/240/360/480 a 60/144/180 Hz, sin exceso ni deuda.");
