/* Atualizar por cima não perde nada: dados gravados pela versão publicada abrem iguais na nova.
   Uso: node mobile/upgrade.test.js <pasta jornada publicada> [...]   (precisa do Playwright)
   Commits das versões: Android 82 = 05d8654, 88 (loja) = 9f8c9a5; iPhone build 95 = 4808668, 1.0.2 = 3e3a7b1.
     git archive 9f8c9a5 jornada | tar x -C /tmp/android */
const { chromium } = require('playwright'), assert = require('assert'), fs = require('fs'), path = require('path');
const NOVA = path.join(__dirname, '..', 'jornada'), VELHAS = process.argv.slice(2);
const tipos = { '.js': 'text/javascript', '.html': 'text/html', '.css': 'text/css', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };
assert(VELHAS.length, 'informe a pasta jornada publicada');
(async () => {
  const b = await chromium.launch();
  // mesmo "aparelho": armazenamento do navegador (local) e o nativo (pref); loja = o que ela responde sobre a compra
  const abre = async (R, plataforma, { local, pref, loja = true }) => {
    const ctx = await b.newContext({ serviceWorkers: 'block', timezoneId: 'America/Sao_Paulo' }), p = await ctx.newPage(), erros = [], fora = [];
    p.on('pageerror', e => erros.push(e.message));
    await ctx.route('**/*', r => { const u = new URL(r.request().url()), f = path.join(R, u.pathname === '/' ? 'index.html' : u.pathname); if (u.host !== 'app.local') fora.push(u.href); u.host === 'app.local' && fs.existsSync(f) ? r.fulfill({ body: fs.readFileSync(f), contentType: tipos[path.extname(f)] }) : r.abort(); });
    await p.addInitScript(([local, pref, loja, plataforma]) => {
      if (local && !sessionStorage.ja) { sessionStorage.ja = 1; localStorage.setItem('jornada.v1', local); }
      const nada = async () => ({}); window.__pref = pref ? { 'lendario.db': pref } : {};
      const compras = async () => { if (loja === null) throw new Error('sem loja'); return { purchases: loja ? [{ productIdentifier: 'beyourhero_legend', purchaseState: '1' }] : [] }; };
      window.Capacitor = { isNativePlatform: () => true, getPlatform: () => plataforma, Plugins: {
        App: { getInfo: async () => ({ version: '1', build: '1' }), addListener: () => { }, minimizeApp: nada },
        Preferences: { get: async ({ key }) => ({ value: window.__pref[key] || null }), set: async ({ key, value }) => { window.__pref[key] = value; } },
        NativePurchases: { getProducts: async () => ({ products: [] }), restorePurchases: nada, getPurchases: compras },
      } };
    }, [local || null, pref || null, loja, plataforma]);
    await p.goto('http://app.local/'); await p.waitForTimeout(900);
    return { p, ctx, erros, fora };
  };
  // tudo o que está salvo (menos a hora da gravação) e tudo o que o jogo calcula em cima disso
  const retrato = p => p.evaluate(() => {
    const s = calc(), d = JSON.parse(localStorage.getItem('jornada.v1')); delete d.savedAt;
    return { dados: d, jogo: [s.total, s.gold, s.escudos, s.lvl, s.tier, s.bossKills, s.habDone, s.missDone, s.metaDone, s.perfect, s.bestCur, s.streaks, s.areaLv], forma: [s.tier, db.ui.gal2], chefao: s.bosses.map(x => [x.ws, x.hp, x.dmg, x.kill]), legend: premium() };
  });

  // IDs da exportação (só a versão nova tem): iguais em qualquer abertura
  const ids = p => p.evaluate(() => { const f = SYNC.montar(db, calc(), { agora: new Date(), fuso: 'America/Sao_Paulo', versao: '1', plataforma: 'x' }); return [f.habits.map(h => h.id), f.completions.map(c => c.id)]; });

  for (const velha of VELHAS) for (const plataforma of ['android', 'ios']) {
    const v = await abre(velha, plataforma, {});
    await v.p.evaluate(() => {
      OB = { step: 4, sel: new Set(['s3', 'm1', 'c1', 'r1', 'p1']) }; P = { nome: 'Teste', raca: 'humano', classe: 'guerreiro', pele: AV.SKINS[1], cabelo: 'social', corCabelo: AV.HAIRC[4], barba: 'nenhuma', oculos: false }; finishOB();
      db.ui.premium = true; db.ui.premiumDesde = '2026-11-25';
      const T = hoje();
      for (let i = 0; i < 8; i++) db.itens.push({ id: 'extra' + i, tipo: 'habito', nome: 'Hábito ' + i, area: 'saude', dif: 2, dias: [0, 1, 2, 3, 4, 5, 6], criado: addDays(T, -60), nota: '', hora: '07:00' });
      db.itens.find(i => i.id === 'extra7').arq = addDays(T, -5);
      for (let k = 1; k < 45; k++) { const d = addDays(T, -k); db.log[d] = {}; db.itens.filter(x => x.tipo === 'habito' && (k + x.id.length) % 7).forEach(h => { db.log[d][h.id] = 1; if (h.criado > d) h.criado = d; }); }
      db.criado = addDays(T, -60); db.diario[T] = { txt: 'dia bom', humor: 4 }; db.compras.push({ tipo: 'escudo', custo: 20, data: addDays(T, -10) });
      db.itens.push({ id: 'miss', tipo: 'missao', nome: 'Missão', area: 'carreira', dif: 2, criado: addDays(T, -20), nota: '', feito: addDays(T, -3) }, { id: 'epic', tipo: 'meta', nome: 'Épico', area: 'mente', dif: 2, criado: addDays(T, -30), nota: '', marcos: [{ id: 'k1', nome: 'Marco', feito: addDays(T, -2) }] });
      sincronizarTravas(); save();
    });
    // o ponto de comparação é a própria versão publicada reaberta (conquistas e nível já gravados por ela)
    await v.p.reload(); await v.p.waitForTimeout(900);
    const antes = await retrato(v.p), local = await v.p.evaluate(() => localStorage.getItem('jornada.v1')), pref = await v.p.evaluate(() => window.__pref['lendario.db']);
    assert(antes.legend && Object.keys(antes.dados.log).length === 44 && pref, 'a versão publicada gravou o cenário');
    await v.ctx.close();

    let criados = null;
    for (const [caso, ap] of [['loja confirma a compra', { local, pref }], ['sem loja/sem internet', { local, pref, loja: null }], ['só a cópia nativa', { pref }]]) {
      const n = await abre(NOVA, plataforma, ap);
      assert.deepStrictEqual(await retrato(n.p), antes, caso);
      criados = criados || await ids(n.p); assert(criados[0].length > 8 && criados[1].length > 100);
      assert.deepStrictEqual(await ids(n.p), criados, caso + ': mesmos IDs');
      await n.p.reload(); await n.p.waitForTimeout(900); assert.deepStrictEqual(await retrato(n.p), antes, caso + ' (reabrindo)');
      assert.deepStrictEqual(await ids(n.p), criados, caso + ': mesmos IDs ao reabrir');
      assert.deepStrictEqual(n.erros, []); assert.deepStrictEqual(n.fora, [], 'nenhuma chamada de rede');
      assert.strictEqual(await n.p.evaluate(() => localStorage.getItem('byh.sync')), null);
      await n.ctx.close();
    }
    // depois de atualizar, marcar continua funcionando e o histórico antigo fica
    const n = await abre(NOVA, plataforma, { local, pref });
    await n.p.evaluate(() => { diaSel = hoje(); togHab(null, 'extra0'); });
    const d = await retrato(n.p); for (const k in antes.dados.log) assert.deepStrictEqual(d.dados.log[k], antes.dados.log[k]);
    assert(d.jogo[0] > antes.jogo[0]); await n.ctx.close();
    console.log(`ok ${plataforma} a partir de ${path.basename(path.dirname(path.resolve(velha)))}: hábitos, histórico, XP, ouro, forma, chefão e Legend iguais; IDs estáveis`);
  }
  await b.close();
})().catch(e => { console.error(e.message); process.exit(1); });
