// Web Audio API 輕量奇幻音效合成器（零外部檔案依賴）
(function (global) {
  class SoundEngine {
    constructor() {
      this.ctx = null;
      this.enabled = true;
      this.masterGain = null;
    }

    init() {
      if (this.ctx) {
        if (this.ctx.state === 'suspended') this.ctx.resume();
        return;
      }
      const AudioCtx = global.AudioContext || global.webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0.24;
      this.masterGain.connect(this.ctx.destination);
    }

    toggle() {
      this.enabled = !this.enabled;
      if (this.masterGain) {
        this.masterGain.gain.value = this.enabled ? 0.24 : 0;
      }
      return this.enabled;
    }

    _ready() {
      if (!this.enabled) return false;
      if (!this.ctx) this.init();
      if (!this.ctx) return false;
      if (this.ctx.state === 'suspended') this.ctx.resume();
      return true;
    }

    // 召喚劍揮砍音效（依連段 0/1/2 呈現不同音色與重量感）
    playSlash(comboIndex) {
      if (!this._ready()) return;
      const now = this.ctx.currentTime;

      // 1. 靈能劍鳴（清脆金屬泛音）
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      const baseFreqs = [420, 520, 340];
      const endFreqs = [190, 820, 130];
      osc.type = comboIndex === 2 ? 'sawtooth' : 'triangle';
      osc.frequency.setValueAtTime(baseFreqs[comboIndex], now);
      osc.frequency.exponentialRampToValueAtTime(endFreqs[comboIndex], now + (comboIndex === 2 ? 0.2 : 0.14));

      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(comboIndex === 2 ? 0.35 : 0.24, now + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, now + (comboIndex === 2 ? 0.24 : 0.16));

      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 0.26);

      // 2. 破空風聲（濾波白噪音）
      const dur = comboIndex === 2 ? 0.22 : 0.14;
      const bufferSize = Math.floor(this.ctx.sampleRate * dur);
      const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        data[i] = (Math.random() * 2 - 1) * (1 - i / bufferSize);
      }

      const noise = this.ctx.createBufferSource();
      noise.buffer = buffer;

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(comboIndex === 1 ? 1600 : 1050, now);
      filter.frequency.exponentialRampToValueAtTime(comboIndex === 2 ? 320 : 520, now + dur);
      filter.Q.value = 1.6;

      const nGain = this.ctx.createGain();
      nGain.gain.setValueAtTime(comboIndex === 2 ? 0.45 : 0.3, now);
      nGain.gain.exponentialRampToValueAtTime(0.001, now + dur);

      noise.connect(filter);
      filter.connect(nGain);
      nGain.connect(this.masterGain);
      noise.start(now);
    }

    // 命中打擊音效
    playHit(isHeavy, isArmored) {
      if (!this._ready()) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      if (isArmored) {
        // 土球硬化：沉悶石塊敲擊聲
        osc.type = 'square';
        osc.frequency.setValueAtTime(210, now);
        osc.frequency.exponentialRampToValueAtTime(95, now + 0.09);
      } else {
        osc.type = isHeavy ? 'sawtooth' : 'triangle';
        osc.frequency.setValueAtTime(isHeavy ? 185 : 260, now);
        osc.frequency.exponentialRampToValueAtTime(55, now + (isHeavy ? 0.13 : 0.08));
      }

      gain.gain.setValueAtTime(isHeavy ? 0.34 : 0.22, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + (isHeavy ? 0.14 : 0.09));

      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 0.15);
    }

    // 魔物被擊殺
    playKill() {
      if (!this._ready()) return;
      const now = this.ctx.currentTime;
      const notes = [523.25, 659.25];
      notes.forEach((freq, idx) => {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now + idx * 0.045);
        gain.gain.setValueAtTime(0.16, now + idx * 0.045);
        gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.045 + 0.18);
        osc.connect(gain);
        gain.connect(this.masterGain);
        osc.start(now + idx * 0.045);
        osc.stop(now + idx * 0.045 + 0.2);
      });
    }

    // 裝備掉落閃光聲
    playLoot(rarityTier) {
      if (!this._ready()) return;
      const now = this.ctx.currentTime;
      const chord = rarityTier >= 3 ? [587.3, 880, 1174.6, 1567.9] : [587.3, 880, 1174.6];
      chord.forEach((f, i) => {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(f, now + i * 0.055);
        gain.gain.setValueAtTime(0.16, now + i * 0.055);
        gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.055 + 0.36);
        osc.connect(gain);
        gain.connect(this.masterGain);
        osc.start(now + i * 0.055);
        osc.stop(now + i * 0.055 + 0.38);
      });
    }

    // 升級神權和弦
    playLevelUp() {
      if (!this._ready()) return;
      const now = this.ctx.currentTime;
      const notes = [392.0, 493.88, 587.33, 783.99, 987.77];
      notes.forEach((f, i) => {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(f, now + i * 0.07);
        gain.gain.setValueAtTime(0.22, now + i * 0.07);
        gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.07 + 0.55);
        osc.connect(gain);
        gain.connect(this.masterGain);
        osc.start(now + i * 0.07);
        osc.stop(now + i * 0.07 + 0.58);
      });
    }

    // 能量不足提示音
    playNoEnergy() {
      if (!this._ready()) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(190, now);
      osc.frequency.linearRampToValueAtTime(140, now + 0.09);
      gain.gain.setValueAtTime(0.14, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 0.11);
    }

    // 瞬步閃避
    playDash() {
      if (!this._ready()) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(320, now);
      osc.frequency.exponentialRampToValueAtTime(760, now + 0.11);
      gain.gain.setValueAtTime(0.16, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 0.13);
    }

    // 魔物麻煩技能觸發音效
    playGimmick(type) {
      if (!this._ready()) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      if (type === 'wind') {
        osc.type = 'sine';
        osc.frequency.setValueAtTime(720, now);
        osc.frequency.exponentialRampToValueAtTime(280, now + 0.18);
      } else if (type === 'stone') {
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(140, now);
        osc.frequency.exponentialRampToValueAtTime(60, now + 0.22);
      } else if (type === 'slime') {
        osc.type = 'sine';
        osc.frequency.setValueAtTime(240, now);
        osc.frequency.exponentialRampToValueAtTime(420, now + 0.12);
      } else {
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(360, now);
        osc.frequency.exponentialRampToValueAtTime(220, now + 0.14);
      }
      gain.gain.setValueAtTime(0.15, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 0.24);
    }

    // Boss 蓄力低沉轟鳴
    playBossCharge() {
      if (!this._ready()) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(75, now);
      osc.frequency.exponentialRampToValueAtTime(145, now + 0.45);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.22, now + 0.12);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.5);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 0.52);
    }

    // Boss 震撼重擊（大跳落地 / 敲地板尖刺 / 衝刺撞擊）
    playBossSlam() {
      if (!this._ready()) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(125, now);
      osc.frequency.exponentialRampToValueAtTime(34, now + 0.42);
      gain.gain.setValueAtTime(0.45, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.46);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 0.48);

      // 泥土碎石轟爆白噪音
      const dur = 0.36;
      const buf = this.ctx.createBuffer(1, Math.floor(this.ctx.sampleRate * dur), this.ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / data.length, 1.5);
      const noise = this.ctx.createBufferSource();
      noise.buffer = buf;
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 420;
      const nGain = this.ctx.createGain();
      nGain.gain.setValueAtTime(0.42, now);
      nGain.gain.exponentialRampToValueAtTime(0.001, now + dur);
      noise.connect(filter);
      filter.connect(nGain);
      nGain.connect(this.masterGain);
      noise.start(now);
    }

    // Boss 煙霧彈發射與爆散
    playSmokePop() {
      if (!this._ready()) return;
      const now = this.ctx.currentTime;
      const dur = 0.38;
      const buf = this.ctx.createBuffer(1, Math.floor(this.ctx.sampleRate * dur), this.ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length);
      const noise = this.ctx.createBufferSource();
      noise.buffer = buf;
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(650, now);
      filter.frequency.exponentialRampToValueAtTime(220, now + dur);
      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.32, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
      noise.connect(filter);
      filter.connect(gain);
      gain.connect(this.masterGain);
      noise.start(now);
    }

    // 九大古神權能【時間之力】啟動鐘鳴與低頻時緩回響
    playTimeSlow() {
      if (!this._ready()) return;
      const now = this.ctx.currentTime;
      const freqs = [587.33, 440.0, 293.66, 146.83];
      freqs.forEach((f, idx) => {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = idx === 3 ? 'sine' : 'triangle';
        osc.frequency.setValueAtTime(f, now + idx * 0.06);
        osc.frequency.exponentialRampToValueAtTime(f * 0.86, now + 0.85);
        gain.gain.setValueAtTime(0.001, now + idx * 0.06);
        gain.gain.linearRampToValueAtTime(idx === 3 ? 0.26 : 0.16, now + idx * 0.06 + 0.04);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.95);
        osc.connect(gain);
        gain.connect(this.masterGain);
        osc.start(now + idx * 0.06);
        osc.stop(now + 1.0);
      });
    }

    // 瞬間移動空間裂隙音效
    playTeleport() {
      if (!this._ready()) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(240, now);
      osc.frequency.exponentialRampToValueAtTime(1420, now + 0.12);
      osc.frequency.exponentialRampToValueAtTime(520, now + 0.24);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.28, now + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 0.3);
    }

    // 陰魂勾魂球發射／命中低吟
    playSoulOrb() {
      if (!this._ready()) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(310, now);
      osc.frequency.exponentialRampToValueAtTime(115, now + 0.26);
      gain.gain.setValueAtTime(0.16, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 0.3);
    }

    // 神格全盛一瞬・眼神秒殺大長老核爆神音
    playDivineObliterate() {
      if (!this._ready()) return;
      const now = this.ctx.currentTime;
      const chord = [130.81, 261.63, 392.0, 523.25, 783.99, 1046.5];
      chord.forEach((f, i) => {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = i < 2 ? 'sawtooth' : 'triangle';
        osc.frequency.setValueAtTime(f, now);
        osc.frequency.exponentialRampToValueAtTime(f * 0.96, now + 1.1);
        gain.gain.setValueAtTime(0.001, now);
        gain.gain.linearRampToValueAtTime(i < 2 ? 0.24 : 0.14, now + 0.03);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 1.25);
        osc.connect(gain);
        gain.connect(this.masterGain);
        osc.start(now);
        osc.stop(now + 1.3);
      });
    }

    // 自然之神（小神）能力【吹風】狂風呼嘯擊退音效
    playGaleGust() {
      if (!this._ready()) return;
      const now = this.ctx.currentTime;
      const dur = 0.55;
      const buf = this.ctx.createBuffer(1, Math.floor(this.ctx.sampleRate * dur), this.ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < data.length; i++) {
        const t = i / data.length;
        data[i] = (Math.random() * 2 - 1) * Math.sin(t * Math.PI);
      }
      const noise = this.ctx.createBufferSource();
      noise.buffer = buf;
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(1400, now);
      filter.frequency.exponentialRampToValueAtTime(340, now + dur);
      filter.Q.value = 1.4;
      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.45, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
      noise.connect(filter);
      filter.connect(gain);
      gain.connect(this.masterGain);
      noise.start(now);

      const osc = this.ctx.createOscillator();
      const oGain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(620, now);
      osc.frequency.exponentialRampToValueAtTime(220, now + 0.38);
      oGain.gain.setValueAtTime(0.18, now);
      oGain.gain.exponentialRampToValueAtTime(0.001, now + 0.42);
      osc.connect(oGain);
      oGain.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 0.44);
    }

    // 說書人翻頁：醒木輕拍＋古箏五聲音階撥弦
    playStoryPage(chapterIdx) {
      if (!this._ready()) return;
      const now = this.ctx.currentTime;

      // 驚堂木／醒木輕敲（短促木質共鳴）
      const woodOsc = this.ctx.createOscillator();
      const woodGain = this.ctx.createGain();
      woodOsc.type = 'triangle';
      woodOsc.frequency.setValueAtTime(chapterIdx === 1 ? 150 : 230, now);
      woodOsc.frequency.exponentialRampToValueAtTime(68, now + 0.08);
      woodGain.gain.setValueAtTime(0.28, now);
      woodGain.gain.exponentialRampToValueAtTime(0.001, now + 0.095);
      woodOsc.connect(woodGain);
      woodGain.connect(this.masterGain);
      woodOsc.start(now);
      woodOsc.stop(now + 0.11);

      // 依章節氛圍演奏不同五聲音階和弦（宏偉 / 危機 / 墜落 / 希望）
      const chords = [
        [293.66, 440.0, 587.33, 659.25], // D 宮莊嚴星海
        [220.0, 261.63, 311.13, 415.3],  // 陰鬱九神暗算
        [392.0, 329.63, 293.66, 220.0],  // 下墜淒美旋律
        [293.66, 369.99, 440.0, 587.33], // 草原曙光再起
      ];
      const notes = chords[(chapterIdx || 0) % chords.length];
      notes.forEach((f, i) => {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = i === 0 ? 'triangle' : 'sine';
        const t = now + 0.08 + i * 0.11;
        osc.frequency.setValueAtTime(f, t);
        gain.gain.setValueAtTime(0.001, t);
        gain.gain.linearRampToValueAtTime(0.14, t + 0.03);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 1.45);
        osc.connect(gain);
        gain.connect(this.masterGain);
        osc.start(t);
        osc.stop(t + 1.5);
      });
    }
  }

  global.Sound = new SoundEngine();
})(window);
