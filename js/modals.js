/* ==========================================================================
   МОДАЛКИ: БАННЕР ГЛАВЫ, КАЛЕНДАРЬ МЕСЯЦА С МИНИ-ПАРОЙ И ПОЛАРОИД-ПРОСМОТР
   ========================================================================== */

window.ModalsUI = (function () {
  const MONTH_GENITIVE = [
    "января", "февраля", "марта", "апреля", "мая", "июня",
    "июля", "августа", "сентября", "октября", "ноября", "декабря"
  ];
  const WEEKDAYS_FULL = ["вс", "пн", "вт", "ср", "чт", "пт", "сб"];

  let currentMonthIdx = 0;
  let currentMonthMemories = []; // ВСЕ воспоминания месяца подряд (хронологически)
  let currentMemIdx = 0;
  let standaloneMode = false;
  let onStateUpdate = () => {};
  let getViewedSet = () => new Set();
  let markMemoryViewed = () => {};

  // Определяем тип медиа (учитываем явный type + расширение файла на случай опечатки/пропуска)
  function inferMediaType(item) {
    if (!item) return "placeholder";
    const t = String(item.type || "").toLowerCase().trim();
    if (t === "placeholder") return "placeholder";
    if (!item.src) return "placeholder";
    if (t === "photo" || t === "image") return "photo";
    if (t === "video") return "video";
    if (t === "audio" || t === "voice") return "audio";
    const clean = String(item.src).split("?")[0].split("#")[0].toLowerCase();
    if (/\.(mp4|webm|mov|m4v|ogv)$/.test(clean)) return "video";
    if (/\.(mp3|wav|ogg|m4a|aac|flac|opus)$/.test(clean)) return "audio";
    return "photo";
  }

  function getMemoryThumbSrc(item, season) {
    const type = inferMediaType(item);
    if (type === "photo") return item.thumb || item.src;
    if (type === "video" && (item.poster || item.thumb)) return item.poster || item.thumb;
    if (type === "audio" && (item.cover || item.poster || item.thumb)) return item.cover || item.poster || item.thumb;
    const defaultArt = type === "audio" ? "voice" : (type === "video" ? "video" : "cocoa");
    return window.PixelSprites.getPlaceholderDataUrl(item.art || defaultArt, season);
  }

  // Мини-спрайты пары, которые «ходят» по календарю!
  function drawMiniCouple() {
    const canvas = document.getElementById("calendar-couple-canvas");
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.imageSmoothingEnabled = false;
    const him = window.PixelSprites.getCharacterSprite("him", "down", 0);
    const her = window.PixelSprites.getCharacterSprite("her", "down", 0);
    ctx.drawImage(him, 1, 2, 20, 30);
    ctx.drawImage(her, 22, 2, 20, 30);
  }

  function moveMiniCoupleToCell(cellEl) {
    const sprite = document.getElementById("calendar-couple-canvas");
    const gridWrap = document.querySelector(".calendar-grid-wrap");
    if (!sprite || !cellEl || !gridWrap) return;
    const cellRect = cellEl.getBoundingClientRect();
    const wrapRect = gridWrap.getBoundingClientRect();
    const left = cellRect.left - wrapRect.left + cellRect.width * 0.5 - 22;
    const top = cellRect.top - wrapRect.top + cellRect.height * 0.5 - 18;
    sprite.style.transform = `translate(${Math.round(left)}px, ${Math.round(top)}px)`;
    sprite.style.opacity = "1";
  }

  function init(opts) {
    onStateUpdate = opts.onStateUpdate || (() => {});
    getViewedSet = opts.getViewedSet || (() => new Set());
    markMemoryViewed = opts.markMemoryViewed || (() => {});

    drawMiniCouple();

    // Закрытие календаря
    const closeCalendar = () => {
      window.SoundEngine.sfxClick();
      window.SoundEngine.stopVoice();
      document.getElementById("calendar-modal").classList.add("hidden");
      onStateUpdate();
    };
    document.getElementById("cal-close-x").addEventListener("click", closeCalendar);
    document.getElementById("cal-back-map-btn").addEventListener("click", closeCalendar);
    document.getElementById("cal-watch-all-btn").addEventListener("click", () => {
      if (currentMonthMemories.length === 0) return;
      window.SoundEngine.sfxPolaroid();
      openMonthPolaroidAt(currentMonthIdx, 0);
    });
    document.getElementById("calendar-modal").addEventListener("click", (e) => {
      if (e.target.id === "calendar-modal") closeCalendar();
    });

    // Закрытие и листание полароида
    document.getElementById("mem-close-btn").addEventListener("click", closePolaroid);
    document.getElementById("memory-modal").addEventListener("click", (e) => {
      if (e.target.id === "memory-modal") closePolaroid();
    });
    document.getElementById("mem-prev-btn").addEventListener("click", () => stepPolaroid(-1));
    document.getElementById("mem-next-btn").addEventListener("click", () => stepPolaroid(1));

    // Свайп на телефоне внутри полароида
    let touchStartX = 0;
    const card = document.getElementById("polaroid-card");
    card.addEventListener("touchstart", (e) => {
      touchStartX = e.changedTouches[0].clientX;
    }, { passive: true });
    card.addEventListener("touchend", (e) => {
      const dx = e.changedTouches[0].clientX - touchStartX;
      if (Math.abs(dx) > 45) {
        stepPolaroid(dx < 0 ? 1 : -1);
      }
    }, { passive: true });

    // Клавиатура в модалках
    window.addEventListener("keydown", (e) => {
      const memOpen = !document.getElementById("memory-modal").classList.contains("hidden");
      const calOpen = !document.getElementById("calendar-modal").classList.contains("hidden");
      if (memOpen) {
        if (e.key === "Escape") closePolaroid();
        if (e.key === "ArrowLeft") stepPolaroid(-1);
        if (e.key === "ArrowRight") stepPolaroid(1);
      } else if (calOpen && e.key === "Escape") {
        closeCalendar();
      }
    });
  }

  // Показ баннера «ГЛАВА N — МЕСЯЦ» и затем открытие календаря
  function openMonth(monthIndex) {
    currentMonthIdx = monthIndex;
    const cfg = window.GAME_CONFIG;
    const month = cfg.months[monthIndex];
    if (!month) return;

    window.SoundEngine.sfxChest();

    const banner = document.getElementById("chapter-banner");
    document.getElementById("banner-chapter-num").textContent = `ГЛАВА ${monthIndex + 1}`;
    document.getElementById("banner-month-name").textContent = month.name;
    const bannerSub = document.getElementById("banner-month-sub");
    bannerSub.textContent = month.subtitle || "";
    bannerSub.classList.toggle("hidden", !month.subtitle);

    banner.classList.remove("hidden");
    banner.classList.add("show");

    setTimeout(() => {
      banner.classList.remove("show");
      banner.classList.add("hidden");
      renderCalendar(monthIndex);
      document.getElementById("calendar-modal").classList.remove("hidden");
    }, 1150);
  }

  function renderCalendar(monthIndex) {
    const cfg = window.GAME_CONFIG;
    const month = cfg.months[monthIndex];
    const year = cfg.year || 2026;
    const viewed = getViewedSet();

    document.getElementById("cal-month-name").textContent = month.name;
    document.getElementById("cal-year").textContent = String(year);
    const calSub = document.getElementById("cal-month-sub");
    calSub.textContent = month.subtitle || "";
    calSub.classList.toggle("hidden", !month.subtitle);

    // Голосовое сообщение месяца (если указано в data.js)
    window.SoundEngine.setupVoiceBar(
      document.getElementById("cal-voice-bar"),
      document.getElementById("cal-voice-play"),
      document.getElementById("cal-voice-wave"),
      document.getElementById("cal-voice-time"),
      month.voice
    );

    // Группируем воспоминания по дням и строим общий хронологический список месяца
    const firstDay = new Date(year, monthIndex, 1);
    const startOffset = (firstDay.getDay() + 6) % 7; // ПН = 0 .. ВС = 6
    const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
    const rawMemories = Array.isArray(month.memories) ? month.memories : [];

    const enriched = rawMemories.map((m, idx) => ({
      ...m,
      day: Math.max(1, Math.min(daysInMonth, parseInt(m.day, 10) || 1)),
      _origIdx: idx,
      _key: `${monthIndex}_${idx}`
    }));

    // Сортируем по числу месяца, чтобы можно было удобно листать весь месяц подряд!
    enriched.sort((a, b) => a.day - b.day || a._origIdx - b._origIdx);
    currentMonthMemories = enriched;

    const byDay = {};
    enriched.forEach((item, flatIdx) => {
      if (!byDay[item.day]) byDay[item.day] = [];
      byDay[item.day].push({ ...item, _flatIdx: flatIdx });
    });

    // Обработка месяца без фотографий (memories: [])
    const emptyNoteEl = document.getElementById("cal-empty-note");
    const watchAllBtn = document.getElementById("cal-watch-all-btn");
    if (enriched.length === 0) {
      emptyNoteEl.textContent =
        month.emptyNote ||
        cfg.defaultEmptyMonthNote ||
        "В этом месяце мы так наслаждались моментом, что даже забыли достать камеру ♥";
      emptyNoteEl.classList.remove("hidden");
      watchAllBtn.classList.add("hidden");
    } else {
      emptyNoteEl.classList.add("hidden");
      watchAllBtn.classList.remove("hidden");
    }

    const grid = document.getElementById("calendar-grid");
    grid.innerHTML = "";

    for (let i = 0; i < startOffset; i++) {
      const empty = document.createElement("div");
      empty.className = "cal-cell cal-cell-empty";
      grid.appendChild(empty);
    }

    let firstMemCell = null;
    let totalViewed = 0;
    enriched.forEach((it) => {
      if (viewed.has(it._key)) totalViewed++;
    });

    for (let day = 1; day <= daysInMonth; day++) {
      const cell = document.createElement("button");
      cell.type = "button";
      cell.className = "cal-cell";
      const list = byDay[day];

      const numSpan = document.createElement("span");
      numSpan.className = "cal-day-num";
      numSpan.textContent = String(day);
      cell.appendChild(numSpan);

      if (list && list.length > 0) {
        cell.classList.add("has-memory");
        const allSeen = list.every((it) => viewed.has(it._key));
        if (allSeen) cell.classList.add("memory-seen");

        // Мини-превью фотки/видео/аудио прямо внутри ячейки календаря
        const firstMem = list[0];
        const thumbSrc = getMemoryThumbSrc(firstMem, month.season);
        const thumbImg = document.createElement("img");
        thumbImg.src = thumbSrc;
        thumbImg.alt = "";
        thumbImg.decoding = "async";
        thumbImg.className = "cal-day-thumb";
        cell.appendChild(thumbImg);

        const badge = document.createElement("span");
        badge.className = "cal-day-badge";
        const hasVideo = list.some((x) => inferMediaType(x) === "video");
        const hasAudio = list.some((x) => inferMediaType(x) === "audio");
        badge.textContent = allSeen ? "✓" : (hasVideo ? "▶" : (hasAudio ? "♪" : "♥"));
        cell.appendChild(badge);

        if (list.length > 1) {
          const cnt = document.createElement("span");
          cnt.className = "cal-day-count";
          cnt.textContent = `+${list.length}`;
          cell.appendChild(cnt);
        }

        if (!firstMemCell) firstMemCell = cell;

        cell.addEventListener("click", () => {
          moveMiniCoupleToCell(cell);
          window.SoundEngine.sfxPolaroid();
          const startFlatIdx = list[0]._flatIdx;
          setTimeout(() => {
            openMonthPolaroidAt(monthIndex, startFlatIdx);
          }, 180);
        });
      } else {
        cell.disabled = true;
      }

      grid.appendChild(cell);
    }

    document.getElementById("cal-stats").textContent =
      enriched.length === 0
        ? "Глава без фотографий — уже отмечена как просмотренная ✓"
        : `нажми на день или «Листать всё» · просмотрено ${totalViewed} из ${enriched.length}`;

    requestAnimationFrame(() => {
      if (firstMemCell) {
        moveMiniCoupleToCell(firstMemCell);
      } else {
        const sprite = document.getElementById("calendar-couple-canvas");
        if (sprite) sprite.style.opacity = "0";
      }
    });
  }

  function openMonthPolaroidAt(monthIndex, flatIdx) {
    standaloneMode = false;
    currentMonthIdx = monthIndex;
    currentMemIdx = Math.max(0, Math.min(currentMonthMemories.length - 1, flatIdx));
    renderPolaroid();
    document.getElementById("memory-modal").classList.remove("hidden");
  }

  function openStandaloneMedia({ type, src, caption = "", dateLabel = "" }) {
    if (!src) return;
    standaloneMode = true;
    const item = { type, src, caption, dateLabel, _standalone: true };
    renderPolaroidItem(item);
    document.getElementById("memory-modal").classList.remove("hidden");
  }

  function renderPolaroid() {
    const item = currentMonthMemories[currentMemIdx];
    if (!item) return;
    markMemoryViewed(item._key);
    renderPolaroidItem(item);
  }

  function renderPolaroidItem(item) {
    const cfg = window.GAME_CONFIG;
    const month = cfg.months[currentMonthIdx];
    if (!item) return;

    stopModalMedia();
    const mediaWrap = document.getElementById("polaroid-media-wrap");
    mediaWrap.innerHTML = "";
    const textWrap = document.querySelector(".polaroid-text-wrap");
    const oldVoice = textWrap && textWrap.querySelector(".polaroid-voice-wrap");
    if (oldVoice) oldVoice.remove();

    const mediaType = inferMediaType(item);

    const showLoadError = (hint) => {
      const err = document.createElement("div");
      err.className = "polaroid-media-error";
      err.textContent = hint;
      mediaWrap.innerHTML = "";
      mediaWrap.appendChild(err);
    };

    if (mediaType === "video") {
      const loadingEl = document.createElement("div");
      loadingEl.className = "polaroid-video-loading";
      loadingEl.textContent = "загружаем видео... ⏳";
      const hideLoading = () => {
        if (loadingEl && loadingEl.parentNode) loadingEl.parentNode.removeChild(loadingEl);
      };

      const video = document.createElement("video");
      video.src = (window.MediaCache && window.MediaCache.getVideoSrc)
        ? window.MediaCache.getVideoSrc(item.src)
        : item.src;
      if (item.poster || item.thumb) video.poster = item.poster || item.thumb;
      video.controls = true;
      video.playsInline = true;
      video.setAttribute("playsinline", "");
      video.setAttribute("webkit-playsinline", "");
      video.preload = "auto";
      video.className = "polaroid-media polaroid-media-video";
      video.addEventListener("loadeddata", hideLoading);
      video.addEventListener("canplay", hideLoading);
      video.addEventListener("playing", hideLoading);
      video.addEventListener("play", () => {
        hideLoading();
        window.SoundEngine.setMediaPlaying(true);
      });
      video.addEventListener("pause", () => window.SoundEngine.setMediaPlaying(false));
      video.addEventListener("ended", () => window.SoundEngine.setMediaPlaying(false));
      video.addEventListener("error", () => {
        hideLoading();
        window.SoundEngine.setMediaPlaying(false);
        showLoadError(`Не удалось открыть видео:\n${item.src}\nПроверь интернет и формат .mp4`);
      });
      mediaWrap.appendChild(video);
      mediaWrap.appendChild(loadingEl);
      try { video.load(); } catch (_) {}
      video.play().catch(() => {});
    } else if (mediaType === "audio") {
      const audioCard = document.createElement("div");
      audioCard.className = "polaroid-audio-card";

      if (item.cover || item.poster || item.thumb) {
        const cover = document.createElement("img");
        cover.src = item.cover || item.poster || item.thumb;
        cover.alt = item.caption || "Аудиозапись";
        cover.className = "polaroid-audio-cover";
        audioCard.appendChild(cover);
      } else {
        const icon = document.createElement("div");
        icon.className = "polaroid-audio-icon";
        icon.textContent = "🎤";
        audioCard.appendChild(icon);

        const title = document.createElement("div");
        title.className = "polaroid-audio-label";
        title.textContent = item.audioTitle || "АУДИОЗАПИСЬ";
        audioCard.appendChild(title);
      }

      const bar = document.createElement("div");
      bar.className = "voice-bar polaroid-audio-bar";
      const playBtn = document.createElement("button");
      playBtn.type = "button";
      playBtn.className = "voice-play-btn";
      playBtn.setAttribute("aria-label", "Воспроизвести аудиозапись");
      playBtn.textContent = "▶";
      const wave = document.createElement("div");
      wave.className = "voice-waveform";
      const timeEl = document.createElement("span");
      timeEl.className = "voice-time";
      timeEl.textContent = "0:00";
      bar.append(playBtn, wave, timeEl);
      audioCard.appendChild(bar);
      mediaWrap.appendChild(audioCard);

      window.SoundEngine.setupVoiceBar(bar, playBtn, wave, timeEl, item.src);
    } else {
      const img = document.createElement("img");
      img.className = "polaroid-media";
      img.alt = item.caption || month.name;
      if (mediaType === "photo") {
        img.src = item.src;
        img.addEventListener("error", () => {
          showLoadError(`Не удалось открыть фото:\n${item.src}\nПроверь имя файла в assets/photos/`);
        });
      } else {
        img.src = window.PixelSprites.getPlaceholderDataUrl(item.art || "cocoa", month.season);
      }
      mediaWrap.appendChild(img);
    }

    // Необязательная аудио-заметка к фото или видео (voice / audio поле в data.js)
    const attachedVoice = mediaType !== "audio" ? (item.voice || item.audio || null) : null;
    if (attachedVoice && textWrap) {
      const voiceWrap = document.createElement("div");
      voiceWrap.className = "voice-bar polaroid-voice-wrap";
      const playBtn = document.createElement("button");
      playBtn.type = "button";
      playBtn.className = "voice-play-btn";
      playBtn.setAttribute("aria-label", "Воспроизвести голосовое");
      playBtn.textContent = "▶";
      const label = document.createElement("span");
      label.className = "voice-label";
      label.textContent = "🎤 ГОЛОС";
      const wave = document.createElement("div");
      wave.className = "voice-waveform";
      const timeEl = document.createElement("span");
      timeEl.className = "voice-time";
      timeEl.textContent = "0:00";
      voiceWrap.append(playBtn, label, wave, timeEl);
      textWrap.insertBefore(voiceWrap, textWrap.querySelector(".polaroid-meta"));
      window.SoundEngine.setupVoiceBar(voiceWrap, playBtn, wave, timeEl, attachedVoice);
    }

    document.getElementById("polaroid-caption").textContent = item.caption || "";
    const prevBtn = document.getElementById("mem-prev-btn");
    const nextBtn = document.getElementById("mem-next-btn");
    const hint = document.getElementById("polaroid-more-hint");

    if (item._standalone) {
      document.getElementById("polaroid-date").textContent = item.dateLabel || "";
      document.getElementById("polaroid-counter").textContent = "";
      prevBtn.classList.add("hidden");
      nextBtn.classList.add("hidden");
      hint.classList.add("hidden");
    } else {
      const dt = new Date(cfg.year || 2026, currentMonthIdx, item.day);
      const dow = WEEKDAYS_FULL[dt.getDay()];
      document.getElementById("polaroid-date").textContent =
        `${item.day} ${MONTH_GENITIVE[currentMonthIdx]}, ${dow}`;

      const total = currentMonthMemories.length;
      document.getElementById("polaroid-counter").textContent =
        total > 1 ? `${currentMemIdx + 1} / ${total}` : "";

      prevBtn.classList.toggle("hidden", total <= 1 || currentMemIdx === 0);
      nextBtn.classList.toggle("hidden", total <= 1 || currentMemIdx >= total - 1);

      if (total > 1 && currentMemIdx < total - 1) {
        const rem = total - 1 - currentMemIdx;
        const word = window.pluralRu(rem, "воспоминание", "воспоминания", "воспоминаний");
        hint.textContent = `дальше ещё ${rem} ${word} за ${month.name.toLowerCase()} — листай ▶`;
        hint.classList.remove("hidden");
      } else if (total > 1 && currentMemIdx === total - 1) {
        hint.textContent = `это последнее воспоминание за ${month.name.toLowerCase()} ♥`;
        hint.classList.remove("hidden");
      } else {
        hint.classList.add("hidden");
      }
    }

    const card = document.getElementById("polaroid-card");
    const angle = ((currentMemIdx % 2 === 0 ? -1 : 1) * 0.8).toFixed(1);
    card.style.setProperty("--card-rot", `${angle}deg`);
  }

  function stepPolaroid(delta) {
    if (standaloneMode) return;
    const next = currentMemIdx + delta;
    if (next < 0 || next >= currentMonthMemories.length) return;
    stopModalMedia();
    currentMemIdx = next;
    window.SoundEngine.sfxPolaroid();
    renderPolaroid();
  }

  function stopModalMedia() {
    const vid = document.querySelector("#polaroid-media-wrap video");
    if (vid) {
      vid.pause();
      vid.removeAttribute("src");
      vid.load();
    }
    window.SoundEngine.stopVoice();
    window.SoundEngine.setMediaPlaying(false);
  }

  function closePolaroid() {
    stopModalMedia();
    window.SoundEngine.sfxClick();
    document.getElementById("memory-modal").classList.add("hidden");
    if (!standaloneMode) {
      renderCalendar(currentMonthIdx);
      onStateUpdate();
    }
    standaloneMode = false;
  }

  // Информационная модалка (таймер до Нового года / подсказка по управлению)
  let countdownTimer = null;

  function showInfoModal({ title, text, handwritten = false, unlockDate = null, buttons = null }) {
    clearInterval(countdownTimer);
    document.getElementById("info-title").textContent = title;
    const textEl = document.getElementById("info-text");
    textEl.textContent = text;
    textEl.classList.toggle("info-text-hand", !!handwritten);

    const cdEl = document.getElementById("info-countdown");
    if (unlockDate) {
      cdEl.classList.remove("hidden");
      const updateCd = () => {
        const diff = Math.max(0, new Date(unlockDate).getTime() - Date.now());
        const d = Math.floor(diff / 86400000);
        const h = Math.floor((diff % 86400000) / 3600000);
        const m = Math.floor((diff % 3600000) / 60000);
        const s = Math.floor((diff % 60000) / 1000);
        const pad = (n) => (n < 10 ? "0" + n : String(n));
        cdEl.textContent = `${d} ДН  ${pad(h)}:${pad(m)}:${pad(s)}`;
      };
      updateCd();
      countdownTimer = setInterval(updateCd, 1000);
    } else {
      cdEl.classList.add("hidden");
    }

    const actions = document.getElementById("info-actions");
    actions.innerHTML = "";
    const btns = buttons || [{ label: "ПОНЯТНО", cls: "pixel-btn-yellow", onClick: closeInfoModal }];
    btns.forEach((b) => {
      const btn = document.createElement("button");
      btn.className = `pixel-btn ${b.cls || "pixel-btn-yellow"}`;
      btn.textContent = b.label;
      btn.addEventListener("click", () => {
        window.SoundEngine.sfxClick();
        if (b.onClick) b.onClick();
      });
      actions.appendChild(btn);
    });

    document.getElementById("info-modal").classList.remove("hidden");
  }

  function closeInfoModal() {
    clearInterval(countdownTimer);
    document.getElementById("info-modal").classList.add("hidden");
  }

  return {
    init,
    openMonth,
    openStandaloneMedia,
    showInfoModal,
    closeInfoModal
  };
})();
