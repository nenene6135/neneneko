// 背景音樂《笨蛋圓舞曲》：原創曲，即時合成，沒有外部音檔
const BGM = (() => {
  const EIGHTH = 0.25, BAR = 6 * EIGHTH;      // 三拍子，每小節 6 個八分音符
  const LOUD = 0.779;                           // 整體音量，讓音樂待在音效後面
  const SEMI = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
  const hz = n => { const m = n.match(/^([A-G])([#b]?)(\d)$/); return 440 * 2 ** ((SEMI[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0) + 12 * (+m[3] + 1) - 69) / 12); };
  // 和弦：[第一拍低音, 第二三拍的和音]
  const CH = {
    C: ['C3', 'G3 C4 E4'], E7: ['B2', 'G#3 D4 E4'], Am: ['A2', 'A3 C4 E4'], C7: ['G2', 'Bb3 C4 E4'], F: ['F2', 'A3 C4 F4'], Fm: ['F2', 'Ab3 C4 F4'],
    G7: ['G2', 'G3 B3 F4'], D7: ['D3', 'F#3 C4 D4'], G: ['G2', 'G3 B3 D4'], Em: ['E3', 'G3 B3 E4'], CG: ['G2', 'G3 C4 E4'],
  };
  // 旋律：音名:長度（八分音符），- 是休止；每段 8 小節
  const PART = {
    A: ['C E7 Am C7 F Fm CG G7', 'E5:2 G5:2 C6:2 | B5:3 A5:1 G#5:2 | A5:2 E5:2 C5:2 | Bb4:2 C5:2 E5:2 | F5:3 G5:1 A5:2 | Ab5:2 F5:2 C5:2 | E5:3 F5:1 E5:2 | D5:4 G5:2'],
    Z: ['C E7 Am C7 F Fm G7 C', 'E5:2 G5:2 C6:2 | B5:3 A5:1 G#5:2 | A5:2 E5:2 C5:2 | Bb4:2 C5:2 E5:2 | F5:3 G5:1 A5:2 | Ab5:2 F5:2 C5:2 | E5:2 D5:2 B4:2 | C5:4 -:2'],
    B: ['Am D7 G Em F D7 G7 G7', 'C6:2 B5:1 A5:1 E5:2 | F#5:2 A5:2 D6:2 | B5:3 A5:1 G5:2 | E5:4 G5:2 | A5:2 G5:1 F5:1 C5:2 | D5:2 F#5:2 A5:2 | G5:2 F5:2 D5:2 | B4:1 -:1 C5:1 C#5:1 D5:1 D#5:1'],
    Q: ['F G Em Am F Fm CG G7', 'A5:6 | B5:4 D6:2 | G5:6 | E5:4 C5:2 | F5:4 A5:2 | Ab5:4 F5:2 | G5:6 | D5:3 C#5:1 D5:1 D#5:1'],
  };
  // 一輪的順序，和每一段由誰主奏
  const FORM = [['A', 'box'], ['Z', 'box+flute'], ['B', 'flute'], ['Z', 'silly'], ['Q', 'quiet'], ['A', 'silly'], ['B', 'box+flute'], ['Z', 'box+flute']];
  const bars = FORM.flatMap(([p, lead]) => {
    const [chords, tune] = PART[p], mel = tune.split('|');
    return chords.split(' ').map((c, i) => ({ chord: CH[c], lead, notes: mel[i].trim().split(' ').map(x => { const [n, d] = x.split(':'); return [n, +d]; }) }));
  });

  function band(ctx, dest) {
    const out = ctx.createGain(); out.gain.value = LOUD; out.connect(dest);
    const wet = ctx.createGain(), rev = ctx.createConvolver(), len = Math.floor(ctx.sampleRate * 1.4), ir = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len) ** 3; }
    rev.buffer = ir; wet.gain.value = 0.22; wet.connect(rev).connect(out);
    const nb = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate), nd = nb.getChannelData(0); for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
    function voice(t, dur, f, vol, { type = 'sine', atk = 0.005, lp = 0, vib = 0, hold = false } = {}) {
      const s = ctx.createOscillator(), g = ctx.createGain(); s.type = type; s.frequency.value = f;
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + atk);
      if (hold) g.gain.setValueAtTime(vol, t + Math.max(atk, dur - 0.08));
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      if (vib) { const l = ctx.createOscillator(), lg = ctx.createGain(); l.frequency.value = 5.5; lg.gain.setValueAtTime(0, t); lg.gain.linearRampToValueAtTime(vib, t + 0.25); l.connect(lg).connect(s.detune); l.start(t); l.stop(t + dur); }
      if (lp) { const b = ctx.createBiquadFilter(); b.type = 'lowpass'; b.frequency.value = lp; s.connect(b).connect(g); } else s.connect(g);
      g.connect(out); g.connect(wet); s.start(t); s.stop(t + dur + 0.02);
    }
    const tick = (t, vol) => { const s = ctx.createBufferSource(), b = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = nb; b.type = 'highpass'; b.frequency.value = 6500; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.05); s.connect(b).connect(g).connect(out); s.start(t, Math.random() * 0.8, 0.06); };
    const box = (t, f, v) => { voice(t, 1.1, f, v); voice(t, 0.35, f * 4, v * 0.16); };
    const flute = (t, d, f, v) => voice(t, d * 0.96, f, v, { atk: 0.05, vib: 14, hold: true, type: 'triangle', lp: 1800 });
    const silly = (t, d, f, v) => voice(t, d * 0.62, f, v, { atk: 0.02, vib: 8, hold: true, type: 'square', lp: 1100 });
    return (bar, t) => {
      const [root, notes] = bar.chord, quiet = bar.lead === 'quiet', beat = 2 * EIGHTH;
      voice(t, quiet ? 1.3 : 0.5, hz(root), 0.3, { type: 'triangle', lp: 900, atk: 0.008 });
      const ch = notes.split(' ').map(hz);
      if (quiet) [0, 1, 2, 1, 2, 1].forEach((k, i) => voice(t + i * EIGHTH, 0.7, ch[k] * 2, 0.06));
      else [1, 2].forEach(b => { ch.forEach(f => voice(t + b * beat, 0.2, f, 0.075, { type: 'triangle', lp: 1600 })); tick(t + b * beat, 0.05); });
      let at = t;
      bar.notes.forEach(([n, d]) => {
        const len = d * EIGHTH;
        if (n !== '-') {
          const f = hz(n);
          if (bar.lead.includes('box')) box(at, f, 0.17);
          if (bar.lead.includes('flute')) flute(at, len, f / 2, 0.12);
          if (bar.lead === 'silly') { silly(at, len, f / 2, 0.11); box(at, f, 0.05); }
          if (quiet) { box(at, f, 0.13); flute(at, len, f / 2, 0.06); }
        }
        at += len;
      });
    };
  }

  let ac = null, master = null, play = null, timer = 0, vol = 1, at = 0, next = 0;
  const wanted = () => vol > 0 && !document.hidden;
  function pump() { while (next < ac.currentTime + 0.6) { play(bars[at], next); at = (at + 1) % bars.length; next += BAR; } }
  function sync() {
    if (!ac) return;
    if (!wanted()) { clearInterval(timer); timer = 0; ac.suspend(); return; }
    ac.resume();
    if (!timer) { next = Math.max(next, ac.currentTime + 0.1); pump(); timer = setInterval(pump, 150); }
  }
  document.addEventListener('visibilitychange', sync);
  return {
    // 瀏覽器規定要先點過畫面才能出聲
    unlock() {
      try {
        if (!ac) { if (!vol) return; ac = new AudioContext(); master = ac.createGain(); master.gain.value = vol ** 2; master.connect(ac.destination); play = band(ac, master); }
        if (!timer || ac.state !== 'running') sync();
      } catch { /* 沒有音樂也能玩 */ }
    },
    volume(v) { vol = v; if (master) master.gain.setTargetAtTime(v ** 2, ac.currentTime, 0.03); sync(); },
    // 施法時先讓開，音效才聽得清楚
    duck(sec) { if (!ac || !vol) return; const g = master.gain, t = ac.currentTime; g.cancelScheduledValues(t); g.setTargetAtTime(vol ** 2 * 0.3, t, 0.08); g.setTargetAtTime(vol ** 2, t + sec, 0.4); },
    state: () => ({ made: !!ac, state: ac && ac.state, playing: !!timer, bar: at }),
    seconds: bars.length * BAR,
    // 測試用：離線算出一整輪
    async render(rate = 44100) {
      const o = new OfflineAudioContext(2, Math.ceil((bars.length * BAR + 1.5) * rate), rate), p = band(o, o.destination);
      bars.forEach((b, i) => p(b, i * BAR + 0.02)); return o.startRendering();
    },
    check: () => bars.map((b, i) => [i, b.notes.reduce((s, x) => s + x[1], 0)]).filter(x => x[1] !== 6),
  };
})();
