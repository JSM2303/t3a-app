const assert=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm");
const fuente=fs.readFileSync(require.resolve("../preload-juego.js"),"utf8");
const marca='if(!ajustes.ab?.fotosOriginal)webFrame.executeJavaScript(`';
const inicio=fuente.indexOf(marca)+marca.length,fin=fuente.indexOf('`);',inicio);
assert(inicio>=marca.length&&fin>inicio);
const imagenes=[];
class Image {constructor(){this.complete=false;this.naturalWidth=0;imagenes.push(this);} }
class HTMLCanvasElement {getContext(){return null;}}
class CanvasRenderingContext2D {fillText(){} createPattern(){} drawImage(){} get fillStyle(){return "";} set fillStyle(v){}}
const window={};
vm.runInNewContext(fuente.slice(inicio,fin),{window,Image,HTMLCanvasElement,CanvasRenderingContext2D});
const f=window.__riverFotos;
f({JSM:"a",otro:"b"},"JSM");assert.equal(imagenes.length,2);
imagenes.forEach(i=>{i.complete=true;i.naturalWidth=64;i.onload();});
f({otro:"b",JSM:"a"},"JSM");assert.equal(imagenes.length,2);
f({otro:"b",JSM:"c"},"JSM");assert.equal(imagenes.length,3);
f({otro:"b",JSM:"c"},"otro");assert.equal(imagenes.length,3);
f({otro:"b"},"otro");assert.equal(imagenes.length,3);
f({},"");f({},"");assert.equal(imagenes.length,3);
f({otro:"b"},"otro");assert.equal(imagenes.length,4);
imagenes[3].complete=true; // error de carga: reintento al recibir registro nuevamente
f({otro:"b"},"otro");assert.equal(imagenes.length,5);
const capa=fs.readFileSync(require.resolve("../capa_sala.js"),"utf8");
assert(capa.includes("const esFluido=()=>!!sala&&"));
assert(capa.includes("const manualRapido=()=>!!sala&&"));
const guardia=capa.indexOf('if(!/^[0-9]$/.test(e.key)||e.altKey');
assert(guardia>=0&&capa.indexOf('document.querySelector(".game-view")',guardia)>guardia);
console.log("OK: fotos idénticas, actualizaciones parciales, cambio de nick, eliminación/reintento y guardas de partido/teclado.");
