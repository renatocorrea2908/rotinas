# Textos da sincronização — versão pública (parecer da Judge de 29/12 aplicado; falta ela ler a diferença)

Nada daqui foi publicado.

## 1. Tela de consentimento (no app: `syncConsentir` em `jornada/app.js`)
Texto da parte C do parecer, com três caixas que nascem desmarcadas. "Ativar sincronização" só funciona com as três.
Linha "Para desistir" e a terceira caixa ("guardados nos Estados Unidos") seguem o parecer da diferença 9abb987..c5bc956.
Versão do texto: `SYNC.CONSENTIMENTO` (2026-12-30.2). Novo em 30/12: a conta que o outro app não ler em 48 horas é apagada (tela e política). Mudou o texto, mude a data: o app para de enviar e pergunta de novo. O servidor guarda versão e data em cada conta; apagar a conta apaga também.

## 2. Frase em Configurações → Seus dados (já no código)
"Ficam salvos neste aparelho. Só saem se você exportar, ligar a sincronização ou usar a cópia de segurança do próprio aparelho."

## 3. Política de privacidade (fineapps.com.br/privacidade-be-your-hero; a página não está neste repositório)
Trocas:
- **Resumo e descrição:** "O Be Your Hero não vende seus dados nem mostra anúncios. O que você registra fica no seu aparelho. Só enviamos dados a um servidor nosso se você ligar a sincronização, que é opcional."
- **Item 2, fim:** "Não existe conta nem login. Sem a sincronização, a FineApps não recebe nem acessa essas informações."
- **Item 4:** depois de "bibliotecas de terceiros que enviem dados", trocar por "e funciona sem internet. Os serviços externos são o sistema de compras da loja, se você comprar o Legend, e a Cloudflare, se você ligar a sincronização."
- **Item 6:** "A sincronização é só para maiores de 18 anos. Sem ela, o aplicativo não envia dados de ninguém, inclusive de menores."
- **Item 7, acrescentar:** "Se a sincronização estiver ligada, apague os dados do servidor antes de desinstalar. Desinstalar não os apaga na hora: eles são eliminados 12 meses depois do último envio."
- **Data de vigência:** o dia em que a versão com sincronização sair.

Seção nova:

**Sincronização com outro app (opcional)**
Por padrão, o Be Your Hero não envia seus dados à FineApps. Se você ligar a sincronização, enviamos a um servidor nosso: o nome, o nível, a forma, o XP, o ouro e a sequência do herói; todos os seus hábitos (nome, área, dias e datas), inclusive os arquivados; todas as marcações, desde o início (dia, hora e XP); o fuso horário, a versão do app e o sistema do aparelho. Não enviamos diário, humor, anotações, missões, épicos, prêmios, compras, e-mail, localização ou identificador de publicidade.
Finalidade: levar seus hábitos ao app que você escolher. Base legal: seu consentimento específico, inclusive para dados sensíveis e para o armazenamento fora do Brasil. Para retirá-lo, use "Desligar e apagar do servidor".
Operador: Cloudflare, Inc. Seus hábitos ficam nos Estados Unidos. Os códigos, em forma de resumo, e o registro do consentimento também ficam fora do Brasil.
Acesso: quem tiver o código de pareamento consegue ler os dados. A FineApps e a Cloudflare têm acesso técnico e só o usam para manter o serviço. Guarde o código como uma senha. Gerar um novo código invalida o anterior. O outro app segue as regras dele: apagar aqui não apaga o que ele já copiou.
Exclusão: "Desligar e apagar do servidor", "Apagar meus dados sincronizados" ou "Apagar tudo e recomeçar" removem do servidor tudo o que está ligado ao seu código. "Só desligar" para o envio, mas não apaga. Apagamos sozinhos os dados 12 meses depois do último envio do app. Se o outro app não ler os dados nenhuma vez nas 48 horas depois que você liga a sincronização pela primeira vez, apagamos tudo em seguida. A conta que nunca enviou dados é apagada em até 7 dias. O histórico de eventos, que pode incluir hábitos já apagados ou renomeados, é eliminado em cerca de 90 dias (ou antes, se passar de 1 MB). Cópias de recuperação do provedor expiram em até 30 dias.
Guardamos a versão e a data do seu consentimento enquanto os dados existirem.
Proteção: o envio é cifrado (HTTPS) e os códigos são guardados só como resumo criptográfico. Para limitar abusos, guardamos por até 2 horas um resumo do endereço IP, feito com uma chave secreta (nas cópias de recuperação do provedor, até 30 dias). Fazemos isso com base no legítimo interesse de proteger o serviço. Como em qualquer conexão, a Cloudflare recebe o endereço IP do aparelho para entregar os dados.
Para exercer seus direitos: privacidade@fineapps.com.br. Como não há conta, só o próprio app consegue localizar e apagar os dados do servidor. Não envie o código de pareamento por e-mail.

## 4. Google Play — Segurança dos dados (proposta; conferir as definições na tela e mandar à Judge antes de enviar)
- Coleta: **Sim**. Compartilha com terceiros: **Não** (Cloudflare é operador).
- Nome, Outro conteúdo gerado pelo usuário, Informações de condicionamento físico e IDs do usuário, **todos opcionais**, "Funcionalidade do app".
- Criptografado em trânsito: **Sim**. O usuário pode pedir exclusão: **Sim** (no próprio app).

## 5. App Store — Privacidade do app
- **Nome**, **Outro conteúdo do usuário**, **Condicionamento físico** (Fitness) e **ID do usuário**.
- Finalidade "Funcionalidade do app"; vinculados ao usuário: sim; sem rastreamento.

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
Proposta: "Data stays on device by default and no network access is needed. An optional sync, off by default, can be enabled in Settings: for users aged 18 or over, after an on-screen consent, the hero name, habits, completions and progress are sent to our server (FineApps, on Cloudflare) so another app can read them with a pairing code. The user can delete the synced data in Settings."

## 8. Outros lugares que dizem que nada é coletado
- Site `fineapps.com.br/privacidade-be-your-hero` (seção 3).
- Play "Segurança dos dados" e Apple "Privacidade do app" (seções 4 e 5).
- Posts com "Sem coleta de dados" (Mark).

## Ordem para abrir
Política no ar e formulários das lojas prontos antes de a versão ficar disponível. Não divulgar o recurso nas fichas enquanto houver poucas vagas. Falta o relatório de impacto (a Judge escreve).
