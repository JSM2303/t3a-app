const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),os=require("node:os"),vm=require("node:vm"),crypto=require("node:crypto");
const DC=require("../discord-publicar.cjs");
const source=fs.readFileSync("main.js","utf8");
const tramo=(a,b)=>{const i=source.indexOf(a),j=source.indexOf(b,i);assert(i>=0&&j>i);return source.slice(i,j);};
(async()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),"t3a-031-"));
 const enviados=[],mensajes=[],handlers={},eventos={};
 const claves={recs:"recs"};
 const ctx=vm.createContext({fs,path,crypto,Uint8Array,process:{env:{}},DC:{...DC,publicar:async(u,p,r)=>{if(u==="fallo")throw Error("Fallo simulado");enviados.push({u,p,r});assert.equal(fs.statSync(r).size,300);}},claveDC:t=>claves[t],carpetaRecs:()=>dir,TIPO_DE_MODO:{ofis:"ofi",amis:"amistoso"},fechaRec:()=>"prueba",interfaz:{webContents:{send:(...a)=>mensajes.push(a)}},juego:{webContents:{}},ventana:null,sala:null,partido:{enSala:true,codigo:"ROOM123"},ipcMain:{handle:(k,f)=>handlers[k]=f}});
 const sender=ctx.interfaz.webContents, accion=(a,p)=>handlers["discord-partido-externo"]({sender},a,p);
 let n=0;
 function descargar(origen=ctx.juego.webContents){
  let done,destino;
  const item={getFilename:()=>"externa-"+(++n)+".hbr2",setSavePath:r=>destino=r,once:(e,f)=>done=f};
  eventos["will-download"]({},item,origen);
  const bytes=Buffer.alloc(300);bytes.write("HBR2");fs.writeFileSync(destino,bytes);
  return async()=>{await done({},"completed");assert(fs.existsSync(destino));return destino;};
 }
 try{
 vm.runInContext(tramo("const recEnviadas=new Set()", "async function mandarRec")+tramo("async function guardarRecDeSala", 'ipcMain.on("sala-evento"'),ctx);
 ctx.vigilarDescargas({on:(e,f)=>eventos[e]=f});
 assert.equal((await accion("estado")).autoTipo,null);
 assert.equal((await accion("auto",{tipo:"ofi"})).ok,false);
 assert.equal((await accion("auto",{tipo:"ofi",autorizado:true})).ok,true);
 await descargar()();assert.equal(enviados.length,1);assert.equal(enviados[0].p.embeds[0].title,"🎬 Rec · Partido oficial");
 await descargar({})();assert.equal(enviados.length,1);assert.equal(mensajes.at(-1)[0],"rec");
 const terminar=descargar();ctx.partido={enSala:true,codigo:"OTRA456"};await terminar();assert.equal(enviados.length,1);
 assert.equal((await accion("estado")).autoTipo,null);
 await accion("auto",{tipo:"amistoso",autorizado:true});claves.recs="fallo";await descargar()();assert(mensajes.at(-1)[1].error.includes("Fallo simulado"));assert(fs.existsSync(mensajes.at(-1)[1].ruta));
 claves.recs="recs";await accion("auto",{tipo:"off"});await descargar()();assert.equal(enviados.length,1);
 ctx.sala={enviarRecs:true,link:"https://www.haxball.com/play?c=OTRA456"};assert.equal((await accion("auto",{tipo:"ofi",autorizado:true})).ok,false);
 const ofi={modo:"ofis",enviarRecs:true};await ctx.guardarRecDeSala(new Uint8Array(300),ofi,{rojo:3,azul:2});assert.equal(enviados.length,2);assert.equal(enviados[1].p.embeds[0].fields[0].value,"Rojo 3 – 2 Azul");
 await ctx.guardarRecDeSala(new Uint8Array(300),ofi,null);assert.equal(mensajes.at(-1)[0],"rec");assert.equal(enviados.length,2);
 assert.equal((await accion("anunciar",{})).ok,false);assert(!source.includes('ipcMain.handle("anunciar-sala"'));
 await assert.rejects(handlers["discord-partido-externo"]({sender:{}},"estado"),/Origen no autorizado/);
 console.log("OK: recs externas, autorización explícita, cambio de sala, desactivación, origen no autorizado, error con copia local y rec del anfitrión.");
 }finally{fs.rmSync(dir,{recursive:true,force:true});}
})().catch(e=>{console.error(e);process.exitCode=1;});
