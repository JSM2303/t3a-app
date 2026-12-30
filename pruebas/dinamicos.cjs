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
let transforms=0;
Context.prototype.translate=function(){transforms++;};
Context.prototype.scale=function(){transforms++;};
const jugador={id:1,d:{p:{x:0,y:0},r:15}};
s.js=[jugador];
tp.ajustar({pisadas:true,relieveFichas:true,pelota:"3d"});
tp.local(s);
now+=100;jugador.d.p.x=12;tp.local(s);
c.images=[];tp.dibujar(c,s);
assert.equal(c.images.length,1);
const [im,sx,sy,sw,sh,dx,dy,dw,dh]=c.images[0];
assert(sw*sh<im.width*im.height/20);
assert(sx>=0&&sy>=0&&sx+sw<=im.width&&sy+sh<=im.height);
assert(Math.abs(dw/sw-740/im.width)<1e-8);
assert(Math.abs(dh/sh-420/im.height)<1e-8);
assert(Math.abs(dx-(sx*740/im.width-370))<1e-8);
assert(Math.abs(dy-(sy*420/im.height-210))<1e-8);
now++;c.images=[];tp.dibujar(c,s);assert.deepEqual(c.images[0],[im,sx,sy,sw,sh,dx,dy,dw,dh]);
c.setTransform(2.2,0,0,2.2,8000,8000);c.images=[];tp.dibujar(c,s);assert.equal(c.images.length,0);
c.setTransform(-2.2,0,0,2.2,960,540);
c.images=[];tp.arriba(c,s,{});assert.equal(c.images.length,1);
const espejo=c.images[0][0],t0=transforms;
for(let i=0;i<100;i++){c.images=[];tp.arriba(c,s,{});assert.equal(c.images[0][0],espejo);}
assert.equal(transforms,t0);
c.setTransform(2.2,0,0,2.2,960,540);c.images=[];tp.arriba(c,s,{});
assert.notEqual(c.images[0][0],espejo);
now+=2700;tp.local(s);c.images=[];tp.dibujar(c,s);assert.equal(c.images.length,0);
console.log("OK: huellas recortadas de "+im.width+"×"+im.height+" a "+sw+"×"+sh+" sin cambiar escala; descarte fuera de cámara y caducidad; 100 relieves espejados sin transformaciones por jugador.");
