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
class Offscreen extends Canvas{transferToImageBitmap(){if(fail)throw Error('simulado');const b={width:this.width,height:this.height,mosaico:this.ctx.imageSmoothingEnabled===false,closed:false,close(){this.closed=true;}};bitmaps.push(b);return b;}}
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
// 0.2.9: ningún ajuste ajeno al material/decorado debe invalidar texturas.
const cal=tp.cacheEstado(),vivas=bitmaps.filter(b=>!b.closed);
for(let i=0;i<20;i++){tp.ajustar({...opts,chatLetra:i});now++;assert.equal(drawGrass(),p1);assert.equal(lateral(),3);}
assert(vivas.every(b=>!b.closed));assert.equal(tp.cacheEstado().materialBuild,cal.materialBuild);assert.equal(tp.cacheEstado().lateralesBuild,cal.lateralesBuild);
console.log("OK: 20 actualizaciones no gráficas sin reconstrucciones de cancha ni laterales.");
const prev=bitmaps.slice();c.setTransform(2.2,0,0,2.2,961,540);now++;assert.equal(drawGrass().repetition,'repeat');assert(lateral()>10);assert(prev.every(b=>b.closed));
now+=41;assert.equal(drawGrass().repetition,'no-repeat');assert.equal(lateral(),3);
tp.gol('rojo');now+=200;assert(lateral()>10);assert.equal(tp.cacheEstado().lateralesActivos,0);
now+=3500;lateral();now+=41;assert.equal(lateral(),3);
tp.ajustar({...opts,cacheCancha:false});assert.equal(drawGrass().repetition,'repeat');assert(lateral()>10);assert(bitmaps.filter(b=>!b.mosaico).every(b=>b.closed));
tp.ajustar(opts);now++;drawGrass();lateral();fail=true;now+=41;assert.equal(drawGrass().repetition,'repeat');assert(lateral()>10);assert.equal(tp.cacheEstado().materialFallos,1);assert.equal(tp.cacheEstado().lateralesFallos,1);
tp.ajustar(opts);fail=false;now++;drawGrass();lateral();now+=41;assert.equal(drawGrass().repetition,'no-repeat');assert.equal(lateral(),3);
c.canvas.width=1600;now++;assert.equal(drawGrass().repetition,'repeat');lateral();assert(bitmaps.filter(b=>!b.mosaico).every(b=>b.closed));
tp.ajustar(opts);c.canvas.width=1920;c.setTransform(-2.2,0,0,2.2,960,540);drawGrass();lateral();now+=41;assert.equal(drawGrass().repetition,'no-repeat');assert.equal(lateral(),3);
tp.ajustar({});assert(bitmaps.filter(b=>!b.mosaico).every(b=>b.closed));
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
tp.ajustar({pisoFutsal:"cemento",cacheCancha:false});assert(bitmaps.filter(b=>!b.mosaico).every(b=>b.closed));assert(drawPista().every(p=>p.repetition==="repeat"));
tp.ajustar({pisoFutsal:"cemento",cacheCancha:true});now++;drawPista();now+=41;fail=true;assert(drawPista().every(p=>p.repetition==="repeat"));assert.equal(tp.cacheEstado().materialCapas,0);
console.log("OK: cemento y parquet, 200 reutilizaciones en 100 cuadros; zoom panorámico, espejo, ajuste y fallback.");

// Alpha 10: old configuration cannot enable the discarded full-screen blit.
tp.ajustar({...opts,blitCancha:true});fail=false;c.canvas.width=1920;
c.setTransform(2.2,0,0,2.2,960,540);
drawGrass();now+=41;c.images=[];const estable=drawGrass();assert.equal(estable.repetition,"no-repeat");
const pre=tp.cacheEstado();
for(let i=0;i<100;i++){now++;assert.equal(drawGrass(),estable);}
assert.equal(c.images.length,0);
assert.equal(tp.cacheEstado().origenHits-pre.origenHits,100);
assert.equal(tp.cacheEstado().origenConsultas,pre.origenConsultas);
tp.ajustar({...opts,pastoFranjas:"horizontal"});
drawGrass();now+=41;assert.notEqual(drawGrass(),estable);
assert(tp.cacheEstado().origenConsultas>pre.origenConsultas);

tp.ajustar({...opts,medirDibujo:true});c.setTransform(2.2,0,0,2.2,960,540);
for(let i=0;i<64;i++){
  tp.perfilInicio(true);now+=1;
  tp.fondo(c,{},()=>{now+=2;},gs);
  const t=tp.perfilMarca();now+=3;tp.perfilFin("estadio",t);now++;tp.perfilCierre();
}
let perf=tp.perfilEstado();assert.equal(perf.grupos.cercana.n,2);
assert.equal(perf.grupos.cercana.capas.fondo.prom,2);
assert.equal(perf.grupos.cercana.capas.estadio.prom,3);
assert.equal(perf.grupos.cercana.capas.otros.prom,2);
assert.equal(perf.grupos.cercana.p95,7);
for(const [esc,grupo] of [[1.3,"intermedia"],[.8,"lejana"]]){
  c.setTransform(esc,0,0,esc,960,540);
  for(let i=0;i<32;i++){tp.perfilInicio(true);tp.fondo(c,{},()=>{now++;},gs);tp.perfilCierre();}
  assert.equal(tp.perfilEstado().grupos[grupo].n,1);
}
tp.ajustar({...opts,medirDibujo:false});tp.perfilInicio(true);assert.equal(tp.perfilMarca(),null);
assert.equal(tp.perfilEstado().grupos.cercana.n,2);
tp.ajustar({...opts,medirDibujo:true});assert.deepEqual(tp.perfilEstado().grupos,{});
console.log("OK: ruta de copia retirada incluso con configuración antigua; 100 reutilizaciones exactas del patrón; diagnóstico muestreado, tres cámaras, resto y reinicio.");
const {presentar}=require("../monitor");
const filas=presentar({perfilCapas:perf},{}).rendimiento;
assert(filas.some(([k,v])=>k==="cercana · Fondo / material"&&v==="2.000 / 2.000 ms"));
assert(filas.some(([k,v])=>k==="Perfil por capas"&&v.includes("1 de 32")));
console.log("OK: el monitor publica los resultados del perfil por cámara y capa.");

// A/B: sólo la vista cercana de césped usa el patrón original, no realiza blit ni altera laterales.
tp.ajustar({...opts,materialCercanoOrigen:true});
c.setTransform(2.2,0,0,2.2,960,540);
const cercaBase=tp.cacheEstado();let mosaicoCerca=null;
for(let i=0;i<100;i++){now++;c.images=[];const p=drawGrass();assert.equal(p.repetition,"repeat");assert.equal(c.images.length,0);
 assert(p.tile.mosaico);assert(p.tile.width<=1024&&p.tile.height<=1024);
 if(mosaicoCerca)assert.equal(p.tile,mosaicoCerca);else mosaicoCerca=p.tile;
}
assert.equal(tp.cacheEstado().mosaicosInmutables-cercaBase.mosaicosInmutables,1);
assert.equal(tp.cacheEstado().materialBuild,cercaBase.materialBuild);assert.equal(tp.cacheEstado().origenCercano-cercaBase.origenCercano,100);
lateral();now+=41;assert.equal(lateral(),3);
c.setTransform(1.8,0,0,1.8,960,540);now++;assert(!drawGrass().tile.mosaico);now+=41;assert.equal(drawGrass().repetition,"no-repeat");
tp.ajustar({...opts,materialCercanoOrigen:false});c.setTransform(2.2,0,0,2.2,960,540);now++;drawGrass();now+=41;assert.equal(drawGrass().repetition,"no-repeat");
console.log("OK: A/B del patrón sólo en césped cercano, caché lateral conservada, cámara media y ruta normal sin cambios.");

// Alpha 13: red inmóvil + decorado en una superficie por arco cercano.
tp.ajustar({...opts,redT3A:true,cacheArcosCercanos:false,materialCercanoOrigen:true});
c.setTransform(2.2,0,0,2.2,960,540);
s.g.f.ds[0].p={x:0,y:0};now+=4000;
lateral();now+=41;assert.equal(lateral(),5);
tp.ajustar({...opts,redT3A:true,cacheArcosCercanos:true,materialCercanoOrigen:true});
lateral();now+=41;assert.equal(lateral(),3);
const unidos=tp.cacheEstado();assert.equal(unidos.arcosUnidosActivos,2);
for(let i=0;i<100;i++){now++;assert.equal(lateral(),3);}
assert.equal(tp.cacheEstado().arcosUnidosHits-unidos.arcosUnidosHits,200);
assert.equal(tp.cacheEstado().arcosUnidosBuild,unidos.arcosUnidosBuild);
// Presión del balón: un arco permanece unido, el otro se dibuja dinámicamente.
s.g.f.ds[0].p={x:375,y:0};now++;lateral();const pres=tp.cacheEstado();
assert.equal(pres.arcosUnidosHits-unidos.arcosUnidosHits,201);
now++;lateral();assert.equal(tp.cacheEstado().arcosUnidosHits-pres.arcosUnidosHits,1);
s.g.f.ds[0].p={x:0,y:0};now++;assert.equal(lateral(),3);
tp.gol('rojo');now+=200;assert(lateral()>10);assert.equal(tp.cacheEstado().arcosUnidosActivos,0);
// No afecta cámaras intermedia/lejana, ni uso de bitmap si falla composición.
now+=4000;c.setTransform(1.3,0,0,1.3,960,540);lateral();now+=41;assert.equal(lateral(),5);assert.equal(tp.cacheEstado().arcosUnidosActivos,0);
c.setTransform(-2.2,0,0,2.2,960,540);lateral();now+=41;assert.equal(lateral(),3);assert.equal(tp.cacheEstado().arcosUnidosActivos,2);
c.setTransform(2.2,0,0,2.2,960,540);lateral();now+=41;fail=true;
assert(lateral()>10);assert.equal(tp.cacheEstado().arcosUnidosActivos,0);assert(bitmaps.filter(b=>!b.mosaico).every(b=>b.closed));
fail=false;tp.ajustar({...opts,redT3A:true,cacheArcosCercanos:false});lateral();now+=41;assert.equal(lateral(),5);
console.log("OK: arcos cercanos de 5 a 3 draws incluyendo sombra, 200 reutilizaciones, presión, festejo, espejo, cámara media y fallback.");

// 0.2.7: un fallo del mosaico no desactiva el pasto ni cambia la ruta de origen.
tp.ajustar({...opts,materialCercanoOrigen:true,pastoFranjas:"no",pastoEstilo:"sintetico"});
c.setTransform(2.2,0,0,2.2,960,540);fail=true;
let fallosAntes=tp.cacheEstado().mosaicosFallos;
let pFallback=drawGrass();assert.equal(pFallback.repetition,"repeat");assert(!pFallback.tile.mosaico);
assert.equal(tp.cacheEstado().mosaicosFallos,fallosAntes+1);
fail=false;for(let i=0;i<20;i++){now++;assert.equal(drawGrass(),pFallback);}
assert.equal(tp.cacheEstado().mosaicosFallos,fallosAntes+1);
// Fallback también si el contexto no admite ImageBitmap como origen de patrón.
tp.ajustar({...opts,materialCercanoOrigen:true,pastoFranjas:"horizontal",pastoEstilo:"sintetico"});
const patronReal=c.createPattern;c.createPattern=function(tile,...args){if(tile.mosaico)throw Error("origen simulado");return patronReal.call(this,tile,...args);};
fallosAntes=tp.cacheEstado().mosaicosFallos;pFallback=drawGrass();assert.equal(pFallback.repetition,"repeat");assert(!pFallback.tile.mosaico);
assert.equal(tp.cacheEstado().mosaicosFallos,fallosAntes+1);c.createPattern=patronReal;
console.log("OK: mosaico inmutable cercano, una construcción, 100 usos, sin copia de pantalla; dos fallbacks sin perder patrón.");

// Cambiar exclusivamente el césped no invalida las superficies de arcos.
tp.ajustar(opts);now+=41;drawGrass();lateral();now+=41;drawGrass();assert.equal(lateral(),3);
const lateralPrev=tp.cacheEstado().lateralesBuild;
tp.ajustar({...opts,pastoEstilo:"sintetico"});now++;drawGrass();assert.equal(lateral(),3);now+=41;drawGrass();assert.equal(lateral(),3);
assert.equal(tp.cacheEstado().lateralesBuild,lateralPrev);
console.log("OK: invalidación selectiva de material, laterales intactos.");

// 0.3.2: movimiento continuo de cámara cercana no reconstruye el decorado.
{
  tp.ajustar({pisoFutsal:"cemento",cacheCancha:true,camaraCercanaRapida:true});
  c.setTransform(2.2,0,0,2.2,960,540);now+=4000;
  const antes=tp.cacheEstado();
  for(let i=0;i<50;i++){c.setTransform(2.2,0,0,2.2,960+i,540);now++;assert(drawPista().every(p=>p.repetition==="repeat"));}
  assert.equal(tp.cacheEstado().materialBuild,antes.materialBuild);
  assert.equal(tp.cacheEstado().pistaCercanaDirecta-antes.pistaCercanaDirecta,100);
  tp.ajustar({...opts,camaraCercanaRapida:true,cacheArcosCercanos:false});
  c.setTransform(2.2,0,0,2.2,960,540);now+=4000;lateral();now+=41;assert.equal(lateral(),3);
  const base=tp.cacheEstado();
  for(let i=0;i<50;i++){c.setTransform(2.2,0,0,2.2,960+i%7,540+i%3);now++;assert.equal(lateral(),3);}
  assert.equal(tp.cacheEstado().lateralesBuild,base.lateralesBuild);
  assert.equal(tp.cacheEstado().lateralesCercanosHits-base.lateralesCercanosHits,100);
  c.setTransform(2.2,0,0,2.2,-3500,540);now++;lateral();
  assert(tp.cacheEstado().lateralesCercanosOmitidos>base.lateralesCercanosOmitidos);
  console.log("OK: cemento directo, laterales reutilizados al seguir la cámara y omisión fuera de vista.");
}

// Competitivo FPS: moving close camera doesn't rebuild screen-material keys.
fail=false;tp.ajustar({pisoFutsal:"cemento",cacheCancha:true,camaraCercanaRapida:true,materialCercanoOrigen:true,dibujoOptimizado:true});
c.canvas.width=1920;c.canvas.height=1080;c.setTransform(3,0,0,3,960,540);
const nuevos=drawPista(), primeros=tp.cacheEstado();
assert(nuevos.every(p=>p.repetition==="repeat"&&p.tile.mosaico));
for(let i=0;i<100;i++){now++;c.setTransform(3,0,0,3,960+i*.33,540+i*.15);assert.deepEqual(drawPista(),nuevos);}
const ultimos=tp.cacheEstado();
assert.equal(ultimos.materialCercaSinClave-primeros.materialCercaSinClave,100);
assert.equal(ultimos.materialBuild,primeros.materialBuild);
assert.equal(ultimos.origenConsultas,primeros.origenConsultas);
assert.equal(ultimos.origenHits-primeros.origenHits,200);
tp.ajustar({pisoFutsal:"cemento",cacheCancha:true,camaraCercanaRapida:true,materialCercanoOrigen:true,dibujoOptimizado:false});
const normales=drawPista();assert(normales.every(p=>p.repetition==="repeat"&&!p.tile.mosaico));
assert.equal(tp.cacheEstado().materialCercaSinClave,ultimos.materialCercaSinClave);
console.log("OK: 100 traslaciones cercanas, dos patrones inmutables reutilizados, ruta A/B original disponible.");

// 0.3.3: cemento y parquet reutilizan sus dos mosaicos con cualquier zoom.
// Incluye cámara quieta y desplazada, así como mapa protegido con detección por color.
for(const modo of ["cemento","parquet"]){
  tp.ajustar({pisoFutsal:modo,cacheCancha:true,camaraCercanaRapida:true,materialCercanoOrigen:true,dibujoOptimizado:true});
  for(const esc of [.8,1.3,2.2,3]){
    c.setTransform(esc,0,0,esc,960,540);
    const patrones=drawPista(),base=tp.cacheEstado();
    assert(patrones.every(p=>p.repetition==="repeat"&&p.tile.mosaico));
    assert.notEqual(patrones[0],patrones[1]);
    for(let i=0;i<120;i++){
      now+=2;
      if(i>=60)c.setTransform(esc,0,0,esc,960+i*.2,540+i*.1);
      assert.deepEqual(drawPista(),patrones);
    }
    const fin=tp.cacheEstado();
    assert.equal(fin.materialBuild,base.materialBuild);
    assert.equal(fin.materialCapas,0);
    assert.equal(fin.origenConsultas,base.origenConsultas);
    assert.equal(fin.origenHits-base.origenHits,240);
  }
}
const protegido={X:440,Y:230,exportar(){throw Error("protegido");}};
c.setTransform(.8,0,0,.8,960,540);
const protegidos=drawPista(protegido),baseProtegido=tp.cacheEstado();
assert(protegidos.every(p=>p.repetition==="repeat"&&p.tile.mosaico));
now+=50;assert.deepEqual(drawPista(protegido),protegidos);
assert.equal(tp.cacheEstado().materialBuild,baseProtegido.materialBuild);
// Al volver a césped de lejos, se conserva su ruta habitual.
tp.ajustar({...opts,camaraCercanaRapida:true,materialCercanoOrigen:true,dibujoOptimizado:true});
c.setTransform(1.8,0,0,1.8,960,540);drawGrass();now+=41;assert.equal(drawGrass().repetition,"no-repeat");
// Cámara lejana sigue reutilizando laterales mientras se desplaza. Con 14
// jugadores, no reexportar ni reconstruir la geometría si la red está desactivada.
let exportaciones=0;
const futsal={...gs,exportar(){exportaciones++;return gs.exportar();}};
const jugadores=Array.from({length:14},(_,id)=>({id,d:{p:{x:id*12-84,y:id%2?20:-20},r:15}}));
const partido={...s,g:{...s.g,est:futsal},js:jugadores};
tp.ajustar({...opts,redT3A:false,camaraCercanaRapida:true,dibujoOptimizado:true});
c.setTransform(.8,0,0,.8,960,540);now+=4000;
tp.preparar(partido);tp.dibujar(c,partido);now+=41;tp.preparar(partido);tp.dibujar(c,partido);
const lateralesBase=tp.cacheEstado();
assert.equal(lateralesBase.lateralesActivos,2);
for(let i=0;i<120;i++){
  now+=2;c.setTransform(.8,0,0,.8,960+i*.1,540);
  tp.preparar(partido);tp.dibujar(c,partido);
}
assert.equal(exportaciones,1);
assert.equal(tp.cacheEstado().lateralesBuild,lateralesBase.lateralesBuild);
assert.equal(tp.cacheEstado().lateralesCercanosHits-lateralesBase.lateralesCercanosHits,240);
assert(!tp.estado().desactivada);
console.log("OK 0.3.3: 960 cuadros de pista en cuatro zooms, mapa protegido, cámara fija/móvil, decorado lejano y una exportación con 14 jugadores.");

// Césped opcional futsal: el mismo mosaico se reutiliza para ambos paths;
// no depende de la opción de césped de los mapas normales.
tp.ajustar({pastoRealista:false,pisoFutsal:"cesped",cacheCancha:true,camaraCercanaRapida:true,materialCercanoOrigen:true,dibujoOptimizado:true});
for(const est of [pista,protegido])for(const esc of [.8,1.8,3]){
  c.setTransform(esc,0,0,esc,960,540);
  const patrones=drawPista(est),antes=tp.cacheEstado();
  assert(patrones.every(p=>p.repetition==="repeat"&&p.tile.mosaico));
  assert.equal(patrones[0],patrones[1]);
  for(let i=0;i<100;i++){
    now++;c.setTransform(esc,0,0,esc,960+i*.5,540+i*.1);
    assert.deepEqual(drawPista(est),patrones);
  }
  assert.equal(tp.cacheEstado().materialBuild,antes.materialBuild);
  assert.equal(tp.cacheEstado().materialCapas,0);
}
tp.ajustar({pastoRealista:false,pisoFutsal:"original"});
assert(drawPista().every(p=>p===original));
assert.equal(drawGrass(),original);
console.log("OK: césped futsal opcional, 600 dibujos en tres escalas y mapa protegido, sin copiar pantalla; restauración original.");
