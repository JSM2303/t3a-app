// Adaptador del mismo dibujador y las capas originales de T3A que usa el centro de entrenamiento.
(function(){
"use strict";
function crearPintor(API,rep,canvas,aj){
 const N={sinHooksCanvas:true,juego:"gameState",estadio:"stadium",limiteX:"width",limiteY:"height",segmentos:"segments",segVisible:"vis",segDe:"v0",segA:"v1",segPos:"pos",segCurva:"curveF",jugadores:"players",disco:"disc",fisica:"physicsState",discos:"discs",pos:"pos",radio:"radius",color:"color",id:"id",tiempo:"timeElapsed",golesRojo:"redScore",golesAzul:"blueScore",equipo:"team",numEquipo:"id",
 mapaLocal:est=>({bg:{type:est.bgType===1?"grass":est.bgType===2?"hockey":"none",width:est.bgWidth,height:est.bgHeight},goals:est.goals.map(g=>({p0:[g.p0.x,g.p0.y],p1:[g.p1.x,g.p1.y]}))})};
 const v={...aj,pelota:"no",sonPalo:false,sonGol:false,sonSilbato:false,sonTiros:false};
 window.__riverCapa=v;window.T3APresentacion(N);window.T3AEstadio.estadioSala(N,window.T3AEstadio.ESTADIO_BASE);
 window.__TP.ajustar(v);window.__TP.reiniciarPisadas();window.__RE.ajustar(v);window.__RE.mirar({});
 const textura=(color,ruido)=>{const c=document.createElement("canvas");c.width=c.height=128;const g=c.getContext("2d");g.fillStyle=color;g.fillRect(0,0,128,128);let seed=27;for(let i=0;i<900;i++){seed=(Math.imul(seed,1664525)+1013904223)>>>0;g.fillStyle=ruido;g.fillRect(seed%128,(seed>>>15)%128,2,2);}return c;};
 const images={grass:textura("#718c5a","#0000000b"),concrete:textura("#6f6f72","#ffffff0b"),concrete2:textura("#5d5d60","#0000000b")};
 const d=new window.__dibujadorHaxball.exports(API,{canvas,images,paintGame:true,presentacionEstable:true,externalMatchStatus:true,t3aVisual:{
 centroY:h=>h*.48,fondo:(ctx,b,fn,est)=>window.__TP.fondo(ctx,b,fn,est),preparar:s=>window.__TP.local(s),ocultarSegmento:seg=>window.__TP.ocultarSegmento(seg),
 debajo:(ctx,s)=>{window.__RE.dibujar(ctx,s);window.__TP.dibujar(ctx,s);},encima:(ctx,s)=>window.__TP.arriba(ctx,s,null)
 }});
 // No extrapolar ni volver a avanzar el reloj desde el dibujador: usa el estado real ya simulado.
 d.room={currentPlayerId:-1,extrapolate:()=>rep.state};d.lowLatency=false;d.initialize();d.followMode=false;d.restrictCameraOrigin=false;d.currentPlayerDistinction=false;
 d.showAvatars=v.avatares!==false;d.showTeamColors=true;d.extrapolation=0;
 let impacto=null,ultimaCamara=-1;
 function dibujar(zoom,camara=1){
  const st=rep.state.stadium,r=canvas.getBoundingClientRect(),ratio=window.devicePixelRatio||1;
  if(!r.width||!r.height||!rep.state.gameState)return false;
  const res=[1,.75,.5,.35,.25].includes(+v.escala)?+v.escala:1;
  d.resolutionScale=Math.min(res,Math.sqrt(4800000/(r.width*r.height*ratio*ratio)));
  const vista=window.T3AReplayMotor.camaraReplay(r.width,r.height,st,camara,zoom,v,window.__RE.limites(st));
  if(!vista)return false;
  d.zoomCoeff=vista.k;d.followMode=vista.seguir;d.restrictCameraOrigin=vista.seguir;
  if(!vista.seguir)d.setOrigin({x:0,y:0});
  else if(ultimaCamara!==camara){const p=rep.state.gameState.physicsState.discs[0]?.pos;d.setOrigin(p?{x:p.x,y:p.y}:{x:0,y:0});}
  ultimaCamara=camara;
  const edad=impacto?(rep.getCurrentFrameNo()-impacto.frame)*1000/60:Infinity;
  window.__TP.redReplay(impacto,edad);
  window.__RE.mirar(rep.state);return d.render();
 }
 return {dibujar,
 gol(team,goal,ball,frame){if(team!==1&&team!==2)return;const x=goal?.p0?.x??ball?.pos?.x;impacto={equipo:team===1?"rojo":"azul",lado:Math.sign(x||0),y:ball?.pos?.y,velocidad:ball?.speed?Math.hypot(ball.speed.x,ball.speed.y):undefined,frame};},
 limpiar(borrarGol=true){if(borrarGol)impacto=null;ultimaCamara=-1;window.__TP.redReplay(null,Infinity);window.__TP.reiniciarPisadas();window.__RE.mirar({});},
 finalizar(){impacto=null;window.__TP.redReplay(null,Infinity);d.finalize();window.__TP.reiniciarPisadas();window.__RE.mirar({});window.__RE.ajustar({arenaT3A:false,estadio:"no"});canvas.style.filter="";}};
}
window.T3AReplayVisual={crearPintor};
})();
