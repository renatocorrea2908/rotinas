const E = require('./engine.js'), assert = require('assert');
const s = (data, ...it) => ({ data, itens: it.map(([dif, series, feitas]) => ({ dif, series, feitas })) });
// 3 séries dif 2 completas: 24 + 20 = 44; sequência 1 => +1% => 44,44 -> 44
assert.strictEqual(E.calc([s('2026-01-05', [2, 3, 3])]).total, 44);
// treino incompleto não ganha bônus: 2 de 3 séries dif 3 = 24, +1% => 24
assert.strictEqual(E.calc([s('2026-01-05', [3, 3, 2])]).total, 24);
// sequência: até 3 dias de descanso mantêm; 4 quebram
const r = E.calc([s('2026-01-05', [1, 1, 1]), s('2026-01-07', [1, 1, 1]), s('2026-01-08', [1, 1, 1])]);
assert.strictEqual(r.seq, 3); assert.strictEqual(r.maxSeq, 3);
assert.strictEqual(E.calc([s('2026-01-05', [1, 1, 1]), s('2026-01-12', [1, 1, 1])]).seq, 1);
assert.strictEqual(E.calc([s('2026-01-05', [1, 1, 1]), s('2026-01-09', [1, 1, 1])]).seq, 2);
assert.strictEqual(E.calc([s('2026-01-05', [1, 1, 1]), s('2026-01-10', [1, 1, 1])]).seq, 1);
// seg, qua, sex por duas semanas não quebra
assert.strictEqual(E.calc(['05', '07', '09', '12', '14', '16'].map(d => s('2026-01-' + d, [1, 1, 1]))).seq, 6);
// parado há tempo demais: sequência atual zera, a maior fica
const p = E.calc([s('2026-01-05', [1, 1, 1])], '2026-01-10'); assert.strictEqual(p.seq, 0); assert.strictEqual(p.maxSeq, 1);
assert.strictEqual(E.calc([s('2026-01-05', [1, 1, 1])], '2026-01-09').seq, 1);
// sessão vazia não conta
assert.strictEqual(E.calc([s('2026-01-05', [1, 3, 0])]).total, 0);
// níveis e estágios
assert.strictEqual(E.lvlOf(0), 1); assert.strictEqual(E.lvlOf(100), 2); assert.strictEqual(E.lvlOf(299), 2); assert.strictEqual(E.lvlOf(300), 3);
assert.strictEqual(E.tierOf(1), 0); assert.strictEqual(E.tierOf(9), 1); assert.strictEqual(E.tierOf(50), 7);
// teto do bônus de sequência (+30%)
const longa = Array.from({ length: 40 }, (_, i) => s(new Date(Date.UTC(2026, 0, 1 + i)).toISOString().slice(0, 10), [1, 1, 1]));
assert.strictEqual(E.calc(longa).seq, 40);
// teto diário
assert.strictEqual(E.calc([s('2026-01-05', [3, 50, 50])]).total, E.XP_TETO_DIA);
console.log('engine ok');
