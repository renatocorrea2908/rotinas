/* Entrada do serviço: um único Durable Object com SQLite guarda tudo e roda o worker.js lá dentro,
   um pedido de cada vez no banco. O objeto não tem endereço público: só este Worker fala com ele.
   Sem log. */
import { DurableObject } from 'cloudflare:workers';
import servico from './worker.js';
import { adaptador } from './adaptador.js';
import esquema from './schema.sql';

export class Banco extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    ctx.storage.sql.exec(esquema);
    this.ambiente = { ...env, DB: adaptador(ctx.storage) };
  }
  fetch(req) { return servico.fetch(req, this.ambiente); }
  limpar() { return servico.scheduled(null, this.ambiente); }
}

const banco = env => env.BANCO.get(env.BANCO.idFromName('unico'));

export default {
  async fetch(req, env) {
    // falha do próprio objeto (ex.: cota do dia): mesmo erro sem detalhe do serviço
    try { return await banco(env).fetch(req); }
    catch (e) {
      return new Response('{"error":"erro_interno"}', { status: 500, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'access-control-allow-origin': '*' } });
    }
  },
  async scheduled(_evento, env) { await banco(env).limpar(); },
};
