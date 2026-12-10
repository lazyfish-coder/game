// 說書人開場序章：四幕史詩手繪插畫＋醒木撥弦＋打字機說書旁白＋選配中文語音朗讀
(function (global) {
  const STORY_CHAPTERS = [
    {
      num: '第壹回',
      en: 'PROLOGUE I · THE ASTRAL THRONE',
      title: '星穹神座・萬象之主',
      image: 'assets/story/story_1_throne.jpg',
      motion: 'pan-zoom-in',
      opener: '「啪——！醒木一拍，列位看官且靜心聽我道來一段被灰霧掩埋的太古秘辛……」',
      body: '不知多少紀元以前，這方天地並非群雄割據，亦無魔物橫行。高踞星海之上、執掌萬象秩序的唯一存在，正是——【世界管理者】。星辰因你而運轉，山川依你而成形，世間萬物皆在你的一念之間生生不息。',
      highlight: '那時的你，俯瞰諸天法則，是這片世界獨一無二的最高主宰。',
    },
    {
      num: '第貳回',
      en: 'PROLOGUE II · BETRAYAL OF THE NINE',
      title: '九神設局・神環碎裂',
      image: 'assets/story/story_2_betrayal.jpg',
      motion: 'pan-left',
      opener: '「可惜啊……光輝愈盛之處，暗影便愈是深沉。」',
      body: '你座下最受恩澤的【九大古神】，暗中窺伺那至高無上的創世權柄已久。紀元交會之夜，九神聯手設下絕世殺局，以時間與虛空的鎖鏈突襲神座！一時天裂星墜，你的金色神環應聲崩碎，無數神權被九神瓜分殆盡。',
      highlight: '昔日俯首稱臣的九尊古神，親手將世界的主人推下神壇。',
    },
    {
      num: '第參回',
      en: 'PROLOGUE III · FALL INTO THE MIST',
      title: '神權墜落・灰霧囚籠',
      image: 'assets/story/story_3_fall.jpg',
      motion: 'pan-down',
      opener: '「一念之間，九重雲霄化作了萬丈深淵——」',
      body: '失去神力與王座的你，化作一道黯淡的流星自破碎穹頂直墜人間。九大古神唯恐你東山再起，更在墜落之地的四方布下濃密【灰霧結界】，將你困鎖在凡世最偏遠的邊境，任由歲月將你的神名徹底抹去。',
      highlight: '這，便是你身處此地的緣由。',
    },
    {
      num: '第肆回',
      en: 'PROLOGUE IV · SWORD OF THE FALLEN',
      title: '原初草原・殘劍再起',
      image: 'assets/story/story_4_awakening.jpg',
      motion: 'pan-zoom-out',
      opener: '「然而！縱使神格破碎、跌落人間，管理者的意志卻從未熄滅！」',
      body: '當你再度睜眼，身旁已是微風輕拂的【原初草原】，遠方灰霧翻湧、魔物環伺。萬千權能幾乎散盡，唯獨掌心仍殘留著最初的一縷微光——【召喚・劍】。路漫漫兮，就從這片草原起步，斬魔練等、搜羅神裝，一步步奪回屬於你的力量，重返世界之巔吧！',
      highlight: '說書至此，劍光已現——接下來的傳奇，便由你親手書寫！',
    },
  ];

  class StorytellerPrologue {
    constructor(onFinish) {
      this.onFinish = onFinish;
      this.chapters = STORY_CHAPTERS;
      this.index = 0;
      this.active = false;
      this.voiceEnabled = false;

      this.typingTimer = null;
      this.isTyping = false;
      this.fullBodyText = '';
      this.charPos = 0;

      this.el = {
        overlay: document.getElementById('storyteller-overlay'),
        img: document.getElementById('story-art-img'),
        imgWrap: document.getElementById('story-art-wrap'),
        chapterNum: document.getElementById('story-chapter-num'),
        chapterEn: document.getElementById('story-chapter-en'),
        chapterTitle: document.getElementById('story-chapter-title'),
        opener: document.getElementById('story-opener'),
        body: document.getElementById('story-body'),
        highlight: document.getElementById('story-highlight'),
        dots: document.getElementById('story-dots'),
        btnPrev: document.getElementById('btn-story-prev'),
        btnNext: document.getElementById('btn-story-next'),
        btnSkip: document.getElementById('btn-story-skip'),
        btnVoice: document.getElementById('btn-story-voice'),
        hint: document.getElementById('story-controls-hint'),
      };

      this._buildDots();
      this._bindEvents();
      this._preloadImages();
    }

    _preloadImages() {
      this.chapters.forEach((ch) => {
        const img = new Image();
        img.src = ch.image;
      });
    }

    _buildDots() {
      if (!this.el.dots) return;
      this.el.dots.innerHTML = '';
      this.chapters.forEach((ch, idx) => {
        const btn = document.createElement('button');
        btn.className = 'story-dot';
        btn.title = `${ch.num}・${ch.title}`;
        btn.addEventListener('click', (e) => {
          e.stopPropagation();
          global.Sound && global.Sound.init();
          this.showChapter(idx, true);
        });
        this.el.dots.appendChild(btn);
      });
    }

    _bindEvents() {
      if (!this.el.overlay) return;

      this.el.btnPrev.addEventListener('click', (e) => {
        e.stopPropagation();
        global.Sound && global.Sound.init();
        if (this.index > 0) this.showChapter(this.index - 1, true);
      });

      this.el.btnNext.addEventListener('click', (e) => {
        e.stopPropagation();
        global.Sound && global.Sound.init();
        this.advance();
      });

      this.el.btnSkip.addEventListener('click', (e) => {
        e.stopPropagation();
        global.Sound && global.Sound.init();
        this.finish();
      });

      this.el.btnVoice.addEventListener('click', (e) => {
        e.stopPropagation();
        global.Sound && global.Sound.init();
        this.voiceEnabled = !this.voiceEnabled;
        this._syncVoiceBtn();
        if (this.voiceEnabled) {
          this._speakCurrentChapter();
        } else {
          this._stopSpeech();
        }
      });

      // 點擊書卷區域：若正在打字則立刻顯示整頁，否則翻至下一回
      this.el.overlay.addEventListener('click', (e) => {
        if (!this.active) return;
        if (e.target.closest('button')) return;
        global.Sound && global.Sound.init();
        if (this.isTyping) {
          this.revealAllText();
        } else {
          this.advance();
        }
      });
    }

    handleKeyDown(e) {
      if (!this.active) return false;
      const code = e.code;
      const k = (e.key || '').toLowerCase();
      if (code === 'Space' || code === 'Enter' || code === 'ArrowRight' || k === ' ' || k === 'enter') {
        e.preventDefault();
        global.Sound && global.Sound.init();
        if (this.isTyping) this.revealAllText();
        else this.advance();
        return true;
      }
      if (code === 'ArrowLeft') {
        e.preventDefault();
        global.Sound && global.Sound.init();
        if (this.index > 0) this.showChapter(this.index - 1, true);
        return true;
      }
      if (code === 'Escape') {
        e.preventDefault();
        global.Sound && global.Sound.init();
        this.finish();
        return true;
      }
      return true; // 序章開啟時攔截其他遊戲熱鍵
    }

    start(playAudio) {
      if (!this.el.overlay) {
        if (this.onFinish) this.onFinish();
        return;
      }
      this.active = true;
      this.el.overlay.classList.add('active');
      this._syncVoiceBtn();
      this.showChapter(0, !!playAudio);
    }

    showChapter(idx, playSound) {
      this._clearTyping();
      this._stopSpeech();
      this.index = Math.max(0, Math.min(this.chapters.length - 1, idx));
      const ch = this.chapters[this.index];

      // 切換插畫並重啟緩慢運鏡動畫
      this.el.img.classList.remove('visible');
      this.el.imgWrap.className = `story-art-wrap ${ch.motion}`;
      void this.el.imgWrap.offsetWidth;
      this.el.img.src = ch.image;
      this.el.img.alt = ch.title;
      requestAnimationFrame(() => {
        this.el.img.classList.add('visible');
      });

      this.el.chapterNum.textContent = ch.num;
      this.el.chapterEn.textContent = ch.en;
      this.el.chapterTitle.textContent = ch.title;
      this.el.opener.textContent = ch.opener;
      this.el.highlight.textContent = ch.highlight;
      this.el.highlight.classList.remove('visible');

      // 最後一回顯示操作提示
      if (this.el.hint) {
        this.el.hint.classList.toggle('visible', this.index === this.chapters.length - 1);
      }

      // 更新分頁點與前後按鈕
      const dots = this.el.dots.querySelectorAll('.story-dot');
      dots.forEach((d, i) => {
        d.classList.toggle('active', i === this.index);
        d.classList.toggle('done', i < this.index);
      });

      this.el.btnPrev.disabled = this.index === 0;
      const isLast = this.index === this.chapters.length - 1;
      this.el.btnNext.innerHTML = isLast
        ? '<span>⚔ 執劍起身・踏入原初草原</span>'
        : '<span>聽下一回 ▸</span>';
      this.el.btnNext.classList.toggle('final-cta', isLast);

      if (playSound && global.Sound && global.Sound.playStoryPage) {
        global.Sound.playStoryPage(this.index);
      }

      // 啟動說書人打字機旁白
      this.fullBodyText = ch.body;
      this.charPos = 0;
      this.isTyping = true;
      this.el.body.innerHTML = '';

      this.typingTimer = setInterval(() => {
        this.charPos += 1;
        this.el.body.innerHTML = this._formatRichText(this.fullBodyText.slice(0, this.charPos));
        if (this.charPos >= this.fullBodyText.length) {
          this.revealAllText();
        }
      }, 34);

      if (this.voiceEnabled) {
        this._speakCurrentChapter();
      }
    }

    _formatRichText(text) {
      return text.replace(/【([^】]+)】/g, '<strong class="story-em">【$1】</strong>');
    }

    revealAllText() {
      this._clearTyping();
      this.isTyping = false;
      this.charPos = this.fullBodyText.length;
      this.el.body.innerHTML = this._formatRichText(this.fullBodyText);
      this.el.highlight.classList.add('visible');
    }

    advance() {
      if (this.isTyping) {
        this.revealAllText();
        return;
      }
      if (this.index < this.chapters.length - 1) {
        this.showChapter(this.index + 1, true);
      } else {
        this.finish();
      }
    }

    finish() {
      this._clearTyping();
      this._stopSpeech();
      this.active = false;
      if (this.el.overlay) {
        this.el.overlay.classList.remove('active');
      }
      if (this.onFinish) this.onFinish();
    }

    _clearTyping() {
      if (this.typingTimer) {
        clearInterval(this.typingTimer);
        this.typingTimer = null;
      }
    }

    _syncVoiceBtn() {
      if (!this.el.btnVoice) return;
      this.el.btnVoice.textContent = this.voiceEnabled ? '🔊 說書朗讀：開' : '🔈 說書朗讀：關';
      this.el.btnVoice.classList.toggle('active', this.voiceEnabled);
    }

    _speakCurrentChapter() {
      if (!('speechSynthesis' in global)) return;
      this._stopSpeech();
      const ch = this.chapters[this.index];
      const plain = `${ch.num}，${ch.title}。${ch.opener.replace(/[「」]/g, '')}${ch.body.replace(/[【】]/g, '')}${ch.highlight}`;
      const utter = new SpeechSynthesisUtterance(plain);
      utter.lang = 'zh-TW';
      utter.rate = 0.94;
      utter.pitch = 0.88;
      try {
        const voices = global.speechSynthesis.getVoices();
        const zhVoice = voices.find((v) => v.lang && (v.lang.includes('zh-TW') || v.lang.includes('zh_TW') || v.lang.includes('zh')));
        if (zhVoice) utter.voice = zhVoice;
        global.speechSynthesis.speak(utter);
      } catch (err) {
        // 忽略瀏覽器語音不可用情況
      }
    }

    _stopSpeech() {
      if ('speechSynthesis' in global) {
        try {
          global.speechSynthesis.cancel();
        } catch (err) {
          // ignore
        }
      }
    }
  }

  global.StorytellerPrologue = StorytellerPrologue;
})(window);
