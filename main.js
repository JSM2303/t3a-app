// T3A app: el Haxball oficial adentro, con la interfaz de T3A alrededor
// (riel a la izquierda con paneles: Jugar, Gráficos y Ajustes).
// El juego en sí no se toca: las salas, el clic en tu nick y el cartel del medio para la SS quedan igual.
const { app, BaseWindow, BrowserWindow, WebContentsView, ipcMain, shell, dialog, nativeImage, nativeTheme, Notification, Tray, Menu, clipboard, safeStorage, screen, powerSaveBlocker } = require("electron");
const path = require("path");
const fs = require("fs");
const crypto = require("crypto");
const { crearVisorNativo } = require("./native-bridge.cjs");
const { crearPresentador } = require("./native-present.cjs");
const { Presencia, actividadDe } = require("./discord");

const HAXBALL = process.env.RIVERHAX_URL || "https://www.haxball.com/play";  // RIVERHAX_URL solo para probar
const BARRA = 56;  // la barra de T3A, arriba
const PAGINA = "";  // T3A: sin página todavía; poné la dirección acá para volver a activarla
// Los links que vienen de la sala (el chat, un cartel) se abren en el navegador solo si son páginas web: un link con
// otro esquema (file:, ms-settings:, un programa registrado) podría abrir cualquier cosa en la PC.
const abrirWeb = (url) => { if (/^https?:\/\//i.test(String(url || ""))) shell.openExternal(url); };
const { crearAcceso, APP_ID: DISCORD_APP, PERMISO: PERMISO_ACCESO } = require("./acceso");  // T3A: entrada por rol de Discord
const DATOS_CLUB = process.env.RIVERHAX_DATOS || "";  // partidos, resultados y noticias: pegá acá el «Enlace para la app» de T3A BOT
const HEADLESS = process.env.RIVERHAX_HEADLESS || "https://www.haxball.com/headless";  // la página oficial para hostear

// ---------- ajustes ----------
const AJUSTES_BASE = {
  discordPresencia: true, discordAppId: "", discordMostrarSala: false, discordUnirse: false,
  cacheCanchaCompleta:true,memoriaFluida:true,placaPotente:true,actualizacionesAutomaticas:true,prioridadVideo:"normal",pantallaActiva:false,medirDibujo:false,menuLigero:false,modoEquipoLigero:false,cacheCompacta:false,cacheEstadio:true,cacheCancha:true,franjasCercanas:false,materialCercanoOrigen:true,cacheArcosCercanos:false,zoomRueda:false,pasoZoom:20,calidadCancha:"alta",calidadArena:"alta",camaraCercanaRapida:true,protegerLatencia:true,priorizarRed:true, fuegosBienvenida: true, festejoGol: true, festejoVictoria: true, pirotecnia: true, escala: 1, fps: 5000,
  nickManual: "", marcarVos: true, salasRecientes: [], sinAnuncios: true,
  salasFavoritas: [], favoritasLista: [], perfiles: [], perfilActivo: "", limitesSala: "clasico", discordCuenta: null, fotosCancha: true, avisosPartido: true, clips: true, recAutomatica: true, arrancarConWindows: false, tema: "noche", silenciados: [],
  estadisticas:true,estadisticasAvanzadas:true,mvpPartido:true,repeticionCine:true,repeticionLenta:true,perfilCompetitivo:true,modoCompetitivo:false,camaraPanoramica:true,
  bienvenidaVista: false, novedadesVistas:"", panelGrande: false,
  atajosChat: [{ atajo: "/e", texto: "/extrapolation" }, { atajo: ";vt", texto: "VAMOS AGUJAS" }],
};

// ---------- sin anuncios: no se descargan (los de Haxball y los que meten otras redes) ----------
// Nunca se bloquea haxball.com ni el captcha de Google (google.com/recaptcha, gstatic.com): sin eso no se puede entrar a algunas salas.
const REDES_DE_ANUNCIOS = [
  "doubleclick.net", "googlesyndication.com", "googleadservices.com", "googletagservices.com", "adservice.google.com",
  "fundingchoicesmessages.google.com", "googletagmanager.com", "google-analytics.com", "2mdn.net",
  "amazon-adsystem.com", "adnxs.com", "pubmatic.com", "rubiconproject.com", "criteo.com", "criteo.net", "casalemedia.com",
  "openx.net", "adsrvr.org", "taboola.com", "outbrain.com", "moatads.com", "smartadserver.com", "adinplay.com",
  "venatus.com", "venatusmedia.com", "playwire.com", "media.net", "33across.com", "sharethrough.com", "teads.tv",
  "yieldmo.com", "indexww.com", "quantserve.com", "scorecardresearch.com", "adform.net", "lijit.com", "sovrn.com",
];
const FILTRO_ANUNCIOS = { urls: REDES_DE_ANUNCIOS.map((d) => `*://*.${d}/*`) };
const RUTA_AJUSTES = path.join(app.getPath("userData"), "ajustes.json");
let ajustes = { ...AJUSTES_BASE };
try { ajustes = { ...AJUSTES_BASE, ...JSON.parse(fs.readFileSync(RUTA_AJUSTES, "utf8")) }; } catch { /* primera vez */ }
// Perfil de publicación: conserva las rutas de Alpha 13 validadas en Windows.
const RENDIMIENTO_FIJO=Object.freeze({cacheCancha:true,cacheEstadio:true,franjasCercanas:false,materialCercanoOrigen:true,cacheArcosCercanos:false,medirDibujo:false});
Object.assign(ajustes,RENDIMIENTO_FIJO);
// Nuevo estadio de T3A de fábrica, respetando el diseño que se hubiera elegido.
ajustes.capa={arenaEstilo:"monumental",...(ajustes.capa||{})};
// Migración única de 0.2.8: el usuario prueba rasgado en lugar de pisadas.
const migradoRasgado=ajustes.t3aRasgado028!==true;
if(migradoRasgado){ajustes.capa={...ajustes.capa,pisadas:false,sueloRasgado:true};ajustes.t3aRasgado028=true;}
// Ya no hay límite de FPS: Chromium sin tope de cuadros (disable-frame-rate-limit + disable-gpu-vsync) hacía que las
// teclas llegaran con segundos de delay. La cancha se dibuja siempre a la par del monitor.
ajustes.atajosChat = (ajustes.atajosChat || []).map((a) => (a.atajo === ";vr" ? { atajo: ";vt", texto: "VAMOS AGUJAS" } : a));  // T3A
delete ajustes.fpsIlimitados; delete ajustes.preset; delete ajustes.fpsLimite;
// Más FPS que los del monitor: lo hace la capa de la cancha (capa_sala.js, `cuadro`), sin tocar el vsync de Chromium.
// El «Sin límite» experimental de antes (--disable-frame-rate-limit con D3D9) pasa a 240.
if (ajustes.fpsSinLimite) ajustes.fps = 240;
delete ajustes.fpsSinLimite;
if (![0, 120, 144, 165, 240, 360, 480, 1100, 5000].includes(ajustes.fps)) ajustes.fps = 0;
if (![1, 0.75, 0.5, 0.35, 0.25].includes(ajustes.escala)) ajustes.escala = 1;
if (!ajustes.t3aBaja) ajustes.t3aBaja = true; // Respetar el modo guardado; instalaciones nuevas usan el adaptativo.
// Lo recomienda la wiki del headless de Haxball: sin esto a algunos jugadores les cuesta conectarse a la sala que hostea la PC
app.commandLine.appendSwitch("disable-features", "WebRtcHideLocalIpsWithMdns");
const video = require("./video"), MARCA_CACHE=path.join(app.getPath("userData"),"limpiar-cache-grafica"), MARCA_VIDEO = path.join(app.getPath("userData"), "probando-video");
const gpuMigrada=video.prepararGpu(ajustes);
const graficaMigrada=ajustes.grafica!==video.graficaPublica(ajustes.grafica);
ajustes.grafica=video.graficaPublica(ajustes.grafica);
// Recuperación sin interfaz: arrancar una vez con --t3a-video-seguro.
const videoSeguro=process.argv.includes("--t3a-video-seguro");
if(videoSeguro){ajustes.grafica="auto";ajustes.placaPotente=false;ajustes.memoriaFluida=false;}
// A/B local, sólo al arrancar. No se guardan estas variables ni se envían a Discord.
const envAB=app.isPackaged?{}:process.env;
const ab=Object.freeze({
  entradaOriginal:envAB.T3A_AB_ENTRADA==="original",
  reloj: ["original","legacy"].includes(envAB.T3A_AB_RELOJ)?envAB.T3A_AB_RELOJ:"anclado",
  canvasOriginal:envAB.T3A_AB_CANVAS==="original",
  raw:envAB.T3A_AB_RAW==="1",
  presentador:envAB.T3A_AB_PRESENTADOR==="1",
  visualLigero:envAB.T3A_AB_CAPA==="ligera",
  fotosOriginal:envAB.T3A_AB_FOTOS==="original",
  timersLegacy:envAB.T3A_AB_TIMERS==="legacy",
  guardiaOff:envAB.T3A_AB_GUARDIA==="off",
  arcosOff:envAB.T3A_AB_ARCOS==="off",
  dibujoOriginal:envAB.T3A_AB_DIBUJO==="original",
  respuestaOriginal:envAB.T3A_AB_RESPUESTA==="original",
  colaEntrada:envAB.T3A_AB_COLA_ENTRADA==="1"&&envAB.T3A_AB_DIBUJO_INMEDIATO!=="1",
  // 0.3.8: mismo modo que probar_respuesta_4.bat, ahora predeterminado.
  dibujoInmediato:envAB.T3A_AB_DIBUJO_INMEDIATO==="1"||(envAB.T3A_AB_DIBUJO_INMEDIATO!=="0"&&envAB.T3A_AB_COLA_ENTRADA!=="1"),
  gpuAuto:envAB.T3A_AB_GPU==="auto"
});
const arranqueVideo = video.alArrancar({ ...ajustes, grafica: ab.gpuAuto?"auto":(ajustes.grafica || "auto"), placaPotente:!ab.gpuAuto&&ajustes.placaPotente }, MARCA_VIDEO);
if (arranqueVideo.volvio) { ajustes.grafica = "auto"; ajustes.placaPotente = false; ajustes.memoriaFluida=false; }
for (const i of arranqueVideo.interruptores) app.commandLine.appendSwitch(...i);
// Ajustes de sistema limitados a los procesos de esta app; no se toca la prioridad del resto de Windows.
let bloqueoPantalla=null, temporizadorPrioridad=null;
const prioridadPC=video.crearPrioridad(require("os"),()=>app.getAppMetrics());
function ponerRendimientoPC(){
  if(!app.isReady())return;
  try{
    if(ajustes.pantallaActiva===true && bloqueoPantalla===null)bloqueoPantalla=powerSaveBlocker.start("prevent-display-sleep");
    else if(ajustes.pantallaActiva!==true&&bloqueoPantalla!==null){powerSaveBlocker.stop(bloqueoPantalla);bloqueoPantalla=null;}
  }catch{}
  if(process.platform==="win32"){
    prioridadPC.aplicar(ajustes.prioridadVideo);
    if(temporizadorPrioridad!==null){clearInterval(temporizadorPrioridad);temporizadorPrioridad=null;}
    if(["superior","alta"].includes(ajustes.prioridadVideo)){temporizadorPrioridad=setInterval(()=>prioridadPC.aplicar(ajustes.prioridadVideo),5000);temporizadorPrioridad.unref?.();}
  }
}
let resultadoCache=null, fallosGpuD3D12=0, cerrandoVideo=false;
const videoAhora = { memoriaFluida:arranqueVideo.interruptores.some(i=>i[0]==="js-flags"), escala:ajustes.escala, grafica: ab.gpuAuto?"auto":(ajustes.grafica || "auto"), placaPotente: !ab.gpuAuto&&ajustes.placaPotente === true, ab };
const guardarAjustes = () => { try { fs.writeFileSync(RUTA_AJUSTES, JSON.stringify(ajustes, null, 2)); } catch { /* no es grave */ } };

let ventana = null, interfaz = null, juego = null, panelAbierto = false, pantallaCompleta = false, visorAbierto = false;
let enCancha = false;  // el juego avisa si estás dentro de una sala (la cancha) o en los menús
let bandeja = null;  // el escudo al lado del reloj (si T3A app arranca con Windows)
const RECURSO = (n) => path.join(__dirname, "recursos", n);
const entrenar = require("./entrenar");
const parchesJuego = require("./parches_juego");
const cantos = require("./cantos");
const camisetas = require("./camisetas"), colorTema = require("./color_tema"), teclas = require("./teclas"), mapas = require("./mapas");
const ajustesPerfil = require("./ajustes_perfil");
app.setAppUserModelId?.("app.t3a.haxball");  // sin esto Windows no muestra las notificaciones

// ---------- Discord: "Jugando T3A app" en tu perfil ----------
let estadoDiscord = "apagado";
const presencia = new Presencia((estado) => { estadoDiscord = estado; interfaz?.webContents.send("discord", estado); });
let partido = { enSala: false, nombre: "", desde: null, rojo: 0, azul: 0, equipo: null };
function actualizarPresencia() {
  if (!ventana) return presencia.poner(null);  // la ventana está cerrada (T3A app quedó en la bandeja)
  presencia.poner(actividadDe(partido, ajustes, PAGINA));
}
const configurarDiscord = () => { presencia.configurar(ajustes.discordAppId, ajustes.discordPresencia); actualizarPresencia(); };

const carpetaBase = () => path.join(app.getPath("documents"), "T3A app");  // ahí queda el diagnóstico

const esperar = (ms) => new Promise((r) => setTimeout(r, ms));

// ---------- ventana ----------
const limitesVistas = new WeakMap();
function colocarVista(vista, limites) {
  const anteriores=limitesVistas.get(vista);
  if(anteriores && ["x","y","width","height"].every(k=>anteriores[k]===limites[k]))return;
  vista.setBounds(limites);limitesVistas.set(vista,limites);
}
function vistaPartidoActual(){
  return !!(ventana&&!ventana.isDestroyed?.()&&ventana.isFocused()&&!ventana.isMinimized()&&enCancha&&!cartelAbierto&&!visorAbierto&&!panelAbierto&&!entrenar.activo());
}
function notificarVistaPartido(){aLosMarcos("t3a-vista-partido",vistaPartidoActual());}
function acomodar() {
  if (!ventana || ventana.isDestroyed?.() || !interfaz || !juego) return;  // cerrando la app: ya no hay nada que acomodar
  if(enCancha)entrenar.fondoInicio(null); // nunca simular el lobby detrás de una sala
  const [ancho, alto] = ventana.getContentSize();
  // en pantalla completa la barra se va sólo dentro de una sala (para ver la cancha entera); en la lista de salas
  // y los demás menús sigue, porque ahí sobra lugar
  const sinBarra = pantallaCompleta && enCancha && !entrenar.activo();
  const arriba = sinBarra ? 0 : BARRA;
  // con un panel, el visor o el cartel abiertos, la interfaz ocupa toda la ventana (afuera del panel es transparente
  // y tocarlo lo cierra); si no, sólo la barra de arriba.
  const todo = cartelAbierto || visorAbierto || panelAbierto;
  colocarVista(interfaz, todo ? { x: 0, y: 0, width: ancho, height: alto } : { x: 0, y: 0, width: sinBarra ? 0 : ancho, height: arriba });
  const zona = { x: 0, y: arriba, width: ancho, height: Math.max(0, alto - arriba) };
  // con la cancha de Entrenar abierta, ocupa el lugar de Haxball (Haxball queda atrás, sin tamaño)
  if (entrenar.activo()) { colocarVista(juego, { x: 0, y: arriba, width: 0, height: 0 }); entrenar.acomodar(zona); }
  else colocarVista(juego,zona);
  aLosMarcos("completa", pantallaCompleta);
  notificarVistaPartido();
  presentador.actualizar();rawMonitor.actualizar();
}
const esHaxball = (url) => { try { return /(^|\.)haxball\.com$/i.test(new URL(url).hostname) || url.startsWith(HAXBALL); } catch { return false; } };

function urlSala(texto) {
  const t = String(texto || "").trim();
  if (!t) return HAXBALL;
  // Los códigos públicos no tienen por qué medir entre 6 y 20 caracteres.
  if (/^[\w-]{1,128}$/.test(t)) return "https://www.haxball.com/play?c=" + encodeURIComponent(t);
  try {
    const u = new URL(/^(?:www\.)?haxball\.com\//i.test(t) ? "https://"+t : t);
    if (["http:","https:"].includes(u.protocol) && esHaxball(u.href)) {
      u.protocol="https:";
      const c=u.searchParams.get("c");
      if(c&&/^[\w-]{1,128}$/.test(c))return "https://www.haxball.com/play?c="+encodeURIComponent(c);
      if(!c && (u.pathname==="/play"||u.pathname==="/play/"))return u.href;
    }
  }catch{}
  return null;
}
function abrirSala(texto) {
  const url=urlSala(texto);
  if(!url) return Promise.reject(new Error("Código o enlace inválido."));
  return guardarRecAntesDeSalir().then(()=>juego.webContents.loadURL(url));
}
function anotarSala(url) {
  const codigo = String(url).match(/[?&]c=([\w-]+)/)?.[1];
  if (!codigo) return;
  ajustes.salasRecientes = [{ codigo, cuando: Date.now(), nombre: ajustes.salasRecientes.find((s) => s.codigo === codigo)?.nombre || "" },
                            ...ajustes.salasRecientes.filter((s) => s.codigo !== codigo)].slice(0, 10);
  guardarAjustes();
  interfaz?.webContents.send("ajustes", ajustes);
}
// Haxball muestra el nombre de la sala recién adentro: se le pone a la sala reciente (y a la favorita) para reconocerla
function nombrarSala(nombre) {
  const codigo = partido.codigo || juego?.webContents.getURL().match(/[?&]c=([\w-]+)/)?.[1];
  if (!codigo || !nombre) return;
  let cambio = false;
  for (const s of [...ajustes.salasRecientes, ...ajustes.salasFavoritas]) {
    if (s.codigo === codigo && s.nombre !== nombre) { s.nombre = nombre; cambio = true; }
  }
  if (cambio) { guardarAjustes(); interfaz?.webContents.send("ajustes", ajustes); }
}

// F9 y F11. En el juego los atiende su propio marco (preload-juego.js) y avisa por "atajo": el juego NO tiene
// before-input-event, porque con eso cada tecla pasaba primero por este proceso y llegaba con delay.
function atajo(tecla) {
  if (tecla === "clip" || tecla === "F9") return aLosMarcos("clip");
  // se le pregunta a la ventana si está en pantalla completa (con una variable propia se desincronizaba si salías con Esc
  // o desde Windows, y el F11 siguiente parecía no hacer nada)
  if ((tecla === "completa" || tecla === "F11") && ventana && !ventana.isDestroyed?.()) { pantallaCompleta = !ventana.isFullScreen(); ventana.setFullScreen(pantallaCompleta); acomodar(); }
}
function atajos(evento, tecla) {  // sólo en la barra y el panel de T3A (no en el juego)
  if (tecla.type !== "keyDown" || esperandoTecla || !/^F\d/.test(tecla.code) || tecla.alt) return;  // las otras se escriben
  const que = teclas.mapa(ajustes.teclas, [])[tecla.code]?.a;
  if (que !== "clip" && que !== "completa") return;
  evento.preventDefault();
  if (!tecla.isAutoRepeat) atajo(que);
}
let esperandoTecla = false;  // en Ajustes están eligiendo una tecla: F9 y F11 también se pueden elegir
ipcMain.on("esperando-tecla", (e, si) => { if (interfaz && e.sender === interfaz.webContents) esperandoTecla = !!si; });
// la barra de la sala (adentro de Haxball) abre los paneles de T3A
ipcMain.on("abrir-panel-juego", (e, nombre) => {
  if (e.sender !== juego?.webContents || !["perfiles", "ajustes", "jugar", "sala"].includes(nombre) || !interfaz) return;
  interfaz.webContents.send("abrir-panel", nombre);
});
ipcMain.on("atajo", (e, tecla) => { if (juego && e.sender === juego.webContents) atajo(String(tecla)); });

function aLosMarcos(canal, dato) {
  if (canal === "ajustes") dato = ajustesParaJuego();  // el juego vive en un iframe: hay que mandarle a cada marco
  if (!juego) return;
  for (const marco of juego.webContents.mainFrame.framesInSubtree) { try { marco.send(canal, dato); } catch { /* se fue */ } }
}

// «Sólo la red principal»: que Haxball no use los adaptadores de VPN, Hamachi, Radmin, máquinas virtuales, etc.
function ponerConexion() {
  if(partido.enSala)return; // aplicar sólo entre salas, no renegociar una conexión en juego
  try { juego?.webContents.setWebRTCIPHandlingPolicy(["principal","ipv4principal"].includes(ajustes.conexion) ? "default_public_interface_only" : "default"); }
  catch (e) { console.error("conexión:", e.message); }
}
function crearVentana() {
  if (!conAcceso) return mostrarPuerta();
  nativeTheme.themeSource = "dark";  // Windows dibuja la barra de arriba negra (no blanca ni del color de acento)
  const antes = video.dondeEstaba(ajustes.ventanaDonde, screen.getAllDisplays());
  ventana = new BaseWindow({ width: 1440, height: 860, ...(antes || {}), minWidth: 1000, minHeight: 620, backgroundColor: "#120304",
                             title: "T3A app", autoHideMenuBar: true,
                             icon: nativeImage.createFromPath(path.join(__dirname, "recursos", "icono.png")) });
  ventana.setMenu?.(null);
  if (ajustes.ventanaDonde?.maximizada) ventana.maximize();
  if (ajustes.abrirCompleta === true) { pantallaCompleta = true; ventana.setFullScreen(true); }
  // para abrir la próxima vez donde la dejaste
  let anotar = null;
  const donde = () => { clearTimeout(anotar); anotar = setTimeout(() => { if (!ventana || ventana.isDestroyed?.() || ventana.isFullScreen() || ventana.isMinimized()) return;
    ajustes.ventanaDonde = { ...ventana.getNormalBounds(), maximizada: ventana.isMaximized() }; guardarAjustes(); }, 800); };
  for (const q of ["resize", "move", "maximize", "unmaximize"]) ventana.on(q, donde);
  interfaz = new WebContentsView({ webPreferences: { preload: path.join(__dirname, "preload-interfaz.js"), contextIsolation: true, sandbox: true,
                                                     backgroundThrottling: false } });  // los fundidos siguen aunque la ventana quede atrás
  interfaz.setBackgroundColor("#00000000");
  juego = new WebContentsView({ webPreferences: { preload: path.join(__dirname, "preload-juego.js"), contextIsolation: true, sandbox: true,
                                                  nodeIntegrationInSubFrames: true, backgroundThrottling: false } });
  juego.webContents.setIgnoreMenuShortcuts?.(true); // Ctrl +/- son atajos de cancha, no del menú Chromium.
  ponerConexion();
  juego.setBackgroundColor("#120304");  // mientras carga Haxball se ve el negro de T3A, no un blanco
  ventana.contentView.addChildView(juego);
  ventana.contentView.addChildView(interfaz);
  interfaz.webContents.loadFile(path.join(__dirname, "interfaz.html"));
  interfaz.webContents.once("did-finish-load",()=>{ofrecerActualizacion();});
  vigilarDescargas(juego.webContents.session);
  // las mejoras de T3A adentro del juego (parches_juego.js): sólo toca game-min.js; todo lo demás pasa igual
  try { parchesJuego.instalar(juego.webContents.session, { activo: () => ajustes.parchesJuego !== false, suave: () => ajustes.capa?.patadaSuave !== false, ab }); }
  catch (e) { console.error("parches del juego:", e.message); }
  juego.webContents.session.webRequest.onBeforeRequest(FILTRO_ANUNCIOS, (detalle, responder) =>
    responder({ cancel: ajustes.sinAnuncios !== false }));
  juego.webContents.loadURL(HAXBALL);
  // Raw Input en modo prioridad: el helper espera una partida visible, sin paneles.
  // Si falta o falla, la entrada oficial sigue funcionando; no se inicia el presentador GPU.
  if(ab.presentador)presentador.abrir();
  else if(ab.raw)rawMonitor.abrir(true);
  acomodar();
  ventana.on("resize", acomodar);
  ventana.on("focus", () => {ventana?.flashFrame(false);notificarVistaPartido();});
  ventana.on("restore",notificarVistaPartido);
  ventana.on("blur",()=>{notificarVistaPartido();presentador.actualizar();rawMonitor.actualizar();});
  ventana.on("minimize",()=>{notificarVistaPartido();presentador.actualizar();rawMonitor.actualizar();});
  let cerrandoRec=false, cierreRecListo=false;
  ventana.on("close",e=>{
    if(cierreRecListo||!partido.enSala)return;
    e.preventDefault();if(cerrandoRec)return;cerrandoRec=true;
    guardarRecAntesDeSalir().catch(()=>{}).finally(()=>{cierreRecListo=true;ventana?.close();});
  });
  ventana.on("closed", () => {
    if(ventanaDx12&&!ventanaDx12.isDestroyed())ventanaDx12.destroy();
    visorNativo.cerrar();
    presentador.cerrar();rawMonitor.cerrar();
    // con BaseWindow, Electron no cierra solo lo de adentro: si no, Haxball seguiría en la sala de fondo
    try { entrenar.cerrar(); } catch { /* que el cierre nunca quede a medias */ }
    for (const vista of [juego, interfaz]) { try { vista?.webContents.close(); } catch { /* ya estaba cerrada */ } }
    ventana = interfaz = juego = null;
    cartelAbierto = panelAbierto = visorAbierto = enCancha = false;
    partido = { enSala: false, nombre: "", desde: null, rojo: 0, azul: 0, equipo: null };
    actualizarPresencia();
    if (!bandeja) app.quit();  // con «Arrancar con Windows» queda en la bandeja y sigue avisando de los partidos
  });
  ponerBarraDeTareas();

  const afuera = (url) => { if (!esHaxball(url)) { abrirWeb(url); return true; } return false; };
  juego.webContents.setWindowOpenHandler(({ url }) => { if (!afuera(url)) guardarRecAntesDeSalir().then(()=>juego?.webContents.loadURL(url)).catch(()=>{}); return { action: "deny" }; });
  juego.webContents.on("will-navigate", (e, url) => { if (afuera(url)) e.preventDefault(); });
  juego.webContents.on("did-navigate", (e, url) => { anotarSala(url); if (enCancha) { enCancha = false; acomodar(); } });
  juego.webContents.on("did-navigate-in-page", (e, url) => anotarSala(url));
  interfaz.webContents.setWindowOpenHandler(({ url }) => { abrirWeb(url); return { action: "deny" }; });
  interfaz.webContents.on("before-input-event", atajos);
  juego.webContents.on("page-title-updated", (e) => { e.preventDefault(); ventana.setTitle("T3A app"); });
}

// ---------- lo que piden la interfaz y el juego ----------
// el juego (Haxball) recibe los ajustes sin las claves de identidad de los perfiles: esas sólo las ve la interfaz de T3A
const kitsParaJuego = () => { const k = camisetas.paraCapa(ajustes.camisetas); if (!k) return null; const l = camisetas.limpiar(ajustes.camisetas); return { ...k, fondoRojo: camisetas.degrade(l.rojo), fondoAzul: camisetas.degrade(l.azul) }; };
const ajustesParaJuego = () => { const {pelFotoOrigen, pelFotoEncuadre, ...ajustesJuego}=ajustes; return ({ ...video.aplicarModoLigero(ajustesJuego), ab, acento: colorTema.acento(ajustes.colorTema), kits: kitsParaJuego(), mapaTeclas: teclas.mapa(ajustes.teclas, ajustes.macros), perfiles: (ajustes.perfiles || []).map(({ clave, ...resto }) => ({ ...resto, conClave: !!clave })) }); };
const esDelJuego = (e) => juego && e.sender === juego.webContents;
const competitivo = require("./competitivo").crearRegistro(path.join(app.getPath("userData"),"competitivo.json"));
ipcMain.handle("competitivo-leer",(e,id)=>{
  if(e.sender!==interfaz?.webContents)return null;
  const p=(ajustes.perfiles||[]).find(x=>x.id===id);
  return p?competitivo.leer(p.id):null;
});
ipcMain.handle("competitivo-fin",(e,d)=>{
  if(!esDelJuego(e)||!esHaxball(e.senderFrame?.url||"")||ajustes.perfilCompetitivo===false||ajustes.estadisticas===false)return {ok:false};
  const p=(ajustes.perfiles||[]).find(x=>x.id===ajustes.perfilActivo&&x.id===d?.perfil);
  if(!p)return {ok:false};
  const r=competitivo.registrar(p.id,p.nombre,d);
  if(r.ok)interfaz?.webContents.send("competitivo-actualizado",p.id);
  return r;
});
ipcMain.handle("ajustes", (e) => (esDelJuego(e) ? ajustesParaJuego() : { ...ajustes }));
const monitor = require("./monitor");
const consultarMonitor = monitor.crearMonitor(app,()=>video.detectarGpu(app));
ipcMain.handle("monitor-t3a",async(e,medirGpu)=>{
  const desdeJuego=esDelJuego(e)&&esHaxball(e.senderFrame?.url||"");
  if(!desdeJuego&&e.sender!==interfaz?.webContents)return null;
  let d=null;
  try{
    const marco=desdeJuego?e.senderFrame:marcosHaxball().find(f=>/\/game\.html/i.test(f.url));
    if(marco)d=await marco.executeJavaScript("window.__RC?.diagnostico()||null");
  }catch{}
  const s=await consultarMonitor(medirGpu===true&&!desdeJuego);
  return monitor.presentarPublico(d,{...s,rawT3A:rawMonitor.info()});
});
// Comparación guiada: no se cambia de backend o de prioridad durante un partido.
const ARCHIVO_PRUEBAS=path.join(app.getPath("userData"),"rendimiento-pruebas-032.json");
let pruebasRendimiento=[],pruebaActual=null;
try{const r=JSON.parse(fs.readFileSync(ARCHIVO_PRUEBAS,"utf8"));if(Array.isArray(r))pruebasRendimiento=r.slice(-24);}catch{}
const confPrueba=()=>({
  grafica:videoAhora.grafica,placaPotente:videoAhora.placaPotente,escala:videoAhora.escala,ab,revisionGpu:2,
  fps:ajustes.fps,prioridad:ajustes.prioridadVideo||"normal",competitivo:ajustes.modoCompetitivo===true,ligero:ajustes.modoEquipoLigero===true,
  protección:ajustes.protegerLatencia!==false,red:ajustes.priorizarRed!==false,cercana:ajustes.camaraCercanaRapida!==false,calidadCancha:ajustes.calidadCancha,calidadArena:ajustes.calidadArena,
  // Comparar efectos y resolución bajo las mismas condiciones.
  capa:require("crypto").createHash("sha256").update(JSON.stringify(ajustes.capa||{})).digest("hex").slice(0,16)
});
const listaPruebas=()=>({muestras:pruebasRendimiento,recomendacion:monitor.recomendarRendimiento(pruebasRendimiento.filter(m=>m.conf?.revisionGpu===2&&JSON.stringify(m.conf?.ab)===JSON.stringify(ab)))});
ipcMain.handle("prueba-rendimiento",async(e,accion)=>{
  if(app.isPackaged)return null;
  if(e.sender!==interfaz?.webContents)return null;
  const marco=marcosHaxball().find(f=>/\/game\.html/i.test(f.url));
  const llamar=a=>marco?.executeJavaScript("window.__RC?.pruebaRendimiento("+JSON.stringify(a)+")||null");
  try{
    if(accion==="borrar"){if(pruebaActual)await llamar("cancelar");pruebaActual=null;pruebasRendimiento=[];fs.writeFileSync(ARCHIVO_PRUEBAS,"[]");return {...listaPruebas(),estado:"borrado"};}
    if(accion==="iniciar"){
      if(!marco||!partido.enSala)return {...listaPruebas(),estado:"sin_sala"};
      if((!ab.gpuAuto&&(videoAhora.grafica!==(ajustes.grafica||"auto")||videoAhora.placaPotente!==(ajustes.placaPotente===true)))||videoAhora.escala!==ajustes.escala)return {...listaPruebas(),estado:"reiniciar"};
      const conf=confPrueba(),actual=await video.detectarGpu(app);
      if(actual?.software)return {...listaPruebas(),estado:"software"};
      if(video.esD3D12(videoAhora.grafica)){
        if(fallosGpuD3D12||!actual?.d3d12Confirmado)return {...listaPruebas(),estado:"d3d12_no_confirmado"};
        const confirmacion=await dialog.showMessageBox({type:"question",title:"Validar imagen D3D12",message:"¿La cancha, jugadores y menú se ven correctamente, sin zonas blancas ni parpadeos?",detail:"Los FPS no son comparables si el cliente no dibuja la escena completa.",buttons:["Cancelar prueba","Sí, se ve correctamente"],defaultId:0,cancelId:0});
        if(confirmacion.response!==1)return {...listaPruebas(),estado:"imagen_no_validada"};
        if(fallosGpuD3D12||marco!==marcosHaxball().find(f=>/\/game\.html/i.test(f.url))||JSON.stringify(confPrueba())!==JSON.stringify(conf))return {...listaPruebas(),estado:"invalidada"};
      }
      if(!actual?.renderer)return {...listaPruebas(),estado:"sin_gpu"};
      if(!await llamar("iniciar"))return {...listaPruebas(),estado:"sin_sala"};
      pruebaActual={conf,renderer:actual.renderer,skia:actual.skia,marco,sala:partido.desde,inicio:Date.now()};return {...listaPruebas(),estado:"midiendo"};
    }
    if(accion==="estado"&&pruebaActual){
      if(marco!==pruebaActual.marco||partido.desde!==pruebaActual.sala||JSON.stringify(confPrueba())!==JSON.stringify(pruebaActual.conf)||Date.now()-pruebaActual.inicio>300000){
        await llamar("cancelar");pruebaActual=null;return {...listaPruebas(),estado:"invalidada"};
      }
      const r=await llamar("estado");
      if(r?.estado==="lista"){
        const gpuFinal=await video.detectarGpu(app);
        if(video.esD3D12(pruebaActual.conf.grafica)&&(fallosGpuD3D12||!gpuFinal?.d3d12Confirmado)){pruebaActual=null;return {...listaPruebas(),estado:"d3d12_no_confirmado"};}
        const m={...r,conf:pruebaActual.conf,renderer:pruebaActual.renderer,skia:pruebaActual.skia,fecha:Date.now()};
        if(!monitor.recomendarRendimiento([m])){pruebaActual=null;return {...listaPruebas(),estado:"insuficiente"};}
        pruebasRendimiento=pruebasRendimiento.filter(x=>JSON.stringify(x.conf)!==JSON.stringify(m.conf)||x.renderer!==m.renderer).concat(m).slice(-24);
        pruebaActual=null;fs.writeFileSync(ARCHIVO_PRUEBAS,JSON.stringify(pruebasRendimiento,null,2));return {...listaPruebas(),estado:"lista"};
      }
      if(r?.estado!=="midiendo")pruebaActual=null;
      return {...listaPruebas(),...r};
    }
    return {...listaPruebas(),estado:"sin_prueba"};
  }catch{return {...listaPruebas(),estado:"error"};}
});
// Keyboard repeat is an optional Windows session setting; no polling or game-side work.
const {crearTeclado}=require("./teclado-windows.cjs");
const tecladoWindows=crearTeclado({
  ruta:()=>app.isPackaged?path.join(process.resourcesPath,"t3a-native","T3A-Teclado.exe"):path.join(__dirname,"native","build","Release","T3A-Teclado.exe"),
  archivo:path.join(app.getPath("userData"),"teclado-respaldo.json")
});
ipcMain.handle("teclado-windows",(e,accion,delay,repeat)=>{
  if(e.sender!==interfaz?.webContents||e.senderFrame!==interfaz.webContents.mainFrame||!panelAbierto)return {ok:false,mensaje:"Abre Ajustes para configurar el teclado."};
  if(accion==="estado")return tecladoWindows.estado();
  if(accion==="activar")return tecladoWindows.activar(delay,repeat);
  if(accion==="restaurar")return tecladoWindows.restaurar(false);
  if(accion==="restaurar-confirmado")return tecladoWindows.restaurar(true);
  return {ok:false,mensaje:"Acción desconocida."};
});
// El presentador usa WGC y copia GPU→GPU; no lee píxeles en Electron.
const opcionesPresentador={
  ruta:()=>app.isPackaged?path.join(process.resourcesPath,"t3a-native","T3A-Presentador-D3D11.exe"):path.join(__dirname,"native","build","Release","T3A-Presentador-D3D11.exe"),
  habilitado:()=>process.platform==="win32",
  fuente:()=>{
    if(!ventana||ventana.isDestroyed()||ventana.isMinimized()||!ventana.isFocused()||!juego||!enCancha||
       cartelAbierto||panelAbierto||visorAbierto||entrenar.activo()||juego.webContents.isDestroyed())return null;
    const b=limitesVistas.get(juego);
    if(!b||b.width<1||b.height<1)return null;
    const hwnd=ventana.getNativeWindowHandle();
    if(hwnd.length!==8)return null;
    return {hwnd:hwnd.readBigUInt64LE().toString(16)};
  }
};
const presentador=crearPresentador(opcionesPresentador);
const rawMonitor=crearPresentador({...opcionesPresentador,soloRaw:true,interval:250,pulso:()=>{
  // Route exclusively to T3A's game frame, never to the UI, chat or other sites.
  const marco=marcosHaxball().find(f=>/\/game\.html(?:[?#]|$)/i.test(f.url));
  if(marco&&!marco.detached)marco.send("t3a-prioridad-raw");
}});
ipcMain.handle("raw-t3a",(e,accion)=>{
  if(app.isPackaged)return {ok:false,mensaje:"Herramienta interna."};
  if(e.sender!==interfaz?.webContents)return {ok:false,mensaje:"Origen no autorizado."};
  if(accion==="abrir"||accion==="prioridad"){presentador.cerrar();return rawMonitor.abrir(accion==="prioridad");}
  if(accion==="cerrar")return rawMonitor.cerrar();
  return rawMonitor.info();
});
ipcMain.handle("presentador-t3a",(e,accion)=>{
  if(app.isPackaged)return {ok:false,mensaje:"Herramienta interna."};
  if(e.sender!==interfaz?.webContents)return {ok:false,mensaje:"Origen no autorizado."};
  if(accion==="abrir"){visorNativo.cerrar();rawMonitor.cerrar();return presentador.abrir();}
  if(accion==="cerrar")return presentador.cerrar();
  return presentador.info();
});
// Visor local opcional: el cliente oficial sigue visible y recibe sus teclas normalmente.
const visorNativo = crearVisorNativo({
  ruta: () => app.isPackaged ? path.join(process.resourcesPath,"t3a-native","T3A-Visor-D3D11.exe") : path.join(__dirname,"native","build","Release","T3A-Visor-D3D11.exe"),
  habilitado: () => process.platform==="win32",
  // La lectura proviene de la grabación ya existente de T3A; no busca variables internas nuevas.
  leer: async () => {
    if(!juego||!enCancha||entrenar.activo())return null;
    for(const marco of marcosHaxball()){
      let v=null;
      try{v=await marco.executeJavaScript("window.__RC?.vistaNativa?.() ?? null");}catch{}
      if(v)return v;
    }
    return null;
  }
});
ipcMain.handle("visor-nativo-t3a",(e,accion)=>{
  if(app.isPackaged)return {ok:false,mensaje:"Herramienta interna."};
  if(e.sender!==interfaz?.webContents)return {ok:false,mensaje:"Origen no autorizado."};
  if(accion!=="cerrar")presentador.cerrar();
  return accion==="cerrar"?visorNativo.cerrar():visorNativo.abrir();
});
ipcMain.handle("video-ahora", async (e) => {
  const autorizado=e.sender===interfaz?.webContents&&e.senderFrame===interfaz.webContents.mainFrame;
  const gpu=autorizado?await video.detectarGpu(app):null;
  let hardware=null;
  if(autorizado){
    try{const pantalla=ventana&&!ventana.isDestroyed()?screen.getDisplayMatching(ventana.getBounds()):screen.getPrimaryDisplay();
      hardware=video.detectarHardware(require("os"),pantalla,gpu);
    }catch{hardware=video.detectarHardware(require("os"),null,gpu);}
  }
  return {...videoAhora,volvio:arranqueVideo.volvio||videoSeguro,resultadoCache,fallosGpuD3D12,gpu,hardware,windows:process.platform==="win32"};
});
// Ventana desechable e independiente: sin preload, sin cookies/perfiles T3A, sin protocolo parcheado.
// No sustituye ni altera la sesión de juego; diagnóstico visual, no comparativa de rendimiento.
let ventanaDx12=null;
ipcMain.handle("diagnostico-dx12",async(e,modo)=>{
  if(app.isPackaged)return {ok:false,mensaje:"Herramienta interna."};
  if(e.sender!==interfaz?.webContents||e.senderFrame!==interfaz.webContents.mainFrame||!["canvas","limpio"].includes(modo))return {ok:false,mensaje:"Acción no autorizada."};
  if(partido.enSala||enCancha||ventanaSala||entrenar.activo())return {ok:false,mensaje:"Sal de la sala o de Entrenar antes de abrir la prueba."};
  if(ventanaDx12&&!ventanaDx12.isDestroyed())ventanaDx12.destroy();
  const v=new BrowserWindow({width:960,height:680,minWidth:700,minHeight:500,parent:ventana||undefined,
    title:modo==="canvas"?"T3A · Diagnóstico Canvas":"T3A · HaxBall limpio (diagnóstico)",backgroundColor:"#101824",
    autoHideMenuBar:true,webPreferences:{partition:"t3a-gpu-test-"+crypto.randomUUID(),contextIsolation:true,sandbox:true,nodeIntegration:false,backgroundThrottling:true}});
  ventanaDx12=v;v.setMenu(null);
  v.on("closed",()=>{if(ventanaDx12===v)ventanaDx12=null;});
  v.webContents.setWindowOpenHandler(()=>({action:"deny"}));
  v.webContents.session.setPermissionRequestHandler((_c,_p,cb)=>cb(false));
  v.webContents.session.setPermissionCheckHandler(()=>false);
  const oficial="https://www.haxball.com/play";
  const esOficial=url=>{try{const u=new URL(url);return u.protocol==="https:"&&(u.hostname==="haxball.com"||u.hostname.endsWith(".haxball.com"));}catch{return false;}};
  v.webContents.on("will-navigate",(ev,url)=>{if(modo!=="limpio"||!esOficial(url))ev.preventDefault();});
  v.webContents.on("will-redirect",(ev,url)=>{if(modo!=="limpio"||!esOficial(url))ev.preventDefault();});
  try{
    await v.loadURL(modo==="canvas"?"data:text/html;charset=UTF-8,"+encodeURIComponent(video.htmlPruebaCanvas()):oficial);
    return {ok:true};
  }catch{if(!v.isDestroyed())v.destroy();return {ok:false,mensaje:"No se pudo abrir la prueba gráfica."};}
});
ipcMain.handle("abrir-graficos-windows",e=>e.sender===interfaz?.webContents&&process.platform==="win32"?shell.openExternal("ms-settings:display-advancedgraphics").then(()=>true).catch(()=>false):false);
ipcMain.handle("limpiar-cache-video",async(e)=>{
  if(e.sender!==interfaz?.webContents)return {ok:false};
  const r=await dialog.showMessageBox({type:"warning",title:"Limpiar caché gráfica de T3A",message:"T3A se reiniciará y saldrás de la sala actual.",detail:"Sólo se borrarán las cachés gráficas propias de T3A. Tus perfiles, configuración y grabaciones se conservan.",buttons:["Cancelar","Limpiar y reiniciar"],defaultId:0,cancelId:0});
  if(r.response!==1)return {ok:false};
  try{fs.writeFileSync(MARCA_CACHE,"1");video.anduvo(MARCA_VIDEO);app.relaunch({args:process.argv.slice(1).filter(a=>a!=="--t3a-video-seguro")});app.exit(0);return {ok:true};}catch{return {ok:false,mensaje:"No se pudo preparar la limpieza."};}
});
ipcMain.handle("reiniciar-app", () => { video.anduvo(MARCA_VIDEO); app.relaunch({args:process.argv.slice(1).filter(a=>a!=="--t3a-video-seguro")}); app.exit(0); });
ipcMain.on("t3a-vista-partido-ya",e=>{e.returnValue=!!(esDelJuego(e)&&vistaPartidoActual());});
ipcMain.on("ajustes-ya", (e) => { e.returnValue = ajustesParaJuego(); });  // el juego, antes de que arranque Haxball
ipcMain.handle("version", () => app.getVersion());
ipcMain.handle("novedades",e=>e.sender===interfaz?.webContents?require("./novedades").obtenerNovedades(app.getVersion()):null);
// modo Entrenar: partido contra la IA de T3A en una ventana aparte, con el nick y el avatar del perfil activo
function visualCancha() {
    const {CAPA_BASE}=require("./capa_sala"),{ESTADIO_BASE}=require("./estadio");
    const v={...CAPA_BASE,...ESTADIO_BASE,...ajustes.capa,calidadCancha:ajustes.calidadCancha,calidadArena:ajustes.calidadArena,
      cacheCompacta:ajustes.cacheCompacta===true,cacheEstadio:ajustes.cacheEstadio!==false,cacheCancha:ajustes.cacheCancha!==false,franjasCercanas:ajustes.franjasCercanas===true,materialCercanoOrigen:ajustes.materialCercanoOrigen!==false,camaraCercanaRapida:ajustes.camaraCercanaRapida!==false,cacheArcosCercanos:ajustes.cacheArcosCercanos===true, escala:ajustes.escala, modoCompetitivo:ajustes.modoCompetitivo===true, pasoZoom:ajustes.pasoZoom, zoomRueda:ajustes.zoomRueda===true,
      fuegosBienvenida:ajustes.fuegosBienvenida!==false,pirotecnia:ajustes.pirotecnia!==false,marcarVos:ajustes.marcarVos!==false,camisetasEntreno:camisetas.limpiar(ajustes.camisetas)};
    // Only visual options are used in the offline exercise. No profile credentials are sent.
    if(v.modoCompetitivo)Object.assign(v,{arenaT3A:false,estadio:"no",redT3A:false,sombraFichas:false,relieveFichas:false,pisadas:false,sueloRasgado:false,genteT3A:false,pastoRealista:false,pisoFutsal:"no",fuegosBienvenida:false,pirotecnia:false,camisetasEntreno:null,escala:Math.min(.75,Number(v.escala)||1)});
    if(ajustes.modoEquipoLigero===true)Object.assign(v,video.VISUAL_LIGERO,{calidadCancha:"baja",calidadArena:"baja",cacheCompacta:true,escala:Math.min(.5,Number(v.escala)||1)});
    return v;
}
entrenar.registrar({
  visual: visualCancha,
  mapas: () => misMapas,
  atajo: (tecla) => atajo(tecla),
  ventana: () => ventana,
  alCambiar: () => { acomodar(); },  // al abrir o cerrar la cancha de Entrenar, Haxball se esconde o vuelve
  perfil: () => {
    const p = (ajustes.perfiles || []).find((x) => x.id === ajustes.perfilActivo);
    return p ? { id: p.id, nombre: p.nombre, avatar: p.avatar } : {};
  },
  // las teclas, la extrapolación y los sonidos que tenés en Haxball (si Haxball no cargó todavía, los de siempre)
  haxball: async () => {
    const marco = marcosHaxball()[0];
    const crudos = marco ? await marco.executeJavaScript(`(() => { const o = {}; for (const k of ${JSON.stringify(ajustesHaxball.CLAVES)}) o[k] = localStorage.getItem(k); return o; })()`).catch(() => null) : null;
    const v = ajustesHaxball.leer(crudos || {});
    return { teclas: v.player_keys, extrapolacion: v.extrapolation, sonido: { volumen: v.sound_volume, juego: v.sound_main, hinchada: v.sound_crowd } };
  },
  // las imágenes y los sonidos de Haxball, de la misma carpeta de haxball.com de donde los carga el juego
  archivosHaxball: () => archivosHaxball(),
});
ipcMain.on("riel-ya", (e) => { e.returnValue = 0; });  // con la barra arriba, los menús de Haxball ya quedan al medio
ipcMain.on("completa-ya", (e) => { e.returnValue = pantallaCompleta; });
ipcMain.on("en-cancha", (e, si) => {
  if (!juego || e.sender !== juego.webContents) return;
  si = !!si;
  if (si === enCancha) return;
  enCancha = si;
  actualizadorT3A?.tick();
  if (ventana && interfaz) acomodar();
});
let logoRiver = null;  // el logo de T3A app para la pantalla de inicio de Haxball
ipcMain.on("logo-river", (e) => {
  if (logoRiver === null) { try { logoRiver = "data:image/png;base64," + fs.readFileSync(RECURSO("logo.png")).toString("base64"); } catch { logoRiver = ""; } }
  e.returnValue = logoRiver;
});
let fuentesRiver = null;  // las letras de T3A app para el tema de Haxball (se leen una vez)
ipcMain.on("fuentes-river", (e) => {
  if (!fuentesRiver) {
    fuentesRiver = {};
    for (const peso of [600, 800]) {
      try { fuentesRiver[peso] = fs.readFileSync(RECURSO(`BarlowCondensed-${peso}.ttf`)).toString("base64"); } catch { /* sin esa letra */ }
    }
  }
  e.returnValue = fuentesRiver;
});
ipcMain.handle("guardar-ajustes", (e, cambios) => {
  Object.assign(ajustes, cambios, RENDIMIENTO_FIJO);
  ajustes.grafica=video.graficaPublica(ajustes.grafica);
  if(pruebaActual&&JSON.stringify(confPrueba())!==JSON.stringify(pruebaActual.conf)){const f=pruebaActual.marco;pruebaActual=null;try{f?.executeJavaScript('window.__RC?.pruebaRendimiento("cancelar")').catch(()=>{});}catch{}}
  if("prioridadVideo" in cambios || "pantallaActiva" in cambios)ponerRendimientoPC();
  if("actualizacionesAutomaticas" in cambios){actualizadorT3A?.tick();if(ajustes.actualizacionesAutomaticas!==false)buscarActualizaciones();}
  guardarAjustes();
  if (["discordPresencia", "discordAppId", "discordMostrarSala", "discordUnirse"].some((k) => k in cambios)) configurarDiscord();
  if ("arrancarConWindows" in cambios) ponerArranque();
  if ("conexion" in cambios) ponerConexion();
  if ("teclas" in cambios) ajustes.teclas = teclas.limpiarTeclas(ajustes.teclas);
  if ("macros" in cambios) ajustes.macros = teclas.limpiarMacros(ajustes.macros);
  if ("camisetas" in cambios) ajustes.camisetas = camisetas.limpiar(ajustes.camisetas);
  if ("cantos" in cambios) { ajustes.cantos = cantos.limpiar(ajustes.cantos); if (!ajustes.cantos.partido && !ajustes.cantos.gol) callar(); }
  aLosMarcos("ajustes", ajustesParaJuego());
  if (esDelJuego(e)) interfaz?.webContents.send("ajustes", ajustes);  // que el panel no se quede con lo viejo y lo pise
  return esDelJuego(e) ? ajustesParaJuego() : { ...ajustes };
});
ipcMain.handle("abrir-carpeta", () => { fs.mkdirSync(carpetaBase(), { recursive: true }); return shell.openPath(carpetaBase()); });
ipcMain.handle("sala", async (e, texto) => {
  if((e.sender!==interfaz?.webContents && !esDelJuego(e)) || !juego || juego.webContents.isDestroyed())return {ok:false,mensaje:"El juego no está disponible."};
  if(!urlSala(texto))return {ok:false,mensaje:"El código o enlace de la sala no es válido."};
  try{
    entrenar.cerrar();
    await abrirSala(texto);
    interfaz?.webContents.send("cerrar-inicio");
    if(!panelAbierto&&!visorAbierto&&!cartelAbierto)juego.webContents.focus();
    return {ok:true};
  }catch(err){
    console.warn("T3A: no pude abrir la sala:",err?.code||err?.message);
    return {ok:false,mensaje:"No pude abrir la sala. Actualizá la lista o revisá tu conexión e intentá otra vez."};
  }
});
// La lista principal ya existe en Haxball y usa la presentación propia de T3A.
let abriendoListaPrincipal=false;
ipcMain.handle("lista-salas-principal", async e=>{
  if(e.sender!==interfaz?.webContents||!juego||juego.webContents.isDestroyed())return {ok:false,mensaje:"El juego no está disponible."};
  if(abriendoListaPrincipal)return {ok:false,cancelado:true};
  abriendoListaPrincipal=true;
  try{
    if(partido.enSala||enCancha){
      const r=await dialog.showMessageBox(ventana,{type:"question",title:"Abrir lista de salas",message:"¿Salir de la sala actual para buscar otra?",detail:"Se guardará la grabación automática antes de salir.",buttons:["Salir y buscar sala","Cancelar"],defaultId:1,cancelId:1,noLink:true});
      if(r.response!==0)return {ok:false,cancelado:true};
      await abrirSala("");
    }else{
      // Si la lista ya está abierta, conservar su selección, filtros y favoritos.
      const lista=await Promise.all(marcosHaxball().map(f=>f.executeJavaScript('!!document.querySelector(".roomlist-view")?.getClientRects().length').catch(()=>false)));
      if(!lista.some(Boolean))await abrirSala("");
    }
    entrenar.cerrar();
    interfaz?.webContents.send("cerrar-inicio");
    return {ok:true};
  }catch{return {ok:false,mensaje:"No se pudo abrir la lista de salas. Intentá nuevamente."};}
  finally{abriendoListaPrincipal=false;}
});
ipcMain.handle("panel", (e, abierto) => {
  if (e.sender !== interfaz?.webContents) return;
  panelAbierto = !!abierto; acomodar();
  if (panelAbierto) interfaz.webContents.focus();
  else if (!visorAbierto && !cartelAbierto) entrenar.activo() ? entrenar.enfocar() : juego?.webContents.focus();
});
ipcMain.handle("enfocar-juego", () => juego.webContents.focus());
ipcMain.handle("pagina-club", () => PAGINA && shell.openExternal(PAGINA));
ipcMain.handle("estado-discord", () => estadoDiscord);
ipcMain.handle("proximo-partido", async () => {
  await traerProximos();
  return proximos.find((p) => p.ts * 1000 > Date.now() - 3 * 3600 * 1000) || null;
});
// el server de Discord como se ve en las invitaciones (ícono, nombre, descripción, en línea y miembros): lo da la
// API pública de invitaciones de Discord, sin bot ni clave. Se pide como mucho cada 10 minutos.
let servidorDiscord = null, servidorPedido = 0;
async function traerServidor(invitacion) {
  const codigo = String(invitacion || "").match(/(?:discord\.gg|discord\.com\/invite)\/([\w-]+)/i)?.[1];
  if (!codigo) return null;
  if (servidorDiscord && Date.now() - servidorPedido < 10 * 60 * 1000) return servidorDiscord;
  servidorPedido = Date.now();
  try {
    const r = await fetch(`https://discord.com/api/v10/invites/${encodeURIComponent(codigo)}?with_counts=true`, { cache: "no-store" });
    if (!r.ok) return servidorDiscord;
    const d = await r.json();
    const g = d.guild || {};
    servidorDiscord = {
      nombre: g.name || null, descripcion: g.description || null,
      icono: g.id && g.icon ? `https://cdn.discordapp.com/icons/${g.id}/${g.icon}.${g.icon.startsWith("a_") ? "gif" : "png"}?size=128` : null,
      enLinea: d.approximate_presence_count ?? null, miembros: d.approximate_member_count ?? null,
    };
  } catch { /* sin internet: queda lo de antes */ }
  return servidorDiscord;
}

// ---------- noticias: las de T3A (Google Noticias, sin clave) y las del club (#noticias, vía T3A BOT) ----------
// De las de T3A sólo se muestran el título, el medio y la hora; al tocarla se abre la nota en el navegador.
const RSS_RIVER = "https://news.google.com/rss/search?q=%22River+Plate%22+when:7d&hl=es-419&gl=AR&ceid=AR:es-419";
let noticiasRiver = [], noticiasPedidas = 0;
const entidades = (t) => String(t || "").replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
  .replace(/&#(\d+);/g, (x, n) => String.fromCodePoint(Number(n))).replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'")
  .replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&").trim();
function leerRss(xml) {
  const items = [];
  for (const [, item] of String(xml).matchAll(/<item>([\s\S]*?)<\/item>/g)) {
    const campo = (n) => entidades(item.match(new RegExp(`<${n}[^>]*>([\\s\\S]*?)</${n}>`))?.[1]);
    const medio = campo("source");
    let titulo = campo("title");
    if (medio && titulo.endsWith(` - ${medio}`)) titulo = titulo.slice(0, -(medio.length + 3));  // Google le suma « - Medio»
    const link = campo("link"), ts = Date.parse(campo("pubDate"));
    if (titulo && /^https:\/\//.test(link)) items.push({ titulo, medio, link, ts: Number.isFinite(ts) ? Math.round(ts / 1000) : null });
  }
  return items.sort((a, b) => (b.ts || 0) - (a.ts || 0)).slice(0, 20);
}
async function traerNoticiasRiver() {
  return [];  // T3A: sin noticias de T3A
  if (Date.now() - noticiasPedidas < 15 * 60 * 1000 && noticiasRiver.length) return noticiasRiver;
  noticiasPedidas = Date.now();
  try {
    const r = await fetch(RSS_RIVER, { headers: { "Accept-Language": "es-AR,es;q=0.9" } });
    if (r.ok) { const lista = leerRss(await r.text()); if (lista.length) noticiasRiver = lista; }
  } catch { /* sin internet: quedan las de antes */ }
  return noticiasRiver;
}
ipcMain.handle("noticias", async () => {
  const [river] = await Promise.all([traerNoticiasRiver(), traerProximos()]);
  return { river, club: (datosClub?.noticias || []).map(({ texto, ts, autor, link, imagen }) => ({ texto, ts, autor, link, imagen })) };
});
ipcMain.handle("abrir-noticia", (e, url) => {
  // sólo notas de Google Noticias o mensajes del Discord del club
  if (/^https:\/\/(news\.google\.com|discord\.com)\//i.test(String(url || ""))) shell.openExternal(url);
});

// para la columna de T3A al lado de la lista de salas: lo mismo que muestra la página del club
ipcMain.handle("club-resumen", async () => {
  await traerProximos();
  if (!datosClub) return null;
  const d = datosClub;
  const servidor = await traerServidor(d.invitacion);
  return {
    servidor,
    proximo: proximos.find((p) => p.ts * 1000 > Date.now() - 3 * 3600 * 1000) || null,
    resultados: (d.resultados || []).slice(0, 5).map((r) => ({ gf: r.gf, gc: r.gc, rival: r.rival, ts: r.ts })),
    record: d.record || null, invitacion: d.invitacion || null, miembros: d.discord?.miembros || null,
  };
});
ipcMain.handle("abrir-discord", () => {
  const link = datosClub?.invitacion;
  if (link && /^https:\/\/(discord\.gg|discord\.com\/invite)\//i.test(link)) shell.openExternal(link);
});
ipcMain.handle("favorita", (e, codigo) => {
  const ya = ajustes.salasFavoritas.some((s) => s.codigo === codigo);
  if (ya) ajustes.salasFavoritas = ajustes.salasFavoritas.filter((s) => s.codigo !== codigo);
  else {
    const reciente = ajustes.salasRecientes.find((s) => s.codigo === codigo);
    ajustes.salasFavoritas = [...ajustes.salasFavoritas, { codigo, nombre: reciente?.nombre || "" }].slice(0, 20);
  }
  guardarAjustes();
  return ajustes;
});
ipcMain.handle("auth", (e, accion) => manejarAuth(accion));
ipcMain.handle("probar-festejo", (e, tipo) => aLosMarcos("festejo", { tipo }));
ipcMain.handle("diagnostico", async (e) => {
  if(app.isPackaged||e.sender!==interfaz?.webContents)return null;
  // Guarda cómo arma Haxball la pantalla (HTML) y qué dibuja en la cancha durante unos segundos.
  // Con eso se puede cambiar la cara de las pantallas de Haxball y hacer pelotas, avatar con imagen, estadio y palo.
  const partes = [`<!-- T3A app · diagnóstico · ${new Date().toISOString()} -->`];
  for (const marco of juego.webContents.mainFrame.framesInSubtree) {
    try { partes.push(`<!-- MARCO ${marco.url} -->\n` + await marco.executeJavaScript("document.documentElement.outerHTML.slice(0, 400000)")); }
    catch (err) { partes.push(`<!-- MARCO ${marco.url}: ${err} -->`); }
    try { partes.push(`<!-- DIBUJO ${marco.url} -->\n` + await marco.executeJavaScript(GRABADOR, true)); }
    catch (err) { partes.push(`<!-- DIBUJO ${marco.url}: ${err} -->`); }
  }
  const archivo = path.join(carpetaBase(), "diagnostico.html");
  fs.mkdirSync(carpetaBase(), { recursive: true });
  fs.writeFileSync(archivo, partes.join("\n\n"));
  shell.showItemInFolder(archivo);
  return archivo;
});
// ---------- los cantos de la hinchada (cantos.js) ----------
let ultimoCanto = "", cantosDe = { carpeta: null, lista: [], cuando: 0 };
function listaCantos() {
  const { carpeta } = cantos.limpiar(ajustes.cantos);
  if (cantosDe.carpeta !== carpeta || Date.now() - cantosDe.cuando > 60000) cantosDe = { carpeta, lista: cantos.listar(carpeta), cuando: Date.now() };
  return cantosDe.lista;
}
function cantar(motivo) {
  const c = cantos.limpiar(ajustes.cantos);
  if (!c[motivo]) return;
  const x = cantos.elegir(listaCantos(), c.apagados, ultimoCanto);
  if (!x) return;
  ultimoCanto = x.archivo;
  interfaz?.webContents.send("canto", { motivo, url: x.url, nombre: x.nombre, volumen: c.volumen, segundos: motivo === "gol" ? c.segundos : 0 });
}
const callar = () => interfaz?.webContents.send("canto", { motivo: "nada" });
ipcMain.handle("cantos", () => { cantosDe.cuando = 0; const c = cantos.limpiar(ajustes.cantos); return { ...c, lista: listaCantos().map(({ nombre, archivo, url }) => ({ nombre, archivo, url })) }; });
ipcMain.handle("cantos-carpeta", async () => {
  const r = await dialog.showOpenDialog(ventana, { title: "¿Dónde están tus cantos?", defaultPath: cantos.limpiar(ajustes.cantos).carpeta || app.getPath("music"), properties: ["openDirectory"] });
  if (!r.canceled && r.filePaths[0]) { ajustes.cantos = { ...cantos.limpiar(ajustes.cantos), carpeta: r.filePaths[0], apagados: [] }; guardarAjustes(); }
  return true;
});
ipcMain.on("canto-termino", () => { if (partido.enSala) cantar("partido"); });  // el que sigue, mientras estés en la sala

ipcMain.on("juego", (e, evento) => {
  if (process.env.RIVERHAX_DEBUG) console.log("[juego]", JSON.stringify(evento));
  interfaz?.webContents.send("juego", evento);
  if (evento.tipo === "silenciar") return silenciar(evento.nick, evento.quitar);
  if (evento.tipo === "sala" || evento.tipo === "nombre") nombrarSala(evento.nombre);
  if (evento.tipo === "gol" && evento.nuestro) cantar("gol");
  if (evento.tipo === "sala") cantar("partido");
  if (evento.tipo === "salir") callar();
  if (evento.tipo === "empezo") {  // arrancó el partido y estás en otra ventana
    if (!ventana || ventana.isFocused() || !evento.equipo) return;
    if (ajustes.alEmpezar === "parpadea") ventana.flashFrame(true);
    else if (ajustes.alEmpezar === "frente") { if (ventana.isMinimized()) ventana.restore(); ventana.show(); ventana.focus(); juego.webContents.focus(); }
    return;
  }
  if (evento.tipo === "sala") {autoRecExterna=null;recMetaLocal=null;partido = { enSala: true, codigo: null, nombre: evento.nombre || "", desde: Date.now(), rojo: 0, azul: 0, equipo: partido.equipo };actualizadorT3A?.tick();}
  else if (evento.tipo === "salir") {
    autoRecExterna=null;recMetaLocal=null;
    partido = { enSala: false, nombre: "", desde: null, rojo: 0, azul: 0, equipo: null };
    ponerConexion();
    setTimeout(()=>{actualizadorT3A?.tick();buscarActualizaciones();void traerProximos();},1500);
  }
  else if (evento.tipo === "marcador") Object.assign(partido, { rojo: evento.rojo, azul: evento.azul, equipo: evento.equipo || partido.equipo });
  else if (evento.tipo === "equipo") partido.equipo = evento.equipo;
  else if (evento.tipo === "nombre") partido.nombre = evento.nombre || partido.nombre;
  else if (evento.tipo === "codigo" && partido.enSala) {  // en qué sala estás, entres por link o por la lista
    const codigo = /^[\w-]{6,30}$/.test(evento.codigo || "") ? evento.codigo : null;
    if (partido.codigo && partido.codigo !== codigo) {partido.nombre = "";autoRecExterna=null;recMetaLocal=null;}  // pasaste a otra: el nombre llega enseguida
    if (codigo && codigo !== partido.codigo && ajustes.salasRecientes[0]?.codigo !== codigo) anotarSala(`?c=${codigo}`);
    Object.assign(partido, { codigo, conClave: evento.conClave === true });
    nombrarSala(partido.nombre);
  }
  else return;
  actualizarPresencia();
});

// Graba ~4 segundos de lo que Haxball dibuja en el canvas (círculos, textos, líneas, colores).
// Corre en el mundo de la página porque ahí es donde Haxball llama al canvas. Después deja todo como estaba.
const GRABADOR = `new Promise((listo) => {
  if (!document.querySelector("canvas")) return listo("sin canvas");
  const P = CanvasRenderingContext2D.prototype, nombres = ["arc","fillText","strokeText","moveTo","lineTo","drawImage",
    "setTransform","translate","scale","rotate","fill","stroke","beginPath","save","restore","clearRect","fillRect","bezierCurveTo","arcTo"];
  const orig = {}, log = []; let cuadro = 0;
  const redondo = (v) => typeof v === "number" ? Math.round(v * 100) / 100 : (typeof v === "string" ? v.slice(0, 40) : (v && v.constructor ? v.constructor.name : v));
  for (const n of nombres) { orig[n] = P[n]; P[n] = function (...a) {
    if (log.length < 60000) log.push([cuadro, n, this.canvas.width + "x" + this.canvas.height, String(this.fillStyle), String(this.strokeStyle),
      this.lineWidth, this.font, ...a.map(redondo)]);
    return orig[n].apply(this, a); }; }
  const contar = () => { cuadro++; if (cuadro < 240) requestAnimationFrame(contar); else terminar(); };
  const terminar = () => { for (const n of nombres) P[n] = orig[n]; listo(JSON.stringify({ cuadros: cuadro, llamadas: log.length, log })); };
  requestAnimationFrame(contar);
  setTimeout(terminar, 8000);
})`;

// ---------- la ventana, la bandeja y las tareas de la barra de Windows ----------
function mostrarVentana() {
  if (!ventana || ventana.isDestroyed?.()) { ventana = null; return crearVentana(); }  // si quedó una ventana cerrada a medias, se arma otra
  if (ventana.isMinimized()) ventana.restore();
  ventana.show();
  ventana.focus();
}

// «Arrancar con Windows»: arranca sin ventana, con el escudo al lado del reloj
function ponerArranque() {
  if (process.platform === "win32" || process.platform === "darwin") {
    const args = app.isPackaged ? ["--bandeja"] : [app.getAppPath(), "--bandeja"];
    app.setLoginItemSettings({ openAtLogin: !!ajustes.arrancarConWindows, path: process.execPath, args });
  }
  if (ajustes.arrancarConWindows) crearBandeja();
  else if (bandeja && ventana) { bandeja.destroy(); bandeja = null; }
}
function crearBandeja() {
  if (bandeja) return;
  bandeja = new Tray(nativeImage.createFromPath(RECURSO("icono.png")).resize({ width: 16, height: 16 }));
  bandeja.setToolTip("T3A app");
  bandeja.setContextMenu(Menu.buildFromTemplate([
    { label: "Abrir T3A app", click: mostrarVentana },
    { label: "Volver a la última sala", click: () => hacerTarea(["--tarea=ultima-sala"]) },
    { type: "separator" },
    { label: "Salir", click: () => { bandeja?.destroy(); bandeja = null; app.quit(); } },
  ]));
  bandeja.on("click", mostrarVentana);
}

// Clic derecho en T3A app en la barra de tareas
const tareaDe = (argv) => (argv || []).find((a) => String(a).startsWith("--tarea="))?.slice(8) || null;
async function hacerTarea(argv) {
  const tarea = tareaDe(argv);
  if (!tarea) return false;
  if (tarea === "pagina") { if (PAGINA) shell.openExternal(PAGINA); }
  else if (tarea === "ultima-sala") {
    if (!conAcceso) { mostrarPuerta(); return true; }
    mostrarVentana();
    const ultima = ajustes.salasRecientes[0];
    if (ultima) abrirSala(ultima.codigo).catch(()=>{});
  } else return false;
  return true;
}
function ponerBarraDeTareas() {
  if (process.platform !== "win32") return;
  const programa = process.execPath, base = app.isPackaged ? [] : [`"${app.getAppPath()}"`];
  const tarea = (t, titulo, descripcion) => ({ program: programa, arguments: [...base, `--tarea=${t}`].join(" "),
                                              iconPath: programa, iconIndex: 0, title: titulo, description: descripcion });
  app.setUserTasks([
    tarea("ultima-sala", "Volver a la última sala", "Entra a la última sala de Haxball en la que estuviste"),
  ]);
}

// Cronograma público: una lectura al abrir el lobby o pulsar actualizar, sin suscripción ni bucle.
const cronograma=require("./cronograma.cjs");
let cacheCronograma=null, consultaCronograma=0, pendienteCronograma=null;
ipcMain.handle("cronograma",async(e,forzar)=>{
 if(e.sender!==interfaz?.webContents)throw Error("Origen no autorizado");
 if(pendienteCronograma)return pendienteCronograma;
 if(Date.now()-consultaCronograma<(forzar?3000:60000))return cacheCronograma?{...cacheCronograma,hoy:cronograma.fechaLocal(Date.now())}:null;
 consultaCronograma=Date.now();
 pendienteCronograma=(async()=>{
  try{
   const r=await fetch("https://raw.githubusercontent.com/JSM2303/t3a-app/main/datos/cronograma.json",{cache:"no-store",redirect:"error",signal:AbortSignal.timeout(6000)});
   if(!r.ok)throw Error("Sin datos");
   const texto=await r.text();if(texto.length>20000)throw Error("Datos no válidos");
   const d=cronograma.validar(JSON.parse(texto));
   cacheCronograma=d?{...d,hoy:cronograma.fechaLocal(Date.now()),sinRed:false}:null;
   return cacheCronograma;
  }catch{if(cacheCronograma)cacheCronograma={...cacheCronograma,hoy:cronograma.fechaLocal(Date.now()),sinRed:true};return cacheCronograma;}
  finally{pendienteCronograma=null;}
 })();return pendienteCronograma;
});
// ---------- avisos antes de los partidos (30 y 5 minutos antes) ----------
const CLUB_VACIO = { invitacion: "https://discord.gg/595ndgbZE", resultados: [], noticias: [] };
let proximos = [], datosClub = null;
const avisados = new Set();
async function traerProximos() {
  datosClub = datosClub || CLUB_VACIO;
  if (!DATOS_CLUB || partido.enSala || enCancha || ventanaSala) return proximos;  // todavía no se puso el enlace que da T3A BOT
  try {
    const r = await fetch(DATOS_CLUB, { cache: "no-store",signal:AbortSignal.timeout(6000) });
    if (r.ok) { datosClub = { ...CLUB_VACIO, ...(await r.json()) }; proximos = datosClub.proximos || []; }
  } catch { /* sin internet: quedan los de antes */ }
  return proximos;
}
function revisarAvisos() {
  const ahora = Date.now();
  for (const p of proximos) {
    const faltan = (p.ts * 1000 - ahora) / 60000;
    for (const min of [30, 5]) {
      const clave = `${p.ts}|${p.rival}|${min}`;
      // se avisa sólo si se llega a tiempo (no un aviso de «en 30 minutos» cuando faltan 10)
      if (faltan <= min && faltan > min - 4 && !avisados.has(clave)) {
        avisados.add(clave);
        if (ajustes.avisosPartido) avisarPartido(p, min);
      }
    }
  }
}
function avisarPartido(p, min) {
  if (process.env.RIVERHAX_DEBUG) console.log("[aviso]", min, p.rival);
  if (min === 5 && ventana && !ventana.isFocused()) ventana.flashFrame(true);  // el ícono titila hasta que vuelvas
  if (!Notification.isSupported()) return;
  const tipo = p.liga || (p.tipo === "ofi" ? "Oficial" : "Amistoso");
  const n = new Notification({
    title: `En ${min} minutos: T3A vs ${p.rival || "rival a confirmar"}`,
    body: `${tipo}${p.modo ? " · " + p.modo : ""}. ${min === 5 ? "Entrá a la sala." : "Andá preparándote."}`,
    icon: RECURSO("icono.png"),
  });
  n.on("click", () => { mostrarVentana(); setTimeout(() => interfaz?.webContents.send("abrir-panel", "jugar"), 800); });
  n.show();
}

// ---------- la rec del partido: cuando Haxball la baja, la app pregunta qué hacer ----------
// Siempre se conserva una copia local; Discord es opcional.
const carpetaRecs = () => path.join(carpetaBase(), "Recs");
const motorReplays=require("./replays");
let carpetaReplay=null,extraReplays=[],indiceReplays=new Map(),tareaReplay=null,replayCache=new Map();
async function listaReplays(){
  const carpetas=carpetaReplay?[carpetaReplay]:[carpetaRecs(),app.getPath("downloads")];
  const datos=await motorReplays.listar(carpetas,extraReplays);indiceReplays=new Map();
  const archivos=datos.map(({ruta,...d})=>{const id=crypto.createHash("sha256").update(ruta).digest("hex");indiceReplays.set(id,{ruta,...d});return {id,...d};});
  return {carpetas,archivos};
}
ipcMain.handle("replays",async(e,accion,id,q)=>{
 if(e.sender!==interfaz?.webContents)throw Error("Origen no autorizado");
 if(accion==="visual")return visualCancha();
 if(accion==="lista")return listaReplays();
 if(accion==="cancelar"){tareaReplay?.cancel();tareaReplay=null;return true;}
 if(accion==="carpeta"||accion==="archivo"){
   const r=await dialog.showOpenDialog(ventana,{title:accion==="carpeta"?"Carpeta de repeticiones":"Abrir grabación",defaultPath:carpetaReplay||app.getPath("downloads"),properties:[accion==="carpeta"?"openDirectory":"openFile"],...(accion==="archivo"?{filters:[{name:"Replays de Haxball",extensions:["hbr2"]}]}:{})});
   if(r.canceled)return null;
   if(accion==="carpeta"){carpetaReplay=r.filePaths[0];extraReplays=[];}else{extraReplays=[...new Set([...extraReplays,r.filePaths[0]])].slice(-50);}
   const l=await listaReplays();if(accion==="archivo")l.seleccion=crypto.createHash("sha256").update(r.filePaths[0]).digest("hex");return l;
 }
 const item=indiceReplays.get(id);if(!item)throw Error("Selecciona una grabación de la biblioteca.");
 const st=await fs.promises.lstat(item.ruta);if(!st.isFile()||st.size!==item.size||st.mtimeMs!==item.fecha)throw Error("El archivo cambió. Actualiza la lista.");
 if(accion==="abrir-carpeta"){shell.showItemInFolder(item.ruta);return true;}
 if(accion==="compartir"){
  if(path.dirname(path.resolve(item.ruta))!==path.resolve(carpetaRecs()))throw Error("La grabación debe estar en la carpeta Recs de T3A.");
  return {ruta:item.ruta,nombre:item.nombre,...metaRecLocal(item.ruta)};
 }
 const key=id+":"+item.fecha+":"+item.size;
 if(accion==="coach"){const data=replayCache.get(key);return require("./gigliotti").gigliotti(data?.stats,q?.id,String(q?.pregunta||"").slice(0,350),Array.isArray(q?.historial)?q.historial.slice(-8).filter(x=>typeof x==="string").map(x=>x.slice(0,350)):[]);}
 if(accion!=="detalle"&&accion!=="datos")throw Error("Acción no válida");
 if(accion==="detalle"&&replayCache.has(key))return replayCache.get(key);
 tareaReplay?.cancel();const tarea=motorReplays.ejecutar(item.ruta,accion);tareaReplay=tarea;
 try{const d=await tarea.promise;if(accion==="detalle"){replayCache.set(key,d);if(replayCache.size>15)replayCache.delete(replayCache.keys().next().value);}return d;}finally{if(tareaReplay===tarea)tareaReplay=null;}
});

// Publicaciones de administrador: claves cifradas localmente, nunca en el juego ni en ajustes exportables.
const DC=require("./discord-publicar.cjs");
const archivoDC=path.join(app.getPath("userData"),"discord-publicaciones.json");
function clavesDC(){try{return JSON.parse(fs.readFileSync(archivoDC,"utf8"));}catch{return {};}}
function claveDC(tipo){try{if(!safeStorage.isEncryptionAvailable())return null;const v=clavesDC()[tipo];if(!v)return null;return safeStorage.decryptString(Buffer.from(v,"base64"));}catch{return null;}}
ipcMain.handle("discord-publicaciones",async(e,accion,tipo,valor)=>{
 if(e.sender!==interfaz?.webContents)throw Error("Origen no autorizado");
 const estado=()=>Object.fromEntries(DC.TIPOS.map(t=>[t,!!claveDC(t)]));
 try{
  if(accion==="estado")return estado();
  if(!DC.TIPOS.includes(tipo))throw Error("Canal no válido.");
  if(accion==="prueba"){const u=claveDC(tipo);if(!u)throw Error("Configura el webhook primero.");await DC.publicar(u,{content:"✅ T3A Bot · prueba de conexión"});return {ok:true,mensaje:"Prueba enviada.",estado:estado()};}
  if(accion!=="guardar"&&accion!=="borrar")throw Error("Acción no válida.");
  const datos=Object.fromEntries(Object.entries(clavesDC()).filter(([k])=>DC.TIPOS.includes(k)));
  if(accion==="borrar")delete datos[tipo];
  else{if(!safeStorage.isEncryptionAvailable()||safeStorage.getSelectedStorageBackend?.()==="basic_text")throw Error("El cifrado del sistema no está disponible.");DC.validarWebhook(valor);datos[tipo]=safeStorage.encryptString(String(valor).trim()).toString("base64");}
  await fs.promises.writeFile(archivoDC,JSON.stringify(datos),{mode:0o600});
  return {ok:true,mensaje:"Configuración guardada.",estado:estado()};
 }catch(err){return {ok:false,mensaje:accion==="prueba"?"No se pudo confirmar la prueba. Revisa el canal y el webhook.":"No se pudo guardar. Comprueba la URL de Discord y el cifrado local.",estado:estado()};}
});
const recEnviadas=new Set(), recEnCurso=new Set();
async function publicarRec(ruta,tipo,meta){
 const u=claveDC("recs");if(!u)return null;
 if(recEnviadas.has(ruta))return {ok:true,mensaje:"Esta rec ya fue enviada."};
 if(recEnCurso.has(ruta))return {ok:false,mensaje:"La rec ya se está enviando."};
 recEnCurso.add(ruta);
 try{await DC.publicar(u,DC.grabacion(tipo,meta),ruta);recEnviadas.add(ruta);if(recEnviadas.size>256)recEnviadas.delete(recEnviadas.values().next().value);return {ok:true,mensaje:"Rec enviada a Discord."};}
 catch(err){return {ok:false,mensaje:err.message+" La rec sigue guardada en tu PC."};}
 finally{recEnCurso.delete(ruta);}
}
// Publicaciones de salas externas, por acción explícita. Sin temporizadores ni cambios al juego.
let autoRecExterna=null, recMetaLocal=null, recAutoPendiente=null;
let capitanRecConfirmado=false;
async function permisoRecAutomatico(){
  try{capitanRecConfirmado=await acceso?.puedeEnviarAutomatico?.()===true;}catch{capitanRecConfirmado=false;}
  return capitanRecConfirmado;
}
const recAutoDescargas=new Set();
function recAutoOrigen(e){return esDelJuego(e)&&esHaxball(e.senderFrame?.url||"")&&/^https:\/\//i.test(e.senderFrame?.url||"");}
let estadoRecAutomatica="esperando",ultimaRecAutomatica="";
const REC_ESTADOS=new Set(["esperando","grabando","manual","anfitrion","desactivada","buscando-boton","esperando-sala","no-autorizado","fallo-iniciar","fallo-guardar","grabador-inactivo","sin-boton","guardando","guardada","fallo-descarga"]);
ipcMain.on("rec-auto-estado",(e,estado)=>{
 if(recAutoOrigen(e)&&REC_ESTADOS.has(estado)){estadoRecAutomatica=estado;interfaz?.webContents.send("rec-auto-estado",estado);}
});
function anfitrionGraba(){
 const codigo=partido.codigo;
 return !!(codigo&&sala?.modo&&sala.modo!=="sin"&&sala.link==="https://www.haxball.com/play?c="+codigo);
}
// sendSync responde al asignar returnValue: nunca enviar un valor provisional.
ipcMain.on("rec-auto-contexto",e=>{
 let respuesta=false;
 try{
  if(recAutoOrigen(e)&&ajustes.recAutomatica!==false){
   if(sala?.modo&&sala.modo!=="sin"&&sala.link&&!partido.codigo)respuesta="esperar";
   else respuesta=anfitrionGraba()?"anfitrion":true;
  }
 }catch{}
 e.returnValue=respuesta;
});
ipcMain.on("rec-auto-preparar",(e,d)=>{
 let token=null;
 try{
  if(recAutoOrigen(e)&&Number.isFinite(d?.inicio)&&["manual","salida","cierre","desactivada"].includes(d.motivo)){
   const ahora=Date.now(),inicio=Math.min(ahora,Math.max(ahora-86400000,d.inicio));
   const local=recMetaLocal?.sala===partido?recMetaLocal:null;
   const auto=autoRecExterna?.sala===partido?autoRecExterna:null;
   const dato=auto||local;
   const clave=crypto.randomBytes(12).toString("hex");
   recAutoPendiente={token:clave,origen:e.sender,vence:ahora+10000,inicio,parcial:d.parcial===true,motivo:d.motivo,tipo:dato?.tipo||null,meta:dato?.meta||null,envio:d.motivo!=="desactivada"?auto:null};
   token=clave;
  }
 }catch{}
 e.returnValue=token;
});
ipcMain.on("rec-auto-cancelar",(e,token)=>{if(recAutoOrigen(e)&&recAutoPendiente?.token===token)recAutoPendiente=null;});
function nombreRecAutomatica(r){
 const rival=String(r.meta?.rival||"rival-pendiente").replace(/[<>:"/\\|?*\x00-\x1f]/g,"_").trim().replace(/[. ]+$/,"").slice(0,60)||"rival-pendiente";
 const hora=r.meta?.hora?.replace(":","h")||"";
 return "T3A-Auto-"+fechaRec(new Date(r.inicio))+"-"+(r.tipo||"partido")+"-"+rival+(hora?"-"+hora:"")+(r.parcial?"-parcial":"")+".hbr2";
}
function metaRecLocal(ruta){
 try{const p=JSON.parse(fs.readFileSync(ruta+".json","utf8"));return {tipo:p.tipo,meta:p.meta,automatica:true};}catch{return {};}
}
async function guardarRecAntesDeSalir(){
 if(!juego||!partido.enSala)return;
 let guardando=false;
 try{
  const marco=marcosHaxball().find(f=>/\/game\.html(?:[?#]|$)/i.test(f.url));
  if(marco)guardando=await Promise.race([marco.executeJavaScript('!document.dispatchEvent(new Event("t3a-rec-guardar",{cancelable:true}))'),esperar(700).then(()=>false)]);
 }catch{}
 if(!guardando&&!recAutoDescargas.size)return;
 // Dar tiempo al blob nativo para iniciar y finalizar la descarga antes de destruir el marco.
 const limite=Date.now()+3000;
 while(Date.now()<limite&&(recAutoDescargas.size||recAutoPendiente?.vence>Date.now()))await esperar(60);
}

function salaParaPublicar(){
 const codigo=partido.enSala&&/^[\w-]{1,128}$/.test(partido.codigo||"")?partido.codigo:null;
 const configurada=!!claveDC("recs");
 const propia=!!(codigo&&sala?.enviarRecs&&sala.link==="https://www.haxball.com/play?c="+codigo);
 const activa=!!(!propia&&autoRecExterna&&autoRecExterna.sala===partido&&autoRecExterna.codigo===codigo&&codigo);
 if(!activa)autoRecExterna=null;
 return {capitan:capitanRecConfirmado,enSala:!!partido.enSala,link:codigo?"https://www.haxball.com/play?c="+codigo:"",autoTipo:activa?autoRecExterna.tipo:null,autoMeta:activa?autoRecExterna.meta:null,recs:configurada,propia,estadoRec:estadoRecAutomatica,ultimaRec:ultimaRecAutomatica,localMeta:recMetaLocal?.sala===partido?recMetaLocal.meta:null,localTipo:recMetaLocal?.sala===partido?recMetaLocal.tipo:null};
}
ipcMain.handle("discord-partido-externo",async(e,accion,pedido)=>{
 if(e.sender!==interfaz?.webContents)throw Error("Origen no autorizado");
 try{
  if(accion==="estado"){await permisoRecAutomatico();return salaParaPublicar();}
  if(accion==="local"){
   if(!partido.enSala)throw Error("Entra a una sala primero.");
   if(!["ofi","amistoso","entrenamiento"].includes(pedido?.tipo))throw Error("Elige el tipo de partido.");
   recMetaLocal={sala:partido,tipo:pedido.tipo,meta:DC.datosPartido(pedido.tipo,pedido)};
   return {ok:true,mensaje:"Datos guardados para esta sala. No se enviará nada a Discord sin autorización.",estado:salaParaPublicar()};
  }
  if(accion==="auto"){
   if(pedido?.tipo==="off"){if(autoRecExterna)autoRecExterna.revocada=true;autoRecExterna=null;return {ok:true,mensaje:"Envío automático desactivado.",estado:salaParaPublicar()};}
   const actual=partido;
   if(!await permisoRecAutomatico())throw Error("Solo los capitanes con rol verificado en Discord pueden activar el envío automático.");
   if(actual!==partido)throw Error("La sala cambió. Vuelve a configurar el envío.");
   const estado=salaParaPublicar();
   if(!estado.enSala||!estado.link)throw Error("Entra a una sala reconocida por T3A primero. Puedes enviar la rec manualmente.");
   if(estado.propia)throw Error("Tu anfitrión T3A ya tiene el envío automático habilitado.");
   if(!estado.recs)throw Error("Configura primero el webhook de Recs en Ajustes → Discord.");
   if(!["ofi","amistoso","entrenamiento"].includes(pedido?.tipo)||pedido.autorizado!==true)throw Error("Elige el tipo y confirma que puedes compartir las grabaciones.");
   const meta=DC.datosPartido(pedido.tipo,pedido);
   autoRecExterna={sala:partido,codigo:partido.codigo,tipo:pedido.tipo,meta};
   return {ok:true,mensaje:"Envío automático activado solo para esta sala. La grabación se enviará al guardar, manual o automáticamente.",estado:salaParaPublicar()};
  }
  throw Error("Acción no válida.");
 }catch(err){return {ok:false,mensaje:err.message,estado:salaParaPublicar()};}
});
const TITULOS_REC = { ofi: "🏆 Rec del ofi", amistoso: "🤝 Rec del amistoso", entrenamiento: "🏋️ Rec del entrenamiento" };
let descargasVigiladas = false;
function vigilarDescargas(sesion) {
  if (descargasVigiladas) return;
  descargasVigiladas = true;
  sesion.on("will-download", (e, item, origen) => {
    let nombre = path.basename(item.getFilename());
    if (!/\.hbr2?$/i.test(nombre)) return;  // sólo las recs; lo demás se baja como siempre
    const urlDescarga=item.getURL?.()||"";
    const recAuto=recAutoPendiente&&recAutoPendiente.origen===origen&&recAutoPendiente.vence>Date.now()&&(!urlDescarga||/^(?:blob:|data:)/.test(urlDescarga))?recAutoPendiente:null;
    if(recAuto){recAutoPendiente=null;nombre=nombreRecAutomatica(recAuto);recAutoDescargas.add(recAuto.token);}
    fs.mkdirSync(carpetaRecs(), { recursive: true });
    let destino = path.join(carpetaRecs(), nombre);
    for (let n = 2; fs.existsSync(destino); n++) destino = path.join(carpetaRecs(), nombre.replace(/(\.hbr2?)$/i, ` (${n})$1`));
    item.setSavePath(destino);  // sin el cartel de "Guardar como"
    // Autorizar solo grabaciones descargadas desde la vista real del juego, con la opción de esta sala.
    // Conservar el permiso de esta grabación incluso si el host cierra la sala
    // antes de que termine la descarga. Nunca reutilizarlo en otra sala.
    const auto=recAuto?recAuto.envio:(juego&&origen===juego.webContents&&salaParaPublicar().autoTipo?autoRecExterna:null);
    item.once("done", async (ev, estado) => {
      if (estado !== "completed"){if(recAuto){recAutoDescargas.delete(recAuto.token);estadoRecAutomatica="fallo-descarga";interfaz?.webContents.send("rec-auto-estado",estadoRecAutomatica);interfaz?.webContents.send("rec-publicada","No se pudo guardar la rec automática.");}return;}
      if (process.env.RIVERHAX_DEBUG) console.log("[rec]", destino);
      const rec={ruta:destino,nombre:path.basename(destino)};
      if(recAuto){
        const d=new Date(recAuto.inicio);
        estadoRecAutomatica="guardada";ultimaRecAutomatica=path.basename(destino);interfaz?.webContents.send("rec-auto-estado",estadoRecAutomatica,ultimaRecAutomatica);
        rec.automatica=true;rec.parcial=recAuto.parcial;rec.motivo=recAuto.motivo;rec.tipo=recAuto.tipo;rec.meta=recAuto.meta||{rival:"",hora:String(d.getHours()).padStart(2,"0")+":"+String(d.getMinutes()).padStart(2,"0")};
        try{await fs.promises.writeFile(destino+".json",JSON.stringify({tipo:rec.tipo,meta:rec.meta,parcial:recAuto.parcial}),{flag:"wx"});}catch{}finally{recAutoDescargas.delete(recAuto.token);}
      }
      if(auto&&!auto.revocada&&(recAuto||auto===autoRecExterna&&auto.sala===partido)){
       rec.tipo=auto.tipo;rec.externa=true;rec.meta=auto.meta;
       const autorizado=await permisoRecAutomatico();
       if(autorizado&&!auto.revocada&&(recAuto||auto===autoRecExterna&&auto.sala===partido)){
        const r=await publicarRec(destino,auto.tipo,auto.meta);
        if(r?.ok){interfaz?.webContents.send("rec-publicada",r.mensaje);return;}
        rec.error=r?.mensaje||"Falta configurar el webhook de recs.";
       }else rec.error="Envío automático no autorizado o desactivado. La rec se conserva en tu PC.";
      }
      interfaz?.webContents.send("rec",rec);
      if (!recAuto && ventana && !ventana.isFocused()) ventana.flashFrame(true);
    });
  });
}
async function mandarRec(ruta, tipo, pedido) {
  if (typeof ruta !== "string" || !/\.hbr2?$/i.test(ruta) || !fs.existsSync(ruta) || path.dirname(path.resolve(ruta)) !== path.resolve(carpetaRecs()) || !fs.lstatSync(ruta).isFile()) {
    return { ok: false, mensaje: "No encontré la rec." };
  }
  if (tipo === "guardar") { shell.showItemInFolder(ruta); return { ok: true, mensaje: "Quedó guardada en Documentos\\T3A app\\Recs." }; }
  if (!Object.hasOwn(TITULOS_REC, tipo)) return { ok: false, mensaje: "Tipo de grabación no válido." };
  let meta;try{meta=DC.datosPartido(tipo,pedido);}catch(err){return {ok:false,mensaje:err.message};}
  const envio=await publicarRec(ruta,tipo,meta);if(envio)return envio;
  // Sin webhook: conservar el flujo manual de 0.3.0.
  if (!datosClub) await traerProximos();
  clipboard.writeText(TITULOS_REC[tipo]+(meta.rival?" · T3A vs "+meta.rival:"")+" · "+meta.hora+" hs");
  shell.showItemInFolder(ruta);
  const g = datosClub?.discord?.id, r = datosClub?.discord?.recs;
  if (g && r && /^\d+$/.test(g) && /^\d+$/.test(r)) {
    try { await shell.openExternal(`discord://-/channels/${g}/${r}`).catch(() => shell.openExternal(`https://discord.com/channels/${g}/${r}`)); } catch { return { ok: true, manual: true, mensaje: "La rec está guardada y el título copiado. Abrí Discord y compartila manualmente." }; }
    return { ok: true, manual: true, mensaje: "Te abrí #recs en Discord y la carpeta con la rec: arrastrala al canal y pegá el título con Ctrl+V (ya está copiado)." };
  }
  return { ok: true, manual: true, mensaje: "Te abrí la carpeta con la rec. Elegí el canal de Discord donde quieras compartirla y pegá el título con Ctrl+V (ya está copiado)." };
}
ipcMain.handle("mandar-rec", (e, ruta, tipo, pedido) => {if(e.sender!==interfaz?.webContents)throw Error("Origen no autorizado");return mandarRec(ruta, tipo, pedido);});

// ---------- la sala de T3A (script de host) ----------
// Se abre la página headless oficial en una ventana chica para que la persona pase el captcha; cuando aparece el link,
// la ventana se esconde y la sala sigue andando mientras T3A app esté abierta. Una sola sala a la vez.
let ventanaSala = null, sala = null;
const TIPO_DE_MODO = { ofis: "ofi", amis: "amistoso", trains: "entrenamiento" };
const avisarSala = () => interfaz?.webContents.send("sala", sala);
const fechaRec = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}-${String(d.getHours()).padStart(2, "0")}h${String(d.getMinutes()).padStart(2, "0")}m`;

const NOMBRE_FIJO = { ofis: "T3A vs ??? · Ofi", amis: "T3A vs ??? x5", trains: "Train T3A interno" };
async function crearSala(pedido) {
  if (ventanaSala) return { ok: false, mensaje: "Ya hay una sala abierta: cerrala antes de crear otra." };
  const modo = ["ofis", "amis", "trains", "gana", "sin"].includes(pedido.modo) ? pedido.modo : "sin";
  let recMeta=null;
  const enviarRecs=pedido.enviarRecs===true&&(modo==="ofis"||modo==="amis");
  if(enviarRecs){if(!await permisoRecAutomatico())return {ok:false,mensaje:"Solo los capitanes con rol verificado pueden activar el envío automático."};try{recMeta=DC.datosPartido(TIPO_DE_MODO[modo],pedido.recMeta);}catch(err){return {ok:false,mensaje:err.message};}}
  if (!datosClub) await traerProximos();
  const config = {
    // ofis, amis y trains llevan siempre el mismo nombre (así se reconocen en la lista de salas)
    modo, nombre: NOMBRE_FIJO[modo] || String(pedido.nombre || "").trim().slice(0, 60) || "T3A",
    clave: String(pedido.clave || "").trim().slice(0, 30) || null, publica: !!pedido.publica,
    maxJugadores: Math.max(2, Math.min(30, parseInt(pedido.maxJugadores, 10) || 16)),
    riverEs: pedido.riverEs === "azul" ? "azul" : "rojo",
    porEquipo: Math.max(1, Math.min(8, parseInt(pedido.porEquipo, 10) || 5)),
    claveAdmin: String(1000 + require("crypto").randomInt(9000)),
    plantel: (datosClub?.plantel || []).map((j) => ({ nombre: j.nombre, posiciones: j.posiciones || [] })),
    discord: typeof datosClub?.invitacion === "string" ? datosClub.invitacion : null,  // para !dc
  };
  ventanaSala = new BrowserWindow({
    width: 480, height: 680, title: "T3A app · pasá el captcha para crear la sala", autoHideMenuBar: true,
    backgroundColor: "#1c0608", icon: nativeImage.createFromPath(RECURSO("icono.png")),
    webPreferences: { preload: path.join(__dirname, "preload-sala.js"), contextIsolation: true, sandbox: true, backgroundThrottling: false },
  });
  ventanaSala.setMenu?.(null);
  ventanaSala.webContents.on("page-title-updated", (e) => e.preventDefault());
  ventanaSala.webContents.setWindowOpenHandler(({ url }) => { abrirWeb(url); return { action: "deny" }; });
  ventanaSala.on("closed", () => { ventanaSala = null; sala = null; avisarSala(); });
  sala = { modo, nombre: config.nombre, clave: config.clave, claveAdmin: config.claveAdmin, link: null, jugadores: 0, riverEs: config.riverEs, enviarRecs, recMeta };
  avisarSala();
  try {
    await ventanaSala.loadURL(HEADLESS);
    await ventanaSala.webContents.executeJavaScript(`new Promise((listo, error) => { let n = 0;
      (function esperar() { if (window.HBInit) return listo(true); if (++n > 300) return error(new Error("no cargó")); setTimeout(esperar, 100); })(); })`);
    const fuente = fs.readFileSync(path.join(__dirname, "anfitrion.js"), "utf8");
    await ventanaSala.webContents.executeJavaScript(`${fuente}\nriverCampHost(${JSON.stringify(config)}); true`);
  } catch (e) {
    ventanaSala?.destroy();
    return { ok: false, mensaje: "No pude abrir la página de Haxball para hostear. ¿Hay internet? Probá de nuevo en un rato." };
  }
  return { ok: true };
}

async function cerrarSala() {
  if (!ventanaSala) return;
  try { await ventanaSala.webContents.executeJavaScript("window.riverCerrar ? window.riverCerrar() : false"); } catch { /* ya no anda */ }
  await esperar(600);  // que llegue la rec
  ventanaSala?.destroy();
}

async function guardarRecDeSala(datos, actual, final, motivo=final?"manual":"limite") {
  if (!(datos instanceof Uint8Array) || datos.length < 200 || datos.length > 60 * 1024 * 1024) return;
  try{
   await fs.promises.mkdir(carpetaRecs(), { recursive: true });
   const modo=actual.modo, tipo=TIPO_DE_MODO[modo]||null;
   let ruta=path.join(carpetaRecs(), "HBReplay-"+fechaRec()+"-"+modo+"-"+crypto.randomBytes(4).toString("hex")+".hbr2");
   await fs.promises.writeFile(ruta,datos,{flag:"wx"});
   const rec={ruta,nombre:path.basename(ruta),tipo,meta:actual.recMeta||null};
   if(actual.enviarRecs&&actual.recMeta&&["manual","cierre"].includes(motivo)&&(modo==="ofis"||modo==="amis")){
    const r=await permisoRecAutomatico()?await publicarRec(ruta,tipo,{...actual.recMeta,...(final?{rojo:final.rojo,azul:final.azul}:{})}):{ok:false,mensaje:"No se pudo verificar el rol de capitán. La rec sigue guardada."};
    if(r?.ok){interfaz?.webContents.send("rec-publicada",r.mensaje);return;}
    rec.error=r?.mensaje||"Falta configurar el webhook de recs.";
   }
   interfaz?.webContents.send("rec",rec);
  }catch{interfaz?.webContents.send("rec-publicada","No se pudo guardar la rec. Revisa la carpeta de Documentos.");}
}
ipcMain.on("sala-evento", (e, evento) => {
  if (!ventanaSala || e.sender !== ventanaSala.webContents || !sala || !evento) return;  // sólo la ventana de la sala
  if (process.env.RIVERHAX_DEBUG && evento.tipo !== "rec") console.log("[sala]", JSON.stringify(evento));
  if (evento.tipo === "link" && typeof evento.link === "string" && esHaxball(evento.link)) {
    sala.link = evento.link;
    ventanaSala.hide();  // la sala sigue andando escondida
    mostrarVentana();
    avisarSala();
  } else if (evento.tipo === "jugadores") {
    sala.jugadores = Number(evento.cantidad) || 0;
    avisarSala();
  } else if (evento.tipo === "rec") {
    void guardarRecDeSala(evento.datos,sala,evento.final || null,evento.motivo);
  }
});
ipcMain.handle("crear-sala", (e, pedido) => crearSala(pedido || {}));

// ---------- clips: el juego manda los últimos 30 segundos ya comprimidos y acá se arma el MP4 ----------
const carpetaClips = () => path.join(carpetaBase(), "Clips");
ipcMain.on("clip-datos", (e, clip) => {
  if (!juego || e.sender !== juego.webContents) return;
  let ok = false, segundos = 0;
  try {
    const { Muxer, ArrayBufferTarget } = require("mp4-muxer");
    const ancho = Number(clip.ancho) || 1280, alto = Number(clip.alto) || 720;
    const muxer = new Muxer({ target: new ArrayBufferTarget(), video: { codec: "avc", width: ancho, height: alto }, fastStart: "in-memory" });
    const codec = /^avc1\.[0-9a-f]{6}$/i.test(clip.codec || "") ? clip.codec : "avc1.4d0028";
    const pedazos = (clip.pedazos || []).filter((p) => p && p.datos instanceof Uint8Array).slice(0, 4000);
    pedazos.forEach((p, i) => muxer.addVideoChunkRaw(p.datos, p.tipo === "key" ? "key" : "delta", Number(p.ts) || 0, Number(p.dur) || 33333,
      i === 0 ? { decoderConfig: { codec, codedWidth: ancho, codedHeight: alto, description: clip.descripcion } } : undefined));
    muxer.finalize();
    fs.mkdirSync(carpetaClips(), { recursive: true });
    const archivo = path.join(carpetaClips(), `T3A-${fechaRec()}${String(new Date().getSeconds()).padStart(2, "0")}${clip.gol ? "-gol" : ""}.mp4`);
    fs.writeFileSync(archivo, Buffer.from(muxer.target.buffer));
    segundos = pedazos.length ? Math.round((pedazos[pedazos.length - 1].ts + pedazos[pedazos.length - 1].dur) / 1e6) : 0;
    ok = true;
    if (process.env.RIVERHAX_DEBUG) console.log("[clip]", archivo, pedazos.length, segundos);
    interfaz?.webContents.send("clip-nuevo");
  } catch (err) {
    console.error("No pude armar el clip:", err);
  }
  try { e.senderFrame?.send("clip-listo", { ok, segundos }); } catch { /* el marco se fue */ }
});
ipcMain.handle("abrir-clips", () => { fs.mkdirSync(carpetaClips(), { recursive: true }); return shell.openPath(carpetaClips()); });
// ---------- el visor de clips: verlos sin abrir la carpeta ----------
// La interfaz ocupa toda la ventana mientras el visor está abierto (como el cartel de versión nueva).
ipcMain.handle("visor", (e, abierto) => { visorAbierto = !!abierto; acomodar(); if (!abierto && !panelAbierto) juego?.webContents.focus(); }); // con el Inicio abierto, el teclado sigue en el Inicio
const clipDe = (nombre) => {
  const base = path.basename(String(nombre || ""));
  return /\.mp4$/i.test(base) ? path.join(carpetaClips(), base) : null;
};
ipcMain.handle("clips", () => {
  try {
    return fs.readdirSync(carpetaClips()).filter((n) => /\.mp4$/i.test(n)).map((nombre) => {
      const ruta = path.join(carpetaClips(), nombre), st = fs.statSync(ruta);
      return { nombre, url: require("url").pathToFileURL(ruta).href, tam: st.size, fecha: st.mtimeMs };
    }).sort((a, b) => b.fecha - a.fecha).slice(0, 300);
  } catch { return []; }
});
ipcMain.handle("clip-carpeta", (e, nombre) => { const r = clipDe(nombre); if (r && fs.existsSync(r)) shell.showItemInFolder(r); });
ipcMain.handle("clip-borrar", async (e, nombre) => {
  const r = clipDe(nombre);
  if (!r || !fs.existsSync(r)) return false;
  try { await shell.trashItem(r); return true; } catch { return false; }  // a la papelera: se puede recuperar
});
ipcMain.on("ver-clips", (e) => {
  if (!juego || e.sender !== juego.webContents) return;
  mostrarVentana();
  interfaz?.webContents.send("abrir-visor");
});
ipcMain.handle("cerrar-sala", async () => { await cerrarSala(); return true; });
ipcMain.handle("sala-actual", () => sala);
ipcMain.handle("copiar", (e, texto) => { clipboard.writeText(String(texto || "").slice(0, 500)); return true; });

// ---------- actualización automática ----------
let cartelAbierto=false, actualizadorT3A=null, avisoManual=false, avisoPuertaAbierto=false;
const versionesAvisadas=new Set();
let estadoActualizacion={estado:app.isPackaged?"desconocido":"sin-instalar",version:app.getVersion()};
function libreParaActualizar(){return !partido.enSala&&!enCancha&&!ventanaSala&&!entrenar.activo()&&!visorAbierto;}
function ofrecerActualizacion(){
  const a=estadoActualizacion;
  if(!["disponible","lista"].includes(a.estado)||!libreParaActualizar()||cartelAbierto||avisoPuertaAbierto)return;
  if(!avisoManual&&(ajustes.actualizacionesAutomaticas===false||versionesAvisadas.has(a.nueva)))return;
  if(interfaz&&!interfaz.webContents.isDestroyed()&&!interfaz.webContents.isLoading()){
    avisoManual=false;versionesAvisadas.add(a.nueva);cartelAbierto=true;acomodar();
    interfaz.webContents.send("cartel-actualizacion",a);interfaz.webContents.focus();
  }else if(!interfaz&&puerta&&!puerta.isDestroyed()&&!puerta.webContents.isLoading()){
    avisoManual=false;versionesAvisadas.add(a.nueva);avisoPuertaAbierto=true;
    dialog.showMessageBox(puerta,{type:"info",title:"Nueva actualización",message:"Hay una nueva actualización de T3A app",detail:"Versión "+a.nueva+". Se descargará e instalará sólo si eliges Actualizar.",buttons:["Actualizar","Cancelar"],defaultId:0,cancelId:1,noLink:true})
      .then(r=>{if(r.response===0)actualizadorT3A?.instalar();else actualizadorT3A?.cancelar();}).catch(()=>{}).finally(()=>{avisoPuertaAbierto=false;});
  }
}
function avisarActualizacion(e){
  estadoActualizacion={...e,version:app.getVersion()};
  if(e.estado==="al-dia"||e.estado==="error")avisoManual=false;
  try{ventana?.setProgressBar(e.estado==="bajando"?(e.porcentaje||0)/100:-1);}catch{}
  interfaz?.webContents.send("actualizacion",estadoActualizacion);
  ofrecerActualizacion();
}
function buscarActualizaciones(aMano=false){
  if(!app.isPackaged)return;
  if(!actualizadorT3A){
    try{
      const {autoUpdater}=require("electron-updater"),{CancellationToken}=require("builder-util-runtime");
      actualizadorT3A=require("./actualizaciones").crearActualizador({updater:autoUpdater,Token:CancellationToken,
        version:app.getVersion(),seguro:libreParaActualizar,automatico:()=>ajustes.actualizacionesAutomaticas!==false,publicar:avisarActualizacion});
    }catch(e){avisarActualizacion({estado:"error",mensaje:"Actualizador no disponible."});return;}
  }
  if(aMano===true)avisoManual=true;
  actualizadorT3A.buscar(aMano===true);
  ofrecerActualizacion();
}
ipcMain.handle("actualizacion",()=>({...estadoActualizacion}));
ipcMain.handle("buscar-actualizacion",(e)=>{if(e.sender!==interfaz?.webContents)return false;buscarActualizaciones(true);return libreParaActualizar();});
ipcMain.handle("instalar-actualizacion",(e)=>{if(e.sender!==interfaz?.webContents)return false;avisoManual=true;ofrecerActualizacion();return libreParaActualizar();});
// Compatibilidad con el antiguo cartel de actualización.
ipcMain.handle("responder-actualizacion",(e,respuesta)=>{
  if(e.sender!==interfaz?.webContents)return false;
  if(respuesta==="ahora")return actualizadorT3A?.instalar()??false;
  actualizadorT3A?.cancelar();avisoManual=false;cartelAbierto=false;acomodar();if(panelAbierto)interfaz?.webContents.focus();else juego?.webContents.focus();return true;
});

// ---------- tu clave de Haxball (auth): verla, copiarla, guardarla y restaurarla ----------
// Haxball la guarda en el navegador de la app. Si se borra, Haxball te da una nueva y las salas con
// registro (las de las ligas) dejan de reconocerte. Por eso conviene tener una copia.
const CLAVE = "player_auth_key";
async function marcosDelJuego() {
  if (!juego) return [];
  const marcos = [];
  for (const marco of juego.webContents.mainFrame.framesInSubtree) {
    try {
      const datos = await marco.executeJavaScript(`({ clave: localStorage.getItem(${JSON.stringify(CLAVE)}), nick: localStorage.getItem("player_name") })`);
      marcos.push({ marco, ...datos });
    } catch { /* un marco de otro lado */ }
  }
  return marcos;
}
const claveValida = (t) => /^[\w.+/=-]{20,600}$/.test(t);
async function manejarAuth(accion) {
  const marcos = await marcosDelJuego();
  const conClave = marcos.find((m) => m.clave);
  const clave = conClave?.clave || null;
  if (accion === "ver") return { clave };
  if (accion === "copiar") { if (clave) clipboard.writeText(clave); return { ok: !!clave }; }
  if (accion === "guardar") {
    if (!clave) return { ok: false, mensaje: "Todavía no hay clave: entrá una vez a Haxball." };
    fs.mkdirSync(carpetaBase(), { recursive: true });
    const r = await dialog.showSaveDialog(ventana, { title: "Guardar una copia de tu clave de Haxball",
      defaultPath: path.join(carpetaBase(), "clave-haxball.txt"), filters: [{ name: "Texto", extensions: ["txt"] }] });
    if (r.canceled || !r.filePath) return { ok: false };
    fs.writeFileSync(r.filePath, clave + "\n");
    return { ok: true, mensaje: "Copia guardada. No se la pases a nadie: con eso pueden entrar como vos." };
  }
  if (accion === "restaurar") {
    const r = await dialog.showOpenDialog(ventana, { title: "Elegí el archivo con tu clave de Haxball", defaultPath: carpetaBase(),
      properties: ["openFile"], filters: [{ name: "Texto", extensions: ["txt"] }] });
    if (r.canceled || !r.filePaths[0]) return { ok: false };
    const nueva = fs.readFileSync(r.filePaths[0], "utf8").trim();
    if (!claveValida(nueva)) return { ok: false, mensaje: "Ese archivo no tiene una clave de Haxball." };
    if (nueva === clave) return { ok: true, mensaje: "Esa ya es tu clave." };
    const ok = await dialog.showMessageBox(ventana, { type: "warning", buttons: ["Restaurar", "Cancelar"], defaultId: 1, cancelId: 1,
      message: "¿Cambiar tu clave de Haxball por la del archivo?",
      detail: clave ? "La de ahora se guarda antes en Documentos\\T3A app por si te arrepentís." : "Haxball se vuelve a cargar." });
    if (ok.response !== 0) return { ok: false };
    if (clave) {
      fs.mkdirSync(carpetaBase(), { recursive: true });
      fs.writeFileSync(path.join(carpetaBase(), `clave-anterior-${new Date().toISOString().slice(0, 10)}.txt`), clave + "\n");
    }
    // donde Haxball la guarda: el marco que ya la tenía, o el del juego (el que guarda tu nick)
    const destino = conClave || marcos.find((m) => m.nick) || marcos.find((m) => /game/i.test(m.marco.url)) || marcos[marcos.length - 1];
    if (!destino) return { ok: false, mensaje: "Abrí la lista de salas de Haxball y probá de nuevo." };
    await destino.marco.executeJavaScript(`localStorage.setItem(${JSON.stringify(CLAVE)}, ${JSON.stringify(nueva)})`);
    juego.webContents.reload();
    return { ok: true, mensaje: "Listo: ya tenés tu clave de antes." };
  }
  return { ok: false };
}

// ---------- perfiles: varios nicks (con avatar, bandera, extrapolación y su propia clave) para cambiar con un clic ----------
// Haxball guarda todo eso en el localStorage de haxball.com: «Usar perfil» lo escribe ahí y vuelve a cargar Haxball.
const PAISES = (() => { try { return JSON.parse(fs.readFileSync(RECURSO("paises.json"), "utf8")); } catch { return []; } })();
ipcMain.handle("paises", () => PAISES);
const marcosHaxball = () => (juego ? juego.webContents.mainFrame.framesInSubtree.filter((f) => esHaxball(f.url)) : []);
async function leerDeHaxball() {
  for (const marco of marcosHaxball()) {
    try {
      const d = await marco.executeJavaScript(`(() => { const g = (k) => localStorage.getItem(k);
        return { nombre: g("player_name"), avatar: g("avatar"), geo: g("geo_override"), extrapolacion: g("extrapolation"), clave: g("player_auth_key") }; })()`);
      if (d && (d.nombre || d.clave)) return d;
    } catch { /* ese marco no */ }
  }
  return null;
}
// ---------- los ajustes de Haxball (vista, sonido, chat, teclas) desde el panel de T3A ----------
// Se leen y escriben en el localStorage de haxball.com con el formato exacto de Haxball (ajustes_haxball.js) y
// Haxball los toma al volver a cargar (si estás en una sala, antes se pregunta).
const ajustesHaxball = require("./ajustes_haxball");
// ---------- las texturas y los sonidos de Haxball para Entrenar ----------
// No vienen con la app: se bajan de haxball.com (como hace el juego) la primera vez y quedan en memoria.
const ARCHIVOS_HAXBALL = { grass: "images/grass.png", concrete: "images/concrete.png", concrete2: "images/concrete2.png", typing: "images/typing.png",
  kick: "sounds/kick.wav", goal: "sounds/goal.wav", crowd: "sounds/crowd.ogg" };
let archivosHx = null;
async function carpetaJuegoHaxball() {
  const marco = marcosHaxball().find((f) => /__cache_static__\/g\/game\.html/.test(f.url));
  if (marco) return marco.url.replace(/game\.html.*$/, "");
  const r = await fetch(HAXBALL).catch(() => null);
  const html = r && r.ok ? await r.text() : "";
  const ruta = html.match(/src="(\/[^"]*__cache_static__\/g\/)game\.html/);
  return ruta ? "https://www.haxball.com" + ruta[1] : null;
}
async function archivosHaxball() {
  if (archivosHx) return sonidoEntrenamiento(archivosHx);
  const carpeta = await carpetaJuegoHaxball();
  if (!carpeta) return null;
  const out = {};
  await Promise.all(Object.entries(ARCHIVOS_HAXBALL).map(async ([k, ruta]) => {
    try { const r = await fetch(carpeta + ruta); if (r.ok) out[k] = new Uint8Array(await r.arrayBuffer()); } catch { /* sin ese archivo */ }
  }));
  if (Object.keys(out).length) archivosHx = out;
  return sonidoEntrenamiento(out);
}
function sonidoEntrenamiento(out){
  if(ajustes.capa?.patadaSuave===false||ajustes.parchesJuego===false)return out;
  try{return {...out,kick:new Uint8Array(fs.readFileSync(RECURSO("patada-suave.wav"))) };}catch{return out;}
}

// ---------- la lista de salas de Haxball (para la pantalla Jugar, como la de HaxOfi) ----------
let apiSalas = null, cacheSalas = null;
function motorSalas() {
  if (apiSalas) return apiSalas;
  const init = require("./vendor/haxball-api.js");
  const nada = () => { throw new Error("sin conexión de juego"); };
  apiSalas = init({ setTimeout, clearTimeout, setInterval, clearInterval, console, performance,
    requestAnimationFrame: (cb) => setTimeout(cb, 16), cancelAnimationFrame: clearTimeout,
    JSON5: { parse: JSON.parse, stringify: JSON.stringify }, pako: null, crypto: globalThis.crypto, fetch: (...a) => fetch(...a),
    WebSocket: nada, RTCPeerConnection: nada, RTCIceCandidate: nada, RTCSessionDescription: nada }, { proxy: { WebSocketChangeOriginAllowed: true } });
  return apiSalas;
}
ipcMain.handle("salas-lista", async (e, forzar) => {
  if (!forzar && cacheSalas && Date.now() - cacheSalas.t < 8000) return cacheSalas.r;
  const U = motorSalas().Utils;
  const [lista, geo] = await Promise.all([U.getRoomList(), U.getGeo().catch(() => null)]);
  if (geo) try { U.calculateAllRoomDistances(geo, lista); } catch { /* sin distancias */ }
  const salas = lista.map((r) => ({ id: r.id, nombre: r.data.name, bandera: String(r.data.flag || "").toLowerCase(), jugadores: r.data.players,
    max: r.data.maxPlayers, clave: !!r.data.password, dist: Number.isFinite(r.dist) ? Math.round(r.dist) : null }));
  const r = { salas, yo: geo ? { bandera: String(geo.flag || "").toLowerCase() } : null, t: Date.now() };
  cacheSalas = { t: Date.now(), r };
  return r;
});

// ---------- Inicio (el menú principal): fondo con la IA jugando en vivo ----------
ipcMain.handle("inicio-fondo", (e, prendido) => {
  try { return entrenar.fondoInicio(prendido && !enCancha && interfaz ? interfaz.webContents : null); }
  catch (err) { console.error("Fondo del Inicio:", err); return null; }
});
// ---------- la fuente que cargó cada uno (Ajustes → General → Fuente) ----------
// Se copia a la carpeta de la app y se le pasa a la interfaz como bytes (no sale de la PC).
ipcMain.handle("fuente-propia", async (e, accion) => {
  const ruta = ajustes.fuentePropia ? path.join(app.getPath("userData"), ajustes.fuentePropia) : null;
  if (accion === "leer") return ruta && fs.existsSync(ruta) ? new Uint8Array(fs.readFileSync(ruta)) : null;
  if (accion === "elegir") {
    const r = await dialog.showOpenDialog(ventana, { title: "Elegí tu fuente", properties: ["openFile"], filters: [{ name: "Fuentes", extensions: ["ttf", "otf", "woff", "woff2"] }] });
    if (r.canceled || !r.filePaths[0]) return { ok: false };
    const origen = r.filePaths[0], ext = path.extname(origen).toLowerCase();
    if (fs.statSync(origen).size > 8 * 1024 * 1024) return { ok: false, mensaje: "Esa fuente pesa demasiado (más de 8 MB)." };
    const nombre = "fuente-propia" + ext;
    fs.copyFileSync(origen, path.join(app.getPath("userData"), nombre));
    ajustes.fuentePropia = nombre; ajustes.fuentePropiaNombre = path.basename(origen);
    guardarAjustes();
    return { ok: true };
  }
  return null;
});
async function leerAjustesHaxball(marco) {
  const crudos = await marco?.executeJavaScript(`(() => { const o = {}; for (const k of ${JSON.stringify(ajustesHaxball.CLAVES)}) o[k] = localStorage.getItem(k); return o; })()`).catch(() => null);
  return crudos ? ajustesHaxball.leer(crudos) : null;
}
// ---------- la configuración en un archivo, para pasarla a otra PC o a otro del club (ajustes_perfil.js dice qué va) ----------
// ---------- mapas (mapas.js): guardarlos, ponerlos en la sala y usarlos en Entrenar ----------
let motorMapas = null;
const misMapas = mapas.crear(path.join(carpetaBase(), "Mapas"), () => (motorMapas ||= entrenar.nucleoHaxball()));
const pedidosMapa = new Map(); let numPedido = 0;
// se le pide a todos los marcos y contesta el que está en la sala
function alMarcoDeLaSala(canal, dato, ms) {
  return new Promise((listo) => {
    const id = ++numPedido, fin = (r) => { clearTimeout(t); pedidosMapa.delete(id); listo(r); }, t = setTimeout(() => fin(null), ms);
    pedidosMapa.set(id, fin); aLosMarcos(canal, { id, ...dato });
  });
}
ipcMain.on("mapa-respuesta", (e, id, r) => { if (esDelJuego(e)) pedidosMapa.get(id)?.(r); });
const ponerMapa = async (archivo) => (await alMarcoDeLaSala("poner-mapa", { nombre: archivo.replace(/\.[^.]+$/, ""), texto: misMapas.texto(archivo) }, 6000)) || { ok: false, mensaje: "Entrá primero a una sala." };
ipcMain.handle("mapas", async (e, accion, archivo, dato) => {
  if (esDelJuego(e) && !["nombres", "texto"].includes(accion)) return { ok: false };
  try {
    if (accion === "listar") return { ok: true, mapas: misMapas.listar() };
    if (accion === "nombres") return misMapas.listar().filter((m) => !m.error).map(({ archivo, nombre }) => ({ archivo, nombre }));
    if (accion === "texto") return misMapas.texto(archivo);
    if (accion === "nota") { misMapas.anotar(archivo, dato); return { ok: true }; }
    if (accion === "renombrar") return { ok: true, archivo: misMapas.renombrar(archivo, dato) };
    if (accion === "poner") return await ponerMapa(archivo);
    if (accion === "carpeta") { fs.mkdirSync(path.join(carpetaBase(), "Mapas"), { recursive: true }); shell.openPath(path.join(carpetaBase(), "Mapas")); return { ok: true }; }
    if (accion === "borrar") { await shell.trashItem(misMapas.ruta(archivo)); return { ok: true }; }  // a la papelera
    if (accion === "de-la-sala") {
      const r = await alMarcoDeLaSala("leer-mapa", {}, 3000);
      if (!r || r.error === "sala") return { ok: false, mensaje: "Entrá primero a una sala." };
      if (r.error) return { ok: false, mensaje: "El que hizo ese mapa no deja guardarlo." };
      return { ok: true, ...misMapas.guardar(r.texto) };
    }
    if (accion === "importar") {
      const r = await dialog.showOpenDialog(ventana, { title: "Importar mapas", properties: ["openFile", "multiSelections"], filters: [{ name: "Mapas de Haxball", extensions: ["hbs", "json", "json5"] }] });
      if (r.canceled) return { ok: false };
      let hechos = 0; const mal = [];
      for (const f of r.filePaths.slice(0, 200)) { try { misMapas.guardar(fs.readFileSync(f, "utf8"), path.basename(f).replace(/\.[^.]+$/, "")); hechos++; } catch (err) { mal.push(`${path.basename(f)}: ${err.message}`); } }
      return { ok: hechos > 0, hechos, mensaje: mal.length ? (mal.length === 1 ? mal[0] : `${mal.length} archivos no se pudieron importar. ${mal[0]}`) : "" };
    }
  } catch (err) { return { ok: false, mensaje: err.code === "ENOENT" ? "Ese mapa ya no está en la carpeta." : err.message }; }
  return { ok: false };
});
ipcMain.handle("ajustes-fabrica", () => ajustesPerfil.fabrica());
ipcMain.handle("ajustes-archivo", async (e, accion) => {
  if (esDelJuego(e)) return { ok: false };
  const filters = [{ name: "Configuración de T3A app", extensions: ["json"] }];
  try {
    if (accion === "guardar") {
      const haxball = await leerAjustesHaxball(marcosHaxball()[0]);
      const r = await dialog.showSaveDialog(ventana, { title: "Guardar mi configuración", defaultPath: path.join(app.getPath("documents"), "Mi T3A app.json"), filters });
      if (r.canceled || !r.filePath) return { ok: false };
      fs.writeFileSync(r.filePath, ajustesPerfil.exportar(ajustes, haxball, app.getVersion()));
      return { ok: true, sinHaxball: !haxball };
    }
    if (accion === "cargar") {
      const r = await dialog.showOpenDialog(ventana, { title: "Cargar una configuración", properties: ["openFile"], filters });
      if (r.canceled || !r.filePaths[0]) return { ok: false };
      if (fs.statSync(r.filePaths[0]).size > 200000) return { ok: false, mensaje: "Ese archivo no es una configuración de T3A app." };
      return ajustesPerfil.importar(fs.readFileSync(r.filePaths[0], "utf8"));
    }
  } catch (err) { return { ok: false, mensaje: `No pude ${accion === "guardar" ? "guardarlo" : "abrirlo"}: ${err.message}` }; }
  return { ok: false };
});
ipcMain.handle("haxball-ajustes", async (e, accion, cambios) => {
  const marco = marcosHaxball()[0];
  if (!marco) return { ok: false, mensaje: "Esperá a que cargue Haxball y probá de nuevo." };
  if (accion === "leer") {
    const valores = await leerAjustesHaxball(marco);
    return valores ? { ok: true, valores } : { ok: false, mensaje: "No pude leer los ajustes de Haxball." };
  }
  if (accion === "aplicar") {
    const escribir = ajustesHaxball.serializar(cambios);
    if (!Object.keys(escribir).length) return { ok: false, mensaje: "No había nada para cambiar." };
    const enSala = !!(await marco.executeJavaScript(`!!document.querySelector(".game-view")`).catch(() => false));
    if (enSala) {
      const r = await dialog.showMessageBox(ventana, { type: "question", buttons: ["Aplicar y recargar", "Cancelar"], defaultId: 0, cancelId: 1,
        message: "¿Aplicar los ajustes de Haxball?", detail: "Haxball se vuelve a cargar, así que salís de la sala en la que estás." });
      if (r.response !== 0) return { ok: false };
    }
    await marco.executeJavaScript(`(() => { const d = ${JSON.stringify(escribir)}; for (const [k, v] of Object.entries(d)) localStorage.setItem(k, v); })()`);
    await guardarRecAntesDeSalir();
    juego.webContents.loadURL(HAXBALL);
    return { ok: true };
  }
  return { ok: false };
});
function nuevaClave() {
  // como la arma Haxball: una clave ECDSA P-256 → «idkey.x.y.d»
  const { privateKey } = crypto.generateKeyPairSync("ec", { namedCurve: "P-256" });
  const jwk = privateKey.export({ format: "jwk" });
  return `idkey.${jwk.x}.${jwk.y}.${jwk.d}`;
}
const claveDeHaxball = (t) => /^idkey\.[\w-]+\.[\w-]+\.[\w-]+$/.test(String(t || "").trim());
function limpiarPerfil(p) {
  const n = (v, max) => String(v ?? "").trim().slice(0, max);
  const bandera = PAISES.some(([c]) => c === p.bandera) ? p.bandera : "auto";
  const extra = p.extrapolacion != null && Number.isFinite(Number(p.extrapolacion)) && String(p.extrapolacion).trim() !== "" ? Math.max(0, Math.min(1000, Math.round(Number(p.extrapolacion)))) : null;
  return { id: n(p.id, 40) || crypto.randomUUID(), nombre: n(p.nombre, 25), avatar: [...n(p.avatar, 8)].slice(0, 2).join(""), bandera,
           extrapolacion: extra, nota: n(p.nota, 200), clave: claveDeHaxball(p.clave) ? String(p.clave).trim() : null,
           foto: ["discord", "propia"].includes(p.foto) ? p.foto : "",
           fotoPropia: /^data:image\/png;base64,[\w+/=]+$/.test(String(p.fotoPropia || "")) && p.fotoPropia.length < 200000 ? p.fotoPropia : null };
}
ipcMain.handle("perfiles", async (e, accion, dato) => {
  if (esDelJuego(e) && accion !== "usar") return { ok: false };  // desde Haxball sólo se puede elegir un perfil (la pantalla de inicio)
  ajustes.perfiles = Array.isArray(ajustes.perfiles) ? ajustes.perfiles : [];
  const guardarYAvisar = () => { guardarAjustes(); aLosMarcos("ajustes"); interfaz?.webContents.send("ajustes", ajustes); return { ...ajustes }; };
  if (accion === "clave-nueva") return nuevaClave();
  if (accion === "clave-valida") return claveDeHaxball(dato);
  if (accion === "importar") {
    if(ajustes.perfiles.length>=30)return {ok:false,mensaje:"Ya tienes 30 perfiles. Borra uno antes de importar."};
    // el primer perfil: lo que Haxball ya tiene guardado
    const d = await leerDeHaxball();
    if (!d) return { ok: false, mensaje: "Entrá una vez a Haxball (con tu nick) y probá de nuevo." };
    let bandera = "auto";
    try { bandera = JSON.parse(d.geo || "null")?.code?.toLowerCase() || "auto"; } catch { /* sin bandera elegida */ }
    const p = limpiarPerfil({ nombre: d.nombre || "Mi perfil", avatar: d.avatar || "", bandera, extrapolacion: d.extrapolacion, clave: d.clave });
    ajustes.perfiles = [...ajustes.perfiles, p].slice(0, 30);
    ajustes.perfilActivo = p.id;
    guardarYAvisar();
    return { ok: true, id: p.id };
  }
  if (accion === "guardar") {
    const p = limpiarPerfil(dato || {});
    if (!p.nombre) return { ok: false, mensaje: "Ponele un nombre." };
    const i = ajustes.perfiles.findIndex((x) => x.id === p.id);
    if(i<0&&ajustes.perfiles.length>=30)return {ok:false,mensaje:"Ya tienes 30 perfiles. Borra uno antes de crear otro."};
    if (i >= 0) ajustes.perfiles[i] = p; else ajustes.perfiles = [...ajustes.perfiles, p];
    guardarYAvisar();
    return { ok: true, id: p.id };
  }
  if (accion === "borrar") {
    ajustes.perfiles = ajustes.perfiles.filter((x) => x.id !== dato);
    if (ajustes.perfilActivo === dato) ajustes.perfilActivo = "";
    guardarYAvisar();
    return { ok: true };
  }
  if (accion === "usar") {
    const p = ajustes.perfiles.find((x) => x.id === dato);
    if (!p) return { ok: false, mensaje: "Ese perfil ya no está." };
    const marco = marcosHaxball().find((f) => /\/game\.html/i.test(f.url)) || marcosHaxball()[0];
    if (!marco) return { ok: false, mensaje: "Esperá a que cargue Haxball y probá de nuevo." };
    const enSala = !!(await marco.executeJavaScript(`!!document.querySelector(".game-view")`).catch(() => false));
    if (enSala) {
      const r = await dialog.showMessageBox(ventana, { type: "question", buttons: ["Cambiar de perfil", "Cancelar"], defaultId: 0, cancelId: 1,
        message: `¿Usar el perfil «${p.nombre}»?`, detail: "Haxball se vuelve a cargar, así que salís de la sala en la que estás." });
      if (r.response !== 0) return { ok: false };
    }
    const pais = PAISES.find(([c]) => c === p.bandera);
    const escribir = {
      player_name: p.nombre, avatar: p.avatar || null,
      geo_override: pais ? JSON.stringify({ lat: pais[2], lon: pais[3], code: pais[0] }) : null,
      extrapolation: p.extrapolacion === null ? null : String(p.extrapolacion),
    };
    if (p.clave) escribir.player_auth_key = p.clave;  // sin clave propia, queda la que ya tenía Haxball
    await marco.executeJavaScript(`(() => { const d = ${JSON.stringify(escribir)};
      for (const [k, v] of Object.entries(d)) { if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } })()`);
    ajustes.perfilActivo = p.id;
    ajustes.nickManual = "";
    guardarYAvisar();
    await guardarRecAntesDeSalir();
    juego.webContents.loadURL(HAXBALL);
    return { ok: true };
  }
  return { ok: false };
});

// ---------- Discord: vincular la cuenta (sólo nombre y foto) y las fotos en la cancha ----------
// «Vincular Discord» abre el permiso de Discord (scope identify) con la app del bot del club; con el permiso se leen
// tu nombre y tu foto y la llave se tira enseguida (no se guarda). Para que ande, la app de Discord tiene que tener
// http://127.0.0.1/callback en OAuth2 → Redirects.
const PUERTO_VUELTA = 53134;
const VUELTA_DISCORD = `http://127.0.0.1:${PUERTO_VUELTA}/callback`;  // la que hay que agregar en OAuth2 → Redirects
const FALTA_REDIRECT = `Si Discord dijo «redirect_uri no válido»: en discord.com/developers → la app de T3A BOT → OAuth2 → Redirects, agregá ${VUELTA_DISCORD} y guardá.`;
async function aDatoUrl(url, lado = 128) {
  const r = await fetch(url);
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  const img = nativeImage.createFromBuffer(Buffer.from(await r.arrayBuffer()));
  if (img.isEmpty()) throw new Error("no es una imagen");
  return img.resize({ width: lado, height: lado, quality: "best" }).toDataURL();
}
// lo que vuelve de Discord (en la ventana de la app o en el navegador): la llave se usa una vez y se tira
async function cuentaDesdeVuelta(params, estado, usar) {
  if (params.get("state") !== estado) return { ok: false, mensaje: "La respuesta de Discord no coincide. Probá de nuevo." };
  const llave = params.get("access_token");
  if (!llave) return { ok: false, mensaje: params.get("error") === "access_denied" ? "Cancelaste el permiso." : FALTA_REDIRECT };
  if (usar) return usar(llave);
  try {
    const r = await fetch("https://discord.com/api/v10/users/@me", { headers: { Authorization: `Bearer ${llave}` } });
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    const u = await r.json();
    const fotoUrl = u.avatar ? `https://cdn.discordapp.com/avatars/${u.id}/${u.avatar}.png?size=128`
      : `https://cdn.discordapp.com/embed/avatars/${Number(BigInt(u.id) >> 22n) % 6}.png`;
    let foto = null;
    try { foto = await aDatoUrl(fotoUrl); } catch { /* sin foto */ }
    ajustes.discordCuenta = { id: u.id, usuario: u.username, nombre: u.global_name || u.username, foto };
    guardarAjustes(); aLosMarcos("ajustes"); interfaz?.webContents.send("ajustes", ajustes);
    return { ok: true };
  } catch { return { ok: false, mensaje: "No pude leer tu cuenta de Discord. Probá de nuevo." }; }
}
// permiso: qué se le pide a Discord. usar: qué hacer con la llave (si no, sólo se leen nombre y foto)
function vincularDiscord(modo, { permiso = "identify", usar = null } = {}) {
  // para vincular se usa la app de T3A BOT (la del club, que tiene el redirect); el «Application ID» de Ajustes es
  // otra cosa: la app de «Jugando T3A app» en tu perfil, y sólo se usa si todavía no se sabe la del club
  const app = String(DISCORD_APP || datosClub?.discord?.app || ajustes.discordAppId || "").trim();
  if (!/^\d{15,22}$/.test(app)) return Promise.resolve({ ok: false, mensaje: "Todavía no sé la app de Discord del club: abrí la lista de salas un momento y probá de nuevo." });
  const estado = crypto.randomBytes(12).toString("hex");
  const q = new URLSearchParams({ client_id: app, response_type: "token", scope: permiso, redirect_uri: VUELTA_DISCORD, state: estado, prompt: "consent" });
  const url = `https://discord.com/oauth2/authorize?${q}`;
  if (modo === "navegador") return vincularEnNavegador(url, estado, usar);
  return new Promise((listo) => {
    const ventanaLogin = new BrowserWindow({ width: 520, height: 820, title: "Vincular Discord",
      autoHideMenuBar: true, backgroundColor: "#1c0608", webPreferences: { sandbox: true, contextIsolation: true, partition: "vincular-discord" } });
    let terminado = false;
    const terminar = (r) => { if (terminado) return; terminado = true; try { ventanaLogin.close(); } catch { /* ya */ } listo(r); };
    const mirar = async (e, destino) => {
      if (!String(destino).startsWith(VUELTA_DISCORD)) return;
      e.preventDefault();
      terminar(await cuentaDesdeVuelta(new URLSearchParams(String(destino).split("#")[1] || String(destino).split("?")[1] || ""), estado, usar));
    };
    ventanaLogin.webContents.on("will-redirect", mirar);
    ventanaLogin.webContents.on("will-navigate", mirar);
    ventanaLogin.webContents.setWindowOpenHandler(() => ({ action: "deny" }));
    ventanaLogin.on("closed", () => terminar({ ok: false, mensaje: FALTA_REDIRECT }));
    ventanaLogin.loadURL(url);
  });
}
// con el navegador: Discord vuelve a http://127.0.0.1:53134/callback, donde la app escucha un ratito (5 minutos, sólo
// en esta PC). La llave viene después del #, que el navegador no manda: una paginita la lee y se la pasa a la app.
let servidorVuelta = null;
function vincularEnNavegador(url, estado, usar) {
  const http = require("http");
  try { servidorVuelta?.close(); } catch { /* ya */ }
  return new Promise((listo) => {
    let terminado = false;
    const terminar = (r) => { if (terminado) return; terminado = true; clearTimeout(reloj); setTimeout(() => { try { servidor.close(); } catch { /* ya */ } }, 1500); listo(r); };
    const pagina = (titulo, texto) => `<!doctype html><meta charset="utf-8"><title>T3A app</title><body style="margin:0;height:100vh;display:grid;place-items:center;background:#120304;color:#f3e6cc;font:16px 'Segoe UI',sans-serif;text-align:center"><div><h1 style="font-size:34px;margin:0 0 10px">${titulo}</h1><p style="color:#9b9ea6;margin:0">${texto}</p></div>`;
    const servidor = servidorVuelta = http.createServer(async (pedido, resp) => {
      const u = new URL(pedido.url, `http://127.0.0.1:${PUERTO_VUELTA}`);
      resp.setHeader("Content-Type", "text/html; charset=utf-8");
      if (u.pathname === "/callback") {
        // la paginita: manda lo que hay después del # a /listo (sin la llave en el historial del navegador)
        return resp.end(`<!doctype html><meta charset="utf-8"><script>const h=location.hash.slice(1)||location.search.slice(1);history.replaceState(null,"","/callback");location.replace("/listo?"+h);</script>`);
      }
      if (u.pathname === "/listo") {
        const r = await cuentaDesdeVuelta(u.searchParams, estado, usar);
        resp.end(r.ok ? pagina("¡Listo!", "Tu Discord quedó vinculado. Podés cerrar esta pestaña y volver a T3A app.")
                      : pagina("No se pudo", r.mensaje || ""));
        if (r.ok) mostrarVentana();
        return terminar(r);
      }
      resp.statusCode = 404; resp.end("");
    });
    const reloj = setTimeout(() => terminar({ ok: false, mensaje: "Pasaron 5 minutos sin respuesta de Discord. Probá de nuevo." }), 5 * 60 * 1000);
    servidor.on("error", () => terminar({ ok: false, mensaje: `No pude escuchar en el puerto ${PUERTO_VUELTA}: cerrá otra T3A app abierta y probá de nuevo.` }));
    servidor.listen(PUERTO_VUELTA, "127.0.0.1", () => shell.openExternal(url));
  });
}
ipcMain.handle("discord-cuenta", async (e, accion) => {
  if (esDelJuego(e)) return null;
  if (accion === "vincular" || accion === "vincular-navegador") {
    await traerProximos();
    return vincularDiscord(accion === "vincular-navegador" ? "navegador" : "app");
  }
  if (accion === "desvincular") {
    ajustes.discordCuenta = null;
    for (const p of ajustes.perfiles || []) if (p.foto === "discord") p.foto = "";
    guardarAjustes(); aLosMarcos("ajustes"); interfaz?.webContents.send("ajustes", ajustes);
    return { ok: true };
  }
  return null;
});
ipcMain.handle("elegir-foto", async (e) => {
  if (esDelJuego(e)) return null;
  const r = await dialog.showOpenDialog(ventana, { title: "Elegí una foto para tu avatar", properties: ["openFile"],
    filters: [{ name: "Imágenes", extensions: ["png", "jpg", "jpeg", "webp", "gif", "bmp"] }] });
  if (r.canceled || !r.filePaths[0]) return null;
  const img = nativeImage.createFromPath(r.filePaths[0]);
  if (img.isEmpty()) return { ok: false, mensaje: "Esa imagen no se pudo abrir." };
  const { width: w, height: h } = img.getSize(), lado = Math.min(w, h);
  const cuadrada = img.crop({ x: Math.floor((w - lado) / 2), y: Math.floor((h - lado) / 2), width: lado, height: lado });  // el centro, cuadrado
  return { ok: true, foto: cuadrada.resize({ width: 128, height: 128, quality: "best" }).toDataURL() };
});
// Obtener la imagen del balón sin recortar: el editor sólo guarda una textura final
// de 128 px para usar en el juego. La imagen fuente es local y no se envía al juego.
ipcMain.handle("elegir-foto-balon", async e=>{
  if(e.sender!==interfaz?.webContents)return null;
  try{
    const r=await dialog.showOpenDialog(ventana,{title:"Elegir imagen del balón",properties:["openFile"],filters:[{name:"Imágenes",extensions:["png","jpg","jpeg","webp","gif","bmp"]}]});
    if(r.canceled||!r.filePaths[0])return null;
    if(fs.statSync(r.filePaths[0]).size>30*1024*1024)return {ok:false,mensaje:"Elegí una imagen de menos de 30 MB."};
    const img=nativeImage.createFromPath(r.filePaths[0]);
    if(img.isEmpty())return {ok:false,mensaje:"No se pudo abrir la imagen."};
    const {width:w,height:h}=img.getSize(), factor=Math.min(1,768/Math.max(w,h));
    const origen=(factor<1?img.resize({width:Math.max(1,Math.round(w*factor)),height:Math.max(1,Math.round(h*factor)),quality:"best"}):img).toDataURL();
    if(!origen.startsWith("data:image/png;base64,")||origen.length>3500000)return {ok:false,mensaje:"No se pudo preparar la imagen."};
    return {ok:true,foto:origen};
  }catch{return {ok:false,mensaje:"No se pudo leer la imagen."};}
});
// Fotos del club: registro independiente del cronograma y de las grabaciones.
const {crearLector:crearLectorFotos,bytesLimitados,urlValida}=require("./fotos-club.cjs");
const leerFotosClub=crearLectorFotos();
const fotosBajadas=new Map();
async function fotoDe(url){
  if(!urlValida(url))return null;
  if(fotosBajadas.has(url))return fotosBajadas.get(url);
  const p=(async()=>{
    try{
      const r=await fetch(url,{redirect:"error",signal:AbortSignal.timeout(6000)});
      if(!/^image\/png(?:;|$)/i.test(r.headers.get("content-type")||""))return null;
      const img=nativeImage.createFromBuffer(await bytesLimitados(r,128*1024));
      if(img.isEmpty())return null;
      return img.resize({width:64,height:64,quality:"best"}).toDataURL();
    }catch{return null;}
  })();
  fotosBajadas.set(url,p);
  const dato=await p;
  if(!dato&&fotosBajadas.get(url)===p)fotosBajadas.delete(url);
  return dato;
}
function miFoto() {
  const p = (ajustes.perfiles || []).find((x) => x.id === ajustes.perfilActivo);
  const cual = p ? p.foto : (ajustes.discordCuenta ? "discord" : "");
  if (cual === "propia" && p?.fotoPropia) return p.fotoPropia;
  if (cual === "discord" && ajustes.discordCuenta?.foto) return ajustes.discordCuenta.foto;
  return null;
}
let fotosClubPendientes=null;
async function cargarFotosClub(){
  if(fotosClubPendientes)return fotosClubPendientes;
  fotosClubPendientes=(async()=>{
    const registro=await leerFotosClub(), activos=new Set(registro.map(f=>f.foto));
    for(const url of fotosBajadas.keys())if(!activos.has(url))fotosBajadas.delete(url);
    const club=Object.create(null);
    for(let i=0;i<registro.length;i+=6){
      await Promise.all(registro.slice(i,i+6).map(async f=>{
        const dato=await fotoDe(f.foto);if(dato)club[f.nick]=dato;
      }));
    }
    return club;
  })();
  try{return await fotosClubPendientes;}finally{fotosClubPendientes=null;}
}
ipcMain.handle("fotos-cancha", async () => {
  if(ajustes.fotosCancha===false||ajustes.modoCompetitivo===true)return {mia:null,club:{}};
  const club=await cargarFotosClub();
  if(ajustes.fotosCancha===false||ajustes.modoCompetitivo===true)return {mia:null,club:{}};
  return {mia:miFoto(),club};
});

// ---------- silenciar a alguien en el chat (sólo para vos: los demás lo siguen viendo) ----------
function silenciar(nick, quitar) {
  const n = String(nick || "").trim().slice(0, 40);
  if (!n) return;
  ajustes.silenciados = quitar ? ajustes.silenciados.filter((x) => x !== n) : [...new Set([...ajustes.silenciados, n])];
  guardarAjustes();
  aLosMarcos("ajustes", ajustes);
  interfaz?.webContents.send("ajustes", ajustes);
}

// ---------- la puerta: sólo entra quien tiene el rol en el Discord de T3A (acceso.js) ----------
let conAcceso = false, puerta = null, acceso = null, avisoPuerta = "";
function mostrarPuerta() {
  if (puerta && !puerta.isDestroyed()) { puerta.show(); return puerta.focus(); }
  puerta = new BrowserWindow({ width: 460, height: 580, resizable: false, title: "T3A app", autoHideMenuBar: true, backgroundColor: "#120304",
    icon: RECURSO("icono.png"), webPreferences: { preload: path.join(__dirname, "preload-puerta.js"), contextIsolation: true, sandbox: true } });
  puerta.setMenu?.(null);
  puerta.loadFile("puerta.html");
  puerta.on("closed", () => { puerta = null; });
}
function abrirApp() {
  conAcceso = true;
  const vieja = puerta;
  mostrarVentana();           // primero la app, así cerrar la puerta no la cierra entera
  vieja?.destroy();
}
ipcMain.handle("puerta-aviso", () => avisoPuerta);
ipcMain.handle("puerta-entrar", async (e, modo) => {
  if (!puerta || e.sender !== puerta.webContents) return null;
  return vincularDiscord(modo === "navegador" ? "navegador" : "app", { permiso: PERMISO_ACCESO,
    usar: async (llave) => { const r = await acceso.entrar(llave); if (r.ok) abrirApp(); return r; } });
});

// ---------- arranque ----------
if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  // otra vez abierto (doble clic, o una tarea del clic derecho en la barra de tareas): se usa la que ya está
  app.on("second-instance", (e, argv) => { if (process.env.RIVERHAX_DEBUG) console.log("[segunda]", argv.join(" ")); if (tareaDe(argv)) hacerTarea(argv); else mostrarVentana(); });
  if(gpuMigrada||graficaMigrada||arranqueVideo.volvio||migradoRasgado||videoSeguro)guardarAjustes();
  // Nunca relanza durante un partido: prepara Automático para el próximo inicio.
  app.on("child-process-gone", (_e, detalle) => {
    if(cerrandoVideo||!video.falloGpuD3D12(videoAhora.grafica,detalle))return;
    fallosGpuD3D12++;
    if(video.esD3D12(ajustes.grafica)){
      ajustes.grafica="auto";
      guardarAjustes();
      try{interfaz?.webContents.send("ajustes",ajustes);}catch{}
    }
  });
  if(arranqueVideo.interruptores.length)video.probar(MARCA_VIDEO);
  app.whenReady().then(async () => {
    if(fs.existsSync(MARCA_CACHE)){
      try{fs.unlinkSync(MARCA_CACHE);resultadoCache=video.limpiarCaches(app.getPath("userData"));}catch{resultadoCache={borrados:[],fallos:["caché"]};}
    }
    ponerRendimientoPC();
    configurarDiscord();
    ponerArranque();
    if (ajustes.arrancarConWindows) crearBandeja();
    acceso = crearAcceso({ archivo: path.join(app.getPath("userData"), "acceso.json"), cifrado: safeStorage });
    const recordado = await acceso.recordado();
    conAcceso = conAcceso || recordado.ok;
    avisoPuerta = recordado.mensaje || "";
    const tarea = tareaDe(process.argv);
    const soloBandeja = process.argv.includes("--bandeja") && bandeja;
    if (tarea === "pagina") {  // desde la barra de tareas, sin T3A app abierto
      await hacerTarea(process.argv);
      if (!bandeja) return app.quit();
    } else if (!soloBandeja) {
      crearVentana();
      if (tarea && conAcceso) hacerTarea(process.argv);
    }
    traerProximos().then(revisarAvisos);
    setInterval(()=>{if(ab.timersLegacy||!partido.enSala)void traerProximos();}, 5 * 60 * 1000);
    setInterval(revisarAvisos, 30 * 1000);
    if (arranqueVideo.volvio||gpuMigrada) guardarAjustes();
    if (arranqueVideo.interruptores.length) setTimeout(() => video.anduvo(MARCA_VIDEO), 20000);
    setTimeout(buscarActualizaciones, 10 * 1000);
    // Sondeo ligero: no descarga ni reinicia si se está jugando. Comprobación de Releases cada hora.
    setInterval(()=>{if(!ab.timersLegacy&&!libreParaActualizar())return;actualizadorT3A?.tick();ofrecerActualizacion();if(ajustes.actualizacionesAutomaticas!==false&&libreParaActualizar()&&estadoActualizacion.estado==="desconocido")buscarActualizaciones();},2000).unref?.();
    setInterval(buscarActualizaciones,60*60*1000).unref?.();
  });
  let saliendo = false;
  app.on("before-quit", (e) => {
    cerrandoVideo=true;
    if(ventanaDx12&&!ventanaDx12.isDestroyed())ventanaDx12.destroy();
    const tecladoRestaurado=tecladoWindows.cerrar();
    if(!tecladoRestaurado.ok)console.warn(tecladoRestaurado.mensaje);
    visorNativo.cerrar();
    presentador.cerrar();rawMonitor.cerrar();
    video.anduvo(MARCA_VIDEO);  // se cerró bien
    presencia.cerrar();
    if (ventanaSala && !saliendo) {  // primero se guarda la rec de la sala
      e.preventDefault();
      saliendo = true;
      cerrarSala().finally(() => app.quit());
    }
  });
  app.on("window-all-closed", () => { if (!bandeja) app.quit(); });
}
