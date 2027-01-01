"use strict";
const fs=require("node:fs/promises");
const {procesarMensajes}=require("../fotos-club.cjs");
const SERVER="1179307742326947870";
async function main(){
  if(process.env.T3A_FOTOS_PUBLICAS!=="si")throw Error("Publicación de fotos no activada.");
  const token=process.env.DISCORD_BOT_TOKEN, canal=process.env.DISCORD_FOTOS_CANAL;
  if(!token||!/^\d{16,22}$/.test(canal||""))throw Error("Falta token o ID del canal de fotos.");
  if(canal===process.env.DISCORD_CRONOGRAMA_CANAL)throw Error("Usa un canal independiente del cronograma.");
  async function api(path){
    for(let i=0;i<3;i++){
      const r=await fetch("https://discord.com/api/v10/"+path,{headers:{Authorization:"Bot "+token},redirect:"error",signal:AbortSignal.timeout(20000)});
      if(r.status===429){const b=await r.json();await new Promise(res=>setTimeout(res,Math.min(30000,Math.max(1000,Number(b.retry_after)*1000||1000))));continue;}
      if(!r.ok)throw Error("Discord rechazó la lectura (HTTP "+r.status+").");
      return r.json();
    }
    throw Error("Límite de solicitudes de Discord.");
  }
  const info=await api("channels/"+canal);
  if(info.guild_id!==SERVER||info.type!==0)throw Error("El canal debe ser de texto del servidor T3A.");
  const mensajes=[];let antes="";
  for(let i=0;i<51;i++){
    const pagina=await api("channels/"+canal+"/messages?limit=100"+(antes?"&before="+antes:""));
    if(!Array.isArray(pagina)||pagina.some(m=>!/^\d{16,22}$/.test(m?.id||"")))throw Error("Respuesta inesperada.");
    mensajes.push(...pagina);
    if(pagina.length<100){
      if(mensajes.length&& !mensajes.some(m=>typeof m.content==="string"&&m.content.length>0))throw Error("No hay contenido legible; revisa Message Content Intent.");
      const registro=procesarMensajes(mensajes);
      await fs.writeFile("datos/fotos.json",JSON.stringify(registro,null,2)+"\n");
      console.log("Registro preparado: "+registro.fotos.length+" fotos voluntarias.");return;
    }
    antes=pagina[pagina.length-1].id;
    if(i===49&&mensajes.length>=5000)throw Error("Canal demasiado grande; no se publicará un registro incompleto.");
  }
}
main().catch(e=>{console.error(e.message);process.exitCode=1;});
