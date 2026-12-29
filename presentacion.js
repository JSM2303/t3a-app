// Capa de presentación original de T3A. Sólo usa el lienzo; no crea discos ni modifica el mapa.
// Se inyecta como función autocontenida en el dibujador de Haxball.
function presentacionSala(N,reconocerVictoria) {
  "use strict";
  if (window.__TP) return;
  let aj = {}, estadio = null, medidas = null, principal = null, marcador = null, partida = null, victoria = false, gol = -Infinity, equipoGol = null, impactoY = null;
  let ultimoDibujo = null, ultimoPartido=-Infinity, edadReplay=null, ladoReplay=0;
  let desactivada = false, texturaSombra = null, texturaRelieve = null;
  const texto = new WeakMap();
  const originalTexto = CanvasRenderingContext2D.prototype.fillText, originalImagen = CanvasRenderingContext2D.prototype.drawImage;
  function tipoTexto(valor) {
    const t = String(valor).trim().toLowerCase().replace(/[¡!]/g, "");
    const eq=typeof reconocerVictoria==="function"?reconocerVictoria(valor,true):null;
    if(eq)return {tipo:"victoria",equipo:eq==="lider"?null:eq};
    if (/^(red|blue|scores|red scores|blue scores|punto para el|marca|gol attı|pontuações|azuis)$/.test(t)) return { tipo: "gol" };
    return null;
  }
  function confirmarVictoria(eq){
    if(!marcador||performance.now()-ultimoPartido>10000)return false;
    const lider=marcador.rojo>marcador.azul?"rojo":marcador.azul>marcador.rojo?"azul":null;
    if(!lider||(eq&&eq!==lider))return false;
    if(!victoria){
      // Si el resultado aún no se procesó, dejamos que el siguiente aviso reintente.
      window.__TE?.victoria(lider,marcador);
      victoria=true;
      if(aj.festejoVisual&&aj.victoriaVisual!==false)window.dispatchEvent(new CustomEvent("t3a-victoria",{detail:JSON.stringify({equipo:lider,...marcador})}));
    }
    return true;
  }
  function avisoVictoria(texto){
    if(typeof reconocerVictoria!=="function")return false;
    const eq=reconocerVictoria(texto,false);
    return !!eq&&confirmarVictoria(eq);
  }
  if(!N.sinHooksCanvas) CanvasRenderingContext2D.prototype.fillText = function (valor, ...resto) {
    try{
      const tam=parseFloat(/([\d.]+)px/.exec(this.font)?.[1]);
      if(tam>=20){
        const tipo=tipoTexto(valor);
        if(tipo&&this.canvas!==principal)texto.set(this.canvas,tipo);
        else if(tipo?.tipo==="victoria"&&this.canvas===principal&&principal.isConnected){
          if(confirmarVictoria(tipo.equipo)&&aj.festejoVisual&&aj.victoriaVisual!==false)return;
        }
      }
    }catch{}
    return originalTexto.call(this, valor, ...resto);
  };
  if(!N.sinHooksCanvas) CanvasRenderingContext2D.prototype.drawImage = function (imagen, ...resto) {
    try {
      const t = texto.get(imagen);
      if (t && this.canvas === principal && principal.isConnected) {
        if(t.tipo==="gol"&&aj.festejoVisual&&aj.golVisual&&performance.now()-gol<3300)return;
        if(t.tipo==="victoria"&&confirmarVictoria(t.equipo)&&aj.festejoVisual&&aj.victoriaVisual!==false)return;
      }
    }catch{}
    return originalImagen.call(this, imagen, ...resto);
  };
  function marcarGol(eq, punto) {
    const ahora=performance.now();
    // El marcador y la capa de la interfaz pueden notificar el mismo gol.
    if(eq===equipoGol&&ahora-gol<450){
      if(Number.isFinite(punto)) impactoY=punto;
      return;
    }
    gol=ahora; equipoGol=eq; impactoY=Number.isFinite(punto)?punto:null;
  }
  // En HBR2 la onda depende del fotograma grabado, no del tiempo de pared.
  // Así queda congelada al pausar y se reconstruye al buscar un gol.
  function redReplay(impacto,edad){
    if(!N.sinHooksCanvas)return;
    edadReplay=impacto&&Number.isFinite(edad)?edad:Infinity;
    equipoGol=impacto?.equipo??null;
    impactoY=Number.isFinite(impacto?.y)?impacto.y:null;
    ladoReplay=impacto?.lado===1||impacto?.lado===-1?impacto.lado:0;
  }
  function ondaRed(a,t){
    const signo=Math.sign(a.x),recibe=ladoReplay?signo===ladoReplay:equipoGol==="rojo"?signo>0:equipoGol==="azul"?signo<0:false;
    return recibe&&t>=0&&t<1200?a.prof*.39*Math.sin(t/82)*Math.exp(-t/520):0;
  }
  // Atribución local: observamos contactos y patadas de todos los jugadores,
  // independientemente del bot o de la opción «último toque» del HUD.
  // Es una estimación: nunca se adjudica un gol si el contacto es ambiguo.
  let contacto=null,ultimaMuestra=-Infinity,bloqueadoHasta=0,historialGol=[],ultimaConsultaMarcador=-Infinity;
  const equipoJugador=j=>{
    const e=j?.[N.equipo],a=e?.[N.kitEquipo],b=e?.[N.numEquipo],id=a===1||a===2?a:b;
    return id===1?"rojo":id===2?"azul":null;
  };
  function datoJugador(j,t,via){
    const equipo=equipoJugador(j),id=j?.[N.id],autor=String(j?.[N.nombre]??"").trim();
    return equipo&&id!=null&&autor?{id,autor,equipo,t,via}:null;
  }
  function patada(j){
    const t=performance.now();if(!partida||t<bloqueadoHasta)return;
    const dato=datoJugador(j,t,"patada");if(dato){contacto=dato;window.__TE?.toque(dato);}
  }
  function observarContacto(s,j,t){
    if(t<bloqueadoHasta||t-ultimaMuestra<8)return;
    ultimaMuestra=t;
    const b=j[N.fisica]?.[N.discos]?.[0],p=b?.[N.pos],r=b?.[N.radio];
    if(!p||!Number.isFinite(r))return;
    let mejor=null,dist=Infinity,segundo=Infinity;
    for(const q of s[N.jugadores]||[]){
      const d=q[N.disco],v=d?.[N.pos],rad=d?.[N.radio];if(!v||!Number.isFinite(rad)||!equipoJugador(q))continue;
      const dx=v.x-p.x,dy=v.y-p.y,lim=r+rad+(N.patea&&q[N.patea]?4:1.3);
      if(dx*dx+dy*dy>lim*lim)continue;
      const aire=Math.sqrt(dx*dx+dy*dy)-r-rad;
      if(aire<dist){segundo=dist;dist=aire;mejor=q;}else if(aire<segundo)segundo=aire;
    }
    if(!mejor)return;
    // Una patada reciente es más fuerte que una cercanía simultánea.
    if(contacto?.via==="patada"&&t-contacto.t<45)return;
    if(segundo-dist<.9){contacto=null;window.__TE?.ambiguo();return;}
    const dato=datoJugador(mejor,t,"contacto");if(dato){contacto=dato;window.__TE?.toque(dato);}
  }
  function reiniciarContacto(){contacto=null;ultimaMuestra=-Infinity;bloqueadoHasta=0;historialGol=[];ultimaConsultaMarcador=-Infinity;}
  function guardarGolLocal(m,eq,t){
    const candidato=contacto&&t-contacto.t<15000?contacto:null;
    const dato=candidato?{id:candidato.id,autor:candidato.autor,propio:candidato.equipo!==eq,equipoAutor:candidato.equipo,estimado:true}:null;
    window.__TE?.gol(m,eq,dato,t);
    historialGol.push({rojo:m.rojo,azul:m.azul,equipo:eq,dato,t});
    if(historialGol.length>12)historialGol.shift();
    contacto=null;bloqueadoHasta=t+750;
  }
  function golLocal(rojo,azul){
    const h=historialGol.findLast(x=>x.rojo===rojo&&x.azul===azul);
    if(!h||performance.now()-h.t>5000)return null;
    if(!h.dato)return {listo:true,autor:null};
    const d=h.dato, a=avatar(d.autor,d.equipoAutor,true,d.id);
    return {listo:true,...d,imagen:a?.imagen||null};
  }
  function observar(s) {
    const j = s[N.juego];
    if (!j) { window.__TE?.observar(s,null,0);if(partida||medidas||ultimoDibujo){partida=null;medidas=null;ultimoDibujo=null;reiniciarContacto();reiniciarPisadas();}return; }
    preparar(s);
    if (!partida) { partida = true; victoria = false; marcador = null; gol = -Infinity; reiniciarContacto(); }
    const t=performance.now();ultimoPartido=t;
    muestrearPisadas(s,j,t);
    let rojo=Number(j[N.golesRojo]),azul=Number(j[N.golesAzul]);
    // Si una actualización del cliente cambia los nombres internos del marcador,
    // tomar los dos valores nativos del DOM como respaldo, sin consultar en cada frame.
    if(!Number.isInteger(rojo)||!Number.isInteger(azul)){
      if(t-ultimaConsultaMarcador<35){observarContacto(s,j,t);return;}
      ultimaConsultaMarcador=t;
      const r=typeof document!=="undefined"?document.querySelector('[data-hook="red-score"]'):null,
            a=typeof document!=="undefined"?document.querySelector('[data-hook="blue-score"]'):null;
      rojo=r?Number(r.textContent):NaN;azul=a?Number(a.textContent):NaN;
    }
    if (!Number.isInteger(rojo) || !Number.isInteger(azul) || rojo < 0 || azul < 0){observarContacto(s,j,t);return;}
    if(marcador?.rojo===rojo&&marcador?.azul===azul){window.__TE?.observar(s,marcador,t);observarContacto(s,j,t);return;}
    const m = { rojo, azul };
    if (marcador) {
      if (m.rojo < marcador.rojo || m.azul < marcador.azul) { victoria = false; gol = -Infinity; reiniciarContacto(); }
      else {
        const eq=m.rojo===marcador.rojo+1&&m.azul===marcador.azul?"rojo":m.azul===marcador.azul+1&&m.rojo===marcador.rojo?"azul":null;
        if(eq){guardarGolLocal(m,eq,t);marcarGol(eq,j[N.fisica]?.[N.discos]?.[0]?.[N.pos]?.y);}
        else {contacto=null;bloqueadoHasta=t+750;}
      }
    }
    marcador = m;
    window.__TE?.observar(s,m,t);
    observarContacto(s,j,t);
  }
  const acotar = (v, a, b) => Math.max(a, Math.min(b, v));
  function geometria(s) {
    const j = s[N.juego], e = j[N.estadio];
    if (e === estadio && medidas) return medidas;
    const X = Number(e[N.limiteX]), Y = Number(e[N.limiteY]);
    if (!(X > 0 && Y > 0)) return null;
    let arcos = [], ancho = X, alto = Y;
    if (N.exportar || N.mapaLocal) try {
      const mapa = N.mapaLocal ? N.mapaLocal(e) : JSON.parse(e[N.exportar]());
      if (mapa.bg?.width > 0 && mapa.bg?.height > 0) { ancho = Math.min(X, mapa.bg.width); alto = Math.min(Y, mapa.bg.height); }
      arcos = (mapa.goals || []).filter(g => Array.isArray(g.p0) && Array.isArray(g.p1) && Math.abs(g.p0[0]-g.p1[0]) < 3 && Math.abs(g.p0[0]) > X*.55 && Math.abs(g.p0[1]-g.p1[1]) > 12)
        .map(g => ({ x:(g.p0[0]+g.p1[0])/2, y0:Math.min(g.p0[1],g.p1[1]), y1:Math.max(g.p0[1],g.p1[1]) }));
    } catch { /* mapas protegidos: no se exportan */ }
    // Si la exportación no está disponible, sólo aceptar pares simétricos de postes visibles de los discos del mapa.
    const jugadores = new Set((s[N.jugadores] || []).map(p=>p[N.disco]));
    const discos = (j[N.fisica]?.[N.discos] || []).slice(1).filter(d => !jugadores.has(d) && d[N.pos] && d[N.radio] >= 2 && d[N.radio] <= 12);
    const postes = discos.map(d=>({ x:d[N.pos].x, y:d[N.pos].y, color:d[N.color] }));
    if (!arcos.length) {
      for (const a of postes) {
        if (a.y >= -Y*.06 || Math.abs(a.x) < X*.55) continue;
        const b = postes.find(b => Math.abs(a.x-b.x)<2 && Math.abs(a.y+b.y)<2 && a.color===b.color);
        if (b && Math.abs(a.y)<Y*.65 && !arcos.some(g=>Math.sign(g.x)===Math.sign(a.x))) arcos.push({x:a.x,y0:a.y,y1:b.y});
      }
      if (arcos.length !== 2 || Math.abs(arcos[0].x+arcos[1].x)>4 || Math.abs(arcos[0].y0-arcos[1].y0)>4) arcos=[];
    }
    for (const a of arcos) {
      const buscar=y=>postes.filter(p=>Math.abs(p.x-a.x)<18&&Math.abs(p.y-y)<=10)
        .sort((p,q)=>Math.hypot(p.x-a.x,p.y-y)-Math.hypot(q.x-a.x,q.y-y))[0];
      const p=buscar(a.y0),q=buscar(a.y1);
      if(p&&q&&Math.abs(p.x-q.x)<=4){a.x=(p.x+q.x)/2;a.y0=p.y;a.y1=q.y;}
      else if(p)a.x=p.x;
      a.prof=acotar(Math.abs(a.y1-a.y0)*.19,12,60);
      a.prof=Math.min(a.prof, Math.max(10,X-Math.abs(a.x)));
    }
    estadio=e; medidas={X,Y,ancho,alto,arcos}; return medidas;
  }
  function preparar(s) {
    try { if(s?.[N.juego] && aj.redT3A && !desactivada) geometria(s); else medidas=null; }
    catch { medidas=null; }
  }
  // Oculta sólo el marco original que sobresale detrás de los postes, sea blanco, negro o de otro color.
  // Conserva la línea de meta, el área y el resto de las marcas; no toca colisiones.
  let cacheSegmentos=new WeakMap(), medidasSegmentos=null;
  function ocultarSegmento(seg) {
    try {
      if (!aj.redT3A || desactivada || !medidas?.arcos.length) return false;
      if(medidasSegmentos!==medidas){medidasSegmentos=medidas;cacheSegmentos=new WeakMap();}
      if(cacheSegmentos.has(seg))return cacheSegmentos.get(seg);
      const p=seg[N.segDe]?.[N.segPos], q=seg[N.segA]?.[N.segPos];
      if(!p || !q) return false;
      const oculto=medidas.arcos.some(a=>{
        const signo=Math.sign(a.x), h=a.y1-a.y0;
        const profundidad=Math.max(a.prof*2.3,h*.42);
        const d=v=>(v.x-a.x)*signo;
        const dentro=v=>Number.isFinite(v.x)&&Number.isFinite(v.y)&&d(v)>=-2&&d(v)<=profundidad+3&&v.y>=a.y0-6&&v.y<=a.y1+6;
        if(!dentro(p)||!dentro(q))return false;
        if(Math.max(d(p),d(q))>3)return true;
        // Arcos curvos nativos con los dos extremos justo sobre la boca (Classic).
        return Number.isFinite(seg[N.segCurva]) && Math.abs(seg[N.segCurva])>1e-6 &&
          Math.abs(p.y-q.y)>=h*.85 && Math.abs(d(p))<=2 && Math.abs(d(q))<=2;
      });
      cacheSegmentos.set(seg,oculto);return oculto;
    }catch{return false;}
  }
  function redes(c,s) {
    if(!aj.redT3A||desactivada)return;
    try {const m=geometria(s); for(const a of m?.arcos||[])red(c,a,0);}
    catch(e){console.warn("T3A: red de repetición",e);}
  }
  // Marco frontal metálico ligeramente por detrás de los discos de los postes.
  // No toca el tamaño, el color ni las colisiones de los postes reales del mapa.
  function marcoPostes(c,a){
    const h=a.y1-a.y0,signo=Math.sign(a.x),ret=acotar(h*.025,2.2,5),x=a.x+signo*ret;
    const ancho=acotar(h*.023,2.1,4.2);
    c.save();c.lineCap="round";c.lineJoin="round";
    c.beginPath();c.moveTo(a.x,a.y0);c.lineTo(x,a.y0);c.lineTo(x,a.y1);c.lineTo(a.x,a.y1);
    c.strokeStyle="rgba(115,125,135,.65)";c.lineWidth=ancho+1.2;c.stroke();
    c.strokeStyle="#f4f5f2";c.lineWidth=ancho;c.stroke();
    c.restore();
  }
  // Malla anclada en las cuatro esquinas, con profundidad y deformación local del tejido.
  function redOriginal(c,a,onda) {
    const signo=Math.sign(a.x), x=a.x, y0=a.y0,y1=a.y1, h=y1-y0, d=a.prof;
    const foco=acotar(impactoY===null?.5:(impactoY-y0)/h,.12,.88);
    const punto=(u,v)=>{
      const fuerza=Math.exp(-Math.pow((v-foco)/.24,2))*Math.sin(Math.PI*v)*u*u;
      return {x:x+signo*(d*u+onda*fuerza),y:y0+h*v+(h*(.5-v)*.07*u)};
    };
    const ir=(p)=>c.moveTo(p.x,p.y), linea=(p)=>c.lineTo(p.x,p.y);
    const contorno=()=>{c.beginPath();ir(punto(0,0));for(let i=0;i<=12;i++)linea(punto(1,i/12));linea(punto(0,1));c.closePath();};
    c.save();
    // Fondo sutil únicamente dentro de la red: el resto del mapa queda intocado.
    contorno();c.fillStyle="rgba(7,12,16,.12)";c.fill();
    const columnas=acotar(Math.round(d/5),5,9), filas=acotar(Math.round(h/10),10,24);
    c.lineWidth=acotar(h/125,.65,1.9);c.lineJoin="round";c.lineCap="round";
    // Hilos horizontales y verticales, con un leve brillo y una sombra propia.
    c.beginPath();
    for(let i=0;i<=filas;i++){const v=i/filas;ir(punto(0,v));for(let k=1;k<=6;k++)linea(punto(k/6,v));}
    for(let j=1;j<=columnas;j++){const u=j/columnas;ir(punto(u,0));for(let k=1;k<=filas;k++)linea(punto(u,k/filas));}
    c.strokeStyle="rgba(12,18,24,.24)";c.lineWidth*=1.65;c.stroke();
    c.strokeStyle="rgba(239,246,250,.65)";c.lineWidth/=1.65;c.stroke();
    // Marco posterior y varillas laterales. La boca real queda libre.
    c.beginPath();ir(punto(0,0));linea(punto(1,0));for(let i=1;i<=filas;i++)linea(punto(1,i/filas));linea(punto(0,1));
    c.strokeStyle="rgba(245,249,252,.86)";c.lineWidth=acotar(h/80,1.4,3);c.stroke();
    c.restore();marcoPostes(c,a);
  }
  const redesEstaticas=new WeakMap(),redesBitmap=new WeakMap();
  function red(c,a,onda){
    if(!onda&&typeof document!=="undefined"&&typeof c.drawImage==="function"){
      // La red quieta no necesita reconstruir ni rasterizar cientos de líneas por frame.
      // Densidad de 3 px/unidad, con límites para mapas grandes. En festejos se conserva el movimiento vectorial.
      try{
        let cache=redesBitmap.get(a);
        if(!cache){
          const x=Math.min(a.x,a.x+Math.sign(a.x)*a.prof)-8,y=a.y0-8,w=a.prof+16,h=a.y1-a.y0+16;
          const k=Math.min(3,1200/Math.max(w,h)),l=document.createElement("canvas");
          l.width=Math.ceil(w*k);l.height=Math.ceil(h*k);
          const g=l.getContext("2d");g.scale(k,k);g.translate(-x,-y);redOriginal(g,a,0);
          cache={l,x,y,w:l.width/k,h:l.height/k};redesBitmap.set(a,cache);
        }
        c.drawImage(cache.l,cache.x,cache.y,cache.w,cache.h);return;
      }catch{/* mantener los trazos existentes si el canvas no está disponible */}
    }
    if(onda || typeof Path2D==="undefined")return redOriginal(c,a,onda);
    let caminos=redesEstaticas.get(a);
    if(!caminos){
      const h=a.y1-a.y0,d=a.prof,signo=Math.sign(a.x),cols=acotar(Math.round(d/5),5,9),filas=acotar(Math.round(h/10),10,24);
      const contorno=new Path2D(),malla=new Path2D(),marco=new Path2D();
      const punto=(p,u,v,mover=false)=>p[mover?"moveTo":"lineTo"](a.x+signo*d*u,a.y0+h*v+h*(.5-v)*.07*u);
      punto(contorno,0,0,true);for(let i=0;i<=12;i++)punto(contorno,1,i/12);punto(contorno,0,1);contorno.closePath();
      for(let i=0;i<=filas;i++){const v=i/filas;punto(malla,0,v,true);for(let k=1;k<=6;k++)punto(malla,k/6,v);}
      for(let j=1;j<=cols;j++){const u=j/cols;punto(malla,u,0,true);for(let k=1;k<=filas;k++)punto(malla,u,k/filas);}
      punto(marco,0,0,true);punto(marco,1,0);for(let i=1;i<=filas;i++)punto(marco,1,i/filas);punto(marco,0,1);
      caminos={contorno,malla,marco,fino:acotar(h/125,.65,1.9),borde:acotar(h/80,1.4,3)};redesEstaticas.set(a,caminos);
    }
    c.save();c.fillStyle="rgba(7,12,16,.12)";c.fill(caminos.contorno);
    c.lineJoin="round";c.lineCap="round";c.strokeStyle="rgba(12,18,24,.24)";c.lineWidth=caminos.fino*1.65;c.stroke(caminos.malla);
    c.strokeStyle="rgba(239,246,250,.65)";c.lineWidth=caminos.fino;c.stroke(caminos.malla);
    c.strokeStyle="rgba(245,249,252,.86)";c.lineWidth=caminos.borde;c.stroke(caminos.marco);c.restore();marcoPostes(c,a);
  }
  let matrizVista=null;
  function visible(c,x,y,r){
    const m=matrizVista;if(!m)return true;
    const px=m.a*x+m.c*y+m.e,py=m.b*x+m.d*y+m.f,pr=r*Math.max(Math.abs(m.a)+Math.abs(m.c),Math.abs(m.b)+Math.abs(m.d));
    return px+pr>=0&&py+pr>=0&&px-pr<=c.canvas.width&&py-pr<=c.canvas.height;
  }
  // Césped original de T3A: textura periódica de fibras finas, generada una vez y reutilizada.
  // Intervenimos exclusivamente el fill() de la rutina nativa de fondo; su recorrido,
  // esquinas, marcas, zoom, segmentos y colisiones siguen siendo los del mapa.
  const texturasPasto=new Map(), texturasPista=new Map();
  const mosaicosPasto=new Map();
  const patronesPasto=new WeakMap(), fondosPasto=new WeakMap(), tiposPasto=new WeakMap();
  function crearPasto(sintetico=false){
    const T=512,l=document.createElement("canvas");l.width=l.height=T;
    const g=l.getContext("2d");
    let semilla=19473;
    const azar=()=>{semilla=(Math.imul(semilla,1664525)+1013904223)>>>0;return semilla/4294967296;};
    const grid=(n)=>Float32Array.from({length:n*n},()=>azar()*2-1);
    const grueso=grid(16),fino=grid(64);
    const ruido=(a,n,x,y)=>{
      const u=x*n/T,v=y*n/T,ix=Math.floor(u),iy=Math.floor(v),fx=u-ix,fy=v-iy;
      const z=(i,j)=>a[((j%n+n)%n)*n+((i%n+n)%n)];
      const sx=fx*fx*(3-2*fx),sy=fy*fy*(3-2*fy);
      return (z(ix,iy)*(1-sx)+z(ix+1,iy)*sx)*(1-sy)+(z(ix,iy+1)*(1-sx)+z(ix+1,iy+1)*sx)*sy;
    };
    const pix=g.createImageData(T,T),d=pix.data;
    for(let y=0;y<T;y++)for(let x=0;x<T;x++){
      const n=ruido(grueso,16,x,y)*9+ruido(fino,64,x,y)*10+(azar()-.5)*34;
      const i=(y*T+x)*4;
      d[i]=(sintetico?37:46)+n*.72;d[i+1]=(sintetico?113:103)+n;d[i+2]=(sintetico?71:53)+n*.62;d[i+3]=255;
    }
    g.putImageData(pix,0,0);
    // Microfibras en varias tonalidades: las cortamos y repetimos al cruzar el borde,
    // de modo que el mosaico no forme una cuadrícula de bordes visibles.
    const paleta=["rgba(133,174,84,.38)","rgba(186,207,133,.29)","rgba(20,51,28,.45)","rgba(38,75,37,.52)","rgba(99,147,69,.46)","rgba(82,133,66,.47)"];
    for(const color of paleta){
      g.strokeStyle=color;g.lineWidth=.65;g.beginPath();
      for(let i=0;i<6800;i++){
        const x=azar()*T,y=azar()*T,dx=(azar()-.5)*2.7,dy=-(.9+azar()*(sintetico?1.7:3.4)),curva=(azar()-.5)*1.1;
        for(const ox of (x<4?[0,T]:x>T-4?[0,-T]:[0]))for(const oy of (y<5?[0,T]:y>T-5?[0,-T]:[0])){
          g.moveTo(x+ox,y+oy);g.quadraticCurveTo(x+ox+curva,y+oy+dy*.55,x+ox+dx,y+oy+dy);
        }
      }
      g.stroke();
    }
    return l;
  }
  function datosPasto(est){
    if(!est || typeof est!=="object")return {};
    if(tiposPasto.has(est))return tiposPasto.get(est);
    const info={ancho:Number(est[N.limiteX])*.9,alto:Number(est[N.limiteY])};
    if(N.exportar||N.mapaLocal)try{
      const bg=(N.mapaLocal?N.mapaLocal(est):JSON.parse(est[N.exportar]())).bg;
      if(bg){info.tipo=bg.type; if(bg.width>0)info.ancho=bg.width;if(bg.height>0)info.alto=bg.height;}
    }catch{/* mapa protegido: la pista de pasto del pintor sigue disponible */}
    tiposPasto.set(est,info);return info;
  }
  function escalas(c,estado){
    const actual=c.getTransform(),matriz=estado.matriz,estable=v=>Math.max(.001,Math.round(v*1000)/1000);
    return [estable(Math.hypot(actual.a,actual.b)/Math.max(.0001,Math.hypot(matriz.a,matriz.b))),estable(Math.hypot(actual.c,actual.d)/Math.max(.0001,Math.hypot(matriz.c,matriz.d)))];
  }
  function calidadTextura(){return aj.calidadCancha==="baja"?.5:aj.calidadCancha==="media"?.75:1;}
  function reducirTextura(l,res){
    if(res===1)return l;
    const r=document.createElement("canvas");r.width=Math.max(1,Math.round(l.width*res));r.height=Math.max(1,Math.round(l.height*res));
    const g=r.getContext("2d");g.imageSmoothingEnabled=true;g.imageSmoothingQuality="high";g.drawImage(l,0,0,r.width,r.height);return r;
  }
  function texturaEn(c,estado){
    const estilo=aj.pastoEstilo==="sintetico"?"sintetico":"natural",orient=["vertical","horizontal","no"].includes(aj.pastoFranjas)?aj.pastoFranjas:"vertical";
    if(!texturasPasto.has(estilo))texturasPasto.set(estilo,crearPasto(estilo==="sintetico"));
    const texturaPasto=texturasPasto.get(estilo),[rx,ry]=escalas(c,estado);
    const limite=orient==="horizontal"?(estado.info.alto||180):(estado.info.ancho||370);
    const franja=limite*2/10,T=Math.max(64,Math.min(1024,Math.round(2*franja/.76)));
    const calidad=calidadTextura(),tileKey=estilo+":"+orient+":"+T+":"+calidad,clave=tileKey+":"+limite+":"+rx+":"+ry,previo=patronesPasto.get(c);
    if(previo?.clave===clave)return previo.p;
    let tile=mosaicosPasto.get(tileKey);
    if(!tile){
      if(orient==="no")tile=texturaPasto;else{
        tile=document.createElement("canvas");tile.width=orient==="vertical"?T:512;tile.height=orient==="horizontal"?T:512;
        const g=tile.getContext("2d");g.fillStyle=g.createPattern(texturaPasto,"repeat");g.fillRect(0,0,tile.width,tile.height);
        g.fillStyle=estilo==="sintetico"?"rgba(174,221,158,.19)":"rgba(195,226,148,.26)";
        if(orient==="vertical")g.fillRect(T/2,0,T/2,512);else g.fillRect(0,T/2,512,T/2);
      }
      tile=reducirTextura(tile,calidad);
      if(mosaicosPasto.size>=(aj.cacheCompacta?3:8))mosaicosPasto.delete(mosaicosPasto.keys().next().value);mosaicosPasto.set(tileKey,tile);
    }
    const p=c.createPattern(tile,"repeat");
    if(p?.setTransform && typeof DOMMatrix!=="undefined"){
      const sx=(orient==="vertical"?2*franja:512*.76)/tile.width,sy=(orient==="horizontal"?2*franja:512*.76)/tile.height;
      p.setTransform(new DOMMatrix().translate(orient==="vertical"?-limite/rx:0,orient==="horizontal"?-limite/ry:0).scale(sx/rx,sy/ry));
    }
    if(p)patronesPasto.set(c,{clave,p});return p;
  }
  // Baldosas de cemento y parquet T3A: materiales generados localmente, sin imágenes externas.
  const patronesPista=new WeakMap();
  function texturaPista(c,estado,modo,exterior){
    const res=calidadTextura(),tipo=modo+":"+exterior+":"+res,[rx,ry]=escalas(c,estado),clave=tipo+":"+rx+":"+ry;
    let cache=patronesPista.get(c);if(!cache){cache=new Map();patronesPista.set(c,cache);}
    if(cache.has(clave))return cache.get(clave);
    let tile=texturasPista.get(tipo);
    if(!tile){
      const T=256;tile=document.createElement("canvas");tile.width=tile.height=T;const g=tile.getContext("2d");
      const pix=g.createImageData(T,T),d=pix.data;let seed=7032;
      const rnd=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
      const madera=modo==="parquet"&&!exterior,base=madera?[164,125,84]:exterior?[48,53,58]:[103,107,110];
      for(let y=0;y<T;y++)for(let x=0;x<T;x++){
        const tabla=Math.floor(y/32),desfase=tabla%2?64:0;
        const junta=madera&&(y%32===0||(x+desfase)%128===0);
        const cambio=madera?Math.sin(tabla*2.6)*8+Math.sin(y*.95+Math.sin(x*.055))*2:0;
        const n=(rnd()-.5)*(madera?10:20)+cambio-(junta?24:0),i=(y*T+x)*4;
        for(let k=0;k<3;k++)d[i+k]=base[k]+n;d[i+3]=255;
      }
      g.putImageData(pix,0,0);tile=reducirTextura(tile,res);if(texturasPista.size>=(aj.cacheCompacta?4:12))texturasPista.clear();texturasPista.set(tipo,tile);
    }
    const p=c.createPattern(tile,"repeat");
    if(p?.setTransform&&typeof DOMMatrix!=="undefined")p.setTransform(new DOMMatrix().scale(.78*256/tile.width/rx,.78*256/tile.height/ry));
    if(p){if(cache.size>=(aj.cacheCompacta?4:8))cache.clear();cache.set(clave,p);}return p;
  }
  function pintarPasto(c,estado,original,args){
    if(!estado.activo || args.length || typeof c.fillStyle!=="object")return original.apply(c,args);
    const info=estado.info,tono=String(c.strokeStyle).toLowerCase().replace(/\s/g,"");
    const esPasto=info.tipo!=null?["grass",1].includes(info.tipo):["#c7e6bd","rgb(199,230,189)"].includes(tono);
    const esPista=info.tipo!=null?["hockey",2].includes(info.tipo):["#e9cc6e","rgb(233,204,110)"].includes(tono);
    let patron;
    try{
      if(esPasto&&aj.pastoRealista)patron=texturaEn(c,estado);
      else if(esPista&&["cemento","parquet"].includes(aj.pisoFutsal))patron=texturaPista(c,estado,aj.pisoFutsal,estado.rellenosPista++===0);
    }catch{return original.apply(c,args);}
    if(!patron)return original.apply(c,args);
    c.save();try{c.imageSmoothingEnabled=true;c.fillStyle=patron;return original.apply(c,args);}finally{c.restore();}
  }
  function fondo(c,dib,fn,est){
    if((!aj.pastoRealista&&!["cemento","parquet"].includes(aj.pisoFutsal)) || !c || typeof fn!=="function")return fn.call(dib,est);
    let estado=fondosPasto.get(c);
    if(!estado)try{
      const original=c.fill;
      estado={activo:false,info:null,matriz:null};
      const wrapper=function(...args){return pintarPasto(this,estado,original,args);};
      c.fill=wrapper;
      if(c.fill!==wrapper)return fn.call(dib,est);
      fondosPasto.set(c,estado);
    }catch{return fn.call(dib,est);}
    try{estado.info=datosPasto(est);estado.matriz=c.getTransform();}catch{return fn.call(dib,est);}
    estado.activo=true;estado.rellenosPista=0;
    try{return fn.call(dib,est);}finally{estado.activo=false;}
  }
  // Huellas locales: máximo 64, muestreo a 12 Hz, un solo bitmap durante el dibujo.
  let marcas=[],pasos=new Map(),mapaPisadas=null,ultimoPaso=-Infinity,ultimaCapa=-Infinity,capaPisadas=null;
  const VIDA_PISADA=2600,MAX_PISADAS=64;
  function reiniciarPisadas(){
    marcas=[];pasos.clear();mapaPisadas=null;ultimoPaso=ultimaCapa=-Infinity;capaPisadas=null;
  }
  function muestrearPisadas(s,j,t){
    if(!aj.pisadas)return;
    const e=j[N.estadio];if(!e)return;
    if(mapaPisadas!==e){reiniciarPisadas();mapaPisadas=e;}
    if(t-ultimoPaso<85)return;
    ultimoPaso=t;
    while(marcas.length&&t-marcas[0].t>=VIDA_PISADA)marcas.shift();
    const info=datosPasto(e),X=info.ancho,Y=info.alto;
    if(!(X>0&&Y>0))return;
    const presentes=new Set();
    for(const jugador of s[N.jugadores]||[]){
      const d=jugador[N.disco],p=d?.[N.pos],r=d?.[N.radio],id=jugador[N.id];
      if(!p||!Number.isFinite(p.x)||!Number.isFinite(p.y)||!(r>0&&r<40)||id==null)continue;
      presentes.add(id);
      const ant=pasos.get(id),actual={x:p.x,y:p.y,lado:ant?-ant.lado:1};
      if(!ant){pasos.set(id,actual);continue;}
      const dx=p.x-ant.x,dy=p.y-ant.y,dist=Math.hypot(dx,dy);
      if(dist<Math.max(3,r*.42))continue;
      pasos.set(id,actual);
      // Saltos de posición (saque, teletransporte o cambio de mapa) no crean pisadas.
      if(dist>Math.max(30,r*3)||Math.abs(ant.x)>X-r||Math.abs(ant.y)>Y-r)continue;
      const off=r*.18*ant.lado,ang=Math.atan2(dy,dx);
      marcas.push({x:ant.x-dy/dist*off,y:ant.y+dx/dist*off,r,ang,t});
      if(marcas.length>MAX_PISADAS)marcas.shift();
    }
    for(const id of pasos.keys())if(!presentes.has(id))pasos.delete(id);
  }
  function dibujarPisadas(c,s){
    if(!aj.pisadas||!marcas.length)return;
    const e=s[N.juego]?.[N.estadio];if(!e||mapaPisadas!==e)return;
    const info=datosPasto(e),X=info.ancho,Y=info.alto,t=performance.now();
    if(!(X>0&&Y>0)||t-marcas.at(-1).t>=VIDA_PISADA)return;
    if(!capaPisadas){
      const k=Math.min(1,900/(2*Math.max(X,Y))), buffers=[document.createElement("canvas"),document.createElement("canvas")];
      for(const l of buffers){l.width=Math.ceil(2*X*k);l.height=Math.ceil(2*Y*k);}
      capaPisadas={buffers,indice:0,imagen:null};
    }
    if(t-ultimaCapa>=85||!capaPisadas.imagen){
      ultimaCapa=t;const a=capaPisadas,l=a.buffers[a.indice=1-a.indice],g=l.getContext("2d");
      g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,l.width,l.height);
      g.setTransform(l.width/(2*X),0,0,l.height/(2*Y),l.width/2,l.height/2);
      g.fillStyle="#151d19";
      for(const h of marcas){
        const f=1-(t-h.t)/VIDA_PISADA;if(f<=0)continue;
        g.save();g.translate(h.x,h.y);g.rotate(h.ang);g.globalAlpha=.50*f*f;
        g.beginPath();g.ellipse(h.r*.09,0,h.r*.23,h.r*.12,0,0,Math.PI*2);g.ellipse(-h.r*.19,0,h.r*.09,h.r*.095,0,0,Math.PI*2);g.fill();
        g.restore();
      }
      a.imagen=l;
    }
    c.drawImage(capaPisadas.imagen,-X,-Y,2*X,2*Y);
  }
  // Una textura pequeña reutilizada: sombras suaves sin filtros sobre el piso.
  function sombra(c,x,y,r,intensidad=1) {
    if (!aj.sombraFichas || !Number.isFinite(x) || !Number.isFinite(y) || !(r>0 && r<200) || !visible(c,x,y,r*2.2)) return;
    if (!texturaSombra) {
      const l=document.createElement("canvas"); l.width=l.height=64;
      const g=l.getContext("2d"), q=g.createRadialGradient(32,32,10,32,32,32);
      q.addColorStop(0,"rgba(0,0,0,.65)"); q.addColorStop(.40,"rgba(0,0,0,.52)");
      q.addColorStop(.72,"rgba(0,0,0,.25)"); q.addColorStop(1,"rgba(0,0,0,0)");
      g.fillStyle=q; g.fillRect(0,0,64,64); texturaSombra=l;
    }
    const alfa=c.globalAlpha; if(intensidad!==1)c.globalAlpha=alfa*intensidad;
    // Mantener la luz del mismo lado de la pantalla incluso con la cancha espejada.
    const signo=(matrizVista||c.getTransform()).a<0?-1:1;
    c.drawImage(texturaSombra,x+signo*r*.34-r*1.48,y+r*.39-r*1.27,r*2.96,r*2.54);
    if(intensidad!==1)c.globalAlpha=alfa;
  }
  function sombrasJugadores(c,s) {
    if(!aj.sombraFichas)return;
    const juego=s[N.juego];
    const pelota=juego?.[N.fisica]?.[N.discos]?.[0];
    if(pelota && pelota[N.pos]){
      const p=pelota[N.pos]; sombra(c,p.x,p.y,pelota[N.radio],.80); 
    }
    for(const jugador of s[N.jugadores]||[]){
      const d=jugador[N.disco]; if(!d||d===pelota||!d[N.pos])continue;
      const p=d[N.pos]; sombra(c,p.x,p.y,d[N.radio]);
    }
  }
  // Capa óptica original, semitransparente: las camisetas, números y avatares de la sala siguen visibles.
  function relieve(c,x,y,r,intensidad) {
    if(!Number.isFinite(x)||!Number.isFinite(y)||!(r>0&&r<200)||!visible(c,x,y,r+2))return;
    if(!texturaRelieve) {
      const l=document.createElement("canvas"); l.width=l.height=96;
      const q=l.getContext("2d"), m=48, radio=46;
      q.save();q.beginPath();q.arc(m,m,radio,0,Math.PI*2);q.clip();
      const sombra=q.createRadialGradient(35,31,10,48,48,46);
      sombra.addColorStop(0,"rgba(0,0,0,0)");sombra.addColorStop(.53,"rgba(0,0,0,.015)");
      sombra.addColorStop(.82,"rgba(5,9,15,.13)");sombra.addColorStop(1,"rgba(5,9,15,.44)");
      q.fillStyle=sombra;q.fillRect(0,0,96,96);
      const luz=q.createRadialGradient(30,23,1,30,23,47);
      luz.addColorStop(0,"rgba(255,255,255,.35)");luz.addColorStop(.35,"rgba(255,255,255,.18)");luz.addColorStop(1,"rgba(255,255,255,0)");
      q.fillStyle=luz;q.fillRect(0,0,96,96);
      q.lineWidth=2.2;q.strokeStyle="rgba(255,255,255,.26)";q.lineCap="round";
      q.beginPath();q.arc(m,m,41,Math.PI*1.06,Math.PI*1.53);q.stroke();
      q.lineWidth=2.8;q.strokeStyle="rgba(3,7,12,.39)";q.beginPath();q.arc(m,m,43,Math.PI*.02,Math.PI*.90);q.stroke();
      q.restore(); texturaRelieve=l;
    }
    if((matrizVista||c.getTransform()).a>=0){const alfa=c.globalAlpha;if(intensidad!==1)c.globalAlpha=alfa*intensidad;c.drawImage(texturaRelieve,x-r,y-r,r*2,r*2);if(intensidad!==1)c.globalAlpha=alfa;}
    else {c.save();c.globalAlpha*=intensidad;c.translate(x,y);c.scale(-1,1);c.drawImage(texturaRelieve,-r,-r,r*2,r*2);c.restore();}
  }
  function arriba(c,s,dibujador) {
    matrizVista=c.getTransform();ultimoDibujo={ c, s, dibujador, transform:matrizVista, t:performance.now() };
    if(desactivada||!aj.relieveFichas)return;
    try{
      const juego=s[N.juego], pelota=juego?.[N.fisica]?.[N.discos]?.[0];
      if(pelota?.[N.pos]&&!["3d","personalizada"].includes(aj.pelota)){const p=pelota[N.pos];relieve(c,p.x,p.y,pelota[N.radio],.8);}
      for(const j of s[N.jugadores]||[]){
        const d=j[N.disco];if(!d?.[N.pos]||d===pelota)continue;
        const p=d[N.pos];relieve(c,p.x,p.y,d[N.radio],1);
      }
    }catch(e){console.warn("T3A: relieve desactivado",e);aj.relieveFichas=false;}
  }
  const personasCache=new Map();
  function persona(c,x,y,r,signo,camara,tono) {
    if(!visible(c,x,y,r*2.2))return;
    sombra(c,x,y,r,.9);
    const clave=tono+":"+signo+":"+camara;
    let l=personasCache.get(clave);
    if(!l){
      l=document.createElement("canvas");l.width=l.height=96;
      const g=l.getContext("2d");g.translate(48,48);g.scale(28,28);
      g.fillStyle=tono;g.strokeStyle="#151820";g.lineWidth=.14;g.beginPath();g.ellipse(0,0,1,.77,0,0,7);g.fill();g.stroke();
      g.fillStyle="#a1a8b0";g.beginPath();g.arc(-signo*.42,-.18,.45,0,7);g.fill();g.stroke();
      if(camara){g.fillStyle="#202632";g.fillRect(-signo*.85-.26,-.36,.52,.72);g.fillStyle="#bad5e5";g.fillRect(-signo*1.22-.13,-.26,.26,.44);}
      personasCache.set(clave,l);
    }
    const tam=r*96/28;c.drawImage(l,x-tam/2,y-tam/2,tam,tam);
  }
  function dibujar(c,s) {
    if (desactivada || (!aj.sombraFichas && !aj.redT3A && !aj.genteT3A && !aj.pisadas)) return;
    matrizVista=c.getTransform();c.save();
    try {
      dibujarPisadas(c,s);
      if(!aj.redT3A&&!aj.genteT3A){sombrasJugadores(c,s);return;}
      const m=geometria(s); if(!m){sombrasJugadores(c,s);return;}
      const t=edadReplay===null?performance.now()-gol:edadReplay, entrada=acotar(t/500,0,1), salida=acotar((3500-t)/700,0,1), anim= t>=0&&t<3500 ? Math.min(entrada,salida):0;
      for(const a of m.arcos){
        const signo=Math.sign(a.x), onda=ondaRed(a,t);
        if(aj.redT3A&&visible(c,a.x+signo*a.prof*.5,(a.y0+a.y1)*.5,Math.max(a.prof*2,(a.y1-a.y0)*.6)))red(c,a,onda);
        if(!aj.genteT3A)continue;
        const r=acotar((a.y1-a.y0)*.062,5,13), ymid=(a.y0+a.y1)/2;
        for(const lado of [-1,1]) for(let i=0;i<4;i++){
          const y=ymid+lado*((a.y1-a.y0)/2+r*(2.3+2.15*i)-anim*r*1.35);
          if(Math.abs(y)>m.Y-r)continue;
          const x=a.x+signo*(a.prof+r*(2.9+(i%2)*.55)-anim*(a.prof*.65+r*1.0));
          persona(c,x,y,r,signo,i%2===0,["#343b47","#4c5360","#363c46","#69717a"][i]);
        }
        persona(c,a.x+signo*(a.prof+r*2.6-anim*r*1.3),ymid,r*1.06,signo,true,"#354f65");
      }
      sombrasJugadores(c,s);
    } catch(e){desactivada=true;console.warn("T3A: presentación visual desactivada",e);} finally{c.restore();}
  }
  // El decorador nativo conserva la camiseta y el avatar de cada jugador en 64×64.
  // Se toma sólo al marcar un gol: no hay lecturas de píxeles por cuadro.
  function avatar(nombre,equipo,permitirCambio=false,idExacto=null) {
    try {
      const f=ultimoDibujo;
      if(!f||performance.now()-f.t>3500)return null;
      const normal=v=>String(v??"").replace(/\s+/g," ").trim();
      const campo=N.kitEquipo||N.numEquipo, numero=equipo==="rojo"?1:equipo==="azul"?2:0;
      const candidatos=(f.s[N.jugadores]||[]).filter(j=>j[N.disco]&&(idExacto!=null?j[N.id]===idExacto:normal(j[N.nombre])===normal(nombre)));
      let porEquipo=campo&&numero?candidatos.filter(j=>j[N.equipo]?.[campo]===numero):candidatos;
      // Un jugador único puede haber cambiado de equipo entre el toque y el anuncio.
      if(permitirCambio && !porEquipo.length && candidatos.length===1)porEquipo=candidatos;
      if(porEquipo.length!==1)return { ambiguo:porEquipo.length>1 || candidatos.length>1 };
      const j=porEquipo[0], id=j[N.id], d=j[N.disco];
      let sprite=null,original=null;
      for(const m of Object.values(f.dibujador||{})){
        if(!(m instanceof Map))continue;
        const h=m.get(id); if(!h)continue;
        const lienzos=Object.values(h).map(x=>x?.canvas).filter(x=>x?.width===64&&x.height===64);
        if(lienzos.length===1){original=lienzos[0];sprite=original.__t3aFoto||original;break;}
      }
      const l=document.createElement("canvas");l.width=l.height=256;const g=l.getContext("2d");
      g.imageSmoothingEnabled=true;g.imageSmoothingQuality="high";
      g.beginPath();g.arc(128,128,126,0,Math.PI*2);g.clip();
      if(sprite){
        const hd=original?.__t3aFotoHD,txt=original?.__t3aTextoHD;
        if(hd?.foto?.naturalWidth){
          g.drawImage(hd.base,0,0,256,256);g.save();g.beginPath();g.arc(128,128,104,0,Math.PI*2);g.clip();
          const f=hd.foto, lado=Math.min(f.naturalWidth,f.naturalHeight);
          g.drawImage(f,(f.naturalWidth-lado)/2,(f.naturalHeight-lado)/2,lado,lado,24,24,208,208);g.restore();
        }else if(txt?.base && txt.m){
          g.drawImage(txt.base,0,0,256,256);g.save();g.scale(4,4);g.transform(txt.m.a,txt.m.b,txt.m.c,txt.m.d,txt.m.e,txt.m.f);
          g.font=txt.font;g.textAlign=txt.align;g.textBaseline=txt.baseline;g.fillStyle=txt.fill;g.globalAlpha=txt.alpha;
          g.fillText(txt.texto,...txt.args);g.restore();
        }else g.drawImage(sprite,0,0,256,256);
      }else{
        const p=d[N.pos],m=f.transform,r=d[N.radio]*Math.hypot(m.a,m.b);
        const x=m.a*p.x+m.c*p.y+m.e,y=m.b*p.x+m.d*p.y+m.f;
        if(!(r>=3&&x-r>=0&&y-r>=0&&x+r<=f.c.canvas.width&&y+r<=f.c.canvas.height))return {id};
        g.drawImage(f.c.canvas,x-r,y-r,r*2,r*2,0,0,256,256);
      }
      return {id, imagen:l.toDataURL("image/png")};
    }catch{return null;}
  }
  function marcarPrincipal(c) { principal=c.canvas; }
  window.__TP={ ajustar(v){if(!v?.pisadas&&aj.pisadas)reiniciarPisadas();if(!!v?.cacheCompacta!==!!aj.cacheCompacta||calidadTextura()!==(v?.calidadCancha==="baja"?.5:v?.calidadCancha==="media"?.75:1)){mosaicosPasto.clear();texturasPista.clear();}aj={...v};desactivada=false;}, observar,local(s){preparar(s);if(s?.[N.juego])muestrearPisadas(s,s[N.juego],performance.now());},reiniciarPisadas,patada,golLocal,redReplay,preparar,ocultarSegmento,redes,avatar,fondo,dibujar,arriba,avisoVictoria,principal:marcarPrincipal,gol:marcarGol, estado:()=>({marcador,victoria,gol,desactivada,pisadas:marcas.length,redReplay:edadReplay===null?null:{edad:edadReplay,lado:ladoReplay,equipo:equipoGol,impactoY,ondas:(medidas?.arcos||[]).map(a=>({x:a.x,onda:ondaRed(a,edadReplay)}))}}) };
}
if(typeof module!=="undefined"&&module.exports)module.exports = { presentacionSala };
else window.T3APresentacion=presentacionSala;
