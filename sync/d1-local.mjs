// Banco dos testes, com o mesmo adaptador que vai ao ar.
// Sem SYNC_DEV: SQLite do Node no lugar do storage do objeto. Com SYNC_DEV: o Durable Object de verdade (wrangler dev).
import { DatabaseSync } from 'node:sqlite';
import { readFileSync } from 'node:fs';
import { randomUUID } from 'node:crypto';
import worker from './worker.js';
import { adaptador } from './adaptador.js';
import { dados, ESQUEMA_CONTA } from './dados.js';

const PADRAO = { MAX_CONTAS: '200', SEGREDO_IP: 'segredo-so-de-teste' };

function armazem(esquema) {
  const sql = new DatabaseSync(':memory:');
  sql.exec(esquema);
  return { sql, storage: {
    sql: { exec: (q, ...a) => { const linhas = sql.prepare(q).all(...a); return { toArray: () => linhas }; } },
    transactionSync: f => { sql.exec('BEGIN'); try { const r = f(); sql.exec('COMMIT'); return r; } catch (e) { sql.exec('ROLLBACK'); throw e; } },
  } };
}

function emMemoria(extra) {
  const { sql, storage } = armazem(readFileSync(new URL('./schema.sql', import.meta.url), 'utf8'));
  const contas = new Map();
  const DADOS = id => { if (!contas.has(id)) { const c = armazem(ESQUEMA_CONTA); contas.set(id, Object.assign(dados(adaptador(c.storage)), { sql: c.sql })); } return contas.get(id); };
  const env = Object.assign({ DB: adaptador(storage), DADOS }, PADRAO, extra);
  // linhas de uma tabela somando o banco central e os das contas
  const linhas = t => (t === 'foto' || t === 'evento' ? [...contas.values()].map(c => c.sql) : []).concat(sql).reduce((n, b) => n + b.prepare(`SELECT COUNT(*) n FROM ${t}`).get().n, 0);
  return { env, sql, linhas, buscar: (url, o = {}) => worker.fetch(new Request(url, o), env), limpar: () => worker.scheduled({}, env) };
}

function noObjeto(dev, extra) {
  const vars = Object.assign({}, PADRAO, extra), nome = randomUUID();
  const cabecalhos = h => Object.assign({ 'x-teste-nome': nome, 'x-teste-env': JSON.stringify(vars) }, h);
  const interno = async (rota, corpo) => {
    const r = await fetch(dev + rota, { method: 'POST', headers: cabecalhos(), body: JSON.stringify(corpo || {}) });
    if (!r.ok) throw new Error(rota + ' ' + r.status);
    return r.json();
  };
  const consulta = (q, a = []) => interno('/__sql', { q, a });
  const original = { batch: () => { }, prepare: () => { } };
  const env = { DB: { ...original } };
  return {
    env,
    linhas: t => interno('/__linhas', { t }).then(r => r.n),
    sql: { exec: q => consulta(q), prepare: q => ({ get: async (...a) => (await consulta(q, a))[0], all: (...a) => consulta(q, a) }) },
    lote: lista => interno('/__lote', { lista }),
    limpar: () => interno('/__limpar'),
    buscar: (url, o = {}) => {
      const u = new URL(url), de = new Headers(o.headers), h = {};
      for (const k of ['authorization', 'content-type']) if (de.has(k)) h[k] = de.get(k);
      h['x-teste-ip'] = de.get('cf-connecting-ip') || '';
      if (env.DB.batch !== original.batch) h['x-teste-sabotar'] = 'lote';
      if (env.DB.prepare !== original.prepare) h['x-teste-sabotar'] = 'prepare';
      return fetch(dev + u.pathname + u.search, { method: o.method || 'GET', headers: cabecalhos(h), body: o.body });
    },
  };
}

export function ambiente(extra = {}) {
  return process.env.SYNC_DEV ? noObjeto(process.env.SYNC_DEV, extra) : emMemoria(extra);
}
