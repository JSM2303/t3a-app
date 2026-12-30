"use strict";
const base=require("../package.json").build;
module.exports={
 ...base,
 files:[...base.files],
 extraResources:[...(base.extraResources||[]),{from:"native/build/Release/T3A-Visor-D3D11.exe",to:"t3a-native/T3A-Visor-D3D11.exe"}],
 directories:{...base.directories,output:"dist-nativo"},
 portable:{artifactName:"T3A-app-${version}-Native-Experimental.${ext}"}
};
