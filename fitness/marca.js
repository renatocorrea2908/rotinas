/* Nome, identificador e textos com a marca: trocar SÓ aqui (Renato, card 565). Nada registrado nas lojas. */
const MARCA = {
  nome: 'Be Your Hero Fitness', // nome final (Renato, card 598, 22/12; antes era BYH Fitness, card 565)
  appId: 'br.com.fineapps.fitness.dev', // provisório, sem a marca; definir antes de registrar nas lojas
  politica: 'https://fineapps.com.br/privacidade-app-treino', // endereço da Judge; a página precisa estar no ar antes da loja
  menorDe18: 'O {nome} é para pessoas com 18 anos ou mais.' // Renato, 22/12
};
if (typeof module !== 'undefined') module.exports = MARCA;
