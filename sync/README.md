# Sincronização do Be Your Hero

Envio opcional dos hábitos para outro app (primeiro leitor: o planner "Meu 2027"). Desligada por padrão.
**Nada está no ar.** A hospedagem depende do ok do Renato, e o texto ao cliente depende de aprovação (`loja/SINCRONIZACAO-TEXTOS.md`).

## Como ativar (no app)
⚙ Configurações → "Sincronizar com outro app" → **Ligar sincronização** → **Ativar sincronização** → **Copiar código de pareamento** → colar no outro app. Uma vez só.
A seção aparece só no app instalado (não na versão de navegador).

## Como o leitor (Meu 2027) lê
Um código só de leitura, `byhr_…` (o que o app copia). O código de gravação fica no aparelho e nunca aparece.

    GET https://sync.fineapps.com.br/v1/snapshot
    Authorization: Bearer byhr_…

- `200`: o estado completo, no formato de `exemplo-export.json`. O cabeçalho `x-received-at` diz quando chegou.
- `404`: ainda não chegou nada.
- `401`: código trocado ou apagado. Pedir o código novo.
- `429`: tentativas demais; esperar.

Ler o `snapshot` e **substituir** o que veio do BYH (marcação desfeita some dele). Uma leitura a cada poucos minutos basta (limite: 600 pedidos por hora).
Opcional: `GET /v1/events?after=N` traz os eventos (`habit_created`, `habit_updated`, `habit_archived`, `habit_completed`, `habit_uncompleted`) e `next_after`; ficam 90 dias.

### Detalhes do formato
- `local_date` é o dia em que o hábito vale. Usar essa data, não `completed_at`.
- `completed_at` é a hora real da marcação; `null` nas marcações feitas antes desta versão.
- `created_at` e `archived_at` têm só o dia de origem (hora 00:00 local).
- `frequency`: `daily` ou `weekly` com `days` (0 = domingo).
- `xp_earned` é 0 em marcação fora da agenda do hábito.
- `missions` e `epics` vão sempre vazios: não saem do aparelho.
- IDs são estáveis para sempre (derivados do id interno).

## O que o serviço garante
- Códigos aleatórios de 256 bits; no banco só o SHA-256.
- Limites: foto 4 MB, lote de eventos 128 KB/100, 20 erros de código por IP em 10 min, 10 pareamentos por IP por hora, 600 pedidos por conta por hora, 200 contas no total.
- Conta sem uso por 365 dias é apagada. Eventos saem após 90 dias.
- Nenhum log: o código não escreve nada e o registro de pedidos fica desligado.

## Publicar (só com ok)
    cd sync
    npx wrangler d1 create byh-sync                      # copiar o database_id para wrangler.toml
    npx wrangler d1 execute byh-sync --remote --file schema.sql
    npx wrangler deploy
O endereço que o app usa está em `jornada/sync.js` (`URL_PADRAO`).

## Testes
    node sync/worker.test.mjs        # serviço
    node mobile/sync.test.js         # formato, IDs, fila sem internet, repetição
    node mobile/sync-web.test.js [pasta jornada anterior]   # app no navegador (Playwright)
