/* Dados antigos e estragados: nada pode perder histórico. Uso: node dados.test.js (precisa do Playwright). */
const { chromium } = require('playwright'), assert = require('assert'), fs = require('fs'), path = require('path');
const R = path.join(__dirname, 'www'), tipos = { '.js': 'text/javascript', '.html': 'text/html', '.css': 'text/css', '.svg': 'image/svg+xml' };
const perfil = { faixa: 'adulto', corpo: 'a1', local: 'academia', meta: 'atletico' };
(async () => {
  const b = await chromium.launch();
  const abre = async (dados, { fuso = 'America/Sao_Paulo', hora, antes, cheio } = {}) => {
    const ctx = await b.newContext({ viewport: { width: 390, height: 800 }, timezoneId: fuso }), p = await ctx.newPage(), erros = [];
    p.on('pageerror', e => erros.push(e.message));
    await ctx.route('**/*', r => { const u = new URL(r.request().url()), f = path.join(R, u.pathname === '/' ? 'index.html' : u.pathname); fs.existsSync(f) ? r.fulfill({ body: fs.readFileSync(f), contentType: tipos[path.extname(f)] }) : r.fulfill({ status: 404 }); });
    if (hora) await p.clock.install({ time: new Date(hora) });
    await p.addInitScript(([d, cheio]) => { if (!sessionStorage.ja) { sessionStorage.ja = 1; if (d !== null) localStorage.setItem('byhf.v1', d); } if (cheio) Storage.prototype.setItem = function (k) { if (k.startsWith('byhf')) throw new Error('QuotaExceededError'); }; }, [dados, !!cheio]);
    await p.goto('http://app.local/'); await p.waitForTimeout(400);
    return { p, ctx, erros, chave: k => p.evaluate(k => localStorage.getItem(k), k || 'byhf.v1') };
  };
  const sessao = (data, itens) => ({ data, itens }), item = (id, feitas) => ({ id, dif: 2, series: 3, feitas, cargas: [20] });
  const base = o => JSON.stringify({ perfil, sessoes: [sessao('2026-12-01', [item('flexao', 3), item('saiu-do-app', 2)])], treino: [['flexao', 3]], vistos: [], ...o });
  const series = d => JSON.parse(d).sessoes.reduce((n, s) => n + s.itens.reduce((a, i) => a + i.feitas, 0), 0);
  const nav = (p, i) => p.locator('#nav button').nth(i).click();
  const fecha = async p => { while (await p.locator('.veu').count()) await p.locator('.veu button').last().click(); };

  { // cópia ilegível: guarda o original e avisa
    const a = await abre('{"perfil":{"peso":98.5},"sessoes":[{"data":"2026-12-0');
    assert((await a.p.locator('body').innerText()).includes('Não consegui ler seus dados'));
    const c = await a.chave('byhf.v1.copia'); assert(c.startsWith('{"perfil"') && c.includes('sessoes') && !c.includes('98.5'), c);
    assert.deepStrictEqual(a.erros, []); await a.ctx.close(); console.log('ok ilegível');
  }
  { // exercício que saiu da biblioteca e versão mais nova
    const a = await abre(base({ v: 9, campoNovo: { x: 1 } })); await fecha(a.p); await nav(a.p, 2);
    assert((await a.p.locator('body').innerText()).includes('Exercício que saiu do app: 2 de 3'));
    await nav(a.p, 3); await nav(a.p, 0); await a.p.reload(); await a.p.waitForTimeout(400); await fecha(a.p);
    const d = await a.chave(); assert.strictEqual(series(d), 5); assert(d.includes('campoNovo') && d.includes('saiu-do-app'));
    assert(await a.chave('byhf.v1.copia'), 'cópia da versão mais nova');
    assert.deepStrictEqual(a.erros, []); await a.ctx.close(); console.log('ok versão nova e exercício fora');
  }
  { // formato antigo com peso na chave principal: sai dela e o histórico fica
    const a = await abre(base({ perfil: { ...perfil, peso: 98.5, alvo: 61 } })); await fecha(a.p);
    const d = await a.chave(); assert(!d.includes('98.5'), d); assert.strictEqual(series(d), 5);
    assert.deepStrictEqual(JSON.parse(await a.chave('byhf.pesos')), { peso: 98.5, alvo: 61 }); await a.ctx.close(); console.log('ok peso antigo');
  }
  { // armazenamento cheio: avisa e não estraga o que já existe
    const d0 = base(), a = await abre(d0, { cheio: true }); await fecha(a.p); await nav(a.p, 1); await a.p.locator('.grade .mais').nth(2).click();
    assert((await a.p.locator('body').innerText()).includes('Não foi possível salvar')); assert.strictEqual(await a.chave(), d0);
    assert.deepStrictEqual(a.erros, []); await a.ctx.close(); console.log('ok cheio');
  }
  { // virada de dia no meio do treino (vira às 3h) e troca de fuso
    const a = await abre(base({ sessoes: [] }), { hora: '2026-12-10T23:50:00-03:00' }); await fecha(a.p);
    await a.p.getByRole('button', { name: 'Começar treino' }).click(); await a.p.getByRole('button', { name: 'Li e entendi' }).click();
    await a.p.getByRole('button', { name: /^Série 1$/ }).click(); await a.p.clock.fastForward('04:00:00'); await fecha(a.p);
    await a.p.getByRole('button', { name: /^Série 2$/ }).click(); await a.p.clock.runFor(1500); await fecha(a.p);
    let s = JSON.parse(await a.chave()).sessoes.filter(s => s.itens.some(i => i.feitas));
    assert.strictEqual(s.length, 1, 'treino não se parte'); assert.strictEqual(s[0].data, '2026-12-10'); assert.strictEqual(s[0].itens[0].feitas, 2);
    const d = await a.chave(); await a.ctx.close();
    for (const fuso of ['Pacific/Auckland', 'Pacific/Honolulu']) {
      const z = await abre(d, { fuso, hora: '2026-12-11T12:00:00Z' }); await fecha(z.p); await nav(z.p, 2); await nav(z.p, 0);
      assert.strictEqual(series(await z.chave()), 2, fuso); assert.deepStrictEqual(z.erros, []); await z.ctx.close();
    }
    console.log('ok dia e fuso');
  }
  await b.close();
})().catch(e => { console.error(e.message); process.exit(1); });
