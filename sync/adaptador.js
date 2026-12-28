// O SQLite do Durable Object com a mesma interface que o worker.js usa (prepare/bind/first/all/run/batch).
export function adaptador(storage) {
  const rodar = (q, a) => storage.sql.exec(q, ...a).toArray();
  const preparar = (q, a = []) => ({
    bind: (...b) => preparar(q, b),
    first: async () => rodar(q, a)[0] ?? null,
    all: async () => ({ results: rodar(q, a) }),
    run: async () => { rodar(q, a); },
    rodar: () => rodar(q, a),
  });
  return {
    prepare: q => preparar(q),
    // tudo ou nada: transactionSync desfaz o lote inteiro se uma instrução falhar
    batch: async lista => storage.transactionSync(() => lista.map(s => ({ results: s.rodar() }))),
  };
}
