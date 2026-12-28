// El estadio alrededor de la cancha de las salas (carteles LED y tribunas) y los sonidos de cancha (palo, red, silbato, grito
// de gol, tres tiros). `estadioSala` viaja como texto adentro de game-min.js, igual que la capa: no puede usar nada de afuera.
// Mira y dibuja: no toca la física ni lo que se manda. La arena visual se puede apagar; los sonidos están desactivados de fábrica. Si falla 3 veces se apaga solo.
// Los sonidos se hacen en el momento con osciladores y ruido: la app no trae ninguna grabación.

const ESTADIO_BASE = { arenaT3A: true, arenaEstilo: "concreto", calidadArena:"alta", cacheCompacta:false, bengalasTribuna: true, lucesTribuna:true, humoTribuna:true, chispasTribuna:true, festejosTribuna:true, recibimientoTribuna:true, intensidadTribuna:"equilibrada", colorBengalas:"calida", movimientoTribuna: true, fuegosBienvenida: true, pirotecnia: true, estadio: "no", estTexto: "", sonPalo: false, sonGol: false, sonSilbato: false, sonTiros: false, sonVol: 0.5 };

function estadioSala(N, BASE) {
  "use strict";
  if (window.__RE) return;
  let aj = { ...BASE }, fallas = 0;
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
      antes = pel = null; gol=0; recibimiento=-Infinity; return;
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
    for (const g of est[N.segmentos] || []) if (g[N.segVisible]) for (const p of [g[N.segDe][N.pos], g[N.segA][N.pos]]) { mx = Math.max(mx, Math.abs(p.x)); my = Math.max(my, Math.abs(p.y)); }
    const alto = 18, dentro = (lim, max) => lim - max >= alto + 4;  // si las líneas llegan al borde, los carteles van afuera
    return (medidas = { est, X, Y, alto, bx: X + (dentro(X, mx) ? 0 : alto), by: Y + (dentro(Y, my) ? 0 : alto) });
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
    const estilo=["arena","concreto","clasico"].includes(m.estilo)?m.estilo:"concreto";
    const paleta=estilo==="concreto"?{base:"#242a30",nivel:"#41484b",fila1:"#697276",fila2:"#535d62",sombra:"#252e35",luz:"#a0a9a9",radio:.85}:estilo==="clasico"?{base:"#302b2a",nivel:"#423c3b",fila1:"#655c53",fila2:"#534a45",sombra:"#302628",luz:"#a99783",radio:1.38}:{base:"#10161e",nivel:"#252d36",fila1:"#39444e",fila2:"#2e3943",sombra:"#202831",luz:"#59636b",radio:1.12};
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
    const anular=estilo==="arena", cubierto=estilo==="concreto";
    const niveles=anular?[[1.06,3.72],[4.15,6.85],[7.28,10.3]]:cubierto?[[1.06,3.25],[3.85,6.20]]:[[1.15,4.2],[4.86,8.65]];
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
      for(let q=min;q<max-.17;q+=.31){
        banda(q,q+.29,q% .62<.31?paleta.fila1:paleta.fila2);
        banda(q+.025,q+.11,paleta.sombra);
        remate(q+.26,paleta.luz,.025);
      }
      banda(min,min+.13,"#121923");
      remate(min+.12,"#71808a",.052);remate(max,"#45535e",.09);
    }
    for(const q of [.65,.89,10.49,10.68])borde(q,q===.65?"#89949d":"#3f4c57",q===.65?.07:.035);
    if(anular)for(const q of [3.86,4.04,6.99,7.18])borde(q,"#3f4c57",.035);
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
    const grupos=[], puntosBengalas=Array.from({length:8},()=>[]);
    // Cada ficha del público está en exactamente una de tres capas. Se desplazan como texturas,
    // con fases alternadas por sectores, y sus sombras se quedan en la grada.
    const kg=Math.min(2.1,2100/(2*Math.max(A,B)))*res;
    for(let i=0;i<3;i++){
      const lienzo=crearLienzo();lienzo.width=Math.ceil(A*2*kg);lienzo.height=Math.ceil(B*2*kg);
      const ctx=lienzo.getContext("2d");ctx.scale(lienzo.width/(2*A),lienzo.height/(2*B));ctx.translate(A,B);
      grupos.push({lienzo,ctx});
    }
    let totalHinchas=0;
    const paso=u*.265,r=paso*.36,ropa=["#a72c37","#c83b41","#e45b5a","#dcded9","#aeb8bd","#1b252f","#101820","#8b262d","#f0e5d4","#b72f3b"];
    function pasillo(p) {
      const eje=Math.abs(Math.cos(p.a))>.94?p.x:Math.abs(Math.sin(p.a))>.94?p.y:null;
      return eje!==null && (Math.abs(eje)<u*.37 || Math.abs(Math.abs(eje)- (Math.abs(Math.cos(p.a))>.94?X:Y)*.50)<u*.23);
    }
    for(const [min,max] of niveles)for(let q=min+.16;q<max-.1;q+=.31){
      for(const p of puntos(q,paso)){
        if(pasillo(p)||rnd()<.05)continue;
        const rad=r*(.76+rnd()*.41),x=p.x+(rnd()-.5)*r*.5,y=p.y+(rnd()-.5)*r*.5;
        const color=ropa[Math.floor(rnd()*ropa.length)];
        const grupo=Math.floor(p.sector*12+q*.9)%grupos.length,hg=grupos[grupo].ctx;
        totalHinchas++;
        const sector=Math.floor(((Math.atan2(y/B,x/A)+Math.PI)/(Math.PI*2))*8)%8;
        // Muestreo sólo de espectadores reales en los dos primeros niveles.
        if(q<6.8&&rnd()<.035&&puntosBengalas[sector].length<16)
          puntosBengalas[sector].push({x,y,r:rad,grupo,fase:rnd()*6.28,tono:Math.floor(rnd()*2)});
        g.fillStyle="#11171d";g.beginPath();g.ellipse(x+.18*rad,y+.35*rad,rad*1.17,rad*.99,0,0,Math.PI*2);g.fill();
        hg.fillStyle="#151a22";hg.beginPath();hg.ellipse(x,y+rad*.22,rad*1.09,rad*.86,0,0,Math.PI*2);hg.fill();
        hg.fillStyle=color;hg.beginPath();hg.arc(x,y-rad*.10,rad*.92,0,Math.PI*2);hg.fill();
        hg.fillStyle="rgba(245,238,216,.20)";hg.beginPath();hg.arc(x-rad*.26,y-rad*.29,rad*.43,0,Math.PI*2);hg.fill();
      }
    }
    // Banderas de diseño T3A, no carteles de otros clientes. Formas con pliegues y sombras pintadas.
    const banderas=[],flags=puntos(2.08,u*3.8).filter(p=>!pasillo(p));
    for(const p of [...flags,...puntos(5.40,u*4.7).filter(p=>!pasillo(p)),...puntos(8.44,u*5.1).filter(p=>!pasillo(p))]){
      if(rnd()<.43)continue;
      const ang=p.a+(rnd()-.5)*.26,w=u*(1.35+rnd()*.34),h=u*.82;
      banderas.push({x:p.x,y:p.y,a:ang,w,h,fase:rnd()*6.28});
    }
    // Papel picado disperso de forma natural entre las tribunas, no encima de la cancha.
    for(let k=0;k<4;k++)for(const p of puntos(1.3+k*2.35,u*.40)){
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
    const E=X+u*18.7,F=Y+u*18.7,ext=crearLienzo(),ke=Math.min(1.6,2400/(2*Math.max(E,F)))*res;
    ext.width=Math.ceil(E*2*ke);ext.height=Math.ceil(F*2*ke);
    const eg=ext.getContext("2d");eg.scale(ext.width/(2*E),ext.height/(2*F));eg.translate(E,F);
    function bordeExt(q){const x=X+u*q,y=Y+u*q;eg.roundRect(-x,-y,2*x,2*y,radio(q));}
    function anilloExt(out,inn,color){eg.beginPath();bordeExt(out);bordeExt(inn);eg.fillStyle=color;eg.fill("evenodd");}
    function rayaExt(q,color,grosor,dash=[]){eg.beginPath();bordeExt(q);eg.lineWidth=u*grosor;eg.strokeStyle=color;eg.setLineDash(dash);eg.stroke();eg.setLineDash([]);}
    eg.save();eg.beginPath();eg.rect(-E,-F,E*2,F*2);bordeExt(10.80);eg.clip("evenodd");
    eg.fillStyle="#293731";eg.fillRect(-E,-F,2*E,2*F);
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
    for(const side of [-1,1]){
      for(let x=-X-u*1.8;x<=X+u*1.8;x+=u*1.6){
        if(Math.abs(x)<u*1.1)continue;
        for(const yy of [Y+u*11.85,Y+u*18.16]){
          const y=side*yy,r=u*(.21+rnd()*.13);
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
        const salto=mover?u*.24*Math.pow(Math.max(0,Math.sin(fase+i*1.9)),1.45):0;
        c.drawImage(grupos[i].lienzo,-A,-B-salto,2*A,2*B);
      }
      for(const p of banderas){
        const {w,h}=p,onda=mover?Math.sin(fase+p.fase)*h*.30:0;
        c.save();c.translate(p.x,p.y);c.rotate(p.a+(mover?Math.sin(fase+p.fase)*.09:0));
        c.beginPath();c.moveTo(-w/2,-h/2);c.quadraticCurveTo(0,-h*.64+onda,w/2,-h/2);c.lineTo(w/2,h/2);c.quadraticCurveTo(0,h*.36+onda,-w/2,h/2);c.closePath();
        c.fillStyle="#922b35";c.fill();c.clip();
        c.beginPath();c.moveTo(-w/2,-h*.14);c.quadraticCurveTo(0,-h*.14+onda,w/2,-h*.14);c.lineTo(w/2,h*.14);c.quadraticCurveTo(0,h*.14+onda,-w/2,h*.14);c.closePath();c.fillStyle="#eee8de";c.fill();
        c.fillStyle="#202832";c.font="900 "+h*.24+"px sans-serif";c.textAlign="center";c.textBaseline="middle";c.fillText("T3A",0,onda*.45,w*.8);c.restore();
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
    const humos=[humo];
    for(const rgb of ["246,193,169","220,231,245"]){
      const f=crearLienzo();f.width=f.height=128;const c=f.getContext("2d");
      for(let i=0;i<15;i++){
        const x=64+(rnd()-.5)*48,y=64+(rnd()-.5)*48,r=17+rnd()*25;
        const q=c.createRadialGradient(x,y,0,x,y,r);
        q.addColorStop(0,"rgba("+rgb+",.29)");q.addColorStop(.55,"rgba("+rgb+",.12)");q.addColorStop(1,"rgba("+rgb+",0)");
        c.fillStyle=q;c.fillRect(x-r,y-r,2*r,2*r);
      }humos.push(f);
    }
    const chispas=Array.from({length:5},(_,fase)=>{
      const f=crearLienzo();f.width=f.height=128;const c=f.getContext("2d");
      for(let i=0;i<9;i++){
        const ang=i*2.399,fz=(fase+i%3)/6,r=9+fz*42,x=64+Math.cos(ang)*r,y=64+Math.sin(ang)*r;
        c.globalAlpha=.85*(1-fz*.6);c.strokeStyle=i%3?"#ffe4a3":"#fff9e7";c.lineWidth=1.5;
        c.beginPath();c.moveTo(x,y);c.lineTo(x+Math.cos(ang)*5,y+Math.sin(ang)*5);c.stroke();
      }return f;
    });
    return {l:reposo,cuadros,A,B,u,X,Y,E,F,ext,estilo,calidad,compacta,arquitectura:anular?"anillo":cubierto?"pabellon":"cuatro-tribunas",niveles:niveles.length,luces:luces.slice(0,26),brillos,bengalas,humos,chispas,grupos:grupos.length,totalHinchas,lanzadores};
  }
  let arenaPendiente=null, workerArena=null, workerNo=false, esperaArena=null;
  const vallasCache=new Map();
  function liberarArena(a){try{a?.l?.close?.();for(const b of [...(a?.brillos||[]),...(a?.bengalas||[]),...(a?.humos||[]),...(a?.chispas||[]),...(a?.cuadros||[])])b.close?.();a?.ext?.close?.();}catch{}}
  function instalarArena(a){liberarArena(arena);arena=a;vallasCache.clear();}
  function prepararArena(m){
    if(arena?.X===m.X&&arena?.Y===m.Y&&arena.estilo===m.estilo&&arena.calidad===m.calidad&&arena.compacta===m.compacta){
      if(arenaPendiente){workerArena?.terminate();clearTimeout(esperaArena);workerArena=null;arenaPendiente=null;}
      return;
    }
    const clave=m.X+":"+m.Y+":"+m.estilo+":"+m.calidad+":"+m.compacta;
    if(arenaPendiente===clave||workerNo||typeof Worker==="undefined"||typeof OffscreenCanvas==="undefined")return;
    try{
      workerArena?.terminate();clearTimeout(esperaArena);arenaPendiente=clave;
      const fuente="const armar="+armarArena.toString()+";self.onmessage=e=>{const a=armar(e.data,()=>new OffscreenCanvas(1,1));a.l=a.l.transferToImageBitmap();a.brillos=a.brillos.map(b=>b.transferToImageBitmap());a.bengalas=a.bengalas.map(b=>b.transferToImageBitmap());a.humos=a.humos.map(b=>b.transferToImageBitmap());a.chispas=a.chispas.map(b=>b.transferToImageBitmap());a.ext=a.ext.transferToImageBitmap();a.cuadros=a.cuadros.map(b=>b.transferToImageBitmap());self.postMessage(a,[a.l,...a.brillos,...a.bengalas,...a.humos,...a.chispas,a.ext,...a.cuadros]);};";
      const url=URL.createObjectURL(new Blob([fuente],{type:"text/javascript"}));
      try{workerArena=new Worker(url);}finally{URL.revokeObjectURL(url);}
      const w=workerArena;
      w.onmessage=e=>{if(workerArena===w&&arenaPendiente===clave){clearTimeout(esperaArena);instalarArena(e.data);arenaPendiente=null;workerArena=null;}else liberarArena(e.data);w.terminate();};
      w.onerror=()=>{if(workerArena===w){clearTimeout(esperaArena);workerArena=null;arenaPendiente=null;workerNo=true;}w.terminate();};
      esperaArena=setTimeout(()=>{if(workerArena===w){workerNo=true;arenaPendiente=null;workerArena=null;w.terminate();}},15000);
      w.postMessage({X:m.X,Y:m.Y,estilo:m.estilo,calidad:m.calidad,compacta:m.compacta});
    }catch{clearTimeout(esperaArena);workerNo=true;arenaPendiente=null;workerArena?.terminate();workerArena=null;}
  }
  function valla(arena,largo,festeja){
    const u=arena.u,h=u*.30,texto=aj.estTexto||"TR3S AGUJAS",clave=largo+":"+festeja+":"+texto;
    if(vallasCache.has(clave))return vallasCache.get(clave);
    const l=document.createElement("canvas"),k=2;
    l.width=Math.ceil(largo*k);l.height=Math.ceil(h*k);
    const c=l.getContext("2d");c.scale(l.width/largo,l.height/h);c.translate(0,h/2);
    const palabras=festeja?["GO3L","T3A","GO3L"]:["T3A",texto,"VAMOS AGUJAS"];
    const n=Math.max(1,Math.round(largo/(u*3.2))),w=largo/n;
    for(let i=0;i<n;i++){
      c.fillStyle=i%3===1?(festeja?"#d33b42":"#a62436"):"#182331";c.fillRect(i*w+u*.045,-h/2,w-u*.09,h);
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
    const paso=Math.floor(t/(520/a.cuadros.length))%a.cuadros.length;
    return {imagen:mover?a.cuadros[paso]:a.l, fase:paso*2*Math.PI/a.cuadros.length,mover,reducido,entrada,tiempo};
  }
  let cacheEfectos=null, ultimoAmbiente={luces:0,bengalas:0,humo:0,chispas:0,total:0};
  function prepararEfectos(a,anim,t,festeja){
    const tick=Math.floor(t/33),celebra=!!(festeja&&aj.festejosTribuna&&aj.pirotecnia&&!anim.reducido),evento=anim.entrada?anim.tiempo:celebra?t-gol:-1;
    if(cacheEfectos?.a===a&&cacheEfectos.tick===tick&&cacheEfectos.aj===aj&&cacheEfectos.reducido===anim.reducido&&cacheEfectos.evento===(evento>=0))return cacheEfectos;
    const {u,luces,lanzadores,brillos,bengalas,humos,chispas}=a;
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
    if(!anim.reducido&&(aj.bengalasTribuna||aj.humoTribuna)){
      const fuerza=evento>=0?Math.max(0,Math.min(1,evento/450,( (anim.entrada?5500:4500)-evento)/1000)):1;
      for(const p of lanzadores){
        if(p.orden>(evento>=0&&alta?1:0)||(!alta&&baja&&p.sector%2))continue;
        const ciclo=(t+p.sector*1470+p.orden*3600)%10500,act=evento>=0?Math.max(0,Math.min(1,(evento-p.retardo)/450))*fuerza:Math.sin(Math.PI*Math.min(1,ciclo/6200))*.70;
        if(act<.035)continue;
        const tono=aj.colorBengalas==="roja"?0:aj.colorBengalas==="blanca"?2:p.tono;
        const nx=p.x/a.A,ny=p.y/a.B,norma=Math.hypot(nx,ny)||1;
        const salto=anim.mover?u*.24*Math.pow(Math.max(0,Math.sin(anim.fase+p.grupo*1.9)),1.45):0;
        const x=p.x,y=p.y-salto,r=u*(1.6+.14*Math.sin(t/380+p.fase));
        if(aj.bengalasTribuna)add(2,"bengalas",bengalas[tono],x,y,r,act*.98);
        if(aj.humoTribuna){
          const vida=(t/4200+p.fase)%1,dist=u*(.45+vida*2.5),sx=x+nx/norma*dist+Math.sin(t/1300+p.fase)*u*.35,sy=y+ny/norma*dist;
          add(0,"humo",humos[tono===0?1:tono===2?2:0],sx,sy,u*((evento>=0?2.0:1.4)+vida*2.1),act*Math.sin(vida*Math.PI)*(evento>=0?1:.60));
        }
        if(aj.chispasTribuna&&aj.bengalasTribuna&&evento>=0&&p.sector%2===0)
          add(3,"chispas",chispas[Math.floor((t+p.retardo)/115)%chispas.length],x,y,u*1.6,act);
      }
    }
    // Reservar la prioridad a las bengalas y al humo, y bajar focos si se llega al techo.
    let quedan=limite;
    for(const i of [2,0,3,1]){grupos[i]=grupos[i].slice(0,quedan);quedan-=grupos[i].length;}
    for(const grupo of grupos)for(const q of grupo){lista.push(q);stats[q.tipo]++;stats.total++;}
    return cacheEfectos={a,tick,aj,reducido:anim.reducido,evento:evento>=0,lista,stats};
  }
  function dibujarLuces(c,a,anim,t,festeja,x0,x1,y0,y1){
    const fx=prepararEfectos(a,anim,t,festeja);
    ultimoAmbiente=fx.stats;
    if(!fx.lista.length)return;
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
  function dibujarArena(c,m,t,festeja){
    m.estilo=aj.arenaEstilo;m.calidad=aj.calidadArena;m.compacta=aj.cacheCompacta;
    const transform=c.getTransform(),inv=transform.inverse(),a=inv.transformPoint({x:0,y:0}),b=inv.transformPoint({x:c.canvas.width,y:c.canvas.height});
    if(Math.min(a.x,b.x)>=-m.X&&Math.max(a.x,b.x)<=m.X&&Math.min(a.y,b.y)>=-m.Y&&Math.max(a.y,b.y)<=m.Y){ultimoAmbiente={luces:0,bengalas:0,humo:0,chispas:0,total:0};return;}
    prepararArena(m);
    const coincide=()=>arena?.X===m.X&&arena?.Y===m.Y;
    if(!coincide()||arena.estilo!==m.estilo||arena.calidad!==m.calidad||arena.compacta!==m.compacta){
      if(!arenaPendiente){
        // Al cambiar de estilo, conservar la grada antigua hasta que las nuevas texturas estén listas.
        const modelo={X:m.X,Y:m.Y,estilo:m.estilo,calidad:m.calidad,compacta:m.compacta};
        if(typeof requestIdleCallback==="function"){
          const clave=modelo.X+":"+modelo.Y+":"+modelo.estilo+":"+modelo.calidad+":"+modelo.compacta;arenaPendiente=clave;
          requestIdleCallback(()=>{
            if(arenaPendiente!==clave)return;
            try{instalarArena(armarArena(modelo,undefined,6));}
            catch(e){workerNo=true;fallas=3;console.warn("T3A: arena no disponible",e);}
            finally{arenaPendiente=null;}
          },{timeout:2000});
        }else instalarArena(armarArena(modelo));
      }
      if(!coincide())return;
    }
    const {A,B,u,E,F,ext}=arena;
    const vx0=Math.min(a.x,b.x),vx1=Math.max(a.x,b.x),vy0=Math.min(a.y,b.y),vy1=Math.max(a.y,b.y);
    if(ext&&(vx0<-A+u*2||vx1>A-u*2||vy0<-B+u*2||vy1>B-u*2||
      (Math.max(Math.abs(vx0),Math.abs(vx1))>A-u*10&&Math.max(Math.abs(vy0),Math.abs(vy1))>B-u*10))){
      const ex0=Math.max(-E,vx0),ex1=Math.min(E,vx1),ey0=Math.max(-F,vy0),ey1=Math.min(F,vy1);
      if(ex1>ex0&&ey1>ey0)c.drawImage(ext,(ex0+E)*ext.width/(2*E),(ey0+F)*ext.height/(2*F),(ex1-ex0)*ext.width/(2*E),(ey1-ey0)*ext.height/(2*F),ex0,ey0,ex1-ex0,ey1-ey0);
    }
    const x0=Math.max(-A,Math.min(a.x,b.x)),x1=Math.min(A,Math.max(a.x,b.x)),y0=Math.max(-B,Math.min(a.y,b.y)),y1=Math.min(B,Math.max(a.y,b.y));
    const anim=ambiente(arena,t,festeja),l=anim.imagen;
    if(x1>x0&&y1>y0){
      c.drawImage(l,(x0+A)*l.width/(2*A),(y0+B)*l.height/(2*B),(x1-x0)*l.width/(2*A),(y1-y0)*l.height/(2*B),x0,y0,x1-x0,y1-y0);
      dibujarLuces(c,arena,anim,t,festeja,x0,x1,y0,y1);
    }
    // Lemas de T3A en vallas independientes, legibles aun con el mapa espejado.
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
    mirar, dibujar, recibir,
    probar: cuidado((cual) => { if (Object.hasOwn(SONIDOS, cual)) sonar(cual); }),
    ajustar(n) {
      const v = { ...BASE, ...(n || {}) };
      aj = { arenaT3A: v.arenaT3A !== false, arenaEstilo:["arena","concreto","clasico"].includes(v.arenaEstilo)?v.arenaEstilo:"concreto", cacheCompacta:v.cacheCompacta===true, calidadArena:["alta","media","baja"].includes(v.calidadArena)?v.calidadArena:"alta", bengalasTribuna: v.bengalasTribuna !== false, lucesTribuna:v.lucesTribuna!==false,humoTribuna:v.humoTribuna!==false,chispasTribuna:v.chispasTribuna!==false,festejosTribuna:v.festejosTribuna!==false,recibimientoTribuna:v.recibimientoTribuna!==false,intensidadTribuna:["suave","equilibrada","intensa"].includes(v.intensidadTribuna)?v.intensidadTribuna:"equilibrada",colorBengalas:["calida","roja","blanca"].includes(v.colorBengalas)?v.colorBengalas:"calida", movimientoTribuna:v.movimientoTribuna!==false,fuegosBienvenida:v.fuegosBienvenida!==false,pirotecnia:v.pirotecnia!==false, estadio: ["no", "carteles", "todo"].includes(v.estadio) ? v.estadio : "no", estTexto: String(v.estTexto || "").slice(0, 40), sonPalo: v.sonPalo === true, sonGol: v.sonGol === true,
             sonSilbato: v.sonSilbato === true, sonTiros: v.sonTiros === true, sonVol: Number.isFinite(+v.sonVol) ? Math.min(1, Math.max(0, +v.sonVol)) : 0.5 };
      fallas = 0;
    },
    estado: () => ({ aj, efectos:{...ultimoAmbiente}, fallas, antes, gol, recibimiento, totalHinchas:arena?.totalHinchas||0, estilo:arena?.estilo, calidad:arena?.calidad, anchoTextura:arena?.l?.width||0, arquitectura:arena?.arquitectura,niveles:arena?.niveles, grupos:arena?.grupos||0, fotogramas:arena?.cuadros?.length||0, lanzadores:arena?.lanzadores?.length||0, exterior:!!arena?.ext }),
  };
  window.__RE.ajustar(window.__riverCapa);
}

module.exports = { estadioSala, ESTADIO_BASE };
