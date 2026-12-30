"use strict";
const {spawn}=require("node:child_process");
const fs=require("node:fs");
const MAGIC=0x32503354,MAX_W=2560,MAX_H=1440;
function header(w,h,top,clientHeight,bytes,seq){
 if(![w,h,top,clientHeight,bytes,seq].every(Number.isInteger)||w<1||w>MAX_W||h<1||h>MAX_H||
    top<0||clientHeight<1||clientHeight>10000||top>=clientHeight||bytes!==w*h*4||seq<0||seq>0xffffffff)return null;
 const b=Buffer.alloc(28);
 [MAGIC,w,h,top,clientHeight,bytes,seq].forEach((v,i)=>b.writeUInt32LE(v,i*4));return b;
}
function imagen(image,z,seq){
 if(!image||image.isEmpty())return null;
 const scales=image.getScaleFactors?.()||[1];
 const scale=Math.max(...scales.filter(n=>Number.isFinite(n)&&n>0));
 if(!Number.isFinite(scale))return null;
 const {width,height}=image.getSize(scale);
 if(width>MAX_W||height>MAX_H||width<1||height<1)return null;
 const pixels=image.toBitmap({scaleFactor:scale});
 const h=header(width,height,z.top,z.clientHeight,pixels.length,seq);
 return h?{h,pixels}:null;
}
function crearPresentador({ruta,fuente,habilitado=()=>true,lanzar=spawn,existe=fs.existsSync,interval=33}){
 let activo=false,hijo=null,timer=null,ocupado=false,seq=0,fallos=0,estado="Desactivado",fps=0,raw=0,visible=false,rawOk=false;
 function detenerHijo(){
  const p=hijo;hijo=null;visible=false;
  if(p){try{p.stdin.destroy();}catch{}try{p.kill();}catch{}}
 }
 function cerrar(mensaje="Desactivado"){
  activo=false;clearInterval(timer);timer=null;detenerHijo();estado=mensaje;return info();
 }
 function info(){return {ok:true,activo,estado,fps,raw,visible,rawOk,mensaje:estado};}
 function iniciar(z){
  const p=lanzar(ruta(),[z.hwnd],{stdio:["pipe","pipe","ignore"],windowsHide:true,shell:false});
  hijo=p;fallos=0;estado="Iniciando presentación nativa";let linea="";
  const error=()=>{if(hijo===p)cerrar("Presentación detenida; juego original restaurado.");};
  p.on("error",error);p.on("exit",error);p.stdin.on("error",error);
  p.stdout.on("data",d=>{
   if(hijo!==p)return;
   linea+=d.toString("ascii");
   if(linea.length>2048){error();return;}
   let i;
   while((i=linea.indexOf("\n"))>=0){
    const s=linea.slice(0,i).trim();linea=linea.slice(i+1);
    if(s==="READY RAW"||s==="READY"){rawOk=s==="READY RAW";estado="Listo; esperando cuadro visible";}
    else if(s==="STOP"||s.startsWith("ERROR")){error();return;}
    else {
     const m=/^STAT (\d+) (\d+) ([01])$/.exec(s);
     if(m){fps=Number(m[1]);raw=Number(m[2]);visible=m[3]==="1";estado=visible?"D3D11 presentando":"Juego original visible (ratón, foco o cuadro no compatible)";}
    }
   }
  });
  return p;
 }
 async function tick(){
  if(!activo||ocupado)return;
  let z;try{z=fuente();}catch{}
  if(!z){detenerHijo();estado="En espera de una partida sin paneles";return;}
  if(!hijo){try{iniciar(z);}catch{cerrar("No se pudo iniciar el presentador.");return;}}
  const p=hijo;
  if(p.stdin.destroyed||p.stdin.writableNeedDrain)return;
  ocupado=true;
  try{
   const image=await z.webContents.capturePage();
   if(!activo||hijo!==p)return;
   const actual=fuente();
   if(!actual||actual.hwnd!==z.hwnd||actual.top!==z.top||actual.clientHeight!==z.clientHeight||actual.width!==z.width){detenerHijo();return;}
   const f=imagen(image,z,seq=(seq+1)>>>0);
   if(!f){if(++fallos>=5)cerrar("Formato o resolución no compatible; juego original restaurado.");return;}
   fallos=0;
   p.stdin.cork();try{p.stdin.write(f.h);p.stdin.write(f.pixels);}finally{p.stdin.uncork();}
  }catch{if(hijo===p&&++fallos>=5)cerrar("Captura no disponible; juego original restaurado.");}
  finally{ocupado=false;}
 }
 function abrir(){
  if(activo)return info();
  if(!habilitado()||!existe(ruta()))return {ok:false,mensaje:"Necesitas la compilación experimental de Windows x64."};
  activo=true;fps=raw=0;rawOk=false;estado="En espera de una partida sin paneles";
  timer=setInterval(tick,interval);timer.unref?.();return info();
 }
 // Immediately clear native child when layout changes or the UI opens a panel.
 function actualizar(){if(activo&&!fuente()){detenerHijo();estado="En espera de una partida sin paneles";}}
 return {abrir,cerrar,info,actualizar};
}
module.exports={crearPresentador,header,imagen,MAGIC};
