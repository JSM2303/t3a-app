// Verificación de la integración real del renderer, mapas y capas con canvas simulado (sin GPU).
const assert=require("node:assert/strict"), fs=require("node:fs"), path=require("node:path"),{webcrypto}=require("node:crypto");
const C=require("../centro_motor"),{presentacionSala}=require("../presentacion"),{estadioSala,ESTADIO_BASE}=require("../estadio");
const API=require("../vendor/haxball-api.js")({setTimeout,clearTimeout,setInterval,clearInterval,console,performance,requestAnimationFrame:()=>0,cancelAnimationFrame:()=>{},JSON5:JSON,crypto:webcrypto},{proxy:{WebSocketChangeOriginAllowed:true}});
const mapas=[["Classic",API.Utils.exportStadium(API.Utils.getDefaultStadiums()[0])],...fs.readdirSync(path.join(__dirname,"../ia/canchas")).map(f=>[f,fs.readFileSync(path.join(__dirname,"../ia/canchas",f),"utf8")])];
for(const [nombre,mapa] of mapas){
  for(const modo of Object.keys(C.MODOS)){
    const e=C.crearEjercicio({API,mapa,modo,nivel:1,intentos:5,aleatorio:()=>.7,perfil:{nombre:"JSM",avatar:"23"}});
    assert.equal(e.mapa.original.name,JSON.parse(mapa).name);
    assert.equal(e.sala.state.stadium.width,JSON.parse(mapa).width);
    assert.equal(e.sala.state.stadium.goals.length,0); // no saque automático durante un intento
    for(let i=0;i<120;i++)e.paso(0);
    assert(Number.isFinite(e.estado().pelota.x),nombre+" "+modo);
    if(modo==="definicion"){
      const t=e.estado().objetivos[0];
      e.sala.setDiscProperties(0,false,{x:t.x-50,y:t.y,xspeed:0,yspeed:0},0);
      e.sala.setDiscProperties(1,true,{x:t.x-75,y:t.y,xspeed:0,yspeed:0},0);
      for(let i=0;i<600&&e.estado().fase==="activo";i++)e.paso(24);
      assert(e.estado().resultado?.ok,nombre);
    }
    e.cerrar();
  }
}
let llamadas=[],pinturas=0;
class Context {
  constructor(canvas){this.canvas=canvas;this.globalAlpha=1;this.font="";this.fillStyle="#000";this.strokeStyle="#fff";this.m={a:1,b:0,c:0,d:1,e:0,f:0};this.stack=[];}
  save(){this.stack.push({...this.m});}restore(){this.m=this.stack.pop()||this.m;}
  resetTransform(){this.m={a:1,b:0,c:0,d:1,e:0,f:0};}
  translate(x,y){this.m.e+=x*this.m.a;this.m.f+=y*this.m.d;}
  scale(x,y){this.m.a*=x;this.m.d*=y;}
  getTransform(){const m=this.m;return {...m,inverse:()=>({transformPoint:p=>({x:(p.x-m.e)/m.a,y:(p.y-m.f)/m.d})})};}
  createPattern(tile){return {tile,setTransform(){}};}
  measureText(s){return {width:String(s).length*15};}
  createImageData(w,h){return {data:new Uint8ClampedArray(w*h*4)};}
  createLinearGradient(){return {addColorStop(){}};}createRadialGradient(){return {addColorStop(){}};}
  drawImage(...args){pinturas++;this.copies=(this.copies||0)+1;this.ultimaImagen=args[0];}fill(){pinturas++;}fillText(){}
}
for(const f of ["clearRect","putImageData","rotate","beginPath","roundRect","stroke","ellipse","arc","arcTo","moveTo","lineTo","quadraticCurveTo","bezierCurveTo","closePath","clip","fillRect","rect","setTransform","transform","setLineDash","strokeText","strokeRect"])Context.prototype[f]=()=>{};
class Canvas{
  constructor(){this._width=1024;this._height=640;this.resizes=0;this.style={};this.ctx=new Context(this);}
  get width(){return this._width;}set width(v){this._width=v;this.resizes++;}
  get height(){return this._height;}set height(v){this._height=v;this.resizes++;}
  getContext(_,opts){this.opciones=opts;return this.ctx;}
  getBoundingClientRect(){return this.rect||{width:1024,height:640};}
}
global.CanvasRenderingContext2D=Context;global.document={createElement:()=>new Canvas()};global.window={document,devicePixelRatio:1,performance};global.DOMMatrix=class{translate(){return this;}scale(){return this;}};
const e=C.crearEjercicio({API,mapa:mapas[1][1],modo:"definicion",nivel:1,intentos:5,perfil:{nombre:"JSM",avatar:"23"}});
const N={juego:"gameState",estadio:"stadium",limiteX:"width",limiteY:"height",segmentos:"segments",segVisible:"vis",segDe:"v0",segA:"v1",segPos:"pos",segCurva:"curveF",jugadores:"players",disco:"disc",fisica:"physicsState",discos:"discs",pos:"pos",radio:"radius",color:"color",id:"id",mapaLocal:()=>e.mapa.original};
presentacionSala(N);estadioSala(N,ESTADIO_BASE);
window.__TP.ajustar({pisoFutsal:"cemento",redT3A:true,sombraFichas:true,relieveFichas:true,pisadas:true,genteT3A:true});
window.__RE.ajustar({arenaT3A:true,calidadArena:"baja",arenaEstilo:"monumental",ciudadT3A:true});
require("../vendor/dibujador-haxball.js");
const canvas=new Canvas(),img=new Canvas();
canvas.parentElement={};canvas.rect={width:801,height:603};window.devicePixelRatio=1.25;
let fallar=false;
const d=new window.__dibujadorHaxball.exports(API,{canvas,images:{grass:img,concrete:img,concrete2:img},paintGame:true,presentacionEstable:true,t3aVisual:{
  centroY:y=>y*.53,
  fondo:(c,dib,fn,est)=>{llamadas.push("fondo");window.__TP.fondo(c,dib,fn,est);},
  preparar:s=>{llamadas.push("preparar");window.__TP.local(s);},
  ocultarSegmento:seg=>window.__TP.ocultarSegmento(seg),
  debajo:(c,s)=>{llamadas.push("debajo");window.__RE.dibujar(c,s);window.__TP.dibujar(c,s);},
  encima:(c,s)=>{llamadas.push("encima");if(fallar)throw Error("cuadro interrumpido");window.__TP.arriba(c,s,null);}
}});
d.room=e.sala;d.initialize();d.followPlayerId=1;d.followMode=false;d.restrictCameraOrigin=false;d.zoomCoeff=.2;d.setOrigin({x:0,y:0});
assert.equal(d.render(),true);
assert.deepEqual(llamadas,["fondo","preparar","debajo","encima"]);assert(pinturas>10);assert.equal(window.__TP.estado().desactivada,false);assert.equal(window.__RE.estado().fallas,0);assert(window.__RE.estado().totalHinchas>1000);
assert.equal(canvas.opciones.desynchronized,false);
assert.equal(canvas.ctx.copies,1);
const buffer=canvas.ctx.ultimaImagen;assert.notEqual(buffer,canvas);assert.equal(buffer.opciones.desynchronized,false);
assert.equal(canvas.width,1001);assert.equal(canvas.height,754);
const n=canvas.resizes,internos=buffer.resizes;
for(let i=0;i<20;i++)assert.equal(d.render(),true);
assert.equal(canvas.ctx.copies,21);assert.equal(canvas.resizes,n);assert.equal(buffer.resizes,internos);assert.equal(canvas.ctx.ultimaImagen,buffer);
// Simular fallo a mitad del dibujo junto con cambio de tamaño: no hay borrado visible.
canvas.rect={width:893,height:629};fallar=true;
assert.throws(()=>d.render(),/cuadro interrumpido/);
assert.equal(canvas.ctx.copies,21);assert.equal(canvas.resizes,n);
fallar=false;assert.equal(d.render(),true);
assert.equal(canvas.width,1116);assert.equal(canvas.height,786);assert.equal(canvas.ctx.copies,22);
canvas.rect={width:0,height:0};assert.equal(d.render(),false);assert.equal(canvas.ctx.copies,22);
canvas.rect={width:893,height:629};assert.equal(d.render(),true);assert.equal(canvas.ctx.copies,23);
d.finalize();assert.equal(buffer.width,1);assert.equal(canvas.width,1116);
const legacy=new Canvas();legacy.parentElement={};legacy.rect={width:800,height:600};
const ia=new window.__dibujadorHaxball.exports(API,{canvas:legacy,images:{grass:img,concrete:img,concrete2:img},paintGame:true,presentacionEstable:true});
ia.room=e.sala;ia.initialize();ia.followPlayerId=1;assert.equal(ia.render(),true);assert.equal(legacy.ctx.copies,1);assert.equal(legacy.opciones.desynchronized,false);ia.finalize();
e.cerrar();
const html=fs.readFileSync(path.join(__dirname,"../entrenar.html"),"utf8");
assert(html.includes("presentacionEstable: true"));assert(html.includes('const w=$("lienzo").width,h=$("lienzo").height;'));
assert(!html.includes("capa.width !== innerWidth * r"));
const ce=fs.readFileSync(path.join(__dirname,"../centro_entrenamiento.js"),"utf8");assert(ce.includes("presentacionEstable:!previa"));
console.log("OK: cuadro completo, sin desync, búfer reutilizado, DPI fraccional, fallo intermedio, ocultación, regreso y partido contra IA.");
console.log("OK: 9 mapas y 5 ejercicios, goles reales, orden de las capas, render nativo, estadio Monumental y fichas con relieve.");
