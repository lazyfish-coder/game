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
  let sfxGain = null, volBgm = 1, volSfx = 1; // 設定面板的音量 0～1
  let dryBus = null;
  let reverbBus = null;
  let bgmBus = null;
  let bgmEnabled = true;
  let bgmRunning = false;
  let bgmTheme = 'qingshi'; // 曲名見 js/music.js 的 TUNES
  let bgmHi = false; // Boss 半血後的加強版
  let music = null;
  let bgmTimerId = null;
  let whiteNoiseBuf = null;
  let pinkNoiseBuf = null;
  const lastPlayedAt = {};
  let airBus = null, duckG = null, tsLp = null, tsOn = false; // 音效庫走 airBus；配樂經過 duckG，大爆炸時暫時壓低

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

  function buildReverbImpulse(c, duration = 1.9, decay = 3.2) {
    const rate = c.sampleRate;
    const length = Math.floor(rate * duration), pre = Math.floor(rate * 0.014);
    const impulse = c.createBuffer(2, length, rate);
    for (let ch = 0; ch < 2; ch++) {
      const data = impulse.getChannelData(ch);
      let lp = 0;
      for (let i = pre; i < length; i++) {
        const t = (i - pre) / (length - pre);
        lp += (Math.random() * 2 - 1 - lp) * (0.42 * (1 - t) + 0.05); // 越後面高音越少，像真的大殿
        data[i] = lp * Math.pow(1 - t, decay) * 0.32;
      }
      for (let k = 0; k < 7; k++) data[pre + Math.floor(rate * (0.005 + Math.random() * 0.06))] += (Math.random() < 0.5 ? -1 : 1) * (0.3 - k * 0.03); // 牆面的早期反射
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
      convolver.buffer = buildReverbImpulse(ctx);

      // 配樂走自己的壓縮與殘響，不會被戰鬥音效壓得忽大忽小
      bgmBus = ctx.createGain();
      bgmBus.gain.value = 0.25 * volBgm;

      dryBus.connect(hp);
      reverbBus.connect(convolver);
      convolver.connect(hp);
      hp.connect(lp);
      lp.connect(comp);
      sfxGain = ctx.createGain(); sfxGain.gain.value = volSfx;
      comp.connect(sfxGain); sfxGain.connect(masterGain);
      duckG = ctx.createGain(); bgmBus.connect(duckG); if (ctx.createBiquadFilter) { tsLp = ctx.createBiquadFilter(); tsLp.type = 'lowpass'; tsLp.frequency.value = 19000; tsLp.Q.value = 0.4; duckG.connect(tsLp); tsLp.connect(masterGain); } else duckG.connect(masterGain); // tsLp：時停的時候音樂像悶在水裡
      airBus = ctx.createGain(); airBus.connect(comp);
      const limiter = ctx.createDynamicsCompressor(); // 音效與配樂疊加時防爆音
      limiter.threshold.value = -4; limiter.knee.value = 2; limiter.ratio.value = 20; limiter.attack.value = 0.002; limiter.release.value = 0.12;
      const trim = ctx.createGain(); trim.gain.value = 0.77; // 抵銷限制器的自動增益
      masterGain.connect(limiter); limiter.connect(trim); trim.connect(ctx.destination);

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

  // 背景音樂由 js/music.js 演奏；這裡只管開關、選曲與音量
  function updateBgmGainSmooth() {
    if (music) music.setVolume(!muted && bgmEnabled ? 1 : 0);
  }
  function startBgmInternal() {
    const c = ensureContext();
    if (!c || !window.GameMusic) return;
    if (!music) music = window.GameMusic.create(c, bgmBus, true);
    updateBgmGainSmooth();
    music.set(bgmTheme, bgmHi);
    if (bgmRunning) return;
    bgmRunning = true;
    bgmTimerId = setInterval(() => { if (!muted && bgmEnabled) music.tick(document.hidden ? 1.6 : 0.4); }, 60);
  }

  // --------------------------------------------------------------------------
  // 各動作專屬音效（乾淨俐落、層次分明、絕不破音）
  // 這些是合成音的舊版本：音效庫（js/sfx.js）還沒算好的那一下才會用到
  // --------------------------------------------------------------------------
  const api = {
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
    setVolumes(bgm, sfx) {
      volBgm = bgm; volSfx = sfx;
      if (sfxGain) sfxGain.gain.value = sfx;
      if (bgmBus) bgmBus.gain.value = 0.25 * bgm;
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
    // 選曲；hi＝Boss 半血後的加強版
    setMusic(theme, hi = false) {
      if (bgmTheme === theme && bgmHi === hi) return;
      bgmTheme = theme; bgmHi = hi;
      if (music) music.set(theme, hi);
    },
    getMusic() {
      const t = window.GameMusic && window.GameMusic.TUNES[bgmTheme];
      return { id: bgmTheme, name: t ? t.name : '', boss: !!(t && t.boss), stats: music ? music.stats() : null };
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

    // 時間緩速：指針飛轉的滴答
    clockTick(i = 0) {
      playMetalRing({ baseFreq: i % 2 ? 1560 : 1980, duration: 0.08, volume: 0.07, wet: 0.2 });
      playCleanPunch({ startFreq: 900, endFreq: 460, duration: 0.03, volume: 0.09 });
    },

    // 火浪捲過全場
    fireRoar() {
      playSweptNoise({ duration: 1.5, startFreq: 150, endFreq: 950, Q: 0.9, volume: 0.2, pink: true, wet: 0.35 });
      playCleanPunch({ startFreq: 88, endFreq: 38, duration: 0.8, volume: 0.2, wet: 0.3 });
    },

    // 太一冰龍：低沉龍吟＋碎冰
    iceDragonRoar() {
      playHowlVoice({ pitchStart: 98, pitchPeak: 230, pitchEnd: 82, duration: 1.3, filterFreq: 620, volume: 0.24 });
      playCrystalChime([1568, 2093, 2637, 3136], 0.1, 0, 0.04, 0.6);
      playSweptNoise({ duration: 0.9, startFreq: 3200, endFreq: 420, Q: 1.1, volume: 0.2, pink: true, wet: 0.35 });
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

  // --------------------------------------------------------------------------
  // 音效庫接線：同一個動作，不同元素播不同聲音
  // --------------------------------------------------------------------------
  const SB = window.SfxBank && !window.SfxBank.off() ? window.SfxBank : null;
  const voices = [], loops = {}, VOL = { cast: 0.85, swing: 0.8, hit: 0.75, boom: 0.95, big: 1.1 }, GAP = { cast: 150, swing: 60, hit: 48, boom: 60, big: 130 };
  let ear = null, hand = null, loopTimer = 0; // ear()→[x, z, 右方向x, 右方向z]；hand：玩家正在打的那一下帶什麼元素
  const clampN = (a, b, v) => Math.max(a, Math.min(b, v));
  // 聲音在畫面左邊就偏左耳，遠的比較小聲
  function spat(x, z) {
    if (x === undefined || !ear) return [0, 1];
    const e = ear(), dx = x - e[0], dz = z - e[1], d = Math.hypot(dx, dz);
    return [clampN(-0.75, 0.75, (dx * e[2] + dz * e[3]) / (d + 14)), clampN(0.3, 1, 1.15 - d / 260)];
  }
  function duck(to, hold = 0.3) { // 大爆炸時音樂讓路
    if (!duckG || !ctx) return; const t = ctx.currentTime, g = duckG.gain; g.cancelScheduledValues(t); g.setTargetAtTime(to, t, 0.03); g.setTargetAtTime(tsOn ? 0.4 : 1, t + hold, 0.45);
  }
  function timeStop(on) { tsOn = on; if (!duckG || !ctx) return; const t = ctx.currentTime, g = duckG.gain; g.cancelScheduledValues(t); g.setTargetAtTime(on ? 0.4 : 1, t, on ? 0.06 : 0.25); if (tsLp) { const f = tsLp.frequency; f.cancelScheduledValues(t); f.setTargetAtTime(on ? 260 : 19000, t, on ? 0.05 : 0.22); } }
  function playBuf(b, o) {
    const c = ensureContext(); if (!c || !airBus) return;
    if (voices.length >= 26) { const q = voices.shift(); try { q.g.gain.setTargetAtTime(0, c.currentTime, 0.02); q.s.stop(c.currentTime + 0.1); } catch (e) {} }
    const s = c.createBufferSource(), g = c.createGain(), t = c.currentTime + (o.t || 0); s.buffer = b; s.playbackRate.value = o.rate || 1; g.gain.value = o.v; s.connect(g); let n = g;
    if (o.pan && c.createStereoPanner) { const p = c.createStereoPanner(); p.pan.value = clampN(-0.85, 0.85, o.pan); g.connect(p); n = p; }
    n.connect(airBus); s.start(t); if (o.cut) { g.gain.setTargetAtTime(0, t + o.cut, 0.05); s.stop(t + o.cut + 0.35); }
    const q = { s, g, kind: o.kind, at: performance.now() }; voices.push(q); s.onended = () => { const i = voices.indexOf(q); if (i >= 0) voices.splice(i, 1); };
  }
  // 播放一個元素的一種聲音。el 元素（'c'＝共用）；o：v 音量、rate 快慢、x z 位置、t 延遲、cut 幾秒收掉、i 指定第幾種。回傳 false＝還沒算好
  function el(name, kind, o = {}) {
    if (!SB || muted || !volSfx) return Boolean(muted); const e = name === 'c' || SB.has(name) ? name : 'c', id = e + kind; if (!o.t && !allowPlay('s_' + id, GAP[kind] || 55)) return true;
    let k = kind; const now = performance.now(); if (e !== 'c' && k === 'big' && voices.some((q) => q.kind === 'big' && now - q.at < 420)) k = 'boom'; // 連續大爆炸：後面幾下換中型的，才不會糊成一團
    if (e === 'c' && VOL[k] && !SB.COM.includes(k)) return false; const b = SB.get(e, k, o.i) || (k === 'big' ? SB.get(e, 'boom') : null); if (!b) return false;
    const same = voices.reduce((n, q) => n + (q.kind === k ? 1 : 0), 0), [pan, far] = spat(o.x, o.z);
    playBuf(b, { v: (o.v || 1) * (e === 'c' ? 0.9 : VOL[k] || 0.9) * far / (1 + 0.24 * same), rate: (o.rate || 1) * jitter(1, 0.045), pan: o.pan === undefined ? pan || (Math.random() - 0.5) * 0.24 : o.pan, t: o.t, cut: o.cut, kind: k });
    if (k === 'big' || k === 'heaven') duck(0.45); else if (k === 'boom' || k === 'slam') duck(0.72, 0.15); return true;
  }
  // 持續的聲音（噴火、沙暴、光束）：每幀叫一次，停下來 0.15 秒後自己淡掉
  function hold(name, v = 1) {
    if (!SB || muted || !SB.has(name)) return; const now = performance.now(); let L = loops[name]; if (L) { L.at = now; L.v = v; return; }
    const b = SB.get(name, 'loop'), c = b && ensureContext(); if (!c || !airBus) return; const s = c.createBufferSource(), g = c.createGain(); s.buffer = b; s.loop = true; s.loopEnd = b.loopTo || b.duration; g.gain.value = 0; s.connect(g); g.connect(airBus); s.start(c.currentTime, Math.random() * 2); loops[name] = L = { s, g, at: now, v };
    if (!loopTimer) loopTimer = setInterval(() => { const n = performance.now(), t = ctx.currentTime; let any = 0; Object.keys(loops).forEach((k) => { const q = loops[k]; if (n - q.at > 160 || muted) { q.g.gain.setTargetAtTime(0, t, 0.12); q.s.stop(t + 0.7); delete loops[k]; } else { any = 1; q.g.gain.setTargetAtTime(q.v * 0.8, t, 0.08); } }); if (!any) { clearInterval(loopTimer); loopTimer = 0; } }, 50);
  }
  // 爆炸：依範圍大小挑小、中、大（R 公尺）
  const blast = (name, R = 12, x, z, v = 1) => (R < 7 ? el(name, 'hit', { x, z, v, rate: 0.85 }) : R < 24 ? el(name, 'boom', { x, z, v, rate: clampN(0.85, 1.2, 1.28 - R / 55) }) : el(name, 'big', { x, z, v, rate: clampN(0.82, 1.08, 1.16 - R / 220) }));
  const has = (e) => Boolean(e && SB && SB.has(e)), lastBig = {}, bigNow = (e) => { const n = performance.now(); if (n - (lastBig[e] || 0) < 1300) return false; lastBig[e] = n; return true; }; // 連著來的重擊：第一下最大聲，後面用中型的
  // 動作 → 音效庫。參數最後可以帶元素；回傳 false 就改用上面的舊合成音
  const NEW = {
    swordSwing: (n = 0) => (has(hand) && n % 3 === 2 ? el(hand, 'swing', { v: 0.85 }) : el('c', 'swing', { i: n % 3 })),
    hit: (heavy, e) => { const q = has(e) ? e : hand; if (has(q)) el(q, 'hit', { v: heavy ? 0.85 : 0.6 }); return el('c', heavy ? 'crit' : 'hit', { v: has(q) ? 0.6 : 0.85 }); },
    swordWave: (e) => (has(e) ? el(e, 'swing') : el('c', 'wave')),
    dash: () => el('c', 'dash'), playerHurt: () => el('c', 'hurt'),
    bossCharge: (spinning, e) => (has(e) ? el(e, 'cast') : el('c', spinning ? 'chargeSpin' : 'charge')),
    bossHeavySlam: (e, o) => (has(e) ? el(e, bigNow(e) ? 'big' : 'boom', o) : el('c', voices.some((q) => q.kind === 'slam' && performance.now() - q.at < 380) ? 'slam2' : 'slam', o)),
    bossSlam: (e) => (has(e) ? el(e, 'boom') : el('blade', 'big')), bossSpin: () => { el('blade', 'swing'); return el('blade', 'swing', { t: 0.16, i: 1 }); },
    levelUp: () => el('c', 'levelup'), bossVictory: () => el('c', 'victory'), heal: () => el('c', 'healing'), bellToll: () => el('c', 'bell', { v: 0.85 }),
    wallSmash: (e) => (has(e) ? el(e, 'big') : el('c', 'crumble')), floorSmash: (e) => (has(e) ? el(e, 'boom') : el('c', 'crumble', { v: 0.9 })),
    shackleBreak: () => { el('light', 'big', { t: 0.12, v: 0.8 }); return el('c', 'chain'); },
    heavenSplitExplosion: (charge, e) => (has(e) ? el(e, charge ? 'cast' : 'big', charge ? { rate: 0.85 } : { v: 1.05 }) : el('c', charge ? 'heavenCharge' : 'heaven')),
    wolfHowl: (roar) => (has(roar) ? el(roar, 'cast') : roar ? el('c', 'roar') : el('c', 'howl')), clawSlash: (heavy) => { if (heavy) el('beast', 'hit', { t: 0.08, v: 0.7 }); return el('beast', 'swing'); },
    wolfBlink: () => el('c', 'dash', { rate: 1.2 }), wolfShatter: () => el('c', 'shatter'), wolfGodAvatar: () => el('beast', 'big'), wolfFrenzyBite: () => el('beast', 'boom', { rate: 1.15 }), wolfTransform: (on) => (on === false ? el('illus', 'swing') : el('beast', 'cast')),
    ironPrison: () => el('metal', 'boom'), metalSpikesSummon: () => el('metal', 'cast', { v: 0.8, rate: 1.25 }), metalSpikeLaunch: () => el('sword', 'hit', { v: 0.32, rate: 1.25 }), goldBlockLaunch: () => el('metal', 'swing', { rate: 0.85 }), goldBlockImpact: (p = 1) => el('metal', p > 0.45 ? 'big' : 'boom'),
    executionSlash: () => el('blade', 'boom'), bloodQiSlash: () => el('blade', 'swing', { rate: 1.15 }), pierceStrike: () => { el('sword', 'hit', { t: 0.05 }); return el('sword', 'swing', { rate: 1.15 }); },
    myriadSwordsSummon: () => el('sword', 'cast'), summonFlyingSword: () => el('c', 'flight'), swordFlight: (on = true) => el('c', 'flight', on ? { rate: 1.1 } : { rate: 0.85, v: 0.7 }),
    punchHit: (up) => el('c', up ? 'crit' : 'hit', { rate: 0.92 }), oraPunch: () => el('c', 'hit', { rate: 1.12 }), palmStrike: () => el('holy', 'boom', { v: 0.85 }), buddhaPalmSlam: () => el('holy', 'big'), qiBurst: () => el('wind', 'boom'), pillEnrage: () => el('beast', 'big', { v: 0.85 }),
    toxicCloud: () => el('poison', 'boom', { v: 0.6 }), blackMistHiss: () => el('poison', 'boom', { v: 0.7 }), poisonWindHowl: () => el('poison', 'cast'), flyingVenomShot: () => el('poison', 'swing'), darkQiBlast: () => el('neg', 'boom'), corpseRise: () => el('earth', 'boom', { v: 0.65 }), summonAllyZombie: () => el('neg', 'cast', { v: 0.9, rate: 1.15 }), disguisePoof: () => el('illus', 'swing'),
    waterSplash: () => el('water', 'hit', { rate: 0.9 }), waterBlade: (big) => (big ? el('water', 'boom') : el('water', 'swing')), tsunamiRoar: () => el('water', 'big'), waterBeamPulse: () => (has('water') && SB.get('water', 'loop') ? true : false), waterBeamBoom: () => el('water', 'hit', { v: 0.55 }), diveUnderwater: () => el('water', 'boom', { rate: 0.8 }),
    tridentThrow: () => el('metal', 'swing', { rate: 1.15 }), tridentThrust: () => { el('metal', 'hit', { t: 0.06, v: 0.8 }); return el('metal', 'swing', { rate: 1.2 }); }, tridentCatch: () => el('metal', 'hit', { v: 0.4, rate: 1.3 }),
    zhaoSwordWhirl: () => el('sword', 'swing', { v: 0.8 }), zhaoRedCleave: (wind) => (wind ? el('blade', 'cast') : el('blade', 'big')), zhaoGiantSwordDrop: (up) => (up ? el('sword', 'swing') : el('sword', 'big')), blinkFlash: () => el('c', 'dash', { rate: 1.3 }),
    namelessSkySlash: () => el('sword', 'boom'), namelessGodSlash: (land) => (land ? el('sword', 'big') : el('sword', 'cast')), namelessMultiSlash: (n = 1) => { if (n === 3) el('sword', 'hit', { v: 0.8 }); return el('sword', 'swing', { v: 0.8, rate: 0.95 + n * 0.08 }); },
    clockTick: (i = 0) => el('c', 'tick', { i }), fireRoar: () => el('fire', 'big', { v: 0.7, rate: 0.9 }), iceDragonRoar: () => { el('ice', 'boom', { t: 0.05, v: 0.7 }); return el('c', 'roar', { rate: 1.12 }); }, lightningStrike: () => el('thunder', 'boom'), tribulationThunder: () => el('thunder', 'big')
  };
  Object.keys(NEW).forEach((k) => { const old = api[k]; api[k] = (...a) => { if (SB && !muted && NEW[k](...a) !== false) return; if (old) old(...a); }; });
  const dom0 = api.empressDomain; api.empressDomain = (stage, i) => { if (stage === 'shatter' && el('c', 'shatter')) return; if (stage === 'title') el('illus', 'boom', { v: 0.6 }); dom0(stage, i); };
  const un0 = api.unlock; api.unlock = () => { un0(); if (SB && !muted) SB.need('c'); };
  const ARG = { bossCharge: 1, heavenSplitExplosion: 1, hit: 1, bossHeavySlam: 0, swordWave: 0, floorSmash: 0, wallSmash: 0, bossSlam: 0 };
  return Object.assign(api, {
    el, hold, blast, duck, timeStop,
    snd: (e, k, ...a) => { if (k in ARG && a[ARG[k]] === undefined) { if (ARG[k] && !a.length) a.push(false); a[ARG[k]] = e; } if (api[k]) api[k](...a); }, // 招式資料裡寫 snd('bossHeavySlam')，元素自動補上
    need: (e, kinds) => { if (SB && !muted && ctx && has(e)) SB.need(e, kinds); }, // 先把某個元素的聲音算好（打 Boss 前、裝上招式時）
    setEar: (fn) => { ear = fn; }, setHand: (e) => { hand = e || null; }, sfxVolume: () => (muted ? 0 : volSfx),
    sfxStats: () => (SB ? Object.assign(SB.stats(), { voices: voices.length, loops: Object.keys(loops) }) : null)
  });
})();
