// 256 palavras para gerar a senha do painel: cada byte sorteado vira uma delas.
export const WORDS = `
  abacate abelha abraco acerola agulha alface algodao almofada
  amora ancora andorinha anel aranha arara areia arroz
  asfalto aveia azeite baleia bambu banana bandeira barco
  barraca batata bicicleta bigode bolacha boneco borboleta bota
  brasa brinco brisa broto bule buzina cabide cabrito
  cacau cachoeira cadeira caderno caju calango camelo caneca
  canela canoa capim capivara caracol carroca carta casaco
  cascata castelo cavalo cebola cenoura cereja chaleira chapeu
  chave chinelo chocalho chuva cidade cigarra cinema cipreste
  coelho cogumelo colher colina cometa concha coqueiro coral
  coruja costela couve cravo cuscuz dedal dente deserto
  diamante dinossauro disco doce domino dragao duna elefante
  escada escola escova espelho espiga esponja estrada estrela
  faca farinha farol feijao ferrugem figo fivela flauta
  floresta foca fogueira folha formiga forno fosforo framboesa
  fruta funil galho galinha garfo garrafa gaveta gaivota
  gelo girafa girassol goiaba golfinho gorro granito grilo
  guitarra harpa horta iglu ilha ima jabuti jacare
  jaguar janela jangada jardim jarro jiboia joaninha jornal
  lagarto lago lampada lanterna lapis laranja lareira leao
  leite lenha lentilha limao linha lobo lontra lousa
  lua luva macaco machado madeira mamao manga manteiga
  mapa marreco martelo mascara mel melancia mesa milho
  mochila moeda moinho montanha morango morcego mosaico mostarda
  muralha musgo nabo navio neblina ninho noite nuvem
  oceano oliveira onda orquidea ostra ouro ovelha paca
  pacoca palha palmeira panela pantera papagaio parede passaro
  pato pavao pedra peixe pena pente pepino pera
  peteca picole pilao pimenta pinguim pipa pirata pitanga
  planeta pluma poeira polvo pomar ponte porta prado
  praia prato prego queijo quiabo quintal raiz rampa
  raposa rede relogio remo rio riacho rocha roda
`.trim().split(/\s+/);
