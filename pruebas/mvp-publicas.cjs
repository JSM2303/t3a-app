const assert=require("node:assert/strict"),{reconocerVictoria}=require("../victoria"),{crearEstadisticas,estadisticasSala}=require("../estadisticas"),{presentacionSala}=require("../presentacion");
for(const t of ["Red is victorious!","Red team won!","El rojo ha ganado","Ganó el equipo rojo"])assert.equal(reconocerVictoria(t),"rojo");
assert.equal(reconocerVictoria("Blue wins the game!"),"azul");
assert.equal(reconocerVictoria("Red is",true),"rojo");
for(const t of ["Game stopped by JSM","hola red wins","red is","Gol del rojo"])assert.equal(reconocerVictoria(t),null);
const eventos=[];let t=0;
global.performance={now:()=>t};global.window={dispatchEvent:e=>eventos.push(e)};global.CustomEvent=class{constructor(type,o){this.type=type;this.detail=o?.detail;}};
global.CanvasRenderingContext2D=class{fillText(){} drawImage(){}};
const N={juego:"g",jugadores:"js",fisica:"f",discos:"ds",disco:"d",pos:"p",radio:"r",id:"id",nombre:"nombre",equipo:"eq",kitEquipo:"n",tiempo:"reloj",golesRojo:"r",golesAzul:"a",estadio:"est",limiteX:"x",limiteY:"y"};
presentacionSala(N,reconocerVictoria);estadisticasSala(N,crearEstadisticas);const tp=window.__TP,te=window.__TE;te.identidad(1);tp.ajustar({redT3A:false,festejoVisual:false});
const sala={g:{r:0,a:0,reloj:0,f:{ds:[{p:{x:0,y:0},r:10}]},est:{x:400,y:180}},js:[{id:1,nombre:"JSM",eq:{n:1},d:{p:{x:-25,y:0},r:15}}]};
tp.observar(sala);
for(let i=1;i<=120;i++){t=i*100;sala.g.reloj=i*.1;tp.observar(sala);}
t+=100;sala.g.r=1;sala.g.reloj+=.1;tp.observar(sala);
assert.equal(tp.avisoVictoria("Blue team wins"),false);
tp.observar({g:null}); // bot cierra sin mostrar victoria
let m=eventos.filter(e=>e.type==="t3a-mvp");assert.equal(m.length,1);
assert.equal(JSON.parse(m[0].detail).provisional,true);
assert.equal(eventos.filter(e=>e.type==="t3a-competitivo-fin").length,0);
assert.equal(tp.avisoVictoria("Game stopped by JSM"),false);
// Un aviso nativo de victoria retrasado actualiza el MVP y permite registrar la victoria una sola vez.
assert.equal(tp.avisoVictoria("Red team won!"),true);assert.equal(tp.avisoVictoria("Red team won!"),true);
m=eventos.filter(e=>e.type==="t3a-mvp");assert.equal(m.length,2);
assert.equal(JSON.parse(m[1].detail).provisional,false);
assert.equal(eventos.filter(e=>e.type==="t3a-competitivo-fin").length,1);
t+=20000;assert.equal(tp.avisoVictoria("Red team won!"),false);
console.log("OK: victoria nativa localizada, cierre de bot con MVP local sin puntos, aviso atrasado, no duplicación y descarte de avisos viejos.");
