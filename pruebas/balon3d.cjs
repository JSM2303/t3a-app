const assert=require('node:assert/strict'),fs=require('fs'),vm=require('vm');
const s=fs.readFileSync(require('path').join(__dirname,'../capa_sala.js'),'utf8');
let created=0,queue=[],renders=0,readbacks=0;
class Canvas{
  constructor(){created++;this.width=this.height=96;this.g=new Ctx();}
  getContext(){return this.g;}
}
class Ctx{
  fillRect(){} drawImage(){renders++;} beginPath(){} arc(){} fill(){} save(){} clip(){} restore(){} lineTo(){} moveTo(){} closePath(){} stroke(){} translate(){} rotate(){}
  getImageData(){readbacks++;const data=new Uint8ClampedArray(96*96*4);for(let y=0;y<96;y++)for(let x=0;x<96;x++){let i=(y*96+x)*4;data[i]=x*2;data[i+1]=y*2;data[i+2]=100;data[i+3]=255;}return {data};}
  createImageData(w,h){return{data:new Uint8ClampedArray(w*h*4)};} putImageData(i){this.data=i.data;}
}
class Img{set src(v){this.onload();}}
const ctx=vm.createContext({aj:{pelota:'3d',pelColor:'#ffffff',pelColor2:'#000000',borde:2},document:{createElement:()=>new Canvas()},Image:Img,requestIdleCallback:f=>queue.push(f),dibujandoAparte:false,pos:d=>d.p,N:{radio:'r'}});
vm.runInContext(s.slice(s.indexOf('let dibujoPelota ='),s.indexOf('// arriba de todo: el aro'))+';globalThis.prueba={prepararEsfera,pintarPelota,esfera:()=>esfera,roll:()=>roll};',ctx);
const p=ctx.prueba;p.prepararEsfera();assert.equal(p.esfera(),null);while(queue.length)queue.shift()();
assert.equal(p.esfera().length,24);assert.equal(p.esfera()[0].g.data[3],0);
const center=4*(48*96+48);assert.equal(p.esfera()[0].g.data[center+3],255);assert.notEqual(p.esfera()[0].g.data[center],p.esfera()[6].g.data[center]);
const c=new Ctx(),b={p:{x:0,y:0},r:10};p.pintarPelota(c,b);const iniciales=created,reads=readbacks;
for(let i=0;i<120;i++){b.p.x+=1;p.pintarPelota(c,b);}
assert.equal(created,iniciales);assert.equal(readbacks,reads);assert.notEqual(p.roll(),0);
ctx.dibujandoAparte=true;const before=p.roll();b.p.x+=10;p.pintarPelota(c,b);assert.equal(p.roll(),before);
ctx.aj.pelota='personalizada';ctx.aj.pelFoto='data:image/png;base64,AA==';p.prepararEsfera();while(queue.length)queue.shift()();assert.equal(p.esfera().length,24);
ctx.aj.pelota='3d';p.prepararEsfera();ctx.aj.pelota='no';p.prepararEsfera();while(queue.length)queue.shift()();assert.equal(p.esfera(),null);
assert(renders>120);console.log('OK: 24 sprites esféricos con transparencia, textura, rotación, caché, repetición y cancelación.');
