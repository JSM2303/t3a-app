"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm"),crypto=require("node:crypto");
const ui=fs.readFileSync("interfaz.html","utf8"),pant=fs.readFileSync("pantallas-030.js","utf8"),main=fs.readFileSync("main.js","utf8");
const seleccion=ui.match(/function perfilElegido030\([\s\S]*?\n\}/)[0];
const editar=pant.match(/function editarPerfil030\([\s\S]*?\n\}/)[0];
const elementos=new Map();for(const id of ["editorPerfil","pNombre","pAvatar"])elementos.set(id,{hidden:true,focus(){this.focused=true},scrollIntoView(){}});
let lista=[],editado=null,aviso="";
const c={perfilesDe:()=>lista,compSeleccion:null,aj:{perfilActivo:"",nickManual:"JSM"},perfilEditado:null,$:id=>elementos.get(id),editarPerfil:p=>{editado=p;c.perfilEditado=p;elementos.get("editorPerfil").hidden=false;},avisoPerfil:t=>aviso=t};
vm.createContext(c);vm.runInContext(seleccion+"\n"+editar,c);
vm.runInContext('editarPerfil030("pAvatar")',c);
assert.equal(editado.nombre,"JSM");assert.equal(editado.extrapolacion,null);assert.equal(editado.clave,null);assert(elementos.get("pAvatar").focused);assert.match(aviso,/No necesitas vincular Discord/);
const draft=editado;vm.runInContext('editarPerfil030("pNombre")',c);assert.equal(editado,draft);
lista=[{id:"a",nombre:"A"},{id:"b",nombre:"B"}];c.perfilEditado=null;c.aj.perfilActivo="b";
vm.runInContext('editarPerfil030("pNombre")',c);assert.equal(editado.id,"b");
c.compSeleccion="a";vm.runInContext('editarPerfil030("pAvatar")',c);assert.equal(editado.id,"a");
c.compSeleccion="inexistente";c.aj.perfilActivo="";assert.equal(vm.runInContext("perfilElegido030().id",c),"a");
const limpiar=main.match(/function limpiarPerfil\(p\) \{[\s\S]*?\n\}/)[0];
const ctx=vm.createContext({crypto,PAISES:[],claveDeHaxball:()=>false});vm.runInContext(limpiar,ctx);
for(const [input,esperado] of [[null,null],[undefined,null],["",null],[0,0],[25,25]]){
 ctx.p={nombre:"Prueba",extrapolacion:input};assert.equal(vm.runInContext("limpiarPerfil(p).extrapolacion",ctx),esperado);
}
assert(pant.includes('$("perfilEditarNombre").disabled=$("perfilEditarAvatar").disabled=false'));
assert(ui.includes("compSeleccion=r.id;"));
console.log("OK: editor del primer perfil sin Discord, borrador persistente, selección y extrapolación vacía.");
