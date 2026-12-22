/* Be Your Hero Fitness — motor de XP (puro, sem tela). Tudo é derivado do histórico de treinos. */
(function (root) {
  const XP_SERIE = { 1: 5, 2: 8, 3: 12 };      // XP por série, pela dificuldade do exercício (1 leve, 3 pesado)
  const BONUS_TREINO = 20;                       // treino concluído (todas as séries marcadas)
  const XP_TETO_DIA = 250;                       // teto de XP por dia (Judge v4, item 2)
  const SEQ_MAX = 0.30;                          // bônus máximo de sequência (+30%)
  const SEQ_FOLGA = 4;                           // dias entre treinos que mantêm a sequência (até 3 dias de descanso)
  const TIERS = [1, 5, 10, 15, 20, 30, 40, 50]; // nível mínimo de cada estágio do corpo

  const need = L => 50 * (L - 1) * L;            // XP acumulado para o nível L
  function lvlOf(xp) { let L = 1; while (need(L + 1) <= xp) L++; return L; }
  function tierOf(lvl) { let t = 0; TIERS.forEach((m, i) => { if (lvl >= m) t = i; }); return t; }

  const dayN = d => Math.round(Date.parse(d + 'T00:00:00Z') / 86400000);

  /* sessoes: [{ data:'AAAA-MM-DD', itens:[{ dif:1|2|3, series:n, feitas:n }] }] */
  function calc(sessoes, hoje) {
    const ord = (sessoes || []).filter(s => s && s.data).slice().sort((a, b) => a.data < b.data ? -1 : 1);
    let total = 0, seq = 0, maxSeq = 0, last = null, treinos = 0, series = 0;
    const porDia = {};
    ord.forEach(s => {
      const feitas = (s.itens || []).reduce((n, i) => n + Math.max(0, Math.min(i.feitas | 0, i.series | 0)), 0);
      if (!feitas) return;                       // sessão vazia não conta (nem para sequência)
      const n = dayN(s.data);
      if (last === null) seq = 1;
      else if (n === last) { /* mesmo dia: sequência igual */ }
      else seq = (n - last <= SEQ_FOLGA) ? seq + 1 : 1;
      last = n; maxSeq = Math.max(maxSeq, seq);
      let xp = 0, completo = true;
      (s.itens || []).forEach(i => {
        const f = Math.max(0, Math.min(i.feitas | 0, i.series | 0));
        xp += f * (XP_SERIE[i.dif] || XP_SERIE[1]);
        if (f < (i.series | 0)) completo = false;
      });
      if (completo) xp += BONUS_TREINO;
      xp = Math.min(XP_TETO_DIA, Math.round(xp * (1 + Math.min(seq * 0.01, SEQ_MAX))));
      total += xp; treinos++; series += feitas;
      porDia[s.data] = (porDia[s.data] || 0) + xp;
    });
    if (hoje && last !== null && dayN(hoje) - last > SEQ_FOLGA) seq = 0; // sequência já quebrada
    const lvl = lvlOf(total);
    return { total, lvl, tier: tierOf(lvl), seq, maxSeq, treinos, series, porDia,
             cur: total - need(lvl), next: need(lvl + 1) - need(lvl) };
  }

  const api = { XP_TETO_DIA, calc, need, lvlOf, tierOf, XP_SERIE, BONUS_TREINO, SEQ_MAX, SEQ_FOLGA, TIERS };
  if (typeof module !== 'undefined') module.exports = api; else root.FitEngine = api;
})(typeof window !== 'undefined' ? window : globalThis);
