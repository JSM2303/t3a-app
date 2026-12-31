"use strict";
const ZONA="America/Santiago";
function fechaLocal(iso){
 const d=new Date(iso);if(!Number.isFinite(+d))return null;
 const p=Object.fromEntries(new Intl.DateTimeFormat("en-CA",{timeZone:ZONA,year:"numeric",month:"2-digit",day:"2-digit"}).formatToParts(d).map(x=>[x.type,x.value]));
 return p.year+"-"+p.month+"-"+p.day;
}
function limpio(t){
 let s=String(t||"").replace(/<[@#][!&]?\d+>/g,"").replace(/\*|_|~|`/g,"").replace(/\s+@[^\s]+/g,"").trim();
 // No trasladar enlaces, contraseñas, menciones ni comentarios al repositorio público.
 s=s.split(/https?:\/\/|discord\.gg|\b(?:pw|pass(?:word)?|clave|contraseña|link|id)\s*[:=]|[|;]/i)[0].trim();
 if(!s)return "";
 if(/^(?:amis(?:toso)?s?\s*[/–-]\s*interno|interno|train(?:s)?|entrenamiento)$/i.test(s))return "AMISTOSO / INTERNO";
 const m=s.match(/^(ofi(?:cial)?|amis(?:toso)?s?)\s+(?:vs\.?\s+)?([\p{L}\p{N} .'-]{1,48})$/iu);
 if(m)return (/^ofi/i.test(m[1])?"OFI VS ":"AMIS VS ")+m[2].trim().toUpperCase();
 if(/^ofi(?:cial)?$/i.test(s))return "OFICIAL";
 if(/^amis(?:toso)?s?$/i.test(s))return "AMISTOSO";
 return "POR CONFIRMAR";
}
function extraer(m){
 if(!m||typeof m.content!=="string"||!/^\s*(?:[#*>\s])*CRONOGRAMA\b/im.test(m.content))return null;
 const fecha=fechaLocal(m.edited_timestamp||m.timestamp);
 if(!fecha)return null;
 const filas=[],vistas=new Set();
 for(const linea of m.content.split(/\r?\n/)){
  const l=linea.trim().replace(/^(?:[>*#`]\s*)+/, "").replace(/^(?:[1-9]\uFE0F?\u20E3|[1-9][.)]|[1-9]\s+)\s*/, "");
  const match=l.match(/^([01]?\d|2[0-3]):([0-5]\d)\s*:\s*(.*)$/u);
  if(!match)continue;
  const hora=match[1].padStart(2,"0")+":"+match[2];
  if(vistas.has(hora))continue;vistas.add(hora);
  filas.push({hora,partido:limpio(match[3])});
  if(filas.length>=12)break;
 }
 if(!filas.length)return null;
 return {fecha,filas};
}
function validar(data){
 if(!data||!/^\d{4}-\d{2}-\d{2}$/.test(data.fecha||"")||!Array.isArray(data.filas))return null;
 const filas=data.filas.slice(0,12).filter(x=>x&&typeof x.hora==="string"&&/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(x.hora)&&typeof x.partido==="string"&&x.partido.length<=75).map(x=>({hora:x.hora,partido:x.partido}));
 return filas.length?{fecha:data.fecha,filas}:null;
}
module.exports={fechaLocal,extraer,validar};
