/* Leitor de tela, contraste e toque: passa por todas as telas. Uso: node acesso.test.js (precisa do Playwright). */
const { chromium } = require('playwright'), fs = require('fs'), path = require('path'), X = require('./exemplo.js');
const R = path.join(__dirname, 'www'), tipos = { '.js': 'text/javascript', '.html': 'text/html', '.css': 'text/css', '.svg': 'image/svg+xml' };
const audita = () => {
  const r = [], vis = e => { const s = getComputedStyle(e), c = e.getBoundingClientRect(); return c.width && c.height && s.visibility !== 'hidden' && !e.closest('[aria-hidden=true]'); };
  const nome = e => (e.getAttribute('aria-label') || [...(e.labels || [])].map(l => l.textContent).join('') || e.textContent || e.getAttribute('title') || '').trim();
  const id = e => `${e.tagName.toLowerCase()}.${String(e.getAttribute('class') || '').split(' ')[0]} "${nome(e).slice(0, 30)}"`;
  const topo = [...document.querySelectorAll('.veu, .folha')].pop() || document.body; // só o que está por cima
  for (const d of document.querySelectorAll('.veu, .folha')) if (d.getAttribute('role') !== 'dialog' || d.getAttribute('aria-modal') !== 'true') r.push('janela sem papel de diálogo ' + id(d));
  for (const e of topo.querySelectorAll('button, a[href], input, select, summary, [tabindex="0"]')) { if (!vis(e)) continue;
    if (!nome(e)) r.push('sem nome ' + id(e));
    const c = (e.type === 'checkbox' ? e.closest('label') || e : e).getBoundingClientRect(); if (c.width < 43.5 || c.height < 43.5) r.push(`toque pequeno ${Math.round(c.width)}x${Math.round(c.height)} ${id(e)}`); }
  for (const e of topo.querySelectorAll('img, canvas, svg')) { if (!vis(e) || e.closest('button, a') && nome(e.closest('button, a'))) continue;
    if (e.tagName === 'IMG' ? !e.hasAttribute('alt') : !(e.getAttribute('role') === 'img' && e.getAttribute('aria-label'))) r.push('imagem sem descrição ' + id(e)); }
  if (topo !== document.body && [...document.body.children].some(n => n !== topo && !n.inert && !n.contains(topo) && !['SCRIPT', 'TEMPLATE'].includes(n.tagName) && !['descanso', 'semsalvar'].includes(n.id) && !n.classList.contains('torrada'))) r.push('fundo alcançável atrás da janela');
  const cor = s => (s.match(/[\d.]+/g) || []).map(Number), lum = c => { const [a, b, d] = c.map(v => (v /= 255) <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4); return .2126 * a + .7152 * b + .0722 * d; };
  const mistura = (f, b) => { const a = f[3] ?? 1; return [0, 1, 2].map(i => f[i] * a + b[i] * (1 - a)); };
  for (const e of topo.querySelectorAll('*')) { if (!vis(e) || e.closest('[disabled], .torrada') || ![...e.childNodes].some(n => n.nodeType === 3 && /[\p{L}\p{N}]/u.test(n.textContent))) continue;
    const s = getComputedStyle(e), fundos = []; let x = e, img = false, opac = 1;
    for (; x; x = x.parentElement) { const t = getComputedStyle(x); opac *= +t.opacity; if (t.backgroundImage !== 'none') img = true; const c = cor(t.backgroundColor); if (c.length && (c[3] ?? 1) > 0) { fundos.unshift(c); if ((c[3] ?? 1) === 1) break; } }
    if (img) continue; // sobre degradê: conferir a olho
    let bg = [255, 255, 255]; for (const c of fundos) bg = mistura(c, bg);
    const f = cor(s.color); const fg = mistura([f[0], f[1], f[2], (f[3] ?? 1) * opac], bg), [l1, l2] = [lum(fg), lum(bg)].sort((a, b) => b - a), k = (l1 + .05) / (l2 + .05), grande = parseFloat(s.fontSize) >= 24 || parseFloat(s.fontSize) >= 18.6 && +s.fontWeight >= 700;
    if (k < (grande ? 3 : 4.5) - .05) r.push(`contraste ${k.toFixed(2)} ${id(e)}`); }
  return r;
};
(async () => {
  const b = await chromium.launch(), probs = new Set();
  for (const tema of ['light', 'dark']) {
    const nome = tema, ctx = await b.newContext({ viewport: { width: 390, height: 844 }, colorScheme: tema, reducedMotion: 'reduce' }), p = await ctx.newPage(), fora = [];
    await ctx.route('**/*', r => { const u = new URL(r.request().url()); if (u.host !== 'app.local') { fora.push(u.href); return r.abort(); } const f = path.join(R, u.pathname === '/' ? 'index.html' : u.pathname); fs.existsSync(f) ? r.fulfill({ body: fs.readFileSync(f), contentType: tipos[path.extname(f)] }) : r.fulfill({ status: 404 }); });
    p.on('pageerror', e => probs.add(nome + ' erro ' + e.message));
    let n = 0;
    const ver = async t => { await p.waitForTimeout(700); n++; for (const m of await p.evaluate(audita)) probs.add(`${nome} ${t}: ${m}`); };
    const c = n => p.getByRole('button', { name: n }).first().click({ timeout: 8000 }), nav = i => p.locator('#nav button').nth(i).click({ timeout: 8000 });
    const fecha = async () => { while (await p.locator('.veu').count()) await p.locator('.veu button').last().click(); };
    try {
      await p.goto('http://app.local/'); await ver('idade'); await c('Tenho menos de 18'); await ver('menor'); await c(/Corrigir a idade/); await ver('corrigir'); await c('Sim'); 
      await ver('perfil'); await p.locator('.pers button').first().click(); await c('Na academia'); await c('Continuar'); await ver('meta');
      await p.locator('.metas button').nth(1).click(); await p.locator('.pesos input').nth(0).fill('98,5'); await p.locator('.pesos input').nth(1).fill('61'); await ver('meta2'); await c('Continuar'); await ver('aviso'); await c('Li e entendi. Começar'); await ver('treino-vazio');
      await ctx.setOffline(true);
      await c('Escolher exercícios'); await ver('biblioteca'); for (const i of [0, 1, 2]) await p.locator('.grade .mais').nth(i).click(); await nav(0); await ver('montado'); await c('Começar treino'); await ver('aviso-treino'); await c('Li e entendi'); await ver('exercicio');
      await p.getByRole('button', { name: /^Série 1$/ }).click(); await p.locator('.veu').waitFor(); await ver('medalha'); await fecha(); await ver('descanso'); if (await p.locator('#descanso').count()) await c('Pular'); await c('Fechar'); await p.waitForTimeout(800); await fecha(); await ver('pos-treino'); if (await p.locator('.folha').count()) await c('Fechar');
      await nav(2); await ver('historico'); await nav(3); await ver('heroi'); await c('Conquistas'); await ver('conquistas'); await c('Caminho'); await ver('caminho'); await nav(4); await ver('premios');
      await nav(0); await c('Ajustes e ajuda'); await ver('ajustes'); await c('Lembrete de treino'); await ver('lembrete'); await c('Voltar aos ajustes'); await c('Apagar'); await ver('apagar'); await c('Apagar tudo'); await ver('zerado');
    } catch (e) { probs.add(nome + ' PAROU depois da tela ' + n + ': ' + e.message.split('\n')[0]); }
    if (fora.length) probs.add(nome + ' pedidos para fora ' + fora); await ctx.close();
  }
  /* Com seis meses de uso: telas cheias, detalhe de exercício, gráficos, tabela e letra em dobro na tela pequena. */
  X.monta();
  for (const [tema, largura, zoom] of [['light', 390, 1], ['dark', 390, 1], ['light', 320, 2]]) {
    const nome = `${tema} ${largura}px${zoom > 1 ? ' letra 2x' : ''} cheio`, t = await X.abre(b, { dados: X.banco(), fotos: true, colorScheme: tema, reducedMotion: 'reduce', viewport: { width: largura, height: 800 } }), p = t.p;
    t.ctx.on('weberror', e => probs.add(nome + ' erro ' + e.error().message));
    const ver = async onde => { if (zoom > 1) await p.evaluate(z => { for (const e of document.querySelectorAll('body *')) if (!e.dataset.z && !e.closest('svg')) { e.dataset.z = parseFloat(getComputedStyle(e).fontSize); } for (const e of document.querySelectorAll('[data-z]')) e.style.fontSize = e.dataset.z * z + 'px'; }, zoom);
      await p.waitForTimeout(500);
      if (zoom > 1) { const o = await p.evaluate(() => { const f = document.querySelector('.folha') || document.documentElement; return f.scrollWidth - f.clientWidth; }); if (o > 1) probs.add(`${nome} ${onde}: passa ${o} px para o lado`); }
      else for (const m of await p.evaluate(audita)) probs.add(`${nome} ${onde}: ${m}`); };
    try {
      if (tema === 'dark') { await t.c('Ajustes e ajuda'); await t.c('Escuro'); await t.c('Fechar'); }
      await ver('hoje'); await t.c(/Supino reto/); await ver('detalhe do exercício'); await t.c('Fechar');
      await t.nav(1); await ver('biblioteca');
      await t.nav(2); await ver('histórico'); await t.c(/anterior/i); await ver('mês anterior');
      await t.nav(3); await ver('herói'); await t.c('Conquistas'); await ver('conquistas'); await t.c('Caminho'); await ver('caminho'); await p.locator('summary').first().click(); await ver('tabela');
      await t.nav(4); await ver('prêmios');
    } catch (e) { probs.add(nome + ' PAROU: ' + e.message.split('\n')[0]); }
    for (const m of [...t.erros, ...t.fora]) probs.add(nome + ' ' + m);
    await t.ctx.close();
  }
  await b.close(); console.log([...probs].join('\n') || 'acesso ok'); process.exit(probs.size ? 1 : 0);
})();
