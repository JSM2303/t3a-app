const assert=require("node:assert/strict"),fs=require("node:fs"),os=require("node:os"),path=require("node:path"),vm=require("node:vm");
const d=require("../discord-publicar.cjs");
(async()=>{
const u="https://discord.com/api/webhooks/123456789012345678/"+"x".repeat(60);
assert.equal(d.validarWebhook(u),u+"?wait=true");
for(const bad of ["https://discord.com.evil.test/api/webhooks/123456789012345678/"+"x".repeat(60),u+"?x=1",u.replace("https:","http:")])assert.throws(()=>d.validarWebhook(bad));
const p=d.anuncio({modo:"ofis",nombre:"T3A @everyone",link:"https://www.haxball.com/play?c=abc123",clave:"secreto-admin"});
assert(!JSON.stringify(p).includes("secreto-admin"));assert(JSON.stringify(p).includes("?c=abc123"));
const amistoso=d.anuncio({modo:"amis",nombre:"T3A prueba",link:"https://www.haxball.com/play?c=abc123"});
assert.equal(amistoso.embeds[0].title,"⚽ Amistoso · T3A");
assert.equal(p.embeds[0].title,"⚽ Partido oficial · T3A");
assert.throws(()=>d.anuncio({link:"https://not-haxball.com/play?c=abc123"}));
const dir=fs.mkdtempSync(path.join(os.tmpdir(),"t3a-recs-")),f=path.join(dir,"match.hbr2");fs.writeFileSync(f,Buffer.from("HBR2"));
try{
await d.publicar(u,p,null,async(url,opt)=>{assert.equal(url,u+"?wait=true");assert.deepEqual(JSON.parse(opt.body).allowed_mentions,{parse:[]});assert.equal(opt.redirect,"error");return {ok:true};});
await d.publicar(u,d.grabacion("ofi",{rojo:3,azul:2}),f,async(url,opt)=>{const p=JSON.parse(opt.body.get("payload_json"));assert.equal(p.embeds[0].fields[0].value,"Rojo 3 – 2 Azul");assert.equal(opt.body.get("files[0]").size,4);return {ok:true};});
await d.publicar(u,amistoso,null,async(url,opt)=>{assert.equal(JSON.parse(opt.body).embeds[0].title,"⚽ Amistoso · T3A");return {ok:true};});
await assert.rejects(d.publicar(u,d.grabacion("ofi"),f,async()=>({ok:false,status:413})),/tamaño/);
assert.equal(fs.readFileSync(f,"utf8"),"HBR2");
await assert.rejects(d.publicar(u,p,null,async()=>({ok:false,status:429})),/limitó/);
await assert.rejects(d.publicar(u,p,null,async()=>{throw Error(u)}),e=>!e.message.includes(u));
}finally{fs.rmSync(dir,{recursive:true,force:true});}
const host=fs.readFileSync("anfitrion.js","utf8"),eventos=[];
const room={setTeamColors(){},setTeamsLock(){},sendAnnouncement(){},startRecording(){},stopRecording(){return new Uint8Array(300);},getPlayerList(){return []}};
const ctx=vm.createContext({clearInterval,window:{riverHost:{enviar:e=>eventos.push(e)}},HBInit:()=>room});
vm.runInContext(host+"\nriverCampHost({modo:'ofis'});",ctx);
room.onGameStart();room.onTeamVictory({red:3,blue:2});room.onGameStop();
assert.equal(eventos.length,1);assert.equal(eventos[0].final.rojo,3);
room.onGameStart();room.onGameStop();assert.equal(eventos[1].final,null);
const pkg=require("../package.json");assert(pkg.build.files.includes("discord-publicar.cjs"));assert(!pkg.build.files.some(s=>s.includes("grupos")||s.includes("social")));
assert(!fs.existsSync("social"));assert(!fs.existsSync("render.yaml"));
console.log("OK: webhook, adjunto, permisos de menciones, errores, eventos y ausencia de servidor social.");
})().catch(e=>{console.error(e);process.exitCode=1;});
