// node sync/worker.test.mjs
import assert from 'node:assert';
import { randomBytes } from 'node:crypto';
import { ambiente } from './d1-local.mjs';

const U = 'https://sync.local';
const cod = p => p + randomBytes(32).toString('base64url');
const logs = [];
for (const m of ['log', 'info', 'warn', 'error', 'debug']) { const o = console[m]; console[m] = (...a) => { if (String(a[0]).startsWith('ok')) return o(...a); if (!String(a[0]).includes('ExperimentalWarning')) logs.push(a.join(' ')); }; } // aviso do próprio Node sobre o SQLite do teste

let a = ambiente();
const req = (metodo, rota, codigo, corpo, ip = '10.0.0.1') => a.buscar(U + rota, { method: metodo, headers: Object.assign({ 'cf-connecting-ip': ip }, codigo ? { authorization: 'Bearer ' + codigo } : {}), body: corpo === undefined ? undefined : typeof corpo === 'string' ? corpo : JSON.stringify(corpo) });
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
assert((await a.sql.prepare('SELECT COUNT(*) n FROM foto').get()).n > 1);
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
for (const t of ['conta', 'evento', 'foto']) assert.strictEqual((await a.sql.prepare(`SELECT COUNT(*) n FROM ${t}`).get()).n, 0, t);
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

assert.strictEqual((await req('OPTIONS', '/v1/events')).status, 204);
a = ambiente(); a.env.DB.prepare = () => { throw new Error('segredo: Treinar'); };
r = await req('GET', '/v1/snapshot', cod('byhr_'));
assert.strictEqual(r.status, 500); assert(!(await r.text()).includes('Treinar'));
assert.deepStrictEqual(logs, [], 'o serviço não escreve nada em log');
console.log('ok nada em log e erro sem detalhe');
