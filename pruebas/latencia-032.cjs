"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),{crearPlanificador,resumirRuta}=require("../capa_sala"),{presentarPublico}=require("../monitor");
let t=0,id=0,tasks=new Map(),rapido=true,meta=480,pendiente=false,terminado=false,dibujos=0,nativos=0;
const poner=(f,ms)=>{tasks.set(++id,{f,t:t+ms});return id;};
class MessageChannel{constructor(){this.port1={};this.port2={postMessage:d=>poner(()=>this.port1.onmessage({data:d}),.1)};}}
const env={MessageChannel,performance:{now:()=>t},navigator:{scheduling:{isInputPending:()=>pendiente}},setTimeout:(f,ms)=>poner(f,Math.max(1,ms)),clearTimeout:i=>tasks.delete(i),
requestAnimationFrame:f=>poner(()=>{nativos++;f(t);},7),cancelAnimationFrame:i=>tasks.delete(i)};
const p=crearPlanificador(env,()=>rapido,()=>meta,()=>{});
function dibujar(){dibujos++;t+=.25;if(!terminado)p.pedir(dibujar);}
function run(hasta){let n=0;for(;;){const a=[...tasks].sort((a,b)=>a[1].t-b[1].t)[0];if(!a||a[1].t>hasta)break;tasks.delete(a[0]);t=Math.max(t,a[1].t);a[1].f();assert(++n<100000);}t=Math.max(t,hasta);}
p.pedir(dibujar);run(1000);console.log("base",dibujos);assert(dibujos>=390&&dibujos<=650);
p.pulsoNativo();assert.equal(p.estado().reservas,1);p.entrada(1);p.pulsoNativo();assert.equal(p.estado().reservas,1);
p.entrada(7);run(1010);p.entrada(8);assert(p.estadoEntrada().reducido);assert.equal(p.estadoEntrada().protecciones,1);
let antes=dibujos;run(1130);assert(dibujos-antes<42);assert(dibujos>antes);
p.entrada(15);assert(p.estadoEntrada().freno);antes=dibujos;const previo=nativos;run(1230);assert(nativos>previo);assert(dibujos-antes<25);
run(1500);assert(!p.estadoEntrada().freno);assert(!p.estadoEntrada().reducido);antes=dibujos;run(1600);assert(dibujos-antes>35);
pendiente=true;antes=nativos;run(1650);assert(nativos>antes);pendiente=false;
p.entrada(13,false);assert(!p.estadoEntrada().freno);assert(p.estadoEntrada().max>=13);
p.reiniciarEntrada();assert.equal(p.estadoEntrada().n,0);assert.equal(p.estadoEntrada().protecciones,0);
meta=0;rapido=false;p.actualizar();p.entrada(30,true);assert(!p.estadoEntrada().freno);assert.equal(p.estadoEntrada().max,30);
terminado=true;run(1800);assert.equal(tasks.size,0);
// A 120 FPS, adelantar sólo el próximo dibujo cuando existe margen.
t=2000;meta=120;rapido=true;terminado=false;p.actualizar();p.pedir(dibujar);
run(2002);antes=dibujos;p.entrada(1);assert.equal(dibujos,antes);
run(2004);assert.equal(dibujos,antes+1);assert.equal(p.estado().adelantados,1);
p.entrada(1);run(2006);assert.equal(dibujos,antes+1);
terminado=true;run(2030);assert.equal(tasks.size,0);
const datos=new Map([["t",{type:"transport",selectedCandidatePairId:"p"}],["p",{localCandidateId:"l",remoteCandidateId:"r",currentRoundTripTime:.043}],["l",{address:"192.0.2.1",protocol:"udp"}],["r",{address:"2001:db8::1"}]]);
const ruta=resumirRuta(datos);assert.equal(ruta.localFamilia,"IPv4");assert.equal(ruta.remotaFamilia,"IPv6");assert.equal(ruta.protocolo,"udp");assert(!JSON.stringify(ruta).includes("192.0.2."));
const d={ping:{n:60,p95:48,promedio:43,picos:2},red:{...ruta,modo:"auto"},variacion:3,muestraPartido:{edad:5},muestraRedValida:true};
assert.equal(presentarPublico(d,{}).comparacion.p95,48);
assert.equal(presentarPublico({...d,muestraRedValida:false},{}).comparacion,null);
assert.equal(presentarPublico({...d,ping:{...d.ping,n:10}},{}).comparacion,null);
assert.equal(presentarPublico({...d,muestraPartido:{edad:90}},{}).comparacion,null);
const src=fs.readFileSync("capa_sala.js","utf8"),main=fs.readFileSync("main.js","utf8"),ui=fs.readFileSync("interfaz.html","utf8");
assert(src.includes("conexiones.set(this,aj.conexion)")&&src.includes('conexiones.get(pc)==="ipv4"'));
assert(main.includes("if(partido.enSala)return; // aplicar sólo entre salas"));
assert(!ui.includes('id="redComparar"')&&!ui.includes('id="redBase"'));
console.log("OK: 480 FPS simulados, entrega prioritaria, reducción temporal, recuperación, Monitor, diagnóstico WebRTC sin IP y comparación con muestras suficientes.");
