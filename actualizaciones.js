// Controlador de Releases. Busca automáticamente; descarga e instala sólo tras aceptar el aviso.
"use strict";
function crearActualizador({updater,Token,seguro,automatico,publicar,version}){
  let estado={estado:"desconocido",version}, comprobando=false, descarga=null, instalarAhora=false, manual=false, instalando=false;
  updater.autoDownload=false; // únicamente tras pulsar Actualizar
  updater.autoInstallOnAppQuit=false; // Cancelar o cerrar nunca instala una actualización
  updater.allowPrerelease=false;
  updater.allowDowngrade=false;
  function avisar(d){estado={...d,version};publicar({...estado});}
  const error=e=>{if(instalando)instalando=false;manual=false;instalarAhora=false;avisar({estado:"error",mensaje:String(e?.message||e||"Sin conexión").slice(0,160)});};
  function pausarDescarga(){
    if(descarga&&!descarga.cancelada){descarga.cancelada=true;descarga.token.cancel();}
  }
  function tick(){
    if(instalando)return;
    if(descarga){
      if(!seguro()||!manual)pausarDescarga();
      return;
    }
    if(!seguro()){if(estado.estado==="disponible"&&!estado.pendienteSala)avisar({...estado,pendienteSala:true});return;}
    if(estado.estado==="lista"&&instalarAhora){
      instalando=true;
      try{updater.quitAndInstall(true,true);}catch(e){instalando=false;error(e);}
      return;
    }
    if(estado.estado!=="disponible"||comprobando||!manual)return;
    const nueva=estado.nueva,t={token:new Token(),cancelada:false};descarga=t;
    avisar({estado:"bajando",nueva,porcentaje:0});
    Promise.resolve().then(()=>updater.downloadUpdate(t.token)).catch(e=>{
      if(!t.cancelada&&estado.estado!=="error")error(e);
    }).finally(()=>{
      if(descarga!==t)return;
      descarga=null;
      if(t.cancelada&&estado.estado!=="lista")avisar({estado:"disponible",nueva,pendienteSala:!seguro()});
      else if(estado.estado==="bajando")error("La descarga no terminó correctamente.");
      if(estado.estado==="lista")tick();
    });
  }
  function buscar(aMano=false){
    if(instalando||comprobando||descarga||estado.estado==="lista")return false;
    if(!aMano&&!automatico())return false;
    if(!seguro())return false; // el siguiente sondeo vuelve a intentarlo
    if(estado.estado==="disponible"){tick();return true;}
    comprobando=true;
    // Buscar una versión no autoriza descargarla.
    avisar({estado:"buscando"});
    Promise.resolve().then(()=>updater.checkForUpdates()).catch(e=>{if(estado.estado!=="error")error(e);}).finally(()=>{comprobando=false;tick();});
    return true;
  }
  updater.on("update-available",i=>{if(typeof i?.version==="string"&&estado.estado!=="lista")avisar({estado:"disponible",nueva:i.version,pendienteSala:!seguro()});});
  updater.on("update-not-available",()=>{if(estado.estado!=="lista")avisar({estado:"al-dia"});});
  updater.on("download-progress",p=>{
    if(!descarga||descarga.cancelada)return;
    avisar({estado:"bajando",nueva:estado.nueva,porcentaje:Math.max(0,Math.min(100,Math.round(Number(p.percent)||0)))});
  });
  updater.on("update-downloaded",i=>{avisar({estado:"lista",nueva:i.version});if(!descarga)tick();});
  updater.on("error",e=>{if(!descarga?.cancelada)error(e);});
  function instalar(){
    if(!["disponible","lista","bajando"].includes(estado.estado))return false;
    manual=true;instalarAhora=true;tick();return seguro();
  }
  function cancelar(){
    manual=false;instalarAhora=false;pausarDescarga();
  }
  return {buscar,tick,instalar,estado:()=>({...estado}),cancelar};
}
module.exports={crearActualizador};
