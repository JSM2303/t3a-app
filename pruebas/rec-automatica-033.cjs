const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),os=require("node:os"),vm=require("node:vm"),crypto=require("node:crypto");
const pre=fs.readFileSync("preload-juego.js","utf8"),main=fs.readFileSync("main.js","utf8");
const extraer=(s,a,b)=>{const i=s.indexOf(a),j=s.indexOf(b,i);assert(i>=0&&j>i);return s.slice(i,j);};
const ctx=vm.createContext({Date});
vm.runInContext(extraer(pre,"function crearRecAutomatica(","// FIN controlador rec automática"),ctx);
function boton(initial=false){
 let on=initial, clicks=0,listener;
 return {get clicks(){return clicks;},get on(){return on;},classList:{contains:k=>k==="active"&&on},get textContent(){return on?"Stop":"Record";},addEventListener:(t,f)=>listener=f,click(){listener?.();clicks++;on=!on;}};
}
let enabled=true,permiso=true,preparadas=[],canceladas=[];
function nuevo(){preparadas=[];canceladas=[];return ctx.crearRecAutomatica({habilitada:()=>enabled,contexto:()=>permiso,preparar:d=>{preparadas.push(d);return "x";},cancelar:t=>canceladas.push(t),aviso:()=>{}})}
const r={};let c=nuevo(),b=boton();
c.mirar(r,b,false);c.mirar(r,b,true);assert.equal(b.clicks,1);for(let i=0;i<10;i++)c.mirar(r,null,true);assert.equal(b.clicks,1);
assert(c.cortar("victoria"));assert.equal(b.clicks,2);assert.equal(preparadas[0].parcial,false);
c.mirar(r,b,true);c.cortar("victoria");assert.equal(b.clicks,2);c.mirar(r,b,false);c.mirar(r,b,true);assert.equal(b.clicks,3);
assert(c.cortar("salida"));assert.equal(preparadas.at(-1).parcial,true);
c=nuevo();b=boton(true);c.mirar(r,b,true);assert.equal(b.clicks,0);assert.equal(c.cortar("victoria"),false);assert(b.on);
c=nuevo();b=boton();c.mirar(r,b,true,true);b.click();c.mirar(r,b,true);assert.equal(b.clicks,2);assert.equal(preparadas.length,0);
c=nuevo();b=boton();enabled=false;c.mirar(r,b,true);assert.equal(b.clicks,0);enabled=true;c.mirar(r,b,true);assert.equal(b.clicks,1);enabled=false;c.mirar(r,b,true);assert.equal(b.clicks,2);assert.equal(preparadas[0].motivo,"desactivada");enabled=true;
c=nuevo();b=boton();permiso="esperar";c.mirar(r,b,true);assert.equal(b.clicks,0);permiso=false;c.mirar(r,b,true);assert.equal(b.clicks,0);
c=nuevo();b=boton();permiso=true;c.mirar(r,null,true,true);c.mirar(r,b,true);assert.equal(b.clicks,1);c.cortar("victoria");assert.equal(preparadas[0].parcial,true);
c=nuevo();b=boton();c.mirar(r,b,true);c.cortar("detenido");c.nuevo();c.mirar(r,b,true);assert.equal(b.clicks,3);
(async()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),"t3a-auto-"));const handlers={},listeners={},mensajes=[],envios=[];
 const DC=require("../discord-publicar.cjs"),web={};
 const c=vm.createContext({fs,path,crypto,Date,process:{env:{}},DC:{...DC,publicar:async(...d)=>envios.push(d)},claveDC:()=>"webhook",carpetaRecs:()=>dir,fechaRec:()=>"2027-01-01-22h30m",interfaz:{webContents:{send:(...a)=>mensajes.push(a)}},juego:{webContents:web},ventana:null,sala:null,partido:{enSala:true,codigo:"ROOM123"},ajustes:{recAutomatica:true},esDelJuego:e=>e.sender===web,esHaxball:u=>u.startsWith("https://www.haxball.com/"),ipcMain:{handle:(k,f)=>handlers[k]=f,on:(k,f)=>handlers[k]=f}});
 const ev={sender:web,senderFrame:{url:"https://www.haxball.com/__cache_static__/g/game.html"}};
 const ui={sender:c.interfaz.webContents};
 const emitir=(tipo,d,e=ev)=>{handlers[tipo](e,d);return e.returnValue;};
 function descargar(origen=web){let done,destino;listeners["will-download"]({},{getFilename:()=>"native.hbr2",setSavePath:r=>destino=r,once:(e,f)=>done=f},origen);fs.writeFileSync(destino,Buffer.alloc(300));return async()=>{await done({},"completed");return destino;};}
 try{
 vm.runInContext(extraer(main,"const recEnviadas=new Set()","// ---------- la sala de T3A"),c);
 c.vigilarDescargas({on:(k,f)=>listeners[k]=f});
 assert.equal(emitir("rec-auto-contexto"),true);assert.equal(emitir("rec-auto-contexto",null,{sender:{},senderFrame:ev.senderFrame}),false);
 c.sala={modo:"ofis",link:"https://www.haxball.com/play?c=ROOM123"};assert.equal(emitir("rec-auto-contexto"),"anfitrion");c.sala=null;
 const datos={tipo:"ofi",rival:"EXILED",hora:"22:30"};
 assert.equal((await handlers["discord-partido-externo"](ui,"local",datos)).ok,true);
 assert(emitir("rec-auto-preparar",{inicio:Date.now(),motivo:"victoria",parcial:false}));
 let destino=await descargar()();assert.match(destino,/T3A-Auto-.*EXILED-22h30\.hbr2$/);assert.equal(envios.length,0);assert.equal(mensajes.at(-1)[1].automatica,true);assert.equal(JSON.parse(fs.readFileSync(destino+".json")).meta.hora,"22:30");
 assert.equal((await handlers["discord-partido-externo"](ui,"auto",{...datos,autorizado:true})).ok,true);
 emitir("rec-auto-preparar",{inicio:Date.now(),motivo:"salida",parcial:true});destino=await descargar()();assert.match(destino,/-parcial\.hbr2$/);assert.equal(envios.length,0);
 emitir("rec-auto-preparar",{inicio:Date.now(),motivo:"victoria",parcial:false});await descargar()();assert.equal(envios.length,1);
 const token=emitir("rec-auto-preparar",{inicio:Date.now(),motivo:"detenido"});emitir("rec-auto-cancelar",token);await handlers["discord-partido-externo"](ui,"auto",{tipo:"off"});destino=await descargar()();assert.match(destino,/native\.hbr2$/);
 console.log("OK: inicio/fin, manual, salida parcial, ajuste, anfitrión, datos locales, autorización y descarga HBR2 simulada.");
 }finally{fs.rmSync(dir,{recursive:true,force:true});}
})().catch(e=>{console.error(e);process.exitCode=1;});
