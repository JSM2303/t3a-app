// Sólo textos nativos inequívocos de victoria, no mensajes de «game stopped» ni anuncios del bot.
function reconocerVictoria(texto,fragmentos=false){
  const t=String(texto||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/[¡!?.]/g,"").replace(/\s+/g," ").trim();
  if(/^(?:red(?: team)? (?:wins(?: the (?:game|match))?|won(?: the (?:game|match))?|is victorious|has won(?: the (?:game|match))?)|(?:el )?(?:equipo )?rojo (?:ha ganado|gano|gana|es el ganador)|(?:gano|gana) (?:el )?(?:equipo )?rojo|(?:o )?(?:time )?vermelho (?:venceu|ganhou|e vitorioso)|kirmizi takim kazandi)$/.test(t))return "rojo";
  if(/^(?:blue(?: team)? (?:wins(?: the (?:game|match))?|won(?: the (?:game|match))?|is victorious|has won(?: the (?:game|match))?)|(?:el )?(?:equipo )?azul (?:ha ganado|gano|gana|es el ganador)|(?:gano|gana) (?:el )?(?:equipo )?azul|(?:o )?(?:time )?azul (?:venceu|ganhou|e vitorioso)|mavi takim kazandi)$/.test(t))return "azul";
  if(fragmentos){
    if(/^(red is|el red ha|el rojo ha|o vermelho e|kirmizi takim)$/.test(t))return "rojo";
    if(/^(blue is|el azul ha|o azul e|mavi takim)$/.test(t))return "azul";
    if(/^(victorious|ganado|vitorioso|kazandi)$/.test(t))return "lider";
  }
  return null;
}
module.exports={reconocerVictoria};
