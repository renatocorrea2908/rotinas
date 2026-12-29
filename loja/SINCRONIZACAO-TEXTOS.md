# Textos propostos para a sincronização — AGUARDAM APROVAÇÃO (Judge e Renato)

Nada daqui foi publicado. A tela de consentimento está escrita no código do ramo, como proposta.

## 1. Tela de consentimento (no app)
**Sincronizar com outro app**
É opcional e está desligado. Se você ativar:
- **Sai do aparelho:** o nome do herói, nível, XP, ouro e sequência; seus hábitos (nome, área, dias) e as marcações (dia, hora e XP); o fuso horário, a versão do app e o sistema do aparelho (Android ou iPhone).
- **Não sai:** diário, humor, anotações, missões, épicos, prêmios e compras.
- **Vai para:** um servidor da FineApps, na Cloudflare, que pode ficar fora do Brasil.
- **Quem lê:** só quem tiver o código de pareamento que você copiar.
- Sem conta, sem e-mail. Você pode desligar e apagar quando quiser.

Botões: "Ativar sincronização" / "Agora não"

## 2. Frase em Configurações → Seus dados
Hoje: "Ficam salvos neste aparelho. Faça backup de vez em quando."
Proposta: "Ficam salvos neste aparelho. Só saem se você exportar ou ligar a sincronização." (ainda não alterada no código)

## 3. Política de privacidade (trecho a acrescentar em fineapps.com.br/privacidade-be-your-hero)
**Sincronização com outro app (opcional)**
Por padrão, o Be Your Hero não envia seus dados à FineApps. Se você ligar a sincronização, enviamos a um servidor nosso: o nome do herói, nível, forma, XP, ouro e sequência; o nome, a área e os dias de cada hábito; e as marcações, com data, hora e XP. Também seguem o fuso horário, a versão do app e o sistema do aparelho. Não enviamos diário, humor, anotações, missões, épicos, prêmios, compras, e-mail, localização ou identificador de publicidade.
Finalidade: levar seus hábitos ao app que você escolher. Base legal: seu consentimento, que você pode retirar a qualquer momento desligando a sincronização.
Operador: Cloudflare, Inc. Os dados podem ser armazenados fora do Brasil.
Acesso: quem tiver o código de pareamento consegue ler os dados. Guarde-o como uma senha. Gerar um novo código invalida o anterior.
Exclusão: "Apagar meus dados sincronizados" remove do servidor tudo o que está ligado ao seu código; "Apagar tudo e recomeçar" faz o mesmo. Desligar para o envio, mas não apaga. Apagamos sozinhos os dados sem uso há 12 meses e o histórico de eventos com mais de 90 dias (ou antes, se passar de 1 MB). Cópias de recuperação do provedor expiram em até 30 dias.
Proteção: o envio é cifrado (HTTPS) e os códigos são guardados só como resumo criptográfico. Para limitar abusos, guardamos por até 2 horas um resumo do endereço IP, feito com uma chave secreta (nas cópias de recuperação do provedor, até 30 dias).

## 4. Google Play — Segurança dos dados (quando for publicar)
- O app coleta dados: **Sim**. Compartilha com terceiros: **Não** (Cloudflare é operador).
- **Informações pessoais → Nome** (nome do herói): coleta opcional, finalidade "Funcionalidade do app".
- **Atividade no app → Outro conteúdo gerado pelo usuário** (hábitos, marcações, progresso): coleta opcional, "Funcionalidade do app".
- Criptografado em trânsito: **Sim**. O usuário pode pedir exclusão: **Sim** (no próprio app).

## 5. App Store — Rótulo de privacidade (quando for publicar)
- Dados coletados: **Nome** e **Outro conteúdo do usuário**; finalidade "Funcionalidade do app"; **não** usados para rastreamento.
- **Vinculados ao usuário:** sim, por cautela (ficam agrupados pelo código e incluem o nome do herói). Judge decide.

## 6. Ficha das lojas
Acrescentar onde hoje diz que os dados ficam no aparelho: "Seus dados ficam no aparelho. A sincronização com outro app é opcional e vem desligada."
Posts e fichas com "Sem coleta de dados" precisam mudar antes da versão pública (Mark).

## 7. Trocas exatas nas fichas (`loja/TEXTOS-DAS-LOJAS.md`), só na versão pública com sincronização
**Comum, linha "Coleta de dados"**
Hoje: "Nenhuma. (...) Apple: Dados não coletados."
Proposta: "Só com a sincronização ligada (opcional, desligada por padrão): nome do herói, hábitos, marcações e progresso, para a função do app. Sem rastreamento, sem anúncios. Ver seções 4 e 5 deste arquivo."

**Descrição completa (Google Play e App Store)**
Hoje: "Sem conta, sem anúncios, sem rastreamento. Seus dados ficam no seu aparelho (e na cópia de segurança do próprio celular, se ela estiver ligada) e tudo funciona offline."
Proposta: "Sem conta, sem anúncios, sem rastreamento. Seus dados ficam no seu aparelho (e na cópia de segurança do próprio celular, se ela estiver ligada) e o app funciona offline. A sincronização com outro app é opcional e vem desligada."

**Notas para a revisão da Apple**
Hoje: "All data stays on device; no network access is needed."
Proposta: "Data stays on device by default and no network access is needed. An optional sync, off by default, can be enabled in Settings: after an on-screen consent, the hero name, habits, completions and progress are sent to our server (FineApps, on Cloudflare) so another app can read them with a pairing code. The user can delete the synced data in Settings."

## 8. Outros lugares que dizem que nada é coletado
- Site `fineapps.com.br/privacidade-be-your-hero` (trecho da seção 3; a frase atual da página não foi conferida daqui).
- Play "Segurança dos dados" e Apple "Privacidade do app" (seções 4 e 5).
- Posts com "Sem coleta de dados" (Mark).

## Pontos para a Judge
- Nome de hábito é texto livre: pode revelar saúde ou religião (dado sensível). O consentimento acima basta?
- Menores de idade: a sincronização deve pedir algo a mais?
- Transferência internacional (Cloudflare sem banco no Brasil).
- Prazo das cópias de recuperação passou de 7 para 30 dias (troca do banco em 28/12): a Judge lê antes da versão pública.
