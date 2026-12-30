'use strict';
// Operaciones de dibujo simuladas; no son un benchmark de GPU.
const assert=require('node:assert/strict');
const {presentacionSala}=require('../presentacion');
let now=100,bitmaps=[],fail=false;
global.performance={now:()=>now};global.window={};
global.DOMMatrix=class{constructor(v){this.v=v;}translate(){return this;}scale(){return this;}};
class Context{
 constructor(canvas){this.canvas=canvas;this.images=[];this.styles=[];this.stack=[];this.fillStyle={original:true};this.strokeStyle='#c7e6bd';this.globalAlpha=1;this.globalCompositeOperation='source-over';this.filter='none';this.imageSmoothingEnabled=true;this.imageSmoothingQuality='low';this.m={a:1,b:0,c:0,d:1,e:0,f:0};}
 getTransform(){return {...this.m};}
 setTransform(a,b,c,d,e,f){this.m={a,b,c,d,e,f};}
 save(){this.stack.push({m:{...this.m},fillStyle:this.fillStyle,strokeStyle:this.strokeStyle,globalAlpha:this.globalAlpha,imageSmoothingEnabled:this.imageSmoothingEnabled});}
 restore(){Object.assign(this,this.stack.pop());}
 fill(){this.styles.push(this.fillStyle);}
 fillRect(){}
 drawImage(...a){assert(!a[0].closed);this.images.push(a);}
 createPattern(tile,repetition){return {tile,repetition,setTransform(t){this.transform=t;}};}
 createImageData(w,h){return {data:new Uint8ClampedArray(w*h*4)};}
 putImageData(){}
 createRadialGradient(){return {addColorStop(){}};}
}
for(const f of ['fillText','clearRect','beginPath','moveTo','quadraticCurveTo','stroke','translate','rotate','ellipse','arc','scale','clip','lineTo','closePath','strokeRect'])Context.prototype[f]=()=>{};
class Canvas{constructor(w=1,h=1){this.width=w;this.height=h;this.ctx=new Context(this);}getContext(){return this.ctx;}}
class Offscreen extends Canvas{transferToImageBitmap(){if(fail)throw Error('simulado');const b={width:this.width,height:this.height,closed:false,close(){this.closed=true;}};bitmaps.push(b);return b;}}
global.CanvasRenderingContext2D=Context;global.document={createElement:()=>new Canvas()};global.OffscreenCanvas=Offscreen;
const N={sinHooksCanvas:true,juego:'g',estadio:'est',limiteX:'X',limiteY:'Y',exportar:'exportar',jugadores:'js',disco:'d',pos:'p',radio:'r',fisica:'f',discos:'ds',id:'id',nombre:'n',equipo:'eq',kitEquipo:'i',golesRojo:'r',golesAzul:'a'};
const gs={X:440,Y:230,exportar:()=>JSON.stringify({bg:{type:'grass',width:370,height:210},goals:[{p0:[-350,-65],p1:[-350,65]},{p0:[350,-65],p1:[350,65]}]})};
const s={g:{est:gs,r:0,a:0,f:{ds:[{p:{x:0,y:0},r:8}]}},js:[]};
presentacionSala(N);const tp=window.__TP,c=new Canvas(1920,1080).ctx;
c.setTransform(2.2,0,0,2.2,960,540);
const opts={pastoRealista:true,pastoFranjas:'vertical',pastoEstilo:'natural',sombraFichas:true,genteT3A:true,cacheCancha:true};
const original={original:true};
function drawGrass(){tp.fondo(c,{},()=>{c.fillStyle=original;c.strokeStyle='#c7e6bd';c.fill();},gs);return c.styles.at(-1);}
function lateral(){c.images=[];tp.dibujar(c,s);assert(!tp.estado().desactivada);return c.images.length;}
tp.ajustar(opts);
const p0=drawGrass();assert.equal(p0.repetition,'repeat');const directo=lateral();assert(directo>10);
now=145;
const p1=drawGrass();assert.equal(p1.repetition,'no-repeat');assert.deepEqual(p1.transform.v,[1/2.2,0,0,1/2.2,-960/2.2,-540/2.2]);
assert.equal(lateral(),3); // dos grupos + sombra dinámica del balón
now++;assert.equal(drawGrass(),p1);assert.equal(lateral(),3);
const antes=tp.cacheEstado();
for(let i=0;i<100;i++){now++;assert.equal(drawGrass(),p1);assert.equal(lateral(),3);}
const despues=tp.cacheEstado();assert.equal(despues.materialHits-antes.materialHits,100);assert.equal(despues.lateralesHits-antes.lateralesHits,200);assert.equal(despues.materialBuild,1);assert.equal(despues.lateralesBuild,2);
const prev=bitmaps.slice();c.setTransform(2.2,0,0,2.2,961,540);now++;assert.equal(drawGrass().repetition,'repeat');assert(lateral()>10);assert(prev.every(b=>b.closed));
now+=41;assert.equal(drawGrass().repetition,'no-repeat');assert.equal(lateral(),3);
tp.gol('rojo');now+=200;assert(lateral()>10);assert.equal(tp.cacheEstado().lateralesActivos,0);
now+=3500;lateral();now+=41;assert.equal(lateral(),3);
tp.ajustar({...opts,cacheCancha:false});assert.equal(drawGrass().repetition,'repeat');assert(lateral()>10);assert(bitmaps.every(b=>b.closed));
tp.ajustar(opts);now++;drawGrass();lateral();fail=true;now+=41;assert.equal(drawGrass().repetition,'repeat');assert(lateral()>10);assert.equal(tp.cacheEstado().materialFallos,1);assert.equal(tp.cacheEstado().lateralesFallos,1);
tp.ajustar(opts);fail=false;now++;drawGrass();lateral();now+=41;assert.equal(drawGrass().repetition,'no-repeat');assert.equal(lateral(),3);
c.canvas.width=1600;now++;assert.equal(drawGrass().repetition,'repeat');lateral();assert(bitmaps.every(b=>b.closed));
tp.ajustar(opts);c.canvas.width=1920;c.setTransform(-2.2,0,0,2.2,960,540);drawGrass();lateral();now+=41;assert.equal(drawGrass().repetition,'no-repeat');assert.equal(lateral(),3);
tp.ajustar({});assert(bitmaps.every(b=>b.closed));
console.log('OK: material T3A 100 reutilizaciones; dos grupos laterales 200 reutilizaciones en 100 dibujos. Operaciones de decorado de '+directo+' a 3 (incluida sombra del balón). Zoom, espejo, festejo, resize, desactivación y fallback.');

// Pista personalizada: dos rellenos distintos deben calentarse a la vez, no invalidarse mutuamente.
const pista={X:440,Y:230,exportar:()=>JSON.stringify({bg:{type:"hockey",width:370,height:210}})};
function drawPista(est=pista){
  const prev=c.styles.length;
  tp.fondo(c,{},()=>{for(let i=0;i<2;i++){c.fillStyle=original;c.strokeStyle="#e9cc6e";c.fill();}},est);
  return c.styles.slice(prev);
}
tp.ajustar({pisoFutsal:"cemento",cacheCancha:true});
c.setTransform(2.2,0,0,2.2,960,540);
let ps=drawPista();assert(ps.every(p=>p.repetition==="repeat"));assert.notEqual(ps[0],ps[1]);
now+=41;ps=drawPista();assert(ps.every(p=>p.repetition==="no-repeat"));assert.notEqual(ps[0],ps[1]);
const b0=tp.cacheEstado();assert.equal(b0.materialCapas,2);
for(let i=0;i<100;i++){now++;assert.deepEqual(drawPista(),ps);}
const b1=tp.cacheEstado();assert.equal(b1.materialHits-b0.materialHits,200);assert.equal(b1.materialBuild,b0.materialBuild);
const old=bitmaps.slice();c.setTransform(-.9,0,0,.9,960,540);now++;
assert(drawPista().every(p=>p.repetition==="repeat"));assert(old.every(b=>b.closed));
now+=41;assert(drawPista().every(p=>p.repetition==="no-repeat"));assert.equal(tp.cacheEstado().materialCapas,2);
tp.ajustar({pisoFutsal:"parquet",cacheCancha:true});now++;drawPista();now+=41;assert(drawPista().every(p=>p.repetition==="no-repeat"));
tp.ajustar({pisoFutsal:"cemento",cacheCancha:false});assert(bitmaps.every(b=>b.closed));assert(drawPista().every(p=>p.repetition==="repeat"));
tp.ajustar({pisoFutsal:"cemento",cacheCancha:true});now++;drawPista();now+=41;fail=true;assert(drawPista().every(p=>p.repetition==="repeat"));assert.equal(tp.cacheEstado().materialCapas,0);
console.log("OK: cemento y parquet, 200 reutilizaciones en 100 cuadros; zoom panorámico, espejo, ajuste y fallback.");

// Alpha 9: full-resolution 1:1 copies, preserving the current path and
// context state, with distinct slots and automatic fallback on failure.
tp.ajustar({...opts,blitCancha:true});fail=false;c.canvas.width=1920;
c.setTransform(2.2,0,0,2.2,960,540);
let clips=0,clipFail=false;const originalClip=c.clip;
c.clip=function(){clips++;if(clipFail)throw Error("clip unavailable");return originalClip.call(this);};
now++;drawGrass();now+=41;c.images=[];let prevStyles=c.styles.length;
const prevTransform={...c.m},prevSmoothing=c.imageSmoothingEnabled,prevAlpha=c.globalAlpha;
drawGrass();assert.equal(c.styles.length,prevStyles);assert.equal(c.images.length,1);
assert.deepEqual(c.images[0].slice(1),[0,0]);assert.equal(c.images[0][0].width,1920);
assert.equal(c.images[0][0].height,1080);assert.deepEqual(c.m,prevTransform);
assert.equal(c.imageSmoothingEnabled,prevSmoothing);assert.equal(c.globalAlpha,prevAlpha);
assert.equal(clips,1);const c0=tp.cacheEstado();
for(let i=0;i<100;i++){now++;c.images=[];drawGrass();assert.equal(c.images.length,1);}
assert.equal(tp.cacheEstado().blitHits-c0.blitHits,100);assert.equal(tp.cacheEstado().materialBuild,c0.materialBuild);
clipFail=true;now++;c.images=[];assert.equal(drawGrass().repetition,"no-repeat");
assert.equal(c.images.length,0);assert.deepEqual(c.m,prevTransform);
assert.equal(tp.cacheEstado().blitFallos,1);assert.equal(tp.cacheEstado().blitActivo,false);
clipFail=false;tp.ajustar({pisoFutsal:"cemento",cacheCancha:true,blitCancha:true});
c.setTransform(-2.2,0,0,2.2,960,540);drawPista();now+=41;c.images=[];
prevStyles=c.styles.length;drawPista();assert.equal(c.styles.length,prevStyles);
assert.equal(c.images.length,2);assert.notEqual(c.images[0][0],c.images[1][0]);
assert.deepEqual(c.m,{a:-2.2,b:0,c:0,d:2.2,e:960,f:540});
c.setTransform(.9,0,0,.9,960,540);drawPista();now+=41;c.images=[];
assert.equal(drawPista().length,2);assert.equal(c.images.length,0);
tp.ajustar({...opts,blitCancha:false});c.setTransform(2.2,0,0,2.2,960,540);
drawGrass();now+=41;c.images=[];assert.equal(drawGrass().repetition,"no-repeat");assert.equal(c.images.length,0);
console.log("OK: copia de material 100 reutilizaciones 1:1, recorte, estado restaurado, dos materiales, espejo, panorámica, desactivación y fallback.");
