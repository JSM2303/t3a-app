// Geometría de la red original de T3A, cache, fuerza, reposo, pausa y modo simple.
const assert=require("node:assert/strict"),fs=require("node:fs"),{presentacionSala}=require("../presentacion");
let creados=0;
class Context{
 constructor(canvas){this.canvas=canvas;this.trazos=[];this.path=[];this.copias=[];}
 save(){} restore(){} beginPath(){this.path=[];} closePath(){}
 moveTo(x,y){this.path.push(["M",x,y]);} lineTo(x,y){this.path.push(["L",x,y]);}
 stroke(){this.trazos.push({color:this.strokeStyle,path:this.path.slice(),ancho:this.lineWidth});} fill(){}
 fillText(){} drawImage(img){this.copias.push(img);} scale(){} translate(){}
 createLinearGradient(){return {addColorStop(){}};} getTransform(){return {a:1,b:0,c:0,d:1,e:1500,f:600};}
}
class Canvas{constructor(){this.width=3000;this.height=1200;this.ctx=new Context(this);}getContext(){return this.ctx;}}
global.CanvasRenderingContext2D=Context;global.window={};global.document={createElement:()=>{creados++;return new Canvas();}};
const N={sinHooksCanvas:true,juego:"game",estadio:"stadium",limiteX:"width",limiteY:"height",mapaLocal:e=>e.map,jugadores:"players",disco:"disc",fisica:"physics",discos:"discs",pos:"p",radio:"radius",color:"color"};
presentacionSala(N);const tp=window.__TP;tp.ajustar({redT3A:true});
const mapa=JSON.parse(fs.readFileSync(require.resolve("../ia/canchas/futsal_x5.hbs"),"utf8"));
const state={game:{stadium:{width:mapa.width,height:mapa.height,map:mapa},physics:{discs:[{p:{x:0,y:0},radius:6},...mapa.discs.filter(d=>d.pos).map(d=>({p:{x:d.pos[0],y:d.pos[1]},radius:d.radius,color:d.color}))]}},players:[]};
const previo=JSON.stringify(state),c=new Canvas().ctx;
tp.preparar(state);tp.dibujar(c,state);assert.equal(creados,2);assert.equal(c.copias.length,2);
for(let i=0;i<100;i++)tp.dibujar(c,state);assert.equal(creados,2,"100 fotogramas quietos reutilizan los dos mismos bitmaps");
assert.equal(c.copias[0],c.copias[200]);assert.equal(c.copias[1],c.copias[201]);
const fil=c.copias[1].ctx.trazos.find(x=>x.color==="rgba(241,247,249,.86)");assert(fil);assert(fil.path.filter(p=>p[0]==="M").length>20);
const diagonales=new Set();for(let i=1;i<fil.path.length;i++){const a=fil.path[i-1],b=fil.path[i];if(b[0]==="L"){const dx=b[1]-a[1],dy=b[2]-a[2];if(Math.abs(dx)>.01&&Math.abs(dy)>.01)diagonales.add(Math.sign(dx*dy));}}
assert.deepEqual([...diagonales].sort(),[-1,1],"tejido diagonal en las dos direcciones");
const onda=()=>tp.estado().redReplay.ondas.find(a=>a.x>0).onda;
tp.redReplay({equipo:"rojo",lado:1,y:32,velocidad:3},60);tp.dibujar(c,state);const suave=onda(),copias=c.copias.length;
tp.redReplay({equipo:"rojo",lado:1,y:32,velocidad:12},60);tp.dibujar(c,state);const fuerte=onda();assert(fuerte>suave&&suave>0);assert.equal(c.copias.length,copias+1,"sólo el arco que recibe el gol se dibuja con vectores");assert.equal(tp.estado().redReplay.ondas.find(a=>a.x<0).onda,0);
const malla=c.trazos.filter(x=>x.color==="rgba(241,247,249,.86)").at(-1).path;
tp.dibujar(c,state);assert.deepEqual(c.trazos.filter(x=>x.color==="rgba(241,247,249,.86)").at(-1).path,malla,"la deformación pausada es idéntica");
tp.redReplay({equipo:"rojo",lado:1,y:32,velocidad:12},270);tp.dibujar(c,state);assert(onda()<0,"retroceso elástico");
tp.redReplay({equipo:"rojo",lado:1,y:32,velocidad:12},1450);tp.dibujar(c,state);assert.equal(onda(),0);assert.equal(creados,2,"el reposo vuelve al cache original");
assert.equal(JSON.stringify(state),previo,"la malla jamás altera posiciones, postes ni física");
tp.ajustar({redT3A:false});let n=c.copias.length;tp.dibujar(c,state);assert.equal(c.copias.length,n,"competitivo evita todas las redes decorativas");
console.log("OK: malla de rombos, cache de 100 cuadros, fuerza, arco correcto, onda pausada, rebote, reposo y física intacta.");
// Una pelota en el fondo o una esquina debe quedar contenida incluso después
// de que expire la onda y mientras la simulación mantiene el balón inmóvil.
tp.ajustar({redT3A:true});
const b=state.game.physics.discs[0],antesB=JSON.stringify(b);
const polyContiene=(p,x,y)=>{
 let dentro=false;
 for(let i=0,j=p.length-1;i<p.length;j=i++){
   const [,xi,yi]=p[i],[,xj,yj]=p[j];
   if((yi>y)!==(yj>y)&&x<(xj-xi)*(y-yi)/(yj-yi)+xi)dentro=!dentro;
 }return dentro;
};
const fondoReal=(sg)=>{
 const g=mapa.goals.find(g=>Math.sign(g.p0[0])===sg);
 const ymin=Math.min(g.p0[1],g.p1[1]),ymax=Math.max(g.p0[1],g.p1[1]),xg=g.p0[0];
 const net=mapa.segments.map(seg=>[mapa.vertexes[seg.v0],mapa.vertexes[seg.v1]]).find(([p,q])=>Math.abs(p.x-q.x)<1&&sg*(p.x-xg)>10&&sg*(p.x-xg)<100&&Math.abs(Math.min(p.y,q.y)-ymin)<4&&Math.abs(Math.max(p.y,q.y)-ymax)<4);
 assert(net);return {x:net[0].x,ymin,ymax};
};
for(const sg of [-1,1]){
 const a=fondoReal(sg);
 for(const y of [(a.ymin+a.ymax)/2,a.ymin+b.radius-1,a.ymax-b.radius+1]){
  b.p={x:a.x+sg*2,y};
  for(const edad of [60,270,1450,4000]){
    tp.redReplay({equipo:sg===1?'rojo':'azul',lado:sg,y,velocidad:12},edad);
    c.trazos=[];tp.dibujar(c,state);
    const borde=c.trazos.filter(t=>t.color==="rgba(222,232,237,.94)").find(t=>Math.sign(t.path[0][1])===sg);
    assert(borde,"el arco con presión se dibuja aun sin onda");
    for(let i=0;i<32;i++){
      const z=i*Math.PI*2/32;
      assert(polyContiene(borde.path,b.p.x+Math.cos(z)*b.radius*.98,b.p.y+Math.sin(z)*b.radius*.98), "contorno contiene el disco, lado "+sg+" edad "+edad+" y "+y);
    }
  }
 }
}
b.p={x:0,y:0};assert.equal(JSON.stringify(b),antesB);tp.redReplay(null,Infinity);c.trazos=[];const cuenta=creados;tp.dibujar(c,state);assert.equal(creados,cuenta);
console.log("OK: profundidad real, disco completo dentro de la red, ambos lados y esquinas, incluso tras detenerse; sin cambio de física.");
