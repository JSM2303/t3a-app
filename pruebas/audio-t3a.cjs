const assert=require('node:assert/strict'),fs=require('fs'),path=require('path'),vm=require('vm');
const {audioLocal,respuestaAudio}=require('../parches_juego');
(async()=>{
assert.deepEqual(audioLocal('https://www.haxball.com/x/sounds/kick.wav?123'),['patada-suave.wav','audio/wav']);
assert.equal(audioLocal('https://www.haxball.com/x/sounds/kick.wav',false),null);
assert.equal(audioLocal('https://haxball.com.ejemplo.org/x/sounds/kick.wav'),null);
assert.equal(audioLocal('https://www.haxball.com/x/sounds/goal.wav'),null);
assert.deepEqual(audioLocal('https://html5.haxball.com/__t3a_local__/hinchada.ogg'),['hinchada-t3a.ogg','audio/ogg']);
const bytes=fs.readFileSync(path.join(__dirname,'../recursos/patada-suave.wav'));assert.equal(bytes.toString('ascii',0,4),'RIFF');
assert.equal(fs.readFileSync(path.join(__dirname,'../recursos/hinchada-t3a.ogg')).toString('ascii',0,4),'OggS');
let r=respuestaAudio(bytes,'audio/wav','bytes=0-31');assert.equal(r.status,206);assert.equal((await r.arrayBuffer()).byteLength,32);
r=respuestaAudio(bytes,'audio/wav','');assert.equal(r.status,200);assert.equal((await r.arrayBuffer()).byteLength,bytes.length);
let tracks=[],store=new Map(),now=10000;
class Audio{constructor(url){this.url=url;this.paused=true;this.volume=1;tracks.push(this);}play(){this.paused=false;return Promise.resolve();}pause(){this.paused=true;}}
const s=fs.readFileSync(path.join(__dirname,'../preload-juego.js'),'utf8');
const c=vm.createContext({ajustes:{capa:{}},Audio,window:{addEventListener(){}},document:{addEventListener(){}},location:{origin:'https://www.haxball.com'},localStorage:{getItem:k=>store.get(k)??null},Date:{now:()=>now}});
vm.runInContext(s.slice(s.indexOf('let hinchadaAudio='),s.indexOf('function mirarInicio()')),c);
c.sincronizarHinchada(true);assert.equal(tracks.length,1);assert(!tracks[0].paused);assert.equal(tracks[0].volume,.28);
c.sincronizarHinchada(true);assert.equal(tracks.length,1);
store.set('sound_main','0');c.sincronizarHinchada(true);assert(tracks[0].paused);
store.delete('sound_main');now+=2000;c.sincronizarHinchada(true);assert(!tracks[0].paused);
c.sincronizarHinchada(false);assert(tracks[0].paused);
console.log('OK: recurso local, rango HTTP, patada opcional, una hinchada y mute/fin del partido.');
})().catch(e=>{console.error(e);process.exitCode=1;});
