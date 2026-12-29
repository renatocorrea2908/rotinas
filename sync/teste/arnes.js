// SÓ PARA TESTE LOCAL (wrangler dev). Nunca publicar: expõe o banco por HTTP.
import { Banco, Conta } from '../index.js';

export class BancoTeste extends Banco {
  async fetch(req) {
    const url = new URL(req.url), h = new Headers(req.headers), db = this.ambiente.DB;
    Object.assign(this.ambiente, JSON.parse(h.get('x-teste-env')));
    if (url.pathname === '/__sql') { const { q, a } = await req.json(); return Response.json(this.ctx.storage.sql.exec(q, ...a).toArray()); }
    if (url.pathname === '/__linhas') {
      const { t } = await req.json();
      let n = this.ctx.storage.sql.exec(`SELECT COUNT(*) n FROM ${t}`).one().n;
      if (t === 'foto' || t === 'evento') for (const c of this.ctx.storage.sql.exec('SELECT conta FROM movida UNION SELECT id FROM conta').toArray()) n += await this.env.CONTA.get(this.env.CONTA.idFromName(c.conta)).linhas(t);
      return Response.json({ n });
    }
    if (url.pathname === '/__limpar') { await this.limpar(); return Response.json({}); }
    if (url.pathname === '/__lote') {
      const { lista } = await req.json();
      try { await db.batch(lista.map(q => db.prepare(q))); return Response.json({ ok: true }); }
      catch (e) { return Response.json({ ok: false }); }
    }
    if (h.get('x-teste-ip')) h.set('cf-connecting-ip', h.get('x-teste-ip')); else h.delete('cf-connecting-ip');
    const sabotar = h.get('x-teste-sabotar');
    if (sabotar === 'lote') this.ambiente.DB = { ...db, batch: async l => { this.ctx.storage.sql.exec('DELETE FROM conta'); return db.batch(l); } };
    if (sabotar === 'prepare') this.ambiente.DB = { ...db, prepare: () => { throw new Error('segredo: Treinar'); } };
    try { return await super.fetch(new Request(req, { headers: h })); }
    finally { this.ambiente.DB = db; }
  }
}

export class ContaTeste extends Conta {
  linhas(t) { return this.ctx.storage.sql.exec(`SELECT COUNT(*) n FROM ${t}`).one().n; }
}

export default {
  fetch: (req, env) => env.BANCO.get(env.BANCO.idFromName(req.headers.get('x-teste-nome'))).fetch(req),
};
