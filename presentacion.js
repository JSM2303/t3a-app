// Capa de presentación original de T3A. Sólo usa el lienzo; no crea discos ni modifica el mapa.
// Se inyecta como función autocontenida en el dibujador de Haxball.
function presentacionSala(N,reconocerVictoria,crearCacheCanchaEstatica) {
  "use strict";
  if (window.__TP) return;
  let aj = {}, estadio = null, medidas = null, principal = null, marcador = null, partida = null, victoria = false, gol = -Infinity, equipoGol = null, impactoY = null;
  let ultimoDibujo = null, ultimoPartido=-Infinity, edadReplay=null, ladoImpacto=0, fuerzaImpacto=1, muestraBola=null, velocidadBola=0;
  let desactivada = false, texturaSombra = null, texturaRelieve = null, texturaRelieveEspejo = null;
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
      window.dispatchEvent(new Event("t3a-fin-rec"));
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
  function marcarGol(eq, punto, velocidad, lado) {
    const ahora=performance.now();
    // El marcador y la capa de la interfaz pueden notificar el mismo gol.
    if(eq===equipoGol&&ahora-gol<450){
      if(Number.isFinite(punto)) impactoY=punto;
      if(Number.isFinite(velocidad))fuerzaImpacto=acotar(.72+velocidad*.065,.72,1.55);
      if(lado===1||lado===-1)ladoImpacto=lado;
      return;
    }
    gol=ahora; equipoGol=eq; impactoY=Number.isFinite(punto)?punto:null;
    fuerzaImpacto=Number.isFinite(velocidad)?acotar(.72+velocidad*.065,.72,1.55):1;ladoImpacto=lado===1||lado===-1?lado:0;
  }
  // En HBR2 la onda depende del fotograma grabado, no del tiempo de pared.
  // Así queda congelada al pausar y se reconstruye al buscar un gol.
  function redReplay(impacto,edad){
    if(!N.sinHooksCanvas)return;
    edadReplay=impacto&&Number.isFinite(edad)?edad:Infinity;
    equipoGol=impacto?.equipo??null;
    impactoY=Number.isFinite(impacto?.y)?impacto.y:null;
    ladoImpacto=impacto?.lado===1||impacto?.lado===-1?impacto.lado:0;
    fuerzaImpacto=Number.isFinite(impacto?.velocidad)?acotar(.72+impacto.velocidad*.065,.72,1.55):1;
  }
  function ondaRed(a,t){
    const signo=Math.sign(a.x),recibe=ladoImpacto?signo===ladoImpacto:equipoGol==="rojo"?signo>0:equipoGol==="azul"?signo<0:false;
    if(!recibe||t<0||t>=1450)return 0;
    // Ataque rápido, retroceso elástico amortiguado y cola que desaparece sin salto.
    const ataque=1-Math.exp(-t/27),amortigua=Math.exp(-t/350),cola=Math.min(1,(1450-t)/160);
    const onda=a.prof*.52*fuerzaImpacto*ataque*Math.cos(t/105)*amortigua*cola;
    return Math.abs(onda)>.012?onda:0;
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
  function medirBola(j,t){
    if(!aj.redT3A)return;
    const p=j[N.fisica]?.[N.discos]?.[0]?.[N.pos];if(!p||!Number.isFinite(p.x+p.y))return;
    if(!muestraBola){muestraBola={x:p.x,y:p.y,t};return;}
    const dt=t-muestraBola.t;if(dt<12)return;
    const distancia=Math.hypot(p.x-muestraBola.x,p.y-muestraBola.y);
    if(dt<120&&distancia<100)velocidadBola=distancia*16.6667/dt;else velocidadBola=0;
    muestraBola.x=p.x;muestraBola.y=p.y;muestraBola.t=t;
  }
  function observar(s) {
    const j = s[N.juego];
    if (!j) { window.__TE?.observar(s,null,0);if(partida||medidas||ultimoDibujo){partida=null;medidas=null;ultimoDibujo=null;reiniciarContacto();reiniciarPisadas();liberarMaterial();liberarLaterales();muestraBola=null;velocidadBola=0;ladoImpacto=0;}return; }
    preparar(s);
    if (!partida) { partida = true; victoria = false; marcador = null; gol = -Infinity; reiniciarContacto(); }
    const t=performance.now();ultimoPartido=t;medirBola(j,t);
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
        if(eq){guardarGolLocal(m,eq,t);const p=j[N.fisica]?.[N.discos]?.[0]?.[N.pos],lado=Math.abs(p?.x||0)>(medidas?.X||Infinity)*.55?Math.sign(p.x):0;marcarGol(eq,p?.y,velocidadBola,lado);}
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
    let arcos = [], ancho = X, alto = Y, mapa=null;
    if (N.exportar || N.mapaLocal) try {
      mapa = N.mapaLocal ? N.mapaLocal(e) : JSON.parse(e[N.exportar]());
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
    // Detectar el fondo real de la portería en la geometría del mapa.
    // Las medidas de los arcos futsal varían; no asumir una profundidad por proporción.
    const segmentos=[];
    for(const seg of mapa?.segments||[]){
      const p=mapa.vertexes?.[seg.v0],q=mapa.vertexes?.[seg.v1];
      if(p&&q)segmentos.push([p,q]);
    }
    if(N.segmentos&&N.segDe&&N.segA&&N.segPos)for(const seg of e[N.segmentos]||[]){
      const p=seg[N.segDe]?.[N.segPos],q=seg[N.segA]?.[N.segPos];if(p&&q)segmentos.push([p,q]);
    }
    for (const a of arcos) {
      const buscar=y=>postes.filter(p=>Math.abs(p.x-a.x)<18&&Math.abs(p.y-y)<=10)
        .sort((p,q)=>Math.hypot(p.x-a.x,p.y-y)-Math.hypot(q.x-a.x,q.y-y))[0];
      const p=buscar(a.y0),q=buscar(a.y1);
      if(p&&q&&Math.abs(p.x-q.x)<=4){a.x=(p.x+q.x)/2;a.y0=p.y;a.y1=q.y;}
      else if(p)a.x=p.x;
      const tono=p?.color??q?.color;
      const hex=typeof tono==="number"&&tono>=0?"#"+(tono&0xffffff).toString(16).padStart(6,"0"):typeof tono==="string"&&/^#?[a-f0-9]{1,6}$/i.test(tono)?"#"+tono.replace("#","").padStart(6,"0"):null;
      a.tono=hex||"#d9e0e5";
      a.prof=acotar(Math.abs(a.y1-a.y0)*.19,12,60);
      a.prof=Math.min(a.prof, Math.max(10,X-Math.abs(a.x)));
      const h=a.y1-a.y0,sg=Math.sign(a.x);
      let fondo=Infinity;
      for(const [p,q] of segmentos){
        if(!Number.isFinite(p.x+p.y+q.x+q.y))continue;
        const d=((p.x+q.x)/2-a.x)*sg;
        if(d<8||d>Math.min(150,h*.85)||Math.abs(p.x-q.x)>3)continue;
        if(Math.abs(Math.min(p.y,q.y)-a.y0)>Math.max(6,h*.13)||Math.abs(Math.max(p.y,q.y)-a.y1)>Math.max(6,h*.13))continue;
        fondo=Math.min(fondo,Math.max((p.x-a.x)*sg,(q.x-a.x)*sg));
      }
      if(Number.isFinite(fondo))a.prof=fondo;

    }
    estadio=e; medidas={X,Y,ancho,alto,arcos}; return medidas;
  }
  function preparar(s) {
    // El decorado lateral también necesita geometría: no descartarla cada
    // cuadro cuando las redes 3D están apagadas. En futsal el mapa puede
    // contener cientos de segmentos y discos; sólo calcular al cambiarlo.
    try { if(s?.[N.juego] && (aj.redT3A||aj.genteT3A) && !desactivada) geometria(s); else medidas=null; }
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
  // Arco T3A 3D: tubo pintado, luz rasante, panel textil tejido en rombos y
  // anclajes traseros. La malla y el marco son exclusivamente decorativos.
  function marcoPostes(c,a){
    const h=a.y1-a.y0,sg=Math.sign(a.x),ret=acotar(h*.026,2.5,6),x=a.x+sg*ret;
    const ancho=acotar(h*.036,3.2,7.5),d=a.prof,tras=a.x+sg*d;
    c.save();c.lineCap="round";c.lineJoin="round";
    // Tensores en las esquinas: el centro del fondo queda libre para que
    // la malla pueda abombarse sin cruzar una barra rígida.
    const ext=acotar(d*.20,2,9),vertical=acotar(h*.045,3,9);
    c.beginPath();
    c.moveTo(tras,a.y0+h*.035);c.lineTo(tras+sg*ext,a.y0-vertical);
    c.moveTo(tras,a.y1-h*.035);c.lineTo(tras+sg*ext,a.y1+vertical);
    c.strokeStyle="rgba(12,18,23,.58)";c.lineWidth=ancho*.38;c.stroke();
    c.strokeStyle="rgba(216,227,232,.87)";c.lineWidth=ancho*.15;c.stroke();
    c.beginPath();
    for(const lado of [-1,1]){
      const y=lado<0?a.y0-vertical:a.y1+vertical,px=tras+sg*ext;
      c.moveTo(px-sg*ext*.45,y+lado*vertical*.3);c.lineTo(px+sg*ext*.42,y-lado*vertical*.3);
    }
    c.strokeStyle="#252b32";c.lineWidth=ancho*.6;c.stroke();
    c.beginPath();c.moveTo(a.x,a.y0);c.lineTo(x,a.y0);c.lineTo(x,a.y1);c.lineTo(a.x,a.y1);
    // Sombra y cilindro (si el contexto no soporta gradientes, conserva trazo sólido).
    c.strokeStyle="rgba(14,20,29,.65)";c.lineWidth=ancho+2;c.stroke();
    let pintura="#f4f5f2";
    if(typeof c.createLinearGradient==="function"){
      const grad=c.createLinearGradient(x-ancho*.6,a.y0,x+ancho*.6,a.y0);
      grad.addColorStop(0,"#222a35");grad.addColorStop(.17,a.tono);grad.addColorStop(.43,"#f7f8fa");grad.addColorStop(.57,a.tono);grad.addColorStop(1,"#303742");
      pintura=grad;
    }
    c.strokeStyle=pintura;c.lineWidth=ancho;c.stroke();
    c.restore();
  }
  // Cache paramétrico: las cuerdas diagonales son independientes de posición,
  // color, fase de golpe y resolución. No se vuelven a calcular por cuadro.
  const topologiaRed=new WeakMap(),redesBitmap=new WeakMap();
  function topologia(a){
    let t=topologiaRed.get(a);if(t)return t;
    const h=a.y1-a.y0,d=a.prof,separacion=acotar(h/22,4.8,11),paso=separacion/h,pend=d/h;
    const cuerdas=[];
    for(const signo of [-1,1]){
      // v=origen+signo*pend*u, intersección exacta con rectángulo unitario.
      const p=signo*pend;
      for(let k=Math.floor(-pend/paso)-1;k<=Math.ceil((1+pend)/paso)+1;k++){
        const b=k*paso,lo=Math.max(0,Math.min(-b/p,(1-b)/p)),hi=Math.min(1,Math.max(-b/p,(1-b)/p));
        if(hi-lo<.025)continue;
        const n=Math.max(3,Math.min(12,Math.ceil((hi-lo)*d/4)));
        const nodos=[];
        for(let i=0;i<=n;i++){const u=lo+(hi-lo)*i/n;nodos.push([u,acotar(b+p*u,0,1)]);}
        cuerdas.push(nodos);
      }
    }
    t={cuerdas,finura:acotar(h/195,.55,1.3)};topologiaRed.set(a,t);return t;
  }
  // Contacto puramente visual: el tejido responde al disco real, nunca al revés.
  // El radio entero debe caber en el saco, incluso con el balón detenido.
  let tejidoEnBalon=null;
  function presionRed(a,b,onda){
    const p=b?.[N.pos],r=b?.[N.radio],h=a.y1-a.y0,sg=Math.sign(a.x);
    if(!p||!(r>0)||!Number.isFinite(p.x+p.y+r))return null;
    const d=(p.x-a.x)*sg;
    // No deformar por jugadores, tiros delante del arco o balones que pasaron por fuera.
    if(d<r*.55||d>a.prof+Math.max(r*3,h*.40)||p.y<a.y0-r*.5||p.y>a.y1+r*.5)return null;
    const margen=1.4,tras=d+r+margen,arriba=Math.max(0,a.y0-p.y+r+margen),abajo=Math.max(0,p.y+r+margen-a.y1);
    if(tras<=a.prof+Math.min(0,onda)&&!arriba&&!abajo)return null;
    return {d,r,y:p.y,tras,arriba,abajo};
  }
  function redOriginal(c,a,onda,edad=0,presion=null){
    const sg=Math.sign(a.x),x=a.x,h=a.y1-a.y0,d=a.prof,y0=a.y0,t=topologia(a),ret=acotar(h*.026,2.5,6);
    const foco=acotar(impactoY===null?.5:(impactoY-y0)/h,.08,.92);
    const sigma=.12+Math.min(.23,Math.max(0,edad)/1550*.25),s2=sigma*sigma;
    // Cada cuerda está fija en ambos extremos de la boca, y su deformación
    // aumenta hacia el fondo. La onda se ensancha al disipar el impacto.
    const punto=(u,v)=>{
      const borde=Math.sin(Math.PI*v),dist=v-foco;
      const deformacion=onda*Math.exp(-dist*dist/(2*s2))*borde*u*u;
      const tension=onda*.11*Math.sin(dist*9)*Math.exp(-dist*dist/(3*s2))*borde*u*u;
      let ancho=d+deformacion;
      let yy=y0+h*v+tension;
      if(presion){
        // Meseta que cubre todo el disco y margen de muestreo de los hilos;
        // transición suave hacia las zonas ancladas. La onda negativa no puede
        // atravesar la pelota, tampoco si ésta permanece inmóvil contra la red.
        const distancia=Math.abs(y0+h*v-presion.y);
        const radio=presion.r+Math.max(2,h/18);
        const caida=acotar((distancia-radio)/Math.max(presion.r*2,h*.16),0,1);
        const peso=1-caida*caida*(3-2*caida);
        // Compensar primero la onda del tejido y después aplicar la presión.
        const base=d+onda*Math.exp(-dist*dist/(2*s2))*borde;
        const extra=Math.max(0,presion.tras-base)*peso;
        ancho+=extra*u*u;
        const tramo=acotar((presion.d-presion.r-ret)/Math.max(1,d-ret),.08,.65);
        const avance=acotar(u/tramo,0,1),sujecion=avance*avance*(3-2*avance);
        yy+=sujecion*(presion.abajo*v*v-presion.arriba*(1-v)*(1-v));
      }
      return {x:x+sg*(ret+(d-ret)*u+ancho-d),y:yy};
    };
    const ir=(p)=>c.moveTo(p.x,p.y),linea=p=>c.lineTo(p.x,p.y);
    const bordeTejido=()=>{ir(punto(0,0));for(let i=1;i<=12;i++)linea(punto(i/12,0));for(let i=1;i<=40;i++)linea(punto(1,i/40));for(let i=11;i>=0;i--)linea(punto(i/12,1));};
    const contorno=()=>{c.beginPath();bordeTejido();c.closePath();};
    c.save();c.lineCap="round";c.lineJoin="round";
    // Sombra de la bolsa sobre el suelo: comienza suave junto a los postes
    // y se concentra hacia el fondo. El contorno elástico la recorta, por
    // lo que la sombra también acompaña el impacto sin invadir la cancha.
    contorno();
    let sombraInterior="rgba(10,16,23,.28)";
    if(typeof c.createLinearGradient==="function"){
      const fondo=x+sg*Math.max(d,presion?.tras||0,d+Math.max(0,onda)*.55);
      const g=c.createLinearGradient(x+sg*ret,y0,fondo,y0);
      g.addColorStop(0,"rgba(8,13,20,.07)");
      g.addColorStop(.28,"rgba(8,13,20,.22)");
      g.addColorStop(.73,"rgba(8,13,20,.36)");
      g.addColorStop(1,"rgba(5,9,15,.49)");
      sombraInterior=g;
    }
    c.fillStyle=sombraInterior;c.fill();
    // Penumbra transversal de los laterales, suave y limitada a la misma malla.
    if(typeof c.createLinearGradient==="function"){
      const lados=c.createLinearGradient(x,y0,x,y0+h);
      lados.addColorStop(0,"rgba(7,11,17,.23)");lados.addColorStop(.13,"rgba(7,11,17,0)");
      lados.addColorStop(.87,"rgba(7,11,17,0)");lados.addColorStop(1,"rgba(7,11,17,.23)");
      c.fillStyle=lados;c.fill();
    }
    // Dos faldones estrechos en los extremos simulan la profundidad lateral.
    const faldon=acotar(h*.023,2.2,5);
    for(const lado of [-1,1]){
      const v=lado<0?0:1,p=punto(0,v),q=punto(1,v),r={x:q.x,y:q.y+lado*faldon};
      c.beginPath();ir(p);linea(q);linea(r);c.closePath();
      c.fillStyle="rgba(23,32,41,.32)";c.fill();
      c.strokeStyle="rgba(215,225,232,.55)";c.lineWidth=t.finura*.62;
      c.beginPath();ir(p);linea(r);
      for(let i=1;i<6;i++){const u=i/6;ir(punto(u,v));linea({x:p.x+(r.x-p.x)*Math.min(1,u+.13),y:p.y+(r.y-p.y)*Math.min(1,u+.13)});}
      c.stroke();
    }
    // Hilos en rombos: dos familias diagonales, sombras y reflejos agrupados.
    c.beginPath();
    const bx=presion?x+sg*presion.d:0,by=presion?.y||0,radio=presion?.r||0;
    const sobre=presion&&presion.d>radio+ret?[]:null;
    for(const cuerda of t.cuerdas){let anterior=null;for(const [u,v] of cuerda){
      const p=punto(u,v);
      if(!anterior)ir(p);else{
        linea(p);
        // Guardar exclusivamente los tramos que pueden cruzar el balón, para
        // dibujar la fibra encima del disco sin una segunda malla completa.
        if(sobre&&Math.min(anterior.x,p.x)<=bx+radio&&Math.max(anterior.x,p.x)>=bx-radio&&Math.min(anterior.y,p.y)<=by+radio&&Math.max(anterior.y,p.y)>=by-radio)sobre.push([anterior.x,anterior.y,p.x,p.y]);
      }
      anterior=p;
    }}
    if(sobre?.length)tejidoEnBalon={x:bx,y:by,r:radio,tramos:sobre,finura:t.finura};

    c.strokeStyle="rgba(9,17,24,.44)";c.lineWidth=t.finura*1.8;c.stroke();
    c.strokeStyle="rgba(241,247,249,.86)";c.lineWidth=t.finura;c.stroke();
    // Límite del tejido: cable fino flexible que acompaña la pelota.
    c.beginPath();bordeTejido();
    c.strokeStyle="rgba(222,232,237,.94)";c.lineWidth=acotar(h/110,1,2.5);c.stroke();
    c.restore();marcoPostes(c,a);
  }
  function red(c,a,onda,edad=0,presion=null){
    if(!onda&&!presion&&typeof document!=="undefined"&&typeof c.drawImage==="function"){
      // El arco quieto usa un solo bitmap HD por geometría: nada de mallas
      // por fotograma. Sólo el arco impactado vuelve temporalmente a vectores.
      try{
        let cache=redesBitmap.get(a);
        if(!cache){
          const margen=20,x=Math.min(a.x,a.x+Math.sign(a.x)*a.prof)-margen,y=a.y0-margen,w=a.prof+2*margen,h=a.y1-a.y0+2*margen;
          const k=Math.min(4,1500/Math.max(w,h)),l=document.createElement("canvas");
          l.width=Math.ceil(w*k);l.height=Math.ceil(h*k);
          const g=l.getContext("2d");g.scale(k,k);g.translate(-x,-y);redOriginal(g,a,0);
          cache={l,x,y,w:l.width/k,h:l.height/k};redesBitmap.set(a,cache);
        }
        c.drawImage(cache.l,cache.x,cache.y,cache.w,cache.h);return;
      }catch{/* fallback vectorial si no hay canvas */}
    }
    redOriginal(c,a,onda,edad,presion);
  }
  let matrizVista=null, factorVista=1;
  function fijarMatrizVista(m){matrizVista=m;factorVista=m?Math.max(Math.abs(m.a)+Math.abs(m.c),Math.abs(m.b)+Math.abs(m.d)):1;}
  function visible(c,x,y,r){
    const m=matrizVista;if(!m)return true;
    const px=m.a*x+m.c*y+m.e,py=m.b*x+m.d*y+m.f,pr=r*factorVista;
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
  function escalas(c,estado,actual){
    const matriz=estado.matriz,estable=v=>Math.max(.001,Math.round(v*1000)/1000);
    if(matrizAxial(actual)&&matrizAxial(matriz))
      return [estable(Math.abs(actual.a)/Math.max(.0001,Math.abs(matriz.a))),estable(Math.abs(actual.d)/Math.max(.0001,Math.abs(matriz.d)))];
    return [estable(Math.hypot(actual.a,actual.b)/Math.max(.0001,Math.hypot(matriz.a,matriz.b))),estable(Math.hypot(actual.c,actual.d)/Math.max(.0001,Math.hypot(matriz.c,matriz.d)))];
  }
  function calidadTextura(){return aj.calidadCancha==="baja"?.5:aj.calidadCancha==="media"?.75:1;}
  function reducirTextura(l,res){
    if(res===1)return l;
    const r=document.createElement("canvas");r.width=Math.max(1,Math.round(l.width*res));r.height=Math.max(1,Math.round(l.height*res));
    const g=r.getContext("2d");g.imageSmoothingEnabled=true;g.imageSmoothingQuality="high";g.drawImage(l,0,0,r.width,r.height);return r;
  }
  // 0.2.7: congelar sólo el mosaico periódico, no los píxeles de la cancha.
  // La superficie de origen es opaca; no cambia tamaño, fase ni filtro del patrón.
  // Si el backend no puede producir un bitmap, se conserva el canvas original.
  function mosaicoInmutable(tile){
    let im=null;
    try{
      if(typeof OffscreenCanvas==="undefined")return tile;
      const l=new OffscreenCanvas(tile.width,tile.height),g=l.getContext("2d",{alpha:false});
      if(!g||typeof l.transferToImageBitmap!=="function")return tile;
      g.imageSmoothingEnabled=false;g.drawImage(tile,0,0);
      im=l.transferToImageBitmap();
      if(im.width!==tile.width||im.height!==tile.height)throw Error("mosaico incompleto");
      cacheCerca.mosaicosInmutables++;return im;
    }catch{try{im?.close();}catch{}cacheCerca.mosaicosFallos++;return tile;}
  }
  function texturaEn(c,estado,actual){
    const estilo=aj.pastoEstilo==="sintetico"?"sintetico":"natural",orient=["vertical","horizontal","no"].includes(aj.pastoFranjas)?aj.pastoFranjas:"vertical";
    if(!texturasPasto.has(estilo))texturasPasto.set(estilo,crearPasto(estilo==="sintetico"));
    const texturaPasto=texturasPasto.get(estilo),[rx,ry]=escalas(c,estado,actual);
    const limite=orient==="horizontal"?(estado.info.alto||180):(estado.info.ancho||370);
    const franja=limite*2/10,T=Math.max(64,Math.min(1024,Math.round(2*franja/.76)));
    const calidad=calidadTextura(),cerca=estado.rutaOrigenCerca===true,tileKey=estilo+":"+orient+":"+T+":"+calidad+(cerca?":inmutable":""),clave=tileKey+":"+limite+":"+rx+":"+ry,previo=patronesPasto.get(c);
    if(previo?.clave===clave)return previo.p;
    let entrada=mosaicosPasto.get(tileKey),tile=entrada?.tile;
    if(!tile){
      if(orient==="no")tile=texturaPasto;else{
        tile=document.createElement("canvas");tile.width=orient==="vertical"?T:512;tile.height=orient==="horizontal"?T:512;
        const g=tile.getContext("2d");g.fillStyle=g.createPattern(texturaPasto,"repeat");g.fillRect(0,0,tile.width,tile.height);
        g.fillStyle=estilo==="sintetico"?"rgba(174,221,158,.19)":"rgba(195,226,148,.26)";
        if(orient==="vertical")g.fillRect(T/2,0,T/2,512);else g.fillRect(0,T/2,512,T/2);
      }
      tile=reducirTextura(tile,calidad);
      entrada={tile,imagen:cerca?mosaicoInmutable(tile):tile};
      if(mosaicosPasto.size>=(aj.cacheCompacta?3:8))mosaicosPasto.delete(mosaicosPasto.keys().next().value);mosaicosPasto.set(tileKey,entrada);
    }
    let p;
    if(entrada.imagen!==tile){
      try{p=c.createPattern(entrada.imagen,"repeat");if(!p)throw Error("patrón no disponible");}
      catch{entrada.imagen=tile;cacheCerca.mosaicosFallos++;}
    }
    if(!p)p=c.createPattern(tile,"repeat");
    if(p?.setTransform && typeof DOMMatrix!=="undefined"){
      const sx=(orient==="vertical"?2*franja:512*.76)/tile.width,sy=(orient==="horizontal"?2*franja:512*.76)/tile.height;
      p.setTransform(new DOMMatrix().translate(orient==="vertical"?-limite/rx:0,orient==="horizontal"?-limite/ry:0).scale(sx/rx,sy/ry));
    }
    if(p)patronesPasto.set(c,{clave,p});return p;
  }
  // Baldosas de cemento y parquet T3A: materiales generados localmente, sin imágenes externas.
  const patronesPista=new WeakMap(), mosaicosPista=new WeakMap();
  function texturaPista(c,estado,modo,exterior,actual){
    const res=calidadTextura(),tipo=modo+":"+exterior+":"+res,[rx,ry]=escalas(c,estado,actual),inmutable=aj.dibujoOptimizado===true&&estado.pistaCerca===true,clave=tipo+":"+rx+":"+ry+(inmutable?":bitmap":"");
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
    let p=null;
    if(inmutable){
      let im=mosaicosPista.get(tile);
      if(!im){im=mosaicoInmutable(tile);mosaicosPista.set(tile,im);}
      if(im!==tile){try{p=c.createPattern(im,"repeat");if(!p)throw Error("patrón no disponible");}
      catch{mosaicosPista.set(tile,tile);cacheCerca.mosaicosFallos++;}}
    }
    if(!p)p=c.createPattern(tile,"repeat");
    if(p?.setTransform&&typeof DOMMatrix!=="undefined")p.setTransform(new DOMMatrix().scale(.78*256/tile.width/rx,.78*256/tile.height/ry));
    if(p){if(cache.size>=(aj.cacheCompacta?4:8))cache.clear();cache.set(clave,p);}return p;
  }
  // Alpha 5: sólo se cachea el material T3A, no la cancha ni sus líneas.
  // La ruta original sigue dibujando el path real. La textura tiene píxeles de salida,
  // y se vuelve a muestrear sólo al cambiar cámara/material. Sin leer el lienzo del juego.
  const materialesVista=new Map(), esperasMaterial=new Map();
  let materialNo=false, mapaMaterial=null, contextoMaterial=null, claveCamaraMaterial=null;
  const cacheCerca={materialHits:0,materialBuild:0,materialDirect:0,materialFallos:0,
    origenHits:0,origenConsultas:0,origenCercano:0,pistaCercanaDirecta:0,lateralesCercanosHits:0,lateralesCercanosOmitidos:0,mosaicosInmutables:0,mosaicosFallos:0,lateralesHits:0,lateralesBuild:0,lateralesDirect:0,lateralesFallos:0,arcosUnidosHits:0,arcosUnidosBuild:0,materialCercaSinClave:0};
  function liberarMaterial(){
    for(const m of materialesVista.values())try{m.imagen?.close();}catch{}
    materialesVista.clear();esperasMaterial.clear();mapaMaterial=null;contextoMaterial=null;claveCamaraMaterial=null;
  }
  function matrizAxial(t){return t&&t.b===0&&t.c===0&&Number.isFinite(t.a+t.d+t.e+t.f)&&Math.abs(t.a)>1e-6&&Math.abs(t.d)>1e-6;}
  function mezclaNormal(c){return c.globalAlpha===1&&c.globalCompositeOperation==="source-over"&&
      (!c.filter||c.filter==="none")&&!c.shadowBlur&&!c.shadowOffsetX&&!c.shadowOffsetY;}
  function cobertura(c,t,ancho,alto){
    const w=c.canvas.width,h=c.canvas.height;
    return w>0&&h>0&&matrizAxial(t)&&ancho>0&&alto>0?Math.min(w,2*ancho*Math.abs(t.a))*Math.min(h,2*alto*Math.abs(t.d))/(w*h):0;
  }
  function claveVista(c,t){return [c.canvas.width,c.canvas.height,t.a,t.d,t.e,t.f,c.imageSmoothingQuality].join(":");}
  function mismaVista(v,c,t){return v&&v.w===c.canvas.width&&v.h===c.canvas.height&&v.q===c.imageSmoothingQuality&&v.s===c.imageSmoothingEnabled&&v.a===t.a&&v.b===t.b&&v.c===t.c&&v.d===t.d&&v.e===t.e&&v.f===t.f;}
  function guardarVista(c,t){return {w:c.canvas.width,h:c.canvas.height,q:c.imageSmoothingQuality,s:c.imageSmoothingEnabled,a:t.a,b:t.b,c:t.c,d:t.d,e:t.e,f:t.f,clave:claveVista(c,t)};}
  let revisionMaterial=0;
  function patronOrigen(c,estado,tr,slot,crear){
    const b=estado.matriz, anterior=estado.origenes?.[slot],cerca=slot==="pasto"?estado.rutaOrigenCerca===true:estado.pistaCerca===true;
    // Exact comparison only. Origin pattern depends on relative scale, not translation.
    if(anterior&&anterior.rev===revisionMaterial&&anterior.info===estado.info&&anterior.cerca===cerca&&
       anterior.a===tr.a&&anterior.b===tr.b&&anterior.c===tr.c&&anterior.d===tr.d&&
       anterior.ba===b.a&&anterior.bb===b.b&&anterior.bc===b.c&&anterior.bd===b.d){cacheCerca.origenHits++;return anterior.p;}
    cacheCerca.origenConsultas++;const p=crear(c,estado,tr);
    if(p){if(!estado.origenes)estado.origenes=Object.create(null);estado.origenes[slot]={rev:revisionMaterial,info:estado.info,cerca,a:tr.a,b:tr.b,c:tr.c,d:tr.d,ba:b.a,bb:b.b,bc:b.c,bd:b.d,p};}
    return p;
  }
  function materialEnPantalla(c,estado,patron,tr,slot="pasto"){
    const w=c.canvas.width,h=c.canvas.height,base=estado.matriz;
    // A/B sólo para césped cercano: usa su patrón original sobre el mismo path.
    // No es un blit: mantiene la máscara, líneas y geometría nativas.
    if((slot==="pasto"&&estado.rutaOrigenCerca)||(slot!=="pasto"&&estado.pistaCerca)){
      if(materialesVista.size||esperasMaterial.size)liberarMaterial();
      if(slot==="pasto")cacheCerca.origenCercano++;else cacheCerca.pistaCercanaDirecta++;cacheCerca.materialDirect++;return patron;
    }
    // Cemento/parquet tienen dos rellenos alternados; no pueden compartir un único slot.
    const pista=slot!=="pasto",maxPixeles=pista?2097152:4194304;
    if(aj.cacheCancha===false||aj.cacheCompacta||materialNo||typeof OffscreenCanvas==="undefined"||
       typeof DOMMatrix==="undefined"||!mezclaNormal(c)||w*h>maxPixeles||w<1||h<1||
       !matrizAxial(base)||!(estado.info.ancho>0&&estado.info.alto>0)||Math.min(w,Math.abs(base.a)*2*estado.info.ancho)*
       Math.min(h,Math.abs(base.d)*2*estado.info.alto)<w*h*(pista?.08:.45)){
      if(materialesVista.size||esperasMaterial.size)liberarMaterial();cacheCerca.materialDirect++;return patron;
    }
    if(!matrizAxial(tr)){liberarMaterial();cacheCerca.materialDirect++;return patron;}
    const clave=tr.a===base.a&&tr.b===base.b&&tr.c===base.c&&tr.d===base.d&&tr.e===base.e&&tr.f===base.f&&c.imageSmoothingQuality===estado.calidad?estado.clave:claveVista(c,tr);
    const materialVista=materialesVista.get(slot),esperaMaterial=esperasMaterial.get(slot);
    if(materialVista?.clave===clave&&materialVista.origen===patron&&materialVista.ctx===c){
      cacheCerca.materialHits++;return materialVista.patron;
    }
    const t=performance.now();
    if(esperaMaterial?.clave!==clave||esperaMaterial.origen!==patron||esperaMaterial.ctx!==c){
      try{materialVista?.imagen?.close();}catch{}
      materialesVista.delete(slot);esperasMaterial.set(slot,{clave,origen:patron,ctx:c,desde:t});
    }
    if(t-esperasMaterial.get(slot).desde<40||(aj.camaraCercanaRapida===true&&!puedeRasgar(t))){cacheCerca.materialDirect++;return patron;}
    let imagen=null;
    try{
      // T3A grass and floor tiles are fully opaque and cover every output pixel.
      const l=new OffscreenCanvas(w,h),g=l.getContext("2d",{alpha:false});
      if(!g||typeof l.transferToImageBitmap!=="function")throw Error("sin superficie");
      g.imageSmoothingEnabled=true;g.imageSmoothingQuality=c.imageSmoothingQuality;
      g.setTransform(tr.a,0,0,tr.d,tr.e,tr.f);g.fillStyle=patron;
      const x0=-tr.e/tr.a,x1=(w-tr.e)/tr.a,y0=-tr.f/tr.d,y1=(h-tr.f)/tr.d;
      // Extender un píxel más allá de los extremos evita bordes de rasterización.
      const dx=2/Math.abs(tr.a),dy=2/Math.abs(tr.d);
      g.fillRect(Math.min(x0,x1)-dx,Math.min(y0,y1)-dy,Math.abs(x1-x0)+2*dx,Math.abs(y1-y0)+2*dy);
      imagen=l.transferToImageBitmap();
      const p=c.createPattern(imagen,"no-repeat");
      if(!p?.setTransform)throw Error("sin patrón");
      p.setTransform(new DOMMatrix([1/tr.a,0,0,1/tr.d,-tr.e/tr.a,-tr.f/tr.d]));
      materialesVista.set(slot,{clave,ctx:c,origen:patron,patron:p,imagen});
      cacheCerca.materialBuild++;return p;
    }catch{
      try{imagen?.close();}catch{}
      liberarMaterial();materialNo=true;cacheCerca.materialFallos++;cacheCerca.materialDirect++;return patron;
    }
  }
  const patronExterior=(c,e,tr)=>texturaPista(c,e,aj.pisoFutsal,true,tr),patronInterior=(c,e,tr)=>texturaPista(c,e,aj.pisoFutsal,false,tr);
  // 0.3.3: el patrón periódico de futsal no depende del zoom ni de la
  // traslación de pantalla. Mantener el mismo path y la resolución del mosaico.
  function pistaDirecta(){
    return aj.dibujoOptimizado===true&&aj.materialCercanoOrigen===true&&aj.camaraCercanaRapida===true&&
      ["cemento","parquet","cesped"].includes(aj.pisoFutsal);
  }
  function pintarPasto(c,estado,original,args){
    if(!estado.activo || args.length || typeof c.fillStyle!=="object")return original.apply(c,args);
    const info=estado.info,tono=info.tipo==null?String(c.strokeStyle).toLowerCase().replace(/\s/g,""):"";
    const esPasto=info.tipo!=null?(info.tipo==="grass"||info.tipo===1):tono==="#c7e6bd"||tono==="rgb(199,230,189)";
    const esPista=info.tipo!=null?(info.tipo==="hockey"||info.tipo===2):tono==="#e9cc6e"||tono==="rgb(233,204,110)";
    let patron,slot="pasto";
    try{
      if(esPasto&&aj.pastoRealista){
        const tr=c.getTransform();patron=patronOrigen(c,estado,tr,slot,texturaEn);
        if(patron)patron=materialEnPantalla(c,estado,patron,tr,slot);
      }
      else if(esPista&&aj.pisoFutsal==="cesped"){
        // Césped propio sobre los paths originales, incluidas pistas protegidas.
        // Compartir mosaico repetido, nunca una copia a resolución de pantalla.
        estado.rutaOrigenCerca=true;
        const tr=c.getTransform();
        patron=patronOrigen(c,estado,tr,slot,texturaEn);
        if(patron)patron=materialEnPantalla(c,estado,patron,tr,slot);
      }
      else if(esPista&&["cemento","parquet"].includes(aj.pisoFutsal)){
        // También cubre mapas cuyo tipo de fondo se reconoce por el trazo.
        if(pistaDirecta())estado.pistaCerca=true;
        const exterior=estado.rellenosPista++===0,tr=c.getTransform();
        slot=exterior?"pista-ext":"pista-int";
        patron=patronOrigen(c,estado,tr,slot,exterior?patronExterior:patronInterior);
        if(patron)patron=materialEnPantalla(c,estado,patron,tr,slot);
      }
    }catch{return original.apply(c,args);}
    if(!patron)return original.apply(c,args);
    c.save();try{c.imageSmoothingEnabled=true;c.fillStyle=patron;return original.apply(c,args);}finally{c.restore();}
  }
  function fondo(c,dib,fn,est){
    if(!aj.pastoRealista&&!["cemento","parquet","cesped"].includes(aj.pisoFutsal)&&(materialesVista.size||esperasMaterial.size))liberarMaterial();
    if((!aj.pastoRealista&&!["cemento","parquet","cesped"].includes(aj.pisoFutsal)) || !c || typeof fn!=="function")return fn.call(dib,est);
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
    // En planos cercanos el patrón vive en coordenadas del mapa: mover la
    // cámara NO cambia su escala. No crear claves de pantalla ni invalidar
    // cachés vacías cada vez que la ficha arrastra la cámara.
    const pista=pistaDirecta()&&(estado.info.tipo==="hockey"||estado.info.tipo===2);
    if(pista||(aj.dibujoOptimizado===true&&aj.materialCercanoOrigen===true&&aj.camaraCercanaRapida===true&&
       cobertura(c,estado.matriz,estado.info.ancho,estado.info.alto)>=.60)){
      if(materialesVista.size||esperasMaterial.size||claveCamaraMaterial!==null)liberarMaterial();
      estado.vista=null;estado.rutaOrigenCerca=!pista||aj.pisoFutsal==="cesped";estado.pistaCerca=true;
      estado.activo=true;estado.rellenosPista=0;cacheCerca.materialCercaSinClave++;
      try{return fn.call(dib,est);}finally{estado.activo=false;}
    }
    if(!mismaVista(estado.vista,c,estado.matriz)||estado.infoCerca!==estado.info||estado.revCerca!==revisionMaterial){
      estado.vista=guardarVista(c,estado.matriz);estado.infoCerca=estado.info;estado.revCerca=revisionMaterial;
      const cerca=cobertura(c,estado.matriz,estado.info.ancho,estado.info.alto)>=.60;
      estado.rutaOrigenCerca=aj.materialCercanoOrigen===true&&cerca;estado.pistaCerca=aj.camaraCercanaRapida===true&&cerca;
    }
    const clave=estado.clave=estado.vista.clave;estado.calidad=c.imageSmoothingQuality;
    if(mapaMaterial!==est||contextoMaterial!==c||claveCamaraMaterial!==clave){
      liberarMaterial();mapaMaterial=est;contextoMaterial=c;claveCamaraMaterial=clave;
    }
    estado.activo=true;estado.rellenosPista=0;
    try{return fn.call(dib,est);}finally{estado.activo=false;}
  }
  // Huellas locales: máximo 64, muestreo a 12 Hz, un solo bitmap durante el dibujo.
  let marcas=[],pasos=new Map(),mapaPisadas=null,ultimoPaso=-Infinity,ultimaCapa=-Infinity,capaPisadas=null;
  const VIDA_PISADA=2600,MAX_PISADAS=64;
  function reiniciarPisadas(){
    marcas=[];pasos.clear();mapaPisadas=null;ultimoPaso=ultimaCapa=-Infinity;capaPisadas=null;reiniciarRasgado();
  }
  function muestrearPisadas(s,j,t){
    if(!aj.pisadas){if(aj.sueloRasgado===true)muestrearRasgado(s,j,t);return;}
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
    if(!aj.pisadas){if(aj.sueloRasgado===true)dibujarRasgado(c,s);return;}
    if(!marcas.length)return;
    const e=s[N.juego]?.[N.estadio];if(!e||mapaPisadas!==e)return;
    const info=datosPasto(e),X=info.ancho,Y=info.alto,t=performance.now();
    if(!(X>0&&Y>0)||t-marcas.at(-1).t>=VIDA_PISADA)return;
    if(!capaPisadas){
      const k=Math.min(1,900/(2*Math.max(X,Y))), buffers=[document.createElement("canvas"),document.createElement("canvas")];
      for(const l of buffers){l.width=Math.ceil(2*X*k);l.height=Math.ceil(2*Y*k);}
      capaPisadas={buffers,indice:0,imagen:null,recorte:null};
    }
    if(t-ultimaCapa>=85||!capaPisadas.imagen){
      ultimaCapa=t;const a=capaPisadas,l=a.buffers[a.indice=1-a.indice],g=l.getContext("2d");
      g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,l.width,l.height);
      g.setTransform(l.width/(2*X),0,0,l.height/(2*Y),l.width/2,l.height/2);
      g.fillStyle="#151d19";
      let x0=Infinity,y0=Infinity,x1=-Infinity,y1=-Infinity;
      for(const h of marcas){
        const f=1-(t-h.t)/VIDA_PISADA;if(f<=0)continue;
        // El radio conservador contiene ambas elipses en cualquier rotación.
        const r=h.r*.5;
        x0=Math.min(x0,h.x-r);x1=Math.max(x1,h.x+r);
        y0=Math.min(y0,h.y-r);y1=Math.max(y1,h.y+r);
        g.save();g.translate(h.x,h.y);g.rotate(h.ang);g.globalAlpha=.50*f*f;
        g.beginPath();g.ellipse(h.r*.09,0,h.r*.23,h.r*.12,0,0,Math.PI*2);g.ellipse(-h.r*.19,0,h.r*.09,h.r*.095,0,0,Math.PI*2);g.fill();
        g.restore();
      }
      a.imagen=l;
      // Mantener el mismo raster y escala; recortar sólo píxeles transparentes,
      // con margen para el antialias y el filtro de la textura.
      const sx=l.width/(2*X),sy=l.height/(2*Y);
      const ix=Math.max(0,Math.floor((x0+X)*sx)-3),iy=Math.max(0,Math.floor((y0+Y)*sy)-3);
      const fx=Math.min(l.width,Math.ceil((x1+X)*sx)+3),fy=Math.min(l.height,Math.ceil((y1+Y)*sy)+3);
      a.recorte=fx>ix&&fy>iy?{ix,iy,w:fx-ix,h:fy-iy}:null;
    }
    const a=capaPisadas,b=a.recorte;if(!b)return;
    const sx=2*X/a.imagen.width,sy=2*Y/a.imagen.height;
    const x=b.ix*sx-X,y=b.iy*sy-Y,w=b.w*sx,h=b.h*sy;
    if(!visible(c,x+w*.5,y+h*.5,Math.max(w,h)*.5))return;
    c.drawImage(a.imagen,b.ix,b.iy,b.w,b.h,x,y,w,h);
  }
  // 0.2.8: raspón breve y poco contrastado. No es una secuencia de pisadas.
  // Cada jugador puede producir como máximo uno cada ocho segundos, sólo al desplazarse.
  const RASGADO_INTERVALO=8000, RASGADO_VIDA=2300, RASGADO_MAX=16, RASGADO_TILE=40;
  const estadosRasgado=new Map(), marcasRasgado=[];
  let mapaRasgado=null, proximoMuestreoRasgado=-Infinity, pausaRasgado=-Infinity, atlasRasgado=null;
  function reiniciarRasgado(){
    estadosRasgado.clear();marcasRasgado.length=0;mapaRasgado=null;
    proximoMuestreoRasgado=pausaRasgado=-Infinity;
  }
  function priorizarEntrada(){
    // Sólo se aplaza trabajo visual opcional; no se interceptan ni simulan teclas.
    if(aj.protegerLatencia!==false&&(aj.camaraCercanaRapida===true||aj.sueloRasgado===true&&!aj.pisadas))
      pausaRasgado=Math.max(pausaRasgado,performance.now()+8);
  }
  function puedeRasgar(t){
    if(t<pausaRasgado)return false;
    if(aj.protegerLatencia===false)return true;
    try{return typeof navigator==="undefined"||navigator.scheduling?.isInputPending?.()!==true;}catch{return true;}
  }
  function prepararAtlasRasgado(){
    if(atlasRasgado)return atlasRasgado;
    const T=RASGADO_TILE,l=document.createElement("canvas");l.width=l.height=T*4;
    const g=l.getContext("2d");if(!g)return null;
    // 16 orientaciones rasterizadas una vez. Cada marca ocupa una pequeña región local.
    for(let i=0;i<16;i++){
      g.save();g.translate((i%4+.5)*T,(Math.floor(i/4)+.5)*T);g.rotate(i*Math.PI/8);
      g.globalAlpha=.37;g.fillStyle="#293823";
      g.beginPath();g.moveTo(-13,-.4);g.lineTo(-7,-2.3);g.lineTo(-4,-1.2);
      g.lineTo(2,-2.1);g.lineTo(7,-.8);g.lineTo(12,.5);g.lineTo(5,1.6);
      g.lineTo(-1,.9);g.lineTo(-5,2.1);g.lineTo(-10,.9);g.closePath();g.fill();
      g.globalAlpha=.16;g.fillStyle="#b6a47a";
      g.beginPath();g.moveTo(-8,2.1);g.lineTo(-2,1.7);g.lineTo(5,2.6);
      g.lineTo(10,1.4);g.lineTo(4,3.1);g.lineTo(-4,3);g.closePath();g.fill();
      g.restore();
    }
    return atlasRasgado=l;
  }
  function muestrearRasgado(s,j,t){
    const e=j[N.estadio];if(!e)return;
    if(mapaRasgado!==e){reiniciarRasgado();mapaRasgado=e;}
    if(t<proximoMuestreoRasgado)return;
    proximoMuestreoRasgado=t+125;
    while(marcasRasgado.length&&t-marcasRasgado[0].t>=RASGADO_VIDA)marcasRasgado.shift();
    // Sólo césped reconocido; no inventar material en hockey, parquet o mapas protegidos.
    const info=datosPasto(e),X=info.ancho,Y=info.alto;
    if((info.tipo!=="grass"&&info.tipo!==1)||!(X>0&&Y>0))return;
    if(!puedeRasgar(t))return;
    const presentes=new Set();
    for(const jugador of s[N.jugadores]||[]){
      const d=jugador[N.disco],p=d?.[N.pos],r=d?.[N.radio],id=jugador[N.id];
      if(!p||!Number.isFinite(p.x)||!Number.isFinite(p.y)||!(r>0&&r<40)||id==null)continue;
      presentes.add(id);
      let ant=estadosRasgado.get(id);
      if(!ant){estadosRasgado.set(id,{x:p.x,y:p.y,t,proxima:t+RASGADO_INTERVALO});continue;}
      const ax=ant.x,ay=ant.y,dx=p.x-ax,dy=p.y-ay,dist2=dx*dx+dy*dy,dt=t-ant.t;
      ant.x=p.x;ant.y=p.y;ant.t=t;
      const min=Math.max(2,r*.22),max=Math.max(30,r*3);
      // No trazar a través de saques, saltos ni huecos largos de observación.
      if(dt>500||dist2>max*max){ant.proxima=Math.max(ant.proxima,t+RASGADO_INTERVALO);continue;}
      if(t<ant.proxima||dist2<min*min||Math.abs(ax)>X-r||Math.abs(ay)>Y-r)continue;
      if(!prepararAtlasRasgado())continue;
      const dir=(Math.round(Math.atan2(dy,dx)*8/Math.PI)+16)%16;
      ant.proxima=t+RASGADO_INTERVALO;
      marcasRasgado.push({x:ax,y:ay,r:r*.45,dir,t});
      if(marcasRasgado.length>RASGADO_MAX)marcasRasgado.shift();
    }
    for(const id of estadosRasgado.keys())if(!presentes.has(id))estadosRasgado.delete(id);
  }
  function dibujarRasgado(c,s){
    if(!marcasRasgado.length||!atlasRasgado||s[N.juego]?.[N.estadio]!==mapaRasgado)return;
    const t=performance.now(),alfa=c.globalAlpha,T=RASGADO_TILE;
    for(const h of marcasRasgado){
      const edad=t-h.t;
      if(edad<0||edad>=RASGADO_VIDA||!visible(c,h.x,h.y,h.r))continue;
      // Permanencia breve, desvanecimiento final, sin regenerar la textura.
      c.globalAlpha=alfa*Math.min(1,(RASGADO_VIDA-edad)/650);
      c.drawImage(atlasRasgado,(h.dir%4)*T,Math.floor(h.dir/4)*T,T,T,h.x-h.r,h.y-h.r,h.r*2,h.r*2);
    }
    c.globalAlpha=alfa;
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
    let textura=texturaRelieve;
    if((matrizVista||c.getTransform()).a<0){
      if(!texturaRelieveEspejo){
        const l=document.createElement("canvas");l.width=l.height=96;
        const q=l.getContext("2d");q.translate(96,0);q.scale(-1,1);q.drawImage(texturaRelieve,0,0);
        texturaRelieveEspejo=l;
      }
      textura=texturaRelieveEspejo;
    }
    const alfa=c.globalAlpha;
    if(intensidad!==1)c.globalAlpha=alfa*intensidad;
    try{c.drawImage(textura,x-r,y-r,r*2,r*2);}finally{if(intensidad!==1)c.globalAlpha=alfa;}
  }
  function arriba(c,s,dibujador) {
    fijarMatrizVista(c.getTransform());
    if(aj.dibujoOptimizado===true&&ultimoDibujo){ultimoDibujo.c=c;ultimoDibujo.s=s;ultimoDibujo.dibujador=dibujador;ultimoDibujo.transform=matrizVista;ultimoDibujo.t=performance.now();}
    else ultimoDibujo={ c, s, dibujador, transform:matrizVista, t:performance.now() };
    if(desactivada)return;
    if(aj.relieveFichas)try{
      const juego=s[N.juego], pelota=juego?.[N.fisica]?.[N.discos]?.[0];
      if(pelota?.[N.pos]&&!["3d","personalizada"].includes(aj.pelota)){const p=pelota[N.pos];relieve(c,p.x,p.y,pelota[N.radio],.8);}
      for(const j of s[N.jugadores]||[]){
        const d=j[N.disco];if(!d?.[N.pos]||d===pelota)continue;
        const p=d[N.pos];relieve(c,p.x,p.y,d[N.radio],1);
      }
    }catch(e){console.warn("T3A: relieve desactivado",e);aj.relieveFichas=false;}
    if(aj.redT3A&&tejidoEnBalon){
      const {x,y,r,tramos,finura}=tejidoEnBalon;
      c.save();try{
        c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.clip();
        c.beginPath();for(const tr of tramos){c.moveTo(tr[0],tr[1]);c.lineTo(tr[2],tr[3]);}
        c.lineWidth=finura*1.25;c.strokeStyle="rgba(15,21,28,.38)";c.stroke();
        c.lineWidth=finura*.78;c.strokeStyle="rgba(245,249,252,.57)";c.stroke();
      }finally{c.restore();}
    }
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
  // Agrupar fotógrafos/cámaras y sus sombras; Alpha 13 puede unir la red quieta.
  // Cada portería conserva su orden: red, decorado, y después sombras/discos de jugadores.
  let laterales=new Map(), arcosUnidos=new Map(), vistaLaterales=null, lateralesNo=false;
  function liberarLaterales(){
    for(const grupo of [laterales,arcosUnidos]){for(const v of grupo.values())try{v.imagen.close();}catch{}grupo.clear();}vistaLaterales=null;
  }
  function pintarLaterales(c,a,m,anim){
    const signo=Math.sign(a.x);
        const r=acotar((a.y1-a.y0)*.062,5,13), ymid=(a.y0+a.y1)/2;
        for(const lado of [-1,1]) for(let i=0;i<4;i++){
          const y=ymid+lado*((a.y1-a.y0)/2+r*(2.3+2.15*i)-anim*r*1.35);
          if(Math.abs(y)>m.Y-r)continue;
          const x=a.x+signo*(a.prof+r*(2.9+(i%2)*.55)-anim*(a.prof*.65+r*1.0));
          persona(c,x,y,r,signo,i%2===0,["#343b47","#4c5360","#363c46","#69717a"][i]);
        }
        persona(c,a.x+signo*(a.prof+r*2.6-anim*r*1.3),ymid,r*1.06,signo,true,"#354f65");
  }
  function dibujarLaterales(c,a,m,anim,unido=false){
    const tr=matrizVista,w=c.canvas.width,h=c.canvas.height;
    const directo=()=>{cacheCerca.lateralesDirect++;if(unido)red(c,a,0);pintarLaterales(c,a,m,anim);};
    if(aj.cacheCancha===false||aj.cacheCompacta||lateralesNo||typeof OffscreenCanvas==="undefined"||
       !mezclaNormal(c)||!matrizAxial(tr)||!Number.isFinite(w*h)||w<1||h<1||w*h>8294400||anim!==0){
      if(laterales.size||arcosUnidos.size||vistaLaterales)liberarLaterales();directo();return;
    }
    const cerca=aj.camaraCercanaRapida===true&&(aj.dibujoOptimizado===true||cobertura(c,tr,m.ancho,m.alto)>=.60);
    // 0.3.3: cache the entire static block at every zoom, not the cropped screen.
    // Translation alone is not a reason to regenerate the bitmap.
    const vistaClave=cerca?{a:tr.a,b:tr.b,c:tr.c,d:tr.d,e:0,f:0}:tr;
    if(!mismaVista(vistaLaterales?.vista,c,vistaClave)||vistaLaterales.m!==m||vistaLaterales.ctx!==c||vistaLaterales.cerca!==cerca){
      liberarLaterales();vistaLaterales={vista:guardarVista(c,vistaClave),m,ctx:c,cerca,desde:performance.now()};
    }
    const grupo=unido?arcosUnidos:laterales;
    let v=grupo.get(a),imagen=null;
    if(!v&&(performance.now()-vistaLaterales.desde<40||(aj.camaraCercanaRapida===true&&!puedeRasgar(performance.now())))){directo();return;}
    try{
      if(!v){
        // Rectángulo conservador que incluye todos los sprites y sombras,
        // recortado a píxeles enteros de salida. Nada de jugadores; red sólo si unido.
        const signo=Math.sign(a.x),r=acotar((a.y1-a.y0)*.062,5,13),ymid=(a.y0+a.y1)/2;
        const bordes=[a.x+signo*(a.prof+2.6*r),a.x+signo*(a.prof+3.45*r)];
        let x0=Math.min(...bordes)-3*r,x1=Math.max(...bordes)+3*r;
        const altura=(a.y1-a.y0)/2+11.8*r;
        let y0=ymid-altura,y1=ymid+altura;
        if(unido){
          // Incluye el bitmap HD de la red y su margen completo.
          const k=Math.min(4,1500/Math.max(a.prof+40,a.y1-a.y0+40)),margen=20+1/k;
          x0=Math.min(x0,Math.min(a.x,a.x+signo*a.prof)-margen);x1=Math.max(x1,Math.max(a.x,a.x+signo*a.prof)+margen);
          y0=Math.min(y0,a.y0-margen);y1=Math.max(y1,a.y1+margen);
        }
        const px0=tr.a*x0+vistaClave.e,px1=tr.a*x1+vistaClave.e,py0=tr.d*y0+vistaClave.f,py1=tr.d*y1+vistaClave.f;
        const izq=Math.floor(Math.min(px0,px1))-2,arr=Math.floor(Math.min(py0,py1))-2,der=Math.ceil(Math.max(px0,px1))+2,aba=Math.ceil(Math.max(py0,py1))+2;
        if(cerca&&(der+tr.e<0||aba+tr.f<0||izq+tr.e>w||arr+tr.f>h)){cacheCerca.lateralesCercanosOmitidos++;return;}
        const x=cerca?izq:Math.max(0,izq),y=cerca?arr:Math.max(0,arr);
        const W=(cerca?der:Math.min(w,der))-x,H=(cerca?aba:Math.min(h,aba))-y;
        if(W<=0||H<=0){if(unido)directo();return;}
        if(W*H>1048576||laterales.size+arcosUnidos.size>=8){directo();return;}
        const l=new OffscreenCanvas(W,H),g=l.getContext("2d",{alpha:true});
        if(!g||typeof l.transferToImageBitmap!=="function")throw Error("sin superficie");
        g.imageSmoothingEnabled=c.imageSmoothingEnabled;g.imageSmoothingQuality=c.imageSmoothingQuality;
        const local={a:tr.a,b:0,c:0,d:tr.d,e:vistaClave.e-x,f:vistaClave.f-y};
        g.setTransform(local.a,0,0,local.d,local.e,local.f);
        fijarMatrizVista(local);
        try{if(unido)red(g,a,0);pintarLaterales(g,a,m,0);}finally{fijarMatrizVista(tr);}
        imagen=l.transferToImageBitmap();v={imagen,x,y};grupo.set(a,v);imagen=null;cacheCerca.lateralesBuild++;if(unido)cacheCerca.arcosUnidosBuild++;
      }else {cacheCerca.lateralesHits++;if(unido)cacheCerca.arcosUnidosHits++;if(cerca)cacheCerca.lateralesCercanosHits++;}
      const dx=v.x+(cerca?tr.e:0),dy=v.y+(cerca?tr.f:0);
      if(cerca&&(dx+v.imagen.width<0||dy+v.imagen.height<0||dx>w||dy>h)){cacheCerca.lateralesCercanosOmitidos++;return;}
      c.save();try{c.setTransform(1,0,0,1,0,0);c.drawImage(v.imagen,dx,dy);}finally{c.restore();}
    }catch{
      try{imagen?.close();}catch{}
      liberarLaterales();lateralesNo=true;cacheCerca.lateralesFallos++;directo();
    }
  }
  function dibujar(c,s) {
    tejidoEnBalon=null;
    if (desactivada || (!aj.sombraFichas && !aj.redT3A && !aj.genteT3A && !aj.pisadas && aj.sueloRasgado!==true)) return;
    fijarMatrizVista(c.getTransform());c.save();
    try {
      let tm=perfilMarca();dibujarPisadas(c,s);perfilFin("huellas",tm);
      if(!aj.redT3A&&!aj.genteT3A){tm=perfilMarca();sombrasJugadores(c,s);perfilFin("sombras",tm);return;}
      const m=geometria(s); if(!m){tm=perfilMarca();sombrasJugadores(c,s);perfilFin("sombras",tm);return;}
      const t=edadReplay===null?performance.now()-gol:edadReplay, entrada=acotar(t/500,0,1), salida=acotar((3500-t)/700,0,1), anim= t>=0&&t<3500 ? Math.min(entrada,salida):0;
      const unirCerca=aj.cacheArcosCercanos===true&&aj.genteT3A&&aj.redT3A&&aj.cacheCancha!==false&&!aj.cacheCompacta&&anim===0&&cobertura(c,matrizVista,m.ancho,m.alto)>=.60;
      for(const a of m.arcos){
        tm=perfilMarca();const signo=Math.sign(a.x), onda=ondaRed(a,t),presion=aj.redT3A?presionRed(a,s[N.juego]?.[N.fisica]?.[N.discos]?.[0],onda):null;
        const redVisible=aj.redT3A&&visible(c,a.x+signo*a.prof*.5,(a.y0+a.y1)*.5,Math.max(a.prof*2,(a.y1-a.y0)*.6,presion?.tras||0));
        const unido=unirCerca&&redVisible&&!onda&&!presion;
        if(redVisible&&!unido)red(c,a,onda,t,presion);
        perfilFin("red",tm);if(!aj.genteT3A)continue;
        tm=perfilMarca();dibujarLaterales(c,a,m,anim,unido);perfilFin("laterales",tm);
      }
      tm=perfilMarca();sombrasJugadores(c,s);perfilFin("sombras",tm);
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
  // Alpha 10: time CPU submission for one in 32 live frames, opt-in.
  // No synchronization/readback of the GPU. Keep the last 120 samples per camera.
  const nombresPerfil=["canchaCompleta","fondo","estadio","huellas","red","laterales","sombras","pelota","relieve","otros"];
  const gruposPerfil={cercana:[],intermedia:[],lejana:[],sinVista:[]};
  let muestraPerfil=null,contadorPerfil=0,ultimaPerfil=null;
  function limpiarPerfil(){muestraPerfil=null;contadorPerfil=0;ultimaPerfil=null;for(const g of Object.values(gruposPerfil))g.length=0;}
  function perfilInicio(activo){
    muestraPerfil=null;
    if(!activo||aj.medirDibujo!==true)return;
    if((contadorPerfil++%32)!==0)return;
    muestraPerfil={inicio:performance.now(),vista:"sinVista",costes:Object.create(null)};
  }
  function perfilMarca(){return muestraPerfil?performance.now():null;}
  function perfilFin(nombre,t){
    if(t===null||t===undefined||!muestraPerfil)return;
    const ms=performance.now()-t;
    if(ms>=0&&ms<5000)muestraPerfil.costes[nombre]=(muestraPerfil.costes[nombre]||0)+ms;
  }
  function fondoMedido(c,dib,fn,est){
    const t=perfilMarca();
    if(t!==null){
      try{
        const info=datosPasto(est),m=c.getTransform(),w=c.canvas.width,h=c.canvas.height;
        if(w>0&&h>0&&matrizAxial(m)&&info.ancho>0&&info.alto>0){
          const area=Math.min(w,2*info.ancho*Math.abs(m.a))*Math.min(h,2*info.alto*Math.abs(m.d))/(w*h);
          muestraPerfil.vista=area>=.50?"cercana":area>=.18?"intermedia":"lejana";
        }
      }catch{}
    }
    try{return fondo(c,dib,fn,est);}finally{perfilFin("fondo",t);}
  }
  // La capa fija se compone a resolución física. No entra en la grabación
  // independiente ni en el simulador local; el resto del renderer sigue igual.
  const cacheCompleta=typeof crearCacheCanchaEstatica==="function"&&typeof OffscreenCanvas!=="undefined"?crearCacheCanchaEstatica({
    crear:(w,h)=>new OffscreenCanvas(w,h),path:typeof Path2D==="function"?()=>new Path2D():null,now:()=>performance.now(),
    entrada:()=>performance.now()<pausaRasgado||navigator.scheduling?.isInputPending?.({includeContinuous:true})===true
  }):null;
  let fondoNativo=null,envolverFondo=null,segmentosNativos=null,cantidadSegmentos=-1;
  function canchaCompleta(dib,ctxKey,fn,est,segFn,seg){
    const c=dib[ctxKey],original=()=>{fondoMedido(c,dib,fn,est);segFn.call(dib,seg);};
    if(!cacheCompleta||!Array.isArray(seg?.[N.segmentos])||!aj.dibujoOptimizado||aj.camaraCercanaRapida===false||!aj.cacheCancha||aj.cacheCanchaCompleta===false||c.canvas!==principal&&principal!==null)return original();
    const directo=()=>{fondoMedido(c,dib,fn,est);cacheCompleta.segmentos(c,dib,ctxKey,seg,segFn);};
    const lista=seg[N.segmentos];
    if(segmentosNativos!==lista||cantidadSegmentos!==lista.length){segmentosNativos=lista;cantidadSegmentos=lista.length;cacheCompleta.invalidar();}
    if(fondoNativo!==fn){fondoNativo=fn;envolverFondo=(g,d,e)=>fondo(g,d,fn,e);cacheCompleta.invalidar();}
    const t=perfilMarca();
    try{
      const info=datosPasto(est),mat=c.getTransform();
      const cercana=cobertura(c,mat,info.ancho,info.alto)>=.60;
      return cacheCompleta.dibujar(c,dib,ctxKey,est,seg,envolverFondo,segFn,directo,true,aj.cacheCompacta,cercana,mat);
    }
    finally{perfilFin("canchaCompleta",t);}
  }
  function perfilCierre(){
    const m=muestraPerfil;muestraPerfil=null;if(!m)return;
    const fin=performance.now(),total=fin-m.inicio;
    if(!(total>=0&&total<5000))return;
    m.costes.otros=Math.max(0,total-Object.values(m.costes).reduce((a,b)=>a+b,0));
    const g=gruposPerfil[m.vista];g.push({total,costes:m.costes});if(g.length>120)g.shift();
    ultimaPerfil=fin;
  }
  function perfilEstado(){
    const grupos={};
    for(const [k,g] of Object.entries(gruposPerfil)){
      if(!g.length)continue;
      const resumen=a=>({prom:Math.round(a.reduce((x,y)=>x+y,0)/a.length*1000)/1000,max:Math.round(Math.max(...a)*1000)/1000});
      const orden=g.map(v=>v.total).sort((a,b)=>a-b);
      grupos[k]={n:g.length,total:resumen(orden),p95:Math.round(orden[Math.ceil(.95*g.length)-1]*1000)/1000,
        capas:Object.fromEntries(nombresPerfil.map(n=>[n,resumen(g.map(v=>v.costes[n]||0))]))};
    }
    return {activo:aj.medirDibujo===true,edad:ultimaPerfil===null?null:Math.round((performance.now()-ultimaPerfil)/1000),grupos};
  }
  function marcarPrincipal(c) { principal=c.canvas; }
  window.__TP={ ajustar(v){if(v?.medirDibujo===true&&aj.medirDibujo!==true)limpiarPerfil();if(!!v?.pisadas!==!!aj.pisadas||!!v?.sueloRasgado!==!!aj.sueloRasgado)reiniciarPisadas();if(!!v?.cacheCompacta!==!!aj.cacheCompacta||calidadTextura()!==(v?.calidadCancha==="baja"?.5:v?.calidadCancha==="media"?.75:1)){mosaicosPasto.clear();texturasPista.clear();}// Invalidar sólo la capa que depende del ajuste. Reintentar si falló.
    const cambio=claves=>claves.some(k=>!Object.is(aj[k],v?.[k]));
    if(desactivada||materialNo||cambio(["pastoRealista","pastoEstilo","pastoFranjas","pisoFutsal","calidadCancha","cacheCompacta","cacheCancha","materialCercanoOrigen","camaraCercanaRapida","dibujoOptimizado"])){
      liberarMaterial();materialNo=false;revisionMaterial++;
    }
    if(desactivada||lateralesNo||cambio(["cacheCancha","cacheCompacta","cacheArcosCercanos","redT3A","genteT3A","calidadCancha","sombraFichas","camaraCercanaRapida","dibujoOptimizado"])){
      liberarLaterales();lateralesNo=false;
    }
    if(cambio(["cacheCanchaCompleta","pastoRealista","pastoEstilo","pastoFranjas","pisoFutsal","calidadCancha","cacheCompacta","cacheCancha","materialCercanoOrigen","camaraCercanaRapida","dibujoOptimizado","redT3A","genteT3A","sombraFichas"]))cacheCompleta?.invalidar();
    aj={...v};desactivada=false;}, observar,local(s){preparar(s);if(s?.[N.juego])muestrearPisadas(s,s[N.juego],performance.now());},reiniciarPisadas,priorizarEntrada,patada,golLocal,redReplay,preparar,ocultarSegmento,redes,avatar,fondo:fondoMedido,canchaCompleta,dibujar,arriba,perfilInicio,perfilMarca,perfilFin,perfilCierre,perfilEstado,avisoVictoria,principal:marcarPrincipal,gol:marcarGol, cacheEstado:()=>({...cacheCerca,...cacheCompleta?.estado(),materialActivo:materialesVista.size>0,materialCapas:materialesVista.size,lateralesActivos:laterales.size+arcosUnidos.size,arcosUnidosActivos:arcosUnidos.size}), estado:()=>({marcador,victoria,gol,desactivada,pisadas:marcas.length,rasgados:marcasRasgado.length,redReplay:edadReplay===null?null:{edad:edadReplay,lado:ladoImpacto,equipo:equipoGol,impactoY,fuerza:fuerzaImpacto,ondas:(medidas?.arcos||[]).map(a=>({x:a.x,onda:ondaRed(a,edadReplay)}))}}) };
}
if(typeof module!=="undefined"&&module.exports)module.exports = { presentacionSala };
else window.T3APresentacion=presentacionSala;
