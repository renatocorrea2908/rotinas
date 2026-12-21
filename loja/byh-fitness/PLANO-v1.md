# Be Your Hero Fitness — análise, plano e perguntas (v1, 21/12/2026)

Só análise. Nenhum código. Base: leitura do app atual (jornada/app.js, data.js, art/, loja/PROXIMA-VERSAO.md).

## (a) Análise

**Como o BYH é hoje (fato conferido no código)**
- Tudo fica no aparelho (localStorage). Sem conta, sem servidor, sem anúncio, sem SDK de terceiros. Lojas dizem "Sem coleta de dados".
- XP, nível, 6 áreas (Saúde é uma), hábitos, missões, chefão semanal, ouro, forma do herói por tier. Tudo calculado a partir do histórico.
- Imagens: 240 arquivos (37 MB), 30 combinações raça+classe, desenhadas (fantasia). Não são fotos.
- Compra única Legend (R$ 49,90) via loja. Empacotado com Capacitor (iOS e Android).

**O que reaproveita**
- Motor de XP, nível, sequência (streak), chefão, ouro, conquistas, avisos, compras, empacotamento iOS/Android, robôs de publicação.
- Área Saúde vira o centro; hábito vira "exercício/treino".

**O que é novo (e pesado)**
1. Conta e servidor: login, alunos, professores, turmas. Hoje não existe nada disso.
2. Catálogo de exercícios e montador de treino (professor).
3. Ranking e feed (da turma e geral): conteúdo de usuário.
4. Moderação: denunciar, bloquear, filtrar, remover.
5. Painel do professor: ver alunos, treino de cada um, motivar.
6. Imagens de corpos reais, todo o espectro.

**Riscos**
- **Posicionamento quebra.** "Sem conta e sem coleta de dados" deixa de valer. Fichas das lojas, site e posts mudam. Pela regra da Judge (03/12), tudo passa por Judge e Mark antes.
- **LGPD, dado de saúde.** Peso, treino, corpo e frequência são dado pessoal sensível (art. 11). Exige consentimento específico, exclusão de conta e dos dados, e prazo de resposta ao titular.
- **Professor x dados do aluno.** Aluno precisa aceitar o vínculo, ver o que o professor enxerga e poder sair a qualquer hora. Definir quem responde pelo dado (FineApps e/ou professor). Judge decide.
- **Menores.** Academia tem adolescente. Feed com menor exige regra própria (ECA Digital/LGPD art. 14). Judge confirmar o que vale hoje.
- **Imagem de corpo.** Foto real exige contrato de cessão de imagem por pessoa, com uso, prazo e retirada. Corpo nu ou quase nu e menor: proibido. Alternativa: imagem gerada por IA realista (sem pessoa real), mas aí "pessoas reais" muda de sentido.
- **Imagem corporal e saúde mental.** Ranking e feed de corpo podem estimular comparação, dieta extrema, transtorno alimentar. Evitar ranking por peso/medida; ranking só por esforço (treinos, XP).
- **Regras da Apple e Google.** Conteúdo de usuário exige filtro, denúncia, bloqueio e contato (Apple 1.2). Login social exige Entrar com Apple (4.8). Excluir conta dentro do app (5.1.1). Google pede o mesmo para conta.
- **Treino prescrito.** Quem prescreve é o professor, não o app. Texto claro: o app não substitui profissional (CREF/médico). Judge revisa.
- **Custo.** Servidor, armazenamento de imagem/vídeo e moderação passam a custar todo mês. Hoje o custo é zero.

## (b) Plano em fases

Esforço = dias de trabalho meus (agente), faixa otimista–pessimista. Não inclui espera de Renato, Judge, Apple e Google.

| Fase | O que entrega | Esforço | Depende de |
|---|---|---|---|
| 0. Decisões | Respostas da seção (c); Judge fecha LGPD, menores e papel do professor; Mark fecha nome e ficha | 2–4 dias (mais espera) | Renato, Judge, Mark |
| 1. MVP aluno solo | App Fitness separado: catálogo de exercícios, treino do dia, XP e evolução em fitness, imagens novas. Sem conta, no aparelho, como hoje | 10–18 dias | Fase 0, imagens prontas |
| 2. Conta + professor + turma | Login (Apple, Google, e-mail), professor cria turma e convida aluno, monta treino, vê alunos, ranking e feed só da turma, moderação básica, excluir conta | 20–35 dias | Fase 1, servidor escolhido, Judge aprovou texto de privacidade |
| 3. Feed geral opcional | Aluno escolhe entrar; denúncia, bloqueio, filtro, fila de moderação | 10–18 dias | Fase 2, regra de moderação (quem modera) |
| 4. Lojas | Fichas, privacidade, classificação etária, revisão Apple/Google | 5–8 dias (mais 1–3 semanas de revisão) | Cada fase |

**MVP que vale mostrar primeiro:** Fases 1 e 2 sem o feed geral. Prova a ideia principal (professor + turma) com o menor risco. Feed geral é a fase mais arriscada: fica por último.

**Dependências críticas:** imagens (maior prazo, fora do código), servidor/conta (decisão de custo, do Renato), parecer da Judge (bloqueia a Fase 2).

## (c) Perguntas para o Renato decidir

1. **App novo ou dentro do BYH?** Recomendo **app novo** (Be Your Hero Fitness). O BYH atual mantém "sem conta, sem coleta" e não é afetado; o Fitness nasce com conta.
2. **"Pessoas reais": foto de pessoa de verdade ou imagem gerada por IA realista?** Recomendo **IA realista no MVP**: sem contrato de imagem, sem prazo, e cobre todo o espectro de corpo. Foto real entra depois, se valer o custo.
3. **Se foto real: quem fornece e com que contrato?** Recomendo banco de imagem licenciado ou modelos contratados, com cessão escrita assinada. Nunca foto tirada de aluno.
4. **Quem paga?** (a) aluno compra Legend; (b) professor paga assinatura por número de alunos; (c) os dois. Recomendo **professor paga assinatura, aluno grátis com a Legend opcional**. Decisão é só do Renato.
5. **Menor de idade entra?** Recomendo **18+ no MVP**. Menor só depois de parecer da Judge, com autorização do responsável.
6. **Ranking mede o quê?** Recomendo **só esforço** (treinos feitos, sequência, XP). Nunca peso, medida ou foto de corpo.
7. **Aluno posta foto no feed?** Recomendo **não no MVP**: só conquistas e texto curto automáticos. Foto de usuário é o maior risco de moderação.
8. **Quem modera o feed geral?** Recomendo **filtro automático + denúncia + um moderador humano seu ou da equipe**. Sem isso a Apple pode recusar.
9. **O que o professor enxerga do aluno?** Recomendo **só treino, frequência e XP**. Peso e medidas só se o aluno liberar em separado.
10. **Aluno pode ter mais de um professor?** Recomendo **um professor por vez** no MVP.
11. **Professor sem aluno (autônomo) ou academia com vários professores?** Recomendo **professor autônomo primeiro**. Conta de academia (vários professores) depois.
12. **Onde guardar os dados?** Recomendo **Supabase (já usamos na FineApps)**, projeto novo e separado, região Brasil se disponível. Custo mensal passa a existir; faixa a confirmar antes de contratar.
13. **Nome e visual do herói no Fitness.** O herói de fantasia continua (raça/classe) ou vira avatar de corpo real? Recomendo **manter o herói e mostrar a pessoa real na evolução física** (antes/depois opcional do próprio aluno, privado). Mark opina.
14. **Biblioteca de exercícios: criar ou comprar licença?** Recomendo **começar com lista própria curta (60–80 exercícios, texto + ilustração)**; vídeo licenciado depois.
15. **Meta de data.** Sem pressa de prazo, recomendo **Fase 1 em janeiro/fevereiro**, depois de fechar a atualização Android do BYH.

## Próximo passo
Renato responde (c). Em paralelo, com ok do Jarvis, levo à Judge os itens de LGPD, menores e papel do professor, e ao Mark nome e ficha. Nada é construído antes disso.
