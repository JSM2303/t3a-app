const assert=require('node:assert/strict'),{crearGuardianLatencia,resumirRuta}=require('../capa_sala');
let t=0,id=0,tareas=new Map(),protecciones=[];
const env={performance:{now:()=>t},setTimeout:(fn,ms)=>{tareas.set(++id,{fn,t:t+ms});return id;},clearTimeout:i=>tareas.delete(i)};
const g=crearGuardianLatencia(env,ms=>protecciones.push(ms));
function ejecutar(at){t=at;const x=[...tareas].find(([,v])=>v.t<=t);assert(x);tareas.delete(x[0]);g.latido();x[1].fn();}
g.latido();assert.equal(tareas.size,1);for(let i=0;i<100;i++)g.latido();assert.equal(tareas.size,1);
ejecutar(200);assert.equal(g.estado().demora,0);assert.equal(protecciones.length,0);
ejecutar(411);assert.equal(g.estado().demora,11);assert.equal(protecciones.length,0);
ejecutar(623);assert.equal(protecciones.length,1);assert(g.estado().proteccion);
ejecutar(823);assert.equal(protecciones.length,1);
ejecutar(1060);assert.equal(g.estado().demora,37);assert.equal(protecciones.length,2);
g.parar();assert.equal(tareas.size,0);assert(!g.estado().activo);assert(!g.estado().proteccion);
g.latido();assert.equal(g.estado().pico,0);ejecutar(1280);assert.equal(protecciones.length,3);
g.parar();assert(!g.estado().proteccion);
t=5000;g.latido();const x=[...tareas][0];tareas.delete(x[0]);t=6601;x[1].fn();assert(!g.estado().activo);assert.equal(tareas.size,0);
const datos=new Map([
 ['t',{type:'transport',selectedCandidatePairId:'p2'}],
 ['p1',{type:'candidate-pair',nominated:true,state:'succeeded',currentRoundTripTime:.087,remoteCandidateId:'r1'}],
 ['p2',{type:'candidate-pair',currentRoundTripTime:.015,remoteCandidateId:'r2',localCandidateId:'l'}],
 ['r1',{address:'1.2.3.4',candidateType:'host'}],
 ['r2',{address:'2001:db8::1',candidateType:'relay'}],
 ['l',{candidateType:'host'}]
]);
let ruta=resumirRuta(datos);assert.equal(ruta.ms,15);assert.equal(ruta.ipv6,true);assert.equal(ruta.relay,true);
datos.delete('t');ruta=resumirRuta(datos);assert.equal(ruta.ms,87);
assert.equal(resumirRuta(new Map()).ms,null);assert.equal(resumirRuta(new Map([['p',{type:'candidate-pair',state:'succeeded',nominated:true}]] )).ms,null);
console.log('OK: espera local medida, bloqueo aislado/sostenido, pausa de extras, parada y par WebRTC realmente seleccionado.');
