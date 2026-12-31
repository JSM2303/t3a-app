// El estadio alrededor de la cancha de las salas (carteles LED y tribunas) y los sonidos de cancha (palo, red, silbato, grito
// de gol, tres tiros). `estadioSala` viaja como texto adentro de game-min.js, igual que la capa: no puede usar nada de afuera.
// Mira y dibuja: no toca la física ni lo que se manda. La arena visual se puede apagar; los sonidos están desactivados de fábrica. Si falla 3 veces se apaga solo.
// Los sonidos se hacen en el momento con osciladores y ruido: la app no trae ninguna grabación.

const ESTADIO_BASE = { arenaT3A: true, ciudadT3A:true, estacionamientosTribuna:true, arbolesTribuna:true, arenaPersonalizada:false, arenaHormigon:"#41484b", arenaAcento:"#a62436", hinchaLocal:"#bd3442", hinchaVisitante:"#386eab", hinchaNeutro:"#e2e1d9", distribucionTribuna:"dividida", ocupacionTribuna:1, banderasTribuna:true, banderaEstilo:"horizontal", banderaTexto:"T3A", papelTribuna:true, publicidadTribuna:true, publicidadColor:"#a62436", estadioNombre:"T3A", velocidadTribuna:1, arenaEstilo: "concreto", calidadArena:"alta", cacheCompacta:false, cacheEstadio:true, franjasCercanas:false, bengalasTribuna: true, lucesTribuna:true, humoTribuna:true, chispasTribuna:true, festejosTribuna:true, recibimientoTribuna:true, intensidadTribuna:"equilibrada", colorBengalas:"calida", movimientoTribuna: true, fuegosBienvenida: true, pirotecnia: true, estadio: "no", estTexto: "", sonPalo: false, sonGol: false, sonSilbato: false, sonTiros: false, sonVol: 0.5 };

function estadioSala(N, BASE) {
  "use strict";
  if (window.__RE) return;
  let aj = { ...BASE }, fallas = 0;
  let personal={}, claveVisual="";
  const LEMA = "T3A   •   DALE T3A   •   ";
  const movimientoReducido=typeof matchMedia==="function"?matchMedia("(prefers-reduced-motion: reduce)"):null;
  const cuidado = (fn) => (...a) => { if (fallas >= 3) return; try { fn(...a); } catch (e) { if (++fallas >= 3) console.warn("T3A: apagué el estadio", e); } };

  // ---------- sonidos ----------
  let audio = null, ruido = null;
  function volumen() {  // el de la app por el de Haxball; si silenciaste el juego, tampoco suena esto
    let v = aj.sonVol;
    try { if (localStorage.getItem("sound_main") === "0") return 0; const h = parseFloat(localStorage.getItem("sound_volume")); if (h >= 0 && h <= 1) v *= h; } catch { /* sin permiso: vale el de la app */ }
    return v;
  }
  function mesa() {
    if (!audio) {
      audio = new AudioContext();
      ruido = audio.createBuffer(1, audio.sampleRate * 2, audio.sampleRate);
      const d = ruido.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    if (audio.state === "suspended") audio.resume();
    return audio;
  }
  // una perilla que sube a `alto`, aguanta y se apaga
  function perilla(t, sube, aguanta, baja, alto) {
    const g = audio.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(Math.max(0.0002, alto), t + sube);
    g.gain.setValueAtTime(Math.max(0.0002, alto), t + sube + aguanta); g.gain.exponentialRampToValueAtTime(0.0001, t + sube + aguanta + baja);
    g.connect(audio.destination); return g;
  }
  function tono(f, t, dur, g, tipo = "sine") { const o = audio.createOscillator(); o.type = tipo; o.frequency.value = f; o.connect(g); o.start(t); o.stop(t + dur); return o; }
  function soplo(t, dur, tipo, f, q, g) {
    const s = audio.createBufferSource(), x = audio.createBiquadFilter(); s.buffer = ruido; s.loop = true; x.type = tipo; x.frequency.value = f; x.Q.value = q;
    s.connect(x); x.connect(g); s.start(t, Math.random()); s.stop(t + dur); return x;
  }
  const SONIDOS = {
    palo(v, fuerza = 1) { const t = audio.currentTime, a = v * (0.25 + 0.45 * fuerza); for (const [f, k] of [[587, 1], [1480, 0.5], [2630, 0.25]]) tono(f, t, 0.6, perilla(t, 0.002, 0.01, 0.4 * (1 + k) / 1.5, a * k)); soplo(t, 0.05, "highpass", 2500, 0.7, perilla(t, 0.001, 0.005, 0.03, a * 0.6)); },
    red(v) { const t = audio.currentTime; soplo(t, 0.5, "bandpass", 3200, 0.8, perilla(t, 0.015, 0.05, 0.35, v * 0.5)); },
    grito(v) {
      const t = audio.currentTime, g = perilla(t, 0.18, 2.2, 3, v * 0.9), l = audio.createOscillator(), p = audio.createGain();
      l.frequency.value = 5.5; p.gain.value = v * 0.16; l.connect(p); p.connect(g.gain); l.start(t); l.stop(t + 2.3);
      soplo(t, 5.5, "bandpass", 620, 0.9, g); soplo(t, 5.5, "bandpass", 1250, 1.4, g);
    },
    lamento(v) { const t = audio.currentTime, x = soplo(t, 2.2, "bandpass", 420, 1.6, perilla(t, 0.25, 0.5, 1.3, v * 0.6)); x.frequency.setValueAtTime(420, t); x.frequency.linearRampToValueAtTime(210, t + 1.8); },
    silbato(v, pitazos = [0.35]) {
      let t = audio.currentTime + 0.02;
      for (const d of pitazos) {
        const g = perilla(t, 0.012, d, 0.05, v * 0.22), l = audio.createOscillator(), p = audio.createGain(); l.type = "square"; l.frequency.value = 31; p.gain.value = v * 0.09; l.connect(p); p.connect(g.gain); l.start(t); l.stop(t + d);
        tono(2140, t, d + 0.1, g); tono(2265, t, d + 0.1, g); t += d + 0.16;
      }
    },
    tiros(v) { for (let i = 0; i < 3; i++) { const t = audio.currentTime + 0.05 + i * 0.62, x = soplo(t, 1.3, "lowpass", 1400, 0.5, perilla(t, 0.004, 0.03, 1.1, v)); x.frequency.setValueAtTime(1400, t); x.frequency.exponentialRampToValueAtTime(90, t + 0.7); const o = tono(75, t, 0.5, perilla(t, 0.004, 0.03, 0.4, v * 0.9)); o.frequency.exponentialRampToValueAtTime(34, t + 0.4); } },
  };
  function sonar(cual, ...a) { const v = volumen(); if (v <= 0.001 || typeof AudioContext === "undefined") return; mesa(); SONIDOS[cual](v, ...a); }

  // ---------- qué está pasando ----------
  let antes = null, pel = null, ultimoPalo = 0, gol = 0, recibimiento=-Infinity;
  function recibir(){
    const t=performance.now();
    if(!aj.fuegosBienvenida||!aj.pirotecnia||movimientoReducido?.matches||t-recibimiento<5500)return;
    recibimiento=t;
  }
  const mirar = cuidado((s, yo) => {
    const j = s[N.juego], ahora = performance.now();
    if (j == null) {
      if (antes && antes.t > 30 && aj.sonSilbato) sonar("silbato", [0.3, 0.3, 0.9]);  // se terminó: tres pitazos
      antes = pel = null; gol=0; recibimiento=-Infinity; soltarFondo(); return;
    }
    if (N.tiempo && N.golesRojo) {
      const t=j[N.tiempo]|0,r=j[N.golesRojo]|0,a=j[N.golesAzul]|0;
      const n = antes&&antes.t===t&&antes.r===r&&antes.a===a?antes:{t,r,a};
      if (n.t < 2 && (!antes || antes.t > n.t + 3)) { recibir(); if (aj.sonTiros) sonar("tiros"); if (aj.sonSilbato) sonar("silbato", [0.45]); }
      else if (antes && n.r + n.a === antes.r + antes.a + 1) {
        gol = ahora;
        const rojo = n.r > antes.r, mio = N.numEquipo ? s[N.jugadores].find((x) => x[N.id] === yo) : null, eq = mio && mio[N.equipo] ? mio[N.equipo][N.numEquipo] : 0;
        if (aj.sonPalo) sonar("red");
        if (aj.sonGol) sonar((eq !== 1 && eq !== 2) || (eq === 1) === rojo ? "grito" : "lamento");
      }
      antes = n;
    }
    if (aj.sonPalo) oirPalo(j, s, ahora);
  });
  // la pelota cambió de rumbo de golpe al lado de un disco que no es un jugador: pegó en el palo
  function oirPalo(j, s, ahora) {
    const ds = j[N.fisica][N.discos], b = ds[0], p = b[N.pos], q = pel;
    if (q && ahora - q.t < 4) return;  // con más cuadros que el monitor, no hace falta mirar todos
    const dt = q ? (ahora - q.t) / 16.7 : 0, vx = q ? (p.x - q.x) / dt : 0, vy = q ? (p.y - q.y) / dt : 0, v = Math.hypot(vx, vy);
    if (q && q.v > 1.5 && v > 0.3 && v < 30 && q.v < 30 && ahora - ultimoPalo > 250 && (vx * q.vx + vy * q.vy) / (v * q.v) < 0.92) {
      const deJugador = new Set(s[N.jugadores].map((x) => x[N.disco]).filter(Boolean));
      for (let i = 1; i < ds.length; i++) {
        const d = ds[i], r = d[N.radio];
        if (r < 2 || r > 14 || deJugador.has(d)) continue;
        if (Math.hypot(d[N.pos].x - p.x, d[N.pos].y - p.y) - r - b[N.radio] < 3 + v * 1.5) { ultimoPalo = ahora; sonar("palo", Math.min(1, q.v / 8)); break; }
      }
    }
    pel = { x: p.x, y: p.y, vx, vy, v, t: ahora };
  }

  // ---------- el estadio ----------
  let medidas = null, cinta = null, gente = null, arena = null;
  function medir(est) {
    if (medidas && medidas.est === est) return medidas;
    const X = est[N.limiteX], Y = est[N.limiteY]; let mx = 0, my = 0;
    for (const g of est[N.segmentos] || []) if (g?.[N.segVisible]) for (const p of [g[N.segDe]?.[N.pos], g[N.segA]?.[N.pos]]) { if(!Number.isFinite(p?.x)||!Number.isFinite(p?.y))continue;mx = Math.max(mx, Math.abs(p.x)); my = Math.max(my, Math.abs(p.y)); }
    const alto = 18, dentro = (lim, max) => lim - max >= alto + 4;  // si las líneas llegan al borde, los carteles van afuera
    return (medidas = { est, X, Y, mx, my, alto, bx: X + (dentro(X, mx) ? 0 : alto), by: Y + (dentro(Y, my) ? 0 : alto) });
  }
  function armarCinta() {
    const texto = (aj.estTexto ? aj.estTexto.toUpperCase() + "   •   " : LEMA), c = document.createElement("canvas"), k = 3, h = 18, letra = `800 ${14 * k}px "River Barlow","Barlow Condensed",Impact,sans-serif`;
    let g = c.getContext("2d"); g.font = letra;
    c.width = Math.max(60, Math.ceil(g.measureText(texto).width)); c.height = h * k; g = c.getContext("2d");
    g.fillStyle = "#0c0c0f"; g.fillRect(0, 0, c.width, c.height); g.fillStyle = "#9a0f16"; g.fillRect(0, 0, c.width, k); g.fillRect(0, c.height - k, c.width, k);
    g.font = letra; g.textBaseline = "middle"; g.fillStyle = "#fff"; g.fillText(texto, 0, c.height / 2 + k * 0.7);
    return { lienzo: c, w: c.width / k, h, de: aj.estTexto };
  }
  function armarGente() {
    const c = document.createElement("canvas"), T = 192; c.width = c.height = T; const g = c.getContext("2d"); let s = 11; const azar = () => (s = (s * 16807) % 2147483647) / 2147483647;
    g.fillStyle = "#17181c"; g.fillRect(0, 0, T, T);
    const ropa = ["#9a0f16", "#f3e6cc", "#9a0f16", "#f3e6cc", "#a50d16", "#c9c9cf", "#1c1c22"], piel = ["#e8b98f", "#c98f64", "#8f5d3c", "#f0cba6"];
    for (let y = 6; y < T; y += 12) for (let x = 6; x < T; x += 12) {
      g.fillStyle = "#24262c"; g.fillRect(x - 5, y + 4, 10, 1.5);
      if (azar() < 0.1) continue;  // un asiento vacío
      g.fillStyle = ropa[Math.floor(azar() * ropa.length)]; g.beginPath(); g.arc(x, y + 1.5, 4, 0, 7); g.fill();
      g.fillStyle = piel[Math.floor(azar() * piel.length)]; g.beginPath(); g.arc(x, y - 2, 2.4, 0, 7); g.fill();
    }
    g.fillStyle = "rgba(10,10,13,.5)"; g.fillRect(0, 0, T, T);  // en penumbra: que se vea la pelota y no la gente
    return c;
  }
  // Arena T3A: gradas en anillos curvos, público de local, banderas propias y luz ambiental.
  // El graderío usa tres capas prerenderizadas de público: todos saltan, sin redibujar cada ficha.
  function armarArena(m,crearLienzo=()=>document.createElement("canvas"),nFrames=8) {
    const compacta=m.compacta===true;if(compacta)nFrames=Math.min(5,nFrames);
    const calidad=["alta","media","baja"].includes(m.calidad)?m.calidad:"alta",res=calidad==="baja"?.50:calidad==="media"?.75:1;
    const estilo=["arena","concreto","clasico","monumental"].includes(m.estilo)?m.estilo:"concreto";
    const paleta=estilo==="monumental"?{base:"#19242b",nivel:"#38464f",fila1:"#657079",fila2:"#485862",sombra:"#24343b",luz:"#a3aeb0",radio:.92}:estilo==="concreto"?{base:"#242a30",nivel:"#41484b",fila1:"#697276",fila2:"#535d62",sombra:"#252e35",luz:"#a0a9a9",radio:.85}:estilo==="clasico"?{base:"#302b2a",nivel:"#423c3b",fila1:"#655c53",fila2:"#534a45",sombra:"#302628",luz:"#a99783",radio:1.38}:{base:"#10161e",nivel:"#252d36",fila1:"#39444e",fila2:"#2e3943",sombra:"#202831",luz:"#59636b",radio:1.12};
    const cfg=m.personal||{},custom=cfg.arenaPersonalizada===true;
    const mezclar=(a,b,t)=>"#"+[1,3,5].map(i=>Math.round(parseInt(a.slice(i,i+2),16)*(1-t)+parseInt(b.slice(i,i+2),16)*t).toString(16).padStart(2,"0")).join("");
    if(custom){const h=cfg.arenaHormigon;Object.assign(paleta,{base:mezclar(h,"#101820",.55),nivel:h,fila1:mezclar(h,"#ffffff",.23),fila2:mezclar(h,"#ffffff",.10),sombra:mezclar(h,"#101820",.4),luz:mezclar(h,"#ffffff",.55)});}
    const dens=cfg.ocupacionTribuna??1;
    const equipo=(x,t)=>cfg.distribucionTribuna==="local"?cfg.hinchaLocal:cfg.distribucionTribuna==="mixta"?(t<.5?cfg.hinchaLocal:cfg.hinchaVisitante):x<0?cfg.hinchaLocal:cfg.hinchaVisitante;
    const X=m.X,Y=m.Y,u=Math.max(12,Math.min(X,Y)*.12), A=X+u*10.9,B=Y+u*10.9;
    const l=crearLienzo(),k=Math.min(2.1,2700/(2*Math.max(A,B)))*res;
    l.width=Math.ceil(A*2*k);l.height=Math.ceil(B*2*k);
    const g=l.getContext("2d");g.scale(k,k);g.translate(A,B);
    let semilla=90417;const rnd=()=>((semilla=semilla*16807%2147483647)/2147483647);
    const radio=q=>Math.min(X+u*q,Y+u*q,u*(.65+q*paleta.radio));
    function contorno(q){const x=X+u*q,y=Y+u*q;g.roundRect(-x,-y,x*2,y*2,radio(q));}
    function anillo(ext,int,color){
      g.beginPath();contorno(ext);contorno(int);g.fillStyle=color;g.fill("evenodd");
    }
    function borde(q,color,grosor=.045){
      g.beginPath();contorno(q);g.strokeStyle=color;g.lineWidth=u*grosor;g.stroke();
    }
    // Tres arquitecturas, no tres tintes de la misma tribuna.
    const monumental=estilo==="monumental",anular=estilo==="arena"||monumental, cubierto=estilo==="concreto";
    const niveles=monumental?[[1.10,4.50],[5.05,8.95]]:anular?[[1.06,3.72],[4.15,6.85],[7.28,10.3]]:cubierto?[[1.06,3.25],[3.85,6.20]]:[[1.15,4.2],[4.86,8.65]];
    const filaPaso=monumental?.44:.31;
    const finFondo=anular?10.3:cubierto?3.25:6.40;
    const inicioLado=horizontal=>Math.max(u*.5,horizontal?(cubierto?X+u*.72:X-u*.40):Y-u*.58);
    const limiteLado=horizontal=>horizontal?niveles.at(-1)[1]:finFondo;
    const enNivel=q=>niveles.some(([a,b])=>q>=a&&q<=b);
    function banda(q0,q1,color){
      if(anular){anillo(q1,q0,color);return;}
      g.fillStyle=color;
      for(const horizontal of [true,false]){
        const ini=q0,fin=Math.min(q1,limiteLado(horizontal));if(fin<=ini)continue;
        const h=inicioLado(horizontal),d=horizontal?Y:X;
        for(const lado of [-1,1]){
          const p=lado>0?d+u*ini:-d-u*fin,esp=u*(fin-ini);
          if(horizontal)g.fillRect(-h,p,2*h,esp);else g.fillRect(p,-h,esp,2*h);
        }
      }
    }
    function remate(q,color,grosor=.045){
      if(anular)borde(q,color,grosor);
      else banda(q-grosor/2,q+grosor/2,color);
    }
    anillo(10.85,.50,paleta.base);
    // El estadio clásico tiene cuatro tribunas independientes, con esquinas abiertas.
    // El pabellón tiene dos graderíos largos, un fondo bajo y una cubierta exterior.
    if(!anular){
      anillo(10.62,9.96,cubierto?"#39444b":"#555653");
      borde(10.50,"#777e7d",.07);
      if(cubierto){
        // Paneles de cubierta en los laterales, fuera de la cancha y del público.
        for(const lado of [-1,1]){
          g.save();g.translate(0,lado*(Y+u*8.38));
          g.fillStyle="#151d23";g.fillRect(-X-u*.95,-u*1.69,2*X+u*1.9,u*3.38);
          g.fillStyle="#414c55";g.fillRect(-X-u*.85,-u*1.56,2*X+u*1.7,u*3.12);
          for(let x=-X-u*.8;x<X+u*.8;x+=u*.55){
            g.fillStyle="#303a43";g.fillRect(x,-u*1.48,u*.12,u*2.96);
            g.fillStyle="#66757d";g.fillRect(x+u*.14,-u*1.48,u*.035,u*2.96);
          }
          g.fillStyle="#8798a0";g.fillRect(-X-u*.85,-u*1.56,2*X+u*1.7,u*.11);
          g.fillStyle="#131d23";g.fillRect(-X-u*.85,u*1.40,2*X+u*1.7,u*.16);
          g.restore();
          g.save();g.translate(lado*(X+u*6.25),0);
          g.fillStyle="#161e25";g.fillRect(-u*2.4,-Y+u*.75,u*4.8,2*Y-u*1.5);
          g.fillStyle="#35424a";g.fillRect(-u*2.27,-Y+u*.9,u*4.54,2*Y-u*1.8);
          for(let y=-Y+u*1.1;y<Y-u*.8;y+=u*.8){g.fillStyle="#56636b";g.fillRect(-u*2.05,y,u*4.1,u*.06);}
          g.fillStyle="#9f3038";g.fillRect(-u*2.25,-Y+u*.93,u*.12,2*Y-u*1.86);
          g.restore();
        }
      }else{
        // Torres de focos independientes sobre las plazas de esquina, no sobre el campo.
        for(const sx of [-1,1])for(const sy of [-1,1]){
          const x=sx*(X+u*2.25),y=sy*(Y+u*2.25);
          g.save();g.translate(x,y);g.rotate(sx*sy*.27);
          g.fillStyle="#242927";g.fillRect(-u*.78,-u*.61,u*1.68,u*1.34);
          g.fillStyle="#656765";g.fillRect(-u*.71,-u*.55,u*1.42,u*1.12);
          g.fillStyle="#313b41";g.fillRect(-u*.58,-u*.37,u*1.16,u*.74);
          for(let i=0;i<3;i++)for(let j=0;j<2;j++){
            g.fillStyle="#e6dec4";g.fillRect(-u*.43+i*u*.33,-u*.25+j*u*.31,u*.23,u*.20);
          }
          g.restore();
          // Entrada peatonal entre las dos tribunas.
          g.fillStyle="#777773";g.fillRect(sx*(X+u*4.4)-u*.64,sy*(Y+u*4.4)-u*.64,u*1.28,u*1.28);
          for(let q=0;q<4;q++){g.fillStyle="#b4b0a5";g.fillRect(sx*(X+u*4.4)-u*.48+q*u*.27,sy*(Y+u*4.4)-u*.48,u*.12,u*.96);}
        }
      }
    }
    for(const [min,max] of niveles){
      banda(min,max,paleta.nivel);
      for(let q=min;q<max-.17;q+=filaPaso){
        banda(q,Math.min(max,q+filaPaso-.02),q%(2*filaPaso)<filaPaso?paleta.fila1:paleta.fila2);
        banda(q+.025,q+.11,paleta.sombra);
        remate(Math.min(max,q+filaPaso-.05),paleta.luz,.025);
      }
      banda(min,min+.13,"#121923");
      remate(min+.12,"#71808a",.052);remate(max,"#45535e",.09);
    }
    for(const q of [.65,.89,10.49,10.68])borde(q,q===.65?"#89949d":"#3f4c57",q===.65?.07:.035);
    if(anular&&!monumental)for(const q of [3.86,4.04,6.99,7.18])borde(q,"#3f4c57",.035);
    // Escaleras, vomitorios y barandas de la Arena T3A, todo en la textura estática.
    // Las plazas coinciden con los huecos del público: no se dibujan fichas en las escaleras.
    for(const lado of [-1,1])for(const horizontal of [true,false]){
      const eje=horizontal?X:Y,dist=horizontal?Y:X;
      for(const centro of [-eje*.5,0,eje*.5]){
        const w=u*(centro===0?.70:.42);
        g.save();
        if(horizontal)g.translate(centro,lado*dist);else {g.translate(lado*dist,centro);g.rotate(-Math.PI/2);}
        const signo=lado;
        for(const [ini,finOriginal] of niveles){
          const fin=Math.min(finOriginal,limiteLado(horizontal));if(fin<=ini)continue;
          const y0=signo*ini*u,y1=signo*fin*u;
          g.fillStyle="#252d35";g.fillRect(-w*.5,Math.min(y0,y1),w,Math.abs(y1-y0));
          for(let q=ini+.10;q<fin-.08;q+=.23){
            const y=signo*q*u;
            g.fillStyle="#68737b";g.fillRect(-w*.46,y-u*.023,w*.92,u*.046);
            g.fillStyle="#141b22";g.fillRect(-w*.46,y+signo*u*.044,w*.92,u*.024);
          }
          g.fillStyle="#87939d";
          g.fillRect(-w*.50,Math.min(y0,y1),u*.025,Math.abs(y1-y0));
          g.fillRect(w*.50-u*.025,Math.min(y0,y1),u*.025,Math.abs(y1-y0));
        }
        for(const q of niveles.slice(0,-1).map(([_,b],i)=>(b+niveles[i+1][0])/2).filter(q=>q<limiteLado(horizontal))){
          const y=signo*q*u;
          g.fillStyle="#111821";g.beginPath();g.roundRect(-w*.72,y-u*.13,w*1.44,u*.26,u*.06);g.fill();
          g.fillStyle="#bcad8c";g.fillRect(-w*.65,y-u*.10,w*1.30,u*.035);
        }
        g.restore();
      }
    }
    if(monumental){
      // Identidad propia: coronación marfil, anillo de circulación burdeos,
      // cuatro torres diagonales de focos, túneles y dos bancos de suplentes.
      anillo(10.55,9.12,"#d2d5d0");anillo(10.42,10.14,"#f6f0de");
      anillo(9.96,9.45,"#414e54");borde(9.19,"#111c25",.10);borde(10.62,"#6d7e81",.13);
      anillo(5.00,4.58,custom?cfg.arenaAcento:"#82313e");borde(4.77,"#dbb99b",.045);
      for(const sx of [-1,1])for(const sy of [-1,1]){
        g.save();g.translate(sx*(X+u*6.25),sy*(Y+u*6.25));g.rotate(sx*sy*.63);
        g.fillStyle="#151c22";g.beginPath();g.roundRect(-u*1.18,-u*.82,u*2.36,u*1.64,u*.16);g.fill();
        g.fillStyle="#526474";g.fillRect(-u*1.04,-u*.68,u*2.08,u*1.36);
        for(let i=0;i<6;i++)for(let j=0;j<3;j++){g.fillStyle=(i+j)%3?"#e6eff5":"#fff0cd";g.fillRect(-u*.94+i*u*.32,-u*.56+j*u*.35,u*.23,u*.24);}
        g.restore();
      }
      for(const lado of [-1,1]){
        g.save();g.translate(0,lado*(Y+u*.85));
        g.fillStyle="#14252d";g.beginPath();g.roundRect(-u*3.2,-u*.30,u*6.4,u*.60,u*.12);g.fill();
        for(const sign of [-1,1]){
          g.fillStyle="#6a8792";g.beginPath();g.roundRect(sign*u*1.75-u*1.20,-u*.20,u*2.4,u*.40,u*.07);g.fill();
          for(let i=0;i<6;i++){g.fillStyle="#b9d3d8";g.fillRect(sign*u*1.75-u*1.07+i*u*.36,-u*.15,u*.055,u*.30);}
        }
        g.fillStyle="#e4cfaf";g.fillRect(-u*.11,-u*.50,u*.22,u);
        g.restore();
      }
    }
    // Zócalo interior y guías de luz de los accesos (sin efectos por fotograma).
    borde(.54,"#080d13",.11);borde(.69,"#7c8993",.045);
    for(const lado of [-1,1]){
      for(let x=-X+u*.45;x<X-u*.3;x+=u*1.1){
        g.fillStyle="#a78f62";g.fillRect(x-u*.045,lado*(Y+u*.94)-u*.025,u*.09,u*.05);
      }
      for(let y=-Y+u*.45;y<Y-u*.3;y+=u*1.1){
        g.fillStyle="#a78f62";g.fillRect(lado*(X+u*.94)-u*.025,y-u*.045,u*.05,u*.09);
      }
    }
    // Recorremos cada fila siguiendo el perímetro curvo; la densidad y los pasillos se adaptan al mapa.
    function puntos(q,paso){
      const x=X+u*q,y=Y+u*q,r=radio(q), out=[];
      if(!anular){
        if(!enNivel(q))return out;
        for(const horizontal of [true,false]){
          if(q>limiteLado(horizontal))continue;
          const h=inicioLado(horizontal),n=Math.max(1,Math.round(2*h/paso)),d=(horizontal?Y:X)+u*q;
          for(const lado of [-1,1])for(let i=0;i<n;i++){
            const f=(i+.5)/n,z=-h+2*h*f;
            out.push(horizontal?{x:z,y:lado*d,a:0,sector:f}:{x:lado*d,y:z,a:Math.PI/2,sector:f});
          }
        }
        return out;
      }
      // Cada lado (de izquierda a derecha o de arriba a abajo) y cada esquina tienen paso uniforme.
      const rectas=[[-x+r,-y,x-r,-y,0],[x,-y+r,x,y-r,Math.PI/2],[x-r,y,-x+r,y,Math.PI],[-x,y-r,-x,-y+r,-Math.PI/2]];
      for(const [ax,ay,bx,by,a] of rectas){
        const L=Math.hypot(bx-ax,by-ay),n=Math.max(1,Math.round(L/paso));
        for(let i=0;i<n;i++){const f=(i+.5)/n;out.push({x:ax+(bx-ax)*f,y:ay+(by-ay)*f,a,sector:i/n});}
      }
      for(const [cx,cy,a0] of [[x-r,-y+r,-Math.PI/2],[x-r,y-r,0],[-x+r,y-r,Math.PI/2],[-x+r,-y+r,Math.PI]]){
        const n=Math.max(1,Math.round(Math.PI*r/2/paso));
        for(let i=0;i<n;i++){const a=a0+(i+.5)/n*Math.PI/2;out.push({x:cx+r*Math.cos(a),y:cy+r*Math.sin(a),a:a+Math.PI/2,sector:.15+i/n*.7});}
      }
      return out;
    }
    if(custom)borde(1.02,cfg.arenaAcento,.14);
    const grupos=[], destellos=[], puntosBengalas=Array.from({length:8},()=>[]);
    // Cada ficha del público está en exactamente una de tres capas. Se desplazan como texturas,
    // con fases alternadas por sectores, y sus sombras se quedan en la grada.
    const kg=Math.min(2.1,2100/(2*Math.max(A,B)))*res;
    for(let i=0;i<3;i++){
      const lienzo=crearLienzo();lienzo.width=Math.ceil(A*2*kg);lienzo.height=Math.ceil(B*2*kg);
      const ctx=lienzo.getContext("2d");ctx.scale(lienzo.width/(2*A),lienzo.height/(2*B));ctx.translate(A,B);
      grupos.push({lienzo,ctx});
    }
    let totalHinchas=0;
    const paso=u*(monumental?.40:.265),r=paso*(monumental?.43:.40),ropa=["#a72c37","#c83b41","#e45b5a","#dcded9","#aeb8bd","#1b252f","#101820","#8b262d","#f0e5d4","#b72f3b"];
    function pasillo(p) {
      const eje=Math.abs(Math.cos(p.a))>.94?p.x:Math.abs(Math.sin(p.a))>.94?p.y:null;
      return eje!==null && (Math.abs(eje)<u*.37 || Math.abs(Math.abs(eje)- (Math.abs(Math.cos(p.a))>.94?X:Y)*.50)<u*.23);
    }
    for(const [min,max] of niveles)for(let q=min+(monumental?.21:.16);q<max-.1;q+=filaPaso){
      for(const p of puntos(q,paso)){
        if(pasillo(p)||rnd()<(dens===1?.05:1-dens*.95)||monumental&&Math.abs(Math.abs(p.x)-X-u*6.25)<u*1.35&&Math.abs(Math.abs(p.y)-Y-u*6.25)<u*1.35)continue;
        const rad=r*(.76+rnd()*.41),x=p.x+(rnd()-.5)*r*.5,y=p.y+(rnd()-.5)*r*.5;
        const tonoRopa=rnd();
        const color=custom?(tonoRopa>.78?cfg.hinchaNeutro:tonoRopa>.66?"#202830":mezclar(equipo(x,tonoRopa),tonoRopa<.25?"#101820":"#ffffff",.16)):monumental&&x>0?["#2f6096","#386eab","#78a3cc","#d8e1df","#9eacb8","#152a41","#1b2630","#355a81","#f0e5d4","#274b75"][Math.floor(tonoRopa*10)]:ropa[Math.floor(tonoRopa*ropa.length)];
        const grupo=Math.floor(p.sector*12+q*.9)%grupos.length,hg=grupos[grupo].ctx;
        totalHinchas++;
        // Un pequeño grupo de hinchas se ilumina con un aro reutilizable, si las luces están activas.
        if(totalHinchas%137===0)destellos.push({x,y,r:rad,grupo,fase:tonoRopa*6.28});
        const sector=Math.floor(((Math.atan2(y/B,x/A)+Math.PI)/(Math.PI*2))*8)%8;
        // Muestreo sólo de espectadores reales en los dos primeros niveles.
        if(q<6.8&&rnd()<.035&&puntosBengalas[sector].length<16)
          puntosBengalas[sector].push({x,y,r:rad,grupo,fase:rnd()*6.28,tono:Math.floor(rnd()*2)});
        g.fillStyle="#11171d";g.beginPath();g.ellipse(x+.18*rad,y+.35*rad,rad*1.17,rad*.99,0,0,Math.PI*2);g.fill();
        hg.fillStyle="#151a22";hg.beginPath();hg.ellipse(x,y+rad*.22,rad*1.09,rad*.86,0,0,Math.PI*2);hg.fill();
        hg.fillStyle=color;hg.beginPath();hg.arc(x,y-rad*.10,rad*.92,0,Math.PI*2);hg.fill();
        hg.strokeStyle="rgba(8,13,20,.82)";hg.lineWidth=rad*.20;hg.stroke();
        hg.fillStyle="rgba(245,238,216,.26)";hg.beginPath();hg.arc(x-rad*.26,y-rad*.29,rad*.43,0,Math.PI*2);hg.fill();
      }
    }
    // Banderas de diseño T3A, no carteles de otros clientes. Formas con pliegues y sombras pintadas.
    const banderas=[],flags=puntos(2.08,u*3.8).filter(p=>!pasillo(p));
    for(const p of [...flags,...puntos(5.40,u*4.7).filter(p=>!pasillo(p)),...puntos(8.44,u*5.1).filter(p=>!pasillo(p))]){
      if(cfg.banderasTribuna===false||dens===0||rnd()<.43)continue;
      const ang=p.a+(rnd()-.5)*.26,w=u*(1.35+rnd()*.34),h=u*.82;
      banderas.push({x:p.x,y:p.y,a:ang,w,h,fase:rnd()*6.28});
    }
    // Papel picado disperso de forma natural entre las tribunas, no encima de la cancha.
    for(let k=0;cfg.papelTribuna!==false&&dens>0&&k<4;k++)for(const p of puntos(1.3+k*2.35,u*.40)){
      if(rnd()<.53)continue;g.save();g.translate(p.x+(rnd()-.5)*u*.6,p.y+(rnd()-.5)*u*.6);g.rotate(rnd()*6.28);
      g.fillStyle=["rgba(245,242,230,.74)","rgba(180,42,48,.77)","rgba(196,143,55,.52)"][Math.floor(rnd()*3)];g.fillRect(-u*.055,-u*.035,u*.11,u*.07);g.restore();
    }
    const luces=[];
    for(const [q,pasoL] of [[2.65,u*8.2],[5.5,u*9.4],[8.6,u*11.2]]){
      for(const p of puntos(q,pasoL)){if(rnd()<.53)continue;luces.push({x:p.x,y:p.y,tono:Math.floor(rnd()*3),fase:rnd()*6.28,escala:.65+rnd()*.52});}
    }
    // Limitar el número de efectos dinámicos a un presupuesto fijo.
    const brillos=[];
    for(const rgb of ["255,82,54","255,190,75","220,236,255"]){
      const b=crearLienzo();b.width=b.height=96;const c=b.getContext("2d");
      const q=c.createRadialGradient(48,48,0,48,48,48);q.addColorStop(0,"rgba(255,255,244,.98)");q.addColorStop(.08,"rgba("+rgb+",.95)");q.addColorStop(.23,"rgba("+rgb+",.52)");q.addColorStop(.53,"rgba("+rgb+",.15)");q.addColorStop(1,"rgba("+rgb+",0)");c.fillStyle=q;c.fillRect(0,0,96,96);brillos.push(b);
    }
    // Sprite de humo preparado una sola vez. Capas suaves, aspecto irregular sin filtros caros.
    const humo=crearLienzo();humo.width=humo.height=128;const hc=humo.getContext("2d");
    for(let i=0;i<13;i++){
      const x=64+(rnd()-.5)*48,y=64+(rnd()-.5)*45,r=19+rnd()*22;
      const q=hc.createRadialGradient(x,y,0,x,y,r);
      q.addColorStop(0,"rgba(235,229,218,.34)");q.addColorStop(.50,"rgba(222,216,207,.15)");q.addColorStop(1,"rgba(225,225,225,0)");
      hc.fillStyle=q;hc.fillRect(x-r,y-r,2*r,2*r);
    }
    // Entorno urbano propio: un anillo de calles, veredas, explanadas, aparcamientos y accesos.
    // Una textura independiente evita reducir la definición de la grada.
    const ciudad=m.ciudad!==false,E=X+u*(ciudad?34:18.7),F=Y+u*(ciudad?29:18.7),ext=crearLienzo(),ke=Math.min(1.6,2800/(2*Math.max(E,F)))*res;
    ext.width=Math.ceil(E*2*ke);ext.height=Math.ceil(F*2*ke);
    const eg=ext.getContext("2d");eg.scale(ext.width/(2*E),ext.height/(2*F));eg.translate(E,F);
    function bordeExt(q){const x=X+u*q,y=Y+u*q;eg.roundRect(-x,-y,2*x,2*y,radio(q));}
    function anilloExt(out,inn,color){eg.beginPath();bordeExt(out);bordeExt(inn);eg.fillStyle=color;eg.fill("evenodd");}
    function rayaExt(q,color,grosor,dash=[]){eg.beginPath();bordeExt(q);eg.lineWidth=u*grosor;eg.strokeStyle=color;eg.setLineDash(dash);eg.stroke();eg.setLineDash([]);}
    eg.save();eg.beginPath();eg.rect(-E,-F,E*2,F*2);bordeExt(10.80);eg.clip("evenodd");
    eg.fillStyle=ciudad?"#62686a":"#293731";eg.fillRect(-E,-F,2*E,2*F);
    if(ciudad){
      // Aceras continuas: juntas de losas precalculadas, sin bloques verdes vacíos.
      eg.save();eg.beginPath();eg.rect(-E,-F,2*E,2*F);bordeExt(14.93);eg.clip("evenodd");
      const paso=u*.85;eg.beginPath();
      for(let x=-Math.ceil(E/paso)*paso;x<E;x+=paso){eg.moveTo(x,-F);eg.lineTo(x,F);}
      for(let y=-Math.ceil(F/paso)*paso;y<F;y+=paso){eg.moveTo(-E,y);eg.lineTo(E,y);}
      eg.strokeStyle="#545b5d";eg.lineWidth=u*.025;eg.stroke();eg.restore();
    }
    anilloExt(12.35,10.79,"#5f6467");anilloExt(12.02,11.85,"#787c7c");
    rayaExt(11.18,"#3a4245",.18);rayaExt(11.45,"#8d9190",.07);
    // Pavimento de la explanada: juntas muy discretas y franjas de acceso.
    for(let i=-Math.ceil((X+u*12)/u);i<=Math.ceil((X+u*12)/u);i++){
      eg.fillStyle="rgba(26,33,35,.16)";
      for(const lado of [-1,1])eg.fillRect(i*u, lado*(Y+u*11.6)-u*.50,u*.035,u);
    }
    anilloExt(14.40,12.32,"#202832");anilloExt(14.68,14.40,"#737879");anilloExt(12.32,12.13,"#8c8e8b");
    rayaExt(12.48,"#c4c6bd",.06);rayaExt(14.24,"#c4c6bd",.06);
    rayaExt(13.36,"#cfb46f",.075,[u*.55,u*.40]);
    anilloExt(14.93,14.68,"#444a48");
    const coches=["#a7b0b9","#a33b42","#334962","#d8d6cf","#282f38","#b5a48a"];
    function auto(x,y,ang,color){
      eg.save();eg.translate(x,y);eg.rotate(ang);
      const w=u*.47,h=u*.83;
      eg.fillStyle="#152027";eg.beginPath();eg.roundRect(-w*.55+u*.045,-h*.49+u*.065,w*1.12,h*1.05,u*.12);eg.fill();
      eg.fillStyle=color;eg.beginPath();eg.roundRect(-w/2,-h/2,w,h,u*.10);eg.fill();
      eg.fillStyle="#293944";eg.beginPath();eg.roundRect(-w*.39,-h*.29,w*.78,h*.17,u*.035);eg.fill();
      eg.beginPath();eg.roundRect(-w*.36,h*.16,w*.72,h*.15,u*.035);eg.fill();
      eg.fillStyle="rgba(255,255,255,.20)";eg.fillRect(-w*.36,-h*.11,w*.72,h*.26);
      eg.fillStyle="#dbd6ba";eg.fillRect(-w*.40,-h*.46,w*.19,u*.055);eg.fillRect(w*.21,-h*.46,w*.19,u*.055);
      eg.restore();
    }
    function parking(x,y,ang,largo){
      if(cfg.estacionamientosTribuna===false)return;
      eg.save();eg.translate(x,y);eg.rotate(ang);
      const h=u*2.65, n=Math.max(2,Math.floor(largo/(u*.76))),w=largo/n;
      eg.fillStyle="#60696a";eg.fillRect(-largo/2-u*.12,-h/2-u*.1,largo+u*.24,h+u*.2);
      eg.fillStyle="#323a40";eg.fillRect(-largo/2,-h/2,largo,h);
      for(let i=0;i<=n;i++){
        eg.fillStyle="rgba(220,224,222,.8)";
        eg.fillRect(-largo/2+i*w,-h/2,u*.055,u*.97);
        eg.fillRect(-largo/2+i*w,h/2-u*.97,u*.055,u*.97);
        if(i===n)continue;
        const px=-largo/2+(i+.5)*w;
        for(const lado of [-1,1])if(rnd()<.72)auto(px,lado*h*.32,lado>0?0:Math.PI,coches[Math.floor(rnd()*coches.length)]);
      }
      eg.fillStyle="#c9c9bf";eg.fillRect(-largo/2,-h/2+u*.97,largo,u*.035);eg.fillRect(-largo/2,h/2-u*1.0,largo,u*.035);
      eg.restore();
    }
    // Dos bloques por costado, con carril de acceso central.
    for(const side of [-1,1]){
      const largoX=X+u*3.1,largoY=Y+u*2.3;
      for(const bloque of [-1,1]){
        parking(bloque*(largoX*.5+u*.7),side*(Y+u*16.38),0,largoX);
        parking(side*(X+u*16.38),bloque*(largoY*.5+u*.7),Math.PI/2,largoY);
      }
      // Pasos de cebra conectados con los cuatro accesos.
      for(let j=0;j<7;j++){
        eg.fillStyle="#d5d6ce";eg.fillRect(-u*.72+j*u*.21,side*(Y+u*13.36)-u*.93,u*.105,u*1.86);
        eg.fillRect(side*(X+u*13.36)-u*.93,-u*.72+j*u*.21,u*1.86,u*.105);
      }
      eg.fillStyle="#90918b";
      eg.fillRect(-u*.61,side>0?Y+u*11.35:-Y-u*12.23,u*1.22,u*.92);
      eg.fillRect(side>0?X+u*11.35:-X-u*12.23,-u*.61,u*.92,u*1.22);
      eg.fillStyle="#3c474f";
      eg.fillRect(-u*.92,side*(Y+u*10.95)-u*.30,u*1.84,u*.60);
      eg.fillRect(side*(X+u*10.95)-u*.30,-u*.92,u*.60,u*1.84);
    }
    // Árboles y pequeñas islas en la vereda, fuera de los carriles y estacionamientos.
    if(cfg.arbolesTribuna!==false)for(const side of [-1,1]){
      for(let x=-X-u*1.8;x<=X+u*1.8;x+=u*1.6){
        if(Math.abs(x)<u*1.1)continue;
        for(const yy of [Y+u*11.85,Y+u*18.16]){
          const y=side*yy,r=u*(.21+rnd()*.13);
          if(ciudad){eg.fillStyle="#45494a";eg.fillRect(x-r*1.24,y-r*1.24,r*2.48,r*2.48);eg.fillStyle="#858887";eg.fillRect(x-r*1.28,y-r*1.28,r*2.56,u*.045);}
          eg.fillStyle="#28342b";eg.beginPath();eg.arc(x+u*.08,y+u*.09,r*1.16,0,Math.PI*2);eg.fill();
          eg.fillStyle="#47624b";eg.beginPath();eg.arc(x,y,r,0,Math.PI*2);eg.fill();
          eg.fillStyle="#607b57";eg.beginPath();eg.arc(x-r*.20,y-r*.22,r*.56,0,Math.PI*2);eg.fill();
        }
      }
      for(let y=-Y-u*1.4;y<=Y+u*1.4;y+=u*1.6){
        if(Math.abs(y)<u*1.1)continue;
        const x=side*(X+u*11.85),r=u*.25;eg.fillStyle="#33483b";eg.beginPath();eg.arc(x,y,r*1.15,0,Math.PI*2);eg.fill();eg.fillStyle="#597252";eg.beginPath();eg.arc(x-u*.05,y-u*.05,r*.80,0,Math.PI*2);eg.fill();
      }
    }
    if(monumental&&cfg.arbolesTribuna!==false){
      for(const sx of [-1,1])for(const sy of [-1,1]){
        for(let i=0;i<25;i++){
          const x=sx*(X+u*(9.5+rnd()*8.7)),y=sy*(Y+u*(9.5+rnd()*8.7)),r=u*(.28+rnd()*.38);
          // The outer road curves away from this corner; keep planting off its pavement.
          const nx=(Math.abs(x)-X)/u,ny=(Math.abs(y)-Y)/u;
          if(Math.hypot(nx+2.9,ny+2.9)<20.1)continue;
          if(ciudad){eg.fillStyle="#4b5152";eg.beginPath();eg.roundRect(x-r*1.16,y-r*1.16,r*2.32,r*2.32,u*.10);eg.fill();}
          eg.fillStyle="#1d3027";eg.beginPath();eg.ellipse(x+r*.22,y+r*.3,r*1.1,r*.91,0,0,Math.PI*2);eg.fill();
          eg.fillStyle=["#3b5944","#4c6849","#3a5140"][i%3];eg.beginPath();eg.arc(x,y,r,0,Math.PI*2);eg.fill();
          eg.fillStyle="#67805b";eg.beginPath();eg.arc(x-r*.2,y-r*.23,r*.65,0,Math.PI*2);eg.fill();
        }
      }
    }
    if(ciudad){
      // Barrio T3A original. Todo queda en la misma textura estática, no en el loop del partido.
      eg.save();eg.beginPath();eg.rect(-E,-F,2*E,2*F);bordeExt(14.95);eg.clip("evenodd");
      function rect(x,y,w,h,color){eg.fillStyle=color;eg.fillRect(x,y,w,h);}
      function calle(x1,y1,x2,y2,ancho=1.75){
        const w=u*ancho;eg.lineCap="butt";
        const trazo=(color,grosor,guiones=[])=>{eg.beginPath();eg.moveTo(x1,y1);eg.lineTo(x2,y2);eg.lineWidth=grosor;eg.strokeStyle=color;eg.setLineDash(guiones);eg.stroke();eg.setLineDash([]);};
        trazo("#777e78",w+u*.44);trazo("#39434a",w);trazo("#c9b88a",u*.045,[u*.43,u*.36]);
      }
      function arbol(x,y,r){
        if(cfg.arbolesTribuna===false)return;
        rect(x-r*1.2,y-r*1.2,r*2.4,r*2.4,"#454c4e");
        eg.fillStyle="#20312b";eg.beginPath();eg.arc(x+r*.18,y+r*.28,r*1.1,0,Math.PI*2);eg.fill();
        eg.fillStyle="#4c6850";eg.beginPath();eg.arc(x,y,r,0,Math.PI*2);eg.fill();
        eg.fillStyle="#718568";eg.beginPath();eg.arc(x-r*.15,y-r*.19,r*.54,0,Math.PI*2);eg.fill();
      }
      function edificio(x,y,w,h,i){
        rect(x+u*.18,y+u*.25,w+u*.08,h+u*.1,"rgba(10,17,21,.42)");
        rect(x,y,w,h,["#747c7f","#989187","#586c74","#8c8077","#adb0a5"][i%5]);
        rect(x+u*.10,y+u*.10,w-u*.20,h-u*.20,["#555d62","#68665f","#3f515b","#71645b","#757c77"][i%5]);
        rect(x+u*.12,y+u*.12,w-u*.24,u*.06,"#c2c5b9");
        rect(x+u*.18,y+u*.29,w*.36,h*.28,"#343e43");
        if(w>u*1.4)for(let k=0;k<3;k++)rect(x+w*.55+k*w*.11,y+h*.25,w*.08,h*.48,i%3===0?"#314d59":"#92968d");
        rect(x+w*.18,y+h*.7,w*.24,u*.15,"#a3a9a5");
      }
      function manzana(x,y,w,h,i){
        if(w<u*2||h<u*2)return;
        rect(x,y,w,h,"#777b71");
        rect(x+u*.11,y+u*.11,w-u*.22,h-u*.22,i%5===0?"#73797a":"#585e60");
        if(i%5===0){
          rect(x+w*.45,y+u*.13,w*.10,h-u*.26,"#a5a6a0");
          rect(x+u*.13,y+h*.45,w-u*.26,h*.10,"#a5a6a0");
          for(let j=0;j<7;j++)arbol(x+w*(.13+rnd()*.7),y+h*(.13+rnd()*.7),u*(.16+rnd()*.12));
        }else{
          const m=u*.25,sep=u*.23,bw=(w-2*m-sep)/2,bh=h-2*m;
          edificio(x+m,y+m,bw,bh,i);edificio(x+m+bw+sep,y+m,bw,bh,i+2);
        }
      }
      // Ejes urbanos conectados al anillo exterior, con plazas en las esquinas y calles secundarias.
      const bx=X+u*19.25,by=Y+u*19.25;
      for(const lado of [-1,1]){
        calle(-E,lado*by,E,lado*by,1.8);calle(lado*bx,-F,lado*bx,F,1.8);
        calle(0,lado*(Y+u*14.68),0,lado*F,1.35);
        calle(lado*(X+u*14.68),0,lado*E,0,1.35);
        const paso=u*5.1;
        for(let i=0,x=-E+u*.5;x<E-u*2;x+=paso,i++){
          if(Math.abs(x+paso*.5)<u*3||Math.abs(Math.abs(x+paso*.5)-bx)<u*3)continue;
          const y=lado>0?by+u*1.15:-F+u*.5;
          manzana(x,y,Math.min(paso-u*.8,E-x-u*.25),F-by-u*1.65,i+(lado>0?2:0));
          calle(x+paso-u*.4, lado*(by+u*.95),x+paso-u*.4,lado*F,.57);
        }
        for(let i=0,y=-by+u*1.6;y<by-u*2;y+=u*4.7,i++){
          if(Math.abs(y+u*2)<u*2.9)continue;
          const ancho=(E-bx-u*3.6)/2;
          for(let j=0;j<2;j++){
            const desde=bx+u*1.2+j*(ancho+u*1.3),x=lado>0?desde:-desde-ancho;
            manzana(x,y,ancho,u*3.9,i+j*2+3);
          }
          calle(lado*(bx+u*.95),y+u*4.3,lado*E,y+u*4.3,.65);
        }
        calle(lado*(bx+(E-bx)*.5),-by, lado*(bx+(E-bx)*.5),by,1.05);
        // Pequeñas manzanas/servicios inmediatamente visibles en la vista panorámica, más allá de los estacionamientos.
        for(const sy of [-1,1]){
          const x=lado*(X+u*15.35)-(lado<0?u*3.0:0),y=sy*(Y+u*12.25)-(sy<0?u*4.4:0);
          manzana(x,y,u*3.0,u*4.4,sy===lado?5:3);
          const px=lado*(X+u*24.2),py=sy*(Y+u*22.2);
          for(let j=0;j<3;j++)arbol(px+(rnd()-.5)*u,py+(rnd()-.5)*u,u*.25);
        }
      }
      eg.restore();
    }
    eg.restore();
    const lanzadores=puntosBengalas.flatMap((p,i)=>p.filter((_,j)=>j===1||j===5||j===9).map((v,j)=>({...v,sector:i,orden:j,retardo:100+i*50+j*230})));
    // Fotogramas completos e inmutables: nunca se limpia una textura que está usando
    // el compositor. Las tres capas de hinchas y las banderas se funden una sola vez.
    const fK=Math.min(2.1,2100/(2*Math.max(A,B)))*res;
    function foto(fase,mover){
      const f=crearLienzo();f.width=Math.ceil(2*A*fK);f.height=Math.ceil(2*B*fK);
      const c=f.getContext("2d");c.drawImage(l,0,0,f.width,f.height);
      c.scale(f.width/(2*A),f.height/(2*B));c.translate(A,B);
      c.save();c.beginPath();c.rect(-A,-B,2*A,2*B);c.rect(-X,-Y,2*X,2*Y);c.clip("evenodd");
      for(let i=0;i<grupos.length;i++){
        const salto=mover?u*.14*Math.pow(Math.max(0,Math.sin(fase+i*1.9)),1.45):0;
        c.drawImage(grupos[i].lienzo,-A,-B-salto,2*A,2*B);
      }
      for(const p of banderas){
        const {w,h}=p,onda=mover?Math.sin(fase+p.fase)*h*.30:0;
        c.save();c.translate(p.x,p.y);c.rotate(p.a+(mover?Math.sin(fase+p.fase)*.09:0));
        c.beginPath();c.moveTo(-w/2,-h/2);c.quadraticCurveTo(0,-h*.64+onda,w/2,-h/2);c.lineTo(w/2,h/2);c.quadraticCurveTo(0,h*.36+onda,-w/2,h/2);c.closePath();
        c.fillStyle=custom?equipo(p.x,(Math.sin(p.fase)+1)/2):monumental&&p.x>0?"#3269a0":"#922b35";c.fill();c.clip();
        if(cfg.banderaEstilo==="vertical"){c.fillStyle=custom?cfg.hinchaNeutro:"#eee8de";c.fillRect(-w*.15,-h,w*.30,2*h);}else if(cfg.banderaEstilo==="diagonal"){c.save();c.rotate(-.52);c.fillStyle=custom?cfg.hinchaNeutro:"#eee8de";c.fillRect(-w,-h*.15,2*w,h*.30);c.restore();}else {c.beginPath();c.moveTo(-w/2,-h*.14);c.quadraticCurveTo(0,-h*.14+onda,w/2,-h*.14);c.lineTo(w/2,h*.14);c.quadraticCurveTo(0,h*.14+onda,-w/2,h*.14);c.closePath();c.fillStyle=custom?cfg.hinchaNeutro:"#eee8de";c.fill();}
        c.fillStyle="#202832";c.font="900 "+h*.24+"px sans-serif";c.textAlign="center";c.textBaseline="middle";c.fillText(cfg.banderaTexto==="T3A"&&!custom?(monumental&&p.x>0?"VISITA":"T3A"):(cfg.banderaTexto??"T3A"),0,onda*.45,w*.8);c.restore();
      }
      c.restore();return f;
    }
    const reposo=foto(0,false), cuadros=Array.from({length:nFrames},(_,i)=>foto(i*2*Math.PI/nFrames,true));
    // Texturas pequeñas e inmutables; el humo se mueve independientemente de la llama.
    const bengalas=brillos.map(b=>{
      const f=crearLienzo();f.width=f.height=128;const c=f.getContext("2d");
      c.drawImage(b,0,0,128,128);c.globalAlpha=.87;c.drawImage(brillos[2],57,57,14,14);
      return f;
    });
    const aro=crearLienzo();aro.width=aro.height=48;const ac=aro.getContext("2d");
    ac.beginPath();ac.arc(24,24,17,0,Math.PI*2);ac.strokeStyle="#fff9ed";ac.lineWidth=4;ac.stroke();
    const humos=[humo];
    for(const rgb of ["246,193,169","220,231,245"]){
      const f=crearLienzo();f.width=f.height=128;const c=f.getContext("2d");
      for(let i=0;i<15;i++){
        const x=64+(rnd()-.5)*48,y=64+(rnd()-.5)*48,r=17+rnd()*25;
        const q=c.createRadialGradient(x,y,0,x,y,r);
        q.addColorStop(0,"rgba("+rgb+",.40)");q.addColorStop(.55,"rgba("+rgb+",.17)");q.addColorStop(1,"rgba("+rgb+",0)");
        c.fillStyle=q;c.fillRect(x-r,y-r,2*r,2*r);
      }humos.push(f);
    }
    const chispas=Array.from({length:5},(_,fase)=>{
      const f=crearLienzo();f.width=f.height=128;const c=f.getContext("2d");
      for(let i=0;i<9;i++){
        const ang=i*2.399,fz=(fase+i%3)/6,r=9+fz*42,x=64+Math.cos(ang)*r,y=64+Math.sin(ang)*r;
        c.globalAlpha=.85*(1-fz*.6);c.strokeStyle=i%3?"#ffe4a3":"#fff9e7";c.lineWidth=1.5;
        c.beginPath();c.moveTo(x,y);c.lineTo(x+Math.cos(ang)*5,y+Math.sin(ang)*5);c.stroke();
        c.fillStyle="#fff9e8";c.beginPath();c.arc(x,y,i%3===0?2.1:1.1,0,Math.PI*2);c.fill();
      }return f;
    });
    const fuegos=Array.from({length:8},(_,fase)=>{
      const f=crearLienzo();f.width=f.height=192;const c=f.getContext("2d"),vida=(fase+1)/8;
      const centro=c.createRadialGradient(96,96,0,96,96,40);centro.addColorStop(0,"rgba(255,238,176,"+(.55*(1-vida))+")");centro.addColorStop(1,"rgba(255,120,54,0)");c.fillStyle=centro;c.fillRect(56,56,80,80);
      for(let i=0;i<30;i++){
        const ang=i*2.39996,r=(15+(i%7)*8)*vida,x=96+Math.cos(ang)*r,y=96+Math.sin(ang)*r+vida*vida*10;
        c.globalAlpha=(1-vida*.83)*(.65+(i%4)*.10);c.strokeStyle=i%4===0?"#fff8e3":i%3===0?"#f65337":"#ffcc75";
        c.lineWidth=i%4===0?2.5:1.65;c.beginPath();c.moveTo(x,y);c.lineTo(x-Math.cos(ang)*(5+vida*12),y-Math.sin(ang)*(5+vida*12));c.stroke();
      }return f;
    });
    return {l:reposo,cuadros,claveVisual:m.claveVisual,banderasTotal:banderas.length,A,B,u,X,Y,E,F,ext,ciudad,fuegos,estilo,calidad,compacta,arquitectura:monumental?"monumental":anular?"anillo":cubierto?"pabellon":"cuatro-tribunas",niveles:niveles.length,luces:luces.slice(0,26),brillos,bengalas,humos,chispas,aro,destellos,finFondo,grupos:grupos.length,totalHinchas,lanzadores};
  }
  let arenaPendiente=null, workerArena=null, workerNo=false, esperaArena=null, arenaGeneracion=0;
  function cancelarArena(){arenaGeneracion++;workerArena?.terminate();clearTimeout(esperaArena);esperaArena=null;workerArena=null;arenaPendiente=null;}
  const vallasCache=new Map();
  function liberarArena(a){try{a?.l?.close?.();for(const b of [...(a?.brillos||[]),...(a?.bengalas||[]),...(a?.humos||[]),...(a?.chispas||[]),...(a?.fuegos||[]),...(a?.cuadros||[])])b.close?.();a?.ext?.close?.();a?.aro?.close?.();}catch{}}
  function instalarArena(a){liberarArena(arena);arena=a;fxArena=null;vallasCache.clear();soltarFondo();}
  function prepararArena(m){
    if(arena?.X===m.X&&arena?.Y===m.Y&&arena.estilo===m.estilo&&arena.calidad===m.calidad&&arena.compacta===m.compacta&&arena.ciudad===m.ciudad&&arena.claveVisual===m.claveVisual){
      if(arenaPendiente)cancelarArena();
      return;
    }
    const clave=m.X+":"+m.Y+":"+m.estilo+":"+m.calidad+":"+m.compacta+":"+m.ciudad+":"+m.claveVisual;
    if(arenaPendiente&&arenaPendiente!==clave)cancelarArena();
    if(arenaPendiente===clave||workerNo||typeof Worker==="undefined"||typeof OffscreenCanvas==="undefined")return;
    try{
      cancelarArena();arenaPendiente=clave;
      const fuente="const armar="+armarArena.toString()+";self.onmessage=e=>{const a=armar(e.data,()=>new OffscreenCanvas(1,1));a.l=a.l.transferToImageBitmap();a.brillos=a.brillos.map(b=>b.transferToImageBitmap());a.bengalas=a.bengalas.map(b=>b.transferToImageBitmap());a.humos=a.humos.map(b=>b.transferToImageBitmap());a.chispas=a.chispas.map(b=>b.transferToImageBitmap());a.fuegos=a.fuegos.map(b=>b.transferToImageBitmap());a.ext=a.ext.transferToImageBitmap();a.aro=a.aro.transferToImageBitmap();a.cuadros=a.cuadros.map(b=>b.transferToImageBitmap());self.postMessage(a,[a.l,...a.brillos,...a.bengalas,...a.humos,...a.chispas,...a.fuegos,a.ext,a.aro,...a.cuadros]);};";
      const url=URL.createObjectURL(new Blob([fuente],{type:"text/javascript"}));
      try{workerArena=new Worker(url);}finally{URL.revokeObjectURL(url);}
      const w=workerArena;
      w.onmessage=e=>{if(workerArena===w&&arenaPendiente===clave){clearTimeout(esperaArena);instalarArena(e.data);arenaPendiente=null;workerArena=null;}else liberarArena(e.data);w.terminate();};
      w.onerror=()=>{if(workerArena===w){clearTimeout(esperaArena);workerArena=null;arenaPendiente=null;workerNo=true;}w.terminate();};
      esperaArena=setTimeout(()=>{if(workerArena===w){workerNo=true;arenaPendiente=null;workerArena=null;w.terminate();}},15000);
      w.postMessage({X:m.X,Y:m.Y,estilo:m.estilo,calidad:m.calidad,compacta:m.compacta,ciudad:m.ciudad,personal:m.personal,claveVisual:m.claveVisual});
    }catch{clearTimeout(esperaArena);workerNo=true;arenaPendiente=null;workerArena?.terminate();workerArena=null;}
  }
  function valla(arena,largo,festeja){
    const u=arena.u,h=u*.30,texto=aj.estTexto||"TR3S AGUJAS",clave=largo+":"+festeja+":"+texto+":"+aj.estadioNombre+":"+aj.publicidadColor;
    if(vallasCache.has(clave))return vallasCache.get(clave);
    const l=document.createElement("canvas"),k=2;
    l.width=Math.ceil(largo*k);l.height=Math.ceil(h*k);
    const c=l.getContext("2d");c.scale(l.width/largo,l.height/h);c.translate(0,h/2);
    const palabras=festeja?["GO3L",aj.estadioNombre,"GO3L"]:[aj.estadioNombre,texto,"VAMOS AGUJAS"];
    const n=Math.max(1,Math.round(largo/(u*3.2))),w=largo/n;
    for(let i=0;i<n;i++){
      c.fillStyle=i%3===1?(festeja?"#d33b42":aj.publicidadColor):"#182331";c.fillRect(i*w+u*.045,-h/2,w-u*.09,h);
      c.fillStyle="rgba(255,255,255,.17)";c.fillRect(i*w+u*.045,-h/2,w-u*.09,u*.035);
      c.fillStyle="#f2f2ee";c.font="800 "+u*.18+"px Segoe UI,Arial,sans-serif";c.textAlign="center";c.textBaseline="middle";c.fillText(palabras[i%palabras.length],i*w+w/2,0,w-u*.18);
    }
    if(vallasCache.size>=(aj.cacheCompacta?4:8))vallasCache.clear();vallasCache.set(clave,l);return l;
  }
  // Se elige una textura ya terminada. Sólo luces pequeñas visibles se dibujan
  // aparte, sin canvas de pantalla completa, sombras dinámicas ni lecturas de píxeles.
  function ambiente(a,t,festeja){
    const reducido=movimientoReducido?.matches===true,mover=aj.movimientoTribuna&&!reducido;
    const tiempo=t-recibimiento,entrada=!!(aj.recibimientoTribuna&&aj.fuegosBienvenida&&aj.pirotecnia&&!reducido&&tiempo>=0&&tiempo<5500);
    // Fase continua al comenzar/terminar un festejo; no se reinicia la animación.
    const reloj=aj.dibujoOptimizado===true?Math.floor(t/33)*33:t;
    const paso=Math.floor(reloj*aj.velocidadTribuna/(520/a.cuadros.length))%a.cuadros.length;
    return {imagen:mover?a.cuadros[paso]:a.l, fase:paso*2*Math.PI/a.cuadros.length,mover,reducido,entrada,tiempo};
  }
  let cacheEfectos=null, ultimoAmbiente={luces:0,bengalas:0,humo:0,chispas:0,total:0};
  function prepararEfectos(a,anim,t,festeja){
    const tick=Math.floor(t/33),celebra=!!(festeja&&aj.festejosTribuna&&aj.pirotecnia&&!anim.reducido),evento=anim.entrada?anim.tiempo:celebra?t-gol:-1;
    if(cacheEfectos?.a===a&&cacheEfectos.tick===tick&&cacheEfectos.aj===aj&&cacheEfectos.reducido===anim.reducido&&cacheEfectos.evento===(evento>=0))return cacheEfectos;
    const {u,luces,lanzadores,brillos,bengalas,humos,chispas,fuegos,destellos,aro}=a;
    const alta=aj.intensidadTribuna==="intensa",baja=aj.intensidadTribuna==="suave", limite=alta?48:baja?18:34;
    const lista=[],grupos=[[],[],[],[]],stats={luces:0,bengalas:0,humo:0,chispas:0,total:0};
    const add=(orden,tipo,img,x,y,r,alpha)=>{
      if(alpha<=.025||!img)return;
      grupos[orden].push({tipo,img,x,y,r,alpha:Math.min(1,alpha)});
    };
    if(aj.lucesTribuna)for(let i=0;i<luces.length;i++){
      if(i%(alta?1:baja?4:2)!==0)continue;
      const p=luces[i],fase=anim.reducido?0:(1+Math.sin(t/850+p.fase))*.5;
      const r=u*(evento>=0?1.35:1.05)*p.escala;
      add(1,"luces",brillos[p.tono],p.x,p.y,r,.22+fase*.34);
    }
    if(aj.lucesTribuna&&!anim.reducido&&anim.mover&&destellos?.length){
      const n=Math.min(destellos.length,alta?8:baja?2:5);
      for(let i=0;i<n;i++){
        const p=destellos[(i+Math.floor(t/1000)*3)%destellos.length];
        const salto=u*.14*Math.pow(Math.max(0,Math.sin(anim.fase+p.grupo*1.9)),1.45);
        const pulso=Math.pow(Math.sin(Math.PI*(t%1000)/1000),2);
        add(1,"luces",aro,p.x,p.y-salto-p.r*.10,p.r*1.47,pulso*.92);
      }
    }
    if(!anim.reducido&&(aj.bengalasTribuna||aj.humoTribuna)){
      const fuerza=evento>=0?Math.max(0,Math.min(1,evento/450,( (anim.entrada?5500:4500)-evento)/1000)):1;
      for(const p of lanzadores){
        if(p.orden>(evento>=0&&(alta||a.estilo==="monumental"&&anim.entrada&&!baja)?1:0)||(!alta&&baja&&p.sector%2))continue;
        const ciclo=(t+p.sector*1470+p.orden*3600)%10500,act=evento>=0?Math.max(0,Math.min(1,(evento-p.retardo)/450))*fuerza:Math.sin(Math.PI*Math.min(1,ciclo/6200))*.70;
        if(act<.035)continue;
        const tono=aj.colorBengalas==="roja"?0:aj.colorBengalas==="blanca"?2:p.tono;
        const nx=p.x/a.A,ny=p.y/a.B,norma=Math.hypot(nx,ny)||1;
        const salto=anim.mover?u*.14*Math.pow(Math.max(0,Math.sin(anim.fase+p.grupo*1.9)),1.45):0;
        const x=p.x,y=p.y-salto,r=u*((evento>=0?2.15:1.7)+.14*Math.sin(t/380+p.fase));
        if(aj.bengalasTribuna)add(2,"bengalas",bengalas[tono],x,y,r,act*.98);
        if(aj.humoTribuna){
          const vida=(t/4200+p.fase)%1,dist=u*(.45+vida*2.5),sx=x+nx/norma*dist+Math.sin(t/1300+p.fase)*u*.35,sy=y+ny/norma*dist;
          const granEntrada=anim.entrada&&!baja;
          add(0,"humo",humos[granEntrada?2:tono===0?1:tono===2?2:0],sx,sy,u*((granEntrada?4.0:evento>=0?2.5:1.55)+vida*2.1),act*Math.sin(vida*Math.PI)*(evento>=0?1:.60));
          if(granEntrada&&Math.abs(p.x)>a.X&&p.orden===0)
            add(0,"humo",humos[2],x+nx/norma*u*2.4,y+ny/norma*u*2.4,u*3.7,act*.62);
        }
        if(aj.chispasTribuna&&aj.bengalasTribuna&&evento>=0&&p.sector%2===0)
          add(3,"chispas",chispas[Math.floor((t+p.retardo)/115)%chispas.length],x,y,u*1.6,act);
      }
    }
    // Recibimiento de los dos fondos, con nubes blancas y fuentes cálidas.
    // Se limita al espacio de las gradas y existe sólo con público presente.
    if(anim.entrada&&a.totalHinchas>0&&!baja){
      const intensidad=Math.max(0,Math.min(1,evento/750,(5500-evento)/1400));
      const profundidad=Math.min(4.8,a.finFondo*.60);
      for(const lado of [-1,1])for(let i=0;i<4;i++){
        const fase=(evento/4200+i*.23)%1,x=lado*(a.X+u*(1.25+profundidad*fase)),y=(i-1.5)*a.Y*.47;
        if(aj.humoTribuna)grupos[0].unshift({tipo:"humo",img:humos[2],x,y,r:u*(3.35+profundidad*.40+fase*.9),alpha:intensidad*(.72+.25*Math.sin(fase*Math.PI))});
        const fuenteX=lado*(a.X+u*1.18);
        if(aj.bengalasTribuna)grupos[2].unshift({tipo:"bengalas",img:bengalas[aj.colorBengalas==="roja"?0:aj.colorBengalas==="blanca"?2:1],x:fuenteX,y,r:u*1.48,alpha:intensidad*.94});
        if(aj.chispasTribuna)grupos[3].unshift({tipo:"chispas",img:chispas[Math.floor((t+i*97)/115)%chispas.length],x:fuenteX+lado*u*.55,y,r:u*2.15,alpha:intensidad*.95});
      }
    }
    // Fuegos de los hinchas: ráfagas escalonadas, nunca sobre el juego. Los sprites se generan una vez.
    if(aj.pirotecnia&&aj.chispasTribuna&&aj.bengalasTribuna&&!anim.reducido&&!baja){
      for(const p of lanzadores){
        if(p.orden!==0||p.sector%(alta?1:2)!==0)continue;
        const ciclo=evento>=0?evento-p.retardo:(t+p.sector*1700)%14000-11600;
        if(ciclo<0)continue;
        const edad=ciclo%(evento>=0?1450:14000);
        if(edad>790)continue;
        const v=edad/790,idx=Math.min(7,Math.floor(v*8)),nx=p.x/a.A,ny=p.y/a.B,n=Math.hypot(nx,ny)||1;
        grupos[3].unshift({tipo:"chispas",img:fuegos[idx],x:p.x+nx/n*u*.8,y:p.y+ny/n*u*.8,r:u*(3.1+v*1.2),alpha:(evento>=0?1:.75)*(1-v*.25)});
      }
    }
    // Reservar la prioridad a las bengalas y al humo, y bajar focos si se llega al techo.
    let quedan=limite;
    if(a.estilo==="monumental"||anim.entrada&&!baja){
      const cupos=[Math.floor(limite*.35),Math.floor(limite*.12),Math.floor(limite*.34),Math.floor(limite*.19)];
      const originales=grupos.map(g=>g.slice());
      // Repartir el presupuesto de cada tipo entre ambos fondos y las gradas.
      for(let i=0;i<4;i++){
        const n=Math.min(cupos[i],originales[i].length);
        grupos[i]=Array.from({length:n},(_,j)=>originales[i][Math.floor((j+.5)*originales[i].length/n)]);
        quedan-=n;
      }
      for(const i of [2,0,3,1])for(const q of originales[i]){if(!quedan)break;if(!grupos[i].includes(q)){grupos[i].push(q);quedan--;}}
    }else for(const i of [2,0,3,1]){grupos[i]=grupos[i].slice(0,quedan);quedan-=grupos[i].length;}
    for(const grupo of grupos)for(const q of grupo){lista.push(q);stats[q.tipo]++;stats.total++;}
    return cacheEfectos={a,tick,aj,reducido:anim.reducido,evento:evento>=0,lista,stats};
  }
  let fxArena=null;
  function dibujarLuces(c,a,anim,t,festeja,x0,x1,y0,y1){
    const fx=prepararEfectos(a,anim,t,festeja);
    ultimoAmbiente=fx.stats;
    if(!fx.lista.length)return;
    if(a.estilo==="monumental"){
      // Efectos a la cadencia del ambiente, no a la de los FPS de juego.
      if(fxArena?.a!==a){
        const l=document.createElement("canvas"),k=Math.min(1.35,1100/(2*Math.max(a.A,a.B)));
        l.width=Math.ceil(2*a.A*k);l.height=Math.ceil(2*a.B*k);
        fxArena={a,l,g:l.getContext("2d"),ultimo:null};
      }
      const {l,g}=fxArena;
      if(fxArena.ultimo!==fx){
        g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,l.width,l.height);
        g.save();g.scale(l.width/(2*a.A),l.height/(2*a.B));g.translate(a.A,a.B);
        g.beginPath();g.rect(-a.A,-a.B,2*a.A,2*a.B);g.rect(-a.X,-a.Y,2*a.X,2*a.Y);g.clip("evenodd");
        for(const q of fx.lista){g.globalAlpha=q.alpha;g.drawImage(q.img,q.x-q.r,q.y-q.r,2*q.r,2*q.r);}
        g.restore();fxArena.ultimo=fx;
      }
      c.drawImage(l,(x0+a.A)*l.width/(2*a.A),(y0+a.B)*l.height/(2*a.B),(x1-x0)*l.width/(2*a.A),(y1-y0)*l.height/(2*a.B),x0,y0,x1-x0,y1-y0);
      return;
    }
    c.save();
    try{
      // Siempre recortar a las tribunas. Nunca dibujar humo o luces sobre el campo.
      c.beginPath();c.rect(-a.A,-a.B,2*a.A,2*a.B);c.rect(-a.X,-a.Y,2*a.X,2*a.Y);c.clip("evenodd");
      for(const q of fx.lista){
        const {x,y,r}=q;if(x+r<=x0||x-r>=x1||y+r<=y0||y-r>=y1)continue;
        c.globalAlpha=q.alpha;c.drawImage(q.img,x-r,y-r,2*r,2*r);
      }
    }finally{c.restore();}
  }
  let vistaArena=null;
  function limitesArena(c,tr){
    const w=c.canvas.width,h=c.canvas.height;
    if(vistaArena&&vistaArena.w===w&&vistaArena.h===h&&vistaArena.a===tr.a&&vistaArena.b===tr.b&&vistaArena.c===tr.c&&vistaArena.d===tr.d&&vistaArena.e===tr.e&&vistaArena.f===tr.f){fondoStats.vistasReutilizadas++;return vistaArena;}
    // Cámara normal/espejada: invertir sólo las dos escalas. Evita crear
    // DOMMatrix y DOMPoint nuevos en cada frame cuando la cámara sigue al jugador.
    let a,b;
    if(aj.dibujoOptimizado===true&&tr.b===0&&tr.c===0&&Number.isFinite(tr.a+tr.d+tr.e+tr.f)&&tr.a!==0&&tr.d!==0){
      const x0=-tr.e/tr.a,x1=(w-tr.e)/tr.a,y0=-tr.f/tr.d,y1=(h-tr.f)/tr.d;
      fondoStats.vistasCalculadas++;fondoStats.inversionesEvitadas++;
      return vistaArena={w,h,a:tr.a,b:tr.b,c:tr.c,d:tr.d,e:tr.e,f:tr.f,vx0:Math.min(x0,x1),vx1:Math.max(x0,x1),vy0:Math.min(y0,y1),vy1:Math.max(y0,y1)};
    }
    const inv=tr.inverse();a=inv.transformPoint({x:0,y:0});b=inv.transformPoint({x:w,y:h});
    fondoStats.vistasCalculadas++;
    return vistaArena={w,h,a:tr.a,b:tr.b,c:tr.c,d:tr.d,e:tr.e,f:tr.f,vx0:Math.min(a.x,b.x),vx1:Math.max(a.x,b.x),vy0:Math.min(a.y,b.y),vy1:Math.max(a.y,b.y)};
  }
  function dibujarArena(c,m,t,festeja){
    m.estilo=aj.arenaEstilo;m.calidad=aj.calidadArena;m.compacta=aj.cacheCompacta;m.ciudad=aj.ciudadT3A;m.personal=personal;m.claveVisual=claveVisual;
    const transform=c.getTransform(),{vx0,vx1,vy0,vy1}=limitesArena(c,transform);
    if(vx0>=-m.X&&vx1<=m.X&&vy0>=-m.Y&&vy1<=m.Y){ultimoAmbiente={luces:0,bengalas:0,humo:0,chispas:0,total:0};if(fondo||vistaFondo)soltarFondo();return;}
    prepararArena(m);
    const coincide=()=>arena?.X===m.X&&arena?.Y===m.Y;
    if(!coincide()||arena.estilo!==m.estilo||arena.calidad!==m.calidad||arena.compacta!==m.compacta||arena.ciudad!==m.ciudad||arena.claveVisual!==m.claveVisual){
      if(!arenaPendiente){
        // Al cambiar de estilo, conservar la grada antigua hasta que las nuevas texturas estén listas.
        const modelo={X:m.X,Y:m.Y,estilo:m.estilo,calidad:m.calidad,compacta:m.compacta,ciudad:m.ciudad,personal:m.personal,claveVisual:m.claveVisual};
        if(typeof requestIdleCallback==="function"){
          const clave=modelo.X+":"+modelo.Y+":"+modelo.estilo+":"+modelo.calidad+":"+modelo.compacta+":"+modelo.ciudad+":"+modelo.claveVisual;arenaPendiente=clave;const token=++arenaGeneracion;
          requestIdleCallback(()=>{
            if(arenaPendiente!==clave||token!==arenaGeneracion)return;
            try{instalarArena(armarArena(modelo,undefined,6));}
            catch(e){workerNo=true;fallas=3;console.warn("T3A: arena no disponible",e);}
            finally{if(token===arenaGeneracion)arenaPendiente=null;}
          },{timeout:2000});
        }else instalarArena(armarArena(modelo));
      }
      if(!coincide()){if(fondo||vistaFondo)soltarFondo();return;}
    }
    const anim=ambiente(arena,t,festeja);
    if(componerFondo(c,m,t,festeja,transform,vx0,vx1,vy0,vy1,anim))return;
    fondoStats.directos++;
    pintarArena(c,m,t,festeja,transform,vx0,vx1,vy0,vy1,anim);
  }
  // Sólo la decoración de T3A. No se incluye la cancha, sus discos, el HUD ni la entrada.
  // La caché es una textura del mismo tamaño que la salida; jamás se estira una cámara antigua.
  let fondo=null, vistaFondo=null, fondoNo=false, franjasNo=false;
  const fondoStats={aciertos:0,composiciones:0,directos:0,activo:false,fallos:0,pixelesEvitados:0,vistasReutilizadas:0,vistasCalculadas:0,franjasReutilizadas:0,franjasCalculadas:0,franjasCompactas:false,pixelesCache:0,pixelesCacheCompleta:0,fallosFranjas:0,composicionesEvitadas:0,recortesComposicion:0,inversionesEvitadas:0,recortesDirectos:0,pixelesDirectosEvitados:0,pixelesTransferidos:0,transferencias:0,bandasRecortadas:0};
  function soltarFondo(){
    try{fondo?.imagen?.close();}catch{}
    for(const b of fondo?.bandas||[])try{b.imagen?.close();}catch{}
    fondo=null;vistaFondo=null;fondoStats.activo=false;fondoStats.pixelesEvitados=0;
    fondoStats.franjasCompactas=false;fondoStats.pixelesCache=fondoStats.pixelesCacheCompleta=0;
  }
  // La decoración T3A no ocupa el interior central; margen amplio para el
  // filtrado de la textura, bordes redondeados y efectos de grada.
  function franjasFondo(w,h,tr,m){
    const x=m.X-2*arena.u,y=m.Y-2*arena.u;
    if(!(x>0&&y>0))return null;
    const l=Math.max(0,Math.ceil(tr.e-Math.abs(tr.a)*x+4)),r=Math.min(w,Math.floor(tr.e+Math.abs(tr.a)*x-4));
    const a=Math.max(0,Math.ceil(tr.f-Math.abs(tr.d)*y+4)),b=Math.min(h,Math.floor(tr.f+Math.abs(tr.d)*y-4));
    const minimo=aj.dibujoOptimizado===true?.18:.30;
    if(r<=l||b<=a||(r-l)*(b-a)<w*h*minimo)return null;
    return {rects:[[0,0,w,a],[0,b,w,h-b],[0,a,l,b-a],[r,a,w-r,b-a]].filter(q=>q[2]>0&&q[3]>0),omitidos:(r-l)*(b-a)};
  }
  function componerFondo(c,m,t,festeja,tr,vx0,vx1,vy0,vy1,anim){
    const w=c.canvas.width,h=c.canvas.height;

    // No usar en vistas pequeñas, movimiento de cámara, transformaciones no axiales
    // o estados de mezcla especiales. Evita memoria excesiva y conserva la ruta anterior.
    if(!aj.cacheEstadio||fondoNo||typeof OffscreenCanvas==="undefined"||
       !arena.ext||w*h>8294400||w<1||h<1||tr.b!==0||tr.c!==0||
       c.globalAlpha!==1||c.globalCompositeOperation!=="source-over"||
       (c.filter&&c.filter!=="none")||!Number.isFinite(tr.a)||!Number.isFinite(tr.d)||tr.a===0||tr.d===0||c.shadowBlur||c.shadowOffsetX||c.shadowOffsetY){
      if(fondo||vistaFondo)soltarFondo();return false;
    }
    const suavizado=c.imageSmoothingEnabled,calidad=c.imageSmoothingQuality;
    const igual=vistaFondo&&vistaFondo.w===w&&vistaFondo.h===h&&vistaFondo.a===tr.a&&vistaFondo.d===tr.d&&vistaFondo.e===tr.e&&vistaFondo.f===tr.f&&vistaFondo.suavizado===suavizado&&vistaFondo.calidad===calidad&&vistaFondo.arena===arena&&vistaFondo.X===m.X&&vistaFondo.Y===m.Y;
    // Conservar las franjas exactas de la cámara; recalcular sólo al cambiar geometría.
    if(!igual){
      if(fondo||vistaFondo)soltarFondo();
      // Con cámara en movimiento, no asignar rectángulos de caché que nunca se utilizarán.
      const pendiente=aj.dibujoOptimizado===true;
      const franjas=pendiente?null:franjasFondo(w,h,tr,m);
      if(!pendiente)fondoStats.franjasCalculadas++;
      vistaFondo={w,h,a:tr.a,d:tr.d,e:tr.e,f:tr.f,suavizado,calidad,arena,X:m.X,Y:m.Y,franjas,pendiente,
        elegible:!!franjas||((vx1-vx0)>=m.X*1.65&&(vy1-vy0)>=m.Y*1.65),desde:t,
        omitidos:franjas?Math.round(100*franjas.omitidos/(w*h)):0};return false;
    }
    if(vistaFondo.pendiente){
      if(t-vistaFondo.desde<24)return false;
      const franjas=franjasFondo(w,h,tr,m);fondoStats.franjasCalculadas++;
      Object.assign(vistaFondo,{pendiente:false,franjas,elegible:!!franjas||vistaFondo.elegible,
        omitidos:franjas?Math.round(100*franjas.omitidos/(w*h)):0});
    }else fondoStats.franjasReutilizadas++;
    const {franjas}=vistaFondo;
    if(!vistaFondo.elegible||t-vistaFondo.desde<24)return false;
    const fx=prepararEfectos(arena,anim,t,festeja);
    ultimoAmbiente=fx.stats;
    // Una textura por franja visible, con dos píxeles de margen para el filtro.
    // Mantiene escala 1:1 y orden de dibujo. No toca la textura del césped.
    const compacta=(aj.franjasCercanas||aj.dibujoOptimizado===true)&&!franjasNo&&!!franjas&&franjas.rects.length>0&&vistaFondo.omitidos>=(aj.dibujoOptimizado===true?18:35);
    // En cámara cercana, los efectos que no intersectan el lienzo no obligan
    // a recomponer el bitmap. Conservamos la animación de gradas y las vallas.
    // Monumental usa una capa de efectos reescalada: no aplicamos esta prueba.
    const cercana=!!franjas&&vistaFondo.omitidos>=35;
    let sinFxVisible=false;
    if(cercana&&arena.estilo!=="monumental"){
      if(vistaFondo.fxVisibleEvaluado!==fx){
        vistaFondo.fxVisibleEvaluado=fx;
        vistaFondo.sinFxVisible=!fx.lista.some(q=>q.x+q.r>vx0&&q.x-q.r<vx1&&q.y+q.r>vy0&&q.y-q.r<vy1);
      }
      sinFxVisible=vistaFondo.sinFxVisible;
    }
    const mismaBase=(fondo?.imagen||fondo?.bandas)&&fondo.vista===vistaFondo&&fondo.arena===arena&&fondo.aj===aj&&
      fondo.anim===anim.imagen&&fondo.festeja===!!festeja;
    const valido=mismaBase&&(fondo.fx===fx||(!fondo.fx.lista.length&&!fx.lista.length)||(sinFxVisible&&fondo.sinFxVisible));
    if(valido&&fondo.fx!==fx&&sinFxVisible&&fondo.sinFxVisible)fondoStats.composicionesEvitadas++;
    try{
      if(!valido){
        if(!fondo){
          if(compacta){
            fondo={bandas:[],imagen:null,pixeles:0};
            // Cada banda sólo reserva los píxeles visibles, más un margen de filtro.
            for(const [x,y,bw,bh] of franjas.rects){
              const ox=Math.max(0,x-2),oy=Math.max(0,y-2);
              const W=Math.min(w,x+bw+2)-ox,H=Math.min(h,y+bh+2)-oy;
              const superficie=new OffscreenCanvas(W,H),g=superficie.getContext("2d",{alpha:true});
              if(!g||typeof superficie.transferToImageBitmap!=="function")throw Error("franja no disponible");
              fondo.bandas.push({superficie,g,x,y,bw,bh,ox,oy,imagen:null});fondo.pixeles+=W*H;
            }
          }else{
            const superficie=new OffscreenCanvas(w,h),g=superficie.getContext("2d",{alpha:true});
            if(!g||typeof superficie.transferToImageBitmap!=="function")throw Error("caché no disponible");
            fondo={superficie,g,imagen:null};
          }
        }
        // Renderizar exactamente el mismo decorado, trasladado en píxeles enteros.
        // Los límites originales se conservan para no cambiar el muestreo de los sprites.
        const render=(dest,ox,oy)=>{
          const {g,superficie}=dest;
          g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,superficie.width,superficie.height);
          g.save();
          try{
            g.imageSmoothingEnabled=c.imageSmoothingEnabled;
            g.imageSmoothingQuality=c.imageSmoothingQuality;
            if(cercana&&!compacta){
              // Ya se omite el centro al leer el bitmap; omitirlo también al
              // rasterizarlo, con margen de 2 px para los bordes de cada tira.
              g.beginPath();
              for(const [x,y,bw,bh] of franjas.rects)g.rect(x-2,y-2,bw+4,bh+4);
              g.clip();fondoStats.recortesComposicion++;
            }
            g.setTransform(tr.a,tr.b,tr.c,tr.d,tr.e-ox,tr.f-oy);
            if(compacta&&aj.dibujoOptimizado===true){
              // Rasterizar sólo el área de esta banda, con el margen de filtro
              // ya reservado. Conservar escala, fase y reflejo de la cámara.
              const x0=(ox-tr.e)/tr.a,x1=(ox+superficie.width-tr.e)/tr.a;
              const y0=(oy-tr.f)/tr.d,y1=(oy+superficie.height-tr.f)/tr.d;
              pintarArena(g,m,t,festeja,tr,Math.min(x0,x1),Math.max(x0,x1),Math.min(y0,y1),Math.max(y0,y1),anim);
              fondoStats.bandasRecortadas++;
            }else pintarArena(g,m,t,festeja,tr,vx0,vx1,vy0,vy1,anim);
          }finally{g.restore();}
          const imagen=superficie.transferToImageBitmap();
          dest.imagen?.close();dest.imagen=imagen;
          fondoStats.pixelesTransferidos+=superficie.width*superficie.height;fondoStats.transferencias++;
        };
        if(fondo.bandas){for(const b of fondo.bandas)render(b,b.ox,b.oy);}
        else render(fondo,0,0);
        Object.assign(fondo,{vista:vistaFondo,arena,aj,anim:anim.imagen,festeja:!!festeja,fx,sinFxVisible});
        fondoStats.composiciones++;
      }else fondoStats.aciertos++;
      c.save();try{
        c.setTransform(1,0,0,1,0,0);
        if(fondo.bandas){for(const b of fondo.bandas)c.drawImage(b.imagen,b.x-b.ox,b.y-b.oy,b.bw,b.bh,b.x,b.y,b.bw,b.bh);}
        else if(franjas){for(const [x,y,w,h] of franjas.rects)c.drawImage(fondo.imagen,x,y,w,h,x,y,w,h);}
        else c.drawImage(fondo.imagen,0,0);
      }finally{c.restore();}
      fondoStats.activo=true;fondoStats.pixelesEvitados=vistaFondo.omitidos;
      fondoStats.franjasCompactas=!!fondo.bandas;
      fondoStats.pixelesCacheCompleta=w*h;
      fondoStats.pixelesCache=fondo.bandas?fondo.pixeles:w*h;
      return true;
    }catch{
      // Sin lectura de píxeles, sin afectar el juego si el compositor no admite la textura.
      if(compacta){fondoStats.fallosFranjas++;franjasNo=true;soltarFondo();return false;}
      fondoStats.fallos++;fondoNo=true;soltarFondo();return false;
    }
  }
  function pintarArena(c,m,t,festeja,transform,vx0,vx1,vy0,vy1,anim){
    const {A,B,u,E,F,ext}=arena;
    // Fondo continuo del exterior (pavimento urbano o paisaje clásico).
    if(ext){c.fillStyle=arena.ciudad?"#62686a":"#293731";
      if(vx0<-E)c.fillRect(vx0,vy0,-E-vx0,vy1-vy0);
      if(vx1>E)c.fillRect(E,vy0,vx1-E,vy1-vy0);
      if(vy0<-F)c.fillRect(Math.max(-E,vx0),vy0,Math.max(0,Math.min(E,vx1)-Math.max(-E,vx0)),-F-vy0);
      if(vy1>F)c.fillRect(Math.max(-E,vx0),F,Math.max(0,Math.min(E,vx1)-Math.max(-E,vx0)),vy1-F);
    }
    if(ext&&(vx0<-A+u*2||vx1>A-u*2||vy0<-B+u*2||vy1>B-u*2||
      (Math.max(Math.abs(vx0),Math.abs(vx1))>A-u*10&&Math.max(Math.abs(vy0),Math.abs(vy1))>B-u*10))){
      const ex0=Math.max(-E,vx0),ex1=Math.min(E,vx1),ey0=Math.max(-F,vy0),ey1=Math.min(F,vy1);
      if(ex1>ex0&&ey1>ey0)c.drawImage(ext,(ex0+E)*ext.width/(2*E),(ey0+F)*ext.height/(2*F),(ex1-ex0)*ext.width/(2*E),(ey1-ey0)*ext.height/(2*F),ex0,ey0,ex1-ex0,ey1-ey0);
    }
    const x0=Math.max(-A,vx0),x1=Math.min(A,vx1),y0=Math.max(-B,vy0),y1=Math.min(B,vy1);
    const l=anim.imagen;
    if(x1>x0&&y1>y0){
      let lx=x0,rx=x1,ty=y0,by=y1;
      // El centro de la textura de tribunas es transparente. Sólo recortar
      // por un eje, con margen de dos módulos y sin mover la fase del bitmap.
      // En esquinas, panorámica o transformaciones no axiales: ruta original.
      if(aj.dibujoOptimizado===true&&transform.b===0&&transform.c===0){
        const X=m.X-2*u,Y=m.Y-2*u;
        if(X>0&&Y>0){
          if(y0>=-Y&&y1<=Y){if(x0>=-X)lx=Math.max(x0,X);else if(x1<=X)rx=Math.min(x1,-X);}
          else if(x0>=-X&&x1<=X){if(y0>=-Y)ty=Math.max(y0,Y);else if(y1<=Y)by=Math.min(y1,-Y);}
          const original=(x1-x0)*(y1-y0),visible=Math.max(0,rx-lx)*Math.max(0,by-ty);
          if(visible<original*.65){fondoStats.recortesDirectos++;fondoStats.pixelesDirectosEvitados+=Math.round((original-visible)*Math.abs(transform.a*transform.d));}
          else{lx=x0;rx=x1;ty=y0;by=y1;}
        }
      }
      if(rx>lx&&by>ty){
        c.drawImage(l,(lx+A)*l.width/(2*A),(ty+B)*l.height/(2*B),(rx-lx)*l.width/(2*A),(by-ty)*l.height/(2*B),lx,ty,rx-lx,by-ty);
        dibujarLuces(c,arena,anim,t,festeja,lx,rx,ty,by);
      }
    }
    // Lemas de T3A en vallas independientes, legibles aun con el mapa espejado.
    if(!aj.publicidadTribuna)return;
    const espejo=transform.a<0,h=u*.30,separa=u*.68;
    for(const [x,y,ang,largo] of [[-m.X,-m.Y-separa,0,m.X*2],[-m.X,m.Y+separa,0,m.X*2],[-m.X-separa,m.Y,-Math.PI/2,m.Y*2],[m.X+separa,-m.Y,Math.PI/2,m.Y*2]]){
      const x2=x+Math.cos(ang)*largo,y2=y+Math.sin(ang)*largo;
      if(Math.max(x,x2)+h<vx0||Math.min(x,x2)-h>vx1||Math.max(y,y2)+h<vy0||Math.min(y,y2)-h>vy1)continue;
      c.save();c.translate(x,y);c.rotate(ang);if(espejo){c.translate(largo,0);c.scale(-1,1);}
      c.drawImage(valla(arena,largo,festeja),0,-h/2,largo,h);c.restore();
    }
  }
  const dibujar = cuidado((c, s) => {
    if (!aj.arenaT3A && aj.estadio === "no") return;
    const m = medir(s[N.juego][N.estadio]), t = performance.now(), hace = t - gol, festeja = gol && hace >= 0 && hace < 4500;
    if (!(m.X > 0 && m.Y > 0)) return;
    c.save();
    if(aj.arenaT3A){try{dibujarArena(c,m,t,festeja);}finally{c.restore();}return;}
    if (aj.estadio === "todo") {
      // las tribunas: sólo si la cámara llega a ver más allá del mapa (canchas chicas o zoom alejado)
      const i = c.getTransform().inverse(), a = i.transformPoint({ x: 0, y: 0 }), b = i.transformPoint({ x: c.canvas.width, y: c.canvas.height });
      const x0 = Math.min(a.x, b.x) - 5, x1 = Math.max(a.x, b.x) + 5, y0 = Math.min(a.y, b.y) - 5, y1 = Math.max(a.y, b.y) + 5;
      if (x0 < -m.bx || x1 > m.bx || y0 < -m.by || y1 > m.by) {
        gente = gente || c.createPattern(armarGente(), "repeat");
        c.save(); c.beginPath(); c.rect(x0, y0, x1 - x0, y1 - y0); c.rect(m.bx, -m.by, -2 * m.bx, 2 * m.by); c.clip("evenodd");
        c.translate(0, festeja ? -Math.abs(Math.sin(hace / 110)) * 5 : 0); c.fillStyle = gente; c.fillRect(x0 - 8, y0 - 8, x1 - x0 + 16, y1 - y0 + 24);
        c.restore();
      }
    }
    if (!cinta || cinta.de !== aj.estTexto) cinta = armarCinta();
    const vuelta = !!(window.__RC && window.__RC.espejo && window.__RC.espejo()), corre = ((t / 1000) * 34) % cinta.w, h = m.alto;
    // cuatro tiras: arriba y abajo derechas, los costados giradas. Con la cancha espejada se dan vuelta para que se lean
    for (const [x, y, giro, largo] of [[-m.bx, -m.by, 0, 2 * m.bx], [-m.bx, m.by - h, 0, 2 * m.bx], [-m.bx, m.by - h, -Math.PI / 2, 2 * (m.by - h)], [m.bx, -m.by + h, Math.PI / 2, 2 * (m.by - h)]]) {
      c.save(); c.translate(x, y); c.rotate(giro); if (vuelta) { c.translate(largo, 0); c.scale(-1, 1); }
      c.beginPath(); c.rect(0, 0, largo, h); c.clip();
      if (festeja && Math.floor(hace / 180) % 2) { c.fillStyle = "#f5f5f5"; c.fillRect(0, 0, largo, h); c.fillStyle = "#9a0f16"; c.font = '800 15px "River Barlow","Barlow Condensed",Impact,sans-serif'; c.textBaseline = "middle"; c.textAlign = "left"; for (let q = 8; q < largo; q += 74) c.fillText("GO3L", q, h / 2 + 1); }
      else for (let q = -corre; q < largo; q += cinta.w) c.drawImage(cinta.lienzo, q, 0, cinta.w + 0.3, h);
      c.restore();
    }
    c.restore();
  });

  window.__RE = {
    mirar, dibujar, recibir, limites:medir,
    probar: cuidado((cual) => { if (Object.hasOwn(SONIDOS, cual)) sonar(cual); }),
    ajustar(n) {
      const v = { ...BASE, ...(n || {}) };
      const anterior=aj;
      aj = { arenaT3A: v.arenaT3A !== false, ciudadT3A:v.ciudadT3A!==false, arenaEstilo:["arena","concreto","clasico","monumental"].includes(v.arenaEstilo)?v.arenaEstilo:"concreto", cacheCompacta:v.cacheCompacta===true, cacheEstadio:v.cacheEstadio!==false, dibujoOptimizado:v.dibujoOptimizado===true, franjasCercanas:v.franjasCercanas===true, calidadArena:["alta","media","baja"].includes(v.calidadArena)?v.calidadArena:"alta", bengalasTribuna: v.bengalasTribuna !== false, lucesTribuna:v.lucesTribuna!==false,humoTribuna:v.humoTribuna!==false,chispasTribuna:v.chispasTribuna!==false,festejosTribuna:v.festejosTribuna!==false,recibimientoTribuna:v.recibimientoTribuna!==false,intensidadTribuna:["suave","equilibrada","intensa"].includes(v.intensidadTribuna)?v.intensidadTribuna:"equilibrada",colorBengalas:["calida","roja","blanca"].includes(v.colorBengalas)?v.colorBengalas:"calida", movimientoTribuna:v.movimientoTribuna!==false,fuegosBienvenida:v.fuegosBienvenida!==false,pirotecnia:v.pirotecnia!==false, estadio: ["no", "carteles", "todo"].includes(v.estadio) ? v.estadio : "no", estTexto: String(v.estTexto || "").slice(0, 40), sonPalo: v.sonPalo === true, sonGol: v.sonGol === true,
             sonSilbato: v.sonSilbato === true, sonTiros: v.sonTiros === true, sonVol: Number.isFinite(+v.sonVol) ? Math.min(1, Math.max(0, +v.sonVol)) : 0.5 };
      const color=(k)=>/^#[0-9a-f]{6}$/i.test(v[k])?v[k]:BASE[k];
      personal={estacionamientosTribuna:v.estacionamientosTribuna!==false,arbolesTribuna:v.arbolesTribuna!==false,arenaPersonalizada:v.arenaPersonalizada===true,arenaHormigon:color("arenaHormigon"),arenaAcento:color("arenaAcento"),hinchaLocal:color("hinchaLocal"),hinchaVisitante:color("hinchaVisitante"),hinchaNeutro:color("hinchaNeutro"),distribucionTribuna:["dividida","local","mixta"].includes(v.distribucionTribuna)?v.distribucionTribuna:"dividida",ocupacionTribuna:Number.isFinite(+v.ocupacionTribuna)?Math.max(0,Math.min(1,+v.ocupacionTribuna)):1,banderasTribuna:v.banderasTribuna!==false,banderaEstilo:["horizontal","vertical","diagonal"].includes(v.banderaEstilo)?v.banderaEstilo:"horizontal",banderaTexto:String(v.banderaTexto??"T3A").slice(0,14),papelTribuna:v.papelTribuna!==false};
      const nueva=JSON.stringify(personal);
      if(claveVisual!==nueva||["arenaEstilo","calidadArena","cacheCompacta","ciudadT3A","arenaT3A"].some(k=>!Object.is(anterior[k],aj[k])))cancelarArena();
      claveVisual=nueva;
      Object.assign(aj,personal,{publicidadTribuna:v.publicidadTribuna!==false,publicidadColor:color("publicidadColor"),estadioNombre:String(v.estadioNombre||"T3A").slice(0,18),velocidadTribuna:Number.isFinite(+v.velocidadTribuna)?Math.max(.5,Math.min(1.5,+v.velocidadTribuna)):1});
      // Los cambios de sonido y ajustes externos no invalidan el fondo ni los efectos.
      const visual=Object.keys(aj).some(k=>!k.startsWith("son")&&!Object.is(aj[k],anterior[k]));
      if(visual||fondoNo||franjasNo||fallas>=3){vistaArena=null;soltarFondo();fondoNo=false;franjasNo=false;cacheEfectos=null;}
      if(!visual){Object.assign(anterior,aj);aj=anterior;}
      if(!aj.arenaT3A){cancelarArena();ultimoAmbiente={luces:0,bengalas:0,humo:0,chispas:0,total:0};}
      fallas = 0;
    },
    cacheEstado:()=>({...fondoStats}),
    estado: () => ({ aj, cacheFondo:{...fondoStats}, efectos:{...ultimoAmbiente}, fallas, antes, gol, recibimiento, totalHinchas:arena?.totalHinchas||0,banderas:arena?.banderasTotal||0, estilo:arena?.estilo, calidad:arena?.calidad, anchoTextura:arena?.l?.width||0, arquitectura:arena?.arquitectura,niveles:arena?.niveles, grupos:arena?.grupos||0, fotogramas:arena?.cuadros?.length||0, lanzadores:arena?.lanzadores?.length||0, exterior:!!arena?.ext,ciudad:arena?.ciudad===true }),
  };
  window.__RE.ajustar(window.__riverCapa);
}

if(typeof module!=="undefined"&&module.exports)module.exports = { estadioSala, ESTADIO_BASE };
else window.T3AEstadio={estadioSala,ESTADIO_BASE};
