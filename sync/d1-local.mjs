// D1 de mentira para os testes: mesma interface, SQL de verdade (SQLite do Node).
import { DatabaseSync } from 'node:sqlite';
import { readFileSync } from 'node:fs';
import worker from './worker.js';

export function ambiente(extra = {}) {
  const sql = new DatabaseSync(':memory:');
  sql.exec(readFileSync(new URL('./schema.sql', import.meta.url), 'utf8'));
  const preparar = (q, args = []) => ({
    bind: (...a) => preparar(q, a),
    first: async () => sql.prepare(q).get(...args) ?? null,
    all: async () => ({ results: sql.prepare(q).all(...args) }),
    run: async () => { sql.prepare(q).run(...args); },
  });
  const DB = {
    prepare: q => preparar(q),
    batch: async lista => { sql.exec('BEGIN'); try { for (const s of lista) await s.run(); sql.exec('COMMIT'); } catch (e) { sql.exec('ROLLBACK'); throw e; } },
  };
  const env = Object.assign({ DB, MAX_CONTAS: '200', SEGREDO_IP: 'segredo-so-de-teste' }, extra);
  return { env, sql, buscar: (url, o = {}) => worker.fetch(new Request(url, o), env), limpar: () => worker.scheduled({}, env) };
}
