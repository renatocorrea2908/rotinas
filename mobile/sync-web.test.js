/* O app de verdade no navegador, com o serviço em memória.
   Uso: node mobile/sync-web.test.js [pasta jornada anterior]   (precisa do Playwright)
   Com a pasta anterior, confere também que XP, ouro e o resto do jogo não mudaram. */
const { chromium } = require('playwright'), assert = require('assert'), fs = require('fs'), path = require('path');
const NOVA = path.join(__dirname, '..', 'jornada'), VELHA = process.argv[2];
const tipos = { '.js': 'text/javascript', '.html': 'text/html', '.css': 'text/css', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };
const dorme = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const { ambiente } = await import('../sync/d1-local.mjs');
  const a = ambiente();
  const b = await chromium.launch();
  let rede = true;
  const abre = async (R, dados, plat = 'android') => {
    const ctx = await b.newContext({ serviceWorkers: 'block', timezoneId: 'America/Sao_Paulo', viewport: { width: 390, height: 844 } }), p = await ctx.newPage(), erros = [], fora = [];
    p.on('pageerror', e => erros.push(e.message));
    await ctx.route('**/*', async r => {
      const q = r.request(), u = new URL(q.url()), f = path.join(R, u.pathname === '/' ? 'index.html' : u.pathname);
      if (u.host === 'app.local') return fs.existsSync(f) ? r.fulfill({ body: fs.readFileSync(f), contentType: tipos[path.extname(f)] }) : r.abort();
      fora.push(q.method() + ' ' + q.url());
      if (u.host !== 'sync.fineapps.com.br' || !rede) return r.abort();
      const x = await a.buscar(q.url(), { method: q.method(), headers: await q.allHeaders(), body: q.postData() ?? undefined });
      r.fulfill({ status: x.status, headers: Object.fromEntries(x.headers), body: await x.text() });
    });
    await p.addInitScript(([d, plat]) => {
      window.__plat = plat;
      if (d && !localStorage.getItem('jornada.v1')) localStorage.setItem('jornada.v1', d);
      const nada = async () => ({}); window.__arquivos = []; window.__pref = {};
      window.Capacitor = { isNativePlatform: () => true, getPlatform: () => window.__plat, Plugins: {
        App: { getInfo: async () => ({ version: '1.1.0', build: '1' }), addListener: () => { }, minimizeApp: nada },
        Preferences: { get: async ({ key }) => ({ value: window.__pref[key] || null }), set: async ({ key, value }) => { window.__pref[key] = value; } },
        Filesystem: { writeFile: async o => { window.__arquivos.push(o); return { uri: 'file:///' + o.path }; } }, Share: { share: nada },
      } };
    }, [dados || null, plat]);
    await p.goto('http://app.local/'); await p.waitForTimeout(900);
    return { p, ctx, erros, fora };
  };
  const semear = p => p.evaluate(() => {
    OB = { step: 4, sel: new Set(['s3', 'm1', 'c1', 'r1', 'p1']) }; P = { nome: 'Arthur', raca: 'humano', classe: 'guerreiro', pele: AV.SKINS[1], cabelo: 'social', corCabelo: AV.HAIRC[4], barba: 'nenhuma', oculos: false }; finishOB();
    const T = hoje(); for (let i = 1; i < 9; i++) { const d = addDays(T, -i); db.log[d] = {}; db.itens.filter(x => x.tipo === 'habito').forEach(h => { db.log[d][h.id] = 1; h.criado = addDays(T, -10); }); }
    db.criado = addDays(T, -10); db.diario[T] = { txt: 'DIARIO-PRIVADO', humor: 4 }; save();
  });
  const retrato = p => p.evaluate(() => { const s = calc(); return JSON.stringify([s.total, s.gold, s.escudos, s.lvl, s.bossKills, s.metaDone, s.perfect, s.streaks, s.bosses.map(x => [x.ws, x.hp, x.dmg])]); });
  const limparTela = p => p.evaluate(() => { document.querySelectorAll('#modal,.overlay,#lvlup,.celebra').forEach(x => x.remove()); });
  const marcar = p => p.evaluate(() => { diaSel = hoje(); togHab(null, db.itens.find(i => i.tipo === 'habito').id); });
  const foto = async leitor => (await a.buscar('https://sync.local/v1/snapshot', { headers: { authorization: 'Bearer ' + leitor } })).json();

  const n = await abre(NOVA); await semear(n.p); await limparTela(n.p);
  const dados = await n.p.evaluate(() => localStorage.getItem('jornada.v1'));

  // desligada (padrão): usa o app e nada sai
  await marcar(n.p); await marcar(n.p); await marcar(n.p);
  await n.p.evaluate(() => { dispatchEvent(new Event('online')); document.dispatchEvent(new Event('visibilitychange')); config(); });
  await dorme(1500);
  assert.deepStrictEqual(n.fora, []); assert.strictEqual(await n.p.evaluate(() => localStorage.getItem('byh.sync') || window.__pref['byh.sync'] || null), null);
  assert((await n.p.locator('#syncSec').innerText()).includes('Nada sai do aparelho'));
  console.log('ok desligada: zero chamadas de rede e nada gravado');

  if (VELHA) {
    const v = await abre(VELHA, dados), w = await abre(NOVA, dados);
    assert.strictEqual(await retrato(w.p), await retrato(v.p)); await limparTela(v.p); await limparTela(w.p);
    await marcar(v.p); await marcar(w.p); assert.strictEqual(await retrato(w.p), await retrato(v.p)); assert.deepStrictEqual(v.fora, []);
    await v.ctx.close(); await w.ctx.close(); console.log('ok XP, ouro, escudos e chefão iguais aos da versão anterior');
  }

  // exportação
  await dorme(1500); await limparTela(n.p); await n.p.evaluate(() => config());
  await n.p.getByRole('button', { name: 'Exportar meus dados' }).click(); await dorme(300);
  const arq = await n.p.evaluate(() => window.__arquivos.at(-1)), ex = JSON.parse(arq.data);
  assert(/^be-your-hero-export-\d{4}-\d\d-\d\d\.json$/.test(arq.path)); assert.strictEqual(ex.app_version, '1.1.0'); assert.strictEqual(ex.platform, 'android');
  assert(!arq.data.includes('DIARIO-PRIVADO')); assert(ex.completions.some(c => c.xp_earned > 0)); // dia fora da agenda do hábito vale 0, como no jogo
  assert(ex.completions.some(c => c.completed_at), 'marcação feita agora tem hora');
  if (process.env.EXEMPLO) fs.writeFileSync(process.env.EXEMPLO, arq.data);
  assert.deepStrictEqual(n.fora, []); console.log('ok exportar abre o compartilhamento, sem rede');

  // backup no app instalado (Android e iPhone): vai pela folha de compartilhar e volta pelo importar
  const dbAtual = await n.p.evaluate(() => localStorage.getItem('jornada.v1'));
  for (const plat of ['android', 'ios']) {
    const x = await abre(NOVA, dbAtual, plat); await limparTela(x.p); await x.p.evaluate(() => config());
    await x.p.getByRole('button', { name: 'Exportar backup' }).click(); await dorme(300);
    const b = await x.p.evaluate(() => window.__arquivos.at(-1));
    assert(b, plat + ': nada foi compartilhado');
    assert(/^jornada-backup-\d{4}-\d\d-\d\d\.json$/.test(b.path)); assert(!/byh[wr]_/.test(b.data), 'backup sem código de sincronização');
    const j = JSON.parse(b.data), antes = JSON.parse(dbAtual);
    assert.deepStrictEqual([j.perfil, j.itens, j.log, j.diario], [antes.perfil, antes.itens, antes.log, antes.diario]);
    assert.deepStrictEqual(x.fora, []); await x.ctx.close();
  }
  console.log('ok exportar backup no app instalado (Android e iPhone)');

  // consentimento: recusar não liga
  await n.p.getByRole('button', { name: 'Ligar sincronização' }).click(); await dorme(200);
  if (process.env.TELAS) await n.p.screenshot({ path: process.env.TELAS + '/consentimento.png' });
  await n.p.getByRole('button', { name: 'Agora não' }).click(); await dorme(500); assert.deepStrictEqual(n.fora, []);
  await n.p.getByRole('button', { name: 'Ligar sincronização' }).click();
  // as três caixas nascem desmarcadas e só as três juntas liberam o botão
  const ativar = n.p.getByRole('button', { name: 'Ativar sincronização' }), caixas = n.p.locator('.aceite');
  assert.strictEqual(await caixas.count(), 3); assert(await ativar.isDisabled());
  for (let i = 0; i < 3; i++) assert(!await caixas.nth(i).isChecked());
  for (let fora = 0; fora < 3; fora++) {
    for (let i = 0; i < 3; i++) await caixas.nth(i).setChecked(i !== fora);
    assert(await ativar.isDisabled(), 'sem a caixa ' + fora);
  }
  assert.deepStrictEqual(n.fora, []);
  for (let i = 0; i < 3; i++) await caixas.nth(i).check();
  if (process.env.TELAS) await n.p.screenshot({ path: process.env.TELAS + '/consentimento-marcado.png' });
  await ativar.click(); await dorme(1200);
  assert.strictEqual((await a.sql.prepare('SELECT versao FROM aceite').get()).versao, await n.p.evaluate(() => SYNC.CONSENTIMENTO));
  const leitor = await n.p.evaluate(() => sync.estado().reader);
  assert.strictEqual((await foto(leitor)).hero.name, 'Arthur');
  if (process.env.TELAS) { await n.p.locator('#syncSec').scrollIntoViewIfNeeded(); await n.p.screenshot({ path: process.env.TELAS + '/ligada.png' }); }
  console.log('ok consentimento e ativação');

  // marca sem internet, fecha a aba, reabre com internet
  await limparTela(n.p); rede = false;
  const antes = (await foto(leitor)).completions.length;
  await marcar(n.p); await dorme(800);
  const marcou = await n.p.evaluate(() => Object.keys(db.log[hoje()] || {}).length);
  const salvo = await n.p.evaluate(() => [localStorage.getItem('jornada.v1'), localStorage.getItem('byh.sync')]);
  await n.p.reload(); await n.p.waitForTimeout(900);
  assert.strictEqual(await n.p.evaluate(() => localStorage.getItem('jornada.v1') && sync.estado().fila.length > 0), true);
  rede = true; await n.p.evaluate(() => dispatchEvent(new Event('online'))); await dorme(1000);
  const depois = await foto(leitor);
  assert.strictEqual(Math.abs(depois.completions.length - antes), 1); const novo0 = leitor; assert.strictEqual(await n.p.evaluate(() => sync.estado().fila.length), 0);
  assert(marcou >= 0 && salvo[1]); console.log('ok sem internet: chega ao reabrir, sozinho');

  // desligar oferece apagar; "só desligar" mantém os dados e avisa que o outro app ainda lê
  await limparTela(n.p); await n.p.evaluate(() => config());
  await n.p.getByRole('button', { name: 'Desligar sincronização' }).click(); await dorme(200);
  assert((await n.p.locator('#modal').innerText()).includes('o outro app ainda pode ler'));
  if (process.env.TELAS) await n.p.screenshot({ path: process.env.TELAS + '/desligar.png' });
  await n.p.getByRole('button', { name: 'Só desligar' }).click(); await dorme(300);
  assert(await a.linhas('foto') > 0); assert.strictEqual(await n.p.evaluate(() => sync.estado().on), false);
  await n.p.getByRole('button', { name: 'Ligar sincronização' }).click();
  for (let i = 0; i < 3; i++) await n.p.locator('.aceite').nth(i).check();
  await n.p.getByRole('button', { name: 'Ativar sincronização' }).click(); await dorme(1000);
  console.log('ok desligar: apagar ou só desligar');

  // quem ligou antes do texto atual (sem aceite gravado) para de enviar até aceitar
  await limparTela(n.p); const q0 = n.fora.length;
  await n.p.evaluate(() => { const e = sync.estado(); delete e.consent; localStorage.setItem('byh.sync', JSON.stringify(e)); window.__pref['byh.sync'] = JSON.stringify(e); });
  await n.p.reload(); await n.p.waitForTimeout(900); await n.p.evaluate(() => config());
  assert((await n.p.locator('#syncSec').innerText()).includes('Nada é enviado até você ler')); assert.strictEqual(n.fora.length, q0);
  await n.p.getByRole('button', { name: 'Ligar sincronização' }).click();
  for (let i = 0; i < 3; i++) await n.p.locator('.aceite').nth(i).check();
  await n.p.getByRole('button', { name: 'Ativar sincronização' }).click(); await dorme(1000);
  assert.strictEqual(await n.p.evaluate(() => sync.estado().reader), novo0);
  console.log('ok texto novo: pede o consentimento de novo e mantém o mesmo código');

  // código novo, depois apagar
  await limparTela(n.p); await n.p.evaluate(() => config());
  await n.p.getByRole('button', { name: /Gerar novo código/ }).click(); await n.p.getByRole('button', { name: 'Gerar novo', exact: true }).click(); await dorme(1000);
  const novo = await n.p.evaluate(() => sync.estado().reader); assert.notStrictEqual(novo, leitor);
  assert.strictEqual((await a.buscar('https://sync.local/v1/snapshot', { headers: { authorization: 'Bearer ' + leitor } })).status, 401);
  await n.p.getByRole('button', { name: 'Apagar meus dados sincronizados' }).click(); await n.p.getByRole('button', { name: 'Apagar', exact: true }).click(); await dorme(1200);
  assert.strictEqual(await a.linhas('foto'), 0);
  assert((await n.p.locator('#syncSec').innerText()).includes('apagados do servidor'));
  const chamadas = n.fora.length; await limparTela(n.p); await marcar(n.p); await dorme(900); assert.strictEqual(n.fora.length, chamadas);
  console.log('ok código novo, apagar e confirmação na tela');

  assert.deepStrictEqual(n.erros, []); assert(n.fora.every(u => u.includes('//sync.fineapps.com.br/') && !u.includes('byhw_') && !u.includes('byhr_')));
  await b.close(); console.log('ok sem erro de tela e sem código na URL');
})().catch(e => { console.error(e); process.exit(1); });
