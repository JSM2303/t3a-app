"use strict";
// No interval, input hook or key injection. Only an explicit action calls the native helper.
const fs=require("node:fs");
const {execFileSync}=require("node:child_process");
const CAMPOS=["flags","wait","delay","repeat","bounce"];
const entero=(x,min,max)=>Number.isInteger(x)&&x>=min&&x<=max;
const valido=x=>!!x&&CAMPOS.every(k=>entero(x[k],0,k==="flags"?0xffffffff:20000));
const igual=(a,b)=>valido(a)&&valido(b)&&CAMPOS.every(k=>a[k]===b[k]);
const perfil=(previo,delay,repeat)=>({...previo,flags:(previo.flags|1)>>>0,wait:1,delay,repeat,bounce:0});
function crearTeclado({ruta,archivo,habilitado=()=>process.platform==="win32",ejecutar=execFileSync,disco=fs}){
  let propio=false;
  const error=mensaje=>({ok:false,mensaje});
  function nativo(accion,v){
    const datos=accion==="read"?["read"]:["set",...CAMPOS.map(k=>String(v[k]))];
    const r=JSON.parse(String(ejecutar(ruta(),datos,{encoding:"utf8",windowsHide:true,shell:false,timeout:3000,maxBuffer:8192})));
    if(!valido(r))throw Error("Respuesta de teclado inválida.");
    return r;
  }
  function respaldo(){
    if(!disco.existsSync(archivo))return null;
    const r=JSON.parse(disco.readFileSync(archivo,"utf8"));
    if(r.version!==1||!valido(r.anterior)||!valido(r.aplicado))throw Error("Copia de seguridad inválida; no se modificó Windows.");
    return r;
  }
  function borrar(){disco.unlinkSync(archivo);propio=false;}
  function estado(){
    if(!habilitado())return error("Disponible sólo en Windows.");
    try{
      const actual=nativo("read"),r=respaldo();
      return {ok:true,actual,respaldo:!!r,activo:!!r&&igual(actual,r.aplicado)&&!igual(actual,r.anterior),conflicto:!!r&&!igual(actual,r.aplicado)&&!igual(actual,r.anterior)};
    }catch(e){return error("No se pudo leer el teclado de Windows: "+e.message);}
  }
  function activar(delay,repeat){
    if(!habilitado())return error("Disponible sólo en Windows.");
    if(!entero(delay,50,1000)||!entero(repeat,15,200))return error("Valores fuera del intervalo permitido.");
    let r;
    try{
      if(respaldo())return error("Primero restaura la configuración anterior.");
      const anterior=nativo("read"),aplicado=perfil(anterior,delay,repeat);
      if(igual(anterior,aplicado))return {ok:true,mensaje:"Windows ya utiliza esos valores."};
      r={version:1,anterior,aplicado};
      // Never overwrite an existing recovery file, even after previous crash.
      disco.writeFileSync(archivo,JSON.stringify(r),{flag:"wx",mode:0o600,flush:true});
    }catch(e){return error("No se pudo preparar una copia de seguridad: "+e.message);}
    try{
      const actual=nativo("set",r.aplicado);
      if(!igual(actual,r.aplicado))throw Error("Windows ajustó los valores solicitados.");
      propio=true;
      return {ok:true,mensaje:"Repetición activada para esta sesión."};
    }catch(e){
      // A failed write may have changed state. Retain recovery file if rollback fails.
      try{
        if(igual(nativo("read"),r.anterior)||igual(nativo("set",r.anterior),r.anterior)){borrar();return error(e.message+" Se recuperó la configuración anterior.");}
      }catch{}
      return error(e.message+" Conservamos la copia de seguridad; usa Restaurar.");
    }
  }
  function restaurar(forzar=false){
    if(!habilitado())return error("Disponible sólo en Windows.");
    try{
      const r=respaldo();
      if(!r)return {ok:true,mensaje:"No hay cambios de T3A que restaurar."};
      const actual=nativo("read");
      if(igual(actual,r.anterior)){borrar();return {ok:true,mensaje:"La configuración original ya está activa."};}
      if(!forzar&&!igual(actual,r.aplicado))return error("Windows cambió después de aplicar el perfil; no se sobrescribirá automáticamente.");
      if(!igual(nativo("set",r.anterior),r.anterior))return error("Windows no confirmó la restauración. Se conserva la copia de seguridad.");
      borrar();return {ok:true,mensaje:"Configuración original restaurada."};
    }catch(e){return error("No se pudo restaurar: "+e.message);}
  }
  function cerrar(){return propio?restaurar(false):{ok:true};}
  return {estado,activar,restaurar,cerrar};
}
module.exports={crearTeclado,perfil,valido,igual};
