/* BYH Fitness — Fase 1: aluno sozinho, tudo no aparelho (sem conta, sem coleta). */
(function () {
  const KEY = 'byhf.v1', E = window.FitEngine, T = () => { const d = new Date(); return new Date(d - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10); };
  let db = { perfil: null, sessoes: [], treino: [] }, tab = 'hoje', filtro = 'todos';
  try { const r = localStorage.getItem(KEY); if (r) db = Object.assign(db, JSON.parse(r)); } catch (e) { }
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(db)); } catch (e) { } };
  const ex = id => EXERCICIOS.find(e => e.id === id);
  /* Dado salvo em formato inesperado, ou exercício que saiu da biblioteca, não pode travar o app. */
  const lista = x => Array.isArray(x) ? x : [];
  /* Judge: nome sempre inteiro, com logo próprio e "por FineApps". */
  const assinatura = () => el('div', { style: 'display:flex;gap:12px;align-items:center;margin-bottom:12px' }, el('img', { src: 'logo/icone-loja.svg', alt: '', width: '56', height: '56', style: 'border-radius:12px' }), el('div', {}, el('h1', { style: 'margin:0' }, MARCA.nome), el('div', { class: 'mut' }, 'por FineApps')));
  const AVISO_DESENHO = 'Desenho ilustrativo. Em caso de dúvida sobre a postura, procure um profissional de Educação Física.'; // texto da Judge (v5)
  const notaDesenho = () => el('p', { class: 'aviso' }, AVISO_DESENHO);
  const figura = id => { const d = el('div'); d.innerHTML = desenhoExercicio(id); return d; };
  if (db.perfil && typeof db.perfil !== 'object') db.perfil = null;
  db.treino = lista(db.treino).filter(t => Array.isArray(t) && ex(t[0]));
  db.sessoes = lista(db.sessoes).filter(s => s && typeof s.data === 'string').map(s => ({ ...s, itens: lista(s.itens).filter(i => i && ex(i.id)) }));
  if (db.lembrete && !Array.isArray(db.lembrete.dias)) delete db.lembrete;
  const el = (t, a, ...k) => { const n = document.createElement(t); Object.entries(a || {}).forEach(([x, v]) => x === 'on' ? Object.entries(v).forEach(([ev, f]) => n.addEventListener(ev, f)) : x === 'class' ? n.className = v : n.setAttribute(x, v)); k.flat().forEach(c => n.append(c)); return n; };
  const root = document.getElementById('app');

  /* Silhueta (reserva quando falta a imagem). Parecer da Judge: emagrecer nunca é prêmio.
     A evolução muda só ombro, braço, perna e postura; cintura e quadril não mudam. */
  function avatar(c, tier, largura = 150) {
    const t = tier / 7, b = c.p === 'b', atl = c.f > .5 ? .25 : 0, m = Math.min(1, t + atl); // m = músculo aparente
    const base = 34 * c.r, om = base * (b ? .92 : 1.05) + m * (b ? 11 : 20), ci = base * (b ? .82 : .98);
    const qd = base * (b ? 1.12 : .9), br = 9 + (c.r - .8) * 8 + m * 11, pn = qd * .72 + m * 5;
    const pele = '#c9a27e', roupa = '#7c5cff', perna = '#4f46b8';
    const lado = f => [1, -1].map(f).join('');
    const braco = lado(d => { const x = d * om; return `<path d="M${100 + x - d * 3} 82Q${100 + x + d * (br + m * 6)} 92 ${100 + x + d * br * .8} 116L${100 + x + d * br * .55} 160Q${100 + x} 168 ${100 + x - d * 2} 158L${100 + x - d * 6} 100Z" fill="${pele}"/>` + (m > .35 ? `<circle cx="${100 + x}" cy="84" r="${5 + m * 7}" fill="${pele}"/>` : ''); });
    const pernas = lado(d => `<path d="M${100 + d * 2} 178H${100 + d * qd}Q${100 + d * (qd + m * 6)} 204 ${100 + d * (qd * .3 + pn * .5)} 254H${100 + d * (qd * .3)}Q${100 + d * 3} 214 ${100 + d * 2} 178Z" fill="${perna}"/>`);
    const tronco = `<path d="M${100 - om} 78Q100 ${66 - m * 4} ${100 + om} 78Q${100 + om - m * 2} 108 ${100 + ci} 140L${100 + qd} 182H${100 - qd}L${100 - ci} 140Q${100 - om + m * 2} 108 ${100 - om} 78Z" fill="${roupa}"/>`;
    const aura = tier >= 3 ? `<ellipse cx="100" cy="140" rx="${66 + tier * 4}" ry="${108 + tier * 2}" fill="#facc15" opacity="${(tier - 2) * .035}"/>` : '';
    const faixa = tier >= 5 ? `<rect x="${100 - ci - 1}" y="160" width="${(ci + 1) * 2}" height="7" rx="3" fill="#facc15"/>` : '';
    const coroa = tier === 7 ? `<path d="M82 18l-4-16 12 9 10-11 10 11 12-9-4 16z" fill="#facc15"/>` : '';
    const cabelo = b ? `<rect x="73" y="${28 - t * 4}" width="54" height="52" rx="24" fill="#4a3527"/>` : '';
    return `<svg viewBox="0 0 200 260" width="${largura}" role="img" aria-label="Silhueta, estágio ${tier + 1}">${aura}<g transform="translate(0 ${(1 - t) * 6})">${cabelo}<rect x="92" y="62" width="16" height="18" fill="${pele}"/><circle cx="100" cy="44" r="22" fill="${pele}"/>${coroa}${braco}${pernas}${tronco}${faixa}</g></svg>`;
  }
  /* Imagem por corpo e estágio (img/corpos/a1-1 … b4-8). WebP no pacote, PNG no desenvolvimento, silhueta se faltar. */
  const desenho = (c, tier, largura) => {
    const n = el('div', { class: 'avatar', style: `width:${largura}px` }), fontes = ['webp', 'png'].map(x => `img/corpos/${c.id}-${tier + 1}.${x}`);
    const img = el('img', { src: fontes.shift(), alt: `Corpo ${c.n}, estágio ${tier + 1}` });
    img.addEventListener('error', () => { if (fontes.length) img.src = fontes.shift(); else { n.className = ''; n.innerHTML = avatar(c, tier, largura); } });
    img.addEventListener('load', () => {
      if (largura < 100) return document.getElementById('aviso-ia')?.removeAttribute('hidden'); // miniatura: sem enfeite
      if (tier >= 3) n.classList.add('brilho');
      if (tier === 7) n.append(el('span', { class: 'coroa', 'aria-hidden': 'true' }, '👑'));
      n.append(el('div', { class: 'mut' }, 'Imagem ilustrativa gerada por IA'));
    });
    n.append(img);
    return n;
  };

  /* Textos exatos da Judge (PARECER-JUDGE-v2-FASE-0, itens 2.6 e 4). Não editar sem ela. */
  const AVISO = 'Este app não substitui o acompanhamento de um profissional de Educação Física registrado no CREF nem avaliação médica. Consulte um profissional antes de começar ou mudar seus treinos, principalmente se você tem alguma condição de saúde, está grávida ou voltando de lesão. Pare se sentir dor, tontura ou mal-estar e procure atendimento. Se você tem menos de 18 anos, treine com autorização e acompanhamento de um responsável.';
  const COM_RESPONSAVEL = 'Use o app com autorização e acompanhamento de um responsável. Mostre este aviso a ele antes de começar.';
  const DADOS = 'Seus dados não são enviados para a FineApps.';
  const adulto = () => db.perfil.faixa === 'adulto';

  /* Faixa etária fica só no aparelho. Menor de 12 não entra; menor de 18 não escolhe corpo. */
  function onboarding() {
    let faixa = db.bloqueado ? 'crianca' : null, corpo = null, local = 'casa', aceito = false;
    const op = (on, rotulo, f) => el('button', { class: on ? 'g' : 'o', style: 'margin:0 6px 6px 0', on: { click: () => { f(); paint(); } } }, rotulo);
    const paint = () => {
      const corpos = faixa === 'adulto' ? [el('p', { class: 'mut' }, 'Escolha o avatar que mais se parece com você hoje. Ele evolui com o seu esforço.'),
        el('div', { class: 'grid' }, CORPOS.map(c => el('button', { class: 'corpo' + (corpo === c.id ? ' on' : ''), on: { click: () => { corpo = c.id; paint(); } } }, desenho(c, 0, 60), c.n))), el('p', { class: 'aviso', id: 'aviso-ia', hidden: '' }, 'Imagens ilustrativas geradas por IA.')] : [];
      /* Judge, 21/12: confirmar antes de gravar o bloqueio, sem avisar que o app será bloqueado. */
      const resto = !faixa ? [] : faixa === 'confirma' ? [el('p', { class: 'card' }, 'Você marcou que tem menos de 12 anos. Está certo?'),
        el('div', {}, op(false, 'Sim', () => { faixa = 'crianca'; db.bloqueado = true; save(); }), op(false, 'Corrigir', () => faixa = null))] : faixa === 'crianca' ? [el('p', { class: 'card' }, MARCA.menorDe12.replace('{nome}', MARCA.nome))] : [
        ...corpos,
        el('h2', {}, 'Onde você treina?'), el('div', {}, op(local === 'casa', 'Em casa', () => local = 'casa'), op(local === 'academia', 'Na academia', () => local = 'academia')),
        el('p', { class: 'card' }, AVISO), ...(faixa === 'adolescente' ? [el('p', { class: 'card' }, COM_RESPONSAVEL)] : []), el('div', {}, op(aceito, aceito ? '✓ Li e entendi' : 'Li e entendi', () => aceito = !aceito)),
        el('p', { class: 'aviso' }, DADOS),
        el('p', {}, el('button', { class: 'g', on: { click: () => {
          if (faixa === 'adulto' && !corpo) return alert('Escolha um avatar.');
          if (!aceito) return alert('Leia o aviso e marque "Li e entendi".');
          db.perfil = { faixa, local, aceite: T(), corpo: faixa === 'adulto' ? corpo : null }; save(); render();
        } } }, 'Começar'))];
      root.replaceChildren(assinatura(), el('h2', {}, 'Qual é a sua idade?'),
        ...(faixa === 'crianca' || faixa === 'confirma' ? [] : [el('div', {}, [['crianca', 'Menos de 12 anos'], ['adolescente', '12 a 17 anos'], ['adulto', '18 anos ou mais']].map(([id, n]) => op(faixa === id, n, () => faixa = id === 'crianca' ? 'confirma' : id))), el('p', { class: 'aviso' }, 'Esta resposta não é enviada para a FineApps.')]), ...resto);
    };
    paint();
  }

  /* Sessão do dia segue o treino montado; série já feita não se perde se o exercício sair do treino. */
  function sessaoHoje() {
    let s = db.sessoes.find(x => x.data === T());
    if (!s) { s = { data: T(), itens: [] }; db.sessoes.push(s); }
    const antigos = new Map(s.itens.map(i => [i.id, i]));
    s.itens = db.treino.map(([id, n]) => ({ id, dif: adulto() ? ex(id).dif : 2, series: n, // menor: mesmo XP em qualquer exercício
       feitas: Math.min(n, (antigos.get(id) || {}).feitas || 0) }))
      .concat(s.itens.filter(i => i.feitas && !db.treino.some(t => t[0] === i.id)));
    return s;
  }
  function hoje() {
    const s = sessaoHoje(), r = E.calc(db.sessoes, T()), antes = r.total;
    if (s.itens.length && !db.perfil.avisoTreino) return root.replaceChildren(el('h1', {}, 'Antes do primeiro treino'), el('p', { class: 'card' }, AVISO), ...(adulto() ? [] : [el('p', { class: 'card' }, COM_RESPONSAVEL)]), el('button', { class: 'g', on: { click: () => { db.perfil.avisoTreino = T(); save(); hoje(); } } }, 'Li e entendi'));
    root.replaceChildren(el('h1', {}, 'Meu treino'), ...(db.treino.length ? [notaDesenho()] : []), el('p', { class: 'mut' }, `Sequência: ${r.seq} treino(s) · Nível ${r.lvl} · ${r.total} XP`),
      el('button', { class: 'o', on: { click: () => lembrete() } }, 'Lembrete de treino'),
      ...((r.porDia[T()] || 0) >= E.XP_TETO_DIA ? [el('p', { class: 'card' }, 'Você já ganhou todo o XP de hoje. Descansar também faz parte.')] : []),
      ...(s.itens.length ? [] : [el('p', { class: 'card' }, 'Seu treino está vazio. Abra Exercícios e adicione os seus.')]),
      ...s.itens.map(i => {
        const t = db.treino.find(x => x[0] === i.id);
        const muda = d => { t[1] = Math.max(1, Math.min(6, t[1] + d)); save(); hoje(); };
        return el('div', { class: 'card' }, el('b', {}, ex(i.id).n), el('div', { class: 'mut' }, ex(i.id).d), figura(i.id),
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
  /* Lembrete (condições da Judge, PARECER-JUDGE-v3): desligado até o usuário ligar; permissão só nessa hora;
     menor de 18 só entre 8h e 21h; texto fixo, uma por dia marcado; desligar cancela tudo. Sem alarme exato. */
  const DIAS = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'], TEXTO_LEMBRETE = 'Está na hora do treino que você planejou.';
  const plugin = () => window.Capacitor?.Plugins?.LocalNotifications;
  const horaOk = h => !!h && (adulto() || (h >= '08:00' && h <= '21:00'));
  async function agendar() {
    const l = db.lembrete, p = plugin();
    await p.cancel({ notifications: DIAS.map((_, i) => ({ id: i + 1 })) });
    if (!l.ligado) return;
    const [hour, minute] = l.hora.split(':').map(Number);
    await p.schedule({ notifications: l.dias.map(d => ({ id: d + 1, title: MARCA.nome, body: TEXTO_LEMBRETE, isExactNotification: false, schedule: { on: { weekday: d + 1, hour, minute } } })) });
  }
  function lembrete() {
    const l = db.lembrete || (db.lembrete = { ligado: false, dias: [], hora: '18:00' });
    const aplica = async () => { save(); if (plugin()) await agendar(); lembrete(); };
    const hora = el('input', { type: 'time', value: l.hora, 'aria-label': 'Horário do lembrete', ...(adulto() ? {} : { min: '08:00', max: '21:00' }) });
    hora.addEventListener('change', () => { if (!horaOk(hora.value)) { alert('Escolha um horário entre 8h e 21h.'); hora.value = l.hora; return; } l.hora = hora.value; aplica(); });
    const ligar = async () => {
      if (!l.dias.length) return alert('Marque pelo menos um dia.');
      if (!plugin()) return alert('O lembrete funciona no app instalado no celular.');
      if ((await plugin().requestPermissions()).display !== 'granted') return alert('Sem a permissão de notificações, o lembrete fica desligado.');
      l.ligado = true; aplica();
    };
    root.replaceChildren(el('h1', {}, 'Lembrete de treino'), el('p', { class: 'mut' }, l.ligado ? 'Ligado.' : 'Desligado.'),
      ...(adulto() ? [] : [el('p', { class: 'card' }, 'Combine os horários com seu responsável.')]),
      el('div', {}, DIAS.map((n, i) => el('button', { class: 'serie' + (l.dias.includes(i) ? ' on' : ' o'), on: { click: () => { l.dias = l.dias.includes(i) ? l.dias.filter(d => d !== i) : [...l.dias, i].sort(); if (!l.dias.length) l.ligado = false; aplica(); } } }, n))),
      el('p', {}, hora), el('p', { class: 'mut' }, 'O aviso chega por volta deste horário.'),
      el('button', { class: l.ligado ? 'o' : 'g', on: { click: () => { if (l.ligado) { l.ligado = false; aplica(); } else ligar(); } } }, l.ligado ? 'Desligar lembrete' : 'Ligar lembrete'),
      el('p', {}, el('button', { class: 'o', on: { click: () => hoje() } }, 'Voltar ao treino')));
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
    root.replaceChildren(el('h1', {}, 'Exercícios'), notaDesenho(), el('div', {}, ['todos', ...Object.keys(GRUPOS)].map(g => el('button', { class: filtro === g ? 'g' : 'o', style: 'margin:0 6px 6px 0', on: { click: () => { filtro = g; lib(); } } }, g === 'todos' ? 'Todos' : GRUPOS[g]))),
      ...lista.map(e => {
        const tem = db.treino.some(t => t[0] === e.id);
        return el('div', { class: 'card' }, el('div', { class: 'row' }, el('b', {}, e.n), el('span', { class: 'mut' }, `${GRUPOS[e.g]} · ${e.local}`)), el('div', { class: 'mut' }, e.d), figura(e.id),
          el('button', { class: tem ? 'o' : 'g', on: { click: () => { db.treino = tem ? db.treino.filter(t => t[0] !== e.id) : db.treino.concat([[e.id, 1]]); save(); lib(); } } }, tem ? 'Tirar do treino' : 'Adicionar ao treino'));
      }));
  }
  function evo() {
    const r = E.calc(db.sessoes, T()), c = adulto() && CORPOS.find(x => x.id === db.perfil.corpo), pct = Math.min(100, r.cur / r.next * 100);
    const v = el('div', { class: 'card', style: 'text-align:center' }); if (c) v.append(desenho(c, r.tier, 200)); else v.innerHTML = avatar({ r: 1, f: .35 }, 0); // menor de 18: silhueta neutra, igual em todos os estágios
    root.replaceChildren(el('h1', {}, 'Evolução'), v, el('div', { class: 'card' }, el('div', { class: 'row' }, el('b', {}, `Nível ${r.lvl} · ${ESTAGIOS[r.tier]}`), el('span', { class: 'mut' }, `${r.cur} / ${r.next} XP`)), el('div', { class: 'bar' }, el('i', { style: `width:${pct}%` }))),
      el('div', { class: 'card' }, `Sequência atual: ${r.seq} · Maior: ${r.maxSeq}`, el('br'), `Treinos: ${r.treinos} · Séries: ${r.series}`),
      ...(adulto() ? [el('p', { class: 'aviso' }, 'A evolução do avatar é um símbolo do seu esforço. Não é previsão do seu corpo.')] : []),
      el('p', { class: 'aviso' }, 'Nível e evolução medem esforço e constância, nunca peso ou medidas.'));
  }

  function ajuda() {
    root.replaceChildren(el('h1', {}, 'Ajuda'), assinatura(), el('p', { class: 'card' }, AVISO), ...(adulto() ? [] : [el('p', { class: 'card' }, COM_RESPONSAVEL)]), el('p', { class: 'aviso' }, DADOS),
      MARCA.politica ? el('p', {}, el('a', { href: MARCA.politica, target: '_blank', rel: 'noopener' }, 'Política de privacidade')) : el('p', { class: 'mut' }, 'Política de privacidade: em preparação.'),
      el('p', {}, el('button', { class: 'o', on: { click: licencas } }, 'Licenças')),
      el('p', {}, el('button', { class: 'o', on: { click: apagar } }, 'Apagar meus dados')));
  }
  function licencas() {
    root.replaceChildren(el('h1', {}, 'Licenças'), el('div', { class: 'card' }, el('b', {}, 'Capacitor e Local Notifications'), el('div', { class: 'mut' }, 'Copyright Ionic. Licença MIT. Usados no app instalado.')),
      el('button', { class: 'o', on: { click: () => ajuda() } }, 'Voltar'));
  }
  async function apagar() {
    if (!confirm('Apagar todos os seus dados deste aparelho? Treinos, XP e lembretes serão apagados. Não dá para desfazer.')) return;
    try { localStorage.removeItem(KEY); } catch (e) { }
    try { if (plugin()) await plugin().cancel({ notifications: DIAS.map((_, i) => ({ id: i + 1 })) }); }
    catch (e) { alert('Seus dados foram apagados, mas não foi possível cancelar os lembretes. Desative as notificações do app nos ajustes do celular.'); }
    location.reload();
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
