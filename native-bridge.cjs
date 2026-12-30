"use strict";
const {spawn}=require("node:child_process");
const fs=require("node:fs");
const MAGIC=0x31413354,MAX=128,SIZE=28+MAX*16;
const fin=(n,lo,hi)=>typeof n==="number"&&Number.isFinite(n)&&n>=lo&&n<=hi;
function empaquetar(v){
  if(!v||!fin(v.hx,1,100000)||!fin(v.hy,1,100000)||!Array.isArray(v.discos)||v.discos.length>MAX||
    ![v.rojo,v.azul,v.segundos].every(n=>Number.isInteger(n)&&fin(n,0,2147483647)))return null;
  const b=Buffer.alloc(SIZE);
  b.writeUInt32LE(MAGIC,0);b.writeUInt32LE(v.discos.length,4);
  b.writeFloatLE(v.hx,8);b.writeFloatLE(v.hy,12);b.writeUInt32LE(v.rojo,16);b.writeUInt32LE(v.azul,20);b.writeUInt32LE(v.segundos,24);
  for(let i=0;i<v.discos.length;i++){
    const d=v.discos[i],o=28+i*16;
    if(!d||!fin(d.x,-1e6,1e6)||!fin(d.y,-1e6,1e6)||!fin(d.r,0.01,100000)||!Number.isInteger(d.color)||!fin(d.color,0,0xffffff))return null;
    b.writeFloatLE(d.x,o);b.writeFloatLE(d.y,o+4);b.writeFloatLE(d.r,o+8);b.writeUInt32LE(d.color,o+12);
  }
  return b;
}
function crearVisorNativo({ruta,leer,habilitado=()=>true,lanzar=spawn,existe=fs.existsSync}){
  let hijo=null,timer=null,ocupado=false,ultimo=0;
  function cerrar(){
    const p=hijo;hijo=null;clearInterval(timer);timer=null;
    if(p){try{p.stdin.end();}catch{}try{p.kill();}catch{}}
    return {ok:true,mensaje:"Visor nativo cerrado."};
  }
  function abrir(){
    if(hijo)return {ok:true,mensaje:"El visor ya está abierto."};
    if(!habilitado())return {ok:false,mensaje:"Disponible en Windows x64."};
    let exe;try{exe=ruta();}catch{return {ok:false,mensaje:"No se encontró el ejecutable."};}
    if(!existe(exe))return {ok:false,mensaje:"Falta compilar el complemento D3D11. Usa el ejecutable portable experimental."};
    let p;
    try{p=lanzar(exe,[],{stdio:["pipe","ignore","ignore"],windowsHide:true,shell:false});}catch{return {ok:false,mensaje:"No se pudo ejecutar D3D11."};}
    hijo=p;ultimo=0;
    p.on("error",()=>{if(hijo===p)cerrar();});
    p.on("exit",()=>{if(hijo===p)cerrar();});
    p.stdin.on("error",()=>{if(hijo===p)cerrar();});
    timer=setInterval(async()=>{
      if(hijo!==p||ocupado||p.stdin.destroyed||p.stdin.writableNeedDrain)return;
      ocupado=true;
      try{
        const v=await leer();
        if(hijo!==p||p.stdin.destroyed)return;
        const b=empaquetar(v);
        if(b&&Date.now()-ultimo>=25){p.stdin.write(b);ultimo=Date.now();}
      }catch{}finally{ocupado=false;}
    },33);
    timer.unref?.();
    return {ok:true,mensaje:"Visor solicitado. Entra a una partida con clips activados."};
  }
  return {abrir,cerrar};
}
module.exports={empaquetar,crearVisorNativo,MAGIC,MAX,SIZE};
