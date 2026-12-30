"use strict";
const assert=require("node:assert/strict");
const {EventEmitter}=require("node:events");
const {PassThrough}=require("node:stream");
const {header,imagen,crearPresentador,MAGIC}=require("../native-present.cjs");
const wait=ms=>new Promise(r=>setTimeout(r,ms));
const image={isEmpty:()=>false,getScaleFactors:()=>[1,2],getSize:s=>({width:2*s,height:3*s}),toBitmap:({scaleFactor:s})=>Buffer.alloc(2*s*3*s*4,42)};
const z={hwnd:"abc",top:10,clientHeight:100,width:100};
const f=imagen(image,z,7);
assert.equal(f.h.readUInt32LE(0),MAGIC);
assert.equal(f.h.readUInt32LE(4),4);
assert.equal(f.h.readUInt32LE(8),6);
assert.equal(f.h.readUInt32LE(20),96);
assert.equal(f.h.readUInt32LE(24),7);
assert.equal(header(2570,100,0,100,2570*100*4,1),null);
assert.equal(header(10,10,100,100,400,1),null);
assert.equal(header(10,10,0,100,399,1),null);
assert.equal(imagen({...image,isEmpty:()=>true},z,0),null);
(async()=>{
 let allowed=false,proc=null,writes=[],capturas=0;
 z.webContents={capturePage:async()=>{capturas++;return image;}};
 const presenter=crearPresentador({ruta:()=>"fake",fuente:()=>allowed?z:null,existe:()=>true,interval:5,
  lanzar:()=>{
   proc=new EventEmitter();proc.stdin=new PassThrough();proc.stdout=new PassThrough();
   proc.stdin.on("data",d=>writes.push(d));proc.kill=()=>{proc.killed=true;};
   return proc;
  }});
 assert.equal(presenter.abrir().activo,true);await wait(20);assert.equal(proc,null);
 allowed=true;await wait(35);assert.ok(capturas>0);assert.ok(writes.length>=2);
 proc.stdout.write("READY RAW\nSTAT 24 9 1\n");await wait(2);
 assert.equal(presenter.info().fps,24);assert.equal(presenter.info().visible,true);assert.equal(presenter.info().rawOk,true);
 allowed=false;presenter.actualizar();assert.ok(proc.killed);assert.equal(presenter.info().visible,false);
 allowed=true;await wait(30);proc.stdout.write("STOP\n");await wait(5);
 assert.equal(presenter.info().activo,false);assert.ok(proc.killed);
 console.log("Presentador: validación, espera de sala, cuadros, métricas y retorno al original OK");
})().catch(e=>{console.error(e);process.exitCode=1;});
