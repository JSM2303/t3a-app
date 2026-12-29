// Perfil competitivo LOCAL, sin servidor ni pretensión de clasificación oficial.
const fs=require("fs"),path=require("path");
const rangos=[["Bronce",0],["Plata",150],["Oro",350],["Platino",650],["Diamante",1000],["Aguja Élite",1500]];
const entero=(n,max)=>Number.isInteger(n)&&n>=0&&n<=max;
function validar(d){
  const j=d?.jugador,s=d?.score;
  if(!d||typeof d.id!=="string"||!/^[a-zA-Z0-9_-]{8,90}$/.test(d.id)||d.parcial!==false||!["rojo","azul"].includes(d.ganador)||
     !s||!entero(s.rojo,1000)||!entero(s.azul,1000)||s[d.ganador]<=s[d.ganador==="rojo"?"azul":"rojo"]||
     !j||typeof j.nombre!=="string"||!j.nombre.trim()||j.nombre.length>25||!["rojo","azul"].includes(j.equipo)||
     !Array.isArray(j.equipos)||j.equipos.length!==1||j.equipos[0]!==j.equipo||
     !Number.isFinite(d.segundos)||d.segundos<1||d.segundos>14400||!Number.isFinite(j.segundos)||j.segundos<d.segundos*.5||j.segundos>d.segundos+.5||
     ![j.goles,j.asistencias,j.autogoles,j.pases,j.aciertos].every(n=>entero(n,100000))||j.aciertos>j.pases||
     j.goles>s[j.equipo]||j.asistencias>s[j.equipo]||j.autogoles>s[j.equipo==="rojo"?"azul":"rojo"]||
     !(j.atajadas===null||entero(j.atajadas,100000))||!Number.isFinite(j.nota)||j.nota<0||j.nota>10)return null;
  return {id:d.id,sala:String(d.sala||"Sala").slice(0,70),fecha:Date.now(),rojo:s.rojo,azul:s.azul,equipo:j.equipo,resultado:j.equipo===d.ganador?"V":"D",
    goles:j.goles,asistencias:j.asistencias,autogoles:j.autogoles,atajadas:j.atajadas,pases:j.pases,aciertos:j.aciertos,nota:j.nota,segundos:Math.round(j.segundos),mvp:d.mvp===true};
}
const inicial=()=>({puntos:0,partidos:0,victorias:0,derrotas:0,goles:0,asistencias:0,autogoles:0,atajadas:0,partidosAtajadas:0,pases:0,aciertos:0,notaTotal:0,mvps:0,segundos:0,racha:0,mejorRacha:0,historial:[]});
function resumir(p=inicial()){
  const rango=rangos.findLastIndex(x=>p.puntos>=x[1]),sig=rangos[rango+1];
  const ultimos=p.historial.slice(0,10),forma=ultimos.map(m=>({resultado:m.resultado,delta:m.delta})).reverse();
  const reciente={partidos:ultimos.length,victorias:ultimos.filter(m=>m.resultado==="V").length,puntos:ultimos.reduce((a,m)=>a+(m.delta||0),0),nota:ultimos.length?Math.round(ultimos.reduce((a,m)=>a+m.nota,0)/ultimos.length*10)/10:null};
  return {...p,forma,reciente,faltan:sig?Math.max(0,sig[1]-p.puntos):0,historial:p.historial.slice(0,30),rango:rangos[rango][0],siguiente:sig?.[0]||null,desde:rangos[rango][1],meta:sig?.[1]||null,
    victoriasPct:p.partidos?Math.round(100*p.victorias/p.partidos):0,pasesPct:p.pases?Math.round(100*p.aciertos/p.pases):null,notaMedia:p.partidos?Math.round(p.notaTotal/p.partidos*10)/10:null};
}
function agregar(p,m){
  if(p.historial.some(x=>x.id===m.id))return null;
  const q={...p, historial:p.historial.slice()};
  q.partidos++;const v=m.resultado==="V";q.victorias+=Number(v);q.derrotas+=Number(!v);
  for(const k of ["goles","asistencias","autogoles","pases","aciertos","segundos"])q[k]+=m[k];
  if(m.atajadas!==null){q.atajadas+=m.atajadas;q.partidosAtajadas++;}
  q.notaTotal+=m.nota;q.mvps+=Number(m.mvp);q.racha=v?Math.max(0,q.racha)+1:Math.min(0,q.racha)-1;q.mejorRacha=Math.max(q.mejorRacha,q.racha);
  const antes=q.puntos;q.puntos=Math.max(0,antes+(v?25:-15)+(m.mvp?5:0));
  q.historial.unshift({...m,delta:q.puntos-antes,puntos:q.puntos});q.historial=q.historial.slice(0,300);
  return q;
}
function crearRegistro(archivo){
  let data=Object.create(null);
  try{const d=JSON.parse(fs.readFileSync(archivo,"utf8"));if(d&&typeof d==="object")for(const [k,v] of Object.entries(d))if(v&&Array.isArray(v.historial)&&Number.isFinite(v.puntos)&&v.puntos>=0)data[k]={...inicial(),...v};}catch{}
  const llave=id=>"perfil:"+id;
  function registrar(id,nombre,d){
    if(typeof id!=="string"||!id||id.length>40||d?.jugador?.nombre!==nombre)return {ok:false};
    const m=validar(d);if(!m)return {ok:false};
    const k=llave(id),q=agregar(data[k]||inicial(),m);if(!q)return {ok:false,duplicado:true};
    const nueva={...data,[k]:q};
    try{fs.mkdirSync(path.dirname(archivo),{recursive:true});fs.writeFileSync(archivo+".tmp",JSON.stringify(nueva),"utf8");fs.renameSync(archivo+".tmp",archivo);data=nueva;return {ok:true,delta:q.historial[0].delta,puntos:q.puntos,rango:resumir(q).rango};}
    catch{return {ok:false,guardado:false};}
  }
  return {registrar,leer:id=>resumir(data[llave(id)]||inicial())};
}
module.exports={crearRegistro,validar,agregar,inicial,resumir};
