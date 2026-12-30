"use strict";
const base=require("../package.json").build;
module.exports={
 ...base,
 files:[...base.files],
 extraResources:[...(base.extraResources||[]),{from:"native/build/Release/T3A-Visor-D3D11.exe",to:"t3a-native/T3A-Visor-D3D11.exe"},{from:"native/build/Release/T3A-Presentador-D3D11.exe",to:"t3a-native/T3A-Presentador-D3D11.exe"}],
 directories:{...base.directories,output:"dist-nativo"},
 portable:{artifactName:"T3A-app-0.2.6-Native-Alpha5.${ext}"}
};
