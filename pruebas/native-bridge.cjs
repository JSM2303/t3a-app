const {empaquetar,crearVisorNativo,MAGIC,SIZE}=require("../native-bridge.cjs");
const assert=require("node:assert/strict");
const v={hx:420,hy:200,rojo:1,azul:2,segundos:37,discos:[{x:-26,y:18,r:15,color:0xaa1133},{x:8,y:0,r:9,color:0xffffff}]};
const b=empaquetar(v);assert.equal(b.length,SIZE);assert.equal(b.readUInt32LE(0),MAGIC);assert.equal(b.readUInt32LE(4),2);assert.equal(b.readFloatLE(28),-26);assert.equal(b.readUInt32LE(40),0xaa1133);
for(const bad of [null,{...v,hx:0},{...v,discos:[{x:NaN,y:0,r:1,color:0}]},{...v,discos:Array(129).fill(v.discos[0])},{...v,rojo:-1}])assert.equal(empaquetar(bad),null);
const ctl=crearVisorNativo({ruta:()=>"",leer:async()=>null,habilitado:()=>false});assert.equal(ctl.abrir().ok,false);assert.equal(ctl.cerrar().ok,true);
console.log("T3A snapshot IPC framing and availability OK");
