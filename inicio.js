// Lobby 0.3.0: eventos únicamente. No canvas, bucle de cuadros, simulación ni audio de fondo.
"use strict";
(() => {
  const ini=$("inicio"); let abierto=false, turno=0;
  function navActivo(){ $("navLobby").classList.toggle("activo",abierto&&!abierta&&$("replays").hidden&&$("visor").hidden); }
  let turnoCronograma=0;
  async function cargarCronograma(forzar){
    const n=++turnoCronograma;
    $("lobbyScheduleRefresh").disabled=true;
    try{
      const d=await river.cronograma(forzar);
      if(!abierto||n!==turnoCronograma)return;
      const lista=$("lobbySchedule");lista.replaceChildren();
      $("lobbyScheduleDate").textContent=d?.fecha?(d.fecha===d.hoy?"HOY":d.fecha.split("-").reverse().join("/"))+(d.sinRed?" · sin conexión":""):"Discord";
      const aviso=texto=>{const p=document.createElement("p");p.textContent=texto;lista.append(p);};
      if(!d){aviso("Sin cronograma disponible.");return;}
      if(d.fecha>d.hoy||(d.hasta||d.fecha)<d.hoy||d.estado==="esperando"){
        $("lobbyScheduleDate").textContent="HOY"+(d.sinRed?" · sin conexión":"");
        aviso("Esperando nuevo cronograma.");return;
      }
      if(d.estado==="sin_actividad"){
        if(d.hasta!==d.fecha)$("lobbyScheduleDate").textContent=d.fecha.split("-").reverse().join("/")+" – "+d.hasta.split("-").reverse().join("/")+(d.sinRed?" · sin conexión":"");
        aviso("No hay actividad programada para hoy.");return;
      }
      if(!d.filas?.length){aviso("Esperando nuevo cronograma.");return;}
      for(const item of d.filas){
        const fila=document.createElement("div");fila.className="lobby-schedule-row";
        const hora=document.createElement("time");hora.textContent=item.hora;
        const partido=document.createElement("b");partido.textContent=item.partido||"Por definir";partido.className=!item.partido?"lobby-schedule-empty":/^OFI/.test(item.partido)?"lobby-schedule-ofi":"";
        fila.append(hora,partido);lista.append(fila);
      }
    }catch{if(abierto&&n===turnoCronograma)$("lobbyScheduleDate").textContent="Sin conexión";}
    finally{if(n===turnoCronograma)$("lobbyScheduleRefresh").disabled=false;}
  }
  $("lobbyScheduleRefresh").onclick=()=>cargarCronograma(true);
  async function actualizarLobby(){
    if(!abierto)return;
    const n=++turno, p=(aj.perfiles||[]).find(x=>x.id===aj.perfilActivo);
    const nombre=p?.nombre||aj.discordCuenta?.nombre||"Tu perfil";
    $("lobbyName").textContent=$("lobbyCenterName").textContent=nombre;
    const ava=p?avatarHtml(p):$("yoAva").innerHTML||"?";
    $("lobbyAvatar").innerHTML=$("lobbyDisc").innerHTML=ava;
    void cargarCronograma(false);
    $("lobbyRank").textContent="Perfil local";$("lobbyPoints").textContent="—";$("lobbyProgress").style.width="0%";
    for(const id of ["lobbyGames","lobbyGoals","lobbyMvp"])$(id).textContent="—";
    if(!p)return;
    try{const r=await river.competitivo(p.id);if(!abierto||n!==turno||!r)return;
      $("lobbyRank").textContent=r.rango||"Perfil local";$("lobbyPoints").textContent=r.meta?r.puntos+" / "+r.meta+" puntos":r.puntos+" puntos";
      $("lobbyProgress").style.width=(r.meta?Math.max(0,Math.min(100,100*(r.puntos-r.desde)/(r.meta-r.desde))):100)+"%";
      $("lobbyGames").textContent=r.partidos;$("lobbyGoals").textContent=r.goles;$("lobbyMvp").textContent=r.mvps;
    }catch{}
  }
  function abrirInicio(){
    if(!$("replays").hidden)cerrarReplays();
    if(!$("visor").hidden)cerrarVisor();
    abierto=true;
    if(abierta)cerrar();
    ini.hidden=false;river.panel(true);navActivo();actualizarLobby();ini.focus();
  }
  function cerrarInicio(){
    if(!abierto)return;abierto=false;++turno;
    if($("lobbyInviteDialog").open)$("lobbyInviteDialog").close();
    ini.hidden=true;navActivo();if(!abierta)river.panel(false);
  }
  function ir(id){
    if(id==="jugar"){window.buscarSalasPrincipal();return;}
    if(id==="entrenar"){cerrarInicio();river.entrenar();return;}
    if(id==="replays"){abrirReplays();return;}
    if(id==="clips"){abrirVisor();return;}
    if(id==="discord"){if(abierta!=="ajustes")abrir("ajustes");irCat("discord");}
    else if(id==="link"){if(abierta!=="jugar")abrir("jugar");$("link").focus();}
    else if(abierta!==id)abrir(id);
    navActivo();
  }
  ini.querySelectorAll("[data-lobby]").forEach(b=>b.onclick=()=>ir(b.dataset.lobby));
  $("navLobby").onclick=abrirInicio;
  document.querySelector(".escudo").onclick=()=>abierto&&!abierta&&$("visor").hidden&&$("replays").hidden?cerrarInicio():abrirInicio();
  $("lobbyResume").onclick=cerrarInicio;
  $("lobbyNews").onclick=()=>$("versionRiel").click();
  $("lobbyInvite").onclick=async()=>{
    const d=$("lobbyInviteDialog");$("lobbyInviteStatus").textContent="";
    $("lobbyInviteLink").value="";d.showModal();
    try{const s=await river.salaActual();if(d.open&&!$("lobbyInviteLink").value&&s?.link)$("lobbyInviteLink").value=s.link;}catch{}
  };
  $("lobbyCopy").onclick=async()=>{
    const t=$("lobbyInviteLink").value.trim();let code="";
    if(/^[\w-]{1,128}$/.test(t))code=t;
    else try{const u=new URL(t);if(["https:","http:"].includes(u.protocol)&&/(^|\.)haxball\.com$/i.test(u.hostname))code=u.searchParams.get("c")||"";}catch{}
    if(!/^[\w-]{1,128}$/.test(code)){$("lobbyInviteStatus").textContent="Introduce un enlace o código de Haxball válido.";return;}
    try{await river.copiar("https://www.haxball.com/play?c="+encodeURIComponent(code));$("lobbyInviteStatus").textContent="Enlace copiado. Compártelo con tus amigos.";}catch{$("lobbyInviteStatus").textContent="No se pudo copiar el enlace.";}
  };
  river.alCerrarInicio?.(cerrarInicio);river.alCompetitivo?.(()=>{if(abierto&&!abierta)actualizarLobby();});
  window.inicioAbierto=()=>abierto;window.abrirInicio=abrirInicio;window.cerrarInicio=cerrarInicio;window.actualizarLobby=actualizarLobby;window.sincronizarLobby=navActivo;
  document.addEventListener("keydown",e=>{
    if(e.key==="Escape"&&abierto&&!abierta&&$("visor").hidden&&$("replays").hidden&&!$("lobbyInviteDialog").open&&$("novedades").hidden&&$("bienvenida").hidden){e.preventDefault();e.stopPropagation();cerrarInicio();}
  },true);
  river.ajustes().then(a=>{if(!a||a.abrirEnInicio!==false)abrirInicio();}).catch(()=>abrirInicio());
})();
