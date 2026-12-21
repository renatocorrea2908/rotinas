/* Be Your Hero Fitness — Fase 1: aluno sozinho, tudo no aparelho (sem conta, sem coleta). */
(function () {
  const KEY = 'byhf.v1', E = window.FitEngine, T = () => new Date().toISOString().slice(0, 10);
  let db = { perfil: null, sessoes: [] }, tab = 'hoje', filtro = 'todos';
  try { const r = localStorage.getItem(KEY); if (r) db = Object.assign(db, JSON.parse(r)); } catch (e) { }
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(db)); } catch (e) { } };
  const ex = id => EXERCICIOS.find(e => e.id === id);
  const el = (t, a, ...k) => { const n = document.createElement(t); Object.entries(a || {}).forEach(([x, v]) => x === 'on' ? Object.entries(v).forEach(([ev, f]) => n.addEventListener(ev, f)) : x === 'class' ? n.className = v : n.setAttribute(x, v)); k.flat().forEach(c => n.append(c)); return n; };
  const root = document.getElementById('app');

  /* Silhueta provisória; vira imagem de IA realista (ilustrativa). Estágio muda a "definição". */
  function avatar(c, tier) {
    const w = 46 * c.r + tier * 1.5 * (c.f > .5 ? 1 : .5), def = Math.min(1, c.f + tier * .09);
    return `<svg viewBox="0 0 200 260" width="150" role="img" aria-label="Avatar, estágio ${tier + 1}"><circle cx="100" cy="44" r="26" fill="#c9a27e"/><rect x="${100 - w}" y="76" width="${w * 2}" height="110" rx="${30 + (1 - def) * 20}" fill="#7c5cff"/><rect x="${100 - w * .55}" y="180" width="${w * .45}" height="70" rx="12" fill="#4f46b8"/><rect x="${100 + w * .1}" y="180" width="${w * .45}" height="70" rx="12" fill="#4f46b8"/><path d="M${100 - w * .5} 100h${w}" stroke="#fff" stroke-opacity="${def * .5}" stroke-width="3"/></svg>`;
  }

  function onboarding() {
    let corpo = null, local = 'casa';
    const paint = () => {
      root.replaceChildren(el('h1', {}, 'Be Your Hero Fitness'), el('p', { class: 'mut' }, 'Escolha o corpo que mais se parece com o seu hoje. Você evolui a partir dele.'),
        el('div', { class: 'grid' }, CORPOS.map(c => el('button', { class: 'corpo' + (corpo === c.id ? ' on' : ''), on: { click: () => { corpo = c.id; paint(); } } }, c.n))),
        el('h2', {}, 'Onde você treina?'), el('div', { class: 'row' }, ['casa', 'academia'].map(l => el('button', { class: local === l ? 'g' : 'o', on: { click: () => { local = l; paint(); } } }, l === 'casa' ? 'Em casa' : 'Na academia'))),
        el('p', { class: 'aviso' }, 'Imagens ilustrativas. O app não prescreve treino nem substitui médico ou profissional de educação física. Seus dados ficam só neste aparelho.'),
        el('p', {}, el('button', { class: 'g', on: { click: () => { if (!corpo) return alert('Escolha um corpo.'); db.perfil = { corpo, local }; save(); render(); } } }, 'Começar')));
    };
    paint();
  }

  function sessaoHoje() { let s = db.sessoes.find(x => x.data === T()); if (!s) { s = { data: T(), itens: TREINOS[db.perfil.local].map(([id, n]) => ({ id, dif: ex(id).dif, series: n, feitas: 0 })) }; db.sessoes.push(s); } return s; }
  function hoje() {
    const s = sessaoHoje(), r = E.calc(db.sessoes), antes = r.total;
    root.replaceChildren(el('h1', {}, 'Treino de hoje'), el('p', { class: 'mut' }, `Sequência: ${r.seq} dia(s) · Nível ${r.lvl} · ${r.total} XP`),
      ...s.itens.map(i => el('div', { class: 'card' }, el('b', {}, ex(i.id).n), el('div', { class: 'mut' }, ex(i.id).d),
        Array.from({ length: i.series }, (_, k) => el('button', { class: 'serie' + (k < i.feitas ? ' on' : ''), on: { click: () => { i.feitas = (k + 1 === i.feitas) ? k : k + 1; save(); const d = E.calc(db.sessoes).total - antes; hoje(); if (d > 0) toast(`+${d} XP`); } } }, String(k + 1))))));
  }
  function toast(t) { const n = el('div', { class: 'card', style: 'position:fixed;top:12px;left:50%;transform:translateX(-50%)' }, t); document.body.append(n); setTimeout(() => n.remove(), 1200); }

  function lib() {
    root.replaceChildren(el('h1', {}, 'Exercícios'), el('div', {}, ['todos', ...Object.keys(GRUPOS)].map(g => el('button', { class: filtro === g ? 'g' : 'o', style: 'margin:0 6px 6px 0', on: { click: () => { filtro = g; lib(); } } }, g === 'todos' ? 'Todos' : GRUPOS[g]))),
      ...EXERCICIOS.filter(e => filtro === 'todos' || e.g === filtro).map(e => el('div', { class: 'card' }, el('div', { class: 'row' }, el('b', {}, e.n), el('span', { class: 'mut' }, `${GRUPOS[e.g]} · ${e.local}`)), el('div', { class: 'mut' }, e.d))));
  }
  function evo() {
    const r = E.calc(db.sessoes), c = CORPOS.find(x => x.id === db.perfil.corpo), pct = Math.min(100, r.cur / r.next * 100);
    const v = el('div', { class: 'card', style: 'text-align:center' }); v.innerHTML = avatar(c, r.tier);
    root.replaceChildren(el('h1', {}, 'Evolução'), v, el('div', { class: 'card' }, el('div', { class: 'row' }, el('b', {}, `Nível ${r.lvl} · ${ESTAGIOS[r.tier]}`), el('span', { class: 'mut' }, `${r.cur} / ${r.next} XP`)), el('div', { class: 'bar' }, el('i', { style: `width:${pct}%` }))),
      el('div', { class: 'card' }, `Sequência atual: ${r.seq} · Maior: ${r.maxSeq}`, el('br'), `Treinos: ${r.treinos} · Séries: ${r.series}`),
      el('p', { class: 'aviso' }, 'Imagem ilustrativa. Ranking e evolução medem esforço e constância, nunca peso ou medidas.'));
  }

  function render() {
    document.getElementById('nav').style.display = db.perfil ? 'flex' : 'none';
    document.querySelectorAll('nav button').forEach(b => b.classList.toggle('on', b.dataset.t === tab));
    if (!db.perfil) return onboarding();
    ({ hoje, lib, evo })[tab]();
  }
  document.querySelectorAll('nav button').forEach(b => b.addEventListener('click', () => { tab = b.dataset.t; render(); }));
  render();
})();
