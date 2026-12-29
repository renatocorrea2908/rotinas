# Sincronização: onde parou (27/12/2026)

Ramo `claude/byh-sincronizacao`. Sem autorização para nuvem nem para envio às lojas (só com "liberado" do Jarvis).

- Argus v4 aprovou eeb78f3 só para uso do Renato (MAX_CONTAS=1, ativar no celular logo após publicar). Os 8 achados dele
  estão corrigidos (`mobile/argus.test.js`); falta ele conferir a diferença.
- Depois: publicar o serviço (`sync/README.md`), montar Play teste interno e TestFlight (`android.yml` neste ramo),
  conferir no celular. Judge lê textos (`loja/SINCRONIZACAO-TEXTOS.md`) antes da publicação aberta.
- Prova de atualização (`mobile/upgrade.test.js`): passou a partir dos commits 05d8654 (Android 82), 9f8c9a5 (88, na loja),
  4808668 (iPhone 95) e 3e3a7b1 (iPhone 1.0.2, na loja), com dados fictícios gravados pelo código de cada versão.
- CPU (plano grátis, 10 ms): medido só o código do serviço, nesta máquina; mediana até 7,3 ms na foto de 3,6 MB.
  Confirmar em produção; se passar, o app envia a foto compactada e o serviço só repassa os bytes.
- "Exportar backup" no app instalado: consertado (T863).

## 28/12/2026: banco trocado de D1 para Durable Object com SQLite
- Motivo: o acesso não alcança o D1. Nada publicado.
- `worker.js`, `schema.sql`, limites, `MAX_CONTAS=1` e app iguais. Novos: `sync/index.js`, `sync/adaptador.js`, `sync/teste/`, `sync/dev.test.mjs`.
- Falta: Argus v4 conferir a diferença desde 24ed076; depois segredo, app no TestFlight/teste interno, instalar, só então `wrangler deploy` e ativar.

## 29/12/2026: ponto de parada do Herus v3
- Serviço no ar, fechado (vaga 0), publicado pelo Jarvis e conferido de fora (lojas.yml `sync_conferir`, run 35). App não enviado às lojas.
- T863, FEITO: `exportar()` usa a folha de compartilhar no app instalado; teste em `mobile/sync-web.test.js`. Falta conferir em aparelho de verdade (vai na próxima versão de teste).
- T864, FEITO: `parear()` conta e reserva a vaga numa instrução (teste com banco lento: antes 8 de 8 entravam); textos e trocas de ficha em `SINCRONIZACAO-TEXTOS.md`. Os 5 itens do Argus v4 para abrir a todos estão feitos (`mobile/argus.test.js`, "abrir"). Com o plano grátis e um objeto só, cabem no máximo 127 contas. Falta: revisão, publicar de novo o serviço e novo build do app (`jornada/sync.js` mudou).
- T266, FEITO: `loja/LANCAMENTO-PENDENCIAS.md`.
- Ramo `claude/byh-preco-legend` (card 607): pronto, sem gravação; preço espera o ok do Renato; texto troca em 03/01.

## Teto de 127 contas: três saídas (29/12/2026)

Vale só para a abertura geral. A primeira abertura é só para o Renato (1 vaga).
Medido com `SYNC.montar`: cada marcação ocupa cerca de 175 bytes. Com 8 marcações por dia, a foto tem 0,5 MB em 1 ano e 1,5 MB em 3 anos; com 15 por dia, 2,9 MB em 3 anos.

| Saída | Custo | Contas | Esforço (Herus + revisão do Argus) |
|---|---|---|---|
| A. Plano pago da Cloudflare | US$ 5/mês (inclui 5 GB; acima, US$ 0,20 por GB-mês) | cerca de 1.270 | 15 min |
| B. Foto menor (limite de 4 MB para 2 MB) | zero | cerca de 190 | 30 min; 2 MB cobrem perto de 4 anos a 8 marcações por dia |
| C. Um objeto por conta | zero | cerca de 635 (5 GB grátis no total) | 2 h |

Recomendação: C. Não custa e multiplica o teto por 5. B ganha pouco. Acima de 635 contas, só com o A.

Fontes (lidas em 29/12): developers.cloudflare.com/durable-objects/platform/limits/ e /pricing/. A documentação se contradiz sobre o limite por objeto no grátis (1 GB ou 10 GB); a conta usa 1 GB.

## Parecer da Judge sobre os textos @9abb987 (29/12/2026)

Versão pública: ainda não. Só para o Renato, com 1 vaga: pode seguir. Antes de abrir: itens A1 a A6 no código, três caixas de consentimento, testes, OK do Argus v4 na diferença e relatório de impacto (a Judge escreve). Nada disso foi implementado.
