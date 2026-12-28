// T3A 0.1.8: telemetría local de sólo lectura. No modifica entradas, red ni física.
function crearEstadisticas() {
  const W=12,H=6, equipos=["rojo","azul"], valido=v=>Number.isFinite(v);
  let p=new Map(), meta={}, score={rojo:0,azul:0}, anterior=null, contacto=null, previo=null, amenaza=null, posible=null;
  let estado="esperando", parcial=false, segundos=0, libre=0, posesion={rojo:0,azul:0}, sinAutor=0, ganador=null;
  function iniciar(m={},s={rojo:0,azul:0},incompleto=false){
    p=new Map();meta=m;score={...s};anterior=contacto=previo=amenaza=posible=null;
    estado="jugando";parcial=incompleto;segundos=libre=sinAutor=0;posesion={rojo:0,azul:0};ganador=null;
  }
  function jugador(id,nombre,equipo){
    if(id==null||!equipos.includes(equipo))return null;
    let a=p.get(id);
    if(!a){a={id,nombre:String(nombre||"?"),equipo,equipos:[equipo],goles:0,asistencias:0,autogoles:0,atajadas:0,pases:0,aciertos:0,toques:0,distancia:0,segundos:0,posesion:0,calor:Array(W*H).fill(0)};p.set(id,a);}
    a.nombre=String(nombre||a.nombre);a.equipo=equipo;if(!a.equipos.includes(equipo))a.equipos.push(equipo);return a;
  }
  function limpiar(){contacto=previo=amenaza=posible=null;}
  function trayectoria(b,antes,dt){
    if(!b||!antes||!(dt>0)||!meta.arcos?.length)return null;
    const vx=(b.x-antes.x)/dt,vy=(b.y-antes.y)/dt;
    if(Math.abs(vx)<45||Math.hypot(vx,vy)>2200)return null;
    for(const g of meta.arcos){
      const t=(g.x-b.x)/vx,y=b.y+t*vy;
      if(t>0&&t<.8&&y>g.y0&&y<g.y1)return {g,t};
    }
    return null;
  }
  function muestra(f){
    if(estado!=="jugando")return;
    const lista=f.jugadores||[], t=f.t, reloj=f.reloj;
    const act=new Map();
    for(const j of lista){const a=jugador(j.id,j.nombre,j.equipo);if(a&&valido(j.x)&&valido(j.y))act.set(j.id,j);}
    if(!anterior){anterior={t,reloj,act,b:f.b};return;}
    const real=(t-anterior.t)/1000;
    const dt=valido(reloj)&&valido(anterior.reloj)?reloj-anterior.reloj:0;
    if(!valido(reloj))parcial=true;
    if(real>.8||dt>.5||dt<0){parcial=true;limpiar();anterior={t,reloj,act,b:f.b};return;}
    if(dt<=0){anterior={t,reloj,act,b:f.b};return;}
    segundos+=dt;
    for(const [id,j] of act){
      const a=p.get(id),v=anterior.act.get(id);a.segundos+=dt;
      if(v&&v.equipo===j.equipo){const d=Math.hypot(j.x-v.x,j.y-v.y);if(d<20+dt*220)a.distancia+=d;}
      if(meta.x>0&&meta.y>0){const x=Math.max(0,Math.min(W-1,Math.floor((j.x/meta.x+1)*W/2))),y=Math.max(0,Math.min(H-1,Math.floor((j.y/meta.y+1)*H/2)));a.calor[y*W+x]+=dt;}
    }
    if(contacto&&t-contacto.t<3000&&act.get(contacto.id)?.equipo===contacto.equipo){posesion[contacto.equipo]+=dt;p.get(contacto.id).posesion+=dt;}else libre+=dt;
    const rumbo=trayectoria(f.b,anterior.b,dt);
    if(posible&&f.b&&anterior.b&&t-posible.t>65){
      const mov=Math.hypot(f.b.x-anterior.b.x,f.b.y-anterior.b.y);
      if(t-posible.t<550&&mov>2&&!rumbo&&Math.abs(f.b.x-posible.g.x)>Math.abs(posible.x-posible.g.x)+2){const a=p.get(posible.id);if(a)a.atajadas++;posible=null;}
      else if(t-posible.t>=550)posible=null;
    }
    amenaza=rumbo&&contacto&&contacto.equipo!==rumbo.g.equipo?{...rumbo,t,id:contacto.id}:null;
    anterior={t,reloj,act,b:f.b};
  }
  function toque(d){
    if(estado!=="jugando"||!d)return;
    const a=jugador(d.id,d.autor,d.equipo);if(!a)return;
    if(contacto?.id===d.id&&contacto.equipo===d.equipo){contacto.t=d.t;return;}
    if(contacto&&d.t-contacto.t<=4000){
      const b=p.get(contacto.id);
      if(b&&b.id!==a.id){b.pases++;if(contacto.equipo===d.equipo)b.aciertos++;}
    }
    if(amenaza&&d.t-amenaza.t<240&&d.equipo===amenaza.g.equipo&&anterior?.b&&Math.abs(anterior.b.x-amenaza.g.x)<125){
      posible={id:d.id,g:amenaza.g,t:d.t,x:anterior.b.x};amenaza=null;
    }
    previo=contacto;contacto={...d};a.toques++;
  }
  function ambiguo(){limpiar();}
  function gol(m,eq,d,t){
    if(estado!=="jugando"||!equipos.includes(eq)||!m||m[eq]!==score[eq]+1||m[eq==="rojo"?"azul":"rojo"]!==score[eq==="rojo"?"azul":"rojo"])return;
    score={...m};const a=d&&jugador(d.id,d.autor,d.equipoAutor);
    if(!a)sinAutor++;
    else if(d.propio)a.autogoles++;
    else {
      a.goles++;
      if(contacto?.id===d.id&&previo&&previo.id!==d.id&&previo.equipo===eq&&t-previo.t<=8000){const b=p.get(previo.id);if(b)b.asistencias++;}
    }
    limpiar();anterior=null;
  }
  function marcador(m){
    if(estado!=="jugando")return;
    if(m.rojo!==score.rojo||m.azul!==score.azul){sinAutor+=Math.max(0,m.rojo-score.rojo)+Math.max(0,m.azul-score.azul);parcial=true;score={...m};limpiar();anterior=null;}
  }
  function terminar(eq,m){
    if(estado==="esperando"||estado==="finalizado")return false;
    if(m&&estado==="jugando")marcador(m);
    if(eq&&equipos.includes(eq)&&score[eq]>score[eq==="rojo"?"azul":"rojo"]){estado="finalizado";ganador=eq;return true;}
    if(estado==="jugando")estado="detenido";return false;
  }
  const nota=a=>6+a.goles*1.15+a.asistencias*.75+a.atajadas*.65-a.autogoles*.9+Math.min(1.2,a.aciertos*.04)-Math.min(1.2,(a.pases-a.aciertos)*.025);
  function resumen(){
    const jugadores=[...p.values()].sort((a,b)=>nota(b)-nota(a)||b.goles-a.goles||b.toques-a.toques||b.segundos-a.segundos).map(a=>({...a,calor:a.calor.map(x=>Math.round(x*10)/10),nota:Math.round(Math.max(0,Math.min(10,nota(a)))*10)/10,precision:a.pases?Math.round(a.aciertos/a.pases*100):null,atajadas:meta.arcos?.length?a.atajadas:null}));
    const candidatos=jugadores.filter(a=>a.goles||a.asistencias||a.atajadas||a.pases||a.autogoles||a.toques||a.distancia>0);
    return {estado,parcial,score:{...score},segundos,posesion:{...posesion},libre,sinAutor,ganador,jugadores,mvp:estado==="finalizado"?(candidatos[0]||null):null,mvpProvisional:estado==="detenido"&&segundos>=10&&score.rojo+score.azul>0?(candidatos[0]||null):null};
  }
  return {iniciar,muestra,toque,ambiguo,gol,marcador,terminar,resumen};
}

function estadisticasSala(N,crear) {
  if(window.__TE)return;
  let motor=crear(),activo=false,ultimo=-Infinity,ultimoReloj=null,ultimoScore=null,activado=true,miId=null,partidoId=null,finMostrado=null;
  const equipo=j=>{const e=j?.[N.equipo],a=e?.[N.kitEquipo],b=e?.[N.numEquipo],v=a===1||a===2?a:b;return v===1?"rojo":v===2?"azul":null;};
  function mapa(j){
    const e=j[N.estadio];let x=Number(e?.[N.limiteX]),y=Number(e?.[N.limiteY]),arcos=[];
    try{
      const m=JSON.parse(e[N.exportar]());if(m.bg?.width>0&&m.bg?.height>0){x=m.bg.width;y=m.bg.height;}
      arcos=(m.goals||[]).filter(g=>Array.isArray(g.p0)&&Array.isArray(g.p1)&&Math.abs(g.p0[0]-g.p1[0])<3&&Math.abs(g.p0[1]-g.p1[1])>12)
        .map(g=>({x:(g.p0[0]+g.p1[0])/2,y0:Math.min(g.p0[1],g.p1[1]),y1:Math.max(g.p0[1],g.p1[1]),equipo:g.team==="red"||g.team===1?"rojo":g.team==="blue"||g.team===2?"azul":null})).filter(g=>g.equipo);
    }catch{}
    // Los mapas simétricos protegidos no se adivinan: atajadas quedan sin dato.
    return {x,y,arcos};
  }
  const seguro=f=>(...a)=>{try{return f(...a);}catch{return null;}};
  function observar(s,m,t){
    if(!activado)return;
    const j=s[N.juego];if(!j){if(activo)finLocal();activo=false;return;}
    if(!m)return;
    if(activo&&t-ultimo<80&&m.rojo===ultimoScore?.rojo&&m.azul===ultimoScore?.azul)return;
    const reloj=Number(j[N.tiempo]), reset=ultimoScore&&(m.rojo<ultimoScore.rojo||m.azul<ultimoScore.azul)||Number.isFinite(reloj)&&Number.isFinite(ultimoReloj)&&reloj<ultimoReloj-1;
    if(!activo||reset){motor.iniciar(mapa(j),m,m.rojo+m.azul>0||!Number.isFinite(reloj)||reloj>1);activo=true;ultimo=-Infinity;partidoId=globalThis.crypto?.randomUUID?.()||("m-"+Date.now()+"-"+Math.random().toString(36).slice(2));window.dispatchEvent(new CustomEvent("t3a-stats-inicio"));}
    ultimoReloj=reloj;ultimoScore={...m};motor.marcador(m);
    if(t-ultimo<80)return;ultimo=t;
    const jugadores=[];
    for(const q of s[N.jugadores]||[]){const d=q[N.disco],v=d?.[N.pos],eq=equipo(q);if(v&&eq)jugadores.push({id:q[N.id],nombre:q[N.nombre],equipo:eq,x:v.x,y:v.y});}
    const b=j[N.fisica]?.[N.discos]?.[0]?.[N.pos];
    motor.muestra({t,reloj,jugadores,b:b?{x:b.x,y:b.y}:null});
  }
  function emitirMvp(r,j,provisional=false){
    if(!j)return;
    const a=window.__TP?.avatar(j.nombre,j.equipo,true,j.id);
    window.dispatchEvent(new CustomEvent("t3a-mvp",{detail:JSON.stringify({score:r.score,parcial:r.parcial,mvp:j,provisional,imagen:a?.imagen||null})}));
  }
  function finLocal(desdeAviso=false){
    if(!activo||finMostrado===partidoId)return;
    if(desdeAviso){const previo=motor.resumen();if(previo.estado!=="jugando"||previo.segundos<10||!(previo.score.rojo+previo.score.azul))return;}
    motor.terminar(null);const r=motor.resumen();
    if(r.estado!=="detenido")return;
    finMostrado=partidoId;
    // Salas con bot que detienen el juego: destacar lo observado, sin otorgar puntos.
    emitirMvp(r,r.mvpProvisional,true);
  }
  window.__TE={
    identidad:id=>{miId=id;},finLocal:seguro(finLocal),observar:seguro(observar),toque:seguro(d=>{if(activo)motor.toque(d);}),ambiguo:seguro(()=>{if(activo)motor.ambiguo();}),
    gol:seguro((m,eq,d,t)=>{if(activo)motor.gol(m,eq,d,t);}),
    victoria:seguro((eq,m)=>{
      if(!activado||!motor.terminar(eq,m))return false;
      const r=motor.resumen(), jugador=r.jugadores.find(j=>j.id===miId);
      if(jugador&&partidoId)window.dispatchEvent(new CustomEvent("t3a-competitivo-fin",{detail:JSON.stringify({id:partidoId,score:r.score,parcial:r.parcial,segundos:r.segundos,ganador:r.ganador,jugador,mvp:r.mvp?.id===miId})}));
      emitirMvp(r,r.mvp);return true;
    }),
    resumen:seguro(()=>activado?motor.resumen():null),
    ajustar:seguro(v=>{const a=v?.estadisticas!==false;if(activado!==a){activado=a;activo=false;ultimoScore=null;ultimoReloj=null;motor=crear();}})
  };
}
module.exports={crearEstadisticas,estadisticasSala};
