"use strict";
const assert=require("node:assert/strict"),{crearCacheCanchaEstatica}=require("../cache-cancha-estatica");
let ahora=0,creadas=0,directos=0,cerradas=0,entrada=false;
function contexto(canvas){
  let t={a:2,b:0,c:0,d:2,e:960,f:540},dash=[],stack=[];
  const c={canvas,fillStyle:"#111",strokeStyle:"#fff",globalAlpha:1,globalCompositeOperation:"source-over",lineWidth:3,lineCap:"butt",lineJoin:"miter",filter:"none",shadowBlur:0,shadowOffsetX:0,shadowOffsetY:0,imageSmoothingEnabled:true,imageSmoothingQuality:"high",
    getTransform:()=>({...t}),setTransform(a,b,c,d,e,f){t={a,b,c,d,e,f};},resetTransform(){this.setTransform(1,0,0,1,0,0);},getLineDash:()=>dash.slice(),setLineDash(d){dash=d.slice();},
    save(){stack.push([t,dash,this.fillStyle,this.strokeStyle,this.imageSmoothingEnabled,this.imageSmoothingQuality]);},restore(){[t,dash,this.fillStyle,this.strokeStyle,this.imageSmoothingEnabled,this.imageSmoothingQuality]=stack.pop();},beginPath(){},moveTo(){},lineTo(){},fillRect(){},stroke(){},fill(){},clearRect(){},drawImage(...args){this.ultimo=args;}};
  return c;
}
const canvas={width:1920,height:1080,isConnected:true},c=contexto(canvas),dib={ctx:c,canvas},est={segmentos:[]};
const env={now:()=>ahora,entrada:()=>entrada,crear(w,h){creadas++;const l={width:w,height:h,getContext(){return contexto(l)},transferToImageBitmap(){return {width:w,height:h,close(){cerradas++;}}}};return l;}};
const cache=crearCacheCanchaEstatica(env);
function fondo(g,d,e){g.save();g.resetTransform();g.fillStyle="#555";g.fillRect(0,0,d.canvas.width,d.canvas.height);g.restore();g.fillStyle="#aaa";g.fillRect(-1000,-500,2000,1000);}
function segmentos(){this.ctx.beginPath();this.ctx.strokeStyle="#fff";this.ctx.moveTo(0,0);this.ctx.lineTo(3,4);this.ctx.stroke();}
const pintar=(bg=fondo,enabled=true)=>cache.dibujar(c,dib,"ctx",est,est,bg,segmentos,()=>directos++,enabled);
pintar();ahora=40;entrada=true;pintar();assert.equal(creadas,0);entrada=false;ahora=50;pintar();assert.equal(creadas,1);
pintar();assert.equal(cache.estado().canchaHits,1);assert.equal(c.ultimo[1],-192);assert.equal(c.getTransform().e,960);
c.setTransform(2,0,0,2,978,535);ahora=60;pintar();assert.equal(cache.estado().canchaMovil,1);assert.equal(c.ultimo[1],18-192);
const anteriores=directos;c.setTransform(2,0,0,2,978.25,535);pintar();assert.equal(directos,anteriores+1);
cache.invalidar();assert.equal(cerradas,1);assert.equal(cache.estado().canchaActiva,false);
function fallo(g){g.clearRect(0,0,10,10);}
pintar(fallo);ahora=100;pintar(fallo);assert.equal(cache.estado().canchaFallos,1);const prev=creadas;ahora=300;pintar(fallo);assert.equal(creadas,prev);assert(directos>=5);
pintar(fondo,false);assert.equal(cache.estado().canchaActiva,false);
console.log("OK: caché HD, movimiento entero, fallback subpíxel lejano, invalidación, prioridad de entrada y ruta nativa incompatible.");
let trazos=0;env.path=()=>({moveTo(){},lineTo(){}});c.stroke=p=>{if(p)trazos++;};
cache.segmentos(c,dib,"ctx",est,segmentos);cache.segmentos(c,dib,"ctx",est,segmentos);
assert.equal(trazos,2);assert.equal(cache.estado().segmentosVectoriales,2);
console.log("OK: reutilización vectorial a cualquier fracción de cámara.");

// CÁMARA CERCANA: fondo reutilizado a escala 1:1 en posiciones fraccionales,
 // segmentos nativos exactos y reanclaje al detenerse. No cambiar la matriz.
const cerca=crearCacheCanchaEstatica(env);
let nativas=0;
function segmentosCerca(){nativas++;this.ctx.beginPath();this.ctx.strokeStyle="#fff";this.ctx.moveTo(0,0);this.ctx.lineTo(10,0);this.ctx.stroke();}
const verCerca=()=>cerca.dibujar(c,dib,"ctx",est,est,fondo,segmentosCerca,()=>directos++,true,false,true);
c.setTransform(2,0,0,2,960,540);ahora=400;verCerca();ahora=440;verCerca();
assert.equal(cerca.estado().canchaBuild,1);
const dibAntes=cerca.estado().canchaHits;
c.setTransform(2,0,0,2,978.375,535.125);ahora=450;verCerca();
assert.equal(cerca.estado().canchaHits,dibAntes+1);assert.equal(cerca.estado().canchaSubpixel,1);
assert.deepEqual(c.ultimo.slice(1),[384-18.375,384+4.875,1920,1080,0,0,1920,1080]);
assert.equal(c.getTransform().e,978.375);assert.equal(c.getTransform().f,535.125);
assert.equal(cerca.estado().segmentosVectoriales,1);
ahora=580;verCerca();assert.equal(cerca.estado().canchaReanclajes,1);
ahora=581;verCerca();assert.equal(cerca.estado().canchaHits,dibAntes+2);
assert.equal(cerca.estado().canchaSubpixel,1);assert.equal(c.ultimo[1],384);
const construcciones=cerca.estado().canchaBuild;
for(let i=0;i<90;i++){ahora++;c.setTransform(2,0,0,2,978.375+i*0.6,535.125+i*.15);verCerca();}
assert.equal(cerca.estado().canchaBuild,construcciones);
assert(cerca.estado().canchaSubpixel>80);
console.log("OK: seguimiento fraccional de fondo HD, segmentos nativos, fase exacta al detenerse, sin reconstrucción por cada cuadro.");
