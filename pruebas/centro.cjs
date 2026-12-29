const assert=require("node:assert/strict"),{webcrypto}=require("node:crypto"),C=require("../centro_motor");
const API=require("../vendor/haxball-api.js")({setTimeout,clearTimeout,setInterval,clearInterval,console,performance,requestAnimationFrame:()=>0,cancelAnimationFrame:()=>{},JSON5:JSON,crypto:webcrypto},{proxy:{WebSocketChangeOriginAllowed:true}});
assert.deepEqual(C.configuracion("malo",99,0),{modo:"definicion",nivel:2,intentos:10});
const m=modo=>C.crearEjercicio({API,modo,nivel:1,intentos:5,aleatorio:()=>.7,perfil:{nombre:"JSM",avatar:"23"}});
function activo(e){for(let n=0;n<200&&e.estado().fase!=="activo";n++)e.paso(0);assert.equal(e.estado().fase,"activo");}
function colocar(e,id,jugador,x,y,vx=0,vy=0){e.sala.setDiscProperties(id,jugador,{x,y,xspeed:vx,yspeed:vy},0);}
function terminar(e,keys=0){for(let i=0;i<1900&&e.estado().fase==="activo";i++)e.paso(keys);assert.equal(e.estado().fase,"resultado");return e.estado().resultado;}
let e=m("definicion");activo(e);
let t=e.estado().objetivos[0];
colocar(e,0,false,300,t.y);colocar(e,1,true,276,t.y);assert.equal(terminar(e,24).ok,true);assert.equal(e.resumen().aciertos,1);e.cerrar();
e=m("pases");activo(e);t=e.estado().objetivos[0];colocar(e,0,false,t.x-55,t.y);colocar(e,1,true,t.x-79,t.y);assert.equal(terminar(e,24).ok,true);e.cerrar();
e=m("conduccion");activo(e);for(const t of e.estado().objetivos){colocar(e,0,false,t.x,t.y);colocar(e,1,true,t.x-27,t.y);e.paso(0);}assert.equal(e.estado().resultado.ok,true);assert.equal(e.resumen().aciertos,1);e.cerrar();
e=m("arquero");activo(e);colocar(e,0,false,-340,0,-6,0);colocar(e,1,true,-390,0);const at=terminar(e,0);assert.equal(at.ok,true);assert(at.contactoMs!==null);e.cerrar();
e=m("arquero");activo(e);colocar(e,0,false,-400,50,-8,0);colocar(e,1,true,-400,-50);assert.equal(terminar(e).ok,false);assert.equal(e.estado().resultado.motivo,"Gol recibido");e.cerrar();
e=m("libre");const b=e.estado().pelota;colocar(e,0,false,110,100);e.reiniciarLibre();assert.deepEqual(e.estado().pelota,b);e.cerrar();
e=m("pases");for(let i=0;i<5000&&e.estado().fase!=="fin";i++)e.paso(0);assert.equal(e.estado().fase,"fin");assert.equal(e.resumen().realizados,5);assert.equal(e.resumen().aciertos,0);e.cerrar();
console.log("OK: física real, definición, pase, conducción, atajada, gol recibido, reinicio, límite y estadísticas.");
