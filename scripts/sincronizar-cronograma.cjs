"use strict";
const fs=require("node:fs/promises");
const {extraer}=require("../cronograma.cjs");
async function main(){
 if(process.env.T3A_CRONOGRAMA_PUBLICO!=="si")throw Error("Activa la opción de publicación del cronograma antes de sincronizar.");
 const token=process.env.DISCORD_BOT_TOKEN, canal=process.env.DISCORD_CRONOGRAMA_CANAL;
 if(!token||!/^\d{16,22}$/.test(canal||""))throw Error("Faltan las credenciales del bot o el ID del canal.");
 const r=await fetch("https://discord.com/api/v10/channels/"+canal+"/messages?limit=50",{headers:{Authorization:"Bot "+token},redirect:"error",signal:AbortSignal.timeout(20000)});
 if(!r.ok)throw Error("Discord rechazó la lectura (HTTP "+r.status+").");
 const mensajes=await r.json();
 if(!Array.isArray(mensajes))throw Error("Respuesta inesperada.");
 const cronograma=mensajes.map(extraer).find(Boolean);
 if(!cronograma)throw Error("No se encontró un mensaje CRONOGRAMA con horarios. Revisa el canal y Message Content Intent.");
 await fs.writeFile("datos/cronograma.json",JSON.stringify(cronograma,null,2)+"\n");
 console.log("Cronograma preparado (solo fecha, horas y partidos).");
}
main().catch(e=>{console.error(e.message);process.exitCode=1;});
