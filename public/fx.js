// 魔法特效：每個元素的位置都由經過時間直接算出，不影響牌局與操作
const FX = (() => {
  const cv = document.createElement('canvas'), c = cv.getContext('2d');
  cv.id = 'fx'; cv.setAttribute('aria-hidden', 'true'); document.body.append(cv);
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const sprites = {};
  for (let n = 1; n <= 8; n++) {
    const i = new Image();
    i.src = 'data:image/svg+xml,' + encodeURIComponent(icon(n).replace('<svg ', `<svg xmlns="http://www.w3.org/2000/svg" width="192" height="192" `));
    sprites[n] = i;
  }
  for (const k in EPIC) { sprites[k] = new Image(); sprites[k].src = 'data:image/svg+xml,' + encodeURIComponent(EPIC[k]); }
  // 發光粒子：先畫好光暈再重複貼上，數量多也不吃效能
  const glows = {};
  function glow(color) {
    if (glows[color]) return glows[color];
    const g = document.createElement('canvas'); g.width = g.height = 64; const x = g.getContext('2d'), r = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    r.addColorStop(0, '#fff'); r.addColorStop(0.22, color); r.addColorStop(1, color + '00'); x.fillStyle = r; x.fillRect(0, 0, 64, 64);
    return (glows[color] = g);
  }
  // 大招較長：hit 是打中（扣血）的時間，end 是演完的時間
  const TIME = { 1: { hit: 1600, end: 3100 }, 2: { hit: 1400, end: 2700 } };
  let items = [], end = 0, raf = 0, W = 0, H = 0;
  const R = (a, b) => a + Math.random() * (b - a), any = a => a[Math.floor(Math.random() * a.length)];
  const ease = p => p * p * (3 - 2 * p), out = p => 1 - (1 - p) ** 3, fade = p => Math.min(1, p * 6, (1 - p) * 4);
  const add = (at, dur, draw) => { items.push({ at, dur, draw }); end = Math.max(end, at + dur); };

  const shapes = {
    dot(s) { c.beginPath(); c.arc(0, 0, s, 0, 7); c.fill(); },
    ring(s) { c.lineWidth = Math.max(1.5, s * 0.22); c.beginPath(); c.arc(0, 0, s, 0, 7); c.stroke(); },
    star(s) { c.beginPath(); for (let i = 0; i < 8; i++) { const r = i % 2 ? s * 0.38 : s, a = i * Math.PI / 4; c.lineTo(Math.cos(a) * r, Math.sin(a) * r); } c.closePath(); c.fill(); },
    heart(s) { c.beginPath(); c.moveTo(0, s); c.bezierCurveTo(-s * 1.7, -s * 0.2, -s * 0.8, -s * 1.3, 0, -s * 0.4); c.bezierCurveTo(s * 0.8, -s * 1.3, s * 1.7, -s * 0.2, 0, s); c.fill(); c.lineWidth = 2; c.strokeStyle = '#fff'; c.stroke(); },
    flake(s) { c.lineWidth = Math.max(1.5, s * 0.24); c.lineCap = 'round'; c.beginPath(); for (let i = 0; i < 3; i++) { const a = i * Math.PI / 3; c.moveTo(-Math.cos(a) * s, -Math.sin(a) * s); c.lineTo(Math.cos(a) * s, Math.sin(a) * s); } c.stroke(); },
    feather(s) { c.beginPath(); c.ellipse(0, 0, s, s * 0.36, 0, 0, 7); c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(-s, 0); c.lineTo(s, 0); c.stroke(); },
    text(s, o) { c.font = `900 ${s}px "Chiron GoRound TC",sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round'; c.lineWidth = s * 0.22; c.strokeStyle = '#fff'; c.strokeText(o.text, 0, 0); c.fillText(o.text, 0, 0); },
  };
  // 單一粒子：初速＋重力；grow 控制大小變化
  function part(o) {
    const { x, y, vx = 0, vy = 0, g = 0, at = 0, dur = 700, size = 6, grow = -0.6, spin = 0, rot = 0, color, shape = 'dot', alpha = 1 } = o;
    add(at, dur, p => {
      const t = p * dur / 1000;
      c.globalAlpha = alpha * fade(p); c.fillStyle = c.strokeStyle = color;
      c.translate(x + vx * t, y + vy * t + g * t * t / 2); c.rotate(rot + spin * t);
      shapes[shape](Math.max(0.5, size * (1 + grow * p)), o);
    });
  }
  function burst(q, n, o) {
    for (let i = 0; i < n; i++) {
      const a = R(0, Math.PI * 2), v = R(0.35, 1) * (o.speed || 240);
      part({ ...o, x: q.x, y: q.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - (o.up || 0), size: R(0.5, 1) * (o.size || 9), color: any(o.colors), rot: R(0, 6), at: (o.at || 0) + R(0, o.spread || 0), dur: R(0.6, 1) * (o.dur || 750) });
    }
  }
  function stream(a, b, n, o) {
    for (let i = 0; i < n; i++) {
      const dur = o.dur * R(0.8, 1.15), s = dur / 1000, w = o.wide || 24;
      part({ ...o, x: a.x + R(-w, w), y: a.y + R(-w, w), vx: (b.x - a.x + R(-w, w)) / s, vy: (b.y - a.y + R(-w, w)) / s, dur, at: o.at + R(0, o.spread), size: R(0.5, 1) * o.size, color: any(o.colors), rot: R(0, 6), spin: R(-6, 6) });
    }
  }
  const tint = (color, alpha, at, dur) => add(at, dur, p => { c.globalAlpha = alpha * Math.sin(Math.PI * p); c.fillStyle = color; c.fillRect(0, 0, W, H); });
  const ring = (q, color, at, r) => add(at, 480, p => { c.globalAlpha = 1 - p; c.strokeStyle = color; c.lineWidth = 12 * (1 - p) + 1; c.beginPath(); c.arc(q.x, q.y, out(p) * r, 0, 7); c.stroke(); });
  function sprite(n, size, at, dur, path) {
    add(at, dur, p => {
      const q = path(p); c.globalAlpha = (q.a ?? 1) * fade(p);
      c.translate(q.x, q.y); c.rotate(q.r || 0); const s = size * (q.s ?? 1);
      if (sprites[n].complete && sprites[n].naturalWidth) c.drawImage(sprites[n], -s / 2, -s / 2, s, s);
    });
  }
  const veil = (color, alpha, at, dur) => add(at, dur, p => { c.globalAlpha = alpha * Math.min(1, p * 7, (1 - p) * 5); c.fillStyle = color; c.fillRect(0, 0, W, H); });
  function edge(color, at, dur) {
    add(at, dur, p => {
      const g = c.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.3, W / 2, H / 2, Math.hypot(W, H) * 0.55); g.addColorStop(0, color + '00'); g.addColorStop(1, color);
      c.globalAlpha = Math.min(1, p * 5, (1 - p) * 4) * (0.75 + 0.25 * Math.sin(p * 40)); c.fillStyle = g; c.fillRect(0, 0, W, H);
    });
  }
  // 從 a 噴向 b 的發光粒子；colors 依飛行進度變色，swirl 讓路徑打旋
  function jet(a, b, n, o) {
    for (let i = 0; i < n; i++) {
      const at = o.at + R(0, o.spread), dur = o.dur * R(0.8, 1.2), w = o.wide, ex = b.x + R(-w, w), ey = b.y + R(-w, w), s0 = o.from * R(0.6, 1.2), s1 = o.to * R(0.6, 1.2), ph = R(0, 6.3), sw = (o.swirl || 0) * R(0.5, 1), al = o.alpha || 0.9;
      add(at, dur, p => {
        const q = typeof a === 'function' ? a(at) : a, m = Math.sin(p * Math.PI) * sw, s = s0 + (s1 - s0) * p;
        c.globalCompositeOperation = 'lighter'; c.globalAlpha = al * fade(p);
        c.drawImage(glow(o.colors[Math.min(o.colors.length - 1, Math.floor(p * o.colors.length))]), q.x + (ex - q.x) * p + Math.cos(ph + p * 9) * m - s, q.y + (ey - q.y) * p + Math.sin(ph + p * 9) * m - s, s * 2, s * 2);
      });
    }
  }
  function embers(n, colors, at, spread) {
    for (let i = 0; i < n; i++) {
      const x = R(0, W), y = R(H * 0.4, H * 1.1), v = R(120, 380), k = R(0, 6), z = R(4, 13), dur = R(700, 1500), col = any(colors);
      add(at + R(0, spread), dur, p => { c.globalCompositeOperation = 'lighter'; c.globalAlpha = fade(p); c.drawImage(glow(col), x + Math.sin(k + p * 8) * 26 - z, y - v * p * dur / 1000 - z, z * 2, z * 2); });
    }
  }
  const between = (a, b, lift) => p => { const e = ease(p); return { x: a.x + (b.x - a.x) * e, y: a.y + (b.y - a.y) * e - Math.sin(Math.PI * e) * lift }; };
  const above = (q, d) => ({ x: Math.min(W - d * 0.6, Math.max(d * 0.6, q.x)), y: Math.max(d * 0.6, q.y - d) });
  function die(value, at) {
    const S = Math.min(84, W * 0.2), x = W / 2, y = H * 0.44, seq = Array.from({ length: 6 }, () => 1 + Math.floor(Math.random() * 3));
    add(at, 1050, p => {
      const roll = Math.min(1, p / 0.42), v = roll < 1 ? seq[Math.floor(roll * 6)] : value;
      c.globalAlpha = Math.min(1, p * 10, (1 - p) * 6); c.translate(x, y - Math.abs(Math.sin(roll * Math.PI * 2)) * 46 * (1 - roll)); c.rotate((1 - out(roll)) * 7);
      c.fillStyle = '#fff'; c.strokeStyle = INK; c.lineWidth = 5; c.beginPath(); c.roundRect(-S / 2, -S / 2, S, S, S * 0.24); c.fill(); c.stroke();
      c.fillStyle = '#ec4d74'; (v === 1 ? [0] : v === 2 ? [-1, 1] : [-1, 0, 1]).forEach(k => { c.beginPath(); c.arc(k * S * 0.26, k * S * 0.26, S * 0.1, 0, 7); c.fill(); });
    });
  }
  function hearts(q, n, at) { for (let i = 0; i < n * 4; i++) part({ x: q.x + R(-34, 34), y: q.y + R(-4, 22), vy: R(-130, -70), vx: R(-16, 16), size: R(8, 14), grow: 0.1, color: '#f0567a', shape: 'heart', at: at + R(0, 380), dur: R(650, 950) }); }
  let quakes = [];
  function shake(at, px, dur = 420) {
    const n = Math.round(dur / 60), keys = Array.from({ length: n + 1 }, (_, i) => { const k = i && i < n ? (1 - i / n) * px : 0; return { transform: `translate(${(i % 2 ? 1 : -1) * k * R(0.6, 1)}px,${R(-0.7, 0.7) * k}px)` }; });
    quakes.push([keys, { duration: dur, delay: at }]);
  }

  const FIRE = ['#ff5a36', '#ff8a2b', '#ffc23d', '#e8334f'];
  const spells = {
    // 古代巨龍：天色轉暗、龍眼睜開、巨龍現身咆哮，再用龍息掃過所有人
    1(me, to, d) {
      const D = Math.max(Math.min(W * 1.05, H * 1.32), W * 0.95, H * 0.72), mouth = { x: W / 2, y: H * 0.6 }, S = D * 0.6;
      veil('#14040c', 0.88, 0, 3050); edge('#c8281e', 500, 2350);
      embers(70, ['#ff7a1f', '#ffc23d', '#ff3d2e'], 100, 1900);
      // 黑暗中睜開的龍眼
      add(420, 680, p => {
        const open = Math.min(1, p * 5) * (p > 0.86 ? (1 - p) / 0.14 : 1);
        [-1, 1].forEach(k => {
          c.save(); c.translate(W / 2 + k * S * 0.17, H * 0.36); c.rotate(-k * 0.34); const w = S * 0.12, h = S * 0.05 * open;
          c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.8 * open; c.drawImage(glow('#ff5a1f'), -w * 2.2, -w * 1.5, w * 4.4, w * 3);
          c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1; c.fillStyle = '#ffd23d'; c.beginPath(); c.ellipse(0, 0, w, h, 0, 0, 7); c.fill();
          c.fillStyle = '#2a0610'; c.beginPath(); c.ellipse(0, 0, w * 0.15, h * 0.95, 0, 0, 7); c.fill(); c.restore();
        });
      });
      // 巨龍從黑暗中撲到眼前，振翅咆哮，最後衝過鏡頭
      add(960, 1540, p => {
        const come = out(Math.min(1, p / 0.24)), go = Math.max(0, (p - 0.7) / 0.3) ** 2, d2 = D * (0.18 + 0.82 * come + go * 1.5), h2 = d2 * 0.75;
        const roar = p > 0.18 && p < 0.72 ? 4 : 0, x = W / 2 + Math.sin(p * 190) * roar, y = mouth.y + Math.cos(p * 170) * roar - go * H * 0.15;
        const a = Math.min(1, p * 8) * (1 - go), flap = 1 - 0.32 * Math.sin(p * 17);
        c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.75 * a; c.drawImage(glow('#ff4a1f'), x - d2 * 0.62, y - d2 * 0.55, d2 * 1.24, d2 * 1.05); c.restore();
        c.globalAlpha = a;
        if (sprites.wings.naturalWidth) { c.save(); c.translate(x, y - h2 * 0.06); c.scale(1, flap); c.drawImage(sprites.wings, -d2 / 2, -h2 * 0.56, d2, h2); c.restore(); }
        if (sprites.dragon.naturalWidth) c.drawImage(sprites.dragon, x - d2 / 2, y - h2 * 0.62, d2, h2);
        // 嘴裡的火光越來越亮
        const ch = Math.min(1, Math.max(0, (p - 0.1) / 0.2)), g = d2 * (0.09 + 0.1 * ch); c.globalCompositeOperation = 'lighter'; c.globalAlpha = a * ch; c.drawImage(glow('#ffb52e'), x - g, y - g, g * 2, g * 2);
      });
      [1200, 1300, 1400].forEach(t => ring(mouth, '#ffd9a0', t, D * 0.7));
      // 龍息朝鏡頭噴出，填滿整個畫面
      for (let i = 0; i < 120; i++) {
        const g = R(0, 6.3), r = Math.hypot(W, H) * R(0.15, 0.62), z = R(0.1, 0.2) * Math.max(W, H), dur = R(420, 680);
        add(1360 + R(0, 620), dur, p => { const e = p * p * 0.6 + p * 0.4, s2 = 10 + z * e; c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.6 * fade(p); c.drawImage(glow(p < 0.25 ? '#fff0a8' : p < 0.5 ? '#ffc23d' : p < 0.78 ? '#ff7a1f' : '#e8334f'), mouth.x + Math.cos(g) * r * e - s2, mouth.y + Math.sin(g) * r * e - s2, s2 * 2, s2 * 2); });
      }
      to.forEach((q, i) => {
        // 打中後竄起的火柱
        for (let k = 0; k < 34; k++) { const x = q.x + R(-62, 95), y = q.y + R(10, 60), z = R(22, 52), v = R(110, 260), dur = R(420, 760); add(1600 + R(0, 1050), dur, p => { const s2 = z * (1 - p * 0.75); c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.85 * fade(p); c.drawImage(glow(p < 0.3 ? '#ffc23d' : p < 0.65 ? '#ff7a1f' : '#e8334f'), x - s2, y - v * p * dur / 1000 - s2, s2 * 2, s2 * 2); }); }
        burst(q, 24, { at: 1610, size: 15, speed: 520, up: 90, g: 620, dur: 900, colors: FIRE });
        ring(q, '#ffc23d', 1600, 170); ring(q, '#ff5a36', 1720, 240);
      });
      tint('#ff9a3d', 0.55, 1560, 330); tint('#fff', 0.3, 1590, 150);
      embers(50, ['#ffc23d', '#ff7a1f'], 1700, 700);
      shake(450, 5, 600); shake(1180, 13, 420); shake(1600, 26, 900);
      die(d, 0);
    },
    // 黑暗幽靈：黑霧湧入、巨大幽靈撲向畫面，群鬼纏住每個人並抽走靈魂
    2(me, to) {
      const S = Math.max(Math.min(H * 1.02, W * 1.1), W * 0.5);
      veil('#0a0420', 0.88, 0, 2650); edge('#4a1f9e', 200, 2350);
      for (let i = 0; i < 34; i++) { const x = R(-0.1, 1.1) * W, y = R(0.25, 1.05) * H, z = R(110, 250), v = R(-130, 130), dur = R(1300, 1900); add(R(0, 700), dur, p => { c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.17 * fade(p); c.drawImage(glow(i % 3 ? '#5a34b8' : '#2f6fb8'), x + v * p - z, y - 60 * p - z, z * 2, z * 2); }); }
      embers(36, ['#a58be0', '#7fe0ff'], 100, 1500);
      // 一群幽靈竄過畫面
      for (let i = 0; i < 12; i++) { const dir = i % 2 ? 1 : -1, y = R(0.1, 0.9) * H, z = R(48, 100), k = R(0, 6); sprite(2, z, 250 + i * 75, 720, p => ({ x: dir > 0 ? -z + (W + 2 * z) * p : W + z - (W + 2 * z) * p, y: y + Math.sin(k + p * 8) * 38, r: dir * 0.35, a: 0.55 })); }
      // 巨大幽靈：緩緩升起，停頓一下，猛然撲向鏡頭
      add(320, 1230, p => {
        const rise = out(Math.min(1, p / 0.5)), lunge = Math.max(0, (p - 0.72) / 0.28) ** 2, s2 = S * (0.72 + 0.28 * rise + lunge * 1.9), x = W / 2 + Math.sin(p * 13) * 14 * (1 - lunge), y = H * 0.5 + (1 - rise) * H * 0.5 + lunge * S * 0.35;
        const a = Math.min(1, p * 5) * (1 - lunge * 0.9);
        c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.75 * a; c.drawImage(glow('#7d4fe8'), x - s2 * 0.8, y - s2 * 0.8, s2 * 1.6, s2 * 1.6); c.restore();
        c.globalAlpha = 0.95 * a; if (sprites.wraith.naturalWidth) c.drawImage(sprites.wraith, x - s2 / 2, y - s2 / 2, s2, s2 * (1 + 0.03 * Math.sin(p * 22)));
        c.globalCompositeOperation = 'lighter';
        [-1, 1].forEach(k => { const g = s2 * (0.1 + 0.035 * Math.sin(p * 45)); c.globalAlpha = 0.9 * a; c.drawImage(glow('#5fe8ff'), x + k * s2 * 0.085 - g, y - s2 * 0.145 - g, g * 2, g * 2); });
      });
      to.forEach((q, i) => {
        // 三隻小幽靈繞著目標打轉，越縮越緊
        for (let k = 0; k < 3; k++) sprite(2, 60, 820 + i * 50, 760, p => { const g = k * 2.09 + p * 9, r = 105 * (1 - p * 0.8); return { x: q.x + Math.cos(g) * r, y: q.y + Math.sin(g) * r * 0.75, r: Math.cos(g) * 0.4, a: 0.9 }; });
        ring(q, '#a58be0', 1400, 150); ring(q, '#5fe8ff', 1500, 210);
        burst(q, 22, { at: 1400, size: 12, speed: 330, colors: ['#a58be0', '#5fe8ff', '#7d4fe8'] });
        // 靈魂沿著螺旋被吸到施法者身上
        jet(q, me, 34, { at: 1480 + i * 40, spread: 460, dur: 620, from: 26, to: 10, wide: 12, swirl: 75, colors: ['#5fe8ff', '#a58be0', '#ff7fb0'] });
        part({ x: q.x, y: q.y, vx: (me.x - q.x) / 0.75, vy: (me.y - q.y) / 0.75, at: 1500 + i * 40, dur: 750, size: 24, grow: -0.3, shape: 'heart', color: '#f0567a' });
      });
      tint('#c9b6ff', 0.5, 1360, 260); shake(330, 4, 800); shake(1390, 18, 620);
      ring(me, '#5fe8ff', 2130, 130); hearts(me, 1, 2050);
    },
    // 甜蜜的夢：月亮升起，星星飄落
    3(me, to, d) {
      tint('#4a3478', 0.42, 0, 1700); die(d, 0);
      const m = above(me, 92);
      sprite(3, 120, 350, 1250, p => ({ x: m.x, y: m.y + 30 * (1 - out(p)), r: Math.sin(p * 6) * 0.12, s: 0.6 + 0.4 * out(p) }));
      for (let i = 0; i < 34; i++) part({ x: R(0, W), y: R(-30, H * 0.6), vy: R(50, 130), vx: R(-15, 15), size: R(6, 14), grow: -0.2, spin: R(-2, 2), shape: 'star', color: any(['#ffe08a', '#ffd0f5', '#fff']), at: R(100, 800), dur: R(700, 1000) });
      ['z', 'Z', 'Z'].forEach((z, i) => part({ x: m.x + 45, y: m.y, vx: 30, vy: -60, at: 550 + i * 230, dur: 800, size: 26 + i * 6, grow: 0.4, shape: 'text', text: z, color: '#b45a96' }));
      hearts(me, d, 750);
    },
    // 貓頭鷹：叼著秘密石飛回來
    4(me) {
      tint('#1c2a4a', 0.45, 0, 1500);
      const el = document.querySelector('.secrets'), r = el && el.getBoundingClientRect(), from = r ? { x: r.x + r.width / 2, y: r.y } : { x: W / 2, y: H / 2 };
      const path = between(from, me, 110);
      sprite(4, 112, 80, 1050, p => ({ ...path(p), r: Math.sin(p * 20) * 0.13 }));
      for (let i = 0; i < 16; i++) { const p = i / 16, q = path(p); part({ x: q.x, y: q.y, vx: R(-40, 40), vy: R(20, 70), at: 80 + p * 1050, dur: 750, size: R(8, 13), grow: -0.1, spin: R(-4, 4), rot: R(0, 6), shape: 'feather', color: any(['#a9825f', '#d3b18f', '#7d5c40']) }); }
      burst(me, 16, { at: 1000, size: 12, colors: ['#ffe08a', '#a5d9f1'], shape: 'star', speed: 200, dur: 600 });
    },
    // 閃電暴風雨：烏雲、大雨、落雷
    5(me, to) {
      tint('#1b2440', 0.6, 0, 1400);
      for (let i = 0; i < 70; i++) { const x = R(0, W * 1.1), y = R(-200, H * 0.5), s = R(14, 28); add(R(0, 800), 420, p => { c.globalAlpha = 0.65 * fade(p); c.strokeStyle = '#bcdee9'; c.lineWidth = 2; const k = p * 420, X = x - k * 0.25, Y = y + k * 1.3; c.beginPath(); c.moveTo(X, Y); c.lineTo(X - s * 0.2, Y + s); c.stroke(); }); }
      to.forEach((q, i) => {
        const at = 420 + i * 170, a = above(q, 150), foot = Math.max(q.y, a.y + 170);
        sprite(5, 104, 60, 1150, p => ({ x: a.x, y: a.y, s: out(Math.min(1, p * 4)) }));
        const pts = Array.from({ length: 8 }, (_, k) => { const f = k / 7; return [a.x + (q.x - a.x) * f + (k % 7 ? R(-30, 30) : 0), a.y + 20 + (foot - a.y - 20) * f]; });
        add(at, 330, p => {
          c.globalAlpha = p > 0.35 && p < 0.5 ? 0.25 : 1 - p * p; c.lineJoin = 'round';
          [['#ffb52e', 13], ['#fff', 5]].forEach(([k, w]) => { c.strokeStyle = k; c.lineWidth = w; c.beginPath(); pts.forEach(v => c.lineTo(...v)); c.stroke(); });
        });
        tint('#fff', 0.35, at, 160);
        burst(q, 20, { at: at + 60, size: 11, colors: ['#ffd84d', '#fff', '#ffb52e'], shape: 'star', speed: 300, dur: 550 });
      });
      shake(480, 9);
    },
    // 暴風雪：風雪捲向左鄰，結成冰晶
    6(me, to) {
      tint('#3f86b5', 0.42, 0, 1500);
      for (let i = 0; i < 50; i++) part({ x: R(-W * 0.4, W * 0.8), y: R(0, H), vx: R(420, 760), vy: R(-40, 120), at: R(0, 700), dur: R(500, 800), size: R(5, 12), grow: 0, spin: 4, shape: 'flake', color: '#fff' });
      to.forEach(q => {
        stream(me, q, 46, { at: 60, spread: 480, dur: 520, size: 14, wide: 34, shape: 'flake', colors: ['#fff', '#a5e4ff', '#4fb9e3'], grow: 0 });
        sprite(6, 130, 620, 800, p => ({ x: q.x, y: q.y, s: 0.3 + 0.7 * out(Math.min(1, p * 2.5)), r: p * 0.8, a: 0.9 }));
        ring(q, '#a5e4ff', 640, 110); burst(q, 18, { at: 660, size: 12, shape: 'flake', colors: ['#fff', '#4fb9e3'], speed: 230, spin: 5 });
      });
    },
    // 火球：拋物線飛向右鄰後爆炸
    7(me, to) {
      tint('#5a1c12', 0.3, 0, 1300);
      to.forEach(q => {
        const path = between(me, q, 130), ang = p => { const a = path(p), b = path(Math.min(1, p + 0.02)); return Math.atan2(b.y - a.y, b.x - a.x) + Math.PI * 1.25 - Math.PI / 2; };
        for (let i = 0; i < 48; i++) { const p = i / 48, a = path(p); part({ x: a.x + R(-9, 9), y: a.y + R(-9, 9), vy: R(-30, 30), vx: R(-30, 30), at: p * 620, dur: 380, size: R(8, 19), grow: -0.8, color: any(FIRE) }); }
        sprite(7, 100, 0, 640, p => ({ ...path(p), r: ang(Math.min(p, 0.97)) }));
        ring(q, '#ff8a2b', 610, 150); ring(q, '#ffc23d', 690, 95);
        burst(q, 42, { at: 610, size: 19, speed: 380, up: 50, g: 380, colors: FIRE });
      });
      shake(610, 11);
    },
    // 魔法藥水：倒出藥水，冒泡泡回血
    8(me) {
      const b = above(me, 88);
      ring(me, '#4a8ee0', 420, 85);
      sprite(8, 104, 0, 1200, p => ({ x: b.x, y: b.y, r: Math.sin(Math.min(1, p * 1.7) * Math.PI) * 1.9 }));
      for (let i = 0; i < 26; i++) part({ x: me.x + R(-48, 48), y: me.y + R(-5, 35), vy: R(-170, -80), vx: R(-20, 20), at: R(280, 850), dur: R(600, 900), size: R(5, 13), grow: 0.3, shape: any(['ring', 'dot']), color: any(['#4a8ee0', '#a5d9f1', '#6fc4f0']) });
      hearts(me, 1, 480);
    },
  };
  function miss(me, spell, d) {
    if (spell === 1) die(d, 0);
    for (let i = 0; i < 18; i++) { const a = R(0, 6.3); part({ x: me.x, y: me.y, vx: Math.cos(a) * R(40, 130), vy: Math.sin(a) * R(30, 90) - 40, at: R(180, 380), dur: R(600, 950), size: R(14, 26), grow: 0.5, alpha: 0.75, color: any(['#8fa0b5', '#b9c6d3', '#6f8098']) }); }
    sprite(spell, 84, 0, 560, p => { const q = above(me, 62); return { x: q.x + Math.sin(p * 40) * 6 * p, y: q.y, s: 1 - 0.5 * p * p }; });
    ['?', '?', '?'].forEach((t, i) => part({ x: me.x + (i - 1) * 32, y: me.y - 6, vx: (i - 1) * 26, vy: -75, at: 400 + i * 90, dur: 850, size: 38, grow: 0.2, shape: 'text', text: t, color: '#b83b63', rot: (i - 1) * 0.25 }));
  }

  let thin = false;
  function frame(T) {
    c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, cv.width, cv.height);
    const k = cv.width / W;
    for (let i = 0; i < items.length; i++) {
      const it = items[i], p = (T - it.at) / it.dur;
      if (p < 0 || p >= 1 || (thin && i % 2 && it.dur < 1000)) continue;
      c.setTransform(k, 0, 0, k, 0, 0); c.globalCompositeOperation = 'source-over'; it.draw(p);
    }
    c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
  }
  function prepare(e, at) {
    items = []; end = 0; quakes = [];
    W = innerWidth; H = innerHeight; const k = Math.min(1.5, devicePixelRatio || 1);
    cv.width = W * k; cv.height = H * k;
    const me = at(e.player); if (!me) return false;
    const to = e.changes.filter(x => x.d < 0 && x.id !== e.player).map(x => at(x.id)).filter(Boolean);
    if (e.ok) spells[e.spell](me, to, e.die); else miss(me, e.spell, e.die);
    return true;
  }
  function play(e, at) {
    cancelAnimationFrame(raf); c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, cv.width, cv.height);
    const off = calm.matches || document.hidden, t = off ? { hit: 0, end: 300 } : (e.ok && TIME[e.spell]) || { hit: 600, end: 1900 };
    document.body.style.setProperty('--hit', t.hit + 'ms'); document.body.style.setProperty('--end', t.end + 'ms');
    if (off || !prepare(e, at)) { items = []; return t; }
    quakes.forEach(q => document.querySelectorAll('.others,.center,.mine').forEach(el => el.animate(...q)));
    const t0 = performance.now(); let last = t0, slow = 0;
    // 連續掉到約 35 fps 以下，就只畫一半粒子
    const loop = now => { slow = now - last > 28 ? slow + 1 : Math.max(0, slow - 1); last = now; if (slow > 7) thin = true; frame(now - t0); if (now - t0 < end) raf = requestAnimationFrame(loop); else { items = []; c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, cv.width, cv.height); } };
    raf = requestAnimationFrame(loop);
    return t;
  }
  return { play, prepare, frame };
})();
