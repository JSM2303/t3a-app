// Herramientas autocontenidas para una repetición de cámara virtual: no alteran la cámara real.
function tiempoCine(ms, duracion, lenta=true) {
  const d=Math.max(0,duracion), inicio=Math.max(0,d-1800), vel=lenta?.55:1;
  const total=inicio+(d-inicio)/vel;
  return {instante:Math.min(d,ms<inicio?Math.max(0,ms):inicio+(ms-inicio)*vel),total,lenta:lenta&&ms>=inicio};
}
function encuadreCine(w,h,px,py,progreso,anterior=null) {
  const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
  const u=clamp(progreso,0,1), suavizar=v=>v*v*(3-2*v);
  const entrada=suavizar(clamp((u-.07)/.5,0,1)), salida=suavizar(clamp((u-.92)/.08,0,1));
  const zoom=1+.48*entrada*(1-.25*salida), cw=w/zoom,ch=h/zoom;
  const x=Number.isFinite(px)?px:w/2,y=Number.isFinite(py)?py:h/2;
  const cx=anterior?anterior.cx+(x-anterior.cx)*.19:x,cy=anterior?anterior.cy+(y-anterior.cy)*.19:y;
  return {x:clamp(cx-cw/2,0,w-cw),y:clamp(cy-ch/2,0,h-ch),w:cw,h:ch,cx,cy,zoom};
}

// Interpola las posiciones entre dos capturas reales. No interpola saques/teletransportes
// ni jugadores de moldes con distinta alineación. El reloj de salida es independiente.
function muestraCine(lista, instante){
  const inicio=lista[0].t, objetivo=inicio+Math.max(0,instante);
  let a=0,b=lista.length-1;
  while(a<b){const m=(a+b+1)>>1;if(lista[m].t<=objetivo)a=m;else b=m-1;}
  const x=lista[a],y=lista[Math.min(a+1,lista.length-1)],dt=y.t-x.t;
  const compatible=(x.molde===y.molde||(x.molde.firmaReplay&&x.molde.firmaReplay===y.molde.firmaReplay&&x.molde.estadio===y.molde.estadio))&&dt>0&&dt<180&&x.d.length===y.d.length;
  return {x,y:compatible?y:x,u:compatible?Math.max(0,Math.min(1,(objetivo-x.t)/dt)):0};
}
function puntoCine(f, i){
  const a=f.x.d,b=f.y.d, x=a[i],y=a[i+1],dx=b[i]-x,dy=b[i+1]-y;
  if(!Number.isFinite(dx)||!Number.isFinite(dy)||Math.hypot(dx,dy)>Math.max(32,(f.y.t-f.x.t)*1.3))return [x,y];
  return [x+dx*f.u,y+dy*f.u];
}
// Resolución interna independiente de los FPS del partido. El fondo tiene margen
// para el zoom máximo (1,48×), sin ampliar una captura pequeña.
function resolucionReplay(anchoCSS, dpr, proporcion, cine=true){
  const css=Number.isFinite(anchoCSS)&&anchoCSS>0?anchoCSS:490;
  const ratio=Number.isFinite(proporcion)&&proporcion>0?Math.max(.25,Math.min(.8,proporcion)):9/16;
  const escala=Math.max(1.5,Math.min(2.5,Number(dpr)||1)*1.25,2);
  const w=Math.max(2,Math.round(Math.min(1280,720/ratio,Math.max(480,css*escala))));
  const h=Math.max(2,Math.round(w*ratio));
  const factor=cine?Math.min(1.5,1920/w,1080/h):1;
  return {w,h,bw:Math.round(w*factor),bh:Math.round(h*factor)};
}
module.exports={tiempoCine,encuadreCine,muestraCine,puntoCine,resolucionReplay};
