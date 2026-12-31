"use strict";
// No call on startup, no polling. All actions originate from a visible settings button.
(()=>{
  const $=id=>document.getElementById(id);
  let estado=null,ocupado=false;
  function pintar(){
    $("fkRead").disabled=ocupado;
    $("fkApply").disabled=ocupado||!estado?.ok||estado.respaldo||!$("fkConsent").checked;
    $("fkRestore").disabled=ocupado||!estado?.respaldo||!!estado.conflicto;
    $("fkForce").disabled=ocupado||!estado?.conflicto||!$("fkForceConsent").checked;
    $("fkConflicto").hidden=!estado?.conflicto;
    $("fkDelay").disabled=$("fkRepeat").disabled=$("fkConsent").disabled=ocupado||!!estado?.respaldo;
    $("fkForceConsent").disabled=ocupado;
  }
  function resumen(r){
    if(!r?.ok)return r?.mensaje||"No disponible.";
    const a=r.actual;
    return (r.activo?"Perfil T3A activo. ":r.respaldo?"Copia de recuperación disponible. ":"Sin cambios de T3A. ")+
      "FilterKeys de Windows "+((a.flags&1)?"activo":"desactivado")+" · aceptación "+a.wait+" ms · inicio "+a.delay+" ms · repetición "+a.repeat+" ms · rebote "+a.bounce+" ms.";
  }
  async function accion(tipo){
    if(ocupado)return;
    if(tipo==="activar"&&(!estado?.ok||estado.respaldo||!$("fkConsent").checked))return;
    if(tipo==="restaurar"&&(!estado?.respaldo||estado.conflicto))return;
    if(tipo==="restaurar-confirmado"&&(!estado?.conflicto||!$("fkForceConsent").checked))return;
    const delay=Number($("fkDelay").value),repeat=Number($("fkRepeat").value);
    if(tipo==="activar"&&(!Number.isInteger(delay)||delay<50||delay>1000||!Number.isInteger(repeat)||repeat<15||repeat>200)){
      $("fkEstado").textContent="Introduce valores dentro de los límites (50–1000 ms y 15–200 ms).";return;
    }
    ocupado=true;pintar();
    $("fkEstado").textContent="Consultando Windows…";
    try{
      const r=await river.tecladoWindows(tipo,delay,repeat);
      estado=tipo==="estado"?r:await river.tecladoWindows("estado");
      $("fkEstado").textContent=(tipo==="estado"?"":(r?.mensaje||"No se completó la acción.")+" ")+resumen(estado);
    }catch(e){estado=null;$("fkEstado").textContent="No se pudo comunicar con el componente de teclado.";}
    finally{$("fkConsent").checked=$("fkForceConsent").checked=false;ocupado=false;pintar();}
  }
  $("fkRead").onclick=()=>accion("estado");
  $("fkApply").onclick=()=>accion("activar");
  $("fkRestore").onclick=()=>accion("restaurar");
  $("fkForce").onclick=()=>accion("restaurar-confirmado");
  $("fkConsent").onchange=$("fkForceConsent").onchange=pintar;
  pintar();
})();
