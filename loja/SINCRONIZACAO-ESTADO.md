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
