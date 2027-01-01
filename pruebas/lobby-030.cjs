// Acciones reales del menú, con puente IPC simulado: sin Electron, red ni temporizadores.
const assert=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm"),path=require("node:path");
const root=path.resolve(__dirname,".."),source=fs.readFileSync(path.join(root,"inicio.js"),"utf8"),html=fs.readFileSync(path.join(root,"interfaz.html"),"utf8");
assert(!/requestAnimationFrame|setInterval|river\.inicioFondo\(/.test(source));
const ids=[...html.matchAll(/\bid="([^"]+)"/g)].map(m=>m[1]);assert.equal(new Set(ids).size,ids.length);
function node(){return {hidden:true,children:[],dataset:{},classList:{toggle(){}},style:{},textContent:"",innerHTML:"",value:"",open:false,focus(){},click(){this.onclick?.();},replaceChildren(){this.children=[];},append(...b){this.children.push(...b);},showModal(){this.open=true;},close(){this.open=false;},querySelectorAll(){return [];}};}
const nodes=Object.fromEntries(ids.map(x=>[x,node()])),actions=["jugar","perfiles","sala","ajustes","link","discord","replays","clips","entrenar"].map(x=>Object.assign(node(),{dataset:{lobby:x}}));nodes.inicio.querySelectorAll=()=>actions;
const calls=[],h={},window={buscarSalasPrincipal:()=>calls.push(["lista-principal"])},aj={perfiles:[{id:"j",nombre:"JSM",avatar:"JS"}],perfilActivo:"j",salasRecientes:[{codigo:"ABC",nombre:"T3A"}]};
let agenda={fecha:"2026-12-30",hoy:"2026-12-30",filas:[{hora:"22:00",partido:"AMISTOSO / INTERNO"},{hora:"22:30",partido:"OFI VS EXILED"}]};
const river={cronograma:async()=>agenda,ajustes:async()=>({abrirEnInicio:true}),panel:open=>calls.push(["panel",open]),competitivo:async()=>({rango:"Bronce",puntos:25,meta:100,desde:0,partidos:5,goles:2,mvps:1}),salaActual:async()=>({link:"https://www.haxball.com/play?c=ABC"}),copiar:async link=>calls.push(["copiar",link]),entrenar:()=>calls.push(["entrenar"]),alCerrarInicio:f=>h.close=f,alCompetitivo:f=>h.stats=f};
const ctx=vm.createContext({window,$:id=>nodes[id],aj,river,URL,document:{createElement:node,querySelector:node,addEventListener:(e,f)=>h[e]=f},abierta:null,avatarHtml:p=>p.avatar,abrir:n=>{ctx.abierta=n;calls.push(["abrir",n]);},cerrar:()=>ctx.abierta=null,abrirReplays:()=>calls.push(["replays"]),cerrarReplays:()=>{},abrirVisor:()=>calls.push(["clips"]),cerrarVisor:()=>{},irCat:n=>calls.push(["cat",n]),entrarDesdePanel:(...a)=>calls.push(["sala",a[0]])});
vm.runInContext(source,ctx);
(async()=>{
 await new Promise(r=>setImmediate(r));assert(window.inicioAbierto());assert.equal(nodes.lobbyName.textContent,"JSM");assert.equal(nodes.lobbyGames.textContent,5);
 actions.find(a=>a.dataset.lobby==="jugar").click();assert.deepEqual(calls.at(-1),["lista-principal"]);
 ctx.abierta=null;assert.equal(nodes.lobbySchedule.children[0].children[0].textContent,"22:00");assert.equal(nodes.lobbySchedule.children[1].children[1].textContent,"OFI VS EXILED");assert.equal(nodes.lobbyScheduleDate.textContent,"HOY");
 agenda={fecha:"2026-12-31",hasta:"2027-01-01",hoy:"2027-01-01",estado:"sin_actividad",filas:[]};await nodes.lobbyScheduleRefresh.onclick();
 assert.equal(nodes.lobbySchedule.children[0].textContent,"No hay actividad programada para hoy.");
 assert.equal(nodes.lobbyScheduleDate.textContent,"31/12/2026 – 01/01/2027");
 agenda={...agenda,hoy:"2027-01-02",sinRed:true};await nodes.lobbyScheduleRefresh.onclick();
 assert.equal(nodes.lobbySchedule.children[0].textContent,"Esperando nuevo cronograma.");
 assert.equal(nodes.lobbyScheduleDate.textContent,"HOY · sin conexión");
 agenda={fecha:"2026-12-31",hoy:"2027-01-01",filas:[{hora:"22:00",partido:"OFI VS EXILED"}]};await nodes.lobbyScheduleRefresh.onclick();
 assert.equal(nodes.lobbySchedule.children[0].textContent,"Esperando nuevo cronograma.");
 agenda={fecha:"2027-01-01",hoy:"2027-01-01",estado:"esperando",filas:[]};await nodes.lobbyScheduleRefresh.onclick();
 assert.equal(nodes.lobbySchedule.children[0].textContent,"Esperando nuevo cronograma.");
 ctx.abierta=null;await nodes.lobbyInvite.onclick();assert(nodes.lobbyInviteDialog.open);assert.equal(nodes.lobbyInviteLink.value,"https://www.haxball.com/play?c=ABC");
 nodes.lobbyInviteLink.value="https://example.com/play?c=BAD";await nodes.lobbyCopy.onclick();assert(nodes.lobbyInviteStatus.textContent.includes("válido"));
 nodes.lobbyInviteLink.value="ABC";await nodes.lobbyCopy.onclick();assert.deepEqual(calls.at(-1),["copiar","https://www.haxball.com/play?c=ABC"]);
 nodes.lobbyInviteDialog.close();h.close();assert(!window.inicioAbierto());assert.deepEqual(calls.at(-1),["panel",false]);
 window.abrirInicio();assert(window.inicioAbierto());actions.find(a=>a.dataset.lobby==="entrenar").click();assert(!window.inicioAbierto());assert.deepEqual(calls.at(-1),["entrenar"]);
 const pkg=require("../package.json");assert(pkg.build.files.includes("lobby.css"));assert(fs.existsSync(path.join(root,"recursos/lobby-estadio.webp")));
 assert(html.includes('src="recursos/logo.png" alt="Escudo original T3A"'));assert(html.includes('++clipPedido; $("visorCuerpo").replaceChildren()'));
 console.log("OK: lobby sin bucle, acciones, perfil, cronograma, enlace validado, liberación del panel y recursos.");
})().catch(e=>{console.error(e);process.exitCode=1});
