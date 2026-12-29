// Prueba lógica de la escena sin GPU: reloj, caché de la animación, preferencias y avatar HD.
const assert=require('node:assert/strict');
const {estadioSala,ESTADIO_BASE}=require('../estadio');
const {presentacionSala}=require('../presentacion');
let time=100,canvases=[],reduced=false;
global.performance={now:()=>time};global.matchMedia=()=>({get matches(){return reduced;}});
const m={a:1,b:0,c:0,d:1,e:0,f:0,inverse:()=>({transformPoint:p=>({x:p.x-700,y:p.y-400})})};
class CanvasCtx{
 constructor(canvas){this.canvas=canvas;this.clears=0;this.images=[];this.texts=[];}
 getTransform(){return m;} clearRect(){this.clears++;} drawImage(...args){this.images.push(args);}
 fillText(...args){this.texts.push(args);}
 createLinearGradient(){return {addColorStop(){}};}createRadialGradient(){return {addColorStop(){}};}
}
for(const f of ['save','restore','scale','translate','rotate','beginPath','roundRect','fill','stroke','ellipse','arc','moveTo','lineTo','quadraticCurveTo','closePath','clip','fillRect','rect','setTransform','transform','setLineDash'])CanvasCtx.prototype[f]=()=>{};
class Canvas{constructor(){this.width=this.height=1;this.ctx=new CanvasCtx(this);canvases.push(this);}getContext(){return this.ctx;}toDataURL(){return 'data:image/png;base64,FAKE';}}
global.CanvasRenderingContext2D=CanvasCtx;global.document={createElement:()=>new Canvas()};
global.window={};
const N={juego:'game',estadio:'stadium',limiteX:'width',limiteY:'height',segmentos:'segments',tiempo:'time',golesRojo:'red',golesAzul:'blue',jugadores:'players',id:'id',nombre:'name',disco:'disc',equipo:'team',kitEquipo:'n',pos:'p',radio:'radius'};
estadioSala(N,ESTADIO_BASE);
const cancha=new Canvas();cancha.width=1400;cancha.height=800;
const state={game:{stadium:{width:400,height:200,segments:[]},time:0,red:0,blue:0},players:[]};
const re=window.__RE;
re.mirar(state,1);assert.equal(re.estado().recibimiento,100);
re.dibujar(cancha.ctx,state);assert.equal(re.estado().fallas,0);
const datos=re.estado();assert(datos.totalHinchas>1000);assert.equal(datos.grupos,3);assert(datos.lanzadores>=8);assert(datos.exterior);
assert.equal(datos.fotogramas,8);
const fotos=canvases.filter(c=>c.ctx.images.length===4 && c.ctx.images[0].length===5);
assert.equal(fotos.length,9);
const snapshots=fotos.map(c=>({images:c.ctx.images.length,clears:c.ctx.clears,texts:c.ctx.texts.length}));
const dibujar=()=>{cancha.ctx.images=[];re.dibujar(cancha.ctx,state);return cancha.ctx.images.find(args=>fotos.includes(args[0]))?.[0];};
const primera=dibujar();assert(primera);time=110;assert.equal(dibujar(),primera);
time=175;assert.notEqual(dibujar(),primera);
for(time=176;time<900;time+=3)dibujar();
assert.deepEqual(fotos.map(c=>({images:c.ctx.images.length,clears:c.ctx.clears,texts:c.ctx.texts.length})),snapshots);
time=3000;dibujar();const bienvenida=cancha.ctx.images.length;
const fx=re.estado().efectos;assert(fx.bengalas>0&&fx.humo>0&&fx.luces>0&&fx.chispas>0);assert(fx.total<=34);
const cantidad=canvases.length;for(time=3001;time<3250;time+=3)dibujar();assert.equal(canvases.length,cantidad);
re.ajustar({bengalasTribuna:false,lucesTribuna:false,humoTribuna:false,chispasTribuna:false});dibujar();assert.equal(re.estado().efectos.total,0);
re.ajustar({intensidadTribuna:"intensa",colorBengalas:"blanca"});dibujar();assert(re.estado().efectos.total<=48);assert(re.estado().efectos.bengalas>fx.bengalas);
re.ajustar({intensidadTribuna:"suave"});dibujar();assert(re.estado().efectos.total<=18);
re.ajustar({});
time=5700;state.game.time=5;re.mirar(state,1);dibujar();assert(cancha.ctx.images.length<bienvenida);
state.game.red=1;time=6100;re.mirar(state,1);time=7600;dibujar();assert(re.estado().efectos.chispas>0);
re.ajustar({festejosTribuna:false});dibujar();assert.equal(re.estado().efectos.chispas,0);
re.ajustar({movimientoTribuna:false,bengalasTribuna:false,fuegosBienvenida:false});
const detenido=dibujar();time=6000;assert.equal(dibujar(),detenido);
re.recibir();assert.equal(re.estado().recibimiento,100);
re.ajustar({movimientoTribuna:true,bengalasTribuna:true});re.mirar({game:null},1);time=8000;state.game.time=0;re.mirar(state,1);assert.equal(re.estado().recibimiento,8000);
reduced=true;time=14000;assert.equal(dibujar(),detenido);assert.equal(re.estado().efectos.humo,0);assert.equal(re.estado().efectos.bengalas,0);time=14100;assert.equal(dibujar(),detenido);
assert.equal(re.estado().fallas,0);
assert.equal(re.estado().estilo,"concreto");assert.equal(re.estado().arquitectura,"pabellon");assert.equal(re.estado().niveles,2);const pabellon=re.estado().totalHinchas;
re.ajustar({arenaEstilo:"arena"});re.dibujar(cancha.ctx,state);assert.equal(re.estado().estilo,"arena");assert.equal(re.estado().arquitectura,"anillo");assert.equal(re.estado().niveles,3);const anillo=re.estado().totalHinchas;
re.ajustar({arenaEstilo:"clasico"});re.dibujar(cancha.ctx,state);assert.equal(re.estado().estilo,"clasico");assert.equal(re.estado().arquitectura,"cuatro-tribunas");assert.equal(re.estado().niveles,2);assert(anillo>re.estado().totalHinchas);assert(re.estado().totalHinchas>pabellon);assert.equal(re.estado().fallas,0);
const wAlta=re.estado().anchoTextura,nHinchas=re.estado().totalHinchas;
re.ajustar({arenaEstilo:"clasico",calidadArena:"baja"});re.dibujar(cancha.ctx,state);assert.equal(re.estado().calidad,"baja");assert(re.estado().anchoTextura<=Math.ceil(wAlta*.51));assert.equal(re.estado().totalHinchas,nHinchas);
re.ajustar({arenaEstilo:"clasico",calidadArena:"media"});re.dibujar(cancha.ctx,state);assert.equal(re.estado().calidad,"media");assert(re.estado().anchoTextura<=Math.ceil(wAlta*.76));
re.ajustar({arenaEstilo:"clasico",cacheCompacta:true});re.dibujar(cancha.ctx,state);assert.equal(re.estado().fotogramas,5);assert.equal(re.estado().totalHinchas,nHinchas);
presentacionSala(N);window.__TP.ajustar({relieveFichas:false});
const avatar=new Canvas();avatar.width=avatar.height=64;
const base=new Canvas();base.width=base.height=64;
avatar.__t3aTextoHD={base,texto:'23',args:[32,32],font:'bold 26px Arial',align:'center',baseline:'middle',fill:'#fff',alpha:1,m};
state.players=[{id:42,name:'JSM',team:{n:1},disc:{p:{x:0,y:0},radius:15}}];
window.__TP.arriba(cancha.ctx,state,{sprites:new Map([[42,{a:{canvas:avatar}}]])});
const av=window.__TP.avatar('JSM','rojo');assert.equal(av.id,42);assert.equal(canvases.at(-1).width,256);assert.equal(canvases.at(-1).ctx.texts[0][0],'23');
avatar.__t3aFotoHD={foto:{naturalWidth:400,naturalHeight:300},base};
const photo=window.__TP.avatar('JSM','rojo');assert.equal(photo.id,42);assert.equal(canvases.at(-1).ctx.images[1][0],avatar.__t3aFotoHD.foto);
console.log('OK: '+datos.totalHinchas+' hinchas en tres capas, '+datos.lanzadores+' lanzadores, exterior, recibimiento, 8 fotogramas precalculados inmutables, configuración y avatar HD');
// Cuarto estadio: dos niveles, efectos independientes y caché a ritmo de ambiente.
reduced=false;time=17000;re.ajustar({arenaEstilo:"monumental",intensidadTribuna:"intensa"});
re.mirar({game:null},1);re.mirar(state,1);
time=19000;re.dibujar(cancha.ctx,state);
assert.equal(re.estado().estilo,"monumental");assert.equal(re.estado().arquitectura,"monumental");assert.equal(re.estado().niveles,2);
assert(re.estado().totalHinchas>1000);const fxMon=re.estado().efectos;
assert(fxMon.bengalas>0&&fxMon.chispas>0&&fxMon.humo>0&&fxMon.luces>0);assert(fxMon.total<=48);
const cantidadMon=canvases.length,superficie=canvases.findLast(c=>c.width<=1101&&c.width>500&&c.ctx.clears>0);
assert(superficie);const clears=superficie.ctx.clears;
time=19001;re.dibujar(cancha.ctx,state);assert.equal(superficie.ctx.clears,clears);
time=19040;re.dibujar(cancha.ctx,state);assert(superficie.ctx.clears>clears);assert.equal(canvases.length,cantidadMon);
re.ajustar({arenaEstilo:"monumental",movimientoTribuna:false,bengalasTribuna:false,lucesTribuna:false,humoTribuna:false,chispasTribuna:false,fuegosBienvenida:false,pirotecnia:false});
re.dibujar(cancha.ctx,state);assert.equal(re.estado().efectos.total,0);assert.equal(re.estado().fallas,0);
console.log("OK: Monumental, efectos de recibimiento con presupuesto, caché de composición y modo sin efectos.");

re.ajustar({arenaEstilo:"monumental",ciudadT3A:false});re.dibujar(cancha.ctx,state);assert.equal(re.estado().ciudad,false);
re.ajustar({arenaEstilo:"monumental",ciudadT3A:true});re.dibujar(cancha.ctx,state);assert.equal(re.estado().ciudad,true);
re.ajustar({arenaT3A:false,estadio:"no"});cancha.ctx.images=[];re.dibujar(cancha.ctx,state);assert.equal(cancha.ctx.images.length,0);assert.equal(re.estado().efectos.total,0);
console.log("OK: barrio configurable y ausencia total del estadio en modo competitivo.");

re.ajustar({arenaPersonalizada:true,arenaHormigon:"#156082",hinchaLocal:"#ff9900",ocupacionTribuna:0,banderasTribuna:false});re.dibujar(cancha.ctx,state);assert.equal(re.estado().totalHinchas,0);assert.equal(re.estado().banderas,0);assert.equal(re.estado().lanzadores,0);assert.equal(re.estado().fallas,0);
re.ajustar({arenaPersonalizada:true,ocupacionTribuna:1,banderaEstilo:"diagonal",banderaTexto:"AGUJAS"});re.dibujar(cancha.ctx,state);assert(re.estado().totalHinchas>0);assert(re.estado().banderas>0);assert.equal(re.estado().aj.banderaTexto,"AGUJAS");assert.equal(re.estado().fallas,0);
console.log("OK: personalización de la grada, estadio vacío y reconstrucción de la textura.");

// Los cuatro modelos reciben a los equipos con cobertura de ambos fondos,
// sin saltarse los interruptores de humo y luces ni el presupuesto de efectos.
for(const estilo of ["concreto","arena","clasico","monumental"]){
  re.ajustar({arenaEstilo:estilo,arenaPersonalizada:false,intensidadTribuna:"intensa"});
  time+=10000;re.mirar({game:null},1);re.mirar(state,1);time+=2100;
  re.dibujar(cancha.ctx,state);
  const e=re.estado().efectos;
  assert(e.humo>=4&&e.bengalas>=4&&e.chispas>=2&&e.luces>0,estilo);
  assert(e.total<=48);
  re.ajustar({arenaEstilo:estilo,humoTribuna:false,bengalasTribuna:false,lucesTribuna:false,chispasTribuna:false});
  re.dibujar(cancha.ctx,state);assert.equal(re.estado().efectos.total,0);
}
assert(require("node:fs").readFileSync(require.resolve("../estadio"),"utf8").includes("a.aro=a.aro.transferToImageBitmap()"));
console.log("OK: recibimiento de los cuatro estadios, destellos, interruptores y transferencia del aro al compositor.");
