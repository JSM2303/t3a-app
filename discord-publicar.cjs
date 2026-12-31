"use strict";
const fs=require("node:fs/promises"), path=require("node:path");
const TIPOS=["recs"];
const MAX=10*1024*1024;
function validarWebhook(valor){
 const u=new URL(String(valor).trim());
 if(u.origin!=="https://discord.com"||u.username||u.password||u.search||u.hash||!/^\/api\/(?:v10\/)?webhooks\/\d{16,22}\/[A-Za-z0-9_-]{30,200}$/.test(u.pathname))throw Error("Usa la URL del webhook de Discord.");
 u.searchParams.set("wait","true");return u.href;
}
const etiqueta=t=>t==="ofi"?"Partido oficial":t==="amistoso"?"Amistoso":"Entrenamiento";
// Datos escritos por el usuario; no deducir rivales de nombres de salas.
function datosPartido(tipo,meta){
 const rival=typeof meta?.rival==="string"?meta.rival.trim():"";
 const hora=typeof meta?.hora==="string"?meta.hora.trim():"";
 if(rival.length>80||/[\u0000-\u001f\u007f\u2028\u2029]/.test(rival))throw Error("Escribe un rival válido (máximo 80 caracteres).");
 if((tipo==="ofi"||tipo==="amistoso")&&!rival)throw Error("Escribe el nombre del rival.");
 if(!/^([01]\d|2[0-3]):[0-5]\d$/.test(hora))throw Error("Indica el horario del partido (HH:MM).");
 return {rival,hora};
}
function textoDiscord(s){return s.replace(/[\\*_~`|<>\[\]#]/g,"\\$&").replace(/@/g,"@\u200b");}
function grabacion(tipo,meta){
 const campos=[];if(meta&&Number.isInteger(meta.rojo)&&Number.isInteger(meta.azul)&&meta.rojo>=0&&meta.azul>=0)campos.push({name:"Marcador final",value:"Rojo "+meta.rojo+" – "+meta.azul+" Azul"});
 if(meta?.rival)campos.push({name:"Partido",value:"T3A vs "+textoDiscord(meta.rival),inline:true});
 if(meta?.hora)campos.push({name:"Horario",value:meta.hora+" hs",inline:true});
 return {embeds:[{title:"🎬 Rec · "+etiqueta(tipo),color:0x8d1826,fields:campos,footer:{text:"Tres Agujas · T3A app"}}]};
}
async function publicar(url,payload,ruta,fetcher=fetch){
 let body,headers;
 const data={...payload,username:"T3A Bot",allowed_mentions:{parse:[]}};
 if(ruta){
  const st=await fs.lstat(ruta);if(!st.isFile()||st.size>MAX||!/^\.hbr2?$/i.test(path.extname(ruta)))throw Error("Archivo no válido o superior a 10 MB. La rec sigue guardada.");
  const archivo=await fs.readFile(ruta);
  if(archivo.length<12||archivo.toString("ascii",0,4)!=="HBR2")throw Error("La grabación HBR2 no es válida. La rec sigue guardada.");
  body=new FormData();body.append("payload_json",JSON.stringify({...data,attachments:[{id:0,filename:path.basename(ruta)}]}));body.append("files[0]",new Blob([archivo]),path.basename(ruta));
 }else{body=JSON.stringify(data);headers={"Content-Type":"application/json"};}
 let r;try{r=await fetcher(validarWebhook(url),{method:"POST",body,headers,redirect:"error",signal:AbortSignal.timeout(30000)});}catch{throw Error("No se pudo confirmar el envío a Discord. Revisa el canal antes de reintentar.");}
 if(!r.ok)throw Error(r.status===429?"Discord limitó los envíos. Espera antes de reintentar.":r.status===413?"Discord rechazó el tamaño del archivo.":"Discord rechazó el envío ("+r.status+"). Revisa el webhook.");
 if(r.body?.cancel)await r.body.cancel().catch(()=>{});
 return true;
}
module.exports={TIPOS,validarWebhook,datosPartido,grabacion,publicar};
