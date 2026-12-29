const assert=require("node:assert/strict"),fs=require("fs"),os=require("os"),path=require("path");
const {nucleo,leerCabecera,listar,procesar,ejecutar}=require("../replays");
(async()=>{const dir=fs.mkdtempSync(path.join(os.tmpdir(),"t3a-replay-"));try{
 const clock={now:0},API=nucleo(clock),s=API.Room.sandbox({}, {requestAnimationFrame:()=>0,cancelAnimationFrame:()=>{}});
 s.setSimulationSpeed(0);s.playerJoin(1,"JSM","cl","23","","");s.setPlayerTeam(1,1,0);s.startGame(0);
 const disc=s.gameState.physicsState.discs[0];disc.pos.x=310;disc.speed.x=7;
 s.startRecording();const r=API.Replay.readAll(s.stopRecording());r.totalFrames=300;const bytes=API.Replay.writeAll(r),archivo=path.join(dir,"test.hbr2");fs.writeFileSync(archivo,bytes);
 assert.equal(leerCabecera(Buffer.from(bytes)),300);assert.throws(()=>leerCabecera(Buffer.from("invalid")));
 const data=procesar(archivo,"detalle");assert.equal(data.duration,5000);assert.equal(data.stats.score.rojo,1);assert.equal(data.goals.length,1);assert.equal(data.goals[0].autor,null);assert.equal(data.goals[0].asistente,null);assert(data.goals[0].ms>=0&&data.goals[0].ms<=data.duration);assert.equal(data.preview.name,"Classic");
 const list=await listar([dir]);assert.equal(list.length,1);assert.equal(list[0].duration,5000);
 const worker=await ejecutar(archivo,"detalle").promise;assert.deepEqual(worker.stats.score,data.stats.score);
 const payload=await ejecutar(archivo,"datos").promise;const mock=Buffer.concat([Buffer.from(payload.header),require("zlib").deflateRawSync(payload.raw)]);assert.equal(leerCabecera(mock),300);
 assert.equal(API.Replay.read(new Uint8Array(mock)).length(),5000);
 const pkg=require("../package.json");for(const f of ["replays.js","replays-ui.js","replays.css","gigliotti.js"])assert(pkg.build.files.includes(f));assert(pkg.build.asarUnpack.includes("replays.js"));assert(pkg.build.asarUnpack.includes("estadisticas.js"));
 console.log("OK: biblioteca HBR2, descompresión acotada, worker, detección gol sin autor inventado, datos para reproductor y empaquetado.");
 }finally{fs.rmSync(dir,{recursive:true,force:true});}})().catch(e=>{console.error(e.message);process.exitCode=1;});
