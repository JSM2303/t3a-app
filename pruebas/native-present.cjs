"use strict";
const assert=require("node:assert/strict");
const {EventEmitter}=require("node:events");
const {PassThrough}=require("node:stream");
const {crearPresentador}=require("../native-present.cjs");
const wait=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{
 let allowed=false,proc=null,launches=0,clock=1000;
 const z={hwnd:"abc",webContents:{capturePage:()=>{throw Error("CPU capture prohibited");}}};
 const presenter=crearPresentador({ruta:()=>"fake",fuente:()=>allowed?z:null,existe:()=>true,interval:5,ahora:()=>clock,
  lanzar:(exe,args,options)=>{
   assert.equal(exe,"fake");assert.deepEqual(args,["abc",String(process.pid)]);assert.equal(options.stdio[0],"ignore");
   launches++;proc=new EventEmitter();proc.stdout=new PassThrough();const p=proc;proc.kill=()=>{p.killed=true;};
   return proc;
  }});
 assert.equal(presenter.abrir().activo,true);await wait(25);assert.equal(launches,0);
 allowed=true;await wait(25);assert.equal(launches,1);
 proc.stdout.write("GPU 4318\nREADY RAW\nSTAT 144 120 24 9 1\n");
 assert.equal(presenter.info().origin,144);assert.equal(presenter.info().fps,120);assert.equal(presenter.info().descartados,24);assert.equal(presenter.info().gpu,4318);assert.equal(presenter.info().rawOk,true);
 allowed=false;presenter.actualizar();assert.ok(proc.killed);assert.equal(presenter.info().visible,false);
 allowed=true;await wait(25);assert.equal(launches,2);
 proc.stdout.write("STOP\n");assert.equal(presenter.info().activo,false);assert.ok(proc.killed);
 presenter.abrir();await wait(25);clock+=6500;await wait(25);assert.equal(presenter.info().activo,false);assert.match(presenter.info().estado,/Sin respuesta/);
 // Raw-only does not depend on GPU presentation and accepts only aggregate statistics.
 const raw=crearPresentador({ruta:()=>"fake",fuente:()=>allowed?z:null,existe:()=>true,interval:5,soloRaw:true,
  lanzar:(exe,args)=>{assert.deepEqual(args,["abc",String(process.pid),"--raw-only"]);proc=new EventEmitter();proc.stdout=new PassThrough();proc.kill=()=>{};return proc;}});
 raw.abrir();await wait(25);proc.stdout.write("READY RAW\nSTAT 0 0 0 16 0\n");
 assert.equal(raw.info().raw,16);assert.equal(raw.info().visible,false);assert.match(raw.info().estado,/medición/);
 allowed=false;raw.actualizar();assert.equal(raw.info().raw,16);assert(raw.info().activo);raw.cerrar();
 // Optional anonymous signals; no signals in measurement mode or unfocused.
 let pulses=0;
 const prioridad=crearPresentador({ruta:()=>"fake",fuente:()=>allowed?z:null,existe:()=>true,interval:5,soloRaw:true,pulso:()=>pulses++,
  lanzar:(exe,args)=>{assert.equal(args.at(-1),"--raw-priority");proc=new EventEmitter();proc.stdout=new PassThrough();proc.kill=()=>{};return proc;}});
 allowed=true;prioridad.abrir(true);await wait(25);
 proc.stdout.write("PULSE\n");assert.equal(pulses,0);
 proc.stdout.write("READY RAW\nPULSE\nPULSE\nSTAT 0 0 0 12 0\n");assert.equal(pulses,2);assert.equal(prioridad.info().pulsos,2);
 assert.match(prioridad.info().estado,/prioridad/);allowed=false;proc.stdout.write("PULSE\n");assert.equal(pulses,2);
 prioridad.cerrar();proc.stdout.write("PULSE\n");assert.equal(pulses,2);
 console.log("GPU: sin transporte de bitmaps, métricas separadas, espera, cierre y watchdog OK");
})().catch(e=>{console.error(e);process.exitCode=1;});
