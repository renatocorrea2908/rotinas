# BYH Fitness — Fase 1 (T644): status

Código: pasta `fitness/`, ramo `claude/byh-fitness-fase1` (partiu da main). Sem biblioteca de terceiros, sem conta, sem coleta.

**Pronto (21/12):** motor de XP por esforço e sequência (com teste), 74 exercícios (10 deles são exercícios leves, com cadeira, parede ou apoio) com desenho próprio em 2 posições (`desenhos.js`), treino montado pelo usuário, tela de faixa etária (só no aparelho; menor de 12 não entra; menor de 18 não escolhe corpo), aviso CREF com aceite e em Ajuda, telas Treino, Exercícios, Evolução e Ajuda. Sem treino pronto nem "treino do dia" (Renato, card 555 B). Menor de 18 vê silhueta neutra. Teste local ok (`node fitness/engine.test.js`; navegação conferida no navegador).
**Regra de XP:** por série feita (leve 5, médio 8, pesado 12) + 20 por treino completo; sequência conta dias de treino; até 3 dias seguidos de descanso não quebram (Judge 2.9), bônus de 1% por dia, teto 30%. Nível: 50×(L−1)×L. Corpo evolui em 8 estágios (níveis 1, 5, 10, 15, 20, 30, 40, 50).

**Falta (ordem):**
1. Imagens dos 8 corpos x 8 estágios: o Pax gera (sem custo; piloto a2 em 23/12, resto até 30/12). Colocar em `fitness/img/corpos/a1-1.png` … `b4-8.png` (1024×1536); o app já usa, com silhueta de reserva. `python3 fitness/empacotar.py` gera `www/` com WebP.
2. Ilustração de cada exercício (biblioteca já com 74).
3. Textos da Judge (itens 2.6 e 4) aplicados. Fase 2: anti-abuso de XP em treino montado pelo usuário.
4. Casca iOS/Android (Capacitor, como o BYH). Nome "BYH Fitness" (card 565); nome, appId e textos de marca em `marca.js`; nada registrado nas lojas. Logo: opção A (escudo com halter). Ícone de loja sem texto pronto em `fitness/logo/icone-loja-1024.png` (Apple, sem transparência) e `icone-loja-512.png` (Play); fonte `icone-loja.svg`.
5. Lembrete de treino: tela pronta, desligada por padrão (Judge v3). No build: instalar @capacitor/local-notifications 8.3.1 e, no AndroidManifest do app, `<uses-permission android:name="android.permission.SCHEDULE_EXACT_ALARM" tools:node="remove" />`; conferir no manifesto final. Cópia de segurança do celular fica ligada (Judge, 21/12). No build: testar a CSP no aparelho; manter a permissão INTERNET e provar, num uso completo do app gerado, que não há conexão além do link da Política (Judge, 21/12). Teto de 250 XP por dia. Link da Política em `marca.js` (conferir a página no ar antes da loja). Regras da Judge sobre o nome: inteiro, com logo e "por FineApps"; sem explicar a sigla; sem "saúde", "health" ou "bem-estar"; identificador sem "byh". Descanso entre séries e histórico prontos.
Meta Fase 1: até 29/01.

## 22/12: telas novas integradas (só lógica)
Nome Be Your Hero Fitness, só 18+, personagem com meta, gráficos e prêmios, do jeito da demonstração. Imagem neutra (`img/neutra.svg`) no lugar de fotos e personagens até o sim do Renato e a licença. Peso de hoje e desejado num arquivo fora da cópia de segurança (plugin próprio "Pesos"). Ainda não montado em Android nem iPhone.
