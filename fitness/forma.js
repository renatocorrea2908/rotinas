/* Be Your Hero Fitness — caminho do corpo do personagem: de onde a pessoa sai até a meta que ela escolheu (puro, sem tela).
   Cada personagem tem 4 fotos, da forma inicial (1) à mais forte (4). O caminho escolhe a foto mais próxima e ajusta a largura. */
(function (root) {
  const METAS = [
    { id: 'definido', n: 'Definido' },
    { id: 'atletico', n: 'Atlético' },
    { id: 'forte', n: 'Forte e musculoso' }
  ];
  const TIPO = { 1: 'magro', 2: 'medio', 3: 'robusto', 4: 'atletico' };
  const INICIO = { magro: 1, medio: 1, robusto: 1, atletico: 2 };
  /* [ponto final entre as fotos, afinamento no fim] */
  const FIM = {
    magro: { definido: [2.5, 0], atletico: [3, 0], forte: [4, 0] },
    medio: { definido: [2.8, -.04], atletico: [3, 0], forte: [4, 0] },
    robusto: { definido: [3, -.14], atletico: [3, -.03], forte: [4, 0] },
    atletico: { definido: [2.8, -.05], atletico: [3, .02], forte: [4, .02] }
  };
  const MULHER = { definido: 0, atletico: .05, forte: .09 }, MAIS = { b2: .07, b4: .04 }; // nas fotos b a força aparece menos: reforça a largura
  /* Larguras medidas nas fotos (ombros, braços, coxas). Gerado por ferramentas/evolucao.py. */
  const LARG = /*LARG*/{"a1": [[0.258, 0.279, 0.234], [0.26, 0.302, 0.232], [0.28, 0.343, 0.246], [0.31, 0.386, 0.263]], "a2": [[0.248, 0.27, 0.224], [0.244, 0.291, 0.232], [0.266, 0.33, 0.237], [0.308, 0.388, 0.264]], "a3": [[0.284, 0.359, 0.255], [0.282, 0.354, 0.253], [0.287, 0.37, 0.257], [0.322, 0.407, 0.271]], "a4": [[0.241, 0.293, 0.234], [0.252, 0.309, 0.232], [0.263, 0.33, 0.238], [0.305, 0.389, 0.259]], "b1": [[0.225, 0.245, 0.179], [0.227, 0.25, 0.184], [0.238, 0.279, 0.218], [0.246, 0.311, 0.225]], "b2": [[0.219, 0.284, 0.203], [0.178, 0.273, 0.208], [0.187, 0.275, 0.211], [0.164, 0.287, 0.225]], "b3": [[0.277, 0.346, 0.234], [0.266, 0.336, 0.229], [0.271, 0.336, 0.236], [0.309, 0.418, 0.246]], "b4": [[0.23, 0.273, 0.204], [0.227, 0.268, 0.198], [0.229, 0.273, 0.204], [0.241, 0.305, 0.237]]}/*FIM*/;
  const FOTOS = { a1: 3 };                         // a 4ª foto do a1 saiu com outro rosto: usa a 3ª, alargada
  const EXTRA = [1.1, 1.09, 1.07];
  const tipoDe = id => TIPO[id[1]];
  const larg = (id, col) => { const n = FOTOS[id] || 4, l = LARG[id]; return col <= n ? l[col - 1] : l[n - 1].map((v, k) => v * EXTRA[k]); };

  /* passo de 0 a total-1. Devolve a foto e quanto alargar ou afinar em cada faixa do corpo. */
  function passo(id, meta, i, total = 8) {
    const t = tipoDe(id), [fim, fino] = FIM[t][meta] || FIM[t].atletico, extra = fino + (id[0] === 'b' ? (MULHER[meta] || 0) + (meta === 'forte' ? MAIS[id] || 0 : 0) : 0), k = total > 1 ? (i / (total - 1)) ** .7 : 1, // anda mais no começo: a primeira subida já aparece
      p = INICIO[t] + (fim - INICIO[t]) * k;
    const a = Math.floor(p), b = Math.min(4, a + 1), r = p - a, la = larg(id, a), lb = larg(id, b), foto = Math.min(FOTOS[id] || 4, Math.round(p)), base = LARG[id][foto - 1];
    return { foto, f: base.map((v, j) => (la[j] + (lb[j] - la[j]) * r) * (1 + extra * k) / v) };
  }
  /* Fator de largura na altura y (0 = topo da cabeça, 1 = pé). A cabeça e os pés nunca mudam. */
  const PY = [0, .13, .2, .3, .4, .5, .6, .75, .95, 1];
  function fator(f, y) {
    const v = [1, 1, f[0], (f[0] + f[1]) / 2, f[1], (f[1] + f[2]) / 2, f[2], (f[2] + 1) / 2, 1, 1]; let i = 1; while (i < PY.length - 1 && y > PY[i]) i++;
    return v[i - 1] + (v[i] - v[i - 1]) * (y - PY[i - 1]) / (PY[i] - PY[i - 1]);
  }
  /* Pesos opcionais: só sugerem o corpo da meta. Nenhum valor é recusado (Renato, 22/12). */
  function sugere({ peso, alvo }) { if (!(peso > 0 && alvo > 0)) return null; const d = (alvo - peso) / peso; if (grande({ peso, alvo })) return null; return d <= -.04 ? 'definido' : d >= .04 ? 'forte' : 'atletico'; }
  /* Queda acima de 10%: salva igual, só não sugere corpo (Judge, prudência). */
  function grande({ peso, alvo }) { return peso > 0 && alvo > 0 && alvo < peso * .9; }
  const api = { grande, METAS, passo, fator, sugere, tipoDe, INICIO, LARG };
  if (typeof module !== 'undefined') module.exports = api; else root.Forma = api;
})(typeof window !== 'undefined' ? window : globalThis);
