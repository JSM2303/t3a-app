// Contrato de las dos fuentes del goleador. Simula respuesta de la capa y anuncios de servidor.
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const s=fs.readFileSync(require('node:path').join(__dirname,'../preload-juego.js'),'utf8');
const respuestas=new Map(),ctx=vm.createContext({Date,Map,Set,ultimoGol:null,quitarGO3L(){},setTimeout:()=>{},Image:class{},pedirCapa:code=>{
 const m=code.match(/golLocal\((\d+),(\d+)\)/);if(m)return Promise.resolve(respuestas.get(m[1]+':'+m[2])||{listo:true,autor:null});
 return Promise.resolve(null);
}});
vm.runInContext(s.slice(s.indexOf('let golesPartido ='),s.indexOf('function leerMarcador()')),ctx);
const flush=()=>new Promise(r=>setImmediate(r));
(async()=>{
 respuestas.set('1:0',{listo:true,id:7,autor:'JSM',propio:false});
 const a=ctx.registrarGol('rojo',{rojo:1,azul:0});await flush();assert.equal(a.info.goles,1);assert(a.info.estimado);
 respuestas.set('2:0',{listo:true,id:7,autor:'JSM',propio:false});
 const b=ctx.registrarGol('rojo',{rojo:2,azul:0});await flush();assert.equal(b.info.goles,2);
 vm.runInContext("anunciosGol.push({autor:'JSM',t:Date.now(),propio:false});asociarGoles()",ctx);await flush();
 assert.equal(a.fuente,2);assert.equal(a.info.goles,1);assert.equal(b.info.goles,2);
 vm.runInContext("anunciosGol.push({autor:'JSM',t:Date.now(),propio:false});asociarGoles()",ctx);await flush();assert.equal(b.info.goles,2);assert.equal(b.fuente,2);
 const c=ctx.registrarGol('azul',{rojo:2,azul:1});await flush();assert(c.info.sinAutor);assert.equal(c.info.goles,null);
 respuestas.set('2:2',{listo:true,id:7,autor:'JSM',propio:true});const d=ctx.registrarGol('azul',{rojo:2,azul:2});await flush();assert(d.info.propio);assert.equal(d.info.goles,2);
 ctx.reiniciarGoles();respuestas.set('1:0',{listo:true,id:7,autor:'JSM',propio:false});const e=ctx.registrarGol('rojo',{rojo:1,azul:0});await flush();assert.equal(e.info.goles,1);
 console.log('OK: tarjeta inmediata, estimación sin bot, confirmación sin duplicación, autogol y reinicio.');
})().catch(e=>{console.error(e);process.exit(1);});
