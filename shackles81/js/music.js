// ============================================================================
// 《八十一道枷鎖》配樂引擎：樂器取樣在瀏覽器內合成一次後重複播放，不需下載音檔
//   樂譜用簡譜寫：1~7 音級、b/# 升降、' 高八度、, 低八度、:n 為 n 個八分音符、0 休止
//   每小節 8 個八分音符；和弦一小節一或兩個（用 / 分開），m 為小三和弦
//   地區曲＋Boss 曲＋最終戰三首（b_hong、b_dawn、dawn）；Boss 半血後進入 hi（速度與編制加強）
// ============================================================================
(typeof window === 'undefined' ? self : window).GameMusic = (() => {
  const IN_WORKER = typeof window === 'undefined', SRC = !IN_WORKER && typeof document !== 'undefined' && document.currentScript ? document.currentScript.src : '';
  const SR = 32000, TAU = Math.PI * 2;
  const mf = (m) => 440 * Math.pow(2, (m - 69) / 12);
  let seed = 7;
  const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  const nz = () => rnd() * 2 - 1;

  // ── 樂器合成 ──────────────────────────────────────────────
  function finish(d, peak = 0.9, fade = 0.06) {
    let m = 1e-6; for (let i = 0; i < d.length; i++) m = Math.max(m, Math.abs(d[i]));
    const k = peak / m, f = Math.floor(fade * SR), n = d.length;
    for (let i = 0; i < n; i++) d[i] *= k * (i > n - f ? (n - i) / f : 1);
    return d;
  }
  function resonate(d, list) { // 琴箱共鳴
    const src = Float32Array.from(d);
    for (const [f, q, g] of list) {
      const w = TAU * f / SR, r = 1 - w / (2 * q), a1 = 2 * r * Math.cos(w), a2 = -r * r, b = (1 - r) * g; let y1 = 0, y2 = 0;
      for (let i = 0; i < d.length; i++) { const y = b * src[i] + a1 * y1 + a2 * y2; y2 = y1; y1 = y; d[i] += y; }
    }
    return d;
  }
  // 撥弦（Karplus-Strong）：t60 餘韻秒數、soft 弦的柔度、pos 撥弦位置
  function pluck(f, { dur = 3, t60 = 3.2, soft = 0.3, pos = 0.17, bright = 0.6, click = 0.12, drive = 2.2 }) {
    const n = Math.floor(SR * dur), d = new Float32Array(n), P = SR / f - soft, L = Math.floor(P - 0.3), fr = P - L, c = (1 - fr) / (1 + fr);
    const g = Math.pow(10, -3 / (f * t60)), E = Math.max(8, Math.floor(SR / f)), ex = new Float32Array(E), off = Math.max(1, Math.floor(E * pos)); let lp = 0;
    for (let i = 0; i < E; i++) { lp += (nz() - lp) * bright; ex[i] = lp; }
    let x1 = 0, ap = 0, apx = 0;
    for (let i = 0; i < n; i++) {
      const e = i < E ? ex[i] - ex[(i + E - off) % E] : 0, x = i >= L ? d[i - L] : 0, s = g * ((1 - soft) * x + soft * x1); x1 = x;
      const y = c * s + apx - c * ap; apx = s; ap = y; d[i] = e + y;
    }
    for (let i = 0; i < 260; i++) d[i] += nz() * click * Math.exp(-i / 60);
    finish(resonate(d, [[190, 6, 0.5], [420, 7, 0.4], [980, 6, 0.25]]));
    for (let i = 0; i < n; i++) d[i] = Math.tanh(d[i] * drive); // 壓低撥弦瞬間、抬起弦音本身
    return finish(d);
  }
  // 持續音：依各倍頻強度做波表，可疊多部齊奏、揉弦與氣聲
  function tone(f, amp, { dur = 4, vib = 0, vibHz = 5.2, vibAt = 0.35, voices = 1, det = 0, air = 0, airF = 2, atk = 0.05, swell = 0 }) {
    const T = 2048, tb = new Float32Array(T + 1), H = Math.min(44, Math.floor(SR * 0.42 / f)), n = Math.floor(SR * dur), d = new Float32Array(n);
    for (let h = 1; h <= H; h++) { const a = amp(h, f * h); if (a < 0.0008) continue; const p = rnd() * TAU; for (let i = 0; i < T; i++) tb[i] += a * Math.sin(TAU * h * i / T + p); }
    tb[T] = tb[0];
    for (let v = 0; v < voices; v++) {
      let ph = rnd() * T; const inc = T * f / SR * (1 + (voices > 1 ? (v / (voices - 1) * 2 - 1) * det : 0)), vp = rnd() * TAU, vh = vibHz * (0.93 + rnd() * 0.14);
      for (let i = 0; i < n; i++) {
        const t = i / SR, k = vib * Math.min(1, Math.max(0, (t - vibAt) / 0.5)); ph += inc * (1 + k * Math.sin(TAU * vh * t + vp)); while (ph >= T) ph -= T;
        const j = ph | 0, q = ph - j; d[i] += (tb[j] * (1 - q) + tb[j + 1] * q) * (swell ? 1 - swell + swell * Math.sin(Math.min(1, t / dur) * Math.PI) : 1);
      }
    }
    finish(d, 0.9, 0.08);
    if (air) { const w = TAU * Math.min(6500, f * airF) / SR, r = 0.93, a1 = 2 * r * Math.cos(w); let y1 = 0, y2 = 0; for (let i = 0; i < n; i++) { const y = nz() * 0.1 + a1 * y1 - r * r * y2; y2 = y1; y1 = y; d[i] += y * air * (1 + 2.2 * Math.exp(-i / SR / 0.05)); } }
    const A = Math.floor(atk * SR); for (let i = 0; i < A; i++) d[i] *= i / A;
    return finish(d, 0.9, 0.08);
  }
  function bell(f, { dur = 3.5, parts, click = 0.05 }) {
    const n = Math.floor(SR * dur), d = new Float32Array(n);
    for (const [r, a, t] of parts) { const w = TAU * f * r / SR; if (f * r > SR * 0.44) continue; const p = rnd() * TAU; for (let i = 0; i < n; i++) d[i] += a * Math.sin(w * i + p) * Math.exp(-i / SR / t); }
    for (let i = 0; i < 200; i++) { d[i] += nz() * click * Math.exp(-i / 50); if (i < 40) d[i] *= i / 40; }
    return finish(d);
  }
  // 鼓：f0→f1 為鼓皮音高下滑，另加鼓皮雜訊
  function drum({ f0, f1, dur, body = 1, bt = 0.2, noise = 0.3, nt = 0.04, nf = 0.3, drive = 1 }) {
    const n = Math.floor(SR * dur), d = new Float32Array(n); let ph = 0, lp = 0, hp = 0;
    for (let i = 0; i < n; i++) {
      const t = i / SR, f = f1 + (f0 - f1) * Math.exp(-t / 0.035); ph += TAU * f / SR; lp += (nz() - lp) * nf; hp += (lp - hp) * 0.04;
      d[i] = Math.tanh(drive * (body * (Math.sin(ph) + 0.35 * Math.sin(ph * 1.59) * Math.exp(-t / (bt * 0.4))) * Math.exp(-t / bt) + noise * (lp - hp) * Math.exp(-t / nt)));
      if (i < 24) d[i] *= i / 24;
    }
    return finish(d, 0.95, 0.02);
  }
  function metal({ dur, t, base, bright = 1, bend = 0 }) { // 鑼、鈸、沙鈴
    const n = Math.floor(SR * dur), d = new Float32Array(n), R = [1, 1.41, 1.87, 2.33, 2.94, 3.62, 4.27, 5.41]; let lp = 0, p = R.map(() => rnd() * TAU);
    for (let i = 0; i < n; i++) {
      const s = i / SR, w = nz(); lp += (w - lp) * 0.35; let y = (w - lp) * bright * Math.exp(-s / (t * 0.55));
      if (base) for (let k = 0; k < R.length; k++) { p[k] += TAU * base * R[k] * (1 - bend * Math.exp(-s / 0.25)) / SR; y += Math.sin(p[k]) * 0.3 * Math.exp(-s / (t / (1 + k * 0.25))) * Math.min(1, s * (4 + 20 / (k + 1))); }
      d[i] = y * (i < 30 ? i / 30 : 1);
    }
    return finish(d, 0.9, 0.05);
  }
  const fm = (list) => (h, f) => { let a = 0.12; for (const [c, w, g] of list) a += g * Math.exp(-Math.pow((f - c) / w, 2)); return a; }; // 共振峰
  const erhuF = fm([[480, 260, 0.7], [1050, 420, 1], [2300, 700, 0.5], [3600, 700, 0.18]]), ahF = fm([[640, 170, 1], [1080, 200, 0.7], [2600, 350, 0.16]]), ooF = fm([[340, 150, 1], [780, 180, 0.35]]);

  // g 音量、pan 聲像、w 殘響量、a/r 起音與收音、step 取樣間隔（半音）
  const INST = {
    zheng: { g: 0.62, pan: -0.12, w: 0.42, a: 0.002, r: 0.9, ring: 1, make: (f) => [pluck(f, { dur: 3.2, t60: Math.min(4.5, 900 / f + 1.6), soft: 0.2, bright: 0.62 })] },
    harp: { g: 0.36, pan: 0.3, w: 0.5, a: 0.002, r: 1.1, ring: 1, make: (f) => [pluck(f, { dur: 3, t60: 3, soft: 0.42, bright: 0.3, pos: 0.4, click: 0.03 })] },
    pipa: { g: 0.66, pan: 0.24, w: 0.24, a: 0.002, r: 0.25, ring: 1, make: (f) => [pluck(f, { dur: 1.1, t60: 1.6, soft: 0.16, bright: 0.8, pos: 0.13, click: 0.14, drive: 3 })] },
    erhu: { g: 0.4, pan: 0.1, w: 0.46, a: 0.05, r: 0.16, make: (f) => [tone(f, (h, hf) => erhuF(h, hf) / Math.pow(h, 0.75), { vib: 0.0085, vibHz: 5.6, vibAt: 0.18, air: 0.025, airF: 4 })] },
    xiao: { g: 0.28, pan: -0.2, w: 0.62, a: 0.07, r: 0.22, make: (f) => [tone(f, (h) => [0, 1, 0.24, 0.13, 0.04, 0.02][h] || 0, { vib: 0.005, vibHz: 4.6, vibAt: 0.5, air: 0.075, airF: 2 })] },
    dizi: { g: 0.36, pan: -0.16, w: 0.5, a: 0.03, r: 0.14, make: (f) => [tone(f, (h) => [0, 1, 0.62, 0.42, 0.26, 0.2, 0.13, 0.08, 0.05][h] || 0, { vib: 0.006, vibHz: 5.4, vibAt: 0.3, air: 0.06, airF: 3 })] },
    suona: { g: 0.43, pan: 0.05, w: 0.36, a: 0.02, r: 0.1, make: (f) => [tone(f, fm([[900, 500, 0.8], [1900, 700, 1], [3200, 900, 0.4]]), { vib: 0.009, vibHz: 6, vibAt: 0.16, air: 0.02 })] },
    strings: { g: 0.24, pan: 0, w: 0.5, a: 0.45, r: 0.9, step: 4, make: (f) => [0, 1].map(() => tone(f, (h) => 1 / Math.pow(h, 1.25), { dur: 6, voices: 4, det: 0.0045, vib: 0.003, vibHz: 5, swell: 0.15 })) },
    spicc: { g: 0.54, pan: -0.25, w: 0.3, a: 0.004, r: 0.12, ring: 1, make: (f) => { const d = tone(f, (h) => 1 / Math.pow(h, 0.95), { dur: 0.5, voices: 3, det: 0.004, air: 0.05, atk: 0.008 }); for (let i = 0; i < d.length; i++) d[i] *= Math.exp(-i / SR / 0.12); return [d]; } },
    choir: { g: 0.27, pan: 0, w: 0.7, a: 0.5, r: 1.1, step: 4, make: (f) => [0, 1].map(() => tone(f, (h, hf) => ahF(h, hf) / Math.pow(h, 0.5), { dur: 6, voices: 4, det: 0.006, vib: 0.005, vibHz: 4.8, air: 0.02 })) },
    ooh: { g: 0.24, pan: 0, w: 0.75, a: 0.7, r: 1.4, step: 4, make: (f) => [0, 1].map(() => tone(f, (h, hf) => ooF(h, hf) / Math.pow(h, 0.7), { dur: 6, voices: 3, det: 0.005, vib: 0.004, vibHz: 4.4, air: 0.04 })) },
    horn: { g: 0.42, pan: 0.18, w: 0.46, a: 0.06, r: 0.25, make: (f) => [tone(f, (h, hf) => 1 / Math.pow(h, 0.8) / (1 + Math.pow(hf / 1500, 4)), { voices: 3, det: 0.003, vib: 0.002, atk: 0.07 })] },
    bass: { g: 0.6, pan: 0, w: 0.06, a: 0.01, r: 0.12, make: (f) => { const d = tone(f, (h, hf) => 1 / Math.pow(h, 1.1) / (1 + Math.pow(hf / 700, 3)), { dur: 4, voices: 2, det: 0.002, atk: 0.008 }); for (let i = 0; i < d.length; i++) d[i] *= 0.4 + 0.6 * Math.exp(-i / SR / 0.3); return [d]; } },
    chime: { g: 0.46, pan: 0.32, w: 0.8, a: 0.002, r: 1.5, ring: 1, make: (f) => [bell(f, { parts: [[1, 1, 1.2], [2.76, 0.4, 0.5], [5.4, 0.18, 0.2], [2.01, 0.25, 0.8]] })] },
    bianz: { g: 0.5, pan: -0.3, w: 0.7, a: 0.002, r: 1.5, ring: 1, make: (f) => [bell(f, { parts: [[1, 1, 1.4], [1.5, 0.35, 0.7], [2.02, 0.5, 0.9], [3.01, 0.25, 0.4], [4.2, 0.16, 0.2]], click: 0.1 })] },
    // 打擊（音高固定）
    taiko: { g: 0.43, w: 0.3, perc: 1, make: () => [drum({ f0: 135, f1: 58, dur: 0.9, bt: 0.26, noise: 0.9, nt: 0.03, drive: 1.5 })] },
    tom: { g: 0.6, pan: 0.25, w: 0.26, perc: 1, make: () => [drum({ f0: 210, f1: 112, dur: 0.5, bt: 0.13, noise: 0.8, nt: 0.03, drive: 1.3 })] },
    snare: { g: 0.53, pan: -0.15, w: 0.24, perc: 1, make: () => [drum({ f0: 330, f1: 190, dur: 0.35, body: 0.6, bt: 0.06, noise: 2.2, nt: 0.075, nf: 0.75 })] },
    rim: { g: 0.67, pan: 0.35, w: 0.3, perc: 1, make: () => [bell(920, { dur: 0.2, parts: [[1, 1, 0.022], [1.71, 0.7, 0.016], [2.6, 0.3, 0.01]], click: 0.4 })] },
    dum: { g: 0.42, pan: -0.05, w: 0.18, perc: 1, make: () => [drum({ f0: 150, f1: 88, dur: 0.6, bt: 0.17, noise: 0.35, nt: 0.015 })] },
    tek: { g: 0.7, pan: 0.2, w: 0.22, perc: 1, make: () => [drum({ f0: 620, f1: 430, dur: 0.2, body: 0.6, bt: 0.035, noise: 1.8, nt: 0.02, nf: 0.85 })] },
    shaker: { g: 0.4, pan: -0.35, w: 0.1, perc: 1, make: () => [metal({ dur: 0.12, t: 0.045 })] },
    cymbal: { g: 0.85, pan: 0.15, w: 0.4, perc: 1, make: () => [metal({ dur: 2.2, t: 0.9, base: 830, bright: 1 })] },
    gong: { g: 0.87, w: 0.6, perc: 1, make: () => [metal({ dur: 4, t: 2.4, base: 104, bright: 0.2, bend: 0.06 })] }
  };

  // ── 樂譜 ────────────────────────────────────────────────
  // 段落 form：[旋律段, 主奏, 主奏八度, 伴奏層...]；echo:x 以另一樂器輕聲重奏旋律
  const P = { // 十六步鼓型；大寫為重音
    soft: { taiko: 'x.......x.......', rim: '....x.......x...' }, walk: { taiko: 'x.....x...x.....', rim: '....x.....x.x...', shaker: 'x.x.x.x.x.x.x.x.' },
    darb: { dum: 'X.....x.x.......', tek: '...x..x...x.x.xx', shaker: 'x.x.x.x.x.x.x.x.' }, heart: { taiko: 'x..x............' },
    war: { taiko: 'X..x..x.X..x..x.', snare: '....X.......X..x', tom: '..x.......x...xx', shaker: 'x.x.x.x.x.x.x.x.' }, warFill: { taiko: 'X..x..x.X.x.X.x.', snare: '....X..xx.xxXxXX', tom: '..x..x..x.x.xxxx' },
    sand: { dum: 'X..x..X...x.X...', tek: '..x.xx..x.x..xxx', taiko: 'X.....x...X.....', shaker: 'xxxxxxxxxxxxxxxx' }, sandFill: { dum: 'X..x..X.X.X.X.X.', tek: '..x.xx.xxxxxXxXx', taiko: 'X.....x.X...X.X.' },
    epic: { taiko: 'X.....x.X..x....', snare: '........X.......', tom: '....x.x.....x.xx' }, epicFill: { taiko: 'X.....x.X.x.X.X.', snare: '........X...X.XX', tom: '....x.x...xxxxxx' },
    tribal: { taiko: 'X...x...X...x...', tom: '..x..x.x..x..x.x', rim: 'x..x..x.x..x..x.' }
  };
  const TUNES = {
    qingshi: { name: '青石問道', key: 62, bpm: 72, mel: {
      A: ['5:2 3 2 1:2 2 3|5 6 1\':2 6 5:3|2\':2 1\' 6 5 3 2:2|3 5 6 5 3:2 2:2|6:2 5 3 2:2 1 6,|1 2 3 5 6:2 1\':2|3\':2 2\' 1\' 6 5 3:2|2 3 5 2 1:4', '1|6m/1|2m/1|1/5|6m/2m|1/6m|4/1|5/1'],
      B: ['6:3 5 6:2 1\':2|5:4 3:2 2:2|3:3 2 3:2 5:2|2:6 0:2|1:3 2 3:2 5:2|6:4 1\':2 6:2|5:2 3 2 3:2 2:2|1:6 0:2', '6m|1/5|6m|5|1|4|1/5|1'],
      C: ['3\':3 2\' 1\':2 2\':2|6:4 5:2 6:2|1\':3 2\' 1\':2 6:2|5:6 6:2|3\':3 5\' 3\':2 2\':2|1\':2 2\' 1\' 6:4|5:2 6 1\' 2\':2 1\' 6|1\':6 0:2', '1|6m|4|5|1|6m|1/5|1'] },
      form: [['A', 'zheng', 0, 'lh', 'ooh'], ['B', 'xiao', 0, 'arp', 'pad', 'bass'], ['A', 'zheng', 0, 'lh', 'pad', 'bass', 'echo:xiao', 'd:soft'], ['C', 'erhu', 0, 'arp', 'pad', 'bass', 'd:soft', 'gliss'], ['B', 'zheng', 0, 'lh', 'ooh']] },
    qingyun: { name: '雲海御劍', key: 67, bpm: 84, mel: {
      A: ['5:3 6 1\':2 2\':2|3\':4 2\':2 1\':2|2\':3 1\' 6:2 5:2|6:6 0:2|5:3 6 1\':2 3\':2|2\':4 1\':2 6:2|5:2 3 5 6:2 5:2|1\':6 0:2', '1|6m|5/4|6m|1|5/4|1/5|1'],
      B: ['3:2 5 6 5:2 3:2|2:2 3 5 3:4|1:2 2 3 5:2 6:2|5:6 0:2|6:2 1\' 6 5:2 3:2|5:2 6 5 3:2 2:2|1:2 2 3 2:2 5,:2|1:6 0:2', '1|5/1|4|5|4/1|1/5|4/5|1'],
      C: ['1\':3 2\' 3\':2 5\':2|3\':4 2\':2 1\':2|6:2 1\' 2\' 1\':2 6:2|5:6 0:2|1\':3 2\' 3\':2 5\':2|6\':4 5\':2 3\':2|2\':2 3\' 2\' 1\':2 6:2|1\':6 0:2', '1|6m|4|5|1|4/1|5/4|1'] },
      form: [['A', 'dizi', 0, 'harp', 'pad'], ['B', 'zheng', 0, 'lh', 'pad', 'bass', 'd:soft'], ['C', 'erhu', -12, 'harp', 'pad', 'bass', 'd:walk', 'gliss'], ['A', 'dizi', 0, 'harp', 'pad', 'bass', 'd:walk', 'echo:zheng'], ['B', 'xiao', 0, 'harp', 'ooh']] },
    desert: { name: '大漠孤煙', key: 62, bpm: 88, mel: {
      A: ['1:3 b2 3:2 4:2|3:3 b2 1:4|3:2 4 5 b6:2 5:2|4:2 3 4 5:4|5:3 b6 5:2 4:2|3:2 4 3 b2:4|1:2 b2 3 b2:2 b7,:2|1:6 0:2', '1|1|1/b2|4m/1|1|1/b2|1/b7m|1'],
      B: ['5:2 5 b6 5 4 3:2|4:2 4 5 4 3 b2:2|3:2 3 4 3 b2 1:2|b2:2 1 b7, 1:4|5 b6 b7 b6 5:2 4:2|4 5 b6 5 4:2 3:2|3 4 5 4 3:2 b2:2|1:6 0:2', '1|4m/b2|1|b7m/1|1/4m|4m/1|1/b7m|1'],
      C: ['1\':4 b7:2 b6:2|5:6 4:2|b6:3 5 4:2 3:2|4:6 0:2|1\':4 b2\':2 1\':2|b7:3 b6 5:2 4:2|3:2 4 3 b2:2 b7,:2|1:6 0:2', '1/b7m|1|b2/1|4m|1/b2|b7m/1|1/b7m|1'] },
      form: [['A', 'erhu', 0, 'drone', 'd:heart'], ['B', 'pipa', 0, 'drone', 'bass', 'd:darb'], ['A', 'erhu', 0, 'drone', 'bass', 'd:darb', 'arp'], ['C', 'dizi', 0, 'pad', 'bass', 'd:darb', 'arp'], ['B', 'zheng', 0, 'drone', 'd:heart']] },
    forest: { name: '妖林夜行', key: 60, bpm: 66, mel: {
      A: ['6,:3 1 3:2 2:2|1:4 7,:2 6,:2|3:3 5 6:2 5:2|3:6 0:2|6:3 5 3:2 2:2|3:2 2 1 2:4|1:2 2 1 7,:2 5,:2|6,:6 0:2', '6m|4/3m|1/6m|3m|6m/1|1/5|4/3m|6m'],
      B: ['3\':2 0 2\' 1\':2 7:2|6:4 0:4|1\':2 0 7 6:2 5:2|3:4 0:4|4:2 0 5 6:2 1\':2|7:4 5:2 3:2|4:2 3 2 3:2 7,:2|6,:6 0:2', '6m|6m|4/1|3m|4|3m|2m/3m|6m'],
      C: ['6:3 7 1\':2 3\':2|2\':3 1\' 7:2 5:2|6:3 5 4:2 6:2|3:6 0:2|6:3 7 1\':2 3\':2|4\':3 3\' 2\':2 1\':2|7:2 1\' 7 6:2 #5:2|6:6 0:2', '6m|5|4|3m|6m|4/2m|3|6m'] },
      form: [['A', 'xiao', 12, 'ooh', 'd:heart'], ['B', 'bianz', 0, 'ooh', 'bass'], ['C', 'erhu', 0, 'pad', 'bass', 'harp', 'd:heart'], ['A', 'zheng', 0, 'lh', 'ooh', 'bass', 'd:soft'], ['B', 'chime', 0, 'ooh', 'd:heart']] },
    ice: { name: '極北寒天', key: 62, bpm: 64, mel: {
      A: ['3\':4 2\':2 3\':2|6:6 0:2|2\':4 1\':2 2\':2|5:6 0:2|1\':4 7:2 1\':2|6:4 3:4|4:3 5 6:2 1\':2|7:6 0:2', '6m|6m|5|1|4|6m|2m/4|3m'],
      B: ['6:3 7 1\':4|7:3 6 5:4|6:3 5 3:4|2:4 3:4|6:3 7 1\':2 3\':2|2\':3 1\' 7:4|6:2 7 1\' 7:2 5:2|6:6 0:2', '6m|3m|4|5/1|6m|5|4/3m|6m'],
      C: ['3\':4 5\':2 3\':2|2\':6 1\':2|1\':3 2\' 3\':2 1\':2|7:6 0:2|6:3 1\' 3\':2 6\':2|5\':4 3\':2 2\':2|1\':2 2\' 1\' 7:2 5:2|6:6 0:2', '6m/1|5|4|3m|6m|1/5|4/3m|6m'] },
      form: [['A', 'chime', 0, 'ooh'], ['B', 'xiao', 0, 'ooh', 'ice', 'bass'], ['C', 'erhu', -12, 'pad', 'ice', 'bass', 'd:heart'], ['A', 'zheng', 0, 'lh', 'ooh', 'echo:chime'], ['B', 'erhu', 0, 'pad', 'harp', 'bass', 'd:soft']] },
    heaven: { name: '天闕流光', key: 65, bpm: 78, mel: {
      A: ['3\':2 2\' 1\' 2\':2 5:2|6:2 1\' 2\' 1\':4|6:2 5 3 5:2 6:2|5:6 0:2|3\':2 2\' 1\' 2\':2 3\':2|5\':3 3\' 2\':4|1\':2 2\' 3\' 2\':2 6:2|1\':6 0:2', '1/5|4|6m/1|5|1/5|1/5|6m/5|1'],
      B: ['1\':4 6:2 5:2|3:3 5 6:4|1\':4 2\':2 3\':2|2\':6 0:2|3\':4 2\':2 1\':2|6:3 1\' 5:4|6:2 1\' 6 5:2 2:2|1:6 0:2', '4|6m|4|5|6m|4/1|2m/5|1'],
      C: ['5\':4 3\':2 2\':2|3\':6 1\':2|2\':3 1\' 6:2 1\':2|5:6 0:2|5\':4 6\':2 5\':2|3\':4 2\':2 1\':2|2\':2 3\' 2\' 1\':2 6:2|1\':6 0:2', '1|6m|5/4|5|1|6m|5/4|1'] },
      form: [['A', 'zheng', 0, 'harp', 'ooh'], ['B', 'dizi', 0, 'harp', 'pad', 'bass'], ['C', 'erhu', -12, 'harp', 'pad', 'choir', 'bass', 'd:soft', 'gliss'], ['A', 'chime', 0, 'harp', 'pad', 'bass', 'd:walk'], ['B', 'xiao', 0, 'lh', 'ooh']] },

    b_blade: { name: '破枷決戰・燃魂', boss: 1, key: 62, bpm: 146, mel: {
      A: ['6 6 1\' 2\' 3\':2 2\' 1\'|2\' 1\' 6 5 3:2 5 6|1\' 2\' 3\' 5\' 6\':2 5\' 3\'|2\' 3\' 2\' 1\' 6:2 1\' 2\'|3\' 3\' 5\' 6\' 6\' 5\' 3\' 2\'|4\' 3\' 2\' 1\' 3\':2 2\' 3\'|5\' 6\' 5\' 3\' 2\' 1\' 6 1\'|2\' 3\' 5\' 3\' 6:2 5 6', '6m|5/3m|1/6m|5/6m|6m/1|4/1|1/4|5/6m'],
      B: ['6:3 3\' 3\':4|2\':3 1\' 2\':2 5:2|6:3 1\' 3\':2 2\':2|7:4 #5:4|6:3 3\' 3\':2 5\':2|6\':3 5\' 4\':2 3\':2|2\':2 3\' 2\' 1\':2 7:2|6:6 0:2', '6m|5|4|3|6m|4|5/3|6m'],
      C: ['6:2 0 6 1\':2 7:2|6:2 5:2 3:4|4:2 0 4 6:2 5:2|3:6 0:2|6:2 0 6 1\':2 2\':2|3\':2 2\':2 1\':4|7:2 1\' 7 #5:4|6:2 3 3 6:2 0:2', '6m|6m/3m|4|3m|6m|5/4|3|6m'] },
      form: [['A', 'suona', 0, 'dbl:zheng', 'spic', 'drive', 'd:war'], ['B', 'erhu', 0, 'pad', 'strum', 'drive', 'd:war'], ['A', 'erhu', 0, 'dbl:pipa', 'spic', 'pad', 'drive', 'd:war'], ['C', 'horn', -12, 'choir', 'drive', 'd:tribal'], ['B', 'suona', 0, 'dbl:erhu', 'choir', 'spic', 'drive', 'd:war']] },
    b_sand: { name: '狂沙', boss: 1, key: 62, bpm: 134, mel: {
      A: ['1 1 b2 3 4 3 b2:2|1 1 b2 3 b2 1 b7,:2|1 1 3 4 5 4 3:2|4 3 b2 3 1:4|5 5 b6 5 4 3 4:2|b6 5 4 5 4 3 b2:2|3 4 3 b2 1 b7, b2:2|1:2 1 1 1:2 0:2', '1/b2|1/b7m|1|b2/1|1/4m|b2|1/b7m|1'],
      B: ['1\':3 b7 b6:2 5:2|b6:3 5 4:4|5:3 4 3:2 b2:2|3:6 0:2|1\':3 b2\' 1\':2 b7:2|b6:2 b7 b6 5:4|4:2 5 4 3:2 b2:2|1:6 0:2', '1/b2|b2|1|1|1/b7m|b2/1|4m/1|1'],
      C: ['1:2 0 1 b2:2 1:2|3:2 b2:2 1:4|4:2 0 4 5:2 4:2|3:6 0:2|5:2 0 5 b6:2 5:2|4:2 3:2 b2:4|b7,:2 1 b2 3:2 b2:2|1:2 1 1 1:2 0:2', '1|1|4m|1|1|b2|b7m/1|1'] },
      form: [['A', 'pipa', 12, 'dbl:zheng', 'drive', 'd:sand'], ['B', 'suona', 0, 'pad', 'strum', 'drive', 'd:sand'], ['A', 'erhu', 0, 'dbl:pipa', 'spic', 'drive', 'd:sand'], ['C', 'horn', 0, 'choir', 'drive', 'd:tribal'], ['B', 'erhu', 0, 'dbl:zheng', 'choir', 'spic', 'drive', 'd:sand']] },
    b_moon: { name: '妖月', boss: 1, key: 65, bpm: 142, mel: {
      A: ['6 3\' 2\' 1\' 7 1\' 6:2|7 1\' 2\' 4\' 3\' 2\' 7:2|1\' 2\' 3\' 1\' 6 1\' 2\':2|7 6 #5 7 3:4|6 3\' 2\' 1\' 2\' 3\' 4\':2|5\' 4\' 3\' 2\' 1\' 2\' 3\':2|4\' 3\' 2\' 1\' 7 #5 7:2|6:2 6 6 6:2 0:2', '6m|5|6m/2m|3|6m/2m|1|2m/3|6m'],
      B: ['3\':4 6\':2 5\':2|4\':3 3\' 2\':4|2\':4 5\':2 4\':2|3\':6 0:2|1\':4 3\':2 2\':2|1\':3 7 6:4|7:3 1\' 2\':2 7:2|6:6 0:2', '6m|2m|5|1|4|6m|3|6m'],
      C: ['6:2 0 6 7:2 1\':2|7:2 #5:2 3:4|4:2 0 4 6:2 1\':2|7:6 0:2|1\':2 0 1\' 2\':2 3\':2|4\':2 3\':2 2\':4|7:2 1\' 7 #5:2 7:2|6:2 6 6 6:2 0:2', '6m|3|4|3|6m|2m|3|6m'] },
      form: [['A', 'pipa', 0, 'dbl:zheng', 'pad', 'drive', 'd:war'], ['B', 'erhu', -12, 'choir', 'strum', 'drive', 'd:war'], ['A', 'dizi', 0, 'dbl:pipa', 'spic', 'drive', 'd:war'], ['C', 'bianz', 0, 'choir', 'drive', 'd:tribal'], ['B', 'erhu', -12, 'dbl:horn', 'choir', 'spic', 'drive', 'd:war']] },
    jiguan: { name: '天機輪轉', key: 57, bpm: 96, mel: {
      A: ['6:2 6 1\' 3\':2 2\' 1\'|2\':3 1\' 6:4|5:2 5 6 1\':2 6 5|3:6 5:2|6:2 6 1\' 3\':2 5\' 3\'|2\':3 3\' 1\':4|6:2 1\' 6 5:2 3 5|6:6 0:2', '6m|4|1/5|1|6m|4|6m/1|6m'],
      B: ['3\':3 2\' 1\':2 6:2|1\':4 2\':2 1\':2|6:3 5 3:2 5:2|6:6 0:2|3\':3 5\' 6\':2 5\':2|3\':4 2\':2 1\':2|2\':2 3\' 2\' 1\':2 7:2|6:6 0:2', '6m|4|1|6m|6m|1|5|6m'],
      C: ['6 3 6 1\' 7 3 7 2\'|1\' 6 1\' 3\' 2\':2 1\':2|6 4 6 1\' 6 4 6 1\'|7 3 #5 7 3\':4|6 3 6 1\' 7 3 7 2\'|3\':4 5\':4|4\':2 3\' 2\' 1\':2 2\':2|1\':2 7:2 6:4', '6m/5|6m|4|3|6m/5|1|4|6m'] },
      form: [['A', 'pipa', 0, 'lh', 'pad', 'bass', 'd:soft'], ['B', 'xiao', 0, 'arp', 'pad', 'bass', 'd:soft'], ['C', 'chime', 0, 'arp', 'bass', 'd:tribal'], ['A', 'zheng', 0, 'dbl:pipa', 'lh', 'pad', 'bass', 'd:soft'], ['B', 'erhu', 0, 'arp', 'pad', 'bass', 'd:tribal']] },
    b_engine: { name: '玄武開城', boss: 1, key: 62, bpm: 134, mel: {
      A: ['6 6 3\' 6 2\' 6 1\' 6|7 5 2\' 5 7 5 2\':2|4 4 1\' 4 6 4 1\':2|3 #5 7 #5 3\':4|6 6 3\' 6 5\' 6 3\' 6|2\':3 3\' 5\':4|4\':2 3\' 2\' 1\' 6 4:2|6:6 0:2', '6m|5|4|3|6m|5|4|6m'],
      B: ['6:4 1\':4|3\':6 2\' 1\'|2\':4 5:4|7:6 5:2|6:4 1\':4|4\':6 3\' 2\'|3\':4 #5:4|6:6 0:2', '6m|6m|5|5|4|4|3|6m'],
      C: ['6\':3 5\' 3\':4|5\':3 3\' 2\':4|4\':2 3\' 2\' 1\':2 4\':2|3\':2 2\' 7 #5:4|6\':3 5\' 3\':4|2\':2 3\' 5\' 6\':4|4\':2 3\':2 2\':2 7:2|6:6 0:2', '6m|5|4|3|6m|4|2m/3|6m'] },
      form: [['A', 'pipa', 0, 'dbl:zheng', 'spic', 'drive', 'd:epic'], ['B', 'horn', -12, 'choir', 'spic', 'drive', 'd:epic'], ['C', 'suona', -12, 'dbl:horn', 'choir', 'drive', 'd:epic'], ['A', 'chime', 0, 'dbl:pipa', 'bass', 'd:tribal'], ['B', 'erhu', 0, 'dbl:horn', 'choir', 'spic', 'drive', 'd:epic']] },
    b_doom: { name: '天劫', boss: 1, key: 63, bpm: 126, mel: {
      A: ['6:3 1\' 3\':4|2\':3 1\' 7:4|1\':3 6 4\':4|3\':6 0:2|6:3 1\' 3\':2 6\':2|5\':3 3\' 2\':4|4\':2 3\' 2\' 1\':2 7:2|6:6 0:2', '6m|5|4|1|6m|1/5|2m/3|6m'],
      B: ['6 7 1\' 7 6 3 6:2|5 6 7 6 5 2 5:2|4 5 6 5 4 1 4:2|3 #5 7 #5 3:4|6 7 1\' 2\' 3\' 2\' 1\':2|7 1\' 2\' 3\' 5\' 3\' 2\':2|4\' 3\' 2\' 1\' 7 1\' 7:2|6:2 6 6 6:2 0:2', '6m|5|4|3|6m|5|2m/3|6m'],
      C: ['6:4 3\':4|2\':4 5:4|6:4 4\':4|3\':4 #5:4|6:4 3\':4|5\':4 2\':4|4\':2 3\':2 2\':2 7:2|6:6 0:2', '6m|5|4|3|6m|5|2m/3|6m'] },
      form: [['A', 'horn', -12, 'choir', 'spic', 'drive', 'd:epic'], ['B', 'zheng', 0, 'dbl:spicc', 'pad', 'drive', 'd:epic'], ['A', 'erhu', -12, 'dbl:horn', 'choir', 'spic', 'drive', 'd:epic'], ['C', 'chime', 0, 'choir', 'bass', 'd:tribal'], ['B', 'pipa', 0, 'dbl:zheng', 'choir', 'spic', 'drive', 'd:epic']] },
    b_wan: { name: '萬法歸一', boss: 1, key: 57, bpm: 66, mel: {
      A: ['6:6 0:2|3:6 0:2|5:4 3:4|2:6 0:2|1\':6 0:2|7:4 3:4|3:6 0:2|6:6 0:2', '6m|6m|1|5|4|3|6m|6m'],
      B: ['3\':6 0:2|2\':4 7:4|6:6 0:2|3:6 0:2|4:4 6:4|5:4 2:4|1\':6 0:2|6:6 0:2', '6m|5|4|3|4|5|6m|6m'] },
      form: [['A', 'zheng', 0, 'd:heart'], ['B', 'xiao', 0, 'ooh', 'd:heart'], ['A', 'chime', 0, 'ooh', 'd:heart'], ['B', 'zheng', 0, 'ooh', 'd:heart'], ['A', 'xiao', 0, 'd:heart']] },
    // 最終戰【鴻蒙道祖】；八十一道金光升起後換成 b_dawn（青石鎮的旋律），打完之後青石鎮放 dawn
    b_hong: { name: '天道', boss: 1, key: 58, bpm: 136, mel: {
      A: ['6:4 3\':3 2\'|1\':2 7:2 6:4|4:4 1\':3 6|3:6 0 3|6:4 3\':3 5\'|5\':2 2\' 1\' 2\':4|4\':2 3\' 2\' 1\':2 7:2|6:6 0:2', '6m|6m|4|3m|6m/1|5|2m/3|6m'],
      B: ['3\':3 2\' 3\':2 5\':2|6\':4 4\':2 3\':2|2\':3 1\' 2\':2 5\':2|3\':6 0:2|1\':3 7 1\':2 3\':2|4\':3 3\' 2\':2 1\':2|7:2 1\' 2\' 3\':2 #5:2|6:6 0:2', '6m|4|5|3m|6m|2m|3|6m'],
      C: ['6 3\' 2\' 3\' 1\' 3\' 6 3\'|6 3\' 2\' 3\' 5\' 3\' 2\' 1\'|4 1\' 6 1\' 4 1\' 4\' 1\'|3 7 #5 7 3\':2 2\' 7|6 3\' 1\' 3\' 6\' 5\' 3\' 1\'|5\' 2\' 7 2\' 5\' 2\' 1\' 7|1\' 4 6 1\' 7 3 #5 7|6:2 6 6 6:2 0:2', '6m|6m|4|3|6m|5|4/3|6m'],
      D: ['6:4 1\':4|4\':4 1\':4|2\':4 5:4|3\':6 2\' 7|6:4 6\':4|5\':4 2\':4|3\':4 #5:4|6:6 0:2', '6m|4|5|3|6m|5|3|6m'] },
      form: [['A', 'horn', -12, 'choir', 'spic', 'drive', 'd:epic'], ['C', 'zheng', 0, 'dbl:pipa', 'choir', 'drive', 'd:war'], ['B', 'suona', -12, 'dbl:erhu', 'choir', 'spic', 'drive', 'd:epic'], ['D', 'bianz', 0, 'choir', 'pad', 'drive', 'd:tribal'], ['A', 'erhu', 0, 'dbl:horn', 'choir', 'strum', 'spic', 'drive', 'd:war']] },
    b_dawn: { name: '八十一盞燈', boss: 1, key: 62, bpm: 140, mel: {
      A: ['5:2 3 2 1:2 2 3|5 6 1\':2 6 5:3|2\':2 1\' 6 5 3 2:2|3 5 6 5 3:2 2:2|6:2 5 3 2:2 1 6,|1 2 3 5 6:2 1\':2|3\':2 2\' 1\' 6 5 3:2|2 3 5 2 1:4', '1|6m/1|2m/1|1/5|6m/2m|1/6m|4/1|5/1'],
      C: ['3\':3 2\' 1\':2 2\':2|6:4 5:2 6:2|1\':3 2\' 1\':2 6:2|5:6 6:2|3\':3 5\' 3\':2 2\':2|1\':2 2\' 1\' 6:4|5:2 6 1\' 2\':2 1\' 6|1\':6 0:2', '1|6m|4|5|1|6m|1/5|1'],
      D: ['5\':4 3\':2 2\':2|1\':4 6:2 1\':2|2\':3 3\' 2\':2 5:2|3\':6 0:2|5\':4 6\':2 5\':2|3\':4 2\':2 1\':2|2\':2 3\' 5\' 2\':4|1\':6 0:2', '1|4|5|1|1|6m|5|1'] },
      form: [['A', 'suona', -12, 'dbl:erhu', 'choir', 'spic', 'drive', 'd:epic'], ['C', 'erhu', 0, 'dbl:horn', 'choir', 'strum', 'drive', 'd:war'], ['D', 'suona', -12, 'dbl:zheng', 'choir', 'spic', 'drive', 'd:epic'], ['A', 'zheng', 0, 'dbl:pipa', 'choir', 'pad', 'drive', 'd:war'], ['D', 'erhu', -12, 'dbl:horn', 'choir', 'spic', 'strum', 'drive', 'd:epic']] },
    // 第二部・殘：碎掉的星空（地區曲）與五魔戰曲
    can: { name: '碎星', key: 57, bpm: 60, mel: {
      A: ['6:4 3\':4|2\':3 1\' 7:4|6:3 5 3:4|5:6 0:2|4:3 6 1\':4|7:3 5 2:4|3:4 #5:2 7:2|6:6 0:2', '6m|5|6m|3m|4|5|3|6m'],
      B: ['3\':2 0:2 6\':2 0:2|5\':2 0 3\' 2\':4|1\':2 0:2 4\':2 3\':2|2\':6 0:2|1\':2 0 2\' 3\':4|6\':3 5\' 3\':4|2\':2 1\':2 7:4|6:6 0:2', '6m|1|4|5|6m|1|4/3|6m'] },
      form: [['A', 'xiao', 0, 'ooh', 'pad'], ['B', 'bianz', 0, 'harp', 'ooh'], ['A', 'erhu', -12, 'harp', 'pad', 'bass'], ['B', 'chime', 0, 'harp', 'pad', 'bass', 'd:heart'], ['A', 'zheng', 0, 'lh', 'ooh']] },
    b_can: { name: '破鎖者', boss: 1, key: 60, bpm: 142, mel: {
      A: ['6:2 6 1\' 6:2 3\' 2\'|1\':2 7 1\' 7:2 5 3|4:2 4 6 4:2 1\' 7|6:2 #5 6 7:2 3:2|6:2 6 1\' 6:2 5\' 3\'|2\':2 3\' 2\' 1\':2 7 5|4\':2 3\' 1\' 2\':2 7 #5|6:6 0:2', '6m|5|4|3|6m|5|2m/3|6m'],
      B: ['3\':3 1\' 6:4|2\':3 7 5:4|1\':3 6 4:2 6:2|7:6 0:2|3\':3 5\' 6\':4|5\':3 3\' 2\':4|4\':2 3\':2 2\':2 1\' 7|6:6 0:2', '6m|5|4|3|6m|1/5|2m/3|6m'],
      C: ['6 1\' 3\' 1\' 6 1\' 3\' 6\'|5 7 2\' 7 5 7 2\' 5\'|4 6 1\' 6 4 6 1\' 4\'|3 #5 7 #5 3 #5 7 3\'|6 1\' 3\' 6\' 5\' 3\' 1\' 6|7 2\' 5\' 2\' 7 5 7 2\'|1\' 6 4 6 2\' 7 #5 7|6:2 6 6 6:2 0:2', '6m|5|4|3|6m|5|4/3|6m'] },
      form: [['A', 'horn', -12, 'choir', 'spic', 'drive', 'd:war'], ['C', 'zheng', 0, 'dbl:pipa', 'bass', 'drive', 'd:tribal'], ['B', 'suona', -12, 'dbl:erhu', 'choir', 'spic', 'drive', 'd:epic'], ['A', 'erhu', 0, 'dbl:horn', 'choir', 'strum', 'spic', 'drive', 'd:war'], ['B', 'bianz', 0, 'dbl:horn', 'choir', 'pad', 'drive', 'd:epic']] },
    // 第二部・神域：浮在雲海上的七座大殿（地區曲）與七神戰曲
    shen: { name: '七殿鐘聲', key: 64, bpm: 68, mel: {
      A: ['1\':4 5:4|6:3 1\' 2\':4|3\':3 2\' 1\':2 6:2|5:6 0:2|6:4 1\':4|2\':3 3\' 5\':4|3\':2 2\' 1\' 6:2 2\':2|1\':6 0:2', '1|4|6m|1/5|4|5/3m|2m/5|1'],
      B: ['3\':2 5\' 3\' 2\':4|1\':2 2\' 1\' 6:4|5:2 6 1\' 2\':2 3\':2|2\':6 0:2|6\':3 5\' 3\':4|5\':2 3\' 2\' 1\':4|6:2 1\' 2\' 3\':2 2\':2|1\':6 0:2', '1/5|6m|1/5|5|6m/3m|4/1|2m/5|1'],
      C: ['6:4 3\':3 2\'|1\':3 2\' 6:4|5:3 6 1\':2 3\':2|2\':6 0:2|6:4 3\':3 5\'|6\':3 5\' 3\':4|2\':2 3\' 2\' 1\':2 6:2|1\':6 0:2', '6m|4|1|5|6m|4/1|2m/4|1'] },
      form: [['A', 'bianz', 0, 'ooh', 'pad'], ['B', 'xiao', 0, 'harp', 'ooh', 'bass'], ['C', 'erhu', -12, 'harp', 'pad', 'choir', 'bass', 'd:soft', 'gliss'], ['A', 'zheng', 0, 'lh', 'pad', 'bass', 'echo:chime'], ['B', 'dizi', 0, 'harp', 'pad', 'choir', 'bass', 'd:walk']] },
    b_shen: { name: '七曜', boss: 1, key: 62, bpm: 138, mel: {
      A: ['6:3 6 3\':4|5\':3 3\' 2\':4|1\':2 2\' 3\' 1\':2 6:2|7:3 1\' 2\':2 5:2|6:3 6 3\':2 5\':2|6\':3 5\' 4\':2 3\':2|2\':2 3\' 4\' 3\':2 #5:2|6:6 0:2', '6m|1/5|4|5|6m|4|2m/3|6m'],
      B: ['5\':4 3\':2 5\':2|6\':3 5\' 3\':4|4\':3 3\' 2\':2 1\':2|2\':6 5:2|1\':3 2\' 3\':2 5\':2|6\':4 5\':2 3\':2|2\':2 3\' 2\' 1\':2 7:2|6:6 0:2', '1|6m|4|5|1|4/6m|2m/5|6m'],
      C: ['6 1\' 2\' 3\' 6 1\' 2\' 3\'|5 7 2\' 3\' 5 7 2\' 5\'|4 6 1\' 2\' 4 6 1\' 3\'|3 5 7 2\' 3\':2 2\' 7|6 1\' 3\' 5\' 6\' 5\' 3\' 1\'|5\' 2\' 7 2\' 5\' 3\' 2\' 7|1\' 6 4 6 2\' 7 #5 7|6:2 6 6 6:2 0:2', '6m|5|4|3m|6m|5|4/3|6m'],
      D: ['6:4 5:4|1\':4 2\':4|3\':6 2\' 1\'|2\':4 5:4|6:4 1\':4|3\':4 5\':4|4\':4 #5:4|6:6 0:2', '6m/1|4/5|6m|5|4|1|2m/3|6m'] },
      form: [['A', 'horn', -12, 'choir', 'spic', 'drive', 'd:epic'], ['C', 'zheng', 0, 'dbl:pipa', 'pad', 'drive', 'd:war'], ['B', 'suona', -12, 'dbl:erhu', 'choir', 'spic', 'drive', 'd:epic'], ['D', 'bianz', 0, 'dbl:chime', 'choir', 'pad', 'drive', 'd:tribal'], ['B', 'erhu', 0, 'dbl:horn', 'choir', 'strum', 'spic', 'drive', 'd:war']] },
    // 第二部・世界壁壘：一道牆、一盞燈、一個人（地區曲），烽火（五關守將）與守界人
    bi: { name: '長夜一燈', key: 57, bpm: 62, mel: {
      A: ['6:4 1\':2 2\':2|2\':3 1\' 7:2 5:2|6:3 5 4:2 6:2|3:6 0:2|3\':4 2\':2 1\':2|1\':2 5\' 3\' 2\':4|4\':2 3\' 2\' 1\':2 7:2|6:6 0:2', '6m|5|4|3|6m|1/5|2m/3|6m'],
      B: ['1\':3 2\' 4\':2 3\':2|3\':3 2\' 1\':4|2\':3 3\' 4\':2 6\':2|5\':3 3\' 7:4|1\':2 7 1\' 3\':4|2\':2 1\' 2\' 5\':4|4\':2 3\' 1\' 7:2 #5:2|6:6 0:2', '4|1|2m|3m|6m|5|4/3|6m'],
      C: ['5:2 1\' 2\' 3\':4|2\':2 3\' 2\' 7:4|1\':2 7 1\' 6:4|5:6 0:2|6:2 1\' 2\' 4\':4|3\':2 5\' 3\' 1\':4|2\':3 3\' 2\':2 7:2|1\':6 0:2', '1|5|6m|3m|4|1|2m/5|1'] },
      form: [['A', 'xiao', 0, 'drone', 'ooh'], ['B', 'erhu', -12, 'harp', 'pad', 'bass', 'd:heart'], ['C', 'zheng', 0, 'lh', 'pad', 'ooh'], ['A', 'horn', -12, 'pad', 'choir', 'bass', 'd:soft'], ['C', 'xiao', 0, 'harp', 'pad', 'bass', 'echo:bianz', 'd:heart']] },
    b_bi: { name: '烽火', boss: 1, key: 59, bpm: 146, mel: {
      A: ['6 6 1\' 6 3\' 3\' 2\' 1\'|2\':2 7 5 2\':2 1\' 7|1\':2 6 4 6 1\' 4\' 3\'|3\':2 2\' 7 #5:2 7:2|6 6 1\' 3\' 6\':2 5\' 3\'|5\':2 3\' 1\' 2\' 3\' 5\' 2\'|4\':2 3\' 2\' 3\' 2\' 7 #5|6:4 6 6 6:2', '6m|5|4|3|6m|1/5|2m/3|6m'],
      B: ['6\':3 5\' 4\':2 1\':2|5\':3 4\' 2\':4|3\':3 5\' 7\':2 5\':2|6\':6 5\' 3\'|4\':3 3\' 4\':2 6\':2|5\':2 4\' 2\' 5\':4|3\':2 #5\' 3\' 7:2 #5:2|6:6 0:2', '4|5|3m|6m|4|5|3|6m'],
      C: ['6 1\' 3\' 6 1\' 3\' 6 3\'|4 6 1\' 4 6 1\' 4 1\'|5 7 2\' 5 7 2\' 5 2\'|3 #5 7 3 #5 7 3\' 7|6 3\' 1\' 3\' 6\' 3\' 1\' 3\'|4\' 1\' 6 1\' 4\' 6\' 4\' 1\'|2\' 4\' 6\' 4\' 3\' 7 #5 7|6:2 6 6 3\':2 0:2', '6m|4|5|3|6m|4|2m/3|6m'] },
      form: [['A', 'horn', -12, 'choir', 'spic', 'drive', 'd:war'], ['C', 'pipa', 0, 'dbl:zheng', 'bass', 'drive', 'd:tribal'], ['B', 'suona', -12, 'dbl:erhu', 'choir', 'spic', 'drive', 'd:epic'], ['A', 'suona', -12, 'dbl:horn', 'choir', 'strum', 'spic', 'drive', 'd:war'], ['B', 'horn', -12, 'dbl:erhu', 'choir', 'pad', 'drive', 'd:epic']] },
    b_jie: { name: '守界人', boss: 1, key: 57, bpm: 132, mel: {
      A: ['6:3 6 1\':2 2\':2|2\':3 1\' 7:2 5:2|6:3 5 4 5 6 1\'|7:3 #5 3:4|3\':3 3\' 5\':2 6\':2|5\':3 3\' 2\':4|4\':3 3\' 2\':2 7:2|6:6 0:2', '6m|5|4|3|6m|1/5|2m/3|6m'],
      B: ['1\':3 2\' 4\':2 6\':2|5\':3 4\' 2\':4|3\':3 5\' 7\':2 5\':2|6\':6 0:2|6\':3 5\' 4\':2 3\':2|5\':3 3\' 1\':4|2\':2 4\' 3\' 2\':2 7:2|1\':2 7:2 6:4', '4|5|1/3m|6m|4|1|2m/5|6m'],
      C: ['6 3\' 2\' 1\' 6 3\' 2\' 1\'|4 3\' 2\' 1\' 4 4\' 3\' 1\'|5 2\' 1\' 7 5 5\' 4\' 2\'|3 3\' 2\' 7 #5 7 3\' #5\'|6 6\' 5\' 3\' 1\' 3\' 5\' 6\'|1\' 5\' 3\' 1\' 7 2\' 5\' 7\'|6\' 4\' 1\' 6 #5 7 3\' #5\'|6\':2 3\' 1\' 6:2 0:2', '6m|4|5|3|6m|1/5|4/3|6m'] },
      form: [['A', 'erhu', -12, 'choir', 'bass', 'drive', 'd:tribal'], ['C', 'zheng', 0, 'dbl:bianz', 'choir', 'spic', 'drive', 'd:war'], ['B', 'suona', -12, 'dbl:horn', 'choir', 'spic', 'drive', 'd:epic'], ['A', 'horn', -12, 'dbl:erhu', 'choir', 'strum', 'spic', 'drive', 'd:war'], ['B', 'erhu', 0, 'dbl:suona', 'choir', 'pad', 'strum', 'drive', 'd:epic']] },
    // 第二部・混沌天外：三千雙眼看著你走過去（地區曲）與四魔神戰曲
    san: { name: '三千雙眼', key: 55, bpm: 56, mel: {
      A: ['3\':6 2\' 1\'|2\':4 6:4|1\':3 2\' 4\':2 3\':2|7:6 0:2|6:4 3\':2 5\':2|6\':3 5\' 2\':4|4\':2 3\' 1\' 7:2 #5:2|6:6 0:2', '6m|4|2m|3|6m|5|4/3|6m'],
      B: ['1\':2 3\':2 6\':4|5\':3 4\' 3\':2 2\':2|2\':3 3\' 4\':2 6\':2|5\':4 7:4|1\':2 7 1\' 3\':4|2\':2 5\':2 2\' 1\' 7:2|6:2 1\':2 4\':2 3\':2|3\':6 0:2', '4|1|2m|3m|6m|5|2m/3|6m'],
      C: ['6:2 0:2 3\':2 0:2|7:2 0:2 2\':2 5\':2|1\':2 0:2 4\':2 3\':2|3\':6 0:2|6:2 0:2 6\':2 5\':2|4\':2 0:2 2\':2 1\':2|7:2 1\' 2\' 3\':2 #5\':2|6\':6 0:2', '6m|5|4|1|6m|2m|3|6m'] },
      form: [['C', 'bianz', 0, 'drone', 'ooh'], ['A', 'xiao', 0, 'drone', 'ooh', 'pad'], ['B', 'erhu', -12, 'harp', 'pad', 'bass', 'd:heart'], ['A', 'horn', -12, 'pad', 'choir', 'bass', 'd:soft'], ['B', 'zheng', 0, 'lh', 'pad', 'ooh', 'echo:chime']] },
    b_time: { name: '三更', boss: 1, key: 59, bpm: 140, mel: {
      A: ['6 6\' 6 6\' 6 5\' 3\' 2\'|5 5\' 5 5\' 2\' 3\' 2\' 7|4 4\' 4 4\' 1\' 2\' 1\' 6|3 3\' 3 3\' 7 1\' 7 #5|6 6\' 6 6\' 6 1\' 3\' 6\'|1\' 5\' 3\' 5\' 2\' 5\' 7 2\'|4\' 4\' 3\' 2\' 3\' 3\' 2\' 7|6:2 6 6 6:2 0:2', '6m|5|4|3|6m|1/5|2m/3|6m'],
      B: ['6:4 3\':4|2\':3 3\' 5\':2 2\':2|4\':4 1\':2 6:2|3\':6 #5\':2|6\':4 5\':2 3\':2|5\':3 4\' 2\':4|1\':2 2\' 3\' 4\':2 #5\':2|6\':6 0:2', '6m|5|4|3|6m|5|4/3|6m'],
      C: ['6\':2 5\' 3\' 1\':2 6:2|5\':2 4\' 2\' 7:2 5:2|4\':2 3\' 1\' 6:2 4:2|3\':2 2\' 7 #5:2 3:2|1\' 3\' 6\' 3\' 1\' 3\' 5\' 3\'|7 2\' 5\' 2\' 7 2\' 4\' 2\'|2\' 4\' 6\' 4\' 3\' #5\' 7\' #5\'|6\':2 3\' 1\' 6:2 0:2', '6m|5|4|3|6m|5|2m/3|6m'] },
      form: [['A', 'pipa', 0, 'dbl:bianz', 'choir', 'bass', 'drive', 'd:tribal'], ['B', 'horn', -12, 'dbl:erhu', 'choir', 'spic', 'drive', 'd:epic'], ['C', 'zheng', 0, 'dbl:chime', 'pad', 'spic', 'drive', 'd:war'], ['A', 'suona', -12, 'dbl:pipa', 'choir', 'strum', 'drive', 'd:war'], ['B', 'erhu', 0, 'dbl:horn', 'choir', 'spic', 'strum', 'drive', 'd:epic']] },
    b_space: { name: '咫尺天涯', boss: 1, key: 62, bpm: 128, mel: {
      A: ['6:3 3\':3 2\':2|5\':3 2\':3 1\':2|4\':3 1\':3 6:2|3\':3 7:3 5:2|6:3 6\':3 5\':2|3\':3 5\':3 2\':2|4\':3 2\':3 7:2|6:6 0:2', '6m|5|4|3m|6m|1|2m/3|6m'],
      B: ['1\':3 3\':3 5\':2|7:3 2\':3 5\':2|6:3 1\':3 4\':2|6\':3 5\':3 3\':2|4\':3 6\':3 1\'\':2|7\':3 5\':3 2\':2|3\':3 4\':2 3\' 2\' 7|6:6 0:2', '1|5|4|6m|4|5|3m/5|6m'],
      C: ['6 1\' 3\' 6\' 3\' 1\' 6 3|4 6 1\' 4\' 1\' 6 4 1|5 7 2\' 5\' 2\' 7 5 2|3 5 7 3\' 7 5 3 7,|6 3\' 2\' 3\' 6\' 3\' 2\' 3\'|4 1\' 7 1\' 4\' 1\' 7 1\'|2 6 4 6 3 7 #5 7|6:2 3\' 6\' 3\':2 0:2', '6m|4|5|3m|6m|4|2m/3|6m'] },
      form: [['A', 'xiao', 0, 'dbl:zheng', 'harp', 'choir', 'bass', 'drive', 'd:tribal'], ['C', 'zheng', 0, 'dbl:harp', 'ooh', 'spic', 'drive', 'd:epic'], ['B', 'erhu', -12, 'dbl:dizi', 'choir', 'pad', 'spic', 'drive', 'd:epic'], ['A', 'horn', -12, 'dbl:erhu', 'choir', 'strum', 'spic', 'drive', 'd:war'], ['B', 'suona', -12, 'dbl:zheng', 'choir', 'spic', 'strum', 'drive', 'd:epic']] },
    b_ruin: { name: '滅世', boss: 1, key: 57, bpm: 156, mel: {
      A: ['6 6 6 1\' 6 6 b7 6|6 6 6 3\' 2\' 1\' 2\' 7|4 4 4 6 4 4 1\' 6|3 3 3 #5 7 7 2\' 7|6 6 6\' 6 5\' 6 3\' 6|5 5 5\' 5 3\' 5 2\' 5|4\':2 3\' 2\' 3\':2 2\' 7|6 6 6:2 6 6 6:2', '6m|6m|4|3|6m|5|4/3|6m'],
      B: ['3\':3 6\' 5\':2 3\':2|4\':3 3\' 2\':2 1\':2|2\':3 5\' 4\':2 2\':2|3\':4 #5\':2 7\':2|6\':3 5\' 3\':2 1\':2|4\':3 6\' 5\':2 4\':2|3\':2 2\' 1\' 7:2 #5:2|6:6 0:2', '6m|4|5|3|6m|4|6m/3|6m'],
      C: ['6 1\' 3\' 6\' 5\' 3\' 1\' 6|b7 2\' 4\' b7\' 6\' 4\' 2\' b7|6 1\' 4\' 6\' 4\' 1\' 6 4|#5 7 3\' #5\' 3\' 7 #5 3|6\' 3\' 6\' 3\' 5\' 3\' 1\' 3\'|6\' 2\' 6\' 2\' 5\' 2\' 7 2\'|4\' 1\' 4\' 1\' 3\' 7 3\' #5|6 6 6 0 6 6 6:2', '6m|b7|4|3|6m|5|4/3|6m'] },
      form: [['A', 'pipa', 0, 'dbl:horn', 'choir', 'bass', 'drive', 'd:war'], ['B', 'suona', -12, 'dbl:horn', 'choir', 'spic', 'drive', 'd:epic'], ['C', 'zheng', 0, 'dbl:pipa', 'spic', 'bass', 'drive', 'd:tribal'], ['A', 'horn', -12, 'dbl:suona', 'choir', 'strum', 'spic', 'drive', 'd:war'], ['B', 'erhu', 0, 'dbl:suona', 'choir', 'spic', 'strum', 'drive', 'd:epic']] },
    b_fate: { name: '一筆', boss: 1, key: 60, bpm: 134, mel: {
      A: ['3\':2 1\' 7 6:4|1\':2 6 5 4:4|2\':2 7 6 #5:4|6:6 0:2|6\':2 5\' 4\' 3\':4|5\':2 4\' 3\' 2\':4|4\':2 3\' 2\' 1\' 2\' 7 #5|6:6 0:2', '6m|4|3|6m|6m|5|2m/3|6m'],
      B: ['6:3 7 1\':2 3\':2|2\':3 1\' 7:2 5:2|4\':3 3\' 2\':2 1\':2|3\':3 2\' 7:4|1\':3 2\' 3\':2 5\':2|6\':3 5\' 4\':2 6\':2|5\':2 #5\':2 7\':2 #5\':2|6\':6 0:2', '6m|5|4|3|1|4|1/3|6m'],
      C: ['3 6 1\' 3\' 6 1\' 3\' 6\'|2 5 7 2\' 5 7 2\' 5\'|1 4 6 1\' 4 6 1\' 4\'|7, 3 #5 7 3 #5 7 3\'|6\' 3\' 1\' 6 3\' 1\' 6 3|4\' 1\' 6 4 1\' 6 4 1|4\' 2\' 6 4 3\' 7 #5 3|6:2 1\' 3\' 6\':2 0:2', '6m|5|4|3|6m|4|2m/3|6m'] },
      form: [['A', 'erhu', -12, 'harp', 'choir', 'bass', 'drive', 'd:tribal'], ['C', 'zheng', 0, 'dbl:chime', 'pad', 'spic', 'drive', 'd:epic'], ['B', 'bianz', 0, 'dbl:erhu', 'choir', 'spic', 'drive', 'd:war'], ['A', 'suona', -12, 'dbl:horn', 'choir', 'strum', 'spic', 'drive', 'd:epic'], ['B', 'horn', -12, 'dbl:erhu', 'choir', 'spic', 'strum', 'drive', 'd:war']] },
    dawn: { name: '青石曉', key: 62, bpm: 66, mel: {
      A: ['5:2 3 2 1:2 2 3|5 6 1\':2 6 5:3|2\':2 1\' 6 5 3 2:2|3 5 6 5 3:2 2:2|6:2 5 3 2:2 1 6,|1 2 3 5 6:2 1\':2|3\':2 2\' 1\' 6 5 3:2|2 3 5 2 1:4', '1|6m/1|2m/1|1/5|6m/2m|1/6m|4/1|5/1'],
      C: ['3\':3 2\' 1\':2 2\':2|6:4 5:2 6:2|1\':3 2\' 1\':2 6:2|5:6 6:2|3\':3 5\' 3\':2 2\':2|1\':2 2\' 1\' 6:4|5:2 6 1\' 2\':2 1\' 6|1\':6 0:2', '1|6m|4|5|1|6m|1/5|1'],
      D: ['5\':4 3\':2 2\':2|1\':4 6:2 1\':2|2\':3 3\' 2\':2 5:2|3\':6 0:2|5\':4 6\':2 5\':2|3\':4 2\':2 1\':2|2\':2 3\' 5\' 2\':4|1\':6 0:2', '1|4|5|1|1|6m|5|1'] },
      form: [['A', 'xiao', 0, 'harp', 'ooh'], ['C', 'erhu', -12, 'harp', 'pad', 'bass'], ['D', 'dizi', -12, 'harp', 'pad', 'bass', 'd:soft', 'gliss'], ['A', 'zheng', 0, 'lh', 'pad', 'bass', 'echo:xiao', 'd:soft'], ['C', 'chime', 0, 'harp', 'ooh']] }
  };

  // ── 樂譜解析 → 每小節的音符事件（純函式，可測試）─────────────
  const DEG = { 1: 0, 2: 2, 3: 4, 4: 5, 5: 7, 6: 9, 7: 11 };
  const degSemi = (s) => (s[0] === 'b' ? -1 : s[0] === '#' ? 1 : 0) + DEG[s.replace(/[b#]/, '')[0]];
  function parseMel(txt) {
    return txt.split('|').map((bar) => { let t = 0; const out = []; bar.trim().split(/\s+/).forEach((tk) => { const [n, l] = tk.split(':'), d = l ? +l : 1; if (n !== '0') out.push({ t, d, s: degSemi(n) + 12 * ((n.match(/'/g) || []).length - (n.match(/,/g) || []).length) }); t += d; }); out.len = t; return out; });
  }
  const parseCh = (txt) => txt.split('|').map((b) => { const c = b.trim().split('/').map((x) => { const r = ((degSemi(x) % 12) + 12) % 12; return [r, r + (x.endsWith('m') ? 3 : 4), r + 7]; }); return c.length === 1 ? [c[0], c[0]] : c; });
  Object.values(TUNES).forEach((T) => { T.sec = {}; Object.keys(T.mel).forEach((k) => { T.sec[k] = { mel: parseMel(T.mel[k][0]), ch: parseCh(T.mel[k][1]) }; }); });
  const near = (pc, lo) => lo + ((((pc - lo) % 12) + 12) % 12); // 不低於 lo 的同名音

  // 回傳 [{i 樂器, t 十六分步, m 音高, d 長度步, v 力度, sl 滑音起點}]
  function barEvents(id, sec, bar, hi) {
    const T = TUNES[id], F = T.form[sec], S = T.sec[F[0]], ev = [], K = T.key, mel = S.mel[bar], ch = S.ch[bar].map((c) => c.map((x) => x + K)), lay = F.slice(3), has = (x) => lay.includes(x);
    const add = (i, t, m, d, v, sl) => ev.push({ i, t, m, d, v, sl }), split = S.ch[bar][0] !== S.ch[bar][1], last = bar === 7;
    const line = (inst, oct, vol, dt = 0) => mel.forEach((n, k) => { // 長音才滑，級進小於四度才滑，避免做作
      const m = K + n.s + oct, pv = k ? K + mel[k - 1].s + oct : 0, sl = n.d >= 2 && pv && Math.abs(pv - m) <= 4 && pv !== m && INST[inst].ring !== 1 ? pv : 0;
      add(inst, n.t * 2 + dt, m, n.d * 2, vol * (n.t % 4 === 0 ? 1 : 0.86) * (n.d >= 3 ? 1.05 : 1), sl);
      if (INST[inst].ring && n.d >= 4 && !T.boss && inst === 'zheng') add(inst, n.t * 2 + 0.35, m - 12, 6, vol * 0.4); // 大撮
    });
    line(F[1], F[2], 1);
    lay.forEach((l) => { if (l.startsWith('dbl:')) line(l.slice(4), l === 'dbl:horn' ? Math.min(F[2], -12) : F[2], 0.6); if (l.startsWith('echo:') && !T.boss) mel.filter((n) => n.d >= 2).forEach((n) => add(l.slice(5), n.t * 2 + 3, K + n.s, n.d * 2, 0.36)); });
    const halves = split ? [0, 1] : [0], hl = split ? 8 : 16;
    if (has('pad')) halves.forEach((h) => { const c = ch[h]; add('strings', h * 8, near(c[0], 43), hl, 0.7); add('strings', h * 8, near(c[2], 50), hl, 0.6); add('strings', h * 8, near(c[1], 57), hl, 0.6); });
    if (has('choir')) halves.forEach((h) => ch[h].forEach((x) => add('choir', h * 8, near(x, T.boss ? 57 : 55), hl, 0.6)));
    if (has('ooh')) halves.forEach((h) => { add('ooh', h * 8, near(ch[h][0], 48), hl, 0.7); add('ooh', h * 8, near(ch[h][2], 55), hl, 0.5); });
    if (has('drone')) { add('strings', 0, near(K, 38), 16, 0.8); add('strings', 0, near(K + 7, 45), 16, 0.55); }
    if (has('bass')) halves.forEach((h) => add('bass', h * 8, near(ch[h][0], 36), hl - 1, 0.7));
    const run = (inst, lo, v, pat) => pat.forEach((p, k) => { if (p < 0) return; const c = ch[k * 16 / pat.length >= 8 ? 1 : 0], m = near(c[p % 3], lo) + 12 * Math.floor(p / 3); add(inst, k * 16 / pat.length, m, 4, v * (k % 4 === 0 ? 1 : 0.78)); });
    if (has('lh')) run('zheng', 43, 0.42, [0, -1, 2, -1, 3, -1, 2, -1]);
    if (has('arp')) run('zheng', 48, 0.3, [0, 2, 3, 4, 0, 2, 3, 4]);
    if (has('harp')) run('harp', 53, 0.8, bar % 2 ? [0, 1, 2, 3, 4, 3, 2, 1] : [0, 2, 3, 4, 5, 4, 3, 2]);
    if (has('ice')) run('chime', 74, 0.32, [0, -1, 2, 1, -1, 3, -1, 2]);
    if (has('spic') || (hi && T.boss)) run('spicc', 50, 0.75, [0, 0, 2, 0, 3, 0, 2, 0, 0, 0, 2, 0, 3, 2, 1, 2]);
    if (has('strum')) [0, 6, 12].forEach((t) => ch[t >= 8 ? 1 : 0].forEach((x, k) => add('pipa', t + k * 0.12, near(x, 57), 3, 0.36)));
    if (has('drive')) for (let k = 0; k < 8; k++) add('bass', k * 2, near(ch[k >= 4 ? 1 : 0][0], 34) + (k % 4 === 3 ? 12 : 0), 1.7, k % 4 ? 0.62 : 0.85);
    lay.forEach((l) => { if (!l.startsWith('d:')) return; const nm = l.slice(2), pt = P[(bar % 4 === 3 && P[nm + 'Fill']) ? nm + 'Fill' : nm]; Object.keys(pt).forEach((i) => { for (let s = 0; s < 16; s++) { const c = pt[i][s]; if (c !== '.') add(i, s, 0, 1, (c === 'X' ? 1 : 0.62) * (T.boss ? 1 : 0.55)); } }); });
    if (hi && T.boss) for (let s = 2; s < 16; s += 4) add('shaker', s, 0, 1, 1.2);
    if (T.boss && bar === 0) { add('cymbal', 0, 0, 1, 0.9); if (sec === 0 || hi) add('gong', 0, 0, 1, 0.8); }
    if (T.boss && bar === 4) add('cymbal', 0, 0, 1, 0.5);
    if (has('gliss') && bar === 7 || (!T.boss && sec === 1 && last)) { const sc = T.sec.A.mel.flat().map((n) => ((n.s % 12) + 12) % 12), pcs = [...new Set(sc)]; let k = 0; for (let m = 55; m < 86 && k < 10; m++) if (pcs.includes((((m - K) % 12) + 12) % 12)) add('zheng', 12 + k * 0.36, m, 6, 0.2 + k++ * 0.022); }
    return ev;
  }

  // ── 播放器 ──────────────────────────────────────────────
  if (IN_WORKER) self.onmessage = (e) => { const { i, b } = e.data, chs = INST[i].make(mf(b)); self.postMessage({ i, b, chs }, chs.map((d) => d.buffer)); };

  // live：取樣交給背景執行緒合成，遊戲畫面不會卡；離線試聽則直接合成
  function create(ctx, dest, live) {
    const bufs = {}, queue = [], bus = ctx.createGain(), wet = ctx.createGain(), conv = ctx.createConvolver(), comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -16; comp.ratio.value = 2.5; comp.attack.value = 0.02; comp.release.value = 0.25;
    const L = Math.floor(ctx.sampleRate * 2.6), ir = ctx.createBuffer(2, L, ctx.sampleRate), pre = Math.floor(ctx.sampleRate * 0.022); // 殿堂殘響：高頻較早衰減
    for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); let lp = 0; for (let i = pre; i < L; i++) { const t = (i - pre) / ctx.sampleRate; lp += (nz() - lp) * (0.12 + 0.55 * Math.exp(-t * 2.2)); d[i] = lp * Math.exp(-t * 2.5) * Math.min(1, t * 60); } }
    conv.buffer = ir; bus.connect(comp); wet.connect(conv); conv.connect(comp); comp.connect(dest); wet.gain.value = 0.85;
    let deck = null, volume = 0, worker = null, flying = 0;
    if (live && SRC && typeof Worker !== 'undefined') try {
      worker = new Worker(SRC); worker.onerror = () => { worker = null; flying = 0; if (deck) queue.push(...need(deck.id)); };
      worker.onmessage = (e) => { flying--; put(e.data.i, e.data.b, e.data.chs); if (deck && deck.warm > 0) deck.warm--; };
    } catch (e) { worker = null; }

    const baseOf = (i, m) => INST[i].perc ? 0 : Math.round(m / (INST[i].step || 3)) * (INST[i].step || 3);
    function sample(i, b) {
      const k = i + b; if (bufs[k]) return bufs[k];
      return put(i, b, INST[i].make(mf(b)));
    }
    function put(i, b, chs) { const buf = ctx.createBuffer(chs.length, chs[0].length, SR); chs.forEach((d, c) => buf.getChannelData(c).set(d)); return (bufs[i + b] = buf); }
    function trim(id) { // 取樣累積過多時，清掉新曲子用不到的
      if (Object.values(bufs).reduce((a, b) => a + b.length * b.numberOfChannels * 4, 0) < 9e7) return;
      const keep = {}; TUNES[id].form.forEach((_, s) => { for (let b = 0; b < 8; b++) barEvents(id, s, b, true).forEach((e) => { keep[e.i + baseOf(e.i, e.m)] = 1; }); }); Object.keys(bufs).forEach((k) => { if (!keep[k]) delete bufs[k]; });
    }
    function need(id) { // 依首次出現的順序列出這首曲子要的取樣
      const seen = {}, out = []; TUNES[id].form.forEach((_, s) => { for (let b = 0; b < 8; b++) barEvents(id, s, b, true).sort((x, y) => x.t - y.t).forEach((e) => { const bs = baseOf(e.i, e.m), k = e.i + bs; if (!seen[k] && !bufs[k]) { seen[k] = 1; out.push([e.i, bs]); } }); }); return out;
    }
    function strip(D, i) {
      if (D.strips[i]) return D.strips[i];
      const I = INST[i], g = ctx.createGain(), s = ctx.createGain(); g.gain.value = I.g; s.gain.value = I.w; let o = g;
      if (I.pan && ctx.createStereoPanner) { o = ctx.createStereoPanner(); o.pan.value = I.pan; g.connect(o); }
      o.connect(D.out); o.connect(s); s.connect(D.wet); return (D.strips[i] = g);
    }
    function play(D, e, when, stepDur) {
      const I = INST[e.i], b = baseOf(e.i, e.m), src = ctx.createBufferSource(), g = ctx.createGain(), T = TUNES[D.id], j = T.boss ? 0.004 : 0.009, v = e.v * (0.93 + Math.random() * 0.12);
      if (worker && !bufs[e.i + b]) return; // 還沒合成好就先略過這個音
      when = Math.max(ctx.currentTime, when + (Math.random() - 0.3) * j); src.buffer = sample(e.i, b); src.connect(g); g.connect(strip(D, e.i));
      if (!I.perc) { const r = Math.pow(2, (e.m - b) / 12); if (e.sl) { src.playbackRate.setValueAtTime(Math.pow(2, (e.sl - b) / 12), when); src.playbackRate.exponentialRampToValueAtTime(r, when + 0.075); } else src.playbackRate.setValueAtTime(r, when); }
      const dur = src.buffer.duration / Math.max(0.5, I.perc ? 1 : Math.pow(2, (e.m - b) / 12));
      if (I.perc) { g.gain.setValueAtTime(v, when); src.start(when); src.stop(when + dur); return; }
      const hold = Math.min(dur - 0.05, Math.max(I.a + 0.02, e.d * stepDur)), end = Math.min(dur, hold + I.r);
      g.gain.setValueAtTime(0.0001, when); g.gain.linearRampToValueAtTime(v, when + I.a); g.gain.setValueAtTime(v, when + hold); g.gain.linearRampToValueAtTime(0.0001, when + end);
      src.start(when); src.stop(when + end + 0.02);
    }
    const memo = {}; // 每首曲子上次播到第幾段，回到該區時接著往下
    function start(id, at, fade) {
      const out = ctx.createGain(), w = ctx.createGain(); out.connect(bus); w.connect(wet);
      [out, w].forEach((g) => { g.gain.setValueAtTime(0.0001, at); g.gain.linearRampToValueAtTime(1, at + fade); });
      return { id, out, wet: w, strips: {}, sec: TUNES[id].boss ? 0 : (memo[id] || 0), bar: 0, next: at, pend: [], hi: false };
    }
    function stop(D, fade) {
      const t = ctx.currentTime; memo[D.id] = (D.sec + 1) % 5;
      [D.out, D.wet].forEach((g) => { g.gain.cancelScheduledValues(t); g.gain.setTargetAtTime(0, t, fade / 3); });
      setTimeout(() => { D.out.disconnect(); D.wet.disconnect(); }, (fade + 3) * 1000);
    }
    function advance(D, until) {
      while (D.next < until) {
        const T = TUNES[D.id], sd = 60 / (T.bpm * (D.hi ? 1.05 : 1)) / 4; barEvents(D.id, D.sec, D.bar, D.hi).forEach((e) => D.pend.push([D.next + e.t * sd, e, sd]));
        D.next += sd * 16; if (++D.bar >= 8) { D.bar = 0; D.sec = (D.sec + 1) % T.form.length; }
      }
      D.pend = D.pend.filter(([t, e, sd]) => { if (t >= until) return true; if (t > ctx.currentTime - 0.12) play(D, e, t, sd); return false; });
    }
    return {
      set(id, hi) {
        if (!TUNES[id]) return; if (deck && deck.id === id) { deck.hi = !!hi; return; }
        const old = deck, toBoss = TUNES[id].boss; if (old) stop(old, toBoss ? 0.5 : 2.6);
        trim(id); queue.length = 0; queue.push(...need(id));
        deck = start(id, ctx.currentTime + (toBoss ? 0.25 : old ? 1.6 : 0.4), toBoss ? 0.05 : 2.2); deck.hi = !!hi; deck.warm = Math.min(queue.length, 10);
      },
      tick(ahead) {
        if (!deck || ctx.state !== 'running') return;
        if (worker) while (queue.length && flying < 3) { const [i, b] = queue.shift(); if (bufs[i + b]) { if (deck.warm > 0) deck.warm--; continue; } flying++; worker.postMessage({ i, b }); }
        const t0 = performance.now(); while (!worker && queue.length && performance.now() - t0 < 7) { const [i, b] = queue.shift(); sample(i, b); if (deck.warm > 0) deck.warm--; }
        if (deck.warm > 0) { deck.next = Math.max(deck.next, ctx.currentTime + 0.1); return; }
        if (deck.next < ctx.currentTime - 1.5 && !deck.pend.length) deck.next = ctx.currentTime + 0.05;
        advance(deck, ctx.currentTime + ahead);
      },
      setVolume(v, tc = 0.1) { if (v === volume) return; volume = v; bus.gain.setTargetAtTime(v, ctx.currentTime, tc); wet.gain.setTargetAtTime(v * 0.85, ctx.currentTime, tc); },
      renderAll(id, sec, hi) { bus.gain.value = 1; const D = start(id, 0, 0.02); D.sec = 0; D.hi = hi; advance(D, sec); }, // 離線試聽用
      stats: () => ({ samples: Object.keys(bufs).length, bytes: Object.values(bufs).reduce((a, b) => a + b.length * b.numberOfChannels * 4, 0), queue: queue.length, id: deck && deck.id, sec: deck && deck.sec, hi: deck && deck.hi })
    };
  }
  // 地區氛圍 → 曲子（domain＝Boss 領域內，沿用原曲）
  const ZONE = { village: 'qingshi', market: 'qingshi', wolf: 'forest', cave: 'forest', tomb: 'forest', swamp: 'forest', lava: 'forest', mist: 'qingyun', sect: 'qingyun', desert: 'desert', ruins: 'desert', frost: 'ice', arctic: 'ice', tianji: 'jiguan', zhuxian: 'jiguan', palace: 'heaven', gold: 'heaven', peak: 'heaven', sea: 'heaven', sheng: 'heaven', leiyin: 'heaven', leidark: 'heaven', hmvoid: 'heaven', mscan: 'can', msshen: 'shen', msbi: 'bi', mssan: 'san' }; // 第二部的場景名是「mscan_dao」這種，用底線前面那段找
  return { create, TUNES, INST, ZONE, barEvents };
})();
