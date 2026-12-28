const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {presentacionSala}=require('../presentacion');
global.window={};global.CanvasRenderingContext2D=class{fillText(){} drawImage(){}};
const N={juego:'game',estadio:'stadium',limiteX:'width',limiteY:'height',exportar:'exportar',jugadores:'players',disco:'disc',fisica:'physics',discos:'discs',pos:'p',radio:'radius',color:'color',segDe:'from',segA:'to',segPos:'p',segCurva:'curve'};
presentacionSala(N);window.__TP.ajustar({redT3A:true});
const seg=(p,q,curve=Infinity)=>({from:{p},to:{p:q},curve});
let count=0;
for(const f of ['futsal_x5.hbs','x4_bazinga.hbs','x7_lhl.hbs']){
 const m=JSON.parse(fs.readFileSync(path.join(__dirname,'../ia/canchas',f)));
 const stadium={width:m.width,height:m.height,exportar:()=>JSON.stringify(m)};
 const discs=[{p:{x:0,y:0},radius:6},...m.discs.filter(d=>d.pos).map(d=>({p:{x:d.pos[0],y:d.pos[1]},radius:d.radius,color:d.color}))];
 window.__TP.preparar({game:{stadium,physics:{discs}},players:[]});
 for(const side of [-1,1]){
  const g=m.goals.find(g=>Math.sign(g.p0[0])===side), x=g.p0[0], y0=Math.min(g.p0[1],g.p1[1]),y1=Math.max(g.p0[1],g.p1[1]);
  const post=discs.filter(d=>Math.abs(d.p.x-x)<15&&Math.abs(d.p.y-y0)<=10)[0];
  const a=post?.p.x??x;
  const tests=m.segments.filter(s=>s.color&&s.vis!==false).map(s=>[m.vertexes[s.v0],m.vertexes[s.v1]]).filter(([p,q])=>[p,q].every(v=>Math.abs(v.x-a)<100&&v.y>=y0-10&&v.y<=y1+10&&(v.x-a)*side>=-2)&&Math.max((p.x-a)*side,(q.x-a)*side)>10);
  assert(tests.length>=3,f+' '+side);
  for(const [p,q] of tests){assert(window.__TP.ocultarSegmento(seg(p,q)),f+JSON.stringify([p,q]));count++;}
  assert(!window.__TP.ocultarSegmento(seg({x:a,y:y0},{x:a,y:y1})));
  assert(!window.__TP.ocultarSegmento(seg({x:a,y:y0-80},{x:a,y:y0})));
  assert(!window.__TP.ocultarSegmento(seg({x:a-side*40,y:y0},{x:a,y:y0})));
 }
}
window.__TP.ajustar({redT3A:false});
assert(!window.__TP.ocultarSegmento(seg({x:1200,y:-110},{x:1252,y:-110})));
console.log('OK: '+count+' segmentos exteriores de arcos de tres mapas; líneas de campo conservadas');
