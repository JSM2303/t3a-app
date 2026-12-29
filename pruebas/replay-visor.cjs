// Prueba de integración de controles del reproductor con DOM y API simulados.
// No afirma que se haya validado visualmente Electron.
const fs=require("fs"),vm=require("vm"),assert=require("node:assert/strict");
const html=fs.readFileSync(require.resolve("../interfaz.html"),"utf8"),js=fs.readFileSync(require.resolve("../replays-ui.js"),"utf8"),css=fs.readFileSync(require.resolve("../replays.css"),"utf8");
const ids=[...html.matchAll(/\bid="([^"]+)"/g)].map(m=>m[1]);
const listeners={};let focused=null,rafCount=0,ended=0,draws=0;
const ctx=new Proxy({},{get(o,k){if(k in o)return o[k];return ()=>{if(k==="drawImage")draws++;};}});
class Node {
 constructor(tag="div"){this.tagName=tag.toUpperCase();this.children=[];this.attributes={};this.hidden=false;this.value="";this.style={setProperty:(k,v)=>this.style[k]=v};const set=new Set();this.classList={add:x=>set.add(x),remove:x=>set.delete(x),contains:x=>set.has(x)};this.width=1440;this.height=680;this.dataset={};this.isConnected=true;this._text="";}
 set textContent(v){this._text=String(v);this.children=[];}get textContent(){return this._text+this.children.map(c=>c.textContent).join("");}
 append(...nodes){this.children.push(...nodes);}appendChild(n){this.append(n);return n;}
 replaceChildren(...nodes){this.children=nodes;this._text="";}
 get firstElementChild(){return this.children[0];}
 setAttribute(k,v){this.attributes[k]=String(v);}getAttribute(k){return this.attributes[k];}
 focus(){focused=this;}getContext(){return ctx;}getBoundingClientRect(){return {width:1280,height:720};}
}
const elements=Object.fromEntries(ids.map(id=>[id,new Node()]));elements.replays.hidden=true;elements.visor.hidden=true;elements.recPlayer.hidden=true;elements.recOverlay.hidden=true;
const tabs=["goals","stats","coach"].map(tab=>{const x=new Node("button");x.dataset.recTab=tab;return x;});
const doc={getElementById:id=>elements[id],createElement:tag=>new Node(tag),querySelectorAll:q=>q==="[data-rec-tab]"?tabs:[],addEventListener:(ev,fn)=>listeners[ev]=fn};
const stadium={name:"Futsal",width:420,height:200,bgWidth:400,bgHeight:185,bgType:0,bgColor:0x555555,bgKickOffRadius:60,segments:[],goals:[]};
const disk={pos:{x:0,y:0},radius:10,color:0xffffff},pd={pos:{x:-20,y:10},radius:15,color:0xff0000};
const player={id:1,nombre:"JSM",goles:1,asistencias:1,aciertos:5,pases:8,nota:7.2,equipo:"rojo"};
const stats={score:{rojo:2,azul:1},estado:"finalizado",mvp:player,jugadores:[player]};
const preview={name:"Futsal",width:420,height:200,bgWidth:400,bgHeight:185,bgType:0,bgColor:"#555",radius:60,segments:[],goals:[]};
const goal={ms:12000,reloj:11,partido:1,equipo:"rojo",autor:"JSM",asistente:"Socio",score:{rojo:1,azul:0}};
let speed=0,t=0;const fake={length:()=>30000,getTime:()=>t,getCurrentFrameNo:()=>Math.round(t*.06),getSpeed:()=>speed,setSpeed:v=>{speed=v;},setTime:v=>{t=v;},destroy:()=>{ended++;},state:{stadium,players:[{name:"JSM",disc:pd,team:{id:1},avatar:"23"}],teamColors:[null,{inner:[0xff3344,0xffffff],text:0xffffff,angle:0}],gameState:{redScore:0,blueScore:0,timeElapsed:0,paused:false,physicsState:{discs:[disk,pd]}}}};
let rafCallback=null,apiReads=0;
const win={abcHaxballAPI:()=>({Replay:{read:()=>{apiReads++;return fake;}}}),devicePixelRatio:1.5,addEventListener(){},crypto:{},cerrarInicio(){}};
const river={visor(){},replays:async a=>a==="lista"?{carpetas:["Replays"],archivos:[{id:"test",nombre:"Futsal.hbr2",fecha:0,duration:30000}]}:a==="detalle"?{preview,stats,partidos:1,goals:[goal]}:a==="datos"?{raw:[],header:[]}:true};
const box={document:doc,window:win,river,abierta:false,console,performance:{now:()=>0},requestAnimationFrame:f=>{rafCallback=f;return ++rafCount;},cancelAnimationFrame(){},setTimeout,clearTimeout,setInterval,clearInterval,JSON,Uint8Array,ResizeObserver:class{observe(){}disconnect(){}},cerrarVisor(){},cerrar(){}};
Object.assign(box,win);box.window=box;vm.createContext(box);vm.runInContext(fs.readFileSync(require.resolve("../replay-motor.js"),"utf8"),box);vm.runInContext(js,box);
(async()=>{
 box.abrirReplays();await new Promise(r=>setImmediate(r));assert.equal(elements.recPlay.disabled,false);
 await elements.recPlay.onclick();assert.equal(elements.recPlayer.hidden,false);assert(elements.replays.classList.contains("rec-playing"));
 assert.equal(elements.recCanvas.width,1920);assert.equal(elements.recCanvas.height,1080);assert.equal(speed,1);assert.equal(apiReads,1);assert.equal(elements.recGoalMarks.children.length,1);
 assert.match(elements.recGoalMarks.children[0].title,/JSM/);assert.equal(elements.recGoalMarks.children[0].style.left,"40%");
 assert(draws>0);const initialDraws=draws;rafCallback(150);assert.equal(draws,initialDraws,"frame estático no se repinta");
 elements.recOpenSummary.onclick();assert.equal(speed,0);assert.equal(elements.recOverlay.hidden,false);assert.equal(elements.recOpenSummary.getAttribute("aria-expanded"),"true");
 assert.match(elements.recOverlayScore.textContent,/2–1/);assert.match(elements.recOverlayScore.textContent,/MVP LOCAL/);assert.match(elements.recOverlayBody.textContent,/Socio/);
 tabs[1].onclick();assert.match(elements.recOverlayBody.textContent,/5\/8/);tabs[2].onclick();assert.match(elements.recOverlayBody.textContent,/Gigliotti/);
 tabs[0].onclick();elements.recOverlayBody.children[0].children[0].children[0].onclick();assert.equal(t,10000);assert.equal(speed,1);assert.equal(elements.recOverlay.hidden,true);assert.equal(apiReads,1);
 elements.recOpenSummary.onclick();elements.recCloseSummary.onclick();assert.equal(speed,1);elements.recToggle.onclick();assert.equal(speed,0);elements.recOpenSummary.onclick();elements.recCloseSummary.onclick();assert.equal(speed,0,"cerrar resumen respeta pausa previa");
 elements.recZoomIn.onclick();assert.equal(elements.recZoomFit.textContent,"120%");
 const key=(key,opts={})=>listeners.keydown({key,target:{tagName:"BUTTON"},preventDefault(){},stopImmediatePropagation(){},...opts});
 key("9");assert.equal(elements.recCamera.value,"9");assert.equal(elements.recZoomFit.textContent,"100%");
 key("+",{ctrlKey:true,code:"NumpadAdd"});assert.equal(elements.recZoomFit.textContent,"120%");
 key("-",{ctrlKey:true,code:"NumpadSubtract"});assert.equal(elements.recZoomFit.textContent,"100%");
 key("1");assert.equal(elements.recCamera.value,"1");elements.recCamera.value="5";elements.recCamera.onchange();assert.equal(elements.recCamera.value,"5");elements.recSeek.value=17000;elements.recSeek.oninput();elements.recSeek.onchange();assert.equal(t,17000);
 elements.recBack.onclick();assert.equal(ended,1);assert.equal(elements.recPlayer.hidden,true);assert(!elements.replays.classList.contains("rec-playing"));
 assert(css.includes("#replays.rec-playing{inset:0"));assert(css.includes("max-height:none;aspect-ratio:auto"));
 console.log("OK: pantalla inmersiva, mapa HiDPI, resumen y pestañas, pausa restaurada, asistencias, marcador, salto de gol sin reconstruir replay, zoom, búsqueda, cierre y caché de dibujo.");
})().catch(e=>{console.error(e);process.exitCode=1;});
