const assert = require("node:assert/strict"), fs = require("node:fs"), vm = require("node:vm");
const C = require("../camisetas.js");
const base = C.paraCapa({});
assert.equal(base.para,"lados");
assert.equal(C.paraCapa({para:"no"}),null);
assert.equal(base.rojo.c[0],0xEFE5D6);
assert.equal(base.azul.c[0],0x2E100C);
const src = fs.readFileSync("capa_sala.js","utf8");
const trozo = src.slice(src.indexOf("  let kits = null, miEquipo"),src.indexOf("  let diagnosticoHasta"));
const css=new Map();let escrituras=0;
const w={__rvSala:{c:"uno"}};
const ctx=vm.createContext({window:w,document:{documentElement:{style:{setProperty(k,v){escrituras++;css.set(k,v)},removeProperty(k){css.delete(k)}}}},
 N:{kitAngulo:"a",kitLetra:"t",kitColores:"c"},base,color:n=>"#"+n.toString(16).padStart(6,"0")});
vm.runInContext("let fallas=0,dibujandoAparte=false;"+trozo+";kits=armarKits(base);verificarSalaKits();",ctx);
const run=s=>vm.runInContext(s,ctx);
const rojo={a:0,t:0xffffff,c:[0xe56e56]},azul={a:0,t:0xffffff,c:[0x5689e5]},nuevo={a:42,t:0xffffff,c:[0x00aa44,0xffffff]};
Object.assign(ctx,{rojo,azul,nuevo});
assert.equal(run("camiseta(rojo,1).c[0]"),0xefe5d6);
assert.equal(run("camiseta(azul,2).c[0]"),0x2e100c);
assert.equal(run("camiseta(nuevo,1)===nuevo"),true);
assert.ok(css.get("--rv-kit-real-rojo").includes("#00aa44"));
assert.equal(run("camiseta(azul,2).c[0]"),0x2e100c);
const antes=escrituras;for(let i=0;i<100;i++)run("camiseta(nuevo,1)");assert.equal(escrituras,antes);
assert.equal(run("camiseta(rojo,1)===rojo"),true);
w.__rvSala={c:"dos"};run("verificarSalaKits()");assert.equal(run("camiseta(rojo,1).c[0]"),0xefe5d6);
run("dibujandoAparte=true;camiseta(nuevo,1);dibujandoAparte=false;");
assert.equal(run("camiseta(rojo,1).c[0]"),0xefe5d6);
run("kits=armarKits({...base,para:'mio'});miEquipo=2;");
assert.equal(run("camiseta(azul,2).c[0]"),0xefe5d6);assert.equal(run("camiseta(nuevo,2)===nuevo"),true);
run("kits=null");assert.equal(run("camiseta(rojo,1)===rojo"),true);
const host=fs.readFileSync("anfitrion.js","utf8");
for(const modo of ["ofis","amis","trains","gana","sin"]){
  const llamadas=[],room={setTeamColors(...a){llamadas.push(a)},setTeamsLock(){},setScoreLimit(){},setTimeLimit(){},sendAnnouncement(){},getPlayerList(){return []},startRecording(){},getScores(){return null}};
  const c=vm.createContext({window:{},HBInit:()=>room,modo});
  vm.runInContext(host+"\nriverCampHost({modo});",c);
  room.onRoomLink("uno");assert.equal(llamadas.length,2);assert.equal(llamadas[0][2],0x1a1a1a);assert.equal(llamadas[1][2],0xd1b59f);
  assert.equal(room.onPlayerChat({id:1,admin:true},"/colors red 0 FFFFFF 00AA44"),true);
  room.onRoomLink("uno");assert.equal(llamadas.length,2);
  room.onGameStart?.();assert.equal(llamadas.length,2);
  if(modo==="ofis"||modo==="amis"){room.onPlayerChat({id:1,admin:false},"!t3a azul");assert.equal(llamadas.length,2);room.onPlayerChat({id:1,admin:true},"!t3a azul");assert.equal(llamadas.length,4);assert.equal(llamadas[2][0],2);}
}
console.log("Camisetas: prioridades, salas, reinicios, marcador y permisos OK");
