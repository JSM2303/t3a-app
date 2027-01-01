// Cambios de T3A adentro del juego de Haxball (el archivo game-min.js que baja haxball.com).
// Cuando Haxball lo pide, la app lo baja igual, le aplica estos cambios y se lo pasa. Cada cambio busca un patrón del
// código (no nombres fijos, que cambian cuando Haxball se actualiza): si el patrón no está, ese cambio no se aplica y el
// juego carga igual que siempre. Cualquier otro pedido pasa sin tocar. Se apaga en Ajustes → Avanzado.
const fs=require("fs"),path=require("path");
const ES_JUEGO = /^https:\/\/(www\.|html5\.)?haxball\.com\/[^?#]*\/game-min\.js(\?|$)/;

// [nombre, qué hace (para Ajustes), función que recibe el texto y devuelve el texto cambiado o null si no encontró el patrón]
const { tiempoCine,encuadreCine,muestraCine,puntoCine,resolucionReplay }=require("./repeticion");
const { gigliotti } = require("./gigliotti");
const { crearEstadisticas, estadisticasSala } = require("./estadisticas");
const { reconocerVictoria }=require("./victoria");
const { presentacionSala } = require("./presentacion");
const { crearCacheCanchaEstatica } = require("./cache-cancha-estatica");
const { capaSala, encontrarNombres, CAPA_BASE, crearPlanificador, crearPlanificadorFluido,crearGuardianLatencia,resumirRuta,encuadrePanoramico,crearProtectorRed } = require("./capa_sala"), { estadioSala, ESTADIO_BASE } = require("./estadio");

// cambia un pedazo que tiene que estar una sola vez (si está dos veces o ninguna, no se arriesga)
function unaVez(js, re, por) {
  const todas = js.match(new RegExp(re.source, "g"));
  return todas && todas.length === 1 ? js.replace(re, por) : null;
}

// Jugar siempre del mismo lado: se espeja el dibujo (sin dar vuelta nombres ni camisetas) y se cambian izquierda y derecha
// en lo que se manda. Van las cuatro partes juntas o ninguna: con una sola, las teclas irían al revés de lo que se ve.
function espejar(js, N, ab={}) {
  const E = "(window.__RC&&window.__RC.espejo())";
  const equipo = js.match(/\?\w\.[\w$]+\[a\.[\w$]+\.([\w$]+)\]:a\./);
  const teclado = js.match(/([\w$]+)\(\)\{let a=0;this\.[\w$]+\.has\("Up"\)[^{}]*a!=this\.([\w$]+)\)\{this\.\2=a;let b=new [\w$]+;b\.input=a;this\.[\w$]+\(b\)\}\}/);
  if(equipo)N.numEquipo=equipo[1];
  if (!equipo || !teclado) return null;
  if(ab.entradaOriginal)return js; // Sin espejo visual ni inversión de teclas; ambos siempre juntos.
  const pasos = [
    [/(this\.([\w$]+)\.)scale\(h,h\)(;this\.\2\.translate\(-this\.)/, `$1scale(${E}?-h:h,h)$3`],
    [/(this\.([\w$]+)\.translate\(a\.[\w$]+\.x,a\.[\w$]+\.y\),this\.\2\.)scale\(b,b\)/, `$1scale(${E}?-b:b,b)`],
    [/(\(a,b,c\)\{)(a\.drawImage\(this\.[\w$]+\.canvas,0,0,160,34,b-40,c-34,80,17\))\}/, `$1if(${E}){a.save();a.translate(2*b,0);a.scale(-1,1);$2;a.restore()}else $2}`],
    [/b\.input=a;this\./, "b.input=window.__RC?window.__RC.entrada(a,this):a;this."],
  ];
  for (const [re, por] of pasos) { js = unaVez(js, re, por); if (!js) return null; }
  Object.assign(N, { numEquipo: equipo[1], mandarTeclas: teclado[1], ultimasTeclas: teclado[2] });
  return js;
}
// Observar DESPUÉS del método nativo que entrega el cambio de controles.
 // No envuelve, espera, repite ni cambia el mensaje. Si el patrón cambia,
 // la capa conserva el antiguo observador DOM y los controles nativos.
function engancharRespuesta(js,N,ab={}){
  N.respuestaEnganchada=false;
  // En A/B original se conserva el hook pasivo para medir ambas variantes.
  const re=/([\w$]+\(\)\{let a=0;this\.[\w$]+\.has\("Up"\)[^{}]*a!=this\.([\w$]+)\)\{this\.\2=a;let b=new [\w$]+;b\.input=(?:a|window\.__RC\?window\.__RC\.entrada\(a,this\):a);this\.[\w$]+\(b\))(\}\})/;
  const nuevo=unaVez(js,re,"$1;window.__RC&&window.__RC.entradaEntregada&&window.__RC.entradaEntregada();$3");
  if(!nuevo)return js;
  N.respuestaEnganchada=true;return nuevo;
}
// Las camisetas: dónde el dibujo del jugador pregunta cuál le toca, y cómo se llaman el ángulo, la letra y los colores
function cambiarCamisetas(js, N) {
  const campos = js.match(/\(a,b\)\{if\(a\.([\w$]+)!=b\.\1\|\|a\.([\w$]+)!=b\.\2\)return!1;a=a\.([\w$]+);b=b\.\3;/);
  if (!campos || !js.includes(`.${campos[1]}/128)`)) return null;
  const re = /let c=([\w$.]+\.v\(\)\?b\.[\w$]+\[a\.([\w$]+)\.([\w$]+)\]:a\.\2\.[\w$]+),/, sitio = js.match(re);
  const nuevo = sitio && unaVez(js, re, "let c=window.__RC?window.__RC.camiseta($1,a.$2.$3):$1,");
  if (nuevo) Object.assign(N, { kitAngulo: campos[1], kitLetra: campos[2], kitColores: campos[3], kitEquipo: sitio[3] });
  return nuevo;
}
// Avisar falseo: hay que saber cuándo una patada mía cuenta de verdad (el sonido de la patada sale justo ahí)
function escucharPatadas(js, N) {
  const patada = js.match(/&&\(null!=this\.[\w$]+\.([\w$]+)&&this\.[\w$]+\.\1\(d\),d\.[\w$]+=!1,/), tecla = js.match(/0==\(d\.([\w$]+)&16\)&&\(d\.[\w$]+=!1\)/);
  if (!patada || !tecla) return null;
  const nuevo = unaVez(js, new RegExp("(\\ba\\." + patada[1].replace(/\$/g, "\\$") + "=function\\()(\\)\\{)"), "$1d$2window.__RC&&window.__RC.pateo(d);");
  if (nuevo) N.teclas = tecla[1];
  return nuevo;
}

// Conserva el botón nativo desde que Haxball resuelve su data-hook, incluso antes
// de insertarlo en el DOM. No modifica el manejador de grabación ni la descarga.
function registrarRecNativa(b){
  try{
    if(b?.matches?.('[data-hook="rec-btn"]')&&window.__t3aRecBoton!==b){
      window.__t3aRecBoton=b;
      // Puente de eventos booleanos: funciona incluso si contextIsolation no
      // permite pasar la referencia HTMLElement mediante CustomEvent.detail.
      if(!window.__t3aRecPuente){
        window.__t3aRecPuente=true;
        document.addEventListener("t3a-rec-nativo-disponible",e=>{if(window.__t3aRecBoton)e.preventDefault();});
        document.addEventListener("t3a-rec-nativo-activo",e=>{const x=window.__t3aRecBoton;if(x&&(x.classList.contains("active")||/stop|parar|detener/i.test(x.textContent||"")))e.preventDefault();});
        document.addEventListener("t3a-rec-nativo-deshabilitado",e=>{if(window.__t3aRecBoton?.disabled)e.preventDefault();});
        document.addEventListener("t3a-rec-nativo-click",e=>{const x=window.__t3aRecBoton;if(x&&!x.disabled){x.click();e.preventDefault();}});
      }
      b.addEventListener("click",()=>{if(window.__t3aRecBoton===b)document.dispatchEvent(new Event("t3a-rec-nativo-manual"));},true);
      queueMicrotask(()=>{try{document.dispatchEvent(new CustomEvent("t3a-rec-boton",{detail:b}));}catch{}});
    }
  }catch{}
  return b;
}
function engancharRecNativa(js){
  const re=/(?<![\w$.])[\w$]+(?:\.[\w$]+)*\.get\(["']rec-btn["']\)/g;
  if(!re.test(js))return null;
  return js.replace(re,m=>`(${registrarRecNativa})(${m})`);
}

const PARCHES = [
  ["rec-nativa", "Conservar el grabador nativo aunque se cierre el menú de la sala", engancharRecNativa],
  ["zoom89", "Zoom con 8 y 9 (2,75x y 3x), además del 0 al 7 de Haxball", (js) => {
    // en las salas y en el visor de recs: «case 55:<si es tecla de control, al juego; si no> b.ia(7);break;»
    const re = /case 55:([^;]{1,80}?)\.ia\(7\);break;/g;
    if (!re.test(js)) return null;
    return js.replace(/case 55:([^;]{1,80}?)\.ia\(7\);break;/g,
      (todo, antes) => `${todo}case 56:${antes}.ia(8);break;case 57:${antes}.ia(9);break;`);
  }],
  ["enlace", "El código de la sala en la que estás (el mismo del botón Link), para Recientes y para Discord", (js) =>
    unaVez(js, /(static [\w$]+\(a,b\)\{)(return""\+[\w$.]+\.location\.origin\+"\/play\?c="\+a\+)/, "$1window.__rvSala={c:\"\"+a,p:!!b};$2")],
  ["capa", "La capa de T3A en la cancha: último toque, halo, estela, minimapa y grosores", (js, ab={}) => {
    const N = encontrarNombres(js);
    if (!N) return null;
    const pasos = [
      // el dibujador: (a = la sala, b = mi número). Ahí empieza cada cuadro
      [/(\(a,b\)\{)(var c=window\.performance\.now\(\);let d=\(c-this\.[\w$]+\)\/1E3;)/, "$1window.__RC&&window.__RC.inicio(a,b,this);$2"],
      // la cancha ya está dibujada y todavía no los discos: va lo de abajo
      [/(this\.([\w$]+)\.lineWidth=)3;this\.([\w$]+)\(c\.([\w$]+)\);(this\.([\w$]+)\(c\.([\w$]+)\);)/,
        (todo, pref, ctx, fondo, est, segs, segFn, segArg) => `${pref}window.__RC?window.__RC.lineas():3;window.__RC&&window.__RC.fondoReplay(this.${ctx},c.${est});if(window.__TP&&window.__TP.canchaCompleta){window.__TP.canchaCompleta(this,"${ctx}",this.${fondo},c.${est},this.${segFn},c.${segArg});}else{window.__TP?window.__TP.fondo(this.${ctx},this,this.${fondo},c.${est}):this.${fondo}(c.${est});${segs}}window.__RC&&window.__RC.abajo(this.${ctx},a);`],
      // el borde de los discos
      [/(this\.[\w$]+\.lineWidth=)2(;f=0;for\()/, "$1window.__RC?window.__RC.borde():2$2"],
      // terminó la cancha y sigue lo de la pantalla (pausa, goles): va lo de arriba
      // (con lo que ocupan el marcador de arriba y el chat de abajo, para no quedar tapado)
      [/this\.([\w$]+)\.lineWidth=3;this\.\1\.resetTransform\(\);this\.\1\.translate\(this\.([\w$]+)\.width\/2,([\w$]+)\+\(this\.\2\.height-\3-([\w$]+)\)\/2\)/,
        (todo, c, lienzo, marcador, chat) => `window.__RC&&window.__RC.arriba(this.${c},a,${marcador},${chat});${todo}`],
      // el halo de siempre, sólo si no está el nuestro
      [/null!=g&&(this\.[\w$]+\(g\.[\w$]+\);)(?=this\.[\w$]+\.lineWidth=)/, "null!=g&&!(window.__RC&&window.__RC.sinHalo())&&$1"],
      // las flechas de los que quedan afuera
      [/(this\.([\w$]+)\.rotate\(c\);)(this\.\2\.beginPath\(\);this\.\2\.moveTo\(15,0\))/,
        "$1window.__RC&&this.$2.scale(window.__RC.flechas(),window.__RC.flechas());$3"],
    ];
    // el reloj de la sala: cada cuadro se pide por la capa, que puede ir más rápido que el monitor. En la sala y en el
    // visor de recs; si no está justo así, queda el de Haxball (los otros pasos valen igual)
    const reloj = /(this\.([\w$]+)\s*=\s*)window\.requestAnimationFrame\s*(\([\w$]+\(this,this\.[\w$]+\)\))/g;
    const cancelables=new Set([...js.matchAll(/window\.cancelAnimationFrame\(this\.([\w$]+)\)/g)].map(m=>m[1]));
    const campos=new Set([...js.matchAll(reloj)].filter(m=>cancelables.has(m[2])).map(m=>m[2]));
    if(campos.size&&ab.reloj!=="original"){
      js=js.replace(reloj,(todo,asignacion,campo,args)=>campos.has(campo)?
        asignacion+"(window.__RC?window.__RC.cuadro"+args+":window.requestAnimationFrame"+args+")":todo);
      js=js.replace(/window\.cancelAnimationFrame\((this\.([\w$]+))\)/g,(todo,arg,campo)=>campos.has(campo)?
        "(window.__RC?window.__RC.cancelar("+arg+"):window.cancelAnimationFrame("+arg+"))":todo);
    }
    N.relojEnganchado=ab.reloj==="original"?0:campos.size;
    // cada renglón de la lista de jugadores dice de qué jugador es (para el VOS); si no está así, el VOS va por nick
    js = js.replace(/this\.([\w$]+)\.ondragstart=function\((\w)\)\{\2\.dataTransfer\.setData\("player",[\w$]+\.[\w$]+\(\w\.([\w$]+)\)\)\}/,
      "this.$1.dataset.rvId=this.$3;$&");
    // con más cuadros que el monitor, el «canvas de baja latencia» no frena: junta segundos de cola y se ve el pasado.
    // Con la arena o FPS extra, Haxball usa el canvas común para presentar cuadros completos sin recreaciones al iniciar.
    js = unaVez(js, /([\w$]+\(a\)\{var b=)([\w$.]+\.v\(\))(;if\(this\.([\w$]+)\.[\w$]+!=b\)\{let c=this\.\4\.[\w$]+;this\.\4=new )/,
      "$1$2&&!(window.__RC&&window.__RC.rapido())$3") || js;
    for (const [re, por] of pasos) { js = unaVez(js, re, por); if (!js) return null; }
    // Sólo modifica la rutina de dibujo de segmentos, nunca los datos del estadio.
    const arco = js.match(/\{if\(a\.([\w$]+)\)\{this\.[\w$]+\.beginPath\(\);\s*this\.[\w$]+\.strokeStyle=[\w$]+\.[\w$]+\(a\.([\w$]+)\);\s*var b=a\.([\w$]+)\.([\w$]+),\s*c=a\.([\w$]+)\.([\w$]+);\s*if\(0!=0\*a\.([\w$]+)\)/);
    if (arco && arco[1] === N.segVisible && arco[3] === N.segDe && arco[5] === N.segA && arco[4] === arco[6] && arco[7] === N.segCurva) {
      const fragmento = arco[0];
      if (js.indexOf(fragmento) === js.lastIndexOf(fragmento)) {
        N.segColor = arco[2]; N.segPos = arco[4];
        js = js.replace(fragmento, () => fragmento.replace(`if(a.${N.segVisible})`, `if(a.${N.segVisible}&&!(window.__TP&&window.__TP.ocultarSegmento(a)))`));
      }
    }
    js = espejar(js, N, ab) || js;
    js = engancharRespuesta(js,N,ab);
    js = escucharPatadas(js, N) || js;
    js = cambiarCamisetas(js, N) || js;
    const vr = js.match(/this\.([\w$]+)=new [\w$]+\([\w$]+\.get\("red-score"\)/), va = js.match(/this\.([\w$]+)=new [\w$]+\([\w$]+\.get\("blue-score"\)/), vt = js.match(/this\.[\w$]+\.[\w$]+\([\w$]+\.([\w$]+)\|0\),this\.[\w$]+\.set\(/);
    const golesDe = (v) => v && js.match(new RegExp("this\\." + v[1].replace(/\$/g, "\\$") + "\\.set\\([\\w$]+\\.([\\w$]+)\\)"));
    const gr = golesDe(vr), ga = golesDe(va);
    if (gr && ga) Object.assign(N, { golesRojo: gr[1], golesAzul: ga[1] });
    if(vt)N.tiempo=vt[1];  // para el marcador de los clips
    const exp = js.match(/([\w$]+)\(\)\{return JSON\.stringify\(this\.([\w$]+)\(\)\)\}\2\(\)\{if\(!this\.[\w$]+\)throw/);
    if (exp) N.exportar = exp[1];  // para guardar el mapa de la sala
    return `(${presentacionSala})(${JSON.stringify(N)},(${reconocerVictoria}),(${crearCacheCanchaEstatica}));(${estadisticasSala})(${JSON.stringify(N)},(${crearEstadisticas}),(${gigliotti}));(${capaSala})(${JSON.stringify(N)},${JSON.stringify(CAPA_BASE)},(${crearPlanificador}),(${crearPlanificadorFluido}),(${crearGuardianLatencia}),(${resumirRuta}),(${tiempoCine}),(${encuadreCine}),(${muestraCine}),(${puntoCine}),(${resolucionReplay}),(${encuadrePanoramico}),(${crearProtectorRed}),${JSON.stringify(ab)});(${estadioSala})(${JSON.stringify(N)},${JSON.stringify(ESTADIO_BASE)});\n${js}`;
  }],
];

function aplicar(js, activos = () => true, ab={}) {
  const hechos = [];
  for (const [nombre, , fn] of PARCHES) {
    if (!activos(nombre)) continue;
    try { const nuevo = fn(js, ab); if (typeof nuevo === "string" && nuevo !== js) { js = nuevo; hechos.push(nombre); } } catch { /* ese cambio no */ }
  }
  return { js, hechos };
}

// Sólo rutas de sonido de origen oficial o la URL virtual propia. No se accede a archivos arbitrarios.
function audioLocal(url, suave=true){
  let u;try{u=new URL(url);}catch{return null;}
  if(u.protocol!=="https:"||!["haxball.com","www.haxball.com","html5.haxball.com"].includes(u.hostname))return null;
  if(u.pathname==="/__t3a_local__/hinchada.ogg")return ["hinchada-t3a.ogg","audio/ogg"];
  if(suave&&/\/sounds\/kick\.wav$/i.test(u.pathname))return ["patada-suave.wav","audio/wav"];
  return null;
}
function respuestaAudio(datos,tipo,rango){
  const n=datos.length,base={"content-type":tipo,"cache-control":"no-store","accept-ranges":"bytes"};
  const m=/^bytes=(\d+)-(\d*)$/.exec(rango||"");
  if(m){const a=Number(m[1]),b=m[2]?Math.min(n-1,Number(m[2])):n-1;
    if(a>=n||b<a)return new Response(null,{status:416,headers:{...base,"content-range":"bytes */"+n}});
    return new Response(datos.subarray(a,b+1),{status:206,headers:{...base,"content-range":"bytes "+a+"-"+b+"/"+n,"content-length":String(b-a+1)}});
  }
  return new Response(datos,{status:200,headers:{...base,"content-length":String(n)}});
}

// Instala el intermediario en la sesión del juego. `activo()` dice si están prendidos; `activos(nombre)` cada uno.
function instalar(sesion, { activo = () => true, activos = () => true, avisar = () => {}, suave = () => true, ab={} } = {}) {
  const cache = new Map(), sonidos=new Map();
  // si la red falla, el pedido falla como siempre (sin errores sueltos en la consola de la app)
  const pasar = (req) => sesion.fetch(req, { bypassCustomProtocolHandlers: true }).catch(() => Response.error());
  sesion.protocol.handle("https", async (req) => {
    if(req.method==="GET"&&activo()){
      const sonido=audioLocal(req.url,suave());
      if(sonido){try{
        const [archivo,tipo]=sonido;if(!sonidos.has(archivo))sonidos.set(archivo,fs.readFileSync(path.join(__dirname,"recursos",archivo)));
        return respuestaAudio(sonidos.get(archivo),tipo,req.headers.get("range"));
      }catch{/* si falta un recurso, dejar que el juego cargue su audio original */}}
    }
    if (req.method !== "GET" || !ES_JUEGO.test(req.url) || !activo()) return pasar(req);
    try {
      let texto = cache.get(req.url);
      if (!texto) {
        const r = await pasar(req);
        if (!r.ok) return r;
        texto = await r.text();
        cache.set(req.url, texto);
      }
      const { js, hechos } = aplicar(texto, activos, ab);
      avisar(hechos);
      return new Response(js, { status: 200, headers: { "content-type": "application/javascript; charset=utf-8", "cache-control": "no-store" } });
    } catch {
      return pasar(req); // si algo falla, el juego original
    }
  });
}

module.exports = { engancharRecNativa, aplicar, instalar, PARCHES, ES_JUEGO,audioLocal,respuestaAudio,engancharRespuesta };
