// Transporte aislado de Haxball: nunca transmite tokens al renderer.
"use strict";
function direccion(raw){
  try{const u=new URL(raw);if(u.username||u.password||u.search||u.hash)return null;
    if(u.protocol!=="https:"&&!(u.protocol==="http:"&&["localhost","127.0.0.1","[::1]"].includes(u.hostname)))return null;
    return u.href.replace(/\/$/,"")+"/social";
  }catch{return null;}
}
function crearCliente({url,fetcher=fetch}){
 const endpoint=direccion(url);let sesion="",generacion=0;
 async function preparar(){
  if(!endpoint)throw Error("El servidor de grupos aún no está configurado.");
  const hasta=Date.now()+110000;
  do{
    try{const r=await fetcher(endpoint.slice(0,-7)+"/health",{method:"GET",redirect:"error",signal:AbortSignal.timeout(Math.max(1,Math.min(20000,hasta-Date.now())))});
      if(r.ok&&(await r.json()).ok===true)return;
    }catch{}
    if(Date.now()<hasta)await new Promise(r=>setTimeout(r,2000));
  }while(Date.now()<hasta);
  throw Error("El servidor de grupos aún no está listo. Vuelve a intentar.");
 }
 async function pedir(accion,dato={},token=sesion){
  if(!endpoint)throw Error("El servidor de grupos aún no está configurado.");
  const r=await fetcher(endpoint,{method:"POST",headers:{"Content-Type":"application/json",...(token?{Authorization:"Bearer "+token}:{})},body:JSON.stringify({accion,dato}),redirect:"error",signal:AbortSignal.timeout(9000)});
  const j=await r.json();if(!r.ok){if(r.status===401&&token===sesion)sesion="";throw Error(j.error||"Servicio no disponible.");}return j;
 }
 return {configurado:!!endpoint,preparar,async login(token){const g=++generacion;const r=await pedir("login",{token},"");if(g!==generacion)throw Error("Conexión cancelada.");sesion=r.sesion;return {estado:r.estado,iceServers:r.iceServers};},
  async accion(a,d){if(!sesion)throw Error("Conecta Discord primero.");return pedir(a,d);},
  cerrar(){++generacion;const token=sesion;sesion="";if(token)pedir("logout",{},token).catch(()=>{});}
 };
}
module.exports={crearCliente,direccion};
