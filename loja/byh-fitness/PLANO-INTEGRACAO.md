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
