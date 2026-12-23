// 笨蛋魔法師 — 規則引擎（不碰網路，方便測試）
const HAND = 5, MAX_LIFE = 6, SECRETS = 4;
const REVEAL = { 2: 12, 3: 6 };
const SPELLS = {
  1: '古代巨龍', 2: '黑暗幽靈', 3: '甜蜜的夢', 4: '貓頭鷹',
  5: '閃電暴風雨', 6: '暴風雪', 7: '火球', 8: '魔法藥水',
};
const rnd = n => Math.floor(Math.random() * n);
const defaultDie = () => 1 + rnd(3);

function shuffle(a) {
  for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

// 每場重新排座位；同一批人至少 3 位時，左右鄰一定和上一場不同
function seatOrder(ids, prev = []) {
  const ring = a => { const i = a.indexOf([...a].sort()[0]); return [...a.slice(i), ...a.slice(0, i)].join(); };
  const seats = shuffle([...ids]);
  if (ids.length > 2) while (ring(seats) === ring(prev)) shuffle(seats);
  return seats;
}

function newGame(ids, target = 8) {
  const g = {
    target, round: 0, seq: 0, turn: rnd(ids.length), phase: 'turn', event: null, result: null, log: [],
    players: ids.map(id => ({ id, score: 0, life: MAX_LIFE, hand: [], secrets: [], notHave: [] })),
  };
  startRound(g);
  return g;
}

function startRound(g) {
  const stones = [];
  for (let v = 1; v <= 8; v++) for (let i = 0; i < v; i++) stones.push(v);
  shuffle(stones);
  g.round++;
  g.board = Array(9).fill(0);
  g.secret = stones.splice(0, SECRETS);
  stones.splice(0, REVEAL[g.players.length] || 0).forEach(v => g.board[v]++);
  g.players.forEach(p => { p.life = MAX_LIFE; p.secrets = []; p.notHave = []; p.hand = stones.splice(0, HAND); });
  g.pile = stones;
  g.last = null;
  g.phase = 'turn';
  g.result = null;
  g.event = { seq: ++g.seq, type: 'round', changes: [] };
}

const current = g => g.players[g.turn];
// 下一位行動的人坐在你左邊，上一位在你右邊
const leftOf = (g, i) => (i + 1) % g.players.length;
const rightOf = (g, i) => (i - 1 + g.players.length) % g.players.length;

function cast(g, n, die = defaultDie) {
  if (g.phase !== 'turn') return '現在不能施法';
  if (!Number.isInteger(n) || n < 1 || n > 8) return '沒有這個魔法';
  if (g.last !== null && n < g.last) return `只能唸 ${g.last} 或更大的數字`;
  const me = current(g);
  const before = g.players.map(p => p.life);
  const at = me.hand.indexOf(n);
  const ev = { seq: ++g.seq, type: 'cast', player: me.id, spell: n, ok: at >= 0, die: null };
  g.event = ev;
  const hurt = (p, d) => { p.life = Math.max(0, p.life - d); };
  const heal = (p, d) => { p.life = Math.min(MAX_LIFE, p.life + d); };
  const others = g.players.filter(p => p !== me);

  if (at < 0) {
    if (n === 1) ev.die = die();
    hurt(me, n === 1 ? ev.die : 1);
    if (!me.notHave.includes(n)) me.notHave.push(n);
  } else {
    me.hand.splice(at, 1);
    g.board[n]++;
    g.last = n;
    if (n === 1) { ev.die = die(); others.forEach(p => hurt(p, ev.die)); }
    if (n === 2) { others.forEach(p => hurt(p, 1)); heal(me, 1); }
    if (n === 3) { ev.die = die(); heal(me, ev.die); }
    if (n === 4 && g.secret.length) me.secrets.push(g.secret.pop());
    if (n === 5) new Set([leftOf(g, g.turn), rightOf(g, g.turn)]).forEach(i => hurt(g.players[i], 1));
    if (n === 6) hurt(g.players[leftOf(g, g.turn)], 1);
    if (n === 7) hurt(g.players[rightOf(g, g.turn)], 1);
    if (n === 8) heal(me, 1);
  }
  ev.changes = g.players.map((p, i) => ({ id: p.id, d: p.life - before[i] })).filter(c => c.d);

  if (!me.hand.length) finishRound(g, 'empty');
  else if (me.life === 0) finishRound(g, 'self');
  else if (others.some(p => p.life === 0)) finishRound(g, 'ko');
  else if (at < 0) endTurn(g);
  return null;
}

function stop(g) {
  if (g.phase !== 'turn') return '現在不能結束回合';
  if (g.last === null) return '至少要唸一次咒語';
  g.event = { seq: ++g.seq, type: 'stop', player: current(g).id, changes: [] };
  endTurn(g);
  return null;
}

function endTurn(g) {
  const me = current(g);
  const drawn = g.pile.splice(0, HAND - me.hand.length);
  if (drawn.length) { me.hand.push(...drawn); shuffle(me.hand); me.notHave = []; }
  g.last = null;
  g.turn = leftOf(g, g.turn);
}

function finishRound(g, reason) {
  const me = current(g);
  if (reason === 'empty') g.players.forEach(p => { if (p !== me) p.life = 0; });
  const gains = {};
  g.players.forEach(p => {
    let base = 0;
    if (p.life > 0) base = p === me && reason !== 'self' ? 3 : 1;
    const bonus = p.life > 0 ? p.secrets.length : 0;
    gains[p.id] = { base, bonus };
    p.score += base + bonus;
  });
  g.result = { reason, by: me.id, gains, winners: null };
  g.phase = 'roundEnd';
  if (g.players.some(p => p.score >= g.target)) {
    const total = p => gains[p.id].base + gains[p.id].bonus;
    let top = g.players.filter(p => p.score >= g.target);
    for (const key of [total, p => p.life]) {
      const best = Math.max(...top.map(key));
      top = top.filter(p => key(p) === best);
    }
    g.result.winners = top.map(p => p.id);
    g.phase = 'gameEnd';
  }
}

function nextRound(g) {
  if (g.phase !== 'roundEnd') return '這一局還沒結束';
  g.turn = leftOf(g, g.turn);
  startRound(g);
  return null;
}

// 某位玩家看不見的石頭各剩幾顆（自己手上 + 牌堆 + 秘密石）
function unseenFor(g, id) {
  const left = Array.from({ length: 9 }, (_, v) => v - g.board[v]);
  g.players.forEach(p => {
    if (p.id !== id) p.hand.forEach(v => left[v]--);
    else p.secrets.forEach(v => left[v]--);
  });
  return left;
}

// 只包含這位玩家有權知道的資訊
function viewFor(g, id) {
  const over = g.phase !== 'turn';
  return {
    round: g.round, target: g.target, phase: g.phase, turn: current(g).id, last: g.last,
    board: g.board, pile: g.pile.length, secret: g.secret.length, event: g.event, result: g.result,
    unseen: unseenFor(g, id),
    players: g.players.map(p => ({
      id: p.id, life: p.life, score: p.score, count: p.hand.length,
      hand: p.id !== id || over ? p.hand : null,
      secretCount: p.secrets.length,
      secrets: p.id === id || over ? p.secrets : null,
      notHave: p.id === id ? p.notHave : null,
    })),
  };
}

// 電腦玩家：只用 viewFor 的資訊算機率，不偷看
function botMove(view, id) {
  const me = view.players.find(p => p.id === id);
  const pool = view.unseen.map((k, v) => (me.notHave.includes(v) ? 0 : k));
  const total = pool.reduce((a, b) => a + b, 0);
  const chance = k => {
    let miss = 1;
    for (let i = 0; i < me.count; i++) miss *= Math.max(0, total - k - i) / Math.max(1, total - i);
    return 1 - miss;
  };
  const healing = Math.min(1, (6 - me.life) / 3);
  const bonus = { 1: 1.2, 2: 0.8, 3: healing, 4: 0.6, 5: 0.6, 6: 0.3, 7: 0.3, 8: healing * 0.5 };
  let best = null;
  for (let v = view.last || 1; v <= 8; v++) {
    const p = chance(pool[v]);
    const cost = (v === 1 ? 2 : 1) * (me.life <= (v === 1 ? 3 : 1) ? 2.5 : 1);
    const value = p * (1 + bonus[v] + (me.count === 1 ? 2 : 0)) - (1 - p) * cost;
    if (!best || value > best.value) best = { value, spell: v };
  }
  if (view.last !== null && best.value < 0.25) return { stop: true };
  return { spell: best.spell };
}

module.exports = { SPELLS, HAND, MAX_LIFE, seatOrder, newGame, startRound, cast, stop, nextRound, viewFor, unseenFor, botMove, current };
