/* Seis meses de treino inventados (sempre os mesmos) e um navegador que serve o app montado em www, sem internet.
   Usado por capturas.js, ponta.test.js e acesso.test.js. Nunca vai para o app (fora do empacotar.py). */
const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const E = require('./engine.js'), J = require('./jogo.js');
const R = path.join(__dirname, 'www'), tipos = { '.js': 'text/javascript', '.html': 'text/html', '.css': 'text/css', '.svg': 'image/svg+xml', '.webp': 'image/webp' };
const HOJE = '2026-12-23', PLANO = [['supino', 4, 3], ['puxada', 3, 2], ['agachamento-barra', 4, 3], ['desenv', 3, 2], ['rosca', 3, 1]];
const iso = d => d.toISOString().slice(0, 10);
const item = ([id, series, dif], feitas, carga) => ({ id, dif, series, feitas, cargas: Array(feitas).fill(carga) });

/* Segunda, quarta e sexta, por 26 semanas até ontem. A cada 6 semanas, uma semana mais leve. */
function historico(hoje = HOJE) {
  const s = [], fim = new Date(hoje + 'T00:00:00Z');
  for (let k = 182; k > 0; k--) {
    const d = new Date(fim); d.setUTCDate(d.getUTCDate() - k);
    if (![1, 3, 5].includes(d.getUTCDay())) continue;
    const semana = Math.floor((182 - k) / 7), leve = semana % 6 === 5, n = s.length;
    s.push({ data: iso(d), itens: PLANO.map((e, j) => item(e, leve && j > 2 ? 1 : e[1], 20 + j * 5 + Math.floor(semana / 3) * 2.5 + (n % 3 === 0 ? 2.5 : 0))) });
  }
  return s;
}
function banco({ sessoes = historico(), treino = PLANO.map(([id, n]) => [id, n]), ...resto } = {}) {
  const r = E.calc(sessoes, HOJE), j = J.calc(sessoes, r, () => 'peito', HOJE, []);
  return { v: 1, perfil: { faixa: 'adulto', corpo: 'a1', local: 'academia', meta: 'atletico', aceite: '2026-06-20' }, sessoes, treino, premios: [{ id: 'p1', n: 'Cinema no sábado', custo: 300 }, { id: 'p2', n: 'Tênis novo', custo: 5000 }], compras: [], descEx: {}, comPeso: {},
    nivelVisto: r.lvl, vistos: j.medalhas.filter(m => m.ok).map(m => m.id).concat(j.trofeus.flatMap(f => Array.from({ length: f.g }, (_, g) => `tf-${f.id}-${g + 1}`))), trofeusVistos: true, ...resto };
}

const monta = () => execFileSync('python3', [path.join(__dirname, 'empacotar.py')], { stdio: 'ignore' });

/* Página do app em http://app.local/. fotos: liga a troca de fotos; sem o arquivo em img/, entra um desenho falso. */
async function abre(browser, { dados, fotos, hora, ...contexto } = {}) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, timezoneId: 'America/Sao_Paulo', ...contexto }), p = await ctx.newPage(), erros = [], fora = [];
  p.on('pageerror', e => erros.push(e.message)); p.on('console', m => m.type() === 'error' && erros.push(m.text()));
  const falsa = `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="1120" viewBox="0 0 800 1120"><g fill="#8b83a8"><circle cx="400" cy="150" r="90"/><path d="M240 290h320l50 330h-80l-40-230v700h-70l-20-440-20 440h-70V390l-40 230h-80z"/></g><text x="400" y="1110" font-family="sans-serif" font-size="50" text-anchor="middle" fill="#8b83a8">FOTO DE TESTE</text></svg>`;
  await ctx.route('**/*', r => {
    const u = new URL(r.request().url()); if (u.host !== 'app.local') { fora.push(u.href); return r.abort(); }
    const rel = u.pathname === '/' ? 'index.html' : u.pathname.slice(1), f = path.join(R, rel);
    if (fotos && rel === 'app.js') return r.fulfill({ body: fs.readFileSync(f, 'utf8').replace('const FOTOS = false;', 'const FOTOS = true;'), contentType: tipos['.js'] });
    if (fs.existsSync(f)) return r.fulfill({ body: fs.readFileSync(f), contentType: tipos[path.extname(f)] });
    if (fotos && /^img\/(ex|corpo)\//.test(rel)) return r.fulfill({ body: falsa, contentType: tipos['.svg'] });
    r.fulfill({ status: 404 });
  });
  if (hora !== null) await p.clock.setFixedTime(new Date(hora || HOJE + 'T10:00:00-03:00'));
  if (dados) await p.addInitScript(d => { if (!sessionStorage.ja) { sessionStorage.ja = 1; localStorage.setItem('byhf.v1', d); } }, JSON.stringify(dados));
  await p.goto('http://app.local/'); await p.waitForTimeout(500);
  const c = n => p.getByRole('button', { name: n }).first().click({ timeout: 8000 }), nav = i => p.locator('#nav button').nth(i).click({ timeout: 8000 });
  const fecha = async () => { while (await p.locator('.veu').count()) await p.locator('.veu button').last().click(); };
  return { p, ctx, erros, fora, c, nav, fecha };
}
module.exports = { HOJE, PLANO, historico, banco, item, monta, abre };
