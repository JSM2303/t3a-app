// Ejercicios originales de T3A sobre el sandbox local. No alteran salas ni partidas contra IA.
(function(root,factory){const api=factory();if(typeof module==="object"&&module.exports)module.exports=api;else root.CentroMotor=api;})(typeof window!=="undefined"?window:globalThis,function(){
"use strict";
const W=440,H=210,GOAL=65,YO=1;
const MODOS={
  arquero:{nombre:"Arquero",descripcion:"Ataja disparos a distintas zonas del arco.",accion:"Interrumpe la trayectoria y aleja el balón."},
  definicion:{nombre:"Definición",descripcion:"Coloca el balón en la zona iluminada del arco.",accion:"Remata al sector dorado."},
  pases:{nombre:"Pases de precisión",descripcion:"Envía el balón por el objetivo marcado.",accion:"Patea hacia el círculo dorado."},
  conduccion:{nombre:"Conducción",descripcion:"Completa el circuito con el balón bajo control.",accion:"Lleva el balón por los tres círculos en orden."},
  libre:{nombre:"Práctica libre",descripcion:"Domina el movimiento y el balón sin presión.",accion:"Practica libremente. R reposiciona el balón."}
};
const NIVELES={1:"Inicial",2:"Intermedio",3:"Experto"};
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
function configuracion(modo,nivel,intentos){
  return {modo:Object.hasOwn(MODOS,modo)?modo:"definicion",nivel:[1,2,3].includes(Number(nivel))?Number(nivel):2,intentos:[5,10,20].includes(Number(intentos))?Number(intentos):10};
}
function estadio(){
  return JSON.stringify({name:"T3A · Centro de entrenamiento",width:500,height:250,spawnDistance:100,
    bg:{type:"grass",width:W,height:H,kickOffRadius:0},vertexes:[],segments:[],goals:[],
    discs:[[-W,-GOAL],[-W,GOAL],[W,-GOAL],[W,GOAL]].map(pos=>({pos,radius:5,invMass:0,bCoef:.7,color:"FFFFFF"})),
    planes:[{normal:[1,0],dist:-490},{normal:[-1,0],dist:-490},{normal:[0,1],dist:-H},{normal:[0,-1],dist:-H}],
    ballPhysics:{radius:8,bCoef:.5,invMass:1.5,damping:.99,color:"FFF7DB"},
    playerPhysics:{radius:15,bCoef:0,acceleration:.11,kickingAcceleration:.083,kickStrength:5}});
}
function mapaEjercicio(API,texto){
  const original=JSON.parse(texto||estadio());
  const arcos=(original.goals||[]).filter(a=>Array.isArray(a.p0)&&Array.isArray(a.p1)&&Math.abs(a.p0[0]-a.p1[0])<3).map(a=>({x:(a.p0[0]+a.p1[0])/2,y0:Math.min(a.p0[1],a.p1[1]),y1:Math.max(a.p0[1],a.p1[1])}));
  const izq=arcos.find(a=>a.x<0)||(!texto?{x:-W,y0:-GOAL,y1:GOAL}:null),der=arcos.find(a=>a.x>0)||(!texto?{x:W,y0:-GOAL,y1:GOAL}:null);
  if(!izq||!der||izq.y1-izq.y0<30||der.y1-der.y0<30)throw Error("La cancha debe tener dos arcos laterales.");
  const Hm=original.bg?.height||original.height*.85;
  const st=API.Utils.parseStadium(JSON.stringify({...original,goals:[]}));
  if(!st)throw Error("No se pudo leer la cancha.");
  return {original,st,izq,der,H:Hm,W:Math.min(-izq.x,der.x)};
}
function crearEjercicio({API,modo,nivel,intentos,perfil={},aleatorio=Math.random,mapa=null}){
  const mapaInfo=mapaEjercicio(API,mapa),{izq,der,H,W}=mapaInfo;
  const yi=(izq.y0+izq.y1)/2,yd=(der.y0+der.y1)/2,gi=(izq.y1-izq.y0)/2,gd=(der.y1-der.y0)/2;
  const cfg=configuracion(modo,nivel,intentos),m=cfg.modo,n=cfg.nivel;
  const resultados=[];let tick=0,desde=0,fase="preparando",objetivos=[],indice=0,disparo=false,contacto=false,contactoTick=0,latenciaContacto=null,lanzamiento=0,limite=0,resultado=null,racha=0,rachaMax=0,cerrado=false,velocidad=0,tiempoTotal=0,espera=0;
  const sala=API.Room.sandbox({
    onPlayerBallKick(id){if(id===YO&&fase==="activo"){disparo=true;}},
    onCollisionDiscVsDisc(d1,p1,d2,p2){if(fase==="activo"&&((d1===0&&p2===YO)||(d2===0&&p1===YO))){if(!contacto){contactoTick=tick;latenciaContacto=lanzamiento?Math.round((tick-lanzamiento)*1000/60):null;}contacto=true;}}
  },{requestAnimationFrame:()=>0,cancelAnimationFrame:()=>{}});
  sala.setSimulationSpeed(0);sala.setCurrentStadium(mapaInfo.st,0);
  sala.setScoreLimit(0,0);sala.setTimeLimit(0,0);
  sala.playerJoin(YO,String(perfil.nombre||"Jugador").slice(0,25),"cl",String(perfil.avatar||"").slice(0,2),"","");
  sala.setPlayerTeam(YO,1,0);sala.startGame(0);
  const b=()=>sala.gameState.physicsState.discs[0],p=()=>sala.state.players.find(q=>q.id===YO).disc;
  const colocar=(id,jugador,x,y,vx=0,vy=0)=>sala.setDiscProperties(id,jugador,{x,y,xspeed:vx,yspeed:vy},0);
  const azar=(min,max)=>min+(max-min)*clamp(aleatorio(),0,.999999);
  const signo=()=>aleatorio()<.5?-1:1;
  function preparar(){
    fase="preparando";desde=tick;resultado=null;disparo=contacto=false;contactoTick=0;latenciaContacto=null;lanzamiento=0;indice=0;velocidad=0;objetivos=[];
    sala.playerInput(0,YO);
    if(m==="arquero"){
      colocar(YO,true,izq.x+40,yi);colocar(0,false,izq.x+[250,230,210][n-1],yi+azar(-Math.min(90,H*.55),Math.min(90,H*.55)));
      espera=Math.round(azar(40,100));limite=360;
    }else if(m==="definicion"){
      const y=yd+azar(-Math.min(100,H*.58),Math.min(100,H*.58)),x=der.x-[195,235,275][n-1];
      colocar(0,false,x,y);colocar(YO,true,x-36,y);
      const cy=yd+signo()*gd*[22/65,35/65,44/65][n-1],r=gd*[39/65,25/65,17/65][n-1];
      objetivos=[{x:der.x,y:cy,r,y0:der.y0,y1:der.y1,clase:"arco"}];espera=45;limite=600;
    }else if(m==="pases"){
      const y=azar(-45,45);colocar(0,false,-105,y);colocar(YO,true,-142,y);
      objetivos=[{x:[65,105,155][n-1],y:signo()*azar(45,Math.min(120,H*.72)),r:[36,27,20][n-1]}];espera=35;limite=600;
    }else if(m==="conduccion"){
      const inicio=-Math.min(300,W*.73);colocar(0,false,inicio,0);colocar(YO,true,inicio-30,0);
      const r=[54,43,34][n-1],y=signo()*[45,65,85][n-1];
      objetivos=[{x:-155,y,r},{x:0,y:-y,r},{x:155,y,r}];espera=35;limite=[1800,1440,1080][n-1];
    }else{colocar(0,false,0,0);colocar(YO,true,-70,0);espera=0;limite=Infinity;fase="activo";}
  }
  function terminar(ok,motivo){
    if(fase!=="activo")return;
    const duracion=Math.round((tick-(lanzamiento||desde))*1000/60);
    resultado={ok,motivo,duracion,velocidad:Math.round(velocidad*10)/10,contactoMs:latenciaContacto,objetivos:indice};
    resultados.push(resultado);racha=ok?racha+1:0;rachaMax=Math.max(racha,rachaMax);fase="resultado";desde=tick;
    sala.playerInput(0,YO);
  }
  function lanzar(){
    const ball=b().pos,cy=yi+signo()*gi/65*azar([9,23,36][n-1],[48,55,57][n-1]);
    const dx=izq.x-ball.x,dy=cy-ball.y,d=Math.hypot(dx,dy),v=[5.8,7.4,9][n-1];
    colocar(0,false,ball.x,ball.y,dx/d*v,dy/d*v);lanzamiento=tick;
  }
  function paso(teclas=0){
    if(cerrado||fase==="fin")return;
    tick++;tiempoTotal++;
    if(fase==="resultado"){if(tick-desde>=55){if(resultados.length>=cfg.intentos)fase="fin";else preparar();}return;}
    if(fase==="preparando"){
      if(m==="arquero"){sala.playerInput(teclas&31,YO);sala.runSteps(1);const q=p();if(q.pos.x>izq.x+105)colocar(YO,true,izq.x+105,q.pos.y,0,q.speed.y);}else sala.playerInput(0,YO);
      if(tick-desde>=espera){fase="activo";desde=tick;if(m==="arquero")lanzar();}
      return;
    }
    const prev={x:b().pos.x,y:b().pos.y};
    sala.playerInput(teclas&31,YO);sala.runSteps(1);
    const ball=b(),jug=p();if(m==="arquero"&&jug.pos.x>izq.x+105)colocar(YO,true,izq.x+105,jug.pos.y,0,jug.speed.y);velocidad=Math.max(velocidad,Math.hypot(ball.speed.x,ball.speed.y));
    if(m==="libre")return;
    const elapsed=tick-desde,meta=objetivos[indice];
    if(m==="arquero"){
      if(ball.pos.x<=izq.x&&prev.x>izq.x&&ball.pos.y>izq.y0&&ball.pos.y<izq.y1){terminar(false,"Gol recibido");return;}
      if(contacto&&tick-contactoTick>=22&&(ball.speed.x>.4||ball.pos.x>izq.x+92||Math.hypot(ball.speed.x,ball.speed.y)<.4)){
        terminar(true,"Atajada confirmada");return;
      }
      if(elapsed>=limite)terminar(contacto&&ball.pos.x>izq.x,""+(contacto&&ball.pos.x>izq.x?"Atajada":"Sin atajada registrada"));
    }else if(m==="definicion"){
      if(ball.pos.x>=der.x&&prev.x<der.x){
        const frac=(der.x-prev.x)/(ball.pos.x-prev.x),y=prev.y+(ball.pos.y-prev.y)*frac;
        const ok=disparo&&y>der.y0&&y<der.y1&&Math.abs(y-meta.y)<=meta.r;
        terminar(ok,ok?"Gol al objetivo":disparo?"Fuera del objetivo":"Sin remate");return;
      }
      if(elapsed>=limite)terminar(false,"Tiempo agotado");
    }else if(m==="pases"){
      if(disparo&&dist(ball.pos,meta)<=meta.r){terminar(true,"Pase preciso");return;}
      if(elapsed>=limite)terminar(false,"Tiempo agotado");
    }else if(m==="conduccion"){
      if(dist(ball.pos,meta)<=meta.r&&dist(ball.pos,jug.pos)<=55){indice++;if(indice===objetivos.length){terminar(true,"Circuito completado");return;}}
      if(elapsed>=limite)terminar(false,"Tiempo agotado");
    }
  }
  function resumen(){
    const aciertos=resultados.filter(x=>x.ok).length,exitos=resultados.filter(x=>x.ok);
    const contactos=exitos.map(x=>x.contactoMs).filter(x=>x!==null);
    return {...cfg,realizados:resultados.length,aciertos,precision:resultados.length?Math.round(aciertos/resultados.length*100):0,rachaMax,
      segundos:Math.round(tiempoTotal/60),promedioMs:exitos.length?Math.round(exitos.reduce((a,x)=>a+x.duracion,0)/exitos.length):null,
      contactoMs:contactos.length?Math.round(contactos.reduce((a,v)=>a+v,0)/contactos.length):null,
      resultados:resultados.slice()};
  }
  function estado(){const ball=b(),jug=p();return {fase,tick,restante:fase==="preparando"?Math.max(0,(espera-(tick-desde))/60):fase==="activo"&&Number.isFinite(limite)?Math.max(0,(limite-(tick-desde))/60):null,
    resultados:resultados.length,aciertos:resultados.filter(x=>x.ok).length,racha,objetivos,indice,resultado,
    pelota:{x:ball.pos.x,y:ball.pos.y,r:ball.radius},jugador:{x:jug.pos.x,y:jug.pos.y,r:jug.radius}};}
  preparar();
  return {sala,cfg,mapa:mapaInfo,paso,estado,resumen,reiniciarLibre:()=>{if(m==="libre")preparar();},cerrar(){if(!cerrado){cerrado=true;sala.destroy();}}};
}
return {crearEjercicio,mapaEjercicio,configuracion,MODOS,NIVELES,estadio,W,H,GOAL};
});
