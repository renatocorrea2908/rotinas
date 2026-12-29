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
- Fora desta entrega: "Exportar backup" não funciona no app instalado; conserto em `exportar()` (`jornada/app.js`):
  no app, usar `NATIVE.compartilharArquivo(nome, data)`.

## 28/12/2026: banco trocado de D1 para Durable Object com SQLite
- Motivo: o acesso não alcança o D1. Nada publicado.
- `worker.js`, `schema.sql`, limites, `MAX_CONTAS=1` e app iguais. Novos: `sync/index.js`, `sync/adaptador.js`, `sync/teste/`, `sync/dev.test.mjs`.
- Falta: Argus v4 conferir a diferença desde 24ed076; depois segredo, app no TestFlight/teste interno, instalar, só então `wrangler deploy` e ativar.

## 29/12/2026: ponto de parada do Herus v3 (limite de contexto)
- Serviço no ar, fechado (vaga 0), publicado pelo Jarvis e conferido de fora (lojas.yml `sync_conferir`, run 35). App não enviado às lojas.
- T863, não começado: `exportar()` em `jornada/app.js` (perto da linha 1285) usa link de download, que não funciona no app instalado. Usar `NATIVE.compartilharArquivo(nome, texto)` quando `NATIVE.on`, como `exportarDados()` logo acima. Teste junto de `mobile/sync-web.test.js`.
- T864, não começado: em `sync/worker.js`, `parear()` conta as contas e insere em dois passos (perto da linha 104): juntar num passo só. Ler os pedidos do Argus v4, preparar textos de privacidade e fichas (`loja/SINCRONIZACAO-TEXTOS.md`) para a Judge. Mudou o serviço: volta à revisão.
- T266, não começado: listar o que falta para o lançamento e não depende do Renato (`loja/DIA-DA-PUBLICACAO.md`, `loja/PROXIMA-VERSAO.md`).
- Ramo `claude/byh-preco-legend` (card 607): pronto, sem gravação; preço espera o ok do Renato; texto troca em 03/01.
