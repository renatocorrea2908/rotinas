/* Be Your Hero Fitness, Fase 1: aluno sozinho, tudo no aparelho (sem conta, sem coleta). Mesmos dados e motor da versão 1. */
(function () {
  const KEY = 'byhf.v1', E = window.FitEngine, J = window.FitJogo, iso = d => new Date(d - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10), T = () => iso(new Date(Date.now() - 3 * 3600000)); // o dia vira às 3h: treino que passa da meia-noite não se parte em dois
  const VERSAO = 1, COPIA = KEY + '.copia'; // versão do formato e cópia de resgate
  const VAZIO = () => ({ v: VERSAO, perfil: null, sessoes: [], treino: [], premios: [], compras: [], vistos: [], descEx: {}, comPeso: {} });
  let db = VAZIO(), carga = null, tab = 'hoje', filtro = 'todos', busca = '', mes = null;
  let bruto = null, ilegivel = false, travado = false;
  try { bruto = localStorage.getItem(KEY); const p = bruto ? JSON.parse(bruto) : {}; if (p && typeof p === 'object' && !Array.isArray(p)) db = Object.assign(db, p); else ilegivel = true; } catch (e) { ilegivel = true; }
  /* Antes de qualquer gravação: se o dado está ilegível, é de versão mais nova ou tem formato estranho, guarda o original.
     Se nem a cópia couber, não grava por cima (nada de histórico perdido). Peso e meta não vão para a cópia. */
  if (bruto && (ilegivel || db.v > VERSAO || !Array.isArray(db.sessoes))) {
    try { if (!localStorage.getItem(COPIA)) localStorage.setItem(COPIA, bruto.replace(/"(peso|alvo)":\s*("[^"]*"|[^,}]*)/g, '"$1":null')); } catch (e) { travado = true; }
  }
  const pesoNaChave = !!(db.perfil && (db.perfil.peso || db.perfil.alvo)); // formato antigo: levar para o arquivo à parte
  /* Peso de hoje e peso desejado nunca vão para o localStorage, que entra na cópia de segurança do aparelho.
     No app, o plugin próprio "Pesos" grava num arquivo fora da cópia. No navegador (só teste), numa chave à parte. */
  const COFRE = window.Capacitor?.Plugins?.Pesos, NATIVO = window.Capacitor?.isNativePlatform?.() === true, KEY_PESOS = 'byhf.pesos';
  let ultimoPeso = '{}';
  const guardaPesos = v => {
    const t = JSON.stringify(v); if (t === ultimoPeso) return; ultimoPeso = t;
    const falhou = () => { ultimoPeso = null; torrada('Não foi possível guardar o peso'); };
    if (COFRE) COFRE.gravar({ texto: t }).catch(falhou); else if (!NATIVO) { try { localStorage.setItem(KEY_PESOS, t); } catch (e) { falhou(); } }
  };
  const lePesos = async () => {
    try {
      const t = COFRE ? (await COFRE.ler()).texto : NATIVO ? '' : localStorage.getItem(KEY_PESOS);
      if (!t || !db.perfil) return;
      const p = JSON.parse(t); for (const k of ['peso', 'alvo']) if (p[k] > 0) db.perfil[k] = p[k];
      ultimoPeso = t;
    } catch (e) { }
  };
  const save = () => {
    const { peso, alvo, ...perfil } = db.perfil || {};
    try { if (travado) throw 0; localStorage.setItem(KEY, JSON.stringify({ ...db, perfil: db.perfil ? perfil : null })); document.getElementById('semsalvar')?.remove(); }
    catch (e) { if (!document.getElementById('semsalvar')) { const n = document.createElement('div'); n.id = 'semsalvar'; n.setAttribute('role', 'alert'); n.textContent = 'Não foi possível salvar. Libere espaço no celular.'; document.body.append(n); } }
    guardaPesos({ peso, alvo });
  };
  // exercício que saiu da biblioteca (ou veio de versão mais nova) continua no histórico, sem poder ser treinado
  const naLib = id => EXERCICIOS.find(e => e.id === id), ex = id => naLib(id) || { id, n: 'Exercício que saiu do app', g: 'core', dif: 1, local: 'casa', d: '' }, lista = x => Array.isArray(x) ? x : [], pesoOk = v => { const n = Math.round(parseFloat(String(v ?? '').replace(',', '.')) * 100) / 100; return n > 0 && n < 1000 ? n : null; };
  /* Dado salvo em formato inesperado, ou exercício que saiu da biblioteca, não pode travar o app. */
  if (db.perfil && typeof db.perfil !== 'object') db.perfil = null;
  db.treino = lista(db.treino).filter(t => Array.isArray(t) && naLib(t[0]));
  db.sessoes = lista(db.sessoes).filter(s => s && typeof s.data === 'string').map(s => ({ ...s, itens: lista(s.itens).filter(i => i && typeof i.id === 'string').map(i => ({ ...i, cargas: lista(i.cargas).map(pesoOk) })) }));
  ['premios', 'compras', 'vistos'].forEach(k => { db[k] = lista(db[k]).filter(Boolean); }); ['descEx', 'comPeso'].forEach(k => { if (!db[k] || typeof db[k] !== 'object') db[k] = {}; });
  if (db.lembrete && !Array.isArray(db.lembrete.dias)) delete db.lembrete;

  const el = (t, a, ...k) => { const n = document.createElement(t); Object.entries(a || {}).forEach(([x, v]) => x === 'on' ? n.addEventListener('click', v) : x === 'class' ? n.className = v : v === false || v == null ? 0 : n.setAttribute(x, v)); k.flat().forEach(c => c !== '' && c != null && n.append(c)); return n; };
  const svg = (h, c = '') => { const d = el('div', { class: c }); d.innerHTML = h; return d; };
  const IC = { treino: '<path d="M4 9v6M7.5 6.5v11M16.5 6.5v11M20 9v6M7.5 12h9"/>', lib: '<rect x="4" y="4" width="7" height="7" rx="2"/><rect x="13" y="4" width="7" height="7" rx="2"/><rect x="4" y="13" width="7" height="7" rx="2"/><rect x="13" y="13" width="7" height="7" rx="2"/>', hist: '<rect x="4" y="5" width="16" height="15" rx="3"/><path d="M8 3v4M16 3v4M4 10h16M9 15l2 2 4-4"/>', evo: '<path d="M4 18l5-6 4 3 7-9M15 6h5v5"/>',
    ajuste: '<circle cx="12" cy="12" r="3"/><path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.2 2.2M16.2 16.2l2.2 2.2M5.6 18.4l2.2-2.2M16.2 7.8l2.2-2.2"/>', x: '<path d="M6 6l12 12M18 6L6 18"/>', mais: '<path d="M12 5v14M5 12h14"/>', menos: '<path d="M5 12h14"/>', ok: '<path d="M5 12.5l4.5 4.5L19 7.5"/>', seta: '<path d="M9 5l7 7-7 7"/>', volta: '<path d="M15 5l-7 7 7 7"/>', lupa: '<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4 4"/>',
    sino: '<path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15zM10 21h4"/>', sol: '<circle cx="12" cy="12" r="4"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6L7 7M17 17l1.4 1.4M5.6 18.4L7 17M17 7l1.4-1.4"/>', lua: '<path d="M19.5 14.5A8 8 0 0 1 9.5 4.5a8 8 0 1 0 10 10z"/>', auto: '<circle cx="12" cy="12" r="8"/><path d="M12 4v16a8 8 0 0 0 0-16z" fill="currentColor"/>', doc: '<path d="M7 3h7l5 5v13H7zM14 3v5h5"/>', lixo: '<path d="M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13"/>', info: '<circle cx="12" cy="12" r="8.5"/><path d="M12 11v5M12 8v.01"/>',
    premio: '<path d="M8 4h8v6a4 4 0 0 1-8 0zM8 6H4.5c0 3 1 4.5 3.7 5M16 6h3.500c0 3-1 4.500-3.700 5M12 14v3M8.500 20h7M9.500 20c0-2 1-3 2.500-3s2.500 1 2.500 3"/>', fogo: '<path d="M12 3c1 4 5 5.500 5 10.500a5 5 0 0 1-10 0c0-2 1-3 2-4 .3 1.500 1 2 1.500 2C11 8.500 10.500 6 12 3z"/>', escudo: '<path d="M12 3l7 2.500V11c0 5-3 8-7 10-4-2-7-5-7-10V5.500z"/>', alvo: '<circle cx="12" cy="12" r="8.500"/><circle cx="12" cy="12" r="4.500"/><path d="M12 12v.01"/>', coroa: '<path d="M4 8l4 4 4-7 4 7 4-4-1.500 10h-13z"/>', moeda: '<circle cx="12" cy="12" r="8.500"/><path d="M12 7.500l1.400 2.900 3.100.4-2.300 2.200.6 3.100-2.800-1.500-2.800 1.500.6-3.100-2.300-2.200 3.100-.4z"/>', relogio: '<circle cx="12" cy="13" r="7.500"/><path d="M12 9v4l2.500 2M9.500 3h5"/>', cadeado: '<rect x="6" y="11" width="12" height="9" rx="2"/><path d="M8.500 11V8a3.500 3.500 0 0 1 7 0v3"/>' };
  const ic = n => { const t = document.createElement('template'); t.innerHTML = `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">${IC[n]}</svg>`; return t.content.firstChild; };
  const bt = (rot, on, c = '') => el('button', { class: 'bt ' + c, on }, rot);
  const NEUTRA = 'img/neutra.svg';
  /* Fotos: ÚNICA troca. Vira true quando os arquivos entrarem em img/ex/ e img/corpo/ (depois do ok da Judge sobre o Gamma e das fotos refeitas). */
  const FOTOS = false;
  const fotoEx = (id, n) => FOTOS ? `img/ex/${id}-${n}.webp` : NEUTRA; // n: 1 início, 2 fim (burpee: 1 a 4)
  const fotoCorpo = (id, n) => FOTOS ? `img/corpo/${id}-${n}.webp` : NEUTRA; // id do personagem, forma 1 a 4
  /* Foto realista: img/ex/<id>-1.webp (início) e -2.webp (fim). Com `vivo`, alterna as duas posições. Sem foto ainda: painel com o nome. */
  const foto = (id, n, grande) => el('img', { src: fotoEx(id, n), alt: grande ? `${ex(id).n}, ${n === 1 ? 'posição inicial' : id === 'burpee' ? 'passo ' + n : 'posição final'}` : '', loading: grande ? 'eager' : 'lazy', class: 'f' + n });
  const painel = (id, vivo) => {
    const d = el('div', { class: 'painel g-' + ex(id).g }), a = foto(id, vivo ? 1 : CAPA[id] === 0 ? 1 : 2, vivo);
    a.addEventListener('error', () => { d.replaceChildren(el('span', { class: 'semfoto' }, 'Foto em produção')); d.classList.remove('vivo'); });
    d.append(a); if (vivo && !UNICA.includes(id)) { d.append(...(id === 'burpee' ? [2, 3, 4] : [2]).map(n => foto(id, n, true))); d.classList.add(id === 'burpee' ? 'quatro' : 'vivo'); } return d;
  };
  /* Personagem: sai do corpo escolhido e chega na meta, uma forma por estágio (forma.js). Desenhado linha a linha para ajustar a largura. */
  const carregadas = {};
  const fotoH = src => carregadas[src] ||= new Promise((ok, ruim) => { const i = new Image(); i.onload = () => ok(i); i.onerror = ruim; i.src = src; });
  function corpoEm(c, meta, i, rotulo, cls = '') {
    const p = Forma.passo(c.id, meta, i, ESTAGIOS.length), cv = el('canvas', { width: 440, height: 560, class: cls, role: 'img', 'aria-label': rotulo });
    fotoH(fotoCorpo(c.id, p.foto)).catch(() => fotoH(NEUTRA)).then(im => { const x = cv.getContext('2d'), ky = im.naturalHeight / 560; for (let y = 0; y < 560; y++) { const w = 400 * Forma.fator(p.f, y / 560); x.drawImage(im, 0, y * ky, im.naturalWidth, ky, 220 - w / 2, y, w, 1); } cv.dataset.ok = '1'; }, () => { cv.dataset.falha = '1'; });
    return cv;
  }
  const corpoFoto = (c, k = 'painel') => el('div', { class: k + ' corpo' }, corpoEm(c, 'atletico', 0, c.n));
  /* Aparelhos e ritmo contínuo: uma foto só, sem alternância. */
  const UNICA = ['caminhada', 'esteira', 'bike', 'eliptico', 'escada'];
  const CAPA = { panturrilha: 1, burpee: .33, 'levantamento-terra': 0, 'remada-elastico': 0, 'triceps-corda': 0, 'pulldown-reto': 0, 'supino-halter': 0, supino: 0, 'supino-inclinado': 0, 'triceps-testa': 0, desenv: 1, prancha: 1, flexao: 0, 'flexao-joelho': 0, 'flexao-diamante': 0, 'peck-deck': 0, crucifixo: 0, 'subida-banco': 0, 'sentar-levantar': 0, 'remada-baixa': 0, 'puxada': 0, 'flexao-pike': 0 };
  const plural = (n, a, b) => `${n} ${n === 1 ? a : b}`;
  const root = document.getElementById('app'), nav = document.getElementById('nav');

  /* Tema: claro, escuro ou o do aparelho. */
  const html = document.documentElement, original = html.getAttribute('data-theme');
  const tema = () => { const t = db.tema || 'light', v = t === 'auto' ? original : t; v ? html.setAttribute('data-theme', v) : html.removeAttribute('data-theme'); const escuro = v ? v === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches; window.Capacitor?.Plugins?.SystemBars?.setStyle({ style: escuro ? 'DARK' : 'LIGHT' })?.catch(() => {}); db.cor ? html.setAttribute('data-cor', db.cor) : html.removeAttribute('data-cor'); };

  /* Judge: nome sempre inteiro, com logo próprio e "por FineApps". */
  const marca = () => el('div', { class: 'marca' }, el('img', { src: 'logo/icone-loja.svg', alt: '' }), el('div', {}, el('b', {}, MARCA.nome), el('span', {}, 'por FineApps')));
  const topo = t => el('div', { class: 'topo' }, t ? el('h1', {}, t) : marca(), el('button', { class: 'red', 'aria-label': 'Ajustes e ajuda', on: ajustes }, ic('ajuste')));
  /* Textos exatos da Judge. Não editar sem ela. */
  const AVISO_DESENHO = 'Imagem ilustrativa gerada por IA. Em caso de dúvida sobre a postura, procure um profissional de Educação Física.';
  const AVISO = 'Este app não substitui o acompanhamento de um profissional de Educação Física registrado no CREF nem avaliação médica. Consulte um profissional antes de começar ou mudar seus treinos, principalmente se você tem alguma condição de saúde, está grávida ou voltando de lesão. Pare se sentir dor, tontura ou mal-estar e procure atendimento.';
  /* Judge, PARECER-JUDGE-v7: avisa e nunca bloqueia. */
  const AVISO_PESO = 'O app não avalia se esse peso é saudável para você. Converse com um médico ou nutricionista antes de definir uma meta. Está grávida, tem ou já teve transtorno alimentar? Deixe em branco.';
  const AVISO_CORPO = 'O personagem evolui com o seu nível, do corpo de hoje até a sua meta. É só motivação: não é previsão do seu corpo nem indicação de peso ideal.';
  const DADOS = 'Seus dados não são enviados para a FineApps.';
  const adulto = () => db.perfil?.faixa === 'adulto', nota = t => el('p', { class: 'nota' }, t), caixa = t => el('p', { class: 'aviso' }, t);

  /* Janela de pergunta ou aviso, no lugar das janelas do sistema. */
  const pergunta = (titulo, texto, sim, nao) => new Promise(ok => {
    const fim = v => { v0.remove(); ok(v); }, v0 = el('div', { class: 'veu', role: 'dialog', 'aria-modal': 'true' }, el('div', {}, el('h2', {}, titulo), texto ? el('p', { class: 'mut' }, texto) : '', bt(sim || 'Entendi', () => fim(true), nao ? 'leve' : ''), nao ? bt(nao, () => fim(false)) : ''));
    document.body.append(v0); v0.querySelector('button').focus();
  });
  const torrada = t => { document.querySelector('.torrada')?.remove(); const n = el('div', { class: 'torrada', role: 'status' }, t); document.body.append(n); setTimeout(() => n.remove(), 1700); };

  /* Folha por cima da tela; o botão voltar do Android fecha. */
  /* Leitor de tela e teclado: com uma janela aberta, só a de cima é alcançável (o descanso continua). */
  new MutationObserver(() => {
    const cima = [...document.querySelectorAll('body > .folha, body > .veu')].sort((a, b) => a.classList.contains('veu') - b.classList.contains('veu')).pop();
    for (const n of document.body.children) if (!['SCRIPT', 'TEMPLATE'].includes(n.tagName) && !['descanso', 'semsalvar'].includes(n.id) && !n.classList.contains('torrada')) n.inert = !!cima && n !== cima;
  }).observe(document.body, { childList: true });
  let aberta = null;
  function folha(conteudo, aoFechar) {
    if (aberta) aberta.no.remove(); else try { history.pushState({ f: 1 }, ''); } catch (e) { }
    const no = el('section', { class: 'folha', role: 'dialog', 'aria-modal': 'true' }, conteudo); no.setAttribute('aria-label', no.querySelector('h1, h2')?.textContent || MARCA.nome); aberta = { no, aoFechar }; document.body.append(no); document.body.style.overflow = 'hidden'; return no;
  }
  function fechar(voltou) { if (!aberta) return; const a = aberta; aberta = null; a.no.remove(); document.body.style.overflow = ''; if (voltou !== true) try { history.back(); } catch (e) { } if (a.aoFechar) a.aoFechar(); }
  addEventListener('popstate', () => fechar(true));
  const cabFolha = t => el('div', { class: 'topo' }, el('h1', {}, t), el('button', { class: 'red', 'aria-label': 'Fechar', on: () => fechar() }, ic('x')));

  /* De onde sai, para onde vai. Os pesos são opcionais, ficam só no aparelho e apenas sugerem o corpo da meta. */
  const metaValida = a => {
    if (!a.meta) { pergunta('Escolha sua meta', 'Toque na forma final do seu personagem.'); return false; }
    return true;
  };
  function escolheMeta(c, a) {
    const fim = ESTAGIOS.length - 1, no = el('div', { class: 'pilha' }), grade = el('div', { class: 'metas' }); let tocou = !!a.meta;
    const pinta = () => grade.replaceChildren(...Forma.METAS.map(m => el('button', { class: a.meta === m.id ? 'on' : '', 'aria-pressed': String(a.meta === m.id), on: () => { a.meta = m.id; tocou = true; pinta(); } }, el('div', { class: 'painel corpo' }, corpoEm(c, m.id, fim, m.n)), m.n)));
    const dica = el('p', { class: 'nota', role: 'status' });
    const campo = (k, t, u) => { const i = el('input', { type: 'text', inputmode: 'decimal', maxlength: '5', autocomplete: 'off', value: a.pesos[k] ? String(a.pesos[k]).replace('.', ',') : '' });
      i.addEventListener('input', () => { const v = parseFloat(i.value.replace(',', '.')); if (v > 0) a.pesos[k] = v; else delete a.pesos[k]; const g = Forma.sugere(a.pesos); dica.textContent = g ? `Personagem sugerido: ${Forma.METAS.find(m => m.id === g).n}.` : Forma.grande(a.pesos) ? 'Mudança grande de peso pede acompanhamento de um médico ou nutricionista.' : ''; if (g && !tocou) { a.meta = g; pinta(); } });
      return el('label', { class: 'campo' }, `${t} (${u})`, i); };
    pinta(); no.append(el('div', { class: 'ida' }, el('div', {}, el('div', { class: 'painel corpo' }, corpoEm(c, 'atletico', 0, 'Seu corpo hoje')), 'Hoje'), ic('seta'), grade),
      el('h2', { style: 'margin-top:10px' }, 'Quanto você quer pesar?'), nota('Opcional. Ajuda a escolher o corpo da meta.'), el('div', { class: 'pesos' }, campo('peso', 'Hoje', 'kg'), campo('alvo', 'Meta', 'kg')), dica, nota(AVISO_PESO), nota('Seu peso não é enviado para a FineApps.'), nota(AVISO_CORPO), nota('Imagens ilustrativas geradas por IA.'));
    return no;
  }
  /* Homem ou mulher primeiro; depois, a forma do corpo. */
  function escolheCorpo(atual, muda) {
    const no = el('div', {}); let sexo = atual() ? atual()[0] : 'a';
    const pinta = () => no.replaceChildren(el('div', { class: 'tres', style: 'grid-template-columns:1fr 1fr;margin-bottom:14px' }, [['a', 'Homem'], ['b', 'Mulher']].map(([k, n]) => el('button', { class: sexo === k ? 'on' : '', 'aria-pressed': String(sexo === k), on: () => { if (sexo !== k) { sexo = k; muda(null); } pinta(); } }, n))),
      el('div', { class: 'pers' }, CORPOS.filter(c => c.id[0] === sexo).map(c => el('button', { class: atual() === c.id ? 'on' : '', 'aria-pressed': String(atual() === c.id), on: () => { muda(c.id); pinta(); } }, corpoFoto(c), c.n)))); pinta(); return no;
  }
  function mudarMeta() {
    const p = db.perfil, a = { meta: metaDe(), pesos: { ...(p.peso ? { peso: p.peso } : {}), ...(p.alvo ? { alvo: p.alvo } : {}) } }; let id = db.perfil.corpo;
    const cx = el('div'), pinta = () => cx.replaceChildren(id ? escolheMeta(CORPOS.find(x => x.id === id), a) : nota('Escolha primeiro o seu corpo de hoje.')), g = escolheCorpo(() => id, x => { id = x; pinta(); }); pinta();
    folha(el('div', { class: 'corpo-f' }, cabFolha('Meu caminho'), el('div', {}, el('h2', { style: 'margin-bottom:12px' }, 'De onde eu saio'), g), el('div', {}, el('h2', { style: 'margin-bottom:12px' }, 'Aonde eu quero chegar'), cx),
      bt('Salvar', () => { if (!id) return pergunta('Escolha um personagem', 'Toque no personagem que mais se parece com você.'); if (!metaValida(a)) return; for (const k of ['peso', 'alvo']) delete p[k]; Object.assign(p, { corpo: id, meta: a.meta }, a.pesos); save(); fechar(); refaz(); torrada('Caminho atualizado'); }, 'ouro')));
  }

  /* Entrada. A declaração de idade fica só no aparelho. */
  function entrada() {
    let faixa = null, corpo = null, local = 'casa', passo = 1; const alvo = { meta: null, pesos: {} };
    const esc = (on, t, f) => el('button', { class: 'escolha' + (on ? ' on' : ''), on: () => { f(); pinta(); } }, t, ic(on ? 'ok' : 'seta'));
    const abre = id => { const d = painel(id, true); d.classList.add('abre'); return d; };
    const voltar = () => el('button', { class: 'red', 'aria-label': 'Voltar', style: 'margin:18px 0 14px', on: () => { passo--; pinta(); } }, ic('volta'));
    function pinta() {
      scrollTo(0, 0);
      if (faixa === 'menor') return root.replaceChildren(el('div', { class: 'topo' }, marca()), caixa(MARCA.menorDe18.replace('{nome}', MARCA.nome)), el('div', { style: 'height:12px' }), bt('Corrigir a idade', async () => { if (await pergunta('Você tem 18 anos ou mais?', 'Confirme só se for verdade.', 'Sim', 'Não')) { faixa = 'adulto'; passo = 2; pinta(); } }, 'leve'));
      /* Renato, 22/12: uma declaração só, 18 anos ou mais. Quem declara usa tudo; a veracidade é de quem declara. */
      if (passo === 1) return root.replaceChildren(abre('corrida'), marca(), el('h1', { style: 'margin:22px 0 14px' }, 'Antes de entrar'), el('div', { class: 'pilha' },
        esc(false, 'Tenho 18 anos ou mais', () => { faixa = 'adulto'; passo = 2; }), esc(false, 'Tenho menos de 18 anos', () => { faixa = 'menor'; }), nota('Ao continuar, você declara que a informação é verdadeira. Ela não é enviada para a FineApps.')));
      if (passo === 2) return root.replaceChildren(voltar(), el('h1', {}, 'Como é o seu corpo hoje?'), el('p', { class: 'mut', style: 'margin:8px 0 18px' }, 'Escolha o corpo que mais se parece com o seu hoje. É daqui que você sai.'),
          escolheCorpo(() => corpo, id => { corpo = id; }), nota('Imagens ilustrativas geradas por IA.'),
        el('h1', { class: 'seg', style: 'margin-bottom:14px' }, 'Onde você treina?'), el('div', { class: 'pilha' }, esc(local === 'casa', 'Em casa', () => local = 'casa'), esc(local === 'academia', 'Na academia', () => local = 'academia'),
          bt('Continuar', () => { if (!corpo) return pergunta('Escolha um personagem', 'Toque no personagem que mais se parece com você.'); passo = 3; pinta(); })));
      if (passo === 3) return root.replaceChildren(voltar(), el('h1', {}, 'Aonde você quer chegar?'), el('p', { class: 'mut', style: 'margin:8px 0 18px' }, 'O corpo do seu personagem vai do ponto de partida até a meta conforme você sobe de nível. É só motivação: não é previsão do seu corpo.'),
        escolheMeta(CORPOS.find(c => c.id === corpo), alvo), el('div', { style: 'height:16px' }), bt('Continuar', () => { if (!metaValida(alvo)) return; passo = 4; pinta(); }));
      root.replaceChildren(voltar(), el('h1', { style: 'margin-bottom:16px' }, 'Antes de começar'), el('div', { class: 'pilha' }, caixa(AVISO), nota(DADOS),
        bt('Li e entendi. Começar', () => { db.perfil = { faixa, local, aceite: T(), corpo, meta: alvo.meta, ...alvo.pesos }; save(); scrollTo(0, 0); render(); })));
    }
    pinta();
  }


  /* Prêmios: tudo sai do histórico (jogo.js). */
  const jogo = r => J.calc(db.sessoes, r || E.calc(db.sessoes, T()), id => ex(id).g, T(), db.compras);
  const fnum = v => v.toLocaleString('pt-BR'), kg = v => fnum(v) + ' kg', curta = d => new Date(d + 'T12:00').toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' });
  const ouroTag = v => el('span', { class: 'ouro-t' }, ic('moeda'), fnum(v));
  const barra = (v, m) => el('div', { class: 'barra' }, el('i', { style: `width:${Math.min(100, v / m * 100)}%` }));
  const missao = m => el('div', { class: 'missao' + (m.v >= m.m ? ' feita' : '') }, el('span', { class: 'bola' }, ic(m.v >= m.m ? 'ok' : 'alvo')), el('div', {}, el('b', {}, m.n), barra(m.v, m.m), el('span', { class: 'mut peq' }, `${m.v} de ${m.m}`)), ouroTag(J.OURO_MISSAO));
  /* Comemora só o que é novo: medalha e nível já mostrados não aparecem de novo se a série for desfeita e refeita. */
  function novidades(antes) {
    const r = E.calc(db.sessoes, T()), j = jogo(r), md = j.medalhas.filter(m => m.ok && !db.vistos.includes(m.id)), tf = j.trofeus.filter(f => f.g && !db.vistos.includes(`tf-${f.id}-${f.g}`)), ms = j.missoes.filter((m, i) => m.v >= m.m && antes.j.missoes[i].v < m.m), sobe = r.lvl > Math.max(antes.r.lvl, db.nivelVisto || 1), est = sobe && r.tier > antes.r.tier ? J.BENEFICIOS[r.tier] : null;
    db.vistos.push(...md.map(m => m.id), ...tf.map(f => `tf-${f.id}-${f.g}`)); if (sobe) db.nivelVisto = r.lvl; save();
    if (!md.length && !ms.length && !tf.length && !sobe) return;
    const linha = (i, t, d, c = '') => el('div', { class: 'ganho ' + c }, i.r ? medalha(i) : el('span', { class: 'bola' }, ic(i)), el('div', {}, el('b', {}, t), el('span', { class: 'mut peq' }, d)));
    setTimeout(() => { const v = el('div', { class: 'veu', role: 'dialog', 'aria-modal': 'true' }, el('div', {}, el('h1', { style: 'text-align:center' }, sobe ? `Nível ${r.lvl}!` : tf.length ? 'Troféu novo!' : md.length ? 'Medalha nova!' : 'Missão cumprida!'),
      est && meuCorpo() ? el('div', { class: 'novo-corpo' }, figura(meuCorpo(), r.tier)) : '', est ? linha('premio', `Estágio ${ESTAGIOS[r.tier]}`, `Moldura ${est.moldura} e cenário ${CENARIOS[r.tier]} liberados${est.cor ? `, e cor ${est.nome} no app` : ''}`, 'r-lendaria') : '',
      ...tf.map(f => el('div', { class: 'ganho' }, trofeu(f, f.g), el('div', {}, el('b', {}, `Troféu ${f.n}, ${f.metal}`), el('span', { class: 'mut peq' }, `${fnum(f.v)} ${f.v === 1 ? f.u[0] : f.u[1]}`)))), ...md.map(m => linha(m, m.n, `${m.d}. +${J.OURO_MEDALHA[m.r]} de ouro`, 'r-' + m.r)), ...ms.map(m => linha('alvo', m.n, `Missão da semana. +${J.OURO_MISSAO} de ouro`)), bt('Continuar', () => v.remove(), 'ouro')));
      document.body.append(v); v.querySelector('button').focus(); }, 700);
  }

  /* Gráficos: um traço só, leitura no toque e tabela para quem não vê o desenho. */
  const sv = (t, a, x) => { const n = document.createElementNS('http://www.w3.org/2000/svg', t); Object.entries(a).forEach(([k, v]) => n.setAttribute(k, v)); if (x != null) n.textContent = x; return n; };
  function grafico(pts, { barras, fmt, rotulo, tabela }) {
    const W = 340, H = 168, e = 38, d = 12, c = 12, b = 26, vs = pts.map(p => p.v), max = Math.max(...vs), min = barras ? 0 : Math.min(...vs), vao = Math.max(max - min, barras ? 3 : 1), passo = [1, 2, 5, 10, 20, 50, 100, 200, 500, 1e3, 2e3, 5e3, 1e4, 2e4, 5e4, 1e5, 2e5].find(x => vao / x <= 3) || 5e5, eixo = v => v >= 1e4 ? fnum(v / 1e3) + ' mil' : fnum(v);
    const lo = Math.floor(min / passo) * passo, hi0 = Math.ceil(max / passo) * passo, hi = hi0 > lo ? hi0 : lo + passo, y = v => H - b - (v - lo) / (hi - lo) * (H - b - c), faixa = (W - e - d) / pts.length, x = i => barras ? e + faixa * (i + .5) : pts.length < 2 ? (W + e - d) / 2 : e + 8 + (W - e - d - 16) * i / (pts.length - 1);
    const g = sv('svg', { viewBox: `0 0 ${W} ${H}`, class: 'graf', role: 'img', tabindex: '0', 'aria-label': `${rotulo}. ${pts.map(p => `${curta(p.data)}: ${fmt(p.v)}`).join('; ')}` }), leitura = el('p', { class: 'leitura', 'aria-live': 'polite' }), marcas = [];
    for (let v = lo; v <= hi; v += passo) g.append(sv('line', { x1: e, x2: W - d, y1: y(v), y2: y(v), class: 'g-l' }), sv('text', { x: e - 7, y: y(v) + 4, 'text-anchor': 'end' }, eixo(v)));
    const fio = sv('line', { y1: c, y2: H - b, class: 'g-f' }); if (!barras) g.append(fio);
    if (barras) pts.forEach((p, i) => { const w = Math.min(24, faixa - 6), t = y(p.v), h = H - b - t, r = Math.min(4, h); const m = sv('path', { d: h > 0 ? `M${x(i) - w / 2} ${H - b}V${t + r}q0 ${-r} ${r} ${-r}h${w - 2 * r}q${r} 0 ${r} ${r}V${H - b}z` : 'M0 0', class: 'g-b' }); marcas.push(m); g.append(m); });
    else { const l = pts.map((p, i) => `${i ? 'L' : 'M'}${x(i)} ${y(p.v)}`).join(''); if (pts.length > 1) g.append(sv('path', { d: `${l}L${x(pts.length - 1)} ${H - b}L${x(0)} ${H - b}z`, class: 'g-a' }), sv('path', { d: l, class: 'g-t' })); pts.forEach((p, i) => { const m = sv('circle', { cx: x(i), cy: y(p.v), r: 4.5, class: 'g-p' }); marcas.push(m); g.append(m); }); }
    [...new Set([0, pts.length > 5 ? Math.floor((pts.length - 1) / 2) : 0, pts.length - 1])].forEach((i, k, a) => g.append(sv('text', { x: x(i), y: H - 7, 'text-anchor': barras || a.length === 1 ? 'middle' : i === 0 ? 'start' : i === pts.length - 1 ? 'end' : 'middle' }, curta(pts[i].data))));
    let sel = 0; const mostra = i => { sel = Math.max(0, Math.min(pts.length - 1, i)); marcas.forEach((m, k) => m.classList.toggle('sel', k === sel)); fio.setAttribute('x1', x(sel)); fio.setAttribute('x2', x(sel)); leitura.replaceChildren(el('b', { class: 'num' }, fmt(pts[sel].v)), ' ' + (barras ? 'na semana de ' : 'em ') + curta(pts[sel].data)); };
    const toque = ev => { const q = g.getBoundingClientRect(), px = (ev.clientX - q.left) / q.width * W; let m = 0; pts.forEach((_, i) => { if (Math.abs(x(i) - px) < Math.abs(x(m) - px)) m = i; }); mostra(m); };
    g.addEventListener('pointerdown', toque); g.addEventListener('pointermove', toque); g.addEventListener('keydown', ev => { const k = { ArrowLeft: -1, ArrowRight: 1 }[ev.key]; if (k) { ev.preventDefault(); mostra(sel + k); } }); mostra(pts.length - 1);
    return el('div', { class: 'graf-c' }, leitura, g, el('details', {}, el('summary', {}, 'Ver em tabela'), el('table', {}, el('tr', {}, el('th', {}, barras ? 'Semana de' : 'Dia'), el('th', {}, tabela)), pts.slice().reverse().map(p => el('tr', {}, el('td', {}, curta(p.data)), el('td', {}, fmt(p.v)))))));
  }
  const comCarga = id => adulto() && (db.comPeso[id] ?? (ex(id).local === 'academia' && ex(id).g !== 'cardio'));
  function grafCarga(id) {
    const p = J.cargas(db.sessoes, id); if (!p.length) return nota('Anote a carga das séries. O gráfico aparece aqui.');
    const rec = p.reduce((a, x) => x.v > a.v ? x : a);
    return el('div', {}, grafico(p.slice(-12), { fmt: kg, rotulo: `Maior carga por treino, ${ex(id).n}`, tabela: 'Maior carga' }), el('p', { class: 'mut peq' }, p.length > 1 ? `Maior carga anotada: ${kg(rec.v)}, em ${curta(rec.data)}. ` : 'Primeiro registro. A linha aparece no próximo treino.'));
  }
  const tempo = s => s ? `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}` : 'Sem', descDe = id => db.descEx[id] ?? db.descanso ?? 60;
  const ajusteDescanso = (rot, ler, gravar) => { const v = el('span', { class: 'num', 'aria-live': 'polite' }, tempo(ler())), m = d => { gravar(Math.max(0, Math.min(300, ler() + d))); save(); v.textContent = tempo(ler()); };
    return el('div', { class: 'passo' }, ic('relogio'), el('span', { style: 'flex:1' }, rot), el('button', { class: 'red', 'aria-label': 'Menos 15 segundos', on: () => m(-15) }, ic('menos')), v, el('button', { class: 'red', 'aria-label': 'Mais 15 segundos', on: () => m(15) }, ic('mais'))); };

  /* Sessão do dia segue o treino montado; série já feita não se perde se o exercício sair do treino. */
  function sessaoHoje(dia = T()) {
    let s = db.sessoes.find(x => x.data === dia);
    if (!s) { s = { data: dia, itens: [] }; db.sessoes.push(s); }
    const antigos = new Map(s.itens.map(i => [i.id, i]));
    s.itens = db.treino.map(([id, n]) => ({ id, dif: adulto() ? ex(id).dif : 2, series: n, // menor: mesmo XP em qualquer exercício
      feitas: Math.min(n, (antigos.get(id) || {}).feitas || 0), cargas: (antigos.get(id) || {}).cargas || [] })).concat(s.itens.filter(i => i.feitas && !db.treino.some(t => t[0] === i.id)).map(i => ({ ...i, series: i.feitas }))); // saiu do treino: o feito fica e não impede o treino de fechar
    return s;
  }
  const pontos = i => el('div', { class: 'pts' }, Array.from({ length: i.series }, (_, k) => el('i', { class: k < i.feitas ? 'on' : '' })));
  const treinou = () => new Set(db.sessoes.filter(s => s.itens.some(i => i.feitas)).map(s => s.data));
  function semana() {
    const h = new Date(T() + 'T12:00'), dias = treinou(), ini = new Date(h); ini.setDate(h.getDate() - h.getDay());
    return el('div', { class: 'semana' }, DIAS.map((n, i) => { const d = new Date(ini); d.setDate(ini.getDate() + i); const k = iso(d); return el('div', { class: (dias.has(k) ? 'on ' : '') + (k === T() ? 'hj' : ''), 'aria-label': `${n}, dia ${d.getDate()}${dias.has(k) ? ', treino feito' : ''}` }, n, el('i', {}, dias.has(k) ? ic('ok') : String(d.getDate()))); }));
  }
  function hoje() {
    const s = sessaoHoje(), r = E.calc(db.sessoes, T()), tot = s.itens.reduce((a, i) => a + i.series, 0), f = s.itens.reduce((a, i) => a + i.feitas, 0), prox = s.itens.findIndex(i => i.feitas < i.series), fim = tot && f === tot;
    const fig = painel(prox >= 0 ? s.itens[prox].id : 'corrida', true); fig.classList.add('capa');
    const cheio = (r.porDia[T()] || 0) >= E.XP_TETO_DIA;
    const j = jogo(r);
    root.replaceChildren(topo(), el('button', { class: 'placar', 'aria-label': `Meu herói, nível ${r.lvl}`, on: () => { parte = 'heroi'; ir('evo'); } }, el('span', { class: 'rosto mold m' + r.tier }, meuCorpo() ? figura(meuCorpo(), r.tier) : el('img', { src: 'logo/icone-loja.svg', alt: '' }), el('b', { class: 'num' }, String(r.lvl))), el('div', {}, el('div', { class: 'cab' }, el('b', {}, ESTAGIOS[r.tier]), el('span', { class: 'mut peq' }, `${fnum(r.cur)} de ${fnum(r.next)} XP`)), barra(r.cur, r.next)), ouroTag(j.saldo)), el('div', { class: 'heroi' }, fig, el('h1', {}, !tot ? 'Monte seu treino' : fim ? 'Treino completo!' : f ? 'Continue seu treino' : 'Treino de hoje'),
        el('p', {}, !tot ? 'Escolha os exercícios que você quer fazer.' : fim ? `${plural(tot, 'série feita', 'séries feitas')}. +${r.porDia[T()] || 0} XP hoje.` : `${plural(s.itens.length, 'exercício', 'exercícios')}, ${f} de ${plural(tot, 'série', 'séries')}`),
        el('div', { class: 'barra' }, el('i', { style: `width:${tot ? f / tot * 100 : 0}%` })),
        !tot ? bt('Escolher exercícios', () => ir('lib'), 'ouro') : fim ? bt('Ver meu herói', () => { parte = 'heroi'; ir('evo'); }, 'ouro') : bt(f ? 'Continuar' : 'Começar treino', () => treinar(prox), 'ouro')),
      cheio ? el('p', { class: 'aviso', style: 'margin-top:14px' }, 'Você já ganhou todo o XP de hoje. Descansar também faz parte.') : '',
      el('section', { class: 'seg' }, el('div', { class: 'cab' }, el('h2', {}, 'Sua semana'), el('span', { class: 'mut peq' }, `Sequência: ${plural(r.seq, 'treino', 'treinos')}`)), semana()),
      el('section', { class: 'seg' }, el('div', { class: 'cab' }, el('h2', {}, 'Missões da semana'), el('span', { class: 'mut peq' }, `${j.missoes.filter(m => m.v >= m.m).length} de 3`)), el('div', { class: 'pilha' }, j.missoes.map(missao), nota('Não cumpriu? Você não perde nada. Descansar também faz parte.'))),
      ...(tot ? [el('section', { class: 'seg' }, el('div', { class: 'cab' }, el('h2', {}, 'Exercícios de hoje')), el('div', { class: 'pilha' }, s.itens.map((i, k) => el('button', { class: 'linha', on: () => treinar(k) }, painel(i.id), el('div', {}, el('h3', {}, ex(i.id).n), el('span', { class: 'mut peq', style: 'font-weight:400' }, `${i.feitas} de ${plural(i.series, 'série', 'séries')}`), pontos(i)), ic(i.feitas === i.series ? 'ok' : 'seta'))), bt([ic('mais'), 'Adicionar exercício'], () => ir('lib'), 'leve'), nota(AVISO_DESENHO)))] : []));
  }

  /* Treinar: um exercício por vez, desenho grande em movimento. */
  async function treinar(k, dia) {
    if (!db.perfil.avisoTreino) {
      return folha(el('div', { class: 'corpo-f' }, cabFolha('Antes do primeiro treino'), caixa(AVISO), bt('Li e entendi', () => { db.perfil.avisoTreino = T(); save(); treinar(k, dia); })));
    }
    const s = sessaoHoje(dia), i = s.itens[k]; if (!i) return fechar();
    const e = ex(i.id), t = db.treino.find(x => x[0] === i.id), caixaS = el('div', { class: 'series' }), num = el('span', { class: 'num' }), prox = el('div', { class: 'pilha' });
    const hojeC = () => comCarga(i.id), ult = db.sessoes.filter(x => x.data < s.data).sort((x, y) => x.data < y.data ? 1 : -1).map(x => x.itens.find(y => y.id === i.id)).map(x => x ? J.pesosDe(x) : []).find(x => x.length) || [], dica = n => i.cargas[n] ?? i.cargas.slice(0, n).reverse().find(Boolean) ?? ult[Math.min(n, ult.length - 1)] ?? null, grafC = el('div'), pesoC = el('div');
    const marcar = n => {
      const r0 = E.calc(db.sessoes, T()), antes = { r: r0, j: jogo(r0) }; i.feitas = n + 1 === i.feitas ? n : n + 1;
      if (hojeC()) for (let k = 0; k < i.feitas; k++) i.cargas[k] = i.cargas[k] ?? dica(k); // série feita sem digitar: vale o peso sugerido, já mostrado no campo
      save(); const r1 = E.calc(db.sessoes, T()), d = r1.total - r0.total, o = jogo(r1).ganho - antes.j.ganho, tudo = s.itens.every(x => x.feitas === x.series);
      if (d > 0) torrada(`${tudo ? 'Treino completo! ' : ''}+${d} XP${o > 0 ? ` · +${o} ouro` : ''}`); pinta(); if (d > 0) novidades(antes);
      if (tudo) { para(); return setTimeout(() => { if (aberta) fechar(); }, 1100); } if (d > 0) descansar(descDe(i.id));
    };
    const campoPeso = n => {
      const c = el('input', { type: 'text', inputmode: 'decimal', maxlength: '6', placeholder: dica(n) ? fnum(dica(n)) : '0', value: i.cargas[n] ? fnum(i.cargas[n]) : null, 'aria-label': `Carga da série ${n + 1}, em quilos` });
      const grava = v => { i.cargas[n] = v; save(); pinta(); };
      c.addEventListener('focus', () => c.select()); c.addEventListener('change', () => { i.cargas[n] = pesoOk(c.value); save(); c.value = i.cargas[n] ? fnum(i.cargas[n]) : ''; sugere(); }); // sem redesenhar: o toque seguinte, na série, não pode se perder
      const m = d => grava(pesoOk(Math.max(0, (i.cargas[n] ?? dica(n) ?? 0) + d)));
      return el('div', { class: 'peso' }, el('button', { class: 'red', 'aria-label': `Menos 1 quilo na série ${n + 1}`, on: () => m(-1) }, ic('menos')), el('label', {}, c, 'kg'), el('button', { class: 'red', 'aria-label': `Mais 1 quilo na série ${n + 1}`, on: () => m(1) }, ic('mais')));
    };
    const sugere = () => { caixaS.querySelectorAll('input').forEach((c, n) => { c.placeholder = dica(n) ? fnum(dica(n)) : '0'; }); grafC.replaceChildren(...(hojeC() ? [el('h2', { style: 'margin-bottom:8px' }, 'Carga neste exercício'), grafCarga(i.id)] : [])); };
    const pinta = () => {
      const bota = n => el('button', { class: 'bs' + (n < i.feitas ? ' on' : ''), 'aria-label': `Série ${n + 1}${n < i.feitas ? ', feita' : ''}`, 'aria-pressed': String(n < i.feitas), on: () => marcar(n) }, n < i.feitas ? ic('ok') : String(n + 1)), cp = hojeC();
      caixaS.className = cp ? 'series2' : 'series';
      caixaS.replaceChildren(...Array.from({ length: i.series }, (_, n) => cp ? el('div', {}, bota(n), campoPeso(n)) : bota(n)));
      pesoC.replaceChildren(cp && ult.length ? nota('Em cinza, a carga do último treino. Se você só tocar na série, é ela que fica anotada.') : '', adulto() && e.g !== 'cardio' ? el('button', { class: 'link', on: () => { db.comPeso[i.id] = !cp; save(); pinta(); } }, cp ? 'Não anotar carga neste exercício' : 'Anotar carga neste exercício') : '');
      sugere();
      num.textContent = i.series;
      const falta = s.itens.findIndex((x, n) => n !== k && x.feitas < x.series);
      prox.replaceChildren(falta >= 0 ? bt([i.feitas === i.series ? 'Próximo: ' + ex(s.itens[falta].id).n : 'Pular para ' + ex(s.itens[falta].id).n], () => treinar(falta, s.data), i.feitas === i.series ? '' : 'leve') : '',
        t ? bt('Tirar do treino', async () => { if (!await pergunta('Tirar do treino?', `${e.n}.${i.feitas ? ' As séries feitas continuam no histórico.' : ''}${i.cargas.slice(i.feitas).some(Boolean) ? ' A carga das séries não feitas será apagada.' : ''}`, 'Tirar', 'Manter')) return; db.treino = db.treino.filter(x => x !== t); sessaoHoje(s.data); save(); fechar(); }, 'perigo') : '');
    };
    const muda = d => { t[1] = Math.max(1, Math.min(6, t[1] + d)); i.series = t[1]; i.feitas = Math.min(i.feitas, i.series); save(); pinta(); };
    const palco = painel(i.id, true, 1.15); palco.classList.add('palco'); palco.classList.remove('painel');
    folha([el('button', { class: 'red fecha', 'aria-label': 'Fechar', on: () => fechar() }, ic('x')), palco, el('div', { class: 'corpo-f' }, el('div', {}, el('span', { class: 'mut peq' }, `Exercício ${k + 1} de ${s.itens.length}`), el('h1', {}, e.n), el('p', { style: 'margin-top:8px' }, e.d)),
      el('div', {}, el('div', { class: 'cab' }, el('h2', {}, 'Toque ao terminar a série'), ''), caixaS, pesoC),
      t ? el('div', { class: 'passo' }, el('span', { style: 'flex:1' }, 'Número de séries'), el('button', { class: 'red', 'aria-label': 'Menos uma série', on: () => muda(-1) }, ic('menos')), num, el('button', { class: 'red', 'aria-label': 'Mais uma série', on: () => muda(1) }, ic('mais'))) : '', ajusteDescanso('Descanso entre séries', () => descDe(i.id), v => { db.descEx[i.id] = v; }), prox, grafC, nota(AVISO_DESENHO))], () => { para(); if (db.perfil) render(); });
    pinta();
  }
  /* Cronômetro de descanso: só na tela, sem notificação. */
  let relogio = null;
  const para = () => { clearInterval(relogio); document.getElementById('descanso')?.remove(); };
  function descansar(seg) {
    para(); if (!seg) return; let fim = Date.now() + seg * 1000; const txt = el('span', { class: 'num' }), mexe = d => { fim += d * 1000; tic(); };
    const tic = () => { const r = Math.ceil((fim - Date.now()) / 1000); if (r <= 0) { para(); torrada('Descanso acabou'); return; } txt.textContent = tempo(r); };
    document.body.append(el('div', { id: 'descanso' }, el('div', { style: 'flex:1' }, el('span', { class: 'peq' }, 'Descanso'), txt), el('button', { class: 'sec', 'aria-label': 'Tirar 15 segundos', on: () => mexe(-15) }, '−15'), el('button', { class: 'sec', 'aria-label': 'Somar 15 segundos', on: () => mexe(15) }, '+15'), el('button', { on: para }, 'Pular'))); relogio = setInterval(tic, 500); tic();
  }

  function lib() {
    const grade = el('div', { class: 'grade' }), campo = el('input', { id: 'busca', type: 'search', placeholder: 'Buscar exercício', 'aria-label': 'Buscar exercício', value: busca }), sem = t => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
    const alterna = e => { const tem = db.treino.some(t => t[0] === e.id); db.treino = tem ? db.treino.filter(t => t[0] !== e.id) : db.treino.concat([[e.id, 3]]); save(); torrada(tem ? 'Saiu do treino' : 'Entrou no treino'); return !tem; };
    const pinta = () => {
      const l = EXERCICIOS.filter(e => (filtro === 'todos' || e.g === filtro) && (db.perfil.local === 'academia' || e.local === 'casa') && sem(e.n).includes(sem(busca.trim())));
      grade.replaceChildren(...l.map(e => {
        const tem = db.treino.some(t => t[0] === e.id), b = el('button', { class: 'mais' + (tem ? ' on' : ''), 'aria-label': `${tem ? 'Tirar do' : 'Adicionar ao'} treino: ${e.n}`, on: () => { const v = alterna(e); b.className = 'mais' + (v ? ' on' : ''); b.replaceChildren(ic(v ? 'ok' : 'mais')); } }, ic(tem ? 'ok' : 'mais'));
        return el('div', { class: 'item' }, el('button', { on: () => detalhe(e) }, painel(e.id, false, 1.12), el('h3', {}, e.n), el('span', { class: 'mut peq' }, `${GRUPOS[e.g]} · ${e.local === 'casa' ? 'em casa' : 'academia'}`)), b);
      }));
      if (!l.length) grade.replaceChildren(el('p', { class: 'mut', style: 'grid-column:1/-1' }, 'Nenhum exercício com esse nome. Tente outra palavra.'));
    };
    const detalhe = e => {
      const palco = painel(e.id, true, 1.15); palco.classList.add('palco'); palco.classList.remove('painel'); const acao = el('div');
      const pa = () => { const tem = db.treino.some(t => t[0] === e.id); acao.replaceChildren(bt(tem ? 'Tirar do treino' : 'Adicionar ao treino', () => { alterna(e); pa(); }, tem ? 'leve' : '')); }; pa();
      folha([el('button', { class: 'red fecha', 'aria-label': 'Fechar', on: () => fechar() }, ic('x')), palco, el('div', { class: 'corpo-f' }, el('div', {}, el('h1', {}, e.n), el('div', { class: 'selos' }, [GRUPOS[e.g], e.local === 'casa' ? 'Em casa' : 'Academia', ['', 'Leve', 'Médio', 'Pesado'][e.dif]].map(t => el('span', {}, t)))), el('p', {}, e.d), acao, adulto() && J.cargas(db.sessoes, e.id).length ? el('div', {}, el('h2', { style: 'margin-bottom:8px' }, 'Carga neste exercício'), grafCarga(e.id)) : '', nota(AVISO_DESENHO))], pinta);
    };
    campo.addEventListener('input', () => { busca = campo.value; pinta(); });
    const fichas = el('div', { class: 'fichas' }, ['todos', ...Object.keys(GRUPOS)].map(g => el('button', { class: filtro === g ? 'on' : '', 'aria-pressed': String(filtro === g), on: ev => { filtro = g; [...fichas.children].forEach(b => { b.className = ''; b.setAttribute('aria-pressed', 'false'); }); ev.currentTarget.className = 'on'; ev.currentTarget.setAttribute('aria-pressed', 'true'); pinta(); } }, g === 'todos' ? 'Todos' : GRUPOS[g])));
    root.replaceChildren(topo('Exercícios'), el('label', { class: 'busca' }, ic('lupa'), campo), fichas, grade, el('div', { class: 'seg' }, nota(AVISO_DESENHO))); pinta();
  }

  let verDias = 30;
  function hist() {
    const r = E.calc(db.sessoes), dias = db.sessoes.filter(s => s.itens.some(i => i.feitas)).sort((a, b) => a.data < b.data ? 1 : -1), feitos = treinou(), h = new Date(T() + 'T12:00'), m = mes || new Date(h.getFullYear(), h.getMonth(), 1), ano = m.getFullYear(), n = new Date(ano, m.getMonth() + 1, 0).getDate();
    const pre = `${ano}-${String(m.getMonth() + 1).padStart(2, '0')}`, no = [...feitos].filter(d => d.startsWith(pre)).length, vai = d => { mes = new Date(ano, m.getMonth() + d, 1); hist(); };
    const nome = m.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' }), futuro = m >= new Date(h.getFullYear(), h.getMonth(), 1);
    root.replaceChildren(topo('Histórico'), el('div', { class: 'passo', style: 'margin-bottom:14px' }, el('div', { style: 'flex:1' }, el('h2', {}, nome[0].toUpperCase() + nome.slice(1)), el('span', { class: 'mut peq' }, plural(no, 'dia de treino', 'dias de treino'))), el('button', { class: 'red', 'aria-label': 'Mês anterior', on: () => vai(-1) }, ic('volta')), el('button', { class: 'red', 'aria-label': 'Próximo mês', disabled: futuro ? '' : null, style: futuro ? 'opacity:.35' : '', on: () => vai(1) }, ic('seta'))),
      el('div', { class: 'mes' }, DIAS.map(d => el('span', {}, d)), Array.from({ length: m.getDay() }, () => el('span')), Array.from({ length: n }, (_, i) => { const d = `${pre}-${String(i + 1).padStart(2, '0')}`; return el('i', { class: (feitos.has(d) ? 'on ' : '') + (d === T() ? 'hj' : '') }, String(i + 1)); })),
      el('section', { class: 'seg' }, el('h2', { style: 'margin-bottom:10px' }, 'Treinos'), ...(dias.length ? [] : [el('p', { class: 'aviso' }, 'Nenhum treino registrado ainda. Faça a primeira série e ela aparece aqui.')]),
        ...dias.slice(0, verDias).map(s => el('div', { class: 'reg' }, el('div', { class: 'cab' }, el('h3', {}, new Date(s.data + 'T12:00').toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' }).replace(/^./, c => c.toUpperCase())), el('b', {}, `+${r.porDia[s.data]} XP`)), ...s.itens.filter(i => i.feitas).map(i => el('div', { class: 'mut' }, `${ex(i.id).n}: ${i.feitas} de ${plural(i.series, 'série', 'séries')}${adulto() && J.pesosDe(i).length ? ` · ${J.pesosDe(i).map(fnum).join(', ')} kg` : ''}`)))), dias.length > verDias ? bt('Ver mais treinos', () => { verDias += 30; const y = scrollY; hist(); scrollTo(0, y); }, 'leve') : ''));
  }

  /* Herói: o personagem, as conquistas e o caminho percorrido. O corpo evolui a cada estágio até a meta escolhida (decisão do Renato, 22/12); XP continua medindo só esforço. */
  const CENARIOS = ['Estúdio', 'Amanhecer', 'Cidade', 'Montanha', 'Arena', 'Espaço', 'Vulcão', 'Templo'];
  const CEU = [['#f6f7f9', '#c3cad5'], ['#ffb36b', '#d9527a'], ['#4d6bd6', '#1a1f52'], ['#7fd6d0', '#1f6a7d'], ['#4b5a70', '#141a24'], ['#25326e', '#070a20'], ['#d6452b', '#2b0a12'], ['#ffd978', '#b06a12']];
  const estrelas = (n, y1, r = 1) => Array.from({ length: n }, (_, i) => `<circle cx="${(i * 97 + 23) % 360}" cy="${(i * 61 + 11) % y1}" r="${r * (.7 + (i % 3) * .5)}" fill="#fff" opacity="${.35 + (i % 4) * .18}"/>`).join('');
  const raios = (c, o) => Array.from({ length: 12 }, (_, i) => `<path d="M180 190L${180 + 420 * Math.cos(i * Math.PI / 6 - .1)} ${190 + 420 * Math.sin(i * Math.PI / 6 - .1)}L${180 + 420 * Math.cos(i * Math.PI / 6 + .1)} ${190 + 420 * Math.sin(i * Math.PI / 6 + .1)}z" fill="${c}" opacity="${o}"/>`).join('');
  const CENA = [
    () => '<path d="M120 0h120l70 420H50z" fill="#fff" opacity=".12"/><path d="M155 0h50l40 420H115z" fill="#fff" opacity=".12"/>',
    () => '<circle cx="180" cy="215" r="112" fill="#fff0c2" opacity=".85"/><path d="M0 300q90-70 180-20t180-30v170H0z" fill="#a83b69"/><path d="M0 345q110-50 210-10t150-15v100H0z" fill="#7a2857"/>',
    () => estrelas(18, 150) + '<path d="M0 420V240h34v-50h42v70h26v-96h48v60h30v-34h40v64h26V150h46v80h30v-30h38v220z" fill="#141842"/>' + Array.from({ length: 34 }, (_, i) => `<rect x="${(i * 53 + 9) % 350}" y="${262 + (i * 37) % 130}" width="6" height="8" fill="#ffd978" opacity="${i % 3 ? .75 : .3}"/>`).join(''),
    () => '<circle cx="285" cy="80" r="30" fill="#fff" opacity=".8"/><path d="M-20 340L95 130l70 110 60-80 160 200v80H-20z" fill="#2f8c99"/><path d="M95 130l-34 62 26-12 14 18 18-16 12 8zM225 160l-24 32 20-6 12 14 16-10z" fill="#fff" opacity=".9"/><path d="M0 350q120-60 200-20t160-20v120H0z" fill="#134d5c"/>',
    () => '<path d="M40 0l130 420H60zM320 0L190 420h110zM180 0l60 420H120z" fill="#dfe8f5" opacity=".2"/>' + Array.from({ length: 72 }, (_, i) => `<circle cx="${(i % 18) * 21 + (Math.floor(i / 18) % 2) * 10}" cy="${262 + Math.floor(i / 18) * 20}" r="8" fill="#0b1018" opacity=".75"/>`).join(''),
    () => estrelas(46, 400, 1.2) + '<circle cx="292" cy="92" r="42" fill="#c9738f"/><ellipse cx="292" cy="92" rx="70" ry="13" fill="none" stroke="#ffd1b0" stroke-width="5" opacity=".8" transform="rotate(-18 292 92)"/><circle cx="52" cy="210" r="18" fill="#7fb8ff" opacity=".8"/>',
    () => estrelas(16, 220, 1.4).replace(/#fff/g, '#ffc46b') + '<path d="M-10 420L110 170q14 12 30 0l24 40 40-70q20 16 42 0l130 280z" fill="#3b0f18"/><path d="M204 140q20 16 42 0l12 26q-18 30-24 90-14-40-22-52-6 20-14 26z" fill="#ff8a3c"/>',
    () => raios('#fff', .16) + '<path d="M0 400h360v20H0z" fill="#8a4f08"/>' + [18, 78, 246, 306].map(x => `<path d="M${x - 5} 130h46v12h-46zM${x - 5} 392h46v12h-46z" fill="#fff3cf"/><path d="M${x} 142h36v250h-36z" fill="#ffe9b0"/><path d="M${x + 8} 142v250M${x + 18} 142v250M${x + 28} 142v250" stroke="#d9a94a" stroke-width="2"/>`).join('')
  ];
  const cenario = (n, id) => svg(`<svg viewBox="0 0 360 420" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><defs><linearGradient id="${id}" x2="0" y2="1"><stop stop-color="${CEU[n][0]}"/><stop offset="1" stop-color="${CEU[n][1]}"/></linearGradient></defs><path d="M0 0h360v420H0z" fill="url(#${id})"/>${CENA[n]()}</svg>`, 'cena');
  /* Cores dos metais num só lugar; medalha e troféu são desenhados aqui, sem arquivo de imagem. */
  const COR = { comum: ['#eef2f8', '#93a0b8', '#273248'], rara: ['#d3e9ff', '#3f8be0', '#07264d'], epica: ['#eadfff', '#8a5cf0', '#2a0f6b'], lendaria: ['#fff3c4', '#e0a100', '#4a3000'], Bronze: ['#ffd9b5', '#a85f2a', '#4a2408'], Prata: ['#ffffff', '#8c9ab0', '#273248'], Ouro: ['#fff3c4', '#e0a100', '#4a3000'], Diamante: ['#ffffff', '#54c7ef', '#0a3b56'] };
  let nId = 0;
  const grad = (k, id) => `<defs><linearGradient id="${id}" x2="1" y2="1"><stop stop-color="${COR[k][0]}"/><stop offset=".55" stop-color="${COR[k][1]}"/><stop offset="1" stop-color="${COR[k][0]}"/></linearGradient></defs>`;
  const miolo = (i, x, y, e, c) => `<g transform="translate(${x} ${y}) scale(${e})" fill="none" stroke="${c}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" style="color:${c}">${IC[i]}</g>`;
  const medalha = (m, ok = true) => { const id = 'gm' + ++nId, pts = Array.from({ length: 32 }, (_, k) => { const a = k * Math.PI / 16, r = k % 2 ? 25 : 28; return `${32 + r * Math.cos(a)},${47 + r * Math.sin(a)}`; }).join(' ');
    return svg(ok ? `<svg viewBox="0 0 64 76" aria-hidden="true">${grad(m.r, id)}<path d="M14 0h16l8 26H26z" fill="#5b3df5"/><path d="M50 0H34l-8 26h12z" fill="#ff4d3d"/><polygon points="${pts}" fill="url(#${id})"/><circle cx="32" cy="47" r="20" fill="none" stroke="${COR[m.r][2]}" stroke-opacity=".35" stroke-width="1.5"/>${miolo(m.i, 18.5, 33.5, 1.12, COR[m.r][2])}</svg>`
      : `<svg viewBox="0 0 64 76" aria-hidden="true"><path d="M14 0h16l8 26H26zM50 0H34l-8 26h12z" fill="var(--linha)"/><polygon points="${pts}" fill="var(--linha)"/>${miolo('cadeado', 20, 35, 1, 'var(--mut)')}</svg>`, 'medal'); };
  const trofeu = (f, g) => { const id = 'gt' + ++nId, k = g ? J.METAIS[g - 1] : null, c = k ? `url(#${id})` : 'var(--linha)', d = k ? COR[k][2] : 'var(--mut)';
    return svg(`<svg viewBox="0 0 96 104" aria-hidden="true">${k ? grad(k, id) : ''}<path d="M24 16H8c0 22 8 32 24 34M72 16h16c0 22-8 32-24 34" fill="none" stroke="${c}" stroke-width="7" stroke-linecap="round"/><path d="M20 6h56v26c0 20-12 32-28 32S20 52 20 32z" fill="${c}"/><path d="M42 62h12l3 16H39z" fill="${c}"/><path d="M30 78h36v8H30z" fill="${c}"/><path d="M22 86h52v14H22z" rx="3" fill="${k ? COR[k][2] : 'var(--linha)'}"/>${k ? '<path d="M27 12h7v20c0 9 3 16 7 21-9-4-14-11-14-21z" fill="#fff" opacity=".45"/>' : ''}${miolo(g ? f.i : 'cadeado', 33.6, 17, 1.2, d)}${g === 4 ? '<path d="M80 2l2.500 6 6 2.500-6 2.500-2.500 6-2.500-6-6-2.500 6-2.500z" fill="#54c7ef"/>' : ''}</svg>`, 'taca'); };
  const metaDe = () => db.perfil.meta || 'atletico';
  const figura = (c, tier) => corpoEm(c, metaDe(), tier, `Meu personagem no estágio ${ESTAGIOS[tier]}`, 'hfig');
  const meuCorpo = () => adulto() && CORPOS.find(x => x.id === db.perfil.corpo);
  const cenaAtual = tier => db.cena != null && db.cena <= tier ? db.cena : tier;
  const tituloDe = (r, j) => (j.medalhas.find(m => m.ok && m.id === db.titulo) || { n: ESTAGIOS[r.tier] }).n;
  const ORDEM = ['lendaria', 'epica', 'rara', 'comum'];
  const vitrineDe = j => { const ok = j.medalhas.filter(m => m.ok), v = (db.vitrine || []).map(id => ok.find(m => m.id === id)).filter(Boolean); return db.vitrine ? v : ok.slice().sort((a, b) => ORDEM.indexOf(a.r) - ORDEM.indexOf(b.r)).slice(0, 3); };
  async function verMedalha(m, j) {
    const texto = `${m.d}. Medalha ${J.RARIDADE[m.r].toLowerCase()}, vale ${J.OURO_MEDALHA[m.r]} de ouro. ${m.i === 'fogo' ? CUIDE + ' ' : ''}`; if (!m.ok) return pergunta(m.n, texto + `Você está em ${fnum(m.v)} de ${fnum(m.m)}.`);
    const v = vitrineDe(j).map(x => x.id), tem = v.includes(m.id);
    if (await pergunta(m.n, texto + 'Conquistada!', tem ? 'Tirar da vitrine' : 'Mostrar na vitrine', 'Fechar')) { db.vitrine = tem ? v.filter(x => x !== m.id) : [...v, m.id].slice(-3); save(); refaz(); torrada(tem ? 'Saiu da vitrine' : 'Na vitrine'); }
  }
  const refaz = () => { const y = scrollY; render(); scrollTo(0, y); };
  const CUIDE = 'Está com dor, doente ou machucado? Pare. Seu recorde, seus troféus e suas medalhas não se perdem.'; // Judge, v6 seção 9.5
  let parte = 'heroi';
  function evo() {
    const r = E.calc(db.sessoes, T()), j = jogo(r);
    root.replaceChildren(topo('Meu herói'), el('div', { class: 'tres partes' }, [['heroi', 'Herói'], ['conq', 'Conquistas'], ['cam', 'Caminho']].map(([k, n]) => el('button', { class: parte === k ? 'on' : '', 'aria-pressed': String(parte === k), on: () => { parte = k; scrollTo(0, 0); evo(); } }, n))), ...({ heroi: parteHeroi, conq: parteConq, cam: parteCam })[parte](r, j));
  }
  function parteHeroi(r, j) {
    const c = meuCorpo(), cn = cenaAtual(r.tier), vit = vitrineDe(j), titulos = j.medalhas.filter(m => m.ok), g = j.trofeus.reduce((a, f) => a + f.g, 0);
    const sel = el('select', { 'aria-label': 'Seu título' }, el('option', { value: '' }, ESTAGIOS[r.tier]), titulos.map(m => el('option', { value: m.id, selected: m.id === db.titulo ? '' : null }, m.n)));
    sel.addEventListener('change', () => { db.titulo = sel.value || null; save(); refaz(); });
    return [el('div', { class: 'mold m' + r.tier }, el('div', { class: 'palcoh' }, cenario(cn, 'ceu'), el('div', { class: 'aura a' + r.tier }), c ? figura(c, r.tier) : el('img', { src: 'logo/icone-loja.svg', alt: '', class: 'hneutra' }), // menor de 18: figura neutra
        el('div', { class: 'nivel' }, el('span', {}, 'Nível'), el('b', { class: 'num' }, String(r.lvl))), el('div', { class: 'podio' }, el('div', { class: 'vitrine' }, [0, 1, 2].map(k => vit[k] ? el('button', { 'aria-label': `Medalha ${vit[k].n}`, on: () => verMedalha(vit[k], j) }, medalha(vit[k])) : el('button', { class: 'vaga', 'aria-label': 'Escolher medalha', on: () => { parte = 'conq'; evo(); } }, ic('mais')))), el('b', { class: 'num' }, tituloDe(r, j))))),
      el('div', { class: 'seg', style: 'margin-top:16px' }, el('div', { class: 'cab', style: 'margin-bottom:8px' }, el('b', {}, `${ESTAGIOS[r.tier]}, moldura ${J.BENEFICIOS[r.tier].moldura}`), el('span', { class: 'mut peq' }, `${fnum(r.cur)} de ${fnum(r.next)} XP`)), barra(r.cur, r.next)),
      c ? evolucao(c, r) : '',
      el('div', { class: 'dados seg' }, [[j.medalhas.filter(m => m.ok).length, 'Medalhas'], [g, 'Troféus'], [r.treinos, 'Treinos'], [r.maxSeq, 'Recorde']].map(([n, x]) => el('div', {}, el('span', { class: 'num' }, fnum(n)), el('span', { class: 'mut peq' }, x)))),
      el('section', { class: 'seg' }, el('h2', { style: 'margin-bottom:14px' }, 'Atributos'), el('div', { class: 'pilha' }, J.atributosDe(j.resumo).map(a => el('div', { class: 'atr', role: 'img', 'aria-label': `${a.n}: ${a.v} de 10` }, el('div', {}, el('b', {}, a.n), el('span', { class: 'mut peq' }, `${a.d[0].toUpperCase() + a.d.slice(1)}: ${fnum(a.bruto)}`)), el('div', { class: 'pinos' }, Array.from({ length: 10 }, (_, k) => el('i', { class: k < a.v ? 'on' : '' }))), el('span', { class: 'num' }, String(a.v)))), nota('Os atributos são uma brincadeira com o que você já fez no app. Não medem força, saúde nem corpo.'))),
      el('section', { class: 'seg' }, el('h2', { style: 'margin-bottom:12px' }, 'Personalizar'), el('label', { class: 'campo' }, 'Título', sel), nota('Cada medalha ganha libera um título.'), el('b', { style: 'display:block;margin:16px 0 8px' }, 'Cenário'),
        el('div', { class: 'cenas' }, CENARIOS.map((n, k) => { const ok = k <= r.tier; return el('button', { class: k === cn ? 'on' : ok ? '' : 'falta', 'aria-pressed': String(k === cn), on: () => { if (!ok) return pergunta(n, `Este cenário abre no nível ${E.TIERS[k]}.`); db.cena = k; save(); refaz(); } }, el('div', {}, cenario(k, 'c' + k), ok ? '' : ic('cadeado')), n); }))),
      el('div', { class: 'pilha seg' }, c ? nota(AVISO_CORPO) : '', c ? nota('Imagens ilustrativas geradas por IA.') : '', nota('Nível, XP e prêmios medem esforço e constância. A carga que você levanta, o peso do corpo e as medidas não contam.'))];
  }
  /* Evolução: o que já foi ganho aparece colorido; o que falta, apagado, para a pessoa ver a próxima imagem que vai conquistar. */
  function evolucao(c, r) {
    const px = r.tier + 1, tem = px < ESTAGIOS.length, falta = tem ? E.need(E.TIERS[px]) - r.total : 0, fim = ESTAGIOS.length - 1, m = Forma.METAS.find(x => x.id === metaDe());
    const ver = i => folha(el('div', { class: 'corpo-f' }, cabFolha(ESTAGIOS[i]), el('div', { class: 'mold m' + i }, el('div', { class: 'palcoh' + (i > r.tier ? ' apagado' : '') }, cenario(i, 'vz'), el('div', { class: 'aura a' + i }), figura(c, i))), caixa(i <= r.tier ? 'Conquistado.' : `Abre no nível ${E.TIERS[i]}. Faltam ${fnum(E.need(E.TIERS[i]) - r.total)} XP.`), nota(AVISO_CORPO)));
    const cartao = i => el('button', { class: 'est' + (i === r.tier ? ' atual' : i > r.tier ? ' falta' : '') + (i === px ? ' prox' : ''), 'aria-label': `${ESTAGIOS[i]}, ${i <= r.tier ? 'conquistado' : 'abre no nível ' + E.TIERS[i]}`, on: () => ver(i) }, el('div', { class: 'painel corpo' }, figura(c, i), i > r.tier ? ic('cadeado') : ''), el('b', {}, ESTAGIOS[i]), el('span', { class: 'nota' }, i === r.tier ? 'Você está aqui' : i === px ? 'Próxima' : i === fim ? 'Forma final' : `Nível ${E.TIERS[i]}`));
    const tr = el('div', { class: 'evol' }, ESTAGIOS.map((_, i) => cartao(i))); setTimeout(() => { if (r.tier > 1) tr.scrollLeft = (r.tier - 1) * 122; });
    return el('section', { class: 'seg' }, tem ? el('button', { class: 'proxima', on: () => ver(px) }, el('div', { class: 'painel corpo apagado' }, figura(c, px)), el('div', {}, el('span', { class: 'mut peq' }, 'Sua próxima imagem'), el('h2', {}, ESTAGIOS[px]), el('b', {}, `Faltam ${fnum(falta)} XP`), el('span', { class: 'mut peq' }, `Abre no nível ${E.TIERS[px]}`))) : caixa('Você chegou ao último estágio. O seu personagem chegou à forma final!'),
      el('div', { class: 'cab', style: 'margin:22px 0 12px' }, el('h2', {}, 'Minha evolução'), el('button', { class: 'link', on: mudarMeta }, 'Mudar meta')), el('p', { class: 'mut peq', style: 'margin-bottom:12px' }, `Meta: ${m.n}${db.perfil.alvo ? `, ${kg(db.perfil.alvo)}` : ''}.`), tr);
  }
  function parteConq(r, j) {
    const perto = m => m.i === 'coroa' ? (m.v - 1) / (m.m - 1) : m.v / m.m; // o nível começa em 1
    const ok = j.medalhas.filter(m => m.ok), falta = j.medalhas.filter(m => !m.ok).sort((a, b) => perto(b) - perto(a)), med = m => el('button', { class: 'med' + (m.ok ? '' : ' falta'), on: () => verMedalha(m, j) }, medalha(m, m.ok), el('b', {}, m.n), el('span', { class: 'mut' }, m.ok ? J.RARIDADE[m.r] : `${fnum(m.v)} de ${fnum(m.m)}`));
    const tr = f => { const def = J.TROFEUS.find(x => x.id === f.id), q = n => `${fnum(n)} ${n === 1 ? f.u[0] : f.u[1]}`; return el('button', { class: 'tro', on: () => pergunta(`Troféu ${f.n}`, `${def.m.map((m, k) => `${J.METAIS[k]}: ${q(m)}`).join('. ')}. Você tem ${q(f.v)}.${f.id === 'maxSeq' ? ' ' + CUIDE : ''}`) }, trofeu(f, f.g), el('b', {}, f.n), el('span', { class: 'mut peq' }, f.metal || 'A conquistar'), f.prox ? barra(f.v, f.prox) : '', el('span', { class: 'mut peq' }, f.prox ? `${J.METAIS[f.g]}: ${fnum(f.v)} de ${fnum(f.prox)}` : 'Nível máximo')); };
    const linha = J.jornada(db.sessoes, r, id => ex(id).g, E).feito.slice().reverse(), dias = [...new Set(linha.map(x => x.data))]; let n = 5; const lt = el('div', { class: 'tempo' });
    const nomeF = x => x.tipo === 'estagio' ? `Estágio ${ESTAGIOS[x.e]}` : x.tipo === 'trofeu' ? `Troféu ${x.n}, ${J.METAIS[x.g - 1]}` : `Medalha ${x.n}`, des = x => x.tipo === 'estagio' ? el('span', { class: 'mold m' + x.e }, el('i')) : x.tipo === 'trofeu' ? trofeu(x, x.g) : medalha(x);
    const pinta = () => lt.replaceChildren(...dias.slice(0, n).map(d => el('div', { class: 'td' }, el('span', { class: 'mut peq' }, new Date(d + 'T12:00').toLocaleDateString('pt-BR', { day: 'numeric', month: 'long' })), ...linha.filter(x => x.data === d).map(x => el('div', { class: 'ti' }, des(x), el('b', {}, nomeF(x)))))), n < dias.length ? bt('Ver mais', () => { n += 10; pinta(); }, 'leve') : ''); pinta();
    return [el('section', { class: 'seg', style: 'margin-top:20px' }, el('div', { class: 'cab' }, el('h2', {}, 'Sala de troféus'), el('span', { class: 'mut peq' }, `${j.trofeus.reduce((a, f) => a + f.g, 0)} de ${j.trofeus.length * 4}`)), el('div', { class: 'tros' }, j.trofeus.map(tr))),
      el('section', { class: 'seg' }, el('div', { class: 'cab' }, el('h2', {}, 'Medalhas ganhas'), el('span', { class: 'mut peq' }, `${ok.length} de ${j.medalhas.length}`)), ok.length ? el('div', { class: 'meds' }, ok.map(med)) : caixa('Faça o seu primeiro treino e ganhe a primeira medalha.')),
      falta.length ? el('section', { class: 'seg' }, el('h2', { style: 'margin-bottom:12px' }, 'Próximas medalhas'), el('div', { class: 'meds' }, falta.map(med))) : '',
      dias.length ? el('section', { class: 'seg' }, el('h2', { style: 'margin-bottom:12px' }, 'Linha do tempo'), lt) : ''].filter(Boolean);
  }
  function parteCam(r, j) {
    if (!r.treinos) return [el('div', { class: 'seg' }, caixa('Seu caminho começa no primeiro treino. Depois dele, aqui aparece a evolução do seu personagem.'), el('div', { style: 'height:12px' }), bt('Ir para o treino', () => ir('hoje'), 'ouro'))];
    const c = meuCorpo(), jn = J.jornada(db.sessoes, r, id => ex(id).g, E), ini = jn.passos[0], dias = Math.round((Date.parse(T()) - Date.parse(ini.data)) / 864e5), g = j.trofeus.reduce((a, f) => a + f.g, 0), md = j.medalhas.filter(m => m.ok).length;
    const quadro = (rot, nv, tier, cn, id) => el('div', { class: 'quadro' }, el('div', { class: 'mold m' + tier }, el('div', { class: 'palcoh mini-p' }, cenario(cn, id), el('div', { class: 'aura a' + tier }), c ? figura(c, tier) : el('img', { src: 'logo/icone-loja.svg', alt: '', class: 'hneutra' }))), el('b', {}, rot), rot === 'Nível atual' ? el('span', { class: 'num' }, `Nível ${nv}`) : '', el('span', { class: 'peq' }, ESTAGIOS[tier]));
    const de = (rot, a, b) => el('div', { class: 'de' }, el('span', {}, rot), el('span', { class: 'mut num' }, a), ic('seta'), el('b', { class: 'num' }, b));
    const n = jn.passos.length, k = Math.min(n, 24), pts = Array.from({ length: k }, (_, i) => jn.passos[k === 1 ? 0 : Math.round(i * (n - 1) / (k - 1))]).map(p => ({ data: p.data, v: p.xp }));
    const cg = adulto() ? EXERCICIOS.map(e => ({ e, p: J.cargas(db.sessoes, e.id) })).filter(x => x.p.length > 1).sort((a, b) => b.p.length - a.p.length).slice(0, 6) : [];
    const trilha = el('div', { class: 'trilha' }, ESTAGIOS.map((nm, i) => el('div', { class: i === r.tier ? 'atual' : i > r.tier ? 'falta' : '' }, el('div', { class: 'mold m' + i }, el('b', { class: 'selo' }, i <= r.tier ? ic('ok') : ic('cadeado'))), nm, el('br'), el('span', { class: 'nota' }, `Nível ${E.TIERS[i]}`))));
    setTimeout(() => { if (r.tier > 2) trilha.scrollLeft = (r.tier - 1) * 102; });
    return [el('section', { class: 'seg', style: 'margin-top:20px' }, el('h2', { style: 'margin-bottom:4px' }, 'A evolução do seu personagem'), el('p', { class: 'mut', style: 'margin-bottom:14px' }, 'É só motivação: não é previsão do seu corpo.'),
        el('div', { class: 'quadros' }, quadro('Nível 1', 1, 0, 0, 'qa'), ic('seta'), quadro('Nível atual', r.lvl, r.tier, cenaAtual(r.tier), 'qb')),
        el('div', { class: 'des' }, de('XP', '0', fnum(r.total)), de('Treinos', '0', fnum(r.treinos)), de('Séries', '0', fnum(r.series)), de('Exercícios diferentes', '0', fnum(j.resumo.exercicios)), de('Medalhas', '0', String(md)), de('Troféus', '0', String(g)))),
      el('section', { class: 'seg' }, el('h2', {}, 'Sua subida'), grafico(pts, { fmt: v => fnum(v) + ' XP', rotulo: 'XP acumulado', tabela: 'XP' })),
      el('section', { class: 'seg' }, el('h2', {}, 'Séries por semana'), grafico(J.seriesPorSemana(db.sessoes, T(), 8), { barras: true, fmt: v => plural(v, 'série', 'séries'), rotulo: 'Séries feitas por semana', tabela: 'Séries' })),
      cg.length ? el('section', { class: 'seg' }, el('h2', { style: 'margin-bottom:4px' }, 'Carga: primeiro e último registro'), el('div', { class: 'des' }, cg.map(({ e, p }) => de(e.n, fnum(p[0].v), kg(p[p.length - 1].v)))), nota('São só as cargas que você anotou. Não é meta nem medida de resultado.')) : '',
      adulto() ? cargaSec() : '',
      el('section', { class: 'seg' }, el('h2', { style: 'margin-bottom:12px' }, 'Estágios'), trilha),
      el('div', { class: 'pilha seg' }, c ? nota(AVISO_CORPO) : '', c ? nota('Imagens ilustrativas geradas por IA.') : '', nota('Nível, XP e prêmios medem esforço e constância. A carga que você levanta, o peso do corpo e as medidas não contam.'))].filter(Boolean);
  }

  function cargaSec() {
    const ids = EXERCICIOS.filter(e => J.cargas(db.sessoes, e.id).length), sec = el('section', { class: 'seg' }); if (!ids.length) return sec.append(el('h2', { style: 'margin-bottom:8px' }, 'Carga por exercício'), nota('Anote a carga das séries no treino. O gráfico aparece aqui.')), sec;
    if (!ids.some(e => e.id === carga)) carga = ids.slice().sort((a, b) => J.cargas(db.sessoes, b.id).length - J.cargas(db.sessoes, a.id).length)[0].id;
    const cx = el('div'), sel = el('select', { 'aria-label': 'Exercício do gráfico' }, ids.map(e => el('option', { value: e.id, selected: e.id === carga ? '' : null }, e.n))), p = () => cx.replaceChildren(grafCarga(carga));
    sel.addEventListener('change', () => { carga = sel.value; p(); }); p(); sec.append(el('h2', { style: 'margin-bottom:10px' }, 'Carga por exercício'), sel, cx); return sec;
  }

  /* Prêmios: nível, ouro, missões, medalhas, benefícios e os prêmios que a própria pessoa define. */
  function pre() {
    const r = E.calc(db.sessoes, T()), j = jogo(r), prox = E.TIERS[r.tier + 1];
    const ben = J.BENEFICIOS.map((b, i) => { const ok = i <= r.tier, uso = b.cor && db.cor === b.cor; return el('div', { class: 'ben' + (ok ? '' : ' falta') }, el('span', { class: 'mold m' + i }, el('i')), el('div', {}, el('b', {}, `${ESTAGIOS[i]} · nível ${E.TIERS[i]}`), el('span', { class: 'mut peq' }, `Moldura ${b.moldura}, cenário ${CENARIOS[i]}${b.cor ? ` e cor ${b.nome} no app` : ''}`)), !ok ? ic('cadeado') : b.cor ? el('button', { class: 'mini' + (uso ? ' on' : ''), 'aria-pressed': String(!!uso), on: () => { db.cor = uso ? null : b.cor; save(); tema(); const y = scrollY; pre(); scrollTo(0, y); } }, uso ? 'Em uso' : 'Usar cor') : ic('ok')); });
    const premio = (p, k) => { const falta = p.custo - j.saldo; return el('div', { class: 'missao' }, el('span', { class: 'bola' }, ic('premio')), el('div', {}, el('b', {}, p.n), falta > 0 ? barra(j.saldo, p.custo) : '', el('span', { class: 'mut peq' }, falta > 0 ? `Faltam ${fnum(falta)} de ouro` : `Custa ${fnum(p.custo)} de ouro`), el('button', { class: 'link', on: async () => { if (await pergunta('Apagar este prêmio?', p.n, 'Apagar', 'Manter')) { db.premios.splice(k, 1); save(); pre(); } } }, 'Apagar')),
      falta > 0 ? '' : el('button', { class: 'mini on', on: async () => { if (!await pergunta('Usar seu ouro?', `${p.n}, por ${fnum(p.custo)} de ouro.`, 'Trocar', 'Agora não')) return; db.compras.push({ n: p.n, custo: p.custo, data: T() }); save(); pre(); torrada('Aproveite! Você mereceu'); } }, 'Trocar')); };
    root.replaceChildren(topo('Prêmios'), el('div', { class: 'trono' }, el('div', { class: 'cab', style: 'margin:0' }, el('div', {}, el('span', { class: 'peq' }, ESTAGIOS[r.tier]), el('h1', {}, `Nível ${r.lvl}`)), el('span', { class: 'ouro-g num' }, ic('moeda'), fnum(j.saldo))), barra(r.cur, r.next), el('p', { class: 'peq', style: 'margin-top:8px' }, `${fnum(r.total)} XP no total. Faltam ${fnum(r.next - r.cur)} para o nível ${r.lvl + 1}.${prox ? ` Próximo benefício no nível ${prox}.` : ''}`)),
      el('section', { class: 'seg' }, el('div', { class: 'cab' }, el('h2', {}, 'Missões da semana'), el('span', { class: 'mut peq' }, 'Trocam todo domingo')), el('div', { class: 'pilha' }, j.missoes.map(missao), nota('Não cumpriu? Você não perde nada. Descansar também faz parte.'))),
      el('section', { class: 'seg' }, el('div', { class: 'cab' }, el('h2', {}, 'Seus prêmios'), ''), el('p', { class: 'mut', style: 'margin-bottom:12px' }, 'Crie os seus próprios prêmios e troque pelo ouro que ganhar. Quem dá o prêmio é você: o app não entrega nada.'), el('div', { class: 'pilha' }, db.premios.map(premio), bt([ic('mais'), 'Criar prêmio'], criarPremio, 'leve')),
        db.compras.length ? el('p', { class: 'mut peq', style: 'margin-top:12px' }, 'Já trocados: ' + db.compras.slice(-5).reverse().map(c => `${c.n} (${curta(c.data)})`).join(', ') + '.') : ''),
      el('div', { class: 'seg' }, bt([ic('escudo'), 'Ver medalhas e troféus'], () => { parte = 'conq'; ir('evo'); }, 'leve')),
      el('section', { class: 'seg' }, el('h2', { style: 'margin-bottom:6px' }, 'Benefícios por nível'), ben),
      el('section', { class: 'seg pilha' }, el('h2', {}, 'Como ganhar'), caixa(`Cada série vale 1 de ouro, até ${J.OURO_SERIE_DIA} por dia. Treino inteiro vale mais ${J.OURO_TREINO}. Missão vale ${J.OURO_MISSAO}. Medalha vale de ${J.OURO_MEDALHA.comum} a ${J.OURO_MEDALHA.lendaria}.`), nota('Ouro só existe dentro do app: não é dinheiro, não se compra e não se vende.' + (adulto() ? ' A carga que você levanta não muda XP, ouro nem medalha.' : ''))));
  }
  function criarPremio() {
    const n = el('input', { type: 'text', maxlength: '40', placeholder: 'Ex.: cinema no sábado', 'aria-label': 'Nome do prêmio' }), v = el('input', { type: 'text', inputmode: 'numeric', maxlength: '5', value: '150', 'aria-label': 'Preço em ouro' });
    folha(el('div', { class: 'corpo-f' }, cabFolha('Criar prêmio'), el('label', { class: 'campo' }, 'O que você quer ganhar?', n), el('label', { class: 'campo' }, 'Quanto custa, em ouro?', v), nota('Uma semana com 3 treinos inteiros e as 3 missões rende perto de 160 de ouro.'),
      bt('Salvar prêmio', () => { const c = parseInt(v.value, 10); if (!n.value.trim()) return pergunta('Falta o nome', 'Escreva qual é o prêmio.'); if (!(c > 0)) return pergunta('Falta o preço', 'Escreva um número maior que zero.'); db.premios.push({ n: n.value.trim(), custo: c }); save(); fechar(); })), () => { if (db.perfil) render(); });
  }

  /* Lembrete (Judge, PARECER-JUDGE-v3): desligado até o usuário ligar; permissão só nessa hora; menor de 18 só entre 8h e 21h;
     texto fixo, uma por dia marcado; desligar cancela tudo. Sem alarme exato. */
  const DIAS = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'], TEXTO_LEMBRETE = 'Está na hora do treino que você planejou.';
  const plugin = () => window.Capacitor?.Plugins?.LocalNotifications, horaOk = h => !!h && (adulto() || (h >= '08:00' && h <= '21:00'));
  async function agendar() {
    const l = db.lembrete, p = plugin(); await p.cancel({ notifications: DIAS.map((_, i) => ({ id: i + 1 })) }); if (!l.ligado) return;
    const [hour, minute] = l.hora.split(':').map(Number);
    await p.schedule({ notifications: l.dias.map(d => ({ id: d + 1, title: MARCA.nome, body: TEXTO_LEMBRETE, isExactNotification: false, schedule: { on: { weekday: d + 1, hour, minute } } })) });
  }
  function lembrete() {
    const l = db.lembrete || (db.lembrete = { ligado: false, dias: [], hora: '18:00' }), aplica = async () => { save(); if (plugin()) await agendar(); lembrete(); };
    const hora = el('input', { id: 'hora', type: 'time', value: l.hora, 'aria-label': 'Horário do lembrete', ...(adulto() ? {} : { min: '08:00', max: '21:00' }) });
    hora.addEventListener('change', () => { if (!horaOk(hora.value)) { pergunta('Horário não permitido', 'Escolha um horário entre 8h e 21h.'); hora.value = l.hora; return; } l.hora = hora.value; aplica(); });
    const ligar = async () => {
      if (!l.dias.length) return pergunta('Falta escolher o dia', 'Marque pelo menos um dia.');
      if (!plugin()) return pergunta('Só no celular', 'O lembrete funciona no app instalado no celular.');
      if ((await plugin().requestPermissions()).display !== 'granted') return pergunta('Sem permissão', 'Sem a permissão de notificações, o lembrete fica desligado.');
      l.ligado = true; aplica();
    };
    folha(el('div', { class: 'corpo-f' }, cabFolha('Lembrete de treino'), el('p', { class: 'mut' }, l.ligado ? 'Ligado.' : 'Desligado.'),
      el('h2', {}, 'Dias'), el('div', { class: 'dias' }, DIAS.map((n, i) => el('button', { class: l.dias.includes(i) ? 'on' : '', 'aria-pressed': String(l.dias.includes(i)), on: () => { l.dias = l.dias.includes(i) ? l.dias.filter(d => d !== i) : [...l.dias, i].sort(); if (!l.dias.length) l.ligado = false; aplica(); } }, n))),
      el('h2', {}, 'Horário'), hora, nota('O aviso chega por volta deste horário.'), bt(l.ligado ? 'Desligar lembrete' : 'Ligar lembrete', () => { if (l.ligado) { l.ligado = false; aplica(); } else ligar(); }, l.ligado ? 'leve' : ''), bt('Voltar aos ajustes', ajustes, 'leve')));
  }
  function ajustes() {
    const opc = (i, t, f) => el('button', { class: 'opc', on: f }, ic(i), el('span', {}, t), ic('seta')), t = db.tema || 'light';
    folha(el('div', { class: 'corpo-f' }, cabFolha('Ajustes'), marca(),
      el('div', {}, el('h2', { style: 'margin-bottom:12px' }, 'Aparência'), el('div', { class: 'tres' }, [['claro', 'light', 'sol', 'Claro'], ['escuro', 'dark', 'lua', 'Escuro'], ['auto', 'auto', 'auto', 'Automático']].map(([, v, i, n]) => el('button', { class: t === v ? 'on' : '', 'aria-pressed': String(t === v), on: () => { db.tema = v; save(); tema(); ajustes(); } }, ic(i), n)))),
      el('div', {}, el('h2', { style: 'margin-bottom:12px' }, 'Onde você treina'), el('div', { class: 'tres', style: 'grid-template-columns:1fr 1fr' }, [['casa', 'Em casa'], ['academia', 'Na academia']].map(([v, n]) => el('button', { class: db.perfil.local === v ? 'on' : '', 'aria-pressed': String(db.perfil.local === v), on: () => { db.perfil.local = v; save(); ajustes(); } }, n)))),
      el('div', {}, el('h2', { style: 'margin-bottom:12px' }, 'Descanso entre séries'), ajusteDescanso('Tempo padrão', () => db.descanso ?? 60, v => { db.descanso = v; }), nota('Dá para mudar em cada exercício, na tela do treino. O aviso aparece com o app aberto.')),
      el('div', {}, opc('sino', 'Lembrete de treino', lembrete), MARCA.politica ? el('a', { class: 'opc', href: MARCA.politica, target: '_blank', rel: 'noopener' }, ic('doc'), el('span', {}, 'Política de privacidade'), ic('seta')) : '', opc('info', 'Licenças', licencas), opc('lixo', 'Apagar meus dados', apagar)),
      el('div', { class: 'pilha' }, el('h2', {}, 'Cuidados'), caixa(AVISO), nota(DADOS))), () => db.perfil && render());
  }
  function licencas() {
    folha(el('div', { class: 'corpo-f' }, cabFolha('Licenças'), el('div', { class: 'aviso' }, el('b', {}, 'Capacitor e Local Notifications'), el('div', { class: 'mut' }, 'Copyright Ionic. Licença MIT. Usados no app instalado.')), bt('Voltar aos ajustes', ajustes, 'leve')));
  }
  async function apagar() {
    if (!await pergunta('Apagar todos os seus dados?', `Treinos, ${adulto() ? 'cargas, peso, meta, ' : ''}XP, prêmios e lembretes serão apagados deste aparelho. Não dá para desfazer.`, 'Apagar tudo', 'Cancelar')) return;
    try { localStorage.setItem(KEY, '{}'); localStorage.removeItem(KEY_PESOS); localStorage.removeItem(COPIA); travado = false; } catch (e) { }
    ultimoPeso = '{}'; if (COFRE) await COFRE.apagar().catch(() => pergunta('Peso', 'Não foi possível apagar o arquivo do peso. Desinstale o app para apagar.'));
    try { if (plugin()) await plugin().cancel({ notifications: DIAS.map((_, i) => ({ id: i + 1 })) }); }
    catch (e) { await pergunta('Lembretes', 'Seus dados foram apagados, mas não foi possível cancelar os lembretes. Desative as notificações do app nos ajustes do celular.'); }
    db = VAZIO(); tab = 'hoje'; tema(); fechar(); render();
  }

  const ir = t => { tab = t; if (t !== 'hist') mes = null; scrollTo(0, 0); render(); };
  nav.append(...[['hoje', 'treino', 'Treino'], ['lib', 'lib', 'Exercícios'], ['hist', 'hist', 'Histórico'], ['evo', 'escudo', 'Herói'], ['pre', 'premio', 'Prêmios']].map(([t, i, n]) => el('button', { 'data-t': t, on: () => ir(t) }, ic(i), n)));
  function render() {
    const ok = db.perfil && adulto(); nav.style.display = ok ? '' : 'none';
    nav.querySelectorAll('button').forEach(b => { b.classList.toggle('on', b.dataset.t === tab); b.dataset.t === tab ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current'); });
    if (!ok) return entrada();
    ({ hoje, lib, hist, evo, pre })[tab]();
  }
  lePesos().then(() => {
    /* Quem já treinava antes dos prêmios não recebe uma chuva de avisos: o que já foi ganho entra como visto. */
    if (db.nivelVisto == null) { const r = E.calc(db.sessoes, T()); db.nivelVisto = r.lvl; db.vistos = jogo(r).medalhas.filter(m => m.ok).map(m => m.id); }
    if (!db.trofeusVistos) { db.trofeusVistos = true; if (db.sessoes.length) db.vistos.push(...jogo().trofeus.filter(f => f.g).map(f => `tf-${f.id}-${f.g}`)); }
    /* App reaberto em outro dia: redesenha, se nenhuma tela estiver por cima. */
    let diaTela = T(); document.addEventListener('visibilitychange', () => { if (!document.hidden && !aberta && diaTela !== T()) { diaTela = T(); render(); } });
    document.title = MARCA.nome; tema(); render();
    if (pesoNaChave) save();
    if (ilegivel) pergunta('Não consegui ler seus dados', travado ? 'Libere espaço no celular e abra o app de novo. Nada foi apagado.' : 'Guardei uma cópia do original neste aparelho. O app começa vazio.');
  });
})();
