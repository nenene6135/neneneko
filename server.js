// 笨蛋魔法師 — 房間與連線
const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { WebSocketServer } = require('ws');
const E = require('./engine');

const PORT = process.env.PORT || 3100;
const BOT_MS = Number(process.env.BOT_MS) || 2400;
const AWAY_MS = Number(process.env.AWAY_MS) || 20000; // 斷線多久後由電腦代打
const EMPTY_ROOM_MS = 10 * 60000;
const PUBLIC = path.join(__dirname, 'public');
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml' };
const LOBBY_MS = Number(process.env.LOBBY_MS) || 60000; // 大廳斷線多久後空出座位
const BOT_NAMES = ['泡泡教授', '藥水學長', '兔耳同學', '星軌助教'];
const BOT_LOOKS = { 泡泡教授: 3, 藥水學長: 7, 兔耳同學: 4, 星軌助教: 9 };
const AVATARS = 10;

const server = http.createServer((req, res) => {
  let p;
  try { p = decodeURIComponent(req.url.split('?')[0]); } catch { res.writeHead(400); return res.end(); }
  const file = path.join(PUBLIC, p === '/' ? 'index.html' : p);
  if (!file.startsWith(PUBLIC + path.sep) || file.includes('\0')) { res.writeHead(403); return res.end(); }
  fs.readFile(file, (err, data) => {
    if (err) { res.writeHead(404); return res.end('Not found'); }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-cache' });
    res.end(data);
  });
});

const wss = new WebSocketServer({ server, maxPayload: 48 * 1024 });
const rooms = new Map();
const send = (ws, m) => { if (ws && ws.readyState === 1) ws.send(JSON.stringify(m)); };
const newToken = () => crypto.randomBytes(18).toString('hex');
const newId = () => crypto.randomBytes(6).toString('hex');

function makeCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
  let c;
  do { c = Array.from({ length: 4 }, () => chars[crypto.randomInt(chars.length)]).join(''); } while (rooms.has(c));
  return c;
}
const cleanName = v => String(v || '').replace(/[\u0000-\u001f\u200b-\u200f\u202a-\u202e]/g, '').trim().slice(0, 10) || '見習魔法師';
const cleanAvatar = v => (Number.isInteger(v) && v >= 0 && v < AVATARS ? v : 0);

// 大頭貼：前端先裁切縮小，這裡只收小張的圖片資料
const PHOTO_RE = /^data:image\/(?:jpeg|png|webp);base64,[A-Za-z0-9+/]+=*$/;
const cleanPhoto = v => (typeof v === 'string' && v.length <= 32000 && PHOTO_RE.test(v) ? v : null);
// 照片只在有人進房或更換時傳送，不跟著每一步牌局重送
function sendPhotos(room) {
  const map = Object.fromEntries(room.players.filter(p => p.photo).map(p => [p.id, p.photo]));
  room.players.forEach(p => send(p.ws, { t: 'photos', map }));
}

// 同名時自動加上編號，避免分不清楚誰是誰
function uniqueName(room, name) {
  let out = name;
  for (let i = 2; room.players.some(p => p.name === out); i++) out = name.slice(0, 9) + i;
  return out;
}

function addPlayer(room, { name, avatar, photo, bot, ws }) {
  const p = { id: newId(), token: bot ? null : newToken(), name, avatar, photo: photo || null, bot: !!bot, ws: ws || null, awayAt: null };
  room.players.push(p);
  return p;
}
// 換裝置或清掉瀏覽器資料時，用同一個名字（或這個瀏覽器記住的憑證）找回斷線中的座位
function awaySeat(room, m) {
  const away = room.players.filter(p => !online(p));
  return away.find(p => typeof m.token === 'string' && p.token === m.token) || away.find(p => p.name === cleanName(m.name));
}
function attach(room, p, ws) {
  if (p.ws && p.ws !== ws) { p.ws.room = null; send(p.ws, { t: 'replaced' }); p.ws.close(); }
  p.ws = ws; p.awayAt = null;
  ws.room = room; ws.pid = p.id;
  clearTimeout(room.emptyTimer);
  send(ws, { t: 'joined', code: room.code, id: p.id, token: p.token });
  sendPhotos(room);
}
const online = p => p.bot || !!p.ws;

function fixHost(room) {
  const h = room.players.find(p => p.id === room.hostId);
  if (h && h.ws) return;
  const next = room.players.find(p => !p.bot && p.ws);
  if (next) room.hostId = next.id;
}

// 關閉「未見張數」時，連資料都不送出去
function viewOf(room, id) {
  if (!room.game) return null;
  const v = E.viewFor(room.game, id);
  return room.showUnseen ? v : { ...v, unseen: null };
}
function broadcast(room) {
  fixHost(room);
  const players = room.players.map(p => ({ id: p.id, name: p.name, avatar: p.avatar, bot: p.bot, online: online(p) }));
  room.players.forEach(p => {
    if (p.ws) send(p.ws, { t: 'state', code: room.code, you: p.id, host: room.hostId, target: room.target, showUnseen: room.showUnseen, players, game: viewOf(room, p.id) });
  });
  schedule(room);
}

// 輪到電腦（或斷線太久的玩家）時自動行動
function schedule(room) {
  clearTimeout(room.timer);
  const g = room.game;
  if (!g || g.phase !== 'turn' || !room.players.some(p => p.ws)) return;
  const p = room.players.find(x => x.id === E.current(g).id);
  if (online(p) && !p.bot) return;
  // 巨龍和幽靈的演出比較長，多等一下再行動
  const big = g.event && g.event.type === 'cast' && g.event.ok && g.event.spell <= 2 ? BOT_MS * 0.55 : 0;
  const wait = p.bot ? BOT_MS + big : Math.max(BOT_MS, p.awayAt + AWAY_MS - Date.now());
  room.timer = setTimeout(() => {
    const m = E.botMove(E.viewFor(g, p.id), p.id);
    if (m.stop) E.stop(g); else E.cast(g, m.spell);
    broadcast(room);
  }, wait);
}

// 遊戲中空出的座位交給電腦，牌局才能繼續；回大廳時再移除
function vacate(room, p) {
  if (room.game) Object.assign(p, { bot: true, sub: true, token: null, photo: null, ws: null });
  else room.players = room.players.filter(x => x !== p);
}

function drop(ws, leaving) {
  const room = ws.room;
  if (!room) return;
  ws.room = null;
  const p = room.players.find(x => x.id === ws.pid);
  if (!p) return;
  p.ws = null; p.awayAt = Date.now();
  if (leaving) vacate(room, p);
  else setTimeout(() => {
    // 所有人都離線時先保留（例如房主切到 LINE 傳連結）
    if (p.ws || room.game || !room.players.includes(p) || !room.players.some(x => x.ws)) return;
    vacate(room, p);
    broadcast(room);
  }, LOBBY_MS).unref();
  if (!room.players.some(x => x.ws)) {
    clearTimeout(room.timer);
    clearTimeout(room.emptyTimer);
    if (!room.players.some(x => !x.bot)) return rooms.delete(room.code);
    room.emptyTimer = setTimeout(() => rooms.delete(room.code), EMPTY_ROOM_MS);
    return;
  }
  if (leaving) sendPhotos(room);
  broadcast(room);
}

const handlers = {
  create(ws, m) {
    if (ws.room) return;
    const room = { code: makeCode(), players: [], hostId: null, target: 8, showUnseen: true, game: null, timer: null, emptyTimer: null };
    rooms.set(room.code, room);
    const p = addPlayer(room, { name: cleanName(m.name), avatar: cleanAvatar(m.avatar), photo: cleanPhoto(m.photo), ws });
    room.hostId = p.id;
    attach(room, p, ws);
    broadcast(room);
  },
  join(ws, m) {
    if (ws.room) return;
    const room = rooms.get(String(m.code || '').toUpperCase());
    if (!room) return '找不到這個房間，請確認代碼';
    const back = awaySeat(room, m);
    if (back) {
      back.token = newToken(); // 換新憑證，舊裝置就不會再把座位搶回去
      attach(room, back, ws);
      return broadcast(room);
    }
    if (room.game) {
      const same = room.players.some(p => p.ws && p.name === cleanName(m.name));
      if (same) return '這個名字目前還在線上；如果你剛斷線，請等一分鐘再試';
      const away = room.players.filter(p => !online(p)).map(p => p.name);
      return away.length ? `遊戲已經開始。要回到原本的座位，請輸入斷線前的名字（${away.join('、')}）` : '這個房間已經開始遊戲了';
    }
    if (room.players.length >= 5) return '房間已經滿了（最多 5 人）';
    attach(room, addPlayer(room, { name: uniqueName(room, cleanName(m.name)), avatar: cleanAvatar(m.avatar), photo: cleanPhoto(m.photo), ws }), ws);
    broadcast(room);
  },
  rejoin(ws, m) {
    if (ws.room) return;
    const room = rooms.get(String(m.code || ''));
    const p = room && typeof m.token === 'string' && room.players.find(x => x.token && x.token === m.token);
    if (!p) return send(ws, { t: 'gone' });
    attach(room, p, ws);
    broadcast(room);
  },
  avatar(ws, m) {
    const p = ws.room && ws.room.players.find(x => x.id === ws.pid);
    if (!p) return;
    const photo = cleanPhoto(m.photo);
    if (m.photo && !photo) return '這張圖片沒辦法使用，換一張試試';
    p.avatar = cleanAvatar(m.avatar); p.photo = photo;
    // 只更新外觀，不重送牌局，免得打斷別人選魔法
    sendPhotos(ws.room);
    ws.room.players.forEach(x => send(x.ws, { t: 'look', id: p.id, avatar: p.avatar }));
  },
  leave(ws) { drop(ws, true); send(ws, { t: 'gone' }); },
  addBot: host((room) => {
    if (room.game) return '遊戲已經開始';
    if (room.players.length >= 5) return '最多 5 人';
    const name = BOT_NAMES.find(n => !room.players.some(p => p.name === n)) || '見習生';
    const used = room.players.map(p => p.avatar);
    const avatar = [BOT_LOOKS[name], 2, 6, 8, 5, 1, 9, 3, 4, 7, 0].find(a => !used.includes(a)) ?? 0;
    addPlayer(room, { name, avatar, bot: true });
  }),
  kick: host((room, m) => {
    const p = room.players.find(x => x.id === m.id);
    if (!p || p.id === room.hostId) return;
    if (room.game && p.bot) return '遊戲中不能移除電腦';
    if (p.ws) { p.ws.room = null; send(p.ws, { t: 'gone', msg: '你已被房主移出房間' }); }
    vacate(room, p);
    sendPhotos(room);
  }),
  target: host((room, m) => { if (!room.game && [5, 8].includes(m.value)) room.target = m.value; }),
  unseen: host((room, m) => { if (!room.game && typeof m.value === 'boolean') room.showUnseen = m.value; }),
  start: host((room, m) => {
    if (room.game && room.game.phase !== 'gameEnd' && !m.force) return;
    if (room.players.length < 2) return '至少要 2 人，可以加入電腦玩家';
    room.seats = E.seatOrder(room.players.map(p => p.id), room.seats);
    room.game = E.newGame(room.seats, room.target);
  }),
  lobby: host((room) => {
    if (!room.game) return;
    room.game = null;
    room.players = room.players.filter(p => !p.sub && online(p));
  }),
  next: host((room) => (room.game ? E.nextRound(room.game) : null)),
  cast: turn((g, m) => E.cast(g, m.spell)),
  stop: turn((g) => E.stop(g)),
};
function host(fn) {
  return (ws, m) => {
    const room = ws.room;
    if (!room) return;
    if (room.hostId !== ws.pid) return '只有房主可以這樣做';
    const err = fn(room, m);
    if (err) return err;
    broadcast(room);
  };
}
function turn(fn) {
  return (ws, m) => {
    const g = ws.room && ws.room.game;
    if (!g) return;
    if (E.current(g).id !== ws.pid) return '還沒輪到你';
    const err = fn(g, m);
    if (err) return err;
    broadcast(ws.room);
  };
}

wss.on('connection', ws => {
  ws.alive = true;
  ws.on('pong', () => { ws.alive = true; });
  ws.on('error', () => {});
  ws.on('message', raw => {
    let m;
    try { m = JSON.parse(raw); } catch { return; }
    if (!m || typeof m !== 'object' || !Object.hasOwn(handlers, m.t)) return;
    const err = handlers[m.t](ws, m);
    if (err) send(ws, { t: 'error', msg: err });
  });
  ws.on('close', () => drop(ws, false));
});
setInterval(() => wss.clients.forEach(ws => {
  if (!ws.alive) return ws.terminate();
  ws.alive = false; ws.ping();
}), 25000).unref();

server.listen(PORT, () => console.log(`笨蛋魔法師 http://localhost:${PORT}`));
