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
