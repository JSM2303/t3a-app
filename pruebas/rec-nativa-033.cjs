const assert=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm");
const {engancharRecNativa}=require("../parches_juego");
const extraer=(s,a,b)=>{const i=s.indexOf(a),j=s.indexOf(b,i);assert(i>=0&&j>i);return s.slice(i,j);};
const pre=fs.readFileSync("preload-juego.js","utf8");
const eventos=new Map(),avisos=[],estados=[],preparadas=[],micro=[];
let menu=true,cancha=false,marcador=false,visible=null;
function boton(){
 let on=false,clicks=0,listeners=[];
 return {matches:s=>s==='[data-hook="rec-btn"]',classList:{contains:k=>k==="active"&&on},get textContent(){return on?"Stop":"Record";},get clicks(){return clicks;},get on(){return on;},addEventListener:(t,f)=>listeners.push(f),click(){for(const f of listeners)f();clicks++;on=!on;}};
}
function escuchar(k,f){if(!eventos.has(k))eventos.set(k,[]);eventos.get(k).push(f);}
function emitir(tipo,detail){let cancelado=false;const e={detail,preventDefault(){cancelado=true;}};for(const f of eventos.get(tipo)||[])f(e);return !cancelado;}
const doc={
 querySelector(sel){
  if(sel===".game-view,.room-view,.chatbox-view")return menu||cancha?{}:null;
  if(sel===".replay-controls-view,.replay-view")return null;
  if(sel==='[data-hook="rec-btn"]')return visible;
  if(sel===".game-state-view"||sel===".game-state-view:not([hidden])")return marcador?{hidden:false}:null;
  return null;
 },
 addEventListener:escuchar,
 dispatchEvent(e){return emitir(e.type,e.detail);}
};
const win={addEventListener:escuchar};
const context=vm.createContext({document:doc,window:win,CustomEvent:class{constructor(type,p){this.type=type;this.detail=p.detail;}},Event:class{constructor(type){this.type=type;}},Date,MutationObserver:class{observe(){}disconnect(){}},queueMicrotask:f=>micro.push(f),setTimeout:f=>micro.push(f),setInterval:()=>1,clearInterval(){},ajustes:{recAutomatica:true},ipcRenderer:{send(k,d){if(k==="rec-auto-estado")estados.push(d);},sendSync(k,d){if(k==="rec-auto-contexto")return true;preparadas.push(d);return "token";}},cartelito:m=>avisos.push(m)});
vm.runInContext(extraer(pre,"function crearRecAutomatica(deps)","function mirarInicio()"),context);
const b=boton();context.$m={get:k=>{assert.equal(k,"rec-btn");return b;}};
const sample='const $b=$m.get("rec-btn");$b.ready=true; $b;';
const patched=engancharRecNativa(sample);assert(patched);assert.equal(vm.runInContext(patched,context),b);
assert.equal(b.ready,true);assert.equal(b.clicks,0);while(micro.length)micro.shift()();
assert.equal(win.__t3aRecBoton,b);
visible=null;menu=false;cancha=true;marcador=true;emitir("t3a-rec-partido","inicio");
assert.equal(b.clicks,1);assert.equal(b.on,true);assert(estados.includes("grabando"));assert(avisos.some(m=>m.includes("iniciada")));
for(let i=0;i<10;i++)emitir("t3a-rec-partido","inicio");assert.equal(b.clicks,1);
menu=true;cancha=false;vm.runInContext("revisarRec()",context);assert.equal(b.clicks,1);
emitir("t3a-rec-partido","fin");assert.equal(b.clicks,1);assert.equal(b.on,true);assert.equal(preparadas.length,0);
emitir("t3a-rec-partido","inicio");assert.equal(b.clicks,1);
emitir("t3a-fin-rec");while(micro.length)micro.shift()();assert.equal(b.clicks,1);
b.click();assert.equal(b.clicks,2);assert.equal(preparadas.length,1);assert.equal(preparadas[0].motivo,"manual");
emitir("t3a-rec-partido","inicio");assert.equal(b.clicks,2);
assert.equal(engancharRecNativa('const x=7;'),null);
// Simular aislamiento de contextos sin acceso al objeto DOM. El puente de
// Event/cancelación sigue accionando el botón real sin abrir el menú.
vm.runInContext("recAuto.reiniciar();recSala={};recMotor=null;recBotonNativo=null;recPrimera=true",context);
const otro=boton();context.$n={get:()=>otro};
vm.runInContext(engancharRecNativa('$n.get("rec-btn")'),context);
micro.length=0; // no entregar CustomEvent.detail del otro contexto
emitir("t3a-rec-boton",null);while(micro.length)micro.shift()();
emitir("t3a-rec-partido","inicio");assert.equal(otro.clicks,1);
emitir("t3a-rec-partido","fin");assert.equal(otro.clicks,1);emitir("t3a-rec-cierre");assert.equal(otro.clicks,2);assert.equal(preparadas.at(-1).motivo,"cierre");emitir("t3a-rec-cierre");assert.equal(otro.clicks,2);
console.log("OK: referencia nativa antes de insertar en DOM, menú retirado, inicio/fin del motor, cambios de vista y no duplicación.");
