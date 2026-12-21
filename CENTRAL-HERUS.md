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
- 02/01 e 04/01: avisar Jarvis na véspera.
- 03/01: fim do preço de lançamento. Renato troca texto promocional da Apple (loja/DIA-DA-PUBLICACAO.md). Mark tira a linha de lançamento. Conferir preços de volta.
- 05/01: Renato copia o URI pubsite_prod_rev_ (Play Console > Gerenciar conta > Relatórios de apps do Google Play > Finanças > "Copiar o URI do Cloud Storage"). Montar leitura de vendas para o Connor (T256).
- Janeiro: atualização Android. AAB novo (android.yml, workflow_dispatch, input play_internal) > teste interno > produção. Junto: ficha Play com descrição curta aprovada pela Judge ("Cada hábito vira XP. Evolua seu herói rumo à Lenda. Sem conta e sem anúncios.") e textos F1/classe. Renato clica "Publicar alterações".
- Renato ainda deve: Vendor Number da Apple e inscrição no Small Business Program.
- Instagram: robô desligado (Facebook negou). Plano B com Mark/Stella (T255).

## Em andamento: Be Your Hero Fitness
Ramo claude/byh-fitness-fase1 @98d1645 (saiu da main antiga aa50d3a; atualizar antes do PR). Sem PR.
https://github.com/renatocorrea2908/rotinas/tree/claude/byh-fitness-fase1/fitness
- Pronto: engine.js (XP; `node fitness/engine.test.js`), data.js (30 exercícios), app.js/index.html (protótipo local), FASE1.md, logo/ (ícone icone-loja-1024.png Apple e -512.png Play, fonte .svg).
- Falta: imagens IA realista 8 corpos x 8 estágios (Mark); exercícios para 60–80; idade/consentimento (Judge); casca Capacitor; notificações, descanso, histórico.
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
- Judge (antes da decisão 5): 18+ no MVP; menor só com parecer novo. Conflita com a decisão 5: esperar novo parecer. FineApps controladora; professor autônomo controlador do que usa; vê treino, frequência, XP; peso, medidas e fotos só com liberação separada; consentimento específico; excluir conta no app; IA marcada como ilustrativa, sem nu e sem aparência de menor.
- Mark: ramo claude/mark-byh-fitness-ficha, documentacao/marketing/byh/FITNESS-NOME-VISUAL-FICHA-RASCUNHO.md. Contraproposta de preço (em pausa): aluno grátis + pago R$ 11,90; professor R$ 49,90 / 37,90 / 19,90 (0–4, 5–9, 10+ ativos). Checagem do nome em INPI e lojas é dele, manual.

## Fase 0 (T643): parecer da Judge v2 (21/12), resumo recebido
Texto que vale: stratum, adm/jarvis-admin:jarvis-admin/byh-fitness/PARECER-JUDGE-v2-FASE-0.md (sem acesso daqui). Substitui o "Judge (antes da decisão 5)" acima.
1. LGPD aprovado. Exclusão em até 15 dias (backups +30); resposta ao titular em até 15 dias.
2. Menores: mínimo 12. De 12 a 17 com conta própria do responsável vinculada; e-mail só não basta, conferir nome, CPF e nascimento do responsável. Fase 1 precisa de tela de faixa etária, guardada só no aparelho.
3. Professor: CREF exigido e conferido na consulta pública antes de liberar; treino vale 30 dias, depois renova.
4. Aviso aprovado com ajuste. Treino pronto não sai só com aviso: profissional com CREF revisa e assina, ou Fase 1 só com biblioteca e treino montado pelo usuário. Renato escolhe (via Jarvis). Não construir treino pronto nem "treino do dia" antes. O protótipo em claude/byh-fitness-fase1 já tem treino pronto: não publicar.
5. Imagem IA aprovada com regras. Menor não escolhe corpo no avatar.
Renato: card 555 = B (sem treino pronto nem treino do dia). Cotação CREF segue só como pesquisa. T643 falta só nome/logo com Mark (INPI e lojas); Mark (21/12): CONFLITO nas duas lojas: app "Be your Hero" (REVOO, com.revoo.beyourhero; id6502164620), saúde e fitness, professor-aluno. INPI não verificado (Renato consulta). Nome do app de treino (Renato, card 556): BYH Body, provisório até o INPI (card 557); logo A continua; sem registro nas lojas nem appId definitivo até consulta limpa. T644 não espera: nome, appId (provisório) e textos de marca só em fitness/marca.js; nada nas lojas; sem custo novo de IA/serviço pago sem pedir ao Jarvis. 21/12: 64 exercícios, silhuetas, descanso, histórico prontos. Falta imagens, ilustrações, build Capacitor, notificação. Previsão T644: 15/01, aceita (nome até 04/01, imagens até 06/01). 21/12: orçamento de imagens enviado ao Jarvis (teto R$ 500, IA paga só com ok do Renato; exercícios sem custo, Everkinetic CC BY-SA 4.0); notificação: parecer pedido à Judge e ao Mark. 23:12: preço oficial OpenAI bloqueado aqui (Jarvis tenta); enxuta 16 imagens, teto R$ 100; amostra em loja/byh-fitness/amostra-silhuetas.png; cobertura Everkinetic não confirmada; CC BY-SA com a Judge. Silhuetas até a decisão; melhoradas (amostra-estagios.png).
- Parecer v3 Judge (PARECER-JUDGE-v3-FASE-1.md): notificação aprovada (remover SCHEDULE_EXACT_ALARM; desligada até o usuário ligar; 12-17 só 8h-21h com "Combine os horários com seu responsável."; texto "Está na hora do treino que você planejou."). Everkinetic aprovado (só github.com/everkinetic/data, guardar commit e LICENSE.md, crédito em Ajuda e no exercício, página pública dos arquivos). Judge quer ver telas e a página antes de publicar.
- Bloqueio 21/12: add_repo everkinetic/data negado pelo modo automático; não contornar; Jarvis avisado.
- Jarvis (21/12): não mudar nada no repo; BYH Body privado, se o Renato quiser, em repo próprio (não criar agora). Desenhos: informar custo de desenho próprio antes de usar Everkinetic (R$ 0, cerca de 1 h minha). Lembrete implementado e enviado à Judge e à Atena.
- Renato não aprovou gasto com imagens: o Pax gera 64 (mesa/PONTE-PAX-JARVIS.md item 101, stratum), piloto a2 23/12 18h, resto 30/12, em fitness/img/corpos/a1-1..b4-8.png 1024x1536. App pronto para usá-las (silhueta de reserva; WebP via fitness/empacotar.py). Judge: emagrecer nunca é prêmio; evolução só ombro, braço, perna, postura.
- Ficha BYH Body (Mark): claude/mark-byh-fitness-ficha, documentacao/marketing/byh/BYH-BODY-FICHA-FASE-1-RASCUNHO.md; falta Judge. No build: decidir allowBackup/iCloud antes de a ficha falar em backup. Sequência: até 3 dias de descanso não quebram (parecer 2.9, citado pelo Mark).
- Revisora de segurança do BYH Body: Atena session_014uWdpmgYXbEpnSEd1FXATY (mandar ramo e head).
- 21/12: repo público avaliado para o Jarvis, nada mudado: Pages (raiz) exige público no plano grátis; Actions ~485 de 2.000 min se privado; nenhum segredo achado; e-mail @gmail em 6 registros de commit.
Jarvis (21/12): seguir Fase 1; feito em claude/byh-fitness-fase1 (idade local, aviso com aceite e Ajuda, treino montado pelo usuário, sem treino pronto). Confirmar texto final do aviso e se 12–17 usa a Fase 1 sem responsável.
Cotações (não confirmadas): loja/byh-fitness/COTACOES-v1.md no ramo claude/byh-fitness-fase1 (T647).

## Contatos (21/12)
Mark session_014uWdpmSr1xMU61gFQY2zr9 · Judge session_014uWdpjuLQhyc6cRBuNa5J7 · Argus v4 session_014uWdpoVGBFuSTKdmEY5Gfb · Connor v3 session_014uWdpmtXbnCC7j1HNFRmCV

## Lembretes (presos ao chat session_014uWdpnDJDjkJtdtG1xbyrb; antigos desligados em 21/12)
| Data (Brasília) | id | Para quê |
|---|---|---|
| 02/01 09:00 | trig_01K7QGRCFzkZwFR5XUyTzwUs | avisar Jarvis: amanhã Renato troca texto promocional da Apple |
| 03/01 09:07 | trig_01212V7ZE5ZZ26VRH8DsPHp4 | fim do lançamento: avisar Jarvis e Mark; conferir preços e fim da oferta |
| 04/01 09:00 | trig_01Y4CTZsXrXaEtSTDjL7Mw4D | avisar Jarvis: amanhã Renato copia o URI |
| 05/01 10:17 | trig_01YCoJRhKNW4cXBkoUF4pgFF | pedir URI dos relatórios da Play e montar leitura para o Connor |

## Ramos
main 567fde4 · claude/jolly-fermat-aaygjd (= main + este arquivo) · claude/byh-fitness-fase1 98d1645 · claude/lojas-nits 5ca438e (mesclado, pode ignorar).

## Armadilhas
- Robôs: .github/workflows/lojas.yml (consultar, liberar_ios, apple_preparar, apple_enviar, oferta_legend_play, idade_ios, idade_ios_corrigir, privacidade_publica, ajuda_mor); scripts em .github/scripts/. Disparo: `gh api -X POST repos/renatocorrea2908/rotinas/actions/workflows/lojas.yml/dispatches -f ref=main -f 'inputs[acao]=consultar'`.
- Só `gh api` (REST) funciona no GitHub.
- jornada/app.js é grande: usar grep, não ler inteiro.
- itunes.apple.com bloqueado na rede; INPI exige login.
- Screenshot Playwright de arquivo local: usar goto em file://, não setContent.
- A fila em loja/PROXIMA-VERSAO.md fala de versões antigas "em revisão" (1.0.88 / build 95): já publicadas.
- Onde está o resto: loja/DIA-DA-PUBLICACAO.md, loja/TEXTOS-DAS-LOJAS.md, loja/PROXIMA-VERSAO.md, PUBLICAR.md.
