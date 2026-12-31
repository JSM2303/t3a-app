'use strict';
// Prueba funcional sin GPU: cuenta operaciones del decorado, no mide FPS.
const assert=require('node:assert/strict');
const {estadioSala,ESTADIO_BASE}=require('../estadio');
let now=100,scale=1,tx=960,ty=540,fail=false,bitmaps=[];
global.performance={now:()=>now};global.matchMedia=()=>({matches:false});
class Ctx{
 constructor(canvas){this.canvas=canvas;this.images=[];this.globalAlpha=1;this.globalCompositeOperation='source-over';this.filter='none';this.imageSmoothingEnabled=true;this.imageSmoothingQuality='low';}
 getTransform(){return {a:scale,b:0,c:0,d:scale,e:tx,f:ty,inverse:()=>({transformPoint:p=>({x:(p.x-tx)/scale,y:(p.y-ty)/scale})})};}
 drawImage(...args){assert(!args[0].closed);this.images.push(args);}
 createLinearGradient(){return {addColorStop(){}};}
 createRadialGradient(){return {addColorStop(){}};}
}
for(const f of ['clearRect','fillText','save','restore','scale','translate','rotate','beginPath','roundRect','fill','stroke','ellipse','arc','moveTo','lineTo','quadraticCurveTo','closePath','clip','fillRect','rect','setTransform','transform','setLineDash'])Ctx.prototype[f]=()=>{};
class Canvas{constructor(w=1,h=1){this.width=w;this.height=h;this.ctx=new Ctx(this);}getContext(){return this.ctx;}}
class Offscreen extends Canvas{transferToImageBitmap(){if(fail)throw Error('simulado');const b={width:this.width,height:this.height,closed:false,close(){this.closed=true;}};bitmaps.push(b);return b;}}
global.window={};global.document={createElement:()=>new Canvas()};global.OffscreenCanvas=Offscreen;
const N={juego:'game',estadio:'stadium',limiteX:'width',limiteY:'height',segmentos:'segments',tiempo:'time',golesRojo:'red',golesAzul:'blue',jugadores:'players'};
const state={game:{stadium:{width:400,height:200,segments:[]},time:0,red:0,blue:0},players:[]};
estadioSala(N,ESTADIO_BASE);const re=window.__RE,c=new Canvas(1920,1080).ctx;
const draw=()=>{c.images=[];c.globalAlpha=1;re.dibujar(c,state);assert.equal(re.estado().fallas,0);return c.images.length;};
re.mirar(state,1);
assert(draw()>1);now=130;assert.equal(draw(),1);
const first=bitmaps.at(-1);assert(first&&!first.closed);
now=131;assert.equal(draw(),1);assert.equal(c.images[0][0],first);assert.equal(re.cacheEstado().aciertos,1);
now=166;assert.equal(draw(),1);assert(first.closed);assert.notEqual(bitmaps.at(-1),first);
let before=re.cacheEstado().composiciones, hitsBefore=re.cacheEstado().aciertos;const geometriaAntes=re.cacheEstado();
for(let i=0;i<100;i++){now+=1;draw();}
const st=re.cacheEstado();assert.equal(st.vistasCalculadas,geometriaAntes.vistasCalculadas);assert.equal(st.franjasCalculadas,geometriaAntes.franjasCalculadas);assert.equal(st.vistasReutilizadas-geometriaAntes.vistasReutilizadas,100);assert.equal(st.franjasReutilizadas-geometriaAntes.franjasReutilizadas,100);assert(st.aciertos-hitsBefore>=90);assert(st.composiciones-before<10);assert.equal(st.aciertos-hitsBefore+st.composiciones-before,100);
const old=bitmaps.at(-1);tx+=10;now++;assert(draw()>1);assert(old.closed);assert(!re.cacheEstado().activo);
now+=25;assert.equal(draw(),1);assert(re.cacheEstado().activo);
const old2=bitmaps.at(-1);c.canvas.width=1600;now++;draw();assert(old2.closed);
now+=25;assert.equal(draw(),1);
const old3=bitmaps.at(-1);re.ajustar({cacheEstadio:false});assert(old3.closed);now+=25;assert(draw()>1);now+=25;assert(draw()>1);
re.ajustar({cacheEstadio:true});now++;draw();now+=25;assert.equal(draw(),1);
const old4=bitmaps.at(-1);scale=6;tx=800;ty=540;now++;draw();assert(old4.closed);assert(!re.cacheEstado().activo);
scale=1;now+=25;draw();now+=25;fail=true;assert(draw()>1);assert.equal(re.cacheEstado().fallos,1);assert(!re.cacheEstado().activo);
now+=40;assert(draw()>1);fail=false;re.ajustar({cacheEstadio:true});now++;draw();now+=25;assert.equal(draw(),1);
state.game.red=1;now++;re.mirar(state,1);assert.equal(draw(),1);assert.equal(re.cacheEstado().activo,true);
// 0.2.9: aplicar mismos ajustes/sonido preserva bitmap y geometría.
const vigente=c.images[0][0],antesSon=re.cacheEstado();
re.ajustar({cacheEstadio:true,sonVol:.33,chatLetra:20});
assert.equal(re.estado().aj.sonVol,.33);assert(!vigente.closed);assert(re.cacheEstado().activo);
draw();assert.equal(re.cacheEstado().vistasCalculadas,antesSon.vistasCalculadas);
console.log("OK: actualización de sonido sin liberar el fondo.");
// Close camera: screen-aligned strips, exact 1:1 source/destination,
 // no overlap; at least 30% of the otherwise transparent decoration omitted.
re.ajustar({franjasCercanas:true});scale=2.1;c.canvas.width=1920;tx=960;ty=540;now+=25;draw();now+=25;
assert(draw()>=2);const crop=re.cacheEstado();assert(crop.activo&&crop.pixelesEvitados>=30);
assert(crop.franjasCompactas);assert(crop.pixelesCache<crop.pixelesCacheCompleta*.72);
const rects=c.images.map(args=>{assert.equal(args.length,9);assert.deepEqual(args.slice(3,5),args.slice(7,9));assert(args[1]<=2&&args[2]<=2);assert(args[1]+args[3]<=args[0].width&&args[2]+args[4]<=args[0].height);return args.slice(5,9);});
const area=rects.reduce((sum,r)=>sum+r[2]*r[3],0);assert.equal(Math.round((1-area/(1920*1080))*100),crop.pixelesEvitados);
for(let i=0;i<rects.length;i++)for(let j=i+1;j<rects.length;j++){
 const [x,y,w,h]=rects[i],[u,v,a,b]=rects[j];assert(x+w<=u||u+a<=x||y+h<=v||v+b<=y);
}
console.log("Vista cercana: "+crop.pixelesEvitados+"% de píxeles transparentes omitidos (geometría simulada).");
// Desactivar únicamente franjas vuelve a la textura completa, mismo destino.
const compactBitmaps=c.images.map(a=>a[0]);
re.ajustar({franjasCercanas:false});assert(compactBitmaps.every(b=>b.closed));
now++;draw();now+=25;draw();
assert(!re.cacheEstado().franjasCompactas);assert.equal(re.cacheEstado().pixelesCache,1920*1080);assert(re.cacheEstado().recortesComposicion>0);
assert.deepEqual(c.images.map(a=>a.slice(5,9)),rects);
assert(c.images.every(a=>a[0]===c.images[0][0]));
// Fallo tras completar la primera franja: cerrar cualquier resultado parcial y volver a la textura completa.
re.ajustar({franjasCercanas:true});now++;draw();now+=25;
let llamadas=0;const transferir=Offscreen.prototype.transferToImageBitmap;
Offscreen.prototype.transferToImageBitmap=function(){if(++llamadas===2)throw Error("franja simulada");return transferir.call(this);};
const inicioFallo=bitmaps.length;draw();assert.equal(re.cacheEstado().fallosFranjas,1);assert(bitmaps.slice(inicioFallo).every(b=>b.closed));
Offscreen.prototype.transferToImageBitmap=transferir;
now++;draw();now+=25;draw();assert(re.cacheEstado().activo&&!re.cacheEstado().franjasCompactas);
re.ajustar({franjasCercanas:true});scale=-2.1;now++;draw();now+=25;draw();assert(re.cacheEstado().franjasCompactas);
assert.deepEqual(c.images.map(a=>a.slice(5,9)),rects);
re.ajustar({arenaT3A:false,estadio:'no'});assert.equal(draw(),0);assert(!re.cacheEstado().activo);
assert(bitmaps.every(b=>b.closed));
console.log('OK: caché panorámica, '+(st.aciertos-hitsBefore)+' reutilizaciones, '+(st.composiciones-before)+' composiciones nuevas en 100 dibujos; invalidación por cámara, tamaño y ajustes; fallback y liberación.');

// 0.2.7: en una vista con la cancha ocupando gran parte del lienzo, comprobar
// que se conservan exactamente las regiones de salida y no se cachea fuera de pantalla.
re.ajustar({arenaT3A:true,franjasCercanas:false,movimientoTribuna:false,lucesTribuna:true,bengalasTribuna:false,humoTribuna:false,chispasTribuna:false,recibimientoTribuna:false});
scale=3;tx=960;ty=540;c.canvas.width=1920;now+=10000;
draw();assert(!re.cacheEstado().activo); // completamente dentro
// desplazar apenas lo necesario para ver una franja exterior; los focos de gradas quedan fuera.
ty=620+20;now+=25;draw();now+=25;draw();
const nueva=re.cacheEstado();assert(nueva.activo&&nueva.recortesComposicion>0);
for(let i=0;i<12;i++){now+=34;draw();}
const final=re.cacheEstado();
assert(final.aciertos>=nueva.aciertos);assert(final.composicionesEvitadas>nueva.composicionesEvitadas);
console.log("OK: vista cercana conserva las franjas y evita reconstrucciones por efectos invisibles.");

// 0.2.9: un idle cancelado no debe instalar una arena de otra generación (A-B-A).
const idle=[];global.requestIdleCallback=fn=>idle.push(fn);
scale=1;ty=540;const previoEstilo=re.estado().estilo;
re.ajustar({arenaEstilo:"monumental"});draw();assert.equal(idle.length,1);
re.ajustar({arenaEstilo:"clasico"});draw();assert.equal(idle.length,2);
re.ajustar({arenaEstilo:"monumental"});draw();assert.equal(idle.length,3);
idle[0]();idle[1]();assert.equal(re.estado().estilo,previoEstilo);
idle[2]();assert.equal(re.estado().estilo,"monumental");
delete global.requestIdleCallback;
console.log("OK: A-B-A no instala una arena antigua ni cancela el trabajo vigente.");

// One-axis crop in a moving close camera. Compare the actual destination
// area of the same arena image; retain original scale and pixel phase.
const opcionesFPS={arenaT3A:true,arenaEstilo:"monumental",cacheEstadio:false,movimientoTribuna:false,lucesTribuna:false,bengalasTribuna:false,humoTribuna:false,chispasTribuna:false,recibimientoTribuna:false,publicidadTribuna:false};
re.ajustar({...opcionesFPS,dibujoOptimizado:false});
scale=5;tx=2300;ty=540;c.canvas.width=1920;c.canvas.height=1080;now+=10000;
draw();const normal=c.images.filter(a=>a.length===9).at(-1);assert(normal);
const cuenta=re.cacheEstado();
re.ajustar({...opcionesFPS,dibujoOptimizado:true});now++;draw();
const rec=re.cacheEstado();assert(rec.inversionesEvitadas>cuenta.inversionesEvitadas);assert(rec.recortesDirectos>cuenta.recortesDirectos);
assert(rec.pixelesDirectosEvitados>cuenta.pixelesDirectosEvitados);
const cortada=c.images.filter(a=>a.length===9&&a[0]===normal[0]).at(-1);
assert(cortada);assert(cortada[7]*cortada[8]<normal[7]*normal[8]);
assert(Math.abs(cortada[3]/cortada[7]-normal[3]/normal[7])<1e-9);
assert(Math.abs(cortada[4]/cortada[8]-normal[4]/normal[8])<1e-9);
scale=-5;tx=-380;now++;draw();assert(re.cacheEstado().inversionesEvitadas>rec.inversionesEvitadas);
console.log("OK: recorte de área transparente en cámara cercana, misma escala del bitmap y cámara espejada.");

// Comparación A/B con configuración pública (franjasCercanas=false):
// dos cámaras estables y una cámara en traslación.
const cfg={arenaT3A:true,arenaEstilo:"concreto",cacheEstadio:true,franjasCercanas:false,movimientoTribuna:true,lucesTribuna:true,bengalasTribuna:true,humoTribuna:true,chispasTribuna:true,recibimientoTribuna:false,publicidadTribuna:true};
for(const esc of [1.65,2.1]){
  re.ajustar({...cfg,dibujoOptimizado:false});
  scale=esc;tx=960;ty=540;now+=10000;draw();now+=35;draw();
  const normal=re.cacheEstado();
  re.ajustar({...cfg,dibujoOptimizado:true});now+=100;draw();now+=35;
  const inicio=re.cacheEstado();draw();const opt=re.cacheEstado();
  assert(opt.activo&&opt.franjasCompactas&&opt.bandasRecortadas>inicio.bandasRecortadas);
  assert(opt.pixelesCache<normal.pixelesCache);
  assert.equal(opt.pixelesTransferidos-inicio.pixelesTransferidos,opt.pixelesCache);
  const ahorro=Math.round(100*(1-opt.pixelesCache/normal.pixelesCache));
  console.log("OK: escala "+esc+", "+ahorro+"% menos píxeles por recomposición (simulado).");
}
const previo=re.cacheEstado();
for(let i=0;i<120;i++){tx=960+i*.5;now++;draw();}
assert.equal(re.cacheEstado().franjasCalculadas,previo.franjasCalculadas);
assert.equal(re.cacheEstado().transferencias,previo.transferencias);
console.log("OK: cámara móvil, 120 cuadros sin reservar franjas ni transferir bitmaps de pantalla.");
