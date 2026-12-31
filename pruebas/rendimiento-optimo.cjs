const assert=require("node:assert/strict"),{recomendarRendimiento}=require("../monitor");
const base={segundos:30,teclas:35,fps:400,fpsP10:380,p95:2,max:4};
const a={...base,modo:"d3d11"},b={...base,modo:"d3d11on12",fps:900,p95:2.5,max:5},c={...base,modo:"vulkan",fps:1100,p95:10,max:20},d={...base,fps:1300,p95:2,max:40};
assert.equal(recomendarRendimiento([a,b,c,d]),b);
assert.equal(recomendarRendimiento([{...b,teclas:5},{...a,segundos:10}]),null);
assert.equal(recomendarRendimiento([a,{...b,p95:NaN}]),a);
console.log("OK: prioriza poca espera de entrada y luego FPS; descarta picos y muestras insuficientes.");
