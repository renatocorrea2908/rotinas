/* =========================================================
   JORNADA — RPG da vida real
   Todo o progresso é DERIVADO do histórico (nada de XP "solto"):
   desmarcar algo desfaz o ganho; editar o passado recalcula tudo.
   ========================================================= */
const KEY = 'jornada.v1';
const DOW = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const uid = () => Math.random().toString(36).slice(2, 10);
const dstr = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
const hoje = () => dstr(new Date());
const D = s => new Date(s + 'T12:00:00');
const addDays = (s, n) => { const d = D(s); d.setDate(d.getDate() + n); return dstr(d); };
const diffDays = (a, b) => Math.round((D(b) - D(a)) / 864e5);
const weekStart = s => { const d = D(s); const k = (d.getDay() + 6) % 7; d.setDate(d.getDate() - k); return dstr(d); };
const fmtN = n => Math.round(n).toLocaleString('pt-BR');
const fmtD = s => D(s).toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' });

const need = L => 40 * (L - 1) * L;          // XP acumulado para o nível L do herói
const needA = L => 10 * (L - 1) * L;         // XP acumulado para o nível L de uma área
const lvlOf = (xp, f = need) => { let L = 1; while (f(L + 1) <= xp) L++; return L; };
const lvlInfo = (xp, f = need) => { const L = lvlOf(xp, f), a = f(L), b = f(L + 1); return { lvl: L, cur: xp - a, next: b - a, pct: (xp - a) / (b - a) * 100 }; };
const tierN = i => AV.tierInfo(CLASSES[db.perfil?.classe] ? db.perfil.classe : 'guerreiro', i);
const clsB = a => comboBonus(db.perfil?.raca, db.perfil?.classe)[a] || 0;
/* Histórico de raça/classe: o bônus de cada dia é o da escolha vigente naquele dia.
   Trocar de raça ou classe só vale daí para a frente; o que já foi ganho não muda. */
function histPerfil() { const h = (db.perfilHist || []).slice().sort((a, b) => a.de < b.de ? -1 : 1); return h.length ? h : [{ de: '0000-00-00', raca: db.perfil?.raca, classe: db.perfil?.classe }]; }
function registrarTroca(np) {
  const old = db.perfil || {};
  if (old.raca === np.raca && old.classe === np.classe) return;
  const T = hoje();
  if (!db.perfilHist || !db.perfilHist.length) db.perfilHist = [{ de: '0000-00-00', raca: old.raca, classe: old.classe }];
  db.perfilHist = db.perfilHist.filter(x => x.de !== T);
  db.perfilHist.push({ de: T, raca: np.raca, classe: np.classe });
  // coleção: a nova raça/classe entra só com a forma atual
  const gk = np.raca + '-' + np.classe, t = S ? S.tierReal : 0, g = (db.ui.gal2 = db.ui.gal2 || {});
  if (!g[gk]) g[gk] = [t, t];
}
/* Economia do ouro: até ECON_DATA valia 1 ouro a cada 4 XP (+100 por chefão).
   A partir dela o ouro é fixo por conquista, sem multiplicador de sequência. */
const ECON_DATA = '2026-11-10';
const ESCUDO = { custo: 20, max: 3 };

/* =================== PREMIUM: Be Your Hero Legend (compra única) =================== */
const COBRANCA_ATIVA = true; // cobrança pela loja ligada (16/11)
const PREMIUM_ID = 'beyourhero_legend';
const LIM = { habito: 5, missao: 1, meta: 1, recompensa: 3, escudo: 1, forma: 3, dias: 7 };
// com a cobrança desligada todos têm o Premium; "ver como grátis" (Configurações) simula o plano grátis
function premium() { const loja = COBRANCA_ATIVA && typeof NATIVE !== 'undefined' && NATIVE.on; return loja ? !!db.ui.premium : !db.ui.verGratis; }
const abertos = tipo => db.itens.filter(i => i.tipo === tipo && !i.arq && (tipo === 'habito' || !i.feito));
const livres = tipo => new Set(abertos(tipo).slice(0, LIM[tipo]).map(i => i.id));
function travado(it) { if (premium() || it.arq) return false; if (it.tipo === 'habito') return !!it.trava; return !it.feito && !livres(it.tipo).has(it.id); }
const recTravada = r => !premium() && db.recompensas.indexOf(r) >= LIM.recompensa;
const escudoMax = () => premium() ? ESCUDO.max : LIM.escudo;
const podeCriar = tipo => premium() || abertos(tipo).length < LIM[tipo];
// hábitos acima do limite ficam pausados no grátis (não contam como perdidos); ao liberar, a pausa fica registrada
function sincronizarTravas() {
  const T = hoje(), livre = premium() ? null : livres('habito'); let mud = false;
  db.itens.filter(i => i.tipo === 'habito').forEach(h => {
    const deve = !!(livre && !h.arq && !livre.has(h.id));
    if (deve && !h.trava) { h.trava = T; mud = true; }
    else if (!deve && h.trava) { if (h.trava < T) (h.pausas = h.pausas || []).push({ de: h.trava, ate: addDays(T, -1) }); delete h.trava; mud = true; }
  });
  return mud;
}
const LOCK = '<span class="lock-tag">🔒 Legend</span>';
const OURO = { hab: { 1: 1, 2: 2, 3: 4 }, miss: { 1: 2, 2: 4, 3: 8 }, marco: 3, meta: 15, diario: 1, perfeito: 3, chefe: 30 };
const mult = run => run >= 30 ? 2 : run >= 14 ? 1.75 : run >= 7 ? 1.5 : run >= 3 ? 1.2 : 1;

const MIGR = 'reset-2026-10-15';
const DEF = () => ({ v: 1, migr: MIGR, criado: null, perfil: null, itens: [], log: {}, desafios: {}, recompensas: [], compras: [], diario: {}, ui: { lvl: 1, areaLv: {}, conq: {}, kills: 0, som: true, vib: true } });
let aPer = 30;
let db = DEF(), S = null, view = 'hoje', diaSel = null, jTab = 'habito', sugArea = 'voce', hitBoss = false;

function load() { try { const r = localStorage.getItem(KEY); if (r) db = Object.assign(DEF(), { migr: null }, JSON.parse(r)); db.ui = Object.assign(DEF().ui, db.ui || {}); } catch (e) { } }
function save() {
  db.savedAt = Date.now();
  const json = JSON.stringify(db);
  try { localStorage.setItem(KEY, json); } catch (e) { }
  if (typeof NATIVE !== 'undefined') NATIVE.persist(json);
  cloudPush();
  reagendar();
  if (sync) sync.mudou();
}
/* Nuvem: quando aberto como link do Claude, guarda o progresso na conta do usuário */
let cloud = null, cloudT = null;
function cloudPush() { if (!cloud) return; clearTimeout(cloudT); cloudT = setTimeout(() => cloud.set({ json: JSON.stringify(db), savedAt: db.savedAt }).catch(() => { }), 800); }
async function cloudInit() {
  try {
    if (!window.claude || !claude.use) return;
    const [cdb, user] = await Promise.all([claude.use('db'), claude.use('user')]);
    if (!cdb || !user) return;
    const ref = cdb.doc('data/users/' + (await user.id()) + '/jornada');
    const snap = await ref.get();
    cloud = ref;
    const r = snap.exists ? snap.data() : null;
    if (r && r.json && (r.savedAt || 0) > (db.savedAt || 0)) {
      db = Object.assign(DEF(), { migr: null }, JSON.parse(r.json)); db.ui = Object.assign(DEF().ui, db.ui || {}); migrar(); aplicarSeeds();
      try { localStorage.setItem(KEY, JSON.stringify(db)); } catch (e) { }
      S = db.perfil ? calc() : null; if (S) celebrate(S, true); OB = null; render();
    } else if (db.perfil) cloudPush();
  } catch (e) { }
}

/* =================== MOTOR DE CÁLCULO =================== */
function bossOf(ws) { const n = Math.floor(diffDays('2024-01-01', ws) / 7); return BOSSES[((n % BOSSES.length) + BOSSES.length) % BOSSES.length]; }
function habVisivel(h, ds) { return !(h.arq && h.arq <= ds) && h.dias.includes(D(ds).getDay()); }
function habAtivo(h, ds) { return h.criado <= ds && !(h.arq && h.arq <= ds) && !(h.trava && h.trava <= ds) && !(h.pausas && h.pausas.some(p => p.de <= ds && ds <= p.ate)) && h.dias.includes(D(ds).getDay()); }
function bossHP(ws) {
  let plan = 0;
  const habs = db.itens.filter(i => i.tipo === 'habito');
  for (let i = 0; i < 7; i++) { const ds = addDays(ws, i); habs.forEach(h => { if (habAtivo(h, ds)) plan += DIF[h.dif].xp; }); }
  return Math.max(200, Math.round(plan * 0.7 / 10) * 10);
}

function calc() {
  const T = hoje();
  const st = { escudosUsados: [], escudos: 0, total: 0, area: {}, daily: {}, dailyArea: {}, streaks: {}, habDone: 0, missDone: 0, metaDone: 0, perfect: 0, habXP: {}, bosses: [], bossKills: 0, desafios: 0, diario: 0, maxStreak: 0, energia: 80, goldBonus: 0, goldOldXP: 0, goldNew: 0, sched: {} };
  AREA_KEYS.forEach(a => st.area[a] = 0);
  const hist = histPerfil().map(x => Object.assign({}, x, { b: comboBonus(x.raca, x.classe) }));
  const bonusEm = d => { let b = hist[0].b; for (const x of hist) { if (x.de <= d) b = x.b; else break; } return b; };
  const add = (a, xp, d) => {
    xp = Math.round(xp * (1 + (a ? bonusEm(d)[a] || 0 : 0)));
    st.total += xp; if (a) st.area[a] += xp;
    const somado = xp;
    st.daily[d] = (st.daily[d] || 0) + xp;
    if (a) { st.dailyArea[d] = st.dailyArea[d] || {}; st.dailyArea[d][a] = (st.dailyArea[d][a] || 0) + xp; }
    if (d < ECON_DATA) st.goldOldXP += xp;
    return somado;
  };
  const ouro = (n, d) => { if (d >= ECON_DATA) st.goldNew += n; };
  // avanço em %: metade do prêmio vai sendo liberada conforme o avanço sobe
  const progEv = (it, base) => { let mx = 0; (it.prog || []).forEach(r => push(r.d, () => { if (r.p > mx) { add(it.area, base * 0.5 * (r.p - mx) / 100, r.d); mx = r.p; } })); };
  const ev = {}, push = (d, f) => (ev[d] = ev[d] || []).push(f);
  db.itens.forEach(it => {
    if (it.tipo === 'missao') progEv(it, DIF[it.dif].xp * 2);
    if (it.tipo === 'missao' && it.feito) push(it.feito, () => { st.missDone++; add(it.area, DIF[it.dif].xp * 2, it.feito); ouro(OURO.miss[it.dif], it.feito); st.energia = Math.min(100, st.energia + 3); });
    if (it.tipo === 'meta') {
      progEv(it, 100 * it.dif);
      (it.marcos || []).forEach(m => { if (m.feito) push(m.feito, () => { add(it.area, 40, m.feito); ouro(OURO.marco, m.feito); }); });
      if (it.feito) push(it.feito, () => { st.metaDone++; add(it.area, 100 * it.dif, it.feito); ouro(OURO.meta * it.dif, it.feito); });
    }
  });
  Object.entries(db.desafios).forEach(([d, x]) => { if (x.feito) { const s = SUG.find(z => z.id === x.sid); if (s) push(d, () => { st.desafios++; add(s.a, DIF[s.d].xp * 2, d); ouro(OURO.hab[s.d] * 2, d); }); } });
  Object.entries(db.diario).forEach(([d, x]) => { if (x && (x.txt || x.humor)) push(d, () => { st.diario++; add('proposito', 10, d); ouro(OURO.diario, d); }); });

  const habs = db.itens.filter(i => i.tipo === 'habito');
  const run = {}, best = {};
  habs.forEach(h => { run[h.id] = 0; best[h.id] = 0; });
  let start = db.criado || T;
  Object.keys(ev).forEach(k => { if (k < start) start = k; });
  habs.forEach(h => { if (h.criado < start) start = h.criado; });

  // escudos de sequência: cada um protege 1 dia perdido (a partir da véspera da compra)
  const esc = db.compras.filter(c => c.tipo === 'escudo').map(c => c.data).sort();
  let wk = null, wXP = 0, wHP = 0, wKill = null;
  const close = () => { if (wk) st.bosses.push({ ws: wk, hp: wHP, dmg: wXP, kill: wKill, boss: bossOf(wk) }); };
  for (let ds = start; ds <= T; ds = addDays(ds, 1)) {
    const ws = weekStart(ds);
    if (ws !== wk) { close(); wk = ws; wXP = 0; wHP = bossHP(ws); wKill = null; }
    const before = st.total;
    let sch = 0, done = 0, prot = false;
    if (ds < T && habs.some(h => habAtivo(h, ds) && !(db.log[ds] && db.log[ds][h.id]) && run[h.id] > 0)) {
      const i = esc.findIndex(d => addDays(d, -1) <= ds);
      if (i >= 0) { prot = true; esc.splice(i, 1); st.escudosUsados.push(ds); }
    }
    habs.forEach(h => {
      if (!habAtivo(h, ds)) return;
      sch++;
      if (db.log[ds] && db.log[ds][h.id]) {
        done++; run[h.id]++; best[h.id] = Math.max(best[h.id], run[h.id]); st.habDone++;
        st.habXP[`${ds}|${h.id}`] = add(h.area, DIF[h.dif].xp * mult(run[h.id]), ds); ouro(OURO.hab[h.dif], ds);
        st.energia = Math.min(100, st.energia + 4);
      } else if (ds < T && !prot) { run[h.id] = 0; st.energia = Math.max(0, st.energia - 10); }
    });
    st.sched[ds] = { sch, done };
    if (sch >= 3 && done === sch) { st.perfect++; add(null, 30, ds); ouro(OURO.perfeito, ds); }
    (ev[ds] || []).forEach(f => f());
    wXP += st.total - before;
    if (!wKill && wXP >= wHP) { wKill = ds; st.bossKills++; add(null, 150, ds); if (ds < ECON_DATA) st.goldBonus += 100; else ouro(OURO.chefe, ds); }
  }
  close();
  st.escudos = esc.length;
  habs.forEach(h => { st.streaks[h.id] = { cur: run[h.id], best: best[h.id] }; st.maxStreak = Math.max(st.maxStreak, best[h.id]); });
  st.lvl = lvlOf(st.total);
  st.areaLv = {}; AREA_KEYS.forEach(a => st.areaLv[a] = lvlOf(st.area[a], needA));
  st.minArea = Math.min(...AREA_KEYS.map(a => st.areaLv[a]));
  st.goldEarned = Math.floor(st.goldOldXP / 4) + st.goldBonus + st.goldNew;
  st.spent = db.compras.reduce((s, c) => s + c.custo, 0);
  st.gold = st.goldEarned - st.spent;
  st.compras = db.compras.filter(c => !c.tipo).length;
  st.tierReal = AV.tierOf(st.lvl);
  st.tier = premium() ? st.tierReal : Math.min(st.tierReal, LIM.forma);
  st.mood = st.energia >= 70 ? 'feliz' : st.energia >= 40 ? 'ok' : st.energia >= 15 ? 'cansado' : 'exausto';
  const dom = AREA_KEYS.slice().sort((a, b) => st.area[b] - st.area[a])[0];
  st.dom = st.area[dom] > 0 ? dom : null;
  st.bestCur = Math.max(0, ...habs.filter(h => !h.arq).map(h => run[h.id]));
  return st;
}

function avOpts(st, extra) {
  const p = db.perfil || {};
  return Object.assign({ tier: st.tier, race: p.raca || 'humano', cls: CLASSES[p.classe] ? p.classe : 'guerreiro', skin: p.pele || null, hair: p.cabelo || 'curto', hairColor: p.corCabelo || AV.HAIRC[1], beard: p.barba || 'nenhuma', glasses: !!p.oculos, mood: st.mood, areas: st.areaLv, aura: st.dom ? AREAS[st.dom].cor : '#7c5cff' }, extra || {});
}

/* =================== FEEDBACK / GAMIFICAÇÃO =================== */
let actx;
function snd(type) {
  if (!db.ui.som) return;
  try {
    actx = actx || new (window.AudioContext || window.webkitAudioContext)();
    const seq = { ok: [[660, .06], [990, .1]], undo: [[420, .08], [300, .1]], lvl: [[523, .12], [659, .12], [784, .12], [1047, .5]], ach: [[880, .1], [1175, .1], [1568, .3]], coin: [[988, .07], [1319, .22]], boss: [[196, .14], [262, .14], [392, .14], [523, .5]] }[type];
    let t = actx.currentTime;
    seq.forEach(([f, d]) => {
      const o = actx.createOscillator(), g = actx.createGain();
      o.type = type === 'boss' ? 'square' : 'triangle'; o.frequency.value = f;
      g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(type === 'boss' ? .08 : .2, t + .01); g.gain.exponentialRampToValueAtTime(.0001, t + d);
      o.connect(g).connect(actx.destination); o.start(t); o.stop(t + d + .03); t += d * .85;
    });
  } catch (e) { }
}
const vib = p => {
  if (!db.ui.vib) return;
  if (typeof NATIVE !== 'undefined' && NATIVE.on) { NATIVE.haptic(Array.isArray(p) ? 'heavy' : p > 18 ? 'medium' : 'light'); return; }
  if (navigator.vibrate) try { navigator.vibrate(p); } catch (e) { }
};

function toast(ic, html, cls = '') {
  const t = document.createElement('div');
  t.className = 'toast ' + cls; t.innerHTML = `<span class="big">${ic}</span><span>${html}</span>`;
  $('toasts').appendChild(t);
  setTimeout(() => { t.style.transition = '.4s'; t.style.opacity = 0; t.style.transform = 'translateY(-10px)'; }, 3200);
  setTimeout(() => t.remove(), 3700);
}
function floatTxt(x, y, txt, g) {
  const f = document.createElement('div');
  f.className = 'floatxp' + (g ? ' g' : ''); f.textContent = txt;
  f.style.left = (x - 30) + 'px'; f.style.top = (y - 20) + 'px';
  document.body.appendChild(f); setTimeout(() => f.remove(), 1200);
}

/* Compara antes/depois e dispara todas as celebrações */
function act(ev, fn) {
  const before = S || calc();
  fn(); sincronizarTravas(); save();
  const after = calc();
  const x = ev && ev.clientX ? ev.clientX : innerWidth / 2, y = ev && ev.clientY ? ev.clientY : innerHeight / 2;
  const dxp = after.total - before.total, dg = after.goldEarned - before.goldEarned;
  if (dxp > 0) { floatTxt(x, y, `+${dxp} XP`); if (dg > 0) setTimeout(() => floatTxt(x + 30, y + 10, `+${dg} 🪙`, true), 180); snd('ok'); vib(15); hitBoss = true; }
  else if (dxp < 0) { floatTxt(x, y, `${dxp} XP`); snd('undo'); }
  celebrate(after, false);
  S = after; render();
}

function celebrate(st, silent) {
  const ui = db.ui;
  // conquistas
  CONQ.forEach(c => {
    if (!ui.conq[c.id] && c.t(st)) {
      ui.conq[c.id] = hoje();
      if (!silent) setTimeout(() => { toast(c.ic, `<div class="small mut">Conquista ${({ comum: 'comum', raro: 'rara', epico: 'épica', lendario: 'LENDÁRIA' })[c.r]}</div>${esc(c.n)}`, 'ach-t'); snd('ach'); }, 500);
    }
  });
  // chefão
  if (st.bossKills > (ui.kills || 0) && !silent) {
    const b = st.bosses[st.bosses.length - 1];
    setTimeout(() => { toast(b.boss.ic, `<b>${esc(b.boss.n)}</b> derrotado!<div class="small mut">+150 XP · +${b.kill < ECON_DATA ? 100 : OURO.chefe} ouro</div>`, 'ach-t'); snd('boss'); vib([30, 50, 30, 50, 80]); }, 300);
  }
  ui.kills = st.bossKills;
  // níveis de área
  AREA_KEYS.forEach(a => {
    const o = ui.areaLv[a] || 1, n = st.areaLv[a];
    if (n > o && !silent) {
      setTimeout(() => toast(AREAS[a].ic, `${AREAS[a].attr} subiu para <b>Nv ${n}</b>`), 200);
    }
    ui.areaLv[a] = n;
  });
  checarRecup(silent);
  // escudo usado
  if (st.escudosUsados.length > (ui.escUsados || 0) && !silent) setTimeout(() => toast('🛡️', `Escudo usado em ${fmtD(st.escudosUsados[st.escudosUsados.length - 1])}: suas sequências foram salvas.`, 'ach-t'), 400);
  ui.escUsados = st.escudosUsados.length;
  // galeria: guarda as formas já alcançadas
  if (db.perfil) {
    if (!ui.gal2) { ui.gal2 = {}; Object.entries(ui.gal || {}).forEach(([k, t]) => { if (t >= 0) ui.gal2[k] = [0, t]; }); }
    const gk = db.perfil.raca + '-' + db.perfil.classe, r = ui.gal2[gk];
    ui.gal2[gk] = r ? [Math.min(r[0], st.tierReal), Math.max(r[1], st.tierReal)] : [st.tierReal, st.tierReal];
  }
  // nível do herói
  if (st.lvl > ui.lvl && !silent) levelUp(ui.lvl, st);
  ui.lvl = st.lvl;
  save();
}

function levelUp(old, st) {
  const tOld = AV.tierOf(old), tNew = st.tier, T = tierN(tNew);
  const el = document.createElement('div'); el.id = 'lvlup';
  el.innerHTML = `<canvas></canvas><div class="small mut" style="letter-spacing:4px;text-transform:uppercase;font-weight:800">Subiu de nível</div>
    <div class="av">${AV.render(avOpts(st, { mood: 'feliz' }))}</div>
    <div class="big">NÍVEL ${st.lvl}</div>
    <div class="sub tier">${T.n}</div>
    ${!premium() && st.tierReal > tOld && st.tierReal > LIM.forma ? `<div class="unl" onclick="event.stopPropagation();premiumTela('forma')" style="cursor:pointer">✦ ${tierN(st.tierReal).n.toUpperCase()} CONQUISTADO ✦<br><span style="color:#e0e7ff;font-weight:500">Essa forma é liberada no Be Your Hero Legend. Toque para ver.</span></div>` : tNew > tOld ? `<div class="unl">✦ NOVA FORMA DESBLOQUEADA ✦<br><span style="color:#e0e7ff;font-weight:500">${T.d}</span></div>` : `<div class="unl" style="color:#c4b5fd">Próximo nível: ${fmtN(need(st.lvl + 1) - st.total)} XP</div>`}
    <button class="btn gold" style="margin-top:22px">Continuar jornada</button>`;
  document.body.appendChild(el);
  snd('lvl'); vib([40, 60, 40, 60, 120]);
  confetti(el.querySelector('canvas'));
  const close = () => el.remove();
  el.querySelector('button').onclick = close;
  setTimeout(() => { if (el.isConnected) el.onclick = close; }, 800);
}

function confetti(cv) {
  const ctx = cv.getContext('2d'), W = cv.width = innerWidth * devicePixelRatio, H = cv.height = innerHeight * devicePixelRatio;
  const cols = ['#fbbf24', '#7c5cff', '#22d3ee', '#f472b6', '#4ade80', '#fff'];
  const ps = Array.from({ length: 160 }, () => ({ x: W / 2, y: H * .45, vx: (Math.random() - .5) * 26 * devicePixelRatio, vy: (Math.random() * -22 - 6) * devicePixelRatio, s: (4 + Math.random() * 6) * devicePixelRatio, c: cols[Math.floor(Math.random() * cols.length)], r: Math.random() * 6, vr: (Math.random() - .5) * .3 }));
  let f = 0;
  (function loop() {
    if (!cv.isConnected || f++ > 240) return;
    ctx.clearRect(0, 0, W, H);
    ps.forEach(p => { p.vy += .55 * devicePixelRatio; p.vx *= .99; p.x += p.vx; p.y += p.vy; p.r += p.vr; ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.r); ctx.fillStyle = p.c; ctx.globalAlpha = Math.max(0, 1 - f / 240); ctx.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2); ctx.restore(); });
    requestAnimationFrame(loop);
  })();
}

/* =================== AÇÕES =================== */
function togHab(ev, id) {
  const d = diaSel, h = db.itens.find(i => i.id === id);
  act(ev, () => {
    db.log[d] = db.log[d] || {};
    db.marcadoEm = db.marcadoEm || {};
    if (db.log[d][id]) { delete db.log[d][id]; delete db.marcadoEm[`${d}|${id}`]; } else { db.log[d][id] = 1; db.marcadoEm[`${d}|${id}`] = SYNC.iso(new Date()); }
    if (!Object.keys(db.log[d]).length) delete db.log[d];
    // marcar um dia anterior ao cadastro passa a ser o início do hábito; desmarcar volta ao início original
    const orig = h.criado0 || h.criado;
    const logs = Object.keys(db.log).filter(k => db.log[k][id] && k < orig).sort();
    if (logs.length) { h.criado0 = orig; h.criado = logs[0]; } else { h.criado = orig; delete h.criado0; }
  });
}
function togMiss(ev, id) { const it = db.itens.find(i => i.id === id); if (travado(it)) return premiumTela('missao'); act(ev, () => { it.feito = it.feito ? null : hoje(); }); }
function togMarco(ev, id, mid) { const it = db.itens.find(i => i.id === id); if (travado(it)) return premiumTela('meta'); const m = it.marcos.find(x => x.id === mid); act(ev, () => { m.feito = m.feito ? null : hoje(); }); }
function concluirMeta(ev, id) {
  const it = db.itens.find(i => i.id === id);
  if (travado(it)) return premiumTela('meta');
  if (it.feito) { ask('Reabrir este épico? O XP da conclusão será removido.', () => act(null, () => { it.feito = null; }), 'Reabrir'); return; }
  act(ev, () => { it.feito = hoje(); });
  setTimeout(() => toast('🏆', `Épico concluído: <b>${esc(it.nome)}</b>`, 'ach-t'), 100);
}
function desafioFeito(ev) { const T = hoje(); act(ev, () => { db.desafios[T].feito = !db.desafios[T].feito; }); }
function desafioTrocar() { const T = hoje(); const d = db.desafios[T]; if (d.trocas >= 1) return; const n = pickDesafio(T, d.sid); if (n) { d.sid = n; d.trocas = 1; save(); render(); } }
function salvarDiario(ev) {
  const T = hoje(), txt = $('dTxt').value.trim(), humor = +($('dMood').dataset.v || 0);
  if (!txt && !humor) { toast('✍️', 'Escreva algo ou escolha um humor.'); return; }
  act(ev, () => { db.diario[T] = { humor, txt }; });
  toast('✍️', 'Reflexão registrada. +10 XP em Espírito');
}

/* Desafio do dia: puxa da área mais fraca dos últimos 14 dias */
function areaFraca(st) {
  const T = hoje(), sum = {}; AREA_KEYS.forEach(a => sum[a] = 0);
  for (let i = 0; i < 14; i++) { const da = st.dailyArea[addDays(T, -i)] || {}; AREA_KEYS.forEach(a => sum[a] += da[a] || 0); }
  return AREA_KEYS.slice().sort((a, b) => sum[a] - sum[b] || st.area[a] - st.area[b]);
}
function pickDesafio(T, excl) {
  const nomes = new Set(db.itens.filter(i => !i.arq).map(i => i.nome.toLowerCase()));
  const ord = areaFraca(S || calc());
  let seed = [...T].reduce((s, c) => s * 31 + c.charCodeAt(0), 7) >>> 0;
  for (const a of ord.slice(0, 3)) {
    const pool = SUG.filter(s => s.a === a && s.t !== 'e' && s.id !== excl && !nomes.has(s.n.toLowerCase()));
    if (pool.length) return pool[seed % pool.length].id;
  }
  const pool = SUG.filter(s => s.t !== 'e' && s.id !== excl);
  return pool[seed % pool.length].id;
}
function desafioHoje() {
  const T = hoje();
  if (!db.desafios[T]) { db.desafios[T] = { sid: pickDesafio(T), feito: false, trocas: 0 }; save(); }
  return db.desafios[T];
}

/* =================== NAVEGAÇÃO =================== */
const VIEWS = { hoje: ['Hoje', renderHoje], jornada: ['Jornada', renderJornada], heroi: ['Herói', renderHeroi], loja: ['Tesouro', renderLoja], analise: ['Análise', renderAnalise] };
function ir(v, sub) { view = v; if (sub) jTab = sub; render(); scrollTo(0, 0); }
function render() {
  if (!db.perfil) return renderOnboarding();
  $('app').classList.remove('hide'); $('ob').classList.add('hide');
  S = S || calc();
  document.querySelectorAll('nav button').forEach(b => b.classList.toggle('on', b.dataset.v === view));
  $('ttl').textContent = VIEWS[view][0];
  $('hLvl').textContent = 'Nv ' + S.lvl;
  $('hGold').textContent = '🪙 ' + fmtN(S.gold);
  $('main').innerHTML = VIEWS[view][1]();
  if (hitBoss) { const f = document.querySelector('.boss .face:not(.dead)'); if (f) f.classList.add('hit'); hitBoss = false; }
  if (precisaEscolha() && !$('modal')) escolhaHeroi();
}

/* =================== HOJE =================== */
function hudCard() {
  const li = lvlInfo(S.total), T = tierN(S.tier), cl = CLASSES[db.perfil.classe], rc = RACAS[db.perfil.raca];
  const td = S.daily[hoje()] || 0;
  const enC = S.energia >= 70 ? '' : S.energia >= 40 ? 'background:linear-gradient(90deg,#d97706,#fbbf24)' : 'background:linear-gradient(90deg,#b91c1c,#f87171)';
  const moodTxt = { feliz: 'Motivado', ok: 'Estável', cansado: 'Cansado', exausto: 'Exausto — retome hoje!' }[S.mood];
  return `<div class="card glow"><div class="hud">
    <div class="av" onclick="ir('heroi')">${AV.render(avOpts(S))}<div class="lvl-badge">NV ${S.lvl}</div></div>
    <div class="info">
      <div class="nm">${esc(db.perfil.nome)}</div>
      <div class="tier">${T.n} · ${rc ? rc.n : ''} ${cl ? cl.n : ''}</div>
      <div class="stat-l"><span>XP</span><b class="mono">${fmtN(li.cur)} / ${fmtN(li.next)}</b></div>
      <div class="bar xp"><i style="width:${li.pct.toFixed(1)}%"></i></div>
      <div class="stat-l"><span>Energia · ${moodTxt}</span><b class="mono">${S.energia}%</b></div>
      <div class="bar en"><i style="width:${S.energia}%;${enC}"></i></div>
      <div class="row" style="margin-top:11px;gap:6px;flex-wrap:wrap">
        <span class="chip gold">🪙 ${fmtN(S.gold)}</span>
        <span class="chip" title="Melhor sequência ativa">🔥 ${S.bestCur}</span>
        <span class="chip" style="color:#a5f3fc">+${fmtN(td)} hoje</span>
      </div>
    </div></div></div>`;
}
function bossCard() {
  const b = S.bosses[S.bosses.length - 1]; if (!b) return '';
  const left = Math.max(0, b.hp - b.dmg), pct = left / b.hp * 100;
  const fim = diffDays(hoje(), addDays(b.ws, 6));
  return `<div class="card"><div class="boss">
    <div class="face ${b.kill ? 'dead' : ''}">${b.boss.ic}</div>
    <div style="flex:1;min-width:0">
      <div class="mut small" style="text-transform:uppercase;letter-spacing:1.2px;font-weight:800">Chefão da semana</div>
      <div style="font-weight:800;font-size:16px;margin:2px 0 8px" class="title">${esc(b.boss.n)}</div>
      ${b.kill ? `<div style="color:var(--ok);font-weight:800">⚔️ Derrotado! +150 XP · +${b.kill < ECON_DATA ? 100 : OURO.chefe} 🪙</div>` :
      `<div class="bar boss"><i style="width:${pct.toFixed(1)}%"></i></div>
       <div class="row between small mut mono" style="margin-top:6px"><span>❤ ${fmtN(left)} / ${fmtN(b.hp)} HP</span><span>${fim === 0 ? 'último dia!' : fim + 'd restantes'}</span></div>`}
    </div></div>
    ${b.kill ? '' : '<div class="mut small" style="margin-top:10px">Cada XP que você ganha esta semana é dano no chefão.</div>'}</div>`;
}
function desafioCard() {
  const d = desafioHoje(), s = SUG.find(x => x.id === d.sid); if (!s) return '';
  const A = AREAS[s.a], xp = Math.round(DIF[s.d].xp * 2 * (1 + clsB(s.a)));
  return `<div class="card challenge">
    <div class="row between"><span class="small" style="color:var(--gold);font-weight:800;text-transform:uppercase;letter-spacing:1.2px">🎲 Desafio do dia</span><span class="xpchip" style="background:rgba(251,191,36,.18);color:var(--gold)">+${xp} XP · 2x</span></div>
    <div style="font-size:17px;font-weight:800;margin:8px 0 4px;${d.feito ? 'text-decoration:line-through;opacity:.6' : ''}">${esc(s.n)}</div>
    <div class="mut small">${A.ic} ${A.nome} — sua área com menos atenção nas últimas 2 semanas.</div>
    <div class="row" style="margin-top:12px">
      <button class="btn ${d.feito ? 'ghost' : 'gold'} sm" style="flex:1" onclick="desafioFeito(event)">${d.feito ? '↺ Desfazer' : '✓ Cumpri!'}</button>
      ${!d.feito && !d.trocas ? `<button class="btn ghost sm" onclick="desafioTrocar()">🔄 Trocar</button>` : ''}
    </div></div>`;
}
function habItem(h, ds) {
  if (travado(h)) { const A = AREAS[h.area]; return `<div class="item locked" onclick="premiumTela('habito')"><div class="area-dot" style="background:${A.cor}"></div><div class="chk">🔒</div><div style="flex:1;min-width:0"><div class="nm">${esc(h.nome)}</div><div class="meta"><span>${A.ic} ${A.attr}</span>${LOCK}<span>pausado: o grátis tem ${LIM.habito} hábitos</span></div></div></div>`; }
  const ok = !!(db.log[ds] && db.log[ds][h.id]), A = AREAS[h.area], stv = S.streaks[h.id] || { cur: 0 };
  const isT = ds === hoje(), next = isT ? (ok ? stv.cur : stv.cur + 1) : 1;
  const xp = Math.round(DIF[h.dif].xp * mult(next) * (1 + clsB(h.area)));
  const m = mult(next);
  return `<div class="item ${ok ? 'done' : ''}"><div class="area-dot" style="background:${A.cor}"></div>
    <div class="chk ${ok ? 'on' : ''}" onclick="togHab(event,'${h.id}')">${ok ? '✓' : ''}</div>
    <div style="flex:1;min-width:0" onclick="editar('${h.id}')"><div class="nm">${esc(h.nome)}</div>
      <div class="meta"><span>${A.ic} ${A.attr}</span><span class="xpchip">+${xp} XP${m > 1 && isT ? ` · ${m}x` : ''}</span>${h.hora ? `<span>⏰ ${h.hora}</span>` : ''}${isT && stv.cur >= 2 ? `<span class="fire">🔥 ${stv.cur}</span>` : ''}</div>
    </div></div>`;
}
function prazoTxt(p) {
  if (!p) return '';
  const n = diffDays(hoje(), p);
  return n < 0 ? `<span class="late">atrasada ${-n}d</span>` : n === 0 ? '<span class="late">vence hoje</span>' : `<span>em ${n}d · ${fmtD(p)}</span>`;
}
/* ---------- avanço em % (missões e épicos) ---------- */
function pctManual(it) { const p = it.prog || []; return p.length ? p[p.length - 1].p : 0; }
function pctOf(it) {
  if (it.feito) return 100;
  const ms = it.marcos || [], pm = ms.length ? ms.filter(m => m.feito).length / ms.length * 100 : 0;
  return Math.round(Math.max(pctManual(it), pm));
}
let AV_P = null;
function avanco(ev, id) {
  if (ev) ev.stopPropagation();
  const it = db.itens.find(i => i.id === id); if (!it) return;
  if (travado(it)) return premiumTela(it.tipo);
  AV_P = { id, p: pctManual(it) };
  renderAvanco();
}
function renderAvanco() {
  const it = db.itens.find(i => i.id === AV_P.id), base = it.tipo === 'meta' ? 100 * it.dif : DIF[it.dif].xp * 2;
  const mx = Math.max(0, ...(it.prog || []).map(r => r.p));
  modal(`<h2 class="title">📈 Avanço</h2><div style="font-weight:700;margin-bottom:12px">${esc(it.nome)}</div>
    <div class="title" style="font-size:44px;font-weight:900;text-align:center;color:var(--gold)" id="avP">${AV_P.p}%</div>
    <input id="avR" type="range" min="0" max="100" step="5" value="${AV_P.p}" style="padding:0;margin:10px 0 14px;accent-color:#7c5cff" oninput="AV_P.p=+this.value;$('avP').textContent=this.value+'%'">
    <div style="text-align:center">${[0, 25, 50, 75, 100].map(v => `<span class="pill" onclick="AV_P.p=${v};$('avR').value=${v};$('avP').textContent='${v}%'">${v}%</span>`).join('')}</div>
    <div class="mut small" style="margin-top:8px;line-height:1.5">Cada avanço novo libera XP proporcional, até metade do prêmio (+${Math.round(base / 2)} XP no total). Concluir paga o prêmio inteiro.${mx ? ` Maior avanço já registrado: ${mx}%.` : ''}${it.tipo === 'missao' ? ' Em 100% a missão é concluída.' : ''}</div>
    <div class="row" style="margin-top:16px"><button class="btn" style="flex:1" onclick="salvarAvanco(event)">Salvar avanço</button><button class="btn ghost" onclick="closeModal()">Cancelar</button></div>`);
}
function salvarAvanco(ev) {
  const it = db.itens.find(i => i.id === AV_P.id), p = AV_P.p, T = hoje();
  closeModal();
  act(ev, () => {
    it.prog = it.prog || [];
    const last = it.prog[it.prog.length - 1];
    if (last && last.d === T) last.p = p; else it.prog.push({ d: T, p });
    if (it.tipo === 'missao') it.feito = p >= 100 ? (it.feito || T) : null;
  });
}
const pctChip = it => `<span class="xpchip" style="cursor:pointer;background:rgba(251,191,36,.16);color:var(--gold)" onclick="avanco(event,'${it.id}')">📈 ${pctOf(it)}%</span>`;
function missItem(it) {
  const A = AREAS[it.area];
  if (travado(it)) return `<div class="item locked" onclick="premiumTela('missao')"><div class="area-dot" style="background:${A.cor}"></div><div class="chk">🔒</div><div style="flex:1;min-width:0"><div class="nm">${esc(it.nome)}</div><div class="meta"><span>📜 Missão</span>${LOCK}<span>o grátis tem ${LIM.missao} missão aberta</span></div></div></div>`;
  return `<div class="item ${it.feito ? 'done' : ''}"><div class="area-dot" style="background:${A.cor}"></div>
    <div class="chk ${it.feito ? 'on' : ''}" onclick="togMiss(event,'${it.id}')">${it.feito ? '✓' : ''}</div>
    <div style="flex:1;min-width:0" onclick="editar('${it.id}')"><div class="nm">${esc(it.nome)}</div>
      <div class="meta"><span>📜 Missão · ${A.ic} ${A.attr}</span><span class="xpchip">+${DIF[it.dif].xp * 2} XP</span>${it.feito ? `<span>feita ${fmtD(it.feito)}</span>` : pctChip(it) + prazoTxt(it.prazo)}</div>
      ${!it.feito && pctOf(it) > 0 ? `<div class="bar" style="height:5px;margin-top:7px"><i style="width:${pctOf(it)}%;background:linear-gradient(90deg,#f59e0b,#fbbf24)"></i></div>` : ''}
    </div></div>`;
}
function metaCard(it, full) {
  const A = AREAS[it.area], ms = it.marcos || [], dn = ms.filter(m => m.feito).length;
  if (travado(it)) return `<div class="card locked" style="border-left:3px solid ${A.cor};cursor:pointer" onclick="premiumTela('meta')"><div class="mut small">🏆 Épico · ${A.ic} ${A.attr} ${LOCK}</div><div style="font-weight:800;font-size:16px;margin-top:3px">🔒 ${esc(it.nome)}</div><div class="mut small" style="margin-top:6px">O grátis tem ${LIM.meta} épico em andamento. Seu progresso está guardado.</div></div>`;
  const pct = pctOf(it);
  return `<div class="card" style="border-left:3px solid ${A.cor}">
    <div class="row between" onclick="editar('${it.id}')" style="cursor:pointer"><div><div class="mut small">🏆 Épico · ${A.ic} ${A.attr}${it.prazo ? ' · até ' + fmtD(it.prazo) : ''}</div><div style="font-weight:800;font-size:16px;margin-top:3px">${esc(it.nome)}</div></div><span class="xpchip">+${100 * it.dif} XP</span></div>
    <div class="row" style="margin-top:10px"><div class="bar xp" style="flex:1"><i style="width:${pct}%"></i></div><b class="small mono">${Math.round(pct)}%</b>${it.feito ? '' : `<button class="btn ghost sm" onclick="avanco(event,'${it.id}')">📈 Avanço</button>`}</div>
    ${full ? ms.map(m => `<div class="row" style="margin-top:10px"><div class="chk ${m.feito ? 'on' : ''}" style="width:26px;height:26px;min-width:26px;font-size:14px;border-radius:8px" onclick="togMarco(event,'${it.id}','${m.id}')">${m.feito ? '✓' : ''}</div><span style="flex:1;${m.feito ? 'text-decoration:line-through;opacity:.55' : ''}">${esc(m.nome)}</span><span class="mut small">+40</span></div>`).join('') +
      `<button class="btn ${it.feito ? 'ghost' : 'gold'} sm full" style="margin-top:12px" ${!it.feito && dn < ms.length && pct < 100 ? 'disabled' : ''} onclick="concluirMeta(event,'${it.id}')">${it.feito ? '↺ Reabrir épico' : dn < ms.length && pct < 100 ? `Conclua os marcos (${dn}/${ms.length}) ou chegue a 100%` : '🏆 Concluir épico'}</button>` : `<div class="mut small" style="margin-top:6px">${ms.length ? dn + '/' + ms.length + ' marcos · ' : ''}${pct}% concluído</div>`}
  </div>`;
}
function renderHoje() {
  const T = hoje();
  const minD = addDays(T, -7);
  if (!diaSel || diaSel > T || diaSel < minD) diaSel = T;
  const ds = diaSel, isT = ds === T;
  const habsT = db.itens.filter(i => i.tipo === 'habito' && habVisivel(i, ds));
  const habs = habsT.filter(h => !travado(h)), presos = habsT.filter(h => travado(h));
  const ok = habs.filter(h => db.log[ds] && db.log[ds][h.id]).length, pct = habs.length ? ok / habs.length * 100 : 0;
  const lbl = isT ? 'Hoje' : ds === addDays(T, -1) ? 'Ontem' : DOW[D(ds).getDay()];
  const miss = db.itens.filter(i => i.tipo === 'missao' && !i.arq && (!i.feito || i.feito === T)).sort((a, b) => (!!a.feito - !!b.feito) || ((a.prazo || '9') < (b.prazo || '9') ? -1 : 1));
  const metas = db.itens.filter(i => i.tipo === 'meta' && !i.arq && !i.feito);
  const frase = FRASES[diffDays('2024-01-01', T) % FRASES.length];
  const di = db.diario[T] || {};
  let h = hudCard();
  h += `<div class="mut small" style="text-align:center;margin:-2px 8px 14px;font-style:italic;line-height:1.4">“${frase}”</div>`;
  h += bossCard();
  if (isT) h += desafioCard() + recupCard(true);
  h += `<div class="sec-h"><h2>Hábitos</h2><div class="row" style="gap:6px">
      <button class="btn ghost sm" ${ds <= minD ? 'disabled' : ''} onclick="diaSel=addDays(diaSel,-1);render()">‹</button>
      <span class="small" style="min-width:74px;text-align:center;font-weight:700">${lbl} <span class="mut">${fmtD(ds)}</span></span>
      <button class="btn ghost sm" ${isT ? 'disabled' : ''} onclick="diaSel=addDays(diaSel,1);render()">›</button></div></div>`;
  if (habs.length) {
    h += `<div class="row" style="margin:0 2px 10px"><div class="bar" style="flex:1"><i style="width:${pct}%;background:${pct === 100 ? 'linear-gradient(90deg,#fbbf24,#f59e0b)' : 'linear-gradient(90deg,#16a34a,#4ade80)'}"></i></div><b class="small mono">${ok}/${habs.length}</b></div>`;
    if (pct === 100 && habs.length >= 3) h += `<div class="small" style="color:var(--gold);font-weight:800;margin:-4px 2px 10px">💎 Dia perfeito! +30 XP de bônus</div>`;
    else if (habs.length >= 3) h += `<div class="mut small" style="margin:-4px 2px 10px">Complete todos para o bônus 💎 Dia perfeito (+30 XP)</div>`;
    h += habs.map(x => habItem(x, ds)).join('') + presos.map(x => habItem(x, ds)).join('');
  } else if (presos.length) h += presos.map(x => habItem(x, ds)).join('');
  else h += `<div class="empty">Nenhum hábito para ${isT ? 'hoje' : 'este dia'}.<br><button class="btn sm" style="margin-top:12px" onclick="abrirSug()">💡 Ver sugestões</button></div>`;
  if (!isT) h += `<div class="mut small" style="text-align:center">Você está lançando um dia passado (até 7 dias).</div>`;
  if (isT) {
    h += `<div class="sec-h"><h2>Missões</h2><button class="btn ghost sm" onclick="novo('missao')">+ Missão</button></div>`;
    h += miss.length ? miss.map(missItem).join('') : `<div class="mut small" style="margin:0 2px 8px">Nenhuma missão aberta. Missões são tarefas únicas que valem XP em dobro.</div>`;
    if (metas.length) { h += `<div class="sec-h"><h2>Épicos em andamento</h2><button class="btn ghost sm" onclick="ir('jornada','meta')">Ver todos</button></div>`; h += metas.slice(0, 3).map(m => metaCard(m, false)).join(''); }
    h += `<div class="sec-h"><h2>Reflexão do dia</h2>${di.txt || di.humor ? '<span class="small" style="color:var(--ok);font-weight:700">✓ registrada</span>' : '<span class="xpchip">+10 XP</span>'}</div>
      <div class="card"><div class="moods" id="dMood" data-v="${di.humor || 0}">${['😫', '😕', '😐', '🙂', '🤩'].map((e, i) => `<span class="${di.humor === i + 1 ? 'on' : ''}" onclick="pickMood(${i + 1})">${e}</span>`).join('')}</div>
      <textarea id="dTxt" style="margin-top:12px" placeholder="Vitória do dia, aprendizado ou o que fazer melhor amanhã…">${esc(di.txt || '')}</textarea>
      <button class="btn ghost sm full" style="margin-top:10px" onclick="salvarDiario(event)">Salvar reflexão</button></div>`;
  }
  return h;
}
function pickMood(v) { const el = $('dMood'); el.dataset.v = v; [...el.children].forEach((s, i) => s.classList.toggle('on', i + 1 === v)); }

/* =================== JORNADA (cadastro) =================== */
function renderJornada() {
  const tabs = [['habito', 'Hábitos'], ['missao', 'Missões'], ['meta', 'Épicos'], ['arq', 'Arquivo']];
  let h = `<div class="row" style="margin-bottom:12px"><button class="btn" style="flex:1" onclick="novo(jTab==='arq'?'habito':jTab)">+ Novo</button><button class="btn ghost" style="flex:1" onclick="abrirSug()">💡 Sugestões</button></div>`;
  h += `<div class="seg">${tabs.map(([k, n]) => `<button class="${jTab === k ? 'on' : ''}" onclick="jTab='${k}';render()">${n}</button>`).join('')}</div>`;
  const ativos = db.itens.filter(i => !i.arq);
  if (jTab === 'habito') {
    const l = ativos.filter(i => i.tipo === 'habito');
    h += `<div class="mut small" style="margin:0 2px 10px">Rotinas recorrentes. Sequências multiplicam o XP: 3d 1.2x · 7d 1.5x · 14d 1.75x · 30d 2x.</div>`;
    h += l.length ? l.map(it => {
      const A = AREAS[it.area], st = S.streaks[it.id] || { cur: 0, best: 0 };
      return `<div class="item" onclick="editar('${it.id}')" style="cursor:pointer"><div class="area-dot" style="background:${A.cor}"></div><div style="flex:1;min-width:0">
        <div class="nm">${esc(it.nome)}</div>
        <div class="meta"><span>${A.ic} ${A.attr}</span><span>${it.dias.length === 7 ? 'Todo dia' : it.dias.join() === '1,2,3,4,5' ? 'Dias úteis' : it.dias.map(d => DOW[d]).join(' ')}</span><span class="xpchip">${DIF[it.dif].n} · ${DIF[it.dif].xp} XP</span></div>
        ${it.nota ? `<div class="mut small" style="margin-top:4px;font-style:italic">“${esc(it.nota)}”</div>` : ''}
      </div><div style="text-align:right"><div class="fire">🔥 ${st.cur}</div><div class="mut small">rec. ${st.best}</div></div></div>`;
    }).join('') : `<div class="empty">Nenhum hábito ainda.</div>`;
  } else if (jTab === 'missao') {
    const ab = ativos.filter(i => i.tipo === 'missao' && !i.feito).sort((a, b) => (a.prazo || '9') < (b.prazo || '9') ? -1 : 1);
    const fe = ativos.filter(i => i.tipo === 'missao' && i.feito).sort((a, b) => b.feito < a.feito ? -1 : 1).slice(0, 15);
    h += `<div class="mut small" style="margin:0 2px 10px">Tarefas únicas com prazo opcional. Valem XP em dobro.</div>`;
    h += ab.length ? ab.map(missItem).join('') : `<div class="empty">Nenhuma missão aberta.</div>`;
    if (fe.length) h += `<div class="sec-h"><h2>Concluídas</h2></div>` + fe.map(missItem).join('');
  } else if (jTab === 'meta') {
    const l = ativos.filter(i => i.tipo === 'meta').sort((a, b) => !!a.feito - !!b.feito);
    h += `<div class="mut small" style="margin:0 2px 10px">Metas de longo prazo divididas em marcos. Cada marco +40 XP; concluir o épico dá o grande prêmio.</div>`;
    h += l.length ? l.map(m => metaCard(m, true)).join('') : `<div class="empty">Nenhum épico ainda. Que tal “Lançar um projeto próprio”?</div>`;
  } else {
    const l = db.itens.filter(i => i.arq);
    h += `<div class="mut small" style="margin:0 2px 10px">Itens arquivados mantêm o XP já conquistado.</div>`;
    h += l.length ? l.map(it => `<div class="item"><div style="flex:1"><div class="nm">${esc(it.nome)}</div><div class="meta">${TIPOS[it.tipo]} · ${AREAS[it.area].ic} ${AREAS[it.area].nome} · arquivado ${fmtD(it.arq)}</div></div><button class="btn ghost sm" onclick="restaurar('${it.id}')">Restaurar</button></div>`).join('') : `<div class="empty">Arquivo vazio.</div>`;
  }
  return h;
}
function restaurar(id) { const it = db.itens.find(i => i.id === id); it.arq = null; sincronizarTravas(); save(); S = calc(); render(); }

/* ---------- formulário (modal) ---------- */
let F = null;
function novo(tipo, pre) {
  if (!podeCriar(tipo || 'habito')) return premiumTela(tipo || 'habito');
  F = Object.assign({ id: null, tipo: tipo || 'habito', nome: '', area: 'saude', dif: 1, dias: [0, 1, 2, 3, 4, 5, 6], prazo: '', marcos: [], nota: '' }, pre || {});
  openForm();
}
function editar(id) { const it = db.itens.find(i => i.id === id); if (!it) return; F = JSON.parse(JSON.stringify(it)); F.marcos = F.marcos || []; openForm(); }
function openForm() {
  const isNew = !F.id;
  const html = `<h2 class="title">${isNew ? 'Novo item' : 'Editar ' + TIPOS[F.tipo].toLowerCase()}</h2>
    ${isNew ? `<div class="seg" style="margin-top:12px">${Object.entries(TIPOS).map(([k, n]) => `<button class="${F.tipo === k ? 'on' : ''}" onclick="F.nome=$('fNome').value;F.nota=$('fNota').value;F.tipo='${k}';openForm()">${n}</button>`).join('')}</div>
      <div class="mut small">${{ habito: 'Algo que se repete em dias da semana.', missao: 'Tarefa única, com prazo opcional. XP em dobro.', meta: 'Objetivo grande, dividido em marcos.' }[F.tipo]}</div>` : ''}
    <label>Nome</label><input id="fNome" value="${esc(F.nome)}" placeholder="${{ habito: 'Ex.: Treino de força', missao: 'Ex.: Renovar seguro do carro', meta: 'Ex.: Correr uma maratona' }[F.tipo]}">
    <label>Área da vida</label><div>${AREA_KEYS.map(a => `<span class="pill ${F.area === a ? 'on' : ''}" onclick="F.area='${a}';[...this.parentNode.children].forEach(e=>e.classList.remove('on'));this.classList.add('on')">${AREAS[a].ic} ${AREAS[a].nome}</span>`).join('')}</div>
    <label>Dificuldade</label><div>${[1, 2, 3].map(d => `<span class="pill ${F.dif === d ? 'on' : ''}" onclick="F.dif=${d};[...this.parentNode.children].forEach(e=>e.classList.remove('on'));this.classList.add('on')">${DIF[d].n} · ${F.tipo === 'meta' ? 100 * d : F.tipo === 'missao' ? DIF[d].xp * 2 : DIF[d].xp} XP</span>`).join('')}</div>
    ${F.tipo === 'habito' ? `<label>Dias da semana</label><div id="fDias">${DOW.map((d, i) => `<span class="pill ${F.dias.includes(i) ? 'on' : ''}" onclick="togDia(${i})">${d}</span>`).join('')}</div>
      <div class="row small" style="gap:6px"><span class="pill" onclick="F.dias=[0,1,2,3,4,5,6];syncDias()">Todos</span><span class="pill" onclick="F.dias=[1,2,3,4,5];syncDias()">Úteis</span><span class="pill" onclick="F.dias=[0,6];syncDias()">Fim de semana</span></div>
      <label>Lembrete neste horário (opcional) ${premium() ? '' : LOCK}</label><div class="row" style="gap:8px" ${premium() ? '' : `onclick="premiumTela('aviso')"`}><input type="time" id="fHora" value="${F.hora || ''}" style="width:130px" ${premium() ? '' : 'disabled'}><span class="mut small">${typeof NATIVE !== 'undefined' && NATIVE.on ? 'Avisa só se ainda não tiver cumprido.' : 'Funciona no app instalado no celular.'}</span></div>` : ''}
    ${F.tipo !== 'habito' ? `<label>Prazo (opcional)</label><input type="date" id="fPrazo" value="${F.prazo || ''}">` : ''}
    ${F.tipo === 'meta' ? `<label>Marcos</label><div id="fMarcos">${F.marcos.map((m, i) => `<div class="row" style="margin-bottom:8px"><input value="${esc(m.nome)}" oninput="F.marcos[${i}].nome=this.value"><button class="btn ghost sm" onclick="F.marcos.splice(${i},1);keepForm()">✕</button></div>`).join('')}</div>
      <button class="btn ghost sm" onclick="F.marcos.push({id:uid(),nome:'',feito:null});keepForm()">+ Marco</button>` : ''}
    <label>Por que isso importa? (opcional)</label><input id="fNota" value="${esc(F.nota || '')}" placeholder="Sua motivação — aparece no card">
    <div class="row" style="margin-top:18px"><button class="btn" style="flex:1" onclick="salvarItem()">Salvar</button><button class="btn ghost" onclick="closeModal()">Cancelar</button></div>
    ${!isNew ? `<div class="row" style="margin-top:10px"><button class="btn ghost sm" style="flex:1" onclick="arquivar('${F.id}')">📦 Arquivar (mantém XP)</button><button class="btn danger sm" style="flex:1" onclick="excluir('${F.id}')">Excluir</button></div>` : ''}`;
  modal(html);
}
function keepForm() { if ($('fHora')) F.hora = $('fHora').value; F.nome = $('fNome').value; F.nota = $('fNota').value; if ($('fPrazo')) F.prazo = $('fPrazo').value; openForm(); }
function togDia(i) { F.dias = F.dias.includes(i) ? F.dias.filter(x => x !== i) : [...F.dias, i].sort(); syncDias(); }
function syncDias() { [...$('fDias').children].forEach((e, i) => e.classList.toggle('on', F.dias.includes(i))); }
function salvarItem() {
  F.nome = $('fNome').value.trim(); F.nota = $('fNota').value.trim();
  if ($('fPrazo')) F.prazo = $('fPrazo').value;
  if ($('fHora')) F.hora = $('fHora').value || '';
  if (!F.nome) { $('fNome').focus(); toast('✏️', 'Dê um nome ao item.'); return; }
  if (F.tipo === 'habito' && !F.dias.length) { toast('📅', 'Escolha ao menos um dia.'); return; }
  if (F.tipo === 'meta') F.marcos = F.marcos.filter(m => m.nome.trim());
  const isNew = !F.id;
  if (isNew && !podeCriar(F.tipo)) { closeModal(); return premiumTela(F.tipo); }
  act(null, () => {
    if (isNew) { F.id = uid(); F.criado = hoje(); if (F.tipo !== 'meta') delete F.marcos; if (F.tipo !== 'habito') delete F.dias; db.itens.push(F); }
    else { const i = db.itens.findIndex(x => x.id === F.id); db.itens[i] = F; }
  });
  closeModal();
  if (F.hora && !db.ui.lembrete && typeof NATIVE !== 'undefined' && NATIVE.on) setLembrete(true, null, true);
  if (isNew) { toast('✨', `<b>${esc(F.nome)}</b> adicionado à jornada`); if (view === 'jornada') { jTab = F.tipo; render(); } }
}
function arquivar(id) { act(null, () => { db.itens.find(i => i.id === id).arq = hoje(); }); closeModal(); toast('📦', 'Arquivado. O XP conquistado continua seu.'); }
function excluir(id) {
  ask('Excluir definitivamente? Todo o XP que este item gerou será removido. <b>Arquivar mantém o XP.</b>', () => act(null, () => { db.itens = db.itens.filter(i => i.id !== id); Object.values(db.log).forEach(l => delete l[id]); }), 'Excluir', true);
}

/* ---------- sugestões ---------- */
function abrirSug() { sugArea = 'voce'; renderSug(); }
function renderSug() {
  const nomes = new Set(db.itens.filter(i => !i.arq).map(i => i.nome.toLowerCase()));
  const ord = areaFraca(S);
  let list;
  if (sugArea === 'voce') {
    list = [];
    ord.slice(0, 3).forEach(a => list.push(...SUG.filter(s => s.a === a && !nomes.has(s.n.toLowerCase())).slice(0, 3)));
  } else list = SUG.filter(s => s.a === sugArea);
  const tl = { h: 'Hábito', m: 'Missão', e: 'Épico' };
  const html = `<h2 class="title">💡 Sugestões</h2><div class="mut small" style="margin-bottom:12px">Organizadas por área da vida. Toque em + para adicionar — você pode editar depois.</div>
    <div style="margin-bottom:8px"><span class="pill ${sugArea === 'voce' ? 'on' : ''}" onclick="sugArea='voce';renderSug()">⭐ Para você</span>${AREA_KEYS.map(a => `<span class="pill ${sugArea === a ? 'on' : ''}" onclick="sugArea='${a}';renderSug()">${AREAS[a].ic} ${AREAS[a].nome}</span>`).join('')}</div>
    ${sugArea === 'voce' ? `<div class="insight" style="border-color:${AREAS[ord[0]].cor}">Suas áreas com menos atenção: <b>${ord.slice(0, 3).map(a => AREAS[a].nome).join(', ')}</b>. Equilíbrio acelera a evolução do avatar.</div>` : ''}
    ${list.map(s => {
    const has = nomes.has(s.n.toLowerCase()), A = AREAS[s.a];
    return `<div class="sug"><div style="font-size:22px">${A.ic}</div><div style="flex:1;min-width:0"><div class="nm">${esc(s.n)}</div>
        <div class="mut small">${tl[s.t]} · ${DIF[s.d].n}${s.dias ? ' · ' + (s.dias.length === 7 ? 'todo dia' : s.dias.map(d => DOW[d]).join(' ')) : ''}${s.marcos ? ' · ' + s.marcos.length + ' marcos' : ''}</div>
        ${s.why ? `<div class="small" style="color:#c4b5fd;margin-top:3px">${esc(s.why)}</div>` : ''}</div>
        ${has ? '<span class="small" style="color:var(--ok);font-weight:800">✓</span>' : `<button class="btn sm" onclick="addSug(event,'${s.id}')">+</button>`}</div>`;
  }).join('') || '<div class="empty">Você já adicionou todas as sugestões desta lista. 👏</div>'}
    <button class="btn ghost full" style="margin-top:10px" onclick="closeModal()">Fechar</button>`;
  modal(html);
}
function addSug(ev, sid) {
  const s = SUG.find(x => x.id === sid);
  const it = { id: uid(), tipo: { h: 'habito', m: 'missao', e: 'meta' }[s.t], nome: s.n, area: s.a, dif: s.d, criado: hoje(), nota: s.why || '' };
  if (s.t === 'h') it.dias = s.dias.slice();
  if (s.t === 'e') it.marcos = s.marcos.map(n => ({ id: uid(), nome: n, feito: null }));
  if (s.t !== 'h') it.prazo = '';
  if (!podeCriar(it.tipo)) return premiumTela(it.tipo);
  act(ev, () => db.itens.push(it));
  snd('coin'); toast('✨', `<b>${esc(s.n)}</b> adicionado`);
  renderSug();
}

/* =================== HERÓI =================== */
function radar() {
  const N = 6, cx = 160, cy = 150, R = 105, mx = Math.max(5, ...AREA_KEYS.map(a => S.areaLv[a]));
  const pt = (i, r) => { const a = -Math.PI / 2 + i * 2 * Math.PI / N; return [cx + Math.cos(a) * r, cy + Math.sin(a) * r]; };
  let g = '';
  [.25, .5, .75, 1].forEach(f => g += `<polygon points="${AREA_KEYS.map((_, i) => pt(i, R * f).join(',')).join(' ')}" fill="none" stroke="rgba(148,163,184,.18)"/>`);
  AREA_KEYS.forEach((a, i) => { const [x, y] = pt(i, R); g += `<line x1="${cx}" y1="${cy}" x2="${x}" y2="${y}" stroke="rgba(148,163,184,.18)"/>`; });
  const poly = AREA_KEYS.map((a, i) => pt(i, Math.max(.06, S.areaLv[a] / mx) * R).join(',')).join(' ');
  g += `<polygon points="${poly}" fill="rgba(124,92,255,.35)" stroke="#a78bfa" stroke-width="2.5"/>`;
  AREA_KEYS.forEach((a, i) => { const [x, y] = pt(i, Math.max(.06, S.areaLv[a] / mx) * R); g += `<circle cx="${x}" cy="${y}" r="4.5" fill="${AREAS[a].cor}" stroke="#fff" stroke-width="1.5"/>`; });
  AREA_KEYS.forEach((a, i) => { const [x, y] = pt(i, R + 26); g += `<text x="${x}" y="${y - 2}" text-anchor="middle" font-size="16">${AREAS[a].ic}</text><text x="${x}" y="${y + 13}" text-anchor="middle" font-size="10.5" fill="#cbd5e1" font-weight="700">${AREAS[a].nome} ${S.areaLv[a]}</text>`; });
  return `<svg viewBox="0 0 320 300">${g}</svg>`;
}
function tabelaBonus() {
  const cel = v => v ? `<td class="${v > 0 ? 'pos' : 'neg'}">${v > 0 ? '+' : '−'}${Math.round(Math.abs(v) * 100)}%</td>` : '<td class="zero">·</td>';
  const head = `<tr><th></th>${AREA_KEYS.map(a => `<th title="${AREAS[a].nome}">${AREAS[a].ic}</th>`).join('')}</tr>`;
  const tab = (obj, cur, tit) => `<div class="mut small" style="font-weight:700;margin:4px 0 6px">${tit}</div><div class="tb-wrap"><table class="tb">${head}${Object.entries(obj).map(([k, x]) => `<tr class="${k === cur ? 'cur' : ''}"><td class="nm">${x.ic} ${x.n}</td>${AREA_KEYS.map(a => cel(x.b[a] || 0)).join('')}</tr>`).join('')}</table></div>`;
  const tot = comboBonus(db.perfil.raca, db.perfil.classe);
  return `<div class="sec-h"><h2>Raças e classes</h2><button class="btn ghost sm" onclick="personalizar()">Trocar</button></div><div class="card">
    ${tab(RACAS, db.perfil.raca, 'Raças')}<div style="height:12px"></div>${tab(CLASSES, db.perfil.classe, 'Classes')}
    <div class="tb-wrap" style="margin-top:12px"><table class="tb"><tr class="cur tot"><td class="nm">Seu total</td>${AREA_KEYS.map(a => cel(tot[a] || 0)).join('')}</tr></table></div>
    <div class="mut small" style="margin-top:8px">O bônus da raça soma com o da classe e vale sobre todo o XP da área. ❤️ Saúde · 🧠 Mente · 💼 Carreira · 💰 Finanças · 🤝 Relações · ✨ Propósito</div></div>`;
}
function renderHeroi() {
  const li = lvlInfo(S.total), T = tierN(S.tier), nx = S.tier < 7 ? tierN(S.tier + 1) : null, cl = CLASSES[db.perfil.classe], rc = RACAS[db.perfil.raca];
  const nConq = CONQ.filter(c => db.ui.conq[c.id]).length;
  let h = `<div class="card glow" style="text-align:center">
    <div style="width:256px;height:320px;max-width:100%;margin:0 auto">${AV.render(avOpts(S))}</div>
    <div class="title" style="font-size:24px;font-weight:900;margin-top:4px">${esc(db.perfil.nome)}</div>
    <div class="tier" style="font-size:15px">Nível ${S.lvl} · ${T.n}</div>
    <div class="mut small" style="margin-top:3px">${rc ? rc.ic + ' ' + rc.n : ''} · ${cl ? cl.ic + ' ' + cl.n : ''}</div><div class="small" style="margin-top:5px">${bonusTxt(comboBonus(db.perfil.raca, db.perfil.classe))}</div>
    <div class="bar xp" style="margin:14px 10px 6px"><i style="width:${li.pct.toFixed(1)}%"></i></div>
    <div class="mut small mono">${fmtN(li.cur)} / ${fmtN(li.next)} XP · total ${fmtN(S.total)}</div>
    ${nx ? `<div class="small" style="margin-top:10px;color:var(--gold)">Próxima forma: <b>${nx.n}</b> no nível ${nx.min}${!premium() && S.tier >= LIM.forma ? ' · 🔒 liberada no Legend' : ` — faltam ${fmtN(need(nx.min) - S.total)} XP`}</div>` : '<div class="small" style="margin-top:10px;color:var(--gold)">Forma máxima alcançada. Você é uma Lenda.</div>'}
    <div class="row" style="justify-content:center;gap:8px;margin-top:14px;flex-wrap:wrap"><button class="btn gold sm" onclick="compartilharEvolucao()">📤 Compartilhar evolução</button><button class="btn ghost sm" onclick="personalizar()">🎨 Personalizar</button></div>
  </div>`;
  if (!premium()) h += `<div class="card prem-cta" onclick="premiumTela()"><div style="font-size:26px">👑</div><div style="flex:1"><b>Be Your Hero Legend</b><div class="mut small">Todas as raças, as 8 formas e tudo ilimitado. Compra única.</div></div><span class="mut">›</span></div>`;
  h += `<div class="sec-h"><h2>Evolução</h2><span class="mut small">${S.tier + 1}/8 formas</span></div><div class="card"><div class="road">${AV.MIN.map((_, i) => tierN(i)).map((t, i) => { const pl = !premium() && i > LIM.forma; return `<div class="st ${i === S.tier ? 'cur' : ''} ${i > S.tier ? 'locked' : ''}" ${pl ? `onclick="premiumTela('forma')" style="cursor:pointer"` : ''}>${AV.render(avOpts(S, { tier: i, anim: false, mood: 'feliz' }))}<div class="n">${t.n}</div><div class="mut small">${pl ? (i <= S.tierReal ? '✓ conquistada · 🔒' : `Nv ${t.min} · 🔒`) : `Nv ${t.min}`}</div></div>`; }).join('')}</div>
    <div class="mut small">Cada forma desbloqueia roupas, armas e poderes novos.</div></div>`;
  const gal = galeriaInfo();
  h += recupCard(false);
  h += `<div class="sec-h"><h2>Galeria</h2><span class="mut small">${gal.n}/240 formas</span></div><div class="card row" style="gap:12px;cursor:pointer" onclick="galeria()"><div style="font-size:30px">🖼️</div><div style="flex:1"><b>Coleção de heróis</b><div class="mut small">As 6 raças e 5 classes, com as 8 formas de cada. Evolua para revelar.</div><div class="bar" style="margin-top:8px"><i style="width:${(gal.n / 240 * 100).toFixed(1)}%;background:var(--gold)"></i></div></div><span class="mut">›</span></div>`;
  h += `<div class="sec-h"><h2>Atributos</h2></div><div class="card">${AREA_KEYS.map(a => {
    const A = AREAS[a], i = lvlInfo(S.area[a], needA);
    return `<div class="attr"><div class="ic" style="background:${A.cor}22">${A.ic}</div><div style="flex:1;min-width:0">
      <div class="row between"><b>${A.attr} <span class="mut small" style="font-weight:600">· ${A.nome}</span></b><span class="mut small mono">${fmtN(i.cur)}/${fmtN(i.next)}</span></div>
      <div class="bar" style="margin-top:6px"><i style="width:${i.pct.toFixed(1)}%;background:${A.cor}"></i></div></div><div class="lv" style="color:${A.cor}">${i.lvl}</div></div>`;
  }).join('')}</div>`;
  h += `<div class="sec-h"><h2>Roda da vida</h2>${premium() ? '' : LOCK}</div>` + (premium() ? `<div class="card radar">${radar()}</div>` : travaCard('Veja o equilíbrio das 6 áreas da sua vida num gráfico.', 'analise'));
  h += tabelaBonus();
  h += `<div class="sec-h"><h2>Conquistas</h2><span class="mut small">${nConq}/${CONQ.length}</span></div><div class="card"><div class="ach-grid">${CONQ.map(c => { const u = db.ui.conq[c.id]; return `<div class="ach ${c.r} ${u ? '' : 'lock'}"><div class="i">${c.ic}</div><div class="n">${esc(c.n)}</div><div class="d">${esc(c.d)}</div>${u ? `<div class="d" style="color:var(--gold)">${fmtD(u)}</div>` : ''}</div>`; }).join('')}</div></div>`;
  return h;
}

/* ---------- Be Your Hero Legend ---------- */
const PREM_MOTIVO = { habito: `O grátis tem até ${LIM.habito} hábitos ativos.`, missao: `O grátis tem ${LIM.missao} missão aberta por vez.`, meta: `O grátis tem ${LIM.meta} épico em andamento.`, raca: 'No grátis, a raça é Humano.', troca: 'No grátis, a classe escolhida no início fica fixa. Trocar de raça ou classe depois é do Legend.', forma: `No grátis, o herói evolui até a forma ${LIM.forma + 1}.`, recompensa: `O grátis tem até ${LIM.recompensa} prêmios no Tesouro.`, escudo: `No grátis, você guarda ${LIM.escudo} escudo.`, aviso: 'Avisos personalizados e lembrete por hábito são do Legend.', analise: `No grátis, a análise mostra os últimos ${LIM.dias} dias.`, galeria: 'No grátis, a galeria mostra só o seu herói.' };
let precoLoja = null;
function premiumTela(motivo) {
  const nat = typeof NATIVE !== 'undefined' && NATIVE.on, tem = premium() && COBRANCA_ATIVA && nat;
  const it = [['🧝', 'Todas as 6 raças', 'e trocar de raça ou classe quando quiser'], ['👑', 'As 8 formas', 'evolua até a Lenda'], ['♾️', 'Ilimitado', 'hábitos, missões, épicos e prêmios do Tesouro'], ['🔔', 'Avisos personalizados', 'sequência em risco, chefão e horário por hábito'], ['📈', 'Análise completa', '30 e 90 dias, por hábito, área e dia da semana, roda da vida'], ['🛡️', 'Até 3 escudos', 'de sequência guardados'], ['🖼️', 'Galeria das 240 formas', 'e compartilhar sem a marca do app']];
  const preco = precoLoja || 'R$ 49,90';
  let acao;
  if (tem) acao = `<div class="insight" style="text-align:center">✅ Você tem o Be Your Hero Legend. Obrigado!</div>`;
  else if (!COBRANCA_ATIVA) acao = `<button class="btn gold full" disabled>Disponível em breve</button><div class="mut small" style="text-align:center;margin-top:8px">Por enquanto, tudo está liberado para você.</div>`;
  else if (!nat) acao = `<button class="btn gold full" disabled>Compre no app da Play Store ou App Store</button>`;
  else acao = `<button class="btn gold full" onclick="comprarPremium()">Desbloquear por ${preco}</button>
    <div class="mut small" style="text-align:center;margin-top:8px">Compra única, pela loja. Sem assinatura e sem cobrança recorrente.</div>
    <button class="btn ghost full" style="margin-top:10px" onclick="restaurarPremium()">Restaurar compra</button>`;
  modal(`<div style="text-align:center"><div style="font-size:44px">👑</div><h2 class="title" style="margin:4px 0">Be Your Hero Legend</h2>
    ${motivo && PREM_MOTIVO[motivo] && !tem ? `<div class="small" style="color:#fde68a;margin-bottom:6px">${PREM_MOTIVO[motivo]}</div>` : ''}
    <div class="mut small">Libere o jogo inteiro, para sempre.</div></div>
    <div style="margin:14px 0">${it.map(([i, a, b]) => `<div class="row" style="gap:12px;padding:8px 0;border-bottom:1px solid var(--line)"><div style="font-size:22px;width:30px;text-align:center">${i}</div><div><b>${a}</b><div class="mut small">${b}</div></div></div>`).join('')}</div>
    <div class="mut small" style="margin-bottom:12px">Grátis para sempre: raça Humano com a classe que você escolher no início (uma das 5), formas 1 a 4, ${LIM.habito} hábitos, ${LIM.missao} missão, ${LIM.meta} épico, chefão da semana, desafio do dia e lembrete diário. Seu progresso nunca é apagado.</div>
    ${acao}
    <button class="btn ghost full" style="margin-top:10px" onclick="closeModal()">Agora não</button>`);
  if (COBRANCA_ATIVA && nat && !precoLoja && !tem) NATIVE.preco(PREMIUM_ID).then(p => { if (p) { precoLoja = p; if ($('modal')) premiumTela(motivo); } });
}
function liberarPremium(origem) {
  db.ui.premium = true; db.ui.premiumDesde = db.ui.premiumDesde || hoje();
  sincronizarTravas(); save(); S = calc(); celebrate(S, true); reagendar(true); closeModal(); render();
  if (origem) { toast('👑', origem === 'compra' ? 'Bem-vindo ao <b>Be Your Hero Legend</b>! Tudo liberado.' : 'Compra restaurada. Tudo liberado.', 'ach-t'); snd('lvl'); }
}
async function comprarPremium() {
  toast('⏳', 'Abrindo a loja…');
  const r = await NATIVE.comprar(PREMIUM_ID);
  if (r === 'ok') liberarPremium('compra');
  else if (r === 'pendente') toast('⏳', 'Pagamento pendente. Quando a loja confirmar, o Legend é liberado sozinho.');
  else if (r !== 'cancelado') toast('⚠️', 'Não foi possível concluir a compra agora. Nada foi cobrado.');
}
async function restaurarPremium() {
  toast('⏳', 'Consultando a loja…');
  const r = await NATIVE.temCompra(PREMIUM_ID);
  if (r === true) liberarPremium('restaurar');
  else toast('🔍', r === false ? 'Nenhuma compra do Legend encontrada nesta conta da loja.' : 'Não consegui falar com a loja agora. Tente de novo.');
}
// confere com a loja ao abrir o app (sem servidor): libera se achar a compra; só tira se a loja confirmar que não existe
async function conferirPremium() {
  if (!COBRANCA_ATIVA || typeof NATIVE === 'undefined' || !NATIVE.on || !db.perfil) return;
  const r = await NATIVE.temCompra(PREMIUM_ID, true);
  if (r === true && !db.ui.premium) liberarPremium();
  else if (r === false && db.ui.premium) { db.ui.premium = false; sincronizarTravas(); save(); S = calc(); render(); }
}

/* ---------- galeria ---------- */
const RACA_ORD = ['humano', 'elfo', 'anao', 'orc', 'goblin', 'gigante'], CLS_ORD = ['guerreiro', 'clerigo', 'mago', 'ladrao', 'druida'];
function galeriaInfo() { const g = db.ui.gal2 || {}, ex = formasExtras(); const ks = new Set([...Object.keys(g), ...Object.keys(ex)]); let n = 0; ks.forEach(k => { for (let i = 0; i < 8; i++) if (temForma(g, k, i)) n++; }); return { g, n }; }
function formasExtras() { const x = {}; const put = (k, i) => (x[k] = x[k] || new Set()).add(i); db.compras.filter(c => c.tipo === 'forma').forEach(c => put(c.gk, c.forma)); ((db.recup && db.recup.feitos) || []).forEach(f => put(f.gk, f.forma)); return x; }
const temForma = (g, k, i) => { const r = g[k]; return (!!r && i >= r[0] && i <= r[1]) || !!(formasExtras()[k] && formasExtras()[k].has(i)); };

/* ---------- recuperar formas anteriores ao trocar de raça/classe (Legend) ---------- */
const PRECO_FORMA = [80, 120, 180, 250, 350, 480, 650];
const CLS_AREAS = { guerreiro: ['saude', 'carreira'], clerigo: ['proposito', 'relacoes'], mago: ['mente'], ladrao: ['financas'], druida: ['saude', 'proposito', 'relacoes'] };
const metaForma = i => 6 + 2 * i, PRAZO_REC = 14;
const gkAtual = () => db.perfil.raca + '-' + db.perfil.classe;
function faltantes() {
  if (!premium() || !db.perfil) return [];
  const g = db.ui.gal2 || {}, gk = gkAtual(), r = g[gk]; if (!r) return [];
  const out = []; for (let i = 0; i < r[0]; i++) if (!temForma(g, gk, i)) out.push(i); return out;
}
function recAtivo() { const a = db.recup && db.recup.ativo; return a && a.gk === gkAtual() ? a : null; }
function recProgresso(a) {
  const areas = CLS_AREAS[a.cls] || [], fim = addDays(a.ini, PRAZO_REC - 1); let n = 0;
  db.itens.filter(h => h.tipo === 'habito' && areas.includes(h.area)).forEach(h => { for (let d = a.ini; d <= fim && d <= hoje(); d = addDays(d, 1)) if (db.log[d] && db.log[d][h.id]) n++; });
  return { n, meta: metaForma(a.forma), fim, resta: Math.max(0, diffDays(hoje(), fim) + 1) };
}
function iniciarRecup(i) {
  if (!premium()) return premiumTela('troca');
  db.recup = db.recup || { feitos: [] };
  db.recup.ativo = { gk: gkAtual(), cls: db.perfil.classe, forma: i, ini: hoje() };
  save(); closeModal(); render();
  const nm = CLS_AREAS[db.perfil.classe].map(a => AREAS[a].attr).join(' ou ');
  toast('⚔️', `Desafio iniciado: ${metaForma(i)} hábitos de ${nm} em até ${PRAZO_REC} dias.`);
}
function checarRecup(silent) {
  const a = db.recup && db.recup.ativo; if (!a) return;
  const p = recProgresso(a);
  if (p.n >= p.meta) {
    db.recup.feitos.push({ gk: a.gk, forma: a.forma, data: hoje() }); db.recup.ativo = null; save();
    if (!silent) setTimeout(() => { toast('🖼️', `Forma recuperada: <b>${esc(AV.tierInfo(a.cls, a.forma).n)}</b>. Já está na sua coleção.`, 'ach-t'); snd('ach'); }, 600);
  } else if (hoje() > p.fim) {
    a.ini = hoje(); save();
    if (!silent) setTimeout(() => toast('⏳', 'O prazo do desafio de forma acabou. Ele recomeçou hoje, sem penalidade.'), 600);
  }
}
function comprarForma(ev, i) {
  if (!premium()) return premiumTela('troca');
  const c = PRECO_FORMA[i], tf = AV.tierInfo(db.perfil.classe, i);
  if (S.gold < c) return toast('🪙', `Faltam ${fmtN(c - S.gold)} de ouro para esta forma.`);
  ask(`Liberar a forma <b>${esc(tf.n)}</b> (${RACAS[db.perfil.raca].n} ${CLASSES[db.perfil.classe].n}) por 🪙 ${fmtN(c)}?`, () => {
    act(null, () => db.compras.push({ tipo: 'forma', rid: 'forma', nome: `Forma ${tf.n}`, ic: '🖼️', custo: c, data: hoje(), gk: gkAtual(), forma: i }));
    snd('coin'); toast('🖼️', `<b>${esc(tf.n)}</b> entrou na sua coleção.`); if ($('modal')) galeria(db.perfil.raca);
  }, 'Liberar');
}
function recupCard(curto) {
  const f = faltantes(), a = recAtivo();
  if (!f.length && !a) return '';
  const nmA = CLS_AREAS[db.perfil.classe].map(x => AREAS[x].attr).join(' ou ');
  if (a) { const p = recProgresso(a), tf = AV.tierInfo(a.cls, a.forma);
    return `<div class="card" style="cursor:pointer" onclick="galeria('${db.perfil.raca}')"><div class="row between"><b>🖼️ Recuperar forma: ${esc(tf.n)}</b><span class="mut small">${p.resta} dia${p.resta === 1 ? '' : 's'}</span></div>
      <div class="mut small" style="margin-top:4px">${p.n}/${p.meta} hábitos de ${nmA}</div><div class="bar" style="margin-top:8px"><i style="width:${Math.min(100, p.n / p.meta * 100)}%;background:var(--gold)"></i></div></div>`; }
  if (curto) return '';
  return `<div class="card row" style="gap:12px;cursor:pointer" onclick="galeria('${db.perfil.raca}')"><div style="font-size:26px">🖼️</div><div style="flex:1"><b>Formas para recuperar: ${f.length}</b><div class="mut small">Formas anteriores do seu ${CLASSES[db.perfil.classe].n} ${RACAS[db.perfil.raca].n}. Conquiste com um desafio de ${nmA} ou com ouro.</div></div><span class="mut">›</span></div>`;
}
let galRaca = null;
function galeria(r) {
  galRaca = r || galRaca || (RACAS[db.perfil.raca] ? db.perfil.raca : 'humano');
  const { g, n } = galeriaInfo(), livre = premium();
  modal(`<h2 class="title">🖼️ Galeria</h2><div class="mut small">${n} de 240 formas reveladas. Cada forma entra na coleção com a raça e a classe em que você a conquistou.</div>
    <div style="margin:12px 0 4px">${RACA_ORD.map(k => { const c = CLS_ORD.reduce((s, x) => s + AV.MIN.filter((_, i) => temForma(g, k + '-' + x, i)).length, 0); return `<span class="pill ${k === galRaca ? 'on' : ''}" onclick="galeria('${k}')">${RACAS[k].ic} ${RACAS[k].n} <span class="mut" style="font-size:10px">${c}/40</span></span>`; }).join('')}</div>
    ${CLS_ORD.map(c => { const meu = galRaca === db.perfil.raca && c === db.perfil.classe; if (!livre && !meu) return `<div class="gal-cls"><b>${CLASSES[c].ic} ${CLASSES[c].n}</b> ${LOCK}</div><div class="gal-it lock" style="aspect-ratio:auto;padding:14px;text-align:center;cursor:pointer" onclick="premiumTela('galeria')"><div class="small">No grátis, a galeria mostra só as formas do seu herói.</div></div>`; const gk = galRaca + '-' + c, nOk = AV.MIN.filter((_, i) => temForma(g, gk, i) && (livre || i <= LIM.forma)).length; return `<div class="gal-cls"><b>${CLASSES[c].ic} ${CLASSES[c].n}</b> <span class="mut small">${nOk}/8</span></div><div class="gal-grid">${AV.MIN.map((mn, i) => { const tf = AV.tierInfo(c, i), src = AV.artOf(galRaca, c, i), ok = temForma(g, gk, i) && (livre || i <= LIM.forma); const rec = !ok && meu && faltantes().includes(i), ra = rec && recAtivo() && recAtivo().forma === i, rp = ra ? recProgresso(recAtivo()) : null, prim = rec && !recAtivo() && faltantes()[0] === i;
          return `<div class="gal-it ${ok ? '' : 'lock'}" ${ok ? `onclick="verForma('${galRaca}','${c}',${i})"` : ''}>${src ? `<img src="${src}" loading="lazy" alt="">` : ''}${ok ? '' : rec ? `<div class="gal-lk gal-rec">${ra ? `⚔️ ${rp.n}/${rp.meta}<br>${rp.resta}d` : `${prim ? `<span class="gal-bt" onclick="event.stopPropagation();iniciarRecup(${i})">⚔️ Desafio</span>` : ''}<span class="gal-bt" onclick="event.stopPropagation();comprarForma(event,${i})">🪙 ${PRECO_FORMA[i]}</span>`}</div>` : `<div class="gal-lk">🔒<br>Nv ${mn}</div>`}<div class="gal-n">${ok ? esc(tf.n) : '???'}</div></div>`; }).join('')}</div>`; }).join('')}
    <button class="btn ghost full" style="margin-top:14px" onclick="closeModal()">Fechar</button>`, true);
}
function verForma(r, c, i) {
  const tf = AV.tierInfo(c, i);
  modal(`<img src="${AV.artOf(r, c, i)}" alt="" style="width:100%;border-radius:16px;display:block">
    <div class="title" style="font-size:22px;font-weight:900;margin-top:12px;text-align:center">${esc(tf.n)}</div>
    <div class="mut small" style="text-align:center">${RACAS[r].ic} ${RACAS[r].n} · ${CLASSES[c].ic} ${CLASSES[c].n} · forma ${i + 1} de 8 · Nv ${tf.min}</div>
    <div class="small" style="text-align:center;margin-top:8px;color:#cbd5e1">${esc(tf.d)}</div>
    <button class="btn ghost full" style="margin-top:16px" onclick="galeria()">← Voltar à galeria</button>`);
}

/* ---------- compartilhar evolução ---------- */
function carregarImg(src) { return new Promise((ok, no) => { const im = new Image(); im.onload = () => ok(im); im.onerror = no; im.src = src; }); }
async function compartilharEvolucao() {
  const p = db.perfil, T = tierN(S.tier);
  toast('📤', 'Preparando a imagem…');
  try {
    await Promise.all(['900 64px Cinzel', '700 40px Inter', '500 30px Inter'].map(f => document.fonts.load(f)));
    const W = 1080, H = 1350, cv = document.createElement('canvas'); cv.width = W; cv.height = H; const x = cv.getContext('2d');
    const bg = x.createRadialGradient(W / 2, 420, 60, W / 2, 520, 900); bg.addColorStop(0, '#3b2486'); bg.addColorStop(.5, '#1a1045'); bg.addColorStop(1, '#07060f');
    x.fillStyle = bg; x.fillRect(0, 0, W, H);
    const gold = (y0, y1) => { const g = x.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, '#fff4c2'); g.addColorStop(.55, '#f7c948'); g.addColorStop(1, '#b07c1c'); return g; };
    x.textAlign = 'center';
    const marca = !premium();
    if (marca) { x.font = '900 46px Cinzel'; x.fillStyle = gold(40, 100); x.fillText('BE YOUR HERO', W / 2, 96); }
    const cur = await carregarImg(AV.artOf(p.raca, p.classe, S.tier));
    const card = (im, cx, cy, w, h, brilho) => {
      x.save(); x.shadowColor = brilho ? 'rgba(247,201,72,.55)' : 'rgba(0,0,0,.6)'; x.shadowBlur = brilho ? 60 : 30;
      x.beginPath(); x.roundRect(cx, cy, w, h, 28); x.fillStyle = '#000'; x.fill(); x.restore();
      x.save(); x.beginPath(); x.roundRect(cx, cy, w, h, 28); x.clip(); x.drawImage(im, cx, cy, w, h); x.restore();
      x.lineWidth = brilho ? 5 : 3; x.strokeStyle = brilho ? '#f7c948' : 'rgba(247,201,72,.4)'; x.beginPath(); x.roundRect(cx, cy, w, h, 28); x.stroke();
    };
    const lab = (t, cx, y) => { x.font = '800 30px Inter'; x.fillStyle = '#fde68a'; x.fillText(t, cx, y); };
    if (S.tier > 0) {
      const ini = await carregarImg(AV.artOf(p.raca, p.classe, 0));
      card(ini, 70, 470, 320, 400, false); lab('NÍVEL 1', 230, 920);
      x.font = '900 90px Inter'; x.fillStyle = '#f7c948'; x.fillText('›', 455, 700);
      card(cur, 510, 170, 520, 650, true); lab(`NÍVEL ${S.lvl}`, 770, 870);
    } else { card(cur, 250, 160, 580, 725, true); lab(`NÍVEL ${S.lvl}`, W / 2, 935); }
    x.font = '900 70px Cinzel'; x.fillStyle = gold(960, 1040); x.fillText(p.nome.slice(0, 22).toUpperCase(), W / 2, 1035);
    x.font = '600 34px Inter'; x.fillStyle = '#ddd6fe'; x.fillText(`${T.n} · ${RACAS[p.raca].n} ${CLASSES[p.classe].n}`, W / 2, 1090);
    const nConq = CONQ.filter(c => db.ui.conq[c.id]).length;
    x.font = '700 32px Inter'; x.fillStyle = '#fff'; x.fillText(`🔥 ${S.maxStreak} dias de sequência   ⚔️ ${S.bossKills} ${S.bossKills === 1 ? 'chefão' : 'chefões'}   🏆 ${nConq} conquistas`, W / 2, 1180);
    if (marca) { x.font = '500 30px Inter'; x.fillStyle = '#a78bfa'; x.fillText('Feito com Be Your Hero · Sua vida é o jogo', W / 2, 1280); }
    const url = cv.toDataURL('image/png');
    const r = await NATIVE.compartilhar(url, 'be-your-hero.png', `Cheguei ao nível ${S.lvl} no Be Your Hero! 🛡️ Minha vida virou um RPG.`);
    if (r === 'baixado') toast('⬇', 'Imagem salva. Agora é só postar.');
  } catch (e) { toast('⚠️', 'Não consegui gerar a imagem agora.'); }
}

/* ---------- personalização (também usada no onboarding) ---------- */
let P = null;
function heroPreview(o) { return AV.render(Object.assign({ race: P.raca || 'humano', cls: P.classe || 'guerreiro', skin: P.pele, hair: P.cabelo, hairColor: P.corCabelo, beard: P.barba, glasses: P.oculos, mood: 'feliz', areas: {}, aura: '#7c5cff', anim: false }, o)); }
function setRaca(k) { P.raca = k; const sk = AV.RACES[k].skins; if (!sk.includes(P.pele)) P.pele = sk[1]; }
function racaPicker(target) {
  return `<label>Raça</label><div class="pick-grid">${Object.entries(RACAS).map(([k, r]) => { const lk = !premium() && k !== 'humano' && k !== (db.perfil && db.perfil.raca); return `<div class="pick ${P.raca === k ? 'on' : ''} ${lk ? 'locked' : ''}" onclick="${lk ? "premiumTela('raca')" : `setRaca('${k}');${target}()`}">${heroPreview({ race: k, tier: 1 })}<b>${r.ic} ${r.n}${lk ? ' 🔒' : ''}</b><div class="pk-d">${r.d}</div><div class="pk-b">${bonusTxt(comboBonus(k, null))}</div></div>`; }).join('')}</div>`;
}
function classePicker(target) {
  return `<label>Classe</label><div class="pick-grid">${Object.entries(CLASSES).map(([k, c]) => `<div class="pick ${P.classe === k ? 'on' : ''}" onclick="P.classe='${k}';${target}()">${heroPreview({ cls: k, tier: 4 })}<b>${c.ic} ${c.n}</b><div class="pk-d">${c.d}</div><div class="pk-b">${bonusTxt(comboBonus(null, k))}</div></div>`).join('')}</div>`;
}
const comboLine = () => `<div class="insight" style="margin-top:12px">Sua combinação: <b>${RACAS[P.raca].ic} ${RACAS[P.raca].n} ${CLASSES[P.classe].n}</b><br>${bonusTxt(comboBonus(P.raca, P.classe))}</div>`;
const precisaEscolha = () => db.perfil && (!RACAS[db.perfil.raca] || !CLASSES[db.perfil.classe]);
function escolhaHeroi() {
  if (!P || !P.__escolha) { P = Object.assign({}, db.perfil, { __escolha: true }); if (!RACAS[P.raca]) P.raca = 'humano'; if (!CLASSES[P.classe]) P.classe = 'guerreiro'; }
  modal(`<h2 class="title">⚔️ Nova era: raça e classe</h2>
    <div class="mut small" style="line-height:1.5">Agora seu herói tem raça e classe. Cada combinação dá mais ou menos XP em cada área da vida, e a classe define as 8 formas de evolução. O bônus vale daqui para a frente.</div>
    <div style="width:170px;height:212px;margin:8px auto 0">${heroPreview({ tier: S ? S.tier : 0, areas: S ? S.areaLv : {} })}</div>
    ${comboLine()}${racaPicker('escolhaHeroi')}${classePicker('escolhaHeroi')}
    <button class="btn gold full" style="margin-top:16px" onclick="salvarEscolha()">Confirmar</button>`, true);
}
function salvarEscolha() { delete P.__escolha; const np = P; closeModal(); act(null, () => { registrarTroca(np); db.perfil = np; }); P = null; toast(RACAS[np.raca].ic, `${RACAS[np.raca].n} ${CLASSES[np.classe].n}: sua nova jornada começa.`); }
function personalizar() { P = Object.assign({}, db.perfil); renderPers(); }
function renderPers() {
  const st = S, livre = premium();
  modal(`<h2 class="title">🎨 Personalizar</h2>
    <div style="width:180px;height:225px;margin:0 auto">${heroPreview({ tier: st.tier, areas: st.areaLv, anim: true })}</div>
    <label>Nome do herói</label><input id="pNome" value="${esc(P.nome)}" oninput="P.nome=this.value">
    ${comboLine()}${livre ? racaPicker('renderPers') + classePicker('renderPers') + '<div class="mut small" style="margin-top:6px">Trocar de raça ou classe vale daqui para a frente: o que você já conquistou não muda.</div>' : `<div class="insight" style="cursor:pointer" onclick="premiumTela('troca')">🔒 No grátis, a classe escolhida no início fica fixa. Trocar de raça ou classe é do <b>Be Your Hero Legend</b>. Toque para ver.</div>`}
    <div class="row" style="margin-top:16px"><button class="btn" style="flex:1" onclick="salvarPers()">Salvar</button><button class="btn ghost" onclick="closeModal()">Cancelar</button></div>`, true);
}
function salvarPers() { if (!P.nome.trim()) return toast('✏️', 'Dê um nome ao herói.'); const np = P; act(null, () => { registrarTroca(np); db.perfil = np; }); closeModal(); }

/* =================== TESOURO (loja) =================== */
function renderLoja() {
  let h = `<div class="card" style="text-align:center;background:linear-gradient(135deg,rgba(251,191,36,.16),rgba(20,29,52,.7))">
    <div style="font-size:44px">🪙</div><div class="title" style="font-size:34px;font-weight:900;color:var(--gold)">${fmtN(S.gold)}</div>
    <div class="mut small">ouro disponível · ${fmtN(S.goldEarned)} ganho no total · ${fmtN(S.spent)} gasto</div>
    <div class="small" style="margin-top:10px;color:#fde68a;line-height:1.5">Hábito leve 1 · médio 2 · épico 4 · missão em dobro<br>Marco 3 · épico concluído 15–45 · dia perfeito 3 · chefão 30</div></div>`;
  const ult = S.escudosUsados.length ? S.escudosUsados[S.escudosUsados.length - 1] : null, cheio = S.escudos >= escudoMax();
  h += `<div class="sec-h"><h2>Escudo de sequência</h2><span class="mut small">${S.escudos}/${escudoMax()}</span></div>
    <div class="reward"><div class="ic">🛡️</div><div style="flex:1;min-width:0"><div style="font-weight:700">${S.escudos ? `${S.escudos} escudo${S.escudos > 1 ? 's' : ''} pronto${S.escudos > 1 ? 's' : ''}` : 'Nenhum escudo'}</div><div class="mut small">Protege suas sequências em 1 dia perdido. Vale também para ontem.${ult ? ` Último uso: ${fmtD(ult).replace(/\.$/, '')}.` : ''}</div><div class="price">🪙 ${ESCUDO.custo}</div></div>
      <button class="btn gold sm" ${S.gold < ESCUDO.custo || (cheio && premium()) ? 'disabled' : ''} onclick="${cheio && !premium() ? "premiumTela('escudo')" : 'comprarEscudo(event)'}">${cheio ? (premium() ? 'Máximo' : '🔒 Legend') : S.gold < ESCUDO.custo ? 'faltam ' + fmtN(ESCUDO.custo - S.gold) : 'Comprar'}</button></div>`;
  h += `<div class="sec-h"><h2>Recompensas</h2><button class="btn ghost sm" onclick="formRec()">+ Nova</button></div>`;
  h += `<div class="mut small" style="margin:0 2px 10px">Defina prêmios reais e só se permita resgatar quando tiver ouro. Toque em ✏️ para mudar o nome, o ícone ou o valor, ou para excluir.</div>`;
  h += db.recompensas.length ? db.recompensas.map(r => `<div class="reward"><div class="ic" onclick="formRec('${r.id}')">${r.ic}</div><div style="flex:1;min-width:0;cursor:pointer" onclick="formRec('${r.id}')"><div style="font-weight:700">${esc(r.nome)}</div><div class="price">🪙 ${fmtN(r.custo)}</div></div>
      <button class="iconbtn" aria-label="Editar recompensa" title="Editar nome e valor" onclick="formRec('${r.id}')">✏️</button>
      ${recTravada(r) ? `<button class="btn ghost sm" onclick="premiumTela('recompensa')">🔒 Legend</button>` : `<button class="btn gold sm" ${S.gold < r.custo ? 'disabled' : ''} onclick="comprar(event,'${r.id}')">${S.gold < r.custo ? 'faltam ' + fmtN(r.custo - S.gold) : 'Resgatar'}</button>`}</div>`).join('') : '<div class="empty">Nenhuma recompensa cadastrada.</div>';
  const hist = db.compras.slice().reverse().slice(0, 12);
  if (hist.length) h += `<div class="sec-h"><h2>Resgates</h2></div><div class="card">${hist.map(c => `<div class="row between" style="padding:6px 0;border-bottom:1px solid var(--line)"><span>${esc(c.ic || '🎁')} ${esc(c.nome)}</span><span class="mut small mono">${fmtD(c.data)} · 🪙 ${fmtN(c.custo)}</span></div>`).join('')}</div>`;
  return h;
}
function comprar(ev, id) {
  const r = db.recompensas.find(x => x.id === id);
  if (recTravada(r)) return premiumTela('recompensa');
  if (S.gold < r.custo) return;
  const x = ev.clientX, y = ev.clientY;
  ask(`Resgatar <b>${esc(r.ic + ' ' + r.nome)}</b> por 🪙 ${fmtN(r.custo)}?`, () => comprarOk(r, x, y), 'Resgatar');
}
function comprarOk(r, x, y) {
  db.compras.push({ rid: r.id, nome: r.nome, ic: r.ic, custo: r.custo, data: hoje() }); save();
  const st = calc(); celebrate(st, false); S = st;
  floatTxt(x, y, `-${r.custo} 🪙`, true); snd('coin'); vib(20);
  toast(r.ic, `Aproveite: <b>${esc(r.nome)}</b>. Você mereceu.`); render();
}
function comprarEscudo(ev) {
  if (S.escudos >= escudoMax()) return premium() ? null : premiumTela('escudo');
  if (S.gold < ESCUDO.custo) return;
  const x = ev.clientX, y = ev.clientY;
  ask(`Comprar <b>🛡️ Escudo de sequência</b> por 🪙 ${ESCUDO.custo}?<br><span class="mut small">Ele é usado sozinho no primeiro dia em que você perder um hábito, e suas sequências continuam. Se ontem você perdeu algum, ele já protege ontem.</span>`, () => {
    const antes = S.escudosUsados.length;
    act(null, () => db.compras.push({ tipo: 'escudo', rid: 'escudo', nome: 'Escudo de sequência', ic: '🛡️', custo: ESCUDO.custo, data: hoje() }));
    floatTxt(x, y, `-${ESCUDO.custo} 🪙`, true); snd('coin');
    if (S.escudosUsados.length === antes) toast('🛡️', 'Escudo pronto. Ele entra em ação no primeiro dia perdido.');
  }, 'Comprar');
}
let R = null;
const EMOJIS = ['🎁', '🍷', '🍰', '📺', '📚', '🎧', '🏖️', '✈️', '🎮', '⛳', '🍣', '💆', '👟', '⌚', '🎬', '🛍️'];
function formRec(id) { if (!id && !premium() && db.recompensas.length >= LIM.recompensa) return premiumTela('recompensa'); R = id ? Object.assign({}, db.recompensas.find(r => r.id === id)) : { id: null, nome: '', custo: 100, ic: '🎁' }; renderRec(); }
function renderRec() {
  modal(`<h2 class="title">${R.id ? 'Editar' : 'Nova'} recompensa</h2>
    <label>Ícone</label><div>${EMOJIS.map(e => `<span class="pill ${R.ic === e ? 'on' : ''}" style="font-size:18px" onclick="R.nome=$('rNome').value;R.custo=+$('rCusto').value;R.ic='${e}';renderRec()">${e}</span>`).join('')}</div>
    <label>Recompensa</label><input id="rNome" value="${esc(R.nome)}" placeholder="Ex.: Jantar especial">
    <label>Custo em ouro</label><input id="rCusto" type="number" min="1" value="${R.custo}">
    <div class="mut small" style="margin-top:6px">Referência: um dia bom rende ~15–25 de ouro.</div>
    <div class="row" style="margin-top:16px"><button class="btn" style="flex:1" onclick="salvarRec()">Salvar</button><button class="btn ghost" onclick="closeModal()">Cancelar</button></div>
    ${R.id ? `<button class="btn danger sm full" style="margin-top:10px" onclick="db.recompensas=db.recompensas.filter(r=>r.id!=='${R.id}');save();closeModal();render()">Excluir recompensa</button>` : ''}`);
}
function salvarRec() {
  R.nome = $('rNome').value.trim(); R.custo = Math.max(1, Math.round(+$('rCusto').value || 0));
  if (!R.nome) return toast('✏️', 'Dê um nome à recompensa.');
  if (R.id) db.recompensas[db.recompensas.findIndex(r => r.id === R.id)] = R; else { R.id = uid(); db.recompensas.push(R); }
  save(); closeModal(); render();
}

/* =================== ANÁLISE =================== */
function aderencia() {
  const T = hoje(), habs = db.itens.filter(i => i.tipo === 'habito');
  const ph = {}, pa = {}, pw = Array(7).fill(0).map(() => ({ s: 0, d: 0 }));
  let s = 0, d = 0, perf = 0, dias = 0;
  for (let i = aPer - 1; i >= 0; i--) {
    const ds = addDays(T, -i), dow = D(ds).getDay();
    let ds_s = 0, ds_d = 0;
    habs.forEach(h => {
      if (!habAtivo(h, ds)) return;
      const ok = !!(db.log[ds] && db.log[ds][h.id]);
      ds_s++; if (ok) ds_d++;
      (ph[h.id] = ph[h.id] || { h, s: 0, d: 0 }).s++; if (ok) ph[h.id].d++;
      (pa[h.area] = pa[h.area] || { s: 0, d: 0 }).s++; if (ok) pa[h.area].d++;
    });
    if (ds_s) { dias++; s += ds_s; d += ds_d; pw[dow].s += ds_s; pw[dow].d += ds_d; if (ds_d === ds_s) perf++; }
  }
  return { s, d, perf, dias, ph: Object.values(ph).map(x => Object.assign(x, { r: x.d / x.s })).sort((a, b) => b.r - a.r || b.s - a.s), pa, pw };
}
function aCor(r) { return r >= .8 ? 'var(--ok)' : r >= .5 ? 'var(--warn)' : 'var(--bad)'; }
function aBar(label, r, extra) {
  return `<div style="margin-bottom:11px"><div class="row between small"><span style="min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${label}</span><b class="mono" style="color:${aCor(r)}">${Math.round(r * 100)}%${extra ? ` <span class="mut" style="font-weight:500">${extra}</span>` : ''}</b></div><div class="bar" style="margin-top:5px;height:7px"><i style="width:${(r * 100).toFixed(1)}%;background:${aCor(r)}"></i></div></div>`;
}
function travaCard(txt, motivo) { return `<div class="card locked" style="cursor:pointer;text-align:center" onclick="premiumTela('${motivo}')"><div style="font-size:24px">🔒</div><div class="small" style="margin-top:6px">${txt}</div><div class="small" style="margin-top:8px;color:var(--gold);font-weight:800">Liberado no Be Your Hero Legend ›</div></div>`; }
function renderAderencia() {
  if (!premium()) aPer = LIM.dias;
  const a = aderencia(), r = a.s ? a.d / a.s : 0;
  let h = `<div class="sec-h"><h2>Aderência</h2><div>${[7, 30, 90].map(p => { const lk = !premium() && p > LIM.dias; return `<span class="pill ${p === aPer ? 'on' : ''}" style="margin:0 0 0 6px" onclick="${lk ? "premiumTela('analise')" : `aPer=${p};render()`}">${p}d${lk ? ' 🔒' : ''}</span>`; }).join('')}</div></div>`;
  if (!a.s) return h + `<div class="card mut small">Sem hábitos programados neste período.</div>`;
  h += `<div class="card"><div class="grid3">
      <div><div style="font-size:11px;color:var(--mut);font-weight:700;text-transform:uppercase;letter-spacing:.8px">Aderência</div><div class="title" style="font-size:30px;font-weight:900;color:${aCor(r)}">${Math.round(r * 100)}%</div></div>
      <div><div style="font-size:11px;color:var(--mut);font-weight:700;text-transform:uppercase;letter-spacing:.8px">Cumpridos</div><div class="mono" style="font-size:20px;font-weight:800;margin-top:6px">${a.d}/${a.s}</div></div>
      <div><div style="font-size:11px;color:var(--mut);font-weight:700;text-transform:uppercase;letter-spacing:.8px">Dias 100%</div><div class="mono" style="font-size:20px;font-weight:800;margin-top:6px">${a.perf}/${a.dias}</div></div>
    </div><div class="mut small" style="margin-top:8px">Últimos ${aPer} dias, incluindo hoje.</div></div>`;
  if (!premium()) return h + travaCard('Aderência de 30 e 90 dias, por dia da semana, por hábito e por área, e seus pontos fortes e fracos.', 'analise');
  const wk = [1, 2, 3, 4, 5, 6, 0].filter(i => a.pw[i].s);
  h += `<div class="card"><div class="mut small" style="margin-bottom:10px;font-weight:700">Por dia da semana</div><div class="bars" style="height:110px;align-items:flex-end">${wk.map(i => { const v = a.pw[i].d / a.pw[i].s; return `<div style="height:${Math.max(3, v * 100)}%;background:${aCor(v)};opacity:.85" title="${DOW[i]}: ${Math.round(v * 100)}%"></div>`; }).join('')}</div>
    <div class="row small mut" style="gap:3px;margin-top:6px">${wk.map(i => `<span style="flex:1;text-align:center">${DOW[i]}<br><b class="mono" style="color:${aCor(a.pw[i].d / a.pw[i].s)}">${Math.round(a.pw[i].d / a.pw[i].s * 100)}%</b></span>`).join('')}</div></div>`;
  const top = a.ph.slice(0, 3), bot = a.ph.length > 3 ? a.ph.slice(-3).reverse() : a.ph.slice().reverse().filter(x => !top.includes(x) || a.ph.length < 2);
  const lin = x => `<div class="row between small" style="padding:6px 0"><span style="min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(x.h.nome)}</span><b class="mono" style="color:${aCor(x.r)}">${Math.round(x.r * 100)}% <span class="mut" style="font-weight:500">(${x.d}/${x.s})</span></b></div>`;
  h += `<div class="card"><b style="color:var(--ok)">✔ Faço bem</b><div style="margin-top:6px">${top.map(lin).join('')}</div>
    ${a.ph.length > 3 ? `<div style="height:1px;background:var(--line);margin:10px 0"></div><b style="color:var(--bad)">✖ Faço mal</b><div style="margin-top:6px">${bot.map(lin).join('')}</div>` : ''}</div>`;
  h += `<div class="card"><div class="mut small" style="margin-bottom:10px;font-weight:700">Por hábito</div>${a.ph.map(x => aBar(`${AREAS[x.h.area].ic} ${esc(x.h.nome)}${x.h.arq ? ' <span class="mut">(arquivado)</span>' : ''}`, x.r, `${x.d}/${x.s}`)).join('')}</div>`;
  h += `<div class="card"><div class="mut small" style="margin-bottom:10px;font-weight:700">Por área</div>${AREA_KEYS.filter(k => a.pa[k]).sort((x, y) => a.pa[y].d / a.pa[y].s - a.pa[x].d / a.pa[x].s).map(k => aBar(`${AREAS[k].ic} ${AREAS[k].nome}`, a.pa[k].d / a.pa[k].s, `${a.pa[k].d}/${a.pa[k].s}`)).join('')}</div>`;
  return h;
}
function renderAnalise() {
  const T = hoje();
  const sumR = (a, b) => { let s = 0; for (let i = a; i < b; i++) s += S.daily[addDays(T, -i)] || 0; return s; };
  const x7 = sumR(0, 7), x7p = sumR(7, 14), x30 = sumR(0, 30);
  const trend = x7p ? Math.round((x7 - x7p) / x7p * 100) : null;
  const kills = S.bosses.filter(b => b.kill).length;
  let h = renderAderencia() + `<div class="sec-h"><h2>Evolução</h2></div><div class="grid2">
    <div class="kpi"><div class="l">XP 7 dias</div><div class="v">${fmtN(x7)}</div><div class="small" style="color:${trend == null ? 'var(--mut)' : trend >= 0 ? 'var(--ok)' : 'var(--bad)'}">${trend == null ? '—' : (trend >= 0 ? '▲ ' : '▼ ') + Math.abs(trend) + '% vs semana anterior'}</div></div>
    <div class="kpi"><div class="l">Média diária (30d)</div><div class="v">${fmtN(x30 / 30)}</div><div class="mut small">XP por dia</div></div>
    <div class="kpi"><div class="l">Maior sequência</div><div class="v">🔥 ${S.maxStreak}</div><div class="mut small">dias seguidos</div></div>
    <div class="kpi"><div class="l">Dias perfeitos</div><div class="v">💎 ${S.perfect}</div><div class="mut small">100% dos hábitos</div></div>
    <div class="kpi"><div class="l">Chefões</div><div class="v">⚔️ ${kills}/${S.bosses.length}</div><div class="mut small">semanas vencidas</div></div>
    <div class="kpi"><div class="l">Concluídos</div><div class="v">${fmtN(S.habDone + S.missDone)}</div><div class="mut small">${S.habDone} hábitos · ${S.missDone} missões</div></div>
  </div>`;
  if (!premium()) return h + `<div class="sec-h"><h2>Histórico</h2>${LOCK}</div>` + travaCard('XP dos últimos 30 dias, consistência de 18 semanas e a Leitura do Oráculo.', 'analise');
  // barras 30 dias
  let bars = '', mx = 1;
  for (let i = 29; i >= 0; i--) mx = Math.max(mx, S.daily[addDays(T, -i)] || 0);
  for (let i = 29; i >= 0; i--) { const v = S.daily[addDays(T, -i)] || 0; bars += `<div class="${i === 0 ? 'today' : ''}" style="height:${Math.max(2, v / mx * 100)}%" title="${fmtD(addDays(T, -i))}: ${v} XP"></div>`; }
  h += `<div class="sec-h"><h2>XP — últimos 30 dias</h2><span class="mut small">máx ${fmtN(mx)}</span></div><div class="card"><div class="bars">${bars}</div></div>`;
  // heatmap 18 semanas
  const end = T, startW = addDays(end, -(D(end).getDay()) - 7 * 17);
  let cells = '';
  for (let ds = startW; ds <= addDays(startW, 18 * 7 - 1); ds = addDays(ds, 1)) {
    const sc = S.sched[ds];
    let bg = 'rgba(255,255,255,.05)';
    if (ds > T) bg = 'transparent';
    else if (sc && sc.sch) { const r = sc.done / sc.sch; bg = r === 0 ? 'rgba(239,68,68,.22)' : `rgba(124,92,255,${(.2 + r * .8).toFixed(2)})`; if (r === 1 && sc.sch >= 3) bg = '#fbbf24'; }
    cells += `<div style="background:${bg}" title="${fmtD(ds)}${sc && sc.sch ? `: ${sc.done}/${sc.sch}` : ''}"></div>`;
  }
  h += `<div class="sec-h"><h2>Consistência — 18 semanas</h2></div><div class="card"><div class="heat">${cells}</div>
    <div class="row small mut" style="margin-top:10px;gap:12px;flex-wrap:wrap"><span><i style="display:inline-block;width:10px;height:10px;border-radius:2px;background:rgba(239,68,68,.35)"></i> nada feito</span><span><i style="display:inline-block;width:10px;height:10px;border-radius:2px;background:rgba(124,92,255,.6)"></i> parcial</span><span><i style="display:inline-block;width:10px;height:10px;border-radius:2px;background:#fbbf24"></i> dia perfeito</span></div></div>`;
  // insights
  h += `<div class="sec-h"><h2>Leitura do Oráculo</h2></div>` + insights().map(t => `<div class="insight">${t}</div>`).join('');
  return h;
}
function insights() {
  const T = hoje(), out = [];
  const a30 = {}; AREA_KEYS.forEach(a => a30[a] = 0);
  for (let i = 0; i < 30; i++) { const da = S.dailyArea[addDays(T, -i)] || {}; AREA_KEYS.forEach(a => a30[a] += da[a] || 0); }
  const ord = AREA_KEYS.slice().sort((a, b) => a30[b] - a30[a]), tot = AREA_KEYS.reduce((s, a) => s + a30[a], 0);
  const usados = diffDays(db.criado || T, T) + 1;
  if (!tot || usados < 7) return [`Ainda é cedo para ler padrões (${usados} ${usados === 1 ? 'dia' : 'dias'} de jornada). Com 7 dias de uso eu aponto seu ponto forte, seu ponto cego e o hábito que precisa de ajuste.`];
  const fo = ord[0], fr = ord[ord.length - 1];
  out.push(`💪 <b>Ponto forte:</b> ${AREAS[fo].ic} ${AREAS[fo].nome} concentrou <b>${Math.round(a30[fo] / tot * 100)}%</b> do seu XP em 30 dias.`);
  if (a30[fr] / tot < .08) out.push(`⚠️ <b>Ponto cego:</b> ${AREAS[fr].ic} ${AREAS[fr].nome} recebeu só <b>${Math.round(a30[fr] / tot * 100)}%</b> da sua energia. Um hábito leve aqui já muda o equilíbrio. <a href="#" onclick="sugArea='${fr}';renderSug();return false" style="color:#a78bfa">Ver sugestões →</a>`);
  // por hábito
  const habs = db.itens.filter(i => i.tipo === 'habito' && !i.arq), taxa = [];
  habs.forEach(hb => { let s = 0, d = 0; for (let i = 1; i <= 30; i++) { const ds = addDays(T, -i); if (habAtivo(hb, ds)) { s++; if (db.log[ds] && db.log[ds][hb.id]) d++; } } if (s >= 3) taxa.push({ hb, r: d / s, s, d }); });
  taxa.sort((a, b) => b.r - a.r);
  if (taxa.length) {
    const b = taxa[0]; out.push(`🏅 <b>Mais consistente:</b> “${esc(b.hb.nome)}” — ${Math.round(b.r * 100)}% de cumprimento (${b.d}/${b.s}).`);
    const w = taxa[taxa.length - 1];
    if (taxa.length > 1 && w.r < .5) out.push(`🔧 <b>Precisa de ajuste:</b> “${esc(w.hb.nome)}” está em ${Math.round(w.r * 100)}%. Reduza a dificuldade ou a frequência — constância vale mais que ambição.`);
  }
  // dia da semana
  const dw = Array(7).fill(0).map(() => ({ s: 0, d: 0 }));
  for (let i = 1; i <= 56; i++) { const ds = addDays(T, -i), sc = S.sched[ds]; if (sc && sc.sch) { const k = D(ds).getDay(); dw[k].s += sc.sch; dw[k].d += sc.done; } }
  const dr = dw.map((x, i) => ({ i, r: x.s ? x.d / x.s : null })).filter(x => x.r != null);
  if (dr.length >= 4) { dr.sort((a, b) => b.r - a.r); out.push(`📅 Seu melhor dia é <b>${DOW[dr[0].i]}</b> (${Math.round(dr[0].r * 100)}%); o mais fraco é <b>${DOW[dr[dr.length - 1].i]}</b> (${Math.round(dr[dr.length - 1].r * 100)}%). Planeje o dia fraco com antecedência.`); }
  if (S.energia < 40) out.push(`🪫 Sua energia está em ${S.energia}%. Hábitos perdidos drenam energia; cumpridos recarregam. Foque nos 2 mais fáceis hoje para virar o jogo.`);
  const nx = S.tier < 7 ? tierN(S.tier + 1) : null;
  if (nx) { const avg = Object.keys(S.daily).length ? (() => { let s = 0; for (let i = 0; i < 14; i++) s += S.daily[addDays(T, -i)] || 0; return s / 14; })() : 0; if (avg > 0) out.push(`🔮 No ritmo atual (~${fmtN(avg)} XP/dia), você vira <b>${nx.n}</b> em cerca de <b>${Math.ceil((need(nx.min) - S.total) / avg)} dias</b>.`); }
  return out;
}

/* =================== MODAL / CONFIG =================== */
function modal(html, keepScroll) {
  let m = $('modal');
  const sc = m && keepScroll ? m.querySelector('.sheet').scrollTop : 0;
  if (!m) { m = document.createElement('div'); m.id = 'modal'; m.className = 'modal'; m.onclick = e => { if (e.target === m) closeModal(); }; document.body.appendChild(m); }
  m.innerHTML = `<div class="sheet">${html}</div>`;
  if (keepScroll) m.querySelector('.sheet').scrollTop = sc;
}
function ask(msg, yes, okTxt = 'Confirmar', danger = false) {
  window.__ask = yes;
  modal(`<h2 class="title">Confirmar</h2><p style="line-height:1.5">${msg}</p><div class="row" style="margin-top:16px"><button class="btn ${danger ? 'danger' : ''}" style="flex:1" onclick="closeModal();window.__ask()">${okTxt}</button><button class="btn ghost" onclick="closeModal()">Cancelar</button></div>`);
}
function closeModal() { const m = $('modal'); if (m) m.remove(); }
async function setLembrete(ativo, hora, quieto) {
  if (ativo && !(await NATIVE.permitir())) { toast('🔕', 'Permita as notificações do Be Your Hero nos ajustes do celular.'); ativo = false; }
  db.ui.lembrete = !!ativo; if (hora) db.ui.lemHora = hora; save(); reagendar(true);
  if (ativo) toast('🔔', `Avisos ligados. Resumo do dia às ${db.ui.lemHora || '20:00'}.`);
  if (!quieto) config();
}
/* Avisos personalizados: agenda os próximos 7 dias e refaz a cada mudança.
   Só avisa o que ainda falta; o que já foi cumprido é cancelado. */
let reagT = null;
function reagendar(ja) {
  if (typeof NATIVE === 'undefined' || !NATIVE.on || !db.perfil) return;
  clearTimeout(reagT); reagT = setTimeout(() => NATIVE.agendar(db.ui.lembrete ? planoAvisos() : []), ja ? 0 : 1500);
}
function quando(ds, hm) { const [h, m] = (hm || '20:00').split(':').map(Number); const d = D(ds); d.setHours(h, m, 0, 0); return d; }
function planoAvisos() {
  const T = hoje(), agora = new Date(), st = S || calc(), L = [];
  const habs = db.itens.filter(i => i.tipo === 'habito' && !i.arq);
  const lem = db.ui.lemHora || '20:00';
  for (let k = 0; k < 7; k++) {
    const ds = addDays(T, k);
    const pend = habs.filter(h => habAtivo(h, ds) && !(db.log[ds] && db.log[ds][h.id]));
    if (!pend.length) continue;
    if (premium()) pend.filter(h => h.hora).forEach(h => {
      const at = quando(ds, h.hora), cur = k === 0 ? (st.streaks[h.id] || {}).cur || 0 : 0;
      if (at > agora) L.push({ at, title: `${AREAS[h.area].ic} ${h.nome}`, body: cur >= 3 ? `🔥 Sequência de ${cur} dias. Não deixe quebrar.` : 'Hora de cumprir. Seu herói agradece.' });
    });
    const at = quando(ds, lem);
    if (at > agora) {
      let body = `Faltam ${pend.length} ${pend.length > 1 ? 'hábitos' : 'hábito'} hoje: ${pend.slice(0, 2).map(h => h.nome).join(', ')}${pend.length > 2 ? '…' : ''}`;
      if (k === 0 && premium()) {
        const fogo = pend.map(h => ({ h, c: (st.streaks[h.id] || {}).cur || 0 })).sort((a, b) => b.c - a.c)[0];
        const b = st.bosses[st.bosses.length - 1];
        if (fogo && fogo.c >= 3) body = `🔥 Sua sequência de ${fogo.c} dias em "${fogo.h.nome}" acaba hoje. ${body}`;
        else if (b && !b.kill && b.dmg / b.hp >= 0.6) body = `⚔️ ${b.boss.n} está com ${Math.max(1, Math.round(100 - b.dmg / b.hp * 100))}% de vida. ${body}`;
      }
      L.push({ at, title: 'Be Your Hero', body });
      // alerta de sequência em risco, mais tarde, se o resumo for cedo
      if (k === 0 && lem < '21:00' && premium()) {
        const fogo = pend.map(h => (st.streaks[h.id] || {}).cur || 0).sort((a, b) => b - a)[0];
        const at2 = quando(ds, '21:30');
        if (fogo >= 3 && at2 > agora) L.push({ at: at2, title: '🔥 Sequência em risco', body: `Sua sequência de ${fogo} dias acaba hoje. Faltam ${pend.length} ${pend.length > 1 ? 'hábitos' : 'hábito'}.` });
      }
    }
  }
  return L.sort((a, b) => a.at - b.at).slice(0, 60).map((n, i) => Object.assign(n, { id: 1000 + i }));
}
async function nativeBoot() {
  if (typeof NATIVE === 'undefined' || !NATIVE.on) return;
  await NATIVE.init();
  if (!db.perfil) {
    const j = await NATIVE.restore();
    if (j) { try { db = Object.assign(DEF(), { migr: null }, JSON.parse(j)); db.ui = Object.assign(DEF().ui, db.ui || {}); migrar(); S = db.perfil ? calc() : null; if (S) celebrate(S, true); OB = null; render(); } catch (e) { } }
  } else NATIVE.persist(JSON.stringify(db));
  reagendar(true);
  conferirPremium();
}
function config() {
  if (typeof NATIVE !== 'undefined' && NATIVE.on) NATIVE.versao().then(v => { const el = $('verApp'); if (v && el) el.textContent = `Be Your Hero · versão ${v.nome} (${v.cod})`; });
  modal(`<h2 class="title">⚙️ Configurações</h2>
    <div class="card prem-cta" style="margin-top:12px" onclick="premiumTela()"><div style="font-size:24px">👑</div><div style="flex:1"><b>Be Your Hero Legend</b><div class="mut small">${premium() && COBRANCA_ATIVA && typeof NATIVE !== 'undefined' && NATIVE.on ? 'Ativo. Obrigado!' : COBRANCA_ATIVA ? 'Ver o que está incluído' : 'Em breve · tudo liberado por enquanto'}</div></div><span class="mut">›</span></div>
    ${COBRANCA_ATIVA ? '' : `<div class="row between"><span class="small">🧪 Ver o app como grátis <span class="mut">(teste)</span></span><span class="pill ${db.ui.verGratis ? 'on' : ''}" onclick="db.ui.verGratis=!db.ui.verGratis;sincronizarTravas();save();S=calc();render();reagendar(true);config()">${db.ui.verGratis ? 'Ligado' : 'Desligado'}</span></div>`}
    <div class="row between" style="margin-top:14px"><span>🔊 Sons</span><span class="pill ${db.ui.som ? 'on' : ''}" onclick="db.ui.som=!db.ui.som;save();config()">${db.ui.som ? 'Ligado' : 'Desligado'}</span></div>
    <div class="row between"><span>📳 Vibração</span><span class="pill ${db.ui.vib ? 'on' : ''}" onclick="db.ui.vib=!db.ui.vib;save();config()">${db.ui.vib ? 'Ligada' : 'Desligada'}</span></div>
    <label>Como o jogo funciona</label>
    <div class="small" style="line-height:1.6;color:#cbd5e1">
      • <b>Hábitos</b>: 10 / 25 / 50 XP (leve/média/épica), multiplicados pela sequência (até 2x).<br>
      • <b>Missões</b>: XP em dobro. <b>Épicos</b>: +40 por marco e 100–300 ao concluir.<br>
      • <b>Dia perfeito</b> (todos os hábitos, mín. 3): +30 XP.<br>
      • <b>Chefão semanal</b>: HP = 70% do XP planejado da semana. Derrotar: +150 XP e +30 ouro.<br>
      • <b>Desafio do dia</b>: XP em dobro, sempre na área mais negligenciada.<br>
      • <b>Energia</b>: +4 por hábito cumprido, −10 por hábito perdido. Define o humor do avatar.<br>
      • <b>Ouro</b>: valor fixo por conquista (hábito leve 1, médio 2, épico 4; missões em dobro; marco 3; épico 15–45; dia perfeito 3; chefão 30). Sequências aumentam o XP, não o ouro.<br>
      • <b>Avanço em %</b>: em missões e épicos, cada avanço libera XP proporcional (até metade do prêmio); concluir paga o prêmio inteiro.<br>
      • <b>Avatar</b>: muda de forma nos níveis 5, 10, 15, 20, 30, 40 e 50.</div>
    ${typeof NATIVE !== 'undefined' && NATIVE.on ? `<label>Avisos</label>
    <div class="mut small" style="margin-bottom:8px;line-height:1.5">Só tocam se faltar algo: resumo do dia, sequência em risco e chefão quase derrotado. Para avisar um hábito num horário próprio, edite o hábito.</div>
    <div class="row between"><span>🔔 Avisar no celular</span><span class="pill ${db.ui.lembrete ? 'on' : ''}" onclick="setLembrete(!db.ui.lembrete)">${db.ui.lembrete ? 'Ligado' : 'Desligado'}</span></div>
    ${db.ui.lembrete ? `<div class="row between"><span class="mut small">Resumo do dia</span><input type="time" id="lemHora" value="${db.ui.lemHora || '20:00'}" style="width:120px" onchange="setLembrete(true,this.value)"></div>` : ''}` : ''}
    <label>Seus dados</label><div class="mut small" style="margin-bottom:8px">Ficam salvos neste aparelho. Só saem se você exportar, ligar a sincronização ou usar a cópia de segurança do próprio aparelho.</div>
    <button class="btn ghost full" style="margin-bottom:8px" onclick="exportar()">⬇ Exportar backup</button>
    <button class="btn ghost full" style="margin-bottom:8px" onclick="$('imp').click()">⬆ Importar backup</button>
    ${db.perfil ? `<button class="btn ghost full" style="margin-bottom:8px" onclick="exportarDados()">📄 Exportar meus dados</button>${syncSecao()}` : ''}
    <button class="btn danger full" style="margin-bottom:8px" onclick="zerarProgresso()">↺ Zerar progresso (mantém herói e itens)</button>
    <button class="btn danger full" onclick="zerar()">Apagar tudo e recomeçar</button>
    <div class="mut small" style="text-align:center;margin-top:14px"><span id="verApp">Be Your Hero 1.0</span> · <a href="https://fineapps.com.br/privacidade-be-your-hero" target="_blank" rel="noopener" style="color:#a78bfa">Política de privacidade</a></div>
    <div class="mut small" style="text-align:center;margin-top:6px">Siga no Instagram: <a href="https://www.instagram.com/beyourhero.official/" target="_blank" rel="noopener" style="color:#a78bfa">@beyourhero.official</a></div>
    <a class="selo-fa" href="https://fineapps.com.br" target="_blank" rel="noopener"><img src="fineapps.svg" alt="">Powered by <b>FineApps Sistemas</b></a>
    <button class="btn ghost full" style="margin-top:14px" onclick="closeModal()">Fechar</button>`);
}
/* =================== EXPORTAÇÃO E SINCRONIZAÇÃO (opcional) =================== */
let sync = null, appVersao = '1.0', syncAviso = '';
function fotoDados() {
  if (!db.perfil) return null;
  const nat = typeof NATIVE !== 'undefined' && NATIVE.on;
  return SYNC.montar(db, calc(), { agora: new Date(), fuso: Intl.DateTimeFormat().resolvedOptions().timeZone, versao: appVersao, plataforma: nat ? window.Capacitor.getPlatform() : 'web' });
}
async function syncBoot() {
  if (typeof NATIVE === 'undefined' || !NATIVE.on) return;
  const v = await NATIVE.versao(); if (v) appVersao = v.nome;
  // se o armazenamento do navegador sumiu, o pareamento volta da cópia nativa
  if (!localStorage.getItem(SYNC.CHAVE)) { const j = await NATIVE.lerPref(SYNC.CHAVE); if (j) try { localStorage.setItem(SYNC.CHAVE, j); } catch (e) { } }
  sync = SYNC.criar({
    ler: () => localStorage.getItem(SYNC.CHAVE),
    guardar: j => { try { localStorage.setItem(SYNC.CHAVE, j); } catch (e) { } NATIVE.gravarPref(SYNC.CHAVE, j); },
    buscar: (u, o) => fetch(u, o), cripto: window.crypto, agora: () => new Date(), foto: fotoDados,
    esperar: (f, ms) => setTimeout(f, ms), cancelar: t => clearTimeout(t),
    mudou: () => { if ($('syncSec')) $('syncSec').outerHTML = syncSecao(); },
  });
  sync.enviar(true);
}
const acordarSync = () => { if (sync) sync.enviar(true); };
window.addEventListener('online', acordarSync);
document.addEventListener('visibilitychange', acordarSync); // ao sair e ao voltar
function syncSecao() {
  if (!sync) return '';
  const e = sync.estado(), erros = { sem_internet: 'Sem conexão. O envio é automático quando a internet voltar.', servidor: 'O serviço não respondeu. O app tenta de novo sozinho.', grande_demais: 'O histórico passou do limite de envio.', codigo_invalido: 'O serviço não reconheceu o código. Ative de novo.', sem_vaga: 'A sincronização está sem vagas no momento. Seus hábitos não foram enviados.', consentimento: 'O texto sobre os seus dados mudou. Nada é enviado até você ler e ligar de novo.' };
  let h = '<div id="syncSec"><label>Sincronizar com outro app</label>';
  if (e && e.apagar.length) h += '<div class="insight">Apagando do servidor. Ainda <b>não confirmado</b>: o app insiste assim que houver internet.</div>';
  else if (e && e.apagado) h += '<div class="insight">✅ Dados sincronizados apagados do servidor.</div>';
  if (e && e.erro) h += `<div class="mut small" style="margin:6px 0">${erros[e.erro]}</div>`;
  if (!e || !e.on) {
    h += `<div class="mut small" style="margin-bottom:8px">Desligado. Nada sai do aparelho.</div><button class="btn ghost full" style="margin-bottom:8px" onclick="syncConsentir()">Ligar sincronização</button>`;
  } else {
    h += `<div class="mut small" style="margin-bottom:8px">Ligada. ${e.ultimo ? 'Último envio: ' + new Date(e.ultimo).toLocaleString('pt-BR') : 'Ainda não enviado.'}</div>
      <button class="btn full" style="margin-bottom:8px" onclick="syncCopiar('reader')">📋 Copiar código de pareamento</button>
      <div class="mut small" style="word-break:break-all;margin-bottom:8px">${esc(e.reader)}</div>
      <div class="mut small" style="margin-bottom:8px">No primeiro uso, cole o código no outro app em até 48 horas. Se ele não ler nesse prazo, o servidor apaga o envio; no aparelho nada se perde, e é só ligar de novo. Depois da primeira leitura, esse prazo não vale mais: para apagar, use "Apagar meus dados sincronizados".</div>
      <button class="btn ghost full" style="margin-bottom:8px" onclick="syncNovoCodigo()">↻ Gerar novo código (o antigo para de valer)</button>
      <button class="btn ghost full" style="margin-bottom:8px" onclick="syncDesligar()">Desligar sincronização</button>`;
  }
  if (e && e.device && !e.apagar.length) h += '<button class="btn danger full" style="margin-bottom:8px" onclick="syncApagar()">Apagar meus dados sincronizados</button>';
  return h + '</div>';
}
// o texto desta tela é o que a pessoa aceita: mudou aqui, mude SYNC.CONSENTIMENTO
function syncConsentir() {
  const caixa = t => `<label class="row" style="gap:10px;align-items:flex-start;margin-top:10px;text-transform:none;letter-spacing:0"><input type="checkbox" class="aceite" style="width:auto;margin-top:3px" onchange="$('btAtivar').disabled=[...document.querySelectorAll('.aceite')].some(x=>!x.checked)"><span class="small" style="line-height:1.5">${t}</span></label>`;
  modal(`<h2 class="title">Sincronizar com outro app</h2>
    <p style="line-height:1.5">É opcional e está desligado. Se você ativar:</p>
    <div class="small" style="line-height:1.7">
      • <b>Sai do aparelho:</b> o nome, o nível, a forma, o XP, o ouro e a sequência do herói; todos os seus hábitos (nome, área, dias e datas), inclusive os arquivados; todas as marcações, desde o início (dia, hora e XP); o fuso horário, a versão do app e o sistema do aparelho.<br>
      • <b>Não sai:</b> diário, humor, anotações, missões, épicos, prêmios e compras.<br>
      • <b>Quem lê:</b> quem tiver o código de pareamento. A FineApps e a Cloudflare, que hospeda o servidor, têm acesso técnico e só o usam para manter o serviço.<br>
      • <b>Por quanto tempo:</b> até você apagar, ou 12 meses depois do último envio. Se o outro app não ler nenhuma vez nas primeiras 48 horas, apagamos tudo do servidor.<br>
      • <b>Para desistir:</b> em Configurações, use "Desligar e apagar do servidor" quando quiser.<br>
      • O outro app segue as regras dele. Apagar aqui não apaga o que ele já copiou.<br>
      <a href="https://fineapps.com.br/privacidade-be-your-hero" target="_blank" rel="noopener" style="color:#a78bfa">Política de privacidade</a></div>
    ${caixa('Tenho 18 anos ou mais.')}
    ${caixa('Meus hábitos podem revelar dados sensíveis, como saúde ou religião. Autorizo o envio deles para sincronizar com o app que eu escolher.')}
    ${caixa('Autorizo que esses dados sejam guardados nos Estados Unidos, em servidor da Cloudflare.')}
    <button class="btn full" id="btAtivar" style="margin-top:16px" onclick="syncAtivar()" disabled>Ativar sincronização</button>
    <button class="btn ghost full" style="margin-top:8px" onclick="config()">Agora não</button>`);
}
function syncDesligar() {
  modal(`<h2 class="title">Desligar sincronização</h2>
    <button class="btn danger full" style="margin-top:8px" onclick="syncApagarConfirmado()">Desligar e apagar do servidor</button>
    <button class="btn ghost full" style="margin-top:14px" onclick="sync.desligar();config()">Só desligar</button>
    <div class="mut small" style="margin-top:8px;line-height:1.5">O que já foi enviado continua no servidor, e o outro app ainda pode ler, até você apagar.</div>
    <button class="btn ghost full" style="margin-top:14px" onclick="config()">Cancelar</button>`);
}
async function syncApagarConfirmado() { const p = sync.apagarDados(); config(); const ok = await p; config(); toast(ok ? '✅' : '⏳', ok ? 'Apagado do servidor.' : 'Ainda não confirmado. O app insiste quando houver internet.'); }
async function syncAtivar() { const p = sync.ativar(); config(); await p; }
async function syncCopiar() {
  try { await navigator.clipboard.writeText(sync.estado().reader); toast('📋', 'Código copiado. Cole no outro app, uma única vez.'); }
  catch (e) { toast('⚠️', 'Não consegui copiar. Toque e segure no código.'); }
}
function syncNovoCodigo() {
  ask('Gerar um código novo? O outro app para de receber até você colar o novo nele.', async () => { const ok = await sync.trocarCodigo(); config(); if (!ok) toast('⚠️', 'Sem conexão: o código não mudou.'); }, 'Gerar novo');
}
function syncApagar() {
  ask('Apagar do servidor tudo o que foi sincronizado e desligar a sincronização? Seus dados no aparelho ficam.', syncApagarConfirmado, 'Apagar', true);
}
async function exportarDados() {
  const texto = JSON.stringify(fotoDados(), null, 2), nome = `be-your-hero-export-${hoje()}.json`;
  try { await NATIVE.compartilharArquivo(nome, texto); } catch (e) { toast('⚠️', 'Não consegui exportar.'); }
}

async function exportar() {
  const data = JSON.stringify(db, null, 2), filename = 'jornada-backup-' + hoje() + '.json';
  // no app instalado o link de download não faz nada: usa a folha de compartilhar
  if (NATIVE.on) { try { await NATIVE.compartilharArquivo(filename, data); } catch (e) { toast('⚠️', 'Não consegui exportar.'); } return; }
  try { const dl = window.claude && claude.use ? await claude.use('downloads') : null; if (dl) { await dl.save({ filename, data }); return; } } catch (e) { return; }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([JSON.stringify(db, null, 2)], { type: 'application/json' }));
  a.download = 'jornada-backup-' + hoje() + '.json'; a.click();
}
function importar(e) {
  const f = e.target.files[0]; if (!f) return;
  const rd = new FileReader();
  rd.onload = () => { try { const j = JSON.parse(rd.result); if (!j.itens || !j.perfil) throw 0; db = Object.assign(DEF(), j); db.ui = Object.assign(DEF().ui, j.ui || {}); save(); S = calc(); celebrate(S, true); closeModal(); render(); toast('✅', 'Backup importado.'); } catch (x) { toast('⚠️', 'Arquivo inválido.'); } };
  rd.readAsText(f); e.target.value = '';
}
/* Zera XP/nível/histórico e recomeça hoje; mantém perfil, itens ativos e recompensas */
function resetProgress() {
  const T = hoje();
  db.criado = T; db.log = {}; db.marcadoEm = {}; db.desafios = {}; db.diario = {}; db.compras = [];
  db.itens = db.itens.filter(i => !i.arq).map(i => { i.criado = T; if (i.feito) i.feito = null; (i.marcos || []).forEach(m => m.feito = null); return i; });
  db.ui = Object.assign(db.ui || {}, { lvl: 1, areaLv: {}, conq: {}, kills: 0 });
}
/* Rotinas trazidas do app Rotinas (cadastradas uma única vez) */
const TODO_DIA = [0, 1, 2, 3, 4, 5, 6], SEG_SEX = [1, 2, 3, 4, 5];
const SEEDS = []; // rotinas pessoais já cadastradas foram removidas da versão pública
function aplicarSeeds() {
  if (!db.perfil) return false;
  db.seeds = db.seeds || [];
  let mudou = false;
  SEEDS.forEach(sd => {
    if (db.seeds.includes(sd.id)) return;
    const nomes = new Set(db.itens.filter(i => !i.arq).map(i => i.nome.toLowerCase()));
    sd.itens.forEach(x => { if (!nomes.has(x.nome.toLowerCase())) db.itens.push({ id: uid(), tipo: 'habito', nome: x.nome, area: x.area, dif: x.dif, dias: x.dias.slice(), criado: hoje(), nota: '' }); });
    db.seeds.push(sd.id); mudou = true;
  });
  if (mudou) save();
  return mudou;
}
function migrar() {
  if (db.migr === MIGR) return false;
  if (db.perfil) resetProgress();
  db.migr = MIGR; save(); return true;
}
function zerarProgresso() { ask('Zerar nível, XP, ouro, conquistas e histórico, e recomeçar hoje? <b>Seu herói, itens e recompensas ficam.</b>', () => { resetProgress(); save(); S = calc(); celebrate(S, true); diaSel = null; view = 'hoje'; render(); toast('⚔️', 'Nova jornada começa hoje.'); }, 'Zerar progresso', true); }
function zerar() { ask('Apagar <b>todo</b> o progresso, itens e conquistas? Isso não pode ser desfeito.', () => { if (sync && sync.estado()) sync.apagarDados(); db = DEF(); save(); S = null; render(); }, 'Apagar tudo', true); }

/* =================== ONBOARDING =================== */
let OB = null;
function obTog(id) {
  if (OB.sel.has(id)) OB.sel.delete(id);
  else {
    const t = { h: 'habito', m: 'missao', e: 'meta' }[SUG.find(x => x.id === id).t];
    const n = [...OB.sel].filter(x => ({ h: 'habito', m: 'missao', e: 'meta' }[SUG.find(z => z.id === x).t]) === t).length;
    if (!premium() && n >= LIM[t]) { toast('🔒', `No grátis: até ${LIM.habito} hábitos, ${LIM.missao} missão e ${LIM.meta} épico.`); return; }
    OB.sel.add(id);
  }
  renderOnboarding();
}
const STARTER = ['s3', 's1', 'm1', 'c1', 'c2', 'f1', 'r1', 'p1', 's2', 'p2', 'c5', 'f4'];
function renderOnboarding() {
  $('app').classList.add('hide'); $('ob').classList.remove('hide');
  if (!OB) { OB = { step: 0, sel: new Set(['s3', 'm1', 'c1', 'r1', 'p1']) }; P = { nome: '', raca: 'humano', classe: 'guerreiro', pele: AV.SKINS[1], cabelo: 'social', corCabelo: AV.HAIRC[4], barba: 'nenhuma', oculos: false }; }
  const prev = (tier, mood) => heroPreview({ tier, mood: mood || 'feliz', anim: true });
  let h = '';
  if (OB.step === 0) {
    h = `<img src="logo.svg" alt="Be Your Hero" style="width:148px;height:148px;display:block;margin:0 auto;filter:drop-shadow(0 0 24px rgba(124,92,255,.55))">
      <div class="wordmark">BE YOUR HERO</div>
      <div style="text-align:center;color:#c4b5fd;font-size:12px;font-weight:700;letter-spacing:5px;margin:4px 0 14px">SUA VIDA É O JOGO</div>
      <p class="mut" style="text-align:center;line-height:1.5">...evolua seu herói rumo à <b>Lenda</b>...</p>
      <label>Como chamamos seu herói?</label><input id="obNome" value="${esc(P.nome)}" placeholder="Seu nome" oninput="P.nome=this.value">
      <button class="btn full" style="margin-top:18px" onclick="if(!P.nome.trim()){toast('✏️','Digite um nome.');return}OB.step=1;renderOnboarding()">Começar →</button>`;
  } else if (OB.step === 1) {
    h = `<div class="mut small" style="text-align:center">Passo 1 de 3</div><h1 class="title" style="text-align:center;font-size:24px;margin:6px 0">Escolha sua raça</h1>
      ${racaPicker('renderOnboarding')}
      <div class="row" style="margin-top:18px"><button class="btn ghost" onclick="OB.step=0;renderOnboarding()">←</button><button class="btn" style="flex:1" onclick="OB.step=2;renderOnboarding()">Continuar →</button></div>`;
  } else if (OB.step === 2) {
    h = `<div class="mut small" style="text-align:center">Passo 2 de 3</div><h1 class="title" style="text-align:center;font-size:24px;margin:6px 0">Escolha sua classe</h1>
      ${classePicker('renderOnboarding')}${comboLine()}
      <div class="mut small" style="margin-top:6px">Dá para trocar depois.</div>
      <div class="row" style="margin-top:18px"><button class="btn ghost" onclick="OB.step=1;renderOnboarding()">←</button><button class="btn" style="flex:1" onclick="OB.step=4;renderOnboarding()">Continuar →</button></div>`;
  } else {
    h = `<div class="mut small" style="text-align:center">Passo 3 de 3</div><h1 class="title" style="text-align:center;font-size:24px;margin:6px 0">Primeiras missões</h1>
      <p class="mut small" style="text-align:center">Comece com 3 a 6. Menos é mais: constância vence ambição.</p>
      ${STARTER.map(id => { const s = SUG.find(x => x.id === id), A = AREAS[s.a], on = OB.sel.has(id); return `<div class="sug" style="cursor:pointer;${on ? 'border-color:var(--acc);background:rgba(124,92,255,.14)' : ''}" onclick="obTog('${id}')"><div class="chk ${on ? 'on' : ''}" style="width:26px;height:26px;min-width:26px;font-size:14px">${on ? '✓' : ''}</div><div style="flex:1"><div class="nm">${esc(s.n)}</div><div class="mut small">${A.ic} ${A.nome} · ${{ h: 'Hábito', m: 'Missão', e: 'Épico' }[s.t]}</div></div></div>`; }).join('')}
      <div class="row" style="margin-top:18px"><button class="btn ghost" onclick="OB.step=2;renderOnboarding()">←</button><button class="btn gold" style="flex:1" onclick="finishOB()">⚔️ Iniciar jornada</button></div>`;
  }
  $('ob').innerHTML = `<div class="ob">${h}</div>`;
  scrollTo(0, 0);
}
function finishOB() {
  const T = hoje();
  db = DEF(); db.criado = T; db.perfil = Object.assign({}, P);
  OB.sel.forEach(id => {
    const s = SUG.find(x => x.id === id);
    const it = { id: uid(), tipo: { h: 'habito', m: 'missao', e: 'meta' }[s.t], nome: s.n, area: s.a, dif: s.d, criado: T, nota: s.why || '' };
    if (s.t === 'h') it.dias = s.dias.slice();
    if (s.t === 'e') it.marcos = s.marcos.map(n => ({ id: uid(), nome: n, feito: null }));
    db.itens.push(it);
  });
  db.recompensas = RECOMP_PADRAO.map(r => Object.assign({ id: uid() }, r));
  save(); S = calc(); celebrate(S, true); OB = null; view = 'hoje';
  render();
  if (typeof NATIVE !== 'undefined' && NATIVE.on) setTimeout(() => setLembrete(true, '20:00', true), 1500);
  setTimeout(() => toast('⚔️', `Bem-vindo ao Be Your Hero, <b>${esc(db.perfil.nome)}</b>. Sua lenda começa agora.`), 300);
}

/* =================== BOOT =================== */
load();
migrar();
aplicarSeeds();
if (db.perfil && sincronizarTravas()) save();
if (db.perfil) { S = calc(); celebrate(S, true); }
render();
cloudInit();
nativeBoot().then(syncBoot);
$('imp').onchange = importar;
// virada do dia com o app aberto
let lastDay = hoje();
setInterval(() => { if (hoje() !== lastDay) { lastDay = hoje(); diaSel = null; S = calc(); render(); } }, 60000);
document.addEventListener('visibilitychange', () => { if (!document.hidden && db.perfil) { S = calc(); celebrate(S, true); render(); reagendar(true); } });
if ('serviceWorker' in navigator && location.protocol.startsWith('http') && !(window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform())) navigator.serviceWorker.register('sw.js').catch(() => { });
