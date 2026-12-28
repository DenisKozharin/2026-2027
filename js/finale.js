/* ==========================================================================
   ЭФФЕКТНЫЙ ФИНАЛ (4 АКТА) + ГЕНЕРАТОР ВИДЕО / ОТКРЫТКИ ДЛЯ СТОРИС (9:16)
   Акт 1: Кинематографичный сумеречный пролёт по карте с кометой, искрами,
          пружинящими полароидами и салютом на финальной площади
   Акт 2: Сияющее сердце из всех воспоминаний + статистика года
   Акт 3: Эффектный конверт с сургучной печатью ♥ -> раскрытие -> письмо
   Акт 4: Кинотитры + создание ролика/открытки 9:16 для сторис
   ========================================================================== */

window.FinaleEngine = (function () {
  let active = false;
  let actIndex = 0;
  let rafId = null;
  let letterBgRaf = null;
  let letterTimer = null;
  let creditsTimer = null;
  let onExitToMap = () => {};

  const ACTS = [
    "finale-act-flyover",
    "finale-act-heart",
    "finale-act-letter",
    "finale-act-credits"
  ];

  function getMemoryVisualSrc(mem, season, preferThumb = false) {
    if (!mem) return null;
    if (mem.type === "photo" && mem.src) return preferThumb && mem.thumb ? mem.thumb : mem.src;
    if (mem.type === "video" && (mem.poster || mem.thumb)) return mem.poster || mem.thumb;
    if ((mem.type === "audio" || mem.type === "voice") && (mem.cover || mem.poster || mem.thumb)) {
      return mem.cover || mem.poster || mem.thumb;
    }
    return null;
  }

  function getMonthVisualSrc(month, preferThumb = false) {
    const list = (month && month.memories) || [];
    for (const mem of list) {
      const s = getMemoryVisualSrc(mem, month.season, preferThumb);
      if (s) return s;
    }
    const first = list[0];
    const defArt = first && (first.type === "audio" || first.type === "voice")
      ? "voice"
      : (first && first.type === "video" ? "video" : "hearts");
    return window.PixelSprites.getPlaceholderDataUrl((first && first.art) || defArt, (month && month.season) || "winter");
  }

  function countAllMemories() {
    const cfg = window.GAME_CONFIG;
    return cfg.months.reduce((sum, m) => sum + ((m.memories && m.memories.length) || 0), 0);
  }

  function collectAllMemoryImages(preferThumb = false) {
    const cfg = window.GAME_CONFIG;
    const list = [];
    cfg.months.forEach((m) => {
      const fallback = getMonthVisualSrc(m, preferThumb);
      (m.memories || []).forEach((mem) => {
        const direct = getMemoryVisualSrc(mem, m.season, preferThumb);
        if (direct) {
          list.push({ src: direct, monthName: m.name, caption: mem.caption, season: m.season });
        } else if (fallback && !fallback.startsWith("data:")) {
          // Видео/аудио без обложки: пропускаем в общем коллаже, чтобы не дублировать заглушки
        }
      });
    });
    // Если вдруг вообще нет ни одного реального фото — вернём заглушки
    if (list.length === 0) {
      cfg.months.forEach((m) => {
        (m.memories || []).forEach((mem) => {
          list.push({
            src: window.PixelSprites.getPlaceholderDataUrl(mem.art || "hearts", m.season),
            monthName: m.name,
            caption: mem.caption,
            season: m.season
          });
        });
      });
    }
    return list;
  }

  // Вспомогательная отрисовка фото с аккуратным cover-кропом (без растяжения!)
  function drawImageCover(ctx, img, x, y, w, h) {
    const iw = img.naturalWidth || img.width;
    const ih = img.naturalHeight || img.height;
    if (!iw || !ih) return;
    const ir = iw / ih;
    const r = w / h;
    let sx = 0, sy = 0, sw = iw, sh = ih;
    if (ir > r) {
      sw = ih * r;
      sx = (iw - sw) * 0.5;
    } else {
      sh = iw / r;
      sy = (ih - sh) * 0.5;
    }
    ctx.drawImage(img, sx, sy, sw, sh, x, y, w, h);
  }

  function init(opts) {
    onExitToMap = (opts && opts.onExitToMap) || (() => {});

    document.querySelectorAll("[data-finale-next]").forEach((btn) => {
      btn.addEventListener("click", () => {
        window.SoundEngine.sfxClick();
        nextAct();
      });
    });

    document.getElementById("replay-finale-btn").addEventListener("click", () => {
      window.SoundEngine.sfxClick();
      start();
    });

    document.getElementById("back-to-map-finale-btn").addEventListener("click", () => {
      window.SoundEngine.sfxClick();
      stop();
      onExitToMap();
    });

    document.getElementById("credits-skip-btn").addEventListener("click", () => {
      window.SoundEngine.sfxClick();
      skipCredits();
    });

    document.getElementById("open-stories-btn").addEventListener("click", () => {
      window.SoundEngine.sfxClick();
      openStoriesGenerator();
    });
    document.getElementById("stories-close-btn").addEventListener("click", closeStoriesGenerator);
    document.getElementById("stories-png-btn").addEventListener("click", downloadStoriesPng);
    document.getElementById("stories-record-btn").addEventListener("click", recordStoriesVideo);
  }

  function start() {
    active = true;
    actIndex = 0;
    window.SoundEngine.sfxGift();
    document.getElementById("game-screen").classList.remove("active");
    document.getElementById("finale-screen").classList.add("active");
    showAct(0);
  }

  function stop() {
    active = false;
    cancelAnimationFrame(rafId);
    cancelAnimationFrame(letterBgRaf);
    clearInterval(letterTimer);
    clearTimeout(creditsTimer);
    window.SoundEngine.stopVoice();
    document.getElementById("finale-screen").classList.remove("active");
    document.getElementById("game-screen").classList.add("active");
  }

  function nextAct() {
    if (actIndex < ACTS.length - 1) {
      showAct(actIndex + 1);
    }
  }

  function showAct(idx) {
    cancelAnimationFrame(rafId);
    cancelAnimationFrame(letterBgRaf);
    clearInterval(letterTimer);
    clearTimeout(creditsTimer);
    window.SoundEngine.stopVoice();
    actIndex = idx;

    ACTS.forEach((id, i) => {
      document.getElementById(id).classList.toggle("hidden", i !== idx);
    });

    if (idx === 0) runAct1Flyover();
    else if (idx === 1) runAct2HeartCollage();
    else if (idx === 2) runAct3EnvelopeAndLetter();
    else if (idx === 3) runAct4Credits();
  }

  /* ------------------------------------------------------------------------
     АКТ 1: КИНЕМАТОГРАФИЧНЫЙ ПРОЛЁТ ПО КАРТЕ С КОМЕТОЙ, ИСКРАМИ И САЛЮТОМ
     ------------------------------------------------------------------------ */
  function runAct1Flyover() {
    const cfg = window.GAME_CONFIG;
    document.getElementById("flyover-title").textContent =
      `Весь наш ${cfg.year || 2026} — на одной карте`;
    const seasonPill = document.getElementById("flyover-season-pill");

    const canvas = document.getElementById("flyover-canvas");
    const ctx = canvas.getContext("2d");
    const chests = window.WorldEngine.getChests();

    const thumbs = cfg.months.map((m) => {
      const img = new Image();
      img.src = getMonthVisualSrc(m, true);
      return img;
    });

    // Искры кометы и финальный салют
    const cometSparks = [];
    const fireworks = [];
    let fireworksSpawned = false;
    const poppedAt = new Array(chests.length).fill(-1);

    const startTime = performance.now();
    const duration = 13200; // 13.2 сек — красиво и не спеша!
    let prevNow = startTime;

    function getSeasonLabel(x) {
      if (x < 1180) return "❄️ ЗИМА";
      if (x < 2360) return "🌸 ВЕСНА";
      if (x < 3540) return "☀️ ЛЕТО";
      if (x < 4620) return "🍂 ОСЕНЬ";
      return "🎄 НОВЫЙ ГОД";
    }

    function easeOutBack(x) {
      const c1 = 1.70158;
      const c3 = c1 + 1;
      return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
    }

    function frame(now) {
      if (!active || actIndex !== 0) return;
      const dt = Math.min(0.05, (now - prevNow) / 1000);
      prevNow = now;

      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      if (canvas.width !== Math.round(vw * dpr) || canvas.height !== Math.round(vh * dpr)) {
        canvas.width = Math.round(vw * dpr);
        canvas.height = Math.round(vh * dpr);
      }

      const elapsed = now - startTime;
      const t = Math.min(1, elapsed / duration);
      // Кинематографичный S-образный разгон и плавная остановка на площади
      const ease = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;

      // Лёгкий динамический зум (приближается к финальной площади!)
      const baseZoom = vw < 640 ? 0.56 : 0.72;
      const zoom = baseZoom + (t > 0.85 ? ((t - 0.85) / 0.15) * 0.16 : 0);
      const visW = vw / zoom;
      const visH = vh / zoom;

      const cometX = 260 + ease * (window.WorldEngine.FINALE_PLAZA.x - 260);
      const cometY = window.WorldEngine.roadY(cometX);

      if (seasonPill) seasonPill.textContent = getSeasonLabel(cometX);

      // Засекаем момент появления каждого полароида
      chests.forEach((ch, idx) => {
        if (poppedAt[idx] < 0 && cometX >= ch.x - 70) {
          poppedAt[idx] = now;
        }
      });

      // Рождаем золотые звёздные искры из хвоста кометы (с лимитом для плавности!)
      if (t < 0.99) {
        for (let k = 0; k < 2; k++) {
          if (cometSparks.length > 90) cometSparks.shift();
          cometSparks.push({
            x: cometX + (Math.random() - 0.5) * 18,
            y: cometY + (Math.random() - 0.5) * 18,
            vx: -40 - Math.random() * 60,
            vy: (Math.random() - 0.5) * 55,
            size: 3 + Math.random() * 4,
            color: k === 0 ? "#ffffff" : (k === 1 ? "#ffd43b" : "#ff8fab"),
            life: 0.75 + Math.random() * 0.5,
            maxLife: 1.25
          });
        }
      }

      // Финальный салют при прилёте на площадь!
      if (t >= 0.97 && !fireworksSpawned) {
        fireworksSpawned = true;
        window.SoundEngine.sfxGift();
        const cols = ["#ffd43b", "#ff4d6d", "#74c0fc", "#69db7c", "#ffffff"];
        for (let i = 0; i < 65; i++) {
          const ang = (i / 65) * Math.PI * 2 + Math.random() * 0.2;
          const spd = 60 + Math.random() * 210;
          fireworks.push({
            x: window.WorldEngine.FINALE_PLAZA.x + 20,
            y: window.WorldEngine.FINALE_PLAZA.y - 35,
            vx: Math.cos(ang) * spd,
            vy: Math.sin(ang) * spd - 40,
            color: cols[i % cols.length],
            size: 5 + (i % 4),
            life: 1.4 + Math.random() * 0.5,
            maxLife: 1.9
          });
        }
      }

      for (let i = cometSparks.length - 1; i >= 0; i--) {
        const s = cometSparks[i];
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        s.life -= dt;
        if (s.life <= 0) cometSparks.splice(i, 1);
      }
      for (let i = fireworks.length - 1; i >= 0; i--) {
        const f = fireworks[i];
        f.x += f.vx * dt;
        f.y += f.vy * dt;
        f.vy += 90 * dt;
        f.life -= dt;
        if (f.life <= 0) fireworks.splice(i, 1);
      }

      const camX = Math.max(0, Math.min(window.WorldEngine.WORLD_W - visW, cometX - visW * 0.5));
      const camY = Math.max(0, Math.min(window.WorldEngine.WORLD_H - visH, cometY - visH * 0.5));

      ctx.save();
      ctx.scale(dpr, dpr);

      // Рисуем мир в красивых золотых сумерках (nightMix: 0.44), без снега/пыльцы/листьев!
      window.WorldEngine.drawWorld(ctx, vw, vh, now * 0.001, { x: camX, y: camY, zoom }, {
        hideCharacters: true,
        hideParticles: true,
        flyover: true,
        nightMix: 0.44
      });

      // Слой кометы, искр и вылетающих полароидов
      ctx.save();
      ctx.scale(zoom, zoom);
      ctx.translate(-camX, -camY);

      // Светящийся золотой шлейф по всей пройденной дороге
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.beginPath();
      for (let x = 260; x <= cometX; x += 20) {
        const y = window.WorldEngine.roadY(x);
        if (x === 260) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.strokeStyle = "rgba(255, 196, 40, 0.32)";
      ctx.lineWidth = 34;
      ctx.stroke();

      ctx.strokeStyle = "rgba(255, 224, 102, 0.72)";
      ctx.lineWidth = 14;
      ctx.stroke();

      ctx.strokeStyle = "#fffbe6";
      ctx.lineWidth = 5;
      ctx.stroke();

      // Искры кометы
      for (const s of cometSparks) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, s.life / s.maxLife);
        ctx.fillStyle = s.color;
        ctx.fillRect(Math.round(s.x), Math.round(s.y), s.size, s.size);
        ctx.restore();
      }

      // Голова кометы
      const headGlow = ctx.createRadialGradient(cometX, cometY, 4, cometX, cometY, 75);
      headGlow.addColorStop(0, "rgba(255, 255, 240, 1)");
      headGlow.addColorStop(0.35, "rgba(255, 212, 59, 0.85)");
      headGlow.addColorStop(1, "rgba(255, 212, 59, 0)");
      ctx.fillStyle = headGlow;
      ctx.beginPath();
      ctx.arc(cometX, cometY, 75, 0, Math.PI * 2);
      ctx.fill();

      // Качественные пружинящие полароиды над каждым пройденным месяцем!
      chests.forEach((ch, idx) => {
        if (poppedAt[idx] < 0) return;
        const age = (now - poppedAt[idx]) / 520;
        const fadeDist = Math.abs(cometX - ch.x);
        if (fadeDist > 920) return;

        const scale = age < 1 ? Math.max(0.01, easeOutBack(age)) : 1;
        const alpha = fadeDist > 680 ? Math.max(0, 1 - (fadeDist - 680) / 240) : 1;
        const rot = idx % 2 === 0 ? -0.07 : 0.07;
        const img = thumbs[idx];

        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.translate(ch.x, ch.y - 132);
        ctx.rotate(rot);
        ctx.scale(scale, scale);

        // Тень полароида
        ctx.fillStyle = "rgba(0, 0, 0, 0.42)";
        ctx.fillRect(-80, -88, 172, 198);

        // Рамка полароида
        ctx.fillStyle = "#fffef8";
        ctx.fillRect(-86, -96, 172, 198);
        ctx.strokeStyle = "#1c1820";
        ctx.lineWidth = 4;
        ctx.strokeRect(-86, -96, 172, 198);

        // Скотч сверху
        ctx.fillStyle = "rgba(246, 224, 145, 0.85)";
        ctx.fillRect(-34, -106, 68, 17);

        // Фото (с правильным cover-кропом!)
        ctx.imageSmoothingEnabled = true;
        if (img.complete && img.naturalWidth > 0) {
          drawImageCover(ctx, img, -72, -82, 144, 140);
        } else {
          ctx.fillStyle = "#2b3a5c";
          ctx.fillRect(-72, -82, 144, 140);
        }
        ctx.strokeStyle = "#1c1820";
        ctx.lineWidth = 2.5;
        ctx.strokeRect(-72, -82, 144, 140);

        // Название месяца
        ctx.fillStyle = "#1c1820";
        ctx.font = "bold 23px 'EpilepsySans', monospace";
        ctx.textAlign = "center";
        ctx.fillText(ch.month.name, 0, 87);

        ctx.restore();
      });

      // Финальный салют на площади
      for (const f of fireworks) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, f.life / f.maxLife);
        ctx.fillStyle = f.color;
        ctx.fillRect(Math.round(f.x), Math.round(f.y), f.size, f.size);
        ctx.restore();
      }

      ctx.restore();

      // Кинематографические чёрные полосы сверху/снизу (letterbox) + золотая вспышка в конце
      const barH = Math.min(54, vh * 0.085);
      ctx.fillStyle = "#060812";
      ctx.fillRect(0, 0, vw, barH);
      ctx.fillRect(0, vh - barH, vw, barH);

      if (elapsed > duration + 550) {
        const flash = Math.min(1, (elapsed - duration - 550) / 650);
        ctx.fillStyle = `rgba(255, 248, 225, ${flash.toFixed(2)})`;
        ctx.fillRect(0, 0, vw, vh);
        if (flash >= 1) {
          if (active && actIndex === 0) nextAct();
          return;
        }
      }

      ctx.restore();
      rafId = requestAnimationFrame(frame);
    }
    rafId = requestAnimationFrame(frame);
  }

  /* ------------------------------------------------------------------------
     АКТ 2: СИЯЮЩЕЕ СЕРДЦЕ ИЗ ПОЛАРОИДОВ + СТАТИСТИКА ГОДА
     ------------------------------------------------------------------------ */
  function runAct2HeartCollage() {
    animateStarfield("heart-stars-canvas", 1);

    const stage = document.getElementById("heart-collage-stage");
    const statsEl = document.getElementById("heart-stats-overlay");
    stage.innerHTML = `<div class="heart-aura-glow"></div>`;
    statsEl.classList.add("hidden");

    const allImages = collectAllMemoryImages(true);
    const totalCount = countAllMemories();
    document.getElementById("stat-memories").textContent = String(totalCount);
    const lbl = document.getElementById("stat-memories-label");
    if (lbl) lbl.textContent = window.pluralRu(totalCount, "воспоминание", "воспоминания", "воспоминаний");
    if (allImages.length === 0) {
      statsEl.classList.remove("hidden");
      return;
    }

    const count = Math.max(24, Math.min(34, totalCount));
    const rect = stage.getBoundingClientRect();
    const cx = rect.width * 0.5;
    const cy = rect.height * 0.46;
    const scale = Math.min(rect.width, rect.height) * 0.0235;
    const cardSize = Math.max(44, Math.min(72, Math.min(rect.width, rect.height) * 0.11));

    for (let i = 0; i < count; i++) {
      const t = (i / count) * Math.PI * 2;
      const hx = 16 * Math.pow(Math.sin(t), 3);
      const hy = -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t));

      const item = allImages[i % allImages.length];
      const tile = document.createElement("div");
      tile.className = "heart-polaroid";
      tile.style.width = cardSize + "px";
      tile.style.height = Math.round(cardSize * 1.15) + "px";

      const tx = cx + hx * scale - cardSize * 0.5;
      const ty = cy + hy * scale - cardSize * 0.55;
      const rot = ((i * 19) % 21) - 10;

      const startX = cx + Math.cos(t) * rect.width * 0.82;
      const startY = cy + Math.sin(t) * rect.height * 0.82;
      tile.style.transform = `translate(${startX}px, ${startY}px) scale(0.3) rotate(${rot * 3}deg)`;
      tile.style.opacity = "0";

      const img = document.createElement("img");
      img.src = item.src;
      img.alt = "";
      img.decoding = "async";
      tile.appendChild(img);
      stage.appendChild(tile);

      setTimeout(() => {
        tile.style.opacity = "1";
        tile.style.transform = `translate(${Math.round(tx)}px, ${Math.round(ty)}px) scale(1) rotate(${rot}deg)`;
      }, 90 + i * 75);
    }

    setTimeout(() => {
      if (active && actIndex === 1) {
        statsEl.classList.remove("hidden");
      }
    }, 90 + count * 75 + 750);
  }

  /* ------------------------------------------------------------------------
     АКТ 3: ЭФФЕКТНЫЙ КОНВЕРТ С СУРГУЧНОЙ ПЕЧАТЬЮ ♥ -> РАСКРЫТИЕ ПИСЬМА
     ------------------------------------------------------------------------ */
  function runAct3EnvelopeAndLetter() {
    const cfg = window.GAME_CONFIG;
    const letter = cfg.letter;

    // Запускаем живой романтичный фон из звёздочек и золотых искорок
    startLetterAmbientBg();

    const envStage = document.getElementById("letter-envelope-stage");
    const envBtn = document.getElementById("wax-envelope-btn");
    const paperWrap = document.getElementById("letter-paper-wrap");
    const bodyEl = document.getElementById("letter-body");
    const sigEl = document.getElementById("letter-signature");

    document.getElementById("envelope-to-label").textContent = `Для ${cfg.herNameGenitive || cfg.herName}`;
    document.getElementById("envelope-from-label").textContent = `от ${cfg.himNameGenitive || cfg.himName} ♥`;
    document.getElementById("letter-heading").textContent = letter.heading || "Моё письмо тебе ♥";

    // Сбрасываем состояние на запечатанный конверт
    envStage.classList.remove("hidden", "opening", "done");
    envBtn.classList.remove("opened");
    paperWrap.classList.add("hidden");
    paperWrap.classList.remove("unfolded");
    bodyEl.textContent = "";
    sigEl.textContent = letter.signature || cfg.himName;
    sigEl.classList.add("hidden");

    window.SoundEngine.setupVoiceBar(
      document.getElementById("letter-voice-bar"),
      document.getElementById("letter-voice-play"),
      document.getElementById("letter-voice-wave"),
      document.getElementById("letter-voice-time"),
      letter.voice
    );

    let opened = false;
    envBtn.onclick = () => {
      if (opened) return;
      opened = true;
      window.SoundEngine.sfxGift();
      envBtn.classList.add("opened");
      envStage.classList.add("opening");
      spawnEnvelopeParticles();

      setTimeout(() => {
        if (!active || actIndex !== 2) return;
        envStage.classList.add("hidden");
        paperWrap.classList.remove("hidden");
        requestAnimationFrame(() => {
          paperWrap.classList.add("unfolded");
        });
        startLetterTyping(letter.paragraphs || []);
      }, 920);
    };
  }

  function startLetterTyping(paragraphs) {
    const paper = document.querySelector(".letter-paper");
    const bodyEl = document.getElementById("letter-body");
    const sigEl = document.getElementById("letter-signature");
    const fullText = paragraphs.join("\n\n");
    let pos = 0;

    const finishInstant = () => {
      clearInterval(letterTimer);
      bodyEl.textContent = fullText;
      sigEl.classList.remove("hidden");
      paper.removeEventListener("click", finishInstant);
    };
    paper.addEventListener("click", finishInstant);

    letterTimer = setInterval(() => {
      if (!active || actIndex !== 2) {
        clearInterval(letterTimer);
        return;
      }
      pos += 2;
      bodyEl.textContent = fullText.slice(0, pos);
      paper.scrollTop = paper.scrollHeight;
      if (pos >= fullText.length) finishInstant();
    }, 26);
  }

  let letterSparks = [];
  function spawnEnvelopeParticles() {
    const cx = window.innerWidth * 0.5;
    const cy = window.innerHeight * 0.48;
    const cols = ["#ff4d6d", "#ffd43b", "#ff8fab", "#fff3bf"];
    for (let i = 0; i < 42; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 60 + Math.random() * 200;
      letterSparks.push({
        x: cx,
        y: cy,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 40,
        color: cols[i % cols.length],
        heart: i % 3 === 0,
        life: 1.4 + Math.random() * 0.8,
        maxLife: 2.2
      });
    }
  }

  function startLetterAmbientBg() {
    const canvas = document.getElementById("letter-bg-canvas");
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    letterSparks = [];
    const motes = Array.from({ length: 48 }, (_, i) => ({
      x: Math.random(),
      y: Math.random(),
      vy: -0.015 - Math.random() * 0.02,
      phase: Math.random() * Math.PI * 2,
      heart: i % 5 === 0
    }));

    let prev = performance.now();
    function frame(now) {
      if (!active || actIndex !== 2) return;
      const dt = Math.min(0.05, (now - prev) / 1000);
      prev = now;
      if (canvas.width !== window.innerWidth || canvas.height !== window.innerHeight) {
        canvas.width = window.innerWidth;
        canvas.height = window.innerHeight;
      }
      const w = canvas.width;
      const h = canvas.height;

      const bg = ctx.createRadialGradient(w * 0.5, h * 0.38, 40, w * 0.5, h * 0.5, Math.max(w, h) * 0.72);
      bg.addColorStop(0, "#241d42");
      bg.addColorStop(1, "#080b18");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);

      const t = now * 0.0015;
      for (const m of motes) {
        m.y += m.vy * dt;
        if (m.y < -0.05) { m.y = 1.05; m.x = Math.random(); }
        const mx = m.x * w + Math.sin(t + m.phase) * 18;
        const my = m.y * h;
        const a = 0.25 + 0.55 * Math.abs(Math.sin(t * 1.6 + m.phase));
        ctx.save();
        ctx.globalAlpha = a;
        if (m.heart) {
          const sp = window.PixelSprites.getHeartSprite("#ff6b8b", 2);
          ctx.drawImage(sp, Math.round(mx), Math.round(my));
        } else {
          ctx.fillStyle = "#ffe066";
          ctx.fillRect(Math.round(mx), Math.round(my), 3, 3);
        }
        ctx.restore();
      }

      for (let i = letterSparks.length - 1; i >= 0; i--) {
        const s = letterSparks[i];
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        s.vy += 80 * dt;
        s.life -= dt;
        if (s.life <= 0) { letterSparks.splice(i, 1); continue; }
        ctx.save();
        ctx.globalAlpha = Math.max(0, s.life / s.maxLife);
        if (s.heart) {
          const sp = window.PixelSprites.getHeartSprite(s.color, 2);
          ctx.drawImage(sp, Math.round(s.x), Math.round(s.y));
        } else {
          ctx.fillStyle = s.color;
          ctx.fillRect(Math.round(s.x), Math.round(s.y), 5, 5);
        }
        ctx.restore();
      }

      letterBgRaf = requestAnimationFrame(frame);
    }
    letterBgRaf = requestAnimationFrame(frame);
  }

  /* ------------------------------------------------------------------------
     АКТ 4: КИНОТИТРЫ
     ------------------------------------------------------------------------ */
  function skipCredits() {
    clearTimeout(creditsTimer);
    const roll = document.getElementById("credits-roll");
    const endActions = document.getElementById("credits-end-actions");
    const skipBtn = document.getElementById("credits-skip-btn");
    if (roll) {
      roll.classList.remove("rolling");
      roll.classList.add("skipped");
    }
    if (skipBtn) skipBtn.classList.add("hidden");
    if (endActions) endActions.classList.remove("hidden");
  }

  function runAct4Credits() {
    animateStarfield("credits-stars-canvas", 3);

    const cfg = window.GAME_CONFIG;
    const roll = document.getElementById("credits-roll");
    const endActions = document.getElementById("credits-end-actions");
    const skipBtn = document.getElementById("credits-skip-btn");
    endActions.classList.add("hidden");
    if (skipBtn) skipBtn.classList.remove("hidden");

    roll.innerHTML = "";
    roll.classList.remove("rolling", "skipped");

    const blocks = (cfg.credits || []).map((c) => {
      const lines = c.role === "В ГЛАВНЫХ РОЛЯХ" ? [cfg.herName, cfg.himName] : c.lines;
      return `
        <div class="credit-block">
          <div class="credit-role">${c.role}</div>
          ${lines.map((l) => `<div class="credit-line">${l}</div>`).join("")}
        </div>
      `;
    });

    roll.innerHTML =
      blocks.join("") +
      `<div class="credit-block credit-final-heart">
         <div class="credit-line">${cfg.herName} ♥ ${cfg.himName}</div>
         <div class="credit-role">${cfg.year} → ${cfg.nextYear}</div>
       </div>`;

    void roll.offsetWidth;
    roll.classList.add("rolling");

    clearTimeout(creditsTimer);
    creditsTimer = setTimeout(() => {
      if (active && actIndex === 3) {
        if (skipBtn) skipBtn.classList.add("hidden");
        endActions.classList.remove("hidden");
      }
    }, 6500);
  }

  function animateStarfield(canvasId, expectedAct) {
    const canvas = document.getElementById(canvasId);
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    const stars = Array.from({ length: 130 }, (_, i) => ({
      x: Math.random(),
      y: Math.random(),
      s: i % 5 === 0 ? 3 : 2,
      gold: i % 7 === 0,
      p: Math.random() * Math.PI * 2
    }));

    function draw(now) {
      if (!active || actIndex !== expectedAct) return;
      if (canvas.width !== window.innerWidth || canvas.height !== window.innerHeight) {
        canvas.width = window.innerWidth;
        canvas.height = window.innerHeight;
      }
      ctx.fillStyle = "#080b18";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      const t = now * 0.002;
      for (const st of stars) {
        const a = 0.28 + 0.72 * Math.abs(Math.sin(t + st.p));
        ctx.fillStyle = st.gold ? `rgba(255, 224, 102, ${a.toFixed(2)})` : `rgba(255,255,255,${a.toFixed(2)})`;
        ctx.fillRect(Math.round(st.x * canvas.width), Math.round(st.y * canvas.height), st.s, st.s);
      }
      rafId = requestAnimationFrame(draw);
    }
    rafId = requestAnimationFrame(draw);
  }

  /* ------------------------------------------------------------------------
     ГЕНЕРАТОР 9:16 ВИДЕО / ОТКРЫТКИ ДЛЯ СТОРИС
     ------------------------------------------------------------------------ */
  let storiesRaf = null;
  let storiesImgs = [];
  let storiesRecording = false;

  function openStoriesGenerator() {
    const modal = document.getElementById("stories-modal");
    modal.classList.remove("hidden");
    document.getElementById("stories-status").textContent =
      "Нажми «Записать видео» — за 7 секунд соберётся ролик 9:16 для сторис!";

    const list = collectAllMemoryImages().slice(0, 12);
    storiesImgs = list.map((it) => {
      const img = new Image();
      if (/^https?:\/\//i.test(it.src) && !it.src.startsWith(window.location.origin)) {
        img.crossOrigin = "anonymous";
      }
      img.src = it.src;
      return { img, monthName: it.monthName };
    });

    const canvas = document.getElementById("stories-canvas");
    const ctx = canvas.getContext("2d");
    const t0 = performance.now();

    function drawFrame(now) {
      if (modal.classList.contains("hidden")) return;
      renderStoriesCanvas(ctx, canvas.width, canvas.height, (now - t0) * 0.001);
      storiesRaf = requestAnimationFrame(drawFrame);
    }
    storiesRaf = requestAnimationFrame(drawFrame);
  }

  function closeStoriesGenerator() {
    cancelAnimationFrame(storiesRaf);
    document.getElementById("stories-modal").classList.add("hidden");
  }

  function renderStoriesCanvas(ctx, w, h, t) {
    const cfg = window.GAME_CONFIG;

    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, "#101631");
    bg.addColorStop(0.55, "#1f2952");
    bg.addColorStop(1, "#12172e");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    for (let i = 0; i < 65; i++) {
      const sx = (i * 89 + 23) % w;
      const sy = (i * 137 + 19) % h;
      const alpha = 0.3 + 0.7 * Math.abs(Math.sin(t * 2 + i));
      ctx.fillStyle = `rgba(255, 240, 180, ${alpha.toFixed(2)})`;
      ctx.fillRect(sx, sy, i % 4 === 0 ? 4 : 2, i % 4 === 0 ? 4 : 2);
    }

    ctx.textAlign = "center";
    ctx.fillStyle = "#1c1820";
    ctx.font = "bold 46px 'EpilepsySans', monospace";
    ctx.fillText(`${cfg.herName} ♥ ${cfg.himName}`, w / 2 + 3, 108);
    ctx.fillStyle = "#ffd43b";
    ctx.fillText(`${cfg.herName} ♥ ${cfg.himName}`, w / 2, 105);

    ctx.fillStyle = "#e9ecef";
    ctx.font = "bold 24px 'EpilepsySans', monospace";
    ctx.fillText(`наш пиксельный ${cfg.year}`, w / 2, 152);

    const slideDur = 0.65;
    const idx = Math.floor(t / slideDur) % Math.max(1, storiesImgs.length);
    const localT = (t % slideDur) / slideDur;
    const cur = storiesImgs[idx];
    const prev = storiesImgs[(idx - 1 + storiesImgs.length) % Math.max(1, storiesImgs.length)];

    if (prev && prev.img.complete && prev.img.naturalWidth > 0) {
      ctx.save();
      ctx.imageSmoothingEnabled = true;
      ctx.translate(w / 2 - 22, 430);
      ctx.rotate(-0.08);
      ctx.fillStyle = "#f4efe2";
      ctx.fillRect(-155, -180, 310, 355);
      ctx.strokeStyle = "#1c1820";
      ctx.lineWidth = 3;
      ctx.strokeRect(-155, -180, 310, 355);
      drawImageCover(ctx, prev.img, -138, -162, 276, 276);
      ctx.restore();
    }

    if (cur && cur.img.complete && cur.img.naturalWidth > 0) {
      const pop = 0.92 + Math.min(1, localT * 3) * 0.08;
      ctx.save();
      ctx.imageSmoothingEnabled = true;
      ctx.translate(w / 2, 435);
      ctx.rotate(Math.sin(idx * 1.7) * 0.05);
      ctx.scale(pop, pop);
      ctx.fillStyle = "#fffdf7";
      ctx.fillRect(-165, -190, 330, 378);
      ctx.strokeStyle = "#1c1820";
      ctx.lineWidth = 4;
      ctx.strokeRect(-165, -190, 330, 378);
      drawImageCover(ctx, cur.img, -148, -172, 296, 296);

      ctx.fillStyle = "#1c1820";
      ctx.font = "bold 24px 'EpilepsySans', monospace";
      ctx.fillText(cur.monthName, 0, 160);
      ctx.restore();
    }

    ctx.fillStyle = "#d8e4f0";
    ctx.fillRect(0, 745, w, 215);
    ctx.fillStyle = "#b8c7dc";
    ctx.fillRect(0, 745, w, 10);

    const frame = Math.floor(t * 5) % 4;
    const himSp = window.PixelSprites.getCharacterSprite("him", "right", frame);
    const herSp = window.PixelSprites.getCharacterSprite("her", "left", frame);
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(himSp, w / 2 - 96, 650, 88, 132);
    ctx.drawImage(herSp, w / 2 + 8, 650, 88, 132);

    const heartSp = window.PixelSprites.getHeartSprite("#ff4d6d", 4);
    ctx.drawImage(heartSp, w / 2 - 14, 622 + Math.sin(t * 5) * 6);

    ctx.fillStyle = "#1c1820";
    ctx.font = "bold 22px 'EpilepsySans', monospace";
    const totalMem = countAllMemories();
    const memWord = window.pluralRu(totalMem, "ВОСПОМИНАНИЕ", "ВОСПОМИНАНИЯ", "ВОСПОМИНАНИЙ");
    ctx.fillText(`12 МЕСЯЦЕВ · ${totalMem} ${memWord}`, w / 2, 848);
    ctx.font = "bold 26px 'EpilepsySans', monospace";
    ctx.fillStyle = "#c92a49";
    ctx.fillText("Лучший год — рядом с тобой ♥", w / 2, 902);
  }

  function downloadStoriesPng() {
    window.SoundEngine.sfxClick();
    const canvas = document.getElementById("stories-canvas");
    const link = document.createElement("a");
    link.download = `pixel-year-${window.GAME_CONFIG.year || 2026}.png`;
    link.href = canvas.toDataURL("image/png");
    link.click();
  }

  function recordStoriesVideo() {
    if (storiesRecording) return;
    const canvas = document.getElementById("stories-canvas");
    const status = document.getElementById("stories-status");
    const btn = document.getElementById("stories-record-btn");

    if (typeof MediaRecorder === "undefined" || !canvas.captureStream) {
      status.textContent = "Этот браузер не поддерживает запись видео — скачай открытку PNG!";
      return;
    }

    storiesRecording = true;
    btn.disabled = true;
    status.textContent = "Записываем ролик (7 сек)... не закрывай окно!";

    const stream = canvas.captureStream(30);
    const mimeCandidates = [
      "video/webm;codecs=vp9",
      "video/webm;codecs=vp8",
      "video/webm",
      "video/mp4"
    ];
    const mime = mimeCandidates.find((m) => MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(m)) || "";
    const recorder = mime ? new MediaRecorder(stream, { mimeType: mime }) : new MediaRecorder(stream);
    const ext = mime.includes("mp4") ? "mp4" : "webm";
    const blobType = mime || (ext === "mp4" ? "video/mp4" : "video/webm");
    const chunks = [];

    recorder.ondataavailable = (e) => {
      if (e.data && e.data.size > 0) chunks.push(e.data);
    };

    recorder.onstop = () => {
      const blob = new Blob(chunks, { type: blobType });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `pixel-year-stories-${window.GAME_CONFIG.year || 2026}.${ext}`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 5000);
      storiesRecording = false;
      btn.disabled = false;
      status.textContent = "Готово! Видео для сторис скачано ♥";
    };

    recorder.start();
    setTimeout(() => {
      if (recorder.state !== "inactive") recorder.stop();
    }, 7200);
  }

  return {
    init,
    start,
    stop
  };
})();
