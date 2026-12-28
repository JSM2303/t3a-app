const assert=require("node:assert/strict"),{tiempoCine,encuadreCine}=require("../repeticion");
let f=tiempoCine(0,5000);assert.equal(f.instante,0);assert(f.total>6000&&f.total<6600);
assert.equal(tiempoCine(3200,5000).instante,3200);
assert.equal(tiempoCine(4200,5000).instante,3750);
assert.equal(tiempoCine(10000,5000).instante,5000);
assert.equal(tiempoCine(4000,5000,false).instante,4000);
assert.equal(tiempoCine(0,5000,false).total,5000);
let p=null;
for(let i=0;i<=100;i++){
  p=encuadreCine(560,315,i%2?-90:800,i%2?400:-100,i/100,p);
  assert(p.x>=0&&p.y>=0&&p.x+p.w<=560+.00001&&p.y+p.h<=315+.00001);
  assert(p.zoom>=1&&p.zoom<=1.48+.001);
  assert(Math.abs(p.w/p.h-560/315)<.0001);
}
p=encuadreCine(560,315,280,157.5,.7);const q=encuadreCine(560,315,560,315,.72,p);
assert(q.cx>p.cx&&q.cx<560);assert(q.x>=p.x);
assert.equal(encuadreCine(560,315,NaN,NaN,0).zoom,1);
const fs=require("fs"),s=fs.readFileSync(require.resolve("../capa_sala"),"utf8"),pre=fs.readFileSync(require.resolve("../preload-juego"),"utf8");
assert(s.includes("matrizAparte=c.getTransform()"));assert(s.includes("navigator.scheduling?.isInputPending?.()"));assert(s.includes("cineActivo=false"));
assert(pre.includes("prefers-reduced-motion"));assert(pre.includes("cancelarRepeticion"));assert(pre.includes("capaRepite"));
console.log("OK: tiempo lento 0,55×, zoom suave, encuadre acotado, protección de entrada y cierre del replay.");
