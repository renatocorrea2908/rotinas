/* Uso completo do app instalado num Android (emulador): prova CSP, ausência de pedidos para fora, lembrete nativo e telas.
   Uso: node teste-emulador.js <pasta-de-saída>  (app já instalado, um aparelho no adb, pacote "playwright") */
const { _android } = require('playwright'), assert = require('assert'), { execSync } = require('child_process');
const PKG = require('./marca.js').appId, saida = process.argv[2] || '.';
const adb = c => execSync(`adb ${c}`, { maxBuffer: 256 * 1024 * 1024 }).toString();

(async () => {
  const [device] = await _android.devices();
  adb(`shell pm grant ${PKG} android.permission.POST_NOTIFICATIONS`);
  adb('logcat -c');
  adb(`shell am force-stop ${PKG}`);
  adb(`shell am start -n ${PKG}/.MainActivity`);
  const page = await (await device.webView({ pkg: PKG }, { timeout: 120000 })).page();
  const erros = [], pedidos = [];
  page.on('pageerror', e => erros.push(e.message));
  // As imagens dos corpos ainda não chegaram: só o 404 delas é ignorado.
  page.on('console', m => { if (m.type() === 'error' && !(/404/.test(m.text()) && /\/img\/corpos\//.test(m.location().url))) erros.push(`${m.text()} ${m.location().url}`); });
  page.on('request', r => pedidos.push(r.url()));
  page.on('dialog', d => { console.log('aviso do app:', d.message()); d.accept(); });
  const c = n => page.getByRole('button', { name: n, exact: true }).first().click();
  const tx = () => page.locator('#app').innerText();
  let i = 0;
  const foto = async n => { await page.waitForTimeout(800); await device.screenshot({ path: `${saida}/android-${++i}-${n}.png` }); };

  await page.reload();
  await page.getByText('Qual é a sua idade?').waitFor();
  await foto('idade');
  await c('18 anos ou mais'); await page.locator('.corpo').first().click(); await c('Li e entendi'); await c('Começar');
  await c('Exercícios'); await foto('biblioteca');
  await c('Adicionar ao treino'); await c('Treino'); await c('Li e entendi'); await foto('treino');
  await c('1'); assert(/[1-9]\d* XP/.test(await tx())); await foto('xp');
  await c('Pular'); await c('Histórico'); assert((await tx()).includes('1 de 1'));
  await c('Evolução'); await foto('evolucao');
  await c('Treino'); await c('Lembrete de treino'); await c('Seg'); await c('Ligar lembrete');
  await page.getByRole('button', { name: 'Desligar lembrete' }).waitFor({ timeout: 15000 }).catch(e => {
    console.log('tela da frente:', adb('shell dumpsys activity activities').split('\n').filter(l => /ResumedActivity/.test(l)).join(' '), 'erros:', erros);
    throw e;
  });
  assert(adb('shell dumpsys activity activities').split('\n').some(l => /ResumedActivity/.test(l) && l.includes(PKG)), 'o lembrete não pode abrir outra tela');
  await foto('lembrete');
  const pendentes = await page.evaluate(() => window.Capacitor.Plugins.LocalNotifications.getPending());
  assert.equal(pendentes.notifications.length, 1, 'lembrete agendado no aparelho');
  await c('Desligar lembrete');
  await page.getByRole('button', { name: 'Ligar lembrete' }).waitFor();
  await c('Ajuda'); await foto('ajuda');
  await c('Apagar meus dados'); await page.getByText('Qual é a sua idade?').waitFor();

  const fora = pedidos.filter(u => !/^(https?:\/\/localhost|data:)/.test(u));
  const csp = adb('logcat -d').split('\n').filter(l => /Content Security Policy/i.test(l));
  console.log('pedidos:', pedidos.length, 'para fora:', fora.length, fora);
  console.log('erros:', erros, 'avisos de CSP no log:', csp);
  assert.deepEqual([fora, erros, csp], [[], [], []]);
  console.log('android ok');
  await device.close();
})().catch(e => { console.error(e); process.exit(1); });
