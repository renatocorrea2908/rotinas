/* Entrada do serviço. Um Durable Object (Banco) guarda códigos, vagas e limites e roda o worker.js, um pedido
   de cada vez; cada conta tem o seu (Conta) para os hábitos. Nenhum tem endereço público: só este Worker fala com eles.
   Sem log. */
import { DurableObject } from 'cloudflare:workers';
import servico from './worker.js';
import { adaptador } from './adaptador.js';
import { dados, ESQUEMA_CONTA } from './dados.js';
import esquema from './schema.sql';

const DIA = 86400, APAGAR_EVENTOS = 90 * DIA;

export class Banco extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    ctx.storage.sql.exec(esquema);
    this.ambiente = { ...env, DB: adaptador(ctx.storage), DADOS: id => {
      // os hábitos ficam nos Estados Unidos (é o que o consentimento diz). "local" só no wrangler dev, que não tem jurisdição
      const c = env.JURISDICAO === 'local' ? env.CONTA : env.CONTA.jurisdiction('us');
      return c.get(c.idFromName(id));
    } };
  }
  fetch(req) { return servico.fetch(req, this.ambiente); }
  limpar() { return servico.scheduled(null, this.ambiente); }
}

export class Conta extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    ctx.storage.sql.exec(ESQUEMA_CONTA);
    this.dados = dados(adaptador(ctx.storage));
  }
  // eventos vencem em 90 dias: o próprio objeto se acorda uma vez por dia enquanto houver algum
  async vigiar() { if (!await this.ctx.storage.getAlarm()) await this.ctx.storage.setAlarm(Date.now() + DIA * 1000); }
  async gravarEventos(eventos, quando) { await this.dados.gravarEventos(eventos, quando); await this.vigiar(); }
  async importar(foto, eventos) { await this.dados.importar(foto, eventos); if (eventos.length) await this.vigiar(); }
  gravarFoto(partes, quando) { return this.dados.gravarFoto(partes, quando); }
  lerFoto() { return this.dados.lerFoto(); }
  lerEventos(depois) { return this.dados.lerEventos(depois); }
  async apagar() { await this.dados.apagar(); await this.ctx.storage.deleteAlarm(); }
  async alarm() { if (await this.dados.expirar(Math.floor(Date.now() / 1000) - APAGAR_EVENTOS)) await this.vigiar(); }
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
