const assert=require('node:assert/strict');
const {presentacionSala}=require('../presentacion');
let tiempo=0,creados=[],patrones=[],limpiezas=0;
global.performance={now:()=>tiempo};global.window={};
global.DOMMatrix=class{translate(){return this;}scale(){return this;}};
class Context{
  constructor(canvas){this.canvas=canvas;this.fillStyle={nativo:true};this.strokeStyle="#C7E6BD";this.stack=[];this.images=[];this.rellenos=[];}
  save(){this.stack.push({fillStyle:this.fillStyle,strokeStyle:this.strokeStyle});}
  restore(){Object.assign(this,this.stack.pop());}
  fill(){this.rellenos.push(this.fillStyle);}
  fillText(){}
  drawImage(...a){this.images.push(a);}
  getTransform(){return {a:1,b:0,c:0,d:1,e:0,f:0};}
  createImageData(w,h){return {data:new Uint8ClampedArray(w*h*4)};}
  putImageData(){}
  createPattern(tile){const p={tile,setTransform(){}};patrones.push(p);return p;}
  clearRect(){limpiezas++;}
  setTransform(){}fillRect(){}beginPath(){}moveTo(){}quadraticCurveTo(){}stroke(){}translate(){}rotate(){}ellipse(){}
}
class Canvas{constructor(){this.width=this.height=1;this.ct=new Context(this);creados.push(this);}getContext(){return this.ct;}}
global.CanvasRenderingContext2D=Context;global.document={createElement:()=>new Canvas()};
const N={juego:'g',estadio:'est',limiteX:'X',limiteY:'Y',exportar:'exportar',jugadores:'js',disco:'d',pos:'p',radio:'r',fisica:'f',discos:'ds',id:'id',nombre:'n',equipo:'eq',kitEquipo:'i',golesRojo:'r',golesAzul:'a'};
const gs={X:400,Y:200,exportar:()=>JSON.stringify({bg:{type:'grass',width:360,height:180}})};
const ps={X:400,Y:200,exportar:()=>JSON.stringify({bg:{type:'hockey',width:360,height:180}})};
presentacionSala(N);const tp=window.__TP,c=new Canvas().ct;
const dib={};const native={nativo:true};
function grass(){c.strokeStyle="#C7E6BD";c.fillStyle=native;c.fill();}
function pista(){c.strokeStyle="#E9CC6E";c.fillStyle=native;c.fill();c.fill();}
const opts={pastoRealista:true,pastoEstilo:'natural',pastoFranjas:'vertical',pisoFutsal:'cemento'};
tp.ajustar(opts);tp.fondo(c,dib,grass,gs);const vertical=c.rellenos.at(-1);assert(vertical.tile);assert.equal(vertical.tile.height,512);assert.notEqual(vertical.tile.width,512);
tp.fondo(c,dib,grass,gs);assert.equal(c.rellenos.at(-1),vertical);
tp.ajustar({...opts,pastoFranjas:'horizontal',pastoEstilo:'sintetico'});tp.fondo(c,dib,grass,gs);const horiz=c.rellenos.at(-1);assert.equal(horiz.tile.width,512);assert.notEqual(horiz.tile.height,512);
tp.ajustar({...opts,pastoFranjas:'no'});tp.fondo(c,dib,grass,gs);assert.equal(c.rellenos.at(-1).tile.width,512);assert.equal(c.rellenos.at(-1).tile.height,512);
tp.fondo(c,dib,pista,ps);assert(c.rellenos.at(-1).tile);assert.notEqual(c.rellenos.at(-1),c.rellenos.at(-2));
tp.ajustar({...opts,pisoFutsal:'parquet'});tp.fondo(c,dib,pista,ps);assert(c.rellenos.at(-1).tile);assert.notEqual(c.rellenos.at(-1),c.rellenos.at(-2));
tp.ajustar({...opts,calidadCancha:"baja"});tp.fondo(c,dib,grass,gs);assert.equal(c.rellenos.at(-1).tile.height,256);
tp.fondo(c,dib,pista,ps);assert.equal(c.rellenos.at(-1).tile.width,128);
tp.ajustar({...opts,calidadCancha:"media"});tp.fondo(c,dib,grass,gs);assert.equal(c.rellenos.at(-1).tile.height,384);
tp.ajustar({pastoRealista:false,pisoFutsal:'original'});tp.fondo(c,dib,grass,gs);assert.equal(c.rellenos.at(-1),native);
tp.fondo(c,dib,pista,ps);assert.equal(c.rellenos.at(-1),native);
// Mapas que no tienen superficie nativa nunca se sustituyen.
tp.ajustar(opts);tp.fondo(c,dib,grass,{X:400,Y:200,exportar:()=>JSON.stringify({bg:{type:'none'}})});assert.equal(c.rellenos.at(-1),native);
tp.ajustar({pisadas:true});const pelota={p:{x:100,y:100},r:6},jug={id:1,n:'JSM',eq:{i:1},d:{p:{x:0,y:0},r:15}};
const s={g:{est:gs,r:0,a:0,f:{ds:[pelota]}},js:[jug]};tp.observar(s);tiempo=100;jug.d.p.x=10;tp.observar(s);assert.equal(tp.estado().pisadas,1);tp.dibujar(c,s);assert.equal(c.images.length,1);const veces=limpiezas;tiempo=120;tp.dibujar(c,s);assert.equal(c.images.length,2);assert.equal(limpiezas,veces);
tiempo=200;jug.d.p.x=140;tp.observar(s);assert.equal(tp.estado().pisadas,1); // teleport
tiempo=3000;tp.observar(s);assert.equal(tp.estado().pisadas,0);
for(let i=0;i<100;i++){tiempo+=90;jug.d.p.x+=i%2?10:-10;tp.observar(s);}
assert(tp.estado().pisadas<=64);tp.ajustar({pisadas:false});assert.equal(tp.estado().pisadas,0);const n=c.images.length;tp.dibujar(c,s);assert.equal(c.images.length,n);
console.log('OK: césped natural/sintético, tres franjas, cemento/parquet, protección del mapa, pisadas acotadas, desvanecimiento y caché.');
