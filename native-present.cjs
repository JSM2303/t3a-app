"use strict";
const {spawn}=require("node:child_process");
const fs=require("node:fs");
function crearPresentador({ruta,fuente,habilitado=()=>true,lanzar=spawn,existe=fs.existsSync,interval=100,ahora=Date.now,soloRaw=false,pulso=()=>{}}){
 let activo=false,hijo=null,timer=null,estado="Desactivado",origin=0,fps=0,raw=0,visible=false,rawOk=false,descartados=0,gpu=0,ultimo=0,prioridad=false,pulsos=0;
 function detenerHijo(){
  const p=hijo;hijo=null;visible=false;
  if(p){try{p.kill();}catch{}}
 }
 function cerrar(mensaje="Desactivado"){
  activo=false;clearInterval(timer);timer=null;detenerHijo();estado=mensaje;return info();
 }
 function info(){return {ok:true,activo,estado,origin,fps,raw,visible,rawOk,descartados,gpu,prioridad,pulsos,mensaje:estado};}
 function iniciar(z){
  if(typeof z.hwnd!=="string"||!/^[a-f0-9]{1,16}$/i.test(z.hwnd))throw Error("HWND");
  const p=lanzar(ruta(),[z.hwnd,String(process.pid),...(soloRaw?[prioridad?"--raw-priority":"--raw-only"]:[])],{stdio:["ignore","pipe","ignore"],windowsHide:true,shell:false});
  hijo=p;rawOk=false;ultimo=ahora();estado=soloRaw?"Iniciando Raw Input":"Iniciando GPU→GPU";let linea="";
  const error=(s)=>{if(hijo===p)cerrar(typeof s==="string"?s:"Presentador detenido; juego original restaurado.");};
  p.on("error",error);p.on("exit",error);
  p.stdout.on("data",d=>{
   if(hijo!==p)return;
   linea+=d.toString("ascii");
   if(linea.length>4096){error();return;}
   let i;
   while((i=linea.indexOf("\n"))>=0){
    const s=linea.slice(0,i).trim();linea=linea.slice(i+1);
    if(s==="READY RAW"||s==="READY"){rawOk=s==="READY RAW";ultimo=ahora();estado=soloRaw?"Raw Input registrado":"GPU lista; esperando imágenes";}
    else if(s==="PULSE"){if(soloRaw&&prioridad&&rawOk){try{if(fuente()){pulsos++;pulso();}}catch{}}}
    else if(s==="STOP"){error("Presentador detenido; juego original restaurado.");return;}
    else if(/^ERROR [\w -]{1,100}$/.test(s)){error(s+"; juego original restaurado.");return;}
    else {
     const g=/^GPU (\d{1,8})$/.exec(s);
     if(g){gpu=Number(g[1]);continue;}
     const m=/^STAT (\d{1,6}) (\d{1,6}) (\d{1,6}) (\d{1,6}) ([01])$/.exec(s);
     if(m){
      origin=Number(m[1]);fps=Number(m[2]);descartados=Number(m[3]);raw=Number(m[4]);visible=m[5]==="1";ultimo=ahora();
      estado=soloRaw?(prioridad?"Raw Input activo (prioridad de dibujo)":"Raw Input activo (sólo medición)"):visible?"GPU→GPU presentando":"Juego original visible (ratón, foco o cuadro no compatible)";
     }
    }
   }
  });
 }
 function tick(){
  if(!activo)return;
  let z;try{z=fuente();}catch{}
  if(!z){detenerHijo();estado="En espera de una partida sin paneles";return;}
  if(hijo&&ahora()-ultimo>6000){cerrar(soloRaw?"Sin respuesta Raw Input":"Sin respuesta GPU; juego original restaurado.");return;}
  if(!hijo){try{iniciar(z);}catch{cerrar("No se pudo iniciar el presentador GPU.");}}
 }
 function abrir(modo=false){
  const nuevo=soloRaw&&modo===true;
  if(activo&&prioridad===nuevo)return info();
  if(activo)cerrar();
  if(!habilitado()||!existe(ruta()))return {ok:false,mensaje:"Necesitas la compilación experimental de Windows x64."};
  activo=true;prioridad=nuevo;pulsos=0;origin=fps=raw=descartados=gpu=0;rawOk=false;estado="En espera de una partida sin paneles";
  timer=setInterval(tick,interval);timer.unref?.();return info();
 }
 function actualizar(){if(activo){try{if(fuente())return;}catch{}detenerHijo();estado="En espera de una partida sin paneles";}}
 return {abrir,cerrar,info,actualizar};
}
module.exports={crearPresentador};
