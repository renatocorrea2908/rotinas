/* Be Your Hero Fitness — prêmios (puro, sem tela). Tudo é derivado do histórico: desfazer uma série desfaz o prêmio.
   Regras: não dá XP a mais (o teto diário do motor vale); carga levantada nunca rende XP, ouro ou medalha; nada é sorteado nem vendido. */
(function (root) {
  const OURO_SERIE = 1, OURO_SERIE_DIA = 20, OURO_TREINO = 10, OURO_MISSAO = 30;
  const OURO_MEDALHA = { comum: 20, rara: 50, epica: 100, lendaria: 250 };
  const RARIDADE = { comum: 'Comum', rara: 'Rara', epica: 'Épica', lendaria: 'Lendária' };

  const dia = d => Math.round(Date.parse(d + 'T00:00:00Z') / 86400000);
  const semanaDe = d => Math.floor((dia(d) + 4) / 7);                       // semana de domingo a sábado
  const feitas = i => Math.max(0, Math.min(i.feitas | 0, i.series | 0));

  /* Medalhas: v(resumo) devolve o valor atual; a meta é m. */
  const MEDALHAS = [
    { id: 't1', n: 'Primeiro passo', d: 'Faça o seu primeiro treino', r: 'comum', i: 'treino', m: 1, v: s => s.treinos },
    { id: 't10', n: 'Pegou o ritmo', d: 'Faça 10 treinos', r: 'comum', i: 'treino', m: 10, v: s => s.treinos },
    { id: 't25', n: 'Virou hábito', d: 'Faça 25 treinos', r: 'rara', i: 'treino', m: 25, v: s => s.treinos },
    { id: 't50', n: 'Meio cento', d: 'Faça 50 treinos', r: 'rara', i: 'treino', m: 50, v: s => s.treinos },
    { id: 't100', n: 'Centurião', d: 'Faça 100 treinos', r: 'epica', i: 'treino', m: 100, v: s => s.treinos },
    { id: 't250', n: 'Lenda do treino', d: 'Faça 250 treinos', r: 'lendaria', i: 'treino', m: 250, v: s => s.treinos },
    { id: 'c5', n: 'Dever cumprido', d: 'Complete 5 treinos inteiros', r: 'comum', i: 'ok', m: 5, v: s => s.completos },
    { id: 'c30', n: 'Sem deixar nada', d: 'Complete 30 treinos inteiros', r: 'rara', i: 'ok', m: 30, v: s => s.completos },
    { id: 's5', n: 'Faísca', d: 'Sequência de 5 treinos', r: 'comum', i: 'fogo', m: 5, v: s => s.maxSeq },
    { id: 's15', n: 'Em chamas', d: 'Sequência de 15 treinos', r: 'rara', i: 'fogo', m: 15, v: s => s.maxSeq },
    { id: 's40', n: 'Inabalável', d: 'Sequência de 40 treinos', r: 'epica', i: 'fogo', m: 40, v: s => s.maxSeq },
    { id: 'n100', n: 'Cem séries', d: 'Faça 100 séries', r: 'comum', i: 'evo', m: 100, v: s => s.series },
    { id: 'n500', n: 'Quinhentas', d: 'Faça 500 séries', r: 'rara', i: 'evo', m: 500, v: s => s.series },
    { id: 'n2000', n: 'Duas mil', d: 'Faça 2.000 séries', r: 'epica', i: 'evo', m: 2000, v: s => s.series },
    { id: 'e10', n: 'Curioso', d: 'Experimente 10 exercícios', r: 'comum', i: 'lib', m: 10, v: s => s.exercicios },
    { id: 'e25', n: 'Explorador', d: 'Experimente 25 exercícios', r: 'rara', i: 'lib', m: 25, v: s => s.exercicios },
    { id: 'g7', n: 'Corpo inteiro', d: 'Treine os 7 grupos', r: 'rara', i: 'escudo', m: 7, v: s => s.grupos },
    { id: 'm3', n: 'Semana completa', d: 'Cumpra as 3 missões na mesma semana', r: 'rara', i: 'alvo', m: 1, v: s => s.semanasPerfeitas },
    { id: 'm10', n: 'Dez semanas completas', d: 'Cumpra as 3 missões em 10 semanas', r: 'epica', i: 'alvo', m: 10, v: s => s.semanasPerfeitas },
    { id: 'l10', n: 'Dois dígitos', d: 'Chegue ao nível 10', r: 'rara', i: 'coroa', m: 10, v: s => s.lvl },
    { id: 'l50', n: 'Lenda', d: 'Chegue ao nível 50', r: 'lendaria', i: 'coroa', m: 50, v: s => s.lvl }
  ];

  /* Missões da semana: metas moderadas (no máximo 3 dias), para não empurrar ninguém a treinar demais. */
  const POOL = [
    [{ id: 'dias', n: 'Treine em 3 dias', m: 3 }],
    [{ id: 'completos', n: 'Complete 2 treinos inteiros', m: 2 }, { id: 'series', n: 'Faça 30 séries', m: 30 }],
    [{ id: 'grupos', n: 'Treine 3 grupos diferentes', m: 3 }, { id: 'exercicios', n: 'Faça 6 exercícios diferentes', m: 6 }]
  ];
  const missoesDa = w => POOL.map(p => p[((w % p.length) + p.length) % p.length]);

  /* Benefícios por estágio (mesmos níveis do motor). cor = cor do app liberada. */
  const BENEFICIOS = [
    { moldura: 'Ferro' }, { moldura: 'Bronze', cor: 'oceano', nome: 'Oceano' }, { moldura: 'Prata' }, { moldura: 'Ouro', cor: 'floresta', nome: 'Floresta' },
    { moldura: 'Esmeralda' }, { moldura: 'Safira', cor: 'brasa', nome: 'Brasa' }, { moldura: 'Rubi' }, { moldura: 'Diamante' }
  ];

  /* grupoDe(id) devolve o grupo do exercício. base = resultado de FitEngine.calc. */
  function calc(sessoes, base, grupoDe, hoje, compras) {
    const sem = {}, exs = new Set(), grs = new Set(); let completos = 0, ouro = 0;
    (sessoes || []).forEach(s => {
      const f = s.itens.filter(i => feitas(i)), n = f.reduce((a, i) => a + feitas(i), 0); if (!n) return;
      const w = sem[semanaDe(s.data)] = sem[semanaDe(s.data)] || { dias: new Set(), series: 0, completos: 0, grupos: new Set(), exercicios: new Set() };
      const inteiro = s.itens.every(i => feitas(i) >= (i.series | 0));
      w.dias.add(s.data); w.series += n; if (inteiro) { w.completos++; completos++; }
      f.forEach(i => { w.exercicios.add(i.id); w.grupos.add(grupoDe(i.id)); exs.add(i.id); grs.add(grupoDe(i.id)); });
      ouro += Math.min(n * OURO_SERIE, OURO_SERIE_DIA) + (inteiro ? OURO_TREINO : 0);
    });
    const valor = (w, id) => { const v = w && w[id]; return v == null ? 0 : typeof v === 'number' ? v : v.size; };
    let semanasPerfeitas = 0, cumpridas = 0;
    Object.keys(sem).forEach(k => { const ok = missoesDa(+k).filter(m => valor(sem[k], m.id) >= m.m).length; cumpridas += ok; if (ok === 3) semanasPerfeitas++; });
    const atual = hoje ? semanaDe(hoje) : 0;
    const missoes = missoesDa(atual).map(m => ({ ...m, v: Math.min(m.m, valor(sem[atual], m.id)) }));
    const r = { treinos: base.treinos, maxSeq: base.maxSeq, series: base.series, lvl: base.lvl, completos, exercicios: exs.size, grupos: grs.size, semanasPerfeitas, missoes: cumpridas };
    const medalhas = MEDALHAS.map(m => { const v = Math.min(m.m, m.v(r)); return { id: m.id, n: m.n, d: m.d, r: m.r, i: m.i, m: m.m, v, ok: v >= m.m }; });
    ouro += cumpridas * OURO_MISSAO + medalhas.reduce((a, m) => a + (m.ok ? OURO_MEDALHA[m.r] : 0), 0);
    const gasto = (compras || []).reduce((a, c) => a + (c.custo | 0), 0);
    return { ganho: ouro, saldo: Math.max(0, ouro - gasto), missoes, medalhas, trofeus: trofeusDe(r), resumo: r };
  }

  /* Troféus: seis coleções, cada uma sobe de bronze a diamante. Só esforço e constância; nenhuma usa carga ou corpo. */
  const METAIS = ['Bronze', 'Prata', 'Ouro', 'Diamante'];
  const TROFEUS = [
    { id: 'treinos', n: 'Presença', u: ['treino', 'treinos'], i: 'treino', m: [5, 20, 60, 150], v: s => s.treinos },
    { id: 'series', n: 'Dedicação', u: ['série', 'séries'], i: 'evo', m: [50, 250, 1000, 3000], v: s => s.series },
    { id: 'maxSeq', n: 'Constância', u: ['treino em sequência', 'treinos em sequência'], i: 'fogo', m: [4, 12, 30, 60], v: s => s.maxSeq },
    { id: 'completos', n: 'Palavra cumprida', u: ['treino inteiro', 'treinos inteiros'], i: 'ok', m: [3, 15, 45, 120], v: s => s.completos },
    { id: 'missoes', n: 'Missões', u: ['missão', 'missões'], i: 'alvo', m: [3, 15, 45, 120], v: s => s.missoes },
    { id: 'exercicios', n: 'Exploração', u: ['exercício diferente', 'exercícios diferentes'], i: 'lib', m: [5, 15, 30, 50], v: s => s.exercicios }
  ];
  const trofeusDe = r => TROFEUS.map(t => { const v = t.v(r) || 0, g = t.m.filter(m => v >= m).length; return { id: t.id, n: t.n, u: t.u, i: t.i, v, g, metal: g ? METAIS[g - 1] : null, prox: t.m[g] || null, antes: g ? t.m[g - 1] : 0 }; });

  /* Atributos do herói, de 1 a 10: leitura divertida do que a pessoa já fez. Não medem força, saúde nem corpo. */
  const ATRIBUTOS = [
    { n: 'Garra', d: 'séries feitas', c: v => v.series, f: 12 }, { n: 'Constância', d: 'maior sequência', c: v => v.maxSeq, f: .5 },
    { n: 'Foco', d: 'treinos inteiros', c: v => v.completos, f: .7 }, { n: 'Curiosidade', d: 'exercícios diferentes', c: v => v.exercicios, f: .55 },
    { n: 'Variedade', d: 'grupos treinados', c: v => v.grupos, f: null }
  ];
  const atributosDe = r => ATRIBUTOS.map(a => { const v = a.c(r) || 0; return { n: a.n, d: a.d, bruto: v, v: a.f == null ? Math.min(10, Math.round(1 + v / 7 * 9)) : Math.min(10, 1 + Math.floor(Math.sqrt(v / a.f))) }; });

  /* A jornada dia a dia: valores acumulados depois de cada treino e a data de cada conquista. E = FitEngine. */
  function jornada(sessoes, base, grupoDe, E) {
    const ord = (sessoes || []).filter(s => s.itens.some(i => feitas(i))).slice().sort((a, b) => a.data < b.data ? -1 : 1), exs = new Set(), grs = new Set(), sem = {}, passos = [], feito = [], ja = new Set();
    let xp = 0, seq = 0, last = null; const r = { treinos: 0, series: 0, maxSeq: 0, completos: 0, exercicios: 0, grupos: 0, semanasPerfeitas: 0, missoes: 0, lvl: 1 };
    const cumpre = k => missoesDa(+k).filter(m => { const v = sem[k][m.id]; return (typeof v === 'number' ? v : v.size) >= m.m; }).length;
    ord.forEach(s => {
      const f = s.itens.filter(i => feitas(i)), n = f.reduce((a, i) => a + feitas(i), 0), k = semanaDe(s.data), d = dia(s.data), inteiro = s.itens.every(i => feitas(i) >= (i.series | 0));
      seq = last !== null && d - last <= E.SEQ_FOLGA ? seq + 1 : 1; last = d;
      const w = sem[k] = sem[k] || { dias: new Set(), series: 0, completos: 0, grupos: new Set(), exercicios: new Set() }, antes = cumpre(k);
      w.dias.add(s.data); w.series += n; if (inteiro) { w.completos++; r.completos++; }
      f.forEach(i => { w.exercicios.add(i.id); w.grupos.add(grupoDe(i.id)); exs.add(i.id); grs.add(grupoDe(i.id)); });
      const agora = cumpre(k); r.missoes += agora - antes; if (agora === 3 && antes < 3) r.semanasPerfeitas++;
      xp += base.porDia[s.data] || 0; r.treinos++; r.series += n; r.maxSeq = Math.max(r.maxSeq, seq); r.exercicios = exs.size; r.grupos = grs.size;
      const nv = E.lvlOf(xp), est0 = E.tierOf(r.lvl), est = E.tierOf(nv); r.lvl = nv;
      const marca = (id, o) => { if (!ja.has(id)) { ja.add(id); feito.push({ data: s.data, id, ...o }); } };
      for (let e = est0 + 1; e <= est; e++) marca('e' + e, { tipo: 'estagio', e });
      trofeusDe(r).forEach(t => { for (let g = 1; g <= t.g; g++) marca(`tf-${t.id}-${g}`, { tipo: 'trofeu', n: t.n, g, i: t.i }); });
      MEDALHAS.forEach(m => { if (m.v(r) >= m.m) marca(m.id, { tipo: 'medalha', n: m.n, r: m.r, i: m.i }); });
      passos.push({ data: s.data, xp, lvl: nv });
    });
    return { passos, feito, resumo: r };
  }

  /* Carga: maior peso anotado em série feita, por dia. */
  const pesosDe = i => (i.cargas || []).slice(0, feitas(i)).filter(c => c > 0);
  function cargas(sessoes, id) {
    return (sessoes || []).map(s => { const p = s.itens.filter(i => i.id === id).flatMap(pesosDe); return p.length ? { data: s.data, v: Math.max(...p) } : null; })
      .filter(Boolean).sort((a, b) => a.data < b.data ? -1 : 1);
  }
  /* Séries por semana, da mais antiga à atual; semana sem treino aparece com zero. */
  function seriesPorSemana(sessoes, hoje, n) {
    const w = semanaDe(hoje), t = {}; (sessoes || []).forEach(s => { t[semanaDe(s.data)] = (t[semanaDe(s.data)] || 0) + s.itens.reduce((a, i) => a + feitas(i), 0); });
    return Array.from({ length: n }, (_, k) => { const x = w - n + 1 + k; return { data: new Date((x * 7 - 4) * 86400000).toISOString().slice(0, 10), v: t[x] || 0 }; });
  }

  const api = { calc, jornada, trofeusDe, atributosDe, METAIS, TROFEUS, cargas, pesosDe, seriesPorSemana, missoesDa, semanaDe, MEDALHAS, BENEFICIOS, RARIDADE, OURO_MEDALHA, OURO_MISSAO, OURO_TREINO, OURO_SERIE, OURO_SERIE_DIA };
  if (typeof module !== 'undefined') module.exports = api; else root.FitJogo = api;
})(typeof window !== 'undefined' ? window : globalThis);
