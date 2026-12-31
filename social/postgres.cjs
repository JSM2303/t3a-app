// Neon o cualquier Postgres TLS. La conexión queda sólo en el servidor.
"use strict";
function crearAlmacen(pool){
 return {
  async iniciar(){await pool.query("CREATE TABLE IF NOT EXISTS t3a_social_estado (id integer PRIMARY KEY CHECK (id = 1), datos jsonb NOT NULL, actualizado timestamptz NOT NULL DEFAULT now())");
    await pool.query("INSERT INTO t3a_social_estado (id,datos) VALUES (1,'{}'::jsonb) ON CONFLICT (id) DO NOTHING");},
  async cargar(){const r=await pool.query("SELECT datos FROM t3a_social_estado WHERE id = $1",[1]);return r.rows[0]?.datos||{amigos:{},solicitudes:{},perfiles:{}};},
  async guardar(datos){await pool.query("INSERT INTO t3a_social_estado (id, datos) VALUES ($1, $2::jsonb) ON CONFLICT (id) DO UPDATE SET datos=EXCLUDED.datos, actualizado=now()",[1,JSON.stringify(datos)]);},
  async mutar(cambiar){
    const c=await pool.connect();
    try{
      await c.query("BEGIN");
      const r=await c.query("SELECT datos FROM t3a_social_estado WHERE id=$1 FOR UPDATE",[1]);
      const draft={amigos:{},solicitudes:{},perfiles:{},...r.rows[0]?.datos};
      if(cambiar(draft)!==false)await c.query("UPDATE t3a_social_estado SET datos=$2::jsonb, actualizado=now() WHERE id=$1",[1,JSON.stringify(draft)]);
      await c.query("COMMIT");return draft;
    }catch(e){await c.query("ROLLBACK").catch(()=>{});throw e;}
    finally{c.release();}
  },
  async cerrar(){await pool.end();}
 };
}
async function abrirPostgres(url){
 const u=new URL(url);
 if(!["postgres:","postgresql:"].includes(u.protocol))throw Error("DATABASE_URL inválida.");
 // La conexión del proveedor debe requerir TLS; el cliente verifica el certificado.
 u.searchParams.delete("sslmode");u.searchParams.delete("sslcert");u.searchParams.delete("sslkey");u.searchParams.delete("sslrootcert");
 const {Pool}=require("pg");
 const pool=new Pool({connectionString:u.href,ssl:{rejectUnauthorized:true},max:2,idleTimeoutMillis:10000,connectionTimeoutMillis:15000,query_timeout:15000});
 pool.on("error",()=>console.error("Conexión Postgres interrumpida."));
 const almacen=crearAlmacen(pool);
 try{await almacen.iniciar();return almacen;}catch(e){await pool.end();throw e;}
}
module.exports={crearAlmacen,abrirPostgres};
