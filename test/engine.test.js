const test = require('node:test');
const assert = require('node:assert');
const E = require('../engine');

function setup(hands, over = {}) {
  const g = E.newGame(hands.map((_, i) => 'p' + i));
  g.turn = 0;
  g.players.forEach((p, i) => { p.hand = [...hands[i]]; });
  return Object.assign(g, over);
}
const lives = g => g.players.map(p => p.life);
const F = [8, 8, 8, 8, 8];

test('準備：石頭總數與各人數公開數', () => {
  for (const [n, rev, pile] of [[2, 12, 10], [3, 6, 11], [4, 0, 12], [5, 0, 7]]) {
    const g = E.newGame(Array.from({ length: n }, (_, i) => 'p' + i));
    assert.equal(g.board.reduce((a, b) => a + b), rev);
    assert.equal(g.pile.length, pile);
    assert.equal(g.secret.length, 4);
  }
});
test('8 種魔法效果', () => {
  const run = (n, start = [6, 6, 6, 6]) => {
    const g = setup([[n, 8], F, F, F]);
    g.players.forEach((p, i) => { p.life = start[i]; });
    assert.equal(E.cast(g, n, () => 2), null);
    return g;
  };
  assert.deepEqual(lives(run(1)), [6, 4, 4, 4]);
  assert.deepEqual(lives(run(2, [3, 6, 6, 6])), [4, 5, 5, 5]);
  assert.deepEqual(lives(run(3, [3, 6, 6, 6])), [5, 6, 6, 6]);
  assert.deepEqual(lives(run(3, [5, 6, 6, 6])), [6, 6, 6, 6]);
  const owl = run(4); assert.equal(owl.players[0].secrets.length, 1); assert.equal(owl.secret.length, 3);
  assert.deepEqual(lives(run(5)), [6, 5, 6, 5]);
  assert.deepEqual(lives(run(6)), [6, 5, 6, 6]); // 左 = 下一位
  assert.deepEqual(lives(run(7)), [6, 6, 6, 5]); // 右 = 上一位
  assert.deepEqual(lives(run(8, [3, 6, 6, 6])), [4, 6, 6, 6]);
});
test('兩人局：閃電暴風雨只扣 1', () => {
  const g = setup([[5, 8], F]); E.cast(g, 5); assert.deepEqual(lives(g), [6, 5]);
});
test('數字只能相同或變大；沒唸過不能停手', () => {
  const g = setup([[3, 5, 5, 8], F]);
  assert.ok(E.stop(g)); E.cast(g, 5); assert.ok(E.cast(g, 3)); assert.equal(E.cast(g, 5), null);
  assert.equal(E.stop(g), null); assert.equal(g.turn, 1); assert.equal(g.players[0].hand.length, 5); assert.equal(g.last, null);
});
test('唸錯扣血並換人，巨龍級的 1 擲骰', () => {
  const g = setup([F, F]); E.cast(g, 7); assert.deepEqual(lives(g), [5, 6]); assert.equal(g.turn, 1); assert.deepEqual(g.players[0].notHave, [7]);
  E.cast(g, 1, () => 3); assert.deepEqual(lives(g), [5, 3]);
});
test('計分：用光石頭', () => {
  const g = setup([[8], F, F]); g.players[0].secrets = [1]; g.players[1].secrets = [2]; E.cast(g, 8);
  assert.deepEqual(g.players.map(p => p.score), [4, 0, 0]); assert.equal(g.result.reason, 'empty');
});
test('計分：打倒別人', () => {
  const g = setup([[6, 8], F, F]); g.players[1].life = 1; g.players[2].secrets = [1]; E.cast(g, 6);
  assert.deepEqual(g.players.map(p => p.score), [3, 0, 2]);
});
test('計分：自己倒下', () => {
  const g = setup([F, F, F]); g.players[0].life = 1; g.players[0].secrets = [3]; E.cast(g, 7);
  assert.deepEqual(g.players.map(p => p.score), [0, 1, 1]);
});
test('同時達標：先比本局得分', () => {
  const g = setup([[6, 8], F, F]); g.players.forEach((p, i) => { p.score = [5, 0, 7][i]; }); g.players[1].life = 1; E.cast(g, 6);
  assert.equal(g.phase, 'gameEnd'); assert.deepEqual(g.result.winners, ['p0']);
});
test('視角不會洩漏自己的手牌、牌堆與別人的秘密石', () => {
  const g = setup([[1, 2, 3, 4, 5], F]); g.players[1].secrets = [7];
  const v = E.viewFor(g, 'p0');
  assert.equal(v.players[0].hand, null); assert.equal(v.players[1].secrets, null); assert.equal(typeof v.pile, 'number'); assert.equal(typeof v.secret, 'number');
});
test('電腦對戰 2000 場都能正常結束，石頭始終 36 顆', () => {
  let casts = 0, hits = 0, rounds = 0; const why = {};
  for (let k = 0; k < 2000; k++) {
    const g = E.newGame(Array.from({ length: 2 + k % 4 }, (_, i) => 'p' + i));
    let steps = 0;
    while (g.phase !== 'gameEnd') {
      assert.ok(++steps < 5000);
      if (g.phase === 'roundEnd') { E.nextRound(g); continue; }
      const id = E.current(g).id, m = E.botMove(E.viewFor(g, id), id);
      assert.equal(m.stop ? E.stop(g) : E.cast(g, m.spell), null);
      if (!m.stop) { casts++; if (g.event.ok) hits++; }
      if (g.phase !== 'turn') { rounds++; why[g.result.reason] = (why[g.result.reason] || 0) + 1; }
      const n = g.board.reduce((a, b) => a + b) + g.pile.length + g.secret.length + g.players.reduce((a, p) => a + p.hand.length + p.secrets.length, 0);
      assert.equal(n, 36);
    }
  }
  console.log('命中率', (hits / casts).toFixed(2), '每場局數', (rounds / 2000).toFixed(1), why);
});

test('每場換座位：同一批人 3 位以上時，左右鄰一定和上一場不同', () => {
  const ring = a => { const i = a.indexOf('a'); return [...a.slice(i), ...a.slice(0, i)].join(); };
  for (const ids of [['a', 'b'], ['a', 'b', 'c'], ['a', 'b', 'c', 'd'], ['a', 'b', 'c', 'd', 'e']]) {
    let prev;
    for (let i = 0; i < 200; i++) {
      const s = E.seatOrder(ids, prev);
      assert.deepStrictEqual([...s].sort(), ids);
      if (prev && ids.length > 2) assert.notStrictEqual(ring(s), ring(prev));
      prev = s;
    }
  }
  assert.strictEqual(E.seatOrder(['a', 'b', 'c'], ['a', 'x']).length, 3);
});
