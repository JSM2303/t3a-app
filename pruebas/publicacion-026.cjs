"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),{presentar,presentarPublico}=require("../monitor");
const pkg=require("../package.json"),lock=require("../package-lock.json");
assert.equal(pkg.version,"0.3.2");assert.equal(lock.version,pkg.version);assert.equal(lock.packages[""].version,pkg.version);
for(const n of ["T3A-Visor-D3D11.exe","T3A-Presentador-D3D11.exe"])assert(pkg.build.extraResources.some(x=>x.from.endsWith(n)&&x.to==="t3a-native/"+n));
// Git puede entregar CRLF en Windows y LF en otros sistemas. Normalizar sólo el texto de verificación.
const leerTexto=f=>fs.readFileSync(f,"utf8").replace(/\r\n/g,"\n");
const main=leerTexto("main.js"),html=leerTexto("interfaz.html");
assert(main.includes("else if(ab.raw)rawMonitor.abrir(true);\n  acomodar();"));assert(main.includes("soloRaw:true,interval:250"));
assert(main.includes("Object.assign(ajustes,cambios, RENDIMIENTO_FIJO)")||main.includes("Object.assign(ajustes, cambios, RENDIMIENTO_FIJO)"));
assert(main.includes("cacheCancha:true,cacheEstadio:true,franjasCercanas:false,materialCercanoOrigen:true,cacheArcosCercanos:false,medirDibujo:false"));
const oculto=html.slice(html.indexOf('<div id="t3aHerramientasInternas"'),html.indexOf('<script src="buscar_ajustes.js">'));
assert(oculto.includes("hidden aria-hidden=\"true\" inert style=\"display:none!important\""));
for(const id of ["t3aPresentAbrir","t3aRawPrioridad","t3aVisorAbrir","optCacheCancha","optCacheEstadio","optFranjasCercanas","optMaterialCercanoOrigen","optCacheArcosCercanos","optMedirDibujo"]){
 assert(oculto.includes('id="'+id+'"'));assert(!html.slice(0,html.indexOf('<div id="t3aHerramientasInternas"')).includes('id="'+id+'"'));
}
const d={fps:{actual:588,min:500,promedio:570,max:610,n:60}},s={rawT3A:{activo:true,rawOk:true,raw:25}};
const interno=presentar(d,s),publico=presentarPublico(d,s);
assert(interno.rendimiento.some(([k])=>k==="Arcos cercanos unidos"));
assert(!publico.rendimiento.some(([k])=>k==="Arcos cercanos unidos"));
assert(publico.rendimiento.some(([k,v])=>k==="FPS dibujados (partido)"&&v==="588"));
assert(publico.rendimiento.some(([k,v])=>k==="Raw Input Windows"&&v.includes("25")));
assert.deepEqual(publico.conexion,interno.conexion);
for(const workflow of ["armar.yml","native-preview.yml"]){const y=fs.readFileSync(".github/workflows/"+workflow,"utf8");assert(y.includes("cmake --build native/build --config Release"));assert(y.includes("npm run armar"));}
assert(!require("../native/electron-builder-nativo.cjs").portable.artifactName.includes("Alpha"));
console.log("OK: perfil fijo de publicación, herramientas ocultas fuera del buscador, monitor público, arranque Raw Input, versión, instalador y binarios nativos.");

assert(require("../novedades").obtenerNovedades("0.2.7").cambios.some(x=>x[0]==="Césped"));
const preview=leerTexto(".github/workflows/native-preview.yml");
assert(preview.includes("Compilar T3A 0.3.2 (sin publicar)")&&preview.includes("T3A-0.3.2-Instalador"));
