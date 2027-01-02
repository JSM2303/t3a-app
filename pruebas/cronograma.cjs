const assert=require("node:assert/strict"),c=require("../cronograma.cjs");
const data=c.extraer({timestamp:"2026-12-30T16:09:00Z",content:"**CRONOGRAMA**\n```H O Y```\n1️⃣ 22:00: **AMIS/INTERNO**\n2️⃣ 22:30: **OFI VS EXILED** <@&123456789123456789>\n3️⃣ 23:00:\n4️⃣ 23:30:"});
assert.deepEqual(data,{fecha:"2026-12-30",filas:[{hora:"22:00",partido:"AMISTOSO / INTERNO"},{hora:"22:30",partido:"OFI VS EXILED"},{hora:"23:00",partido:""},{hora:"23:30",partido:""}]});
assert.deepEqual(c.validar(data),data);
assert.equal(c.extraer({timestamp:"2026-12-30T16:09:00Z",content:"23:00: OFI vs A"}),null);
const otro=c.extraer({timestamp:"2026-12-30T16:09:00Z",content:"# CRONOGRAMA\n22:00: OFI VS NORTE | PW: 1234\n23:30: https://discord.gg/secret"});
assert.deepEqual(otro.filas,[{hora:"22:00",partido:"OFI VS NORTE"},{hora:"23:30",partido:""}]);
assert.equal(c.fechaLocal("2026-12-31T01:00:00Z"),"2026-12-30");
assert.equal(c.validar({fecha:null,filas:[]}),null);
console.log("OK: cronograma real, horario, fecha local, espacios vacíos, menciones y datos privados omitidos.");
const sin={timestamp:"2026-12-31T12:06:00Z",content:"**HOY Y MAÑANA NADA DE ACTIVIDAD, FELIZ AÑO PARA TODOS** <@&123456789012345678>"};
const vacio={fecha:"2026-12-31",hasta:"2027-01-01",filas:[],estado:"sin_actividad"};
assert.deepEqual(c.extraer(sin),vacio);
assert.deepEqual(c.validar(vacio),vacio);
assert.deepEqual(c.seleccionar([sin],"2027-01-01T23:00Z"),vacio);
const espera={fecha:"2027-01-02",filas:[],estado:"esperando"};
assert.deepEqual(c.seleccionar([sin],"2027-01-02T12:00Z"),espera);
assert.deepEqual(c.validar(espera),espera);
assert.deepEqual(c.seleccionar([],"2027-01-02T12:00Z"),espera);
assert.throws(()=>c.seleccionar([{content:""}],"2027-01-02T12:00Z"),/Message Content Intent/);
const prueba={timestamp:"2026-12-31T18:00:00Z",content:"CRONOGRAMA\n22:00: OFI VS EXILED"};
assert.deepEqual(c.seleccionar([sin,prueba],"2026-12-31T19:00Z"),c.extraer(prueba));
assert.deepEqual(c.seleccionar([sin,prueba],"2026-12-31T19:00Z").filas,[{hora:"22:00",partido:"OFI VS EXILED"}]);
assert.deepEqual(c.seleccionar([sin],"2026-12-31T19:00Z"),vacio); // borrar la prueba restaura el aviso
assert.equal(c.validar({...vacio,hasta:"2027-02-01"}),null);
assert.equal(c.validar({...vacio,fecha:"2026-13-01"}),null);
assert.equal(c.extraer({timestamp:sin.timestamp,content:"¿HOY NO HAY PARTIDOS?"}),null);
console.log("OK: aviso real, cambio de año, precedencia, eliminación de prueba, caducidad y permisos.");
// Marcas de asistencia/confirmación de Discord no se publican como parte del rival.
const real={timestamp:"2027-01-02T00:54:00Z",content:"**CRONOGRAMA**\n```H O Y```\n1️⃣ 22:00:\n2️⃣ 22:30: **OFI vs DEPORTIVO LA CORUÑA** <@&123456789012345678> ✅\n3️⃣ 23:00:\n4️⃣ 23:30:"};
assert.deepEqual(c.extraer(real),{fecha:"2027-01-01",filas:[{hora:"22:00",partido:""},{hora:"22:30",partido:"OFI VS DEPORTIVO LA CORUÑA"},{hora:"23:00",partido:""},{hora:"23:30",partido:""}]});
assert.deepEqual(c.seleccionar([sin,real],"2027-01-02T00:59:00Z"),c.extraer(real));
for(const marca of ["✅","✔️","☑️","✅✅"]){
 const d=c.extraer({...real,content:"CRONOGRAMA\n22:30: OFI VS NORTE "+marca});
 assert.equal(d.filas[0].partido,"OFI VS NORTE");
}
assert.equal(c.extraer({...real,content:"CRONOGRAMA\n22:30: OFI VS NORTE ❌"}).filas[0].partido,"POR CONFIRMAR");
assert.equal(c.extraer({...real,content:"CRONOGRAMA\n22:30: OFI VS NORTE ✅ | PW: 1234"}).filas[0].partido,"OFI VS NORTE");
console.log("OK: horario de La Coruña, marcas de confirmación, precedencia del nuevo cronograma y privacidad.");
