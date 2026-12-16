// ============================================================================
// 《八十一道枷鎖》說書人開場序章控制器
// ============================================================================

window.Storyteller = (() => {
  let currentIdx = 0;
  let voiceOn = false;
  let onCompleteCallback = null;
  let isOpen = false;

  function stopSpeech() {
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
  }

  function speakCurrent(chapter) {
    if (!voiceOn || !('speechSynthesis' in window)) return;
    stopSpeech();
    const utter = new SpeechSynthesisUtterance(`${chapter.title}。${chapter.opener}${chapter.body}${chapter.highlight}`);
    utter.lang = 'zh-TW';
    utter.rate = 0.96;
    utter.pitch = 0.92;
    window.speechSynthesis.speak(utter);
  }

  function render() {
    const chapters = window.GAME_DATA.PROLOGUE_CHAPTERS;
    const ch = chapters[currentIdx];
    const img = document.getElementById('story-art-img');
    const wrap = document.getElementById('story-art-wrap');
    const numEl = document.getElementById('story-chapter-num');
    const enEl = document.getElementById('story-chapter-en');
    const titleEl = document.getElementById('story-chapter-title');
    const openerEl = document.getElementById('story-opener');
    const bodyEl = document.getElementById('story-body');
    const hlEl = document.getElementById('story-highlight');
    const prevBtn = document.getElementById('btn-story-prev');
    const nextBtn = document.getElementById('btn-story-next');
    const dotsEl = document.getElementById('story-dots');

    if (!img) return;
    img.src = ch.image;
    img.alt = ch.title;

    // 重置運鏡動畫
    wrap.className = 'story-art-wrap';
    void wrap.offsetWidth;
    wrap.classList.add(ch.panClass || 'pan-zoom-in');

    numEl.textContent = ch.num;
    enEl.textContent = ch.en;
    titleEl.textContent = ch.title;
    openerEl.textContent = ch.opener;
    bodyEl.textContent = ch.body;
    hlEl.textContent = ch.highlight;

    prevBtn.disabled = currentIdx === 0;
    const isLast = currentIdx === chapters.length - 1;
    nextBtn.innerHTML = isLast ? '<span>踏入青石鎮廢墟 ⚔️</span>' : '<span>聽下一回 ▸</span>';

    dotsEl.innerHTML = '';
    chapters.forEach((_, idx) => {
      const dot = document.createElement('button');
      dot.className = `story-dot ${idx === currentIdx ? 'active' : ''}`;
      dot.title = chapters[idx].title;
      dot.addEventListener('click', () => {
        window.GameAudio.uiClick();
        currentIdx = idx;
        render();
      });
      dotsEl.appendChild(dot);
    });

    speakCurrent(ch);
  }

  function close() {
    if (!isOpen) return;
    isOpen = false;
    stopSpeech();
    const overlay = document.getElementById('storyteller-overlay');
    if (overlay) {
      overlay.classList.remove('active');
      overlay.classList.add('hidden');
    }
    if (typeof onCompleteCallback === 'function') {
      onCompleteCallback();
    }
  }

  function open(onDone) {
    onCompleteCallback = onDone;
    currentIdx = 0;
    isOpen = true;
    const overlay = document.getElementById('storyteller-overlay');
    if (overlay) {
      overlay.classList.remove('hidden');
      overlay.classList.add('active');
    }
    render();
  }

  function init() {
    const prevBtn = document.getElementById('btn-story-prev');
    const nextBtn = document.getElementById('btn-story-next');
    const skipBtn = document.getElementById('btn-story-skip');
    const voiceBtn = document.getElementById('btn-story-voice');

    if (prevBtn) {
      prevBtn.addEventListener('click', () => {
        if (currentIdx > 0) {
          window.GameAudio.uiClick();
          currentIdx--;
          render();
        }
      });
    }
    if (nextBtn) {
      nextBtn.addEventListener('click', () => {
        window.GameAudio.unlock();
        window.GameAudio.uiClick();
        const chapters = window.GAME_DATA.PROLOGUE_CHAPTERS;
        if (currentIdx < chapters.length - 1) {
          currentIdx++;
          render();
        } else {
          close();
        }
      });
    }
    if (skipBtn) {
      skipBtn.addEventListener('click', () => {
        window.GameAudio.unlock();
        window.GameAudio.uiClick();
        close();
      });
    }
    if (voiceBtn) {
      voiceBtn.addEventListener('click', () => {
        voiceOn = !voiceOn;
        voiceBtn.textContent = voiceOn ? '🔊 說書朗讀：開' : '🔈 說書朗讀：關';
        if (voiceOn) {
          speakCurrent(window.GAME_DATA.PROLOGUE_CHAPTERS[currentIdx]);
        } else {
          stopSpeech();
        }
      });
    }

    window.addEventListener('keydown', (e) => {
      if (!isOpen) return;
      if (e.code === 'ArrowRight' || e.code === 'Space' || e.code === 'Enter') {
        e.preventDefault();
        nextBtn && nextBtn.click();
      } else if (e.code === 'ArrowLeft') {
        e.preventDefault();
        prevBtn && prevBtn.click();
      } else if (e.code === 'Escape') {
        close();
      }
    });
  }

  return { init, open, close, isOpen: () => isOpen };
})();
