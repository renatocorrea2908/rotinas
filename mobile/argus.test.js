/* Achados da revisão de segurança (27/12/2026). Cada caso roda sozinho e diz se passou.
   Uso: node mobile/argus.test.js */
const assert = require('assert'), crypto = require('crypto'), SYNC = require('../jornada/sync.js');
const U = 'https://sync.local';
const cod = p => p + crypto.randomBytes(32).toString('base64url');

(async () => {
  const { ambiente } = await import('../sync/d1-local.mjs');
  const conta = async (a, t) => a.linhas(t); // soma o banco central e os das contas
  const aceite = (rota, c) => rota === '/v1/pair' && c ? Object.assign({ consent_version: SYNC.CONSENTIMENTO }, c) : c;
  const req = (a, metodo, rota, codigo, corpo, ip = '10.0.0.1') => (corpo = aceite(rota, corpo), a.buscar(U + rota, { method: metodo, headers: Object.assign({ 'cf-connecting-ip': ip }, codigo ? { authorization: 'Bearer ' + codigo } : {}), body: corpo === undefined ? undefined : typeof corpo === 'string' ? corpo : JSON.stringify(corpo) }));
  const parear = async (a, ip) => { const e = cod('byhw_'), l = cod('byhr_'); const r = await req(a, 'POST', '/v1/pair', e, { reader_code: l }, ip); return { e, l, status: r.status }; };
  const FOTO = '{"schema":"be-your-hero/export","v":1}';

  // o app (motor de envio) ligado ao serviço em memória
  function app(extra) {
    const a = ambiente(extra); const ctl = { rede: true, perder: null, segurar: null };
    let guardado = null;
    const dep = {
      ler: () => guardado, guardar: j => { guardado = j; }, cripto: crypto.webcrypto, agora: () => new Date(), url: U,
      foto: () => SYNC.montar({ perfil: { nome: 'T' }, itens: [], log: {} }, { lvl: 1, tier: 0, total: 0, gold: 0, bestCur: 0 }, { agora: new Date(), fuso: 'America/Sao_Paulo', versao: '1', plataforma: 'android' }),
      esperar: () => 1, cancelar: () => { },
      buscar: async (u, o) => {
        if (!ctl.rede) throw new TypeError('sem rede');
        const r = await a.buscar(u, { method: o.method, headers: o.headers, body: o.body });
        if (ctl.perder && u.endsWith(ctl.perder)) { ctl.perder = null; throw new TypeError('resposta perdida'); }
        return r;
      },
    };
    return { a, ctl, m: SYNC.criar(dep) };
  }

  const casos = {
    '1. troca com resposta perdida e depois Apagar não deixa foto': async () => {
      const { a, ctl, m } = app(); await m.ativar();
      ctl.perder = '/v1/rotate'; assert.strictEqual(await m.trocarCodigo(), false);
      const novoLeitor = m.estado().novo.reader;
      assert.strictEqual(await m.apagarDados(), true);
      assert.strictEqual(await conta(a, 'foto'), 0); assert.strictEqual(await conta(a, 'conta'), 0);
      assert.strictEqual((await req(a, 'GET', '/v1/snapshot', novoLeitor)).status, 401);
    },
    '2. dois pedidos de apagar pendentes apagam os dois': async () => {
      const { a, ctl, m } = app(); await m.ativar();
      ctl.rede = false; await m.apagarDados(); await m.ativar(); // segunda conta, ainda sem rede
      ctl.rede = true;
      // a segunda chega ao servidor, mas o apagar da primeira ainda não
      const segundo = m.estado().device;
      await req(a, 'POST', '/v1/pair', segundo, { reader_code: m.estado().reader });
      ctl.rede = false; await m.apagarDados(); ctl.rede = true; await m.enviar(true);
      assert.strictEqual(await conta(a, 'conta'), 0); assert.strictEqual(await conta(a, 'foto'), 0);
    },
    '3. envio em curso durante o apagar não deixa órfão, e a limpeza remove órfão': async () => {
      for (const [rota, corpo, grava] of [['PUT /v1/snapshot', FOTO, 'gravarFoto'], ['POST /v1/events', { events: [{ event_id: 'a', type: 'x' }] }, 'gravarEventos']]) {
        const a = ambiente(); const c = await parear(a);
        // apagaram entre a conferência do código e a gravação (só dá para forçar com o banco em memória)
        if (!process.env.SYNC_DEV) {
          const original = a.env.DADOS; let uma = true;
          a.env.DADOS = id => { const d = original(id); return Object.assign({}, d, { [grava]: async (...x) => { if (uma) { uma = false; await req(a, 'DELETE', '/v1/data', c.e); } return d[grava](...x); } }); };
        }
        const [met, path] = rota.split(' '); await req(a, met, path, c.e, corpo);
        if (process.env.SYNC_DEV) await req(a, 'DELETE', '/v1/data', c.e);
        assert.strictEqual((await conta(a, 'foto')) + (await conta(a, 'evento')), 0, rota);
      }
      const a = ambiente(); await a.sql.exec("INSERT INTO foto VALUES ('x',0,'{}',9999999999); INSERT INTO evento (conta,event_id,corpo,recebido) VALUES ('x','a','{}',9999999999)");
      await a.sql.exec("INSERT INTO movida VALUES ('x'); INSERT INTO com_foto VALUES ('x')");
      await a.limpar(); assert.strictEqual((await conta(a, 'foto')) + (await conta(a, 'evento')), 0, 'órfão removido');
      assert.strictEqual((await conta(a, 'movida')) + (await conta(a, 'com_foto')), 0, 'sobra só com o id');
    },
    '4a. uma conta não acumula eventos sem limite': async () => {
      const a = ambiente(); const c = await parear(a);
      for (let i = 0; i < 40; i++) assert.strictEqual((await req(a, 'POST', '/v1/events', c.e, { events: [{ event_id: 'g' + i, type: 'x', p: 'a'.repeat(120000) }] })).status, 200);
      const guardados = async () => (await (await req(a, 'GET', '/v1/events', c.l)).json());
      const g = await guardados(), bytes = g.events.reduce((n, v) => n + JSON.stringify(v).length, 0);
      assert(g.events.length && bytes <= 1024 * 1024, 'guardado: ' + bytes);
      await req(a, 'POST', '/v1/events', c.e, { events: [{ event_id: 'depois', type: 'x', p: 'a'.repeat(120000) }] });
      assert.strictEqual((await guardados()).next_after, g.next_after, 'passou do teto do dia: não grava');
      assert.strictEqual((await req(a, 'PUT', '/v1/snapshot', c.e, FOTO)).status, 200, 'a foto continua entrando');
    },
    '4b. um bloco IPv6 /64 conta como uma origem só': async () => {
      const a = ambiente();
      for (let i = 0; i < 10; i++) assert.strictEqual((await parear(a, `2001:db8:1:2:${i}::1`)).status, 201);
      assert.strictEqual((await parear(a, '2001:0db8:0001:0002:ffff:ffff:ffff:ffff')).status, 429);
      assert.strictEqual((await parear(a, '2001:db8:1:3::1')).status, 201);
    },
    '5. leitor gastando o limite não trava o dono': async () => {
      const a = ambiente(); const c = await parear(a);
      let ultimo; for (let i = 0; i < 601; i++) ultimo = (await req(a, 'GET', '/v1/snapshot', c.l)).status;
      assert.strictEqual(ultimo, 429);
      assert.strictEqual((await req(a, 'PUT', '/v1/snapshot', c.e, FOTO)).status, 200);
    },
    '6. IP com HMAC e segredo; apagado em até 2 horas': async () => {
      const chaves = async segredo => { const a = ambiente({ SEGREDO_IP: segredo }); await parear(a, '10.1.1.1'); return (await a.sql.prepare('SELECT chave FROM limite ORDER BY chave').all()).map(x => x.chave).join(); };
      assert.notStrictEqual(await chaves('um'), await chaves('outro'));
      const sem = ambiente({ SEGREDO_IP: '' }); assert.strictEqual((await parear(sem)).status, 500, 'sem segredo não funciona');
      assert.strictEqual(require('fs').readFileSync(__dirname + '/../sync/wrangler.toml', 'utf8').match(/crons = \["(.+)"\]/)[1].split(' ')[1], '*', 'limpeza de hora em hora');
    },
    '8. x-received-at visível para leitor em navegador': async () => {
      const a = ambiente(); const c = await parear(a); await req(a, 'PUT', '/v1/snapshot', c.e, FOTO);
      const r = await req(a, 'GET', '/v1/snapshot', c.l);
      assert((r.headers.get('access-control-expose-headers') || '').includes('x-received-at'));
    },
    'vaga disputada: pedidos ao mesmo tempo nunca passam do limite': async () => {
      for (const max of [1, 3]) {
        const a = ambiente({ MAX_CONTAS: String(max) });
        // banco lento em memória: sem isto os pedidos não chegam a se cruzar
        if (!process.env.SYNC_DEV) {
          const lento = q => { const espera = f => async () => { await new Promise(r => setTimeout(r, 5)); return f(); }; return { bind: (...x) => lento(q.bind(...x)), first: espera(q.first), all: espera(q.all), run: espera(q.run), rodar: q.rodar }; };
          const preparar = a.env.DB.prepare; a.env.DB.prepare = t => lento(preparar(t));
        }
        const st = await Promise.all(Array.from({ length: 8 }, (_, i) => parear(a, '10.3.0.' + i).then(c => c.status)));
        assert.strictEqual(st.filter(x => x === 201).length, max, st.join()); assert.strictEqual(st.filter(x => x === 503).length, 8 - max, st.join());
        assert.strictEqual(await conta(a, 'conta'), max);
      }
      // o mesmo aparelho pedindo duas vezes juntas não recebe "sem vaga" nem erro
      const a = ambiente({ MAX_CONTAS: '1' }); const e = cod('byhw_'), l = cod('byhr_');
      const st = await Promise.all([0, 1].map(() => req(a, 'POST', '/v1/pair', e, { reader_code: l }).then(r => r.status)));
      assert(st.every(x => x === 200 || x === 201), st.join()); assert.strictEqual(await conta(a, 'conta'), 1);
    },
    'abrir 1. teto de quantidade de eventos por conta por dia': async () => {
      const a = ambiente(); const c = await parear(a);
      const lote = i => ({ events: Array.from({ length: 100 }, (_, j) => ({ event_id: i + '-' + j, type: 'x' })) });
      for (let i = 0; i < 20; i++) assert.strictEqual((await (await req(a, 'POST', '/v1/events', c.e, lote(i))).json()).stored, undefined);
      const r = await req(a, 'POST', '/v1/events', c.e, lote(99)); assert.strictEqual(r.status, 200); assert.strictEqual((await r.json()).stored, false);
      assert.strictEqual(await conta(a, 'evento'), 2000);
    },
    'abrir 2a. um bloco IPv6 /48 tem limite somado': async () => {
      const a = ambiente();
      for (let i = 0; i < 30; i++) assert.strictEqual((await parear(a, `2001:db8:5:${i}::1`)).status, 201, 'n ' + i);
      assert.strictEqual((await parear(a, '2001:db8:5:ff::1')).status, 429);
      assert.strictEqual((await parear(a, '2001:db8:6:1::1')).status, 201);
      for (let i = 0; i < 100; i++) assert.strictEqual((await req(a, 'GET', '/v1/snapshot', cod('byhr_'), undefined, `2001:db8:7:${i}::1`)).status, 401);
      assert.strictEqual((await req(a, 'GET', '/v1/snapshot', cod('byhr_'), undefined, '2001:db8:7:ff::1')).status, 429);
    },
    'abrir 2b. teto de contas novas no dia, sem travar quem já tem conta': async () => {
      const a = ambiente(); const primeiro = await parear(a, '10.4.0.1');
      for (let i = 1; i < 100; i++) assert.strictEqual((await parear(a, `10.4.${i}.1`)).status, 201, 'n ' + i);
      assert.strictEqual((await parear(a, '10.5.0.1')).status, 429);
      assert.strictEqual((await req(a, 'POST', '/v1/pair', primeiro.e, { reader_code: primeiro.l }, '10.5.0.2')).status, 200);
    },
    'abrir 3. vagas limitadas pelo tamanho do banco': async () => {
      const a = ambiente({ MAX_CONTAS: '100000' });
      await a.sql.exec("WITH RECURSIVE s(i) AS (SELECT 1 UNION ALL SELECT i + 1 FROM s WHERE i < 635) INSERT INTO conta SELECT 'c' || i, 'e' || i, 'l' || i, 0, 9999999999 FROM s");
      assert.strictEqual((await parear(a)).status, 503);
    },
    'abrir 4. troca com resposta perdida é concluída antes de enviar ou parear': async () => {
      for (const depois of ['enviar', 'desligar e ativar']) {
        const { a, ctl, m } = app({ MAX_CONTAS: '1' }); await m.ativar();
        ctl.perder = '/v1/rotate'; assert.strictEqual(await m.trocarCodigo(), false);
        const leitor = m.estado().novo.reader;
        if (depois === 'enviar') await m.enviar(true); else { m.desligar(); await m.ativar(); }
        assert.strictEqual(m.estado().erro, null, depois); assert.strictEqual(m.estado().on, true); assert.strictEqual(m.estado().reader, leitor);
        assert.strictEqual(await conta(a, 'conta'), 1); assert.strictEqual((await req(a, 'GET', '/v1/snapshot', leitor)).status, 200);
      }
    },
    'v4-5. resposta do primeiro pareamento perdida e troca de código: a vaga não fica presa': async () => {
      const { a, ctl, m } = app({ MAX_CONTAS: '1' });
      ctl.perder = '/v1/pair'; await m.ativar(); assert(await m.trocarCodigo());
      assert.strictEqual(m.estado().erro, null); assert.strictEqual(m.estado().on, true); assert.strictEqual(await conta(a, 'conta'), 1);
      assert.strictEqual((await req(a, 'GET', '/v1/snapshot', m.estado().reader)).status, 200);
    },
    'v4-1. teto de fotos por conta por dia': async () => {
      const a = ambiente(); const c = await parear(a);
      for (let i = 0; i < 100; i++) assert.strictEqual((await req(a, 'PUT', '/v1/snapshot', c.e, FOTO)).status, 200);
      assert.strictEqual((await req(a, 'PUT', '/v1/snapshot', c.e, FOTO)).status, 429);
    },
    'v4-3. no máximo 4 fotos chegando juntas': async () => {
      const a = ambiente(); const contas = []; for (let i = 0; i < 6; i++) contas.push(await parear(a, '10.6.0.' + i));
      // corpos que só terminam quando o teste manda
      const soltar = [], corpo = () => new ReadableStream({ start(s) { soltar.push(() => { s.enqueue(new TextEncoder().encode(FOTO)); s.close(); }); } });
      if (process.env.SYNC_DEV) return;
      const pedidos = contas.map(c => a.buscar(U + '/v1/snapshot', { method: 'PUT', headers: { authorization: 'Bearer ' + c.e }, body: corpo(), duplex: 'half' }).then(r => r.status));
      await new Promise(r => setTimeout(r, 200)); soltar.forEach(f => f());
      assert.deepStrictEqual((await Promise.all(pedidos)).sort(), [200, 200, 200, 200, 503, 503]);
      assert.strictEqual((await req(a, 'PUT', '/v1/snapshot', contas[5].e, FOTO)).status, 200, 'depois libera');
    },
    'v4-4. conta que nunca mandou foto some em 7 dias': async () => {
      const a = ambiente(); const vazia = await parear(a, '10.7.0.1'), usada = await parear(a, '10.7.0.2');
      await req(a, 'PUT', '/v1/snapshot', usada.e, FOTO); await req(a, 'GET', '/v1/snapshot', usada.l);
      await a.sql.exec('UPDATE conta SET criado = criado - 8 * 86400'); await a.limpar();
      assert.strictEqual(await conta(a, 'conta'), 1); assert.strictEqual((await req(a, 'GET', '/v1/snapshot', usada.l)).status, 200);
      assert.strictEqual((await req(a, 'GET', '/v1/snapshot', vazia.l)).status, 401);
    },
    'vaga: conta que o outro app não leu em 48 h devolve a vaga; lida fica': async () => {
      const a = ambiente({ MAX_CONTAS: '2' }); const lida = await parear(a, '10.8.0.1'), naoLida = await parear(a, '10.8.0.2');
      for (const c of [lida, naoLida]) await req(a, 'PUT', '/v1/snapshot', c.e, FOTO);
      assert.strictEqual((await req(a, 'GET', '/v1/snapshot', lida.l)).status, 200);
      await a.sql.exec('UPDATE conta SET criado = criado - 47 * 3600'); await a.limpar(); assert.strictEqual(await conta(a, 'conta'), 2, 'antes do prazo');
      await a.sql.exec('UPDATE conta SET criado = criado - 2 * 3600'); await a.limpar(); assert.strictEqual(await conta(a, 'conta'), 1);
      assert.strictEqual((await req(a, 'GET', '/v1/snapshot', lida.l)).status, 200); assert.strictEqual((await parear(a, '10.8.0.3')).status, 201, 'vaga de volta');
    },
    'vaga: quem perdeu o prazo liga de novo com o mesmo código': async () => {
      const { a, m } = app({ MAX_CONTAS: '1' }); await m.ativar(); const leitor = m.estado().reader;
      await a.sql.exec('UPDATE conta SET criado = 0'); await a.limpar();
      await m.enviar(true); m.estado().sujo = true; await m.enviar(true); assert.strictEqual(m.estado().on, false);
      await m.ativar(); assert.strictEqual(m.estado().erro, null); assert.strictEqual(m.estado().reader, leitor);
      assert.strictEqual((await req(a, 'GET', '/v1/snapshot', leitor)).status, 200);
    },
    'cota do dia estourada: nada trava, nada se perde e chega depois': async () => {
      const { a, m } = app(); await m.ativar(); const bom = a.env.DB.prepare; a.env.DB.prepare = () => { throw new Error('cota'); };
      if (process.env.SYNC_DEV) return;
      m.estado().sujo = true; await m.enviar(true);
      assert.strictEqual(m.estado().erro, 'servidor'); assert.strictEqual(m.estado().on, true); assert(m.estado().sujo, 'continua na fila');
      a.env.DB.prepare = bom; await m.enviar(true); assert.strictEqual(m.estado().erro, null); assert.strictEqual(m.estado().sujo, false);
    },
    'sem vaga: avisa, nada é enviado e o app não insiste': async () => {
      const { a, m } = app({ MAX_CONTAS: '1' }); await parear(a); await m.ativar();
      assert.strictEqual(m.estado().erro, 'sem_vaga'); assert.strictEqual(m.estado().on, false); assert.strictEqual(m.estado().fila.length, 0);
      await m.enviar(true); assert.strictEqual(await conta(a, 'conta'), 1); assert.strictEqual(await conta(a, 'foto'), 0);
    },
    'vaga única: ativar, trocar código, apagar e ativar de novo': async () => {
      const { a, ctl, m } = app({ MAX_CONTAS: '1' });
      for (let i = 0; i < 2; i++) { await m.ativar(); assert.strictEqual(m.estado().erro, null); assert(await m.trocarCodigo()); assert.strictEqual(await conta(a, 'conta'), 1); assert(await m.apagarDados()); assert.strictEqual(await conta(a, 'conta'), 0); }
      await m.ativar(); ctl.perder = '/v1/rotate'; await m.trocarCodigo(); await m.apagarDados(); await m.ativar();
      assert.strictEqual(m.estado().erro, null); assert.strictEqual(await conta(a, 'conta'), 1);
      // apagar sem rede e religar: a vaga é liberada antes do novo pareamento
      ctl.rede = false; await m.apagarDados(); ctl.rede = true; await m.ativar();
      assert.strictEqual(m.estado().erro, null); assert.strictEqual(await conta(a, 'conta'), 1); assert.strictEqual(await conta(a, 'foto'), 1);
    },
  };
  let falhas = 0;
  for (const [nome, f] of Object.entries(casos)) {
    try { await f(); console.log('ok   ' + nome); } catch (e) { falhas++; console.log('FALHA ' + nome + ' — ' + String(e.message).split('\n')[0]); }
  }
  process.exit(falhas ? 1 : 0);
})();
