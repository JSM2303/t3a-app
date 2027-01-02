// Caché del dibujo fijo original. Nunca incluye discos, físicas, entrada o HUD.
// Autocontenida: se serializa hacia el mundo de juego.
function crearCacheCanchaEstatica(env) {
  const stats={canchaHits:0,canchaBuild:0,canchaDirect:0,canchaFallos:0,canchaMovil:0,canchaSubpixel:0,canchaReanclajes:0,canchaPixeles:0};
  const propiedades=["fillStyle","strokeStyle","lineWidth","lineCap","lineJoin","miterLimit","lineDashOffset","globalAlpha","globalCompositeOperation","imageSmoothingEnabled","imageSmoothingQuality","shadowBlur","shadowColor","shadowOffsetX","shadowOffsetY","filter","font","textAlign","textBaseline","direction"];
  const propiedadesBase=propiedades.slice(2), baseTemporal=new Array(propiedadesBase.length);
  const caminos=new Set(["moveTo","lineTo","arc","arcTo","rect","roundRect","ellipse","quadraticCurveTo","bezierCurveTo","closePath"]);
  const prohibidos=new Set(["clearRect","putImageData","getImageData","isPointInPath","isPointInStroke","reset","drawFocusIfNeeded","drawImage","fillText","strokeText","clip"]);
  let cache=null, intento=null, ultimo=-Infinity, fallo=null, vectores=null, posicion=null;
  const ahora=()=>env.now();
  const matriz=t=>[t.a,t.b,t.c,t.d,t.e,t.f];
  const iguales=(a,b)=>a.length===b.length&&a.every((v,i)=>Object.is(v,b[i]));
  const axial=t=>t.b===0&&t.c===0&&Number.isFinite(t.a+t.d+t.e+t.f)&&t.a!==0&&t.d!==0;
  function liberar(){try{cache?.imagen?.close?.();}catch{}cache=null;stats.canchaPixeles=0;}
  function invalidar(){liberar();intento=null;fallo=null;vectores=null;posicion=null;ultimo=-Infinity;}
  function dibujar(c,dib,ctxKey,est,seg,fnFondo,fnSeg,original,habilitado=true,compacta=false,cercana=false,transformacion=null){
    const directo=()=>{stats.canchaDirect++;return original();};
    if(!habilitado||!est||!seg||!c||!c.canvas?.isConnected||typeof env.crear!=="function"){if(cache)liberar();return directo();}
    let t,w,h,base,lista;
    try{
      t=transformacion||c.getTransform();w=c.canvas.width;h=c.canvas.height;
      if(!axial(t)||w<1||h<1||w*h>8294400||c.globalAlpha!==1||c.globalCompositeOperation!=="source-over"||
        (c.filter&&c.filter!=="none")||c.shadowBlur||c.shadowOffsetX||c.shadowOffsetY||c.isContextLost?.())return directo();
      // El estado de mezcla, trazo y filtros inicial debe ser idéntico.
      base=baseTemporal;for(let i=0;i<propiedadesBase.length;i++)base[i]=c[propiedadesBase[i]];lista=c.getLineDash();
      const n=ahora();
      // El seguimiento nativo conserva coordenadas fraccionales. Una vez
      // quieto, se vuelve a construir en ESA fase exacta (no se redondea la cámara).
      if(!posicion||posicion.c!==c||posicion.est!==est||posicion.a!==t.a||posicion.d!==t.d||
          posicion.e!==t.e||posicion.f!==t.f)posicion={c,est,a:t.a,d:t.d,e:t.e,f:t.f,desde:n};
      const quieta=n-posicion.desde>=36;
      const coincide=x=>x&&x.c===c&&x.dib===dib&&x.est===est&&x.seg===seg&&x.fnFondo===fnFondo&&x.fnSeg===fnSeg&&
        x.w===w&&x.h===h&&x.cercana===cercana&&x.a===t.a&&x.d===t.d&&iguales(x.base,base)&&iguales(x.lista,lista)&&
        (!x.heredaFill||x.fill===c.fillStyle)&&(!x.heredaStroke||x.stroke===c.strokeStyle);
      let reanclar=false;
      const coincideCache=coincide(cache);
      if(coincideCache){
        const dx=t.e-cache.e,dy=t.f-cache.f;
        const exacta=Number.isInteger(dx)&&Number.isInteger(dy);
        const dentro=Math.abs(dx)<=cache.margen-1&&Math.abs(dy)<=cache.margen-1;
        reanclar=dentro&&!exacta&&quieta&&n-ultimo>=120&&!env.entrada?.();
        // En seguimiento cercano se desplaza exclusivamente la capa fija,
        // a escala 1:1. Sin modificar coordenadas, zoom, resolución o discos.
        // Quieto se regresa a la fase original exacta en cuanto sea posible.
        if(dentro&&(exacta||cercana)&&!reanclar&&(cache.movil||(!dx&&!dy))){
          try{
            c.save();try{
              c.setTransform(1,0,0,1,0,0);
              c.imageSmoothingEnabled=true;c.imageSmoothingQuality="low";
              // Muestrear sólo el rectángulo visible, no toda la reserva.
              if(cercana)c.drawImage(cache.imagen,cache.margen-dx,cache.margen-dy,w,h,0,0,w,h);
              else c.drawImage(cache.imagen,dx-cache.margen,dy-cache.margen);
            }finally{c.restore();}
            for(const [k,v] of cache.estado)if(c[k]!==v)c[k]=v;
            if(cache.trazo)c.setLineDash(cache.trazo);
            if(cache.path!==null){
              c.beginPath();
              for(const [op,args,m] of cache.path){
                c.setTransform(m[0],m[1],m[2],m[3],m[4]+dx-cache.margen,m[5]+dy-cache.margen);
                c[op](...args);
              }
              c.setTransform(t.a,t.b,t.c,t.d,t.e,t.f);
            }
            // Las líneas físicas/segmentos del mapa cercano se trazan con
            // el renderer vectorial a la fase exacta de la cámara.
            if(cercana)segmentos(c,dib,ctxKey,seg,fnSeg);
            stats.canchaHits++;if(dx||dy)stats.canchaMovil++;if(!exacta)stats.canchaSubpixel++;return;
          }catch{liberar();stats.canchaFallos++;return directo();}
        }
        if(dentro&&!exacta&&!reanclar)return directo();
      }
      // No reconstruir durante cada cuadro de un cambio de zoom o mapa.
      if(cache&&!coincideCache)liberar();
      const clave={c,dib,est,seg,fnFondo,fnSeg,w,h,a:t.a,d:t.d,e:t.e,f:t.f,base:base.slice(),lista,cercana};
      if(fallo&&coincide(fallo))return directo();
      if(!coincide(intento)){intento={...clave,desde:n};return directo();}
      if(n-intento.desde<32||n-ultimo<120||env.entrada?.())return directo();
      ultimo=n;
      const margen=compacta?64:cercana&&((w+768)*(h+768)<=12582912)?384:192,W=w+2*margen,H=h+2*margen;
      if(W*H>12582912)return directo();
      let imagen=null;
      try{
        const l=env.crear(W,H),g=l.getContext("2d",{alpha:true,desynchronized:false});
        if(!g||typeof l.transferToImageBitmap!=="function")throw Error("sin superficie");
        for(const k of propiedades)if(c[k]!==undefined)g[k]=c[k];
        g.setLineDash(lista);g.setTransform(t.a,0,0,t.d,t.e+margen,t.f+margen);
        let pila=[],path=null,heredaFill=false,heredaStroke=false,fillPropia=false,strokePropia=false,movil=true;
        const inicial=propiedades.map(k=>g[k]);
        // Sólo durante la construcción: las llamadas de los siguientes cuadros
        // son drawImage nativo; no hay proxy ni lectura de píxeles en el hit.
        for(const op of [...caminos,"beginPath","save","restore","fill","stroke","fillRect","strokeRect",...prohibidos]){
          if(typeof g[op]!=="function")continue;
          const f=g[op];
          g[op]=function(...args){
            if(prohibidos.has(op))throw Error("operación no estática: "+op);
            if(op==="beginPath")path=[];
            else if(caminos.has(op)){
              if(path===null)throw Error("path heredado");
              if(path.length>=4096)throw Error("path extenso");
              path.push([op,args,matriz(g.getTransform())]);
            }else if(op==="save")pila.push([fillPropia,strokePropia]);
            else if(op==="restore"){
              if(!pila.length)throw Error("restore heredado");
              [fillPropia,strokePropia]=pila.pop();
            }else if(["fill","stroke","fillRect","strokeRect"].includes(op)){
              const m=g.getTransform(),esFill=op.startsWith("fill");
              if((op==="fill"||op==="stroke")&&(args.length||path===null))throw Error("path no reproducible");
              if(esFill&&!fillPropia)heredaFill=true;
              if(!esFill&&!strokePropia)heredaStroke=true;
              // En coordenadas de pantalla sólo se admite el color sólido
              // de fondo que cubre la superficie ampliada completa.
              if(m.a===1&&m.d===1&&m.b===0&&m.c===0&&m.e===0&&m.f===0&&
                !(op==="fillRect"&&typeof g.fillStyle==="string"&&args[0]<=0&&args[1]<=0&&args[2]>=W&&args[3]>=H))throw Error("dibujo de pantalla no reutilizable");
              if(g.globalCompositeOperation!=="source-over")throw Error("mezcla no estática");
            }
            return f.apply(g,args);
          };
        }
        // El renderer puede acceder a su canvas para rellenar todo el fondo.
        // Sólo se redirigen su contexto y su canvas; jamás se modifican sus campos.
        const proxyCtx=new Proxy(g,{
          get(o,k){const v=Reflect.get(o,k,o);return typeof v==="function"?v.bind(o):v;},
          set(o,k,v){if(k==="fillStyle")fillPropia=true;if(k==="strokeStyle")strokePropia=true;return Reflect.set(o,k,v,o);}
        });
        const proxy=new Proxy(dib,{
          get(o,k,r){const v=Reflect.get(o,k,r);return k===ctxKey||v===c?proxyCtx:v===c.canvas?l:v;},
          set(){throw Error("renderer mutable");}
        });
        // La personalización de fondo usa el contexto real temporal, porque
        // sus patrones y WeakMaps son propios del canvas.
        fnFondo(proxyCtx,proxy,est);
        if(!cercana)fnSeg.call(proxy,seg);
        if(pila.length||!iguales(matriz(g.getTransform()),[t.a,0,0,t.d,t.e+margen,t.f+margen]))throw Error("estado de cámara no balanceado");
        const estado=propiedades.flatMap((k,i)=>(i>=2&&Object.is(g[k],inicial[i]))?[]:[[k,g[k]]]);
        const finTrazo=g.getLineDash();
        imagen=l.transferToImageBitmap();
        if(!imagen||imagen.width!==W||imagen.height!==H)throw Error("bitmap incompleto");
        liberar();
        cache={...clave,imagen,margen,movil,estado,path,trazo:iguales(lista,finTrazo)?null:finTrazo,heredaFill,heredaStroke,fill:c.fillStyle,stroke:c.strokeStyle};
        stats.canchaBuild++;if(reanclar)stats.canchaReanclajes++;stats.canchaPixeles=W*H;
        // El cuadro de construcción conserva el camino original. Los próximos
        // usan el bitmap si sigue siendo compatible.
        return directo();
      }catch{try{imagen?.close?.();}catch{}liberar();fallo=clave;stats.canchaFallos++;return directo();}
    }catch{return directo();}
  }
  // Los segmentos conservan su rasterizado vectorial nativo en cualquier
  // posición de cámara, reutilizando únicamente su geometría Path2D.
  function segmentos(c,dib,ctxKey,est,fn){
    const directo=()=>fn.call(dib,est);
    if(typeof env.path!=="function"||!c?.canvas?.isConnected)return directo();
    if(!vectores||vectores.est!==est||vectores.dib!==dib||vectores.fn!==fn){
      if(env.entrada?.())return directo();
      try{
        let path=null,ops=null,color=null,ultimo=null,lista=[];
        const ctx=new Proxy({},{
          get(o,k){
            if(k==="beginPath")return ()=>{path=env.path();ops=[];};
            if(caminos.has(k))return (...a)=>{if(!path||typeof path[k]!=="function")throw Error("path");path[k](...a);ops.push([k,a]);};
            if(k==="stroke")return (...a)=>{if(a.length||!path||typeof color!=="string"||lista.length>=4096)throw Error("stroke");lista.push({path,color});ultimo=ops;};
            if(k==="strokeStyle")return color??c.strokeStyle;
            throw Error("operación de segmento "+String(k));
          },set(o,k,v){if(k!=="strokeStyle"||typeof v!=="string")throw Error("estilo");color=v;return true;}
        });
        const d=new Proxy(dib,{get(o,k,r){const v=Reflect.get(o,k,r);return k===ctxKey||v===c?ctx:v;},set(){throw Error("renderer mutable");}});
        fn.call(d,est);
        if(path&&ops!==ultimo)throw Error("path final no dibujado");
        vectores={est,dib,fn,lista,ultimo,color};
      }catch{vectores={est,dib,fn,lista:null};return directo();}
    }
    if(!vectores.lista)return directo();
    try{
      for(const v of vectores.lista){c.strokeStyle=v.color;c.stroke(v.path);}
      if(vectores.ultimo){c.beginPath();for(const [k,a] of vectores.ultimo)c[k](...a);}
      if(vectores.color!==null)c.strokeStyle=vectores.color;
      stats.segmentosVectoriales=(stats.segmentosVectoriales||0)+1;
    }catch{vectores.lista=null;return directo();}
  }
  return {dibujar,segmentos,invalidar,estado:()=>({...stats,canchaActiva:!!cache})};
}
if(typeof module!=="undefined")module.exports={crearCacheCanchaEstatica};
