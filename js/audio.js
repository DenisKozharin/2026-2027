/* ==========================================================================
   ЗВУКОВОЙ ДВИЖОК (Web Audio 8-bit музыкальная шкатулка + SFX + голосовые)
   ========================================================================== */

window.SoundEngine = (function () {
  let ctx = null;
  let muted = false;
  let mediaPlaying = false;
  let bgmStarted = false;
  let bgmTimer = null;
  const BGM_VOLUME = 0.35;
  const CROSSFADE_MS = 1250;
  const MEDIA_FADE_IN_MS = 950;
  const FADE_TICK_MS = 30;

  let customBgmAudio = null;
  let customBgmSrc = null;
  let disposeCustomBgm = null;
  let bgmInFadeTimer = null;
  let bgm8BitGain = 1;
  let bgm8BitFadeTimer = null;
  const fadingOutEntries = new Set();
  const failedBgmSrcs = new Set();
  const audioBlobCache = new Map();
  const audioArrayBuffers = new Map();
  const preloadPromises = new Map();
  // Состояние Web Audio BGM (работает на iOS Safari с настоящим затуханием и без лагов!)
  let activeWaNode = null; // { src, source, gain, buffer, startedAt, offset, duration, fadeOutTimer }
  const waOffsetBySrc = new Map();
  let playSeq = 0;
  let currentSeason = "winter";
  let currentZoneId = "winter_start";
  let overrideBgmSrc = null;
  let activeVoice = null;
  let voiceInterval = null;

  // 4 разные уютные 8-битные мелодии для каждого сезона!
  const SEASON_TRACKS = {
    // Зима: нежная музыкальная шкатулка (до мажор)
    winter: {
      wave: "triangle",
      vol: 0.036,
      bassEvery: 3,
      melody: [
        [523.25, 0.45], [659.25, 0.45], [783.99, 0.45], [659.25, 0.45],
        [587.33, 0.45], [659.25, 0.45], [523.25, 0.90],
        [440.00, 0.45], [523.25, 0.45], [659.25, 0.45], [587.33, 0.45],
        [523.25, 0.90], [392.00, 0.90],
        [523.25, 0.45], [659.25, 0.45], [880.00, 0.45], [783.99, 0.45],
        [659.25, 0.45], [587.33, 0.45], [659.25, 0.90],
        [440.00, 0.45], [493.88, 0.45], [523.25, 0.45], [587.33, 0.45],
        [523.25, 1.35], [0, 0.45]
      ],
      bass: [261.63, 261.63, 220.00, 220.00, 174.61, 196.00, 261.63, 196.00]
    },
    // Весна: лёгкая, прыгучая светлая мелодия (фа мажор)
    spring: {
      wave: "sine",
      vol: 0.044,
      bassEvery: 2,
      melody: [
        [523.25, 0.30], [587.33, 0.30], [659.25, 0.30], [698.46, 0.60],
        [880.00, 0.30], [783.99, 0.30], [698.46, 0.60],
        [659.25, 0.30], [698.46, 0.30], [783.99, 0.60], [523.25, 0.60],
        [587.33, 0.30], [659.25, 0.30], [523.25, 0.90],
        [698.46, 0.30], [783.99, 0.30], [880.00, 0.30], [1046.50, 0.60],
        [880.00, 0.30], [783.99, 0.30], [698.46, 0.60],
        [659.25, 0.30], [587.33, 0.30], [523.25, 0.30], [587.33, 0.30],
        [698.46, 1.05], [0, 0.30]
      ],
      bass: [174.61, 220.00, 233.08, 261.63, 174.61, 220.00, 261.63, 174.61]
    },
    // Лето: тёплая, солнечная и бодрая (соль мажор)
    summer: {
      wave: "triangle",
      vol: 0.04,
      bassEvery: 2,
      melody: [
        [392.00, 0.28], [493.88, 0.28], [587.33, 0.28], [783.99, 0.56],
        [659.25, 0.28], [587.33, 0.28], [493.88, 0.56],
        [523.25, 0.28], [659.25, 0.28], [783.99, 0.56], [659.25, 0.28], [587.33, 0.28],
        [493.88, 0.56], [440.00, 0.56],
        [587.33, 0.28], [659.25, 0.28], [739.99, 0.28], [783.99, 0.56],
        [880.00, 0.28], [783.99, 0.28], [659.25, 0.56],
        [523.25, 0.28], [587.33, 0.28], [659.25, 0.28], [587.33, 0.28],
        [783.99, 0.90], [0, 0.28]
      ],
      bass: [196.00, 246.94, 261.63, 293.66, 196.00, 164.81, 261.63, 293.66]
    },
    // Осень: уютная, задумчивая и тёплая (ля минор / до мажор)
    autumn: {
      wave: "sine",
      vol: 0.044,
      bassEvery: 3,
      melody: [
        [440.00, 0.52], [523.25, 0.52], [659.25, 0.78], [587.33, 0.26],
        [523.25, 0.52], [493.88, 0.52], [440.00, 1.04],
        [392.00, 0.52], [493.88, 0.52], [587.33, 0.78], [523.25, 0.26],
        [493.88, 0.52], [440.00, 0.52], [392.00, 1.04],
        [349.23, 0.52], [440.00, 0.52], [523.25, 0.52], [659.25, 0.52],
        [587.33, 0.52], [523.25, 0.52], [493.88, 1.04],
        [440.00, 1.30], [0, 0.52]
      ],
      bass: [220.00, 196.00, 174.61, 164.81, 220.00, 174.61, 196.00, 220.00]
    }
  };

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

  // Явная разблокировка AudioContext на iOS Safari в момент первого нажатия
  function unlock() {
    const ac = ensureCtx();
    if (!ac) return;
    try {
      const silent = ac.createBuffer(1, 1, 22050);
      const src = ac.createBufferSource();
      src.buffer = silent;
      src.connect(ac.destination);
      src.start(0);
    } catch (_) {}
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

  function getSeasonTrackSrc(season, zoneId) {
    if (overrideBgmSrc && !failedBgmSrcs.has(overrideBgmSrc)) {
      return overrideBgmSrc;
    }
    const cfg = window.GAME_CONFIG || {};
    const sm = cfg.seasonMusic || {};
    const candidates = [];
    if (zoneId && sm[zoneId]) candidates.push(sm[zoneId]);
    if (season && sm[season]) candidates.push(sm[season]);
    if (cfg.backgroundMusic) candidates.push(cfg.backgroundMusic);
    for (const src of candidates) {
      if (src && !failedBgmSrcs.has(src)) return src;
    }
    return null;
  }

  function getPlayableSrc(src) {
    if (audioBlobCache.has(src)) return audioBlobCache.get(src);
    if (audioArrayBuffers.has(src)) {
      const entry = audioArrayBuffers.get(src);
      const url = URL.createObjectURL(new Blob([entry.buf], { type: entry.type || "audio/mpeg" }));
      audioBlobCache.set(src, url);
      return url;
    }
    return src;
  }

  function preloadTrack(src, onProgress, timeoutMs = 30000) {
    if (!src) return Promise.resolve(true);
    if (failedBgmSrcs.has(src)) return Promise.resolve(false);
    if (audioArrayBuffers.has(src) || audioBlobCache.has(src)) {
      if (onProgress) onProgress(1);
      return Promise.resolve(true);
    }
    if (preloadPromises.has(src)) return preloadPromises.get(src);

    const canFetch = location.protocol !== "file:" && typeof fetch === "function";

    const loadViaAudioEl = () => new Promise((resolve) => {
      let done = false;
      const audio = new Audio();
      audio.preload = "auto";
      const finish = (ok) => {
        if (done) return;
        done = true;
        clearTimeout(timer);
        audio.removeEventListener("canplaythrough", onOk);
        audio.removeEventListener("loadeddata", onOk);
        audio.removeEventListener("error", onErr);
        audio.pause();
        if (onProgress) onProgress(1);
        resolve(ok);
      };
      const onOk = () => finish(true);
      const onErr = () => finish(false);
      const timer = setTimeout(() => finish(false), Math.min(timeoutMs, 14000));
      audio.addEventListener("canplaythrough", onOk, { once: true });
      audio.addEventListener("loadeddata", onOk, { once: true });
      audio.addEventListener("error", onErr, { once: true });
      audio.src = src;
      try { audio.load(); } catch (_) {}
    });

    const p = (async () => {
      if (!canFetch) {
        return await loadViaAudioEl();
      }
      const controller = typeof AbortController === "function" ? new AbortController() : null;
      const timer = setTimeout(() => {
        if (controller) controller.abort();
      }, timeoutMs);
      try {
        const res = await fetch(src, controller ? { signal: controller.signal } : undefined);
        if (!res.ok) throw new Error("HTTP " + res.status);
        const total = parseInt(res.headers.get("content-length") || "0", 10);
        const mime = res.headers.get("content-type") || (src.endsWith(".m4a") ? "audio/mp4" : "audio/mpeg");
        let buf;
        if (res.body && typeof res.body.getReader === "function") {
          const reader = res.body.getReader();
          const chunks = [];
          let loaded = 0;
          while (true) {
            const { done, value } = await reader.read();
            if (done) break;
            if (value) {
              chunks.push(value);
              loaded += value.byteLength;
              if (onProgress) {
                if (total > 0) onProgress(Math.min(0.99, loaded / total));
                else onProgress(Math.min(0.95, 1 - Math.exp(-loaded / (4 * 1024 * 1024))));
              }
            }
          }
          const merged = new Uint8Array(loaded);
          let pos = 0;
          for (const ch of chunks) {
            merged.set(ch, pos);
            pos += ch.byteLength;
          }
          buf = merged.buffer;
        } else {
          buf = await res.arrayBuffer();
        }
        clearTimeout(timer);
        if (buf && buf.byteLength > 0) {
          audioArrayBuffers.set(src, { buf, type: mime });
          if (onProgress) onProgress(1);
          return true;
        }
        return false;
      } catch (_) {
        clearTimeout(timer);
        return await loadViaAudioEl();
      }
    })();

    preloadPromises.set(src, p);
    p.then((ok) => {
      if (!ok) preloadPromises.delete(src);
    });
    return p;
  }

  function isTrackLoaded(src) {
    return !src || audioArrayBuffers.has(src) || audioBlobCache.has(src);
  }

  function stopInFade() {
    if (bgmInFadeTimer) {
      clearInterval(bgmInFadeTimer);
      bgmInFadeTimer = null;
    }
  }

  function stop8BitFade() {
    if (bgm8BitFadeTimer) {
      clearInterval(bgm8BitFadeTimer);
      bgm8BitFadeTimer = null;
    }
  }

  function fadeOutEntry(entry, durationMs) {
    if (!entry || entry.disposed) return;
    if (entry.fadeTimer) clearInterval(entry.fadeTimer);
    fadingOutEntries.add(entry);
    const startVol = Math.max(0, entry.audio.volume);
    if (startVol <= 0.005 || durationMs <= 0) {
      fadingOutEntries.delete(entry);
      entry.dispose();
      return;
    }
    const steps = Math.max(1, Math.round(durationMs / FADE_TICK_MS));
    let step = 0;
    entry.fadeTimer = setInterval(() => {
      if (entry.disposed) {
        clearInterval(entry.fadeTimer);
        fadingOutEntries.delete(entry);
        return;
      }
      step++;
      const k = Math.max(0, 1 - step / steps);
      entry.audio.volume = startVol * k * k;
      if (step >= steps) {
        clearInterval(entry.fadeTimer);
        fadingOutEntries.delete(entry);
        entry.dispose();
      }
    }, FADE_TICK_MS);
  }

  function stopAllFadingOut() {
    fadingOutEntries.forEach((entry) => {
      if (entry.fadeTimer) clearInterval(entry.fadeTimer);
      entry.dispose();
    });
    fadingOutEntries.clear();
  }

  function fadeInAudio(audio, targetVol, durationMs) {
    stopInFade();
    if (!audio || durationMs <= 0) {
      if (audio) audio.volume = targetVol;
      return;
    }
    const startVol = Math.min(targetVol, Math.max(0, audio.volume));
    const steps = Math.max(1, Math.round(durationMs / FADE_TICK_MS));
    let step = 0;
    bgmInFadeTimer = setInterval(() => {
      if (customBgmAudio !== audio || muted || mediaPlaying) {
        stopInFade();
        return;
      }
      step++;
      const p = Math.min(1, step / steps);
      const eased = 1 - Math.pow(1 - p, 2);
      audio.volume = startVol + (targetVol - startVol) * eased;
      if (step >= steps) {
        audio.volume = targetVol;
        stopInFade();
      }
    }, FADE_TICK_MS);
  }

  function fade8Bit(targetGain, durationMs, onDone) {
    stop8BitFade();
    const startGain = bgm8BitGain;
    if (durationMs <= 0 || Math.abs(targetGain - startGain) < 0.01) {
      bgm8BitGain = targetGain;
      if (onDone) onDone();
      return;
    }
    const steps = Math.max(1, Math.round(durationMs / FADE_TICK_MS));
    let step = 0;
    bgm8BitFadeTimer = setInterval(() => {
      step++;
      const p = Math.min(1, step / steps);
      bgm8BitGain = startGain + (targetGain - startGain) * p;
      if (step >= steps) {
        bgm8BitGain = targetGain;
        stop8BitFade();
        if (onDone) onDone();
      }
    }, FADE_TICK_MS);
  }

  function saveWaOffset(node) {
    if (!node || !ctx || !node.duration) return;
    const elapsed = Math.max(0, ctx.currentTime - node.startedAt);
    waOffsetBySrc.set(node.src, (node.offset + elapsed) % node.duration);
  }

  function stopWaNode(node, fadeMs = 0, rememberPos = true) {
    if (!node) return;
    if (rememberPos) saveWaOffset(node);
    const ac = ctx;
    if (fadeMs > 0 && ac) {
      try {
        const now = ac.currentTime;
        const curG = Math.max(0.0001, node.gain.gain.value);
        node.gain.gain.cancelScheduledValues(now);
        node.gain.gain.setValueAtTime(curG, now);
        node.gain.gain.linearRampToValueAtTime(0.0001, now + fadeMs / 1000);
        node.source.stop(now + fadeMs / 1000 + 0.04);
      } catch (_) {
        try { node.source.stop(); } catch (__) {}
      }
      setTimeout(() => {
        try { node.source.disconnect(); node.gain.disconnect(); } catch (_) {}
      }, fadeMs + 80);
    } else {
      try { node.source.stop(); } catch (_) {}
      try { node.source.disconnect(); node.gain.disconnect(); } catch (_) {}
    }
  }

  function clearCustomBgm(fadeMs = 0) {
    stopInFade();
    if (activeWaNode) {
      const n = activeWaNode;
      activeWaNode = null;
      stopWaNode(n, (!muted && !mediaPlaying) ? fadeMs : 0, true);
    }
    if (disposeCustomBgm) {
      const entry = {
        audio: customBgmAudio,
        dispose: disposeCustomBgm,
        disposed: false,
        fadeTimer: null
      };
      const origDispose = entry.dispose;
      entry.dispose = () => {
        if (entry.disposed) return;
        entry.disposed = true;
        origDispose();
      };
      disposeCustomBgm = null;
      customBgmAudio = null;
      customBgmSrc = null;
      if (fadeMs > 0 && !muted && !mediaPlaying && entry.audio && !entry.audio.paused) {
        fadeOutEntry(entry, fadeMs);
      } else {
        entry.dispose();
      }
    } else {
      customBgmAudio = null;
      customBgmSrc = null;
    }
  }

  function fallbackTo8Bit(failedSrc) {
    if (failedSrc) {
      failedBgmSrcs.add(failedSrc);
      audioArrayBuffers.delete(failedSrc);
      const cachedBlob = audioBlobCache.get(failedSrc);
      if (cachedBlob) {
        try { URL.revokeObjectURL(cachedBlob); } catch (_) {}
        audioBlobCache.delete(failedSrc);
      }
    }
    if (customBgmSrc !== failedSrc) return;
    clearCustomBgm(0);
    applyBgmForSeason(currentSeason, currentZoneId, true);
  }

  function startWebAudioTrack(src, fadeMs, mySeq) {
    const entry = audioArrayBuffers.get(src);
    if (!entry) return false;
    const ac = ensureCtx();
    if (!ac || typeof ac.decodeAudioData !== "function") return false;

    const copy = entry.buf.slice(0);
    const decodeProm = ac.decodeAudioData(copy);
    decodeProm.then((buffer) => {
      if (mySeq !== playSeq || muted || mediaPlaying || !bgmStarted) return;
      if (getSeasonTrackSrc(currentSeason, currentZoneId) !== src) return;

      const source = ac.createBufferSource();
      source.buffer = buffer;
      source.loop = true;

      const gain = ac.createGain();
      const now = ac.currentTime;
      const targetGain = BGM_VOLUME;
      if (fadeMs > 0) {
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.linearRampToValueAtTime(targetGain, now + fadeMs / 1000);
      } else {
        gain.gain.setValueAtTime(targetGain, now);
      }

      source.connect(gain);
      gain.connect(ac.destination);

      const savedOffset = waOffsetBySrc.get(src) || 0;
      const startOff = buffer.duration > 0 ? (savedOffset % buffer.duration) : 0;
      source.start(0, startOff);

      activeWaNode = {
        src,
        source,
        gain,
        startedAt: ac.currentTime,
        offset: startOff,
        duration: buffer.duration
      };
      customBgmSrc = src;
    }).catch(() => {
      if (mySeq !== playSeq) return;
      // Если Web Audio не смог декодировать — откатываемся на обычный HTMLAudioElement
      startHtmlAudioTrack(src, fadeMs);
    });
    return true;
  }

  function startHtmlAudioTrack(src, fadeMs) {
    if (customBgmSrc !== src || !customBgmAudio) {
      const playable = getPlayableSrc(src);
      const audio = new Audio(playable);
      let disposed = false;
      audio.loop = true;
      audio.volume = fadeMs > 0 ? 0 : BGM_VOLUME;
      audio.preload = "auto";
      audio.addEventListener("error", () => {
        if (disposed) return;
        fallbackTo8Bit(src);
      });
      disposeCustomBgm = () => {
        disposed = true;
        audio.pause();
        audio.removeAttribute("src");
        audio.load();
      };
      customBgmAudio = audio;
      customBgmSrc = src;
    }

    if (!muted && !mediaPlaying && bgmStarted) {
      const activeAudio = customBgmAudio;
      if (fadeMs > 0) activeAudio.volume = 0;
      activeAudio.play().then(() => {
        if (customBgmAudio !== activeAudio || muted || mediaPlaying) return;
        if (fadeMs > 0) fadeInAudio(activeAudio, BGM_VOLUME, fadeMs);
        else activeAudio.volume = BGM_VOLUME;
      }).catch((err) => {
        if (customBgmAudio !== activeAudio) return;
        if (err && (err.name === "NotSupportedError" || err.name === "NetworkError")) {
          fallbackTo8Bit(src);
        }
      });
    }
  }

  function applyBgmForSeason(season, zoneId, withFade = false) {
    const src = getSeasonTrackSrc(season, zoneId);
    const fadeMs = withFade ? CROSSFADE_MS : 0;
    const mySeq = ++playSeq;

    if (src) {
      // Если до этого играла 8-битная мелодия — плавно гасим её
      if (!customBgmAudio && !activeWaNode && bgmTimer && fadeMs > 0) {
        fade8Bit(0, Math.round(fadeMs * 0.65), () => {
          clearTimeout(bgmTimer);
          bgmTimer = null;
        });
      } else {
        stop8BitFade();
        clearTimeout(bgmTimer);
        bgmTimer = null;
        bgm8BitGain = 0;
      }

      if (customBgmSrc !== src) {
        clearCustomBgm(fadeMs);
        customBgmSrc = src;
      }

      if (!muted && !mediaPlaying && bgmStarted) {
        // Приоритет: Web Audio API (мгновенно из памяти и с настоящим затуханием на iOS!)
        if (audioArrayBuffers.has(src)) {
          if (activeWaNode && activeWaNode.src === src) return;
          startWebAudioTrack(src, fadeMs, mySeq);
        } else {
          startHtmlAudioTrack(src, fadeMs);
        }
      }
      return;
    }

    // Переключение на встроенную 8-битную мелодию (с затуханием предыдущего трека)
    clearCustomBgm(fadeMs);
    clearTimeout(bgmTimer);
    bgmTimer = null;
    if (!muted && !mediaPlaying && bgmStarted) {
      ensureCtx();
      if (fadeMs > 0) {
        bgm8BitGain = 0.08;
        fade8Bit(1, fadeMs);
      } else {
        stop8BitFade();
        bgm8BitGain = 1;
      }
      scheduleBgm();
    } else {
      bgm8BitGain = 1;
    }
  }

  function scheduleBgm() {
    if (!bgmStarted || muted || mediaPlaying || customBgmAudio || activeWaNode) return;
    const track = SEASON_TRACKS[currentSeason] || SEASON_TRACKS.winter;
    const [freq, dur] = track.melody[noteIdx % track.melody.length];
    const g = Math.max(0, Math.min(1, bgm8BitGain));
    if (freq > 0 && g > 0.01) {
      playTone(freq, dur * 1.15, track.wave, track.vol * g);
      if (noteIdx % track.bassEvery === 0) {
        const bassFreq = track.bass[Math.floor(noteIdx / track.bassEvery) % track.bass.length];
        playTone(bassFreq, dur * 2.1, "sine", 0.028 * g);
      }
    }
    noteIdx++;
    bgmTimer = setTimeout(scheduleBgm, dur * 1000);
  }

  function startBgm() {
    unlock();
    if (bgmStarted) return;
    bgmStarted = true;
    applyBgmForSeason(currentSeason, currentZoneId, false);
  }

  function setSeason(season, zoneId) {
    if (!season || !SEASON_TRACKS[season]) return;
    const nextZoneId = zoneId || season;
    if (season === currentSeason && nextZoneId === currentZoneId) return;
    currentSeason = season;
    currentZoneId = nextZoneId;
    noteIdx = 0;
    if (bgmStarted && !overrideBgmSrc) applyBgmForSeason(currentSeason, currentZoneId, true);
  }

  function setOverrideTrack(src) {
    const next = src || null;
    if (overrideBgmSrc === next) return;
    overrideBgmSrc = next;
    if (bgmStarted) applyBgmForSeason(currentSeason, currentZoneId, true);
  }

  function clearOverrideTrack() {
    if (!overrideBgmSrc) return;
    overrideBgmSrc = null;
    if (bgmStarted) applyBgmForSeason(currentSeason, currentZoneId, true);
  }

  function setMuted(val) {
    muted = !!val;
    if (muted) {
      playSeq++;
      stopInFade();
      stop8BitFade();
      stopAllFadingOut();
      clearTimeout(bgmTimer);
      bgmTimer = null;
      if (activeWaNode) {
        const n = activeWaNode;
        activeWaNode = null;
        stopWaNode(n, 0, true);
      }
      if (customBgmAudio) customBgmAudio.pause();
      return muted;
    }

    if (!mediaPlaying && bgmStarted) {
      ensureCtx();
      const src = getSeasonTrackSrc(currentSeason, currentZoneId);
      if (src && audioArrayBuffers.has(src)) {
        const mySeq = ++playSeq;
        startWebAudioTrack(src, 0, mySeq);
      } else if (customBgmAudio) {
        const activeAudio = customBgmAudio;
        const curSrc = customBgmSrc;
        activeAudio.volume = BGM_VOLUME;
        activeAudio.play().catch((err) => {
          if (customBgmAudio !== activeAudio) return;
          if (err && (err.name === "NotSupportedError" || err.name === "NetworkError")) {
            fallbackTo8Bit(curSrc);
          }
        });
      } else if (src) {
        applyBgmForSeason(currentSeason, currentZoneId, false);
      } else {
        clearTimeout(bgmTimer);
        stop8BitFade();
        bgm8BitGain = 1;
        scheduleBgm();
      }
    }
    return muted;
  }

  function setMediaPlaying(playing) {
    const next = !!playing;
    if (next === mediaPlaying) return;
    mediaPlaying = next;
    if (mediaPlaying) {
      playSeq++;
      stopInFade();
      stop8BitFade();
      stopAllFadingOut();
      clearTimeout(bgmTimer);
      bgmTimer = null;
      if (activeWaNode) {
        const n = activeWaNode;
        activeWaNode = null;
        stopWaNode(n, 0, true);
      }
      if (customBgmAudio) {
        customBgmAudio.pause();
      }
      return;
    }

    if (!muted && bgmStarted) {
      ensureCtx();
      const src = getSeasonTrackSrc(currentSeason, currentZoneId);
      if (src && audioArrayBuffers.has(src)) {
        const mySeq = ++playSeq;
        startWebAudioTrack(src, MEDIA_FADE_IN_MS, mySeq);
      } else if (customBgmAudio) {
        const activeAudio = customBgmAudio;
        const curSrc = customBgmSrc;
        activeAudio.volume = 0;
        activeAudio.play().then(() => {
          if (customBgmAudio !== activeAudio || muted || mediaPlaying) return;
          fadeInAudio(activeAudio, BGM_VOLUME, MEDIA_FADE_IN_MS);
        }).catch((err) => {
          if (customBgmAudio !== activeAudio) return;
          if (err && (err.name === "NotSupportedError" || err.name === "NetworkError")) {
            fallbackTo8Bit(curSrc);
          }
        });
      } else if (src) {
        applyBgmForSeason(currentSeason, currentZoneId, true);
      } else {
        clearTimeout(bgmTimer);
        bgm8BitGain = 0.08;
        fade8Bit(1, MEDIA_FADE_IN_MS);
        scheduleBgm();
      }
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

  function sfxBark() {
    playSweep(360, 580, 0.075, "triangle", 0.055, 0);
    playSweep(420, 650, 0.085, "triangle", 0.05, 0.14);
  }

  function sfxKartCoin() {
    playTone(987.77, 0.07, "square", 0.032, 0);
    playTone(1318.51, 0.14, "square", 0.032, 0.06);
  }

  function sfxKartBoost() {
    playSweep(280, 880, 0.22, "triangle", 0.05, 0);
    playSweep(440, 1175, 0.22, "sine", 0.04, 0.06);
  }

  function sfxKartHit() {
    playSweep(220, 90, 0.22, "sawtooth", 0.045, 0);
  }

  function stopVoice(skipResume = false) {
    const hadVoice = !!activeVoice;
    if (activeVoice) {
      const prev = activeVoice;
      activeVoice = null;
      prev.audio.pause();
      prev.audio.currentTime = 0;
      if (prev.onStop) prev.onStop(skipResume);
    }
    clearInterval(voiceInterval);
    if (hadVoice && !skipResume) setMediaPlaying(false);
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

    const resetUi = (skipResume = false) => {
      playBtn.textContent = "▶";
      bars.forEach((b) => b.classList.remove("active"));
      if (isFinite(audio.duration)) timeEl.textContent = fmt(audio.duration);
      if (!skipResume) setMediaPlaying(false);
    };

    audio.addEventListener("ended", () => {
      activeVoice = null;
      clearInterval(voiceInterval);
      resetUi(false);
    });

    playBtn.onclick = () => {
      if (activeVoice && activeVoice.audio === audio && !audio.paused) {
        audio.pause();
        playBtn.textContent = "▶";
        clearInterval(voiceInterval);
        activeVoice = null;
        setMediaPlaying(false);
        return;
      }
      stopVoice(true);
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
    unlock,
    startBgm,
    setSeason,
    setOverrideTrack,
    clearOverrideTrack,
    preloadTrack,
    isTrackLoaded,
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
    sfxBark,
    sfxKartCoin,
    sfxKartBoost,
    sfxKartHit,
    setupVoiceBar,
    stopVoice
  };
})();
