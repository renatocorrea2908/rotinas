/* Nome, identificador e textos com a marca: trocar SÓ aqui (Renato, card 565). Nada registrado nas lojas. */
const MARCA = {
  nome: 'BYH Fitness', // nome final (Renato, card 565)
  appId: 'br.com.fineapps.fitness.dev', // provisório, sem a marca; definir antes de registrar nas lojas
  politica: 'https://fineapps.com.br/privacidade-app-treino', // endereço da Judge; a página precisa estar no ar antes da loja
  menorDe12: 'O {nome} é para pessoas a partir de 12 anos. Por isso, você ainda não pode usar o app.' // texto da Judge
};
if (typeof module !== 'undefined') module.exports = MARCA;
