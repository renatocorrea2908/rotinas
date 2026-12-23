# Be Your Hero Fitness: capturas para a loja (07/01)

Ordem da ficha v3 (Mark, aprovada pela Judge). Tirar da versão final. Sem fotos novas até o sim do Renato.

| Nº | Tela (onde fica) | Como preparar |
|---|---|---|
| 1 | Montar o treino (aba Treino) | 4 ou 5 exercícios |
| 2 | Biblioteca (aba Exercícios) | Topo da lista |
| 3 | Treino concluído com XP | Concluir todas as séries |
| 4 | Missões e medalhas (Herói > Conquistas) | Algumas ganhas |
| 5 | Nível subindo (janela "Nível N!") | No momento da subida |
| 6 | Lembrete (engrenagem > Lembrete de treino) | Ligado, com dia e hora |
| 7 | Sem cadastro | Legenda exata: "Sem cadastro: seus dados não são enviados para a FineApps" |

Não usar: "emagreça" ou promessa de resultado; antes e depois (inclui Herói > Caminho, que tem "Começo" e "Hoje"); dois corpos lado a lado; linha de estágios; tela de peso ou de meta; nome antigo.
Personagem à vista: "Imagens ilustrativas geradas por IA." legível. Números inventados levam "Dados de exemplo". A Judge confere antes da loja.

## Como gerar (automático)
`node fitness/capturas.js <pasta>` gera as 7 telas em telefone e tablet (Google e Apple), já com as legendas.
Sem foto em `fitness/img/ex` e `fitness/img/corpo`, usa desenhos de teste; com as fotos no lugar, é só rodar de novo.
Os dados são inventados (seis meses), em `fitness/exemplo.js`.

## Tamanhos (em pé)
| Loja | Tamanho | Quantidade |
|---|---|---|
| Apple iPhone | 1320 x 2868 (grande); a página indica a média como obrigatória: conferir ao subir | 1 a 10 |
| Apple iPad 13" | 2064 x 2752 — obrigatório enquanto o app aceitar iPad | 1 a 10 |
| Google telefone | 1080 x 1920 (NÃO conferido na página oficial: bloqueada aqui) | as 7 |
| Google tablet 7" e 10" | 1200 x 1920 e 1600 x 2560 (NÃO conferido na página oficial) | as 7 |
| Google destaque | 1024 x 500, sem transparência | 1 |

Apple lida em 22/12 (resumo automático da página de tamanhos; reconferir ao subir).
