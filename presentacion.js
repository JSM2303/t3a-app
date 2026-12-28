// Capa de presentación original de T3A. Sólo usa el lienzo; no crea discos ni modifica el mapa.
// Se inyecta como función autocontenida en el dibujador de Haxball.
function presentacionSala(N) {
  "use strict";
  if (window.__TP) return;
  let aj = {}, estadio = null, medidas = null, principal = null, marcador = null, partida = null, victoria = false, gol = -Infinity, equipoGol = null, impactoY = null;
  let desactivada = false, texturaSombra = null, texturaRelieve = null;
  const texto = new WeakMap();
  const originalTexto = CanvasRenderingContext2D.prototype.fillText, originalImagen = CanvasRenderingContext2D.prototype.drawImage;
  function tipoTexto(valor) {
    const t = String(valor).trim().toLowerCase().replace(/[¡!]/g, "");
    if (/^(red is|red wins|red team wins|red team won|el red ha|el rojo ha|o vermelho é|kırmızı takım)$/.test(t)) return { tipo: "victoria", equipo: "rojo" };
    if (/^(blue is|blue wins|blue team wins|blue team won|el azul ha|o azul é|mavi takım)$/.test(t)) return { tipo: "victoria", equipo: "azul" };
    if (/^(victorious|ganado|vitorioso|kazandı)$/.test(t)) return { tipo: "victoria" };
    if (/^(red|blue|scores|red scores|blue scores|punto para el|marca|gol attı|pontuações|azuis)$/.test(t)) return { tipo: "gol" };
    return null;
  }
  // El juego prepara sus textos en lienzos pequeños y sólo los dibuja al ocurrir el evento.
  // Etiquetamos esas imágenes; no inferimos una victoria al detener manualmente la sala.
  CanvasRenderingContext2D.prototype.fillText = function (valor, ...resto) {
    if (parseFloat(/([\d.]+)px/.exec(this.font)?.[1]) >= 40 && this.canvas !== principal) {
      const tipo = tipoTexto(valor);
      if (tipo) texto.set(this.canvas, tipo);
    }
    return originalTexto.call(this, valor, ...resto);
  };
  CanvasRenderingContext2D.prototype.drawImage = function (imagen, ...resto) {
    try {
      const t = texto.get(imagen);
      if (t && this.canvas === principal && principal.isConnected && !desactivada && aj.festejoVisual && document.querySelector(".game-view")) {
        if (t?.tipo === "gol" && aj.golVisual && performance.now() - gol < 3300) return;
        if (t?.tipo === "victoria" && aj.victoriaVisual !== false) {
          const datos = ["red-score","blue-score"].map(k=>document.querySelector('[data-hook="'+k+'"]')?.textContent?.trim());
          const m = marcador || (datos.every(v=>/^\d+$/.test(v||"")) ? {rojo:Number(datos[0]),azul:Number(datos[1])}:null);
          const equipo = m && m.rojo !== m.azul ? (m.rojo > m.azul ? "rojo" : "azul") : null;
          if (equipo && (!t.equipo || t.equipo === equipo)) {
            if (!victoria) {
              victoria = true;
              window.dispatchEvent(new CustomEvent("t3a-victoria", { detail: JSON.stringify({ equipo, ...m }) }));
            }
            return;
          }
        }
      }
    } catch { /* el mensaje original sigue disponible */ }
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
  function observar(s) {
    const j = s[N.juego];
    if (!j) { partida = null; return; }
    if (!partida) { partida = true; victoria = false; marcador = null; gol = -Infinity; }
    if (!N.golesRojo || !N.golesAzul) return;
    const m = { rojo: Number(j[N.golesRojo]), azul: Number(j[N.golesAzul]) };
    if (!Number.isInteger(m.rojo) || !Number.isInteger(m.azul) || m.rojo < 0 || m.azul < 0) return;
    if (marcador) {
      if (m.rojo < marcador.rojo || m.azul < marcador.azul) { victoria = false; gol = -Infinity; }
      else if (m.rojo === marcador.rojo + 1 && m.azul === marcador.azul) marcarGol("rojo",j[N.fisica]?.[N.discos]?.[0]?.[N.pos]?.y);
      else if (m.azul === marcador.azul + 1 && m.rojo === marcador.rojo) marcarGol("azul",j[N.fisica]?.[N.discos]?.[0]?.[N.pos]?.y);
    }
    marcador = m;
  }
  const acotar = (v, a, b) => Math.max(a, Math.min(b, v));
  function geometria(s) {
    const j = s[N.juego], e = j[N.estadio];
    if (e === estadio && medidas) return medidas;
    const X = Number(e[N.limiteX]), Y = Number(e[N.limiteY]);
    if (!(X > 0 && Y > 0)) return null;
    let arcos = [], ancho = X, alto = Y;
    if (N.exportar) try {
      const mapa = JSON.parse(e[N.exportar]());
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
      const p=postes.find(p=>Math.abs(p.x-a.x)<18 && Math.abs(p.y-a.y0)<5);
      if(p) a.x=p.x;
      a.prof=acotar(Math.abs(a.y1-a.y0)*.19,12,60);
      a.prof=Math.min(a.prof, Math.max(10,X-Math.abs(a.x)));
    }
    estadio=e; medidas={X,Y,ancho,alto,arcos}; return medidas;
  }
  // Malla anclada en las cuatro esquinas, con profundidad y deformación local del tejido.
  function red(c,a,onda) {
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
    c.strokeStyle="rgba(12,15,19,.55)";c.lineWidth=acotar(h/55,2,4);c.stroke();
    c.strokeStyle="rgba(245,249,252,.86)";c.lineWidth=acotar(h/80,1.4,3);c.stroke();
    c.restore();
  }
  // Una textura pequeña reutilizada: sombras suaves sin filtros sobre el piso.
  function sombra(c,x,y,r,intensidad=1) {
    if (!aj.sombraFichas || !Number.isFinite(x) || !Number.isFinite(y) || !(r>0 && r<200)) return;
    if (!texturaSombra) {
      const l=document.createElement("canvas"); l.width=l.height=64;
      const g=l.getContext("2d"), q=g.createRadialGradient(32,32,10,32,32,32);
      q.addColorStop(0,"rgba(0,0,0,.65)"); q.addColorStop(.40,"rgba(0,0,0,.52)");
      q.addColorStop(.72,"rgba(0,0,0,.25)"); q.addColorStop(1,"rgba(0,0,0,0)");
      g.fillStyle=q; g.fillRect(0,0,64,64); texturaSombra=l;
    }
    c.save(); c.globalAlpha*=intensidad;
    // Mantener la luz del mismo lado de la pantalla incluso con la cancha espejada.
    const signo=c.getTransform().a<0?-1:1;
    c.drawImage(texturaSombra,x+signo*r*.34-r*1.48,y+r*.39-r*1.27,r*2.96,r*2.54);
    c.restore();
  }
  function sombrasJugadores(c,s) {
    if(!aj.sombraFichas)return;
    const juego=s[N.juego], ids=new Set();
    const pelota=juego?.[N.fisica]?.[N.discos]?.[0];
    if(pelota && pelota[N.pos]){
      const p=pelota[N.pos]; sombra(c,p.x,p.y,pelota[N.radio],.80); ids.add(pelota);
    }
    for(const jugador of s[N.jugadores]||[]){
      const d=jugador[N.disco]; if(!d||ids.has(d)||!d[N.pos])continue; ids.add(d);
      const p=d[N.pos]; sombra(c,p.x,p.y,d[N.radio]);
    }
  }
  // Capa óptica original, semitransparente: las camisetas, números y avatares de la sala siguen visibles.
  function relieve(c,x,y,r,intensidad) {
    if(!Number.isFinite(x)||!Number.isFinite(y)||!(r>0&&r<200))return;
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
    c.save();c.globalAlpha*=intensidad;c.translate(x,y);
    if(c.getTransform().a<0)c.scale(-1,1);
    c.drawImage(texturaRelieve,-r,-r,r*2,r*2);c.restore();
  }
  function arriba(c,s) {
    if(desactivada||!aj.relieveFichas)return;
    try{
      const juego=s[N.juego], pelota=juego?.[N.fisica]?.[N.discos]?.[0], vistos=new Set();
      if(pelota?.[N.pos]){const p=pelota[N.pos];relieve(c,p.x,p.y,pelota[N.radio],.8);vistos.add(pelota);}
      for(const j of s[N.jugadores]||[]){
        const d=j[N.disco];if(!d?.[N.pos]||vistos.has(d))continue;vistos.add(d);
        const p=d[N.pos];relieve(c,p.x,p.y,d[N.radio],1);
      }
    }catch(e){console.warn("T3A: relieve desactivado",e);aj.relieveFichas=false;}
  }
  function persona(c,x,y,r,signo,camara,tono) {
    sombra(c,x,y,r,.9);
    c.save();c.translate(x,y);
    c.fillStyle=tono;c.strokeStyle="#151820";c.lineWidth=r*.14;c.beginPath();c.ellipse(0,0,r,r*.77,0,0,7);c.fill();c.stroke();
    c.fillStyle="#a1a8b0";c.beginPath();c.arc(-signo*r*.42,-r*.18,r*.45,0,7);c.fill();c.stroke();
    if(camara){c.fillStyle="#202632";c.fillRect(-signo*r*.85-r*.26,-r*.36,r*.52,r*.72);c.fillStyle="#bad5e5";c.fillRect(-signo*r*1.22-r*.13,-r*.22,r*.26,r*.44);}
    c.restore();
  }
  function dibujar(c,s) {
    if (desactivada || (!aj.sombraFichas && !aj.redT3A && !aj.genteT3A)) return;
    c.save();
    try {
      if(!aj.redT3A&&!aj.genteT3A){sombrasJugadores(c,s);return;}
      const m=geometria(s); if(!m){sombrasJugadores(c,s);return;}
      const t=performance.now()-gol, entrada=acotar(t/500,0,1), salida=acotar((3500-t)/700,0,1), anim= t>=0&&t<3500 ? Math.min(entrada,salida):0;
      for(const a of m.arcos){
        const signo=Math.sign(a.x), recibe=equipoGol==="rojo"?signo>0:equipoGol==="azul"?signo<0:false;
        const onda=recibe&&t>=0&&t<1200 ? a.prof*.39*Math.sin(t/82)*Math.exp(-t/520):0;
        if(aj.redT3A)red(c,a,onda);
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
  function marcarPrincipal(c) { principal=c.canvas; }
  window.__TP={ ajustar(v){aj={...v};desactivada=false;}, observar,dibujar,arriba,principal:marcarPrincipal,gol:marcarGol, estado:()=>({marcador,victoria,gol,desactivada}) };
}
module.exports = { presentacionSala };
