// UI social independiente. Sin bucle de dibujo, sin capturar teclas del juego.
"use strict";
(()=>{
 const el=id=>document.getElementById(id), dialog=el("grupoDialog");
 let estado=null,iceServers=[],stream=null,muted=false,conectado=false,ocupado=false,poll=null,cola=Promise.resolve(),fallos=0,gen=0,vozPendiente=false;
 let claveFichas="",clavePanel="",claveNav="",peers=new Map(),vozGrupo=null;
 const msg=t=>{if(dialog.open)el("grupoEstado").textContent=t;};
 const boton=(texto,fn)=>{const b=document.createElement("button");b.className="grupo-pill";b.textContent=texto;b.onclick=fn;return b;};
 function avatar(p){const a=document.createElement("span");a.className="grupo-avatar";a.textContent=p.nombre?.slice(0,2).toUpperCase()||"?";
   if(p.foto&&/^https:\/\/cdn\.discordapp\.com\/(avatars|embed\/avatars)\//.test(p.foto)){const i=document.createElement("img");i.src=p.foto;i.alt="";i.onerror=()=>{a.textContent=p.nombre?.slice(0,2).toUpperCase()||"?";};a.replaceChildren(i);}return a;}
 function ficha(p){const b=document.createElement("button");b.className="grupo-ficha";b.title="Discord: "+p.usuario;b.onclick=abrir;
   const n=document.createElement("strong");n.textContent=p.nombre;const s=document.createElement("small");s.textContent=p.voz?(p.mute?"MIC SILENCIADO":"● EN VOZ"):"● EN EL GRUPO";if(p.voz&&!p.mute)s.className="activa";b.append(avatar(p),n,s);return b;}
 function hueco(txt){const b=boton("",abrir);b.className="lobby-invite";const icon=document.createElement("b"),label=document.createElement("small");icon.textContent="＋";label.textContent=txt;b.append(icon,label);return b;}
 function fila(p,detalle,acciones){const r=document.createElement("div");r.className="grupo-persona";const n=document.createElement("span");n.textContent=p.nombre+(detalle?" · "+detalle:"");r.append(avatar(p),n,...acciones);return r;}
 function comando(a,d={}){const g=gen;const tarea=cola.then(async()=>{if(g!==gen)return null;const r=await river.grupo(a,d);if(g!==gen)return null;if(r?.error)throw Error(r.error);if(r?.estado)await recibir(r.estado);return r;});cola=tarea.catch(()=>{});return tarea;}
 const accion=(a,d)=>comando(a,d).catch(e=>msg(e.message));
 function abrir(){
   if(!window.inicioAbierto?.())window.abrirInicio?.();
   if(!dialog.open)dialog.showModal();clavePanel="";render();if(!conectado)river.grupo("config").then(r=>msg(r?.configurado?"":"El administrador debe habilitar el servidor de grupos antes de conectarse.")).catch(()=>msg("Servicio no disponible."));
 }
 function render(){
   const g=estado?.grupo,miembros=g?.miembros||[],otros=miembros.filter(p=>p.id!==estado?.yo.id);
   const nav=JSON.stringify([conectado,miembros.length,estado?.invitaciones?.length,estado?.solicitudes?.length]);if(nav!==claveNav){claveNav=nav;el("navGrupo").hidden=!conectado;el("grupoNavCuenta").textContent=g?miembros.length+"/4":(estado?.invitaciones?.length||estado?.solicitudes?.length||"");}
   if(!el("inicio").hidden){
     const k=JSON.stringify([otros,!!g,!!stream,muted]);if(k!==claveFichas){claveFichas=k;
       el("grupoIzquierda").replaceChildren(otros[0]?ficha(otros[0]):hueco("INVITAR"));
       el("grupoDerecha").replaceChildren(otros[1]?ficha(otros[1]):hueco("AMIGOS"));
       el("grupoExtra").hidden=!otros[1]&&!otros[2];el("grupoExtra").replaceChildren(otros[2]?ficha(otros[2]):hueco("INVITAR"));
       el("grupoControles").hidden=!g;el("grupoVozLobby").textContent=stream?(muted?"Mic silenciado":"Mic activo"):"Activar voz";
     }
   }
   if(!dialog.open)return;
   el("grupoLogin").hidden=conectado;el("grupoContenido").hidden=!conectado;
   if(!conectado)return;
   const key=JSON.stringify([estado?.yo, g,estado?.amigos,estado?.solicitudes,estado?.invitaciones,!!stream,muted]);if(key===clavePanel)return;clavePanel=key;
   el("grupoTitulo").textContent=g?"Grupo privado · "+miembros.length+"/4":"Sin grupo";
   el("grupoCrear").hidden=!!g;el("grupoSalir").hidden=!g;el("grupoCodigoArea").hidden=!g;el("grupoCodigo").value=g?.codigo||"";
   el("grupoChatArea").hidden=!g;el("grupoVoz").textContent=stream?"Salir de voz":"Activar voz";el("grupoMute").hidden=!stream;el("grupoMute").textContent=muted?"Activar mic":"Silenciar";
   el("grupoMiembros").replaceChildren(...miembros.map(p=>fila(p,p.id===g.lider?"Líder":p.voz?(p.mute?"Mic apagado":"En voz"):"En grupo",g.lider===estado.yo.id&&p.id!==estado.yo.id?[boton("Expulsar",()=>accion("expulsar",{id:p.id}))]:[])));
   el("grupoInvitaciones").replaceChildren(...(estado.invitaciones||[]).map(i=>{const r=document.createElement("div");r.className="grupo-linea";const n=document.createElement("span");n.textContent=i.de+" te invita";r.append(n,boton("Unirme",()=>accion("unir",{codigo:i.codigo})));return r;}));
   el("grupoSolicitudes").replaceChildren(...(estado.solicitudes||[]).map(p=>fila(p,"Solicitud",[boton("Aceptar",()=>accion("aceptar",{id:p.id})),boton("Rechazar",()=>accion("rechazar",{id:p.id}))])));
   el("grupoAmigos").replaceChildren(...(estado.amigos||[]).map(p=>fila(p,p.online?"Conectado":"Desconectado",[...(g&&p.online&&!miembros.some(m=>m.id===p.id)?[boton("Invitar",()=>comando("invitar",{id:p.id}).then(()=>msg("Invitación enviada.")).catch(e=>msg(e.message)))]:[]),boton("Quitar",()=>accion("eliminar",{id:p.id}))])));
   const mensajes=el("grupoMensajes"),last=mensajes.lastElementChild?.dataset.mid;
   if(last!==(g?.mensajes||[]).at(-1)?.id){mensajes.replaceChildren(...(g?.mensajes||[]).map(m=>{const p=document.createElement("p"),b=document.createElement("b");p.dataset.mid=m.id;b.textContent=m.autor+": ";p.append(b,document.createTextNode(m.texto));return p;}));mensajes.scrollTop=mensajes.scrollHeight;}
 }
 function cerrarPeer(id){const p=peers.get(id);if(!p)return;peers.delete(id);p.pc.close();p.audio?.remove();}
 function pararLocal(){for(const id of [...peers.keys()])cerrarPeer(id);stream?.getTracks().forEach(t=>t.stop());stream=null;vozGrupo=null;muted=false;clavePanel="";claveFichas="";}
 async function enviarSenal(id,epoca,dato){try{const r=await river.grupo("senal",{id,epoca,dato});if(r?.error)throw Error(r.error);}catch{ /* una salida de grupo puede invalidar una señal en tránsito */ }}
 function peer(p){
   let actual=peers.get(p.id);if(actual?.epoca===p.epoca)return actual;if(actual)cerrarPeer(p.id);
   const pc=new RTCPeerConnection({iceServers});const nodo={pc,epoca:p.epoca,candidatos:[],audio:null};peers.set(p.id,nodo);
   for(const t of stream.getTracks())pc.addTrack(t,stream);
   pc.onicecandidate=e=>{if(e.candidate)enviarSenal(p.id,p.epoca,{tipo:"ice",candidate:e.candidate.toJSON()});};
   pc.ontrack=e=>{if(!nodo.audio){nodo.audio=document.createElement("audio");nodo.audio.autoplay=true;nodo.audio.srcObject=e.streams[0]||new MediaStream([e.track]);document.body.append(nodo.audio);nodo.audio.play().catch(()=>msg("Permite audio para escuchar al grupo."));}};
   pc.onconnectionstatechange=()=>{if(pc.connectionState==="failed")msg("No se pudo conectar la voz con "+p.nombre+". Revisa la configuración TURN.");};
   return nodo;
 }
 async function sincronizarVoz(s){
   const g=s.grupo,yo=g?.miembros.find(x=>x.id===s.yo.id);
   if(!stream)return;
   if(!g||vozGrupo!==g.codigo){pararLocal();return;}if(!yo?.voz){if(!vozPendiente)pararLocal();return;}
   const otros=g.miembros.filter(p=>p.id!==s.yo.id&&p.voz);
   for(const [id,p] of peers)if(!otros.some(x=>x.id===id&&x.epoca===p.epoca))cerrarPeer(id);
   for(const p of otros)if(!peers.has(p.id)){
     const n=peer(p);if(s.yo.id.localeCompare(p.id)<0){try{await n.pc.setLocalDescription(await n.pc.createOffer());enviarSenal(p.id,p.epoca,{tipo:"offer",sdp:n.pc.localDescription.sdp});}catch{}}
   }
   for(const sig of s.senales||[]){
     if(sig.para!==yo.epoca)continue;const p=otros.find(x=>x.id===sig.de&&x.epoca===sig.epoca);if(!p)continue;
     const n=peer(p);const x=sig.dato;
     try{
       if(x.tipo==="ice"){if(n.pc.remoteDescription)await n.pc.addIceCandidate(x.candidate);else n.candidatos.push(x.candidate);}
       else if(x.tipo==="offer"||x.tipo==="answer"){await n.pc.setRemoteDescription({type:x.tipo,sdp:x.sdp});for(const c of n.candidatos.splice(0))await n.pc.addIceCandidate(c).catch(()=>{});
         if(x.tipo==="offer"){await n.pc.setLocalDescription(await n.pc.createAnswer());enviarSenal(p.id,p.epoca,{tipo:"answer",sdp:n.pc.localDescription.sdp});}}
     }catch{msg("No se pudo sincronizar una conexión de voz.");}
   }
 }
 async function recibir(s){estado=s;await sincronizarVoz(s);render();}
 function programar(){clearTimeout(poll);if(!conectado)return;poll=setTimeout(async()=>{try{await comando("estado");fallos=0;}catch(e){msg(e.message);if(++fallos>=3){desconectar();msg("Conexión perdida. Vuelve a conectar.");return;}}programar();},1800);}
 async function conectar(){if(ocupado)return;ocupado=true;el("grupoConectar").disabled=true;msg("Preparando servidor y autorización de Discord… (puede tardar un minuto)");try{
   const r=await river.grupo("conectar");if(!r?.ok||!r.estado)throw Error(r?.error||r?.mensaje||"No se pudo conectar.");
   ++gen;conectado=true;fallos=0;iceServers=Array.isArray(r.iceServers)?r.iceServers:[];await recibir(r.estado);msg("Discord conectado · "+estado.yo.nombre);programar();
 }catch(e){msg(e.message);}finally{ocupado=false;el("grupoConectar").disabled=false;}}
 function desconectar(){++gen;clearTimeout(poll);conectado=false;pararLocal();estado=null;river.grupo("desconectar").catch(()=>{});el("grupoResultados").replaceChildren();render();}
 async function voz(){if(vozPendiente)return;vozPendiente=true;const g=gen;
   try{if(stream){pararLocal();await comando("voz",{activa:false,mute:true});render();return;}
     if(!estado?.grupo)return abrir();const codigo=estado.grupo.codigo;
     const nuevo=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true,autoGainControl:true},video:false});
     if(g!==gen||estado?.grupo?.codigo!==codigo){nuevo.getTracks().forEach(t=>t.stop());return;}
     stream=nuevo;vozGrupo=codigo;muted=false;
     await comando("voz",{activa:true,mute:false});render();
   }catch(e){pararLocal();if(conectado)accion("voz",{activa:false,mute:true});render();msg("Voz no disponible: "+e.message);}
   finally{vozPendiente=false;}
 }
 async function mute(){if(!stream)return voz();muted=!muted;for(const t of stream.getAudioTracks())t.enabled=!muted;render();try{await comando("voz",{activa:true,mute:muted});}catch(e){msg(e.message);}}
 el("grupoInvitar").onclick=abrir;el("grupoAbrir").onclick=abrir;el("navGrupo").onclick=abrir;el("grupoChatLobby").onclick=abrir;el("grupoVozLobby").onclick=()=>stream?mute():voz();
 el("grupoCerrar").onclick=()=>dialog.close();el("grupoConectar").onclick=conectar;el("grupoDesconectar").onclick=desconectar;
 el("grupoCrear").onclick=()=>accion("crear");el("grupoSalir").onclick=()=>accion("salir");
 el("grupoUnir").onclick=()=>accion("unir",{codigo:el("grupoUnirCodigo").value});el("grupoCopiar").onclick=async()=>{try{await river.copiar(el("grupoCodigo").value);msg("Código copiado. Compártelo sólo con tus amigos.");}catch{msg("No se pudo copiar.");}};
 el("grupoBuscar").onclick=async()=>{try{const r=await comando("buscar",{q:el("grupoBuscarTexto").value});const lista=r?.resultados||[];el("grupoResultados").replaceChildren(...lista.map(p=>fila(p,p.usuario,[boton("Añadir",()=>comando("solicitar",{id:p.id}).then(()=>msg("Solicitud enviada.")).catch(e=>msg(e.message)))])));if(!lista.length)msg("No se encontró ese usuario conectado a T3A.");}catch(e){msg(e.message);}};
 el("grupoMensajeForm").onsubmit=async e=>{e.preventDefault();const t=el("grupoMensaje").value;try{await comando("mensaje",{texto:t});if(el("grupoMensaje").value===t)el("grupoMensaje").value="";}catch(e){msg(e.message);}};
 el("grupoVoz").onclick=voz;el("grupoMute").onclick=mute;el("grupoSala").onclick=()=>{dialog.close();el("lobbyInvite").click();};
 new MutationObserver(()=>{if(!el("inicio").hidden)render();else if(dialog.open)dialog.close();}).observe(el("inicio"),{attributes:true,attributeFilter:["hidden"]});
 window.addEventListener("pagehide",()=>{pararLocal();clearTimeout(poll);});
 render();
})();
