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

## Ramo claude/byh-sincronizacao-publica (29/12, saído da @9abb987)

A @9abb987 não muda: é a que o Argus v4 lê para o uso do Renato. Este ramo é a versão para abrir a outras pessoas.

**Entrou:** A1, A4, A5 (tela de consentimento nova); A2 (os 12 meses contam só pelos envios do app); A3 (desligar oferece apagar); A6 (aviso de sem vaga, o app não insiste); três caixas, com versão e data gravadas no servidor; um objeto por conta.

**Nenhum de A1 a A6 é necessário para o uso do Renato com 1 vaga.** Ele já pode apagar pelo botão atual.

**Objeto por conta:** o objeto único fica só com códigos, vagas e limites. Os hábitos de cada conta vão para o objeto dela. Teto: 635 contas no plano grátis.

**Como a conta do Renato passa sem perder dado:** no primeiro envio ou leitura depois da publicação, o servidor copia foto e eventos para o objeto da conta e só então apaga do objeto único. Se a cópia falhar, nada é apagado e o pedido seguinte tenta de novo. Os códigos não mudam e o outro app não precisa parear de novo. O app que ele já tem segue funcionando. Quando instalar a versão nova, o app pede o consentimento antes de voltar a enviar.
Testado em servidor local: conta criada com o código da @9abb987 e lida com o novo, no mesmo armazenamento: foto e eventos idênticos.

**Sem volta simples:** depois de publicado, voltar ao código antigo deixaria os hábitos no objeto da conta e o código antigo não os leria. O app reenviaria a foto no dia seguinte; o histórico de eventos não voltaria.

Falta: Argus v4 na diferença, Judge ler a diferença e o relatório de impacto. Nada publicado, nenhuma versão nova.

## Itens do Argus v4 para abrir a todos (29/12)
1. 100 fotos por conta por dia. **Risco que sobra, decisão do Renato:** cerca de 9 contas abusivas ainda param o dia (plano pago resolve).
2. Limite de pedidos por IP antes do Worker: **não feito**. É uma regra no painel da Cloudflare, na conta dele; precisa de ok.
3. No máximo 4 fotos chegando juntas (503, o app tenta de novo).
4. Conta sem foto some em 7 dias. **Risco que sobra:** contas falsas ainda ocupam as vagas.
5. Resposta do primeiro pareamento perdida + troca de código não prende mais a vaga. Só neste ramo; a versão de teste do Renato não tem (é raro).

## Ponto de parada (29/12, 23:52 UTC)
No ar: versão 5c1a7887 de 28/12 (código antigo), 0 vagas, conferido de fora. A @46ba86c tem OK do Argus para o Renato e não foi publicada (comando negado nesta sessão pela trava automática). Ramo público @c5bc956 espera Argus, Judge (com relatório de impacto) e o sim do Renato. Versão de teste do app espera o card 657.

## Item 2 do Argus v4: limite de pedidos por IP (só na abertura ao público; não pedir nem fazer agora)
**O que é:** uma regra no painel da Cloudflare, no domínio fineapps.com.br, que barra um IP que pede demais antes de chegar ao serviço.
**Custo:** está incluída no plano grátis. Limites do grátis: 1 regra no domínio inteiro; contagem de 10 s; bloqueio de 10 s; só por IP.
**Quem é afetado:** no grátis a regra filtra só pelo caminho do endereço, não pelo nome. Uma regra em `/v1/` vale para qualquer subdomínio de fineapps.com.br que use esse caminho, e gasta a única regra disponível. Conferir antes quem mais usa `/v1/`. Para o usuário do app, só quem pedir acima do teto escolhido espera 10 s.
**Não confirmado:** se pedido barrado conta na cota diária de 100.000. A documentação lida não diz.
**Alcance:** 10 s é curto; segura rajada, não um abuso lento e contínuo.
Fonte (29/12): developers.cloudflare.com/waf/rate-limiting-rules/

## Parecer da Judge sobre c5bc956 (29/12)
A1 a A6, três caixas e regra dos 7 dias aprovadas. As 5 trocas pedidas para abrir estão neste ramo (país definido: Estados Unidos, só para o objeto de cada conta).
**Não testado:** a jurisdição dos Estados Unidos não existe no servidor local; só dá para provar depois de publicada, inclusive se o plano grátis aceita.
O que falta para abrir está no relatório de impacto dela (repositório privado).

**Judge, 29/12: SIM jurídico @2896702.** Antes de abrir vaga ao público: provar, já publicado, que a conta grava e lê na jurisdição "us". Se a Cloudflare recusar, o serviço falha; não trocar para "local" nem retirar a jurisdição: voltar à Judge. Faltam também Argus v4, acordo da Cloudflare arquivado, Política e formulários das lojas (a Judge vê antes), prova em aparelho real e ok do Renato.

**Argus v4, 30/12: código OK @97ed68f com MAX_CONTAS = "1"** (os dois achados menores foram corrigidos depois). Antes de subir MAX_CONTAS: limite por IP no painel da Cloudflare; gravar e ler já publicado em "us"; decisão do Renato sobre dois riscos (alguém parar o serviço do dia; um robô ocupar as 635 vagas em cerca de uma semana, e quem manda uma foto fica até 12 meses).

## Redução de risco (30/12, pedido do Jarvis)
- Conta nova que o outro app não ler em 48 h é apagada e a vaga volta. Limite de 100 contas novas por dia segue. Contas antigas (a do Renato) ficam fora do prazo. Quem perder o prazo liga de novo, com o mesmo código.
- Falha do servidor (inclusive cota do dia): o app não trava, não perde dado e tenta de novo (testado).
- **O que sobra (para o Renato, na abertura geral):** um robô que também leia os próprios dados ainda ocupa as 635 vagas em cerca de 6 dias. Alguém ainda pode parar a sincronização de todos até o dia virar; ninguém perde dado. O limite por IP do painel só segura rajada.

## Ponto de parada (30/12, 15:30 UTC)
Serviço publicado pelo Jarvis (card 657) da @46ba86c: versão 04576379, 0 vagas, conferido de fora (503 sem_vaga). Versão de teste 105 do app, da @46ba86c, no teste interno da Play e no TestFlight (1.1.0). Produção da Play segue na 88 e a App Store na 1.0.2. Próximo: Renato instala, Jarvis abre 1 vaga, conferir T863 no aparelho real.
