const assert = require("node:assert/strict"), fs = require("node:fs");
const C = require("../camisetas");
function probar(k, texto){
  let font="", depth=0, clipDepth=null, gradientes=0, dibujado=false;
  const ctx={
    save(){depth++},restore(){depth--;if(clipDepth>depth)clipDepth=null},
    clearRect(){},scale(){},beginPath(){},arc(){},closePath(){},fill(){},stroke(){},translate(){},rotate(){},fillRect(){},
    clip(){clipDepth=depth},createRadialGradient(){gradientes++;return {addColorStop(){}}},
    set font(v){font=v},get font(){return font},
    measureText(t){const s=Number(font.match(/([\d.]+)px/)[1]);return {width:t.length*s*.8,actualBoundingBoxAscent:s*.7,actualBoundingBoxDescent:s*.15}},
    fillText(t,x,y,max){assert(clipDepth!==null);assert.equal(x,32);assert.equal(y,32);assert.equal(max,35);assert(this.measureText(t).width<=35.04);dibujado=true}
  };
  C.dibujarFichaHD(ctx,k,324,texto);
  assert(dibujado);assert(gradientes>=2);assert.equal(depth,0);
}
for(const k of C.PRESETS) for(const t of ["T3A","10","WWWWWWWW"]) probar(k,t);
const html=fs.readFileSync("interfaz.html","utf8"),css=fs.readFileSync("pantallas-030.css","utf8"),ce=fs.readFileSync("centro_entrenamiento.css","utf8");
assert(html.includes('tam * 3'));assert(html.includes('Camisetas.dibujarFichaHD'));
assert(css.includes('#replays:not(.rec-playing) #recLibrary'));assert(css.includes('zoom:.9'));
assert(ce.includes('#centroInicio .ce-cab,#centroInicio .ce-contenido{zoom:.9}'));
console.log("OK: relieve HD, texto medido y recortado, escala de menú aislada.");
