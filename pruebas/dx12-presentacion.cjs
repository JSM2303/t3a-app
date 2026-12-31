"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),os=require("node:os"),path=require("node:path"),video=require("../video"),perfil=require("../ajustes_perfil");
const dir=fs.mkdtempSync(path.join(os.tmpdir(),"t3a-dx12-"));
try {
 const marca=path.join(dir,"marca");
 const switches=modo=>video.alArrancar({grafica:modo,placaPotente:true},marca).interruptores;
 const alt=switches("d3d12"),original=switches("d3d12original");
 assert.deepEqual(alt.filter(s=>s[0]!=="disable-direct-composition"),original);
 assert.deepEqual(original,[["enable-skia-graphite"],["skia-graphite-dawn-backend","d3d12"],["force-high-performance-gpu"]]);
 for(const modo of ["auto","d3d11","d3d11on12","vulkan","gl"]) assert(!switches(modo).some(x=>x[0]==="disable-direct-composition"));
 assert(!alt.some(x=>["disable-gpu","disable-gpu-compositing","disable-frame-rate-limit","disable-gpu-vsync","ignore-gpu-blocklist"].includes(x[0])));
 assert.deepEqual(perfil.limpiarApp({grafica:"d3d12original"}),{grafica:"d3d12original"});
 video.probar(marca);assert(video.alArrancar({grafica:"d3d12",placaPotente:true},marca,()=>false).volvio);
 for(const m of ["d3d12","d3d12original"]){
  assert(video.falloGpuD3D12(m,{type:"GPU",reason:"crashed"}));
  assert(!video.falloGpuD3D12(m,{type:"GPU",reason:"clean-exit"}));
  assert(!video.falloGpuD3D12(m,{type:"Utility",reason:"crashed"}));
 }
 assert(!video.falloGpuD3D12("d3d11",{type:"GPU",reason:"crashed"}));
 const info={auxAttributes:{skiaBackendType:"GraphiteDawnD3D12",glRenderer:"ANGLE NVIDIA"}};
 assert(video.resumirGpu(info,{"2d_canvas":"enabled",gpu_compositing:"enabled"}).d3d12Confirmado);
 assert(!video.resumirGpu(info,{"2d_canvas":"enabled",gpu_compositing:"disabled_software"}).d3d12Confirmado);
 assert(!video.resumirGpu(info,{"2d_canvas":"enabled"}).d3d12Confirmado);
 const main=fs.readFileSync("main.js","utf8"),html=fs.readFileSync("interfaz.html","utf8");
 assert(main.includes("child-process-gone")&&main.includes("fallosGpuD3D12++"));
 assert(main.includes('revisionGpu:2')&&main.includes('imagen_no_validada'));
 assert(html.includes('data-v="d3d12original"')&&html.includes('id="gpuDx12Aviso"'));
}finally{fs.rmSync(dir,{recursive:true,force:true});}
console.log("OK: D3D12 A/B sólo presentación, recuperación y rechazo de backend no acelerado.");
