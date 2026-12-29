// HBR2 + adaptador de presentación y renderizador real, Canvas simulado (sin GPU).
const assert=require("node:assert/strict"),{nucleo}=require("../replays"),{relojReplay}=require("../replay-motor"),{presentacionSala}=require("../presentacion"),{estadioSala,ESTADIO_BASE}=require("../estadio");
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

const a=nucleo({now:0}),s=a.Room.sandbox({}, {requestAnimationFrame:()=>0,cancelAnimationFrame:()=>{}});
s.setSimulationSpeed(0);s.playerJoin(1,"JSM","cl","23","","");s.setPlayerTeam(1,1,0);s.startGame(0);s.gameState.physicsState.discs[0].pos.x=310;s.gameState.physicsState.discs[0].speed.x=7;
s.startRecording();const r=a.Replay.readAll(s.stopRecording());r.totalFrames=300;const bytes=a.Replay.writeAll(r),ro=relojReplay();
const API=require("../vendor/haxball-api.js")({setTimeout,clearTimeout,setInterval,clearInterval,console,performance:ro.performance,requestAnimationFrame:ro.requestAnimationFrame,cancelAnimationFrame:ro.cancelAnimationFrame,JSON5:JSON,pako:{inflateRaw:x=>new Uint8Array(require("zlib").inflateRawSync(x))},crypto:globalThis.crypto},{proxy:{WebSocketChangeOriginAllowed:true}});
let p;const rep=API.Replay.read(bytes,{onTeamGoal:(team,id,goal,ballId,ball)=>p.gol(team,goal,ball,rep.getCurrentFrameNo())}, {requestAnimationFrame:ro.requestAnimationFrame,cancelAnimationFrame:ro.cancelAnimationFrame});
window.T3AReplayMotor=require("../replay-motor");window.T3APresentacion=presentacionSala;window.T3AEstadio={estadioSala,ESTADIO_BASE};require("../vendor/dibujador-haxball.js");require("../replay-visual");
const c=new Canvas();c.parentElement={};c.rect={width:1280,height:720};window.devicePixelRatio=1.25;
const v={...ESTADIO_BASE,calidadArena:"baja",arenaT3A:true,redT3A:true,sombraFichas:true,relieveFichas:true,pisadas:true,genteT3A:true,pastoRealista:true,escala:1};
p=window.T3AReplayVisual.crearPintor(API,rep,c,v);rep.setSpeed(1);ro.avanzar(0);
assert(p.dibujar(1));assert.equal(window.__RE.estado().fallas,0);assert(window.__RE.estado().totalHinchas>1000);assert.equal(window.__TP.estado().desactivada,false);assert.equal(c.width,1600);assert.equal(c.height,900);
const copies=c.ctx.copies,buffer=c.ctx.ultimaImagen;ro.avanzar(100);assert(p.dibujar(1));assert(c.ctx.copies>copies);assert.equal(c.ctx.ultimaImagen,buffer);assert(rep.state.gameState.physicsState.discs[0].pos.x>0);
ro.avanzar(200);ro.avanzar(300);assert(p.dibujar(1));
const red=window.__TP.estado().redReplay;assert.equal(red.equipo,"rojo");assert.equal(red.lado,1);assert(Math.abs(red.ondas.find(a=>a.x>0).onda)>.01,"la red que recibió el gol se deforma");assert.equal(red.ondas.find(a=>a.x<0).onda,0,"el otro arco no se deforma");
rep.setSpeed(0);ro.avanzar(400);assert(p.dibujar(1,9));assert.deepEqual(window.__TP.estado().redReplay,red,"pausa y cámara no cambian fase de la red");
assert(p.dibujar(1,4));assert.deepEqual(window.__TP.estado().redReplay,red);
p.limpiar();rep.setTime(0);ro.avanzar(500);assert(p.dibujar(1));assert.equal(window.__TP.estado().redReplay.equipo,null,"retroceder borra golpe futuro");
rep.setSpeed(1);ro.avanzar(600);ro.avanzar(700);ro.avanzar(800);assert(p.dibujar(1));assert.equal(window.__TP.estado().redReplay.equipo,"rojo");assert(Math.abs(window.__TP.estado().redReplay.ondas.find(a=>a.x>0).onda)>.01);
for(let t=900;t<=2100;t+=100)ro.avanzar(t);assert(p.dibujar(1));assert(window.__TP.estado().redReplay.ondas.every(a=>a.onda===0),"red vuelve a estática");
p.finalizar();p=window.T3AReplayVisual.crearPintor(API,rep,c,{...v,modoCompetitivo:true,arenaT3A:false,estadio:"no",redT3A:false,sombraFichas:false,relieveFichas:false,pisadas:false,genteT3A:false,pastoRealista:false,pisoFutsal:"no",escala:.75});
assert(p.dibujar(1));assert.equal(c.width,1200);assert.equal(c.height,675);assert.equal(window.__RE.estado().aj.arenaT3A,false);assert.equal(window.__TP.estado().pisadas,0);
p.finalizar();rep.destroy();s.destroy();console.log("OK: render real de replay con estadio T3A, movimiento real, búfer estable y competitivo al 75%.");
