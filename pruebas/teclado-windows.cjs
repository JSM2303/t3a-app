"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),os=require("node:os"),path=require("node:path");
const {crearTeclado,perfil}=require("../teclado-windows.cjs");
const anterior={flags:126,wait:1000,delay:1000,repeat:500,bounce:0};
const campos=["flags","wait","delay","repeat","bounce"];
const tmp=fs.mkdtempSync(path.join(os.tmpdir(),"t3a-teclado-"));
const archivo=path.join(tmp,"respaldo.json");
let actual={...anterior},llamadas=[],fallar=0;
function api(exe,args,opts){
  assert.equal(exe,"test.exe");assert.equal(opts.shell,false);assert.equal(opts.timeout,3000);
  llamadas.push(args);
  if(args[0]==="set"){
    assert(fs.existsSync(archivo),"El respaldo debe existir antes de modificar Windows");
    actual=Object.fromEntries(campos.map((k,i)=>[k,Number(args[i+1])]));
    if(fallar>0){fallar--;throw Error("Error simulado tras aplicar");}
  }
  return JSON.stringify(actual);
}
const crear=(habilitado=()=>true)=>crearTeclado({ruta:()=>"test.exe",archivo,ejecutar:api,habilitado});
try{
  let t=crear();
  assert.equal(llamadas.length,0,"No debe ejecutar nada al iniciar");
  assert.equal(t.cerrar().ok,true);assert.equal(llamadas.length,0);
  assert.equal(crear(()=>false).estado().ok,false);assert.equal(crear(()=>false).activar(150,30).ok,false);assert.equal(llamadas.length,0);
  assert.equal(t.estado().respaldo,false);
  assert.deepEqual(actual,anterior);
  for(const a of [[49,30],[1001,30],[150,14],[150,201],[150.5,30],["150",30],[NaN,30]])assert.equal(t.activar(...a).ok,false);
  assert(!fs.existsSync(archivo));
  assert.equal(t.activar(150,30).ok,true);
  assert.deepEqual(actual,perfil(anterior,150,30));
  const copia=fs.readFileSync(archivo,"utf8");
  assert.deepEqual(JSON.parse(copia).anterior,anterior);
  assert(t.estado().activo);
  assert.equal(t.activar(50,15).ok,false);
  assert.equal(fs.readFileSync(archivo,"utf8"),copia);
  assert.equal(t.cerrar().ok,true);assert.deepEqual(actual,anterior);assert(!fs.existsSync(archivo));
  assert(t.activar(50,15).ok);
  t=crear(); // simulate crash and restart
  assert(t.estado().activo);assert(t.cerrar().ok);assert(fs.existsSync(archivo));
  assert(t.restaurar().ok);assert.deepEqual(actual,anterior);assert(!fs.existsSync(archivo));
  assert(t.activar(100,20).ok);
  actual.repeat=80; // externally modified
  assert(t.estado().conflicto);
  assert.equal(t.cerrar().ok,false);
  assert.equal(t.restaurar().ok,false);assert.equal(actual.repeat,80);assert(fs.existsSync(archivo));
  assert(t.restaurar(true).ok);assert.deepEqual(actual,anterior);assert(!fs.existsSync(archivo));
  fallar=1;assert.equal(t.activar(150,30).ok,false);assert.deepEqual(actual,anterior);assert(!fs.existsSync(archivo));
  fallar=2;assert.equal(t.activar(150,30).ok,false);assert(fs.existsSync(archivo));
  assert(t.restaurar().ok);assert(!fs.existsSync(archivo));
  fs.writeFileSync(archivo,"{invalid");
  const cuenta=llamadas.filter(a=>a[0]==="set").length;
  assert.equal(t.activar(150,30).ok,false);assert.equal(t.restaurar(true).ok,false);
  assert.equal(llamadas.filter(a=>a[0]==="set").length,cuenta);
  const pkg=require("../package.json");
  assert(pkg.build.extraResources.some(r=>r.to==="t3a-native/T3A-Teclado.exe"));
  assert(pkg.build.files.includes("teclado-windows.cjs"));assert(pkg.build.files.includes("teclado-ui.js"));
  assert(!/setInterval|requestAnimationFrame|setTimeout/.test(fs.readFileSync("teclado-ui.js","utf8")));
  assert(!/setInterval|requestAnimationFrame|setTimeout/.test(fs.readFileSync("teclado-windows.cjs","utf8")));
  assert(fs.readFileSync("native/CMakeLists.txt","utf8").includes("T3A-Teclado src/keyboard.cpp"));
  assert(fs.readFileSync("native/src/keyboard.cpp","utf8").includes("SPI_SETFILTERKEYS,sizeof(f),&f,SPIF_SENDCHANGE"));
  assert(fs.readFileSync("interfaz.html","utf8").includes('id="fkConsent" type="checkbox"'));
  console.log("OK: teclado voluntario, validación, límites, copia previa, restauración, conflictos, recuperación y empaquetado; sin trabajo periódico.");
}finally{fs.rmSync(tmp,{recursive:true,force:true});}
