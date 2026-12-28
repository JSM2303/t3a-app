// El estadio alrededor de la cancha de las salas (carteles LED y tribunas) y los sonidos de cancha (palo, red, silbato, grito
// de gol, tres tiros). `estadioSala` viaja como texto adentro de game-min.js, igual que la capa: no puede usar nada de afuera.
// Mira y dibuja: no toca la física ni lo que se manda. La arena visual se puede apagar; los sonidos están desactivados de fábrica. Si falla 3 veces se apaga solo.
// Los sonidos se hacen en el momento con osciladores y ruido: la app no trae ninguna grabación.

const ESTADIO_BASE = { arenaT3A: true, estadio: "no", estTexto: "", sonPalo: false, sonGol: false, sonSilbato: false, sonTiros: false, sonVol: 0.5 };

function estadioSala(N, BASE) {
  "use strict";
  if (window.__RE) return;
  let aj = { ...BASE }, fallas = 0;
  const LEMA = "T3A   •   DALE T3A   •   ";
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
  let antes = null, pel = null, ultimoPalo = 0, gol = 0;
  const mirar = cuidado((s, yo) => {
    const j = s[N.juego], ahora = performance.now();
    if (j == null) {
      if (antes && antes.t > 30 && aj.sonSilbato) sonar("silbato", [0.3, 0.3, 0.9]);  // se terminó: tres pitazos
      antes = pel = null; return;
    }
    if (N.tiempo && N.golesRojo) {
      const n = { t: j[N.tiempo] | 0, r: j[N.golesRojo] | 0, a: j[N.golesAzul] | 0 };
      if (n.t < 2 && (!antes || antes.t > n.t + 3)) { if (aj.sonTiros) sonar("tiros"); if (aj.sonSilbato) sonar("silbato", [0.45]); }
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
  // Arena T3A: dos anillos de tribunas facetados, pasillos y sectores de local/visita.
  // La imagen se fabrica una sola vez por tamaño del mapa; la abertura central es transparente.
  function armarArena(m) {
    const X=m.X,Y=m.Y,u=Math.max(12,Math.min(X,Y)*.12), A=X+u*4.6,B=Y+u*4.6;
    const l=document.createElement("canvas"), k=Math.min(2,2240/(2*Math.max(A,B)));
    l.width=Math.ceil(A*2*k);l.height=Math.ceil(B*2*k);
    const g=l.getContext("2d");g.scale(k,k);g.translate(A,B);
    let semilla=90417;const rnd=()=>((semilla=semilla*16807%2147483647)/2147483647);
    function oct(x,y,ch){
      g.moveTo(-x+ch,-y);g.lineTo(x-ch,-y);g.lineTo(x,-y+ch);g.lineTo(x,y-ch);
      g.lineTo(x-ch,y);g.lineTo(-x+ch,y);g.lineTo(-x,y-ch);g.lineTo(-x,-y+ch);g.closePath();
    }
    function ring(ext,int,color){
      g.beginPath();oct(X+u*ext,Y+u*ext,u*ext*.73);oct(X+u*int,Y+u*int,Math.max(0,u*int*.65));
      g.fillStyle=color;g.fill("evenodd");
    }
    ring(4.5,.52,"#0d131b");
    ring(4.42,4.15,"#414953");
    ring(4.12,2.85,"#323a46");
    ring(2.76,2.40,"#101721");
    ring(2.37,1.10,"#414a54");
    ring(1.06,.74,"#171d26");
    // Los espectadores son puntos de asiento pequeños y originales con pasillos en cada sector.
    const paso=u*.24, radio=paso*.33, grupos=["#c83546","#e0555b","#8d2030","#e4e1d8","#222b36"], visita=["#326b9e","#518dbc","#244e7b","#c3d5dd","#25313d"];
    for(const [min,max] of [[1.15,2.33],[2.90,4.09]]){
      g.save();g.beginPath();oct(X+u*max,Y+u*max,u*max*.73);oct(X+u*min,Y+u*min,u*min*.65);g.clip("evenodd");
      for(let y=-Y-u*max+paso/2;y<Y+u*max;y+=paso){
        for(let x=-X-u*max+paso/2;x<X+u*max;x+=paso){
          if(Math.abs(x)<X+u*min-paso&&Math.abs(y)<Y+u*min-paso)continue;
          if((Math.abs(x+X+u*max)%(paso*15)<paso*.8&&Math.abs(y)>Y)||(Math.abs(y+Y+u*max)%(paso*11)<paso*.8&&Math.abs(x)>X))continue;
          if(Math.abs(x)<paso*1.5 || rnd()<.075)continue;
          const pal=x<0?grupos:visita, col=pal[Math.floor(rnd()*pal.length)];
          g.fillStyle="rgba(5,8,12,.66)";g.beginPath();g.arc(x+radio*.20,y+radio*.25,radio*1.15,0,7);g.fill();
          g.fillStyle=col;g.beginPath();g.arc(x,y,radio*(.85+rnd()*.20),0,7);g.fill();
        }
      }
      g.restore();
    }
    // Barandas sobrias y separaciones entre niveles.
    for(const q of [.75,1.10,2.40,2.80,4.15,4.43]){
      g.beginPath();oct(X+u*q,Y+u*q,u*q*.73);g.strokeStyle=q===.75?"#c2cbd1":"#7d8790";g.globalAlpha=q===.75?.48:.30;g.lineWidth=u*.035;g.stroke();
    }g.globalAlpha=1;
    // Pasillo oscuro interior y focos ambientales fijos, fuera de la superficie de juego.
    for(const sy of [-1,1])for(const sx of [-1,1]){
      const x=sx*(X+u*2.35),y=sy*(Y+u*3.75),r=u*.65;
      const q=g.createRadialGradient(x,y,0,x,y,r);q.addColorStop(0,"rgba(233,242,250,.56)");q.addColorStop(.16,"rgba(224,239,255,.2)");q.addColorStop(1,"rgba(224,239,255,0)");
      g.fillStyle=q;g.fillRect(x-r,y-r,r*2,r*2);
    }
    return {l,A,B,u,X,Y};
  }
  function dibujarArena(c,m,t,festeja){
    const inv=c.getTransform().inverse(),a=inv.transformPoint({x:0,y:0}),b=inv.transformPoint({x:c.canvas.width,y:c.canvas.height});
    if(Math.min(a.x,b.x)>=-m.X&&Math.max(a.x,b.x)<=m.X&&Math.min(a.y,b.y)>=-m.Y&&Math.max(a.y,b.y)<=m.Y)return;
    if(!arena||arena.X!==m.X||arena.Y!==m.Y)arena=armarArena(m);
    const {l,A,B,u}=arena;
    c.drawImage(l,-A,-B,A*2,B*2);
    // Lemas de T3A en vallas independientes, legibles aun con el mapa espejado.
    const espejo=c.getTransform().a<0, h=u*.30, separa=u*.68;
    const texto=aj.estTexto||"TR3S AGUJAS", palabras=festeja?["¡GOL!","T3A", "¡GOL!"]:["T3A",texto,"VAMOS AGUJAS"];
    for(const [x,y,ang,largo] of [[-m.X,-m.Y-separa,0,m.X*2],[-m.X,m.Y+separa,0,m.X*2],[-m.X-separa,m.Y,-Math.PI/2,m.Y*2],[m.X+separa,-m.Y,Math.PI/2,m.Y*2]]){
      c.save();c.translate(x,y);c.rotate(ang);if(espejo){c.translate(largo,0);c.scale(-1,1);}
      const n=Math.max(1,Math.round(largo/(u*3.2))), w=largo/n;
      for(let i=0;i<n;i++){
        c.fillStyle=i%3===1?(festeja?"#d33b42":"#a62436"):"#182331";c.fillRect(i*w+u*.045,-h/2,w-u*.09,h);
        c.fillStyle="rgba(255,255,255,.17)";c.fillRect(i*w+u*.045,-h/2,w-u*.09,u*.035);
        c.fillStyle="#f2f2ee";c.font=`800 ${u*.18}px "Segoe UI",Arial,sans-serif`;c.textAlign="center";c.textBaseline="middle";c.fillText(palabras[i%palabras.length],i*w+w/2,0,w-u*.18);
      }
      c.restore();
    }
  }
  const dibujar = cuidado((c, s) => {
    if (!aj.arenaT3A && aj.estadio === "no") return;
    const m = medir(s[N.juego][N.estadio]), t = performance.now(), hace = t - gol, festeja = gol && hace < 4500;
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
      if (festeja && Math.floor(hace / 180) % 2) { c.fillStyle = "#f5f5f5"; c.fillRect(0, 0, largo, h); c.fillStyle = "#9a0f16"; c.font = '800 15px "River Barlow","Barlow Condensed",Impact,sans-serif'; c.textBaseline = "middle"; c.textAlign = "left"; for (let q = 8; q < largo; q += 74) c.fillText("¡GOOOL!", q, h / 2 + 1); }
      else for (let q = -corre; q < largo; q += cinta.w) c.drawImage(cinta.lienzo, q, 0, cinta.w + 0.3, h);
      c.restore();
    }
    c.restore();
  });

  window.__RE = {
    mirar, dibujar,
    probar: cuidado((cual) => { if (Object.hasOwn(SONIDOS, cual)) sonar(cual); }),
    ajustar(n) {
      const v = { ...BASE, ...(n || {}) };
      aj = { arenaT3A: v.arenaT3A !== false, estadio: ["no", "carteles", "todo"].includes(v.estadio) ? v.estadio : "no", estTexto: String(v.estTexto || "").slice(0, 40), sonPalo: v.sonPalo === true, sonGol: v.sonGol === true,
             sonSilbato: v.sonSilbato === true, sonTiros: v.sonTiros === true, sonVol: Number.isFinite(+v.sonVol) ? Math.min(1, Math.max(0, +v.sonVol)) : 0.5 };
      fallas = 0;
    },
    estado: () => ({ aj, fallas, antes, gol }),
  };
  window.__RE.ajustar(window.__riverCapa);
}

module.exports = { estadioSala, ESTADIO_BASE };
