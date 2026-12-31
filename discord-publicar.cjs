"use strict";
const fs=require("node:fs/promises"), path=require("node:path");
const TIPOS=["ofi","amistoso","recs"];
const MAX=10*1024*1024;
function validarWebhook(valor){
 const u=new URL(String(valor).trim());
 if(u.origin!=="https://discord.com"||u.username||u.password||u.search||u.hash||!/^\/api\/(?:v10\/)?webhooks\/\d{16,22}\/[A-Za-z0-9_-]{30,200}$/.test(u.pathname))throw Error("Usa la URL del webhook de Discord.");
 u.searchParams.set("wait","true");return u.href;
}
function salaLink(valor){
 try{const u=new URL(valor);const codigo=u.searchParams.get("c")||u.hash.slice(3);return u.origin==="https://"+u.hostname&&["www.haxball.com","haxball.com"].includes(u.hostname)&&u.pathname==="/play"&&/^[A-Za-z0-9_-]{1,128}$/.test(codigo)&&!u.username&&!u.password?"https://www.haxball.com/play?c="+codigo:null;}catch{return null;}
}
const etiqueta=t=>t==="ofi"?"Partido oficial":t==="amistoso"?"Amistoso":"Entrenamiento";
function anuncio(s){
 const titulo=etiqueta(s.modo==="ofis"?"ofi":"amistoso"),link=salaLink(s.link);
 if(!link)throw Error("No hay enlace de sala válido.");
 return {embeds:[{title:"⚽ "+titulo+" · T3A",description:String(s.nombre).slice(0,60),color:0x8d1826,fields:[{name:"Entrar a la sala",value:link},{name:"Acceso",value:s.clave?"Con contraseña (solicítala al host).":"Sin contraseña."}],footer:{text:"Tres Agujas · T3A app"}}]};
}
function grabacion(tipo,meta){
 const campos=[];if(meta&&Number.isInteger(meta.rojo)&&Number.isInteger(meta.azul)&&meta.rojo>=0&&meta.azul>=0)campos.push({name:"Marcador final",value:"Rojo "+meta.rojo+" – "+meta.azul+" Azul"});
 return {embeds:[{title:"🎬 Rec · "+etiqueta(tipo),color:0x8d1826,fields:campos,footer:{text:"Tres Agujas · T3A app"}}]};
}
async function publicar(url,payload,ruta,fetcher=fetch){
 let body,headers;
 const data={...payload,username:"T3A Bot",allowed_mentions:{parse:[]}};
 if(ruta){
  const st=await fs.lstat(ruta);if(!st.isFile()||st.size>MAX||!/^\.hbr2?$/i.test(path.extname(ruta)))throw Error("Archivo no válido o superior a 10 MB. La rec sigue guardada.");
  const archivo=await fs.readFile(ruta);
  body=new FormData();body.append("payload_json",JSON.stringify({...data,attachments:[{id:0,filename:path.basename(ruta)}]}));body.append("files[0]",new Blob([archivo]),path.basename(ruta));
 }else{body=JSON.stringify(data);headers={"Content-Type":"application/json"};}
 let r;try{r=await fetcher(validarWebhook(url),{method:"POST",body,headers,redirect:"error",signal:AbortSignal.timeout(30000)});}catch{throw Error("No se pudo confirmar el envío a Discord. Revisa el canal antes de reintentar.");}
 if(!r.ok)throw Error(r.status===429?"Discord limitó los envíos. Espera antes de reintentar.":r.status===413?"Discord rechazó el tamaño del archivo.":"Discord rechazó el envío ("+r.status+"). Revisa el webhook.");
 if(r.body?.cancel)await r.body.cancel().catch(()=>{});
 return true;
}
module.exports={TIPOS,validarWebhook,anuncio,grabacion,publicar};
