// Acceso a T3A app: sólo entra quien tiene un rol permitido en el Discord de T3A.
// Discord confirma los roles; el permiso se guarda cifrado en esta PC y se vuelve a comprobar cada vez que se abre la app.
"use strict";
const fs = require("fs");

const APP_ID = "1586871255921860795";
const SERVIDOR = "1179307742326947870";
const ROLES = ["1206408713548603442"];  // para permitir otro rol, agregá su ID acá
const ROLES_CAPITANES = ["1179982117577441381","1181714219859726487"];
const PERMISO = "identify guilds.members.read";
const SIN_RED_VALE = 24 * 3600 * 1000;  // si Discord no contesta, se deja pasar a quien entró bien en el último día

const MENSAJES = {
  no: "Tu cuenta de Discord no tiene el rol para usar T3A app. Pedíselo a un administrador.",
  vencido: "Venció el permiso de Discord. Entrá de nuevo.",
  "sin-red": "No pude comprobarlo con Discord. Revisá tu internet y probá de nuevo.",
};

// "si" (tiene el rol) | "no" (no está en el server o no tiene el rol) | "vencido" | "sin-red"
async function consultarMiembro(llave, pedir = fetch) {
  try {
    const r = await pedir(`https://discord.com/api/v10/users/@me/guilds/${SERVIDOR}/member`,
      { headers: { Authorization: `Bearer ${llave}` }, cache: "no-store", signal: AbortSignal.timeout(8000) });
    if (r.status === 404) return "no";
    if (r.status === 401) return "vencido";
    if (!r.ok) return "sin-red";
    const m = await r.json();
    return Array.isArray(m.roles) ? m.roles : "no";
  } catch { return "sin-red"; }
}

async function comprobar(llave,pedir=fetch){
  const r=await consultarMiembro(llave,pedir);
  return Array.isArray(r)?(r.some(x=>ROLES.includes(x))?"si":"no"):r;
}
async function comprobarCapitan(llave,pedir=fetch){
  const r=await consultarMiembro(llave,pedir);
  return Array.isArray(r)&&r.some(x=>ROLES.includes(x))&&r.some(x=>ROLES_CAPITANES.includes(x));
}
function crearAcceso({ archivo, cifrado, pedir=fetch }) {
  let llaveActiva=null;
  const borrar = () => { try { fs.unlinkSync(archivo); } catch { /* no estaba */ } };
  const guardar = (llave) => {
    try { if (cifrado.isEncryptionAvailable()) fs.writeFileSync(archivo, JSON.stringify({ llave: cifrado.encryptString(llave).toString("base64"), visto: Date.now() })); }
    catch { /* la próxima vez se vuelve a pedir */ }
  };
  return {
    // Verificar los roles directamente con Discord en cada activación/envío.
    // El acceso offline no otorga privilegios de publicación automática.
    async puedeEnviarAutomatico(){return !!llaveActiva&&await comprobarCapitan(llaveActiva,pedir);},
    // con la llave recién dada por Discord
    async entrar(llave) {
      llaveActiva=null;
      const r = await comprobar(llave,pedir);
      if (r === "si") { llaveActiva=llave;guardar(llave); return { ok: true }; }
      if (r === "no") borrar();
      return { ok: false, mensaje: MENSAJES[r] };
    },
    // al abrir la app, con lo que quedó guardado
    async recordado() {
      llaveActiva=null;
      let g, llave;
      try { g = JSON.parse(fs.readFileSync(archivo, "utf8")); llave = cifrado.decryptString(Buffer.from(g.llave, "base64")); }
      catch { return { ok: false, mensaje: "" }; }
      const r = await comprobar(llave,pedir);
      if (r === "si") { llaveActiva=llave;guardar(llave); return { ok: true }; }
      if (r === "sin-red" && Date.now() - g.visto < SIN_RED_VALE) return { ok: true };
      if (r === "no" || r === "vencido") borrar();
      return { ok: false, mensaje: MENSAJES[r] };
    },
  };
}
module.exports = { crearAcceso, comprobar, comprobarCapitan, APP_ID, PERMISO };
