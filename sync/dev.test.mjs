// node sync/dev.test.mjs [pasta jornada anterior] [pastas publicadas...]
// Roda contra o Durable Object de verdade (wrangler dev local, sem tocar na conta Cloudflare).
import assert from 'node:assert';
import { spawn, spawnSync } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const AQUI = fileURLToPath(new URL('.', import.meta.url)), RAIZ = join(AQUI, '..');
const PORTA = 8799, DEV = `http://127.0.0.1:${PORTA}`;
const env = { ...process.env, CLOUDFLARE_CF_FETCH_ENABLED: 'false', WRANGLER_SEND_METRICS: 'false', CI: '1' };
const dados = mkdtempSync(join(tmpdir(), 'byh-dev-'));
let saida = '';

async function subir(config, extra = []) {
  const p = spawn('npx', ['--yes', 'wrangler', 'dev', '-c', config, '--port', String(PORTA), '--ip', '127.0.0.1', '--persist-to', dados, ...extra], { cwd: AQUI, env, detached: true });
  p.stdout.on('data', d => { saida += d; }); p.stderr.on('data', d => { saida += d; });
  for (let i = 0; i < 120; i++) {
    await new Promise(r => setTimeout(r, 500));
    if (p.exitCode !== null) break;
    if (/Ready on/.test(saida)) return p;
  }
  throw new Error('wrangler dev não subiu:\n' + saida.slice(-2000));
}
async function descer(p) { const fim = new Promise(r => p.on('exit', r)); process.kill(-p.pid, 'SIGTERM'); await fim; await new Promise(r => setTimeout(r, 1000)); saida = ''; }

const cod = p => p + randomBytes(32).toString('base64url');
const req = (metodo, rota, codigo, corpo) => fetch(DEV + rota, { method: metodo, headers: codigo ? { authorization: 'Bearer ' + codigo } : {}, body: corpo });
const FOTO = '{"schema":"be-your-hero/export","v":1}';
const vars = ['--var', 'SEGREDO_IP:segredo-so-de-teste', '--var', 'JURISDICAO:local', '--test-scheduled'];

let p;
try {
  // 1. configuração de produção: vaga única disputada, reinício, limpeza por cron, objeto sem acesso direto
  p = await subir(join(AQUI, 'wrangler.toml'), vars);
  const pares = [0, 1].map(() => ({ e: cod('byhw_'), l: cod('byhr_') }));
  const st = await Promise.all(pares.map(c => req('POST', '/v1/pair', c.e, JSON.stringify({ reader_code: c.l, consent_version: '2026-12-29' })).then(r => r.status)));
  assert.deepStrictEqual([...st].sort(), [201, 503]);
  console.log('ok dois pedidos ao mesmo tempo: só um ocupa a vaga');
  const dono = pares[st.indexOf(201)];
  assert.strictEqual((await req('PUT', '/v1/snapshot', dono.e, FOTO)).status, 200);
  for (const rota of ['/__sql', '/__lote', '/__limpar']) assert.strictEqual((await req('POST', rota, null, '{}')).status, 404);
  console.log('ok produção não tem rota para o banco');
  await descer(p); p = await subir(join(AQUI, 'wrangler.toml'), vars);
  assert.strictEqual(await (await req('GET', '/v1/snapshot', dono.l)).text(), FOTO);
  assert.strictEqual((await req('POST', '/v1/pair', cod('byhw_'), JSON.stringify({ reader_code: cod('byhr_'), consent_version: '2026-12-29' }))).status, 503);
  console.log('ok dados e vaga sobrevivem a reinício');
  assert.strictEqual((await fetch(DEV + '/__scheduled?cron=17+*+*+*+*')).status, 200);
  assert.strictEqual((await req('GET', '/v1/snapshot', dono.l)).status, 200);
  console.log('ok limpeza por cron passa pelo objeto e não apaga conta em uso');
  await descer(p); p = null;

  // 2. os testes de sempre, com o banco dentro do objeto
  p = await subir(join(AQUI, 'teste', 'wrangler.toml'));
  process.env.SYNC_DEV = DEV;
  const { ambiente } = await import('./d1-local.mjs');
  const a = ambiente();
  const uma = "INSERT INTO limite VALUES ('x', 1, 1)";
  assert.deepStrictEqual(await a.lote([uma, uma]), { ok: false });
  assert.strictEqual((await a.sql.prepare('SELECT COUNT(*) n FROM limite').get()).n, 0);
  console.log('ok lote que falha no meio não deixa nada');

  const [anterior, ...publicadas] = process.argv.slice(2);
  const testes = [['sync/worker.test.mjs'], ['mobile/argus.test.js'], ['mobile/sync.test.js'], ['mobile/sync-web.test.js', ...(anterior ? [anterior] : [])]];
  if (publicadas.length) testes.push(['mobile/upgrade.test.js', ...publicadas]);
  let falhas = 0;
  for (const args of testes) {
    const codigo = await new Promise(r => spawn('node', args, { cwd: RAIZ, env: { ...env, SYNC_DEV: DEV }, stdio: 'inherit' }).on('exit', r));
    console.log(`${codigo ? 'FALHA' : 'ok'} === ${args[0]} no objeto`); if (codigo) falhas++;
  }
  assert(!saida.includes('Treinar') && !/byh[wr]_/.test(saida), 'conteúdo ou código na saída do servidor');
  console.log('ok nada de conteúdo ou código na saída do servidor');
  process.exitCode = falhas ? 1 : 0;
} finally {
  if (p) await descer(p);
  rmSync(dados, { recursive: true, force: true });
}
