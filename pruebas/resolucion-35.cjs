"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm");
const leer=f=>fs.readFileSync(f,"utf8");
const perfil=require("../ajustes_perfil");
const main=leer("main.js"),pre=leer("preload-juego.js"),ui=leer("interfaz.html");
assert.deepEqual([...ui.matchAll(/data-escala="([^"]+)"/g)].map(m=>Number(m[1])),[1,.75,.5,.35,.25]);
const validacion=main.match(/if \(!\[1, 0\.75, 0\.5, 0\.35, 0\.25\]\.includes\(ajustes\.escala\)\) ajustes\.escala = 1;/)[0];
const guardar=pre.match(/function ponerEscala\(\) \{[\s\S]*?\n\}/)[0];
for(const escala of [1,.75,.5,.35,.25,.42]){
  const ajustes={escala},salida={};
  vm.runInNewContext(validacion,{ajustes});
  const esperada=escala===.42?1:escala;
  assert.equal(ajustes.escala,esperada);
  vm.runInNewContext(guardar+";ponerEscala();",{ajustes,localStorage:{setItem(k,v){salida[k]=v;}}});
  assert.equal(salida.resolution_scale,String(esperada));
  const p=perfil.limpiarApp({escala});
  if(escala!==.42)assert.equal(perfil.importar(perfil.exportar(p,{},"0.3.6")).app.escala,escala);
  else assert.equal(p.escala,undefined);
}
assert.equal(perfil.fabrica().video.app.escala,1);
assert(pre.includes("capa.escalaPreferida=[1,.75,.5,.35,.25]"));
assert(leer("replay-visual.js").includes("[1,.75,.5,.35,.25].includes(+v.escala)"));
assert(leer("centro_entrenamiento.js").includes("[1,.75,.5,.35,.25].includes(+ajVisual.escala)"));
console.log("OK: selector, persistencia, perfiles, entrenamiento y replays aceptan 35 %.");
