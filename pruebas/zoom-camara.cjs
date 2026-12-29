const assert=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm"),{encuadrePanoramico}=require("../capa_sala");
const s=fs.readFileSync(require.resolve("../capa_sala"),"utf8"),pre=fs.readFileSync(require.resolve("../preload-juego"),"utf8");
const pieza=s.slice(s.indexOf("  function direccionZoom(e)"),s.indexOf("  // ---------- la conexión con el host ----------",s.indexOf("  function direccionZoom(e)")));
const fondo=s.slice(s.indexOf("  function fondoReplay(c,est)"),s.indexOf("  function spritesReplay(",s.indexOf("  function fondoReplay(c,est)")));
class Evento{constructor(type,init={}){this.type=type;Object.assign(this,init);this.defaultPrevented=false;}preventDefault(){this.defaultPrevented=true;}stopImmediatePropagation(){this.parar=true;}}
const listeners={doc:{},win:{}};
function emisor(lista){return {addEventListener(t,f){(lista[t]??=[]).push(f);},dispatchEvent(e){for(const f of lista[e.type]||[]){f(e);if(e.parar)break;}return !e.defaultPrevented;}};}
const doc={...emisor(listeners.doc),querySelector:s=>s===".game-view"?{}:null,activeElement:{closest:()=>null}};
const win=emisor(listeners.win);
const ctx={document:doc,window:win,Event:Evento,encuadrePanoramico,N:{juego:"j",limiteX:"x",limiteY:"y"},ultimaSala:{j:{}},enPantalla:{},contextoReal:null,aj:{pasoZoom:20,camaraPanoramica:true,arenaT3A:true},panorama:false,panoramaZoom:1,zoomManual:1,dibujandoAparte:false,dadoVuelta:false,panoramaDibujo:false};
vm.createContext(ctx);
// Preload registra el atajo primero; no se procesa dos veces al terminar la entrega.
const puente=pre.slice(pre.indexOf('window.addEventListener("keydown",e=>'),pre.indexOf("let vistaMarcador"));
vm.runInContext(puente+"\n"+pieza+"\n"+fondo,ctx);
function tecla(data){const e=new Evento("keydown",data);win.dispatchEvent(e);return e;}
const normal={a:2,b:0,c:0,d:2,e:480,f:280};
let transform=[];
const lienzo={canvas:{width:1000,height:600},getTransform:()=>normal,setTransform(...p){transform=p;}};
ctx.lienzo=lienzo;
function dibujar(){vm.runInContext("fondoReplay(lienzo,{x:420,y:200})",ctx);return transform;}
let e=tecla({ctrlKey:true,key:"+",code:"BracketRight",target:{closest:()=>({})}});
assert(e.defaultPrevented&&e.parar);assert.equal(ctx.zoomManual,1.2);assert.equal(dibujar()[0],2.4);assert.equal(transform[4],476);
e=tecla({ctrlKey:true,key:"Unidentified",code:"NumpadSubtract"});assert(e.defaultPrevented);assert.equal(ctx.zoomManual,1);
tecla({ctrlKey:true,key:"",code:"Minus"});assert(ctx.zoomManual<1);assert(dibujar()[0]<2);
tecla({key:"9"});assert(ctx.panorama);assert.equal(ctx.zoomManual,1);const vista9=dibujar()[0];
tecla({ctrlKey:true,key:"=",code:"Equal",shiftKey:true});assert(dibujar()[0]>vista9);assert.equal(ctx.panoramaZoom,1.2);
tecla({ctrlKey:true,key:"-",code:"Minus"});assert.equal(ctx.panoramaZoom,1);
tecla({key:"1"});assert(!ctx.panorama);assert.equal(ctx.zoomManual,1);
assert(!tecla({ctrlKey:true,altKey:true,key:"+"}).defaultPrevented);
ctx.ultimaSala={j:null};assert(!tecla({ctrlKey:true,key:"+"}).defaultPrevented);
ctx.ultimaSala={j:{}};for(let i=0;i<50;i++)tecla({ctrlKey:true,key:"+"});assert.equal(ctx.zoomManual,4);for(let i=0;i<60;i++)tecla({ctrlKey:true,key:"-"});assert.equal(ctx.zoomManual,.25);
console.log("OK: atajo Ctrl + / - en preload y capa, teclado numérico, cámara 1 y 9, transformación real, límites y partido activo.");
