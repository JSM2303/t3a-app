const assert=require("node:assert/strict"),{obtenerNovedades}=require("../novedades"),fs=require("node:fs");
const n=obtenerNovedades("0.1.9");assert.equal(n.id,"0.1.9-r3");assert(n.cambios.length>=3);assert(n.historial.some(x=>x.version==="0.1.8"));
assert.equal(obtenerNovedades("0.1.8").id,"0.1.8");assert.equal(obtenerNovedades("1.0.0").cambios.length,0);
const s=fs.readFileSync("interfaz.html","utf8");assert(s.includes("aj.novedadesVistas===novDatos.id"));assert(s.includes("guardar({novedadesVistas:novDatos.id})"));assert(s.includes("mostrarNovedades(true)"));
console.log("OK: notas por versión y revisión, historial, memoria del aviso y reapertura manual.");
const siguiente=obtenerNovedades("0.2.0");assert.equal(siguiente.id,"0.2.0-r3");assert(siguiente.cambios.some(x=>x[0]==="Cámara 1"));assert(siguiente.historial.some(x=>x.version==="0.1.9"));
const nuevo=obtenerNovedades("0.2.1");assert(nuevo.cambios.some(x=>x[0]==="Actualización automática"));assert.equal(require("../package.json").version,"0.3.4");

assert(obtenerNovedades("0.2.2").cambios.some(x=>x[0]==="Arquero"));

assert(obtenerNovedades("0.2.3").cambios.some(x=>x[0]==="Cámara 9"));

assert(obtenerNovedades("0.2.4").cambios.some(x=>x[0]==="Análisis táctico"));

assert(obtenerNovedades("0.2.9").cambios.some(x=>x[0]==="Motor gráfico"));
