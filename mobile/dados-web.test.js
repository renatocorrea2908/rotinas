/* Dados salvos pela versão publicada abrem iguais na nova; nada se perde.
   Uso: node mobile/dados-web.test.js <pasta jornada publicada>   (precisa do Playwright) */
const { chromium } = require('playwright'), assert = require('assert'), fs = require('fs'), path = require('path');
const NOVA = path.join(__dirname, '..', 'jornada'), VELHA = process.argv[2];
const tipos = { '.js': 'text/javascript', '.html': 'text/html', '.css': 'text/css', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };
(async () => {
  const b = await chromium.launch();
  const abre = async (R, dados, { cheio, hora, fuso = 'America/Sao_Paulo' } = {}) => {
    const ctx = await b.newContext({ serviceWorkers: 'block', timezoneId: fuso }), p = await ctx.newPage(), erros = [];
    p.on('pageerror', e => erros.push(e.message));
    await ctx.route('**/*', r => { const u = new URL(r.request().url()), f = path.join(R, u.pathname === '/' ? 'index.html' : u.pathname); u.host === 'app.local' && fs.existsSync(f) ? r.fulfill({ body: fs.readFileSync(f), contentType: tipos[path.extname(f)] }) : r.abort(); });
    if (hora) await p.clock.install({ time: new Date(hora) });
    if (dados !== undefined) await p.addInitScript(([d, c]) => { if (!sessionStorage.ja) { sessionStorage.ja = 1; localStorage.setItem('jornada.v1', d); } if (c) Storage.prototype.setItem = function (k) { if (k.startsWith('jornada')) throw new Error('Quota'); }; }, [dados, !!cheio]);
    await p.goto('http://app.local/'); await p.waitForTimeout(700);
    return { p, ctx, erros, chave: k => p.evaluate(k => localStorage.getItem(k), k || 'jornada.v1') };
  };
  const retrato = p => p.evaluate(() => { const s = calc(); return JSON.stringify({ itens: db.itens, log: db.log, diario: db.diario, perfil: db.perfil, xp: s.total, ouro: s.ouro, hab: s.habDone, miss: s.missDone }); });

  // dados criados pela própria versão publicada
  const v = await abre(VELHA);
  await v.p.evaluate(() => {
    OB = { step: 4, sel: new Set(['s3', 'm1', 'c1', 'r1', 'p1']) }; P = { nome: 'Teste', raca: 'humano', classe: 'guerreiro', pele: AV.SKINS[1], cabelo: 'social', corCabelo: AV.HAIRC[4], barba: 'nenhuma', oculos: false }; finishOB();
    const T = hoje(); for (let i = 0; i < 6; i++) { const d = addDays(T, -i); db.log[d] = {}; db.itens.filter(x => x.tipo === 'habito').forEach(h => { db.log[d][h.id] = 1; h.criado = addDays(T, -10); }); }
    db.criado = addDays(T, -10); db.diario[T] = { txt: 'dia bom', humor: 4 }; save();
  });
  const dados = await v.chave(), antes = await retrato(v.p); await v.ctx.close();
  {
    const n = await abre(NOVA, dados); assert.strictEqual(await retrato(n.p), antes, 'abre igual'); assert.deepStrictEqual(n.erros, []);
    await n.p.reload(); await n.p.waitForTimeout(700); assert.strictEqual(await retrato(n.p), antes, 'reabre igual'); await n.ctx.close(); console.log('ok dados atuais');
  }
  {
    const n = await abre(NOVA, '{"perfil":{"nome":"X"'); assert((await n.p.locator('body').innerText()).includes('Não consegui ler seus dados'));
    assert.strictEqual(await n.chave('jornada.v1.copia'), '{"perfil":{"nome":"X"'); assert.deepStrictEqual(n.erros, []); await n.ctx.close(); console.log('ok cópia corrompida');
  }
  {
    const n = await abre(NOVA, dados, { cheio: true }); await n.p.evaluate(() => save());
    assert((await n.p.locator('#semsalvar').innerText()).includes('Não foi possível salvar')); assert.strictEqual(await n.chave(), dados); await n.ctx.close(); console.log('ok armazenamento cheio');
  }
  for (const fuso of ['Pacific/Auckland', 'Pacific/Honolulu']) {
    const n = await abre(NOVA, dados, { fuso }); const d = JSON.parse(await retrato(n.p)), a = JSON.parse(antes);
    assert.deepStrictEqual(d.log, a.log); assert.deepStrictEqual(d.itens, a.itens); assert.deepStrictEqual(n.erros, []); await n.ctx.close();
  }
  console.log('ok fuso');
  {
    const n = await abre(NOVA, dados, { hora: new Date().toISOString().slice(0, 10) + 'T23:59:00-03:00' });
    const antesLog = await n.p.evaluate(() => JSON.stringify(db.log)); await n.p.clock.runFor(3 * 60000);
    assert.strictEqual(await n.p.evaluate(() => JSON.stringify(db.log)), antesLog); assert.deepStrictEqual(n.erros, []); await n.ctx.close(); console.log('ok virada de dia');
  }
  { // teclado: marcar hábito sem toque
    const n = await abre(NOVA, dados); await n.p.evaluate(() => { document.querySelectorAll('.overlay,.celebra,#modal').forEach(x => x.remove()); marcarTela(); });
    const c = n.p.locator('[role=checkbox]').first(); const era = await c.getAttribute('aria-checked'); await c.focus(); await n.p.keyboard.press('Enter'); await n.p.waitForTimeout(400);
    assert.notStrictEqual(await n.p.locator('[role=checkbox]').first().getAttribute('aria-checked'), era); await n.ctx.close(); console.log('ok teclado');
  }
  { // no app: cópia local ilegível volta pelo espelho nativo, sem aviso de perda
    const ctx = await b.newContext({ serviceWorkers: 'block' }), p = await ctx.newPage(), erros = []; p.on('pageerror', e => erros.push(e.message));
    await ctx.route('**/*', r => { const u = new URL(r.request().url()), f = path.join(NOVA, u.pathname === '/' ? 'index.html' : u.pathname); u.host === 'app.local' && fs.existsSync(f) ? r.fulfill({ body: fs.readFileSync(f), contentType: tipos[path.extname(f)] }) : r.abort(); });
    await p.addInitScript(m => { localStorage.setItem('jornada.v1', '{"perfil":'); window.Capacitor = { isNativePlatform: () => true, getPlatform: () => 'android', Plugins: { Preferences: { get: async () => ({ value: m }), set: async () => { } } } }; }, dados);
    await p.goto('http://app.local/'); await p.waitForTimeout(900);
    assert.strictEqual(await p.evaluate(() => db.perfil && db.perfil.nome), 'Teste'); assert(!(await p.locator('body').innerText()).includes('Não consegui ler')); assert.deepStrictEqual(erros, []); await ctx.close(); console.log('ok espelho nativo');
  }
  await b.close();
})().catch(e => { console.error(e.message); process.exit(1); });
