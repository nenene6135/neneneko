const $ = s => document.querySelector(s);
const app = $('#app');
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const store = {
  get(k, s = localStorage) { try { return JSON.parse(s.getItem('mhm.' + k)); } catch { return null; } },
  set(k, v, s = localStorage) { try { v === null ? s.removeItem('mhm.' + k) : s.setItem('mhm.' + k, JSON.stringify(v)); } catch { /* 無痕模式 */ } },
};
let ws, state = null, pick = null, seenSeq = 0, retry = 0, replaced = false;
let me = store.get('me') || { name: '', avatar: 0 };
let session = store.get('session', sessionStorage);
// 音量 0～100；以前關掉音效的人，音效維持關閉。
// 存檔 game-vols 和《午夜金庫》共用，在桌遊櫃裡調一次，兩款都一樣
const vols = { bgm: 60, sfx: store.get('muted') ? 0 : 100 };
try {
  const v = JSON.parse(localStorage.getItem('game-vols')) || store.get('vols') || {};
  for (const k in vols) if (v[k] >= 0 && v[k] <= 100) vols[k] = v[k];
} catch { /* 用預設值 */ }
let myPhoto = store.get('photo');
if (!PHOTO_OK.test(myPhoto || '')) myPhoto = null;
let photos = {};
let codeDraft = (new URLSearchParams(location.search).get('room') || '').toUpperCase().replace(/[^A-Z]/g, '').slice(0, 4);

// ---------- 連線 ----------
function connect() {
  ws = new WebSocket((location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host);
  ws.onopen = () => { retry = 0; document.body.classList.remove('offline'); if (session) tell({ t: 'rejoin', ...session }); };
  ws.onmessage = e => receive(JSON.parse(e.data));
  ws.onclose = () => {
    if (replaced) return;
    document.body.classList.add('offline');
    setTimeout(connect, Math.min(8000, 600 * 2 ** retry++));
  };
}
function tell(m) { if (ws.readyState === 1) ws.send(JSON.stringify(m)); else toast('連線中斷，正在重新連線…'); }
function receive(m) {
  if (m.t === 'joined') {
    session = { code: m.code, token: m.token };
    store.set('session', session, sessionStorage); store.set('session', session);
    seenSeq = 0;
  } else if (m.t === 'gone') {
    session = null; state = null; photos = {}; ['look', 'room', 'ask'].forEach(d => $('#' + d).close());
    store.set('session', null, sessionStorage); store.set('session', null);
    if (m.msg) toast(m.msg);
    render();
  } else if (m.t === 'replaced') { replaced = true; toast('這個座位已在另一個視窗開啟'); } else if (m.t === 'error') toast(m.msg);
  else if (m.t === 'photos') { photos = m.map; if (state) render(); }
  else if (m.t === 'look') { if (state) { info(m.id).avatar = m.avatar; render(); } }
  else if (m.t === 'state') { state = m; pick = null; render(); if ($('#room').open) { if (state.game) drawRoom(); else $('#room').close(); } }
}
let toastTimer;
function toast(s) {
  const t = $('#toast'); t.textContent = s; t.className = 'on';
  clearTimeout(toastTimer); toastTimer = setTimeout(() => { t.className = ''; }, 3200);
}

// ---------- 音效 ----------
const setVols = () => { SFX.volume(vols.sfx / 100); BGM.volume(vols.bgm / 100); };
setVols();
['pointerdown', 'pointerup'].forEach(t => addEventListener(t, SFX.unlock));
addEventListener('pointerup', BGM.unlock);
addEventListener('keydown', BGM.unlock);
addEventListener('pointerdown', () => document.querySelector('.turnBanner')?.remove());
addEventListener('keydown', SFX.unlock);

const showVol = k => { $('#out-' + k).textContent = vols[k] ? vols[k] + '%' : '關'; };
['bgm', 'sfx'].forEach(k => {
  $('#vol-' + k).addEventListener('input', e => { vols[k] = +e.target.value; try { localStorage.setItem('game-vols', JSON.stringify(vols)); } catch { /* 無痕模式 */ } setVols(); showVol(k); });
});
$('#vol-bgm').addEventListener('input', BGM.unlock);
$('#vol-sfx').addEventListener('change', () => SFX.cue('turn'));
$('#sound').addEventListener('close', () => { if (state) render(); });

// ---------- 畫面 ----------
const info = id => state.players.find(p => p.id === id) || { name: '？', avatar: 0 };
const face = (id, mood) => (PHOTO_OK.test(photos[id] || '') ? photoFace(photos[id], mood) : animal(info(id).avatar, mood));
const nm = id => (id === state.you ? '你' : esc(info(id).name));
const stone = (n, cls = '') => `<span class="stone ${cls}" style="--c:${SPELL[n].color}" title="${n} ${SPELL[n].name}"><b>${n}</b>${icon(n)}</span>`;
const back = '<span class="stone back"><b>?</b></span>';
const veiled = `<span class="stone veiled">${icon(4)}<i>?</i></span>`;
// 別人的秘密石：蓋著顯示，局末公開後才翻面
const secretRow = (p, cls) => (p.secretCount ? `<span class="hid ${cls}" role="img" aria-label="秘密石 ${p.secretCount} 顆" title="秘密石 ${p.secretCount} 顆，活到最後每顆 +1 分">${p.secrets ? p.secrets.map(x => stone(x)).join('') : veiled.repeat(p.secretCount)}</span>` : '');
const hearts = n => `<span class="hearts" role="img" aria-label="生命 ${n}/6">${Array.from({ length: 6 }, (_, i) => `<svg class="${i < n ? 'on' : ''}" viewBox="0 0 24 22"><path d="M12 20.5C4 14.5 1.5 11 1.5 7.2 1.5 1.5 9 .2 12 5.5 15 .2 22.5 1.5 22.5 7.2 22.5 11 20 14.5 12 20.5Z"/></svg>`).join('')}</span>`;
const btn = (act, label, cls = '', attr = '') => `<button type="button" data-act="${act}" class="${cls}" ${attr}>${label}</button>`;

function render() {
  const f = document.activeElement, key = f && (f.id || (f.dataset && f.dataset.act + '|' + (f.dataset.v || '')));
  if (!state) app.innerHTML = homeView();
  else if (!state.game) app.innerHTML = lobbyView();
  else app.innerHTML = gameView();
  document.body.dataset.view = !state ? 'home' : state.game ? 'game' : 'lobby';
  document.title = isMyTurn() ? '輪到你了！｜笨蛋魔法師' : '笨蛋魔法師';
  if (key) {
    const again = [...app.querySelectorAll('input,button')].find(x => (x.id || x.dataset.act + '|' + (x.dataset.v || '')) === key && !x.disabled);
    if (again) again.focus({ preventScroll: true });
  }
  if (state && state.game) effects(state.game);
}

function homeView() {
  const old = store.get('session');
  return `<section class="home">
  <div class="hero"><h1 aria-label="笨蛋魔法師">${[...'笨蛋魔法師'].map(c => `<span aria-hidden="true">${c}</span>`).join('')}</h1><p class="lead">你的魔法石，只有你自己看不見。</p>
  <div class="party">${[...LOOKS.keys()].filter(i => usingPhoto() || i !== me.avatar).sort((a, b) => (a * 7 + 4) % 10 - (b * 7 + 4) % 10).slice(0, 4).map(i => `<div class="pal" aria-hidden="true">${animal(i, 'ok', true)}</div>`).join('')}<div class="heroCat">${usingPhoto() ? photoFace(myPhoto) : animal(me.avatar, 'ok', true)}</div></div><div class="heroStones" aria-hidden="true">${[6, 1, 8, 3, 7].map(n => stone(n)).join('')}</div></div>
  <div class="card">
    <label for="name">名字</label><input id="name" maxlength="10" autocomplete="nickname" placeholder="見習魔法師" value="${esc(me.name)}">
    <span class="label">大頭貼</span>${picker()}
    <div class="join"><input id="code" maxlength="4" autocomplete="off" autocapitalize="characters" placeholder="房間代碼" aria-label="房間代碼" value="${esc(codeDraft)}">${btn('join', '加入房間', codeDraft ? 'main' : '')}</div>
    ${btn('create', '建立新房間', codeDraft ? 'wide' : 'main wide')}
    ${old && !session ? btn('resume', `回到房間 ${esc(old.code)}`, 'wide') : ''}
    <div class="row links">${btn('rules', '怎麼玩？', 'link')}${btn('sound', '聲音', 'link')}</div>
  </div>
  <p class="foot">水縹そまる的粉絲創作遊戲，非官方作品。</p></section>`;
}

const usingPhoto = () => !!(me.usePhoto && myPhoto);
function picker() {
  const on = usingPhoto();
  return `<div class="looks">${LOOKS.map((l, i) => btn('look', animal(i), !on && i === me.avatar ? 'on' : '', `data-v="${i}" aria-label="${l.name}" aria-pressed="${!on && i === me.avatar}"`)).join('')}${myPhoto ? btn('usePhoto', photoFace(myPhoto), on ? 'on' : '', `aria-label="我的照片" aria-pressed="${on}"`) : ''}</div>
  <div class="photoRow">${btn('upload', myPhoto ? '換一張照片' : '使用自己的照片')}${myPhoto ? btn('adjust', '調整') + btn('dropPhoto', '移除') : ''}</div>`;
}
function lookChanged() {
  store.set('me', me);
  if (!state) render();
  else tell({ t: 'avatar', ...profile() });
  if ($('#look').open) drawLook();
}
function drawLook() {
  $('#look').innerHTML = `<h2>更換大頭貼</h2><div class="lookBig">${usingPhoto() ? photoFace(myPhoto) : animal(me.avatar, 'ok', true)}</div>${picker()}${btn('closeLook', '完成', 'main wide')}`;
}
const profile = () => ({ name: me.name, avatar: me.avatar, photo: usingPhoto() ? myPhoto : null });
function applyPhoto(out, source) {
  myPhoto = out; me.usePhoto = true;
  store.set('photo', out); store.set('photoSrc', source);
  lookChanged();
}
$('#file').onchange = async e => {
  const f = e.target.files[0]; e.target.value = '';
  if (!f) return;
  const url = URL.createObjectURL(f);
  try { openCrop(toCanvas(await loadImg(url)), null, applyPhoto); } catch { toast('這張圖片打不開，請換 JPG 或 PNG 試試'); }
  URL.revokeObjectURL(url);
};

function lobbyView() {
  const host = state.host === state.you, n = state.players.length;
  const seats = Array.from({ length: 5 }, (_, i) => state.players[i]);
  return `<section class="lobby"><div class="card">
  <div class="codeRow"><div><span class="label">房間代碼</span><strong class="code">${state.code}</strong></div>${btn('invite', '複製邀請連結')}</div>
  <ul class="seats">${seats.map(p => p ? `<li>${p.id === state.you ? btn('openLook', face(p.id), 'myFace', 'aria-label="更換大頭貼"') : face(p.id)}<span class="n">${esc(p.name)}${p.id === state.you ? '（你）' : ''}</span><small>${p.id === state.host ? '房主' : p.bot ? '電腦' : p.online ? '已加入' : '斷線中'}</small>${host && p.id !== state.you ? btn('kick', '移出', 'mini', `data-v="${p.id}" aria-label="移出 ${esc(p.name)}"`) : ''}</li>` : '<li class="empty"><span class="n">空位</span></li>').join('')}</ul>
  <div class="opt"><span class="label">先拿到幾分獲勝</span><div class="seg">${[5, 8].map(v => btn('target', `${v} 分`, state.target === v ? 'on' : '', `data-v="${v}" aria-pressed="${state.target === v}" ${host ? '' : 'disabled'}`)).join('')}</div></div>
  <div class="opt"><span class="label">顯示未見張數<small>每種石頭還有幾顆沒看到</small></span><div class="seg">${[true, false].map(v => btn('unseen', v ? '開啟' : '關閉', state.showUnseen === v ? 'on' : '', `data-v="${v ? 1 : 0}" aria-pressed="${state.showUnseen === v}" ${host ? '' : 'disabled'}`)).join('')}</div></div>
  ${host ? `<div class="row">${btn('addBot', '加入電腦', '', n >= 5 ? 'disabled' : '')}${btn('start', n < 2 ? '至少需要 2 人' : '開始遊戲', 'main', n < 2 ? 'disabled' : '')}</div>` : '<p class="wait">等房主開始遊戲…</p>'}
  <div class="row links">${btn('rules', '怎麼玩？', 'link')}${btn('sound', '聲音', 'link')}${btn('leave', '離開房間', 'link')}</div></div></section>`;
}

function drawRoom() {
  const host = state.host === state.you;
  $('#room').innerHTML = `<h2>房間 ${state.code}</h2>
  <ul class="seats">${state.players.map(p => `<li>${face(p.id)}<span class="n">${esc(p.name)}${p.id === state.you ? '（你）' : ''}</span><small>${p.id === state.host ? '房主' : p.bot ? '電腦' : p.online ? '已連線' : '斷線中'}</small>${host && p.id !== state.you && !p.bot ? btn('kick', '移出', 'mini', `data-v="${p.id}" aria-label="移出 ${esc(p.name)}"`) : ''}</li>`).join('')}</ul>
  ${host ? `<div class="row">${btn('toLobby', '回到大廳')}${btn('restart', '重新開始')}</div>` : ''}
  <div class="row links">${btn('invite', '複製房間連結', 'link')}${btn('leave', '離開房間', 'link')}</div>${btn('closeRoom', '繼續遊戲', 'main wide')}`;
}
let asked = null;
function ask(title, text, ok, fn) {
  asked = fn;
  $('#ask').innerHTML = `<h2>${esc(title)}</h2><p>${esc(text)}</p><div class="row">${btn('askNo', '取消')}${btn('askYes', ok, 'main')}</div>`;
  $('#ask').showModal();
}

// 貓頭鷹：只有施法的人看得到拿到幾號
function peek(g, e) {
  const got = e.player === state.you && g.players.find(p => p.id === state.you).secrets.at(-1);
  return got ? `<span class="peek">${stone(got)}<span>你偷看到 <b>${got} ${SPELL[got].name}</b><small>只有你看得到</small></span></span>` : `<span class="peek">${veiled}<span>拿到 1 顆秘密石<small class="who2">只有對方知道是幾號</small></span></span>`;
}

function describe(g) {
  const e = g.event;
  if (!e || e.type === 'round') return { cls: '', html: `<div class="big">${animal(0)}</div><div><strong>第 ${g.round} 局開始</strong><p>${g.round === 1 && g.players.length > 2 ? '座位重新排好了，' : ''}由${nm(g.turn)}先唸咒語</p></div>` };
  if (e.type === 'stop') return { cls: '', html: `<div class="big">${face(e.player)}</div><div><strong>${nm(e.player)}停手了</strong><p>補好魔法石，換${nm(g.turn)}</p></div>` };
  const s = SPELL[e.spell];
  const ch = e.changes.map(c => `<span class="${c.d < 0 ? 'neg' : 'pos'}">${nm(c.id)} ${c.d > 0 ? '+' : '−'}${Math.abs(c.d)}</span>`).join('');
  const extra = !e.ok ? '' : e.spell === 4 ? peek(g, e) : ch ? '' : '<span>生命已滿，沒有變化</span>';
  return { cls: e.ok ? 'hit' : 'miss', html: `<div class="big">${stone(e.spell)}</div><div><strong>${nm(e.player)}唸了「${s.name}」</strong><p class="verdict">${e.ok ? '施法成功！' : '咦？沒有這顆石頭'}${e.die ? `　<span class="die">骰出 ${e.die}</span>` : ''}</p><p class="chg">${ch}${extra}</p></div>` };
}

function playerCard(g, p, tag) {
  const i = info(p.id), active = g.turn === p.id && g.phase === 'turn';
  return `<article class="player ${active ? 'active' : ''} ${p.life ? '' : 'out'}" data-p="${p.id}">
  <div class="face">${face(p.id, p.life ? 'ok' : 'ko')}</div>
  <div class="who"><b>${esc(i.name)}</b>${tag ? `<span class="tag">${tag}</span>` : ''}${i.online ? '' : '<span class="tag off">斷線</span>'}</div>
  <div class="stat">${hearts(p.life)}${secretRow(p, 'mini')}<span class="score">${p.score}<small>/${g.target} 分</small></span></div>
  <div class="hand">${p.hand.map(n => stone(n)).join('')}${secretRow(p, 'full')}</div></article>`;
}

// 座位順序：從自己開始，照行動順序排；電腦是順時針的一圈，手機是一橫排
function orderView(g, idx) {
  const n = g.players.length, at = (k, r) => { const a = Math.PI / 2 + k * 2 * Math.PI / n; return [50 + r * Math.cos(a), 50 + r * Math.sin(a)].map(v => v.toFixed(1)); };
  const arrows = g.players.map((_, k) => { const [x, y] = at(k + .5, 38); return `<path d="M-3-4 2 0-3 4" transform="translate(${x} ${y}) rotate(${(180 + (k + .5) * 360 / n).toFixed(1)})"/>`; }).join('');
  return `<div class="order"><svg viewBox="0 0 100 100" aria-hidden="true">${arrows}</svg><span class="cap" aria-hidden="true">行動<br>順序</span><ol aria-label="行動順序">${g.players.map((_, k) => {
    const p = g.players[(idx + k) % n], now = g.turn === p.id && g.phase === 'turn', [x, y] = at(k, 38), name = p.id === state.you ? '你' : esc(info(p.id).name);
    return `<li class="${now ? 'now' : ''} ${p.life ? '' : 'out'}" style="--x:${x}%;--y:${y}%" title="${name}" aria-label="${name}${now ? '，輪到這位' : ''}" ${now ? 'aria-current="step"' : ''}>${face(p.id, p.life ? 'ok' : 'ko')}${p.id === state.you ? '<b aria-hidden="true">你</b>' : ''}</li>`;
  }).join('')}</ol></div>`;
}

function gameView() {
  const g = state.game, idx = g.players.findIndex(p => p.id === state.you), mine = g.players[idx], n = g.players.length;
  const others = Array.from({ length: n - 1 }, (_, k) => g.players[(idx + 1 + k) % n]);
  const my = g.turn === state.you && g.phase === 'turn', over = g.phase !== 'turn';
  const tag = k => (n === 2 ? '左右鄰' : k === 0 ? '左鄰' : k === n - 2 ? '右鄰' : '');
  const d = describe(g);
  const sel = pick && SPELL[pick];
  const turnMsg = !my ? `等${nm(g.turn)}唸咒語…` : g.last ? `可以繼續唸 ${g.last} 以上，或停手` : '選一個你覺得手上有的魔法';
  return `<section class="game n${n} ${g.unseen ? '' : 'noUn'}">
  <header class="bar"><span class="logo">笨蛋魔法師</span><span class="room">第 ${g.round} 局</span>${orderView(g, idx)}<nav>${btn('openRoom', `<span class="long">房間 </span>${state.code}`, '', `aria-label="房間 ${state.code}"`)}${btn('rules', '規則')}${btn('sound', `<span class="long">聲音</span><svg class="short" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9Z" fill="currentColor"/><path d="${vols.sfx || vols.bgm ? 'M16.500 9a4 4 0 0 1 0 6M19 6.500a8 8 0 0 1 0 11' : 'm16.500 9.500 5 5m0-5-5 5'}"/></svg>`, '', 'aria-label="聲音設定"')}</nav></header>
  <div class="others">${others.map((p, k) => playerCard(g, p, tag(k))).join('')}</div>
  <div class="center">
    <div class="stage ${d.cls}" aria-live="polite">${d.html}</div>
    <div class="rows">${[8, 7, 6, 5, 4, 3, 2, 1].map(v => {
    const off = !my || (g.last && v < g.last), left = g.unseen ? g.unseen[v] : null;
    const cells = Array.from({ length: v }, (_, i) => (i < g.board[v] ? `<i class="cell full">${icon(v)}</i>` : '<i class="cell"></i>')).join('');
    return btn('pick', `<span class="lab"><span class="num">${v}</span>${icon(v)}<span class="tx"><span class="nm">${SPELL[v].name}</span><span class="ef">${SPELL[v].short}</span></span>${left === null ? '' : `<span class="un">${left > 0 ? `未見 ${left}` : '已全見'}</span>`}</span><span class="cells" aria-hidden="true">${cells}</span>`,
      `spell ${pick === v ? 'on' : ''} ${left === 0 ? 'gone' : ''}`, `data-v="${v}" style="--c:${SPELL[v].color}" aria-label="${v} ${SPELL[v].name}，${SPELL[v].short}，已用 ${g.board[v]} 顆${left === null ? '' : `，未見 ${left} 顆`}" aria-pressed="${pick === v}" ${off ? 'disabled' : ''}`);
  }).join('')}</div>
    <div class="scene">${CASTLE}<div class="table"><div><span>秘密石<em class="plus"><i>每顆</i> +1 分</em></span><p class="secrets" aria-label="剩 ${g.secret} 顆">${Array.from({ length: 4 }, (_, i) => `<i class="${i < g.secret ? '' : 'taken'}">${icon(4)}</i>`).join('')}</p></div><div><span>牌堆 <b>${g.pile}</b></span><p class="pile" aria-hidden="true">${'<i></i>'.repeat(g.pile)}</p></div></div></div>
    <ol class="track" aria-label="計分軌">${Array.from({ length: g.target + 1 }, (_, i) => `<li class="${i === g.target ? 'goal' : ''}"><span>${i}</span>${g.players.filter(p => Math.min(p.score, g.target) === i).map(p => `<em title="${esc(info(p.id).name)} ${p.score} 分">${face(p.id)}</em>`).join('')}</li>`).join('')}</ol>
  </div>
  <div class="mine ${my ? 'active' : ''} ${mine.life ? '' : 'out'}" data-p="${state.you}">
    ${my ? '<strong class="turnTag">輪到你了！</strong>' : ''}
    <div class="face">${btn('openLook', face(state.you, mine.life ? 'ok' : 'ko'), 'myFace', 'aria-label="更換大頭貼"')}</div>
    <div class="who"><b>你</b><span class="score">${mine.score}<small>/${g.target} 分</small></span>${hearts(mine.life)}${mine.secrets.length ? `<div class="mySec"><span>秘密石</span>${icon(4)}${mine.secrets.map(x => stone(x)).join('')}</div>` : ''}</div>
    <div class="hand" role="img" aria-label="你還有 ${mine.count} 顆魔法石">${mine.hand ? mine.hand.map(x => stone(x)).join('') : back.repeat(mine.count)}${'<span class="stone used"></span>'.repeat(5 - mine.count)}</div>
    <div class="notes">${mine.notHave.length ? `<span>確定沒有：${mine.notHave.join('、')}</span>` : ''}</div>
    <div class="act"><p>${sel && my ? `<b>${pick} ${sel.name}</b>${sel.text}` : over ? '這一局結束了' : turnMsg}</p>
    ${my ? `<div class="row">${g.last ? btn('stop', '停手') : ''}${btn('cast', sel ? '唸出咒語' : '先選魔法', 'main', sel ? '' : 'disabled')}</div>` : ''}</div>
  </div>
  ${over ? resultView(g) : ''}</section>`;
}

function resultView(g) {
  const r = g.result, end = g.phase === 'gameEnd', host = state.host === state.you;
  const why = { empty: `${nm(r.by)}用光了所有魔法石！`, ko: `${nm(r.by)}的魔法讓對手耗盡生命！`, self: `${nm(r.by)}唸錯咒語，把自己的生命耗盡了！` }[r.reason];
  const rows = [...g.players].sort((a, b) => b.score - a.score);
  const title = end ? `${r.winners.map(nm).join('、')}獲勝！` : `第 ${g.round} 局結束`;
  return `<div class="result"><div class="card" role="dialog" aria-label="${end ? '遊戲結束' : '本局結果'}">
  <div class="podium">${(end ? r.winners : [r.by]).map(id => face(id, r.reason === 'self' && !end ? 'ko' : 'win')).join('')}</div>
  <h2>${title}</h2><p>${why}</p>
  <table><thead><tr><th>玩家</th><th>剩下的石頭</th><th class="secCol">秘密石</th><th>本局</th><th>總分</th></tr></thead><tbody>${rows.map(p => {
    const x = r.gains[p.id], sec = p.secrets || [];
    const box = sec.length ? `<span class="secBox ${p.life ? '' : 'lost'}">${icon(4)}${sec.map(v => `<i style="--c:${SPELL[v].color}" title="${v} ${SPELL[v].name}">${v}</i>`).join('')}</span>${p.life ? '' : '<small><span>倒下，</span>不計分</small>'}` : '';
    return `<tr class="${p.id === state.you ? 'you' : ''}"><td>${p.id === state.you ? '你' : esc(info(p.id).name)}</td><td class="left">${p.hand.map(v => `<i style="--c:${SPELL[v].color}">${v}</i>`).join('') || '全部用完'}${box ? `<div class="secIn">${box}</div>` : ''}</td><td class="left secCol">${box || '—'}</td><td>+${x.base + x.bonus}${x.bonus ? `<small>（含秘密石 ${x.bonus}）</small>` : ''}</td><td><b>${p.score}</b></td></tr>`;
  }).join('')}</tbody></table>
  ${host ? (end ? `<div class="row">${btn('lobby', '回到大廳')}${btn('start', '再玩一場', 'main')}</div>` : btn('next', '下一局', 'main wide')) : `<p class="wait">等房主${end ? '決定要不要再玩一場' : '開始下一局'}…</p>`}
  </div></div>`;
}

function effects(g) {
  const e = g.event;
  if (!e || e.seq === seenSeq) return;
  const first = seenSeq === 0; seenSeq = e.seq;
  const stage = app.querySelector('.stage'); stage.classList.add('pop');
  if (e.type === 'cast' && e.ok && !first) {
    const cells = app.querySelectorAll(`.spell[data-v="${e.spell}"] .full`);
    cells[cells.length - 1]?.classList.add('new');
  }
  if (first && e.type !== 'round') return;
  let end = 0;
  if (e.type === 'cast') BGM.duck(2.2);
  if (e.type === 'cast') SFX.cast(e, e.changes.filter(x => x.d < 0).length);
  if (e.type === 'cast') end = FX.play(e, id => {
    const r = app.querySelector(`[data-p="${id}"] .face`)?.getBoundingClientRect();
    return r && { x: r.x + r.width / 2, y: r.y + r.height / 2 };
  }).end;
  e.changes.forEach(c => {
    const el = app.querySelector(`[data-p="${c.id}"]`); if (!el) return;
    el.classList.add(c.d < 0 ? 'hurt' : 'heal');
    const f = document.createElement('span'); f.className = 'float ' + (c.d < 0 ? 'neg' : 'pos'); f.textContent = (c.d > 0 ? '+' : '−') + Math.abs(c.d);
    el.querySelector('.face').append(f);
  });
  if (g.phase !== 'turn') SFX.cue(g.phase === 'gameEnd' ? 'win' : 'round', end);
  else if (g.turn === state.you && !(e.type === 'cast' && e.ok)) { SFX.cue('turn', end && 1400); setTimeout(yourTurn, end && 1400); }
}
const isMyTurn = () => state?.game?.phase === 'turn' && state.game.turn === state.you;
// 剛輪到自己時，畫面中央跳一次橫幅；放在 #app 外面，重畫時才不會中斷
function yourTurn() {
  if (!isMyTurn()) return;
  document.querySelector('.turnBanner')?.remove();
  const el = document.createElement('div'); el.className = 'turnBanner'; el.setAttribute('role', 'status');
  el.innerHTML = `<span>${face(state.you, 'win')}</span><strong>輪到你了！</strong>`;
  setTimeout(() => el.remove(), 1700);
  document.body.append(el);
}

// ---------- 操作 ----------
function saveMe() { store.set('me', me); }
const acts = {
  look(v) { me.avatar = +v; me.usePhoto = false; lookChanged(); },
  usePhoto() { me.usePhoto = true; lookChanged(); },
  upload() { $('#file').click(); },
  async adjust() {
    const s = store.get('photoSrc');
    try { openCrop(toCanvas(await loadImg(s ? s.src : myPhoto)), s && { cx: s.cx, cy: s.cy, zoom: s.zoom }, applyPhoto); } catch { toast('照片讀取失敗，請重新選一張'); }
  },
  dropPhoto() { myPhoto = null; me.usePhoto = false; store.set('photo', null); store.set('photoSrc', null); lookChanged(); },
  openLook() { drawLook(); $('#look').showModal(); },
  closeLook() { $('#look').close(); },
  create() { saveMe(); tell({ t: 'create', ...profile() }); },
  join() { if (codeDraft.length !== 4) { toast('請輸入 4 個字母的房間代碼'); $('#code').focus(); return; } saveMe(); const old = store.get('session'); tell({ t: 'join', code: codeDraft, ...profile(), token: old && old.code === codeDraft ? old.token : undefined }); },
  resume() { session = store.get('session'); tell({ t: 'rejoin', ...session }); },
  async invite() {
    const url = `${location.origin}/?room=${state.code}`;
    try { await navigator.clipboard.writeText(url); toast('邀請連結已複製'); } catch { prompt('複製這個連結給朋友', url); }
  },
  kick(v) {
    const go = () => tell({ t: 'kick', id: v });
    if (info(v).bot) return go();
    ask(`把 ${info(v).name} 移出房間？`, state.game ? '座位會由電腦接手，牌局繼續進行。' : '對方之後還是可以用房間代碼重新加入。', '移出', go);
  },
  askNo() { $('#ask').close(); },
  askYes() { $('#ask').close(); const f = asked; asked = null; if (f) f(); },
  openRoom() { drawRoom(); $('#room').showModal(); },
  closeRoom() { $('#room').close(); },
  toLobby() { ask('回到大廳？', '目前的牌局和分數會清除，斷線的玩家也會移出。', '回到大廳', () => { $('#room').close(); tell({ t: 'lobby' }); }); },
  restart() { ask('重新開始？', '所有人的分數歸零，從第 1 局開始。', '重新開始', () => { $('#room').close(); tell({ t: 'start', force: true }); }); },
  target(v) { tell({ t: 'target', value: +v }); },
  unseen(v) { tell({ t: 'unseen', value: v === '1' }); },
  addBot() { tell({ t: 'addBot' }); }, start() { tell({ t: 'start' }); }, next() { tell({ t: 'next' }); }, lobby() { tell({ t: 'lobby' }); },
  leave() {
    const go = () => tell({ t: 'leave' });
    if (!state.game || state.game.phase === 'gameEnd') go();
    else ask('離開房間？', '你的座位會交給電腦，之後不能回到這一場。', '離開', go);
  },
  pick(v) { pick = pick === +v ? null : +v; SFX.cue('pick'); render(); },
  cast() { if (pick) tell({ t: 'cast', spell: pick }); },
  stop() { tell({ t: 'stop' }); },
  sound() { $('#sound').showModal(); ['bgm', 'sfx'].forEach(k => { $('#vol-' + k).value = vols[k]; showVol(k); }); },
  closeSound() { $('#sound').close(); },
  rules() { $('#rules').showModal(); $('#rules').scrollTop = 0; },
  closeRules() { $('#rules').close(); },
};
document.addEventListener('click', e => {
  const b = e.target.closest('[data-act]');
  if (b && !b.disabled) acts[b.dataset.act](b.dataset.v);
  else if (e.target === $('#rules') || e.target === $('#look') || e.target === $('#room') || e.target === $('#ask')) e.target.close();
});
document.addEventListener('input', e => {
  if (e.target.id === 'name') me.name = e.target.value;
  if (e.target.id === 'code') { codeDraft = e.target.value.toUpperCase().replace(/[^A-Z]/g, ''); e.target.value = codeDraft; }
});
document.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.id === 'code') acts.join(); });

$('#rules').innerHTML = `<h2>怎麼玩</h2>
<p>每人有 5 顆魔法石。你看得到大家的，唯獨看不到自己的。看看場上少了什麼，猜出自己手上有哪些魔法。</p>
<h3>輪到你時</h3><ul><li>選一個魔法唸出來。手上真的有，就會發動。</li><li>唸對了可以停手，也可以繼續唸，但數字只能<b>相同或更大</b>。</li><li>唸錯扣 1 點生命，換下一位。唸錯 1 號要擲骰，扣 1～3 點。</li><li>回合結束時，石頭補回 5 顆，牌堆空了就不補。</li></ul>
<h3>八種魔法</h3><p>數字是幾，全場就有幾顆。</p><div class="ruleSpells">${[1, 2, 3, 4, 5, 6, 7, 8].map(n => `<div>${stone(n)}<p><b>${SPELL[n].name}</b>${SPELL[n].text}</p></div>`).join('')}</div>
<h3>計分</h3><ul><li>用光自己的石頭：得 3 分，其他人 0 分。</li><li>讓別人生命歸零：得 3 分，其他還有生命的人各 1 分。</li><li>唸錯而讓自己歸零：你 0 分，其他人各 1 分。</li><li>得分時，每顆秘密石再加 1 分。</li></ul>
<p>有人達到目標分數，遊戲就結束。同時達標時，先比最後一局得分，再比剩餘生命。</p>
<p>兩人局開始前先公開 12 顆石頭，三人局公開 6 顆，每局另有 4 顆秘密石蓋著。</p>${btn('closeRules', '知道了', 'main wide')}`;
render();
connect();
