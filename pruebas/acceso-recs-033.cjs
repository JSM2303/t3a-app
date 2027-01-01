const assert=require("node:assert/strict"),fs=require("node:fs"),os=require("node:os"),path=require("node:path");
const {crearAcceso,comprobarCapitan,comprobar}=require("../acceso");
(async()=>{
 const equipo="1206408713548603442",cap1="1179982117577441381",cap2="1181714219859726487";
 let roles=[equipo],status=200;
 const pedir=async()=>({ok:status===200,status,json:async()=>({roles})});
 assert.equal(await comprobar("prueba",pedir),"si");
 assert.equal(await comprobarCapitan("prueba",pedir),false);
 for(const rol of [cap1,cap2]){roles=[equipo,rol];assert(await comprobarCapitan("prueba",pedir));}
 roles=[cap1];assert.equal(await comprobarCapitan("prueba",pedir),false);
 roles=[equipo,cap2];
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),"t3a-rol-rec-")),archivo=path.join(dir,"acceso.json");
 const cifrado={isEncryptionAvailable:()=>true,encryptString:s=>Buffer.from(s),decryptString:b=>b.toString()};
 try{
  const a=crearAcceso({archivo,cifrado,pedir});
  assert.equal(await a.puedeEnviarAutomatico(),false);
  assert((await a.entrar("prueba")).ok);assert(await a.puedeEnviarAutomatico());
  roles=[equipo];assert.equal(await a.puedeEnviarAutomatico(),false);
  roles=[equipo,cap1];status=503;assert.equal(await a.puedeEnviarAutomatico(),false);
  const b=crearAcceso({archivo,cifrado,pedir});
  assert((await b.recordado()).ok);assert.equal(await b.puedeEnviarAutomatico(),false);
  status=200;assert((await b.recordado()).ok);assert(await b.puedeEnviarAutomatico());
  status=401;assert.equal(await b.puedeEnviarAutomatico(),false);
 }finally{fs.rmSync(dir,{recursive:true,force:true});}
 console.log("OK: dos roles de capitán, jugador normal, rol revocado y acceso offline sin publicación.");
})().catch(e=>{console.error(e);process.exitCode=1;});
