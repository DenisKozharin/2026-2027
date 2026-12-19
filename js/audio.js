/* ==========================================================================
   ЗВУКОВОЙ ДВИЖОК (Web Audio 8-bit музыкальная шкатулка + SFX + голосовые)
   ========================================================================== */

window.SoundEngine = (function () {
  let ctx = null;
  let muted = false;
  let mediaPlaying = false;
  let bgmStarted = false;
  let bgmTimer = null;
  let customBgmAudio = null;
  let activeVoice = null;
  let voiceInterval = null;

  const MELODY = [
    [523.25, 0.45], [659.25, 0.45], [783.99, 0.45], [659.25, 0.45],
    [587.33, 0.45], [659.25, 0.45], [523.25, 0.90],
    [440.00, 0.45], [523.25, 0.45], [659.25, 0.45], [587.33, 0.45],
    [523.25, 0.90], [392.00, 0.90],
    [523.25, 0.45], [659.25, 0.45], [880.00, 0.45], [783.99, 0.45],
    [659.25, 0.45], [587.33, 0.45], [659.25, 0.90],
    [440.00, 0.45], [493.88, 0.45], [523.25, 0.45], [587.33, 0.45],
    [523.25, 1.35], [0, 0.45]
  ];

  const BASS = [
    261.63, 261.63, 220.00, 220.00,
    174.61, 196.00, 261.63, 196.00
  ];

  let noteIdx = 0;

  function ensureCtx() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) ctx = new AC();
    }
    if (ctx && ctx.state === "suspended") {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function playTone(freq, duration, type = "triangle", volume = 0.06, delay = 0) {
    if (muted || !freq) return;
    const ac = ensureCtx();
    if (!ac) return;
    const now = ac.currentTime + delay;
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(ac.destination);
    osc.start(now);
    osc.stop(now + duration + 0.03);
  }

  function playSweep(f0, f1, duration, type = "sine", volume = 0.06, delay = 0) {
    if (muted) return;
    const ac = ensureCtx();
    if (!ac) return;
    const now = ac.currentTime + delay;
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(f0, now);
    osc.frequency.exponentialRampToValueAtTime(f1, now + duration);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(ac.destination);
    osc.start(now);
    osc.stop(now + duration + 0.03);
  }

  function scheduleBgm() {
    if (!bgmStarted || muted || mediaPlaying) return;
    const [freq, dur] = MELODY[noteIdx % MELODY.length];
    if (freq > 0) {
      playTone(freq, dur * 1.15, "triangle", 0.038);
      if (noteIdx % 3 === 0) {
        const bassFreq = BASS[Math.floor(noteIdx / 3) % BASS.length];
        playTone(bassFreq, dur * 2.1, "sine", 0.03);
      }
    }
    noteIdx++;
    bgmTimer = setTimeout(scheduleBgm, dur * 1000);
  }

  function startBgm() {
    if (bgmStarted) return;
    bgmStarted = true;
    const cfg = window.GAME_CONFIG || {};
    if (cfg.backgroundMusic) {
      customBgmAudio = new Audio(cfg.backgroundMusic);
      customBgmAudio.loop = true;
      customBgmAudio.volume = 0.35;
      if (!muted) customBgmAudio.play().catch(() => {});
      return;
    }
    ensureCtx();
    scheduleBgm();
  }

  function setMuted(val) {
    muted = !!val;
    if (customBgmAudio) {
      if (muted || mediaPlaying) customBgmAudio.pause();
      else customBgmAudio.play().catch(() => {});
    } else {
      clearTimeout(bgmTimer);
      if (!muted && !mediaPlaying && bgmStarted) scheduleBgm();
    }
    return muted;
  }

  function setMediaPlaying(playing) {
    mediaPlaying = !!playing;
    if (customBgmAudio) {
      if (mediaPlaying) {
        customBgmAudio.volume = 0.06;
        customBgmAudio.pause();
      } else if (!muted && bgmStarted) {
        customBgmAudio.volume = 0.35;
        customBgmAudio.play().catch(() => {});
      }
    } else {
      clearTimeout(bgmTimer);
      if (!mediaPlaying && !muted && bgmStarted) scheduleBgm();
    }
  }

  function toggleMute() {
    return setMuted(!muted);
  }

  function isMuted() {
    return muted;
  }

  function sfxClick() {
    playTone(620, 0.07, "square", 0.03);
    playTone(880, 0.08, "square", 0.022, 0.04);
  }

  function sfxStep() {
    playTone(175 + Math.random() * 40, 0.04, "triangle", 0.014);
  }

  function sfxChest() {
    [523.25, 659.25, 783.99, 1046.5].forEach((n, i) => playTone(n, 0.22, "triangle", 0.055, i * 0.08));
  }

  function sfxGift() {
    [392, 523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((n, i) => playTone(n, 0.32, "triangle", 0.06, i * 0.07));
  }

  function sfxPolaroid() {
    playTone(740, 0.08, "triangle", 0.04);
    playTone(987, 0.12, "triangle", 0.04, 0.06);
  }

  function sfxLocked() {
    playTone(260, 0.12, "square", 0.035);
    playTone(200, 0.18, "square", 0.035, 0.1);
  }

  // Звук поцелуя «чмок!» + милый колокольчик
  function sfxKiss() {
    playSweep(420, 960, 0.08, "sine", 0.07, 0);
    playTone(880, 0.16, "triangle", 0.05, 0.08);
    playTone(1174.66, 0.24, "triangle", 0.055, 0.16);
    playTone(1318.5, 0.28, "triangle", 0.045, 0.24);
  }

  function sfxMeow() {
    playSweep(680, 980, 0.13, "triangle", 0.05, 0);
    playSweep(960, 580, 0.18, "triangle", 0.045, 0.12);
  }

  function sfxSplash() {
    playSweep(880, 320, 0.12, "sine", 0.045, 0);
    playTone(1046.5, 0.2, "triangle", 0.05, 0.16);
    playTone(1318.5, 0.28, "triangle", 0.05, 0.24);
  }

  function sfxQuack() {
    playSweep(520, 360, 0.11, "sawtooth", 0.03, 0);
    playSweep(500, 340, 0.11, "sawtooth", 0.028, 0.14);
  }

  function sfxSparkle() {
    [784, 988, 1175, 1568].forEach((n, i) => playTone(n, 0.15, "triangle", 0.048, i * 0.05));
  }

  function sfxWin() {
    [523.25, 659.25, 783.99, 1046.5, 783.99, 1046.5].forEach((n, i) =>
      playTone(n, i === 5 ? 0.45 : 0.14, "triangle", 0.06, i * 0.09)
    );
  }

  function sfxBonk() {
    playSweep(240, 110, 0.18, "square", 0.045, 0);
  }

  function sfxFlap() {
    playSweep(360, 620, 0.09, "triangle", 0.04, 0);
  }

  function sfxSqueak() {
    playSweep(760, 1240, 0.07, "sine", 0.045, 0);
    playSweep(920, 1380, 0.07, "sine", 0.04, 0.09);
  }

  function sfxBunnyHop() {
    playSweep(320, 680, 0.1, "triangle", 0.048, 0);
    playTone(880, 0.09, "triangle", 0.032, 0.08);
  }

  function stopVoice() {
    if (activeVoice) {
      activeVoice.audio.pause();
      activeVoice.audio.currentTime = 0;
      if (activeVoice.onStop) activeVoice.onStop();
      activeVoice = null;
    }
    clearInterval(voiceInterval);
    setMediaPlaying(false);
  }

  function setupVoiceBar(barEl, playBtn, waveEl, timeEl, src) {
    stopVoice();
    if (!src) {
      barEl.classList.add("hidden");
      return;
    }
    barEl.classList.remove("hidden");
    waveEl.innerHTML = "";
    const bars = [];
    const barCount = 34;
    for (let i = 0; i < barCount; i++) {
      const b = document.createElement("span");
      b.className = "wave-bar";
      const h = 24 + Math.round(Math.abs(Math.sin(i * 0.65 + 1.2) * 65 + Math.cos(i * 1.4) * 18));
      b.style.height = Math.min(100, h) + "%";
      waveEl.appendChild(b);
      bars.push(b);
    }

    const audio = new Audio(src);
    audio.preload = "metadata";
    const fmt = (sec) => {
      if (!isFinite(sec)) return "0:00";
      const m = Math.floor(sec / 60);
      const s = Math.floor(sec % 60);
      return `${m}:${s < 10 ? "0" : ""}${s}`;
    };

    audio.addEventListener("loadedmetadata", () => {
      timeEl.textContent = fmt(audio.duration);
    });

    audio.addEventListener("error", () => {
      playBtn.textContent = "!";
      timeEl.textContent = "ошибка";
    });

    const resetUi = () => {
      playBtn.textContent = "▶";
      bars.forEach((b) => b.classList.remove("active"));
      if (isFinite(audio.duration)) timeEl.textContent = fmt(audio.duration);
      setMediaPlaying(false);
    };

    audio.addEventListener("ended", resetUi);

    playBtn.onclick = () => {
      if (activeVoice && activeVoice.audio === audio && !audio.paused) {
        audio.pause();
        playBtn.textContent = "▶";
        clearInterval(voiceInterval);
        setMediaPlaying(false);
        return;
      }
      stopVoice();
      setMediaPlaying(true);
      activeVoice = { audio, onStop: resetUi };
      playBtn.textContent = "❚❚";
      audio.play().catch(() => {
        playBtn.textContent = "▶";
        setMediaPlaying(false);
      });
      voiceInterval = setInterval(() => {
        if (!audio.duration) return;
        const pct = audio.currentTime / audio.duration;
        const activeCount = Math.floor(pct * bars.length);
        bars.forEach((b, idx) => b.classList.toggle("active", idx <= activeCount));
        timeEl.textContent = fmt(Math.max(0, audio.duration - audio.currentTime));
      }, 100);
    };
  }

  return {
    startBgm,
    toggleMute,
    setMuted,
    setMediaPlaying,
    isMuted,
    sfxClick,
    sfxStep,
    sfxChest,
    sfxGift,
    sfxPolaroid,
    sfxLocked,
    sfxKiss,
    sfxMeow,
    sfxSplash,
    sfxQuack,
    sfxSparkle,
    sfxWin,
    sfxBonk,
    sfxFlap,
    sfxSqueak,
    sfxBunnyHop,
    setupVoiceBar,
    stopVoice
  };
})();
