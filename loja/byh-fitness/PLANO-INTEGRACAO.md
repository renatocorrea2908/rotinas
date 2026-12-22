# BYH Fitness — plano de integração do visual novo

Base: demonstração (artifact ff22ec35, versão 1797974870-dc16). **Só começar com o sim do Renato no card 597.**

## Arquivos (fitness/)
| Ação | Arquivo | Observação |
|---|---|---|
| Trocar | app.js, style.css, index.html | da demonstração |
| Novo | jogo.js, fontes.css, fontes/*.woff2, texto da licença OFL | fontes Barlow no próprio app |
| Novo | img/ex/ (150 fotos), img/corpos/ (8), logo/ novo | cerca de 2,2 MB em arquivos, não em texto dentro de .js |
| Sai | desenhos.js, 64 PNGs antigos de corpos | substituídos pelas fotos |
| Conferir | data.js, engine.js, marca.js | comparar antes; manter os textos de segurança e fontes da Judge |
| Ajustar | empacotar.py, engine.test.js, teste-emulador.js | novas telas; teste de jogo.js |

## Ajustes no app.js da demonstração
1. Tirar o histórico inventado (EXEMPLO); começa vazio.
2. Chave de armazenamento volta a `byhf.v1`; dado antigo abre com os campos novos vazios (testar).
3. Fotos por caminho de arquivo (sem `window.FOTOS`).
4. Exercício sem fonte lida (lista final 30/12) não entra; fotos a refazer só entram refeitas.
5. index.html sem as linhas só da demonstração (título e descrição).
6. Aba Caminho: incluir o aviso "Imagens ilustrativas geradas por IA." (Judge v6, item 9.2, informado pelo Mark).

## Política de segurança
`default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self'; font-src 'self'`
Única mudança: `font-src 'self'`. Sem `data:`, sem endereço externo.

## Provas antes de entregar
- Rede: teste-emulador.js já falha se houver pedido fora de `localhost`, erro de tela ou bloqueio da política. Manter e passar por todas as telas novas.
- Permissões: sem biblioteca nova e sem vibração. Comparar `permissoes.txt` do APK com o do último build verde; qualquer linha nova = parar. Continua sem alarme exato.
- iPhone: compila e abre no simulador; conferir a foto da tela.
- Testes locais (motor, telas, política, apagar dados, lembrete) antes de um único push e um run, com OK da Atena no commit exato.

## Depende de
Sim do Renato (card 597); fotos de IA só entram no repositório público com esse sim; Judge (textos e fontes).

## Mudanças de 22/12 (Renato, confirmado pelo Jarvis)
- Nome: **Be Your Hero Fitness** (marca.js, título, lembrete, política, ficha e logo com nome). Identificador não muda.
- Idade: **só 18 anos ou mais**. Abertura com a declaração "Tenho 18 anos ou mais"; sai a escolha de faixa e tudo de menor (figura neutra, horário do lembrete, textos de responsável, bloqueio de menor de 12, `menorDe12` no marca.js). Dado antigo de 12 a 17 volta para a abertura (testar).
- Antes da loja: conferir cada linha da ficha v3 do Mark no app final (inclusive teto diário de 250 XP) e avisar o Mark.

## Peso e meta fora da cópia de segurança (iPhone e Android)
Na demonstração 1797977991-7463 são `perfil.meta` e `perfil.alvo` (peso desejado). Conferir na versão aprovada se há outros dados de corpo.
- Hoje tudo fica no `localStorage`, que entra inteiro na cópia do aparelho. Não dá para excluir só dois campos dele.
- Solução: os campos de corpo saem do `localStorage` e vão para um arquivo à parte, por um plugin próprio mínimo (sem biblioteca de terceiros).
  - Android: gravar em `getNoBackupFilesDir()` (fica fora da cópia automática e da transferência entre aparelhos).
  - iPhone: gravar em Application Support com `isExcludedFromBackup = true`, reaplicado após cada gravação. A Apple trata como orientação ao sistema, não garantia; o texto da política não deve prometer mais que isso.
- "Apagar meus dados" apaga também o arquivo. Aparelho restaurado abre sem meta e pede de novo.
- Teste: emulador (arquivo na pasta certa; `localStorage` sem os campos) e simulador (atributo ligado).
- O resto da cópia de segurança continua ligado (Judge).

## Ordem no dia do sim
1. Trazer a demonstração aprovada. 2. Nome e 18+. 3. Fotos (só com sim explícito e termos do Gamma). 4. Plugin de peso e meta. 5. Testes locais. 6. OK da Atena no commit. 7. Um run (Android e iPhone).

### Judge (22/12): plano aprovado, texto já na política
- Ficam fora da cópia só os dois pesos (hoje e desejado, `perfil.alvo`). A forma final (`perfil.meta`) pode ficar.
- Para liberar o texto, mandar à Judge: 1) teste de cópia e restauração no Android e no iPhone (e passagem direta entre Androids): os pesos não voltam; 2) pesos não aparecem em histórico, rascunho nem registro de erro; 3) restaurado sem pesos, o app abre normal; 4) trocar "Fica só neste aparelho" (se existir) por "Não é enviado para a FineApps."
