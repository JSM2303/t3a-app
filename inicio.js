// Lobby 0.3.0: eventos únicamente. No canvas, bucle de cuadros, simulación ni audio de fondo.
"use strict";
(() => {
  const ini=$("inicio"); let abierto=false, turno=0;
  function navActivo(){ $("navLobby").classList.toggle("activo",abierto&&!abierta&&$("replays").hidden&&$("visor").hidden); }
  async function actualizarLobby(){
    if(!abierto)return;
    const n=++turno, p=(aj.perfiles||[]).find(x=>x.id===aj.perfilActivo);
    const nombre=p?.nombre||aj.discordCuenta?.nombre||"Tu perfil";
    $("lobbyName").textContent=$("lobbyCenterName").textContent=nombre;
    const ava=p?avatarHtml(p):$("yoAva").innerHTML||"?";
    $("lobbyAvatar").innerHTML=$("lobbyDisc").innerHTML=ava;
    const recientes=$("lobbyRecent"); recientes.replaceChildren();
    for(const r of (aj.salasRecientes||[]).slice(0,3)){
      const b=document.createElement("button");b.textContent=r.nombre||r.codigo;b.title="Abrir "+b.textContent;
      b.onclick=()=>{if(abierta!=="jugar")abrir("jugar");entrarDesdePanel(r.codigo,b,r.nombre);};recientes.append(b);
    }
    if(!recientes.children.length){const el=document.createElement("p");el.textContent="No hay salas recientes.";recientes.append(el);}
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
    if(e.key==="Escape"&&abierto&&!abierta&&$("visor").hidden&&$("replays").hidden&&!$("lobbyInviteDialog").open&&!$("grupoDialog")?.open&&$("novedades").hidden&&$("bienvenida").hidden){e.preventDefault();e.stopPropagation();cerrarInicio();}
  },true);
  river.ajustes().then(a=>{if(!a||a.abrirEnInicio!==false)abrirInicio();}).catch(()=>abrirInicio());
})();
