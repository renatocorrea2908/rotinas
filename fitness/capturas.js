/* Capturas da loja, telefone e tablet. Uso: node capturas.js [pasta de saída]
   Sem foto em img/ex e img/corpo, entram desenhos de teste (a pasta de saída avisa). Com as fotos no lugar, é só rodar de novo. */
const { chromium } = require('playwright'), fs = require('fs'), path = require('path');
const X = require('./exemplo.js');
const SAIDA = path.resolve(process.argv[2] || 'capturas'), REAIS = fs.existsSync(path.join(__dirname, 'img/corpo'));
/* largura e altura finais; escala = quantos pontos da foto por ponto da tela */
const TAMANHOS = { 'google-telefone': [1080, 1920, 3], 'google-tablet-7': [1200, 1920, 2], 'google-tablet-10': [1600, 2560, 2], 'apple-iphone': [1320, 2868, 3], 'apple-ipad-13': [2064, 2752, 2] };
const IA = 'Imagens ilustrativas geradas por IA.', EX = 'Dados de exemplo';
const poucos = X.historico().slice(-9);
const TELAS = [
  ['1-montar-treino', EX, { dados: X.banco() }, async t => t.p.getByRole('heading', { name: 'Exercícios de hoje' }).evaluate(e => e.scrollIntoView())],
  ['2-biblioteca', '', { dados: X.banco() }, async t => t.nav(1)],
  ['3-treino-concluido', EX, { dados: X.banco({ sessoes: [...X.historico(), { data: X.HOJE, itens: X.PLANO.map(e => X.item(e, e[1], 40)) }] }) }, async t => { await t.fecha(); await t.p.getByText('Treino completo!').first().evaluate(e => e.scrollIntoView({ block: 'center' })); }],
  ['4-conquistas', EX, { dados: X.banco() }, async t => { await t.nav(3); await t.c('Conquistas'); }],
  ['5-nivel', EX, { dados: X.banco({ sessoes: [], treino: [['supino', 9]] }) }, async t => { await t.c('Começar treino'); await t.c('Li e entendi'); for (let n = 1; n <= 9; n++) { await t.p.getByRole('button', { name: new RegExp(`^Série ${n}$`) }).click(); await t.p.waitForTimeout(900); if (await t.p.locator('.veu h1', { hasText: 'Nível' }).count()) return; await t.fecha(); if (await t.p.locator('#descanso').count()) await t.c('Pular'); } throw new Error('o nível não subiu'); }],
  ['6-lembrete', '', { dados: X.banco({ sessoes: poucos, lembrete: { ligado: true, dias: [1, 3, 5], hora: '07:00' } }) }, async t => { await t.c('Ajustes e ajuda'); await t.c('Lembrete de treino'); }],
  ['7-sem-cadastro', 'Sem cadastro: seus dados não são enviados para a FineApps', {}, async () => {}]
];
(async () => {
  X.monta();
  const b = await chromium.launch({ args: ['--lang=pt-BR'], env: { ...process.env, LANG: 'pt_BR.UTF-8', LANGUAGE: 'pt_BR' } }), falhas = [];
  for (const [loja, [W, H, s]] of Object.entries(TAMANHOS)) {
    const pasta = path.join(SAIDA, loja); fs.mkdirSync(pasta, { recursive: true });
    for (const [nome, legenda, opcoes, passos] of TELAS) {
      const w = W / s, h = H / s, comFoto = /^[135 7]/.test(nome), textos = [legenda, comFoto ? IA : ''].filter(Boolean), faixa = textos.length ? 22 + textos.reduce((n, x) => n + Math.ceil(x.length * 7.5 / (w - 16)), 0) * 20 : 0;
      let t;
      try {
        t = await X.abre(b, { ...opcoes, fotos: true, viewport: { width: w, height: h - faixa }, deviceScaleFactor: s, colorScheme: 'light', locale: 'pt-BR', reducedMotion: 'reduce', isMobile: true, hasTouch: true });
        await passos(t); await t.p.waitForTimeout(900);
        const sobra = await t.p.evaluate(() => document.documentElement.scrollWidth - innerWidth); if (sobra > 1) falhas.push(`${loja} ${nome}: passa ${sobra} px para o lado`);
        const tela = await t.p.screenshot();
        const q = await b.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: s });
        await q.setContent(`<body style="margin:0;background:#fff;font:14px/20px Inter,sans-serif;color:#1b1530;text-align:center"><img style="display:block;width:${w}px;height:${h - faixa}px" src="data:image/png;base64,${tela.toString('base64')}">${faixa ? `<div style="padding:11px 8px;border-top:1px solid #e2deef">${textos.map(x => `<div>${x}</div>`).join('')}</div>` : ''}`);
        await q.screenshot({ path: path.join(pasta, nome + '.png') }); await q.close();
        if (t.erros.length || t.fora.length) falhas.push(`${loja} ${nome}: ${[...t.erros, ...t.fora].join(' | ')}`);
      } catch (e) { falhas.push(`${loja} ${nome}: ${e.message.split('\n')[0]}`); }
      if (t) await t.ctx.close();
    }
  }
  await b.close();
  console.log(`${REAIS ? 'com as fotos de img/' : 'COM DESENHOS DE TESTE, não servem para a loja'} em ${SAIDA}`);
  console.log(falhas.join('\n') || 'capturas ok'); process.exit(falhas.length ? 1 : 0);
})();
