# Be Your Hero — fila para a próxima versão do app

Itens que NÃO entram nas versões em revisão (Android 1.0.88, iOS build 95). Aplicar no próximo build.

1. ✅ FEITO 23/11 no branch (jornada/privacidade.html só redireciona para o site; o app já linkava o site em Configurações) — aguarda merge (item 149). **Privacidade dentro do app** (pedido do Judge, 19/11/2026): `jornada/privacidade.html` (10/11) está desatualizada em relação ao site
   (https://fineapps.com.br/privacidade-be-your-hero — "Vigente desde 13 de novembro de 2026 · Versão 2"). Faltam:
   (a) "Quem somos" com FineApps Sistemas Ltda., CNPJ e Jundiaí/SP (LGPD art. 9º, III);
   (b) cópia automática do aparelho no iCloud / conta Google.
   Fazer (Judge confirmou): copiar o texto do site palavra por palavra, ou trocar a página por um link para o site.
2. **Textos da ficha da Google Play**: aplicar a frase nova da classe ("raça Humano com a classe que você escolher no início") — responsabilidade do Mark.

3. ✅ FEITO 23/11 no branch (ok do Renato, item 148). **Renomear "Avisos inteligentes" para "Avisos personalizados"** no app (tela Legend, PREM_MOTIVO.aviso), para bater com a ficha do Mark (F2).
4. **Fichas das lojas (Mark)**: F1 (dados no aparelho + cópia de segurança do celular), F2, F3 (palavras-chave Apple) entram na próxima versão; na Apple descrição e palavras-chave só mudam com versão nova.
5. ✅ FEITO 23/11 no branch (ok do Renato, item 148): link "Siga no Instagram: @beyourhero.official" em Configurações, abaixo da política. **Instagram @beyourhero.official** (conta criada pelo Renato em 23/11): se for colocar link "Siga" no app (ex.: Configurações), é texto ao cliente/decisão de produto → precisa do ok do Renato antes. Página de suporte é da Bia (site).
6. **Robô "enviar para revisão" da Apple pela API** (pedido do Jarvis, 25/11): montar junto com a próxima versão, no molde do apple-enviar-revisao do Travis (criar versão, anexar build, "O que há de novo", submeter), com revisão independente. Já existem: TestFlight automático, teste interno da Play (play_internal) e workflow "Lojas - consultar ou liberar".

Suporte (item 121, 22/11): canal de suporte dos apps = **contato@fineapps.com.br**. suporte@fineapps.com.br NÃO existe. URL de suporte continua https://fineapps.com.br/suporte. App conferido em 22/11: nenhuma menção a suporte@ (só contato@). Fichas: conferir o e-mail de contato no Play Console (Presença na loja → Detalhes de contato) e no App Store Connect; se estiver suporte@, trocar por contato@ (Renato).

Regra (Judge): se o app ganhar conta, analytics, anúncio ou envio de dado, passa pelo Judge antes de ir ao ar.

## Na publicação (decisão 109, 19/11/2026)
Preço de lançamento R$ 29,90 (cheio R$ 49,90) até **data da publicação + 30 dias**.
1. Apple: agendar preço na compra beyourhero_legend (R$ 29,90 até o fim → R$ 49,90 depois).
2. Google: oferta na compra com data de término.
3. Mandar a data exata de fim ao Jarvis e ao Mark. Só depois disso a ficha pode dizer "preço de lançamento"/"por tempo limitado".
Se uma loja não aceitar data de fim, não anunciar a promoção nela e avisar o Jarvis.

## Classificação etária Apple — achado de 01/12/2026 (prazo Apple 15/01/2027)
Leitura pela API (ação `idade_ios` do lojas.yml), nos dois registros do app (publicado e próxima versão):
- Classificação atual: 4+.
- **Perguntas novas sem resposta:** compartilhamento de localização (`sharedLocation`) e encontros/relacionamentos (`datingAndRelationships`).
- **Resposta errada:** anúncios (`advertising`) = SIM. O app não tem anúncios: conferido no código em 01/12, sem nenhum SDK de anúncio (só Capacitor e @capgo/native-purchases).
- Correção a fazer: anúncios = Não, localização = Não, encontros = Não; manter o resto; conferir que continua 4+.
- Caminho manual (Renato, ~2 min): App Store Connect → Be Your Hero → Informações do app → Classificação etária → Editar.
- **Corrigido em 01/12/2026 pela API (autorizado pelo Renato):** no registro da próxima versão (PREPARE_FOR_SUBMISSION), anúncios = Não, localização = Não, encontros = Não; classificação continua 4+. O registro publicado não é editável (a Apple só permite pela próxima versão): a correção vai ao ar quando a próxima versão iOS for enviada e aprovada. **Enviar uma versão iOS antes de 15/01/2027.**

Regra (Judge, 03/12/2026): se entrar QUALQUER biblioteca de terceiros no app, ou se a privacidade/"Segurança dos dados" de uma ficha de loja mudar, avisar a Judge e o Mark ANTES de publicar a versão (os posts dizem "Sem coleta de dados", conferido em 03/12: código sem SDK de terceiros; Apple "Dados não coletados"; Play "Nenhum dado foi coletado").
