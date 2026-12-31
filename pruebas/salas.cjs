// Prueba los manejadores reales del panel y la resolución de URLs, sin conexión ni Electron.
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const root=path.resolve(__dirname,'..'),main=fs.readFileSync(path.join(root,'main.js'),'utf8'),html=fs.readFileSync(path.join(root,'interfaz.html'),'utf8');
const codigo='abC_1-23456789012345678901234567890';
const urls=vm.createContext({URL,HAXBALL:'https://www.haxball.com/play',esHaxball:url=>new URL(url).hostname==='www.haxball.com'});
vm.runInContext(main.slice(main.indexOf('function urlSala('),main.indexOf('function abrirSala(')),urls);
assert.equal(urls.urlSala(codigo),'https://www.haxball.com/play?c='+codigo);
assert.equal(urls.urlSala('https://www.haxball.com/play?c='+codigo),'https://www.haxball.com/play?c='+codigo);
assert.equal(urls.urlSala(''),urls.HAXBALL);
assert.equal(urls.urlSala('https://example.com/play?c='+codigo),null);
function element(){return {innerHTML:'',textContent:'',hidden:false,disabled:false,dataset:{},classList:{toggle(){}},addEventListener(n,f){this[n]=f;},setAttribute(n,v){this[n]=v;},removeAttribute(n){delete this[n];},querySelector(){return {textContent:'Futsal de prueba'};},querySelectorAll(){return [];}};}
const elements=Object.fromEntries(['tablaSalas','paisesSalas','buscarSala','actualizarSalas','estadoEntradaSala','roomName','roomInfo','roomJoin','roomShare'].map(k=>[k,element()]));
let calls=[],closed=0,failed=false,resolve;
const rows=[{id:codigo,nombre:'Futsal Chile',bandera:'cl',jugadores:8,max:12,dist:190},{id:'BR12345',nombre:'Futsal Brasil',bandera:'br',jugadores:10,max:12,dist:400},{id:'VACIA1',nombre:'Vacia',bandera:'cl',jugadores:0,max:12,dist:100}];
const ctx=vm.createContext({$:id=>elements[id],esc:s=>String(s),document:{querySelectorAll:()=>[]},window:{cerrarInicio(){}},abierta:'jugar',cerrar(){closed++;},river:{salasLista:async()=>({salas:rows}),sala:t=>{calls.push(t);return new Promise(r=>resolve=r);}}});
vm.runInContext(html.slice(html.indexOf('const filtroSalas ='),html.indexOf('function abrir(nombre, lado)')),ctx);
(async()=>{
 await ctx.cargarSalas(false);
 assert(elements.tablaSalas.innerHTML.includes('Futsal Chile'));assert(!elements.tablaSalas.innerHTML.includes('Vacia'));
 elements.buscarSala.oninput({target:{value:'Brasil'}});assert(!elements.tablaSalas.innerHTML.includes('Futsal Chile'));
 elements.buscarSala.oninput({target:{value:''}});
 elements.paisesSalas.click({target:{closest:()=>({dataset:{pais:'cl'}})}});assert(!elements.tablaSalas.innerHTML.includes('Futsal Brasil'));
 const button=element();button.dataset.id=codigo;
 elements.tablaSalas.click({target:{closest:()=>button}});
 assert.equal(calls.length,0);assert.equal(elements.roomName.textContent,"Futsal Chile");
 elements.roomJoin.onclick();assert(elements.roomJoin.disabled);assert.equal(calls.length,1);
 elements.roomJoin.onclick();assert.equal(calls.length,1);
 resolve({ok:false,mensaje:'No pude abrir'});
 await new Promise(r=>setImmediate(r));
 assert.equal(closed,0);assert(!elements.roomJoin.disabled);assert.equal(elements.estadoEntradaSala.textContent,'No pude abrir');
 elements.roomJoin.onclick();
 resolve({ok:true});await new Promise(r=>setImmediate(r));
 assert.equal(closed,1);assert(elements.estadoEntradaSala.hidden);assert.deepEqual(calls,[codigo,codigo]);
 console.log('OK: enlaces, filtros, selección, bloqueo de doble clic, error, reintento y cierre de panel');
})().catch(e=>{console.error(e);process.exitCode=1;});
