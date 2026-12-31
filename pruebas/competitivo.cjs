const assert=require("node:assert/strict"),fs=require("fs"),os=require("os"),path=require("path");
const {crearRegistro,validar}=require("../competitivo");
const tmp=fs.mkdtempSync(path.join(os.tmpdir(),"t3a-comp-")),archivo=path.join(tmp,"competitivo.json");
const base={id:"match-00001",score:{rojo:3,azul:1},ganador:"rojo",parcial:false,segundos:100,mvp:true,sala:"Futsal x7",
 jugador:{nombre:"JSM",equipo:"rojo",equipos:["rojo"],segundos:90,goles:2,asistencias:1,autogoles:0,atajadas:2,aciertos:8,pases:10,nota:9.4}};
try{
 let reg=crearRegistro(archivo);assert.equal(reg.leer("a").partidos,0);
 assert.deepEqual(reg.registrar("a","Otro",base),{ok:false});
 assert.equal(reg.registrar("a","JSM",base).delta,30);
 assert.equal(reg.registrar("a","JSM",base).duplicado,true);
 assert.equal(reg.registrar("b","JSM",base).ok,true);
 assert.equal(reg.leer("a").partidos,1);assert.equal(reg.leer("b").partidos,1);
 assert(!validar({...base,parcial:true}));assert(!validar({...base,jugador:{...base.jugador,equipos:["rojo","azul"]}}));assert(!validar({...base,jugador:{...base.jugador,segundos:49}}));assert(!validar({...base,ganador:"azul"}));
 const perdida={...base,id:"match-00002",ganador:"azul",score:{rojo:1,azul:3},mvp:false,jugador:{...base.jugador,goles:1}};
 assert.equal(reg.registrar("a","JSM",perdida).delta,-15);let r=reg.leer("a");
 assert.equal(r.puntos,15);assert.equal(r.victoriasPct,50);assert.equal(r.pasesPct,80);assert.equal(r.goles,3);assert.equal(r.mvps,1);assert.equal(r.racha,-1);
 for(let i=0;i<5;i++)assert(reg.registrar("a","JSM",{...base,id:"match-0001"+i}).ok);
 r=reg.leer("a");assert.equal(r.rango,"Plata");assert.equal(r.mejorRacha,5);
 reg=crearRegistro(archivo);assert.equal(reg.leer("a").puntos,165);assert.equal(reg.leer("b").puntos,30);
 assert.equal(reg.registrar("a","JSM",base).duplicado,true);
 assert(fs.existsSync(archivo)&&!fs.existsSync(archivo+".tmp"));
}finally{fs.rmSync(tmp,{recursive:true,force:true});}
// La capa sólo emite al ganar, con identidad real del jugador local, una vez.
const {crearEstadisticas,estadisticasSala}=require("../estadisticas");
const eventos=[];global.window={dispatchEvent:e=>eventos.push(e)};global.CustomEvent=class{constructor(type,o){this.type=type;this.detail=o?.detail;}};
const N={juego:"g",jugadores:"js",fisica:"f",discos:"ds",disco:"d",pos:"p",id:"id",nombre:"nombre",equipo:"eq",kitEquipo:"n",tiempo:"reloj",estadio:"est",limiteX:"x",limiteY:"y"};
estadisticasSala(N,crearEstadisticas);const te=window.__TE;te.identidad(1);
const sala={g:{reloj:0,f:{ds:[{p:{x:0,y:0}}]},est:{x:400,y:180}},js:[{id:1,nombre:"JSM",eq:{n:1},d:{p:{x:-25,y:0}}}]};
te.observar(sala,{rojo:0,azul:0},0);
for(let i=1;i<=20;i++){sala.g.reloj=i*.1;te.observar(sala,{rojo:0,azul:0},i*100);}
te.toque({id:1,autor:"JSM",equipo:"rojo",t:2100});te.gol({rojo:1,azul:0},"rojo",{id:1,autor:"JSM",equipoAutor:"rojo",propio:false},2200);
te.victoria("rojo",{rojo:1,azul:0});te.victoria("rojo",{rojo:1,azul:0});
let e=eventos.filter(e=>e.type==="t3a-competitivo-fin");assert.equal(e.length,1);
const d=JSON.parse(e[0].detail);assert.equal(d.jugador.id,1);assert(d.mvp);assert(validar(d));
te.observar({g:null},null,2300);assert.equal(eventos.filter(e=>e.type==="t3a-competitivo-fin").length,1);
console.log("OK: perfil local, puntos, rangos, historial, persistencia, duplicados, partidos parciales y cambio de equipo.");
const {agregar,inicial,resumir}=require("../competitivo");let rr=inicial();
for(let i=0;i<15;i++)rr=agregar(rr,{...validar(base),id:"forma-"+i,resultado:i%3?"V":"D",mvp:false});
const forma=resumir(rr);assert.equal(forma.forma.length,10);assert.equal(forma.reciente.partidos,10);assert.equal(forma.reciente.victorias,7);
assert(forma.faltan>=0);assert.equal(forma.historial.length,15);
const pre=fs.readFileSync(require.resolve("../preload-juego"),"utf8"),ui=fs.readFileSync("interfaz.html","utf8");
assert(pre.includes("Object.assign(capa,{festejoVisual:false"));assert(pre.includes("modoCompetitivo:ajustes.modoCompetitivo!==true"));assert(ui.includes('id="compModo"'));assert(ui.includes('id="optModoCompetitivo"'));
console.log("OK: forma reciente, puntos, progreso y modo competitivo reversible.");

assert(pre.includes('arenaT3A:false,estadio:"no",redT3A:false,sombraFichas:false'));
assert(pre.includes('graba:ajustes.clips!==false||ajustes.repeticionGol!==false,fps:Number(ajustes.fps)||0'));assert(pre.includes('if(ajustes.modoCompetitivo===true&&!capaGraba)return cartelito("Clips ligeros'));
const cap=fs.readFileSync(require.resolve("../capa_sala"),"utf8"),vm=require("node:vm");
const fragmento=cap.slice(cap.indexOf("const escalasCompetitivas="),cap.indexOf("const inicio = cuidado",cap.indexOf("const escalasCompetitivas=")));
const contexto={N:{escala:"escala"},aj:{modoCompetitivo:true,escalaPreferida:1},dib:{escala:1}};
vm.createContext(contexto);vm.runInContext(fragmento+";aplicarEscalaCompetitiva(dib);",contexto);assert.equal(contexto.dib.escala,.75);
contexto.aj.escalaPreferida=.5;assert.equal(contexto.dib.escala,.5);
contexto.aj.modoCompetitivo=false;vm.runInContext("aplicarEscalaCompetitiva(dib)",contexto);assert.equal(contexto.dib.escala,1);
console.log("OK: escala temporal, conserva calidad inferior y restaura escala nativa.");
