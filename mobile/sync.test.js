/* Exportação, IDs estáveis, fila sem internet, repetição e idempotência, contra o serviço de verdade (em memória).
   Uso: node mobile/sync.test.js */
const assert = require('assert'), crypto = require('crypto'), SYNC = require('../jornada/sync.js');

(async () => {
  const { ambiente } = await import('../sync/d1-local.mjs');
  const a = ambiente();
  const db = {
    perfil: { nome: 'Arthur' }, marcadoEm: { '2026-12-26|h1': '2026-12-26T07:30:00-03:00' },
    itens: [
      { id: 'h1', tipo: 'habito', nome: 'Treinar', area: 'saude', dias: [0, 1, 2, 3, 4, 5, 6], criado: '2026-11-25', nota: 'NOTA-PRIVADA' },
      { id: 'h2', tipo: 'habito', nome: 'Ler', area: 'mente', dias: [1, 3, 5], criado: '2026-11-01', arq: '2026-12-01' },
      { id: 'm1', tipo: 'missao', nome: 'MISSAO-PRIVADA', area: 'carreira', criado: '2026-12-01' },
    ],
    log: { '2026-12-26': { h1: 1 }, '2026-11-30': { h2: 1 } }, diario: { '2026-12-26': { txt: 'DIARIO-PRIVADO' } },
  };
  const S = { lvl: 17, tier: 5, total: 12345, gold: 320, bestCur: 12, habXP: { '2026-12-26|h1': 20 } };
  let relogio = new Date('2026-12-27T12:00:00-03:00'), rede = true, perderResposta = false;
  const foto = () => SYNC.montar(db, S, { agora: relogio, fuso: 'America/Sao_Paulo', versao: '1.1.0', plataforma: 'android' });

  // formato e IDs
  const f1 = foto(), f2 = foto();
  assert.strictEqual(f1.schema, 'be-your-hero/export'); assert.strictEqual(f1.schema_version, 1);
  assert.deepStrictEqual(Object.keys(f1), ['schema', 'schema_version', 'exported_at', 'timezone', 'app_version', 'platform', 'hero', 'habits', 'completions', 'missions', 'epics']);
  assert.deepStrictEqual(f1.habits, f2.habits); assert.deepStrictEqual(f1.completions, f2.completions);
  assert(f1.habits.concat(f1.completions).every(x => /^[0-9a-f]{8}-[0-9a-f]{4}-5[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(x.id)));
  assert.strictEqual(new Set(Array.from({ length: 20000 }, (_, i) => SYNC.uuidDe('byh:feito:h' + (i % 40) + ':' + i))).size, 20000);
  assert.strictEqual(f1.habits.length, 2); assert.strictEqual(f1.completions.length, 2);
  assert(f1.habits[1].archived_at.startsWith('2026-12-01T00:00:00'));
  assert.deepStrictEqual(f1.habits[1].frequency, { type: 'weekly', days: [1, 3, 5] });
  assert(!JSON.stringify(f1).includes('PRIVAD'), 'nota, diário e missão não saem');
  assert.strictEqual(f1.completions.find(c => c.local_date === '2026-12-26').completed_at, '2026-12-26T07:30:00-03:00');
  console.log('ok formato e IDs estáveis');

  // motor contra o serviço
  let guardado = null; const chamadas = [], esperas = [], leu = {};
  const dep = {
    ler: () => guardado, guardar: j => { guardado = j; }, cripto: crypto.webcrypto, agora: () => relogio, foto, url: 'https://sync.local',
    esperar: (f, ms) => { esperas.push(ms); return ms; }, cancelar: () => { },
    buscar: async (u, o) => {
      chamadas.push(o.method + ' ' + new URL(u).pathname);
      if (!rede) throw new TypeError('sem rede');
      const r = await a.buscar(u, { method: o.method, headers: o.headers, body: o.body });
      if (perderResposta && u.endsWith('/v1/events')) { perderResposta = false; throw new TypeError('resposta perdida'); }
      return r;
    },
  };
  const ler = async rota => (await a.buscar('https://sync.local' + rota, { headers: { authorization: 'Bearer ' + m.estado().reader } })).json();
  const eventos = async () => (await ler('/v1/events')).events.map(e => e.type + (e.local_date ? ' ' + e.local_date : ''));

  let m = SYNC.criar(dep);
  m.mudou(); m.observar(); await m.enviar(true); await m.apagarDados(); m.desligar(); await m.trocarCodigo();
  assert.strictEqual(chamadas.length, 0); assert.strictEqual(guardado, null); assert.strictEqual(esperas.length, 0);
  console.log('ok desligada: nenhuma chamada, nada gravado');

  await m.ativar();
  assert.deepStrictEqual(chamadas, ['POST /v1/pair', 'PUT /v1/snapshot']);
  assert.strictEqual((await ler('/v1/snapshot')).completions.length, 2);
  console.log('ok ativar envia o histórico na foto, sem avalanche de eventos');

  // marca e desmarca sem internet; fecha o app; abre com internet
  rede = false;
  db.log['2026-12-27'] = { h1: 1 }; m.observar(); await m.enviar(true);
  relogio = new Date(+relogio + 1000); delete db.log['2026-12-27']; m.observar(); await m.enviar(true);
  relogio = new Date(+relogio + 1000); db.log['2026-12-27'] = { h1: 1 }; m.observar(); await m.enviar(true);
  assert.strictEqual(m.estado().erro, 'sem_internet'); assert.strictEqual(m.estado().fila.length, 3);
  assert.deepStrictEqual(esperas.slice(-3), [30000, 60000, 120000], 'a espera cresce a cada falha');
  const n = chamadas.length; await m.enviar(); assert.strictEqual(chamadas.length, n, 'dentro da espera não chama');
  relogio = new Date(+relogio + 121000); await m.enviar(); assert.strictEqual(chamadas.length, n + 1); assert.strictEqual(esperas.at(-1), 240000);
  m = SYNC.criar(dep); rede = true; perderResposta = true;
  await m.enviar(true); assert.strictEqual(m.estado().fila.length, 3, 'sem resposta, continua na fila');
  await m.enviar(true);
  assert.deepStrictEqual(await eventos(), ['habit_completed 2026-12-27', 'habit_uncompleted 2026-12-27', 'habit_completed 2026-12-27']);
  assert.strictEqual(m.estado().fila.length, 0); assert.strictEqual((await ler('/v1/snapshot')).completions.length, 3);
  console.log('ok fila sem internet: chega uma vez só, em ordem');

  db.itens[0].nome = 'Treinar pesado'; db.itens.push({ id: 'h3', tipo: 'habito', nome: 'Água', area: 'saude', dias: [1], criado: '2026-12-27' });
  await m.enviar(true); db.itens[0].arq = '2026-12-27'; db.itens = db.itens.filter(i => i.id !== 'h3'); await m.enviar(true);
  assert.deepStrictEqual((await eventos()).slice(3), ['habit_updated', 'habit_created', 'habit_archived', 'habit_archived']);
  console.log('ok criar, alterar, arquivar e excluir');

  const antes = chamadas.length; relogio = new Date(+relogio + 86400000); await m.enviar(true);
  assert.deepStrictEqual(chamadas.slice(antes), ['PUT /v1/snapshot']); await m.enviar(true); assert.strictEqual(chamadas.length, antes + 1);
  console.log('ok foto diária');

  const velho = m.estado().reader; assert(await m.trocarCodigo()); assert.notStrictEqual(m.estado().reader, velho);
  assert.strictEqual((await a.buscar('https://sync.local/v1/snapshot', { headers: { authorization: 'Bearer ' + velho } })).status, 401);
  rede = false; const atual = m.estado().reader; assert.strictEqual(await m.trocarCodigo(), false); assert.strictEqual(m.estado().reader, atual); rede = true; assert(await m.trocarCodigo());
  console.log('ok código novo');

  m.desligar(); const q = chamadas.length; db.log['2026-12-28'] = { h1: 1 }; m.mudou(); await m.enviar(true); assert.strictEqual(chamadas.length, q);
  console.log('ok desligar para na hora');

  rede = false; assert.strictEqual(await m.apagarDados(), false); assert(m.estado().apagar.length);
  m = SYNC.criar(dep); rede = true; await m.enviar(true);
  assert.deepStrictEqual(m.estado().apagar, []); assert(m.estado().apagado); assert.strictEqual(m.estado().device, null);
  for (const t of ['conta', 'evento', 'foto']) assert.strictEqual((await a.sql.prepare(`SELECT COUNT(*) n FROM ${t}`).get()).n, 0, t);
  console.log('ok apagar insiste até o servidor confirmar');

  // pediu para apagar sem internet e religou antes de confirmar: o antigo é apagado mesmo assim
  await m.ativar(); rede = false; await m.apagarDados(); rede = true; await m.ativar();
  assert.strictEqual((await a.sql.prepare('SELECT COUNT(*) n FROM conta').get()).n, 1);
  console.log('ok religar não cancela o apagamento');

  await a.sql.exec('DELETE FROM conta'); db.log['2026-12-29'] = { h1: 1 }; await m.enviar(true);
  assert.strictEqual(m.estado().on, false); assert.strictEqual(m.estado().erro, 'codigo_invalido');
  await m.ativar(); assert.strictEqual(m.estado().erro, null); assert.strictEqual((await a.sql.prepare('SELECT COUNT(*) n FROM conta').get()).n, 1);
  console.log('ok conta apagada no servidor: avisa e reativa');
})().catch(e => { console.error(e); process.exit(1); });
