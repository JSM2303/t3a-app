"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm"),path=require("node:path");
const root=path.resolve(__dirname,".."),html=fs.readFileSync(path.join(root,"interfaz.html"),"utf8"),main=fs.readFileSync(path.join(root,"main.js"),"utf8");
const llamadas=[],guardados=[];
const src="data:image/png;base64,AA==",recorte="data:image/png;base64,BB==";
function el(id){return {id,value:"0",width:256,open:false,disabled:false,textContent:"",getContext(){return {clearRect(){},save(){},restore(){},beginPath(){},arc(){},clip(){},fillRect(){},drawImage(...a){llamadas.push(a.slice(1));}};},toDataURL(){return recorte;},showModal(){this.open=true;},close(){this.open=false;this.closeEvent?.();},addEventListener(n,f){this[n+"Event"]=f;}};}
const ids=[...html.matchAll(/id="(pelFoto[^"]+)"/g)].map(m=>m[1]),nodes=Object.fromEntries(ids.map(id=>[id,el(id)]));
class Img{naturalWidth=600;naturalHeight=300;async decode(){}}
const ctx=vm.createContext({$:id=>nodes[id],Image:Img,document:{createElement:()=>el("canvas")},capaDe:()=>({pelColor:"#fff"}),aj:{capa:{pelota:"3d",halo:true}},river:{elegirFotoBalon:async()=>({ok:true,foto:src})},guardar:async a=>guardados.push(a)});
vm.runInContext(html.slice(html.indexOf("let editorBalon="),html.indexOf("function pintarCapa()")),ctx);
const asJson=o=>JSON.parse(JSON.stringify(o));
assert.deepEqual(asJson(ctx.recorteBalon(600,300,100,0,0)),{lado:300,x:150,y:0});
assert.deepEqual(asJson(ctx.recorteBalon(600,300,200,100,-100)),{lado:150,x:450,y:0});
assert.deepEqual(asJson(ctx.recorteBalon(300,600,400,-100,100)),{lado:75,x:0,y:525});
(async()=>{
  await nodes.pelFotoElegir.onclick();assert(nodes.pelFotoEditor.open);assert.equal(guardados.length,0);
  nodes.pelFotoZoom.value="225";nodes.pelFotoX.value="30";nodes.pelFotoY.value="-25";nodes.pelFotoZoom.oninput();
  nodes.pelFotoCancelar.onclick();assert(!nodes.pelFotoEditor.open);assert.equal(guardados.length,0);
  await nodes.pelFotoElegir.onclick();nodes.pelFotoZoom.value="200";nodes.pelFotoX.value="100";nodes.pelFotoY.value="-100";
  await nodes.pelFotoGuardar.onclick();assert(!nodes.pelFotoEditor.open);
  assert.deepEqual(asJson(guardados[0]),{pelFoto:recorte,pelFotoOrigen:src,pelFotoEncuadre:{zoom:200,x:100,y:-100},capa:{pelota:"personalizada",halo:true}});
  assert.deepEqual(llamadas.at(-1),[450,0,150,150,0,0,128,128]);
  Object.assign(ctx.aj,guardados[0]);await nodes.pelFotoAjustar.onclick();assert.equal(+nodes.pelFotoZoom.value,200);assert.equal(+nodes.pelFotoX.value,100);
  nodes.pelFotoRestablecer.onclick();assert.equal(+nodes.pelFotoZoom.value,100);assert.equal(+nodes.pelFotoX.value,0);
  nodes.pelFotoCancelar.onclick();await nodes.pelFotoQuitar.onclick();assert.equal(guardados[1].pelFotoOrigen,"");
  assert(main.includes("pelFotoOrigen, pelFotoEncuadre, ...ajustesJuego"));
  console.log("OK: encuadre, zoom, cancelación, textura 128 px, ajuste persistente y aislamiento de fuente.");
})().catch(e=>{console.error(e);process.exitCode=1;});
