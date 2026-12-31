// Servicio privado T3A. Node 22+. TLS en proxy inverso; persistencia opcional en Postgres.
"use strict";
const http=require("node:http"),crypto=require("node:crypto"),fs=require("node:fs");
const GUILD="1179307742326947870",ROLE="1206408713548603442";
const SESSION=8*3600e3, IDLE=45e3, MAX=4;
const secret=()=>crypto.randomBytes(24).toString("base64url");
const fail=(message,status=400)=>{throw Object.assign(Error(message),{status});};
async function verificar(token){
  if(typeof token!=="string"||token.length>2048||!token)fail("Permiso de Discord inválido.",401);
  const opts={headers:{Authorization:"Bearer "+token},signal:AbortSignal.timeout(8000),redirect:"error"};
  const [a,b]=await Promise.all([fetch("https://discord.com/api/v10/users/@me",opts),fetch("https://discord.com/api/v10/users/@me/guilds/"+GUILD+"/member",opts)]);
  if(!a.ok||!b.ok)fail("No se pudo validar tu acceso a T3A.",403);
  const u=await a.json(),m=await b.json();
  if(!m.roles?.includes(ROLE))fail("No tienes el rol de T3A.",403);
  return {id:u.id,nombre:String(u.global_name||u.username).slice(0,80),usuario:u.username,
    foto:u.avatar?"https://cdn.discordapp.com/avatars/"+u.id+"/"+u.avatar+".png?size=128":"https://cdn.discordapp.com/embed/avatars/"+Number(BigInt(u.id)>>22n)%6+".png"};
}
function crearServicio({identificar=verificar,ahora=Date.now,archivo,almacen=null,datosIniciales=null,iceServers=[{urls:"stun:stun.l.google.com:19302"}],turnSecret="",turnUrls=[]}={}){
  const usuarios=new Map(),sesiones=new Map(),grupos=new Map(),limites=new Map();
  let amigos={},solicitudes={},perfiles={};
  if(datosIniciales)({amigos={},solicitudes={},perfiles={}}=structuredClone(datosIniciales));
  else if(archivo)try{({amigos={},solicitudes={},perfiles={}}=JSON.parse(fs.readFileSync(archivo,"utf8")));}catch(e){if(e.code!=="ENOENT")throw e;}
  // Sólo las operaciones que cambian amistades o perfiles escriben a disco/BD.
  // No añadimos consultas a Postgres al sondeo de estado, mensajes o voz.
  let escritura=Promise.resolve();
  function persistir(cambiar){
    const tarea=escritura.then(async()=>{
      if(almacen?.mutar){({amigos,solicitudes,perfiles}=await almacen.mutar(cambiar));return;}
      const draft=structuredClone({amigos,solicitudes,perfiles});
      const resultado=cambiar(draft);
      if(resultado===false)return;
      if(almacen)await almacen.guardar(draft);
      else if(archivo){fs.writeFileSync(archivo+".tmp",JSON.stringify(draft),{mode:0o600});fs.renameSync(archivo+".tmp",archivo);}
      ({amigos,solicitudes,perfiles}=draft);
    });
    escritura=tarea.catch(()=>{});return tarea;
  }
  const lista=(obj,id)=>obj[id]||(obj[id]=[]);
  const persona=id=>usuarios.get(id)?.perfil||perfiles[id]||{id,nombre:"Usuario Discord",usuario:id,foto:null};
  function salir(u){const g=grupos.get(u.grupo);u.grupo=null;u.voz=false;u.mute=true;u.signals=[];u.invites=[];
    if(!g)return;g.miembros.delete(u.perfil.id);if(!g.miembros.size)grupos.delete(g.codigo);else if(g.lider===u.perfil.id)g.lider=g.miembros.values().next().value;
  }
  function limpiar(){const t=ahora();for(const u of usuarios.values())if(u.grupo&&t-u.visto>IDLE)salir(u);
    for(const [k,s] of sesiones)if(s.expira<t)sesiones.delete(k);
    for(const [k,v] of limites)if(t-v.inicio>60000)limites.delete(k);
    for(const [id,u] of usuarios)if(!u.grupo&&t-u.visto>SESSION)usuarios.delete(id);
  }
  function estado(u){const g=grupos.get(u.grupo);const t=ahora();
    return {yo:u.perfil,grupo:g?{codigo:g.codigo,lider:g.lider,miembros:[...g.miembros].map(id=>{const p=usuarios.get(id);return {...p.perfil,voz:p.voz,mute:p.mute,epoca:p.epoca};}),mensajes:g.mensajes}:null,
      amigos:lista(amigos,u.perfil.id).map(id=>({...persona(id),online:!!usuarios.get(id)&&t-usuarios.get(id).visto<IDLE})),
      solicitudes:lista(solicitudes,u.perfil.id).map(persona),invitaciones:u.invites.filter(i=>grupos.has(i.codigo)),senales:u.signals.splice(0)};
  }
  function entrar(u,g){if(u.grupo===g.codigo)return;if(g.miembros.size>=MAX)fail("El grupo está lleno.");salir(u);u.grupo=g.codigo;g.miembros.add(u.perfil.id);}
  async function ejecutar(accion,d={},sesion="",ip="local"){
    limpiar();const t=ahora();
    if(accion==="login"){
      const k="login:"+ip, l=limites.get(k)||{inicio:t,n:0};limites.set(k,l);if(++l.n>60)fail("Demasiados intentos.",429);
      const perfil=await identificar(d.token);
      if(!/^\d{15,22}$/.test(perfil.id))fail("Identidad inválida.",403);
      await persistir(d=>{if(JSON.stringify(d.perfiles[perfil.id])===JSON.stringify(perfil))return false;d.perfiles[perfil.id]=perfil;});
      let u=usuarios.get(perfil.id);
      if(u){salir(u);for(const [k,s] of sesiones)if(s.id===perfil.id)sesiones.delete(k);}
      u={perfil,visto:t,grupo:null,voz:false,mute:true,epoca:0,signals:[],invites:[],limite:{inicio:t,n:0}};usuarios.set(perfil.id,u);
      const llave=secret();sesiones.set(llave,{id:perfil.id,expira:t+SESSION});const username=Math.floor((t+SESSION)/1000)+":"+perfil.id;const ice=turnSecret&&turnUrls.length?[...iceServers,{urls:turnUrls,username,credential:crypto.createHmac("sha1",turnSecret).update(username).digest("base64")}]:iceServers;return {sesion:llave,iceServers:ice,estado:estado(u)};
    }
    const s=sesiones.get(sesion),u=s&&usuarios.get(s.id);if(!u)fail("Sesión vencida; conecta Discord de nuevo.",401);
    if(t-u.limite.inicio>=10000)u.limite={inicio:t,n:0};if(++u.limite.n>100)fail("Demasiadas acciones.",429);
    u.visto=t;let g=grupos.get(u.grupo);const id=u.perfil.id,otro=String(d.id||"");
    if(["solicitar","aceptar","rechazar","eliminar","invitar","expulsar","senal"].includes(accion)&&!/^\d{15,22}$/.test(otro))fail("Identidad inválida.");
    if(accion==="logout"){salir(u);sesiones.delete(sesion);return {ok:true};}
    switch(accion){
      case "estado":break;
      case "crear":if(!g){const codigo=crypto.randomBytes(12).toString("base64url");g={codigo,lider:id,miembros:new Set(),mensajes:[]};grupos.set(codigo,g);entrar(u,g);}break;
      case "unir":{const destino=grupos.get(String(d.codigo||"").trim());if(!destino)fail("Invitación no disponible.");entrar(u,destino);break;}
      case "salir":salir(u);break;
      case "buscar":{const q=String(d.q||"").trim().toLowerCase();if(q.length<2||q.length>80)fail("Escribe el usuario de Discord o su ID.");return {resultados:[...usuarios.values()].filter(p=>p.perfil.id!==id&&(p.perfil.id===q||p.perfil.usuario?.toLowerCase()===q)).slice(0,10).map(p=>p.perfil)};}
      case "solicitar":if(otro===id||!usuarios.has(otro))fail("Usuario no disponible.");await persistir(d=>{if(lista(d.amigos,id).includes(otro)||lista(d.solicitudes,otro).includes(id))return false;if(lista(d.solicitudes,otro).length>=50)fail("Bandeja llena.");lista(d.solicitudes,otro).push(id);});break;
      case "aceptar":case "rechazar":await persistir(d=>{if(!lista(d.solicitudes,id).includes(otro))fail("Solicitud no disponible.");d.solicitudes[id]=lista(d.solicitudes,id).filter(x=>x!==otro);if(accion==="aceptar"){if(!lista(d.amigos,id).includes(otro))lista(d.amigos,id).push(otro);if(!lista(d.amigos,otro).includes(id))lista(d.amigos,otro).push(id);}});break;
      case "eliminar":await persistir(d=>{d.amigos[id]=lista(d.amigos,id).filter(x=>x!==otro);d.amigos[otro]=lista(d.amigos,otro).filter(x=>x!==id);});break;
      case "invitar":{const p=usuarios.get(otro);if(!g||!p||!lista(amigos,id).includes(otro)||t-p.visto>IDLE)fail("Amigo no disponible.");if(g.miembros.size>=MAX)fail("El grupo está lleno.");p.invites=p.invites.filter(x=>x.codigo!==g.codigo).slice(-9);p.invites.push({codigo:g.codigo,de:u.perfil.nombre});break;}
      case "expulsar":if(!g||g.lider!==id||otro===id||!g.miembros.has(otro))fail("No puedes expulsarlo.",403);salir(usuarios.get(otro));break;
      case "mensaje":{if(!g)fail("Primero entra a un grupo.");const texto=String(d.texto||"").trim();if(!texto||texto.length>500)fail("Mensaje inválido.");g.mensajes.push({id:secret(),autor:u.perfil.nombre,texto,fecha:t});g.mensajes=g.mensajes.slice(-60);break;}
      case "voz":if(!g)fail("Primero entra a un grupo.");if(u.voz!==!!d.activa){u.epoca++;u.signals=[];}u.voz=!!d.activa;u.mute=!u.voz||!!d.mute;break;
      case "senal":{const p=usuarios.get(otro);if(!g||otro===id||!g.miembros.has(otro)||!u.voz||!p.voz||d.epoca!==p.epoca)fail("Voz no disponible.");const x=d.dato;
        if(!x||!["offer","answer","ice"].includes(x.tipo)||JSON.stringify(x).length>16000)fail("Señal inválida.");
        if(p.signals.length>=120)fail("Cola de voz llena.");p.signals.push({de:id,epoca:u.epoca,para:p.epoca,dato:x});return {ok:true};}
      default:fail("Acción desconocida.",404);
    }
    return {estado:estado(u)};
  }
  const server=http.createServer(async(req,res)=>{
    res.setHeader("Content-Type","application/json");res.setHeader("Cache-Control","no-store");
    if(req.method==="GET"&&req.url==="/health")return res.end('{"ok":true}');
    if(req.method!=="POST"||req.url!=="/social"){res.statusCode=404;return res.end("{}");}
    try{let body="",bytes=0;for await(const chunk of req){bytes+=chunk.length;if(bytes>24000)fail("Petición demasiado grande.",413);body+=chunk;}
      let d;try{d=JSON.parse(body);}catch{fail("JSON inválido.");}
      if(!d||typeof d!=="object"||Array.isArray(d)||typeof d.accion!=="string"||(d.dato!=null&&(typeof d.dato!=="object"||Array.isArray(d.dato))))fail("Petición inválida.");
      const r=await ejecutar(d.accion,d.dato||{},String(req.headers.authorization||"").replace(/^Bearer /,""),req.socket.remoteAddress);
      res.end(JSON.stringify(r));
    }catch(e){res.statusCode=e.status||500;res.end(JSON.stringify({error:e.status?e.message:"Error del servicio."}));}
  });
  return {server,ejecutar,limpiar};
}
async function arrancar(){
 const ice=JSON.parse(process.env.T3A_ICE_SERVERS||'[{"urls":"stun:stun.l.google.com:19302"}]');
 let almacen=null,datosIniciales=null;
 if(process.env.DATABASE_URL){
  almacen=await require("./postgres.cjs").abrirPostgres(process.env.DATABASE_URL);
  datosIniciales=await almacen.cargar();
 }else if(process.env.RENDER==="true"||process.env.T3A_REQUERIR_BD==="1"){
  throw Error("DATABASE_URL es obligatorio para este despliegue.");
 }
 const {server,limpiar}=crearServicio({archivo:almacen?null:process.env.T3A_AMIGOS_ARCHIVO||"amigos-t3a.json",almacen,datosIniciales,iceServers:ice,turnSecret:process.env.T3A_TURN_SECRET||"",turnUrls:JSON.parse(process.env.T3A_TURN_URLS||"[]")});
 server.requestTimeout=15000;server.listen(Number(process.env.PORT||8787),process.env.HOST||(process.env.RENDER==="true"?"0.0.0.0":"127.0.0.1"),()=>console.log("Servicio T3A iniciado."));
 setInterval(limpiar,15000).unref();
 const apagar=()=>{server.close(async()=>{await almacen?.cerrar();process.exit(0);});setTimeout(()=>process.exit(0),10000).unref();};
 process.once("SIGTERM",apagar);process.once("SIGINT",apagar);
}
if(require.main===module){arrancar().catch(()=>{console.error("No se pudo iniciar T3A: revisa DATABASE_URL y la conexión a Postgres.");process.exitCode=1;});}
module.exports={crearServicio};
