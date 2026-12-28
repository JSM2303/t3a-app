const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const s=fs.readFileSync(path.join(__dirname,'../preload-juego.js'),'utf8');
let created=[];
function element(){const children=new Map();return {hidden:false,style:{setProperty(k,v){this[k]=v;}},setAttribute(){},querySelector(k){if(!children.has(k))children.set(k,element());return children.get(k);}};}
const ctx=vm.createContext({tarjetaGol:null,firmaTarjeta:'',imagenTarjeta:null,registroParcial:false,cuentaParcial:()=>false,cartel:{},capa:null,document:{createElement:element,body:{appendChild:e=>created.push(e)}}});
const start=s.indexOf('function mostrarTarjetaGol('),end=s.indexOf('// ---------- el chat:',start);
vm.runInContext(s.slice(start,end),ctx);
const c={desde:123,color:'#ef574c',prueba:false},rect={left:40,top:20},info={autor:'JSM',goles:1};
ctx.mostrarTarjetaGol(info,c,1600,900,500,100,103,1,220,rect);
assert.equal(created.length,1);const e=created[0];assert.equal(e.querySelector('.t3a-hd-nombre').textContent,'JSM');assert.equal(e.querySelector('.t3a-hd-goles').textContent,'1');assert.equal(e.style.width,'428px');
info.goles=2;info.imagen={src:'data:image/png;base64,FAKE'};ctx.mostrarTarjetaGol(info,c,1600,900,500,100,103,1,230,rect);
assert.equal(created.length,1);assert.equal(e.querySelector('.t3a-hd-goles').textContent,'2');assert.equal(e.querySelector('img').src,info.imagen.src);
info.propio=true;ctx.mostrarTarjetaGol(info,c,1600,900,500,100,103,1,240,rect);assert.equal(e.querySelector('.t3a-hd-rol').textContent,'AUTOGOL');
info.propio=false;info.estimado=true;ctx.mostrarTarjetaGol(info,c,1600,900,500,100,103,1,250,rect);assert.equal(e.querySelector('.t3a-hd-rol').textContent,'GOLEADOR ESTIMADO');
ctx.mostrarTarjetaGol({autor:'Autor no identificado',sinAutor:true,goles:null},c,1600,900,500,100,103,1,260,rect);assert.equal(e.querySelector('.t3a-hd-rol').textContent,'GOL DEL EQUIPO');assert.equal(e.querySelector('.t3a-hd-goles').textContent,'–');
vm.runInContext(s.slice(s.indexOf('function cerrarFestejo()'),s.indexOf('// GO3L: tres agujas')),ctx);
ctx.cerrarFestejo();assert(e.hidden);assert.equal(e.style.display,'none');
console.log('OK: tarjeta de texto nativo, actualizaciones de goles y avatar, autogol, cierre');
