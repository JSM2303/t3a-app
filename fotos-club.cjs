"use strict";
const REGISTRO_URL = "https://raw.githubusercontent.com/JSM2303/t3a-app/main/datos/fotos.json";
const ID = /^\d{16,22}$/;
const MAX = 200;
const nickValido = n => typeof n === "string" && n === n.trim() && n.length > 0 && n.length <= 40 && !/[\u0000-\u001f\u007f-\u009f]/.test(n) && !["__proto__","constructor","prototype"].includes(n.toLowerCase());
const urlValida = u => typeof u === "string" && /^https:\/\/cdn\.discordapp\.com\/(?:avatars\/\d{16,22}\/(?:a_)?[a-f0-9]{32}|embed\/avatars\/[0-5])\.png\?size=64$/.test(u);
function avatar(a) {
  if (!ID.test(a?.id || "")) return null;
  const base = "https://cdn.discordapp.com/";
  if (/^(?:a_)?[a-f0-9]{32}$/.test(a.avatar || "")) return base+"avatars/"+a.id+"/"+a.avatar+".png?size=64";
  const n = /^\d{4}$/.test(a.discriminator || "") && a.discriminator !== "0000" ? Number(a.discriminator)%5 : Number((BigInt(a.id)>>22n)%6n);
  return base+"embed/avatars/"+n+".png?size=64";
}
function procesarMensajes(mensajes) {
  const porAutor = new Map(), porNick = new Map();
  for (const m of mensajes.filter(m=>ID.test(m?.id||"")).sort((a,b)=>BigInt(a.id)<BigInt(b.id)?-1:BigInt(a.id)>BigInt(b.id)?1:0)) {
    const a=m.author, c=typeof m.content==="string"?m.content.trim():"";
    if (!ID.test(a?.id||"") || a.bot || a.system || m.webhook_id) continue;
    const anterior=porAutor.get(a.id);
    if (/^!quitarfoto$/i.test(c)) {
      if(anterior){porAutor.delete(a.id);porNick.delete(anterior.nick.toLowerCase());}
      continue;
    }
    const match=/^!foto[ \t]+(.+)$/i.exec(c);
    if(!match) continue;
    const nick=match[1].trim(), foto=avatar(a);
    if(!nickValido(nick)||!foto) continue;
    const clave=nick.toLowerCase(), dueño=porNick.get(clave);
    if(dueño && dueño!==a.id) continue;
    if(anterior) porNick.delete(anterior.nick.toLowerCase());
    porNick.set(clave,a.id);porAutor.set(a.id,{nick,foto});
  }
  if(porAutor.size>MAX) throw Error("Demasiadas fotos; no se publicará un registro incompleto.");
  return {version:1,fotos:[...porAutor.values()].sort((a,b)=>a.nick<b.nick?-1:a.nick>b.nick?1:0)};
}
function validarRegistro(r) {
  if(r?.version!==1||!Array.isArray(r.fotos)||r.fotos.length>MAX)throw Error("Registro de fotos inválido");
  const vistos=new Set();
  return r.fotos.map(f=>{
    if(!nickValido(f?.nick)||!urlValida(f?.foto)||vistos.has(f.nick.toLowerCase()))throw Error("Entrada de fotos inválida");
    vistos.add(f.nick.toLowerCase());
    return {nick:f.nick,foto:f.foto};
  });
}
async function bytesLimitados(r,max) {
  if(!r.ok||Number(r.headers.get("content-length"))>max||!r.body)throw Error("Respuesta inválida");
  const reader=r.body.getReader(), chunks=[];let n=0;
  try {for(;;){const {done,value}=await reader.read();if(done)break;n+=value.byteLength;if(n>max)throw Error("Respuesta demasiado grande");chunks.push(Buffer.from(value));}}
  finally {await reader.cancel().catch(()=>{});}
  return Buffer.concat(chunks,n);
}
function crearLector({fetcher=fetch,ahora=Date.now}={}) {
  let anterior=[],ultimoExito=-Infinity,intento=-Infinity,pendiente=null;
  return async function leer(){
    if(pendiente)return pendiente;
    if(ahora()-intento<60000)return ahora()-ultimoExito<30*60000?anterior:[];
    intento=ahora();
    pendiente=(async()=>{
      try {
        const r=await fetcher(REGISTRO_URL,{redirect:"error",signal:AbortSignal.timeout(8000),cache:"no-store"});
        anterior=validarRegistro(JSON.parse((await bytesLimitados(r,100000)).toString("utf8")));ultimoExito=ahora();
      }catch{}
      return ahora()-ultimoExito<30*60000?anterior:[];
    })();
    try{return await pendiente;}finally{pendiente=null;}
  };
}
module.exports={REGISTRO_URL,procesarMensajes,validarRegistro,urlValida,bytesLimitados,crearLector};
