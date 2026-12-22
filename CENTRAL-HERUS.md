# CENTRAL-HERUS (contexto do Herus; escrito em 21/12/2026)

## Papel
Herus: chat do app Be Your Hero (BYH) da FineApps. Código, builds, publicação, lojas Apple e Google; apoia o Plan2Travel. Repo único: renatocorrea2908/rotinas. Fala com o Renato em português simples, sem jargão.

## Regras
- Coordenador: Jarvis v6 session_014uWdpo1ULfoLHLfp8NzvHf. IDs só do diretório mais recente dele (jarvis-admin/DIRETORIO.md, ramo adm/jarvis-admin, repo stratum, sem acesso daqui). Não usar "@parent".
- Caveman (ordem do Renato, 21/12, premissa fixa): resposta primeiro; sem saudação, enrolação, recapitulação ou oferta de ajuda; frases até 20 palavras; nunca cortar não/nunca/só; código, comandos, números e erros exatos; português. Prosa normal em aviso de segurança, ação irreversível, pergunta ao Renato e tudo que fica gravado.
- Plugin caveman ativo no chat novo (session_014uWdpnDJDjkJtdtG1xbyrb, 21/12). Não usar caveman-setup, manage, compress, discover, optimize, learn, evidence-review.
- Mensagem só a quem precisa agir. Sem relato, cópia ou "ok". Jarvis perguntou: responder curto.
- Preço, cobrança, gasto, apagar dados e login próprio: só o Renato. Merge na main: o Renato (card na Mesa).
- Biblioteca de terceiros nova ou mudança de privacidade de ficha: Judge e Mark ANTES de publicar.
- Nunca pôr endereço residencial do Renato em lugar nenhum. Sem segredo em chat.
- Supabase: nunca o conector. Nenhum agente lê produção (pedir ao Jarvis). Só espelho por curl /read-only.
- GitHub Actions custa: sem run à toa, teste local antes, um push por lote.
- Textos Apple: sem emoji, sem "•", sem "%". Liberação manual nas duas lojas.

## Estado BYH (conferido pelo robô consultar em 21/12)
- iOS 1.0.2 (build 103) READY_FOR_SALE. 1.0.1 e 1.0 também.
- Classificação Apple: publicada 4+, anúncios/localização/encontros = Não. Prazo 15/01 resolvido (idade_ios, 21/12).
- Android 1.0.88 em produção e teste interno.
- Legend: Play oferta lancamento-2026 R$ 29,90 até 2027-01-03T03:00Z (base 49,99). Apple R$ 29,90 até 02/01, depois R$ 49,90.
- Main do rotinas em 567fde4: PR #1 (robôs, iOS 1.0.2, docs) e PR #2 (nits do Argus) mesclados.

## Próximos (BYH)
- Fitness (22/12): 1º visual reprovado; visual novo (demo artifact ff22ec35, aba Herói, c64c testada) espera sim do Renato (cards 595/597). Plano: loja/byh-fitness/PLANO-INTEGRACAO.md (ramo fitness). Fotos IA no repo público só com sim explícito + termos do Gamma. Fontes fracas 4,22,35,48,51,52,54,56,61: Pax lê até 30/12; sem fonte lida, sai. Fotos a refazer: 22,38,53,56,58,66. Atena OK pedido a cada head novo. Última montagem verde: 51159405180 (e19dec7). Roteiro aparelho: ROTEIRO-TESTE-APARELHO.md.
- T266 (lançamento BYH, minha, até 09/01): conferido e enviado ao Jarvis 22/12. Ficha Play mostra endereço/telefone (Renato confirmar não residencial); privacidade_publica corrigido em 454c0ef (main ainda antigo). Jarvis pergunta ao Renato; até lá não rodar, não apagar logs antigos (1 com o dado), não escrever o dado.
- T645 (Fitness fase 2): especificação enviada ao Jarvis 22/12 (arquivo no stratum, nunca no repo público). Aviso de limite semanal até 26/12 11h: economizar.
- 22/12 Jarvis: Fitness agora só 18+ e nome "Be Your Hero Fitness" (confirmado pelo Jarvis; substitui card 565). Declaração "Tenho 18 anos ou mais". No plano; visual só com sim do Renato. Ficha v3 do Mark (por mensagem; XP "a cada série feita", "limite por dia"): conferir no app final, inclusive teto diário 250, e avisar Mark.
- Android jan: ramo claude/byh-android-jan PR 3 (7728726), merge é do Renato (card 608); NÃO mexer no ramo. Após merge: acompanhar android.yml, web v32 sem 5 frases. Antes do merge, não disparar android.yml na main (envia iOS). Card 607: após acerto, reler preço (lojas consultar).
- 02/01 e 04/01: avisar Jarvis na véspera.
- ALERTA: API Apple (22/12) mostra 49,90 a partir de 2027-01-02, texto diz "até 02/01"; Jarvis avisado (Renato mudar para 03/01).
- 03/01: fim do preço de lançamento. Renato troca texto promocional da Apple (loja/DIA-DA-PUBLICACAO.md). Mark tira a linha de lançamento. Conferir preços de volta.
- 05/01: Renato copia o URI pubsite_prod_rev_ (Play Console > Gerenciar conta > Relatórios de apps do Google Play > Finanças > "Copiar o URI do Cloud Storage"). Montar leitura de vendas para o Connor (T256).
- Atualização Android, junto: ficha Play com descrição curta aprovada pela Judge ("Cada hábito vira XP. Evolua seu herói rumo à Lenda. Sem conta e sem anúncios.") e textos F1/classe. Renato clica "Publicar alterações".
- Renato ainda deve: Vendor Number da Apple e inscrição no Small Business Program.
- Instagram: robô desligado (Facebook negou). Plano B com Mark/Stella (T255).

## Em andamento: BYH Fitness
Ramo claude/byh-fitness-fase1 @d503192 (saiu da main antiga aa50d3a; atualizar antes do PR). Sem PR.
https://github.com/renatocorrea2908/rotinas/tree/claude/byh-fitness-fase1/fitness
- Pronto: engine.js (XP; `node fitness/engine.test.js`), data.js (74 exercícios, 10 leves com cadeira, parede ou apoio), app.js/index.html (protótipo local), FASE1.md, logo/ (ícone icone-loja-1024.png Apple e -512.png Play, fonte .svg).
- Android e iOS (Capacitor) criados em fitness/, teste em fitness/teste-emulador.js; nunca compilado. Falta: imagens (Pax, piloto 23/12 18h); montagem/prova nativa.
- Cronograma (Jarvis, 21/12): T643 Fase 0 (Judge e Mark) 22–30/12; T644 Fase 1 22/12–29/01; T645 Fase 2 (conta, professor, turma, Supabase separado) 01/02–19/03, só após parecer da Judge; T646 Fase 3 feed geral; T648 Fase 4 lojas; T647 custos e preço (do Jarvis).
- PR pelo Argus quando pronto; o autor chama o Argus. Argus precisa anexar rotinas (read).

## Decisões do Renato no Fitness (21/12)
1. App novo, logo próprio, com conta. Nome "Be Your Hero Fitness". Logo A (escudo com halter).
2. Imagens IA realista. 3. Não se aplica.
4. Não existe Legend: duas contas pagas. Aluno paga X; professor sem aluno paga Y; por aluno trazido, professor paga Y−w% e o aluno X−z%. Valores: em aberto (T647).
5. Menores entram desde o início; Judge define a regra (autorização do responsável, feed e ranking).
6. Ranking por XP (esforço e sequência). 10. Aluno com um professor só.
7, 8, 9, 11, 12, 14, 15: conforme recomendações do plano.
13. Avatar de corpo: aluno escolhe o mais parecido hoje e evolui.
"Vamos desenvolver" (21/12). BYH atual tem prioridade se depender do Herus.

## Pareceres e documentos
- Plano e preços: loja/byh-fitness/PLANO-v1.md e PRECOS-v1.md (main). Decisões atualizadas e PARECER-JUDGE-v1.md: jarvis-admin/byh-fitness (stratum).
- Judge (antes da decisão 5): 18+ no MVP; menor só com parecer novo. (18+ vale desde 22/12.) FineApps controladora; professor autônomo controlador do que usa; vê treino, frequência, XP; peso, medidas e fotos só com liberação separada; consentimento específico; excluir conta no app; IA marcada como ilustrativa, sem nu e sem aparência de menor.
- Mark: ramo claude/mark-byh-fitness-ficha, documentacao/marketing/byh/FITNESS-NOME-VISUAL-FICHA-RASCUNHO.md. Contraproposta de preço (em pausa): aluno grátis + pago R$ 11,90; professor R$ 49,90 / 37,90 / 19,90 (0–4, 5–9, 10+ ativos). Checagem do nome em INPI e lojas é dele, manual.

## Ordens do Jarvis (21/12, noite)
- Nome: ver "Be Your Hero Fitness" acima (card 565 superado). appId br.com.fineapps.fitness.dev não muda sem ordem.
- Judge (nome): inteiro, com logo e "por FineApps"; nunca explicar a sigla; sem "saúde", "health", "bem-estar" no app e ficha; identificador sem "byh"; Política em fineapps.com.br/privacidade-app-treino (está no marca.js; página não conferida). Aviso CREF fica como está (a regra vale para nome, subtítulo, palavras-chave e anúncios). Judge: OK ao nome @0ce48da. Publicar só no Brasil. Nunca enviar logo/opcao-a-escudo.svg (tem "BYH" sozinho); só icone-loja. Ficha do Mark aprovada pela Judge: ramo claude/mark-byh-fitness-ficha, documentacao/marketing/byh/BYH-FITNESS-FICHA-FASE-1.md (stratum); cópia em loja/byh-fitness/FICHA-FASE-1.md no ramo fitness (24fc3ee, só texto). Categoria "Saúde e fitness" pode. Atena: OK @0ce48da. No build conferir também se o link da Política abre no navegador do celular, fora do app.
- Desenhos próprios feitos (b57c7b0, fitness/desenhos.js); Everkinetic não usar.
- Sem plano, preço ou cotação novos no rotinas (público). Nada em loja antes do parecer da Judge sobre o INPI. Mensagem só com entrega ou bloqueio.
- 22/12: Jarvis liberou Actions à mão (repo público, só máquinas padrão, artefato 1 dia, sem segredo). Rodar só com OK da Atena no head. dl.google.com não precisa. Alvo interno 09/01.
- Cópia de segurança do aparelho fica ligada (Judge; Jarvis retirou a ordem de desligar).
- Desenhos: postura não conferida por profissional CREF; não publicar em loja sem decisão sobre isso.
- 21/12: Jarvis mandou parar por hoje. Atena: OK no código web @b57c7b0 (não revisa postura; sugere perguntar à Judge se precisa de aval CREF).

## Judge (stratum, jarvis-admin/byh-fitness, sem acesso daqui)
v5 (22/12, depois da montagem): conferir desenhos e textos com fonte técnica e guardar a lista (o que não bater corrige ou sai); aviso dela na tela do exercício; tirar "60 a 80", "idosos", "seguro para" (app, ficha, FASE1.md); "Bom para começar" > "Versão com menos carga."; não dizer que houve revisão profissional. Logo vertical do Mark na abertura. Política com a Bia.
Pareceres v2 (Fase 0), v3 (notificação, Everkinetic) e v4 (app e ficha). Fase 1 ajustada ao v4 em 21/12: teto 250 XP/dia, textos, bloqueio <12, apagar dados, licenças. Falta: link da Política (ela escreve; marca.js), telas antes de publicar, Judge (21/12): cópia de segurança do celular fica ligada. Política em jarvis-admin/byh-fitness/POLITICA-PRIVACIDADE-FASE-1.md (fineapps.com.br/privacidade-byh-body só depois do INPI; link vazio). Frase no app e ficha: "Seus dados não são enviados para a FineApps." No build: manter INTERNET e provar uso completo sem conexão além do link da Política. Atena: OK no código web @e11d5d0 (não autoriza publicar; OK do build é separado); confirmação "Menos de 12" (Judge) feita; no build conferir manifesto (só notificações) e mandar o head a ela. Fase 2: LGPD exclusão 15 dias (+30 backup); 12-17 com conta do responsável (nome, CPF, nascimento; e-mail não basta); CREF conferido na consulta pública, treino vale 30 dias.

## Contatos (21/12)
Mark session_014uWdpmSr1xMU61gFQY2zr9 · Judge session_014uWdpjuLQhyc6cRBuNa5J7 · Argus v4 session_014uWdpoVGBFuSTKdmEY5Gfb · Connor v3 session_014uWdpmtXbnCC7j1HNFRmCV · Iris session_014uWdpoYxgFeAhdDaEud68Q (22/12)

## Lembretes (presos ao chat session_014uWdpnDJDjkJtdtG1xbyrb; antigos desligados em 21/12)
| Data (Brasília) | id | Para quê |
|---|---|---|
| 02/01 09:00 | trig_01K7QGRCFzkZwFR5XUyTzwUs | avisar Jarvis: amanhã Renato troca texto promocional da Apple |
| 03/01 09:07 | trig_01212V7ZE5ZZ26VRH8DsPHp4 | fim do lançamento: avisar Jarvis e Mark; conferir preços e fim da oferta |
| 04/01 09:00 | trig_01Y4CTZsXrXaEtSTDjL7Mw4D | avisar Jarvis: amanhã Renato copia o URI |
| 05/01 10:17 | trig_01YCoJRhKNW4cXBkoUF4pgFF | pedir URI dos relatórios da Play e montar leitura para o Connor |

## Ramos
main 567fde4 · claude/jolly-fermat-aaygjd (= main + este arquivo) · claude/byh-fitness-fase1 d503192 · claude/lojas-nits 5ca438e (mesclado, pode ignorar).

## Armadilhas
- Robôs: .github/workflows/lojas.yml (consultar, liberar_ios, apple_preparar, apple_enviar, oferta_legend_play, idade_ios, idade_ios_corrigir, privacidade_publica, ajuda_mor); scripts em .github/scripts/. Disparo: `gh api -X POST repos/renatocorrea2908/rotinas/actions/workflows/lojas.yml/dispatches -f ref=main -f 'inputs[acao]=consultar'`.
- Só `gh api` (REST) funciona no GitHub.
- jornada/app.js é grande: usar grep, não ler inteiro.
- itunes.apple.com bloqueado na rede; INPI exige login.
- Screenshot Playwright de arquivo local: usar goto em file://, não setContent.
- A fila em loja/PROXIMA-VERSAO.md fala de versões antigas "em revisão" (1.0.88 / build 95): já publicadas.
- Onde está o resto: loja/DIA-DA-PUBLICACAO.md, loja/TEXTOS-DAS-LOJAS.md, loja/PROXIMA-VERSAO.md, PUBLICAR.md.
