"use strict";
const fs=require("fs"),path=require("path"),z=require("zlib"),{Worker,isMainThread,parentPort,workerData}=require("worker_threads");
const MAX=32*1024*1024,MAX_RAW=128*1024*1024,MAX_FRAMES=60*60*60*4;
function leerCabecera(b){if(b.length<12||b.toString("ascii",0,4)!=="HBR2"||b.readUInt32BE(4)!==3)throw Error("Formato o versión de replay no compatible (HBR2 v3).");const frames=b.readUInt32BE(8);if(frames>MAX_FRAMES)throw Error("Grabación demasiado larga.");return frames;}
const col=n=>Number.isInteger(n)&&n>=0?"#"+(n>>>0).toString(16).padStart(6,"0").slice(-6):null;
const eq=n=>n===1?"rojo":n===2?"azul":null;
function mapa(s){return {name:s.name,width:s.width,height:s.height,bgWidth:s.bgWidth,bgHeight:s.bgHeight,bgType:s.bgType,bgColor:col(s.bgColor),radius:s.bgKickOffRadius,
 segments:s.segments.filter(v=>v.vis).map(v=>[v.v0.pos.x,v.v0.pos.y,v.v1.pos.x,v.v1.pos.y,Number.isFinite(v.curveF)?v.arcCenter.x:null,Number.isFinite(v.curveF)?v.arcCenter.y:null,v.curveF>0,col(v.color)]),
 goals:s.goals.map(g=>[g.p0.x,g.p0.y,g.p1.x,g.p1.y,g.team.id])};}
function nucleo(clock){return require("./vendor/haxball-api.js")({setTimeout,clearTimeout,setInterval,clearInterval,console,performance:{now:()=>clock.now},requestAnimationFrame:f=>(clock.cb=f,1),cancelAnimationFrame:()=>{clock.cb=null;},JSON5:{parse:JSON.parse,stringify:JSON.stringify},pako:{inflateRaw:x=>new Uint8Array(z.inflateRawSync(x,{maxOutputLength:MAX_RAW})),deflateRaw:x=>new Uint8Array(z.deflateRawSync(x))},crypto:globalThis.crypto},{proxy:{WebSocketChangeOriginAllowed:true}});}
function procesar(archivo,modo){
 const st=fs.statSync(archivo);if(!st.isFile()||st.size>MAX)throw Error("Archivo demasiado grande o no válido.");
 const b=fs.readFileSync(archivo),frames=leerCabecera(b);
 if(modo==="datos")return {header:new Uint8Array(b.subarray(0,12)),raw:new Uint8Array(z.inflateRawSync(b.subarray(12),{maxOutputLength:MAX_RAW}))};
 const {crearEstadisticas}=require("./estadisticas"),clock={now:0,cb:null},API=nucleo(clock);
 let rep, motor=null,last=null,partido=0,prevScore=null,prevClock=0,frame=0,toque=null,goals=[],preview=null,terminado=false;
 const t=()=>Math.max(0,Math.min(frames,rep?.getCurrentFrameNo?.()??frame))*1000/60, punt=g=>({rojo:g.redScore,azul:g.blueScore});
 function fin(winner){if(motor){motor.terminar(winner);last=motor.resumen();}motor=null;toque=null;prevScore=null;}
 function iniciar(g){if(motor)fin(null);partido++;terminado=false;const s=rep.state.stadium,m=mapa(s);preview=m;const players=new Map(rep.state.players.filter(p=>p.disc&&p.team.id).map(p=>[p.disc,p.team.id]));m.fichas=g.physicsState.discs.slice(0,128).filter(d=>d?.pos&&d.radius>0&&(players.has(d)||d===g.physicsState.discs[0])).map(d=>[d.pos.x,d.pos.y,d.radius,players.has(d)?(col(rep.state.teamColors?.[players.get(d)]?.inner?.[0])||(players.get(d)===1?"#c84543":"#407ecc")):col(d.color)||"#ffffff"]);motor=crearEstadisticas();prevScore=punt(g);prevClock=g.timeElapsed;motor.iniciar({x:m.bgWidth||m.width,y:m.bgHeight||m.height,arcos:m.goals.filter(v=>Math.abs(v[0]-v[2])<3).map(v=>({x:v[0],y0:Math.min(v[1],v[3]),y1:Math.max(v[1],v[3]),equipo:eq(v[4])}))},prevScore,prevClock>1||prevScore.rojo+prevScore.azul>0);}
 function contacto(id,via){const j=rep?.state.players.find(j=>j.id===id);const equipo=eq(j?.team?.id);if(!motor||!equipo)return;toque={id,autor:j.name,equipo,t:t(),via};motor.toque(toque);}
 function tick(){frame++;const g=rep.state.gameState;if(!g){if(motor)fin(null);return;}if(terminado)return;
  if(!motor||g.timeElapsed+.5<prevClock||g.redScore<prevScore.rojo||g.blueScore<prevScore.azul)iniciar(g);
  const sc=punt(g);
  for(const k of ["rojo","azul"])if(sc[k]===prevScore[k]+1&&sc[k=== "rojo"?"azul":"rojo"]===prevScore[k==="rojo"?"azul":"rojo"]){
   const d=toque&&t()-toque.t<8000?{...toque,equipoAutor:toque.equipo,propio:toque.equipo!==k}:null;
   const atribucion=motor.gol(sc,k,d,t());if(goals.length<1500)goals.push({partido,ms:t(),reloj:g.timeElapsed,equipo:k,autor:d?.autor||null,asistente:atribucion?.asistente||null,propio:!!d?.propio,score:sc});toque=null;
  }
  motor.marcador(sc);prevScore=sc;prevClock=g.timeElapsed;
  if(frame%5===0){const ball=g.physicsState.discs[0];motor.muestra({t:t(),reloj:g.timeElapsed,jugadores:rep.state.players.filter(j=>j.disc&&eq(j.team.id)).map(j=>({id:j.id,nombre:j.name,equipo:eq(j.team.id),x:j.disc.pos.x,y:j.disc.pos.y})),b:ball?.pos});}
 }
 rep=API.Replay.read(new Uint8Array(b),{onGameTick:tick,onPlayerBallKick:id=>contacto(id,"patada"),onCollisionDiscVsDisc:(d1,p1,d2,p2)=>{if(d1===0&&p2!=null)contacto(p2,"contacto");else if(d2===0&&p1!=null)contacto(p1,"contacto");},onGameStart:()=>{if(rep?.state.gameState)iniciar(rep.state.gameState);},onGameEnd:id=>{if(motor){tick();fin(eq(id));}terminado=true;},onGameStop:()=>{if(motor)fin(null);terminado=false;}});
 try{preview=mapa(rep.state.stadium);if(rep.state.gameState)iniciar(rep.state.gameState);rep.setSpeed(1);for(let ms=1000;ms<=frames*1000/60+1000;ms+=1000){clock.now=ms;clock.cb?.();}if(motor)fin(null);return {duration:frames*1000/60,preview,partidos:partido,goals,stats:last};}finally{rep.destroy();}
}
async function listar(carpetas,extras=[]){const encontrados=new Set();for(const d of carpetas){try{for(const e of await fs.promises.readdir(d,{withFileTypes:true})){if(e.isFile()&&/\.hbr2$/i.test(e.name))encontrados.add(path.join(d,e.name));if(encontrados.size>=1200)break;}}catch{}}for(const f of extras)encontrados.add(f);
 const filas=[];for(const ruta of encontrados){let fd;try{const stat=await fs.promises.lstat(ruta);if(!stat.isFile()||stat.size>MAX)continue;fd=await fs.promises.open(ruta,"r");const head=Buffer.alloc(12);const {bytesRead}=await fd.read(head,0,12,0);let duration=null;try{duration=leerCabecera(head.subarray(0,bytesRead))*1000/60;}catch{}filas.push({ruta,nombre:path.basename(ruta),fecha:stat.mtimeMs,size:stat.size,duration});}catch{}finally{await fd?.close();}}
 return filas.sort((a,b)=>b.fecha-a.fecha);
}
function ejecutar(ruta,modo){let worker;const promise=new Promise((resolve,reject)=>{worker=new Worker(__filename.replace(/app\.asar([\\/])/,"app.asar.unpacked$1"),{workerData:{ruta,modo}});const timer=setTimeout(()=>{worker.terminate();reject(Error("La grabación tardó demasiado en procesarse."));},30000);worker.once("message",r=>{clearTimeout(timer);r.error?reject(Error(r.error)):resolve(r.result);});worker.once("error",e=>{clearTimeout(timer);reject(e);});worker.once("exit",()=>{clearTimeout(timer);reject(Error("Análisis interrumpido."));});});return {promise,cancel:()=>worker?.terminate()};}
if(!isMainThread&&workerData?.ruta){try{parentPort.postMessage({result:procesar(workerData.ruta,workerData.modo)});}catch(e){parentPort.postMessage({error:String(e.message||"No se pudo interpretar la grabación.").slice(0,190)});}}
module.exports={leerCabecera,listar,procesar,ejecutar,nucleo};
