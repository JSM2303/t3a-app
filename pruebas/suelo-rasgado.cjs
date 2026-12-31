"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),{presentacionSala}=require("../presentacion"),{CAPA_BASE}=require("../capa_sala");
let now=0,creados=0,pendiente=false,giros=0;
global.performance={now:()=>now};global.window={};
Object.defineProperty(global,"navigator",{configurable:true,value:{scheduling:{isInputPending:()=>pendiente}}});
class Context{
 constructor(canvas){this.canvas=canvas;this.images=[];this.stack=[];this.globalAlpha=1;this.m={a:2,b:0,c:0,d:2,e:960,f:540};}
 getTransform(){return {...this.m};}
 save(){this.stack.push({globalAlpha:this.globalAlpha});}
 restore(){Object.assign(this,this.stack.pop());}
 drawImage(...a){this.images.push({a,alfa:this.globalAlpha});}
 rotate(){giros++;}
}
for(const f of ["fillText","fill","beginPath","moveTo","lineTo","closePath","translate","clearRect","setTransform","scale"])Context.prototype[f]=()=>{};
class Canvas{constructor(w=1,h=1){this.width=w;this.height=h;this.ctx=new Context(this);creados++;}getContext(){return this.ctx;}}
global.CanvasRenderingContext2D=Context;global.document={createElement:()=>new Canvas()};
const N={sinHooksCanvas:true,juego:"g",estadio:"est",limiteX:"X",limiteY:"Y",exportar:"exportar",jugadores:"js",disco:"d",pos:"p",radio:"r",fisica:"f",discos:"ds",id:"id",nombre:"n",equipo:"eq",kitEquipo:"i",golesRojo:"r",golesAzul:"a"};
const mapa=tipo=>({X:440,Y:230,exportar:()=>JSON.stringify({bg:{type:tipo,width:370,height:210},goals:[]})});
const grass=mapa("grass"),jugador={id:1,d:{p:{x:0,y:0},r:15}};
const s={g:{est:grass,r:0,a:0,f:{ds:[{p:{x:0,y:0},r:8}]}},js:[jugador]};
presentacionSala(N);const tp=window.__TP,c=new Canvas(1920,1080).ctx;
assert.equal(CAPA_BASE.pisadas,false);assert.equal(CAPA_BASE.sueloRasgado,true);
tp.ajustar({pisadas:false,sueloRasgado:true,protegerLatencia:true});
tp.local(s);
const step=(ms=125,motion=true)=>{now+=ms;if(motion)for(const j of s.js)j.d.p.x=j.d.p.x===0?6:0;tp.local(s);};
for(let i=0;i<63;i++)step();
assert.equal(now,7875);assert.equal(tp.estado().rasgados,0);
assert.equal(creados,1); // no allocation before first mark
// No new texture on an input-priority sample, and no delay imposed on gameplay.
tp.priorizarEntrada(); // expire shortly before 8s
pendiente=true;step();assert.equal(tp.estado().rasgados,0);assert.equal(creados,1);
pendiente=false;step();assert.equal(tp.estado().rasgados,0);step();assert.equal(tp.estado().rasgados,1);assert.equal(tp.estado().pisadas,0);
assert.equal(creados,2);assert.equal(giros,16);
tp.dibujar(c,s);assert.equal(c.images.length,1);
const atlas=c.images[0].a[0];assert.equal(atlas.width,160);assert.equal(atlas.height,160);
const base=giros;
for(let i=0;i<100;i++){c.images=[];tp.dibujar(c,s);assert.equal(c.images[0].a[0],atlas);}
assert.equal(giros,base);assert.equal(creados,2);
c.m.e=9000;c.images=[];tp.dibujar(c,s);assert.equal(c.images.length,0);c.m.e=960;
for(let i=0;i<14;i++)step();
c.images=[];tp.dibujar(c,s);assert(c.images[0].alfa<1);assert(c.images[0].alfa>0);assert.equal(c.globalAlpha,1);
for(let i=0;i<6;i++)step();assert.equal(tp.estado().rasgados,0);
for(let i=0;i<43;i++)step();assert.equal(tp.estado().rasgados,0);
step();assert.equal(tp.estado().rasgados,1);assert.equal(creados,2);
tp.ajustar({pisadas:false,sueloRasgado:false});assert.equal(tp.estado().rasgados,0);c.images=[];tp.dibujar(c,s);assert.equal(c.images.length,0);
tp.ajustar({pisadas:false,sueloRasgado:true});tp.local(s);
for(let i=0;i<64;i++)step(125,false);assert.equal(tp.estado().rasgados,0); // idle
jugador.d.p.x=220;step(125,false);assert.equal(tp.estado().rasgados,0); // teleport
s.g.est=mapa("hockey");tp.local(s);for(let i=0;i<70;i++)step();assert.equal(tp.estado().rasgados,0);
s.g.est=grass;s.js=Array.from({length:30},(_,i)=>({id:i+1,d:{p:{x:0,y:i-15},r:15}}));tp.local(s);for(let i=0;i<64;i++)step();assert.equal(tp.estado().rasgados,16);
tp.reiniciarPisadas();assert.equal(tp.estado().rasgados,0);
assert.equal(creados,2);
const main=fs.readFileSync("main.js","utf8"),preload=fs.readFileSync("preload-juego.js","utf8"),ui=fs.readFileSync("interfaz.html","utf8");
assert(main.includes("pisadas:false,sueloRasgado:true"));assert(main.includes("pisadas:false,sueloRasgado:false"));assert(preload.includes("pisadas:false,sueloRasgado:false"));assert(ui.includes('k: "sueloRasgado", def: true'));
console.log("OK: rasgado sutil, 8s/jugador, vida breve, sin huellas simultáneas, atlas único, fuera de cámara, teletransporte, futsal, entrada pendiente, 16 marcas máx., reinicio.");
