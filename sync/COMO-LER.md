# Como ler os hábitos sincronizados

**Endereço:** `https://sync.fineapps.com.br/v1/snapshot` (só existe depois que o serviço for ao ar)

**Pedido:** `GET` com o cabeçalho `Authorization: Bearer <código de leitura>`.
O código de leitura começa com `byhr_` e é o que o botão "Copiar código de pareamento" copia. Ele só lê.
Nunca colocar o código na URL nem em repositório.

**Intervalo recomendado:** a cada 15 minutos; nunca menos que 1 minuto (limite: 600 pedidos por hora).

**Respostas**

| Código | O que quer dizer | O que fazer |
|---|---|---|
| 200 | Estado completo, em JSON (formato de `exemplo-export.json`). Cabeçalho `x-received-at`: quando chegou. | Substituir tudo o que veio do BYH. |
| 404 | Ainda não chegou nada. | Tentar no próximo intervalo. |
| 401 | Código trocado ou dados apagados. | Parar e pedir o código novo. Não repetir: 20 erros em 10 min bloqueiam. |
| 429 | Pedidos demais. | Esperar 1 hora. |
| 500 | Falha do serviço. | Tentar no próximo intervalo. |

**Campos**
- `habits[]`: `id` (estável), `name`, `category`, `frequency` (`daily`, ou `weekly` com `days`; 0 = domingo), `created_at`, `archived_at` (só o dia; hora 00:00).
- `completions[]`: `id` (estável), `habit_id`, `local_date` (o dia que vale), `completed_at` (hora real; `null` em marcação antiga), `xp_earned` (0 fora da agenda).
- Marcação desfeita some da lista. `missions` e `epics` vêm sempre vazios.

O leitor usa sempre `GET /v1/snapshot`. `/v1/events` nunca sozinho: há teto por dia e os eventos antigos saem; a foto é a verdade.
