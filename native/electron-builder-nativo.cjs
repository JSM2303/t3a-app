"use strict";
const base=require("../package.json").build;
module.exports={
 ...base,
 files:[...base.files],
 extraResources:[...(base.extraResources||[])],
 directories:{...base.directories,output:"dist-nativo"},
 portable:{artifactName:"T3A-app-0.2.7-Portable.${ext}"}
};
