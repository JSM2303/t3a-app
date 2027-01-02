// Corre adentro de Haxball (también en su iframe). No cambia cómo se juega ni cómo se ve la sala:
// solo suma el "VOS" al lado de tu nick (sin tapar el clic de la SS), avisa cuando hay gol,
// agranda tus atajos del chat y esconde los mensajes de quien silenciaste (sólo para vos).
const { ipcRenderer, webFrame } = require("electron");
ipcRenderer.on("t3a-prioridad-raw",()=>{
  if(ajustes.ab?.raw&& !document.hidden&&document.hasFocus()&&document.querySelector(".game-view")&&
     !document.activeElement?.matches("input,textarea,[contenteditable=true]"))
    document.dispatchEvent(new Event("t3a-prioridad-raw"));
});
// Registrar antes de los atajos de juego/macros. Sin IPC por tecla:
// el evento DOM comparte la cancelación entre el preload y el mundo de Haxball.
window.addEventListener("keydown",e=>{
  if(!e.ctrlKey||e.altKey||e.metaKey||e.isComposing)return;
  const mas=e.key==="+"||e.key==="="||e.code==="Equal"||e.code==="NumpadAdd"||e.keyCode===107||e.keyCode===187;
  const menos=e.key==="-"||e.key==="−"||e.code==="Minus"||e.code==="NumpadSubtract"||e.keyCode===109||e.keyCode===189;
  if(!mas&&!menos)return;
  if(!document.querySelector(".game-view"))return;
  const recibido=!document.dispatchEvent(new Event(mas?"t3a-zoom-mas":"t3a-zoom-menos",{cancelable:true}));
  if(recibido){e.preventDefault();e.stopImmediatePropagation();}
},true);


let vistaMarcador=null, relojFuente=null, relojDestino=null, observadorReloj=null;
const DURACION_GO3L=3000;
let ajustes = { marcarVos: true, nickManual: "", festejoGol: true, festejoVictoria: true, fuegosBienvenida: true, pirotecnia: true, sinAnuncios: true,
                silenciados: [], atajosChat: [], clips: true, escala: 1 };
try { ajustes = ipcRenderer.sendSync("ajustes-ya") || ajustes; } catch { /* se piden de nuevo abajo */ }
ipcRenderer.invoke("ajustes").then((a) => { ajustes = a; revisar(); }).catch(() => {});
ipcRenderer.on("ajustes", (e, a) => { if(a.perfilCompetitivo===false||a.estadisticas===false||a.perfilActivo!==ajustes.perfilActivo)perfilCompetitivoPartido=null;ajustes = a; if(a.modoCompetitivo===true||a.modoEquipoLigero===true){cancelarRepeticion();cerrarFestejo();quitarGO3L();} ponerCapa(); ponerEscala(); if(a.modoCompetitivo===true||a.modoEquipoLigero===true)apagarClips(); sincronizarHinchada(!!enPartido); ponerTema(); ponerMarcador(); ponerChat(); setTimeout(() => pedirFotos(true), 300); limpiarVos(); mostrarSilenciados(); revisar(); });

const clipSeg = () => ([15, 30, 45, 60].includes(ajustes.clipSeg) ? ajustes.clipSeg : 30);
// ---------- la capa de T3A en la cancha (capa_sala.js): sus ajustes ----------
// Se dejan antes de que Haxball cargue; si ya está jugando, los toma en el momento.
function ponerCapa() {
  try {
    const capa = { pisadas:false,sueloRasgado:true,...(ajustes.capa || {}), estadisticas:ajustes.estadisticas!==false,estadisticasAvanzadas:ajustes.estadisticasAvanzadas!==false, pelFoto:ajustes.pelFoto||"", cacheCompacta:ajustes.cacheCompacta===true,cacheEstadio:ajustes.cacheEstadio!==false,cacheCancha:ajustes.cacheCancha!==false,franjasCercanas:ajustes.franjasCercanas===true,materialCercanoOrigen:ajustes.materialCercanoOrigen!==false,camaraCercanaRapida:ajustes.camaraCercanaRapida!==false,cacheArcosCercanos:ajustes.cacheArcosCercanos===true,calidadArena:ajustes.calidadArena||"alta",calidadCancha:ajustes.calidadCancha||"alta",medirDibujo:ajustes.medirDibujo===true,zoomRueda:ajustes.zoomRueda===true,pasoZoom:ajustes.pasoZoom||20, protegerLatencia:ajustes.protegerLatencia!==false,priorizarRed:ajustes.priorizarRed!==false, fuegosBienvenida:ajustes.fuegosBienvenida!==false, pirotecnia:ajustes.pirotecnia!==false, festejoVisual: true, golVisual: ajustes.festejoGol !== false, victoriaVisual: ajustes.festejoVictoria !== false, fps: Number(ajustes.fps) || 0, conexion: ajustes.conexion || "auto", camisetas: ajustes.kits || null, clipSeg: clipSeg(), graba: ajustes.clips !== false || ajustes.repeticionGol !== false };
    capa.escalaPreferida=[1,.75,.5,.35,.25].includes(Number(ajustes.escala))?Number(ajustes.escala):1;
    capa.modoCompetitivo=ajustes.modoCompetitivo===true;
    capa.modoEquipoLigero=ajustes.modoEquipoLigero===true;
    if(capa.modoEquipoLigero){capa.festejoVisual=false;capa.golVisual=false;capa.victoriaVisual=false;}
    // Combinar sólo arcos y gradas inmóviles cerca de la cámara; misma optimización para todos los backends.
    capa.cacheArcosCercanos=ajustes.ab?.arcosOff!==true;
    capa.cacheCanchaCompleta=ajustes.cacheCanchaCompleta!==false;
    capa.dibujoOptimizado=ajustes.ab?.dibujoOriginal!==true;
    capa.camaraPanoramica=ajustes.camaraPanoramica!==false;
    capa.arenaEstilo=capa.arenaEstilo||"monumental";
    if(ajustes.modoCompetitivo===true||ajustes.ab?.visualLigero){
      Object.assign(capa,{festejoVisual:false,golVisual:false,victoriaVisual:false,fuegosBienvenida:false,pirotecnia:false,
        movimientoTribuna:false,lucesTribuna:false,bengalasTribuna:false,humoTribuna:false,chispasTribuna:false,
        arenaT3A:false,estadio:"no",redT3A:false,sombraFichas:false,relieveFichas:false,pastoRealista:false,pisoFutsal:"no",
        pisadas:false,sueloRasgado:false,genteT3A:false,estela:false,halo:false,mini:false,toque:"no",falseo:false,pelota:"no",pelFoto:"",
        camisetas:null,calidadCancha:"baja",protegerLatencia:true,medirDibujo:false,sonPalo:false,sonGol:false,sonSilbato:false,sonTiros:false,graba:ajustes.clips!==false||ajustes.repeticionGol!==false,fps:Number(ajustes.fps)||0});
    }
    webFrame.executeJavaScript(`window.__riverCapa=${JSON.stringify(capa)};window.__RC&&window.__RC.ajustar(window.__riverCapa);0`).catch(() => {});
  } catch { /* el marco se está cerrando */ }
}
let ultimaVistaPartido=null;
function ponerVistaPartido(si){
  si=!!si;if(si===ultimaVistaPartido)return;ultimaVistaPartido=si;
  webFrame.executeJavaScript(`window.__t3aVistaPartido=${si};window.__RC?.vistaPartido?.(${si});0`).catch(()=>{ultimaVistaPartido=null;});
}
ipcRenderer.on("t3a-vista-partido",(e,si)=>ponerVistaPartido(si));
try{ponerVistaPartido(ipcRenderer.sendSync("t3a-vista-partido-ya"));}catch{}
ponerCapa();
// si la capa guarda los últimos segundos (posiciones, no video), los clips y la repetición salen de ahí: no pesan mientras jugás
let capaGraba = false, capaRepite=false, capaConsultada=false;
const pedirCapa = (codigo) => webFrame.executeJavaScript(codigo);
function mirarCapa() { return pedirCapa("({graba:!!window.__RC?.graba(),repite:!!window.__RC?.repite?.()})").then((v) => { capaGraba=v?.graba===true;capaRepite=v?.repite===true;capaConsultada=true;return capaGraba; }).catch(() => capaGraba); }
window.addEventListener("river-fps-frenado", () => cartelito("Las teclas estaban llegando tarde: volví los FPS al ritmo del monitor"));

// ---------- gráficos: escala de resolución ----------
// Es la misma opción «Resolution Scaling» de Haxball (localStorage resolution_scale): se deja antes de que
// Haxball arranque, así que vale desde que se abre.
function ponerEscala() {
  try { localStorage.setItem("resolution_scale", String([1,.75,.5,.35,.25].includes(Number(ajustes.escala))?Number(ajustes.escala):1)); } catch { /* sin almacenamiento */ }
}
ponerEscala();
ipcRenderer.on("festejo", (e, { tipo }) => { if (document.querySelector(".game-view") && canchaDelJuego()) festejar(tipo, true); });

const avisar = (evento) => ipcRenderer.send("juego", evento);

// ---------- quién soy ----------
function miNick() {
  if (ajustes.nickManual && ajustes.nickManual.trim()) return ajustes.nickManual.trim();
  try {
    const crudo = localStorage.getItem("player_name");  // donde Haxball guarda tu nick
    if (!crudo) return null;
    try { const v = JSON.parse(crudo); if (typeof v === "string") return v.trim(); } catch { /* no era JSON */ }
    return crudo.trim();
  } catch { return null; }
}

// ---------- estilos del VOS ----------
// la columna de publicidad de Haxball (.rightbar, a la derecha de la página) y los anuncios de Google
const SIN_ANUNCIOS = `
  .rightbar, ins.adsbygoogle, [id^="google_ads"], [id^="div-gpt-ad"], .adsbygoogle,
  iframe[src*="doubleclick.net"], iframe[src*="googlesyndication.com"], iframe[src*="amazon-adsystem.com"]{display:none!important}`;

function ponerSinAnuncios() {
  if (!document.head) return;
  let s = document.getElementById("river-hax-sin-anuncios");
  const quiero = ajustes.sinAnuncios !== false;
  if (quiero && !s) {
    s = document.createElement("style");
    s.id = "river-hax-sin-anuncios";
    s.textContent = SIN_ANUNCIOS;
    document.head.appendChild(s);
  } else if (!quiero && s) s.remove();
}

// ---------- lo que la lista de salas y la sala le piden a la app ----------
const guardarAjuste = (cambios) => ipcRenderer.invoke("guardar-ajustes", cambios).catch(() => {});
const abrirSalaRiver = (texto) => ipcRenderer.invoke("sala", texto).catch(() => {});
const pedirClub = () => ipcRenderer.invoke("club-resumen");
const abrirDiscord = () => ipcRenderer.invoke("abrir-discord").catch(() => {});
const abrirPagina = () => ipcRenderer.invoke("pagina-club").catch(() => {});

// ---------- lista de salas: buscador, pestañas, favoritas, filtros rápidos, ocupación y «pegar link» ----------
// Sólo se agregan cosas alrededor de la lista de Haxball y se esconden filas: la lista, la selección, el doble clic
// para entrar y los botones de Haxball siguen siendo los de Haxball.
const SALAS_CSS = `
/* lo nuestro que está escondido se esconde de verdad (si no, un display:flex le gana al hidden) */
[class^="rv-"][hidden],[class*=" rv-"][hidden],.rv-costado [hidden]{display:none!important}
.roomlist-view{flex-direction:row!important;gap:18px}
.roomlist-view>.dialog{position:relative!important;width:min(900px,calc(100vw - var(--rv-riel) - 400px))!important;max-width:none!important;min-width:560px;
  height:min(800px,calc(100vh - 36px))!important;max-height:none!important;padding:18px 20px 16px!important;box-sizing:border-box}
@media (min-width:1480px){.roomlist-view>.dialog{width:min(900px,calc(100vw - var(--rv-riel) - 720px))!important}}
.rv-noticias{display:none!important}
@media (max-width:1060px){.roomlist-view>.dialog{width:min(900px,calc(100vw - var(--rv-riel) - 30px))!important}.rv-costado{display:none!important}}
.rv-noticias{width:300px;flex:none;align-self:center;height:min(800px,calc(100vh - 36px));box-sizing:border-box;display:flex;flex-direction:column;
  padding:16px 0 0!important;font-family:var(--rv-letra);color:var(--rv-blanco)}
.rv-noticias h2{padding:0 16px}
.rv-noticias .rv-pest{display:flex;gap:2px;margin:0 16px;border-bottom:1px solid var(--rv-linea)}
.rv-noticias .rv-pest button{all:unset;cursor:pointer;padding:6px 10px 8px;font:700 15px/1 var(--rv-titulo);letter-spacing:.3px;color:var(--rv-gris);
  border-bottom:2px solid transparent;margin-bottom:-1px;background:none!important}
.rv-noticias .rv-pest button:hover{color:var(--rv-blanco)}
.rv-noticias .rv-pest button[aria-selected=true]{color:var(--rv-blanco);border-bottom-color:var(--rv-rojo)}
.rv-noticias .rv-lista{flex:1;overflow-y:auto;padding:8px 8px 12px;scrollbar-width:thin;scrollbar-color:var(--rv-hover) transparent}
.rv-nota{all:unset;box-sizing:border-box;display:block;width:100%;cursor:pointer;padding:10px;border-radius:10px;background:none!important}
.rv-nota:hover{background:var(--rv-tarjeta2)!important}
.rv-nota b{display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden;font:600 13.5px/1.35 var(--rv-letra);color:var(--rv-blanco)}
.rv-nota p{display:-webkit-box;-webkit-line-clamp:5;-webkit-box-orient:vertical;overflow:hidden;margin:4px 0 0;font:13px/1.4 var(--rv-letra);
  color:var(--rv-blanco);white-space:pre-line}
.rv-nota small{display:flex;gap:6px;align-items:center;margin-top:5px;font-size:11.5px;color:var(--rv-gris2)}
.rv-nota small span:first-child{color:var(--rv-gris)}
.rv-nota .rv-foto{padding:0 6px;border-radius:5px;background:var(--rv-tarjeta2);color:var(--rv-gris)}
.rv-noticias .rv-nada{padding:14px 10px;color:var(--rv-gris);font-size:13px;line-height:1.45}
.roomlist-view>.dialog>p:not([data-hook]){display:none!important}
.roomlist-view>.dialog>p[data-hook=count]{display:none!important}
.roomlist-view>.dialog>h1::before{margin-right:0!important}
.roomlist-view>.dialog>h1{display:flex;align-items:center;gap:14px;font-size:34px!important;padding-bottom:10px!important;margin-bottom:12px!important}
.rv-total{margin-left:auto;font:400 13px var(--rv-letra);color:var(--rv-gris)}
.rv-total b{color:var(--rv-blanco);font-weight:600}
.roomlist-view .splitter{flex-direction:column!important;flex:1;min-height:0;width:auto!important;height:auto!important}
.roomlist-view .splitter>.list{flex:1;min-height:0;width:auto!important;height:auto!important}
.roomlist-view .splitter>.list>.content{flex:1;min-height:0;height:auto!important}
.roomlist-view .splitter>.buttons{flex-direction:row!important;flex-wrap:wrap;align-items:center;gap:8px;width:auto!important;
  margin:12px 0 0!important;padding:12px 0 0!important;border-top:1px solid var(--rv-linea)}
.roomlist-view .splitter>.buttons>button,.roomlist-view .splitter>.buttons>.file-btn label{display:flex!important;align-items:center;
  gap:7px;height:38px;padding:0 13px!important;margin:0!important;width:auto!important;font-size:13px;white-space:nowrap}
.roomlist-view .splitter>.buttons>.file-btn{margin:0!important}
.roomlist-view .splitter>.buttons>.spacer{display:none!important}
.roomlist-view .splitter>.buttons i{margin:0!important}
.roomlist-view .splitter>.buttons .rv-solo-icono>div{display:none!important}
.roomlist-view .splitter>.buttons .rv-solo-icono{padding:0 12px!important}
.rv-pegar{display:flex;gap:6px;margin-left:auto;flex:1;justify-content:flex-end;min-width:220px}
.rv-pegar input{flex:1;max-width:200px}
.rv-pegar input{width:170px;height:38px;padding:0 12px;box-sizing:border-box;background:var(--rv-negro)!important;
  border:1px solid var(--rv-linea)!important;border-radius:9px;color:var(--rv-blanco);font:13px var(--rv-letra);outline:none}
.rv-pegar input:focus{border-color:var(--rv-rojo)!important}
.rv-pegar input::placeholder{color:var(--rv-gris2)}
.rv-pegar button{height:38px;padding:0 14px;border:0;border-radius:9px;background:var(--rv-rojo)!important;color:var(--rv-sobre);font:600 13px var(--rv-letra);cursor:pointer}
.rv-pegar button:hover{background:var(--rv-rojo2)!important}

.rv-barra{display:flex;flex-direction:column;gap:10px;margin-bottom:10px}
.rv-pestanas{display:flex;gap:4px;border-bottom:1px solid var(--rv-linea)}
.rv-pestanas button{all:unset;background:none!important;border-radius:0!important;cursor:pointer;padding:8px 12px 9px;font:700 17px/1 var(--rv-titulo);letter-spacing:.3px;color:var(--rv-gris);
  border-bottom:2px solid transparent;margin-bottom:-1px}
.rv-pestanas button:hover{color:var(--rv-blanco)}
.rv-pestanas button[aria-selected=true]{color:var(--rv-blanco);border-bottom-color:var(--rv-rojo)}
.rv-pestanas b{font:600 12px var(--rv-letra);color:var(--rv-rojo);margin-left:5px;vertical-align:1px}
.rv-fila{display:flex;gap:10px;align-items:center;flex-wrap:wrap}
.rv-fila2{display:flex;gap:10px;align-items:center;justify-content:space-between}
.rv-filtros{display:flex;flex-wrap:wrap;gap:6px;flex:1;align-items:center}
.rv-filtros>button{all:unset;cursor:pointer;display:inline-flex;align-items:center;gap:6px;height:32px;padding:0 12px;border-radius:9px!important;
  background:var(--rv-tarjeta2)!important;color:var(--rv-gris);font:600 12.5px var(--rv-letra);border:1px solid transparent;white-space:nowrap}
.rv-filtros>button:hover{background:var(--rv-hover)!important;color:var(--rv-blanco)}
.rv-filtros>button::after{content:"";width:7px;height:7px;border-right:1.6px solid currentColor;border-bottom:1.6px solid currentColor;transform:translateY(-2px) rotate(45deg);opacity:.7}
.rv-filtros>button.activo{background:rgba(var(--rv-rojo-rgb),.16)!important;border-color:var(--rv-rojo);color:var(--rv-blanco)}
.rv-filtros>button.activo b{color:#ff6b73;font-weight:700}
.rv-filtros>button.rv-limpiar{background:none!important;color:var(--rv-gris2);padding:0 6px}
.rv-raya{width:1px;height:22px;background:var(--rv-linea);margin:0 4px}
.rv-filtros>button.rv-limpiar::after{display:none}
.rv-filtros>button.rv-limpiar:hover{color:var(--rv-blanco)}
.rv-menu{position:absolute;z-index:50;min-width:200px;max-height:320px;overflow-y:auto;padding:6px;border-radius:12px;background:var(--rv-tarjeta);
  border:1px solid var(--rv-linea);box-shadow:0 16px 40px rgba(0,0,0,.6);font-family:var(--rv-letra);scrollbar-width:thin}
.rv-menu p{margin:4px 8px 6px;font:700 10.5px var(--rv-letra);letter-spacing:1.3px;text-transform:uppercase;color:var(--rv-gris2)}
.rv-menu button{all:unset;box-sizing:border-box;cursor:pointer;display:flex;align-items:center;gap:10px;width:100%;height:34px;padding:0 10px;
  border-radius:8px!important;color:var(--rv-blanco);font:500 13px var(--rv-letra);background:none!important}
.rv-menu button:hover{background:var(--rv-tarjeta2)!important}
.rv-menu button[aria-pressed=true]{background:rgba(var(--rv-rojo-rgb),.18)!important}
.rv-menu button span{flex:1}
.rv-menu button small{color:var(--rv-gris2);font-size:12px;font-variant-numeric:tabular-nums}
.rv-menu button[aria-pressed=true] small{color:#ff6b73}
.rv-menu button:disabled{opacity:.4;cursor:default}
.rv-buscar{position:relative;width:230px;flex:none}
.rv-buscar input{width:100%;height:34px;box-sizing:border-box;padding:0 34px 0 12px;background:var(--rv-negro)!important;
  border:1px solid var(--rv-linea)!important;border-radius:9px;color:var(--rv-blanco);font:13px var(--rv-letra);outline:none}
.rv-buscar input:focus{border-color:var(--rv-rojo)!important}
.rv-buscar input::placeholder{color:var(--rv-gris2)}
.rv-buscar kbd{position:absolute;right:8px;top:7px;min-width:18px;height:20px;border-radius:5px;border:1px solid var(--rv-linea);
  color:var(--rv-gris);font:12px/20px var(--rv-letra);text-align:center;pointer-events:none}

.roomlist-view .list table.header td{font:600 11px var(--rv-letra)!important;letter-spacing:.8px;text-transform:uppercase;color:var(--rv-gris2)!important}
.roomlist-view .list tbody tr{height:34px}
.roomlist-view>.dialog>.splitter>.list col:nth-child(2){width:96px!important}
.roomlist-view>.dialog>.splitter>.list col:nth-child(3){width:34px!important}
.roomlist-view>.dialog>.splitter>.list col:nth-child(4){width:100px!important}
.roomlist-view .list tbody td{border-bottom:1px solid #18181b;vertical-align:middle}
.roomlist-view .list tbody tr.rv-oculta{display:none!important}
.roomlist-view .list tbody tr.rv-clave td:first-child{box-shadow:inset 3px 0 0 var(--rv-ambar)}
.roomlist-view .list tbody tr.selected td:first-child{box-shadow:inset 3px 0 0 var(--rv-rojo)!important}
.rv-estrella{display:inline-block;width:22px;margin-left:4px;text-align:center;color:#4a1c1f;cursor:pointer;font-size:13px}
.rv-estrella:hover{color:var(--rv-gris)}
.rv-fav .rv-estrella{color:var(--rv-rojo)}
.roomlist-view .list tbody td[data-hook=players]{font-weight:700;white-space:nowrap}
.rv-ocupa{display:inline-block;width:36px;height:4px;margin-right:10px;border-radius:2px;background:var(--rv-tarjeta2);vertical-align:middle;overflow:hidden}
.rv-ocupa i{display:block;height:100%;background:var(--rv-verde);border-radius:2px}
tr.rv-llena .rv-ocupa i{background:var(--rv-ambar)}
tr.rv-llena td[data-hook=players]{color:var(--rv-ambar)}
tr.rv-vacia td[data-hook=players]{color:var(--rv-gris2);font-weight:400}
.roomlist-view .list td[data-hook=pass]{font-size:0!important;text-align:center}
tr.rv-clave td[data-hook=pass]::before{content:"";display:inline-block;width:12px;height:12px;background:var(--rv-ambar);
  -webkit-mask:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'%3E%3Cpath d='M7 10V7a5 5 0 0 1 10 0v3h1a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V11a1 1 0 0 1 1-1zm2 0h6V7a3 3 0 0 0-6 0z'/%3E%3C/svg%3E") center/contain no-repeat}
tr:not(.rv-clave) td[data-hook=pass]::before{content:"·";font-size:16px;color:var(--rv-gris2)}
.rv-sin-salas{padding:40px 10px;text-align:center;color:var(--rv-gris)}
.rv-costado{width:300px;flex:none;align-self:center;height:min(800px,calc(100vh - 36px));box-sizing:border-box;display:flex;flex-direction:column;gap:12px;
  overflow-y:auto;scrollbar-width:none;font-family:var(--rv-letra);color:var(--rv-blanco)}
.rv-costado::-webkit-scrollbar{display:none}
.rv-tarjeta{background:var(--rv-fondo);border:1px solid #000;border-radius:14px;padding:16px;box-shadow:0 18px 50px rgba(0,0,0,.45)}
.rv-tarjeta h2{margin:0 0 10px;font:800 13px var(--rv-letra);letter-spacing:1.4px;text-transform:uppercase;color:var(--rv-rojo)}
.rv-tarjeta .rv-nada{color:var(--rv-gris);font-size:13px}
.rv-elegida b{display:block;font:700 17px/1.25 var(--rv-letra);word-break:break-word}
.rv-datos{display:grid;grid-template-columns:auto 1fr;gap:6px 12px;margin:12px 0 14px;font-size:13px}
.rv-datos dt{color:var(--rv-gris2)}.rv-datos dd{margin:0;display:flex;align-items:center;gap:8px}
.rv-datos .flagico{display:inline-block;flex:none}
.rv-acciones{display:flex;gap:8px}
.rv-acciones button,.rv-boton{all:unset;box-sizing:border-box;cursor:pointer;height:36px;padding:0 14px;border-radius:9px!important;display:inline-flex;
  align-items:center;justify-content:center;gap:7px;background:var(--rv-tarjeta2)!important;color:var(--rv-blanco);font:600 13px var(--rv-letra)}
.rv-acciones button:hover,.rv-boton:hover{background:var(--rv-hover)!important}
.rv-acciones .rv-rojo,.rv-boton.rv-rojo{background:var(--rv-rojo)!important;color:var(--rv-sobre);flex:1}
.rv-acciones .rv-rojo:hover,.rv-boton.rv-rojo:hover{background:var(--rv-rojo2)!important}
.rv-acciones .rv-fav-btn.activo{color:var(--rv-rojo)}
.rv-proximo{display:flex;flex-direction:column;gap:3px;padding:12px;border-radius:10px;background:var(--rv-tarjeta);margin-bottom:12px}
.rv-proximo .rv-vs{font:800 22px/1.1 var(--rv-titulo);letter-spacing:.3px}
.rv-proximo .rv-cuando{font-size:13px;color:var(--rv-blanco)}
.rv-proximo .rv-que{font-size:12px;color:var(--rv-gris)}
.rv-proximo .rv-falta{align-self:flex-start;margin-top:4px;padding:2px 8px;border-radius:10px;background:rgba(var(--rv-rojo-rgb),.18);color:#ff6b73;font-size:11.5px;font-weight:600}
.rv-subtitulo{margin:0 0 6px;font-size:11px;letter-spacing:1px;text-transform:uppercase;color:var(--rv-gris2)}
.rv-resultados{display:flex;flex-direction:column;gap:4px;margin:0;padding:0;list-style:none}
.rv-resultados li{display:flex;align-items:center;gap:10px;font-size:13px;padding:5px 0;border-bottom:1px solid var(--rv-tarjeta2)}
.rv-resultados li:last-child{border-bottom:0}
.rv-letra{width:20px;height:20px;border-radius:5px;display:grid;place-items:center;font:800 11px var(--rv-letra);color:#fff;flex:none}
.rv-letra.G{background:var(--rv-verde)}.rv-letra.E{background:#5b5d66}.rv-letra.P{background:var(--rv-rojo);color:var(--rv-sobre)}
.rv-resultados .rv-score{font-weight:700;font-variant-numeric:tabular-nums}
.rv-resultados .rv-rival{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:var(--rv-gris)}
.rv-record{margin-top:10px;font-size:12px;color:var(--rv-gris)}
.rv-record b{color:var(--rv-blanco)}
.rv-club{display:flex;flex-direction:column;gap:12px;padding:0!important;overflow:hidden}
.rv-cartel{height:58px;background:linear-gradient(180deg,#e31b23 0%,#f0503c 70%,#f7785a 100%)}
.rv-servidor{position:relative;padding:0 16px;margin-top:-30px}
.rv-icono{display:block;width:60px;height:60px;border-radius:16px;background:var(--rv-tarjeta2);border:4px solid var(--rv-fondo);overflow:hidden}
.rv-icono img{width:100%;height:100%;object-fit:cover;display:block}
.rv-club .rv-nombre{margin-top:8px;font:800 20px/1.1 var(--rv-titulo)}
.rv-club .rv-miembros{display:flex;flex-wrap:wrap;gap:4px 12px;margin-top:4px;font-size:12.5px;color:var(--rv-gris)}
.rv-club .rv-miembros span{display:inline-flex;align-items:center;gap:5px}
.rv-club .rv-miembros span::before{content:"";width:8px;height:8px;border-radius:50%;background:var(--rv-gris2)}
.rv-club .rv-miembros .rv-en-linea::before{background:var(--rv-verde)}
.rv-descripcion{margin:8px 0 0;font-size:12.5px;line-height:1.45;color:var(--rv-gris)}
.rv-club .rv-botones{display:flex;flex-direction:column;gap:8px;padding:0 16px 16px}
.rv-club .rv-botones .rv-boton{white-space:nowrap}
.rv-club .rv-botones .rv-boton{flex:none}

.roomlist-view .filters{display:flex!important;gap:16px;margin:0!important;padding:0!important}
.roomlist-view .filters .bool{font-size:0!important;display:inline-flex!important;align-items:center;gap:8px;height:28px;padding:0!important;
  background:none!important;cursor:pointer;user-select:none}
.roomlist-view .filters .bool:hover{background:none!important}
.roomlist-view .filters .bool::before{order:2;font:13px var(--rv-letra);color:var(--rv-blanco)}
.roomlist-view .filters .bool i{order:1;width:15px;height:15px;box-sizing:border-box;border-radius:4px;display:grid!important;place-items:center;
  font-size:10px!important;line-height:1!important;margin:0!important;border:1.5px solid var(--rv-gris2)}
.roomlist-view .filters .bool i.icon-ok{background:var(--rv-rojo);border-color:var(--rv-rojo);color:var(--rv-sobre)}
.roomlist-view .filters .bool i.icon-cancel{color:transparent}
.roomlist-view .filters .bool i::before{margin:0!important;width:auto!important}
.roomlist-view .filters [data-hook=fil-pass]::before{content:"Con clave"}
.roomlist-view .filters [data-hook=fil-full]::before{content:"Llenas"}
.roomlist-view .filters [data-hook=fil-empty]::before{content:"Vacías"}
.roomlist-view .filters .rv-pts::before{content:"Pts ban"}
`;

// los filtros de arriba de la lista: uno por grupo (se combinan). Se buscan en el nombre de la sala ya «normalizado»
// (minúsculas, sin acentos y con las letras raras pasadas a comunes: «𝐎𝐅𝐈𝐂𝐈𝐍𝐀» → «oficina», «Ñandutí» → «nanduti»).
const v = (n) => new RegExp(`\\b${n}\\s?v(?:s)?\\s?${n}\\b|\\bx\\s?${n}\\b|\\b${n}\\s?x\\s?${n}\\b`);
const GRUPOS_SALAS = [
  { id: "fija", nombre: "Salas 24/7", opciones: [
    ["Oficina", /oficina|\bofi\b/], ["Sanguchito", /sangu|🥪|🍞/], ["Sindicato del Hax", /sindicato|\bsdh\b/], ["Cuacki", /cuac?ki/],
    ["AHA", /\baha\b/], ["Kenny Bell", /kenny/], ["HaxArg", /haxarg|\bhax\s?arg\b/], ["Yeah", /\byeah\b/], ["Trueno", /trueno/],
    ["ÑandutíHax", /nanduti/], ["T3A", /\bt3a\b/]] },
  { id: "modalidad", nombre: "Modalidad", opciones: [
    ["Futsal", (n) => /futsal/.test(n) && !/real\s?futsal/.test(n)], ["Real Futsal", /real\s?futsal/], ["Real Soccer", /real\s?soccer|\brs\b/],
    ["Big", /\bbig\b/], ["Classic", /classic|clasica/], ["Juegan todos", /juegan\s*todos/]] },
  { id: "formato", nombre: "Formato", opciones: [["1v1", v(1)], ["x2", v(2)], ["x3", v(3)], ["x4", v(4)], ["x5", v(5)], ["x6", v(6)], ["x7", v(7)]] },
];
// «pts ban» es lo mismo que malos ban, petes ban o flotas ban: salas donde echan a los que juegan mal
const PTS_BAN = /\b(?:pts?|malos?|petes?|flotas?)\s*ban/;
const pasa = (regla, n) => (typeof regla === "function" ? regla(n) : regla.test(n));
const SIN_TEXTO = { settings: "Ajustes" };  // sólo el ícono (el nombre queda de ayuda al pasar el mouse)
const TEXTOS_SALAS = { refresh: "Actualizar", join: "Entrar", create: "Crear sala", settings: "Ajustes", changenick: "Cambiar nick" };
const salasVista = { pestana: "todas", filtros: {}, ptsBan: false, busqueda: "", cambio: 0, filtrada: -1 };

const normal = (t) => String(t || "").normalize("NFKD").replace(/[̀-ͯ]/g, "").toLowerCase();
const favoritasSalas = () => new Set((ajustes.favoritasLista || []).map(normal));
const ultimasSalas = () => new Set((ajustes.salasRecientes || []).map((s) => normal(s.nombre)).filter(Boolean));

function datosFila(tr) {
  const nombre = tr.querySelector('[data-hook="name"]')?.textContent || "";
  const [en, de] = (tr.querySelector('[data-hook="players"]')?.textContent.match(/\d+/g) || []).map(Number);
  return { nombre, en: en || 0, de: de || 0, clave: /yes/i.test(tr.querySelector('[data-hook="pass"]')?.textContent || "") };
}

function prepararFila(tr) {
  tr.dataset.rv = "1";
  const d = datosFila(tr);
  tr.dataset.rvNombre = normal(d.nombre);
  tr.classList.toggle("rv-clave", d.clave);
  tr.classList.toggle("rv-llena", d.de > 0 && d.en >= d.de);
  tr.classList.toggle("rv-vacia", d.en === 0);
  const jug = tr.querySelector('[data-hook="players"]');
  if (jug && !jug.querySelector(".rv-ocupa")) {
    const barra = document.createElement("span");
    barra.className = "rv-ocupa";
    const relleno = document.createElement("i");
    relleno.style.width = `${d.de ? Math.min(100, Math.round((d.en / d.de) * 100)) : 0}%`;
    barra.appendChild(relleno);
    jug.prepend(barra);
  }
  const celda = tr.firstElementChild;
  if (celda && !celda.querySelector(".rv-estrella")) {
    const estrella = document.createElement("span");
    estrella.className = "rv-estrella";
    estrella.textContent = "★";
    estrella.title = "Favorita";
    celda.prepend(estrella);
  }
}

function reglaDe(grupo, opcion) {
  return GRUPOS_SALAS.find((g) => g.id === grupo)?.opciones.find(([o]) => o === opcion)?.[1] || null;
}
function filaVisible(tr, favs, ultimas, busqueda, sinGrupo) {
  const n = tr.dataset.rvNombre || "";
  if (salasVista.pestana === "favoritas" && !favs.has(n)) return false;
  if (salasVista.pestana === "ultimas" && !ultimas.has(n)) return false;
  if (salasVista.ptsBan && !PTS_BAN.test(n)) return false;
  for (const [grupo, opcion] of Object.entries(salasVista.filtros)) {
    if (grupo === sinGrupo || !opcion) continue;
    const regla = reglaDe(grupo, opcion);
    if (regla && !pasa(regla, n)) return false;
  }
  if (busqueda && !n.includes(busqueda)) return false;
  return true;
}

function armarBarraSalas(dialogo) {
  const barra = document.createElement("div");
  barra.className = "rv-barra";
  barra.innerHTML = `<div class="rv-pestanas" role="tablist">
      <button data-p="todas" role="tab">Todas<b></b></button><button data-p="favoritas" role="tab">Favoritas<b></b></button>
      <button data-p="ultimas" role="tab">Últimas visitadas</button></div>
    <div class="rv-fila"><div class="rv-filtros"></div>
      <label class="rv-buscar"><input type="text" placeholder="Buscar sala…" spellcheck="false"><kbd>/</kbd></label></div>
    <div class="rv-fila2"></div>`;
  const filtros = barra.querySelector(".rv-filtros");
  for (const g of GRUPOS_SALAS) {
    const b = document.createElement("button");
    b.dataset.g = g.id;
    filtros.appendChild(b);
    if (g.id === "fija") { const raya = document.createElement("span"); raya.className = "rv-raya"; filtros.appendChild(raya); }
  }
  const limpiar = document.createElement("button");
  limpiar.className = "rv-limpiar";
  limpiar.textContent = "Limpiar";
  filtros.appendChild(limpiar);
  // las casillas de Haxball (con clave, llenas, vacías) suben acá, al lado de los filtros (siguen siendo las de Haxball)
  const casillas = dialogo.querySelector(".list .filters");
  if (casillas) {
    barra.querySelector(".rv-fila2").appendChild(casillas);
    const pts = document.createElement("span");  // una casilla más, nuestra, con el mismo estilo
    pts.className = "bool rv-pts";
    pts.title = "Sólo salas pts ban (también malos, petes o flotas ban)";
    pts.innerHTML = `<i class="icon-cancel"></i>`;
    pts.addEventListener("click", () => {
      salasVista.ptsBan = !salasVista.ptsBan;
      pts.querySelector("i").className = salasVista.ptsBan ? "icon-ok" : "icon-cancel";
      salasVista.cambio++;
      mejorarSalas();
    });
    casillas.appendChild(pts);
  }
  barra.addEventListener("click", (e) => {
    const p = e.target.closest("[data-p]"), g = e.target.closest("[data-g]");
    if (p) { salasVista.pestana = p.dataset.p; cerrarMenuSalas(); }
    else if (g) return abrirMenuSalas(g, dialogo);
    else if (e.target.closest(".rv-limpiar")) {
      salasVista.filtros = {}; salasVista.ptsBan = false; cerrarMenuSalas();
      const i = dialogo.querySelector(".rv-pts i"); if (i) i.className = "icon-cancel";
    }
    else return;
    salasVista.cambio++;
    mejorarSalas();
  });
  const buscar = barra.querySelector("input");
  buscar.value = salasVista.busqueda;
  buscar.addEventListener("input", () => { salasVista.busqueda = normal(buscar.value.trim()); salasVista.cambio++; mejorarSalas(); });
  buscar.addEventListener("keydown", (e) => {
    if (e.key === "Escape") { buscar.value = ""; buscar.dispatchEvent(new Event("input")); buscar.blur(); }
    e.stopPropagation();
  });
  dialogo.insertBefore(barra, dialogo.querySelector(".splitter"));

  const total = document.createElement("span");
  total.className = "rv-total";
  dialogo.querySelector("h1")?.appendChild(total);

  const botones = dialogo.querySelector(".splitter > .buttons");
  if (botones) {
    for (const [hook, texto] of Object.entries(TEXTOS_SALAS)) {
      const t = botones.querySelector(`[data-hook="${hook}"] > div`);
      if (t) t.textContent = texto;
    }
    const rep = botones.querySelector(".file-btn label");
    if (rep) { rep.title = "Repeticiones"; rep.classList.add("rv-solo-icono"); }
    for (const [hook, nombre] of Object.entries(SIN_TEXTO)) {
      const b = botones.querySelector(`[data-hook="${hook}"]`);
      if (b) { b.title = nombre; b.classList.add("rv-solo-icono"); }
    }
    const pegar = document.createElement("div");
    pegar.className = "rv-pegar";
    pegar.innerHTML = `<input type="text" placeholder="Pegar link o código" spellcheck="false"><button type="button">Unirse</button>`;
    const campo = pegar.querySelector("input");
    const unirse = () => { const t = campo.value.trim(); if (t) { abrirSalaRiver(t); campo.value = ""; } };
    pegar.querySelector("button").addEventListener("click", unirse);
    campo.addEventListener("keydown", (e) => { if (e.key === "Enter") unirse(); e.stopPropagation(); });
    botones.appendChild(pegar);
  }
  const h1 = dialogo.querySelector("h1");
  if (h1 && h1.firstChild && h1.firstChild.nodeType === 3) h1.firstChild.nodeValue = "Salas";
  const cabecera = dialogo.querySelectorAll(".list table.header thead td");
  ["Nombre", "Jug.", "", "Dist."].forEach((t, i) => { if (cabecera[i]) cabecera[i].textContent = t; });
}

// el menú de un filtro: sus opciones con cuántas salas hay de cada una (con los demás filtros que ya elegiste)
function cerrarMenuSalas() { document.querySelector(".rv-menu")?.remove(); }
function abrirMenuSalas(boton, dialogo) {
  const yaAbierto = document.querySelector(`.rv-menu[data-g="${boton.dataset.g}"]`);
  cerrarMenuSalas();
  if (yaAbierto) return;
  const g = GRUPOS_SALAS.find((x) => x.id === boton.dataset.g);
  const filas = [...dialogo.querySelectorAll('tbody[data-hook="list"] > tr')];
  const favs = favoritasSalas(), ultimas = ultimasSalas();
  const base = filas.filter((tr) => filaVisible(tr, favs, ultimas, salasVista.busqueda, g.id)).map((tr) => tr.dataset.rvNombre || "");
  const menu = document.createElement("div");
  menu.className = "rv-menu";
  menu.dataset.g = g.id;
  menu.innerHTML = `<p>${escapar(g.nombre)}</p><button data-op="" aria-pressed="${!salasVista.filtros[g.id]}"><span>Todas</span><small>${base.length}</small></button>`
    + g.opciones.map(([op, regla]) => {
    const cuantas = base.filter((n) => pasa(regla, n)).length;
    return `<button data-op="${escapar(op)}" aria-pressed="${salasVista.filtros[g.id] === op}" ${cuantas ? "" : "disabled"}>
      <span>${escapar(op)}</span><small>${cuantas}</small></button>`;
  }).join("");
  menu.addEventListener("click", (e) => {
    const b = e.target.closest("[data-op]");
    if (!b || b.disabled) return;
    salasVista.filtros[g.id] = !b.dataset.op || salasVista.filtros[g.id] === b.dataset.op ? null : b.dataset.op;
    salasVista.cambio++;
    cerrarMenuSalas();
    mejorarSalas();
  });
  dialogo.appendChild(menu);
  const caja = dialogo.getBoundingClientRect(), r = boton.getBoundingClientRect();
  menu.style.left = `${r.left - caja.left}px`;
  menu.style.top = `${r.bottom - caja.top + 6}px`;
}
document.addEventListener("mousedown", (e) => {
  if (!e.target.closest?.(".rv-menu, .rv-filtros [data-g]")) cerrarMenuSalas();
}, true);
document.addEventListener("keydown", (e) => { if (e.key === "Escape") cerrarMenuSalas(); });

function mejorarSalas() {
  const vista = document.querySelector(".roomlist-view");
  const dialogo = vista?.querySelector(":scope > .dialog");
  const cuerpo = dialogo?.querySelector('tbody[data-hook="list"]');
  if (!cuerpo) return;
  if (!dialogo.querySelector(".rv-barra")) armarBarraSalas(dialogo);
  mejorarCostado();
  const filas = cuerpo.querySelectorAll(":scope > tr");
  let nuevas = false;
  for (const tr of filas) if (!tr.dataset.rv) { prepararFila(tr); nuevas = true; }
  const favs = favoritasSalas(), ultimas = ultimasSalas();
  const firma = `${salasVista.cambio}|${filas.length}|${[...favs].join("\u0001")}|${[...ultimas].join("\u0001")}`;
  if (!nuevas && firma === salasVista.filtrada) return;
  salasVista.filtrada = firma;
  let visibles = 0, jugadores = 0, enFavs = 0;
  for (const tr of filas) {
    const fav = favs.has(tr.dataset.rvNombre);
    tr.classList.toggle("rv-fav", fav);
    if (fav) enFavs++;
    const ver = filaVisible(tr, favs, ultimas, salasVista.busqueda);
    tr.classList.toggle("rv-oculta", !ver);
    if (ver) visibles++;
    jugadores += Number(tr.querySelector('[data-hook="players"]')?.textContent.match(/\d+/)?.[0] || 0);
  }
  for (const b of dialogo.querySelectorAll(".rv-pestanas [data-p]")) b.setAttribute("aria-selected", String(b.dataset.p === salasVista.pestana));
  for (const b of dialogo.querySelectorAll(".rv-filtros [data-g]")) {
    const g = GRUPOS_SALAS.find((x) => x.id === b.dataset.g), elegido = salasVista.filtros[g.id];
    b.classList.toggle("activo", !!elegido);
    b.innerHTML = elegido ? `${escapar(g.nombre)}: <b>${escapar(elegido)}</b>` : escapar(g.nombre);
  }
  const limpiar = dialogo.querySelector(".rv-limpiar");
  if (limpiar) limpiar.hidden = !Object.values(salasVista.filtros).some(Boolean) && !salasVista.ptsBan;
  const cuentaTodas = dialogo.querySelector('.rv-pestanas [data-p="todas"] b');
  if (cuentaTodas) cuentaTodas.textContent = filas.length;
  const cuentaFavs = dialogo.querySelector('.rv-pestanas [data-p="favoritas"] b');
  if (cuentaFavs) cuentaFavs.textContent = enFavs || "";
  const total = dialogo.querySelector(".rv-total");
  if (total) total.innerHTML = `<b>${jugadores}</b> jugadores en <b>${filas.length}</b> salas`;
  let vacio = dialogo.querySelector(".rv-sin-salas");
  if (!visibles && filas.length) {
    if (!vacio) {
      vacio = document.createElement("div");
      vacio.className = "rv-sin-salas";
      cuerpo.closest(".content")?.appendChild(vacio);
    }
    vacio.textContent = salasVista.pestana === "favoritas" && !enFavs ? "Todavía no tenés favoritas: tocá la ★ al lado de una sala."
      : salasVista.pestana === "ultimas" ? "Ninguna de tus últimas salas está abierta ahora."
      : "No hay salas con ese filtro.";
  } else if (vacio) vacio.remove();
}


// ---------- la columna de T3A, al lado de la lista ----------
// La sala que elegiste (con sus datos), el próximo partido y los últimos resultados de T3A (lo mismo que
// publica T3A bot en la página) y el Discord del club.
let club = null, clubPedido = 0;
const escapar = (t) => String(t ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const DIAS = ["dom", "lun", "mar", "mié", "jue", "vie", "sáb"];
function cuandoEs(ts) {
  const f = new Date(ts * 1000), hoy = new Date();
  const dias = Math.round((new Date(f.toDateString()) - new Date(hoy.toDateString())) / 864e5);
  const hora = f.toLocaleTimeString("es-AR", { hour: "2-digit", minute: "2-digit", hour12: false });
  const dia = dias === 0 ? "Hoy" : dias === 1 ? "Mañana" : `${DIAS[f.getDay()]} ${f.getDate()}/${f.getMonth() + 1}`;
  return `${dia} · ${hora}`;
}
function faltaPara(ts) {
  const min = Math.round((ts * 1000 - Date.now()) / 60000);
  if (min < -120) return "";
  if (min <= 0) return "Se está jugando";
  if (min < 60) return `En ${min} min`;
  if (min < 48 * 60) return `En ${Math.round(min / 60)} h`;
  return `En ${Math.round(min / 1440)} días`;
}
function pedirClubSiHaceFalta() {
  if (Date.now() - clubPedido < 5 * 60 * 1000) return;
  clubPedido = Date.now();
  pedirClub().then((c) => { club = c; pintarClub(); }).catch(() => {});
}
function armarCostado(vista) {
  const costado = document.createElement("aside");
  costado.className = "rv-costado";
  costado.innerHTML = `<section class="rv-tarjeta rv-elegida"><h2>Sala elegida</h2><div class="rv-cuerpo"></div></section>
    <section class="rv-tarjeta rv-partidos"><h2>T3A</h2><div class="rv-cuerpo"><p class="rv-nada">Cargando…</p></div></section>
    <section class="rv-tarjeta rv-club"><div class="rv-cartel"></div>
      <div class="rv-servidor"><span class="rv-icono"></span><div class="rv-nombre">T3A</div>
        <div class="rv-miembros" hidden></div><p class="rv-descripcion" hidden></p></div>
      <div class="rv-botones"><button class="rv-boton rv-rojo" data-accion="discord" hidden>Unirse al Discord</button>
      </div></section>`;
  costado.addEventListener("click", (e) => {
    const b = e.target.closest("[data-accion]");
    if (!b) return;
    const accion = b.dataset.accion;
    if (accion === "discord") abrirDiscord();
    else if (accion === "pagina") abrirPagina();
    else if (accion === "entrar") document.querySelector('.roomlist-view [data-hook="join"]')?.click();
    else if (accion === "fav") document.querySelector(".roomlist-view tr.selected .rv-estrella")?.click();
  });
  vista.appendChild(costado);
  pintarClub();
}
let elegidaAntes = null;
function pintarElegida(forzar) {
  const cuerpo = document.querySelector(".rv-costado .rv-elegida .rv-cuerpo");
  if (!cuerpo) return;
  const tr = document.querySelector('.roomlist-view tbody[data-hook="list"] > tr.selected');
  const clave = tr ? `${tr.dataset.rvNombre}|${tr.classList.contains("rv-fav")}` : "";
  if (!forzar && clave === elegidaAntes) return;
  elegidaAntes = clave;
  if (!tr) { cuerpo.innerHTML = `<p class="rv-nada">Elegí una sala de la lista para ver sus datos.</p>`; return; }
  const d = datosFila(tr);
  const bandera = tr.querySelector('[data-hook="flag"]')?.className || "";
  const distancia = tr.querySelector('[data-hook="distance"]')?.textContent || "";
  const lleno = d.de ? Math.min(100, Math.round((d.en / d.de) * 100)) : 0;
  cuerpo.innerHTML = `<b>${escapar(d.nombre)}</b>
    <dl class="rv-datos"><dt>Jugadores</dt><dd><span class="rv-ocupa"><i style="width:${lleno}%;${d.en >= d.de && d.de ? "background:var(--rv-ambar)" : ""}"></i></span>${d.en}/${d.de}</dd>
      <dt>Clave</dt><dd>${d.clave ? "Sí" : "No"}</dd>
      <dt>Dónde</dt><dd><span class="${escapar(bandera)}"></span>${escapar(distancia)}</dd></dl>
    <div class="rv-acciones"><button class="rv-rojo" data-accion="entrar">Entrar</button>
      <button class="rv-fav-btn ${tr.classList.contains("rv-fav") ? "activo" : ""}" data-accion="fav" title="Favorita">★</button></div>`;
}
function pintarClub() {
  const cuerpo = document.querySelector(".rv-costado .rv-partidos .rv-cuerpo");
  if (!cuerpo) return;
  if (!club) { cuerpo.innerHTML = `<p class="rv-nada">${clubPedido ? "Sin datos del club por ahora." : "Cargando…"}</p>`; return; }
  const p = club.proximo;
  const proximo = p ? `<div class="rv-proximo"><span class="rv-vs">T3A vs ${escapar(p.rival || "a confirmar")}</span>
      <span class="rv-cuando">${cuandoEs(p.ts)}</span>
      <span class="rv-que">${escapar([p.liga || (p.tipo === "ofi" ? "Oficial" : "Amistoso"), p.modo].filter(Boolean).join(" · "))}</span>
      ${faltaPara(p.ts) ? `<span class="rv-falta">${faltaPara(p.ts)}</span>` : ""}</div>`
    : `<p class="rv-nada" style="margin:0 0 12px">No hay partidos anotados.</p>`;
  const lista = (club.resultados || []).map((r) => {
    const letra = r.gf > r.gc ? "G" : r.gf < r.gc ? "P" : "E";
    return `<li><span class="rv-letra ${letra}">${letra}</span><span class="rv-score">${r.gf}-${r.gc}</span><span class="rv-rival">vs ${escapar(r.rival || "?")}</span></li>`;
  }).join("");
  const rec = club.record;
  cuerpo.innerHTML = `<p class="rv-subtitulo">Próximo partido</p>${proximo}
    ${lista ? `<p class="rv-subtitulo">Últimos resultados</p><ul class="rv-resultados">${lista}</ul>` : ""}
    ${rec && rec.pj ? `<div class="rv-record">Oficiales: <b>${rec.pj}</b> PJ · <b>${rec.pg}</b> G · <b>${rec.pe}</b> E · <b>${rec.pp}</b> P</div>` : ""}`;
  // el server como en las invitaciones de Discord: ícono, nombre, en línea · miembros y la descripción
  const s = club.servidor || {};
  const icono = document.querySelector(".rv-costado .rv-icono");
  if (icono && s.icono && icono.dataset.src !== s.icono) {
    icono.dataset.src = s.icono;
    icono.innerHTML = "";
    const img = document.createElement("img");
    img.alt = ""; img.referrerPolicy = "no-referrer"; img.src = s.icono;
    img.onerror = () => img.remove();
    icono.appendChild(img);
  }
  const nombre = document.querySelector(".rv-costado .rv-nombre");
  if (nombre && s.nombre) nombre.textContent = s.nombre;
  const miembros = document.querySelector(".rv-costado .rv-miembros");
  const total = s.miembros ?? club.miembros;
  if (miembros) {
    miembros.hidden = !total;
    miembros.innerHTML = `${s.enLinea ? `<span class="rv-en-linea">${s.enLinea} en línea</span>` : ""}<span class="rv-total-miembros">${total} miembros</span>`;
  }
  const descripcion = document.querySelector(".rv-costado .rv-descripcion");
  if (descripcion) { descripcion.hidden = !s.descripcion; descripcion.textContent = s.descripcion || ""; }
  const discord = document.querySelector('.rv-costado [data-accion="discord"]');
  if (discord) discord.hidden = !club.invitacion;
}
// ---------- la columna de noticias, a la izquierda de la lista: T3A (#noticias del Discord) ----------
let noticias = null, noticiasPedidas = 0, pestanaNoticias = "club";
function hace(ts) {
  const min = Math.max(0, Math.round((Date.now() / 1000 - ts) / 60));
  if (min < 60) return `hace ${min || 1} min`;
  if (min < 24 * 60) return `hace ${Math.round(min / 60)} h`;
  const d = Math.round(min / 1440);
  return d === 1 ? "ayer" : `hace ${d} días`;
}
function pintarNoticias() {
  const caja = document.querySelector(".rv-noticias");
  if (!caja) return;
  for (const b of caja.querySelectorAll("[data-n]")) b.setAttribute("aria-selected", String(b.dataset.n === pestanaNoticias));
  const lista = caja.querySelector(".rv-lista");
  if (!noticias) { lista.innerHTML = `<p class="rv-nada">Cargando…</p>`; return; }
  if (pestanaNoticias === "river") {
    lista.innerHTML = noticias.river.length ? noticias.river.map((n) => `<button class="rv-nota" data-link="${escapar(n.link)}">
        <b>${escapar(n.titulo)}</b><small><span>${escapar(n.medio || "")}</span>${n.ts ? `<span>${hace(n.ts)}</span>` : ""}</small></button>`).join("")
      : `<p class="rv-nada">No pude traer las noticias de T3A. Fijate tu conexión.</p>`;
  } else {
    lista.innerHTML = noticias.club.length ? noticias.club.map((n) => `<button class="rv-nota" data-link="${escapar(n.link || "")}">
        <p>${escapar(n.texto)}</p><small><span>${escapar(n.autor || "T3A")}</span><span>${hace(n.ts)}</span>
        ${n.imagen ? '<span class="rv-foto">con foto</span>' : ""}</small></button>`).join("")
      : `<p class="rv-nada">Todavía no hay noticias del club. Lo que se publique en #anuncios del Discord aparece acá.</p>`;
  }
}
function pedirNoticias() {
  if (Date.now() - noticiasPedidas < 10 * 60 * 1000) return;
  noticiasPedidas = Date.now();
  ipcRenderer.invoke("noticias").then((n) => { if (n) { noticias = n; pintarNoticias(); } }).catch(() => {});
}
function armarNoticias(vista, dialogo) {
  const caja = document.createElement("aside");
  caja.className = "rv-noticias rv-tarjeta";
  caja.innerHTML = `<h2>Noticias</h2><div class="rv-pest" role="tablist">
    <button data-n="club" role="tab">T3A</button></div><div class="rv-lista"></div>`;
  caja.addEventListener("click", (e) => {
    const t = e.target.closest("[data-n]");
    if (t) { pestanaNoticias = t.dataset.n; return pintarNoticias(); }
    const n = e.target.closest("[data-link]");
    if (n && n.dataset.link) ipcRenderer.invoke("abrir-noticia", n.dataset.link).catch(() => {});
  });
  vista.insertBefore(caja, dialogo);
  pintarNoticias();
}

function mejorarCostado() {
  const vista = document.querySelector(".roomlist-view");
  if (!vista || !vista.querySelector(":scope > .dialog")) return;
  if (!vista.querySelector(":scope > .rv-costado")) armarCostado(vista);
  if (!vista.querySelector(":scope > .rv-noticias")) armarNoticias(vista, vista.querySelector(":scope > .dialog"));
  pedirNoticias();
  pedirClubSiHaceFalta();
  pintarElegida();
}

// la ★ de cada sala (antes que Haxball, para que no la elija ni entre con doble clic)
document.addEventListener("click", (e) => {
  const estrella = e.target.closest?.(".rv-estrella");
  if (!estrella) return;
  e.stopPropagation(); e.preventDefault();
  const tr = estrella.closest("tr");
  const nombre = datosFila(tr).nombre.trim();
  if (!nombre) return;
  const lista = (ajustes.favoritasLista || []).filter((n) => normal(n) !== normal(nombre));
  if (lista.length === (ajustes.favoritasLista || []).length) lista.unshift(nombre);
  ajustes.favoritasLista = lista.slice(0, 200);
  guardarAjuste({ favoritasLista: ajustes.favoritasLista });
  mejorarSalas();
  pintarElegida(true);
}, true);
document.addEventListener("dblclick", (e) => { if (e.target.closest?.(".rv-estrella")) { e.stopPropagation(); e.preventDefault(); } }, true);
document.addEventListener("click", (e) => {
  if (e.target.closest?.('.roomlist-view tbody[data-hook="list"]')) setTimeout(() => pintarElegida(), 30);
});
// «/» para buscar
document.addEventListener("keydown", (e) => {
  if (e.key !== "/" || e.ctrlKey || e.altKey || e.metaKey) return;
  if (/^(input|textarea|select)$/i.test(document.activeElement?.tagName || "")) return;
  const campo = document.querySelector(".roomlist-view .rv-buscar input");
  if (!campo) return;
  e.preventDefault();
  campo.focus();
  campo.select();
});

// ---------- la sala y el partido: encabezado, equipos con color y cantidad, ping en barras, chat con colores ----------
// Igual que con la lista: se cambian textos y se suman detalles, pero los botones, las listas (con su arrastrar)
// y todo lo que se clickea siguen siendo los de Haxball.
const SALA_CSS = `
.room-view>.container{width:min(1100px,calc(100vw - 40px))!important;max-width:none!important;padding:20px 22px 18px!important;
  box-sizing:border-box;border-top:3px solid var(--rv-rojo)!important}
.room-view>.container>h1{font-size:34px!important;border-bottom:0!important;padding:0 260px 0 0!important;margin:0!important;
  white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.room-view>.container>h1::before{display:none!important}
.rv-sala-cabeza{display:flex;align-items:center;gap:8px;margin-bottom:4px;font:700 11px var(--rv-letra);letter-spacing:1.6px;color:var(--rv-gris2)}
.rv-estado{display:inline-flex;align-items:center;gap:6px;padding:2px 9px 2px 7px;border-radius:10px;letter-spacing:.6px;font-size:10.5px;
  background:var(--rv-tarjeta2);color:var(--rv-gris)}
.rv-estado::before{content:"";width:7px;height:7px;border-radius:50%;background:var(--rv-gris2)}
.rv-estado.jugando{background:rgba(35,165,89,.16);color:#4fd18b}
.rv-estado.jugando::before{background:#4fd18b;box-shadow:0 0 0 3px rgba(79,209,139,.2)}
.room-view>.container>.header-btns{top:24px!important;right:22px!important;gap:8px;display:flex}
.room-view>.container>.header-btns button{height:34px;padding:0 13px!important;font:600 12.5px var(--rv-letra)!important;letter-spacing:.3px;margin:0!important}
.room-view>.container>.header-btns [data-hook=leave-btn]{background:transparent!important;box-shadow:inset 0 0 0 1px var(--rv-rojo);color:#d9525a!important}
.room-view>.container>.header-btns [data-hook=leave-btn]:hover{background:rgba(var(--rv-rojo-rgb),.15)!important}
.room-view>.container>.teams{margin-top:16px!important;gap:10px}
.room-view>.container>.teams>.player-list-view{flex:1 1 0!important;width:auto!important;min-width:0}
.room-view .player-list-view>.buttons{display:flex;gap:4px;margin-bottom:6px}
.room-view .player-list-view>.buttons [data-hook=join-btn]{flex:1;display:flex!important;align-items:center;justify-content:space-between;
  height:40px;padding:0 14px!important;border-radius:9px!important;font:800 18px var(--rv-titulo)!important;letter-spacing:.4px;text-align:left;
  color:var(--rv-blanco)!important;background:var(--rv-tarjeta2)!important;box-shadow:inset 0 -3px 0 #5b5d66}
.room-view .player-list-view.t-red>.buttons [data-hook=join-btn]{background:linear-gradient(90deg,rgba(229,110,86,.32),rgba(229,110,86,.08))!important;box-shadow:inset 0 -3px 0 #e56e56}
.room-view .player-list-view.t-blue>.buttons [data-hook=join-btn]{background:linear-gradient(90deg,rgba(86,137,229,.32),rgba(86,137,229,.08))!important;box-shadow:inset 0 -3px 0 #5689e5}
.room-view .player-list-view>.buttons [data-hook=join-btn]:hover{filter:brightness(1.15)}
.rv-cuenta{font:800 20px var(--rv-titulo);opacity:.9}
.room-view .player-list-view .list{padding:4px!important}
.room-view .player-list-item{display:flex!important;align-items:center;gap:8px;height:34px;margin-bottom:3px;padding:0 10px!important;border-radius:7px;
  background:var(--rv-tarjeta);box-shadow:inset 3px 0 0 #5b5d66;box-sizing:border-box}
.room-view .t-red .player-list-item{box-shadow:inset 3px 0 0 #e56e56}
.room-view .t-blue .player-list-item{box-shadow:inset 3px 0 0 #5689e5}
.room-view .player-list-item.river-yo{background:rgba(var(--rv-rojo-rgb),.12)}
.room-view .player-list-item [data-hook=name]{flex:1;min-width:0;font-weight:600;font-size:13.5px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.rv-foto-jug{width:22px;height:22px;border-radius:50%;object-fit:cover;flex:none;margin-left:-2px}
.room-view .player-list-item.admin [data-hook=name]::after{content:" ★";color:var(--rv-ambar);font-size:11px}
.room-view .player-list-item [data-hook=ping]{display:flex;align-items:center;gap:5px;min-width:44px;justify-content:flex-end;
  font:600 12px var(--rv-letra);color:var(--rv-gris);font-variant-numeric:tabular-nums}
.room-view .player-list-item [data-hook=ping]::before{content:"";width:13px;height:11px;flex:none;
  background:linear-gradient(var(--b1),var(--b1)) 0 100%/3px 40% no-repeat,linear-gradient(var(--b2),var(--b2)) 5px 100%/3px 70% no-repeat,
  linear-gradient(var(--b3),var(--b3)) 10px 100%/3px 100% no-repeat}
.room-view .player-list-item{--b1:#4a1c1f;--b2:#4a1c1f;--b3:#4a1c1f}
.room-view .player-list-item.rv-ping-bien{--b1:#4fd18b;--b2:#4fd18b;--b3:#4fd18b}
.room-view .player-list-item.rv-ping-medio{--b1:var(--rv-ambar);--b2:var(--rv-ambar);--b3:#4a1c1f}
.room-view .player-list-item.rv-ping-mal{--b1:var(--rv-rojo);--b2:#4a1c1f;--b3:#4a1c1f}
html[data-rv-limites=tarjetas] .room-view>.container>.settings{display:flex!important;gap:10px;margin-top:14px!important;align-items:stretch;width:auto!important;
  height:auto!important;align-self:stretch!important}
html[data-rv-limites=tarjetas] .room-view>.container>.settings>div>.lbl{flex:none!important}
html[data-rv-limites=tarjetas] .room-view>.container>.settings>div:last-child>.lbl{flex:0 0 100%!important}
html[data-rv-limites=tarjetas] .room-view>.container>.settings>div>select{margin:0!important}
html[data-rv-limites=tarjetas] .room-view>.container>.settings>div{display:flex!important;flex-direction:column;justify-content:center;gap:4px;padding:10px 14px!important;
  border-radius:10px;background:var(--rv-tarjeta);border:1px solid var(--rv-linea);margin:0!important;min-width:120px;width:auto!important;
  height:auto!important;justify-content:flex-start!important}
html[data-rv-limites=tarjetas] .room-view>.container>.settings>div:last-child{flex:1;flex-direction:row;align-items:center;flex-wrap:wrap;column-gap:12px}
html[data-rv-limites=tarjetas] .room-view>.container>.settings>div:last-child .lbl{flex-basis:100%}
html[data-rv-limites=tarjetas] .room-view>.container>.settings .lbl{font:700 10.5px var(--rv-letra)!important;letter-spacing:1.4px;text-transform:uppercase;color:var(--rv-gris2)!important;width:auto!important}
html[data-rv-limites=tarjetas] .room-view>.container>.settings select{font:800 20px var(--rv-titulo)!important;height:32px;padding:0 8px!important;width:auto!important;min-width:70px}
html[data-rv-limites=tarjetas] .room-view>.container>.settings select:disabled{opacity:1;background:transparent!important;border-color:transparent!important;-webkit-appearance:none;appearance:none;padding:0!important}
html[data-rv-limites=tarjetas] .room-view>.container>.settings [data-hook=stadium-name]{font:800 19px var(--rv-titulo)!important;letter-spacing:.3px;flex:1}
html:not([data-rv-limites=tarjetas]) .room-view>.container>.settings{margin-top:14px!important}
html:not([data-rv-limites=tarjetas]) .room-view>.container>.settings .lbl{color:var(--rv-gris)!important}
.room-view>.container>.controls{margin-top:14px!important;display:flex;justify-content:center;gap:8px}
.room-view>.container>.controls button{height:38px;padding:0 18px!important;font:700 13px var(--rv-letra)!important}

/* partido: caja de FPS y ping, marcador, chat */
.stats-view{width:auto!important;height:auto!important;display:flex!important;align-items:center;gap:12px;padding:8px 10px 8px 12px!important;border-radius:10px!important;
  background:rgba(11,11,11,.72)!important;border:1px solid rgba(255,255,255,.06);text-shadow:none!important;cursor:pointer;user-select:none}
.stats-view>p[data-hook]{display:none!important}
.rv-stats{display:grid;grid-template-columns:auto auto;align-items:baseline;gap:2px 10px;font-family:var(--rv-letra)}
.rv-stats span{font:700 10px var(--rv-letra);letter-spacing:1.5px;color:var(--rv-gris2)}
.rv-stats b{font:800 21px/1 var(--rv-titulo);color:var(--rv-blanco);font-variant-numeric:tabular-nums}
.rv-stats .rv-dibujo{font:700 12px var(--rv-letra);white-space:nowrap}.rv-stats [hidden]{display:none!important}
.rv-stats .rv-ping i{font-style:normal}
.rv-stats small{font:600 10.5px var(--rv-letra);color:var(--rv-gris);margin-left:3px}
.stats-view .graph{margin:0!important;border-left:1px solid rgba(255,255,255,.08);padding-left:10px}
.stats-view .graph canvas{width:32px!important;height:44px!important;display:block}
.game-state-view .bar{padding:4px 14px 6px!important;border:1px solid rgba(255,255,255,.06);border-top:0!important;border-top-left-radius:0!important;border-top-right-radius:0!important}
.game-state-view .bar>.scoreboard{font-family:var(--rv-titulo)!important}
.game-state-view .bar>.scoreboard .score{font:800 26px/1 var(--rv-titulo)!important;min-width:24px;text-align:center}
.game-state-view .bar>.scoreboard .teamicon{width:14px!important;height:14px!important;border-radius:4px!important}
.game-state-view .game-timer-view{font-family:var(--rv-titulo)!important;font-weight:800!important}
.rv-chat-nombre{font-weight:700}
.rv-chat-nombre.rojo{color:#ff8a76}.rv-chat-nombre.azul{color:#86a9ff}.rv-chat-nombre.espectador{color:var(--rv-gris)}


/* pantalla de inicio (elegir nick) */
.choose-nickname-view>img{display:none!important}
.rv-inicio{display:flex;flex-direction:column;align-items:center;text-align:center;margin-bottom:22px;font-family:var(--rv-letra)}
.rv-inicio img{width:92px;height:92px;filter:drop-shadow(0 12px 28px rgba(var(--rv-rojo-rgb),.35))}
.rv-inicio h2{margin:12px 0 0;font:800 64px/.95 var(--rv-titulo);letter-spacing:.5px;color:var(--rv-blanco)}
.rv-inicio h2 span{color:var(--rv-rojo)}
.rv-inicio p{margin:10px 0 0;color:var(--rv-gris);font-size:15px}
.choose-nickname-view>.dialog{width:380px!important;padding:20px 22px 22px!important;box-sizing:border-box}
.choose-nickname-view>.dialog>h1{font-size:22px!important;margin-bottom:14px!important}
.choose-nickname-view .label-input{background:none!important;padding:0!important;display:block!important}
.choose-nickname-view .label-input label{display:none!important}
.choose-nickname-view .label-input input{width:100%!important;height:46px!important;box-sizing:border-box;padding:0 14px!important;font-size:17px!important}
.choose-nickname-view [data-hook=ok]{width:100%!important;height:44px!important;margin-top:12px!important;font:700 15px var(--rv-letra)!important}
.rv-inicio-perfiles{width:380px;margin-top:18px;font-family:var(--rv-letra)}
.rv-inicio-perfiles p{margin:0 0 8px;font:700 11px var(--rv-letra);letter-spacing:1.4px;text-transform:uppercase;color:var(--rv-gris2);text-align:center}
.rv-inicio-perfiles div{display:flex;flex-wrap:wrap;justify-content:center;gap:8px}
.rv-inicio-perfiles button{all:unset;cursor:pointer;display:inline-flex;align-items:center;gap:8px;height:38px;padding:0 14px 0 5px;border-radius:19px;
  background:var(--rv-tarjeta2);color:var(--rv-blanco);font:600 13.5px var(--rv-letra);border:1px solid var(--rv-linea)}
.rv-inicio-perfiles button:hover{background:var(--rv-hover);border-color:var(--rv-rojo)}
.rv-inicio-perfiles i img{width:100%;height:100%;object-fit:cover;border-radius:50%}
.rv-inicio-perfiles i{width:28px;height:28px;border-radius:50%;display:flex;align-items:center;justify-content:center;background:var(--rv-negro);
  font:900 12px/1 'Arial Black','Arial Bold',Gadget,sans-serif;font-style:normal;letter-spacing:-.4px;color:#fff;overflow:hidden}
.rv-inicio-proximo{margin-top:22px;display:flex;align-items:center;gap:10px;padding:9px 14px;border-radius:12px;background:rgba(18,18,20,.85);
  border:1px solid var(--rv-linea);font:13px var(--rv-letra);color:var(--rv-gris)}
.rv-inicio-proximo b{color:var(--rv-blanco);font:800 17px var(--rv-titulo);letter-spacing:.3px}
.rv-inicio-proximo span.rv-falta{padding:1px 8px;border-radius:9px;background:var(--rv-rojo);color:var(--rv-sobre);font-weight:600;font-size:12px}
`;

const TEXTOS_SALA = [
  ['.header-btns [data-hook="rec-btn"]', "Grabar"], ['.header-btns [data-hook="leave-btn"]', "Salir"],
  ['.controls [data-hook="start-btn"]', "Empezar"], ['.controls [data-hook="stop-btn"]', "Detener"],
  ['.t-red [data-hook="join-btn"]', "Rojo"], ['.t-spec [data-hook="join-btn"]', "Espectadores"], ['.t-blue [data-hook="join-btn"]', "Azul"],
];
const ETIQUETAS_SALA = {  // [clásico, cuadros]
  tiempo: ["Tiempo", "Límite de tiempo"], goles: ["Goles", "Límite de goles"], estadio: ["Estadio", "Estadio"] };
const QUE_ETIQUETA = { "time limit": "tiempo", "tiempo": "tiempo", "límite de tiempo": "tiempo", "score limit": "goles", "goles": "goles",
  "límite de goles": "goles", "stadium": "estadio", "estadio": "estadio" };


const SALA_CSS_2 = `
/* Marcador compacto TR3S AGUJAS: puntaje nativo y reloj real, sólo presentación. */
.game-state-view .bar.t3a-marcador-activo{position:relative!important;padding:0!important;border:0!important;border-radius:12px!important;background:transparent!important;box-shadow:none!important;overflow:visible!important}
.game-state-view .bar.t3a-marcador-activo>.scoreboard{position:absolute!important;left:0;top:0;opacity:0!important;pointer-events:none!important}
.t3a-marcador{position:relative;isolation:isolate;contain:layout paint style;box-sizing:border-box;width:min(324px,72vw);height:42px;border-radius:13px;overflow:hidden;display:grid;grid-template-columns:minmax(0,1fr) 42px var(--t3a-centro) 42px minmax(0,1fr);grid-template-rows:minmax(0,1fr);align-items:center;text-align:center;pointer-events:none;color:#fff8eb;font-family:var(--rv-titulo),Arial,sans-serif;font-weight:800;font-variant-numeric:tabular-nums;text-shadow:0 1px 2px #000a;background:color-mix(in srgb,#191d26 var(--rv-mar-fondo,100%),transparent);box-shadow:0 3px 12px #0005,inset 0 0 0 1px #ffffff25;--t3a-tinta-rojo:#bd3444;--t3a-tinta-azul:#3480bd;--t3a-equipo-rojo:#bd3444;--t3a-equipo-azul:#3480bd;--t3a-centro:86px}
html[data-rv-kits=lados] .t3a-marcador,html[data-rv-kits=mio][data-rv-equipo="1"] .t3a-marcador{--t3a-equipo-rojo:var(--rv-kit-real-rojo,var(--rv-kit-rojo,#bd3444));--t3a-equipo-azul:var(--rv-kit-real-azul,var(--rv-kit-azul,#3480bd));--t3a-tinta-rojo:var(--rv-kit-real-tinta-rojo,var(--rv-kit-tinta-rojo,#bd3444));--t3a-tinta-azul:var(--rv-kit-real-tinta-azul,var(--rv-kit-tinta-azul,#3480bd))}
html[data-rv-kits=mio][data-rv-equipo="2"] .t3a-marcador{--t3a-equipo-rojo:var(--rv-kit-real-rojo,var(--rv-kit-azul,#bd3444));--t3a-equipo-azul:var(--rv-kit-real-azul,var(--rv-kit-rojo,#3480bd));--t3a-tinta-rojo:var(--rv-kit-real-tinta-rojo,var(--rv-kit-tinta-azul,#bd3444));--t3a-tinta-azul:var(--rv-kit-real-tinta-azul,var(--rv-kit-tinta-rojo,#3480bd))}
.t3a-marcador::before,.t3a-marcador::after{content:"";position:absolute;top:0;bottom:0;width:50%;z-index:-1;opacity:var(--rv-mar-fondo,100%);box-sizing:border-box}
.t3a-marcador::before{left:0;background:linear-gradient(105deg,color-mix(in srgb,var(--t3a-tinta-rojo) 57%,#171b23),#1b2029 84%);border-bottom:2px solid var(--t3a-tinta-rojo);box-shadow:inset 0 1px 0 #ffffff28}
.t3a-marcador::after{right:0;background:linear-gradient(255deg,color-mix(in srgb,var(--t3a-tinta-azul) 57%,#171b23),#1b2029 84%);border-bottom:2px solid var(--t3a-tinta-azul);box-shadow:inset 0 1px 0 #ffffff28}
.t3a-marcador .t3a-equipo{display:flex;align-items:center;justify-content:center;gap:5px;min-width:0;padding:0 6px;overflow:hidden}
.t3a-marcador .t3a-equipo.rojo{grid-column:1;grid-row:1}.t3a-marcador .t3a-equipo.azul{grid-column:5;grid-row:1;flex-direction:row-reverse}
.t3a-marcador .t3a-ficha{display:block;width:20px;height:20px;box-sizing:border-box;flex:none;border-radius:50%;background:var(--t3a-equipo-rojo);border:1.5px solid #ede5d7b0;box-shadow:inset 0 1px 3px #fff5,0 0 0 1px #101217,0 2px 4px #0008}
.t3a-marcador .azul .t3a-ficha{background:var(--t3a-equipo-azul)}
.t3a-marcador .t3a-nombre{font-size:12px;letter-spacing:.035em;text-overflow:ellipsis;overflow:hidden;white-space:nowrap}
.t3a-marcador .t3a-nombre:empty{display:none}
.t3a-marcador .t3a-puntos{grid-row:1;font-size:30px;line-height:1;letter-spacing:0;align-self:center;text-align:center}
.t3a-marcador .t3a-puntos.rojo{grid-column:2}.t3a-marcador .t3a-puntos.azul{grid-column:4}
.t3a-marcador .t3a-central{grid-column:3;grid-row:1;position:relative;z-index:4;align-self:center;height:calc(100% - 8px);min-width:0;display:grid;grid-template-columns:minmax(0,1fr);align-items:center;padding:0 4px;box-sizing:border-box;border-radius:8px;background:linear-gradient(180deg,color-mix(in srgb,#282e39 var(--rv-mar-fondo,100%),transparent),color-mix(in srgb,#11151e var(--rv-mar-fondo,100%),transparent));box-shadow:inset 0 0 0 1px #ffffff13;border-bottom:2px solid var(--rv-mar-acento,#d6b37d)}
.t3a-marcador .t3a-reloj-hueco{display:flex;justify-content:center;align-items:center;min-width:0;height:100%;overflow:hidden;contain:layout paint;box-sizing:border-box}
.game-state-view .bar.t3a-marcador-activo .t3a-reloj-nativo{position:absolute!important;inset:0 auto auto 0!important;opacity:0!important;pointer-events:none!important}
.t3a-marcador .t3a-reloj-texto{display:block;font:800 21px/1 var(--rv-titulo),Arial,sans-serif!important;color:#fff5e2;white-space:nowrap;font-variant-numeric:tabular-nums;letter-spacing:.04em;text-shadow:0 1px 2px #000}
html[data-rv-mar-estilo=television] .t3a-marcador{border-radius:4px;width:min(370px,76vw);--t3a-centro:84px}
html[data-rv-mar-estilo=television] .t3a-marcador::before{background:linear-gradient(90deg,var(--t3a-tinta-rojo),#25232b 90%)}
html[data-rv-mar-estilo=television] .t3a-marcador::after{background:linear-gradient(270deg,var(--t3a-tinta-azul),#25232b 90%)}
html[data-rv-mar-estilo=television] .t3a-marcador .t3a-central{border-radius:3px}
html[data-rv-mar-estilo=television] .t3a-marcador .t3a-puntos{background:#11182066;border-inline:1px solid #ffffff16;align-self:stretch;display:grid;place-items:center}
html[data-rv-mar-estilo=esencial] .t3a-marcador{width:min(288px,70vw);height:36px;border-radius:18px;--t3a-centro:76px}
html[data-rv-mar-estilo=esencial] .t3a-marcador::before,html[data-rv-mar-estilo=esencial] .t3a-marcador::after{background:none}
html[data-rv-mar-estilo=esencial] .t3a-marcador .t3a-central{border-inline:0;border-bottom:0;background:transparent;box-shadow:none}
html[data-rv-mar-estilo=esencial] .t3a-marcador .t3a-puntos{font-size:26px}
/* Tres variantes T3A distintas, conservan el reloj y la animación GO3L existentes. */
html[data-rv-mar-estilo=elite] .t3a-marcador{width:min(390px,78vw);height:48px;border-radius:9px;--t3a-centro:88px;grid-template-columns:minmax(0,1fr) 47px var(--t3a-centro) 47px minmax(0,1fr)}
html[data-rv-mar-estilo=elite] .t3a-marcador::before{background:linear-gradient(110deg,var(--t3a-tinta-rojo),#252535 82%);border-bottom:0;border-top:3px solid var(--t3a-tinta-rojo)}
html[data-rv-mar-estilo=elite] .t3a-marcador::after{background:linear-gradient(250deg,var(--t3a-tinta-azul),#252535 82%);border-bottom:0;border-top:3px solid var(--t3a-tinta-azul)}
html[data-rv-mar-estilo=elite] .t3a-central{height:100%;border-radius:0;border-bottom:3px solid var(--rv-mar-acento,#d6b37d)}
html[data-rv-mar-estilo=elite] .t3a-puntos{font-size:35px}
html[data-rv-mar-estilo=doble] .t3a-marcador{width:min(330px,73vw);height:58px;border-radius:11px;grid-template-rows:1fr 1fr;grid-template-columns:minmax(0,1fr) 50px var(--t3a-centro) 50px minmax(0,1fr);--t3a-centro:86px}
html[data-rv-mar-estilo=doble] .t3a-equipo.rojo{grid-column:1/3;grid-row:1}
html[data-rv-mar-estilo=doble] .t3a-equipo.azul{grid-column:4/6;grid-row:1}
html[data-rv-mar-estilo=doble] .t3a-puntos.rojo{grid-column:1/3;grid-row:2}
html[data-rv-mar-estilo=doble] .t3a-puntos.azul{grid-column:4/6;grid-row:2}
html[data-rv-mar-estilo=doble] .t3a-central{grid-row:1/3;height:calc(100% - 6px)}
html[data-rv-mar-estilo=doble] .t3a-puntos{font-size:27px}
html[data-rv-mar-estilo=doble] .t3a-ficha{width:15px;height:15px}
html[data-rv-mar-estilo=metal] .t3a-marcador{width:min(356px,74vw);height:44px;border-radius:23px;--t3a-centro:90px;box-shadow:inset 0 0 0 1px #ffffff42,0 4px 10px #0007}
html[data-rv-mar-estilo=metal] .t3a-marcador::before{background:linear-gradient(180deg,#ffffff32,transparent 48%,#0005),linear-gradient(90deg,color-mix(in srgb,var(--t3a-tinta-rojo) 65%,#222b37),#242d39);border-bottom:0}
html[data-rv-mar-estilo=metal] .t3a-marcador::after{background:linear-gradient(180deg,#ffffff32,transparent 48%,#0005),linear-gradient(270deg,color-mix(in srgb,var(--t3a-tinta-azul) 65%,#222b37),#242d39);border-bottom:0}
html[data-rv-mar-estilo=metal] .t3a-central{border-radius:19px;border:1px solid var(--rv-mar-acento,#d6b37d)}
html[data-rv-mar-estilo=metal] .t3a-puntos{font-size:29px}
.t3a-go3l{position:absolute;inset:0;z-index:3;pointer-events:none;overflow:hidden;display:grid;grid-template-columns:minmax(0,1fr) var(--t3a-centro) minmax(0,1fr);align-items:stretch;isolation:isolate;contain:layout paint style;color:#fff3df;animation:t3a-go3l-out var(--go3l-duracion,3000ms) ease both;--gol-color:#9e2038;--dir:1}
.t3a-go3l.azul{--gol-color:#235ca0;--dir:-1}.t3a-go3l.azul .t3a-ficha{background:var(--t3a-equipo-azul)}
.t3a-go3l .t3a-gol-equipo,.t3a-go3l .t3a-gol-texto{display:flex;align-items:center;justify-content:center;gap:5px;min-width:0;overflow:hidden;position:relative}
.t3a-go3l .t3a-gol-equipo{grid-column:1;background:linear-gradient(112deg,#33101a,var(--gol-color));font-size:19px;clip-path:polygon(0 0,100% 0,90% 50%,100% 100%,0 100%);animation:t3a-go3l-equipo var(--go3l-duracion,3000ms) ease both}
.t3a-go3l .t3a-gol-texto{grid-column:3;background:linear-gradient(115deg,#14111b,#09090d);font-size:25px;font-style:italic;letter-spacing:.04em;animation:t3a-go3l-panel var(--go3l-duracion,3000ms) ease both}
.t3a-go3l.azul .t3a-gol-equipo{grid-column:3;grid-row:1;clip-path:polygon(0 0,100% 0,100% 100%,0 100%,10% 50%)}
.t3a-go3l.azul .t3a-gol-texto{grid-column:1;grid-row:1}
.t3a-go3l .t3a-gol-teamname{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.t3a-go3l .t3a-gol-texto strong{font-weight:900;animation:t3a-go3l-texto var(--go3l-duracion,3000ms) ease both}
.t3a-go3l .t3a-gol-texto em{font-style:inherit;color:#ffe19d}
.t3a-go3l .t3a-go3l-aguja{position:absolute;z-index:2;left:35%;top:calc(10% + var(--n)*29%);height:23%;width:29%;background:linear-gradient(180deg,#fff9ed,#c6ac80 48%,#84684b 52%,#f7dfb9);clip-path:polygon(0 25%,80% 25%,100% 50%,80% 75%,0 75%,5% 50%);opacity:0;animation:t3a-go3l-aguja 720ms cubic-bezier(.16,.72,.26,1) calc(var(--n)*90ms) both}
@keyframes t3a-go3l-equipo{0%{transform:scaleX(.75);opacity:.4}13%,86%{transform:scaleX(1);opacity:1}100%{opacity:0}}
@keyframes t3a-go3l-panel{0%,13%{opacity:0;transform:scaleX(.72)}30%,87%{opacity:1;transform:scaleX(1)}100%{opacity:0}}
@keyframes t3a-go3l-aguja{0%{transform:translateX(calc(-105% * var(--dir))) scaleX(var(--dir));opacity:0}12%,70%{opacity:1}100%{transform:translateX(calc(235% * var(--dir))) scaleX(var(--dir));opacity:0}}
@keyframes t3a-go3l-texto{0%,23%{transform:translateX(calc(-30% * var(--dir))) scale(.8);opacity:0}36%,87%{transform:translateX(0) scale(1);opacity:1}100%{opacity:0}}
@keyframes t3a-go3l-out{0%{opacity:0}7%,90%{opacity:1}100%{opacity:0}}
@media(prefers-reduced-motion:reduce){.t3a-go3l,.t3a-go3l *{animation:none!important;transform:none!important;opacity:1}.t3a-go3l .t3a-go3l-aguja{display:none}}

/* herramientas de admin arriba a la derecha (Auto, Aleatorio, Bloquear, Reiniciar), como botones de T3A */
.room-view>.container{position:relative}
.room-view>.container>.teams>.tools{position:absolute!important;top:66px;right:22px;display:flex!important;flex-direction:row!important;gap:6px;
  width:auto!important;height:auto!important;margin:0!important;z-index:2}
.room-view>.container>.teams>.tools button{height:30px;padding:0 12px!important;margin:0!important;font:700 12px var(--rv-letra)!important;letter-spacing:.4px}
.room-view>.container>.teams>.tools [data-hook=lock-btn]{box-shadow:inset 0 0 0 1px var(--rv-ambar);color:var(--rv-ambar)!important}
.room-view>.container>.teams>.spacer{display:none!important}
.room-view>.container>.teams{margin-top:26px!important}
.room-view>.container>.controls [data-hook=pause-btn]{background:var(--rv-rojo)!important;color:var(--rv-sobre)!important;min-width:150px}
/* Shift: dar admin, kick y ban al lado de cada jugador */
.rv-acciones{display:none;gap:4px;margin-left:4px}
html.rv-shift .room-view .player-list-item .rv-acciones{display:flex}
html.rv-shift .room-view .player-list-item [data-hook=ping]{display:none!important}
.rv-acciones button{width:26px;height:24px;padding:0!important;margin:0!important;border-radius:6px;display:grid;place-items:center;font-size:13px!important;line-height:1;
  background:var(--rv-tarjeta2)!important;box-shadow:inset 0 0 0 1px var(--rv-linea);color:var(--rv-gris)!important;min-width:0!important}
.rv-acciones button:hover{filter:brightness(1.3)}
.rv-acciones .rv-admin{color:var(--rv-ambar)!important;box-shadow:inset 0 0 0 1px rgba(240,178,50,.5)}
.rv-acciones .rv-kick,.rv-acciones .rv-ban{color:#d9525a!important;box-shadow:inset 0 0 0 1px rgba(var(--rv-rojo-rgb),.5)}
html.rv-auto [data-hook=popups]{opacity:0!important}
/* salir: la casilla de no volver a preguntar */
.rv-no-preguntar{display:flex;align-items:center;gap:8px;margin:10px 0 0;font:13px var(--rv-letra);color:var(--rv-gris);cursor:pointer}
.rv-no-preguntar input{accent-color:var(--rv-rojo);width:15px;height:15px}
/* la barra de la sala, arriba a la derecha */
/* va adentro de la cajita de botones de Haxball, al lado del sonido; su Menú y su engranaje se esconden porque están en la barra */
.game-view>.buttons.rv-con-barra{display:flex!important;align-items:center;gap:2px;padding:5px 8px!important;z-index:30}
.game-view>.buttons.rv-con-barra>[data-hook=menu],.game-view>.buttons.rv-con-barra>[data-hook=settings]{display:none!important}
.rv-barra-sala{display:flex;gap:2px}
.rv-barra-sala[hidden]{display:none}
.rv-barra-sala button{position:relative;width:38px;height:34px;padding:0!important;margin:0!important;border:0!important;border-radius:8px;display:grid;place-items:center;
  background:transparent!important;color:var(--rv-gris)!important;box-shadow:none!important;min-width:0!important}
.rv-barra-sala button:hover,.rv-barra-sala button.on{background:var(--rv-tarjeta2)!important;color:var(--rv-blanco)!important}
.rv-barra-sala button[data-id="competitivo"].on{color:#e7b95e!important;box-shadow:inset 0 -2px #e7b95e}
.rv-barra-sala button.grabando{color:#d9525a!important}
.rv-barra-sala svg{width:18px;height:18px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}
.rv-barra-sala button::after{content:attr(data-t);position:absolute;top:40px;right:0;white-space:nowrap;padding:4px 8px;border-radius:6px;
  background:#120304;color:#f3e6cc;font:600 12px var(--rv-letra);opacity:0;pointer-events:none;transition:opacity .12s}
.rv-barra-sala button:hover::after{opacity:1}
/* repetición del gol */
.rv-repe{position:fixed;top:58px;right:12px;z-index:29;width:400px;border-radius:10px;overflow:hidden;background:#000;
  box-shadow:0 10px 30px rgba(0,0,0,.5);border:1px solid rgba(255,255,255,.12);animation:rv-repe-entra .25s ease-out}
.rv-repe canvas{display:block;width:100%;height:auto;image-rendering:auto}
.rv-repe b{position:absolute;left:10px;top:8px;padding:3px 10px;background:var(--rv-rojo);color:var(--rv-sobre);font:800 13px var(--rv-titulo);letter-spacing:.5px;transform:skewX(-12deg)}
.rv-repe i{position:absolute;left:0;bottom:0;height:3px;background:var(--rv-rojo);color:var(--rv-sobre)}
.rv-repe{width:min(440px,43vw);pointer-events:none;background:#10141d;border-bottom:3px solid var(--repe-equipo,#b91f36)}
.rv-repe.t3a-cine{width:min(490px,46vw)}.rv-repe footer{display:flex;align-items:center;gap:10px;padding:8px 12px;color:#f4f0e9;font:700 13px system-ui;background:#10141d}.rv-repe footer strong{font-size:19px;font-weight:800;color:var(--repe-equipo,#ec6666)}.rv-repe footer small{font-size:12px;color:#bac0cc}.rv-repe .rv-repe-vel{position:absolute;right:36px;top:10px;font:800 10px system-ui;color:#fff;background:#10141dcc;padding:4px 7px;border-radius:4px}.rv-repe .rv-repe-cerrar{position:absolute;right:6px;top:6px;width:26px;height:26px;padding:0;border:1px solid #ffffff33;background:#10141dcc;color:#fff;border-radius:5px;cursor:pointer;pointer-events:auto;font:18px system-ui}.rv-repe i{background:var(--repe-equipo,#b91f36);width:0}
.rv-repe.sale{animation:rv-repe-sale .3s ease-in forwards}
@keyframes rv-repe-entra{from{opacity:0;transform:translateY(-8px)}}
@keyframes rv-repe-sale{to{opacity:0;transform:translateY(-8px)}}
`;

function ponerTextoBoton(boton, texto) {
  // el texto de un botón de Haxball, sin tocar su ícono
  let nodo = [...boton.childNodes].reverse().find((n) => n.nodeType === 3 && n.nodeValue.trim());
  if (!nodo) { nodo = document.createTextNode(""); boton.appendChild(nodo); }
  if (nodo.nodeValue !== texto) nodo.nodeValue = texto;
}

function mejorarSalaDeJuego() {
  const caja = document.querySelector(".room-view > .container");
  if (!caja) return;
  if (!caja.querySelector(":scope > .rv-sala-cabeza")) {
    const cabeza = document.createElement("div");
    cabeza.className = "rv-sala-cabeza";
    cabeza.innerHTML = `SALA <span class="rv-estado"></span>`;
    caja.insertBefore(cabeza, caja.firstChild);
  }
  const estado = caja.querySelector(".rv-estado");
  const jugando = !!document.querySelector(".game-state-view:not([hidden])");
  const textoEstado = jugando ? "EN JUEGO" : "ESPERANDO";
  if (estado.textContent !== textoEstado) {  // sólo si cambió (cada cambio despierta al vigilante de la página)
    estado.classList.toggle("jugando", jugando);
    estado.textContent = textoEstado;
  }
  for (const [sel, texto] of TEXTOS_SALA) {
    const b = caja.querySelector(sel);
    if (b) ponerTextoBoton(b, sel.includes("rec-btn")&&recAuto.activo(b)?"Guardar rec":texto);
  }
  const cuadros = ajustes.limitesSala === "tarjetas" ? 1 : 0;
  for (const lbl of caja.querySelectorAll(".settings .lbl")) {
    const cual = QUE_ETIQUETA[lbl.textContent.trim().toLowerCase()];
    const t = cual && ETIQUETAS_SALA[cual][cuadros];
    if (t && lbl.textContent !== t) lbl.textContent = t;
  }
  for (const vista of caja.querySelectorAll(".player-list-view")) {
    const boton = vista.querySelector('[data-hook="join-btn"]');
    if (!boton) continue;
    let cuenta = boton.querySelector(".rv-cuenta");
    if (!cuenta) { cuenta = document.createElement("span"); cuenta.className = "rv-cuenta"; boton.appendChild(cuenta); }
    const n = vista.querySelectorAll(".player-list-item").length;
    if (cuenta.textContent !== String(n)) cuenta.textContent = n;
    for (const item of vista.querySelectorAll(".player-list-item")) {
      const caja = item.querySelector('[data-hook="name"]');
      const nombre = caja ? [...caja.childNodes].filter((x) => x.nodeType === 3).map((x) => x.nodeValue).join("").trim() : "";
      const foto = nombre && nombre === miNick() && !soyYo(caja, nombre) ? null : fotosJugadores[nombre];
      let img = item.querySelector(":scope > .rv-foto-jug");
      if (foto && !img) { img = document.createElement("img"); img.className = "rv-foto-jug"; img.alt = ""; item.insertBefore(img, caja); }
      if (img && !foto) img.remove();
      else if (img && img.getAttribute("src") !== foto) img.src = foto;
      const ping = Number(item.querySelector('[data-hook="ping"]')?.textContent) || 0;
      const clase = ping <= 80 ? "rv-ping-bien" : ping <= 150 ? "rv-ping-medio" : "rv-ping-mal";
      if (!item.classList.contains(clase)) {
        item.classList.remove("rv-ping-bien", "rv-ping-medio", "rv-ping-mal");
        item.classList.add(clase);
      }
    }
  }
}

// caja de FPS y ping: los números de Haxball, más grandes y con etiqueta (el doble clic sigue mandándolos al chat)
function decirConexion() {
  pedirCapa("window.__RC&&window.__RC.red()").then(r=>{
    if(!r)return cartelito("No pude ver la conexión");
    const local=r.local?.activo?(" · espera local "+r.local.demora+" ms (pico reciente "+r.local.pico+")"+(r.local.proteccion?" (protección activa)":"")):"";
    if(!r.conexiones)return cartelito("No hay conexión con ningún host"+local);
    if(r.conexiones>1)return cartelito("Sos host: "+r.conexiones+" conexiones"+local);
    const camino=r.relay?"Intermediario":r.ipv6==null?"Ruta WebRTC":r.ipv6?"IPv6":"IPv4";
    cartelito(camino+" · RTT "+(r.ms==null?"no disponible":r.ms+" ms")+local);
  }).catch(()=>cartelito("No pude ver la conexión"));
}
let panelMonitor=null,relojMonitor=null,leyendoMonitor=false;
function cerrarMonitor(){
  clearInterval(relojMonitor);relojMonitor=null;panelMonitor?.remove();panelMonitor=null;
}
async function refrescarMonitor(){
  if(!panelMonitor||leyendoMonitor)return;
  if(!document.querySelector(".stats-view")){cerrarMonitor();return;}
  const p=panelMonitor;leyendoMonitor=true;
  try{
    const d=await ipcRenderer.invoke("monitor-t3a",false);
    if(panelMonitor!==p)return;
    if(!d){p.querySelector("[data-monitor]").textContent="Diagnóstico no disponible.";return;}
    const grupo=(titulo,filas)=>'<div><h3>'+escapar(titulo)+'</h3>'+filas.map(([k,v])=>'<div class="t3a-monitor-fila"><span>'+escapar(k)+'</span><b>'+escapar(v)+'</b></div>').join("")+'</div>';
    p.querySelector("[data-monitor]").innerHTML='<div class="t3a-monitor-grid">'+grupo("Rendimiento",d.rendimiento)+grupo("Conexión",d.conexion)+'</div><p><b>Recomendación</b> · '+escapar(d.consejo)+'</p><small>'+escapar(d.nota)+' Para medir GPU, abre Ajustes → Rendimiento.</small>';
  }catch{if(panelMonitor===p)p.querySelector("[data-monitor]").textContent="No se pudo consultar el diagnóstico.";}
  finally{leyendoMonitor=false;}
}
function abrirMonitor(){
  if(panelMonitor){cerrarMonitor();return;}
  estilosEstadisticas();
  const p=document.createElement("section");p.className="t3a-stats t3a-monitor";
  p.setAttribute("role","dialog");p.setAttribute("aria-label","Diagnóstico de rendimiento y conexión");
  p.innerHTML='<header><div><h2>Diagnóstico T3A</h2><small>En vivo · actualización cada 2 segundos</small></div><button type="button" data-cerrar>Cerrar ×</button></header><div data-monitor>Midiendo…</div>';
  p.querySelector("[data-cerrar]").onclick=cerrarMonitor;
  document.body.appendChild(p);panelMonitor=p;refrescarMonitor();relojMonitor=setInterval(refrescarMonitor,2000);
}
document.addEventListener("keydown",e=>{if(e.key==="Escape"&&panelMonitor){e.stopImmediatePropagation();e.preventDefault();cerrarMonitor();}},true);
function mejorarStats() {
  const vista=document.querySelector(".stats-view");
  if(!vista||vista.querySelector(".rv-stats"))return;
  const caja=document.createElement("div");
  caja.className="rv-stats";
  caja.title="Clic: diagnóstico de rendimiento y conexión · Doble clic: cifras nativas al chat";
  caja.style.cursor="pointer";
  let clicMonitor=null; caja.addEventListener("click",e=>{clearTimeout(clicMonitor);if(e.detail===1)clicMonitor=setTimeout(()=>{if(caja.isConnected)abrirMonitor();},250);});
  caja.innerHTML='<span>FPS</span><b class="rv-fps">–</b><span>PING</span><b class="rv-ping"><i>–</i><small>ms</small></b><span class="rv-dibujo-label" hidden>DIBUJO</span><b class="rv-dibujo" hidden>–</b>';
  vista.insertBefore(caja,vista.firstChild);
  const fps=vista.querySelector('[data-hook="fps"]'),ping=vista.querySelector('[data-hook="ping"]'),maxNativo=vista.querySelector('[data-hook="max-ping"]');
  const numeroFPS=caja.querySelector(".rv-fps"),numeroPing=caja.querySelector(".rv-ping i"),detalle=caja.querySelector(".rv-ping small");
  // Sin MutationObserver adicional ni innerHTML por cada paquete. Se muestran las cifras nativas actuales.
  const dibLabel=caja.querySelector(".rv-dibujo-label"),dibValor=caja.querySelector(".rv-dibujo");
  const pintar=()=>{
    const diagnostico=ajustes.medirDibujo===true,ms=document.documentElement.dataset.t3aDibujo;
    dibLabel.hidden=dibValor.hidden=!diagnostico;
    if(diagnostico){const texto=ms||"–";if(dibValor.textContent!==texto)dibValor.textContent=texto;}
    const interno=document.documentElement.dataset.t3aFpsReal;
    const f=interno||fps?.textContent.match(/\d+/)?.[0];
    const [p,max]=ping?.textContent.match(/\d+/g)||[],pico=maxNativo?.textContent.match(/\d+/)?.[0]||max;
    const extra=pico?"ms · máx "+pico:"ms";
    if(numeroFPS.textContent!==(f||"–"))numeroFPS.textContent=f||"–";
    if(numeroPing.textContent!==(p||"–"))numeroPing.textContent=p||"–";
    if(detalle.textContent!==extra)detalle.textContent=extra;
  };
  pintar();
  const relojStats=setInterval(()=>{if(!caja.isConnected){clearInterval(relojStats);return;}pintar();},250);
}
// el nombre de quien habla, con el color de su equipo
function equiposPorNombre() {
  const mapa = new Map();
  for (const [sel, equipo] of [[".t-red", "rojo"], [".t-blue", "azul"], [".t-spec", "espectador"]]) {
    for (const n of document.querySelectorAll(`.room-view ${sel} .player-list-item [data-hook="name"]`)) {
      const nombre = [...n.childNodes].filter((x) => x.nodeType === 3).map((x) => x.nodeValue).join("").trim();
      if (nombre) mapa.set(nombre, equipo);
    }
  }
  return mapa;
}
function colorearChat(nuevas) {
  const lineas = nuevas ? nuevas.filter(p=>!p.hasAttribute("class")&&!p.dataset.rvChat) : document.querySelectorAll('[data-hook="log-contents"] > p:not([class]):not([data-rv-chat])');
  if (!lineas.length) return;
  const equipos = equiposPorNombre();
  const nombres = [...equipos.keys()].sort((a, b) => b.length - a.length);  // el más largo primero («Juan» y «Juan Pablo»)
  for (const p of lineas) {
    p.dataset.rvChat = "1";
    const primero = p.firstChild;
    if (!primero || primero.nodeType !== 3) continue;
    const texto = primero.nodeValue;
    const nombre = nombres.find((n) => texto.startsWith(n + ": "));
    if (!nombre) continue;
    const span = document.createElement("span");
    span.className = `rv-chat-nombre ${equipos.get(nombre)}`;
    span.textContent = nombre;
    primero.nodeValue = texto.slice(nombre.length);
    p.insertBefore(span, primero);
  }
}

const fotoDePerfil = (x) => (x.foto === "propia" ? x.fotoPropia : x.foto === "discord" ? ajustes.discordCuenta?.foto : null) || null;
// ---------- pantalla de inicio: la de elegir nick, con la cara de T3A app y tus perfiles ----------
let logoRiver = null;
function mejorarInicio() {
  const vista = document.querySelector(".choose-nickname-view");
  const dialogo = vista?.querySelector(":scope > .dialog");
  if (!dialogo) return;
  if (!vista.querySelector(".rv-inicio")) {
    if (logoRiver === null) { try { logoRiver = ipcRenderer.sendSync("logo-river") || ""; } catch { logoRiver = ""; } }
    const cara = document.createElement("div");
    cara.className = "rv-inicio";
    cara.innerHTML = `${logoRiver ? `<img src="${logoRiver}" alt="">` : ""}<h2>T3A <span>app</span></h2><p>Elegí con qué nick entrás a las salas.</p>`;
    vista.insertBefore(cara, dialogo);
    const h1 = dialogo.querySelector("h1");
    if (h1) h1.textContent = "Tu nick";
    const ok = dialogo.querySelector('[data-hook="ok"]');
    if (ok) ok.textContent = "Entrar";
    const campo = dialogo.querySelector("input");
    if (campo) campo.placeholder = "Tu nick";
  }
  let perfiles = vista.querySelector(".rv-inicio-perfiles");
  const lista = (ajustes.perfiles || []).filter((x) => x.nombre);
  const firma = lista.map((x) => `${x.id}:${x.nombre}:${x.avatar}:${x.foto}:${(fotoDePerfil(x) || "").length}`).join("|");
  if (!lista.length) perfiles?.remove();
  else if (!perfiles || perfiles.dataset.firma !== firma) {
    perfiles?.remove();
    perfiles = document.createElement("div");
    perfiles.className = "rv-inicio-perfiles";
    perfiles.dataset.firma = firma;
    perfiles.innerHTML = `<p>O entrá con un perfil</p><div>${lista.map((x) =>
      `<button data-perfil="${escapar(x.id)}"><i>${fotoDePerfil(x) ? `<img src="${escapar(fotoDePerfil(x))}" alt="">` : escapar(x.avatar || x.nombre.slice(0, 1).toUpperCase())}</i>${escapar(x.nombre)}</button>`).join("")}</div>`;
    perfiles.addEventListener("click", (e) => {
      const b = e.target.closest("[data-perfil]");
      if (b) ipcRenderer.invoke("perfiles", "usar", b.dataset.perfil).catch(() => {});
    });
    dialogo.after(perfiles);
  }
  if (!vista.querySelector(".rv-inicio-proximo")) {
    const caja = document.createElement("div");
    caja.className = "rv-inicio-proximo";
    caja.hidden = true;
    vista.appendChild(caja);
    pedirClub().then((c) => {
      const p = c?.proximo;
      if (!p) return;
      const falta = faltaPara(p.ts);
      caja.innerHTML = `Próximo partido <b>T3A vs ${escapar(p.rival || "a confirmar")}</b> ${cuandoEs(p.ts)}${falta ? ` <span class="rv-falta">${falta}</span>` : ""}`;
      caja.hidden = false;
    }).catch(() => {});
  }
}

function mejorarPartido() {
  mejorarInicio();
  mejorarSalaDeJuego();
  mejorarStats();
  colorearChat();
}

// las barritas del gráfico de ping con colores de T3A: las verdes (cada ping) en blanco y las rojas (paquetes
// perdidos) en el rojo de T3A. Haxball las pinta en su lienzo, así que se cambia el color sólo en ESE lienzo.
try {
  webFrame.executeJavaScript(`(() => {
    if (window.__riverGrafico) return;
    window.__riverGrafico = true;
    const COLORES = { "#32ff32": "#f3e6cc", "green": "#f3e6cc", "#c13535": "#a5121a" };
    const original = Object.getOwnPropertyDescriptor(CanvasRenderingContext2D.prototype, "fillStyle");
    const tocar = () => {
      for (const lienzo of document.querySelectorAll(".stats-view canvas")) {
        if (lienzo.__river) continue;
        lienzo.__river = true;
        const g = lienzo.getContext("2d");
        Object.defineProperty(g, "fillStyle", { configurable: true,
          get() { return original.get.call(this); },
          set(v) { original.set.call(this, COLORES[String(v).toLowerCase()] || v); } });
      }
    };
    setInterval(tocar, 1500);
  })();`);
} catch { /* sin colores nuevos: quedan los de Haxball */ }

// ---------- tema T3A: toda la interfaz de Haxball con los colores y letras de T3A app ----------
// Sólo CSS (colores, bordes, letras): no se mueve ni se tapa nada, así que todo se clickea igual que siempre.
// También saca la barra de arriba de la página (HaxBall / News / Play / About / Community).
const TEMA_RIVER = `:root{--rv-negro:#120304;--rv-fondo:#1c0608;--rv-tarjeta:#25090c;--rv-tarjeta2:#2e0d10;--rv-hover:#3a1215;--rv-linea:#381114;
  --rv-rojo:#a5121a;--rv-rojo2:#7a0a0f;--rv-rojo-rgb:165,18,26;--rv-sobre:#fff;--rv-blanco:#f3e6cc;--rv-gris:#9b9ea6;--rv-gris2:#6b6e76;--rv-verde:#23a559;--rv-ambar:#f0b232;
  --rv-letra:"Segoe UI",system-ui,-apple-system,sans-serif;--rv-titulo:"River Barlow","Segoe UI",sans-serif}
html[data-river-tema=carbon]{--rv-negro:#25090c;--rv-fondo:#2b0b0e;--rv-tarjeta:#381114;--rv-tarjeta2:#46181b;--rv-hover:#3d3e46;--rv-linea:#4d1e21}
html[data-river-tema=noche],html[data-river-tema=rojo]{--rv-negro:#120304;--rv-fondo:#1c0608;--rv-tarjeta:#25090c;--rv-tarjeta2:#2e0d10;--rv-hover:#3a1215;--rv-linea:#381114}

/* la página de afuera: sin la barra HaxBall / News / Play / About / Community, la cancha ocupa todo */
.flexCol>.header{display:none!important}
body{color:var(--rv-blanco)!important;font-family:var(--rv-letra)!important}
/* el fondo de los menús: negro, con una cancha de Haxball apenas marcada y la banda roja cruzando por el medio
   (las dos se corren con los menús para quedar en el medio de la ventana; en el partido las tapa la cancha) */
html{--rv-riel:0px}
body{background:
  url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 1200 700' fill='none' stroke='%23fff' stroke-opacity='.05' stroke-width='3'%3E%3Crect x='20' y='20' width='1160' height='660' rx='8'/%3E%3Cline x1='600' y1='20' x2='600' y2='680'/%3E%3Ccircle cx='600' cy='350' r='100'/%3E%3Ccircle cx='600' cy='350' r='5' fill='%23fff' fill-opacity='.08'/%3E%3Crect x='20' y='180' width='180' height='340'/%3E%3Crect x='1000' y='180' width='180' height='340'/%3E%3Crect x='20' y='275' width='64' height='150'/%3E%3Crect x='1116' y='275' width='64' height='150'/%3E%3Cpath d='M200 290a75 75 0 0 1 0 120M1000 290a75 75 0 0 0 0 120'/%3E%3C/svg%3E") calc(50% - var(--rv-riel) / 2) 50% / min(88vw,150vh) auto no-repeat fixed,
  linear-gradient(118deg,transparent 0 44%,rgba(var(--rv-rojo-rgb),.12) 44% 56%,transparent 56%)
    calc(var(--rv-riel) / -2) 0 / calc(100% + var(--rv-riel)) 100% no-repeat fixed,
  radial-gradient(ellipse at calc(50% - var(--rv-riel) / 2) 42%,#1b1b1f 0,var(--rv-negro) 72%) fixed!important}
body>div>[class$="-view"]:not(.game-view){padding-right:var(--rv-riel)!important;box-sizing:border-box!important}
/* el logo de HaxBall de la pantalla del nick viene corrido 20px a la derecha: al medio */
.choose-nickname-view>img{left:0!important}
::selection{background:var(--rv-rojo);color:var(--rv-sobre)}

/* ---------- cuadros (lista de salas, sala, crear sala, ajustes, elegir cancha, etc.) ---------- */
.dialog,.room-view>.container{background:var(--rv-fondo)!important;border-radius:14px!important;border:1px solid #000!important;
  box-shadow:0 18px 50px rgba(0,0,0,.55)!important;color:var(--rv-blanco)}
.dialog>h1,.room-view>.container>h1{font-family:var(--rv-titulo)!important;font-weight:800!important;font-size:26px!important;
  line-height:1.1!important;letter-spacing:.2px;border-bottom:1px solid var(--rv-linea)!important;padding-bottom:8px!important}
.dialog>h1::before,.room-view>.container>h1::before{content:"";display:inline-block;width:7px;height:.8em;margin:0 12px 0 3px;
  background:var(--rv-rojo);transform:skewX(-20deg);vertical-align:-.04em;pointer-events:none}
.dialog p,.dialog .lbl,.room-view .lbl{color:var(--rv-gris)}
html[data-river-tema=rojo] .dialog,html[data-river-tema=rojo] .room-view>.container{border-top:3px solid var(--rv-rojo)!important}

/* botones */
.dialog button,.room-view button,.room-view>.container button,.game-view>.buttons button,.chatbox-view-contents>.input button,
.replay-controls-view button,.disconnected-view button,.dialog .file-btn label,.room-view>.container .file-btn label,
.dialog .label-input,.room-view>.container .label-input{background:var(--rv-tarjeta2)!important;color:var(--rv-blanco)!important;
  border-radius:9px!important;transition:background .12s}
.dialog button:hover,.room-view button:hover,.game-view>.buttons button:hover,.chatbox-view-contents>.input button:hover,
.replay-controls-view button:hover,.disconnected-view button:hover,.dialog .file-btn label:hover,.room-view>.container .file-btn label:hover
{background:var(--rv-hover)!important}
.dialog button:active,.room-view button:active,.game-view>.buttons button:active,.chatbox-view-contents>.input button:active,
.replay-controls-view button:active,.disconnected-view button:active{background:var(--rv-tarjeta)!important}
.dialog button:disabled,.room-view button:disabled,.game-view>.buttons button:disabled,.chatbox-view-contents>.input button:disabled,
.replay-controls-view button:disabled,.disconnected-view button:disabled,.connecting-view button:disabled
{background:var(--rv-tarjeta2)!important;opacity:.4}
/* lo principal, en rojo: entrar, crear, OK, empezar el partido */
.dialog button[data-hook=join],.dialog button[data-hook=ok],.dialog button[data-hook=play],.create-room-view button[data-hook=create],
.pick-stadium-view button[data-hook=pick],.kick-player-view button[data-hook=kick],
.connecting-view button,.disconnected-view button[data-hook=ok]{background:var(--rv-rojo)!important;font-weight:600;color:var(--rv-sobre)}
.dialog button[data-hook=join]:hover,.dialog button[data-hook=ok]:hover,.create-room-view button[data-hook=create]:hover,
.pick-stadium-view button[data-hook=pick]:hover,.kick-player-view button[data-hook=kick]:hover,
.dialog button[data-hook=play]:hover,.connecting-view button:hover{background:var(--rv-rojo2)!important}
.dialog button[data-hook=join]:disabled{background:var(--rv-tarjeta2)!important}
.room-view button[data-hook=start-btn]{background:var(--rv-verde)!important;font-weight:600}
.room-view button[data-hook=start-btn]:hover{background:#2bbf68!important}
.room-view button[data-hook=stop-btn]{background:var(--rv-rojo)!important;font-weight:600;color:var(--rv-sobre)}
.room-view button[data-hook=stop-btn]:hover{background:var(--rv-rojo2)!important}
.room-view button[data-hook=start-btn]:disabled,.room-view button[data-hook=stop-btn]:disabled{background:var(--rv-tarjeta2)!important}
.room-view>.container>.header-btns [data-hook=rec-btn] i{color:var(--rv-gris2)!important}
.room-view>.container>.header-btns [data-hook=rec-btn].active i{color:var(--rv-rojo)!important}

/* campos */
.dialog input:not([type=range]),.room-view>.container input:not([type=range]),.dialog select,.room-view>.container select,
.chatbox-view-contents>.input input[type=text]{background:var(--rv-negro)!important;color:var(--rv-blanco)!important;
  border:1px solid var(--rv-linea)!important;border-radius:9px!important}
.dialog input:focus:not([type=range]),.room-view>.container input:focus:not([type=range]),.chatbox-view-contents>.input input[type=text]:focus,
.dialog select:hover:not(:disabled),.room-view>.container select:hover:not(:disabled){border-color:var(--rv-rojo)!important;outline:none}
.dialog .label-input input{border-color:transparent!important}
option{background:var(--rv-fondo)!important;color:var(--rv-blanco)}

/* ---------- lista de salas ---------- */
.roomlist-view>.notice{background:var(--rv-fondo)!important;border:1px solid var(--rv-linea);border-radius:12px!important}
.roomlist-view .list table.header{background:var(--rv-fondo)!important;color:var(--rv-gris)}
.roomlist-view .list .separator{background:var(--rv-linea)!important}
.roomlist-view .list tbody tr:hover{background:var(--rv-tarjeta2)!important}
.roomlist-view .list tbody tr.selected{background:rgba(var(--rv-rojo-rgb),.2)!important}
.roomlist-view .list tbody tr.selected td:first-child{box-shadow:inset 3px 0 0 var(--rv-rojo)}
.roomlist-view .list tbody tr.old{color:var(--rv-gris2)!important}
.roomlist-view .list tbody .flashtag{background:var(--rv-rojo2)!important}
.roomlist-view .list .simplebar-scrollbar,.roomlist-view .list .simplebar-scrollbar::before{background:var(--rv-hover)!important}
.roomlist-view .filters .bool{background:var(--rv-tarjeta2)!important;border-radius:8px!important}
.roomlist-view .filters .bool:hover{background:var(--rv-hover)!important}
.roomlist-view>.dialog>p[data-hook=count],.roomlist-view [data-hook=count]{color:var(--rv-gris)}

/* ---------- la sala ---------- */
.room-view>.container>.teams .player-list-view .list{background:var(--rv-negro)!important;border-radius:10px;border:1px solid var(--rv-linea)}
.room-view .player-list-item:hover{background:var(--rv-tarjeta)!important}
.room-view .player-list-item.admin [data-hook=name],.room-view>.container>.settings [data-hook=stadium-name].custom
{color:var(--rv-ambar)!important}
.room-view>.container>.teams .player-list-view.t-red button[data-hook=join-btn]{color:#ff7b7b!important}
.room-view>.container>.teams .player-list-view.t-blue button[data-hook=join-btn]{color:#a9b4ff!important}

/* ---------- elegir cancha, ubicación, ajustes ---------- */
.pick-stadium-view .list>.elem:hover,.change-location-view .list>.elem:hover{background:var(--rv-tarjeta2)!important}
.pick-stadium-view .list>.elem.selected,.change-location-view .list>.elem.selected{background:rgba(var(--rv-rojo-rgb),.2)!important}
.pick-stadium-view .list>.elem.custom{color:var(--rv-ambar)!important}
.rv-mis-mapas{margin:0 0 12px;font-family:var(--rv-letra)}.rv-mis-mapas p{margin:0 0 6px;color:var(--rv-gris);font-size:13px}
.rv-mis-mapas>div{display:flex;flex-wrap:wrap;gap:6px;max-height:112px;overflow-y:auto}
.rv-mis-mapas button{width:auto!important;margin:0!important;padding:6px 10px!important;font-size:13px!important;max-width:100%;overflow:hidden;text-overflow:ellipsis}
.pick-stadium-view .list,.change-location-view .list{background:var(--rv-negro);border-radius:10px}
.settings-view .tabs button{background:var(--rv-tarjeta2)!important}
.settings-view .tabs .selected{background:var(--rv-rojo)!important;color:var(--rv-sobre)}
.settings-view .section .inputrow:nth-child(odd){background:var(--rv-tarjeta)!important}
.settings-view .section .inputrow>:not(:first-child),.settings-view .section select{background:var(--rv-tarjeta2)!important;border-radius:8px!important;border:0!important}
.settings-view .section .inputrow>:not(:first-child):hover,.settings-view .section select:hover{background:var(--rv-hover)!important}
.settings-view .section .toggle:hover{background:var(--rv-tarjeta2)!important}
.settings-view [data-hook=presskey]{background:rgba(0,0,0,.8)!important}

/* ---------- chat ---------- */
.chatbox-view-contents{background:rgba(18,18,20,var(--chat-opacity,1))!important;border-top-left-radius:12px!important;
  border-top-right-radius:12px!important;font-family:var(--rv-letra)}
.game-view.chat-bg-full .bottom-section{background:rgba(18,18,20,var(--chat-opacity,1))!important}
.game-view.chat-bg-full .bottom-section .chatbox-view-contents{background:none!important}
.chatbox-view-contents>.log .log-contents p.notice{color:#7fd6a3!important}
.chatbox-view-contents>.log .log-contents p.announcement{border-left-color:var(--rv-rojo)!important}
.chatbox-view-contents>.autocompletebox{background:var(--rv-tarjeta2)!important;color:var(--rv-blanco)!important;
  border:1px solid var(--rv-linea)!important;border-radius:8px;overflow:hidden}
.chatbox-view-contents>.autocompletebox>div:hover{background:var(--rv-hover)!important}
.chatbox-view-contents>.autocompletebox>div.selected{background:rgba(var(--rv-rojo-rgb),.35)!important}

/* tamaño de la letra, ancho y lugar del chat (Ajustes → Chat). Sin elegir nada, queda como el de Haxball */
.chatbox-view-contents>.log>.log-contents{zoom:var(--rv-chat-letra,1)}
html[data-rv-chat-ancho] .game-view .chatbox-view{width:var(--rv-chat-ancho)!important;max-width:calc(100% - 20px)!important;flex:0 1 auto!important}
html[data-rv-chat-pos=izq] .game-view>.bottom-section{justify-content:flex-start!important}
html[data-rv-chat-pos=izq] .game-view>.bottom-section .stats-view{flex:0 0 auto!important;margin-right:8px!important}
html[data-rv-chat-pos=izq] .game-view>.bottom-section .chatbox-view{margin-left:0!important;margin-right:auto!important}
html[data-rv-chat-pos=der] .game-view>.bottom-section .chatbox-view{margin-left:auto!important;margin-right:0!important}
html[data-rv-chat-pos] .game-view>.bottom-section .bottom-spacer{display:none!important}
.game-view .chatbox-view{transition:opacity .15s}
html.rv-chat-quieto .game-view:not(.showing-room-view) .chatbox-view:not(:hover):not(:focus-within){opacity:0;transition:opacity .7s}

/* ---------- en el partido ---------- */
.game-view>.buttons{background:var(--rv-fondo)!important;border-bottom-left-radius:12px!important}
.game-view>[data-hook=popups]{background:rgba(0,0,0,.55)!important}
.game-state-view .bar{background:var(--rv-negro)!important;border-radius:0 0 12px 12px!important;box-shadow:0 6px 20px rgba(0,0,0,.4)}
.game-state-view .bar>.scoreboard .teamicon{border-radius:4px!important}
.game-state-view .bar{zoom:var(--rv-mar-zoom,1);text-shadow:0 1px 3px rgba(0,0,0,.65);background:color-mix(in srgb,var(--rv-negro) var(--rv-mar-fondo,100%),transparent)!important;border-color:color-mix(in srgb,rgba(255,255,255,.06) var(--rv-mar-fondo,100%),transparent)!important;box-shadow:0 6px 20px color-mix(in srgb,rgba(0,0,0,.4) var(--rv-mar-fondo,100%),transparent)!important}
.game-state-view .bar>.scoreboard::before,.game-state-view .bar>.scoreboard::after{font:700 17px/1 var(--rv-titulo);color:var(--rv-blanco);white-space:nowrap;align-self:center}
.game-state-view .bar>.scoreboard::before{content:var(--rv-mar-rojo,none);margin-right:8px}
.game-state-view .bar>.scoreboard::after{content:var(--rv-mar-azul,none);margin-left:8px}
html[data-rv-para=mio][data-rv-equipo="2"] .game-state-view .bar>.scoreboard::before{content:var(--rv-mar-azul,none)}
html[data-rv-para=mio][data-rv-equipo="2"] .game-state-view .bar>.scoreboard::after{content:var(--rv-mar-rojo,none)}
html[data-rv-marcador=izq] .game-state-view .bar-container{justify-content:flex-start!important;padding-left:14px!important;box-sizing:border-box!important}
/* a la derecha está la barra de la sala */
html[data-rv-marcador=der] .game-state-view .bar-container{justify-content:flex-end!important;padding-right:290px!important;box-sizing:border-box!important}
html[data-rv-kits=lados] .scoreboard .teamicon.red,html[data-rv-kits=mio][data-rv-equipo="1"] .scoreboard .teamicon.red{background:var(--rv-kit-real-rojo,var(--rv-kit-rojo))!important}
html[data-rv-kits=mio][data-rv-equipo="2"] .scoreboard .teamicon.red{background:var(--rv-kit-real-rojo,var(--rv-kit-azul))!important}
html[data-rv-kits=lados] .scoreboard .teamicon.blue,html[data-rv-kits=mio][data-rv-equipo="1"] .scoreboard .teamicon.blue{background:var(--rv-kit-real-azul,var(--rv-kit-azul))!important}
html[data-rv-kits=mio][data-rv-equipo="2"] .scoreboard .teamicon.blue{background:var(--rv-kit-real-azul,var(--rv-kit-rojo))!important}
.game-state-view.restricted{background:var(--rv-fondo)!important}
.game-state-view.restricted .bar{background:none!important;box-shadow:none}
.stats-view{background:rgba(11,11,11,.55)!important;border-radius:8px;font-family:var(--rv-letra)}
.rv-avisos{position:fixed;left:50%;top:calc(16px + 40px*var(--rv-mar-zoom,1));transform:translateX(-50%);z-index:2147483001;display:flex;flex-direction:column;align-items:center;gap:8px;max-width:calc(100vw - 40px);pointer-events:none}
.rv-volumen{display:none;pointer-events:none;width:190px;padding:10px 14px;border-radius:10px;background:rgba(11,11,11,.88);color:#fff;font:600 14px var(--rv-letra);opacity:0;transition:opacity .25s}
.rv-volumen.va{display:block;opacity:1;transition:none}
.rv-volumen i{display:block;height:5px;margin-top:8px;border-radius:3px;background:rgba(255,255,255,.2);overflow:hidden}.rv-volumen b{display:block;height:100%;background:var(--rv-rojo)}
.sound-button-container .sound-slider{background:var(--rv-fondo)!important;border-radius:10px!important}
.sound-button-container .sound-slider-bar-bg{background:var(--rv-hover)!important}
.sound-button-container .sound-slider-bar{background:var(--rv-rojo)!important;color:var(--rv-sobre)}
.sound-button-container .sound-slider:hover .sound-slider-bar{background:#ff2a36!important}

/* ---------- repeticiones ---------- */
.replay-controls-view{background:var(--rv-negro)!important}
.replay-controls-view .timebar .barbg{background:var(--rv-tarjeta2)!important}
.replay-controls-view .timebar .bar{background:var(--rv-rojo)!important;color:var(--rv-sobre)}

/* ---------- barras y deslizadores ---------- */
.slider::-webkit-slider-thumb{background:var(--rv-rojo)!important;color:var(--rv-sobre)}
.slider::-webkit-slider-runnable-track{background:var(--rv-linea)!important}
.ps__thumb-x,.ps__thumb-y{background-color:var(--rv-hover)!important}
.thin-scrollbar::-webkit-scrollbar-thumb,.subtle-thin-scrollbar:hover::-webkit-scrollbar-thumb{background:var(--rv-hover)!important}
.thin-scrollbar::-webkit-scrollbar,.subtle-thin-scrollbar:hover::-webkit-scrollbar{background:transparent!important}
.dialog ::-webkit-scrollbar{width:8px;background:transparent}
.dialog ::-webkit-scrollbar-thumb{background:var(--rv-hover);border-radius:4px}
`;
let fuentesRiver = null;
function cssFuentes() {
  if (fuentesRiver === null) {
    try { fuentesRiver = ipcRenderer.sendSync("fuentes-river") || {}; } catch { fuentesRiver = {}; }
  }
  return Object.entries(fuentesRiver).map(([peso, b64]) =>
    `@font-face{font-family:"River Barlow";font-weight:${peso};src:url(data:font/ttf;base64,${b64}) format("truetype")}`).join("\n");
}
// Haxball se dibuja a la derecha de la barra de T3A: los menús (no la cancha del partido) se corren la mitad
// de esa barra para quedar en el medio de la ventana. En pantalla completa no hay barra y no se corren.
let riel = null;
function ponerRiel() {
  if (riel === null) { try { riel = ipcRenderer.sendSync("riel-ya"); } catch { riel = 0; } }
  document.documentElement.style.setProperty("--rv-riel", `${Number(riel) || 0}px`);
  if (completa === null) { try { completa = !!ipcRenderer.sendSync("completa-ya"); } catch { completa = false; } }
  document.documentElement.classList.toggle("rv-completa", completa);  // pantalla completa (F11)
}
let completa = null;
ipcRenderer.on("completa", (e, si) => { completa = !!si; ponerRiel(); avisarCompleta(); });
// al entrar en pantalla completa dentro de una sala, un cartelito dice cómo salir (la barra de T3A no se ve)
let avisoCompleta = false;
function avisarCompleta() {
  if (!completa) { avisoCompleta = false; return; }
  if (avisoCompleta || !enCancha) return;
  avisoCompleta = true;
  cartelito(teclaDe("completa") ? `Pantalla completa · ${teclaDe("completa")} para salir` : "Pantalla completa");
}
// el color propio de la app (color_tema.js, lo calcula main.js)
function ponerAcento() {
  const a = ajustes.acento, st = document.documentElement.style;
  for (const [k, v] of [["rojo", a?.rojo], ["rojo2", a?.rojo2], ["rojo-rgb", a?.rgb], ["sobre", a?.sobre]]) v ? st.setProperty("--rv-" + k, v) : st.removeProperty("--rv-" + k);
}
// el marcador de arriba: tamaño, lugar, fondo, nombres de los equipos y los cuadraditos como tus camisetas. Sólo estilo:
// el marcador sigue siendo el de Haxball. Con «mi equipo y el rival», los colores siguen al equipo en el que estás (data-rv-equipo).
// si el tamaño elegido no entra al lado de la barra de la sala (ventana chica, nombres largos), se achica lo justo
let marcadorPide = 1;
function entraMarcador(pide = marcadorPide) {
  marcadorPide = pide;
  const st = document.documentElement.style, bar = document.querySelector(".game-state-view .bar"), ahora = parseFloat(st.getPropertyValue("--rv-mar-zoom")) || 1, ancho = bar ? bar.getBoundingClientRect().width / ahora : 0;
  const barra = document.querySelector(".rv-barra-sala:not([hidden])"), lado = barra ? innerWidth - barra.getBoundingClientRect().left + 10 : 20;
  const libre = document.documentElement.dataset.rvMarcador === "centro" ? innerWidth - 2 * lado : innerWidth - lado - 30;
  const va = String(Math.round((ancho > 50 && libre > 200 ? Math.min(pide, Math.max(0.6, libre / ancho)) : pide) * 100) / 100);
  if (st.getPropertyValue("--rv-mar-zoom") !== va) st.setProperty("--rv-mar-zoom", va);
}
addEventListener("resize", () => entraMarcador());
function ponerMarcador() {
  const raiz = document.documentElement, st = raiz.style, c = ajustes.capa || {}, k = ajustes.kits || null;
  const num = (v, a, b, d) => (Number.isFinite(Number(v)) && v !== "" && v != null ? Math.min(b, Math.max(a, Number(v))) : d);
  const nombre = (v) => String(v || "").replace(/[^\p{L}\p{N} .\-]/gu, "").trim().slice(0, 14);
  const poner = (n, v) => (v ? st.setProperty("--rv-" + n, v) : st.removeProperty("--rv-" + n));
  poner("mar-acento", /^#[0-9a-f]{6}$/i.test(c.marAcento||"")?c.marAcento:"#d6b37d");
  entraMarcador(num(c.marTam, 0.7, 1.8, 1)); poner("mar-fondo", Math.round(num(c.marFondo, 0, 1, 1) * 100) + "%");
  for (const [q, v] of [["rojo", nombre(c.marRojo)], ["azul", nombre(c.marAzul)]]) poner("mar-" + q, v ? JSON.stringify(v) : "");
  poner("kit-rojo", k?.fondoRojo); poner("kit-azul", k?.fondoAzul);
  for(const lado of ["rojo","azul"]){
    const colores=k?.[lado]?.c;
    // Un degradado CSS no es un color válido para color-mix. Usamos la última franja para el acento.
    const color=Array.isArray(colores)?colores.at(-1):null;
    poner("kit-tinta-"+lado,Number.isInteger(color)&&color>=0&&color<=0xffffff?"#"+color.toString(16).padStart(6,"0"):"");
  }
  raiz.dataset.rvMarEstilo=ajustes.modoCompetitivo===true?"esencial":["compacto","television","esencial","elite","doble","metal"].includes(c.marEstilo)?c.marEstilo:"compacto";
  raiz.dataset.rvMarcador = ["izq", "der"].includes(c.marPos) ? c.marPos : "centro";
  raiz.dataset.rvPara = k ? k.para : "no";  // con «mi equipo», el nombre rojo es el tuyo juegues de lo que juegues
  raiz.dataset.rvKits = k && c.marColores !== false ? k.para : "no";
  if(vistaMarcador?.isConnected)pintarMarcador(leerMarcador());
}
let chatQuieto = 0, chatApagaVa;
function ponerChat() {
  const raiz = document.documentElement, c = ajustes.capa || {}, letra = Number(c.chatLetra);
  raiz.style.setProperty("--rv-chat-letra", String(letra >= 0.7 && letra <= 2 ? letra : 1));
  const ancho = { angosto: "420px", medio: "640px", ancho: "960px", todo: "100%" }[c.chatAncho];
  if (ancho) { raiz.dataset.rvChatAncho = "1"; raiz.style.setProperty("--rv-chat-ancho", ancho); } else delete raiz.dataset.rvChatAncho;
  if (["izq", "der"].includes(c.chatPos)) raiz.dataset.rvChatPos = c.chatPos; else delete raiz.dataset.rvChatPos;
  if (chatApagaVa !== c.chatApaga) { chatApagaVa = c.chatApaga; moverChat(); }  // esto corre seguido: no hay que reiniciar la cuenta cada vez
}
// el chat que se esconde solo: vuelve con cada mensaje, al escribir o con el mouse encima
function moverChat() {
  clearTimeout(chatQuieto); document.documentElement.classList.remove("rv-chat-quieto");
  const seg = Number(ajustes.capa?.chatApaga);
  if (seg >= 1 && seg <= 60) chatQuieto = setTimeout(() => document.documentElement.classList.add("rv-chat-quieto"), seg * 1000);
}
function ponerTema() {
  if (!document.head) return;
  document.documentElement.dataset.riverTema = ajustes.tema || "noche";
  const limites = ajustes.limitesSala === "tarjetas" ? "tarjetas" : "clasico";
  if (document.documentElement.dataset.rvLimites !== limites) document.documentElement.dataset.rvLimites = limites;
  ponerAcento(); ponerMarcador(); ponerChat();
  ponerRiel();
  if (cssTemprano || document.getElementById("river-hax-tema")) return;  // ya entró antes de que cargue la página
  const s = document.createElement("style");
  s.id = "river-hax-tema";
  s.textContent = [cssFuentes(), TEMA_RIVER, SALAS_CSS, SALA_CSS, SALA_CSS_2].join("\n");
  document.head.appendChild(s);
}

let temaAplicado=null;
function ponerEstilos() {
  ponerSinAnuncios();
  if(temaAplicado!==ajustes||!document.getElementById("river-hax-estilos")){ponerTema();temaAplicado=ajustes;}
  if (document.getElementById("river-hax-estilos") || !document.head) return;
  const s = document.createElement("style");
  s.id = "river-hax-estilos";
  s.textContent = `
    .river-vos{display:inline-block;margin-left:6px;padding:0 5px;border-radius:3px;background:var(--rv-rojo,#a5121a);color:var(--rv-sobre,#fff);
      font:700 10px/15px Arial,sans-serif;letter-spacing:.4px;vertical-align:1px;pointer-events:none;user-select:none}
    .river-yo{box-shadow:inset 3px 0 0 var(--rv-rojo,#a5121a)}
    .river-silenciado{display:none!important}
    .river-nota{color:#9b9ea6!important;font-style:italic}`;
  document.head.appendChild(s);
}

// ---------- las listas de la sala (Rojo / Espectadores / Azul) ----------
function listasDeLaSala() {
  const listas = [...document.querySelectorAll('[class*="player-list-view"], [data-hook="t-red"], [data-hook="t-blue"], [data-hook="t-spec"]')];
  if (listas.length) return listas;
  // Si un día Haxball cambia los nombres: buscar en la pantalla de la sala (sin saber el equipo)
  const sala = document.querySelector('[class*="room-view"]');
  return sala ? [sala] : [];
}

const NO_TOCAR = '[class*="dialog"], [class*="popup"], [class*="chat"], h1, input, textarea, button';

function textoPropio(el) {
  // el texto del elemento sin contar nuestro VOS
  let t = "";
  for (const n of el.childNodes) if (n.nodeType === 3) t += n.nodeValue;
  return t.trim();
}

function celdasDeNombre(lista) {
  // celdas con texto y sin otros elementos adentro (salvo nuestro VOS): ahí está el nick
  // (nunca adentro del cartel de tu nick, del chat ni de botones: el cartel de la SS queda como siempre)
  return [...lista.querySelectorAll("*")].filter((el) =>
    [...el.children].every((h) => h.classList.contains("river-vos")) && textoPropio(el) && !el.closest(NO_TOCAR));
}

function limpiarVos() {
  document.querySelectorAll(".river-vos").forEach((b) => b.remove());
  document.querySelectorAll(".river-yo").forEach((f) => f.classList.remove("river-yo"));
}

function equipoDeLista(lista, todas) {
  const clase = `${lista.className} ${lista.getAttribute("data-hook") || ""}`.toLowerCase();
  if (/red|rojo/.test(clase)) return "rojo";
  if (/blue|azul/.test(clase)) return "azul";
  if (/spec/.test(clase)) return "espectador";
  const i = todas.indexOf(lista);  // Haxball las muestra en orden: Rojo, Espectadores, Azul
  return todas.length === 3 ? ["rojo", "espectador", "azul"][i] : null;
}

let miEquipo = null, enSala = false;

// si la capa dice qué jugador soy, manda eso: por el nick, a otro que juega con el mismo también le ponía VOS
function soyYo(celda, nick) {
  const id = celda.closest("[data-rv-id]")?.dataset.rvId, yo = document.documentElement.dataset.rvYo;
  return id != null && yo != null && Number(yo) >= 0 ? id === yo : textoPropio(celda) === nick;
}
function marcarYo() {
  const nick = miNick();
  if (!nick) return;
  const listas = listasDeLaSala();
  if (!listas.length) return;
  let equipo = null;
  for (const lista of listas) {
    for (const celda of celdasDeNombre(lista)) {
      if (textoPropio(celda) !== nick || !soyYo(celda, nick)) {
        const vos = celda.querySelector(":scope > .river-vos");
        if (vos) { vos.remove(); celda.closest(".river-yo")?.classList.remove("river-yo"); }
        continue;
      }
      equipo = equipoDeLista(lista, listas) || equipo;
      if (ajustes.marcarVos && !celda.querySelector(":scope > .river-vos")) {
        const vos = document.createElement("span");
        vos.className = "river-vos";
        vos.textContent = "VOS";
        celda.appendChild(vos);
        const fila = celda.closest('[class*="player-list-item"]') || celda.parentElement;
        fila?.classList.add("river-yo");
      }
    }
  }
  if (equipo && equipo !== miEquipo) {
    miEquipo = equipo;
    avisar({ tipo: "equipo", equipo });
  }
}

function nombreSala() {
  const h = document.querySelector('[data-hook="room-name"]') || document.querySelector('[class*="room-view"] h1');
  return h ? h.textContent.trim().slice(0, 100) : "";
}

// Estás en una sala si se ve la cancha, el marcador, el chat o la lista de jugadores.
// Ojo: cuando cerrás el menú (Esc) Haxball saca las listas pero seguís adentro, así que no alcanza con mirar las listas.
const PARTES_DE_SALA = '[class*="game-view"], [class*="game-state-view"], [class*="chatbox-view"], [class*="room-view"]';
let sinSalaDesde = 0, festejoHecho = false, nombreAvisado = "";

// el código de la sala (parches_juego.js, «enlace»)
let codigoAvisado = "", enPartido = null;
// Una única pista de hinchada, fuera del bucle de dibujo. Se detiene al volver al lobby/salir.
let hinchadaAudio=null,hinchadaIntento=0,hinchadaActiva=false;
function sincronizarHinchada(partido){
  hinchadaActiva=!!partido;
  let volumen=0;
  try{
    if(ajustes.modoCompetitivo!==true&&ajustes.parchesJuego!==false&&ajustes.capa?.hinchadaT3A!==false&&localStorage.getItem("sound_crowd")!=="0"&&localStorage.getItem("sound_main")!=="0"){
      const global=parseFloat(localStorage.getItem("sound_volume"));
      const propio=Number(ajustes.capa?.hinchadaVol??.28);
      volumen=Math.max(0,Math.min(1,Number.isFinite(propio)?propio:.28))*(Number.isFinite(global)?Math.max(0,Math.min(1,global)):1);
    }
    if(!partido||volumen<=0){if(hinchadaAudio&&!hinchadaAudio.paused)hinchadaAudio.pause();return;}
    if(!hinchadaAudio){
      hinchadaAudio=new Audio(location.origin+"/__t3a_local__/hinchada.ogg");
      hinchadaAudio.loop=true;hinchadaAudio.preload="auto";
    }
    if(hinchadaAudio.volume!==volumen)hinchadaAudio.volume=volumen;
    if(hinchadaAudio.paused&&Date.now()-hinchadaIntento>1500){hinchadaIntento=Date.now();hinchadaAudio.play().catch(()=>{});}
  }catch{}
}
window.addEventListener("pagehide",()=>sincronizarHinchada(false));
document.addEventListener("pointerdown",()=>{if(hinchadaActiva&&hinchadaAudio?.paused){hinchadaIntento=0;sincronizarHinchada(true);}},{passive:true});
// ---------- rec automática: sólo el botón nativo, sin captura de vídeo ni bucle por frame ----------
function crearRecAutomatica(deps) {
  let root=null,boton=null,jugando=false,terminado=false,intentado=false,propia=false,accion=false,inicio=0,parcial=false,estado="";
  const escuchados=new WeakSet();
  const decir=e=>{if(e!==estado){estado=e;deps.estado?.(e);}};
  const activo=b=>!!b&&(b.classList.contains("active")||/stop|parar|detener/i.test(b.textContent||""));
  function recordar(r,b){
    if(!r)return;
    if(root!==r){root=r;boton=null;jugando=terminado=intentado=propia=false;inicio=0;estado="";}
    if(!b||b===boton)return;
    boton=b;
    if(!escuchados.has(b)){escuchados.add(b);b.addEventListener("click",()=>{
      if(accion||b!==boton)return;
      if(propia&&activo(b)){
        deps.preparar({inicio,parcial,motivo:"manual"});terminado=true;propia=false;decir("guardando");
      }else{terminado=true;propia=false;decir("manual");}
    },true);}
  }
  function click(){accion=true;try{boton.click();}finally{accion=false;}}
  function cortar(motivo){
    if(terminado&&!propia)return false;
    terminado=true;
    if(!propia){if(jugando&&!intentado)decir("sin-boton");return false;}
    if(!activo(boton)){propia=false;decir("grabador-inactivo");return false;}
    const token=deps.preparar({inicio,parcial:parcial||motivo==="cierre"||motivo==="desactivada",motivo});
    // Si el marcador de descarga no se pudo autorizar, todavía conserva la rec nativa.
    try{click();if(activo(boton)){if(token)deps.cancelar(token);decir("fallo-guardar");return false;}propia=false;decir("guardando");return true;}
    catch{if(token)deps.cancelar(token);decir("fallo-guardar");return false;}
  }
  function mirar(r,b,va,esParcial=false){
    if(!r)return;
    recordar(r,b);
    if(!deps.habilitada()){if(propia)cortar("desactivada");else decir("desactivada");return;}
    // El partido puede detenerse o reiniciarse: la sesión de grabación no cambia.
    if(!va){if(!estado)decir("esperando");return;}
    if(!jugando){jugando=true;inicio=Date.now();parcial=esParcial;}
    if(terminado||intentado)return;
    if(!boton||boton.disabled){decir("buscando-boton");return;}
    if(activo(boton)){intentado=true;decir("manual");return;}
    const permiso=deps.contexto();
    if(permiso==="esperar"){decir("esperando-sala");return;}
    intentado=true;
    if(permiso!==true){decir(permiso==="anfitrion"?"anfitrion":"no-autorizado");return;}
    if(Date.now()-inicio>2000){parcial=true;inicio=Date.now();}
    try{
      click();propia=activo(boton);
      if(propia){decir("grabando");return;}
      const anterior=boton,marca=inicio;
      const confirmar=()=>{
        if(terminado||!jugando||inicio!==marca||boton!==anterior)return;
        propia=activo(boton);decir(propia?"grabando":"fallo-iniciar");
        if(!propia)deps.aviso("No se pudo iniciar la rec automática. Usa Grabar.");
      };
      if(deps.confirmar)deps.confirmar(confirmar);else confirmar();
    }
    catch{decir("fallo-iniciar");deps.aviso("No se pudo iniciar la rec automática. Usa Grabar.");}
  }
  return {mirar,recordar,cortar,nuevo(){},boton:()=>boton,activo,reiniciar(){root=boton=null;jugando=terminado=intentado=propia=false;estado="";},grabando:()=>propia};
}
// FIN controlador rec automática
const recAuto=crearRecAutomatica({
  habilitada:()=>ajustes.recAutomatica!==false,
  contexto:()=>{try{return ipcRenderer.sendSync("rec-auto-contexto");}catch{return false;}},
  preparar:d=>{try{return ipcRenderer.sendSync("rec-auto-preparar",d);}catch{return null;}},
  cancelar:token=>ipcRenderer.send("rec-auto-cancelar",token),
  aviso:m=>cartelito(m), confirmar:f=>setTimeout(f,100),
  estado:e=>{ipcRenderer.send("rec-auto-estado",e);if(e==="grabando")cartelito("REC · Grabación automática iniciada");}
});
// La identidad es la sala, no la vista: Haxball puede reemplazar game-view al
// cerrar el menú. La referencia del botón nativo conserva sus listeners.
let recSala={},recEstadoVigilado=null,recObserver=null,recPrimera=true,recMotor=null,recBotonNativo=null,recReintento=null,recBuscaAgotada=false;
function haySalaRec(){return !!document.querySelector(".game-view,.room-view,.chatbox-view")&&!document.querySelector(".replay-controls-view,.replay-view");}
const recConsulta=nombre=>!document.dispatchEvent(new Event(nombre,{cancelable:true}));
const recProxyNativo={
 classList:{contains:k=>k==="active"&&recConsulta("t3a-rec-nativo-activo")},
 get disabled(){return recConsulta("t3a-rec-nativo-deshabilitado");},
 textContent:"",
 click(){recConsulta("t3a-rec-nativo-click");},
 addEventListener(t,f){if(t==="click")document.addEventListener("t3a-rec-nativo-manual",f);}
};
function observarRec(va,parcial=recPrimera){
  if(!haySalaRec())return;
  const b=document.querySelector('[data-hook="rec-btn"]')||recBotonNativo||recAuto.boton()||(va&&recConsulta("t3a-rec-nativo-disponible")?recProxyNativo:null);
  const estado=document.querySelector(".game-state-view");
  if(estado!==recEstadoVigilado){
    recObserver?.disconnect();recEstadoVigilado=estado;
    if(estado){recObserver=new MutationObserver(()=>revisarRec());recObserver.observe(estado,{attributes:true,attributeFilter:["hidden","style","class"]});}
  }
  recAuto.mirar(recSala,b,va,parcial&&recPrimera);
  recPrimera=false;
  // Reintentos de detección únicamente al comienzo, nunca durante toda la partida.
  if(va&&!b&&ajustes.recAutomatica!==false&&!recReintento&&!recBuscaAgotada){
    let n=0;
    recReintento=setInterval(()=>{
      if(++n>=12||!haySalaRec()||recMotor===false||recAuto.boton()){
        clearInterval(recReintento);recReintento=null;
        if(n>=12&&!recAuto.boton()){recBuscaAgotada=true;ipcRenderer.send("rec-auto-estado","sin-boton");cartelito("REC: no se encontró el grabador nativo. Abre el menú de sala.");}
        return;
      }
      if(document.querySelector('[data-hook="rec-btn"]')||recBotonNativo)revisarRec();
    },250);
  }
  if((!va||b)&&recReintento){clearInterval(recReintento);recReintento=null;}
  if(!va)recBuscaAgotada=false;
}
function revisarRec(){observarRec(recMotor??!!document.querySelector(".game-state-view:not([hidden])"));}
function recordarBotonRec(b){
  if(!b?.matches?.('[data-hook="rec-btn"]'))return;
  recBotonNativo=b;
  if(haySalaRec()){recAuto.recordar(recSala,b);queueMicrotask(revisarRec);}
}
document.addEventListener("t3a-rec-boton",e=>{
  try{if(e.detail?.matches?.('[data-hook="rec-btn"]')){recordarBotonRec(e.detail);return;}}catch{}
  if(recConsulta("t3a-rec-nativo-disponible")){recBotonNativo=recProxyNativo;if(haySalaRec()){recAuto.recordar(recSala,recBotonNativo);queueMicrotask(revisarRec);}}
});
document.addEventListener("t3a-rec-partido",e=>{
  if(!haySalaRec())return;
  if(!["inicio","parcial","fin"].includes(e.detail))return;
  recMotor=e.detail!=="fin";
  if(e.detail==="inicio")recAuto.nuevo();
  observarRec(recMotor,e.detail==="parcial");
});
document.addEventListener("click",e=>{
  if(e.target?.closest?.('.leave-room-view [data-hook="leave"]'))recAuto.cortar("salida");
},true);
document.addEventListener("t3a-rec-guardar",e=>{if(recAuto.cortar("salida"))e.preventDefault();});
// La victoria no cierra la grabación. En una desconexión, intentar guardar
// antes de desechar la referencia nativa; también se intenta al salir de la sala.
function recSalaCerrada(){recAuto.cortar("cierre");}
window.addEventListener("pagehide",recSalaCerrada);
document.addEventListener("t3a-rec-cierre",recSalaCerrada);

function mirarInicio() {  // arrancó un partido (no cuenta el que ya estaba cuando entraste)
  const va = !!document.querySelector(".game-state-view:not([hidden])");
  if (va && enPartido === false) { if(marcador && marcador.rojo+marcador.azul>0 && !leerMarcador()?.rojo && !leerMarcador()?.azul) { reiniciarGoles(); marcador=null; } avisar({ tipo: "empezo", equipo: miEquipo }); }
  enPartido = va;revisarRec();sincronizarHinchada(va&&!!canchaDelJuego());
}
let proximaMiradaCodigo=0;
function mirarCodigo() {
  const t=Date.now();if(t<proximaMiradaCodigo)return;proximaMiradaCodigo=t+1500;
  webFrame.executeJavaScript("window.__rvSala||null").then((s) => {
    const firma = s ? `${s.c}|${s.p}` : "";
    if (!enSala || !s || firma === codigoAvisado) return;
    if(codigoAvisado&&codigoAvisado.split("|")[0]!==String(s.c)){
      recAuto.cortar("salida");recAuto.reiniciar();recSala={};recPrimera=true;recMotor=null;recBuscaAgotada=false;
    }
    codigoAvisado = firma; avisar({ tipo: "codigo", codigo: s.c, conClave: s.p }); revisarRec();
  }).catch(() => {});
}
function revisarSala() {
  const hay = !!document.querySelector(PARTES_DE_SALA) || listasDeLaSala().length > 0;
  if (hay) {
    sinSalaDesde = 0;
    const nombre = nombreSala();
    if (!enSala) {  // recién entraste a una sala
      enSala = true;
      nombreAvisado = nombre;
      avisar({ tipo: "sala", nombre });
      mirarCapa().catch(()=>{});
    } else if (nombre && nombre !== nombreAvisado) {  // el nombre aparece recién cuando se ve el menú
      nombreAvisado = nombre;
      avisar({ tipo: "nombre", nombre });
    }
    mirarCodigo(); mirarInicio();
    // los fuegos: una sola vez por sala (al entrar), nunca al abrir o cerrar el menú
    if (!festejoHecho && document.querySelector(".game-view") && canchaDelJuego()) {
      festejoHecho = true;
      festejar("bienvenida");
    }
    return;
  }
  sincronizarHinchada(false);
  if (!enSala) return;
  if(document.querySelector(".disconnected-view,.roomlist-view,.choose-nickname-view"))recSalaCerrada();
  // sólo cuenta como que saliste si no queda nada de la sala por 3 segundos seguidos
  if (!sinSalaDesde) { sinSalaDesde = Date.now(); setTimeout(programar, 3100); return; }
  if (Date.now() - sinSalaDesde < 3000) return;
  enSala = false;
  recSalaCerrada();recAuto.reiniciar();recPrimera=true;recSala={};recMotor=null;recBotonNativo=null;recObserver?.disconnect();recEstadoVigilado=null;clearInterval(recReintento);recReintento=null;recBuscaAgotada=false;
  festejoHecho = false;
  sinSalaDesde = 0;
  nombreAvisado = "";
  avisar({ tipo: "salir" });
  codigoAvisado = ""; proximaMiradaCodigo=0; enPartido = null; webFrame.executeJavaScript("window.__rvSala=null;window.__RC?.reiniciarKits();0").catch(() => {});
  miEquipo = null;
  marcador = null;
  reiniciarGoles();
  cancelarRepeticion();perfilCompetitivoPartido=null;
  cerrarFestejo();
}

// ---------- el marcador (para la canción de gol) ----------
let marcador = null;
let flashGO3L=null,tiempoGO3L=null;
let golesPartido = new Map(), eventosGoles=[], anunciosGol = [], numeroPartido = 0, registroParcial = false;
function reiniciarGoles(parcial = false) {
  quitarGO3L();numeroPartido++;golesPartido.clear();eventosGoles=[];anunciosGol=[];registroParcial=parcial;ultimoGol=null;
}
const autorSinDatos=()=>({autor:"Autor no identificado",sinAutor:true,goles:null});
function recalcularGoles(){
  golesPartido.clear();
  // Resolver nombres a IDs sólo cuando existe un candidato único observado.
  const ids=new Map();
  for(const e of eventosGoles){const i=e.info;if(i?.sinAutor||i?.id==null)continue;const k=i.autor;let set=ids.get(k);if(!set)ids.set(k,set=new Set());set.add(i.id);}
  for(const e of eventosGoles){
    const i=e.info;if(!i||i.sinAutor){if(i)i.goles=null;continue;}
    const alias=ids.get(i.autor);
    if(i.ambiguo||(i.id==null&&alias?.size>1)){i.goles=null;continue;}
    const id=i.id??(alias?.size===1?[...alias][0]:null);
    const clave=id!=null?"id:"+id:"nombre:"+i.autor;
    const n=(golesPartido.get(clave)||0)+(i.propio?0:1);
    golesPartido.set(clave,n);i.goles=n;
  }
}
function aplicarImagen(evento,info,imagen){
  if(!imagen)return;
  const img=new Image();img.onload=()=>{if(evento.info===info)info.imagen=img;};img.src=imagen;
}
function buscarAvatar(evento,info){
  const equipoAutor=info.propio?(evento.equipo==="rojo"?"azul":"rojo"):evento.equipo;
  const partido=numeroPartido;
  pedirCapa(`window.__TP?.avatar(${JSON.stringify(info.autor)},${JSON.stringify(equipoAutor)},true,${JSON.stringify(info.id??null)})||null`).catch(()=>null).then(res=>{
    if(partido!==numeroPartido||evento.info!==info)return;
    if(res?.id!=null)info.id=res.id;
    if(res?.ambiguo)info.ambiguo=true;
    recalcularGoles();aplicarImagen(evento,info,res?.imagen);
  });
}
function buscarGolLocal(evento,intento=0){
  if(evento.partido!==numeroPartido||evento.fuente===2)return;
  pedirCapa(`window.__TP?.golLocal(${evento.rojo},${evento.azul})||null`).catch(()=>null).then(res=>{
    if(evento.partido!==numeroPartido||evento.fuente===2)return;
    if(!res?.listo){if(intento<5)setTimeout(()=>buscarGolLocal(evento,intento+1),80+intento*60);return;}
    if(!res.autor)return;
    const info={autor:res.autor,id:res.id,propio:!!res.propio,estimado:true,asist:""};
    evento.info=info;evento.fuente=1;recalcularGoles();
    if(res.imagen)aplicarImagen(evento,info,res.imagen);else buscarAvatar(evento,info);
  });
}
function asociarGoles() {
  const ahora=Date.now();
  anunciosGol=anunciosGol.filter(a=>ahora-a.t<=2600);
  // Los anuncios del servidor prevalecen sobre estimaciones locales. Se actualiza
  // el mismo evento: nunca se cuenta el gol dos veces si llegan ambas fuentes.
  for(const evento of eventosGoles){
    if(evento.fuente===2||ahora-evento.t>2600)continue;
    const i=anunciosGol.findIndex(a=>Math.abs(a.t-evento.t)<=2200);
    if(i<0)continue;
    const info=anunciosGol.splice(i,1)[0],antes=evento.info;
    if(antes?.autor===info.autor&&!!antes.propio===!!info.propio){info.id=antes.id;info.imagen=antes.imagen;}
    evento.info=info;evento.fuente=2;recalcularGoles();buscarAvatar(evento,info);
  }
}
function registrarGol(equipo,m){
  const evento={equipo,rojo:m.rojo,azul:m.azul,t:Date.now(),partido:numeroPartido,fuente:0,info:autorSinDatos()};
  eventosGoles.push(evento);asociarGoles();buscarGolLocal(evento);return evento;
}
function cuentaParcial(){
  return registroParcial||eventosGoles.some(e=>e.info?.sinAutor||e.info?.estimado||e.info?.ambiguo);
}


function leerMarcador() {
  const porHook = [document.querySelector('[data-hook="red-score"]'), document.querySelector('[data-hook="blue-score"]')];
  let celdas = porHook.every(Boolean) ? porHook : null;
  if (!celdas) {
    const tablero = document.querySelector(".game-state-view .bar>.scoreboard") || document.querySelector('[class*="scoreboard" i]');
    const nums = tablero ? [...tablero.querySelectorAll('[class*="score" i]')].filter((el) => /^\d+$/.test(el.textContent.trim())) : [];
    if (nums.length >= 2) celdas = [nums[0], nums[nums.length - 1]];
  }
  if (!celdas) return null;
  const visible = celdas[0].getClientRects().length > 0;
  return { rojo: parseInt(celdas[0].textContent, 10), azul: parseInt(celdas[1].textContent, 10), visible };
}

// Sólo se crea una vez por barra; no se copia ni se consulta el reloj cada cuadro.
function nombresMarcador(){
  const c=ajustes.capa||{},nombre=v=>String(v??"").replace(/[^\p{L}\p{N} .\-]/gu,"").trim().slice(0,14);
  let rojo=nombre(c.marRojo),azul=nombre(c.marAzul);
  if(ajustes.kits?.para==="mio"&&document.documentElement.dataset.rvEquipo==="2")[rojo,azul]=[azul,rojo];
  return {rojo,azul};
}
function textoReloj(nativo){
  const s=String(nativo?.textContent||"").replace(/\s+/g,"");
  const normal=s.match(/(\d{1,3}):(\d{2})/);
  if(normal)return normal[1].padStart(2,"0")+":"+normal[2];
  // El reloj nativo puede tener la separación dibujada sólo mediante CSS.
  const cifras=s.match(/^(?:overtime|prorroga|prórroga)?(\d{3,5})(?:overtime|prorroga|prórroga)?$/i)?.[1];
  return cifras?cifras.slice(0,-2).padStart(2,"0")+":"+cifras.slice(-2):null;
}
function desvincularReloj(){
  observadorReloj?.disconnect();observadorReloj=null;
  relojFuente?.classList.remove("t3a-reloj-nativo");relojFuente=relojDestino=null;
}
function vincularReloj(bar,tablero){
  const fuente=bar.querySelector(".game-timer-view"), destino=tablero.querySelector(".t3a-reloj-texto");
  if(fuente===relojFuente&&destino===relojDestino)return;
  desvincularReloj();
  if(!fuente||!destino)return;
  relojFuente=fuente;relojDestino=destino;
  const actualizar=()=>{
    const tiempo=textoReloj(fuente);
    if(tiempo!==null){
      if(destino.textContent!==tiempo)destino.textContent=tiempo;
      fuente.classList.add("t3a-reloj-nativo");
    }
  };
  actualizar();
  observadorReloj=new MutationObserver(actualizar);
  observadorReloj.observe(fuente,{subtree:true,characterData:true,childList:true});
}
function pintarMarcador(m){
  const nativo=document.querySelector(".game-state-view .bar>.scoreboard");
  const bar=nativo?.parentElement;
  if(!bar){desvincularReloj();return null;}
  if(!m||!Number.isInteger(m.rojo)||!Number.isInteger(m.azul))return null;
  if(!vistaMarcador||vistaMarcador.parentElement!==bar){
    quitarGO3L();vistaMarcador=bar.querySelector(".t3a-marcador");
    if(!vistaMarcador){
      const e=vistaMarcador=document.createElement("div");e.className="t3a-marcador";e.setAttribute("aria-hidden","true");
      e.innerHTML='<div class="t3a-equipo rojo"><i class="t3a-ficha"></i><span class="t3a-nombre"></span></div><b class="t3a-puntos rojo"></b><div class="t3a-central"><div class="t3a-reloj-hueco"><span class="t3a-reloj-texto">--:--</span></div></div><b class="t3a-puntos azul"></b><div class="t3a-equipo azul"><i class="t3a-ficha"></i><span class="t3a-nombre"></span></div>';
      bar.appendChild(e);
    }
  }
  if(!bar.classList.contains?.("t3a-marcador-activo"))bar.classList.add("t3a-marcador-activo");
  // El texto se refleja al cambiar el reloj nativo, que conserva su nodo y su lógica.
  vincularReloj(bar,vistaMarcador);
  const nombres=nombresMarcador();
  for(const equipo of ["rojo","azul"]){
    const texto=vistaMarcador.querySelector(".t3a-equipo."+equipo+" .t3a-nombre"),valor=vistaMarcador.querySelector(".t3a-puntos."+equipo);
    if(texto.textContent!==nombres[equipo])texto.textContent=nombres[equipo];
    if(valor.textContent!==String(m[equipo]))valor.textContent=String(m[equipo]);
  }
  return vistaMarcador;
}
function revisarGoles() {
  const m = leerMarcador();
  if (!m || Number.isNaN(m.rojo) || Number.isNaN(m.azul)) { if(!vistaMarcador?.isConnected)desvincularReloj();return; }
  pintarMarcador(m);
  const cambio = !marcador || m.rojo !== marcador.rojo || m.azul !== marcador.azul;
  if (cambio) avisar({ tipo: "marcador", rojo: m.rojo, azul: m.azul, equipo: miEquipo });  // para Discord
  if (!marcador && m.rojo+m.azul>0) registroParcial=true;
  if (marcador && (m.rojo < marcador.rojo || m.azul < marcador.azul)) { reiniciarGoles(m.rojo+m.azul>0); cancelarRepeticion();marcador=m; return; }
  if (marcador) {
    if (m.visible && m.rojo === marcador.rojo + 1 && m.azul === marcador.azul) avisar({ tipo: "gol", equipo: "rojo", nuestro: miEquipo === "rojo" });
    if (m.visible && m.azul === marcador.azul + 1 && m.rojo === marcador.rojo) avisar({ tipo: "gol", equipo: "azul", nuestro: miEquipo === "azul" });
    const deQuien = m.rojo === marcador.rojo + 1 && m.azul === marcador.azul ? "rojo" : m.azul === marcador.azul + 1 && m.rojo === marcador.rojo ? "azul" : null;
    if (deQuien) {
      const evento=registrarGol(deQuien,m);
      if(m.visible){festejar("gol",false,{equipo:deQuien,...m,evento});repeticionGol(deQuien,m);clipDelGol(deQuien===miEquipo);}
    }else if(cambio)registroParcial=true;
  }
  marcador = m;
}


// ---------- herramientas de la sala: controles en español, Shift para admin/kick/ban, salir, barra y repetición ----------
// Todo usa los botones y diálogos de Haxball por detrás (los nombres salen de su código), así nada se rompe.
const TEXTOS_HERRAMIENTAS = { auto: "Auto", rand: "Aleatorio", lock: "Bloquear", unlock: "Desbloquear", reset: "Reiniciar",
  pause: "Pausar", resume: "Seguir", unpause: "Seguir", pick: "Elegir", "start game": "Empezar", "stop game": "Detener" };
function traducirBoton(b) {
  const t = [...b.childNodes].filter((n) => n.nodeType === 3).map((n) => n.nodeValue).join("").trim().toLowerCase();
  if (TEXTOS_HERRAMIENTAS[t]) ponerTextoBoton(b, TEXTOS_HERRAMIENTAS[t]);
}
function mejorarHerramientas() {
  for (const b of document.querySelectorAll('.room-view .tools button, .room-view .controls button, .room-view [data-hook="stadium-pick"]')) traducirBoton(b);
  if (document.documentElement.classList.contains("rv-shift")) ponerAccionesJugadores();
}

// Shift en el lobby: al lado de cada jugador, dar/sacar admin, kick y ban (como en el menú de Haxball, sin abrirlo)
const esperarA = (f, ms = 900) => new Promise((listo) => {
  const t0 = performance.now();
  const mirar = () => { const x = f(); if (x || performance.now() - t0 > ms) return listo(x || null); requestAnimationFrame(mirar); };
  mirar();
});
async function accionJugador(item, accion) {
  const raiz = document.documentElement;
  raiz.classList.add("rv-auto");
  try {
    item.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    const menu = await esperarA(() => [...document.querySelectorAll(".dialog")].find((d) => d.querySelector('[data-hook="admin"]') && d.querySelector('[data-hook="kick"]')));
    if (!menu) return notaEnElChat("Para eso tenés que ser admin de la sala.");
    if (accion === "admin") { menu.querySelector('[data-hook="admin"]').click(); menu.querySelector('[data-hook="close"]')?.click(); return; }
    menu.querySelector('[data-hook="kick"]').click();
    const kick = await esperarA(() => document.querySelector(".kick-player-view"));
    if (!kick) return;
    if (accion === "ban" && !/yes|s[ií]/i.test(kick.querySelector('[data-hook="ban-text"]')?.textContent || "")) kick.querySelector('[data-hook="ban-btn"]').click();
    kick.querySelector('[data-hook="kick"]').click();
  } catch { /* que nunca rompa el juego */ }
  finally { setTimeout(() => raiz.classList.remove("rv-auto"), 60); }
}
function ponerAccionesJugadores() {
  for (const item of document.querySelectorAll(".room-view .player-list-item")) {
    let caja = item.querySelector(":scope > .rv-acciones");
    if (!caja) {
      caja = document.createElement("span"); caja.className = "rv-acciones";
      for (const [cual, simbolo, titulo] of [["admin", "★", "Dar o sacar admin"], ["kick", "🔨", "Kick"], ["ban", "⊘", "Ban"]]) {
        const b = document.createElement("button"); b.className = "rv-" + cual; b.textContent = simbolo; b.title = titulo; b.tabIndex = -1;
        b.addEventListener("click", (e) => { e.stopPropagation(); e.preventDefault(); accionJugador(item, cual); });
        b.addEventListener("mousedown", (e) => e.stopPropagation());
        caja.appendChild(b);
      }
      item.appendChild(caja);
    }
    const admin = caja.querySelector(".rv-admin"), estrella = item.classList.contains("admin") ? "★" : "☆";
    if (admin.textContent !== estrella) admin.textContent = estrella;
    const yo = item.classList.contains("river-yo");
    caja.querySelector(".rv-kick").hidden = yo; caja.querySelector(".rv-ban").hidden = yo;
  }
}
const sinShift = () => document.documentElement.classList.remove("rv-shift");
document.addEventListener("keydown", (e) => {
  if (e.key !== "Shift" || document.documentElement.classList.contains("rv-shift") || !document.querySelector(".room-view")) return;
  document.documentElement.classList.add("rv-shift");
  try { ponerAccionesJugadores(); } catch { /* nada */ }
}, true);
document.addEventListener("keyup", (e) => { if (e.key === "Shift") sinShift(); }, true);
addEventListener("blur", sinShift);

// Salir: el cartel de Haxball en español, con «No volver a preguntar»; con la opción prendida, sale directo
function revisarSalir() {
  const d = document.querySelector(".leave-room-view");
  if (!d || d.dataset.rv) return;
  d.dataset.rv = "1";
  if (ajustes.salirSinConfirmar) { d.querySelector('[data-hook="leave"]')?.click(); return; }
  const h1 = d.querySelector("h1"), p = d.querySelector("p");
  if (h1) h1.textContent = "¿Salir de la sala?";
  if (p) p.textContent = "Vas a salir de la sala en la que estás.";
  const cancelar = d.querySelector('[data-hook="cancel"]'), salir = d.querySelector('[data-hook="leave"]');
  if (cancelar) ponerTextoBoton(cancelar, "Cancelar");
  if (salir) ponerTextoBoton(salir, "Salir");
  const caja = document.createElement("label"); caja.className = "rv-no-preguntar";
  caja.innerHTML = '<input type="checkbox"> No volver a preguntar (se cambia en Ajustes → General)';
  caja.querySelector("input").addEventListener("change", (e) => guardarAjuste({ salirSinConfirmar: e.target.checked }));
  (d.querySelector(".buttons") || d).before(caja);
}

// Estadísticas y MVP. El panel sólo consulta los datos mientras está abierto.
let panelEstadisticas=null, relojEstadisticas=null, leyendoEstadisticas=false, jugadorEstadisticas=null, pestanaEstadisticas="resumen", equipoTactico="rojo", datosEstadisticas=null, mvpCaja=null, mvpTimer=null;
const tiempoEstadistica=s=>{s=Math.max(0,Math.floor(s||0));return Math.floor(s/60)+":"+String(s%60).padStart(2,"0");};
function estilosEstadisticas(){
  if(document.getElementById("t3a-stats-style"))return;
  const e=document.createElement("style");e.id="t3a-stats-style";
  e.textContent=`
.t3a-stats{position:fixed;z-index:2147483100;left:50%;top:50%;transform:translate(-50%,-50%);width:min(1060px,94vw);max-height:87vh;overflow:auto;box-sizing:border-box;background:#12171f;color:#f5f1e9;border:1px solid #4b3238;border-top:4px solid #b91f36;border-radius:15px;padding:22px 25px;font:14px system-ui,sans-serif;box-shadow:0 16px 52px #000a;pointer-events:auto}
.t3a-stats *{box-sizing:border-box}.t3a-stats h2{margin:0;font-size:24px;letter-spacing:-.6px}.t3a-stats small{color:#aaaeb9;font-size:12px}.t3a-stats header{display:flex;align-items:center;gap:12px;justify-content:space-between;margin-bottom:15px}.t3a-stats button{color:#f5f1e9;background:#282e39;border:1px solid #414957;border-radius:7px;padding:8px 13px;cursor:pointer;font:inherit}.t3a-stats button:hover,.t3a-stats button:focus-visible{background:#62313d}.t3a-stats .t3a-stats-result{font-size:27px;font-weight:800;letter-spacing:2px;font-variant-numeric:tabular-nums}.t3a-stats .t3a-pos{height:9px;background:#4f5560;border-radius:9px;display:flex;overflow:hidden;margin:7px 0}.t3a-pos span{height:100%}.t3a-stats-table{overflow-x:auto;margin:17px 0}.t3a-stats table{width:100%;border-collapse:collapse;font-variant-numeric:tabular-nums;white-space:nowrap}.t3a-stats th{text-align:right;color:#a8aebc;font-size:11px;text-transform:uppercase;letter-spacing:.2px;padding:10px 7px;border-bottom:1px solid #444953}.t3a-stats td{text-align:right;border-bottom:1px solid #ffffff12;padding:7px;font-size:13px}.t3a-stats th:first-child,.t3a-stats td:first-child{text-align:left}.t3a-stats td button{border:0;background:transparent;text-align:left;padding:5px 4px;max-width:210px;overflow:hidden;text-overflow:ellipsis}.t3a-stats td button[aria-pressed=true]{background:#343b48}.t3a-stats .t3a-nota{font-weight:800;color:#e6bf71}.t3a-stats .t3a-calor{display:grid;grid-template-columns:repeat(12,1fr);aspect-ratio:2.35;position:relative;overflow:hidden;border:2px solid #e5e9df;border-radius:4px;background:#244637;max-width:400px;margin-top:9px}.t3a-calor:before{content:"";position:absolute;left:50%;top:0;bottom:0;border-left:1px solid #fff9}.t3a-calor:after{content:"";position:absolute;left:50%;top:50%;width:24%;aspect-ratio:1;transform:translate(-50%,-50%);border:1px solid #fff9;border-radius:50%}.t3a-stats .t3a-stats-foot{display:flex;gap:18px;align-items:flex-start;flex-wrap:wrap}.t3a-stats .t3a-stats-foot>div{flex:1;min-width:200px}
.t3a-stats-tabs{display:flex;gap:7px;flex-wrap:wrap;margin-bottom:16px;border-bottom:1px solid #343b48;padding-bottom:12px}.t3a-stats-tabs button[aria-pressed=true],.t3a-tact-equipos button[aria-pressed=true]{background:#833446;border-color:#dc6271;color:white}.t3a-tact-grid{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:12px;margin:12px 0}.t3a-tact-card{background:#1a202a;border:1px solid #343b48;border-radius:10px;padding:12px;min-width:0}.t3a-tact-card h3{font-size:15px;margin:0 0 10px;color:#f3e4cb}.t3a-tact-card canvas{width:100%;height:auto;display:block;aspect-ratio:2.15;margin:8px 0;border-radius:6px}.t3a-tact-compare{display:grid;grid-template-columns:75px 1fr 75px;gap:6px;align-items:center;text-align:center;font-variant-numeric:tabular-nums;margin:8px 0;color:#dfe4ec}.t3a-tact-compare b:first-child{color:#ff8584}.t3a-tact-compare b:last-child{color:#80b8fa}.t3a-tact-compare strong{font-size:12px;font-weight:500}.t3a-third{display:flex;gap:2px;margin:8px 0 4px;height:30px}.t3a-third span{display:grid;place-items:center;min-width:0;overflow:hidden;font-weight:700;font-size:11px;border-radius:4px}.t3a-tact-legend{display:flex;justify-content:space-between;gap:8px;color:#aab1bf;font-size:11px}.t3a-tact-equipos{display:flex;gap:8px;align-items:center;flex-wrap:wrap}.t3a-tact-equipos button{padding:6px 10px}.t3a-tact-nota{background:#212835;padding:10px;border-radius:7px;color:#b6c1cd;line-height:1.45}.t3a-tact-list{margin:6px 0;padding:0;list-style:none}.t3a-tact-list li{padding:6px 0;border-bottom:1px solid #ffffff12;display:flex;justify-content:space-between;gap:8px}.t3a-tact-list span{min-width:0;overflow-wrap:anywhere}.t3a-stats-table th[title]{text-decoration:underline dotted;text-underline-offset:3px}@media(max-width:780px){.t3a-tact-grid{grid-template-columns:1fr}}
.t3a-monitor{width:min(870px,94vw)}.t3a-monitor-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,300px),1fr));gap:16px}.t3a-monitor-grid>div{background:#1d222b;border:1px solid #343b48;border-radius:10px;padding:12px}.t3a-monitor h3{margin:0 0 10px;font-size:16px;color:#f3d9b1}.t3a-monitor-fila{display:flex;justify-content:space-between;gap:12px;border-bottom:1px solid #ffffff12;padding:7px 0;font-size:12px}.t3a-monitor-fila span{color:#b6bbc6}.t3a-monitor-fila b{text-align:right;max-width:54%;overflow-wrap:anywhere;color:#f7f4e9}.t3a-monitor p{line-height:1.5}
.t3a-mvp{position:fixed;z-index:2147483050;left:50%;bottom:19%;transform:translateX(-50%);width:min(490px,86vw);background:#131923;color:#fff5e4;border:1px solid #b69250;border-radius:16px;box-shadow:0 10px 36px #0009;padding:17px 21px;display:flex;align-items:center;gap:18px;pointer-events:none;font:14px system-ui,sans-serif;animation:t3a-mvp-in .32s ease-out both}.t3a-mvp img,.t3a-mvp .avatar{width:90px;height:90px;flex:none;border:3px solid #dfbd74;border-radius:50%;object-fit:cover;display:grid;place-items:center;font-size:29px;font-weight:800}.t3a-mvp .label{color:#e7c581;font-size:12px;font-weight:800;letter-spacing:2px}.t3a-mvp .nombre{font-size:25px;font-weight:800;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;max-width:260px}.t3a-mvp .nota{margin-left:auto;text-align:center;color:#ead18f;font-size:35px;font-weight:900}.t3a-mvp small{display:block;color:#b6beca;font-size:11px}.t3a-mvp .detalle{min-width:0;flex:1}@keyframes t3a-mvp-in{from{opacity:0;transform:translate(-50%,12px)}to{opacity:1;transform:translate(-50%,0)}}@media(prefers-reduced-motion:reduce){.t3a-mvp{animation:none}}
`;document.head.appendChild(e);
}
function cerrarEstadisticas(){
  if(relojEstadisticas)clearInterval(relojEstadisticas);relojEstadisticas=null;
  panelEstadisticas?.remove();panelEstadisticas=null;datosEstadisticas=null;jugadorEstadisticas=null;pestanaEstadisticas="resumen";equipoTactico="rojo";
}
function abrirEstadisticas(){
  if(ajustes.estadisticas===false)return;
  if(panelEstadisticas){cerrarEstadisticas();return;}
  estilosEstadisticas();
  const p=document.createElement("section");p.className="t3a-stats";p.setAttribute("role","dialog");p.setAttribute("aria-label","Estadísticas del partido");
  p.innerHTML='<header><div><h2>Centro de análisis</h2><small>Estadísticas del partido · T3A</small></div><button type="button" data-cerrar>Cerrar ×</button></header><nav class="t3a-stats-tabs" aria-label="Vistas de estadísticas"><button data-stats-tab="resumen" aria-pressed="true">Resumen</button><button data-stats-tab="tactico" aria-pressed="false">Análisis táctico</button><button data-stats-tab="avanzado" aria-pressed="false">Estadísticas avanzadas</button><button data-stats-tab="gigliotti" aria-pressed="false">Gigliotti</button></nav><div data-datos><p>Consultando el partido…</p></div>';
  p.querySelector("[data-cerrar]").onclick=cerrarEstadisticas;
  p.addEventListener("click",e=>{const t=e.target.closest("[data-stats-tab]"),eq=e.target.closest("[data-tact-equipo]");
    if(t){pestanaEstadisticas=t.dataset.statsTab;p.querySelectorAll("[data-stats-tab]").forEach(b=>b.setAttribute("aria-pressed",String(b===t)));pintarEstadisticas(datosEstadisticas);return;}
    if(eq){equipoTactico=eq.dataset.tactEquipo;pintarEstadisticas(datosEstadisticas);return;}
    const b=e.target.closest("[data-jugador]");if(b){jugadorEstadisticas=b.dataset.jugador;pintarEstadisticas(datosEstadisticas);}});
  document.body.appendChild(p);panelEstadisticas=p;consultarEstadisticas();relojEstadisticas=setInterval(consultarEstadisticas,1000);
}
async function consultarEstadisticas(){
  if(!panelEstadisticas||leyendoEstadisticas)return;
  const p=panelEstadisticas;leyendoEstadisticas=true;
  try{const d=await pedirCapa("window.__TE?.resumen()||null");if(panelEstadisticas===p){datosEstadisticas=d;if(pestanaEstadisticas!=="gigliotti"||!p.querySelector("[data-gigliotti]"))pintarEstadisticas(d);}}
  catch{if(panelEstadisticas===p)pintarEstadisticas(null);}finally{leyendoEstadisticas=false;}
}
function pintarEstadisticas(d){
  const cont=panelEstadisticas?.querySelector("[data-datos]");if(!cont)return;
  if(!d||d.estado==="esperando"){cont.textContent=d?"Todavía no hay un partido registrado.":"Estadísticas no disponibles en esta sala. Verifica que los parches del juego estén activos.";return;}
  if(pestanaEstadisticas==="gigliotti"){pintarGigliotti(cont,d);return;}
  if(pestanaEstadisticas!=="resumen"){pintarAvanzado(cont,d);return;}
  const js=d.jugadores||[],total=d.segundos||0,por=v=>total?Math.round(v/total*100):0,r=por(d.posesion.rojo),a=por(d.posesion.azul);
  let j=js.find(x=>String(x.id)===jugadorEstadisticas)||js[0];jugadorEstadisticas=j?String(j.id):null;
  const filas=js.map(x=>`<tr><td><button type="button" data-jugador="${escapar(x.id)}" aria-pressed="${String(x.id)===jugadorEstadisticas}" style="color:${x.equipo==="rojo"?"#ff8584":"#80b8fa"}">${escapar(x.nombre)}</button></td><td>${tiempoEstadistica(x.segundos)}</td><td>${x.goles}</td><td>${x.asistencias}</td><td>${x.autogoles}</td><td>${x.atajadas??"—"}</td><td>${x.aciertos}/${x.pases}</td><td>${x.precision===null?"—":x.precision+"%"}</td><td>${por(x.posesion)}%</td><td>${Math.round(x.distancia)}</td><td class="t3a-nota">${x.nota.toFixed(1)}</td></tr>`).join("");
  const max=j?Math.max(1,...j.calor):1, mapa=j?j.calor.map(v=>`<span style="background:rgba(250,${Math.round(200-145*v/max)},50,${Math.min(.94,v/max)})"></span>`).join(""):"";
  cont.innerHTML=`<header><div><div class="t3a-stats-result"><span style="color:#ff8584">${d.score.rojo}</span> – <span style="color:#80b8fa">${d.score.azul}</span></div><small>${d.estado==="finalizado"?"Partido finalizado":d.estado==="detenido"?"Partido detenido":"En juego"} · ${tiempoEstadistica(total)} observados${d.parcial?" · Registro parcial":""}</small></div><div style="text-align:right"><small>Posesión estimada</small><div>Rojo ${r}% · Azul ${a}% · Libre ${Math.max(0,100-r-a)}%</div><div class="t3a-pos"><span style="width:${r}%;background:#de545c"></span><span style="width:${a}%;background:#4c8edb"></span></div></div></header>
  <div class="t3a-stats-table"><table><thead><tr><th>Jugador</th><th>Tiempo</th><th>Goles</th><th>Asist.</th><th>AG</th><th>Ataj.</th><th>Pases</th><th>Prec.</th><th>Pos.</th><th>Dist. (u)</th><th>Nota</th></tr></thead><tbody>${filas||'<tr><td colspan="11">Esperando jugadores…</td></tr>'}</tbody></table></div>
  <div class="t3a-stats-foot"><div><b>Mapa de calor ${j?"· "+escapar(j.nombre):""}</b>${j?'<div class="t3a-calor">'+mapa+'</div>':""}<small>Selecciona un jugador. Más color = más tiempo en la zona.</small></div><div><b>${d.mvp?"MVP · "+escapar(d.mvp.nombre)+" · "+d.mvp.nota.toFixed(1):"Evaluación del partido"}</b><p><small>Goles, asistencias y atajadas se estiman por contacto y trayectoria; los pases representan transiciones detectadas, no intenciones. Distancia en unidades del juego. — = sin dato. ${d.sinAutor?"Goles sin autor: "+d.sinAutor+".":""}</small></p><small>Nota: base 6; goles +1,15; asistencias +0,75; atajadas +0,65; autogoles −0,9; ajuste por pases. El MVP se confirma sólo con ganador.</small></div></div>`;
}
// Chat por jugador, se responde sólo cuando el usuario pregunta.
function pintarGigliotti(cont,d){
  cont.innerHTML='<div class="t3a-tact-card" data-gigliotti><h3>Gigliotti · Entrenador táctico</h3><small>Asesor táctico local. Pregunta con tus propias palabras o continúa una conversación anterior.</small><p><label>Jugador <select data-gj style="background:#18242a;color:#fff;padding:8px;border-radius:6px"></select></label></p><div data-chat style="min-height:140px;max-height:300px;overflow:auto;white-space:pre-wrap;display:grid;gap:10px"></div><form data-gform style="display:flex;gap:8px;margin-top:12px"><input data-gq maxlength="350" placeholder="¿En qué puedo mejorar?" aria-label="Pregunta a Gigliotti" style="flex:1;min-width:0;padding:10px;background:#18242a;color:white;border:1px solid #53616c;border-radius:6px"><button type="submit">Enviar</button></form><div style="display:flex;flex-wrap:wrap;gap:7px;margin-top:12px"><button data-gask="¿En qué puedo mejorar?">Mi análisis</button><button data-gask="¿Cómo mejorar mis pases?">Pases</button><button data-gask="¿Cómo mejorar mis tiros?">Tiros</button><button data-gask="¿Cómo defender mejor?">Defensa</button><button data-gask="¿Cómo mejorar como arquero?">Arquero</button><button data-gask="¿Cómo mejorar mi posicionamiento?">Posición</button></div></div>';
  const sel=cont.querySelector("[data-gj]"),chat=cont.querySelector("[data-chat]"),input=cont.querySelector("[data-gq]");let generacion=0,historial=[],ocupado=false;
  for(const j of d.jugadores||[]){const o=document.createElement("option");o.value=j.id;o.textContent=j.nombre+" · "+j.equipo;sel.appendChild(o);}
  function mensaje(autor,txt){const b=document.createElement("div");b.style.cssText="padding:10px 13px;border-radius:8px;background:"+(autor==="Gigliotti"?"#19272e":"#41242b");const h=document.createElement("b");h.textContent=autor;const p=document.createElement("div");p.textContent=txt;b.append(h,p);chat.append(b);chat.scrollTop=chat.scrollHeight;while(chat.children.length>24)chat.firstElementChild.remove();}
  function inicio(){generacion++;historial=[];ocupado=false;input.disabled=false;chat.replaceChildren();mensaje("Gigliotti","Hola, soy Gigliotti. Pregúntame qué mejorar en tu juego; analizaré los datos del partido.");}
  inicio();sel.onchange=inicio;
  async function preguntar(q){q=q.trim().slice(0,350);if(!q||!sel.value||ocupado)return;const g=generacion,id=sel.value,h=historial.slice(-8);ocupado=true;input.disabled=true;mensaje("Tú",q);input.value="";try{const r=await pedirCapa("window.__TE?.gigliotti("+JSON.stringify(id)+","+JSON.stringify(q)+","+JSON.stringify(h)+")");if(g===generacion&&chat.isConnected){if(typeof r==="string"){historial.push(q);historial=historial.slice(-8);mensaje("Gigliotti",r);}else mensaje("Gigliotti","No hay estadísticas disponibles.");}}catch{if(g===generacion&&chat.isConnected)mensaje("Gigliotti","No pude consultar el partido.");}finally{if(g===generacion&&chat.isConnected){ocupado=false;input.disabled=false;input.focus();}}}
  cont.querySelector("[data-gform]").onsubmit=e=>{e.preventDefault();preguntar(input.value);};cont.querySelectorAll("[data-gask]").forEach(b=>b.onclick=()=>preguntar(b.dataset.gask));
}
// Vista táctica: mapas e indicadores calculados a partir de muestras reales.
function pintarAvanzado(cont,d){
  const a=d.avanzado;
  if(!a){cont.innerHTML='<p class="t3a-tact-nota">Activa Estadísticas avanzadas en Ajustes para empezar a registrar el análisis táctico.</p>';return;}
  const equipos=a.equipos,eq=equipoTactico,team=equipos[eq],lista=a.jugadores||[];
  const n=v=>Number.isFinite(v)?Math.round(v):"—",pct=v=>Number.isFinite(v)?Math.round(v)+"%":"—";
  const nota='<p class="t3a-tact-nota">Estimaciones locales: los pases y recuperaciones son cambios de contacto; los tiros se identifican por patada y trayectoria, no por intención. '+
    (a.parcial?'Registro parcial. ':'')+(!a.arcos?'Sin arcos verificables: sólo tiros de goles atribuidos; dirección y progresión pueden no estar disponibles. ':'')+
    'Las posiciones medias no determinan una formación fija. Las distancias se expresan en unidades del juego.</p>';
  const cabecera='<header><div><div class="t3a-stats-result"><span style="color:#ff8584">'+n(d.score.rojo)+'</span> – <span style="color:#80b8fa">'+n(d.score.azul)+'</span></div><small>'+tiempoEstadistica(a.tiempo)+' analizados · '+(d.estado==="jugando"?"En juego":"Partido terminado o detenido")+'</small></div></header>';
  if(pestanaEstadisticas==="avanzado"){
    const filas=lista.slice().sort((x,y)=>y.goles-x.goles||y.aciertos-x.aciertos||y.recuperaciones-x.recuperaciones).map(x=>{
      const base=d.jugadores.find(j=>j.id===x.id);
      return '<tr><td style="color:'+(x.equipo==="rojo"?"#ff8584":"#80b8fa")+'">'+escapar(x.nombre)+'</td><td>'+n(x.tiros)+'</td><td>'+n(x.aPuerta)+'</td><td>'+n(x.goles)+'</td><td>'+n(x.aciertos)+'/'+n(x.pases)+'</td><td>'+pct(x.precision)+'</td><td>'+ (equipos[x.equipo].direccion?n(x.progresivos):"—")+'</td><td>'+n(x.recuperaciones)+'</td><td>'+n(x.perdidas)+'</td><td>'+(Number.isFinite(base?.nota)?base.nota.toFixed(1):'—')+'</td></tr>';
    }).join("");
    cont.innerHTML=cabecera+'<div class="t3a-stats-table"><table><thead><tr><th>Jugador</th><th title="Tiros estimados">Tiros</th><th>A puerta</th><th>Goles</th><th>Pases</th><th>Prec.</th><th title="Pases hacia la portería rival, al menos 10% del largo del campo">Prog.</th><th>Recup.</th><th>Pérd.</th><th>Nota</th></tr></thead><tbody>'+(filas||'<tr><td colspan="10">Esperando muestras…</td></tr>')+'</tbody></table></div>'+nota;return;
  }
  const comp=(label,fn)=>'<div class="t3a-tact-compare"><b>'+fn(equipos.rojo)+'</b><strong>'+label+'</strong><b>'+fn(equipos.azul)+'</b></div>';
  const seleccion='<div class="t3a-tact-equipos"><button data-tact-equipo="rojo" aria-pressed="'+(eq==="rojo")+'">Rojo</button><button data-tact-equipo="azul" aria-pressed="'+(eq==="azul")+'">Azul</button><small>Datos del equipo seleccionado</small></div>';
  const zonas=team.zonas||[],total=team.tiempoZona||0,zona=total?'<div class="t3a-third">'+zonas.map((v,i)=>'<span style="flex:'+Math.max(.01,v)+';background:'+["#596d88","#a7884f","#aa4954"][i]+'">'+(v/total>.10?Math.round(v/total*100)+"%":"")+'</span>').join("")+'</div><div class="t3a-tact-legend"><span>Defensa '+pct(zonas[0]/total*100)+'</span><span>Medio '+pct(zonas[1]/total*100)+'</span><span>Ataque '+pct(zonas[2]/total*100)+'</span></div>':'<p><small>Sin dirección de ataque confirmada o posesión suficiente.</small></p>';
  const observaciones=[];
  if(team.pases>=8){if(team.precision<60)observaciones.push("Precisión de pase baja: revisa las pérdidas y la red de conexiones.");else if(team.precision>=80)observaciones.push("Alta precisión de pase en la muestra observada.");}
  if(a.arcos&&team.tiros>=5&&team.aPuerta/team.tiros<.4)observaciones.push("Pocos tiros proyectados a puerta: revisa los orígenes y la selección de disparo.");
  if(team.direccion&&total>=12&&zonas[2]/total<.15)observaciones.push("Poca posesión en el tercio de ataque: revisa las progresiones y ocupación.");
  if(team.perdidas>=6&&team.perdidas>team.recuperaciones*1.5)observaciones.push("Se detectan más pérdidas que recuperaciones.");
  const diagnostico=observaciones.length?'<ul class="t3a-tact-list">'+observaciones.map(v=>'<li>'+v+'</li>').join("")+'</ul>':'<p><small>Aún no hay una tendencia suficientemente marcada o faltan muestras.</small></p>';
  const nombres=new Map(lista.filter(j=>j.equipo===eq).map(j=>[j.id,j.nombre]));
  const red=a.red.filter(x=>x.equipo===eq).slice(0,5);
  const enlaces=red.map(x=>'<li><span>'+escapar(nombres.get(x.desde)||"?")+' → '+escapar(nombres.get(x.hasta)||"?")+'</span><b>'+n(x.n)+'</b></li>').join("");
  cont.innerHTML=cabecera+'<div class="t3a-tact-grid"><div class="t3a-tact-card"><h3>Comparativa de equipos</h3><div class="t3a-tact-legend"><span>Rojo</span><span>Azul</span></div>'+
    comp("Tiros estimados",e=>n(e.tiros))+comp("A puerta",e=>n(e.aPuerta))+comp("Pases completados",e=>n(e.aciertos)+"/"+n(e.pases))+comp("Precisión de pase",e=>pct(e.precision))+comp("Pases progresivos",e=>e.direccion?n(e.progresivos):"—")+comp("Recuperaciones",e=>n(e.recuperaciones))+comp("Pérdidas",e=>n(e.perdidas))+comp("Anchura media",e=>pct(e.ancho))+comp("Profundidad media",e=>pct(e.largo))+'</div>'+
    '<div class="t3a-tact-card"><h3>Dominio territorial en posesión</h3>'+seleccion+zona+'<h3 style="margin-top:20px">Conexiones más frecuentes</h3><ul class="t3a-tact-list">'+(enlaces||'<li>Sin pases completados registrados.</li>')+'</ul><h3 style="margin-top:16px">Observaciones del equipo</h3>'+diagnostico+'</div></div>'+
    '<div class="t3a-tact-grid"><div class="t3a-tact-card"><h3>Posiciones medias y red de pases</h3><canvas data-tact="red" width="660" height="306" aria-label="Posiciones medias y conexiones de pase"></canvas><small>Grosor de línea: cantidad de pases completados. Coordenadas del campo original.</small></div>'+
    '<div class="t3a-tact-card"><h3>Mapa de tiros</h3><canvas data-tact="tiros" width="660" height="306" aria-label="Origen de tiros detectados"></canvas><div class="t3a-tact-legend"><span>● Gol</span><span>○ A puerta</span><span>× Fuera</span><span>Últimos 120</span></div></div>'+
    '<div class="t3a-tact-card"><h3>Mapa de calor colectivo</h3><canvas data-tact="calor" width="660" height="306" aria-label="Mapa de ocupación del equipo"></canvas><small>Más intensidad = más tiempo acumulado en la zona.</small></div>'+
    '<div class="t3a-tact-card"><h3>Evolución de la posesión</h3><canvas data-tact="tiempo" width="660" height="306" aria-label="Posesión por intervalos de 15 segundos"></canvas><div class="t3a-tact-legend"><span>Rojo</span><span>Azul</span><span>Gris: libre</span></div><small>Tramos de 15 s observados; marca blanca = gol.</small></div><div class="t3a-tact-card"><h3>Mapa de calor del balón</h3><canvas data-tact="balon" width="660" height="306" aria-label="Zonas más frecuentes del balón"></canvas><small>Tiempo observado del balón en cada zona, sin depender del dueño.</small></div></div>'+nota;
  for(const canvas of cont.querySelectorAll("[data-tact]"))dibujarTactica(canvas,a,eq,canvas.dataset.tact);
}
function dibujarTactica(canvas,a,eq,tipo){
  const c=canvas.getContext("2d"),w=canvas.width,h=canvas.height,p=19;
  const color=eq==="rojo"?"#ff757b":"#73b0ff",X=v=>p+(v+1)*.5*(w-2*p),Y=v=>p+(v+1)*.5*(h-2*p);
  c.fillStyle="#18242a";c.fillRect(0,0,w,h);
  if(tipo==="tiempo"){
    const datos=a.momentos.slice(-60),n=datos.length;if(!n){c.fillStyle="#b9c5cb";c.fillText("Esperando datos",p,h/2);return;}
    const ancho=(w-2*p)/n;
    datos.forEach((v,i)=>{const total=v.rojo+v.azul+v.libre;if(!total)return;let y=h-p;for(const [k,col] of [["rojo","#db5965"],["azul","#538fde"],["libre","#596574"]]){const alto=v[k]/total*(h-2*p-15);c.fillStyle=col;c.fillRect(p+i*ancho,y-alto,Math.max(1,ancho-2),alto);y-=alto;}if(v.golesRojo||v.golesAzul){c.fillStyle="#fff4d9";c.fillRect(p+i*ancho,h-p-(h-2*p-15)-4,Math.max(1,ancho-2),3);}});
    c.font="13px system-ui";c.fillStyle="#bfc9cc";c.fillText(tiempoEstadistica(datos[0].i*15),p,h-3);c.textAlign="right";c.fillText(tiempoEstadistica(a.tiempo),w-p,h-3);return;
  }
  c.fillStyle="#224337";c.fillRect(p,p,w-2*p,h-2*p);
  if(!a.geometria){c.fillStyle="#efeee5";c.font="16px system-ui";c.textAlign="center";c.fillText("Geometría no disponible",w/2,h/2);return;}
  if(tipo==="calor"||tipo==="balon"){const datos=tipo==="balon"?a.balon:a.equipos[eq].calor,max=Math.max(.001,...datos);datos.forEach((v,i)=>{const k=v/max;if(!k)return;c.fillStyle="rgba(251,"+Math.round(210-140*k)+",48,"+(.15+.79*k)+")";c.fillRect(p+(i%12)*(w-2*p)/12,p+Math.floor(i/12)*(h-2*p)/6,(w-2*p)/12,(h-2*p)/6);});}
  c.strokeStyle="#e5efdfb0";c.lineWidth=2;c.strokeRect(p,p,w-2*p,h-2*p);c.beginPath();c.moveTo(w/2,p);c.lineTo(w/2,h-p);c.stroke();c.beginPath();c.arc(w/2,h/2,(h-2*p)*.20,0,Math.PI*2);c.stroke();
  if(tipo==="tiros"){if(!a.tiros.some(t=>t.equipo===eq&&Number.isFinite(t.x)&&Number.isFinite(t.y))){c.fillStyle="#e5efdf";c.textAlign="center";c.font="15px system-ui";c.fillText("Sin origen de tiro registrado",w/2,h/2);return;}for(const t of a.tiros){if(t.equipo!==eq||!Number.isFinite(t.x)||!Number.isFinite(t.y))continue;const x=X(t.x),y=Y(t.y);c.strokeStyle=t.gol?"#ffe4a0":color;c.fillStyle="#ffe4a0";c.lineWidth=2.5;c.beginPath();if(t.aPuerta||t.gol){c.arc(x,y,t.gol?6:4.5,0,Math.PI*2);if(t.gol)c.fill();else c.stroke();}else{c.moveTo(x-4,y-4);c.lineTo(x+4,y+4);c.moveTo(x+4,y-4);c.lineTo(x-4,y+4);c.stroke();}}return;}
  if(tipo!=="red")return;
  const js=a.jugadores.filter(j=>j.equipo===eq&&Number.isFinite(j.x)&&Number.isFinite(j.y)),porId=new Map(js.map(j=>[j.id,j])),red=a.red.filter(r=>r.equipo===eq).slice(0,18);
  for(const r of red){const i=porId.get(r.desde),j=porId.get(r.hasta);if(!i||!j)continue;c.strokeStyle=color;c.globalAlpha=.52;c.lineWidth=Math.min(7,1.4+Math.sqrt(r.n));c.beginPath();c.moveTo(X(i.x),Y(i.y));c.lineTo(X(j.x),Y(j.y));c.stroke();}
  c.globalAlpha=1;c.font="bold 12px system-ui";c.textAlign="center";c.textBaseline="middle";
  for(const j of js){const x=X(j.x),y=Y(j.y);c.fillStyle=color;c.beginPath();c.arc(x,y,7,0,Math.PI*2);c.fill();c.strokeStyle="#14202b";c.lineWidth=2;c.stroke();c.fillStyle="#fff";c.strokeStyle="#18242a";c.lineWidth=3;c.strokeText(j.nombre.slice(0,13),x,y+16);c.fillText(j.nombre.slice(0,13),x,y+16);}
}
document.addEventListener("keydown",e=>{if(e.key==="Escape"&&panelEstadisticas){e.stopImmediatePropagation();e.preventDefault();cerrarEstadisticas();}},true);
function cerrarMvp(){if(mvpTimer)clearTimeout(mvpTimer);mvpTimer=null;mvpCaja?.remove();mvpCaja=null;}
window.addEventListener("t3a-mvp",e=>{
  try{
    if(ajustes.mvpPartido===false||ajustes.estadisticas===false||!document.querySelector(".game-view,.room-view"))return;
    const d=JSON.parse(e.detail),j=d.mvp;if(!j||!Number.isFinite(j.nota))return;
    cerrarMvp();estilosEstadisticas();
    const c=document.createElement("aside");c.className="t3a-mvp";c.setAttribute("role","status");
    c.innerHTML=`<div class="avatar" style="background:${j.equipo==="rojo"?"#912f3a":"#2e609c"}">${escapar(j.nombre.slice(0,2).toUpperCase())}</div><div class="detalle"><div class="label">${d.provisional?"MVP LOCAL · CIERRE DE SALA":"MVP DEL PARTIDO"}</div><div class="nombre">${escapar(j.nombre)}</div><div>${j.goles} G · ${j.asistencias} A · ${j.atajadas??"—"} ATJ</div><small>Evaluación local${d.provisional?" · sin victoria confirmada":d.parcial?" · parcial":""}</small></div><div class="nota">${j.nota.toFixed(1)}<small>/ 10</small></div>`;
    if(typeof d.imagen==="string"&&/^data:image\/png;base64,[A-Za-z0-9+/=]+$/.test(d.imagen)){const img=document.createElement("img");img.alt="Avatar del partido";img.src=d.imagen;c.querySelector(".avatar").replaceWith(img);}
    document.body.appendChild(c);mvpCaja=c;mvpTimer=setTimeout(cerrarMvp,6000);
  }catch{}
});
let perfilCompetitivoPartido=null;
window.addEventListener("t3a-stats-inicio",()=>{
  cancelarRepeticion();
  perfilCompetitivoPartido=ajustes.perfilCompetitivo===false?null:(ajustes.perfilActivo||null);
});
window.addEventListener("t3a-competitivo-fin",e=>{
  if(ajustes.perfilCompetitivo===false||!perfilCompetitivoPartido||perfilCompetitivoPartido!==ajustes.perfilActivo||!document.querySelector(".game-view"))return;
  const perfil=perfilCompetitivoPartido;perfilCompetitivoPartido=null;
  try{
    const d=JSON.parse(e.detail);if(d.parcial||!d.jugador)return;
    ipcRenderer.invoke("competitivo-fin",{...d,perfil,sala:nombreSala()||"Sala"}).then(r=>{
      if(r?.ok)cartelito("Perfil competitivo · "+(r.delta>=0?"+":"")+r.delta+" puntos · "+r.rango);
    }).catch(()=>{});
  }catch{}
});

// la barra de la sala, arriba a la derecha (sirve sobre todo en pantalla completa, donde la barra de T3A se esconde)
const ICONOS_BARRA = {
  competitivo: '<path d="M8 3h8v5a4 4 0 01-8 0V3zM8 5H4v2a4 4 0 004 4M16 5h4v2a4 4 0 01-4 4M12 12v5m-4 4h8m-7-4h6"/>',
  estadisticas: '<path d="M3 20h18M6 17V9m6 8V4m6 13V12"/>',
  menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
  rec: '<circle cx="12" cy="12" r="6"/>',
  clip: '<rect x="3" y="6" width="13" height="12" rx="2"/><path d="M16 10l5-3v10l-5-3"/>',
  entrenar: '<circle cx="12" cy="12" r="8.5"/><path d="M12 3.5v4l3.5 2.5M12 7.5 8.5 10l1.3 4h4.4l1.3-4"/>',
  perfiles: '<circle cx="12" cy="8.5" r="3.8"/><path d="M4.5 20a7.5 7.5 0 0115 0"/>',
  ajustes: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 00.3 1.8l.1.1a2 2 0 11-2.8 2.8l-.1-.1a1.7 1.7 0 00-1.8-.3 1.7 1.7 0 00-1 1.5V21a2 2 0 11-4 0v-.1a1.7 1.7 0 00-1.1-1.5 1.7 1.7 0 00-1.8.3l-.1.1a2 2 0 11-2.8-2.8l.1-.1a1.7 1.7 0 00.3-1.8 1.7 1.7 0 00-1.5-1H3a2 2 0 110-4h.1a1.7 1.7 0 001.5-1.1 1.7 1.7 0 00-.3-1.8l-.1-.1a2 2 0 112.8-2.8l.1.1a1.7 1.7 0 001.8.3H9a1.7 1.7 0 001-1.5V3a2 2 0 114 0v.1a1.7 1.7 0 001 1.5 1.7 1.7 0 001.8-.3l.1-.1a2 2 0 112.8 2.8l-.1.1a1.7 1.7 0 00-.3 1.8V9a1.7 1.7 0 001.5 1H21a2 2 0 110 4h-.1a1.7 1.7 0 00-1.5 1z"/>',
};
function barraSala() {
  const cabecera=document.querySelector(".room-view .header-btns");
  if(cabecera){
    let informe=cabecera.querySelector("[data-t3a-informe]");
    if(!informe){informe=document.createElement("button");informe.type="button";informe.dataset.t3aInforme="1";informe.textContent="Análisis";informe.title="Estadísticas y análisis del último partido";informe.onclick=abrirEstadisticas;cabecera.appendChild(informe);}
    informe.hidden=ajustes.estadisticas===false;informe.style.display=informe.hidden?"none":"";
  }
  const juego = document.querySelector(".game-view");
  let barra = document.querySelector(".rv-barra-sala");
  if (!juego) { if (barra) barra.hidden = true; return; }
  if (!barra) {
    barra = document.createElement("div"); barra.className = "rv-barra-sala";
    const botones = [
      ["menu", "Menú de la sala (Esc)", () => document.querySelector('.game-view [data-hook="menu"]')?.click()],
      ["rec", "Grabar la rec", () => (document.querySelector('.room-view [data-hook="rec-btn"]')||recAuto.boton())?.click()],
      ["clip", "Clip de los últimos 30 s", () => ipcRenderer.send("atajo", "clip")],
      ["entrenar", "Entrenar contra la IA", () => ipcRenderer.invoke("entrenar").catch(() => {})],
      ["perfiles", "Perfiles", () => ipcRenderer.send("abrir-panel-juego", "perfiles")],
      ["estadisticas", "Estadísticas del partido", abrirEstadisticas],
      ["competitivo","Modo competitivo",()=>{ipcRenderer.invoke("guardar-ajustes",{modoCompetitivo:ajustes.modoCompetitivo!==true}).catch(()=>{});}],
      ["ajustes", "Ajustes", () => ipcRenderer.send("abrir-panel-juego", "ajustes")],
    ];
    for (const [id, titulo, hacer] of botones) {
      const b = document.createElement("button"); b.dataset.id = id; b.dataset.t = titulo; b.setAttribute("aria-label", titulo); b.tabIndex = -1;
      b.innerHTML = `<svg viewBox="0 0 24 24">${ICONOS_BARRA[id]}</svg>`;
      b.addEventListener("click", (e) => { e.preventDefault(); hacer(); b.blur(); });
      barra.appendChild(b);
    }
  }
  const lugar = document.querySelector(".game-view > .buttons");
  if (!lugar) return barra.remove();
  if (barra.parentElement !== lugar) lugar.appendChild(barra);
  const bClip = barra.querySelector('[data-id="clip"]'), tClip = `Clip de los últimos ${clipSeg()} s` + (teclaDe("clip") ? ` (${teclaDe("clip")})` : "");
  if (bClip.dataset.t !== tClip) { bClip.dataset.t = tClip; bClip.setAttribute("aria-label", tClip); }
  barra.querySelector('[data-id="estadisticas"]').style.display=ajustes.estadisticas===false?"none":"";
  const modo=barra.querySelector('[data-id="competitivo"]'),on=ajustes.modoCompetitivo===true;
  modo.classList.toggle("on",on);modo.setAttribute("aria-pressed",String(on));modo.dataset.t=on?"Competitivo activo · desactivar":"Modo competitivo · activar";
  barra.hidden = ajustes.barraSala === false;
  lugar.classList.toggle("rv-con-barra", !barra.hidden);
  const rec = document.querySelector('.room-view [data-hook="rec-btn"]')||recAuto.boton();
  barra.querySelector('[data-id="rec"]').classList.toggle("grabando",recAuto.activo(rec));
}

// repetición del gol: se guardan los últimos 5 segundos de la cancha en chiquito (20 por segundo) y, con cada gol,
// se pasan en una ventanita arriba a la derecha. Usa poca memoria (100 cuadros chicos que se reciclan).
const REPE = { cuadros:[],prox:0,lleno:0,jugando:false,token:0,espera:null,paso:null,caja:null };
function cancelarRepeticion(){
  REPE.token++;clearTimeout(REPE.espera);clearInterval(REPE.paso);REPE.espera=REPE.paso=null;
  REPE.caja?.remove();REPE.caja=null;REPE.jugando=false;REPE.lleno=0;
}
function tomarCuadroRepe(){
  if(document.hidden||!enSala||REPE.jugando||capaRepite||ajustes.repeticionGol===false||ajustes.modoCompetitivo===true)return;
  const cancha=canchaDelJuego();
  if(!cancha||!cancha.width||!document.querySelector(".game-view")||!cancha.height){REPE.lleno=0;return;}
  const w=400,h=Math.round(400*cancha.height/cancha.width)||225;
  let c=REPE.cuadros[REPE.prox];if(!c){c=document.createElement("canvas");REPE.cuadros[REPE.prox]=c;}
  if(c.width!==w||c.height!==h){c.width=w;c.height=h;}
  try{c.getContext("2d").drawImage(cancha,0,0,w,h);}catch{return;}
  REPE.prox=(REPE.prox+1)%100;REPE.lleno=Math.min(100,REPE.lleno+1);
}
// Sólo se copia el canvas si el respaldo de repetición realmente está activo.
let relojRepe=null;
function actualizarRelojRepe(){const haceFalta=!document.hidden&&enSala&&capaConsultada&&!capaRepite&&ajustes.repeticionGol!==false&&ajustes.modoCompetitivo!==true;
  if(haceFalta&&relojRepe===null)relojRepe=setInterval(tomarCuadroRepe,50);
  else if(!haceFalta&&relojRepe!==null){clearInterval(relojRepe);relojRepe=null;}}
function cajaRepeticion(eq,m,cine,token){
  const caja=document.createElement("div");caja.className="rv-repe"+(cine?" t3a-cine":"");caja.style.setProperty("--repe-equipo",eq==="azul"?"#528ce4":"#e45958");caja.dataset.repe=String(token);
  caja.innerHTML='<canvas width="480" height="270"></canvas><b>'+ (cine?"T3A / REPLAY":"REPETICIÓN")+'</b><span class="rv-repe-vel"></span><button class="rv-repe-cerrar" type="button" aria-label="Cerrar repetición">×</button><footer><strong></strong><small></small></footer><i></i>';
  caja.querySelector("strong").textContent=m.rojo+" – "+m.azul;
  caja.querySelector("small").textContent=eq==="azul"?"Gol del azul":"Gol del rojo";
  caja.querySelector("button").onclick=cancelarRepeticion;caja.querySelector("button").tabIndex=-1;
  document.body.appendChild(caja);REPE.caja=caja;return caja;
}
function cerrarRepeDespues(token){
  if(token!==REPE.token)return;
  REPE.caja?.classList.add("sale");
  REPE.espera=setTimeout(()=>{if(token===REPE.token)cancelarRepeticion();},320);
}
function repeticionGol(eq,m){
  if(ajustes.repeticionGol===false||ajustes.modoCompetitivo===true||REPE.jugando||REPE.espera)return;
  const token=++REPE.token;
  REPE.espera=setTimeout(async()=>{
    REPE.espera=null;if(token!==REPE.token||ajustes.repeticionGol===false||ajustes.modoCompetitivo===true||!document.querySelector(".game-view"))return;
    REPE.jugando=true;
    const estilo=ajustes.repeticionCine!==false&&!matchMedia("(prefers-reduced-motion: reduce)").matches;
    if(capaRepite){
      const caja=cajaRepeticion(eq,m,estilo,token),c=caja.querySelector("canvas"),barra=caja.querySelector("i");
      let observer=new MutationObserver(()=>{const v=c.dataset.fase==="lenta"?"0.55× · CÁMARA LENTA":"1×";if(caja.querySelector(".rv-repe-vel").textContent!==v)caja.querySelector(".rv-repe-vel").textContent=v;});
      observer.observe(c,{attributes:true,attributeFilter:["data-fase"]});
      const progreso=new MutationObserver(()=>{if(!c.dataset.duracion)return;barra.style.transition="width "+(Number(c.dataset.duracion)/1000)+"s linear";requestAnimationFrame(()=>{barra.style.width="100%";});progreso.disconnect();});
      progreso.observe(c,{attributes:true,attributeFilter:["data-duracion"]});
      try{
        const ok=await pedirCapa(`window.__RC?.repetir(${JSON.stringify('[data-repe="'+token+'"] canvas')},5,${JSON.stringify({cine:estilo,lenta:ajustes.repeticionLenta!==false})})`);
        if(!ok&&token===REPE.token){caja.remove();REPE.caja=null;REPE.jugando=false;return;}
      }catch{}finally{observer.disconnect();progreso.disconnect();}
      cerrarRepeDespues(token);return;
    }
    // Si el parche no está disponible, conservar la repetición clásica sin simular una cámara.
    if(REPE.lleno<20){REPE.jugando=false;return;}
    const orden=[];for(let i=REPE.lleno;i>0;i--)orden.push(REPE.cuadros[(REPE.prox-i+100)%100]);
    const caja=cajaRepeticion(eq,m,false,token),c=caja.querySelector("canvas");c.width=orden[0].width;c.height=orden[0].height;
    const g=c.getContext("2d"),barra=caja.querySelector("i");let k=0;
    REPE.paso=setInterval(()=>{
      if(token!==REPE.token||k>=orden.length||!c.isConnected||document.hidden){clearInterval(REPE.paso);REPE.paso=null;cerrarRepeDespues(token);return;}
      g.drawImage(orden[k++],0,0,c.width,c.height);barra.style.width=(k/orden.length*100)+"%";
    },50);
  },600);
}

// ---------- vigilar la pantalla (Haxball la cambia todo el tiempo) ----------
let pendiente = false;
function revisar() {
  if(pendiente)clearTimeout(pendiente);pendiente = false;
  try { ponerEstilos(); revisarSala(); marcarYo(); vigilarChat(); revisarGoles(); esconderSilenciados(); } catch { /* que nunca rompa el juego */ }
  try { mejorarSalas(); } catch { /* la lista de Haxball queda como viene */ }
  try { mejorarPartido(); } catch { /* la sala de Haxball queda como viene */ }
  try { misMapasEnHaxball(); } catch { /* la ventana de elegir estadio queda como viene */ }
  try { mejorarHerramientas(); revisarSalir(); barraSala(); } catch { /* quedan los de Haxball */ }
  try { if (document.querySelector(".game-view, .roomlist-view")) pedirFotos(); } catch { /* sin fotos */ }
  try { if(!document.querySelector(".game-view,.room-view")||ajustes.estadisticas===false)cerrarEstadisticas();if(!document.querySelector(".game-view,.room-view")||ajustes.estadisticas===false||ajustes.mvpPartido===false)cerrarMvp(); }catch{}
  try { if((REPE.jugando||REPE.espera)&&(!document.querySelector(".game-view")||ajustes.repeticionGol===false))cancelarRepeticion(); }catch{}
  try { avisarCancha(); actualizarRelojRepe(); } catch { /* la barra queda como está */ }
}
// le dice a la app si estás dentro de una sala o en los menús (en pantalla completa la barra sólo se va en la sala).
// Sólo avisa el marco donde está Haxball de verdad: los otros no tienen sus pantallas.
let enCancha = null;
function avisarCancha() {
  if (!document.querySelector('body>div>[class$="-view"], .game-view, .roomlist-view')) return;
  const si = !!document.querySelector(".game-view");
  if (si === enCancha) return;
  enCancha = si;
  ipcRenderer.send("en-cancha", si);
  if (completa) avisarCompleta();
}
function programar() {
  if (pendiente) return;
  if(ajustes.ab?.respuestaOriginal){pendiente = setTimeout(revisar, enPartido===true?450:250);return;}
  // Sólo la revisión cosmética diferida, no el marcador directo ni el
  // motor. Ceder ante una tecla pendiente, con límite de 32 ms.
  let aplazado=0;
  function ejecutar(){
    let entrada=false;
    try{entrada=enPartido===true&&navigator.scheduling?.isInputPending?.()===true;}catch{}
    if(entrada&&aplazado<32){aplazado+=8;pendiente=setTimeout(ejecutar,8);return;}
    revisar();
  }
  pendiente=setTimeout(ejecutar,enPartido===true?450:250);
}

// ---------- fotos en la cancha: la tuya y las de los del club que la compartieron (!foto en Discord) ----------
// Haxball pinta cada jugador con un dibujo de 64×64 (la camiseta y las 2 letras del avatar) y abajo su nombre en otro
// de 160×34; los dos se crean juntos para cada jugador. Acá se los junta y, si ese nombre tiene foto, al pintar el
// jugador se usa la camiseta con la foto en el medio (queda un aro con los colores del equipo). Sólo cambia lo que se
// ve en TU pantalla: la sala, la física y lo que ven los demás siguen igual.
try {
  if(!ajustes.ab?.fotosOriginal)webFrame.executeJavaScript(`(() => {
    if (window.__riverFotos) return;
    let fotos = new Map(), fuentes = new Map(), vistos = new WeakSet();
    const spritesConFoto = new Set();
    let version = 0, miNombre = "";
    const vigente = (nombre,url) => {
      const img = fotos.get(nombre);
      return img && fuentes.get(nombre) === url && !(img.complete && !img.naturalWidth);
    };
    window.__riverFotos = (mapa, nombreMio) => {
      const entradas = Object.entries(mapa || {}), mio = nombreMio || "";
      if (miNombre === mio && entradas.length === fuentes.size && entradas.every(([n,u])=>vigente(n,u))) return;
      for(const ref of spritesConFoto){const sprite=ref.deref();if(sprite){delete sprite.__t3aFoto;delete sprite.__t3aFotoHD;}}
      spritesConFoto.clear();vistos=new WeakSet();
      const nuevas = new Map();
      miNombre = mio;
      for (const [nombre, url] of entradas) {
        if(vigente(nombre,url)){nuevas.set(nombre,fotos.get(nombre));continue;}
        const img = new Image();
        img.onload = () => { if(fotos.get(nombre)===img)version++; };
        img.src = url;
        nuevas.set(nombre, img);
      }
      fotos = nuevas;fuentes = new Map(entradas);
      version++;
    };
    const getContext = HTMLCanvasElement.prototype.getContext;
    let avatarSinNombre = null;
    HTMLCanvasElement.prototype.getContext = function (tipo, ...resto) {
      const ctx = getContext.call(this, tipo, ...resto);
      if (tipo === "2d" && ctx && !this.__rvVisto) {
        this.__rvVisto = true;
        if (this.width === 64 && this.height === 64) avatarSinNombre = this;
        else if (this.width === 160 && this.height === 34 && avatarSinNombre) { avatarSinNombre.__rvNombre = this; avatarSinNombre = null; }
      }
      return ctx;
    };
    const P = CanvasRenderingContext2D.prototype;
    const fillText = P.fillText, createPattern = P.createPattern, drawImage = P.drawImage;
    P.fillText = function (texto, ...resto) {
      const c = this.canvas;
      if (c && c.width === 160 && c.height === 34) c.__rvTexto = String(texto);
      // Captura sólo cuando Haxball repinta su sprite (no en cada cuadro); preserva el texto original para el cartel HD.
      if(c?.width===64&&c.height===64&&c.__rvNombre&&String(texto).length<=4&&typeof this.fillStyle==="string"){
        try{
          const base=c.__t3aTextoHD?.base||document.createElement("canvas");base.width=base.height=64;
          drawImage.call(base.getContext("2d"),c,0,0);
          c.__t3aTextoHD={base,texto:String(texto),args:resto,font:this.font,align:this.textAlign,baseline:this.textBaseline,
            fill:this.fillStyle,alpha:this.globalAlpha,m:this.getTransform()};
        }catch{}
      }
      return fillText.call(this, texto, ...resto);
    };
    const patrones = new WeakMap();
    P.createPattern = function (img, rep) {
      const patron = createPattern.call(this, img, rep);
      if (img && img.__rvNombre && patron) {
        // una copia de la camiseta tal como la dibujó Haxball, para armar la versión con foto
        const base = document.createElement("canvas");
        base.width = base.height = 64;
        drawImage.call(base.getContext("2d"), img, 0, 0);
        patrones.set(patron, { avatar: img, base });
      }
      return patron;
    };
    function conFoto(dato, patronHaxball) {
      const nombre = dato.avatar.__rvNombre && dato.avatar.__rvNombre.__rvTexto;
      const foto = nombre && fotos.get(nombre);
      if (!foto || !foto.complete || !foto.naturalWidth) { delete dato.avatar.__t3aFoto; delete dato.avatar.__t3aFotoHD; return null; }
      // otro que juega con mi mismo nick no soy yo (capa_sala.js marca cuál es mi jugador)
      if (nombre === miNombre && window.__rvMios && Number(document.documentElement.dataset.rvYo) >= 0 && !window.__rvMios.has(dato.avatar)) { delete dato.avatar.__t3aFoto; delete dato.avatar.__t3aFotoHD; return null; }
      if (dato.hecho && dato.version === version) { dato.avatar.__t3aFoto=dato.lienzo; if(dato.avatar.__t3aFotoHD?.foto!==foto)dato.avatar.__t3aFotoHD={foto,base:dato.base}; return dato.hecho; }
      const c = document.createElement("canvas");
      c.width = c.height = 64;
      const g = c.getContext("2d");
      drawImage.call(g, dato.base, 0, 0);
      g.save();
      // alrededor queda un aro con el color del equipo, para saber de qué lado está (el borde negro de Haxball tapa una parte)
      g.beginPath(); g.arc(32, 32, 26, 0, Math.PI * 2); g.closePath(); g.clip();
      const lado = Math.min(foto.naturalWidth, foto.naturalHeight);
      drawImage.call(g, foto, (foto.naturalWidth - lado) / 2, (foto.naturalHeight - lado) / 2, lado, lado, 6, 6, 52, 52);
      g.restore();
      if(!vistos.has(dato.avatar)){
        vistos.add(dato.avatar);spritesConFoto.add(new WeakRef(dato.avatar));
        if(spritesConFoto.size%128===0)for(const ref of spritesConFoto)if(!ref.deref())spritesConFoto.delete(ref);
      }
      dato.avatar.__t3aFoto = dato.lienzo = c;
      dato.avatar.__t3aFotoHD={foto,base:dato.base};
      dato.hecho = createPattern.call(g, c, "no-repeat");
      dato.version = version;
      return dato.hecho;
    }
    const relleno = Object.getOwnPropertyDescriptor(P, "fillStyle");
    Object.defineProperty(P, "fillStyle", { configurable: true, enumerable: relleno.enumerable,
      get() { return relleno.get.call(this); },
      set(v) {
        if (fotos.size && window.__riverCapa?.modoCompetitivo!==true && v && typeof v === "object") {
          const dato = patrones.get(v);
          if (dato) { const otro = conFoto(dato, v); if (otro) v = otro; }
        }
        relleno.set.call(this, v);
      } });
  })();`);
} catch { /* sin fotos: Haxball pinta como siempre */ }
let fotosJugadores = Object.create(null), fotosPedidas = 0, solicitudFotos = 0, fotosDesactivadas = false;
function pedirFotos(ya) {
  if(ajustes.ab?.fotosOriginal)return;
  if(ajustes.modoCompetitivo===true||ajustes.fotosCancha===false){if(fotosDesactivadas)return;fotosDesactivadas=true;const solicitud=++solicitudFotos;fotosJugadores=Object.create(null);webFrame.executeJavaScript('window.__riverFotos&&window.__riverFotos({},"")').catch(()=>{if(solicitud===solicitudFotos)fotosDesactivadas=false;});fotosPedidas=0;return;}
  fotosDesactivadas=false;
  if (!ya && Date.now() - fotosPedidas < 10 * 60 * 1000) return;
  fotosPedidas = Date.now();
  const solicitud=++solicitudFotos;
  ipcRenderer.invoke("fotos-cancha").then((f) => {
    if(solicitud!==solicitudFotos||ajustes.modoCompetitivo===true||ajustes.fotosCancha===false)return;
    const mapa = Object.assign(Object.create(null), f?.club || {});
    const yo = miNick();
    if (f?.mia && yo) mapa[yo] = f.mia;
    if(ajustes.modoCompetitivo===true)return;
    fotosJugadores = mapa;
    webFrame.executeJavaScript(`window.__riverFotos && window.__riverFotos(${JSON.stringify(mapa)}, ${JSON.stringify(yo || "")})`).catch(() => {});
  }).catch(() => {});
}

// ---------- el estilo de T3A, ANTES de que Haxball dibuje nada ----------
// Si se pone cuando la página ya cargó, se alcanza a ver medio segundo el Haxball de siempre. Con insertCSS entra
// con la página misma (este archivo corre antes que Haxball, en cada marco).
let cssTemprano = false;
try {
  const carbon = ajustes.tema === "carbon"
    ? ":root{--rv-negro:#25090c;--rv-fondo:#2b0b0e;--rv-tarjeta:#381114;--rv-tarjeta2:#46181b;--rv-hover:#3d3e46;--rv-linea:#4d1e21}" : "";
  const ac = ajustes.acento;
  const acentoTemprano = ac ? `:root{--rv-rojo:${ac.rojo};--rv-rojo2:${ac.rojo2};--rv-rojo-rgb:${ac.rgb};--rv-sobre:${ac.sobre}}` : "";
  let rielInicial = 0;
  try { rielInicial = Number(ipcRenderer.sendSync("riel-ya")) || 0; } catch { /* sin barra */ }
  webFrame.insertCSS([cssFuentes(), TEMA_RIVER, SALAS_CSS, SALA_CSS, SALA_CSS_2, carbon, acentoTemprano, `html{--rv-riel:${rielInicial}px}`].join("\n"),
    { cssOrigin: "author" });
  cssTemprano = true;
} catch { /* queda el <style> de siempre (ponerTema) */ }

function arrancar() {
  if (!document.body) return setTimeout(arrancar, 300);
  // por las dudas: si el estilo temprano no entró (alguna versión de Electron), va el <style> de siempre
  if (cssTemprano && !getComputedStyle(document.documentElement).getPropertyValue("--rv-negro").trim()) cssTemprano = false;
  let marcadorPendiente=false;
  const SCORE='[data-hook="red-score"],[data-hook="blue-score"]';
  function revisarSoloMarcador(){
    if(marcadorPendiente)return;marcadorPendiente=true;
    setTimeout(()=>{marcadorPendiente=false;try{revisarGoles();}catch{}},0);
  }
  new MutationObserver(cambios => {
    let pantalla=false,actualizar=false,score=false;
    for(const cambio of cambios){
      const el=cambio.target.nodeType===1?cambio.target:cambio.target.parentElement;
      if(!el)continue;
      // Puede desaparecer el menú al arrancar: conservar su botón real, no un clon.
      if(cambio.type==="childList"&&!el.closest(".game-state-view,.stats-view,.chatbox-view")){
        for(const n of [...cambio.addedNodes,...cambio.removedNodes]){
          if(n.nodeType!==1||!n.matches?.('.room-view,.game-view,[data-hook="rec-btn"],.header-btns'))continue;
          const b=n.matches('[data-hook="rec-btn"]')?n:n.querySelector('[data-hook="rec-btn"]');
          if(b)recordarBotonRec(b);
        }
      }
      if(el.closest(".stats-view,.game-timer-view"))continue;
      if(el.closest(SCORE)){score=true;continue;}
      if(el.closest('[data-hook="log-contents"][data-river-goles],.t3a-marcador'))continue;
      // El FPS, ping y reloj cambian muchas veces por segundo; no deben provocar una revisión completa.
      if(el.closest(".stats-view,.game-state-view")&&!el.matches(".game-state-view"))continue;
      if(cambio.type==="characterData"){if(el.closest(".room-view,.roomlist-view,.chatbox-view"))actualizar=true;continue;}
      for(const n of cambio.addedNodes){
        if(n.nodeType===1 && /-view\b|\bdialog\b/.test(String(n.className||""))){pantalla=true;break;}
      }
      if(el.closest(".room-view,.roomlist-view,.chatbox-view,.choose-nickname-view,.dialog")||cambio.target===document.body)actualizar=true;
      else if([...cambio.addedNodes].some(n=>n.nodeType===1&&(n.matches?.(SCORE)||n.querySelector?.(SCORE))))score=true;
    }
    if(pantalla)revisar();else if(actualizar)programar();
    if(score)revisarSoloMarcador();
  }).observe(document.body, {childList:true,subtree:true,characterData:true});
  setInterval(()=>{if(!document.hidden&&(ajustes.ab?.timersLegacy||!enPartido))programar();}, 2000);
  revisar();
}
if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", arrancar);
else arrancar();


// ---------- presentación de partido: cartel, luces y partículas no interactivas ----------
let capa = null, cartel = null, animando = false, ultimoCuadro = 0, rectFestejo=null, tarjetaGol=null, firmaTarjeta="", imagenTarjeta=null;
function cerrarFestejo() { cartel = null; if (capa) capa.style.display = "none"; if(tarjetaGol){tarjetaGol.hidden=true;tarjetaGol.style.display="none";}firmaTarjeta="";imagenTarjeta=null; }
// GO3L: tres agujas de diseño T3A salen disparadas y revelan el texto.
function quitarGO3L(){
  if(tiempoGO3L!==null){clearTimeout(tiempoGO3L);tiempoGO3L=null;}
  flashGO3L?.remove();flashGO3L=null;
}
function marcarGO3L(eq){
  quitarGO3L();eq=eq==="azul"?"azul":"rojo";
  const tablero=pintarMarcador(leerMarcador());if(!tablero)return;
  const nombre=nombresMarcador()[eq]||(eq==="rojo"?"ROJ":"AZU");
  const e=document.createElement("div");e.className="t3a-go3l "+eq;e.setAttribute("aria-hidden","true");
  e.innerHTML='<div class="t3a-gol-equipo"><i class="t3a-ficha"></i><span class="t3a-gol-teamname"></span></div><div class="t3a-gol-texto"><strong>GO<em>3</em>L</strong></div><i class="t3a-go3l-aguja" style="--n:0"></i><i class="t3a-go3l-aguja" style="--n:1"></i><i class="t3a-go3l-aguja" style="--n:2"></i>';
  // Nombre de usuario/configuración como texto, jamás HTML.
  e.querySelector(".t3a-gol-teamname").textContent=nombre;
  if(eq==="azul")e.querySelector(".t3a-ficha").style.background="var(--t3a-equipo-azul)";
  e.style.setProperty("--go3l-duracion",DURACION_GO3L+"ms");
  flashGO3L=e;tablero.appendChild(e);
  tiempoGO3L=setTimeout(()=>{if(flashGO3L===e)quitarGO3L();},DURACION_GO3L);
}
window.addEventListener("resize",quitarGO3L);
function festejar(tipo, prueba = false, datos = {}) {
  if (!["gol","victoria","bienvenida"].includes(tipo)||ajustes.modoCompetitivo===true||ajustes.modoEquipoLigero===true) return;
  if (!prueba && ((tipo === "gol" && ajustes.festejoGol === false) ||
    (tipo === "victoria" && ajustes.festejoVictoria === false) || (tipo === "bienvenida" && !ajustes.fuegosBienvenida))) return;
  if (!document.body || !document.querySelector(".game-view")) return;
  if (cartel?.tipo === "victoria" && tipo === "gol" && !prueba) {
    cartel.evento=datos.evento;marcarGO3L(datos.equipo);return;
  }
  const eventoFinal=tipo==="victoria"&&cartel?.tipo==="gol"?cartel.evento:null;
  const eq = datos.equipo === "azul" ? "azul" : "rojo";
  const real = Number.isInteger(datos.rojo) && Number.isInteger(datos.azul);
  const m = real ? datos : prueba ? (tipo==="victoria" ? {rojo:3,azul:1}:{rojo:1,azul:0}) : leerMarcador();
  const resultado = m && Number.isInteger(m.rojo) && Number.isInteger(m.azul) ? `${m.rojo} – ${m.azul}` : "";
  if(tipo==="bienvenida")pedirCapa("window.__RE?.recibir();0").catch(()=>{});
  if(tipo==="gol"){marcarGO3L(eq);pedirCapa(`window.__TP?.gol(${JSON.stringify(eq)});0`).catch(()=>{});}
  avisar({tipo:"festejo",cual:tipo,prueba});
  if(!capa){
    capa=document.createElement("canvas");
    capa.setAttribute("aria-hidden","true");
    capa.style.cssText="position:fixed;pointer-events:none;z-index:2147483000;display:none";
    document.body.appendChild(capa);
  }
  const color=eq==="azul"?"#438bdf":"#ef574c", paleta=[color,"#f3f2eb","#f4c675",color];
  const efectos=ajustes.pirotecnia!==false && !(tipo==="bienvenida" && ajustes.capa?.arenaT3A!==false) && !matchMedia("(prefers-reduced-motion: reduce)").matches;
  const cantidad=efectos?(tipo==="victoria"?96:tipo==="gol"?64:44):0;
  const particulas=Array.from({length:cantidad},(_,i)=>({x:Math.random(),y:Math.random(),vx:(Math.random()-.5)*.18,vy:.13+Math.random()*.24,rot:Math.random()*Math.PI,vel:(Math.random()-.5)*5,w:2+Math.random()*5,c:paleta[i%paleta.length],fase:Math.random()*.7}));
  cartel={tipo,eq,color,resultado,desde:performance.now(),inicio:Date.now(),dura:tipo==="victoria"?4400:tipo==="gol"?3400:2300,efectos,particulas,prueba,evento:datos.evento||eventoFinal};
  rectFestejo=null;firmaTarjeta="";imagenTarjeta=null;if(tarjetaGol){tarjetaGol.hidden=true;tarjetaGol.style.display="none";};capa.style.display="block";
  if(!animando){animando=true;ultimoCuadro=0;requestAnimationFrame(dibujar);}
}
window.addEventListener("t3a-victoria", e=>{
  try { const m=JSON.parse(e.detail); if(["rojo","azul"].includes(m.equipo) && Number.isInteger(m.rojo) && Number.isInteger(m.azul)) festejar("victoria",false,m); } catch {}
});
function dibujar(t){
  if(!cartel){animando=false;return;}
  if(t-ultimoCuadro<(cartel.tipo==="victoria"?15:30)){requestAnimationFrame(dibujar);return;} ultimoCuadro=t;
  const juego=canchaDelJuego(), rect=juego?.getBoundingClientRect();
  if(!rect || !rect.width || !rect.height || !document.querySelector(".game-view") || t-cartel.desde>=cartel.dura){cerrarFestejo();animando=false;return;}
  const W=rect.width,H=rect.height,dpr=Math.min(1.5,devicePixelRatio||1);
  const firma=[rect.left,rect.top,W,H].join(":");if(rectFestejo!==firma){rectFestejo=firma;capa.style.left=rect.left+"px";capa.style.top=rect.top+"px";capa.style.width=W+"px";capa.style.height=H+"px";}
  if(capa.width!==Math.round(W*dpr)||capa.height!==Math.round(H*dpr)){capa.width=Math.round(W*dpr);capa.height=Math.round(H*dpr);}
  const g=capa.getContext("2d");g.setTransform(dpr,0,0,dpr,0,0);g.clearRect(0,0,W,H);
  const pasado=t-cartel.desde, s=pasado/1000, alfa=Math.min(1,pasado/180,(cartel.dura-pasado)/350);
  g.save();g.globalAlpha=alfa;
  if(cartel.efectos){
    const grad=g.createRadialGradient(W*.5,H*.48,H*.08,W*.5,H*.48,Math.hypot(W,H)*.53);
    grad.addColorStop(0,"rgba(10,12,18,0)");grad.addColorStop(1,"rgba(8,10,16,.52)");g.fillStyle=grad;g.fillRect(0,0,W,H);
    // haces amplios y suaves: sin destellos rápidos.
    for(let i=0;i<4;i++){
      const x=i%2?W:0,y=i<2?0:H, dest=W*(.5+.26*Math.sin(s*1.8+i*1.45)),dy=i<2?H:0;
      const luz=g.createLinearGradient(x,y,dest,dy);luz.addColorStop(0,cartel.color+"48");luz.addColorStop(1,cartel.color+"00");
      g.fillStyle=luz;g.beginPath();g.moveTo(x,y);g.lineTo(dest-W*.085,dy);g.lineTo(dest+W*.085,dy);g.closePath();g.fill();
      const brillo=g.createRadialGradient(x,y,0,x,y,H*.28);brillo.addColorStop(0,cartel.color+"79");brillo.addColorStop(1,cartel.color+"00");g.fillStyle=brillo;g.fillRect(0,0,W,H);
    }
    for(const p of cartel.particulas){
      const f=Math.max(0,s-p.fase), esFinal=cartel.tipo==="victoria", px=esFinal?((p.x+p.vx*f+2)%1)*W:W*(.12+p.x*.76+p.vx*f*.3);
      const py=esFinal?((p.y+f*p.vy)%1)*H:H*(.96-p.y*.32-Math.sin(Math.min(Math.PI,f*1.35))*(.3+p.vy*.4));
      g.save();g.translate(px,py);g.rotate(p.rot+f*p.vel);g.fillStyle=p.c;g.globalAlpha=alfa*.75;g.fillRect(-p.w/2,-p.w*(esFinal?.63:1.4),p.w,p.w*(esFinal?1.25:2.8));g.restore();
    }
  }
  dibujarCartel(g,W,H,alfa,pasado,rect);g.restore();requestAnimationFrame(dibujar);
}
function dibujarCartel(g,W,H,alfa,pasado,rect){
  const c=cartel, final=c.tipo==="victoria", bien=c.tipo==="bienvenida";
  const w=Math.min(510,W*.63), h=Math.min(103,H*.25), x=(W-w)/2,y=Math.max(12,H*.19-h*.5);
  if(w<100||h<20)return;
  g.save();g.globalAlpha=alfa;g.translate(x,y-(1-Math.min(1,pasado/180))*12);
  const fondo=g.createLinearGradient(0,0,w,h);fondo.addColorStop(0,"#101723");fondo.addColorStop(1,"#222b36");
  g.fillStyle=fondo;g.beginPath();g.moveTo(0,0);g.lineTo(w-16,0);g.lineTo(w,h/2);g.lineTo(w-16,h);g.lineTo(0,h);g.closePath();g.fill();
  g.fillStyle=c.color;g.fillRect(0,0,6,h);g.fillStyle="#dabb7d";g.fillRect(6,h-3,w*.25,3);
  const titulo=bien?"VAMOS AGUJAS": final?"VICTORIA":"GO3L", tx=bien?w*.5:w*.35;
  g.fillStyle="#fff";g.font=`900 ${Math.min(h*.49,w*.105)}px "River Barlow","Barlow Condensed",Impact,"Arial Black",sans-serif`;g.textAlign=bien?"center":"left";g.textBaseline="middle";
  g.fillText(titulo,tx,h*.40,w*(bien?.84:.60));
  g.font=`600 ${Math.max(10,Math.min(15,h*.155))}px "Segoe UI",sans-serif`;g.fillStyle="#d5dae1";
  if(!bien) g.fillText(final?`Ganó el ${c.eq}`:`Anota el ${c.eq}`,tx,h*.76,w*.58);
  if(c.resultado&&!bien){
    g.fillStyle="rgba(255,255,255,.08)";g.fillRect(12,10,w*.28-16,h-20);
    g.fillStyle="#fff";g.font=`800 ${Math.min(h*.36,w*.07)}px "Segoe UI",sans-serif`;g.textAlign="center";g.fillText(c.resultado,w*.158,h*.50,w*.25);
  }
  g.restore();
  if(c.tipo!=="gol"&&!c.evento)return;
  const info=c.prueba?{autor:"Jugador T3A",asist:"Compañero",goles:2}:c.evento?.info;
  if(!info?.autor)return;
  mostrarTarjetaGol(info,c,W,H,x,y,h,alfa,pasado,rect);
}
// Tarjeta en HTML: texto a resolución nativa de pantalla, sin escalar el lienzo de efectos.
function mostrarTarjetaGol(info,c,W,H,x,y,h,alfa,pasado,rect){
  const cw=Math.min(428,W*.43),ch=Math.min(174,H*.30),cx=Math.max(10,x-cw*.36),cy=Math.max(6,Math.min(y+h+14,H-ch-8));
  if(cy+ch>H-8||cw<150||ch<65)return;
  if(!tarjetaGol){
    const e=tarjetaGol=document.createElement("div");
    e.setAttribute("aria-hidden","true");
    e.style.cssText="box-sizing:border-box;position:fixed;z-index:2147483001;pointer-events:none;overflow:hidden;display:grid;grid-template-columns:var(--avatar) minmax(0,1fr);align-items:center;gap:var(--espacio);padding:var(--espacio);border-radius:14px;background:linear-gradient(145deg,#202a36,#101722 68%);border:1px solid rgba(227,237,255,.23);border-left:5px solid var(--acento);color:#f8fafc;box-shadow:0 6px 22px #0008;contain:layout style paint;font-family:Segoe UI,Arial,sans-serif";
    e.innerHTML='<div class="t3a-hd-avatar" style="position:relative;width:var(--avatar);height:var(--avatar);border-radius:50%;overflow:hidden;display:grid;place-items:center;background:var(--acento);border:2px solid #f6f1e7;box-sizing:border-box;box-shadow:0 3px 8px #0008"><img style="width:100%;height:100%;object-fit:contain;position:absolute;inset:0" /><span style="font-weight:900;font-size:calc(var(--avatar)*.43)">23</span></div><div style="min-width:0;display:flex;flex-direction:column;gap:3px"><div class="t3a-hd-rol" style="font-size:var(--etiqueta);font-weight:800;letter-spacing:1.2px;color:#e0c38e"></div><div class="t3a-hd-nombre" style="font-size:var(--nombre);font-weight:800;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;line-height:1.14"></div><div style="height:1px;background:#ffffff22;margin:5px 0 3px"></div><div class="t3a-hd-etiqueta" style="font-size:var(--etiqueta);font-weight:600;color:#cbd4e0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis"></div><div style="display:flex;align-items:baseline;gap:12px;min-width:0"><b class="t3a-hd-goles" style="font-size:var(--goles);font-weight:900;color:var(--acento);line-height:1"></b><span class="t3a-hd-asist" style="font-size:var(--etiqueta);color:#cbd4e0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis"></span></div></div>';
    document.body.appendChild(e);
  }
  const e=tarjetaGol,acento=info.propio?"#e8bc6b":c.color;
  if(!rect)return;
  const parcial=cuentaParcial();
  const firma=[c.desde,cw,ch,cx,cy,rect.left,rect.top,info.autor,info.goles,info.asist,info.propio,info.estimado,info.sinAutor,parcial].join("|");
  if(firmaTarjeta!==firma||imagenTarjeta!==info.imagen){
    firmaTarjeta=firma;imagenTarjeta=info.imagen;const r=Math.min(112,ch*.71,cw*.29),esp=Math.min(19,cw*.045);
    e.style.left=(rect.left+cx)+"px";e.style.top=(rect.top+cy)+"px";e.style.width=cw+"px";e.style.height=ch+"px";
    e.style.setProperty("--acento",acento);e.style.setProperty("--avatar",r+"px");e.style.setProperty("--espacio",esp+"px");
    e.style.setProperty("--etiqueta",Math.min(13,ch*.092)+"px");e.style.setProperty("--nombre",Math.min(30,ch*.195)+"px");e.style.setProperty("--goles",Math.min(36,ch*.23)+"px");
    const img=e.querySelector("img"),fallback=e.querySelector(".t3a-hd-avatar span");
    if(info.imagen?.src){if(img.src!==info.imagen.src)img.src=info.imagen.src;img.style.display="block";fallback.style.display="none";}
    else{img.style.display="none";fallback.style.display="block";fallback.textContent=c.prueba?"23":info.sinAutor?"?":"–";}
    e.querySelector(".t3a-hd-rol").textContent=info.sinAutor?"GOL DEL EQUIPO":info.propio?(info.estimado?"AUTOGOL ESTIMADO":"AUTOGOL"):(info.estimado?"GOLEADOR ESTIMADO":"GOLEADOR");
    e.querySelector(".t3a-hd-nombre").textContent=info.autor;
    e.querySelector(".t3a-hd-etiqueta").textContent=info.sinAutor?"AUTOR SIN DATOS":info.estimado?"GOLES DETECTADOS":parcial&&!c.prueba?"GOLES REGISTRADOS":info.propio?"GOLES A FAVOR":"GOLES EN EL PARTIDO";
    e.querySelector(".t3a-hd-goles").textContent=info.goles==null?"–":String(info.goles);
    e.querySelector(".t3a-hd-asist").textContent=info.asist?"Asist. "+info.asist:"";
  }
  if(e.hidden){e.hidden=false;e.style.display="grid";}
  const op=String(alfa),trans="translateY("+((1-Math.min(1,pasado/180))*-8)+"px)";
  if(e.style.opacity!==op)e.style.opacity=op;if(e.style.transform!==trans)e.style.transform=trans;
}

// ---------- el chat: atajos y silenciar ----------
// Los atajos sólo cambian el texto antes de mandarlo (como escribirlo entero vos). No tocan el juego.
const ENTRADA_CHAT = '[data-hook="input"]';
const LINEAS_CHAT = '[data-hook="log-contents"] > p, [class*="chatbox"] [class*="log-contents"] > p';

function expandirAtajo(texto) {
  for (const { atajo, texto: largo } of ajustes.atajosChat || []) {
    if (!atajo || !largo) continue;
    if (texto === atajo || texto.startsWith(atajo + " ")) return (largo + texto.slice(atajo.length)).slice(0, 140);
  }
  return texto;
}

function notaEnElChat(texto) {
  const log = document.querySelector('[data-hook="log-contents"]') || document.querySelector('[class*="log-contents"]');
  if (!log) return;
  const p = document.createElement("p");
  p.className = "river-nota";
  p.textContent = texto;
  log.appendChild(p);
  p.scrollIntoView({ block: "end" });
}

window.addEventListener("keydown", (e) => {
  if (e.key !== "Enter" || e.isComposing) return;
  const campo = e.target;
  if (!(campo instanceof HTMLInputElement) || !campo.matches(ENTRADA_CHAT)) return;
  const t = campo.value.trim();
  const orden = t.match(/^\/(silenciar|desilenciar)(?:\s+(.+))?$/i);
  if (orden) {  // no se manda a la sala: es sólo para vos
    e.preventDefault();
    e.stopImmediatePropagation();
    campo.value = "";
    const nick = (orden[2] || "").trim(), quitar = orden[1].toLowerCase() === "desilenciar";
    if (!nick) return notaEnElChat("Escribí /silenciar y el nick. Ej.: /silenciar Pepe");
    avisar({ tipo: "silenciar", nick, quitar });
    notaEnElChat(quitar ? `Volviste a ver los mensajes de ${nick}.`
      : `Silenciaste a ${nick} (sólo vos dejás de verlo). Para volver a verlo: /desilenciar ${nick}`);
    return;
  }
  const largo = expandirAtajo(campo.value);
  if (largo !== campo.value) campo.value = largo;
}, true);

function quienDijo(p) {  // las líneas de los jugadores son «Nick: mensaje»
  if (p.classList.contains("river-nota")) return null;
  const t = p.textContent || "";
  const i = t.indexOf(": ");
  return i > 0 ? t.slice(0, i) : null;
}
function esconderSilenciados(nuevas) {
  const lista = ajustes.silenciados || [];
  if (!lista.length) return;
  for (const p of nuevas || document.querySelectorAll(LINEAS_CHAT)) {
    if (p.dataset.riverVisto) continue;
    p.dataset.riverVisto = "1";
    if (lista.includes(quienDijo(p))) p.classList.add("river-silenciado");
  }
}
function mostrarSilenciados() {  // al cambiar la lista se revisa todo de nuevo
  const lista = ajustes.silenciados || [];
  for (const p of document.querySelectorAll(LINEAS_CHAT)) {
    delete p.dataset.riverVisto;
    p.classList.toggle("river-silenciado", lista.includes(quienDijo(p)));
  }
}

// ---------- tu ping al chat: doble clic en el gráfico de ping (abajo, al lado del chat) ----------
// Sirve para reclamar en un ofi: manda ping, ping máximo, FPS y los paquetes perdidos (las barritas rojas del gráfico).
function paquetesPerdidos(vista) {
  const lienzo = vista.querySelector("canvas");
  if (!lienzo || !lienzo.width) return null;
  try {
    const g = lienzo.getContext("2d"), alto = lienzo.height;
    const fila = g.getImageData(0, alto - 1, lienzo.width, 1).data;  // la base de cada barra
    let rojas = 0, antes = false;
    for (let x = 0; x < lienzo.width; x++) {
      const [r, v, a] = [fila[x * 4], fila[x * 4 + 1], fila[x * 4 + 2]];
      const roja = r > 150 && v < 90 && a < 90;
      if (roja && !antes) rojas++;  // cuenta barras, no píxeles
      antes = roja;
    }
    return rojas;
  } catch { return null; }
}
// manda un mensaje como si lo escribieras; si estabas escribiendo otro, queda como estaba
function mandarAlChat(texto) {
  const campo = document.querySelector('.game-view [class*="chatbox"] [data-hook="input"]');
  if (!campo || !texto) return false;
  const antes = campo.value;
  campo.value = texto;
  // el Enter del chat de Haxball (no tiene botón de mandar); pasa por los atajos y /silenciar como si lo escribieras
  campo.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", code: "Enter", keyCode: 13, which: 13, cancelable: true }));
  if (campo.value) campo.focus({ preventScroll: true });  // si no salió, queda escrito y lo mandás con Enter
  else campo.value = antes;
  return true;
}
document.addEventListener("dblclick", (e) => mandarPing(e.target.closest?.(".stats-view")), true);
function mandarPing(vista) {
  if (!vista) return;
  const dato = (hook) => vista.querySelector(`[data-hook="${hook}"]`)?.textContent.trim();
  const ping = dato("ping"), max = dato("max-ping"), fps = dato("fps"), perdidos = paquetesPerdidos(vista);
  const partes = ping ? [`Ping ${ping}`, max && `máx ${max}`, fps && `FPS ${fps}`] : [vista.innerText.replace(/\s+/g, " ").trim()];
  if (perdidos !== null) partes.push(`marcas rojas ${perdidos}`);
  const texto = partes.filter(Boolean).join(" · ").slice(0, 140);
  mandarAlChat(texto);
}


// ---------- mapas guardados (Ajustes → Mapas) ----------
// Para poner uno se usa la ventana «Pick a stadium» de Haxball, como si eligieras el archivo a mano: Haxball lo revisa y la
// sala decide (hay que ser admin y que no haya un partido en juego).
const dormir = (ms) => new Promise((r) => setTimeout(r, ms));
async function cargarEnHaxball(nombre, texto) {
  const campo = document.querySelector('.pick-stadium-view [data-hook="file"]');
  if (!campo) return { ok: false, mensaje: "Haxball no abrió la ventana de estadios." };
  const dt = new DataTransfer(); dt.items.add(new File([texto], nombre + ".hbs", { type: "application/json" }));
  campo.files = dt.files; campo.dispatchEvent(new Event("change", { bubbles: true }));
  for (let k = 0; k < 20; k++) { await dormir(60); if (!campo.isConnected) break; }
  if (campo.isConnected) return { ok: false, mensaje: "Haxball no tomó el mapa." };
  const cartel = [...document.querySelectorAll(".dialog h1")].find((h) => /error loading/i.test(h.textContent));
  return cartel ? { ok: false, mensaje: "Haxball dice que ese mapa tiene un error." } : { ok: true };
}
async function ponerMapa(nombre, texto) {
  let boton = document.querySelector('.room-view [data-hook="stadium-pick"]');
  if (!boton) { tocar("menu"); await dormir(120); boton = document.querySelector('.room-view [data-hook="stadium-pick"]'); }
  if (!boton) return { ok: false, mensaje: "Entrá primero a una sala." };
  if (!boton.getClientRects().length) return { ok: false, mensaje: "Para cambiar el mapa tenés que ser admin de la sala." };
  if (boton.disabled) return { ok: false, mensaje: "Pará el partido y probá de nuevo: con el partido en juego no se puede cambiar el mapa." };
  boton.click(); await dormir(60);
  return cargarEnHaxball(nombre, texto);
}
ipcRenderer.on("poner-mapa", async (e, { id, nombre, texto }) => {
  if (!document.querySelector(".game-view")) return;  // contesta el marco de la sala
  let r; try { r = await ponerMapa(nombre, texto); } catch { r = { ok: false, mensaje: "No pude poner el mapa." }; }
  ipcRenderer.send("mapa-respuesta", id, r);
});
ipcRenderer.on("leer-mapa", async (e, { id }) => {
  if (!document.querySelector(".game-view")) return;
  ipcRenderer.send("mapa-respuesta", id, await pedirCapa("window.__RC?window.__RC.mapa():{error:'sala'}").catch(() => ({ error: "sala" })));
});
// en la ventana de Haxball para elegir estadio, los tuyos arriba de la lista
async function misMapasEnHaxball() {
  const v = document.querySelector(".pick-stadium-view");
  if (!v || v.dataset.rv) return;
  v.dataset.rv = "1";
  const lista = await ipcRenderer.invoke("mapas", "nombres").catch(() => null), donde = v.querySelector(".splitter");
  if (!Array.isArray(lista) || !lista.length || !donde || !v.isConnected) return;
  const caja = document.createElement("div"); caja.className = "rv-mis-mapas"; caja.innerHTML = "<p>Tus mapas</p><div></div>";
  caja.lastChild.append(...lista.map(({ archivo, nombre }) => { const b = document.createElement("button"); b.type = "button"; b.textContent = nombre; b.title = "Poner este mapa";
    b.addEventListener("click", async () => { b.disabled = true; const t = await ipcRenderer.invoke("mapas", "texto", archivo).catch(() => null);
      const r = typeof t === "string" ? await cargarEnHaxball(nombre, t) : { ok: false, mensaje: "Ese mapa ya no está en la carpeta." }; if (!r.ok) { b.disabled = false; cartelito(r.mensaje); } }); return b; }));
  donde.before(caja);
}

// ---------- quién hizo el gol: lo que anuncia la sala en el chat ----------
// La sala de T3A anuncia «⚽ GOL de X · asistencia de Y · 51 km/h»; muchas salas de ligas anuncian algo parecido.
// Sólo se leen los anuncios de la sala, no lo que escriben los jugadores.
let ultimoGol = null;
const GOL_DE = /\b(?:gol(?:azo)?|goal)\b\s*(?:de|del|by|:)\s*/i;
const ASIST_DE = /\b(?:asistencia|asist\.?|assist(?:ed)?(?:\s+by)?)\s*(?:de|:)?\s*/i;
// corta el nombre en el primer separador con espacios (« · », « | », « (», « - », «, »); si no hay, en «! »
function hastaSeparador(t) {
  const fuertes = [" · ", " | ", " (", " - ", ", ", " ⚽", " 🅰"].map((x) => t.indexOf(x)).filter((x) => x > 0);
  let fin = fuertes.length ? Math.min(...fuertes) : -1;
  if (fin < 0) { const m = t.match(/!\s/); fin = m ? m.index : t.length; }
  return t.slice(0, fin).replace(/[(:]\s*$/, "").trim().slice(0, 40);
}
function leerGol(texto) {
  const m = texto.match(GOL_DE);
  if (!m) return null;
  const resto = texto.slice(m.index + m[0].length);
  const autor = hastaSeparador(resto.split(ASIST_DE)[0]);
  const a = resto.match(ASIST_DE);
  const asist = a ? hastaSeparador(resto.slice(a.index + a[0].length)).replace(/\)$/, "") : "";
  return autor ? { autor, asist } : null;
}
const limpiarNombre = (t) => String(t || "").replace(/[\u{1F000}-\u{1FFFF}\u{2600}-\u{27BF}]/gu, "").replace(/\s+/g, " ").trim();
function revisarAnuncioDeGol(p) {
  const texto = (p.textContent || "").trim();
  if (!texto || p.classList.contains("river-nota")) return;
  const deJugador = /^[^:]{1,30}: /.test(texto) && !p.style.color;  // «Nick: mensaje» = lo escribió alguien
  if(deJugador)return;
  if(p.classList.contains("notice") && /^(?:Game started by|Partido iniciado por|Partido comenzado por)/i.test(texto)){
    reiniciarGoles();marcador={rojo:0,azul:0};return;
  }
  if(!p.classList.contains("announcement") && !p.style.color)return;
  const autogol=texto.match(/\b(?:gol\s+en\s+contra|autogol|own\s+goal)\s*(?:de|del|by|:)[ \t]*/i);
  const propio=!!autogol;
  const g=propio?{autor:hastaSeparador(texto.slice(autogol.index+autogol[0].length)),asist:""}:leerGol(texto);
  if(!g)return;
  const autor=String(g.autor).trim(),asist=limpiarNombre(g.asist);
  if(autor){
    const anuncio={autor,asist,t:Date.now(),propio};
    anunciosGol.push(anuncio);
    if(!propio)ultimoGol=anuncio;else ultimoGol=null;
    asociarGoles();
  }
}
function textoDelGol(inicio) {
  if (!ultimoGol || Math.abs(ultimoGol.t - inicio) > 3000) return "";
  return ultimoGol.asist ? `${ultimoGol.autor}  ·  asist. ${ultimoGol.asist}` : ultimoGol.autor;
}
function vigilarChat() {
  const log = document.querySelector('[data-hook="log-contents"]');
  if (!log || log.dataset.riverGoles) return;
  log.dataset.riverGoles = "1";
  document.querySelector('.game-view [class*="chatbox"] [data-hook="input"]')?.addEventListener("blur", moverChat);
  new MutationObserver((cambios) => {
    if (ajustes.capa?.chatApaga && cambios.some((c) => c.addedNodes.length)) moverChat();
    const nuevas=[];
    for (const c of cambios) for (const n of c.addedNodes) if (n.nodeType === 1 && n.tagName === "P"){revisarAnuncioDeGol(n);
      if(n.classList.contains("notice")&&!n.classList.contains("announcement")){
        const aviso=n.textContent.trim();
        if(/^(?:game (?:was )?started(?: by|$)|partido iniciado por|partido comenzado por|jogo iniciado por)/i.test(aviso)){recAuto.nuevo();recMotor=true;observarRec(true,false);}
        if(aviso.length<=90&&/victor|wins|won|gan|venceu|kazand/i.test(aviso)){
          
          pedirCapa(`window.__TP?.avisoVictoria(${JSON.stringify(aviso)})||false`).catch(()=>{});
        }else if(/^(?:game stopped(?: by .+)?|game was stopped(?: by .+)?|partido detenido(?: por .+)?|partido terminado(?: por .+)?|jogo interrompido(?: por .+)?)[.!]?$/i.test(aviso)){
          recMotor=false;observarRec(false);pedirCapa("window.__TE?.finLocal(true);0").catch(()=>{});
        }
      }
      nuevas.push(n);}
    if(nuevas.length){colorearChat(nuevas);esconderSilenciados(nuevas);}
  }).observe(log, { childList: true });
}
// revisar() y el observer de pantallas instalan el observer de chat al entrar.
if(ajustes.ab?.timersLegacy)setInterval(vigilarChat,1500);


// ---------- clips: los últimos 30 segundos de la cancha, con F9 ----------
// Lo normal es que salgan de la capa (capa_sala.js), que no graba video mientras jugás. Lo que sigue es el respaldo, por
// si Haxball cambia y la capa no se puede poner:
// Mientras estás en una sala se graba la cancha a 30 cuadros por segundo y se comprime en H.264 (hasta 1280x720).
// Se guardan sólo los últimos ~32 segundos ya comprimidos (poca memoria). Con F9 la app arma el MP4.
// Los cuadros los saca Chromium directo de la cancha (captureStream) y se comprimen aparte: el hilo del juego no
// copia ni dibuja nada, así no le saca tiempo al juego ni a las teclas. Sólo se lee lo que ya se ve: no toca el juego.
const CLIP_FPS = 30, CLIP_MAX_W = 1280, CLIP_MAX_H = 720;
let codificador = null, lector = null, pista = null, pedazos = [], descripcion = null, cuadroClip = 0, origenClip = 0;
let clipActivo = false, clipW = 0, clipH = 0, canchaClip = null;

let canchaGuardada = null, canchaRevisada = 0;
function canchaDelJuego() {
  // se busca una vez por segundo (no en cada cuadro): Haxball casi nunca cambia el canvas de la cancha
  const ahora = performance.now();
  if (canchaGuardada && canchaGuardada.isConnected && ahora - canchaRevisada < 1000) return canchaGuardada;
  canchaRevisada = ahora;
  canchaGuardada = buscarCancha();
  return canchaGuardada;
}
function buscarCancha() {
  let mejor = null;
  for (const c of document.querySelectorAll("canvas")) {
    if (c === capa || !c.width || !c.height || !c.getClientRects().length) continue;
    if (!mejor || c.width * c.height > mejor.width * mejor.height) mejor = c;
  }
  return mejor && mejor.width >= 400 ? mejor : null;
}

function prenderClips(cancha) {
  if (clipActivo || typeof VideoEncoder === "undefined" || typeof MediaStreamTrackProcessor === "undefined") return;
  try {
    pista = cancha.captureStream(CLIP_FPS).getVideoTracks()[0];
    const l = lector = new MediaStreamTrackProcessor({ track: pista }).readable.getReader();
    canchaClip = cancha; clipActivo = true; origenClip = performance.now();
    leerCuadros(l);
  } catch (e) { apagarClips(); }
}
async function leerCuadros(l) {
  while (clipActivo && lector === l && ajustes.modoCompetitivo!==true) {
    let r;
    try { r = await l.read(); } catch (e) { break; }
    if (r.done) break;
    try { comprimir(r.value); } catch (e) { /* un cuadro que no se pudo: se sigue */ } finally { r.value.close(); }
  }
  if (lector === l) apagarClips();
}
function configurar(w, h) {
  // el tamaño del clip: el de la cancha, achicado hasta 1280x720 si hace falta (y par, como pide H.264)
  const escala = Math.min(1, CLIP_MAX_W / w, CLIP_MAX_H / h);
  clipW = Math.max(2, Math.round(w * escala) & ~1); clipH = Math.max(2, Math.round(h * escala) & ~1);
  try { if (codificador && codificador.state !== "closed") codificador.close(); } catch (e) { /* ya estaba */ }
  pedazos = []; descripcion = null; cuadroClip = 0;
  codificador = new VideoEncoder({
    output: (pedazo, meta) => {
      if (meta && meta.decoderConfig && meta.decoderConfig.description) descripcion = new Uint8Array(meta.decoderConfig.description);
      const datos = new Uint8Array(pedazo.byteLength);
      pedazo.copyTo(datos);
      pedazos.push({ datos, tipo: pedazo.type, ts: pedazo.timestamp, dur: pedazo.duration || Math.round(1e6 / CLIP_FPS) });
      // se tiran los viejos, pero siempre arrancando de un cuadro clave (si no, el video no se puede ver)
      const limite = pedazo.timestamp - (clipSeg() + 2) * 1e6;
      let corte = 0;
      for (let i = 0; i < pedazos.length && pedazos[i].ts < limite; i++) if (pedazos[i].tipo === "key") corte = i;
      if (corte > 0) pedazos.splice(0, corte);
    },
    error: () => apagarClips(),
  });
  codificador.configure({ codec: "avc1.4d0028", width: clipW, height: clipH, bitrate: 4e6, framerate: CLIP_FPS,
                          avc: { format: "avc" }, latencyMode: "realtime" });
}
let tamCancha = "";
function comprimir(cuadro) {
  const tam = cuadro.displayWidth + "x" + cuadro.displayHeight;
  if (!codificador || tam !== tamCancha) { tamCancha = tam; configurar(cuadro.displayWidth, cuadro.displayHeight); }  // cambió la ventana
  if (codificador.state !== "configured" || codificador.encodeQueueSize > 3) return;  // si la PC no da abasto, se saltea un cuadro
  const conTiempo = new VideoFrame(cuadro, { timestamp: Math.round((performance.now() - origenClip) * 1000) });
  codificador.encode(conTiempo, { keyFrame: cuadroClip % CLIP_FPS === 0 });  // un cuadro clave por segundo
  conTiempo.close();
  cuadroClip++;
}
function apagarClips() {
  clipActivo = false;
  const l = lector; lector = null;
  try { if (l) l.cancel(); } catch (e) { /* ya estaba */ }
  try { if (pista) pista.stop(); } catch (e) { /* ya estaba */ }
  try { if (codificador && codificador.state !== "closed") codificador.close(); } catch (e) { /* ya estaba */ }
  codificador = null; pista = null; canchaClip = null; pedazos = []; descripcion = null; tamCancha = "";
}
let revisandoClips=false;
async function revisarClips() {
  if(!enSala||(ajustes.clips===false&&ajustes.repeticionGol===false)){if(clipActivo||codificador)apagarClips();actualizarRelojRepe();return;}
  if(document.hidden){actualizarRelojRepe();return;}
  if(revisandoClips)return;revisandoClips=true;try{await mirarCapa();}finally{revisandoClips=false;actualizarRelojRepe();}
  if (ajustes.modoCompetitivo===true||ajustes.modoEquipoLigero===true||capaGraba) { if (clipActivo) apagarClips(); return; }
  const cancha = ajustes.clips !== false && enSala ? canchaDelJuego() : null;
  if (cancha && clipActivo && cancha !== canchaClip) apagarClips();  // Haxball cambió la cancha: se graba la nueva
  if (cancha && !clipActivo) prenderClips(cancha);
  else if (!cancha && clipActivo && (!enSala || ajustes.clips === false)) apagarClips();  // también si lo apagan en Ajustes
}
setInterval(revisarClips, 2000);

// Tus teclas y macros (teclas.js; main.js manda la lista ya armada) se atienden acá, en el marco del juego: así las teclas del juego no tienen que
// pasar por el proceso principal de la app antes de llegar (eso metía delay en cada tecla).
window.addEventListener("keydown", (e) => {
  if (!e.isTrusted || e.metaKey) return;
  const tecla = (e.altKey ? "Alt+" : "") + e.code, mapa = ajustes.mapaTeclas || { F9: { a: "clip" }, F11: { a: "completa" } };
  let que = mapa[tecla];
  // La gran mayoría son controles de juego: si T3A no tiene un atajo,
  // no consultar DOM ni foco antes de que llegue al manejador nativo.
  if(!ajustes.ab?.respuestaOriginal&&!que&&tecla!=="KeyP")return;
  const t = e.target, escribe = !!t && (t.isContentEditable || (t.matches?.("input,textarea,select") && !/^(checkbox|radio|range|button)$/.test(t.type)));
  if (escribe && !(/^F\d/.test(tecla) && (que?.a === "clip" || que?.a === "completa"))) return;
  const enJuego = !!document.querySelector(".game-view");
  // si la pausa está en otra tecla, la P de Haxball no pausa más
  if (!que) { if (tecla !== "KeyP" || !enJuego || teclaDeHaxball("KeyP")) return; que = { a: "" }; }
  else if (!e.altKey && teclaDeHaxball(e.code)) return;  // la usás para jugar: gana Haxball
  if (!enJuego && que.a !== "clip" && que.a !== "completa" && que.a !== "ajustes") return;
  e.preventDefault(); e.stopImmediatePropagation();
  if (e.repeat && que.a !== "subir" && que.a !== "bajar") return;
  if (que.m) return mandarMacro(que.m);
  try { HACER[que.a]?.(); } catch { /* Haxball cambió ese botón */ }
}, true);
const teclaDe = (accion) => { const t = Object.entries(ajustes.mapaTeclas || {}).find(([, x]) => x.a === accion)?.[0]; return t ? t.replace("Alt+", "Alt + ").replace(/(Key|Digit)(?=.$)/, "") : ""; };
function teclaDeHaxball(codigo) {  // las de moverse y patear, como las tiene guardadas Haxball ahora
  try { const t = JSON.parse(localStorage.getItem("player_keys")); if (t && typeof t === "object") return Object.hasOwn(t, codigo); } catch { /* las de siempre */ }
  return /^(Arrow\w+|Key[WASDX]|Space|Control\w+|Shift\w+|Numpad0)$/.test(codigo);
}
const tocar = (hook) => { const b = document.querySelector(`.game-view [data-hook="${hook}"]`); b?.click(); return !!b; };
const HACER = {
  clip: () => ipcRenderer.send("atajo", "clip"), completa: () => ipcRenderer.send("atajo", "completa"),
  ajustes: () => ipcRenderer.send("abrir-panel-juego", "ajustes"),
  // la misma P de siempre: Haxball ya sabe si sos admin
  pausar: () => document.dispatchEvent(new KeyboardEvent("keydown", { key: "p", code: "KeyP", keyCode: 80, which: 80, bubbles: true, cancelable: true })),
  chat: () => document.querySelector('.game-view [class*="chatbox"] [data-hook="input"]')?.focus({ preventScroll: true }),
  mudo: () => tocar("sound-btn"), subir: () => cambiarVolumen(0.1), bajar: () => cambiarVolumen(-0.1), menu: () => tocar("menu"),
  minimapa: () => { const capa = { pisadas:false,sueloRasgado:true,...(ajustes.capa || {}), mini: !ajustes.capa?.mini }; ajustes.capa = capa; ponerCapa(); guardarAjuste({ capa }); },
  ping: () => mandarPing(document.querySelector(".stats-view")),
  salir: () => { if (!document.querySelector('.room-view [data-hook="leave-btn"]')) tocar("menu"); setTimeout(() => tocar("leave-btn"), 60); },
};
// El volumen se cambia moviendo la barrita del parlante de Haxball (así lo guarda y lo aplica él). Como está escondida hasta
// que le pasás el mouse, se le dice dónde está para ese clic.
function cambiarVolumen(paso) {
  webFrame.executeJavaScript(`(() => {
    const barra = document.querySelector('.game-view [data-hook="sound-slider"]'), fondo = document.querySelector('.game-view [data-hook="sound-bar-bg"]');
    if (!barra || !fondo) return null;
    const n = parseFloat(localStorage.getItem("sound_volume")), mudo = localStorage.getItem("sound_main") === "0", v = Number.isFinite(n) ? n : 1;
    const nuevo = Math.round(Math.min(1, Math.max(0, (mudo ? 0 : v) + ${Number(paso)})) * 20) / 20;
    fondo.getBoundingClientRect = () => ({ top: 0, height: 1000 });
    try { for (const [d, t] of [[barra, "mousedown"], [document, "mouseup"]]) d.dispatchEvent(new MouseEvent(t, { clientY: Math.round((1 - nuevo) * 1000), bubbles: t === "mouseup", cancelable: true })); }
    finally { delete fondo.getBoundingClientRect; }
    return nuevo;
  })()`).then((v) => { if (typeof v === "number") verVolumen(v); }).catch(() => {});
}
let volumenEsconder = 0;
function verVolumen(v) {
  let c = document.querySelector(".rv-volumen");
  if (!c) { c = document.createElement("div"); c.className = "rv-volumen"; c.setAttribute("role", "status"); c.innerHTML = "<span></span><i><b></b></i>"; avisosJuego().prepend(c); }
  c.querySelector("span").textContent = v ? `Volumen ${Math.round(v * 100)}%` : "Sin sonido"; c.querySelector("b").style.width = `${v * 100}%`;
  c.classList.add("va"); clearTimeout(volumenEsconder); volumenEsconder = setTimeout(() => c.classList.remove("va"), 1100);
}
document.addEventListener("wheel", (e) => {
  if (!e.target.closest?.('.game-view [data-hook="sound"]') || !e.deltaY) return;
  e.preventDefault(); e.stopPropagation(); cambiarVolumen(e.deltaY < 0 ? 0.05 : -0.05);
}, { capture: true, passive: false });
// Haxball echa por mandar muchos mensajes seguidos: como mucho uno cada 0,7 segundos y 4 cada 6
let macrosHechos = [];
function mandarMacro(texto) {
  const ahora = Date.now(); macrosHechos = macrosHechos.filter((x) => ahora - x < 6000);
  if (macrosHechos.length && ahora - macrosHechos.at(-1) < 700) return;
  if (macrosHechos.length >= 4) return cartelito("Muchos mensajes seguidos: esperá unos segundos");
  if (mandarAlChat(texto)) macrosHechos.push(ahora);
}

// los avisos y el volumen van en una columna debajo del marcador: antes tapaban el resultado
function avisosJuego() {
  let c = document.querySelector(".rv-avisos");
  if (!c) { c = document.createElement("div"); c.className = "rv-avisos"; document.body.append(c); }
  return c;
}
function cartelito(texto, boton) {
  if (!document.body) return;
  const d = document.createElement("div");
  d.textContent = texto;
  d.className = "rv-aviso";
  d.style.cssText = "pointer-events:none;" +
    "background:rgba(11,11,11,.88);color:#fff;font:600 15px 'Segoe UI',Arial,sans-serif;padding:9px 16px;border-radius:10px;" +
    "border-left:4px solid #a5121a;box-shadow:0 8px 24px rgba(0,0,0,.4);transition:opacity .3s;display:flex;align-items:center;gap:12px";
  if (boton) {  // un botón en el cartel (sólo el botón se puede tocar: el resto no tapa el juego)
    const b = document.createElement("button");
    b.textContent = boton.texto;
    b.style.cssText = "pointer-events:auto;cursor:pointer;border:0;border-radius:7px;background:#a5121a;color:#fff;font:700 13px 'Segoe UI',Arial,sans-serif;padding:5px 12px";
    b.addEventListener("click", () => { boton.accion(); d.remove(); });
    d.appendChild(b);
  }
  const col = avisosJuego(), otros = col.querySelectorAll(".rv-aviso"); if (otros.length > 2) otros[0].remove();  // tres como mucho
  col.append(d);
  setTimeout(() => { d.style.opacity = "0"; setTimeout(() => d.remove(), 400); }, boton ? 5000 : 2600);
}

const armarClip = (seg, antes = 0) => pedirCapa(`window.__RC.clip(${seg},${ajustes.clipCalidad === "1080x60" ? 60 : CLIP_FPS},${JSON.stringify({ alto: /^1080/.test(ajustes.clipCalidad) ? 1080 : 720, marcador: ajustes.clipMarcador !== false, antes })})`);
// el clip automático de cada gol: de 8 segundos antes a 3 después. Se arma cuando terminó la repetición, que usa el mismo dibujo
let golesEnClip = 0;
function clipDelGol(nuestro) {
  if (ajustes.modoCompetitivo===true||!capaGraba || ajustes.clips === false || !(ajustes.clipGol === "todos" || (ajustes.clipGol === "nuestros" && nuestro)) || golesEnClip > 2) return;
  const cuando = performance.now(); golesEnClip++;
  const probar = async () => {
    if(ajustes.modoCompetitivo===true){golesEnClip--;return;}
    const pasaron = (performance.now() - cuando) / 1000;
    if (REPE.jugando && pasaron < 12) return setTimeout(probar, 500);
    golesEnClip--;
    const antes = pasaron - 3, c = await armarClip(11, antes).catch(() => null);
    if (c?.ocupado) { if (pasaron < 18) { golesEnClip++; setTimeout(probar, 700); } return; }
    if (c) ipcRenderer.send("clip-datos", { ...c, gol: true });
  };
  setTimeout(probar, 6500);
}
ipcRenderer.on("clip", async () => {
  if(ajustes.modoEquipoLigero===true)return cartelito("Clips en pausa por el modo equipos modestos. Las RECS siguen disponibles.");
  if(ajustes.modoCompetitivo===true&&!capaGraba)return cartelito("Clips ligeros no disponibles; sal del modo competitivo para usar el respaldo de video.");
  if (capaGraba && ajustes.clips !== false) {
    if (!document.querySelector(".game-view")) return;
    cartelito("🎬 Armando el clip… podés seguir jugando");
    try {
      const c = await armarClip(clipSeg());
      if (c?.ocupado) return cartelito("Ya se está armando un clip");
      if (!c) return cartelito("Todavía no hay nada para el clip");
      ipcRenderer.send("clip-datos", c);
    } catch { cartelito("No pude armar el clip"); }
    return;
  }
  if (!codificador) return;  // este marco no está grabando (la app se lo pide a todos)
  try { await codificador.flush(); } catch (e) { return; }
  if (!pedazos.length || !descripcion) return cartelito("Todavía no hay nada para el clip");
  const fin = pedazos[pedazos.length - 1].ts;
  let desde = 0;
  for (let i = 0; i < pedazos.length; i++) if (pedazos[i].tipo === "key" && pedazos[i].ts <= fin - clipSeg() * 1e6) desde = i;
  const elegidos = pedazos.slice(desde);
  const base = elegidos[0].ts;
  ipcRenderer.send("clip-datos", { ancho: clipW, alto: clipH, descripcion,
    pedazos: elegidos.map((p) => ({ datos: p.datos, tipo: p.tipo, ts: p.ts - base, dur: p.dur })) });
  cartelito("🎬 Guardando el clip…");
});
ipcRenderer.on("clip-listo", (e, { ok, segundos }) => {
  if (!ok) return cartelito("No pude guardar el clip");
  cartelito(`🎬 Clip guardado (${segundos} s)`, { texto: "Ver", accion: () => ipcRenderer.send("ver-clips") });
});
