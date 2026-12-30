/* Exportação e sincronização opcional (desligada por padrão).
   Desligada, este arquivo não faz nenhuma chamada de rede e não grava nada.
   Só lê os dados do jogo: não altera XP, ouro, escudos, chefão nem épicos. */
const SYNC = (() => {
  const URL_PADRAO = 'https://sync.fineapps.com.br';
  const CHAVE = 'byh.sync', MAX_FILA = 2000, LOTE = 100;
  // versão do texto da tela de consentimento. Mudou o texto: troque a data, e o app volta a perguntar
  const CONSENTIMENTO = '2026-12-30.2';

  /* ---------- formato de exportação ---------- */
  // UUID derivado do id interno: o mesmo item gera sempre o mesmo UUID, sem migrar o que já está salvo
  function uuidDe(texto) {
    let h1 = 1779033703, h2 = 3144134277, h3 = 1013904242, h4 = 2773480762;
    for (let i = 0; i < texto.length; i++) {
      const k = texto.charCodeAt(i);
      h1 = h2 ^ Math.imul(h1 ^ k, 597399067); h2 = h3 ^ Math.imul(h2 ^ k, 2869860233);
      h3 = h4 ^ Math.imul(h3 ^ k, 951274213); h4 = h1 ^ Math.imul(h4 ^ k, 2716044179);
    }
    h1 = Math.imul(h3 ^ (h1 >>> 18), 597399067); h2 = Math.imul(h4 ^ (h2 >>> 22), 2869860233);
    h3 = Math.imul(h1 ^ (h3 >>> 17), 951274213); h4 = Math.imul(h2 ^ (h4 >>> 19), 2716044179);
    const x = [h1 ^ h2 ^ h3 ^ h4, h2 ^ h1, h3 ^ h1, h4 ^ h1].map(n => (n >>> 0).toString(16).padStart(8, '0')).join('');
    return `${x.slice(0, 8)}-${x.slice(8, 12)}-5${x.slice(13, 16)}-${(8 + (parseInt(x[16], 16) & 3)).toString(16)}${x.slice(17, 20)}-${x.slice(20)}`;
  }
  const p2 = n => String(n).padStart(2, '0');
  const dia = d => `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`;
  function iso(d) {
    const f = -d.getTimezoneOffset(), a = Math.abs(f);
    return `${dia(d)}T${p2(d.getHours())}:${p2(d.getMinutes())}:${p2(d.getSeconds())}${f < 0 ? '-' : '+'}${p2(Math.floor(a / 60))}:${p2(a % 60)}`;
  }
  const inicioDoDia = s => s ? iso(new Date(s + 'T00:00:00')) : null;
  const idHabito = id => uuidDe('byh:habito:' + id);

  /* db = dados do jogo; S = resultado de calc(); info = { agora, fuso, versao, plataforma } */
  function montar(db, S, info) {
    const habs = db.itens.filter(i => i.tipo === 'habito'), ids = new Set(habs.map(h => h.id));
    const habits = habs.map(h => ({
      id: idHabito(h.id), name: h.nome, category: h.area,
      frequency: h.dias.length === 7 ? { type: 'daily' } : { type: 'weekly', days: h.dias.slice() },
      created_at: inicioDoDia(h.criado), archived_at: inicioDoDia(h.arq),
    }));
    const completions = [];
    Object.keys(db.log).sort().forEach(d => Object.keys(db.log[d]).forEach(id => {
      if (!ids.has(id) || !db.log[d][id]) return;
      completions.push({
        id: uuidDe(`byh:feito:${id}:${d}`), habit_id: idHabito(id), local_date: d,
        completed_at: (db.marcadoEm && db.marcadoEm[`${d}|${id}`]) || null,
        xp_earned: (S.habXP && S.habXP[`${d}|${id}`]) || 0,
      });
    }));
    return {
      schema: 'be-your-hero/export', schema_version: 1, exported_at: iso(info.agora), timezone: info.fuso,
      app_version: info.versao, platform: info.plataforma,
      hero: { name: db.perfil.nome, level: S.lvl, form: S.tier, xp_total: S.total, gold: S.gold, streak_days: S.bestCur },
      habits, completions, missions: [], epics: [],
    };
  }

  /* ---------- diferença entre o que já foi enviado e o estado atual ---------- */
  const marcaHabito = h => JSON.stringify([h.name, h.category, h.frequency, h.created_at]);
  function sombraDe(foto) {
    const h = {}, c = {};
    foto.habits.forEach(x => { h[x.id] = [marcaHabito(x), x.archived_at]; });
    foto.completions.forEach(x => { c[x.id] = [x.habit_id, x.local_date]; });
    return { h, c };
  }
  function diferenca(antes, foto, quando, novoId) {
    const ev = [], agoraSombra = sombraDe(foto);
    const e = (type, dados) => ev.push(Object.assign({ event_id: novoId(), type, occurred_at: quando }, dados));
    foto.habits.forEach(h => {
      const a = antes.h[h.id];
      if (!a) e('habit_created', { habit_id: h.id, habit: h });
      else if (a[0] !== marcaHabito(h) || (a[1] && !h.archived_at)) e('habit_updated', { habit_id: h.id, habit: h });
      if (h.archived_at && !(a && a[1])) e('habit_archived', { habit_id: h.id });
    });
    Object.keys(antes.h).forEach(id => { if (!agoraSombra.h[id]) e('habit_archived', { habit_id: id, deleted: true }); });
    foto.completions.forEach(c => { if (!antes.c[c.id]) e('habit_completed', { habit_id: c.habit_id, completion_id: c.id, local_date: c.local_date, completed_at: c.completed_at }); });
    Object.keys(antes.c).forEach(id => { if (!agoraSombra.c[id]) e('habit_uncompleted', { habit_id: antes.c[id][0], completion_id: id, local_date: antes.c[id][1] }); });
    return { eventos: ev, sombra: agoraSombra };
  }

  /* ---------- códigos ---------- */
  function codigo(prefixo, cripto) {
    const b = cripto.getRandomValues(new Uint8Array(32));
    return prefixo + btoa(String.fromCharCode(...b)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=/g, '');
  }
  function uuid(cripto) {
    const b = cripto.getRandomValues(new Uint8Array(16)); b[6] = b[6] & 15 | 64; b[8] = b[8] & 63 | 128;
    const x = [...b].map(n => n.toString(16).padStart(2, '0')).join('');
    return `${x.slice(0, 8)}-${x.slice(8, 12)}-${x.slice(12, 16)}-${x.slice(16, 20)}-${x.slice(20)}`;
  }

  /* ---------- motor ---------- */
  /* dep: { guardar(texto|null), ler(), buscar (fetch), cripto, agora(), foto() (null = sem herói),
     esperar(fn, ms), cancelar(t), mudou(), url } */
  function criar(dep) {
    const base = dep.url || URL_PADRAO;
    let e = null, correndo = null, de_novo = false, relogio = null, olhar = null;
    try { e = JSON.parse(dep.ler()) || null; } catch (x) { e = null; }

    const gravar = () => { dep.guardar(e ? JSON.stringify(e) : null); if (dep.mudou) dep.mudou(); };
    const limpo = () => ({ on: false, device: null, reader: null, pareado: false, fila: [], sombra: { h: {}, c: {} }, sujo: false, diaFoto: null, falhas: 0, tentarEm: 0, erro: null, ultimo: null, apagar: [] });
    const chamar = async (metodo, caminho, codigoUsado, corpo) => {
      const ctl = typeof AbortController === 'function' ? new AbortController() : null;
      const t = ctl ? setTimeout(() => ctl.abort(), 20000) : null;
      try {
        const r = await dep.buscar(base + caminho, { method: metodo, headers: Object.assign({ authorization: 'Bearer ' + codigoUsado }, corpo ? { 'content-type': 'application/json' } : {}), body: corpo, cache: 'no-store', credentials: 'omit', signal: ctl ? ctl.signal : undefined });
        if (!r.ok) { const x = new Error('http ' + r.status); x.status = r.status; try { x.codigo = (await r.json()).error; } catch (y) { } throw x; }
        return r;
      } finally { if (t) clearTimeout(t); }
    };

    // registra na fila o que mudou desde a última olhada (não usa rede)
    function observar() {
      if (!e || !e.on) return;
      const foto = dep.foto();
      if (!foto) return;
      const d = diferenca(e.sombra, foto, iso(dep.agora()), () => uuid(dep.cripto));
      const hero = JSON.stringify(foto.hero);
      if (!d.eventos.length && hero === e.hero) return;
      e.hero = hero; e.sombra = d.sombra; e.sujo = true;
      e.fila = e.fila.concat(d.eventos);
      // a foto completa é a verdade; se a fila crescer demais sem internet, os eventos antigos saem
      if (e.fila.length > MAX_FILA) e.fila = e.fila.slice(-MAX_FILA);
      gravar();
    }

    function agendar(ms) { if (relogio) dep.cancelar(relogio); relogio = dep.esperar(() => { relogio = null; enviar(); }, ms); }

    // troca de código sem resposta: o servidor pode já estar com o novo. Repetir é seguro
    async function concluirTroca() {
      try {
        if (e.pareado || e.pedido || e.novo.enviada) { e.novo.enviada = true; gravar(); await chamar('POST', '/v1/rotate', e.device, JSON.stringify({ device_code: e.novo.device, reader_code: e.novo.reader })); e.pareado = true; }
      } catch (x) { if (x.status !== 401) throw x; e.pareado = false; delete e.pedido; }
      e.device = e.novo.device; e.reader = e.novo.reader; delete e.novo; e.diaFoto = null; e.erro = null; gravar();
    }

    async function passo() {
      if (e.apagar.length) {
        // um código de cada vez; só sai da lista quando o servidor confirma
        while (e.apagar.length) { await chamar('DELETE', '/v1/data', e.apagar[0]); e.apagar.shift(); gravar(); }
        e.falhas = 0; e.erro = null; e.tentarEm = 0; e.ultimo = iso(dep.agora());
        if (!e.on) e = Object.assign(limpo(), { apagado: e.ultimo });
        gravar();
      }
      if (!e.on) return;
      if (e.novo) await concluirTroca();
      if (!e.pareado || e.registrar) { e.pedido = true; gravar(); await chamar('POST', '/v1/pair', e.device, JSON.stringify({ reader_code: e.reader, consent_version: e.consent, consent_id: e.ato })); if (!e.on) return; e.pareado = true; delete e.registrar; gravar(); }
      while (e.on && e.fila.length) {
        const lote = e.fila.slice(0, LOTE);
        await chamar('POST', '/v1/events', e.device, JSON.stringify({ events: lote }));
        const idos = new Set(lote.map(v => v.event_id));
        e.fila = e.fila.filter(v => !idos.has(v.event_id)); gravar();
      }
      const hoje = dia(dep.agora());
      if (e.on && (e.sujo || e.diaFoto !== hoje)) {
        const foto = dep.foto();
        if (foto) {
          e.sujo = false;
          try { await chamar('PUT', '/v1/snapshot', e.device, JSON.stringify(foto)); }
          catch (x) { e.sujo = true; throw x; }
          e.diaFoto = hoje; e.ultimo = iso(dep.agora()); gravar();
        }
      }
      if (e.falhas || e.erro) { e.falhas = 0; e.erro = null; e.tentarEm = 0; gravar(); }
    }

    // envia o que houver; uma execução por vez; erro vira nova tentativa espaçada
    function enviar(agoraMesmo) {
      // texto de consentimento mudou (ou nunca foi aceito): para de enviar até a pessoa aceitar de novo
      if (e && e.on && e.consent !== CONSENTIMENTO) { e.on = false; e.fila = []; e.sujo = false; e.erro = 'consentimento'; gravar(); }
      if (!e || (!e.on && !e.apagar.length)) return Promise.resolve();
      if (correndo) { de_novo = true; return correndo; }
      if (agoraMesmo) e.tentarEm = 0;
      const falta = e.tentarEm - dep.agora().getTime();
      if (falta > 0) { agendar(falta); return Promise.resolve(); }
      correndo = (async () => {
        try {
          do { de_novo = false; observar(); await passo(); } while (de_novo || (e.on && (e.fila.length || e.sujo) && dep.foto()));
        } catch (x) {
          // sem vaga: nada foi enviado, e o app não fica tentando por conta própria
          if (x.codigo === 'sem_vaga') { e.erro = 'sem_vaga'; e.on = false; e.fila = []; e.sujo = false; }
          else if (x.status === 401) { e.erro = 'codigo_invalido'; e.on = false; e.pareado = false; }
          else {
            e.erro = x.status === 413 ? 'grande_demais' : x.status ? 'servidor' : 'sem_internet';
            e.falhas++;
            const espera = Math.min(30000 * 2 ** (e.falhas - 1), 3600000);
            e.tentarEm = dep.agora().getTime() + espera; agendar(espera);
          }
          gravar();
        } finally { correndo = null; }
      })();
      return correndo;
    }

    return {
      estado: () => e,
      // chamado a cada gravação do jogo: nunca espera rede
      mudou() {
        if (!e || !e.on || e.consent !== CONSENTIMENTO) return;
        if (olhar) dep.cancelar(olhar);
        olhar = dep.esperar(() => { olhar = null; observar(); enviar(); }, 300);
      },
      observar, enviar,
      async ativar() {
        if (correndo) await correndo;
        e = e || limpo();
        if (!e.device) { e.device = codigo('byhw_', dep.cripto); e.reader = codigo('byhr_', dep.cripto); e.pareado = false; }
        if (e.apagar.length) { delete e.novo; e.device = codigo('byhw_', dep.cripto); e.reader = codigo('byhr_', dep.cripto); e.pareado = false; }
        // cada ativação confirmada na tela é um aceite novo, com data própria
        e.consent = CONSENTIMENTO; e.ato = uuid(dep.cripto); e.registrar = true;
        e.on = true; e.erro = null; e.tentarEm = 0; e.falhas = 0; e.diaFoto = null; delete e.apagado;
        // ponto de partida: o histórico vai inteiro na foto, sem virar milhares de eventos
        const foto = dep.foto();
        if (foto) { e.sombra = sombraDe(foto); e.hero = JSON.stringify(foto.hero); e.fila = []; e.sujo = true; }
        gravar(); await enviar(true);
      },
      desligar() {
        if (!e) return;
        e.on = false; e.fila = []; e.sombra = { h: {}, c: {} }; e.sujo = false; e.hero = null; e.erro = null; e.tentarEm = 0;
        if (relogio) dep.cancelar(relogio);
        gravar();
      },
      // para de enviar na hora e apaga no servidor; sem internet, insiste até confirmar
      async apagarDados() {
        if (!e || !e.device) return true;
        // com troca sem resposta, o servidor pode já estar com o código novo: apaga pelos dois
        const alvos = [e.device].concat(e.novo ? [e.novo.device] : []);
        delete e.novo;
        this.desligar();
        e.apagar = [...new Set(e.apagar.concat(alvos))]; gravar();
        if (correndo) await correndo;
        await enviar(true);
        return !e.apagar.length;
      },
      // códigos novos; os antigos deixam de valer no servidor
      async trocarCodigo() {
        if (!e || !e.device) return false;
        if (correndo) await correndo;
        if (!e.novo) { e.novo = { device: codigo('byhw_', dep.cripto), reader: codigo('byhr_', dep.cripto) }; gravar(); }
        try { await concluirTroca(); } catch (x) { return false; }
        await enviar(true);
        return true;
      },
    };
  }

  const api = { uuidDe, iso, montar, sombraDe, diferenca, criar, CHAVE, URL_PADRAO, CONSENTIMENTO };
  return api;
})();
if (typeof module !== 'undefined') module.exports = SYNC;
