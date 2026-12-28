// Simulación de partido: sin bot, mismo goleador, autogol, ambigüedad, reinicio.
const assert=require('node:assert/strict');const {presentacionSala}=require('../presentacion');
let t=100;global.performance={now:()=>t};global.window={};global.CanvasRenderingContext2D=class{fillText(){} drawImage(){}};
const N={juego:'g',jugadores:'js',fisica:'f',discos:'ds',disco:'d',pos:'p',radio:'r',id:'id',nombre:'nombre',equipo:'eq',kitEquipo:'n',golesRojo:'r',golesAzul:'a'};
presentacionSala(N);const tp=window.__TP;tp.ajustar({redT3A:false});
const pelota={p:{x:0,y:0},r:10},r={id:1,nombre:'JSM',eq:{n:1},d:{p:{x:-24,y:0},r:15}},b={id:2,nombre:'Otro',eq:{n:2},d:{p:{x:80,y:0},r:15}};
const s={g:{r:0,a:0,f:{ds:[pelota]}},js:[r,b]};tp.observar(s);
t=200;pelota.p.x=100;s.g.r=1;tp.observar(s);let g=tp.golLocal(1,0);assert.equal(g.autor,'JSM');assert.equal(g.id,1);assert.equal(g.propio,false);assert(g.estimado);
t=1200;pelota.p.x=0;tp.observar(s);t=1300;s.g.r=2;tp.observar(s);assert.equal(tp.golLocal(2,0).id,1);
t=2400;pelota.p.x=0;r.d.p.x=-80;b.d.p.x=24;tp.observar(s);t=2500;s.g.r=3;tp.observar(s);g=tp.golLocal(3,0);assert.equal(g.id,2);assert(g.propio);
t=3500;r.d.p.x=-24;tp.observar(s);t=3600;s.g.a=1;tp.observar(s);assert.equal(tp.golLocal(3,1).autor,null);
t=4800;tp.patada(r);t=4810;s.g.r=4;tp.observar(s);assert.equal(tp.golLocal(4,1).id,1);
tp.observar({g:null});assert.equal(tp.golLocal(4,1),null);
console.log('OK: contactos, goles consecutivos, autogol, ambigüedad, patada y reinicio sin bot.');
