const assert=require("node:assert/strict"),{gigliotti}=require("../gigliotti"),fs=require("fs"),vm=require("vm");
const jugador={id:1,nombre:"AKA ousi #MKTA",equipo:"rojo",segundos:220,pases:43,aciertos:23,precision:53,goles:1,asistencias:0,autogoles:0,atajadas:2,nota:7.5,posesion:30,toques:50};
const mate={id:2,nombre:"Young",equipo:"rojo",segundos:180,pases:20,aciertos:15,precision:75,goles:0,asistencias:1,nota:7};
const d={jugadores:[jugador,mate],score:{rojo:3,azul:3},segundos:220,posesion:{rojo:100,azul:90},avanzado:{arcos:true,equipos:{rojo:{direccion:1,ancho:52}},red:[{desde:2,hasta:1,n:5,equipo:"rojo"}],jugadores:[{id:1,equipo:"rojo",tiros:5,aPuerta:1,goles:1,recuperaciones:25,perdidas:20,x:0,y:.7}]}};
const ask=(q,h=[])=>gigliotti(d,1,q,h);
const cases=[
 ["¿Cómo mejorar mis pases?",/23 de 43/],["tiros",/1 de 5/],["arquero",/Atajadas detectadas: 2/],["defensa",/20 pérdidas/],["posición",/banda/],
 ["Pero debo mirar mas la cancha?",/conviene mirar más la cancha/],["¿Debo mirar más la cancha?",/no mide tu mirada/],["¿cómo lo hago?",/diez recepciones/,["¿Debo mirar más la cancha?"]],
 ["¿Por qué?",/reduce el tiempo de decisión/,["¿Debo mirar más la cancha?"]],
 ["¿En qué puedo mejorar?",/Mi prioridad sería mejorar la selección de pase/,["¿Debo mirar más la cancha?"]],
 ["¿Qué hago si no me dan pases?",/Ofrécete en diagonal/],["¿Y si no tengo a nadie libre?",/no fuerces/],
 ["¿Cómo juego bajo presión?",/salida antes de recibir/],["¿Debo jugar más rápido?",/Decide antes de recibir/],
 ["¿Cuántos pases acerté?",/23 de 43/],["¿Cuántos tiros hice?",/1 de 5/],["¿Cuántas pérdidas tuve?",/20 pérdidas/],
 ["¿Por qué tengo esa nota?",/base de 6/],["¿Qué es un pase progresivo?",/20% del semilargo/],["¿Qué significa posesión?",/estimación del tiempo/],
 ["¿Cómo puedo defender un 1v2?",/defiendes en inferioridad/],["¿Quién me dio más pases?",/Young \(5\)/],
 ["¿Tengo mejor precisión que Young?",/Young 75%/],["¿Qué ejercicios puedo hacer?",/envíos cortos/,["pases"]],
 ["¿Qué pasó en el minuto 3?",/No tengo marcas temporales|No tengo un registro exhaustivo/],["¿Cuál fue mi tiempo en cancha?",/3 min 40 s/],["¿Por qué tengo input lag?",/No puedo medir tu ping/],
 ["¿Qué hago cuando vamos perdiendo?",/necesitas empatar/],["¿Qué hago cuando me pongo nervioso?",/vuelve a una decisión sencilla/],
 ["¿Cuál es mi puesto?",/no confirmar tu rol/],["¿Cómo mejorar mi posicionamiento y mis pases?",/23 de 43[\s\S]*banda/],
 ["Hola",/¡Hola/],["gracias",/¡De nada!/],["cualquier otro tema",/No entendí exactamente/],["quién eres",/no soy un modelo generativo/]
];
for(const [q,re,h] of cases){const r=ask(q,h);assert.match(r,re,q+" → "+r);assert(!/undefined|NaN|Infinity/.test(r),q);}
const sum=ask("¿En qué puedo mejorar?");assert.equal((sum.match(/23 de 43/g)||[]).length,1);
assert.match(gigliotti({...d,jugadores:[{...jugador,segundos:3}]},1,"pases"),/Muestra corta/);assert.match(gigliotti(d,999,"tiros"),/Selecciona/);
assert.match(gigliotti({...d,avanzado:null},1,"tiros"),/No hay suficientes datos/);
assert(!ask("¿Debo mirar más la cancha?").includes("eres malo"));
const aislado=vm.runInNewContext("("+gigliotti.toString()+")");assert.equal(aislado(d,1,"y cómo lo hago?",["mirar la cancha"]),ask("y cómo lo hago?",["mirar la cancha"]));
const pre=fs.readFileSync(require.resolve("../preload-juego"),"utf8"),replay=fs.readFileSync(require.resolve("../replays-ui"),"utf8"),main=fs.readFileSync(require.resolve("../main"),"utf8"),stats=fs.readFileSync(require.resolve("../estadisticas"),"utf8");
assert(pre.includes('data-stats-tab="gigliotti"'));assert(pre.includes('data-gform'));assert(pre.includes('JSON.stringify(h)'));assert(replay.includes("historial:h"));assert(main.includes("q.historial.slice(-8)"));assert(stats.includes("motor.resumen(),id,q,h"));
console.log("OK: "+cases.length+" preguntas naturales, seguimiento, datos, límites, deduplicación, contexto en ambas interfaces y función inyectable.");
