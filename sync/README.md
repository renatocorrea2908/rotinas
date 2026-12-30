# Sincronização do Be Your Hero

Envio opcional dos hábitos para outro app (leitor: um planner externo). Desligada por padrão.
**Nada está no ar.** A hospedagem depende do ok do Renato, e o texto ao cliente depende de aprovação (`loja/SINCRONIZACAO-TEXTOS.md`).

## Como ativar (no app)
⚙ Configurações → "Sincronizar com outro app" → **Ligar sincronização** → **Ativar sincronização** → **Copiar código de pareamento** → colar no outro app. Uma vez só.
A seção aparece só no app instalado (não na versão de navegador).

## Como ler
Ver [`COMO-LER.md`](COMO-LER.md). Também há `GET /v1/events?after=N` (eventos dos últimos 90 dias e `next_after`), com o mesmo código de leitura.

## O que o serviço garante
- Códigos aleatórios de 256 bits; no banco só o SHA-256.
- Limites: foto 4 MB, lote de eventos 128 KB/100, 20 erros de código por origem em 10 min, 10 pareamentos por origem por hora (IPv6 conta por /64), 600 gravações e 600 leituras por conta por hora (contadores separados), 1 conta (`MAX_CONTAS`).
- Para abrir a todos: 2.000 eventos por conta por dia; por bloco IPv6 /48, 100 erros em 10 min e 30 pareamentos por hora; 100 contas novas por dia no total; conta nova que o outro app não lê em 48 h é apagada; `MAX_CONTAS` nunca passa de 635 (5 GB grátis no total, 6 MB por conta no pior caso, 80% de uso).
- Eventos: até 2 MB por conta por dia (acima disso responde ok e não guarda) e 1 MB guardado.
- Origem guardada só como HMAC com o segredo `SEGREDO_IP`, apagada em até 2 horas. Sem o segredo o serviço responde 500.
- Conta sem uso por 365 dias é apagada. Eventos saem após 90 dias.
- Nenhum log: o código não escreve nada e o registro de pedidos fica desligado.

## Onde os dados ficam
Durable Objects com SQLite (plano grátis), sem endereço público. `worker.js` e `schema.sql` são os mesmos; `adaptador.js` liga os dois ao storage e `index.js` é a entrada. A Cloudflare mantém recuperação ponto no tempo de 30 dias nesse tipo de storage: tratar o apagado como recuperável por até 30 dias pela dona da conta.

## Publicar (só com ok, e depois de o app estar instalado no celular)
    cd sync
    openssl rand -base64 48 | npx wrangler secret put SEGREDO_IP   # nunca aparece na tela
    npx wrangler deploy                                            # cria o objeto e o schema
Logo depois, ativar no celular (ocupa a única vaga).
O endereço que o app usa está em `jornada/sync.js` (`URL_PADRAO`).

## Testes
    node sync/dev.test.mjs <pasta anterior> <pastas publicadas>...   # tudo de novo dentro do Durable Object (wrangler dev)
    node sync/worker.test.mjs        # serviço
    node mobile/argus.test.js        # achados da revisão de segurança
    node mobile/upgrade.test.js <pasta publicada>...   # atualizar por cima não perde nada
    node mobile/sync.test.js         # formato, IDs, fila sem internet, repetição
    node mobile/sync-web.test.js [pasta jornada anterior]   # app no navegador (Playwright)

## Ponto de parada (27/12/2026)
Feito: app e serviço escritos e testados em máquina; ramo `claude/byh-sincronizacao`, a partir de `claude/byh-android-jan`.
Falta, nesta ordem: "liberado" do Jarvis → revisão do serviço (Argus) → publicar o serviço → montar o app (TestFlight ou teste interno) →
conferir no celular (marcar, ver chegar; exportar; apagar) → ligar a leitura.
A Judge lê textos, política e fichas antes da publicação aberta.
No Android, `play_internal`; no iPhone, a opção `ios_testflight` do workflow `android.yml`, rodando neste ramo.

## Objetos
`Banco` (um só): códigos, vagas, limites e consentimento. `Conta` (um por conta, `dados.js`): foto e eventos. Conta criada antes disso é copiada no primeiro pedido.
