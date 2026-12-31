// Ejercita las funciones reales de Electron con almacenamiento temporal, IPC y transporte simulados.
const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),os=require("node:os"),vm=require("node:vm"),crypto=require("node:crypto");
const DC=require("../discord-publicar.cjs");
const source=fs.readFileSync("main.js","utf8");
const tramo=(a,b)=>{const i=source.indexOf(a),j=source.indexOf(b,i);assert(i>=0&&j>i);return source.slice(i,j);};
(async()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),"t3a-031-"));
 const enviados=[],mensajes=[],avisos=[];
 const claves={ofi:"ofi",amistoso:"amistoso",recs:"recs"};
 const ctx=vm.createContext({fs,path,crypto,Uint8Array,DC:{...DC,publicar:async(u,p,r)=>{if(u==="fallo")throw Error("Fallo simulado");enviados.push({u,p,r});if(r)assert.equal(fs.statSync(r).size,300);}},claveDC:t=>claves[t],carpetaRecs:()=>dir,TIPO_DE_MODO:{ofis:"ofi",amis:"amistoso"},fechaRec:()=>"prueba",interfaz:{webContents:{send:(...a)=>mensajes.push(a)}},sala:null,avisarSala:()=>avisos.push(true)});
 try{
 vm.runInContext(tramo("const recEnviadas=new Set()", "const TITULOS_REC")+tramo("async function guardarRecDeSala", 'ipcMain.handle("anunciar-sala"'),ctx);
 const ofi={modo:"ofis",link:"https://www.haxball.com/play?c=AB",nombre:"T3A",clave:"privada",enviarRecs:true};
 const amis={...ofi,modo:"amis"};
 await ctx.anunciarSala(ofi);await ctx.anunciarSala(amis);await ctx.anunciarSala(ofi);
 assert.deepEqual(enviados.map(e=>e.u),["ofi","amistoso"]);assert.equal(ofi.anuncioEstado,"Publicado");
 assert.equal(amis.anuncioEstado,"Publicado");assert(!JSON.stringify(enviados).includes("privada"));
 await ctx.guardarRecDeSala(new Uint8Array(300),ofi,{rojo:3,azul:2});
 assert.equal(enviados[2].u,"recs");assert.equal(enviados[2].p.embeds[0].fields[0].value,"Rojo 3 – 2 Azul");assert(fs.existsSync(enviados[2].r));
 await ctx.guardarRecDeSala(new Uint8Array(300),amis,null);assert.equal(enviados.length,3);assert.equal(mensajes.at(-1)[0],"rec");
 claves.recs="fallo";await ctx.guardarRecDeSala(new Uint8Array(300),amis,{rojo:1,azul:0});
 assert.equal(mensajes.at(-1)[0],"rec");assert(fs.existsSync(mensajes.at(-1)[1].ruta));assert(mensajes.at(-1)[1].error.includes("Fallo simulado"));
 await ctx.guardarRecDeSala(new Uint8Array(300),{...ofi,enviarRecs:false},{rojo:1,azul:0});assert.equal(enviados.length,3);
 assert.equal(fs.readdirSync(dir).length,4);
 console.log("OK: flujo integrado simulado, canales separados, sin duplicar anuncio, rec automática, corte y recuperación de errores.");
 }finally{fs.rmSync(dir,{recursive:true,force:true});}
})().catch(e=>{console.error(e);process.exitCode=1;});
