// Las camisetas que ves vos: cambian el dibujo de los jugadores en tu pantalla, no en la sala.
// Una camiseta = {n: nombre, a: ángulo de las franjas (0-359), t: color de la letra, c: de 1 a 3 colores}, igual que el /colors de Haxball.
(function (raiz) {
  "use strict";
  const PRESETS = [
    { n: "T3A crema", a: 60, t: "#1a1a1a", c: ["#efe5d6", "#a54131"] },
    { n: "T3A negra", a: 60, t: "#f2e9df", c: ["#0e0e0e", "#7f2b22"] },
    { n: "T3A oscura", a: 60, t: "#f3ebdd", c: ["#121212", "#3a2a24"] },
    { n: "T3A azul", a: 60, t: "#d1b59f", c: ["#2e100c", "#36120e", "#36120e"] },
  ];
  const BASE = { para: "lados", rojo: PRESETS[0], azul: PRESETS[3], mias: [] };
  const HEX = /^#[0-9a-f]{6}$/i, copia = (x) => JSON.parse(JSON.stringify(x));
  function camiseta(x) {
    if (!x || typeof x !== "object" || !Array.isArray(x.c)) return null;
    const c = x.c.filter((k) => HEX.test(k)).slice(0, 3).map((k) => k.toLowerCase());
    if (!c.length) return null;
    const a = Math.round(Number(x.a)) || 0;
    return { n: String(x.n ?? "").replace(/\s+/g, " ").trim().slice(0, 24) || "Sin nombre", a: ((a % 360) + 360) % 360, t: HEX.test(x.t) ? x.t.toLowerCase() : "#ffffff", c };
  }
  function limpiar(v) {
    v = v && typeof v === "object" ? { ...v } : {};
    for (const l of ["rojo", "azul"]) if (v[l] && ["Banda roja", "Rojo"].includes(v[l].n)) delete v[l];  // T3A: las de antes
    return { para: ["no", "lados", "mio"].includes(v.para) ? v.para : BASE.para, rojo: camiseta(v.rojo) || copia(BASE.rojo), azul: camiseta(v.azul) || copia(BASE.azul),
             mias: (Array.isArray(v.mias) ? v.mias : []).map(camiseta).filter(Boolean).slice(0, 60) };
  }
  const igual = (a, b) => a.a === b.a && a.t === b.t && a.c.join() === b.c.join();
  // «/colors red 60 FFFFFF E30613 FFFFFF E30613»: equipo, ángulo, letra y de 1 a 3 colores (el equipo puede faltar)
  function dePegado(texto) {
    const m = String(texto || "").trim().match(/^(?:\/colors\s+)?(?:(red|blue)\s+)?(-?\d{1,3})\s+((?:#?[0-9a-f]{6}(?:\s+|$)){2,4})$/i);
    if (!m) return null;
    const [t, ...c] = m[3].trim().split(/\s+/).map((k) => "#" + k.replace("#", ""));
    return { ...camiseta({ n: "Pegada", a: Number(m[2]), t, c }), equipo: m[1] ? (m[1].toLowerCase() === "red" ? "rojo" : "azul") : null };
  }
  const aComando = (k, equipo) => `/colors ${equipo === "azul" ? "blue" : "red"} ${k.a} ${[k.t, ...k.c].map((x) => x.slice(1).toUpperCase()).join(" ")}`;
  // lo que necesita la capa de la cancha: números como los de Haxball (el ángulo va de 0 a 255)
  function paraCapa(v) {
    const l = limpiar(v), num = (k) => ({ a: Math.round((k.a * 256) / 360) & 255, t: parseInt(k.t.slice(1), 16), c: k.c.map((x) => parseInt(x.slice(1), 16)) });
    return l.para === "no" ? null : { para: l.para, rojo: num(l.rojo), azul: num(l.azul) };
  }
  // el mismo dibujo que hace Haxball en cada jugador
  function dibujar(g, k, tam, letra) {
    g.save(); g.clearRect(0, 0, tam, tam); g.scale(tam / 64, tam / 64);
    g.beginPath(); g.arc(32, 32, 29, 0, 7); g.closePath(); g.save(); g.clip(); g.translate(32, 32); g.rotate((k.a * Math.PI) / 180);
    const d = 64 / k.c.length; k.c.forEach((x, i) => { g.fillStyle = x; g.fillRect(-32 + i * d, -32, d + 4, 64); });
    g.restore(); g.lineWidth = 4; g.strokeStyle = "#000"; g.stroke();
    g.fillStyle = k.t; g.textAlign = "center"; g.textBaseline = "alphabetic"; g.font = "900 28px 'Arial Black','Arial Bold',Gadget,sans-serif"; g.fillText(letra, 32, 42);
    g.restore();
  }
  // Vista estática HD del menú: la representación /colors y el dibujo del partido no cambian.
  function dibujarFichaHD(g, k, tam, letra) {
    k = camiseta(k);
    if (!k) return;
    const circulo = (x, y, r) => { g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.closePath(); };
    const grad = (x0, y0, r0, x1, y1, r1, stops) => {
      const v = g.createRadialGradient(x0, y0, r0, x1, y1, r1);
      for (const [p, c] of stops) v.addColorStop(p, c);
      return v;
    };
    g.save();
    g.clearRect(0, 0, tam, tam);
    g.scale(tam / 64, tam / 64);
    // Base, canto biselado y borde fino con luz desde arriba.
    circulo(32, 34, 29);
    g.fillStyle = "#100a0a"; g.fill();
    circulo(32, 31, 29);
    g.fillStyle = grad(21, 10, 3, 32, 31, 35, [[0,"#e9d1a6"],[.47,"#8b6a53"],[.77,"#34201b"],[1,"#0f0808"]]);
    g.fill();
    circulo(32, 31, 27.3); g.fillStyle = "#130d0d"; g.fill();
    g.save();
    circulo(32, 31, 26); g.clip();
    g.save(); g.translate(32, 31); g.rotate(k.a * Math.PI / 180);
    const ancho = 64 / k.c.length;
    k.c.forEach((c, i) => { g.fillStyle = c; g.fillRect(-32 + i * ancho, -32, ancho + 0.08, 64); });
    g.restore();
    // Sombreado sobre los colores elegidos, como una ficha de esmalte en relieve.
    g.fillStyle = grad(20, 13, 0, 32, 31, 30, [[0,"rgba(255,247,222,.30)"],[.42,"rgba(255,255,255,.07)"],[.72,"rgba(0,0,0,.07)"],[1,"rgba(0,0,0,.47)"]]);
    g.fillRect(0, 0, 64, 64);
    // Un área central de 35 × 18 es totalmente interior al círculo:
    // se mide el texto antes de dibujar y se ajusta sin deformarlo.
    const texto = String(letra ?? "");
    let talla = 19;
    g.textAlign = "center"; g.textBaseline = "middle";
    const fuente = () => { g.font = "900 " + talla + "px Arial, sans-serif"; };
    fuente();
    for (let i = 0; i < 3; i++) {
      const m = g.measureText(texto);
      const alto = (m.actualBoundingBoxAscent || talla * .67) + (m.actualBoundingBoxDescent || talla * .18);
      const escala = Math.min(1, 35 / Math.max(1, m.width, (m.actualBoundingBoxLeft || 0) + (m.actualBoundingBoxRight || 0)), 17 / Math.max(1, alto));
      if (escala >= .999) break;
      talla *= escala; fuente();
    }
    g.shadowColor = "rgba(0,0,0,.45)"; g.shadowBlur = 1; g.shadowOffsetY = .65;
    g.fillStyle = k.t; g.fillText(texto, 32, 32, 35);
    g.shadowBlur = 0; g.shadowOffsetY = 0;
    g.restore();
    circulo(32, 31, 26.1);
    g.lineWidth = .65; g.strokeStyle = "rgba(255,224,184,.36)"; g.stroke();
    g.restore();
  }
  const degrade = (k) => (k.c.length === 1 ? k.c[0] : `linear-gradient(${k.a + 90}deg,${k.c.map((x, i) => `${x} ${(i * 100) / k.c.length}% ${((i + 1) * 100) / k.c.length}%`).join(",")})`);
  const todo = { PRESETS, BASE, camiseta, limpiar, igual, dePegado, aComando, paraCapa, dibujar, dibujarFichaHD, degrade };
  if (typeof module !== "undefined" && module.exports) module.exports = todo; else raiz.Camisetas = todo;
})(typeof self !== "undefined" ? self : this);
