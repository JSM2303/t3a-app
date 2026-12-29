// Prueba con una grabación HBR2 real generada, no con un reproductor simulado.
const assert=require("node:assert/strict"),z=require("zlib"),{nucleo}=require("../replays"),{relojReplay,estadoReplay,camaraReplay,direccionZoom}=require("../replay-motor");
const a=nucleo({now:0}),s=a.Room.sandbox({}, {requestAnimationFrame:()=>0,cancelAnimationFrame:()=>{}});
s.setSimulationSpeed(0);s.playerJoin(1,"JSM","cl","23","","");s.setPlayerTeam(1,1,0);s.startGame(0);
s.gameState.physicsState.discs[0].speed.x=1;
s.startRecording();s.setGamePaused(true,0);s.setGamePaused(false,0);s.stopGame(0);s.startGame(0);
const rec=a.Replay.readAll(s.stopRecording());rec.totalFrames=500;[60,120,300,360].forEach((f,i)=>rec.events[i].frameNo=f);
const bytes=a.Replay.writeAll(rec),raw=z.inflateRawSync(bytes.slice(12)),ro=relojReplay(),st=estadoReplay();
const api=require("../vendor/haxball-api.js")({setTimeout,clearTimeout,setInterval,clearInterval,console,performance:ro.performance,requestAnimationFrame:ro.requestAnimationFrame,cancelAnimationFrame:ro.cancelAnimationFrame,JSON5:JSON,pako:{inflateRaw:()=>new Uint8Array(raw)},crypto:globalThis.crypto},{proxy:{WebSocketChangeOriginAllowed:true}});
const rep=api.Replay.read(bytes.slice(0,12),{onGamePauseChange:p=>{if(!p)st.evento("reanudar",rep.getTime());},onGameStop:()=>st.evento("corte",rep.getTime()),onGameStart:()=>st.evento("inicio",rep.getTime())},{requestAnimationFrame:ro.requestAnimationFrame,cancelAnimationFrame:ro.cancelAnimationFrame});
rep.setSpeed(1);let t=0;const avanzar=h=>{for(;t<=h;t+=50)ro.avanzar(t);};const label=()=>st.etiqueta(rep.state.gameState,rep.getTime());
const x=()=>rep.state.gameState?.physicsState.discs[0].pos.x;
avanzar(500);assert(rep.getCurrentFrameNo()>20);assert(x()>15,"la pelota se desplaza físicamente");
avanzar(1500);assert.equal(label(),"Partido en pausa");const pausaX=x(),partidoT=rep.state.gameState.timeElapsed;
avanzar(1950);assert.equal(x(),pausaX);assert.equal(rep.state.gameState.timeElapsed,partidoT);assert(rep.getTime()>1900,"la grabación sigue avanzando durante la pausa del partido");
avanzar(2500);assert.match(label(),/Reanudando/);
avanzar(4500);assert(x()>pausaX);assert.equal(label(),"");
avanzar(5500);assert.equal(label(),"Partido detenido");assert.equal(rep.state.gameState,null);
avanzar(6500);assert.equal(label(),"Inicio del partido");assert(rep.state.gameState);
rep.setSpeed(0);const f=rep.getCurrentFrameNo();avanzar(6800);assert.equal(rep.getCurrentFrameNo(),f);
st.reiniciar();rep.setTime(500);avanzar(6900);assert.equal(rep.getTime(),500);assert(x()>15);
rep.setSpeed(2);avanzar(7200);assert(rep.getTime()>1000);assert.equal(label(),"Partido en pausa");
rep.destroy();s.destroy();console.log("OK: HBR2 real con desplazamiento físico, pausa grabada, cuenta de reanudación, corte, reinicio, pausa del visor, seek y velocidad.");

// Encuadres para mapas pequeños, grandes y asimétricos; el preset 9 muestra el exterior.
for(const [width,height] of [[420,200],[600,270],[1000,650],[240,400],[2000,200]]){
 for(const [w,h] of [[1920,1080],[1280,720],[801,603],[700,900]]){
  const st={width,height},v={arenaT3A:true,ciudadT3A:true},normal=camaraReplay(w,h,st,1,1,v),pan=camaraReplay(w,h,st,9,1,v);
  assert(pan.k<normal.k);assert(pan.k*2*pan.bx<=w*.94+1e-6);assert(pan.k*2*pan.by<=h*.86+1e-6);
  for(let n=2;n<=8;n++){const p=camaraReplay(w,h,st,n,1,v);assert(p.seguir);assert(Math.abs(p.k/normal.k-(1+(n-1)*.25))<1e-8);}
  const competitivo=camaraReplay(w,h,st,9,1,{modoCompetitivo:true,arenaT3A:false});assert(competitivo.k>pan.k);assert(!competitivo.seguir);
 }
}
assert.equal(direccionZoom({ctrlKey:true,code:"NumpadAdd"}),1);assert.equal(direccionZoom({ctrlKey:true,code:"NumpadSubtract"}),-1);
console.log("OK: cámaras 1–9 y zoom con teclado numérico, cinco mapas y cuatro proporciones.");
