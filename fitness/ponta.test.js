/* Ponta a ponta sem internet, com seis meses de uso. Uso: node ponta.test.js (precisa do Playwright). O app não tem "chefão". */
const { chromium } = require('playwright'), assert = require('assert');
const X = require('./exemplo.js'), E = require('./engine.js');
(async () => {
  X.monta();
  const b = await chromium.launch(), falhas = [];
  const passo = async (nome, f) => { try { await f(); console.log('ok', nome); } catch (e) { falhas.push(`${nome}: ${e.message.split('\n')[0]}`); } };
  const texto = p => p.locator('body').innerText();
  const lado = async (p, onde) => assert(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), 'passa para o lado em ' + onde);
  const desenhados = p => p.evaluate(() => { const c = [...document.querySelectorAll('canvas')]; return c.length > 0 && c.every(x => !x.dataset.falha && x.getContext('2d').getImageData(0, 0, x.width, x.height).data.some(v => v)); });
  const limpo = (t, nome) => { assert.deepStrictEqual(t.erros, [], nome + ' erros'); assert.deepStrictEqual(t.fora, [], nome + ' pedidos para fora'); };

  for (const [vp, fotos] of [[{ width: 360, height: 740 }, false], [{ width: 320, height: 640 }, true], [{ width: 800, height: 1280 }, true]]) {
    const n = `${vp.width}px${fotos ? ' com fotos de teste' : ''}`;
    await passo(n + ' primeiro uso', async () => {
      const t = await X.abre(b, { viewport: vp, fotos }); await t.ctx.setOffline(true);
      await t.c('Tenho 18 anos ou mais'); await t.p.locator('.pers button').first().click(); await t.c('Na academia'); await t.c('Continuar'); await t.p.locator('.metas button').nth(1).click(); await t.c('Continuar'); await t.c('Li e entendi. Começar');
      await t.c('Escolher exercícios'); for (const i of [0, 1]) await t.p.locator('.grade .mais').nth(i).click(); await t.nav(0); await t.c('Começar treino'); await t.c('Li e entendi');
      await t.p.getByRole('button', { name: /^Série 1$/ }).click(); await t.p.waitForTimeout(900); await t.fecha(); await lado(t.p, 'treino'); limpo(t, n); await t.ctx.close();
    });
    await passo(n + ' seis meses', async () => {
      const dados = X.banco(), antes = E.calc(dados.sessoes, X.HOJE);
      const t0 = Date.now(), t = await X.abre(b, { viewport: vp, fotos, dados }); await t.ctx.setOffline(true);
      assert(Date.now() - t0 < 8000, 'demorou para abrir'); assert((await texto(t.p)).includes(`${antes.cur.toLocaleString('pt-BR')} de ${antes.next.toLocaleString('pt-BR')} XP`), 'XP do topo não bate com o motor');
      await t.p.locator('#app .nota, #app h2').first().waitFor(); await lado(t.p, 'hoje'); assert(await desenhados(t.p), 'personagem não desenhou');
      /* treino de hoje por cima do histórico */
      await t.c('Começar treino'); if (await t.p.getByRole('button', { name: 'Li e entendi' }).count()) await t.c('Li e entendi');
      await t.p.getByRole('button', { name: /^Série 1$/ }).click(); await t.p.waitForTimeout(900); await t.fecha(); if (await t.p.locator('#descanso').count()) await t.c('Pular');
      await lado(t.p, 'exercício'); await t.c('Fechar'); await t.p.waitForTimeout(900); await t.fecha();
      const salvo = () => t.p.evaluate(() => JSON.parse(localStorage.getItem('byhf.v1')));
      assert.strictEqual((await salvo()).sessoes.length, dados.sessoes.length + 1, 'histórico mudou de tamanho');
      await t.nav(2); await lado(t.p, 'histórico'); assert(/Histórico/.test(await texto(t.p)));
      await t.c(/anterior/i); await lado(t.p, 'mês anterior');
      await t.nav(3); await lado(t.p, 'herói'); assert(await desenhados(t.p), 'herói não desenhou'); assert((await texto(t.p)).includes(String(antes.lvl)), 'nível');
      await t.c('Conquistas'); await lado(t.p, 'conquistas'); assert(/Sala de troféus[\s\S]*Medalhas ganhas/.test(await texto(t.p)), 'troféus e medalhas');
      await t.c('Caminho'); await lado(t.p, 'caminho'); assert(await t.p.locator('.graf').count() >= 2, 'faltam gráficos'); assert(await desenhados(t.p), 'caminho não desenhou');
      assert(!/NaN|undefined|Infinity/.test(await t.p.locator('body').innerHTML()), 'NaN ou undefined na tela');
      await t.nav(4); await lado(t.p, 'prêmios'); assert((await texto(t.p)).includes('Cinema no sábado'));
      await t.p.reload(); await t.p.locator('#nav button').nth(0).waitFor(); assert.strictEqual((await salvo()).sessoes.length, dados.sessoes.length + 1, 'sumiu ao reabrir');
      limpo(t, n); await t.ctx.close();
    });
  }
  await b.close(); console.log(falhas.join('\n') || 'ponta a ponta ok'); process.exit(falhas.length ? 1 : 0);
})();
