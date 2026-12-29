// Reloj único de reproducción: el simulador HBR2 se ejecuta antes de pintar cada fotograma.
(function(root){
"use strict";
function relojReplay(){
 let now=0,last=null,cb=null;
 return {performance:{now:()=>now},requestAnimationFrame:f=>(cb=f,1),cancelAnimationFrame:()=>{cb=null;},
  avanzar(real){if(!Number.isFinite(real))return;const delta=last===null?0:Math.max(0,Math.min(250,real-last));last=real;now+=delta;const f=cb;cb=null;f?.();},
  reiniciarIntervalo(){last=null;}
 };
}
function estadoReplay(){
 let habia=false,fin=false,aviso="",hasta=0;
 return {evento(tipo,t){if(tipo==="inicio"){habia=true;fin=false;aviso="Inicio del partido";hasta=t+1600;}else if(tipo==="fin"){fin=true;habia=true;aviso="";}else if(tipo==="corte"){habia=true;aviso="";}else if(tipo==="reanudar"){aviso="Partido reanudado";hasta=t+1400;}},
  reiniciar(){habia=false;fin=false;aviso="";hasta=0;},
  etiqueta(g,t,buscando=false,terminada=false){
   if(buscando)return "Buscando jugada…";
   if(!g)return fin?"Partido finalizado":habia?"Partido detenido":"Esperando el inicio del partido";
   habia=true;
   if(fin)return "Partido finalizado";
   if(g.pauseGameTickCounter>0&&g.pauseGameTickCounter<120)return "Reanudando · "+Math.max(1,Math.ceil(g.pauseGameTickCounter/60));
   if(g.paused||g.pauseGameTickCounter>=120)return "Partido en pausa";
   if(terminada)return "Fin de la grabación";
   return t<hasta?aviso:"";
  }};
}
// Presets coherentes con Video: 1 normal, 2–8 acercamientos, 9 estadio completo.
function camaraReplay(w,h,st,camara,zoom,aj={},lim={}){
 const X=+st.width,Y=+st.height;
 if(![w,h,X,Y].every(n=>Number.isFinite(n)&&n>0))return null;
 const u=Math.max(12,Math.min(X,Y)*.12),arena=aj.arenaT3A!==false&&!aj.modoCompetitivo;
 const base=arena?u*3.5:16;
 const m=camara===9?(arena?u*(aj.ciudadT3A===false?12.8:14.1):Math.max(20,u*.7)):base;
 const bx=Math.max(X+m,camara===9?(+lim.mx||0)+u*.5:0),by=Math.max(Y+m,camara===9?(+lim.my||0)+u*.5:0);
 const fit=Math.min(w*(camara===9?.94:.98)/(2*bx),h*.86/(2*by));
 const factor=camara>=2&&camara<=8?1+(camara-1)*.25:1;
 const k=camara===0?Math.max(fit,Math.min(1,w/840,h/480)):fit*factor;
 return {k:Math.max(.01,k*Math.max(.25,Math.min(4,+zoom||1))),seguir:camara>=2&&camara<=8,bx,by};
}
function direccionZoom(e){
 if(!e.ctrlKey||e.altKey||e.metaKey||e.isComposing)return 0;
 if(["+","="].includes(e.key)||["Equal","NumpadAdd"].includes(e.code)||[107,187].includes(e.keyCode))return 1;
 if(["-","−"].includes(e.key)||["Minus","NumpadSubtract"].includes(e.code)||[109,189].includes(e.keyCode))return -1;
 return 0;
}
if(typeof module!=="undefined"&&module.exports)module.exports={relojReplay,estadoReplay,camaraReplay,direccionZoom};else root.T3AReplayMotor={relojReplay,estadoReplay,camaraReplay,direccionZoom};
})(typeof window!=="undefined"?window:globalThis);
