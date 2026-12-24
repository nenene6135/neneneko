// 音效全部即時合成，沒有外部音檔。每個音效的時間點都對齊 fx.js 的畫面
const SFX = (() => {
  let ac = null, bus = null, vol = 1;
  const LEVEL = { 3: 0.95, 4: 0.9, 5: 0.46, 6: 0.85, 8: 0.95, miss: 1.2, round: 0.7, win: 0.95 };
  function kit(ctx, dest, name) {
    const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -16; comp.ratio.value = 8; comp.attack.value = 0.003;
    const out = ctx.createGain(); out.gain.value = LEVEL[name] || 0.6; out.connect(comp).connect(dest);
    const wet = ctx.createGain(), rev = ctx.createConvolver(), len = Math.floor(ctx.sampleRate * 1.8), ir = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len) ** 3; }
    rev.buffer = ir; wet.gain.value = 0.35; wet.connect(rev).connect(out);
    const nb = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate), nd = nb.getChannelData(0); for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
    const t0 = ctx.currentTime + 0.03;
    const env = (at, dur, vol, atk) => {
      const g = ctx.createGain(), t = t0 + at, a = Math.min(atk, dur * 0.8);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      g.connect(out); g.connect(wet); return g;
    };
    const glide = (param, f, t, dur) => { [].concat(f).forEach((v, i, all) => (i ? param.exponentialRampToValueAtTime(v, t + dur * i / (all.length - 1)) : param.setValueAtTime(v, t))); };
    // f 可給單一頻率或 [起, 中, 迄] 滑音
    function tone(at, dur, f, vol, o = {}) {
      const s = ctx.createOscillator(), t = t0 + at; s.type = o.type || 'sine'; s.detune.value = o.detune || 0; glide(s.frequency, f, t, dur);
      if (o.vib) { const l = ctx.createOscillator(), lg = ctx.createGain(); l.frequency.value = o.vib[0]; lg.gain.value = o.vib[1]; l.connect(lg).connect(s.detune); l.start(t); l.stop(t + dur); }
      let n = s;
      if (o.drive) { const w = ctx.createWaveShaper(); w.curve = Float32Array.from({ length: 257 }, (_, i) => Math.tanh((i / 128 - 1) * o.drive)); n = n.connect(w); }
      if (o.lp) { const b = ctx.createBiquadFilter(); b.type = 'lowpass'; b.Q.value = o.q || 1; glide(b.frequency, o.lp, t, dur); n = n.connect(b); }
      n.connect(env(at, dur, vol, o.atk ?? 0.01)); s.start(t); s.stop(t + dur + 0.02);
    }
    function noise(at, dur, type, f, vol, o = {}) {
      const s = ctx.createBufferSource(), b = ctx.createBiquadFilter(), t = t0 + at; s.buffer = nb; s.loop = true;
      b.type = type; b.Q.value = o.q || 0.8; glide(b.frequency, f, t, dur);
      s.connect(b).connect(env(at, dur, vol, o.atk ?? 0.01)); s.start(t, Math.random()); s.stop(t + dur + 0.02);
    }
    const boom = (at, v = 1) => { tone(at, 0.9, [150, 32], v, { atk: 0.004 }); noise(at, 0.55, 'lowpass', [2600, 140], v * 0.8); noise(at, 1.3, 'lowpass', [300, 60], v * 0.6); };
    const bell = (at, f, v = 0.25, d = 0.7) => { tone(at, d, f, v, { atk: 0.004 }); tone(at, d * 0.5, f * 2.76, v * 0.25, { atk: 0.003 }); };
    const dice = at => [0, 0.09, 0.17, 0.27, 0.38, 0.5].forEach((d, i) => { noise(at + d, 0.05, 'bandpass', 1500 + (i % 3) * 500, 0.5, { q: 3 }); tone(at + d, 0.05, [420 + i * 30, 240], 0.22, { type: 'triangle' }); });
    return { tone, noise, boom, bell, dice };
  }
  const R = (a, b) => a + Math.random() * (b - a);
  const spells = {
    1(k) {
      k.dice(0);
      k.noise(0, 1.3, 'lowpass', [60, 190], 0.9, { atk: 0.9 }); k.tone(0.5, 0.75, [34, 58], 0.6, { atk: 0.6 });
      // 龍吼：三層失真鋸齒波加上氣音
      [0, -28, 19].forEach((d, i) => k.tone(1.05, 1.25, [70 + i * 12, 165 + i * 22, 118, 46], 0.5, { type: 'sawtooth', detune: d, drive: 5, lp: [320, 1700, 900, 220], q: 3, vib: [27, 110], atk: 0.1 }));
      k.noise(1.05, 1.15, 'bandpass', [420, 1500, 480], 0.7, { q: 1.4, atk: 0.12 });
      k.noise(1.4, 1.35, 'lowpass', [500, 4200, 1500, 200], 0.9, { atk: 0.15 });
      k.boom(1.6, 1.1); k.boom(1.85, 0.7);
      for (let i = 0; i < 16; i++) k.noise(R(1.8, 2.9), 0.04, 'highpass', 2500, R(0.08, 0.25));
    },
    2(k) {
      k.noise(0, 2.5, 'bandpass', [260, 900, 380, 700, 200], 0.5, { q: 5, atk: 0.6 });
      k.tone(0, 2.2, [48, 41], 0.45, { atk: 0.5 });
      [0, 14, 703].forEach((d, i) => k.tone(0.3 + i * 0.12, 1.5, [230, 390, 310, 180], [0.3, 0.24, 0.12][i], { detune: d, vib: [5.5, 60], atk: 0.4 }));
      [0.35, 0.58, 0.95, 1.18].forEach(t => k.tone(t, 0.2, [72, 40], 0.9, { atk: 0.004 }));
      // 尖嘯撲向畫面
      [0, 90, 610].forEach(d => k.tone(1.15, 0.75, [380, 1250, 520], 0.18, { type: 'sawtooth', detune: d, lp: [900, 3600, 700], vib: [13, 90], atk: 0.22 }));
      k.noise(1.1, 0.8, 'bandpass', [500, 3800, 500], 0.6, { q: 1.5, atk: 0.28 }); k.boom(1.4, 0.7);
      [330, 392, 494, 659].forEach((f, i) => k.tone(1.75 + i * 0.14, 0.6, [f * 0.97, f], 0.16, { atk: 0.15, vib: [6, 25] }));
    },
    3(k) { k.dice(0); [784, 659, 784, 1047, 988, 784].forEach((f, i) => k.bell(0.5 + i * 0.17, f, 0.27, 0.9)); [262, 330, 392].forEach(f => k.tone(0.5, 1.3, f, 0.08, { atk: 0.4 })); },
    4(k) {
      [[0.1, 0.2], [0.42, 0.46]].forEach(([t, d]) => { k.tone(t, d, [360, 425, 345], 0.55, { atk: 0.05, vib: [7, 18] }); k.noise(t, d, 'bandpass', 430, 0.2, { q: 4, atk: 0.05 }); });
      [0.15, 0.34, 0.53, 0.72, 0.9].forEach(t => k.noise(t, 0.14, 'bandpass', [350, 950, 300], 0.35, { q: 1, atk: 0.06 }));
      [1319, 1760].forEach((f, i) => k.bell(1.0 + i * 0.09, f, 0.18));
    },
    5(k, n) {
      k.noise(0, 1.4, 'highpass', 3200, 0.14, { atk: 0.2 });
      for (let i = 0; i < Math.max(1, n); i++) { const t = 0.42 + i * 0.17; k.noise(t, 0.16, 'highpass', [5500, 900], 1.0, { atk: 0.002 }); k.tone(t, 0.13, [1900, 90], 0.35, { type: 'sawtooth', atk: 0.002 }); k.boom(t + 0.03, 0.75); }
      k.noise(0.7, 1.7, 'lowpass', [260, 70], 0.8, { atk: 0.15 });
    },
    6(k) {
      k.noise(0, 1.5, 'bandpass', [450, 1500, 800, 1700, 400], 0.8, { q: 3, atk: 0.35 }); k.noise(0, 1.3, 'highpass', 4500, 0.12, { atk: 0.4 });
      for (let i = 0; i < 9; i++) k.bell(0.62 + i * 0.045, R(1900, 4200), 0.13, 0.5);
      k.noise(0.62, 0.22, 'highpass', [6500, 2200], 0.5, { atk: 0.003 });
    },
    7(k) { k.noise(0, 0.66, 'bandpass', [320, 1900], 0.9, { q: 1.1, atk: 0.4 }); k.tone(0, 0.62, [110, 340], 0.25, { type: 'sawtooth', lp: 700, atk: 0.3 }); k.boom(0.61, 1.1); for (let i = 0; i < 9; i++) k.noise(R(0.75, 1.4), 0.04, 'highpass', 2500, R(0.08, 0.22)); },
    8(k) {
      k.tone(0.05, 0.09, [280, 950], 0.5); k.noise(0.05, 0.05, 'bandpass', 1300, 0.4);
      for (let i = 0; i < 9; i++) { const f = R(280, 620); k.tone(0.25 + i * 0.08 + R(0, 0.03), 0.09, [f, f * 1.9], 0.3, { atk: 0.01 }); }
      [659, 831, 988, 1319].forEach((f, i) => k.bell(0.62 + i * 0.08, f, 0.2));
    },
  };
  const others = {
    miss(k, n, spell) {
      if (spell === 1) k.dice(0);
      k.tone(0.12, 0.12, [520, 130], 0.4, { type: 'triangle' }); k.noise(0.2, 0.4, 'lowpass', [1900, 250], 0.55);
      [[0.42, 311], [0.62, 277]].forEach(([t, f]) => k.tone(t, 0.19, [f, f * 0.96], 0.24, { type: 'sawtooth', lp: 1100, atk: 0.02 }));
      k.tone(0.82, 0.55, [247, 208], 0.26, { type: 'sawtooth', lp: 1000, vib: [6.5, 55], atk: 0.02 });
    },
    turn(k) { k.bell(0, 784, 0.25); k.bell(0.1, 1175, 0.25); },
    pick(k) { k.tone(0, 0.06, [700, 980], 0.16, { type: 'triangle', atk: 0.004 }); },
    round(k) { [523, 659, 784, 1047].forEach((f, i) => k.bell(i * 0.09, f, 0.24)); },
    win(k) { [523, 523, 523, 698, 880, 784, 1047].forEach((f, i) => { const t = [0, 0.13, 0.26, 0.39, 0.62, 0.85, 1.08][i]; k.tone(t, i === 6 ? 0.9 : 0.24, f, 0.2, { type: 'triangle' }); k.tone(t, i === 6 ? 0.9 : 0.24, f / 2, 0.12, { type: 'sawtooth', lp: 1400 }); k.bell(t, f * 2, 0.08); }); },
  };
  function start(name, solo, ...a) {
    if (!vol || !ac || ac.state !== 'running') return;
    const g = ac.createGain(); g.gain.value = vol; g.connect(ac.destination);
    if (solo) { if (bus) bus.gain.setTargetAtTime(0, ac.currentTime, 0.06); bus = g; }
    (spells[name] || others[name])(kit(ac, g, name), ...a);
    setTimeout(() => g.disconnect(), 6000);
  }
  const waits = new Set();
  return {
    unlock() { try { ac = ac || new AudioContext(); if (ac.state !== 'running') ac.resume(); } catch { /* 沒有音效也能玩 */ } },
    volume(v) { vol = v; if (!v && bus) bus.gain.value = 0; },
    cast(e, n) { waits.forEach(clearTimeout); waits.clear(); start(e.ok ? e.spell : 'miss', true, n, e.spell); },
    cue(name, delay = 0) { const id = setTimeout(() => { waits.delete(id); start(name, false); }, delay); waits.add(id); },
    // 測試用：離線算出波形，檢查音量與長度
    async render(name, n = 2) {
      const o = new OfflineAudioContext(1, 44100 * 5, 44100); (spells[name] || others[name])(kit(o, o.destination, name), n, name);
      const d = (await o.startRendering()).getChannelData(0); let peak = 0, sum = 0, last = 0;
      for (let i = 0; i < d.length; i++) { const v = Math.abs(d[i]); peak = Math.max(peak, v); sum += v * v; if (v > 0.01) last = i; }
      return { name, peak: +peak.toFixed(2), rms: +Math.sqrt(sum / Math.max(1, last)).toFixed(3), sec: +(last / 44100).toFixed(2) };
    },
  };
})();
