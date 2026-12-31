"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),{crearServicio}=require("../social/servidor.cjs"),{crearCliente,direccion}=require("../grupos-cliente.cjs");
(async()=>{
 let t=Date.now();const ids=Array.from({length:5},(_,i)=>String(123456789012345670n+BigInt(i)));
 const {server,ejecutar}=crearServicio({ahora:()=>t,identificar:async token=>{if(!ids.includes(token))throw Object.assign(Error("No autorizado"),{status:403});return{id:token,nombre:"Jugador "+token.at(-1),usuario:"j"+token.at(-1),foto:null};},iceServers:[]});
 await new Promise(r=>server.listen(0,"127.0.0.1",r));
 try{
 const url="http://127.0.0.1:"+server.address().port;assert(!direccion("http://example.com"));assert(!direccion("https://u:p@example.com"));assert(direccion(url));
 const clients=ids.map(()=>crearCliente({url}));await assert.rejects(clients[0].login("bad"));
 await Promise.all(clients.map((c,i)=>c.login(ids[i])));
 const [a,b,c,d,e]=clients;const act=(cl,x,z)=>cl.accion(x,z);
 const code=(await act(a,"crear")).estado.grupo.codigo;assert(code.length>=16);
 await act(a,"solicitar",{id:ids[1]});assert.equal((await act(b,"estado")).estado.solicitudes[0].id,ids[0]);
 await act(b,"aceptar",{id:ids[0]});assert.equal((await act(a,"estado")).estado.amigos[0].id,ids[1]);
 await act(a,"invitar",{id:ids[1]});assert.equal((await act(b,"estado")).estado.invitaciones[0].codigo,code);
 await act(b,"unir",{codigo:code});await act(c,"unir",{codigo:code});await act(d,"unir",{codigo:code});
 await assert.rejects(act(e,"unir",{codigo:code}),/lleno/);await assert.rejects(act(e,"mensaje",{texto:"hola"}),/grupo/);
 await act(a,"mensaje",{texto:"<b>hola</b>"});assert.equal((await act(b,"estado")).estado.grupo.mensajes[0].texto,"<b>hola</b>");
 assert.equal((await act(e,"estado")).estado.grupo,null);
 await act(a,"voz",{activa:true,mute:false});const bv=(await act(b,"voz",{activa:true,mute:false})).estado.grupo.miembros.find(p=>p.id===ids[1]);
 await act(a,"senal",{id:ids[1],epoca:bv.epoca,dato:{tipo:"offer",sdp:"test"}});
 assert.equal((await act(b,"estado")).estado.senales[0].de,ids[0]);assert.equal((await act(b,"estado")).estado.senales.length,0);
 await assert.rejects(act(e,"senal",{id:ids[1],epoca:bv.epoca,dato:{tipo:"offer",sdp:"test"}}));
 await act(b,"voz",{activa:true,mute:true});assert((await act(a,"estado")).estado.grupo.miembros.find(p=>p.id===ids[1]).mute);
 await assert.rejects(act(c,"expulsar",{id:ids[1]}));await act(a,"expulsar",{id:ids[3]});assert.equal((await act(d,"estado")).estado.grupo,null);
 await act(a,"salir");assert.equal((await act(b,"estado")).estado.grupo.lider,ids[1]);
 t+=46e3;assert.equal((await act(b,"estado")).estado.grupo,null);
 assert(!fs.readFileSync("grupos-ui.js","utf8").includes("requestAnimationFrame"));
 assert(!fs.readFileSync("grupos-ui.js","utf8").includes("keydown"));
 const pkg=require("../package.json");for(const f of ["grupos-config.json","grupos-ui.js","grupos-cliente.cjs","grupos.css"])assert(pkg.build.files.includes(f));
 console.log("OK: transporte HTTP, identidad, amigos, invitación, grupo de 4, chat, señales de voz privadas, silencio, expulsión, caducidad y aislamiento.");
 }finally{server.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
