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
  page.on('console', m => { if (m.type() === 'error') erros.push(`${m.text()} ${m.location().url}`); });
  page.on('request', r => pedidos.push(r.url()));
  page.on('dialog', d => { console.log('aviso do app:', d.message()); d.accept(); });
  const c = n => page.getByRole('button', { name: n, exact: true }).first().click();
  const tx = () => page.locator('#app').innerText();
  let i = 0;
  const foto = async n => { await page.waitForTimeout(800); await device.screenshot({ path: `${saida}/android-${++i}-${n}.png` }); };

  const botao = n => page.getByRole('button', { name: n }).first().click();
  const nav = n => page.locator('#nav button').nth(n).click(); // 0 treino, 1 exercícios, 2 histórico, 3 herói
  const pesos = () => page.evaluate(() => window.Capacitor.Plugins.Pesos.ler());
  const guardado = () => page.evaluate(() => JSON.stringify(localStorage));
  const arquivo = () => adb(`shell run-as ${PKG} ls no_backup`);

  await page.reload();
  await page.getByText('Antes de entrar').waitFor();
  await foto('idade');
  await botao('Tenho 18 anos ou mais'); await page.locator('.pers button').first().click(); await botao('Continuar');
  await page.locator('.metas button').nth(1).click();
  await page.locator('.pesos input').nth(0).fill('87,37'); await page.locator('.pesos input').nth(1).fill('79,13');
  await botao('Continuar'); await botao('Li e entendi. Começar');
  await page.getByRole('button', { name: 'Escolher exercícios' }).waitFor();
  assert.deepEqual(JSON.parse((await pesos()).texto), { peso: 87.37, alvo: 79.13 });
  assert(arquivo().includes('pesos.json'), 'pesos fora da cópia de segurança');
  assert(!/87\.37|79\.13/.test(await guardado()), 'peso no localStorage');
  await botao('Escolher exercícios'); await page.locator('.grade .mais').first().click(); await foto('biblioteca');
  await nav(0); await botao('Começar treino'); await botao('Li e entendi'); await foto('treino');
  await botao(/^Série 1$/);
  await page.locator('.veu').waitFor(); // medalha do primeiro treino: aparece por cima, com atraso
  while (await page.locator('.veu').count()) await page.locator('.veu button').last().click();
  if (await page.locator('#descanso').count()) await page.getByRole('button', { name: 'Pular', exact: true }).click();
  await botao('Fechar');
  assert(/XP/.test(await tx())); await foto('xp');
  await nav(2); await foto('historico');
  await nav(3); await foto('heroi'); await botao('Caminho'); await foto('caminho');
  await nav(0); await botao('Ajustes e ajuda'); await botao('Lembrete de treino'); await botao('Seg'); await botao('Ligar lembrete');
  await page.getByRole('button', { name: 'Desligar lembrete' }).waitFor({ timeout: 15000 }).catch(e => {
    console.log('tela da frente:', adb('shell dumpsys activity activities').split('\n').filter(l => /ResumedActivity/.test(l)).join(' '), 'erros:', erros);
    throw e;
  });
  assert(adb('shell dumpsys activity activities').split('\n').some(l => /ResumedActivity/.test(l) && l.includes(PKG)), 'o lembrete não pode abrir outra tela');
  await foto('lembrete');
  const pendentes = await page.evaluate(() => window.Capacitor.Plugins.LocalNotifications.getPending());
  assert.equal(pendentes.notifications.length, 1, 'lembrete agendado no aparelho');
  await botao('Desligar lembrete');
  await page.getByRole('button', { name: 'Ligar lembrete' }).waitFor();
  await botao('Voltar aos ajustes'); await foto('ajustes');
  await botao('Apagar'); await botao('Apagar tudo'); await page.getByText('Antes de entrar').waitFor();
  assert(!arquivo().includes('pesos.json'), 'apagar remove o arquivo dos pesos');
  // valores de teste, inventados: mostrar a linha não expõe dado de ninguém
  const vazou = adb('logcat -d').split('\n').filter(l => /(?<![\d.])(87[.,]37|79[.,]13)(?![\d])/.test(l));
  assert.deepEqual(vazou.slice(0, 5).map(l => l.slice(0, 300)), [], 'peso no registro do aparelho');

  const fora = pedidos.filter(u => !/^(https?:\/\/localhost|data:)/.test(u));
  const csp = adb('logcat -d').split('\n').filter(l => /Content Security Policy/i.test(l));
  console.log('pedidos:', pedidos.length, 'para fora:', fora.length, fora);
  console.log('erros:', erros, 'avisos de CSP no log:', csp);
  assert.deepEqual([fora, erros, csp], [[], [], []]);
  console.log('android ok');
  await device.close();
})().catch(e => { console.error(e); process.exit(1); });
