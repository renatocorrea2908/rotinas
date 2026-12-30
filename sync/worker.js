/* Serviço de sincronização do Be Your Hero (Cloudflare Workers + Durable Objects com SQLite).
   Este banco (um só) guarda códigos, vagas e limites; os hábitos de cada conta ficam no objeto dela (dados.js).
   O app grava com o código do aparelho; o leitor só lê, com o código de leitura.
   Regra: nenhum conteúdo de hábito, código ou IP vai para log. Este arquivo não escreve log. */
const CODIGO = { escrita: /^byhw_[A-Za-z0-9_-]{43}$/, leitura: /^byhr_[A-Za-z0-9_-]{43}$/ };
const MAX_FOTO = 4 * 1024 * 1024, MAX_EVENTOS = 128 * 1024, MAX_LOTE = 100, PARTE = 400000;
const LIMITE = { falhas: [20, 600], pareamento: [10, 3600], conta: [600, 3600], leitura: [600, 3600], eventos: [2 * 1024 * 1024, 86400],
  quantidade: [2000, 86400], falhas48: [100, 600], pareamento48: [30, 3600], novas: [100, 86400], fotos: [100, 86400] }; // [quantidade, janela em segundos]; "eventos" conta caracteres
// vagas calculadas contra o total do plano grátis (5 GB somando todos os objetos), 80% de uso,
// e o pior caso por conta (foto de 4 MB + 1 MB de eventos + folga). MAX_CONTAS nunca passa disto
const TETO_CONTAS = Math.floor(0.8 * 5e9 / (6 * 1024 * 1024));
const DIA = 86400, APAGAR_SEM_USO = 365 * DIA, APAGAR_EVENTOS = 90 * DIA, APAGAR_SEM_FOTO = 7 * DIA, APAGAR_SEM_LEITOR = 2 * DIA;
// o banco central é um só e tem 128 MB: poucas fotos de até 4 MB chegando ao mesmo tempo
const FOTOS_JUNTAS = 4;

class Erro extends Error { constructor(status, codigo) { super(codigo); this.status = status; this.codigo = codigo; } }
const agora = () => Math.floor(Date.now() / 1000);
const CABECALHOS = {
  'content-type': 'application/json; charset=utf-8',
  'cache-control': 'no-store',
  'x-content-type-options': 'nosniff',
  // autenticação é por cabeçalho (sem cookie), então liberar a origem não expõe nada
  'access-control-allow-origin': '*',
  'access-control-allow-headers': 'authorization, content-type',
  'access-control-allow-methods': 'GET, POST, PUT, DELETE, OPTIONS',
  'access-control-expose-headers': 'x-received-at',
};
const json = (status, corpo) => new Response(JSON.stringify(corpo), { status, headers: CABECALHOS });

async function resumo(texto) {
  const b = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(texto)));
  return [...b].map(x => x.toString(16).padStart(2, '0')).join('');
}

async function chaveLimite(tipo, quem) {
  const [max, janela] = LIMITE[tipo], bloco = Math.floor(agora() / janela);
  return { chave: await resumo(`${tipo}|${quem}|${bloco}`), max, expira: (bloco + 1) * janela };
}
async function somar(db, tipo, quem, quanto) {
  const l = await chaveLimite(tipo, quem);
  const r = await db.prepare('INSERT INTO limite (chave, n, expira) VALUES (?, ?, ?) ON CONFLICT(chave) DO UPDATE SET n = n + excluded.n RETURNING n').bind(l.chave, quanto, l.expira).first();
  return r.n <= l.max;
}
async function contar(db, tipo, quem) { if (!await somar(db, tipo, quem, 1)) throw new Erro(429, 'muitas_tentativas'); }
async function estourou(db, tipo, quem) {
  const l = await chaveLimite(tipo, quem);
  const r = await db.prepare('SELECT n FROM limite WHERE chave = ?').bind(l.chave).first();
  return !!r && r.n >= l.max;
}

// endereço usado nos limites: nunca o IP em claro. Em IPv6 o bloco /64 conta como um só, e o /48 tem limite somado
async function origem(req, env) {
  if (!env.SEGREDO_IP) throw new Erro(500, 'erro_interno');
  let ip = req.headers.get('cf-connecting-ip') || 'local';
  let rede = ip;
  if (ip.includes(':') && !ip.includes('.')) {
    const [a, b] = ip.toLowerCase().split('::'), ini = a ? a.split(':') : [], fim = b ? b.split(':') : [];
    const g = b === undefined ? ini : ini.concat(Array(Math.max(0, 8 - ini.length - fim.length)).fill('0'), fim);
    const n = g.slice(0, 4).map(x => parseInt(x || '0', 16).toString(16));
    ip = n.join(':'); rede = n.slice(0, 3).join(':');
  }
  const chave = await crypto.subtle.importKey('raw', new TextEncoder().encode(env.SEGREDO_IP), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const marca = async t => [...new Uint8Array(await crypto.subtle.sign('HMAC', chave, new TextEncoder().encode(t)))].map(x => x.toString(16).padStart(2, '0')).join('');
  return { um: await marca(ip), rede: await marca(rede) };
}

// erros de código contam na origem e no bloco /48
async function barrado(db, ip) { if (await estourou(db, 'falhas', ip.um) || await estourou(db, 'falhas48', ip.rede)) throw new Erro(429, 'muitas_tentativas'); }
async function errou(db, ip) { await somar(db, 'falhas48', ip.rede, 1); await contar(db, 'falhas', ip.um); }
function codigoDe(req) { const m = /^Bearer (\S+)$/.exec(req.headers.get('authorization') || ''); return m ? m[1] : ''; }
async function contaDe(db, papel, codigo) {
  if (!CODIGO[papel].test(codigo)) return null;
  return db.prepare(`SELECT id FROM conta WHERE ${papel} = ?`).bind(await resumo(codigo)).first();
}
async function exigir(db, req, papel, ip) {
  await barrado(db, ip);
  const c = await contaDe(db, papel, codigoDe(req));
  if (!c) { await errou(db, ip); throw new Erro(401, 'codigo_invalido'); }
  await contar(db, papel === 'leitura' ? 'leitura' : 'conta', c.id);
  // o prazo de 12 meses conta só pelos envios do app: ler não renova
  if (papel === 'escrita') await db.prepare('UPDATE conta SET visto = ? WHERE id = ? AND visto < ?').bind(agora(), c.id, agora() - 3600).run();
  else await db.prepare('INSERT OR IGNORE INTO lida (conta) VALUES (?)').bind(c.id).run(); // o outro app chegou: a conta segura a vaga
  return c.id;
}

async function lerTexto(req, max) {
  if (+(req.headers.get('content-length') || 0) > max) throw new Erro(413, 'grande_demais');
  const partes = []; let total = 0;
  const r = req.body && req.body.getReader();
  while (r) {
    const { done, value } = await r.read();
    if (done) break;
    total += value.length;
    if (total > max) { await r.cancel(); throw new Erro(413, 'grande_demais'); }
    partes.push(value);
  }
  const tudo = new Uint8Array(total); let i = 0;
  for (const p of partes) { tudo.set(p, i); i += p.length; }
  return new TextDecoder().decode(tudo);
}
async function lerJSON(req, max) {
  const t = await lerTexto(req, max);
  try { const j = JSON.parse(t); if (j && typeof j === 'object') return j; } catch (e) { }
  throw new Erro(400, 'pedido_invalido');
}

async function parear(db, req, env, ip) {
  await barrado(db, ip);
  const escrita = codigoDe(req), { reader_code: leitura, consent_version: versao, consent_id: ato = '' } = await lerJSON(req, 1024);
  const aceitou = typeof versao === 'string' && /^[0-9A-Za-z.-]{1,20}$/.test(versao) && typeof ato === 'string' && ato.length <= 40;
  const aceitar = id => db.prepare('INSERT INTO aceite (conta, versao, ato, em) VALUES (?, ?, ?, ?) ON CONFLICT(conta) DO UPDATE SET versao = excluded.versao, ato = excluded.ato, em = excluded.em WHERE versao <> excluded.versao OR ato <> excluded.ato').bind(id, versao, ato, agora()).run();
  if (!CODIGO.escrita.test(escrita) || !CODIGO.leitura.test(leitura || '')) { await errou(db, ip); throw new Erro(400, 'codigo_invalido'); }
  await contar(db, 'pareamento', ip.um);
  await contar(db, 'pareamento48', ip.rede);
  const he = await resumo(escrita), hl = await resumo(leitura);
  const ja = await db.prepare('SELECT id FROM conta WHERE escrita = ?').bind(he).first();
  if (ja) {
    await db.prepare('UPDATE conta SET leitura = ?, visto = ? WHERE id = ?').bind(hl, agora(), ja.id).run();
    if (aceitou) await aceitar(ja.id);
    return json(200, { ok: true });
  }
  if (!aceitou) throw new Erro(400, 'sem_consentimento'); // conta nova só com consentimento registrado
  await contar(db, 'novas', 'todas');
  // conta e reserva a vaga numa instrução só: pedidos simultâneos não passam do limite
  const nova = await db.prepare('INSERT INTO conta (id, escrita, leitura, criado, visto) SELECT ?, ?, ?, ?, ? WHERE (SELECT COUNT(*) FROM conta) < ? ON CONFLICT(escrita) DO UPDATE SET leitura = excluded.leitura, visto = excluded.visto RETURNING id')
    .bind(crypto.randomUUID(), he, hl, agora(), agora(), Math.min(+(env.MAX_CONTAS || 1), TETO_CONTAS)).first();
  if (!nova) {
    // o mesmo aparelho pode ter ocupado a vaga agora há pouco
    if (await db.prepare('SELECT id FROM conta WHERE escrita = ?').bind(he).first()) return json(200, { ok: true });
    throw new Erro(503, 'sem_vaga');
  }
  await db.prepare('INSERT OR IGNORE INTO movida (conta) VALUES (?)').bind(nova.id).run(); // conta nova não tem o que copiar
  await aceitar(nova.id);
  return json(201, { ok: true });
}

// troca os dois códigos; os antigos deixam de valer na hora e os dados continuam
async function trocar(db, req, ip) {
  await barrado(db, ip);
  const { device_code: e, reader_code: l } = await lerJSON(req, 1024);
  if (!CODIGO.escrita.test(e || '') || !CODIGO.leitura.test(l || '')) throw new Erro(400, 'codigo_invalido');
  const atual = await contaDe(db, 'escrita', codigoDe(req));
  if (!atual) {
    // resposta perdida numa troca anterior: quem já tem o código novo recebe ok
    if (await contaDe(db, 'escrita', e)) return json(200, { ok: true });
    await errou(db, ip); throw new Erro(401, 'codigo_invalido');
  }
  await contar(db, 'conta', atual.id);
  await db.prepare('UPDATE conta SET escrita = ?, leitura = ?, visto = ? WHERE id = ?').bind(await resumo(e), await resumo(l), agora(), atual.id).run();
  return json(200, { ok: true });
}

async function apagar(db, req, env, ip) {
  await barrado(db, ip);
  const codigo = codigoDe(req);
  if (!CODIGO.escrita.test(codigo)) { await errou(db, ip); throw new Erro(401, 'codigo_invalido'); }
  const c = await contaDe(db, 'escrita', codigo);
  if (c) await esquecer(db, env, c.id);
  else await errou(db, ip); // nada guardado com este código
  return json(200, { deleted: true });
}

// apaga os hábitos primeiro: se falhar no meio, a conta continua e o app pede de novo
async function esquecer(db, env, conta) {
  await env.DADOS(conta).apagar();
  await db.batch(['evento', 'foto', 'aceite', 'movida', 'com_foto', 'lida'].map(t => db.prepare(`DELETE FROM ${t} WHERE conta = ?`).bind(conta))
    .concat(db.prepare('DELETE FROM conta WHERE id = ?').bind(conta)));
}

// o banco da conta. Conta criada antes do objeto próprio: copia tudo para lá e só então apaga daqui
async function daConta(db, env, conta) {
  const d = env.DADOS(conta);
  if (await db.prepare('SELECT conta FROM movida WHERE conta = ?').bind(conta).first()) return d;
  const foto = (await db.prepare('SELECT parte, corpo, recebido FROM foto WHERE conta = ?').bind(conta).all()).results;
  const eventos = (await db.prepare('SELECT seq, event_id, corpo, recebido FROM evento WHERE conta = ? ORDER BY seq').bind(conta).all()).results;
  await d.importar(foto, eventos); // se falhar, nada muda aqui e o próximo pedido tenta de novo
  await db.batch(['DELETE FROM evento WHERE conta = ?', 'DELETE FROM foto WHERE conta = ?', 'INSERT OR IGNORE INTO movida (conta) VALUES (?)',
    'INSERT OR IGNORE INTO com_foto (conta) VALUES (?)', 'INSERT OR IGNORE INTO lida (conta) VALUES (?)'].map(q => db.prepare(q).bind(conta))); // conta antiga não cai nos prazos de conta nova
  return d;
}

async function receberEventos(db, req, env, conta) {
  const { events } = await lerJSON(req, MAX_EVENTOS);
  if (!Array.isArray(events) || events.length > MAX_LOTE || !events.every(v => v && typeof v.event_id === 'string' && v.event_id.length <= 64 && typeof v.type === 'string')) throw new Erro(400, 'pedido_invalido');
  if (!events.length) return json(200, { ok: true });
  const corpos = events.map(v => JSON.stringify(v));
  // passou do teto do dia: responde ok sem guardar, para não segurar a foto na fila do app
  if (!await somar(db, 'quantidade', conta, events.length) || !await somar(db, 'eventos', conta, corpos.reduce((s, c) => s + c.length, 0))) return json(200, { ok: true, stored: false });
  await (await daConta(db, env, conta)).gravarEventos(events.map((v, i) => [v.event_id, corpos[i]]), agora());
  return json(200, { ok: true });
}

async function receberFoto(db, req, env, conta) {
  // cada foto gravada gasta linhas da cota do dia, que é de todos
  await contar(db, 'fotos', conta);
  if (env.fotosAgora >= FOTOS_JUNTAS) throw new Erro(503, 'ocupado'); // o app tenta de novo
  env.fotosAgora = (env.fotosAgora || 0) + 1;
  try { return await guardarFoto(db, req, env, conta); }
  finally { env.fotosAgora--; }
}

async function guardarFoto(db, req, env, conta) {
  const t = await lerTexto(req, MAX_FOTO);
  // o corpo não é interpretado aqui (limite de CPU do plano grátis); quem lê é o leitor
  if (!t.startsWith('{"schema":"be-your-hero/export"') || !t.endsWith('}')) throw new Erro(400, 'pedido_invalido');
  const partes = [];
  for (let i = 0; i < t.length;) {
    let f = Math.min(i + PARTE, t.length);
    const u = t.charCodeAt(f - 1); if (f < t.length && u >= 0xd800 && u <= 0xdbff) f--; // não corta um emoji ao meio
    partes.push(t.slice(i, f)); i = f;
  }
  await (await daConta(db, env, conta)).gravarFoto(partes, agora());
  await db.prepare('INSERT OR IGNORE INTO com_foto (conta) SELECT id FROM conta WHERE id = ?').bind(conta).run();
  return json(200, { ok: true });
}

async function entregarFoto(db, env, conta) {
  const results = await (await daConta(db, env, conta)).lerFoto();
  if (!results.length) return json(404, { error: 'sem_dados' });
  return new Response(results.map(r => r.corpo).join(''), { headers: Object.assign({ 'x-received-at': new Date(results[0].recebido * 1000).toISOString() }, CABECALHOS) });
}

async function entregarEventos(db, env, url, conta) {
  const depois = Math.max(0, parseInt(url.searchParams.get('after') || '0', 10) || 0);
  const results = await (await daConta(db, env, conta)).lerEventos(depois);
  return json(200, { events: results.map(r => JSON.parse(r.corpo)), next_after: results.length ? results[results.length - 1].seq : depois, has_more: results.length === 500 });
}

async function rotear(req, env) {
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: CABECALHOS });
  const url = new URL(req.url), rota = `${req.method} ${url.pathname}`, db = env.DB;
  const ip = await origem(req, env);
  if (rota === 'POST /v1/pair') return parear(db, req, env, ip);
  if (rota === 'POST /v1/rotate') return trocar(db, req, ip);
  if (rota === 'DELETE /v1/data') return apagar(db, req, env, ip);
  if (rota === 'POST /v1/events') return receberEventos(db, req, env, await exigir(db, req, 'escrita', ip));
  if (rota === 'PUT /v1/snapshot') return receberFoto(db, req, env, await exigir(db, req, 'escrita', ip));
  if (rota === 'GET /v1/snapshot') return entregarFoto(db, env, await exigir(db, req, 'leitura', ip));
  if (rota === 'GET /v1/events') return entregarEventos(db, env, url, await exigir(db, req, 'leitura', ip));
  return json(404, { error: 'rota_desconhecida' });
}

async function limpar(env) {
  const db = env.DB, t = agora();
  // poucas por vez (há um teto de chamadas entre objetos por execução); roda de hora em hora
  // sem envio há 1 ano; ou conta nova que o outro app não leu em 48 h, ou que não mandou foto em 7 dias (vaga presa à toa).
  // Conta ainda não copiada do banco central não entra nos prazos de conta nova
  const { results } = await db.prepare('SELECT id FROM conta WHERE visto < ? OR (id IN (SELECT conta FROM movida) AND ((criado < ? AND id NOT IN (SELECT conta FROM lida)) OR (criado < ? AND id NOT IN (SELECT conta FROM com_foto)))) LIMIT 40')
    .bind(t - APAGAR_SEM_USO, t - APAGAR_SEM_LEITOR, t - APAGAR_SEM_FOTO).all();
  for (const c of results) await esquecer(db, env, c.id);
  await db.batch([
    db.prepare('DELETE FROM evento WHERE recebido < ? OR conta NOT IN (SELECT id FROM conta)').bind(t - APAGAR_EVENTOS),
    db.prepare('DELETE FROM foto WHERE conta NOT IN (SELECT id FROM conta)'),
    // um pedido em voo durante o apagar pode deixar linha só com o id: sai aqui
    ...['movida', 'com_foto', 'lida', 'aceite'].map(x => db.prepare(`DELETE FROM ${x} WHERE conta NOT IN (SELECT id FROM conta)`)),
    db.prepare('DELETE FROM limite WHERE expira < ?').bind(t),
  ]);
}

export default {
  async fetch(req, env) {
    try { return await rotear(req, env); }
    catch (e) { return e instanceof Erro ? json(e.status, { error: e.codigo }) : json(500, { error: 'erro_interno' }); }
  },
  async scheduled(_evento, env) { await limpar(env); },
};
