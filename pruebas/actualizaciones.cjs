const assert=require("node:assert/strict"),{EventEmitter}=require("node:events"),{crearActualizador}=require("../actualizaciones");
class Token{constructor(){this.cancelado=false;}cancel(){this.cancelado=true;this.onCancel?.();}}
const espera=()=>new Promise(r=>setImmediate(r));
class Simulador extends EventEmitter{
 constructor(){super();this.busquedas=0;this.descargas=0;this.instalaciones=0;this.nueva="0.2.2";}
 async checkForUpdates(){this.busquedas++;this.emit("update-available",{version:this.nueva});}
 downloadUpdate(token){this.descargas++;return new Promise((resolve,reject)=>{this.resolve=resolve;token.onCancel=()=>reject(new Error("cancelada"));});}
 terminar(){this.emit("update-downloaded",{version:this.nueva});this.resolve();}
 quitAndInstall(silent,restart){assert(silent&&restart);this.instalaciones++;}
}
(async()=>{
 let segura=true,auto=true;const sim=new Simulador(),vistos=[];
 const c=crearActualizador({updater:sim,Token,seguro:()=>segura,automatico:()=>auto,publicar:s=>vistos.push(s),version:"0.2.1"});
 assert.equal(sim.autoDownload,false);assert.equal(sim.autoInstallOnAppQuit,false);assert.equal(sim.allowDowngrade,false);assert.equal(sim.allowPrerelease,false);
 segura=false;assert.equal(c.buscar(),false);assert.equal(sim.busquedas,0);
 segura=true;assert(c.buscar());await espera();assert.equal(sim.descargas,0);assert.equal(c.estado().estado,"disponible");
 // Cancelar el aviso sin descargar ni instalar.
 c.cancelar();c.tick();await espera();assert.equal(sim.descargas,0);assert.equal(sim.instalaciones,0);
 // Aceptar explícitamente; si entra a una sala se detiene.
 assert(c.instalar());await espera();assert.equal(sim.descargas,1);sim.emit("download-progress",{percent:52.2});assert.equal(c.estado().porcentaje,52);
 segura=false;c.tick();await espera();assert.equal(c.estado().estado,"disponible");assert.equal(c.estado().pendienteSala,true);
 c.tick();assert.equal(sim.descargas,1);segura=true;c.tick();await espera();assert.equal(sim.descargas,2);
 // Cancelar una descarga aceptada: no se vuelve a intentar sola.
 c.cancelar();await espera();c.tick();assert.equal(sim.descargas,2);assert.equal(sim.instalaciones,0);
 assert(c.instalar());await espera();assert.equal(sim.descargas,3);
 segura=false;sim.terminar();await espera();assert.equal(c.estado().estado,"lista");assert.equal(sim.instalaciones,0);
 segura=true;c.tick();assert.equal(sim.instalaciones,1);c.tick();assert.equal(sim.instalaciones,1);
 const otro=new Simulador();auto=false;const d=crearActualizador({updater:otro,Token,seguro:()=>segura,automatico:()=>auto,publicar:()=>{},version:"0.2.1"});
 assert.equal(d.buscar(),false);assert(d.buscar(true));await espera();assert.equal(otro.descargas,0);
 assert.equal(d.estado().estado,"disponible");d.buscar(true);await espera();assert.equal(otro.descargas,0);
 assert(d.instalar());await espera();assert.equal(otro.descargas,1);otro.terminar();await espera();assert.equal(otro.instalaciones,1);
 const fs=require("node:fs"),ui=fs.readFileSync("interfaz.html","utf8"),main=fs.readFileSync("main.js","utf8");
 assert(ui.includes('id="cartelActAhora">Actualizar</button>'));assert(ui.includes('id="cartelActDespues">Cancelar</button>'));
 assert(main.includes("versionesAvisadas.has(a.nueva)"));assert(main.includes("actualizadorT3A?.cancelar()"));
 console.log("OK: busca automáticamente, espera confirmación, cancelar no descarga ni instala, pausa al jugar y reinicia sólo al aceptar.");
})().catch(e=>{console.error(e);process.exitCode=1;});
