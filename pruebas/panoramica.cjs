const assert=require("node:assert/strict"),fs=require("node:fs"),{encuadrePanoramico}=require("../capa_sala");
for(const [X,Y] of [[420,200],[600,270],[1000,650],[240,400],[2000,200],[80,40]]){
  for(const [w,h] of [[1920,1080],[1280,720],[2560,1080],[800,1200],[640,480]]){
    const p=encuadrePanoramico(w,h,X,Y,true),u=Math.max(12,Math.min(X,Y)*.12);
    assert(p.k>0);assert(p.x-(X+10.9*u)*p.k>=0&&p.x+(X+10.9*u)*p.k<=w);
    assert(p.y-(Y+10.9*u)*p.k>=0&&p.y+(Y+10.9*u)*p.k<=h);
    const n=encuadrePanoramico(w,h,X,Y,false);assert(n.k>=p.k);
    const ext=encuadrePanoramico(w,h,X,Y,true,X*3,Y*3);assert(ext.bx>=X*3&&ext.by>=Y*3);
  }
}
assert.equal(encuadrePanoramico(0,720,420,200),null);
const s=fs.readFileSync(require.resolve("../capa_sala"),"utf8"),p=fs.readFileSync(require.resolve("../parches_juego"),"utf8"),pre=fs.readFileSync(require.resolve("../preload-juego"),"utf8");
assert(s.includes('panorama=e.key==="9"'));assert(s.includes('n?.isContentEditable'));assert(/panorama=false;panoramaZoom=1;\s+if\(aplicarZoom/.test(s), 'La rueda debe salir de la panoramica antes de cambiar el zoom');
assert(s.includes('setTransform(dadoVuelta?-k:k'));assert(p.includes("(${encuadrePanoramico})"));assert(pre.includes("camaraPanoramica"));
console.log("OK: encuadre de cancha y tribunas para seis proporciones de mapa y cinco tamaños de pantalla; teclado y salida al zoom nativo.");

const ciudad=encuadrePanoramico(1920,1080,420,200,true,420,200,true),sinCiudad=encuadrePanoramico(1920,1080,420,200,true);assert(ciudad.k<sinCiudad.k);

assert(s.includes("NumpadAdd")&&s.includes("NumpadSubtract")&&s.includes("p.k*panoramaZoom"));
const ce=fs.readFileSync(require.resolve("../centro_entrenamiento"),"utf8");assert(ce.includes("camara===9")&&ce.includes("zoomManual")&&ce.includes("NumpadAdd"));
