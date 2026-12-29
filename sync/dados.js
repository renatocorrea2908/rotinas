/* Os hábitos de UMA conta (foto e eventos), num banco só dela. Roda dentro do objeto da conta.
   Cada método é uma transação: uma conta apagada não volta a receber dados. */
const MAX_GUARDADO = 1024 * 1024; // eventos guardados por conta; os mais antigos saem (a foto é a verdade)

export const ESQUEMA_CONTA = `
CREATE TABLE IF NOT EXISTS evento (seq INTEGER PRIMARY KEY AUTOINCREMENT, event_id TEXT NOT NULL UNIQUE, corpo TEXT NOT NULL, recebido INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS foto (parte INTEGER PRIMARY KEY, corpo TEXT NOT NULL, recebido INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS marca (nome TEXT PRIMARY KEY);
`;

export function dados(db) {
  const viva = "NOT EXISTS (SELECT 1 FROM marca WHERE nome = 'apagada')";
  return {
    async gravarEventos(eventos, quando) {
      await db.batch(eventos.map(([id, corpo]) => db.prepare(`INSERT OR IGNORE INTO evento (event_id, corpo, recebido) SELECT ?, ?, ? WHERE ${viva}`).bind(id, corpo, quando))
        .concat(db.prepare('DELETE FROM evento WHERE seq IN (SELECT seq FROM (SELECT seq, SUM(length(CAST(corpo AS BLOB))) OVER (ORDER BY seq DESC) AS total FROM evento) WHERE total > ?)').bind(MAX_GUARDADO)));
    },
    async gravarFoto(partes, quando) {
      await db.batch([db.prepare('DELETE FROM foto')]
        .concat(partes.map((c, i) => db.prepare(`INSERT INTO foto (parte, corpo, recebido) SELECT ?, ?, ? WHERE ${viva}`).bind(i, c, quando))));
    },
    async lerFoto() { return (await db.prepare('SELECT corpo, recebido FROM foto ORDER BY parte').all()).results; },
    async lerEventos(depois) { return (await db.prepare('SELECT seq, corpo FROM evento WHERE seq > ? ORDER BY seq LIMIT 500').bind(depois).all()).results; },
    // cópia do que estava no objeto único. Vale uma vez só: repetir não sobrepõe o que chegou depois
    async importar(foto, eventos) {
      const nova = `${viva} AND NOT EXISTS (SELECT 1 FROM marca WHERE nome = 'importada')`;
      await db.batch(foto.map(f => db.prepare(`INSERT INTO foto (parte, corpo, recebido) SELECT ?, ?, ? WHERE ${nova}`).bind(f.parte, f.corpo, f.recebido))
        .concat(eventos.map(e => db.prepare(`INSERT OR IGNORE INTO evento (seq, event_id, corpo, recebido) SELECT ?, ?, ?, ? WHERE ${nova}`).bind(e.seq, e.event_id, e.corpo, e.recebido)))
        .concat(db.prepare("INSERT OR IGNORE INTO marca (nome) VALUES ('importada')")));
    },
    async apagar() {
      await db.batch(['DELETE FROM evento', 'DELETE FROM foto', "INSERT OR IGNORE INTO marca (nome) VALUES ('apagada')"].map(q => db.prepare(q)));
    },
    // apaga eventos anteriores ao corte; devolve quantos sobraram
    async expirar(corte) {
      await db.prepare('DELETE FROM evento WHERE recebido < ?').bind(corte).run();
      return (await db.prepare('SELECT COUNT(*) AS n FROM evento').first()).n;
    },
  };
}
