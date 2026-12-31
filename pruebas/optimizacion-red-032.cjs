"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs");
const {crearProtectorRed}=require("../capa_sala"),{presentarPublico,evaluarConexion}=require("../monitor");
let t=0;const r=crearProtectorRed({now:()=>t});
function m(ping,rtt,ok=true){t+=2000;r.muestra(ping,rtt,ok);}
for(let i=0;i<10;i++)m(174,165);
assert.equal(r.factor(),1);assert.equal(r.estado().inicios,0); // la ruta es lenta, no tocar FPS
m(174,49);m(170,50);m(176,48);
assert.equal(r.factor(),.5);assert.equal(r.estado().fase,"prueba");
m(174,49);m(61,50);m(58,48);m(60,50);
assert.equal(r.estado().fase,"protegido");assert(r.estado().resultado.confirmada);assert.equal(r.estado().resultado.despues,60);
t+=31000;assert.equal(r.factor(),1);
for(let i=0;i<3;i++)m(180,50);
assert.equal(r.estado().inicios,1); // no repetir cada pocos segundos
r.reset();m(180,50);m(180,50);m(180,50);m(180,50);m(175,50);m(173,51);m(176,50);
assert.equal(r.factor(),1);assert(!r.estado().resultado.confirmada);
r.reset();m(180,50);m(180,50);m(180,50);m(180,50);m(60,100);m(57,100);m(59,100);
assert.equal(r.factor(),1);assert(!r.estado().resultado.confirmada); // cambió RTT, no atribuir mejora a dibujos
r.reset();m(180,50);m(180,50);m(180,50);m(180,50,false);assert.equal(r.factor(),1);
r.reset();m(180,50);m(180,50);m(180,50);t+=11000;assert.equal(r.factor(),1); // sin datos, expiración
const d={ping:{n:30,p95:174,min:170,max:180,promedio:174,picos:0},rtt:{n:5,promedio:49},brecha:{n:5,promedio:125},red:{conexiones:1,modo:"ipv4principal",ms:49},muestraRedValida:true,muestraPartido:{edad:2}};
assert.equal(evaluarConexion(d).estado,"Ping del juego superior al RTT ICE");
assert.equal(presentarPublico(d,{}).comparacion.modo,"ipv4principal");
assert(presentarPublico(d,{}).conexion.some(([k,v])=>k.startsWith("Diferencia")&&v==="125 ms"));
const src=fs.readFileSync("parches_juego.js","utf8");assert(src.includes("(${crearProtectorRed})"));
console.log("OK: ruta lenta no reduce FPS; prueba con brecha, recuperación, mejora observada, rechazo no concluyente, expiración, opción y diagnóstico.");
