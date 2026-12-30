// node sync/worker.test.mjs
import assert from 'node:assert';
import { randomBytes } from 'node:crypto';
import { ambiente } from './d1-local.mjs';

const U = 'https://sync.local';
const cod = p => p + randomBytes(32).toString('base64url');
const logs = [];
for (const m of ['log', 'info', 'warn', 'error', 'debug']) { const o = console[m]; console[m] = (...a) => { if (String(a[0]).startsWith('ok')) return o(...a); if (!String(a[0]).includes('ExperimentalWarning')) logs.push(a.join(' ')); }; } // aviso do próprio Node sobre o SQLite do teste

let a = ambiente();
const comAceite = (rota, c) => rota === '/v1/pair' && c && typeof c === 'object' && !('consent_version' in c) ? Object.assign({ consent_version: '2026-12-29' }, c) : c;
const req = (metodo, rota, codigo, corpo, ip = '10.0.0.1') => (corpo = comAceite(rota, corpo), a.buscar(U + rota, { method: metodo, headers: Object.assign({ 'cf-connecting-ip': ip }, codigo ? { authorization: 'Bearer ' + codigo } : {}), body: corpo === undefined ? undefined : typeof corpo === 'string' ? corpo : JSON.stringify(corpo) }));
const foto = extra => JSON.stringify(Object.assign({ schema: 'be-your-hero/export', schema_version: 1 }, extra));

const e = cod('byhw_'), l = cod('byhr_');
assert.strictEqual((await req('POST', '/v1/pair', e, { reader_code: l })).status, 201);
assert.strictEqual((await req('POST', '/v1/pair', e, { reader_code: l })).status, 200);
assert.strictEqual((await req('GET', '/v1/snapshot', l)).status, 404);
console.log('ok pareamento');

const guardado = JSON.stringify(await a.sql.prepare('SELECT * FROM conta').all());
assert(!guardado.includes(e.slice(5)) && !guardado.includes(l.slice(5)));
console.log('ok só o resumo dos códigos é guardado');

assert.strictEqual((await req('PUT', '/v1/snapshot', l, foto({}))).status, 401, 'leitura não grava');
assert.strictEqual((await req('POST', '/v1/events', l, { events: [] })).status, 401, 'leitura não grava evento');
assert.strictEqual((await req('DELETE', '/v1/data', l)).status, 401, 'leitura não apaga');
assert.strictEqual((await req('GET', '/v1/snapshot', e)).status, 401, 'código do aparelho não lê');
console.log('ok código de leitura separado');

const ev = [{ event_id: 'a', type: 'habit_completed' }, { event_id: 'b', type: 'habit_uncompleted' }];
for (let i = 0; i < 2; i++) assert.strictEqual((await req('POST', '/v1/events', e, { events: ev })).status, 200);
let r = await (await req('GET', '/v1/events', l)).json();
assert.deepStrictEqual(r.events.map(x => x.event_id), ['a', 'b']);
assert.deepStrictEqual((await (await req('GET', '/v1/events?after=' + r.next_after, l)).json()).events, []);
console.log('ok reenvio não duplica e a ordem se mantém');

const grande = foto({ habits: [{ name: 'Treinar 💪'.repeat(120000) }] });
assert.strictEqual((await req('PUT', '/v1/snapshot', e, grande)).status, 200);
assert(await a.linhas('foto') > 1);
assert.strictEqual(await (await req('GET', '/v1/snapshot', l)).text(), grande);
assert.strictEqual((await req('PUT', '/v1/snapshot', e, foto({ v: 2 }))).status, 200);
assert.strictEqual(await (await req('GET', '/v1/snapshot', l)).text(), foto({ v: 2 }));
console.log('ok foto em partes volta idêntica e substitui a anterior');

assert.strictEqual((await req('PUT', '/v1/snapshot', e, foto({ x: 'a'.repeat(4 * 1024 * 1024) }))).status, 413);
assert.strictEqual((await req('POST', '/v1/events', e, { events: [{ event_id: 'z', type: 'x', p: 'a'.repeat(140000) }] })).status, 413);
assert.strictEqual((await req('POST', '/v1/events', e, { events: Array.from({ length: 101 }, (_, i) => ({ event_id: 'n' + i, type: 'x' })) })).status, 400);
assert.strictEqual((await req('PUT', '/v1/snapshot', e, '{"outra":1}')).status, 400);
console.log('ok limites de tamanho');

const e2 = cod('byhw_'), l2 = cod('byhr_'), troca = { device_code: e2, reader_code: l2 };
assert.strictEqual((await req('POST', '/v1/rotate', e, troca)).status, 200);
assert.strictEqual((await req('POST', '/v1/rotate', e, troca)).status, 200, 'resposta perdida pode repetir');
assert.strictEqual((await req('GET', '/v1/snapshot', l)).status, 401);
assert.strictEqual((await req('PUT', '/v1/snapshot', e, foto({}))).status, 401);
assert.strictEqual(await (await req('GET', '/v1/snapshot', l2)).text(), foto({ v: 2 }));
console.log('ok código novo invalida o antigo e mantém os dados');

assert.deepStrictEqual(await (await req('DELETE', '/v1/data', e2)).json(), { deleted: true });
for (const t of ['conta', 'evento', 'foto', 'aceite', 'movida']) assert.strictEqual(await a.linhas(t), 0, t);
assert.strictEqual((await req('GET', '/v1/snapshot', l2)).status, 401);
assert.strictEqual((await req('DELETE', '/v1/data', e2)).status, 200, 'apagar de novo não dá erro');
console.log('ok apagar remove tudo');

for (let i = 0; i < 20; i++) assert.strictEqual((await req('GET', '/v1/snapshot', cod('byhr_'), undefined, '10.9.9.9')).status, 401);
assert.strictEqual((await req('GET', '/v1/snapshot', cod('byhr_'), undefined, '10.9.9.9')).status, 429);
assert.strictEqual((await req('POST', '/v1/pair', cod('byhw_'), { reader_code: cod('byhr_') }, '10.9.9.9')).status, 429);
assert(!JSON.stringify(await a.sql.prepare('SELECT * FROM limite').all()).includes('10.9.9.9'), 'IP não é guardado em claro');
console.log('ok limite de tentativas');

for (let i = 0; i < 10; i++) assert.strictEqual((await req('POST', '/v1/pair', cod('byhw_'), { reader_code: cod('byhr_') }, '10.2.2.2')).status, 201);
assert.strictEqual((await req('POST', '/v1/pair', cod('byhw_'), { reader_code: cod('byhr_') }, '10.2.2.2')).status, 429);
a = ambiente({ MAX_CONTAS: '1' });
assert.strictEqual((await req('POST', '/v1/pair', cod('byhw_'), { reader_code: cod('byhr_') })).status, 201);
assert.strictEqual((await req('POST', '/v1/pair', cod('byhw_'), { reader_code: cod('byhr_') })).status, 503);
console.log('ok limite de contas e de pareamentos');

await a.sql.exec('UPDATE conta SET visto = 0');
await a.limpar();
assert.strictEqual((await a.sql.prepare('SELECT COUNT(*) n FROM conta').get()).n, 0);
console.log('ok limpeza de contas sem uso há 1 ano');

// consentimento: conta nova exige, guarda versão e data; some com a conta
a = ambiente();
const c1 = cod('byhw_'), c1l = cod('byhr_');
r = await req('POST', '/v1/pair', c1, JSON.stringify({ reader_code: c1l }));
assert.strictEqual(r.status, 400); assert.strictEqual((await r.json()).error, 'sem_consentimento'); assert.strictEqual(await a.linhas('conta'), 0);
assert.strictEqual((await req('POST', '/v1/pair', c1, { reader_code: c1l })).status, 201);
let ac = await a.sql.prepare('SELECT versao, em FROM aceite').get(); assert.strictEqual(ac.versao, '2026-12-29'); assert(ac.em > 0);
assert.strictEqual((await req('POST', '/v1/pair', c1, { reader_code: c1l, consent_version: '2027-01-15' })).status, 200);
assert.strictEqual((await a.sql.prepare('SELECT versao FROM aceite').get()).versao, '2027-01-15');
const aceite = async () => a.sql.prepare('SELECT em FROM aceite').get();
for (const [ato, muda] of [['um', true], ['um', false], ['dois', true]]) {
  await a.sql.exec('UPDATE aceite SET em = 1');
  await req('POST', '/v1/pair', c1, { reader_code: c1l, consent_version: '2027-01-15', consent_id: ato });
  assert.strictEqual((await aceite()).em > 1, muda, ato);
}
console.log('ok consentimento registrado com versão e data; só confirmação nova muda a data');

// prazo de 12 meses: só o envio do app renova
await req('PUT', '/v1/snapshot', c1, foto({}));
await a.sql.exec('UPDATE conta SET visto = 5');
assert.strictEqual((await req('GET', '/v1/snapshot', c1l)).status, 200);
assert.strictEqual((await a.sql.prepare('SELECT visto FROM conta').get()).visto, 5, 'ler não renova');
await req('PUT', '/v1/snapshot', c1, foto({}));
assert((await a.sql.prepare('SELECT visto FROM conta').get()).visto > 5, 'enviar renova');
await a.sql.exec('UPDATE conta SET visto = 0'); await a.limpar();
for (const t of ['conta', 'foto', 'aceite', 'movida', 'com_foto', 'lida']) assert.strictEqual(await a.linhas(t), 0, t);
console.log('ok leitura não adia o apagamento; a limpeza apaga também o banco da conta');

// conta criada antes do objeto próprio: hábitos passam para lá sem perder nada
a = ambiente({ MAX_CONTAS: '1' });
const v = cod('byhw_'), vl = cod('byhr_');
const sha = async t => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t)))].map(x => x.toString(16).padStart(2, '0')).join('');
const agoraS = Math.floor(Date.now() / 1000);
await a.sql.exec(`INSERT INTO conta VALUES ('velha', '${await sha(v)}', '${await sha(vl)}', ${agoraS}, ${agoraS})`);
await a.sql.exec(`INSERT INTO foto VALUES ('velha', 0, '{"schema":"be-your-hero/export","a":"', ${agoraS}), ('velha', 1, 'xyz"}', ${agoraS})`);
for (const i of [7, 9]) await a.sql.exec(`INSERT INTO evento (seq, conta, event_id, corpo, recebido) VALUES (${i}, 'velha', 'v${i}', '{"event_id":"v${i}","type":"x"}', ${agoraS})`);
const inteira = '{"schema":"be-your-hero/export","a":"xyz"}';
// dois pedidos juntos logo na primeira vez
const juntos = await Promise.all([req('GET', '/v1/snapshot', vl), req('POST', '/v1/events', v, { events: [{ event_id: 'novo', type: 'x' }] })]);
assert.deepStrictEqual(juntos.map(x => x.status), [200, 200]); assert.strictEqual(await juntos[0].text(), inteira);
r = await (await req('GET', '/v1/events', vl)).json();
assert.deepStrictEqual(r.events.map(x => x.event_id), ['v7', 'v9', 'novo']); assert.deepStrictEqual((await (await req('GET', '/v1/events?after=7', vl)).json()).events.length, 2, 'o ponto de leitura do leitor continua valendo');
assert.strictEqual((await a.sql.prepare("SELECT (SELECT COUNT(*) FROM foto) + (SELECT COUNT(*) FROM evento) n").get()).n, 0, 'nada fica no banco central');
assert.strictEqual(await (await req('GET', '/v1/snapshot', vl)).text(), inteira);
assert.strictEqual((await req('PUT', '/v1/snapshot', v, foto({ v: 3 }))).status, 200);
assert.strictEqual(await (await req('GET', '/v1/snapshot', vl)).text(), foto({ v: 3 }));
await a.sql.exec('UPDATE conta SET criado = 0'); await a.limpar();
assert.strictEqual(await a.linhas('conta'), 1, 'conta antiga não cai na regra dos 7 dias');
console.log('ok conta antiga passa para o banco próprio sem perder dado');

assert.strictEqual((await req('OPTIONS', '/v1/events')).status, 204);
a = ambiente(); a.env.DB.prepare = () => { throw new Error('segredo: Treinar'); };
r = await req('GET', '/v1/snapshot', cod('byhr_'));
assert.strictEqual(r.status, 500); assert(!(await r.text()).includes('Treinar'));
assert.deepStrictEqual(logs, [], 'o serviço não escreve nada em log');
console.log('ok nada em log e erro sem detalhe');
