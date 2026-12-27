// ============================================================================
// 《八十一道枷鎖》純淨高質感程序化仙俠 Web Audio 音效引擎
// 設計原則：
// - 45Hz 高通濾除超低頻喇叭破音震動 + 11kHz 低通柔化刺耳高頻 + 充足動態餘裕
// - 無失真過載、無刺耳高指數 FM 雜訊；全部採用純淨泛音疊加、古箏撥弦、青銅鐘鳴與柔順掃頻
// - 同幀多目標命中防重疊節流（避免一劍砍中多怪時音量倍增破音）
// ============================================================================

window.GameAudio = (() => {
  let ctx = null;
  let muted = false;
  let masterGain = null;
  let dryBus = null;
  let reverbBus = null;
  let bgmBus = null;
  let bgmEnabled = true;
  let bgmRunning = false;
  let bgmMode = 'calm'; // 'calm' (仙俠古箏探索曲) | 'boss' (激昂古箏戰曲)
  let bgmStep = 0;
  let bgmNextTime = 0;
  let bgmTimerId = null;
  let whiteNoiseBuf = null;
  let pinkNoiseBuf = null;
  const lastPlayedAt = {};

  function jitter(val, amount = 0.06) {
    return val * (1 + (Math.random() * 2 - 1) * amount);
  }

  // 防重疊節流：避免 1 幀內同時命中多個敵人造成音量疊加爆音
  function allowPlay(key, minGapMs = 45) {
    const now = performance.now();
    if (lastPlayedAt[key] && now - lastPlayedAt[key] < minGapMs) return false;
    lastPlayedAt[key] = now;
    return true;
  }

  function buildReverbImpulse(c, duration = 1.15, decay = 3.2) {
    const rate = c.sampleRate;
    const length = Math.floor(rate * duration);
    const impulse = c.createBuffer(2, length, rate);
    for (let ch = 0; ch < 2; ch++) {
      const data = impulse.getChannelData(ch);
      let lp = 0;
      for (let i = 0; i < length; i++) {
        const n = Math.random() * 2 - 1;
        lp = lp * 0.8 + n * 0.2;
        const env = Math.pow(1 - i / length, decay);
        data[i] = lp * env * 0.35;
      }
    }
    return impulse;
  }

  function buildNoiseBuffers(c) {
    const len = c.sampleRate * 2;
    whiteNoiseBuf = c.createBuffer(1, len, c.sampleRate);
    const wd = whiteNoiseBuf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      wd[i] = (Math.random() * 2 - 1) * 0.55;
    }

    pinkNoiseBuf = c.createBuffer(1, len, c.sampleRate);
    const pd = pinkNoiseBuf.getChannelData(0);
    let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.99886 * b0 + white * 0.0555179;
      b1 = 0.99332 * b1 + white * 0.0750759;
      b2 = 0.96900 * b2 + white * 0.1538520;
      b3 = 0.86650 * b3 + white * 0.3104856;
      b4 = 0.55000 * b4 + white * 0.5329522;
      b5 = -0.7616 * b5 - white * 0.0168980;
      pd[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.085;
      b6 = white * 0.115926;
    }
  }

  function ensureContext() {
    if (muted) return null;
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();

      // 高通濾掉 45Hz 以下會讓筆電／喇叭嗡嗡破音的超低頻震動
      const hp = ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.value = 48;
      hp.Q.value = 0.7;

      // 低通柔和修掉 10.5kHz 以上刺耳數位毛邊
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 10500;
      lp.Q.value = 0.7;

      const comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -10;
      comp.knee.value = 16;
      comp.ratio.value = 3.5;
      comp.attack.value = 0.006;
      comp.release.value = 0.18;

      masterGain = ctx.createGain();
      masterGain.gain.value = 0.68;

      dryBus = ctx.createGain();
      dryBus.gain.value = 1.0;

      reverbBus = ctx.createGain();
      reverbBus.gain.value = 0.16;
      const convolver = ctx.createConvolver();
      convolver.buffer = buildReverbImpulse(ctx, 1.15, 3.2);

      // 專屬古箏背景樂匯流排（可獨立開關、柔和融入混響不壓過戰鬥音效）
      bgmBus = ctx.createGain();
      bgmBus.gain.value = bgmEnabled && !muted ? 0.62 : 0.0001;
      const bgmWet = ctx.createGain();
      bgmWet.gain.value = 0.42;
      bgmBus.connect(dryBus);
      bgmBus.connect(bgmWet);
      bgmWet.connect(reverbBus);

      dryBus.connect(hp);
      reverbBus.connect(convolver);
      convolver.connect(hp);
      hp.connect(lp);
      lp.connect(comp);
      comp.connect(masterGain);
      masterGain.connect(ctx.destination);

      buildNoiseBuffers(ctx);
    }
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function routeOut(c, node, wet = 0.12, pan = 0) {
    let tail = node;
    if (typeof c.createStereoPanner === 'function' && Math.abs(pan) > 0.01) {
      const panner = c.createStereoPanner();
      panner.pan.value = Math.max(-0.85, Math.min(0.85, pan));
      node.connect(panner);
      tail = panner;
    }
    tail.connect(dryBus);
    if (wet > 0.01) {
      const wetG = c.createGain();
      wetG.gain.value = Math.min(0.42, wet);
      tail.connect(wetG);
      wetG.connect(reverbBus);
    }
  }

  // --------------------------------------------------------------------------
  // 純淨無失真合成原語（每種皆具平滑包絡與安全增益上限）
  // --------------------------------------------------------------------------

  // 1. 柔順掃頻風刃／氣流噪聲（低 Q 值絕不尖叫破音）
  function playSweptNoise({
    duration = 0.22,
    startFreq = 1800,
    endFreq = 520,
    filterType = 'bandpass',
    Q = 1.4,
    volume = 0.15,
    delay = 0,
    attack = 0.012,
    pink = true,
    wet = 0.1,
    pan = 0
  }) {
    const c = ensureContext();
    if (!c || !pinkNoiseBuf) return;
    const t = c.currentTime + delay;

    const src = c.createBufferSource();
    src.buffer = pink ? pinkNoiseBuf : whiteNoiseBuf;
    const maxOffset = Math.max(0.01, src.buffer.duration - duration - 0.05);
    const offset = Math.random() * maxOffset;

    const filter = c.createBiquadFilter();
    filter.type = filterType;
    filter.Q.setValueAtTime(Math.min(2.6, Q), t);
    filter.frequency.setValueAtTime(Math.max(80, startFreq), t);
    if (endFreq && endFreq !== startFreq) {
      filter.frequency.exponentialRampToValueAtTime(Math.max(80, endFreq), t + duration);
    }

    const gain = c.createGain();
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.linearRampToValueAtTime(volume, t + Math.min(attack, duration * 0.4));
    gain.gain.exponentialRampToValueAtTime(0.0001, t + duration);

    src.connect(filter);
    filter.connect(gain);
    routeOut(c, gain, wet, pan);
    src.start(t, offset, duration + 0.04);
  }

  // 2. 純淨金屬清鳴（乾淨泛音疊加，無 FM 雜訊爆音，清脆如真實鋼劍與金鈴）
  function playMetalRing({
    baseFreq = 720,
    duration = 0.36,
    volume = 0.13,
    delay = 0,
    ratios = [1.0, 1.504, 2.38, 3.62],
    wet = 0.28,
    pan = 0
  }) {
    const c = ensureContext();
    if (!c) return;
    const t = c.currentTime + delay;

    const weights = [0.5, 0.28, 0.15, 0.08];
    const out = c.createGain();
    out.gain.setValueAtTime(0.0001, t);
    out.gain.linearRampToValueAtTime(volume, t + 0.005);
    out.gain.exponentialRampToValueAtTime(0.0001, t + duration);
    routeOut(c, out, wet, pan);

    ratios.forEach((r, idx) => {
      const f = baseFreq * r;
      if (f > 9500) return;
      const osc = c.createOscillator();
      const g = c.createGain();
      osc.type = idx === 0 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(f, t);
      const decay = duration * (1 - idx * 0.18);
      g.gain.setValueAtTime(weights[idx] || 0.1, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + Math.max(0.04, decay));
      osc.connect(g);
      g.connect(out);
      osc.start(t);
      osc.stop(t + decay + 0.03);
    });
  }

  // 3. 仙俠古箏撥弦（溫潤清澈五聲撥弦＋柔和揉音）
  function playGuzhengPluck(freq, volume = 0.14, delay = 0, duration = 0.9, bright = 1.0, pan = 0) {
    const c = ensureContext();
    if (!c) return;
    const t = c.currentTime + delay;

    const osc1 = c.createOscillator();
    const osc2 = c.createOscillator();
    osc1.type = 'sawtooth';
    osc2.type = 'triangle';
    osc1.frequency.setValueAtTime(freq * 1.008, t);
    osc1.frequency.exponentialRampToValueAtTime(freq, t + 0.04);
    osc2.frequency.setValueAtTime(freq * 2.0, t);

    const filter = c.createBiquadFilter();
    filter.type = 'lowpass';
    filter.Q.value = 1.4;
    filter.frequency.setValueAtTime(Math.min(5400, freq * (4.2 * bright)), t);
    filter.frequency.exponentialRampToValueAtTime(Math.max(260, freq * 1.15), t + duration * 0.8);

    const g1 = c.createGain();
    const g2 = c.createGain();
    g1.gain.value = 0.65;
    g2.gain.value = 0.35;

    const env = c.createGain();
    env.gain.setValueAtTime(0.0001, t);
    env.gain.linearRampToValueAtTime(volume, t + 0.009);
    env.gain.exponentialRampToValueAtTime(0.0001, t + duration);

    osc1.connect(g1);
    osc2.connect(g2);
    g1.connect(filter);
    g2.connect(filter);
    filter.connect(env);
    routeOut(c, env, 0.32, pan);

    osc1.start(t);
    osc2.start(t);
    osc1.stop(t + duration + 0.04);
    osc2.stop(t + duration + 0.04);
  }

  // 4. 古寺青銅大鐘／仙門金鐘（純淨正弦泛音列，沉穩莊嚴絕不破音）
  function playTempleBell(freq = 220, duration = 1.75, volume = 0.18, delay = 0) {
    const c = ensureContext();
    if (!c) return;
    const t = c.currentTime + delay;

    const partials = [
      { r: 0.5, w: 0.45, d: 1.0 },
      { r: 1.0, w: 0.72, d: 0.95 },
      { r: 1.005, w: 0.42, d: 0.88 },
      { r: 1.502, w: 0.26, d: 0.65 },
      { r: 2.0, w: 0.2, d: 0.5 },
      { r: 2.51, w: 0.11, d: 0.35 }
    ];

    const out = c.createGain();
    out.gain.setValueAtTime(volume, t);
    routeOut(c, out, 0.38, 0);

    partials.forEach((p) => {
      const f = freq * p.r;
      if (f < 52 || f > 9000) return;
      const osc = c.createOscillator();
      const g = c.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, t);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(p.w * 0.38, t + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0001, t + duration * p.d);
      osc.connect(g);
      g.connect(out);
      osc.start(t);
      osc.stop(t + duration * p.d + 0.04);
    });
  }

  // 5. 扎實純淨低頻重擊（純 Sine + 柔順 Triangle，絕不使用破音過載！）
  function playCleanPunch({
    startFreq = 165,
    endFreq = 56,
    duration = 0.24,
    volume = 0.24,
    delay = 0,
    wet = 0.08,
    pan = 0
  }) {
    const c = ensureContext();
    if (!c) return;
    const t = c.currentTime + delay;

    const osc = c.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(Math.max(60, startFreq), t);
    osc.frequency.exponentialRampToValueAtTime(Math.max(52, endFreq), t + duration * 0.75);

    const body = c.createOscillator();
    body.type = 'triangle';
    body.frequency.setValueAtTime(Math.max(70, startFreq * 0.82), t);
    body.frequency.exponentialRampToValueAtTime(Math.max(54, endFreq * 0.9), t + duration * 0.6);

    const bodyLp = c.createBiquadFilter();
    bodyLp.type = 'lowpass';
    bodyLp.frequency.value = 340;

    const bodyG = c.createGain();
    bodyG.gain.value = 0.32;

    const env = c.createGain();
    env.gain.setValueAtTime(0.0001, t);
    env.gain.linearRampToValueAtTime(volume, t + 0.006);
    env.gain.exponentialRampToValueAtTime(0.0001, t + duration);

    osc.connect(env);
    body.connect(bodyLp);
    bodyLp.connect(bodyG);
    bodyG.connect(env);
    routeOut(c, env, wet, pan);

    osc.start(t);
    body.start(t);
    osc.stop(t + duration + 0.03);
    body.stop(t + duration + 0.03);
  }

  // 6. 清透劇毒氣泡音（黑霧毒粉／百毒瘴氣專屬辨識音）
  function playBubblePops(count = 5, baseFreq = 320, span = 0.55, volume = 0.09, delay = 0) {
    const c = ensureContext();
    if (!c) return;
    for (let i = 0; i < count; i++) {
      const dt = delay + Math.random() * span;
      const t = c.currentTime + dt;
      const f = baseFreq * (0.75 + Math.random() * 0.9);
      const dur = 0.055 + Math.random() * 0.04;
      const osc = c.createOscillator();
      const g = c.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f * 0.7, t);
      osc.frequency.exponentialRampToValueAtTime(f * 1.7, t + dur);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(volume, t + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      osc.connect(g);
      routeOut(c, g, 0.2, (Math.random() - 0.5) * 0.7);
      osc.start(t);
      osc.stop(t + dur + 0.02);
    }
  }

  // 7. 柔順共振峰妖獸長嚎／陰森低吟（溫潤三角波混合，無鋸齒雜音）
  function playHowlVoice({
    pitchStart = 240,
    pitchPeak = 490,
    pitchEnd = 310,
    duration = 1.0,
    filterFreq = 780,
    volume = 0.16,
    delay = 0
  }) {
    const c = ensureContext();
    if (!c) return;
    const t = c.currentTime + delay;

    const osc1 = c.createOscillator();
    const osc2 = c.createOscillator();
    osc1.type = 'triangle';
    osc2.type = 'sine';
    osc1.frequency.setValueAtTime(pitchStart, t);
    osc1.frequency.exponentialRampToValueAtTime(pitchPeak, t + duration * 0.35);
    osc1.frequency.exponentialRampToValueAtTime(Math.max(80, pitchEnd), t + duration);

    osc2.frequency.setValueAtTime(pitchStart * 2.0, t);
    osc2.frequency.exponentialRampToValueAtTime(pitchPeak * 2.0, t + duration * 0.35);
    osc2.frequency.exponentialRampToValueAtTime(Math.max(160, pitchEnd * 2.0), t + duration);

    const vib = c.createOscillator();
    const vibG = c.createGain();
    vib.frequency.value = 5.2;
    vibG.gain.value = pitchPeak * 0.022;
    vib.connect(vibG);
    vibG.connect(osc1.frequency);

    const bp = c.createBiquadFilter();
    bp.type = 'bandpass';
    bp.Q.value = 2.2;
    bp.frequency.setValueAtTime(filterFreq, t);

    const g2 = c.createGain();
    g2.gain.value = 0.28;

    const env = c.createGain();
    env.gain.setValueAtTime(0.0001, t);
    env.gain.linearRampToValueAtTime(volume, t + duration * 0.22);
    env.gain.exponentialRampToValueAtTime(0.0001, t + duration);

    osc1.connect(bp);
    osc2.connect(g2);
    g2.connect(bp);
    bp.connect(env);
    routeOut(c, env, 0.36, 0);

    vib.start(t);
    osc1.start(t);
    osc2.start(t);
    vib.stop(t + duration + 0.04);
    osc1.stop(t + duration + 0.04);
    osc2.stop(t + duration + 0.04);
  }

  // 8. 靈玉晶響（純淨清亮正弦泛音，適合裝備、玉佩、UI）
  function playCrystalChime(freqs, volume = 0.11, delay = 0, step = 0.06, dur = 0.48) {
    const c = ensureContext();
    if (!c) return;
    freqs.forEach((f, idx) => {
      const t = c.currentTime + delay + idx * step;
      const osc = c.createOscillator();
      const g = c.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, t);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(volume, t + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      osc.connect(g);
      routeOut(c, g, 0.32, ((idx % 2) * 2 - 1) * 0.22);
      osc.start(t);
      osc.stop(t + dur + 0.03);
    });
  }

  // --------------------------------------------------------------------------
  // 9. 仙俠【古箏背景樂】程序化演奏系統（D 調五聲悠遠仙曲 ＆ Boss 戰激昂古箏戰樂）
  // 含真實古箏甲片撥弦瞬態、琴箱木質共鳴、揉弦(vibrato)、滑音(按音)、刮奏(glissando)、
  // 搖指點綴、遠山幽簫底韻與 Boss 戰低沉古戰鼓，全程 Lookahead 精準排程絕不卡頓破音！
  // --------------------------------------------------------------------------
  // D 調五聲音階（宮 D、商 E、角 F#、徵 A、羽 B），涵蓋低音至高音四個八度
  const GUZHENG_NOTES = {
    A1: 55.0,   B1: 61.74,
    D2: 73.42,  E2: 82.41,  Fs2: 92.5,  A2: 110.0,  B2: 123.47,
    D3: 146.83, E3: 164.81, Fs3: 185.0, G3: 196.0,  A3: 220.0,  B3: 246.94,
    D4: 293.66, E4: 329.63, Fs4: 369.99, G4: 392.0, A4: 440.0,  B4: 493.88,
    D5: 587.33, E5: 659.25, Fs5: 739.99, A5: 880.0, B5: 987.77
  };
  const PENTATONIC_SCALE = [
    146.83, 164.81, 185.0, 220.0, 246.94,
    293.66, 329.63, 369.99, 440.0, 493.88,
    587.33, 659.25, 739.99, 880.0
  ];

  function updateBgmGainSmooth() {
    if (!ctx || !bgmBus) return;
    const now = ctx.currentTime;
    const target = !muted && bgmEnabled ? (bgmMode === 'boss' ? 0.84 : 0.62) : 0.0001;
    bgmBus.gain.cancelScheduledValues(now);
    bgmBus.gain.setTargetAtTime(target, now, 0.1);
  }

  // 細膩高擬真古箏單弦撥奏（木質箱體共鳴＋甲片撥弦瞬態＋可選滑音與柔美揉弦）
  function playBgmGuzhengNote(c, freq, startTime, {
    volume = 0.13,
    duration = 1.9,
    bright = 1.0,
    pan = 0,
    vibrato = false,
    slideFrom = 0
  } = {}) {
    if (!c || !bgmBus || !freq) return;
    const t = Math.max(c.currentTime + 0.005, startTime);

    // 雙振盪器疊加出真實箏弦基頻與泛音亮澤
    const osc1 = c.createOscillator();
    const osc2 = c.createOscillator();
    osc1.type = 'triangle';
    osc2.type = 'sawtooth';

    const initF = slideFrom > 0 ? slideFrom : freq * 1.006;
    const slideDur = slideFrom > 0 ? 0.095 : 0.032;
    osc1.frequency.setValueAtTime(initF, t);
    osc1.frequency.exponentialRampToValueAtTime(freq, t + slideDur);
    osc2.frequency.setValueAtTime(initF * 2.0, t);
    osc2.frequency.exponentialRampToValueAtTime(freq * 2.0, t + slideDur);

    // 柔和左手揉弦（長音尾韻更有仙俠韻味）
    let vibOsc = null;
    if (vibrato && duration >= 0.85) {
      vibOsc = c.createOscillator();
      const vibGain = c.createGain();
      vibOsc.type = 'sine';
      vibOsc.frequency.setValueAtTime(5.1, t);
      vibGain.gain.setValueAtTime(0.0001, t);
      vibGain.gain.linearRampToValueAtTime(freq * 0.0085, t + 0.28);
      vibGain.gain.exponentialRampToValueAtTime(0.0001, t + duration);
      vibOsc.connect(vibGain);
      vibGain.connect(osc1.frequency);
      vibOsc.start(t);
      vibOsc.stop(t + duration + 0.04);
    }

    // 古箏撥弦濾波掃頻（起音清脆如指尖玳瑁甲片，隨即轉為溫潤桐木琴音）
    const lp = c.createBiquadFilter();
    lp.type = 'lowpass';
    lp.Q.value = 1.5;
    lp.frequency.setValueAtTime(Math.min(5800, freq * (4.6 * bright)), t);
    lp.frequency.exponentialRampToValueAtTime(Math.max(280, freq * 1.18), t + duration * 0.72);

    const g1 = c.createGain();
    const g2 = c.createGain();
    g1.gain.value = 0.72;
    g2.gain.value = 0.24;

    const env = c.createGain();
    env.gain.setValueAtTime(0.0001, t);
    env.gain.linearRampToValueAtTime(volume, t + 0.007);
    env.gain.exponentialRampToValueAtTime(volume * 0.36, t + duration * 0.24);
    env.gain.exponentialRampToValueAtTime(0.0001, t + duration);

    osc1.connect(g1);
    osc2.connect(g2);
    g1.connect(lp);
    g2.connect(lp);
    lp.connect(env);

    // 輕微甲片撥弦細微木質瞬態（極柔和絕不刺耳）
    if (pinkNoiseBuf && volume >= 0.06) {
      const nSrc = c.createBufferSource();
      nSrc.buffer = pinkNoiseBuf;
      const nBp = c.createBiquadFilter();
      nBp.type = 'bandpass';
      nBp.frequency.setValueAtTime(Math.min(4400, freq * 3.2), t);
      nBp.Q.value = 2.0;
      const nG = c.createGain();
      nG.gain.setValueAtTime(0.0001, t);
      nG.gain.linearRampToValueAtTime(volume * 0.18, t + 0.003);
      nG.gain.exponentialRampToValueAtTime(0.0001, t + 0.028);
      nSrc.connect(nBp);
      nBp.connect(nG);
      nG.connect(env);
      nSrc.start(t, Math.random() * 0.8, 0.04);
    }

    if (typeof c.createStereoPanner === 'function' && Math.abs(pan) > 0.01) {
      const p = c.createStereoPanner();
      p.pan.value = Math.max(-0.7, Math.min(0.7, pan));
      env.connect(p);
      p.connect(bgmBus);
    } else {
      env.connect(bgmBus);
    }

    osc1.start(t);
    osc2.start(t);
    osc1.stop(t + duration + 0.05);
    osc2.stop(t + duration + 0.05);
  }

  // 古箏標誌技法：行雲流水【刮奏 (Glissando)】
  function playBgmGlissando(c, startTime, ascending = true, count = 8, startIdx = 2, volume = 0.068) {
    const stepDt = 0.034;
    for (let i = 0; i < count; i++) {
      const idx = ascending
        ? Math.min(PENTATONIC_SCALE.length - 1, startIdx + i)
        : Math.max(0, startIdx - i);
      const frac = i / Math.max(1, count - 1);
      playBgmGuzhengNote(c, PENTATONIC_SCALE[idx], startTime + i * stepDt, {
        volume: volume * (0.68 + frac * 0.45),
        duration: 0.95 + frac * 0.65,
        bright: 0.92 + frac * 0.28,
        pan: ascending ? -0.35 + frac * 0.7 : 0.35 - frac * 0.7
      });
    }
  }

  // 遠山幽簫空靈長韻（極輕柔呼吸底色，襯托古箏清亮撥弦）
  function playBgmXiaoBreath(c, freq, startTime, duration = 2.8, volume = 0.036) {
    if (!c || !bgmBus || !freq) return;
    const t = Math.max(c.currentTime + 0.005, startTime);
    const osc = c.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, t);

    const vib = c.createOscillator();
    const vg = c.createGain();
    vib.type = 'sine';
    vib.frequency.setValueAtTime(4.2, t);
    vg.gain.setValueAtTime(freq * 0.005, t);
    vib.connect(vg);
    vg.connect(osc.frequency);

    const env = c.createGain();
    env.gain.setValueAtTime(0.0001, t);
    env.gain.linearRampToValueAtTime(volume, t + duration * 0.36);
    env.gain.exponentialRampToValueAtTime(0.0001, t + duration);

    osc.connect(env);
    env.connect(bgmBus);
    vib.start(t);
    osc.start(t);
    vib.stop(t + duration + 0.04);
    osc.stop(t + duration + 0.04);
  }

  // Boss 戰專屬熱血樂器群（雷鳴太鼓戰鼓、竹板疾擊、熱血重低音、激昂戰胡／嗩吶主旋律、琵琶輪掃、戰鑼鈸響）
  function playBossTaiko(c, startTime, kind = 'kick') {
    if (!c || !bgmBus) return;
    const t = Math.max(c.currentTime + 0.005, startTime);
    if (kind === 'kick' || kind === 'heavy') {
      const heavy = kind === 'heavy';
      const osc = c.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(heavy ? 148 : 126, t);
      osc.frequency.exponentialRampToValueAtTime(heavy ? 42 : 48, t + (heavy ? 0.22 : 0.16));
      const env = c.createGain();
      env.gain.setValueAtTime(0.0001, t);
      env.gain.linearRampToValueAtTime(heavy ? 0.29 : 0.21, t + 0.006);
      env.gain.exponentialRampToValueAtTime(0.0001, t + (heavy ? 0.28 : 0.19));
      osc.connect(env);
      env.connect(bgmBus);
      osc.start(t);
      osc.stop(t + 0.31);
      // 鼓皮瞬態拍擊感
      if (pinkNoiseBuf) {
        const ns = c.createBufferSource();
        ns.buffer = pinkNoiseBuf;
        const bp = c.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.setValueAtTime(heavy ? 620 : 780, t);
        bp.Q.value = 1.4;
        const ng = c.createGain();
        ng.gain.setValueAtTime(0.0001, t);
        ng.gain.linearRampToValueAtTime(heavy ? 0.11 : 0.075, t + 0.003);
        ng.gain.exponentialRampToValueAtTime(0.0001, t + 0.065);
        ns.connect(bp);
        bp.connect(ng);
        ng.connect(bgmBus);
        ns.start(t, Math.random() * 0.8, 0.08);
      }
    } else if (kind === 'snare') {
      // 疾速戰鼓邊擊／軍鼓脆響
      if (whiteNoiseBuf) {
        const ns = c.createBufferSource();
        ns.buffer = whiteNoiseBuf;
        const hp = c.createBiquadFilter();
        hp.type = 'bandpass';
        hp.frequency.setValueAtTime(1950, t);
        hp.Q.value = 1.1;
        const ng = c.createGain();
        ng.gain.setValueAtTime(0.0001, t);
        ng.gain.linearRampToValueAtTime(0.145, t + 0.003);
        ng.gain.exponentialRampToValueAtTime(0.0001, t + 0.11);
        ns.connect(hp);
        hp.connect(ng);
        ng.connect(bgmBus);
        ns.start(t, Math.random() * 0.8, 0.12);
      }
      const body = c.createOscillator();
      body.type = 'triangle';
      body.frequency.setValueAtTime(240, t);
      body.frequency.exponentialRampToValueAtTime(115, t + 0.075);
      const bg = c.createGain();
      bg.gain.setValueAtTime(0.0001, t);
      bg.gain.linearRampToValueAtTime(0.11, t + 0.004);
      bg.gain.exponentialRampToValueAtTime(0.0001, t + 0.085);
      body.connect(bg);
      bg.connect(bgmBus);
      body.start(t);
      body.stop(t + 0.1);
    } else if (kind === 'hat') {
      if (whiteNoiseBuf) {
        const ns = c.createBufferSource();
        ns.buffer = whiteNoiseBuf;
        const hp = c.createBiquadFilter();
        hp.type = 'highpass';
        hp.frequency.setValueAtTime(5200, t);
        const ng = c.createGain();
        ng.gain.setValueAtTime(0.0001, t);
        ng.gain.linearRampToValueAtTime(0.048, t + 0.002);
        ng.gain.exponentialRampToValueAtTime(0.0001, t + 0.042);
        ns.connect(hp);
        hp.connect(ng);
        ng.connect(bgmBus);
        ns.start(t, Math.random() * 0.8, 0.05);
      }
    }
  }

  // Boss 戰銅鈸／戰鑼爆點（段落銜接＆開戰瞬間震撼登場）
  function playBossCymbalCrash(c, startTime, volume = 0.13) {
    if (!c || !bgmBus || !whiteNoiseBuf) return;
    const t = Math.max(c.currentTime + 0.005, startTime);
    const ns = c.createBufferSource();
    ns.buffer = whiteNoiseBuf;
    const bp = c.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(4200, t);
    bp.frequency.exponentialRampToValueAtTime(2100, t + 0.72);
    bp.Q.value = 0.85;
    const ng = c.createGain();
    ng.gain.setValueAtTime(0.0001, t);
    ng.gain.linearRampToValueAtTime(volume, t + 0.008);
    ng.gain.exponentialRampToValueAtTime(0.0001, t + 0.78);
    ns.connect(bp);
    bp.connect(ng);
    ng.connect(bgmBus);
    ns.start(t, Math.random() * 0.4, 0.82);
  }

  // Boss 戰疾馳熱血低音貝斯脈衝（八分音符推進感！）
  function playBossBassPulse(c, freq, startTime, duration = 0.19, volume = 0.16) {
    if (!c || !bgmBus || !freq) return;
    const t = Math.max(c.currentTime + 0.005, startTime);
    const osc1 = c.createOscillator();
    const osc2 = c.createOscillator();
    osc1.type = 'sawtooth';
    osc2.type = 'triangle';
    osc1.frequency.setValueAtTime(freq, t);
    osc2.frequency.setValueAtTime(freq * 0.5, t);
    const lp = c.createBiquadFilter();
    lp.type = 'lowpass';
    lp.Q.value = 2.2;
    lp.frequency.setValueAtTime(Math.min(1150, freq * 7.5), t);
    lp.frequency.exponentialRampToValueAtTime(Math.max(150, freq * 2.1), t + duration);
    const g1 = c.createGain();
    const g2 = c.createGain();
    g1.gain.value = 0.55;
    g2.gain.value = 0.72;
    const env = c.createGain();
    env.gain.setValueAtTime(0.0001, t);
    env.gain.linearRampToValueAtTime(volume, t + 0.008);
    env.gain.exponentialRampToValueAtTime(volume * 0.48, t + duration * 0.5);
    env.gain.exponentialRampToValueAtTime(0.0001, t + duration);
    osc1.connect(g1);
    osc2.connect(g2);
    g1.connect(lp);
    g2.connect(lp);
    lp.connect(env);
    env.connect(bgmBus);
    osc1.start(t);
    osc2.start(t);
    osc1.stop(t + duration + 0.03);
    osc2.stop(t + duration + 0.03);
  }

  // Boss 戰激昂熱血主奏（融合戰胡／電笛／熱血仙俠主音：銳利弓弦＋熾烈顫音＋滑音張力！）
  function playBossHeroLead(c, freq, startTime, {
    duration = 0.36,
    volume = 0.125,
    slideFrom = 0,
    pan = 0,
    bright = 1.0
  } = {}) {
    if (!c || !bgmBus || !freq) return;
    const t = Math.max(c.currentTime + 0.005, startTime);
    const osc1 = c.createOscillator();
    const osc2 = c.createOscillator();
    osc1.type = 'sawtooth';
    osc2.type = 'square';
    const startF = slideFrom > 0 ? slideFrom : freq * 0.985;
    const slideT = slideFrom > 0 ? 0.065 : 0.024;
    osc1.frequency.setValueAtTime(startF, t);
    osc1.frequency.exponentialRampToValueAtTime(freq, t + slideT);
    osc2.frequency.setValueAtTime(startF * 1.003, t);
    osc2.frequency.exponentialRampToValueAtTime(freq * 1.003, t + slideT);

    // 激烈戰意顫音
    if (duration >= 0.28) {
      const vib = c.createOscillator();
      const vg = c.createGain();
      vib.type = 'sine';
      vib.frequency.setValueAtTime(6.6, t);
      vg.gain.setValueAtTime(0.0001, t);
      vg.gain.linearRampToValueAtTime(freq * 0.012, t + Math.min(0.14, duration * 0.35));
      vib.connect(vg);
      vg.connect(osc1.frequency);
      vg.connect(osc2.frequency);
      vib.start(t);
      vib.stop(t + duration + 0.04);
    }

    const bp = c.createBiquadFilter();
    bp.type = 'lowpass';
    bp.Q.value = 2.6;
    bp.frequency.setValueAtTime(Math.min(4800, freq * 5.2 * bright), t);
    bp.frequency.exponentialRampToValueAtTime(Math.max(820, freq * 2.4 * bright), t + duration);

    const g1 = c.createGain();
    const g2 = c.createGain();
    g1.gain.value = 0.72;
    g2.gain.value = 0.22;

    const env = c.createGain();
    env.gain.setValueAtTime(0.0001, t);
    env.gain.linearRampToValueAtTime(volume, t + 0.018);
    env.gain.setValueAtTime(volume * 0.88, t + Math.max(0.025, duration * 0.72));
    env.gain.exponentialRampToValueAtTime(0.0001, t + duration);

    osc1.connect(g1);
    osc2.connect(g2);
    g1.connect(bp);
    g2.connect(bp);
    bp.connect(env);

    if (typeof c.createStereoPanner === 'function' && Math.abs(pan) > 0.01) {
      const p = c.createStereoPanner();
      p.pan.value = Math.max(-0.6, Math.min(0.6, pan));
      env.connect(p);
      p.connect(bgmBus);
    } else {
      env.connect(bgmBus);
    }
    osc1.start(t);
    osc2.start(t);
    osc1.stop(t + duration + 0.04);
    osc2.stop(t + duration + 0.04);
  }

  // Boss 戰急促琵琶／古箏掃弦和聲（增強高燃節奏張力）
  function playBossPipaStrum(c, freqs, startTime, volume = 0.075, pan = 0) {
    if (!c || !bgmBus || !freqs || !freqs.length) return;
    freqs.forEach((f, idx) => {
      playBgmGuzhengNote(c, f, startTime + idx * 0.018, {
        volume,
        duration: 0.34,
        bright: 1.45,
        pan: pan + (idx - 1) * 0.14
      });
    });
  }

  // 號角五度熱血長音（Boss 戰每 8 小節燃魂大氣托底）
  function playBossWarHorn(c, rootFreq, startTime, duration = 1.45, volume = 0.068) {
    if (!c || !bgmBus || !rootFreq) return;
    const t = Math.max(c.currentTime + 0.005, startTime);
    [rootFreq, rootFreq * 1.5].forEach((freq) => {
      const osc = c.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, t);
      const lp = c.createBiquadFilter();
      lp.type = 'lowpass';
      lp.Q.value = 1.6;
      lp.frequency.setValueAtTime(freq * 1.8, t);
      lp.frequency.linearRampToValueAtTime(freq * 4.2, t + duration * 0.35);
      lp.frequency.exponentialRampToValueAtTime(freq * 1.6, t + duration);
      const env = c.createGain();
      env.gain.setValueAtTime(0.0001, t);
      env.gain.linearRampToValueAtTime(volume, t + 0.12);
      env.gain.exponentialRampToValueAtTime(0.0001, t + duration);
      osc.connect(lp);
      lp.connect(env);
      env.connect(bgmBus);
      osc.start(t);
      osc.stop(t + duration + 0.05);
    });
  }

  // --------------------------------------------------------------------------
  // 仙俠原創古箏樂譜：《青石問道・八十一枷》
  // 64 拍八分音符（16 小節完整起承轉合：青石煙雨 → 御劍登高 → 枷鎖沉吟 → 孤身問道）
  // --------------------------------------------------------------------------
  const N = GUZHENG_NOTES;
  const CALM_MELODY = [
    // 第 1~4 小節（起・青石煙雨）：D 徵調清雅主題
    { f: N.A4, d: 2.2, v: 0.13, vib: true, slide: N.Fs4 }, null, { f: N.Fs4, d: 1.3, v: 0.105 }, { f: N.E4, d: 1.2, v: 0.10 },
    { f: N.D4, d: 2.5, v: 0.13, vib: true }, null, { f: N.E4, d: 1.1, v: 0.095 }, { f: N.Fs4, d: 1.2, v: 0.105 },
    { f: N.A4, d: 1.8, v: 0.125 }, { f: N.B4, d: 1.1, v: 0.10 }, { f: N.D5, d: 2.3, v: 0.135, vib: true }, null,
    { f: N.B4, d: 1.5, v: 0.11 }, { f: N.A4, d: 2.6, v: 0.125, vib: true }, null, null,

    // 第 5~8 小節（承・御劍凌雲）：高音清朗揚起＋回旋
    { f: N.E5, d: 2.1, v: 0.135, vib: true, slide: N.D5 }, null, { f: N.D5, d: 1.3, v: 0.11 }, { f: N.B4, d: 1.2, v: 0.105 },
    { f: N.A4, d: 1.9, v: 0.12, vib: true }, { f: N.Fs4, d: 1.2, v: 0.10 }, { f: N.E4, d: 1.5, v: 0.105 }, null,
    { f: N.Fs4, d: 1.4, v: 0.11 }, { f: N.A4, d: 1.2, v: 0.115 }, { f: N.B4, d: 1.8, v: 0.12, slide: N.A4 }, { f: N.A4, d: 1.2, v: 0.10 },
    { f: N.Fs4, d: 2.4, v: 0.12, vib: true }, null, { f: N.E4, d: 1.6, v: 0.095 }, null,

    // 第 9~12 小節（轉・道途蒼茫）：轉入 B 羽調微帶孤寂俠意
    { f: N.B4, d: 2.2, v: 0.13, vib: true, slide: N.A4 }, null, { f: N.A4, d: 1.2, v: 0.105 }, { f: N.Fs4, d: 1.4, v: 0.11 },
    { f: N.E4, d: 2.2, v: 0.12, vib: true }, null, { f: N.D4, d: 1.3, v: 0.10 }, { f: N.B3, d: 1.5, v: 0.105 },
    { f: N.D4, d: 1.6, v: 0.115 }, { f: N.E4, d: 1.2, v: 0.105 }, { f: N.Fs4, d: 2.1, v: 0.125, vib: true }, { f: N.A4, d: 1.3, v: 0.11 },
    { f: N.B4, d: 2.5, v: 0.13, vib: true }, null, { f: N.D5, d: 1.5, v: 0.115 }, null,

    // 第 13~16 小節（合・八十一道枷鎖）：高處落回大地，餘韻悠長
    { f: N.Fs5, d: 2.2, v: 0.135, vib: true, slide: N.E5 }, null, { f: N.E5, d: 1.3, v: 0.115 }, { f: N.D5, d: 1.3, v: 0.115 },
    { f: N.B4, d: 1.8, v: 0.12 }, { f: N.A4, d: 1.3, v: 0.11 }, { f: N.Fs4, d: 1.6, v: 0.11 }, null,
    { f: N.E4, d: 1.5, v: 0.11 }, { f: N.Fs4, d: 1.4, v: 0.115 }, { f: N.A4, d: 2.0, v: 0.125, slide: N.Fs4 }, { f: N.E4, d: 1.3, v: 0.10 },
    { f: N.D4, d: 3.1, v: 0.135, vib: true }, null, null, null
  ];

  // 左手古箏低音和弦根音與五度琶音（對應每 4 步一小節）
  const CALM_BASS_BARS = [
    [N.D2, N.A2, N.D3], [N.D2, N.A2, N.Fs3], [N.B1, N.Fs2, N.B2], [N.A2, N.E3, N.A3],
    [N.G3 * 0.5, N.D3, N.G3], [N.D2, N.A2, N.D3], [N.E2, N.B2, N.E3], [N.A2, N.E3, N.A3],
    [N.B1, N.Fs2, N.B2], [N.E2, N.B2, N.E3], [N.D2, N.A2, N.Fs3], [N.B1, N.Fs2, N.B2],
    [N.G3 * 0.5, N.D3, N.B3], [N.D2, N.A2, N.D3], [N.A2, N.E3, N.A3], [N.D2, N.A2, N.D3]
  ];

  // Boss 戰熱血激昂戰曲：《破枷決戰・燃魂》（148 BPM · 64 步高燃雙段副歌！）
  // 融合雷鳴太鼓疾驅、重低音脈衝、高亢戰胡主旋律、琵琶急掃與戰號五度，與平時清幽古箏截然不同！
  const BOSS_MELODY = [
    // A 段（第 1~8 小節：殺氣驟起・劍拔弩張）
    { f: N.B4, d: 0.36, v: 0.135, slide: N.A4 }, { f: N.B4, d: 0.18, v: 0.10 }, { f: N.D5, d: 0.36, v: 0.14 }, { f: N.E5, d: 0.22, v: 0.13 },
    { f: N.Fs5, d: 0.62, v: 0.15, slide: N.E5 }, null, { f: N.E5, d: 0.22, v: 0.125 }, { f: N.D5, d: 0.22, v: 0.125 },
    { f: N.E5, d: 0.36, v: 0.14 }, { f: N.D5, d: 0.2, v: 0.12 }, { f: N.B4, d: 0.36, v: 0.135 }, { f: N.A4, d: 0.24, v: 0.125 },
    { f: N.Fs4, d: 0.56, v: 0.14 }, null, { f: N.A4, d: 0.2, v: 0.12 }, { f: N.B4, d: 0.22, v: 0.13 },

    { f: N.D5, d: 0.36, v: 0.14, slide: N.B4 }, { f: N.E5, d: 0.2, v: 0.13 }, { f: N.Fs5, d: 0.38, v: 0.15 }, { f: N.A5, d: 0.24, v: 0.145 },
    { f: N.B5, d: 0.68, v: 0.155, slide: N.A5 }, null, { f: N.A5, d: 0.22, v: 0.135 }, { f: N.Fs5, d: 0.22, v: 0.135 },
    { f: N.E5, d: 0.36, v: 0.14 }, { f: N.Fs5, d: 0.2, v: 0.13 }, { f: N.E5, d: 0.34, v: 0.135 }, { f: N.D5, d: 0.22, v: 0.125 },
    { f: N.B4, d: 0.64, v: 0.145 }, null, { f: N.D5, d: 0.2, v: 0.125 }, { f: N.E5, d: 0.2, v: 0.135 },

    // B 段（第 9~16 小節：破枷高燃副歌・全面衝鋒！）
    { f: N.Fs5, d: 0.38, v: 0.155, slide: N.E5 }, { f: N.Fs5, d: 0.18, v: 0.12 }, { f: N.A5, d: 0.38, v: 0.155 }, { f: N.B5, d: 0.24, v: 0.15 },
    { f: N.B5, d: 0.52, v: 0.16 }, { f: N.A5, d: 0.22, v: 0.14 }, { f: N.Fs5, d: 0.34, v: 0.145 }, { f: N.E5, d: 0.22, v: 0.135 },
    { f: N.G4 * 2, d: 0.4, v: 0.15, slide: N.Fs5 }, { f: N.Fs5, d: 0.22, v: 0.135 }, { f: N.E5, d: 0.38, v: 0.145 }, { f: N.D5, d: 0.24, v: 0.13 },
    { f: N.Fs5, d: 0.64, v: 0.155 }, null, { f: N.E5, d: 0.2, v: 0.13 }, { f: N.Fs5, d: 0.2, v: 0.14 },

    { f: N.A5, d: 0.38, v: 0.155, slide: N.Fs5 }, { f: N.B5, d: 0.22, v: 0.155 }, { f: N.A5, d: 0.34, v: 0.15 }, { f: N.Fs5, d: 0.22, v: 0.14 },
    { f: N.E5, d: 0.4, v: 0.145 }, { f: N.D5, d: 0.22, v: 0.13 }, { f: N.B4, d: 0.36, v: 0.14 }, { f: N.D5, d: 0.22, v: 0.135 },
    { f: N.E5, d: 0.36, v: 0.145 }, { f: N.Fs5, d: 0.22, v: 0.14 }, { f: N.A5, d: 0.38, v: 0.155 }, { f: N.Fs5, d: 0.22, v: 0.14 },
    { f: N.B4, d: 0.72, v: 0.155, slide: N.D5 }, null, { f: N.A4, d: 0.18, v: 0.125 }, { f: N.B4, d: 0.2, v: 0.135 }
  ];
  const BOSS_BASS_BARS = [
    N.B1, N.B1, N.G3 * 0.25, N.A1,
    N.D2, N.E2, N.Fs2, N.B1,
    N.B1, N.D2, N.G3 * 0.25, N.Fs2,
    N.E2, N.G3 * 0.25, N.A1, N.B1
  ];

  function scheduleBgmStep(c, stepIdx, when) {
    if (muted || !bgmEnabled) return;

    if (bgmMode === 'boss') {
      const idx = stepIdx % BOSS_MELODY.length;
      const bar = Math.floor(idx / 4);
      const sub = idx % 4;
      const stepDur = 0.202; // 148 BPM 八分音符！
      const root = BOSS_BASS_BARS[bar % BOSS_BASS_BARS.length];
      const note = BOSS_MELODY[idx];

      // 1. 激昂戰胡／主音旋律＋明亮古箏高音齊奏雙層打點
      if (note) {
        playBossHeroLead(c, note.f, when, {
          duration: note.d,
          volume: note.v,
          slideFrom: note.slide || 0,
          pan: (sub - 1.5) * 0.14,
          bright: bar >= 8 ? 1.18 : 1.0
        });
        playBgmGuzhengNote(c, note.f, when, {
          volume: note.v * 0.62,
          duration: Math.max(0.32, note.d * 1.1),
          bright: 1.4,
          pan: -(sub - 1.5) * 0.18
        });
      }

      // 2. 疾馳八分音符重低音貝斯脈衝（全程燃血推進！）
      const bassFreq = sub === 3 ? root * 1.5 : root;
      playBossBassPulse(c, bassFreq, when, 0.185, sub === 0 ? 0.175 : 0.135);
      if (sub === 0 || sub === 2) {
        // 十六分音符雙踏推進
        playBossBassPulse(c, root, when + stepDur * 0.5, 0.11, 0.095);
      }

      // 3. 雷鳴太鼓＋軍鼓熱血戰鼓組（1 重鼓、2 脆軍鼓、3 連鼓、4 軍鼓＋每 4 小節過門滾鼓！）
      if (sub === 0) {
        playBossTaiko(c, when, bar % 2 === 0 ? 'heavy' : 'kick');
      } else if (sub === 1) {
        playBossTaiko(c, when, 'hat');
        playBossTaiko(c, when + stepDur * 0.5, 'kick');
      } else if (sub === 2) {
        playBossTaiko(c, when, 'snare');
        playBossTaiko(c, when + stepDur * 0.5, 'hat');
      } else {
        playBossTaiko(c, when, 'kick');
        if (bar % 4 === 3) {
          // 過門十六分音符戰鼓急滾！
          playBossTaiko(c, when + stepDur * 0.25, 'snare');
          playBossTaiko(c, when + stepDur * 0.5, 'heavy');
          playBossTaiko(c, when + stepDur * 0.75, 'snare');
        } else {
          playBossTaiko(c, when + stepDur * 0.5, 'snare');
        }
      }

      // 4. 琵琶／古箏高燃掃弦和聲（每小節第 1、3 拍點燃張力）
      if (sub === 0) {
        playBossPipaStrum(c, [root * 4, root * 6, root * 8], when, 0.068, -0.25);
      } else if (sub === 2 && bar >= 8) {
        playBossPipaStrum(c, [root * 4, root * 6, root * 8], when, 0.06, 0.25);
      }

      // 5. 大段落轉折：戰號五度長鳴＋戰鑼鈸爆點＋急驟刮奏！
      if (idx === 0 || idx === 32) {
        playBossCymbalCrash(c, when, 0.14);
        playBossWarHorn(c, root * 2, when, 1.5, 0.072);
      } else if (idx === 16 || idx === 48) {
        playBossCymbalCrash(c, when, 0.1);
        playBossWarHorn(c, root * 2, when, 1.15, 0.056);
      }
      if (idx === 31 || idx === 63) {
        playBgmGlissando(c, when + 0.04, true, 8, 3, 0.075);
      }
    } else {
      const idx = stepIdx % CALM_MELODY.length;
      const bar = Math.floor(idx / 4);
      const sub = idx % 4;
      const note = CALM_MELODY[idx];
      if (note) {
        playBgmGuzhengNote(c, note.f, when, {
          volume: note.v,
          duration: note.d,
          bright: 0.96,
          pan: ((idx % 5) - 2) * 0.12,
          vibrato: Boolean(note.vib),
          slideFrom: note.slide || 0
        });
      }

      // 左手順流琶音（每小節第 1、3 拍溫柔托底）
      const chord = CALM_BASS_BARS[bar % CALM_BASS_BARS.length];
      if (sub === 0) {
        playBgmGuzhengNote(c, chord[0], when, { volume: 0.095, duration: 2.3, bright: 0.72, pan: -0.28 });
        playBgmGuzhengNote(c, chord[1], when + 0.09, { volume: 0.072, duration: 1.85, bright: 0.78, pan: -0.1 });
        // 每 4 小節起首添一縷極輕柔遠山幽簫
        if (bar % 4 === 0) {
          playBgmXiaoBreath(c, chord[2] * 2, when + 0.06, 3.6, 0.032);
        }
      } else if (sub === 2) {
        playBgmGuzhengNote(c, chord[2], when, { volume: 0.068, duration: 1.55, bright: 0.82, pan: 0.24 });
      }

      // 段落轉折處演奏仙俠行雲流水【刮奏】
      if (idx === 15 || idx === 47) {
        playBgmGlissando(c, when + 0.05, true, 8, 2, 0.056);
      } else if (idx === 31 || idx === 63) {
        playBgmGlissando(c, when + 0.05, false, 8, 11, 0.052);
      }
    }
  }

  function bgmTick() {
    if (!bgmRunning || !ctx || ctx.state !== 'running') return;
    const stepDur = bgmMode === 'boss' ? 0.202 : 0.43; // boss 148 BPM 熱血戰曲 / calm 70 BPM 仙俠古箏
    const horizon = ctx.currentTime + 0.24;
    if (bgmNextTime < ctx.currentTime - 0.5) {
      bgmNextTime = ctx.currentTime + 0.05;
    }
    while (bgmNextTime < horizon) {
      scheduleBgmStep(ctx, bgmStep, bgmNextTime);
      bgmNextTime += stepDur;
      bgmStep = (bgmStep + 1) % 64;
    }
  }

  function startBgmInternal() {
    const c = ensureContext();
    if (!c) return;
    updateBgmGainSmooth();
    if (bgmRunning) return;
    bgmRunning = true;
    bgmNextTime = c.currentTime + 0.06;
    bgmTimerId = setInterval(bgmTick, 85);
  }

  // --------------------------------------------------------------------------
  // 各動作專屬音效（乾淨俐落、層次分明、絕不破音）
  // --------------------------------------------------------------------------
  return {
    unlock() {
      const c = ensureContext();
      if (c && bgmEnabled && !muted) {
        startBgmInternal();
      }
    },
    setMuted(val) {
      muted = !!val;
      updateBgmGainSmooth();
      if (!muted && bgmEnabled) {
        startBgmInternal();
      }
    },
    isMuted() {
      return muted;
    },
    startBgm() {
      startBgmInternal();
    },
    setBgmEnabled(val) {
      bgmEnabled = !!val;
      updateBgmGainSmooth();
      if (bgmEnabled && !muted) {
        startBgmInternal();
      }
    },
    isBgmEnabled() {
      return bgmEnabled;
    },
    setBgmMode(mode) {
      const next = mode === 'boss' ? 'boss' : 'calm';
      if (bgmMode === next) return;
      bgmMode = next;
      bgmStep = 0;
      if (ctx) {
        bgmNextTime = ctx.currentTime + 0.04;
        if (next === 'boss' && !muted && bgmEnabled) {
          startBgmInternal();
          playBossTaiko(ctx, ctx.currentTime + 0.01, 'heavy');
          playBossCymbalCrash(ctx, ctx.currentTime + 0.01, 0.14);
        }
      }
      updateBgmGainSmooth();
    },
    getBgmMode() {
      return bgmMode;
    },

    // 1. 玩家揮劍三連擊（清脆柔順破風＋輕盈劍吟，三段各具節奏！）
    swordSwing(combo = 0) {
      const step = combo % 3;
      const pan = step === 0 ? -0.22 : step === 1 ? 0.22 : 0;
      if (step === 0) {
        playSweptNoise({ duration: 0.13, startFreq: jitter(2200, 0.06), endFreq: 760, Q: 1.4, volume: 0.15, pink: true, pan });
        playMetalRing({ baseFreq: jitter(880, 0.05), duration: 0.1, volume: 0.045, wet: 0.14, pan });
      } else if (step === 1) {
        playSweptNoise({ duration: 0.14, startFreq: jitter(1250, 0.06), endFreq: 2650, Q: 1.5, volume: 0.16, pink: true, pan });
        playMetalRing({ baseFreq: jitter(1060, 0.05), duration: 0.12, volume: 0.05, wet: 0.16, pan });
      } else {
        playSweptNoise({ duration: 0.2, startFreq: jitter(2900, 0.05), endFreq: 560, Q: 1.3, volume: 0.2, pink: true, wet: 0.18 });
        playMetalRing({ baseFreq: jitter(740, 0.04), duration: 0.22, volume: 0.085, wet: 0.25 });
        playCleanPunch({ startFreq: 145, endFreq: 64, duration: 0.12, volume: 0.12 });
      }
    },

    // 2. 命中敵人（俐落扎實打擊感，帶 45ms 防重疊節流絕不爆音！）
    hit(heavy = false) {
      if (!allowPlay(heavy ? 'hit_heavy' : 'hit_norm', 45)) return;
      const pan = (Math.random() - 0.5) * 0.28;
      if (heavy) {
        playCleanPunch({ startFreq: jitter(175, 0.06), endFreq: 56, duration: 0.18, volume: 0.22, pan });
        playSweptNoise({ duration: 0.11, startFreq: jitter(2100, 0.08), endFreq: 540, filterType: 'lowpass', Q: 1.0, volume: 0.15, pink: true, pan });
        playMetalRing({ baseFreq: jitter(1240, 0.08), duration: 0.15, volume: 0.075, wet: 0.2, pan });
      } else {
        playCleanPunch({ startFreq: jitter(195, 0.08), endFreq: 68, duration: 0.1, volume: 0.15, pan });
        playSweptNoise({ duration: 0.075, startFreq: jitter(1750, 0.08), endFreq: 620, filterType: 'lowpass', Q: 1.0, volume: 0.12, pink: true, pan });
      }
    },

    // 3. 靈氣劍芒（清亮劍吟＋滑順金色月弧風聲）
    swordWave() {
      if (!allowPlay('sword_wave', 85)) return;
      playMetalRing({ baseFreq: 1046.5, duration: 0.38, volume: 0.12, wet: 0.34 });
      playGuzhengPluck(587.33, 0.11, 0.02, 0.45, 1.2);
      playSweptNoise({ duration: 0.28, startFreq: 3200, endFreq: 720, Q: 1.8, volume: 0.17, pink: true, wet: 0.24 });
    },

    // 4. 破妄震氣（瞬吸聚氣 -> 清澈金鐘真氣震爆）
    qiBurst() {
      playSweptNoise({ duration: 0.11, startFreq: 360, endFreq: 1600, Q: 1.6, volume: 0.13, attack: 0.06, pink: true });
      playCleanPunch({ startFreq: 175, endFreq: 52, duration: 0.42, volume: 0.26, delay: 0.05 });
      playTempleBell(293.66, 1.05, 0.16, 0.05);
      playSweptNoise({ duration: 0.36, startFreq: 1700, endFreq: 320, filterType: 'lowpass', Q: 1.0, volume: 0.18, delay: 0.05, pink: true, wet: 0.22 });
    },

    // 5. 輕功瞬步（輕盈絲風拂過）
    dash() {
      if (!allowPlay('dash', 70)) return;
      playSweptNoise({ duration: 0.18, startFreq: jitter(720, 0.06), endFreq: 2800, Q: 1.5, volume: 0.14, pink: true, wet: 0.18 });
      playGuzhengPluck(jitter(784, 0.04), 0.055, 0.01, 0.2, 0.9);
    },

    // 6. 玩家受創（沉穩低悶撞擊，乾淨不爆音）
    playerHurt() {
      if (!allowPlay('player_hurt', 70)) return;
      playCleanPunch({ startFreq: 138, endFreq: 52, duration: 0.22, volume: 0.24 });
      playSweptNoise({ duration: 0.14, startFreq: 760, endFreq: 220, filterType: 'lowpass', Q: 1.0, volume: 0.16, pink: true });
    },

    // 7. Boss 蓄力低鳴（沉穩古鐘低吟；拖劍帶金屬刮擦）
    bossCharge(isSpin = false) {
      playCleanPunch({ startFreq: 108, endFreq: 58, duration: 0.48, volume: 0.18 });
      if (isSpin) {
        playSweptNoise({ duration: 0.52, startFreq: 950, endFreq: 2200, Q: 2.2, volume: 0.12, attack: 0.18, pink: true, wet: 0.2 });
        playMetalRing({ baseFreq: 440, duration: 0.45, volume: 0.08, delay: 0.06 });
      } else {
        playTempleBell(146.83, 0.95, 0.15, 0.03);
      }
    },

    // 8. 刀疤劉裂地重斬（乾淨沉重砸地＋鋼刃震響）
    bossSlam() {
      playCleanPunch({ startFreq: 160, endFreq: 52, duration: 0.62, volume: 0.3 });
      playMetalRing({ baseFreq: 392, duration: 0.36, volume: 0.11, wet: 0.24 });
      playSweptNoise({ duration: 0.48, startFreq: 1100, endFreq: 210, filterType: 'lowpass', Q: 1.0, volume: 0.24, pink: true, wet: 0.2 });
    },

    // 9. 刀疤劉拖劍狂風斬（雙向柔順旋風＋鐵刃嘯音）
    bossSpin() {
      playSweptNoise({ duration: 0.24, startFreq: 580, endFreq: 2100, Q: 1.8, volume: 0.18, pink: true, pan: -0.45 });
      playSweptNoise({ duration: 0.28, startFreq: 2200, endFreq: 560, Q: 1.6, volume: 0.2, delay: 0.14, pink: true, pan: 0.45 });
      playMetalRing({ baseFreq: 523.25, duration: 0.36, volume: 0.1, delay: 0.04 });
    },

    // 10. 境界突破（古箏五聲流水琶音＋仙門金鐘）
    levelUp() {
      const pentatonic = [587.33, 659.25, 739.99, 880.0, 987.77, 1174.66];
      pentatonic.forEach((n, idx) => {
        playGuzhengPluck(n, 0.12, idx * 0.068, 0.85, 1.12, ((idx % 2) * 2 - 1) * 0.28);
      });
      playTempleBell(293.66, 1.85, 0.19, 0.26);
    },

    // 11. 裝備掉落／拾取（依品階 1~5 逐層華麗！）
    loot(tier = 1) {
      if (tier <= 1) {
        playCrystalChime([659.25, 880], 0.085, 0, 0.055, 0.28);
      } else if (tier === 2) {
        playCrystalChime([587.33, 880, 1174.66], 0.1, 0, 0.055, 0.4);
      } else if (tier === 3) {
        playGuzhengPluck(523.25, 0.1, 0, 0.65, 1.05);
        playCrystalChime([783.99, 1046.5, 1318.5], 0.11, 0.05, 0.06, 0.52);
      } else if (tier === 4) {
        playGuzhengPluck(587.33, 0.12, 0, 0.8, 1.2);
        playGuzhengPluck(880, 0.12, 0.07, 0.85, 1.25);
        playCrystalChime([1174.66, 1479.98, 1760], 0.12, 0.1, 0.065, 0.72);
      } else {
        playTempleBell(587.33, 1.9, 0.18, 0);
        [587.33, 880, 1174.66, 1479.98, 1760].forEach((n, i) => {
          playGuzhengPluck(n, 0.1, i * 0.055, 1.05, 1.3, ((i % 2) * 2 - 1) * 0.4);
        });
      }
    },

    // 12. 裝備合成（清脆神兵鍛打＋靈韻和弦）
    synth() {
      playMetalRing({ baseFreq: 1046.5, duration: 0.34, volume: 0.12, wet: 0.32 });
      playCrystalChime([659.25, 987.77, 1318.5], 0.11, 0.08, 0.055, 0.52);
    },

    // 13. 裝備分解（碎玉化靈氣）
    decompose() {
      playCrystalChime([1318.5, 987.77, 659.25], 0.085, 0, 0.04, 0.24);
      playSweptNoise({ duration: 0.2, startFreq: 2800, endFreq: 850, Q: 1.5, volume: 0.09, delay: 0.04, pink: true, wet: 0.22 });
    },

    // 14. 穿戴裝備（俐落扣甲佩劍聲）
    equip() {
      playMetalRing({ baseFreq: 880, duration: 0.15, volume: 0.09, wet: 0.16 });
      playSweptNoise({ duration: 0.075, startFreq: 1500, endFreq: 620, Q: 1.3, volume: 0.1, delay: 0.025, pink: true });
    },

    // 15. 玉簡存檔（溫潤古磬清響）
    save() {
      playTempleBell(523.25, 1.1, 0.13, 0);
      playCrystalChime([783.99, 1046.5], 0.095, 0.08, 0.07, 0.5);
    },

    // 16. Boss 擊敗凱旋（戰鼓＋古箏豪邁五聲＋金鐘）
    bossVictory() {
      playCleanPunch({ startFreq: 125, endFreq: 54, duration: 0.45, volume: 0.26 });
      playCleanPunch({ startFreq: 132, endFreq: 56, duration: 0.38, volume: 0.22, delay: 0.2 });
      const melody = [392.0, 523.25, 659.25, 783.99, 1046.5, 1318.5];
      melody.forEach((n, i) => {
        playGuzhengPluck(n, 0.12, 0.08 + i * 0.088, 1.15, 1.2, ((i % 2) * 2 - 1) * 0.34);
      });
      playTempleBell(261.63, 2.2, 0.19, 0.36);
    },

    // 17. 一拳轟穿大殿後牆（沉厚碎石崩落）
    wallSmash() {
      playCleanPunch({ startFreq: 170, endFreq: 52, duration: 0.82, volume: 0.32 });
      playSweptNoise({ duration: 0.78, startFreq: 900, endFreq: 180, filterType: 'lowpass', Q: 1.0, volume: 0.26, pink: true, wet: 0.28 });
      for (let i = 0; i < 3; i++) {
        playSweptNoise({
          duration: 0.22,
          startFreq: jitter(1600, 0.2),
          endFreq: 480,
          Q: 1.4,
          volume: 0.12,
          delay: 0.14 + i * 0.12,
          pink: true,
          pan: (i - 1) * 0.5
        });
      }
    },

    // 18. 腐屍破土起棺（泥土翻湧＋陰森低吟）
    corpseRise() {
      playSweptNoise({ duration: 0.55, startFreq: 480, endFreq: 180, filterType: 'lowpass', Q: 1.1, volume: 0.2, pink: true });
      playHowlVoice({ pitchStart: 155, pitchPeak: 125, pitchEnd: 92, duration: 0.65, filterFreq: 380, volume: 0.14, delay: 0.06 });
    },

    // 19. 玩家召喚友軍殭屍（幽藍招魂鈴＋聚靈風息）
    summonAllyZombie(count = 1) {
      playCrystalChime(count >= 3 ? [880, 1174.66, 1567.98] : [783.99, 1046.5], 0.11, 0, 0.065, 0.58);
      playSweptNoise({ duration: 0.42, startFreq: 420, endFreq: 1350, Q: 1.8, volume: 0.14, delay: 0.05, pink: true, wet: 0.3 });
      playCleanPunch({ startFreq: 130, endFreq: 58, duration: 0.34, volume: 0.18, delay: 0.08 });
    },

    // 20. 血狼王仰天長嚎（溫潤真實山谷狼嚎，無尖銳破音）
    wolfHowl() {
      playHowlVoice({
        pitchStart: jitter(235, 0.05),
        pitchPeak: jitter(510, 0.05),
        pitchEnd: jitter(305, 0.06),
        duration: 1.05,
        filterFreq: 860,
        volume: 0.17
      });
      playSweptNoise({ duration: 0.72, startFreq: 920, endFreq: 380, Q: 1.8, volume: 0.08, delay: 0.08, pink: true, wet: 0.34 });
    },

    // 21. 惡狼／血狼王利爪撕裂（俐落雙／三連爪風）
    clawSlash(heavy = false) {
      if (!allowPlay('claw', 55)) return;
      const hits = heavy ? 3 : 2;
      for (let i = 0; i < hits; i++) {
        playSweptNoise({
          duration: heavy ? 0.13 : 0.09,
          startFreq: jitter(heavy ? 2800 : 3200, 0.08),
          endFreq: heavy ? 540 : 820,
          Q: 1.8,
          volume: heavy ? 0.16 : 0.12,
          delay: i * 0.036,
          pink: true,
          pan: (i - 1) * 0.4
        });
      }
      playCleanPunch({ startFreq: heavy ? 170 : 200, endFreq: 58, duration: heavy ? 0.18 : 0.11, volume: heavy ? 0.2 : 0.12 });
    },

    // 22. 瞬身殘影（俐落破空殘影掠過）
    wolfBlink() {
      playSweptNoise({ duration: 0.14, startFreq: 3600, endFreq: 760, Q: 2.0, volume: 0.16, pink: true, wet: 0.24 });
      playCleanPunch({ startFreq: 260, endFreq: 78, duration: 0.1, volume: 0.14 });
    },

    // 23. 【金・鐵陣】玄鐵巨刺牢籠升起（五連重鐵清鳴合鎖！）
    ironPrison() {
      playCleanPunch({ startFreq: 165, endFreq: 54, duration: 0.38, volume: 0.24 });
      [0, 0.045, 0.09, 0.135, 0.18].forEach((d, idx) => {
        playMetalRing({
          baseFreq: jitter(480 + idx * 88, 0.05),
          duration: 0.42,
          volume: 0.1,
          delay: d,
          wet: 0.3,
          pan: (idx - 2) * 0.3
        });
      });
    },

    // 24. 血狼王處決：背後連斬 99 刀（左右立體聲清脆寒芒！）
    rapidSlash99() {
      if (!allowPlay('slash99', 42)) return;
      const pan = (Math.random() * 2 - 1) * 0.8;
      playSweptNoise({ duration: 0.055, startFreq: jitter(3600, 0.15), endFreq: 1100, Q: 1.8, volume: 0.11, pink: true, pan });
      playMetalRing({ baseFreq: jitter(1480, 0.16), duration: 0.075, volume: 0.065, wet: 0.14, pan });
    },

    // 25. 血狼王 99 刀碎裂終結（乾淨震撼爆散＋清脆玉碎）
    wolfShatter() {
      playCleanPunch({ startFreq: 155, endFreq: 52, duration: 0.78, volume: 0.32 });
      playSweptNoise({ duration: 0.65, startFreq: 3400, endFreq: 380, Q: 1.3, volume: 0.22, pink: true, wet: 0.34 });
      playCrystalChime([1174.66, 1567.98, 2093.0, 1760], 0.09, 0.04, 0.045, 0.42);
    },

    // 26. 千面鬼變身／戲面現身（柔順煙霧＋戲曲玉聲）
    disguisePoof() {
      playSweptNoise({ duration: 0.24, startFreq: 1500, endFreq: 360, Q: 1.4, volume: 0.17, pink: true, wet: 0.24 });
      playGuzhengPluck(622.25, 0.09, 0.03, 0.34, 1.1);
      playCrystalChime([1244.5], 0.075, 0.02, 0, 0.24);
    },

    // 27. 黑毒粉／百毒黑霧（嘶嘶霧散＋清透劇毒氣泡）
    blackMistHiss() {
      playSweptNoise({ duration: 0.78, startFreq: 2400, endFreq: 520, Q: 1.6, volume: 0.18, pink: true, wet: 0.28 });
      playBubblePops(7, 290, 0.68, 0.09, 0.06);
      playCleanPunch({ startFreq: 118, endFreq: 56, duration: 0.45, volume: 0.14 });
    },

    // 28. 千面鬼細劍穿刺（銳利寒鋒清鳴）
    pierceStrike() {
      playMetalRing({ baseFreq: 1760, duration: 0.28, volume: 0.12, wet: 0.26 });
      playSweptNoise({ duration: 0.16, startFreq: 4200, endFreq: 860, Q: 2.0, volume: 0.17, pink: true });
      playCleanPunch({ startFreq: 195, endFreq: 66, duration: 0.14, volume: 0.16 });
    },

    // 29. 打穿市集地板開啟地下黑市（深沉地宮開啟＋古鐘迴響）
    floorSmash() {
      playCleanPunch({ startFreq: 148, endFreq: 50, duration: 0.95, volume: 0.34, wet: 0.32 });
      playSweptNoise({ duration: 0.88, startFreq: 820, endFreq: 150, filterType: 'lowpass', Q: 1.0, volume: 0.26, pink: true, wet: 0.34 });
      playTempleBell(110.0, 1.65, 0.15, 0.08);
    },

    // 30. 毒寡婦【蝕骨毒風】（順滑盤旋風嘯＋毒霧氣泡）
    poisonWindHowl() {
      playSweptNoise({ duration: 1.05, startFreq: 420, endFreq: 1750, Q: 2.5, volume: 0.18, attack: 0.24, pink: true, wet: 0.36, pan: -0.35 });
      playSweptNoise({ duration: 0.85, startFreq: 1850, endFreq: 460, Q: 2.3, volume: 0.17, delay: 0.22, pink: true, wet: 0.36, pan: 0.35 });
      playBubblePops(5, 380, 0.78, 0.075, 0.12);
    },

    // 31. 毒寡婦【十連毒飛刀】（左右立體聲連發清脆飛刀破空！）
    daggerVolley() {
      for (let i = 0; i < 6; i++) {
        const pan = (i / 5 - 0.5) * 1.2;
        playSweptNoise({ duration: 0.075, startFreq: jitter(3800, 0.1), endFreq: 1300, Q: 1.9, volume: 0.11, delay: i * 0.036, pink: true, pan });
        playMetalRing({ baseFreq: jitter(1960, 0.1), duration: 0.08, volume: 0.055, delay: i * 0.036, wet: 0.16, pan });
      }
    },

    // 32. 毒寡婦【飛毒】（機簧撥弦＋銳利箭嘯）
    flyingVenomShot() {
      playGuzhengPluck(261.63, 0.13, 0, 0.18, 1.25);
      playSweptNoise({ duration: 0.24, startFreq: 3100, endFreq: 920, Q: 2.1, volume: 0.16, delay: 0.02, pink: true, wet: 0.24 });
      playMetalRing({ baseFreq: 1560, duration: 0.18, volume: 0.085, delay: 0.02 });
    },

    // 33. 毒寡婦【瞬身背後黑氣砲】（渾厚暗勁轟擊＋幽冥風嘯）
    darkQiBlast() {
      playCleanPunch({ startFreq: 205, endFreq: 52, duration: 0.52, volume: 0.3, wet: 0.24 });
      playSweptNoise({ duration: 0.44, startFreq: 2100, endFreq: 280, filterType: 'lowpass', Q: 1.2, volume: 0.22, pink: true, wet: 0.26 });
      playHowlVoice({ pitchStart: 220, pitchPeak: 165, pitchEnd: 95, duration: 0.42, filterFreq: 520, volume: 0.12 });
    },

    // 34. 腐屍迷昏臭氣（濁氣滾泡）
    toxicCloud() {
      playSweptNoise({ duration: 0.62, startFreq: 860, endFreq: 280, Q: 1.6, volume: 0.16, pink: true, wet: 0.26 });
      playBubblePops(6, 230, 0.58, 0.095, 0.04);
    },

    // 35. 武學組合拳（緊實俐落拳風拍擊＋乾淨重拳）
    punchHit(uppercut = false) {
      if (!allowPlay('punch', 50)) return;
      const pan = uppercut ? 0 : (Math.random() - 0.5) * 0.42;
      playCleanPunch({
        startFreq: jitter(uppercut ? 195 : 165, 0.06),
        endFreq: uppercut ? 54 : 62,
        duration: uppercut ? 0.22 : 0.13,
        volume: uppercut ? 0.26 : 0.2,
        pan
      });
      playSweptNoise({
        duration: uppercut ? 0.15 : 0.08,
        startFreq: uppercut ? 720 : 1450,
        endFreq: uppercut ? 2100 : 420,
        Q: 1.3,
        volume: uppercut ? 0.16 : 0.14,
        pink: true,
        pan
      });
    },

    // 36. 打破禁忌枷鎖（清脆鎖鏈崩斷 -> 洪亮金鐘 -> 古箏五聲飛昇！）
    shackleBreak() {
      [0, 0.055, 0.11].forEach((d, i) => {
        playMetalRing({ baseFreq: 880 + i * 240, duration: 0.34, volume: 0.12, delay: d, wet: 0.34, pan: (i - 1) * 0.5 });
      });
      playCleanPunch({ startFreq: 165, endFreq: 52, duration: 1.05, volume: 0.32, delay: 0.08, wet: 0.3 });
      playSweptNoise({ duration: 1.0, startFreq: 520, endFreq: 2600, Q: 1.5, volume: 0.18, delay: 0.08, pink: true, wet: 0.36 });
      playTempleBell(220, 2.2, 0.22, 0.12);
      [523.25, 659.25, 783.99, 1046.5, 1318.5, 1567.98].forEach((n, i) => {
        playGuzhengPluck(n, 0.11, 0.18 + i * 0.075, 1.15, 1.25, ((i % 2) * 2 - 1) * 0.4);
      });
    },

    // 37. 【金・萬金飛刺】召喚金針群（清亮金玉懸浮）
    metalSpikesSummon() {
      playCrystalChime([1046.5, 1318.5, 1567.98, 2093.0], 0.095, 0, 0.04, 0.38);
      playMetalRing({ baseFreq: 1480, duration: 0.24, volume: 0.075, delay: 0.04, wet: 0.28 });
    },

    // 38. 單顆金刺射出（帶 40ms 防重疊節流，25 連齊射也超清脆不爆音！）
    metalSpikeLaunch() {
      if (!allowPlay('metal_spike', 42)) return;
      const pan = (Math.random() - 0.5) * 1.0;
      playMetalRing({ baseFreq: jitter(1840, 0.12), duration: 0.08, volume: 0.05, wet: 0.14, pan });
    },

    // 39. 【金・大金塊】蓄力神聖金鐘共鳴（清越拔高，越蓄越震撼）
    goldBlockChargeTick(pct = 0) {
      const base = 261.63 + pct * 392;
      playTempleBell(base, 0.44 + pct * 0.22, 0.09 + pct * 0.06, 0);
      playCrystalChime([base * 2], 0.045 + pct * 0.04, 0.01, 0, 0.22);
    },

    // 40. 【金・大金塊】拋擲金隕破空
    goldBlockLaunch() {
      playCleanPunch({ startFreq: 195, endFreq: 68, duration: 0.24, volume: 0.2 });
      playSweptNoise({ duration: 0.34, startFreq: 2100, endFreq: 480, Q: 1.5, volume: 0.19, pink: true, wet: 0.26 });
      playMetalRing({ baseFreq: 659.25, duration: 0.3, volume: 0.11 });
    },

    // 41. 【金・大金塊】巨型純金隕星砸落（沉穩地裂＋鎮天洪鐘＋清脆金碎！）
    goldBlockImpact(pct = 1) {
      const heavy = 0.72 + pct * 0.45;
      playCleanPunch({ startFreq: 170, endFreq: 52, duration: 0.85 * heavy, volume: Math.min(0.34, 0.26 * heavy), wet: 0.28 });
      playTempleBell(146.83 + pct * 73, 1.9 * heavy, Math.min(0.24, 0.17 * heavy), 0.02);
      playSweptNoise({ duration: 0.68 * heavy, startFreq: 1450, endFreq: 220, filterType: 'lowpass', Q: 1.0, volume: 0.22, pink: true, wet: 0.26 });
      [0.04, 0.09, 0.14, 0.19].forEach((d, i) => {
        playMetalRing({
          baseFreq: jitter(980 + i * 220, 0.08),
          duration: 0.28,
          volume: 0.065 * heavy,
          delay: d,
          pan: (i - 1.5) * 0.45
        });
      });
    },

    // 42. 紅白一閃・一刀兩斷處決（清亮居合拔劍寒鳴＋乾脆一斬）
    executionSlash() {
      playMetalRing({ baseFreq: 1680, duration: 0.42, volume: 0.15, wet: 0.36 });
      playSweptNoise({ duration: 0.24, startFreq: 4200, endFreq: 520, Q: 1.8, volume: 0.22, pink: true, wet: 0.3 });
      playCleanPunch({ startFreq: 170, endFreq: 54, duration: 0.52, volume: 0.28, delay: 0.04, wet: 0.24 });
    },

    // 43. 召喚御劍起飛（仙俠長劍清鳴＋古箏滑音扶搖直上）
    summonFlyingSword() {
      playMetalRing({ baseFreq: 1174.66, duration: 0.58, volume: 0.11, wet: 0.38 });
      [587.33, 880, 1174.66, 1760].forEach((n, i) => {
        playGuzhengPluck(n, 0.09, i * 0.045, 0.68, 1.25);
      });
      playSweptNoise({ duration: 0.3, startFreq: 950, endFreq: 3200, Q: 1.6, volume: 0.11, pink: true, wet: 0.3 });
    },

    // 44. 吐納療傷（溫潤古箏回春五聲＋靈泉清韻）
    heal() {
      const notes = [440, 523.25, 659.25, 880];
      notes.forEach((n, idx) => {
        playGuzhengPluck(n, 0.1, idx * 0.085, 0.82, 0.9, ((idx % 2) * 2 - 1) * 0.22);
      });
      playCrystalChime([1318.5, 1760], 0.065, 0.22, 0.08, 0.58);
    },

    // 45. UI 輕點（柔和玉牌輕叩）
    uiClick() {
      playCrystalChime([jitter(920, 0.03)], 0.05, 0, 0, 0.085);
    },

    // 九尾領域展開：stage = eye 睜眼／lamp 第 i 盞魂燈／swallow 結界吞沒／title 法相題字／shatter 碎界
    empressDomain(stage, i = 0) {
      if (stage === 'eye') {
        playCleanPunch({ startFreq: 92, endFreq: 40, duration: 1.1, volume: 0.3, wet: 0.4 }); playCrystalChime([1318.5, 1975.5], 0.1, 0.05, 0.05, 0.9);
      } else if (stage === 'lamp') {
        const f = [220, 246.94, 293.66, 329.63, 392, 440, 493.88, 587.33, 659.26][i] || 659.26;
        playGuzhengPluck(f, 0.17, 0, 0.9, 1.2, (i - 4) * 0.16); playTempleBell(f * 2, 0.8, 0.07, 0.01);
      } else if (stage === 'swallow') {
        playSweptNoise({ duration: 1.25, startFreq: 180, endFreq: 3000, Q: 1.8, volume: 0.24, pink: true, wet: 0.4 }); playCleanPunch({ startFreq: 60, endFreq: 150, duration: 1.1, volume: 0.24, wet: 0.35 });
      } else if (stage === 'title') {
        playTempleBell(110, 3, 0.26, 0); playTempleBell(164.81, 2.4, 0.14, 0.05); playCleanPunch({ startFreq: 120, endFreq: 42, duration: 0.8, volume: 0.32, wet: 0.35 });
      } else {
        playCrystalChime([2093, 2637, 3136, 3951], 0.13, 0, 0.03, 0.7); playSweptNoise({ duration: 0.7, startFreq: 5200, endFreq: 500, Q: 1.2, volume: 0.24, pink: true, wet: 0.35 }); playCleanPunch({ startFreq: 175, endFreq: 38, duration: 0.9, volume: 0.36, wet: 0.3 });
      }
    },

    // 46. 第二章：青雲古鐘悠揚鐘鳴
    bellToll() {
      playTempleBell(130.81, 3.2, 0.24, 0);
      playTempleBell(261.63, 2.2, 0.12, 0.04);
    },

    // 47. 水鬼製造水攤水花聲
    waterSplash() {
      if (!allowPlay('water_splash', 80)) return;
      playSweptNoise({ duration: 0.34, startFreq: 1650, endFreq: 420, Q: 1.5, volume: 0.16, pink: true, wet: 0.25 });
      playBubblePops(6, 360, 0.3, 0.09, 0.02);
    },

    // 48. 鐵掌翻江：掌勁震空＋翻江狂風
    palmStrike() {
      playCleanPunch({ startFreq: 185, endFreq: 52, duration: 0.42, volume: 0.3 });
      playSweptNoise({ duration: 0.46, startFreq: 2400, endFreq: 380, Q: 1.6, volume: 0.22, pink: true, wet: 0.28 });
    },

    // 49. 鐵掌翻江：萬劍歸宗（81 劍齊鳴陣列！）
    myriadSwordsSummon() {
      [0, 0.05, 0.1, 0.16, 0.22].forEach((d, i) => {
        playMetalRing({ baseFreq: 1100 + i * 240, duration: 0.38, volume: 0.09, delay: d, wet: 0.35, pan: (i - 2) * 0.4 });
      });
      playSweptNoise({ duration: 0.55, startFreq: 1200, endFreq: 4200, Q: 1.8, volume: 0.15, pink: true, wet: 0.3 });
    },

    // 50. 鐵掌翻江：嗑藥狂化爆發
    pillEnrage() {
      playCleanPunch({ startFreq: 135, endFreq: 50, duration: 0.65, volume: 0.32 });
      playTempleBell(164.81, 1.8, 0.2, 0.06);
      playSweptNoise({ duration: 0.9, startFreq: 420, endFreq: 2800, Q: 2.0, volume: 0.2, delay: 0.08, pink: true, wet: 0.36 });
    },

    // 51. 如來佛掌：遮天大金掌從天轟落（洪鐘＋佛音＋震天巨響！）
    buddhaPalmSlam() {
      playCleanPunch({ startFreq: 175, endFreq: 48, duration: 1.15, volume: 0.36, wet: 0.34 });
      playTempleBell(146.83, 2.6, 0.26, 0.02);
      playTempleBell(293.66, 2.0, 0.15, 0.08);
      playSweptNoise({ duration: 0.92, startFreq: 1650, endFreq: 190, filterType: 'lowpass', Q: 1.0, volume: 0.25, pink: true, wet: 0.34 });
    },

    // 52. 渡劫護盾：玄金靈罩結陣清音
    shieldActivate() {
      playCrystalChime([783.99, 1046.5, 1318.5, 1567.98], 0.11, 0, 0.055, 0.56);
      playTempleBell(392.0, 1.25, 0.13, 0.05);
    },

    // 53. 渡劫天雷：九霄劈天霹靂＋滾滾雷鳴
    tribulationThunder() {
      playCleanPunch({ startFreq: 210, endFreq: 48, duration: 1.35, volume: 0.38, wet: 0.36 });
      playSweptNoise({ duration: 0.28, startFreq: 5200, endFreq: 680, Q: 1.4, volume: 0.26, pink: false, wet: 0.32 });
      playSweptNoise({ duration: 1.45, startFreq: 1450, endFreq: 140, filterType: 'lowpass', Q: 1.1, volume: 0.28, delay: 0.08, pink: true, wet: 0.38 });
      playTempleBell(110.0, 2.8, 0.22, 0.12);
    },

    // 54. 血氣斬：裂空血刃高速交叉斬擊
    bloodQiSlash() {
      if (!allowPlay('blood_qi_slash', 65)) return;
      playMetalRing({ baseFreq: jitter(1420, 0.12), duration: 0.22, volume: 0.095, wet: 0.28 });
      playSweptNoise({ duration: 0.14, startFreq: jitter(3800, 0.15), endFreq: 620, Q: 1.9, volume: 0.17, pink: true, wet: 0.24 });
    },

    // 55. 血狼神：瞬身法相下撲重擊
    wolfGodAvatar() {
      playCleanPunch({ startFreq: 190, endFreq: 46, duration: 0.72, volume: 0.34, wet: 0.3 });
      playHowlVoice({ pitchStart: 220, pitchPeak: 440, pitchEnd: 180, duration: 0.65, filterFreq: 760, volume: 0.18 });
      playSweptNoise({ duration: 0.52, startFreq: 1800, endFreq: 240, filterType: 'lowpass', Q: 1.1, volume: 0.22, pink: true, wet: 0.28 });
    },

    // 56. 血狼神：疾影撕咬巨口噬下
    wolfFrenzyBite() {
      playCleanPunch({ startFreq: 230, endFreq: 55, duration: 0.42, volume: 0.32 });
      playSweptNoise({ duration: 0.19, startFreq: 3400, endFreq: 480, Q: 1.8, volume: 0.24, pink: true, wet: 0.22 });
      playMetalRing({ baseFreq: 680, duration: 0.22, volume: 0.11, delay: 0.03 });
    },

    // 57. 狼變身：化形靈狼長嘯＋血金靈霧變幻
    wolfTransform(toWolf = true) {
      playHowlVoice({
        pitchStart: toWolf ? 240 : 420,
        pitchPeak: toWolf ? 520 : 280,
        pitchEnd: toWolf ? 340 : 190,
        duration: 0.78,
        filterFreq: 860,
        volume: 0.16
      });
      playCrystalChime(toWolf ? [587.33, 880, 1174.66] : [1174.66, 880, 587.33], 0.1, 0.04, 0.055, 0.42);
      playSweptNoise({ duration: 0.38, startFreq: toWolf ? 600 : 2400, endFreq: toWolf ? 2600 : 520, Q: 1.6, volume: 0.14, pink: true, wet: 0.28 });
    },

    // 58. 輕功水上飄／水刃飛斬
    waterBlade(giant = false) {
      if (!allowPlay(giant ? 'giant_water_blade' : 'water_blade', giant ? 120 : 55)) return;
      playSweptNoise({
        duration: giant ? 0.62 : 0.18,
        startFreq: giant ? 2600 : 3200,
        endFreq: giant ? 260 : 720,
        Q: 1.6,
        volume: giant ? 0.28 : 0.14,
        pink: true,
        wet: 0.32
      });
      if (giant) {
        playCleanPunch({ startFreq: 180, endFreq: 48, duration: 0.58, volume: 0.32, wet: 0.28 });
      }
    },

    // 59. 噴泉爆發／滔天海嘯
    tsunamiRoar() {
      playCleanPunch({ startFreq: 155, endFreq: 44, duration: 1.15, volume: 0.36, wet: 0.36 });
      playSweptNoise({ duration: 1.35, startFreq: 1400, endFreq: 180, filterType: 'lowpass', Q: 1.0, volume: 0.28, pink: true, wet: 0.38 });
      playBubblePops(8, 320, 0.5, 0.09, 0.04);
    },

    // 60. 千古水神：歐拉歐拉歐拉疾風連拳！
    oraPunch() {
      if (!allowPlay('ora_punch', 45)) return;
      playCleanPunch({ startFreq: jitter(240, 0.1), endFreq: 68, duration: 0.11, volume: 0.24 });
      playSweptNoise({ duration: 0.09, startFreq: jitter(2600, 0.15), endFreq: 540, Q: 1.7, volume: 0.16, pink: true });
    },

    // 61. 水線高壓水柱噴射
    waterBeamPulse() {
      if (!allowPlay('water_beam', 160)) return;
      playSweptNoise({ duration: 0.22, startFreq: 2200, endFreq: 980, Q: 1.4, volume: 0.14, pink: true, wet: 0.24 });
    },

    // 62. 水線命中地板連續水爆小爆炸
    waterBeamBoom() {
      if (!allowPlay('water_beam_boom', 85)) return;
      playCleanPunch({ startFreq: jitter(190, 0.14), endFreq: 68, duration: 0.11, volume: 0.17, pan: (Math.random() - 0.5) * 0.25 });
      playSweptNoise({ duration: 0.13, startFreq: jitter(2500, 0.16), endFreq: 520, Q: 1.5, volume: 0.15, pink: true, wet: 0.22 });
    },

    // 63. 潛入水下世界／上浮破水音效
    diveUnderwater() {
      playCleanPunch({ startFreq: 165, endFreq: 54, duration: 0.45, volume: 0.24, wet: 0.35 });
      playSweptNoise({ duration: 0.72, startFreq: 2100, endFreq: 260, filterType: 'lowpass', Q: 1.1, volume: 0.22, pink: true, wet: 0.4 });
      playBubblePops(10, 420, 0.48, 0.11, 0.04);
    },

    // 64. 傳奇三叉戟迴旋投擲／刺擊／接住
    tridentThrow() {
      playMetalRing({ baseFreq: 1180, duration: 0.32, volume: 0.12, wet: 0.3 });
      playSweptNoise({ duration: 0.26, startFreq: 3400, endFreq: 620, Q: 1.8, volume: 0.2, pink: true, wet: 0.26 });
    },
    tridentThrust() {
      playCleanPunch({ startFreq: 210, endFreq: 58, duration: 0.22, volume: 0.26, wet: 0.24 });
      playMetalRing({ baseFreq: 960, duration: 0.26, volume: 0.11, wet: 0.24 });
      playSweptNoise({ duration: 0.18, startFreq: 2800, endFreq: 480, Q: 1.5, volume: 0.18, pink: true });
    },
    tridentCatch() {
      playMetalRing({ baseFreq: 1460, duration: 0.18, volume: 0.09, wet: 0.2 });
      playCrystalChime([739.99, 1174.66], 0.08, 0.01, 0.03, 0.22);
    },

    // 65. Boss 重拍／重拳衝擊音效（巨鼋噴泉重拍、血狼神高空墜擊等）
    bossHeavySlam() {
      playCleanPunch({ startFreq: 165, endFreq: 38, duration: 0.58, volume: 0.36, wet: 0.32 });
      playSweptNoise({ duration: 0.42, startFreq: 1650, endFreq: 180, filterType: 'lowpass', Q: 1.2, volume: 0.26, pink: true, wet: 0.28 });
    },

    // 66. 御劍術升空／墜劍音效
    swordFlight(enable = true) {
      playMetalRing({ baseFreq: enable ? 1280 : 720, duration: 0.28, volume: 0.11, wet: 0.28 });
      playCrystalChime(enable ? [587.33, 880, 1174.66] : [880, 587.33], 0.09, 0.01, 0.035, 0.32);
      playSweptNoise({
        duration: 0.32,
        startFreq: enable ? 680 : 2200,
        endFreq: enable ? 2800 : 480,
        Q: 1.5,
        volume: 0.15,
        pink: true,
        wet: 0.25
      });
    },

    // 67. 趙無極・劍御高速劍幕殘影音
    zhaoSwordWhirl() {
      if (!allowPlay('zhao_whirl', 90)) return;
      playMetalRing({ baseFreq: jitter(1680, 0.12), duration: 0.16, volume: 0.085, wet: 0.22 });
      playSweptNoise({ duration: 0.14, startFreq: jitter(4200, 0.15), endFreq: 900, Q: 2.1, volume: 0.14, pink: true });
    },

    // 68. 趙無極・紅眼熾劍絕斬重劈＋碎石轟裂
    zhaoRedCleave(isWindup = false) {
      if (isWindup) {
        playTempleBell(146.83, 1.35, 0.2, 0);
        playMetalRing({ baseFreq: 1920, duration: 0.62, volume: 0.13, wet: 0.38 });
      } else {
        playCleanPunch({ startFreq: 155, endFreq: 34, duration: 0.92, volume: 0.42, wet: 0.36 });
        playSweptNoise({ duration: 0.85, startFreq: 2100, endFreq: 140, filterType: 'lowpass', Q: 1.0, volume: 0.32, pink: true, wet: 0.35 });
        playMetalRing({ baseFreq: 740, duration: 0.55, volume: 0.14, delay: 0.02, wet: 0.3 });
      }
    },

    // 69. 趙無極・天降大劍拋飛與重墜
    zhaoGiantSwordDrop(isThrow = false) {
      if (isThrow) {
        playMetalRing({ baseFreq: 1420, duration: 0.38, volume: 0.12, wet: 0.3 });
        playSweptNoise({ duration: 0.42, startFreq: 750, endFreq: 3400, Q: 1.8, volume: 0.18, pink: true });
      } else {
        playCleanPunch({ startFreq: 165, endFreq: 36, duration: 0.88, volume: 0.38, wet: 0.34 });
        playSweptNoise({ duration: 0.72, startFreq: 1850, endFreq: 160, filterType: 'lowpass', Q: 1.1, volume: 0.28, pink: true, wet: 0.32 });
        playMetalRing({ baseFreq: 520, duration: 0.65, volume: 0.15, wet: 0.36 });
      }
    },

    // 70. 趙無極・飲酒回血（酒葫蘆暢飲＋玉霧回春）
    zhaoWineDrink() {
      playBubblePops(6, 380, 0.42, 0.12, 0.05);
      playCrystalChime([523.25, 659.25, 783.99, 1046.5], 0.085, 0.08, 0.06, 0.35);
    },

    // 71. 趙無極・亂影瞬身閃現音
    blinkFlash() {
      if (!allowPlay('blink_flash', 60)) return;
      playSweptNoise({ duration: 0.14, startFreq: jitter(3600, 0.15), endFreq: 520, Q: 2.0, volume: 0.18, pink: true, wet: 0.22 });
      playMetalRing({ baseFreq: jitter(1540, 0.12), duration: 0.14, volume: 0.075, wet: 0.2 });
    },

    // 72. 無名殘魂・斬天超大劍氣
    namelessSkySlash() {
      playMetalRing({ baseFreq: 1320, duration: 0.58, volume: 0.16, wet: 0.36 });
      playSweptNoise({ duration: 0.52, startFreq: 3400, endFreq: 340, Q: 1.6, volume: 0.28, pink: true, wet: 0.34 });
      playCleanPunch({ startFreq: 195, endFreq: 48, duration: 0.42, volume: 0.28, wet: 0.3 });
    },

    // 73. 無名殘魂・斬神（青綠十倍巨劍氣從天而降）
    namelessGodSlash(isImpact = false) {
      if (!isImpact) {
        playTempleBell(293.66, 1.05, 0.17, 0);
        playCrystalChime([587.33, 880, 1318.5], 0.1, 0.02, 0.04, 0.36);
      } else {
        playCleanPunch({ startFreq: 175, endFreq: 32, duration: 0.95, volume: 0.4, wet: 0.38 });
        playMetalRing({ baseFreq: 680, duration: 0.72, volume: 0.16, wet: 0.38 });
        playSweptNoise({ duration: 0.78, startFreq: 2400, endFreq: 140, filterType: 'lowpass', Q: 1.1, volume: 0.3, pink: true, wet: 0.36 });
      }
    },

    // 74. 無名殘魂・10800連斬（三階段遞進狂斬鋼音）
    namelessMultiSlash(stage = 1) {
      if (!allowPlay('nameless_10800_' + stage, 55)) return;
      const baseF = stage === 3 ? 1980 : stage === 2 ? 1560 : 1220;
      playMetalRing({ baseFreq: jitter(baseF, 0.16), duration: 0.14, volume: 0.11 + stage * 0.02, wet: 0.26 });
      playSweptNoise({ duration: 0.11, startFreq: jitter(3800, 0.18), endFreq: 680, Q: 2.0, volume: 0.16 + stage * 0.02, pink: true });
      if (stage === 3) {
        playCleanPunch({ startFreq: 160, endFreq: 42, duration: 0.24, volume: 0.24, wet: 0.28 });
      }
    },

    // 75. 一劍開天・終極裂天巨爆（目前最壯觀的多層雷震＋劍鳴＋天崩爆炸音）
    heavenSplitExplosion(isCharge = false) {
      if (isCharge) {
        playTempleBell(146.83, 1.8, 0.22, 0);
        playCrystalChime([440, 659.25, 880, 1318.51, 1760], 0.11, 0.04, 0.07, 0.42);
        playSweptNoise({ duration: 1.2, startFreq: 420, endFreq: 3600, Q: 2.2, volume: 0.18, pink: true, wet: 0.38 });
      } else {
        playCleanPunch({ startFreq: 145, endFreq: 24, duration: 1.45, volume: 0.46, wet: 0.42 });
        playCleanPunch({ startFreq: 260, endFreq: 44, duration: 0.85, delay: 0.06, volume: 0.34, wet: 0.36 });
        playSweptNoise({ duration: 1.35, startFreq: 2800, endFreq: 95, filterType: 'lowpass', Q: 1.0, volume: 0.36, pink: true, wet: 0.4 });
        playMetalRing({ baseFreq: 880, duration: 1.1, volume: 0.18, delay: 0.03, wet: 0.42 });
        playCrystalChime([1174.66, 880, 587.33, 440], 0.11, 0.12, 0.055, 0.44);
      }
    },

    // 76. 雷劫陣天雷轟擊音
    lightningStrike() {
      if (!allowPlay('lightning_strike', 70)) return;
      playCleanPunch({ startFreq: 190, endFreq: 38, duration: 0.42, volume: 0.34, wet: 0.34 });
      playSweptNoise({ duration: 0.38, startFreq: jitter(3400, 0.16), endFreq: 180, filterType: 'bandpass', Q: 1.4, volume: 0.28, pink: true, wet: 0.32 });
    }
  };
})();
