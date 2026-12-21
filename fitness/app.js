/* Be Your Hero Fitness — Fase 1: aluno sozinho, tudo no aparelho (sem conta, sem coleta). */
(function () {
  const KEY = 'byhf.v1', E = window.FitEngine, T = () => { const d = new Date(); return new Date(d - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10); };
  let db = { perfil: null, sessoes: [], treino: [] }, tab = 'hoje', filtro = 'todos';
  try { const r = localStorage.getItem(KEY); if (r) db = Object.assign(db, JSON.parse(r)); } catch (e) { }
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(db)); } catch (e) { } };
  const ex = id => EXERCICIOS.find(e => e.id === id);
  const el = (t, a, ...k) => { const n = document.createElement(t); Object.entries(a || {}).forEach(([x, v]) => x === 'on' ? Object.entries(v).forEach(([ev, f]) => n.addEventListener(ev, f)) : x === 'class' ? n.className = v : n.setAttribute(x, v)); k.flat().forEach(c => n.append(c)); return n; };
  const root = document.getElementById('app');

  /* Silhueta provisória (roupa de treino); vira imagem ilustrativa. Estágio muda a "definição". */
  function avatar(c, tier, largura = 150) {
    const w = 40 * c.r + tier * 1.5 * (c.f > .5 ? 1 : .5), def = Math.min(1, c.f + tier * .09), b = c.p === 'b';
    const om = w * (b ? .92 : 1.08), ci = w * (b ? .66 : .84) * (1.1 - def * .2), qd = w * (b ? 1.06 : .82), x = d => 100 + d;
    return `<svg viewBox="0 0 200 260" width="${largura}" role="img" aria-label="Silhueta, estágio ${tier + 1}">${b ? `<rect x="70" y="30" width="60" height="50" rx="24" fill="#4a3527"/>` : ''}<circle cx="100" cy="44" r="25" fill="#c9a27e"/><path d="M${x(-om)} 76Q100 68 ${x(om)} 76L${x(ci)} 136L${x(qd)} 184H${x(-qd)}L${x(-ci)} 136Z" fill="#7c5cff"/><rect x="${x(-om - 13)}" y="78" width="13" height="80" rx="6" fill="#c9a27e"/><rect x="${x(om)}" y="78" width="13" height="80" rx="6" fill="#c9a27e"/><rect x="${x(-qd * .9)}" y="178" width="${qd * .8}" height="74" rx="12" fill="#4f46b8"/><rect x="${x(qd * .1)}" y="178" width="${qd * .8}" height="74" rx="12" fill="#4f46b8"/><path d="M${x(-om * .5)} 100h${om}" stroke="#fff" stroke-opacity="${def * .5}" stroke-width="3"/></svg>`;
  }
  const desenho = (c, tier, largura) => { const n = el('div'); n.innerHTML = avatar(c, tier, largura); return n; };

  /* Textos exatos da Judge (PARECER-JUDGE-v2-FASE-0, itens 2.6 e 4). Não editar sem ela. */
  const AVISO = 'Este app não substitui o acompanhamento de um profissional de Educação Física registrado no CREF nem avaliação médica. Consulte um profissional antes de começar ou mudar seus treinos, principalmente se você tem alguma condição de saúde, está grávida ou voltando de lesão. Pare se sentir dor, tontura ou mal-estar e procure atendimento. Se você tem menos de 18 anos, treine com autorização e acompanhamento de um responsável.';
  const COM_RESPONSAVEL = 'Use o app com autorização e acompanhamento de um responsável. Mostre este aviso a ele antes de começar.';
  const adulto = () => db.perfil.faixa === 'adulto';

  /* Faixa etária fica só no aparelho. Menor de 12 não entra; menor de 18 não escolhe corpo. */
  function onboarding() {
    let faixa = null, corpo = null, local = 'casa', aceito = false;
    const op = (on, rotulo, f) => el('button', { class: on ? 'g' : 'o', style: 'margin:0 6px 6px 0', on: { click: () => { f(); paint(); } } }, rotulo);
    const paint = () => {
      const corpos = faixa === 'adulto' ? [el('p', { class: 'mut' }, 'Escolha o corpo que mais se parece com o seu hoje. Você evolui a partir dele.'),
        el('div', { class: 'grid' }, CORPOS.map(c => el('button', { class: 'corpo' + (corpo === c.id ? ' on' : ''), on: { click: () => { corpo = c.id; paint(); } } }, desenho(c, 0, 60), c.n)))] : [];
      const resto = !faixa ? [] : faixa === 'crianca' ? [el('p', { class: 'card' }, MARCA.menorDe12.replace('{nome}', MARCA.nome))] : [
        ...corpos,
        el('h2', {}, 'Onde você treina?'), el('div', {}, op(local === 'casa', 'Em casa', () => local = 'casa'), op(local === 'academia', 'Na academia', () => local = 'academia')),
        el('p', { class: 'card' }, AVISO), ...(faixa === 'adolescente' ? [el('p', { class: 'card' }, COM_RESPONSAVEL)] : []), el('div', {}, op(aceito, aceito ? '✓ Li e entendi' : 'Li e entendi', () => aceito = !aceito)),
        el('p', { class: 'aviso' }, 'Imagens ilustrativas. Seus dados ficam só neste aparelho.'),
        el('p', {}, el('button', { class: 'g', on: { click: () => {
          if (faixa === 'adulto' && !corpo) return alert('Escolha um corpo.');
          if (!aceito) return alert('Leia o aviso e marque "Li e entendi".');
          db.perfil = { faixa, local, aceite: T(), corpo: faixa === 'adulto' ? corpo : null }; save(); render();
        } } }, 'Começar'))];
      root.replaceChildren(el('h1', {}, MARCA.nome), el('h2', {}, 'Qual é a sua idade?'),
        el('div', {}, [['crianca', 'Menos de 12 anos'], ['adolescente', '12 a 17 anos'], ['adulto', '18 anos ou mais']].map(([id, n]) => op(faixa === id, n, () => faixa = id))), el('p', { class: 'aviso' }, 'Esta resposta fica só no seu aparelho.'), ...resto);
    };
    paint();
  }

  /* Sessão do dia segue o treino montado; série já feita não se perde se o exercício sair do treino. */
  function sessaoHoje() {
    let s = db.sessoes.find(x => x.data === T());
    if (!s) { s = { data: T(), itens: [] }; db.sessoes.push(s); }
    const antigos = new Map(s.itens.map(i => [i.id, i]));
    s.itens = db.treino.map(([id, n]) => ({ id, dif: ex(id).dif, series: n, feitas: Math.min(n, (antigos.get(id) || {}).feitas || 0) }))
      .concat(s.itens.filter(i => i.feitas && !db.treino.some(t => t[0] === i.id)));
    return s;
  }
  function hoje() {
    const s = sessaoHoje(), r = E.calc(db.sessoes), antes = r.total;
    if (s.itens.length && !db.perfil.avisoTreino) return root.replaceChildren(el('h1', {}, 'Antes do primeiro treino'), el('p', { class: 'card' }, AVISO), ...(adulto() ? [] : [el('p', { class: 'card' }, COM_RESPONSAVEL)]), el('button', { class: 'g', on: { click: () => { db.perfil.avisoTreino = T(); save(); hoje(); } } }, 'Li e entendi'));
    root.replaceChildren(el('h1', {}, 'Meu treino'), el('p', { class: 'mut' }, `Sequência: ${r.seq} dia(s) · Nível ${r.lvl} · ${r.total} XP`),
      ...(s.itens.length ? [] : [el('p', { class: 'card' }, 'Seu treino está vazio. Abra Exercícios e adicione os seus.')]),
      ...s.itens.map(i => {
        const t = db.treino.find(x => x[0] === i.id);
        const muda = d => { t[1] = Math.max(1, Math.min(6, t[1] + d)); save(); hoje(); };
        return el('div', { class: 'card' }, el('b', {}, ex(i.id).n), el('div', { class: 'mut' }, ex(i.id).d),
          Array.from({ length: i.series }, (_, k) => el('button', { class: 'serie' + (k < i.feitas ? ' on' : ''), on: { click: () => { i.feitas = (k + 1 === i.feitas) ? k : k + 1; save(); const d = E.calc(db.sessoes).total - antes; hoje(); if (d > 0) { toast(`+${d} XP`); descansar(); } } } }, String(k + 1))),
          t ? el('div', {}, el('button', { class: 'o serie', 'aria-label': 'Menos uma série', on: { click: () => muda(-1) } }, '− série'), el('button', { class: 'o serie', 'aria-label': 'Mais uma série', on: { click: () => muda(1) } }, '+ série'), el('button', { class: 'o serie', on: { click: () => { db.treino = db.treino.filter(x => x !== t); sessaoHoje(); save(); hoje(); } } }, 'Remover')) : '');
      }));
  }
  /* Cronômetro de descanso: só na tela, sem notificação. */
  let relogio = null;
  function descansar(seg = 60) {
    clearInterval(relogio); document.getElementById('descanso')?.remove();
    const fim = Date.now() + seg * 1000, txt = el('b', {}, ''), para = () => { clearInterval(relogio); box.remove(); };
    const box = el('div', { id: 'descanso', class: 'card row', style: 'position:fixed;bottom:64px;left:16px;right:16px;max-width:528px;margin:auto' }, txt, el('button', { class: 'o', on: { click: para } }, 'Pular'));
    const tic = () => { const r = Math.ceil((fim - Date.now()) / 1000); if (r <= 0) return para(); txt.textContent = `Descanso: ${r}s`; };
    document.body.append(box); relogio = setInterval(tic, 500); tic();
  }
  function hist() {
    const r = E.calc(db.sessoes), dias = db.sessoes.filter(s => s.itens.some(i => i.feitas)).sort((a, b) => a.data < b.data ? 1 : -1);
    root.replaceChildren(el('h1', {}, 'Histórico'), ...(dias.length ? [] : [el('p', { class: 'card' }, 'Nenhum treino registrado ainda.')]),
      ...dias.map(s => el('div', { class: 'card' }, el('div', { class: 'row' }, el('b', {}, s.data.split('-').reverse().join('/')), el('span', { class: 'mut' }, `+${r.porDia[s.data]} XP`)),
        ...s.itens.filter(i => i.feitas).map(i => el('div', { class: 'mut' }, `${ex(i.id).n}: ${i.feitas} de ${i.series} séries`)))));
  }
  function toast(t) { const n = el('div', { class: 'card', style: 'position:fixed;top:12px;left:50%;transform:translateX(-50%)' }, t); document.body.append(n); setTimeout(() => n.remove(), 1200); }

  function lib() {
    const lista = EXERCICIOS.filter(e => (filtro === 'todos' || e.g === filtro) && (db.perfil.local === 'academia' || e.local === 'casa'));
    root.replaceChildren(el('h1', {}, 'Exercícios'), el('div', {}, ['todos', ...Object.keys(GRUPOS)].map(g => el('button', { class: filtro === g ? 'g' : 'o', style: 'margin:0 6px 6px 0', on: { click: () => { filtro = g; lib(); } } }, g === 'todos' ? 'Todos' : GRUPOS[g]))),
      ...lista.map(e => {
        const tem = db.treino.some(t => t[0] === e.id);
        return el('div', { class: 'card' }, el('div', { class: 'row' }, el('b', {}, e.n), el('span', { class: 'mut' }, `${GRUPOS[e.g]} · ${e.local}`)), el('div', { class: 'mut' }, e.d),
          el('button', { class: tem ? 'o' : 'g', on: { click: () => { db.treino = tem ? db.treino.filter(t => t[0] !== e.id) : db.treino.concat([[e.id, 3]]); save(); lib(); } } }, tem ? 'Tirar do treino' : 'Adicionar ao treino'));
      }));
  }
  function evo() {
    const r = E.calc(db.sessoes), c = adulto() && CORPOS.find(x => x.id === db.perfil.corpo), pct = Math.min(100, r.cur / r.next * 100);
    const v = el('div', { class: 'card', style: 'text-align:center' }); v.innerHTML = c ? avatar(c, r.tier) : avatar({ r: 1, f: .35 }, 0); // menor de 18: silhueta neutra, igual em todos os estágios
    root.replaceChildren(el('h1', {}, 'Evolução'), v, el('div', { class: 'card' }, el('div', { class: 'row' }, el('b', {}, `Nível ${r.lvl} · ${ESTAGIOS[r.tier]}`), el('span', { class: 'mut' }, `${r.cur} / ${r.next} XP`)), el('div', { class: 'bar' }, el('i', { style: `width:${pct}%` }))),
      el('div', { class: 'card' }, `Sequência atual: ${r.seq} · Maior: ${r.maxSeq}`, el('br'), `Treinos: ${r.treinos} · Séries: ${r.series}`),
      el('p', { class: 'aviso' }, 'Imagem ilustrativa. Ranking e evolução medem esforço e constância, nunca peso ou medidas.'));
  }

  function ajuda() {
    root.replaceChildren(el('h1', {}, 'Ajuda'), el('p', { class: 'card' }, AVISO), ...(adulto() ? [] : [el('p', { class: 'card' }, COM_RESPONSAVEL)]), el('p', { class: 'aviso' }, 'Seus dados ficam só neste aparelho.'));
  }

  function render() {
    document.getElementById('nav').style.display = db.perfil && db.perfil.faixa ? 'flex' : 'none';
    document.querySelectorAll('nav button').forEach(b => b.classList.toggle('on', b.dataset.t === tab));
    if (!db.perfil || !db.perfil.faixa) return onboarding();
    ({ hoje, lib, hist, evo, ajuda })[tab]();
  }
  document.querySelectorAll('nav button').forEach(b => b.addEventListener('click', () => { tab = b.dataset.t; render(); }));
  document.title = MARCA.nome;
  render();
})();
