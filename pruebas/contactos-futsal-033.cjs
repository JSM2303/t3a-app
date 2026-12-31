"use strict";
const assert=require("node:assert/strict"),vm=require("node:vm"),fs=require("node:fs");
const archivo=fs.readFileSync("capa_sala.js","utf8");
const ctx=vm.createContext({N:{jugadores:"js",disco:"d",radio:"r",patea:"patea",id:"id",nombre:"nombre",equipo:"eq",color:"color"},pos:d=>d.p,color:v=>v,toque:null});
vm.runInContext(archivo.slice(archivo.indexOf("  function mirarToque("),archivo.indexOf("  // cuál es el dibujo de mi jugador")),ctx);
function anterior(s,pelota){
  let mejor=null,cerca=Infinity;
  for(const j of s.js.filter(j=>j.d!=null)){
    const d=j.d.p,aire=Math.hypot(d.x-pelota.p.x,d.y-pelota.p.y)-j.d.r-pelota.r;
    if(aire<(j.patea?4:.6)&&aire<cerca){mejor=j;cerca=aire;}
  }
  return mejor?.id??null;
}
let seed=583,rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
for(let i=0;i<5000;i++){
  const pelota={r:6+rand()*9,p:{x:rand()*800-400,y:rand()*400-200}};
  const js=Array.from({length:18},(_,id)=>({id,nombre:"J"+id,eq:{color:id%2},patea:rand()<.5,d:id>=14?null:{r:10+rand()*10,p:{x:pelota.p.x+(rand()-.5)*200,y:pelota.p.y+(rand()-.5)*200}}}));
  if(i%3===0){const j=js[0];j.d.p={x:pelota.p.x+j.d.r+pelota.r+(j.patea?4:.6)+(i%2?1e-8:-1e-8),y:pelota.p.y};}
  ctx.s={js};ctx.pelota=pelota;ctx.toque=null;
  vm.runInContext("mirarToque(s,pelota)",ctx);
  assert.equal(ctx.toque?.id??null,anterior(ctx.s,pelota));
}
console.log("OK: 5000 situaciones sintéticas x7 y espectadores; contacto idéntico a 0.3.2, incluido límite de alcance.");
