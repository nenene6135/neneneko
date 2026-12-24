const test = require('node:test');
const assert = require('node:assert');
const { spawn } = require('node:child_process');
const path = require('node:path');
const WebSocket = require('ws');
const PORT = 3999;

function client(port = PORT) {
  const ws = new WebSocket(`ws://localhost:${port}`);
  const c = { ws, msgs: [], state: null, joined: null };
  ws.on('message', d => { const m = JSON.parse(d); c.msgs.push(m); if (m.t === 'state') c.state = m; if (m.t === 'joined') c.joined = m; });
  c.say = m => ws.send(JSON.stringify(m));
  c.until = async (f, ms = 8000) => { const end = Date.now() + ms; while (!f(c)) { if (Date.now() > end) throw new Error('逾時: ' + f); await new Promise(r => setTimeout(r, 10)); } };
  return new Promise((ok, no) => { ws.on('open', () => ok(c)); ws.on('error', no); });
}

test('房間、權限、重連、代打到整場結束', async t => {
  const srv = spawn(process.execPath, [path.join(__dirname, '../server.js')], { env: { ...process.env, PORT, BOT_MS: '5', AWAY_MS: '50', LOBBY_MS: '80' } });
  t.after(() => srv.kill());
  await new Promise(r => srv.stdout.once('data', r));
  const a = await client(); let b = await client();
  a.say({ t: 'create', name: '甲', avatar: 0 }); await a.until(c => c.state);
  b.say({ t: 'join', code: a.state.code.toLowerCase(), name: '<b>乙', avatar: 99 }); await b.until(c => c.state);
  assert.equal(b.state.players[1].avatar, 0);
  b.say({ t: 'start' }); await b.until(c => c.msgs.some(m => m.t === 'error')); assert.equal(a.state.game, null);
  a.say({ t: 'addBot' }); await a.until(c => c.state.players.length === 3);
  b.say({ t: '__proto__' }); b.ws.send('null'); b.ws.send('{bad');
  a.say({ t: 'start' }); await b.until(c => c.state.game);
  for (const c of [a, b]) for (const m of c.msgs.filter(m => m.t === 'state' && m.game && m.game.phase === 'turn')) {
    assert.equal(m.game.players.find(p => p.id === m.you).hand, null);
    assert.ok(!JSON.stringify(m).includes(c === a ? b.joined.token : a.joined.token));
  }
  // 大頭貼：同步給別人、擋掉不合法內容、不影響牌局狀態
  const pic = 'data:image/jpeg;base64,AAAA';
  const last = c => c.msgs.filter(m => m.t === 'photos').at(-1).map;
  b.say({ t: 'avatar', avatar: 2, photo: pic }); await a.until(c => last(c)[b.joined.id] === pic);
  const errs = b.msgs.filter(m => m.t === 'error').length;
  for (const bad of ['data:image/svg+xml;base64,AAAA', 'x" onerror="alert(1)', 'data:image/png;base64,' + 'A'.repeat(33000)]) b.say({ t: 'avatar', avatar: 2, photo: bad });
  await b.until(c => c.msgs.filter(m => m.t === 'error').length >= errs + 3); assert.equal(last(a)[b.joined.id], pic);
  // 重連保留座位
  const seat = b.joined;
  b.ws.close(); await a.until(c => c.state.players.some(p => !p.online));
  b = await client(); b.say({ t: 'rejoin', code: seat.code, token: seat.token }); await b.until(c => c.state);
  assert.equal(b.state.you, seat.id); assert.equal(last(b)[seat.id], pic);
  // 房主離開：交接房主、座位由電腦接手；乙自己玩到整場結束
  a.say({ t: 'leave' }); await b.until(c => c.state.host === seat.id);
  const end = Date.now() + 20000; let sent = null;
  while (b.state.game.phase !== 'gameEnd') {
    assert.ok(Date.now() < end, '遊戲卡住');
    const s = b.state, g = s.game;
    if (s !== sent) {
      if (g.phase === 'roundEnd') { sent = s; b.say({ t: 'next' }); } else if (g.turn === s.you) { sent = s; b.say(g.last ? { t: 'stop' } : { t: 'cast', spell: 8 }); }
    }
    await new Promise(r => setTimeout(r, 2));
  }
  assert.ok(b.state.game.result.winners.length);
  b.say({ t: 'start' }); await b.until(c => c.state.game.round === 1 && c.state.game.phase === 'turn');
  // 斷線太久由電腦代打時，剩下的人還能繼續（乙離開後房間會關閉）
  b.say({ t: 'leave' }); await b.until(c => c.msgs.some(m => m.t === 'gone'));
  b.ws.close(); a.ws.close();
});

test('踢人、回大廳、重新開始、同名編號、大廳斷線', async t => {
  const port = PORT + 1;
  const srv = spawn(process.execPath, [path.join(__dirname, '../server.js')], { env: { ...process.env, PORT: port, BOT_MS: '100000', AWAY_MS: '100000', LOBBY_MS: '80' } });
  t.after(() => srv.kill());
  await new Promise(r => srv.stdout.once('data', r));
  const [a, b, c] = [await client(port), await client(port), await client(port)];
  a.say({ t: 'create', name: '同名' }); await a.until(x => x.state);
  const code = a.state.code;
  b.say({ t: 'join', code, name: '同名' }); c.say({ t: 'join', code, name: '丙' }); await a.until(x => x.state.players.length === 3);
  assert.ok(a.state.players.some(p => p.name === '同名2'));
  // 大廳踢人後可以再加入
  b.say({ t: 'kick', id: c.joined.id }); await b.until(x => x.msgs.some(m => m.t === 'error')); assert.equal(a.state.players.length, 3);
  a.say({ t: 'kick', id: c.joined.id }); await c.until(x => x.msgs.some(m => m.t === 'gone')); await a.until(x => x.state.players.length === 2);
  c.say({ t: 'join', code, name: '丙' }); await a.until(x => x.state.players.length === 3);
  // 未見張數：只有房主能改、遊戲中不能改、關閉後連資料都不送
  b.say({ t: 'unseen', value: false }); await new Promise(r => setTimeout(r, 40)); assert.equal(a.state.showUnseen, true);
  a.say({ t: 'unseen', value: false }); await b.until(x => x.state.showUnseen === false);
  // 遊戲中踢人：座位由電腦接手，舊憑證失效
  a.say({ t: 'start' }); await c.until(x => x.state.game);
  assert.equal(c.state.game.unseen, null); a.say({ t: 'unseen', value: true }); await new Promise(r => setTimeout(r, 40)); assert.equal(a.state.showUnseen, false);
  const old = c.joined; c.msgs.length = 0;
  a.say({ t: 'kick', id: old.id }); await c.until(x => x.msgs.some(m => m.t === 'gone')); await a.until(x => x.state.players.find(p => p.id === old.id).bot);
  assert.equal(a.state.game.players.length, 3);
  c.msgs.length = 0; c.say({ t: 'rejoin', code, token: old.token }); await c.until(x => x.msgs.some(m => m.t === 'gone'));
  // 換裝置：用同樣的房間代碼和名字回到斷線的座位；在線上的名字、別的名字都不行
  const seatB = b.joined, d = await client(port);
  const refused = async (name, re) => { d.msgs.length = 0; d.say({ t: 'join', code, name }); await d.until(x => x.msgs.some(m => m.t === 'error')); assert.match(d.msgs.find(m => m.t === 'error').msg, re); };
  await refused('同名2', /還在線上/);
  b.ws.close(); await a.until(x => !x.state.players.find(p => p.id === seatB.id).online);
  await refused('路人', /同名2/);
  d.say({ t: 'join', code, name: '同名2' }); await d.until(x => x.state);
  assert.equal(d.state.you, seatB.id); assert.ok(d.state.game); assert.notEqual(d.joined.token, seatB.token);
  const e = await client(port); e.say({ t: 'rejoin', code, token: seatB.token }); await e.until(x => x.msgs.some(m => m.t === 'gone')); e.ws.close();
  // 強制重開、回大廳（代打的座位會移除）
  a.say({ t: 'start', force: true }); await new Promise(r => setTimeout(r, 50)); assert.equal(a.state.game.round, 1);
  a.say({ t: 'lobby' }); await a.until(x => !x.state.game); assert.equal(a.state.players.length, 2);
  d.ws.close(); await a.until(x => x.state.players.length === 1);
  a.ws.close(); c.ws.close();
});
