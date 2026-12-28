const assert=require("node:assert/strict"),fs=require("node:fs");
const {resolucionReplay,encuadreCine}=require("../repeticion");
assert.deepEqual(resolucionReplay(490,1,9/16),{w:980,h:551,bw:1470,bh:827});
for(const css of [120,320,490,1920,NaN]){
  for(const dpr of [1,1.25,2,4,NaN]){
    for(const proporcion of [.1,.3,9/16,.8,1,NaN]){
      const {w,h,bw,bh}=resolucionReplay(css,dpr,proporcion);
      assert(w>0&&h>0&&w<=1280&&h<=720&&bw<=1920&&bh<=1080);
      assert(bw>=w*1.48&&bh>=h*1.48);
      const corte=encuadreCine(bw,bh,bw/2,bh/2,.8);
      assert(corte.w>=w&&corte.h>=h);
      const sx=w/corte.w,sy=h/corte.h;
      assert(Math.abs((bw/2-corte.x)*sx-w/2)<.01);
      assert(Math.abs((bh/2-corte.y)*sy-h/2)<.01);
      const normal=resolucionReplay(css,dpr,proporcion,false);
      assert.equal(normal.w,normal.bw);assert.equal(normal.h,normal.bh);
    }
  }
}
const s=fs.readFileSync(require.resolve("../capa_sala"),"utf8"),p=fs.readFileSync(require.resolve("../parches_juego"),"utf8");
const r=s.slice(s.indexOf("async function repetir("),s.indexOf("// ---------- más cuadros"));
assert(r.includes("dibujarCuadro(lista[lista.length-1],bw,bh)"));
assert.equal((r.match(/dibujarCuadro\(/g)||[]).length,1);
assert(r.includes("g.drawImage(fondo,corte.x,corte.y,corte.w,corte.h,0,0,w,h)"));
assert(r.includes("g.drawImage(d.foto,px-r,py-r,r*2,r*2)"));
assert(!r.includes("drawImage(escena"));
assert(r.includes("const paso=1000/30"));
assert(s.includes("original.__t3aFotoHD,txt=original.__t3aTextoHD"));
assert(p.includes("(${resolucionReplay})"));
console.log("OK: resolución adaptativa, zoom sin reescalado ascendente del fondo, límites de memoria y composición directa de fichas.");
