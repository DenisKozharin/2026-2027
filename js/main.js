/* ==========================================================================
   ГЛАВНЫЙ КОНТРОЛЛЕР ИГРЫ «ПИКСЕЛЬНЫЙ ГОД» — ОЛЯ ♥ ДЕНИС
   ========================================================================== */

(function () {
  const STORAGE_KEY = "pixel_year_progress_v2";
  const cfg = window.GAME_CONFIG;

  let viewedMemories = new Set();
  let openedMonths = new Set();
  let collectedSecrets = new Set();
  let navFocusMonth = 0;
  let nearTarget = null;
  let gameStarted = false;
  let noteIdx = 0;
  let wishIdx = 0;

  function loadProgress() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const data = JSON.parse(raw);
      if (Array.isArray(data.viewed)) viewedMemories = new Set(data.viewed);
      if (Array.isArray(data.opened)) openedMonths = new Set(data.opened);
      if (Array.isArray(data.secrets)) collectedSecrets = new Set(data.secrets);
    } catch (_) {}
  }

  function saveProgress() {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          viewed: Array.from(viewedMemories),
          opened: Array.from(openedMonths),
          secrets: Array.from(collectedSecrets)
        })
      );
    } catch (_) {}
  }

  function getMonthStatus(monthIndex) {
    const m = cfg.months[monthIndex];
    const totalCount = m && Array.isArray(m.memories) ? m.memories.length : 0;
    let viewedCount = 0;
    for (let i = 0; i < totalCount; i++) {
      if (viewedMemories.has(`${monthIndex}_${i}`)) viewedCount++;
    }
    const opened = openedMonths.has(monthIndex) || viewedCount > 0;
    // Если в месяце 0 фото — считаем его полностью просмотренным сразу после открытия сундука!
    const completed = totalCount === 0 ? opened : viewedCount >= totalCount;
    return { opened, viewedCount, totalCount, completed };
  }

  function getOpenedMonthsCount() {
    let cnt = 0;
    for (let i = 0; i < cfg.months.length; i++) {
      if (getMonthStatus(i).opened) cnt++;
    }
    return cnt;
  }

  function getNextUnopenedMonth() {
    for (let i = 0; i < cfg.months.length; i++) {
      if (!getMonthStatus(i).completed) return i;
    }
    return -1;
  }

  /* ------------------------------------------------------------------------
     1. ЭКРАН 3D-ПОДАРКА (КРУТИТСЯ В 3D И ВЗРЫВАЕТСЯ ПРИ НАЖАТИИ!)
     ------------------------------------------------------------------------ */
  function initGiftScreen() {
    document.getElementById("gift-tag-to").textContent = cfg.giftTagTo || `Для ${cfg.herNameGenitive || cfg.herName}`;
    document.getElementById("gift-tag-from").textContent = cfg.giftTagFrom || `от ${cfg.himNameGenitive || cfg.himName} ♥`;

    // Накладываем настоящие 16x16 пиксель-арт текстуры на все 6 граней 3D-подарка!
    const sideTex = `url("${window.PixelSprites.getGiftCubeFaceDataUrl("side")}")`;
    const topTex = `url("${window.PixelSprites.getGiftCubeFaceDataUrl("top")}")`;
    const bottomTex = `url("${window.PixelSprites.getGiftCubeFaceDataUrl("bottom")}")`;
    document.querySelectorAll(".cube-front, .cube-back, .cube-right, .cube-left").forEach((el) => {
      el.style.backgroundImage = sideTex;
    });
    const topFace = document.querySelector(".cube-top");
    const botFace = document.querySelector(".cube-bottom");
    if (topFace) topFace.style.backgroundImage = topTex;
    if (botFace) botFace.style.backgroundImage = bottomTex;

    const starsCanvas = document.getElementById("gift-stars-canvas");
    const sCtx = starsCanvas.getContext("2d");
    const sparkleGlowCache = {};
    let giftBgCache = null;
    let giftBgW = 0;
    let giftBgH = 0;
    function getSparkleGlow(hex) {
      if (sparkleGlowCache[hex]) return sparkleGlowCache[hex];
      const c = document.createElement("canvas");
      c.width = 48;
      c.height = 48;
      const g = c.getContext("2d");
      const n = parseInt(hex.replace("#", ""), 16);
      const grad = g.createRadialGradient(24, 24, 1, 24, 24, 24);
      grad.addColorStop(0, `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, 1)`);
      grad.addColorStop(1, "rgba(255, 212, 92, 0)");
      g.fillStyle = grad;
      g.fillRect(0, 0, 48, 48);
      sparkleGlowCache[hex] = c;
      return c;
    }
    const stars = Array.from({ length: 110 }, (_, i) => ({
      x: Math.random(),
      y: Math.random(),
      s: i % 4 === 0 ? 3 : 2,
      gold: i % 6 === 0,
      p: Math.random() * Math.PI * 2
    }));

    let shards = [];
    let rings = [];
    let burstGlow = 0;
    let opening = false;
    let active = true;
    let prevNow = performance.now();

    function spawnExplosion() {
      const cx = window.innerWidth * 0.5;
      const cy = window.innerHeight * 0.48;
      const maxR = Math.max(window.innerWidth, window.innerHeight) * 0.58;
      burstGlow = 1;

      // Два плавных расходящихся световых кольца
      rings = [
        { x: cx, y: cy, r: 22, maxR: maxR * 0.78, speed: 640, alpha: 0.9, delay: 0, width: 4 },
        { x: cx, y: cy, r: 10, maxR: maxR * 0.56, speed: 500, alpha: 0.75, delay: 0.14, width: 2.5 }
      ];

      // Нежное сияние: золотые звёздочки, пылинки света и тёплые пиксельные сердечки
      const starCols = ["#fff9db", "#ffe066", "#ffd43b", "#ffc9e3", "#ffffff"];
      const heartCols = ["#ff5c8a", "#ff8fab", "#ffd43b", "#ff4d6d"];

      // 1) 4-лучевые золотые искры (плавно тормозят и парят!)
      for (let i = 0; i < 42; i++) {
        const ang = (i / 42) * Math.PI * 2 + (Math.random() - 0.5) * 0.18;
        const spd = 160 + Math.random() * 340;
        shards.push({
          kind: "sparkle",
          x: cx + (Math.random() - 0.5) * 24,
          y: cy + (Math.random() - 0.5) * 24,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 35,
          size: 5 + Math.random() * 7,
          color: starCols[i % starCols.length],
          phase: Math.random() * Math.PI * 2,
          life: 1.0 + Math.random() * 0.55,
          maxLife: 1.55
        });
      }

      // 2) Мягкие пиксельные сердечки, вылетающие вверх веером
      for (let i = 0; i < 16; i++) {
        const ang = -Math.PI * 0.5 + (Math.random() - 0.5) * 2.1;
        const spd = 110 + Math.random() * 230;
        shards.push({
          kind: "heart",
          x: cx + (Math.random() - 0.5) * 34,
          y: cy + (Math.random() - 0.5) * 20,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 40,
          scale: i % 3 === 0 ? 3 : 2,
          color: heartCols[i % heartCols.length],
          sway: Math.random() * Math.PI * 2,
          life: 1.15 + Math.random() * 0.45,
          maxLife: 1.6
        });
      }

      // 3) Мелкая мерцающая золотая пыльца
      for (let i = 0; i < 55; i++) {
        const ang = Math.random() * Math.PI * 2;
        const spd = 60 + Math.random() * 280;
        shards.push({
          kind: "mote",
          x: cx + (Math.random() - 0.5) * 28,
          y: cy + (Math.random() - 0.5) * 28,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 20,
          size: 2 + Math.floor(Math.random() * 3),
          color: i % 3 === 0 ? "#ffffff" : "#ffe066",
          phase: Math.random() * Math.PI * 2,
          life: 0.9 + Math.random() * 0.7,
          maxLife: 1.6
        });
      }
    }

    function drawFourPointStar(ctx, x, y, r, color) {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(x, y - r);
      ctx.quadraticCurveTo(x + r * 0.18, y - r * 0.18, x + r, y);
      ctx.quadraticCurveTo(x + r * 0.18, y + r * 0.18, x, y + r);
      ctx.quadraticCurveTo(x - r * 0.18, y + r * 0.18, x - r, y);
      ctx.quadraticCurveTo(x - r * 0.18, y - r * 0.18, x, y - r);
      ctx.closePath();
      ctx.fill();
    }

    function renderGift(now) {
      if (!active) return;
      const dt = Math.min(0.05, (now - prevNow) / 1000);
      prevNow = now;

      if (starsCanvas.width !== window.innerWidth || starsCanvas.height !== window.innerHeight) {
        starsCanvas.width = window.innerWidth;
        starsCanvas.height = window.innerHeight;
      }
      const w = starsCanvas.width;
      const h = starsCanvas.height;

      if (!giftBgCache || giftBgW !== w || giftBgH !== h) {
        giftBgW = w;
        giftBgH = h;
        giftBgCache = sCtx.createRadialGradient(w * 0.5, h * 0.48, 30, w * 0.5, h * 0.5, Math.max(w, h) * 0.72);
        giftBgCache.addColorStop(0, "#16204a");
        giftBgCache.addColorStop(1, "#070c22");
      }
      sCtx.fillStyle = giftBgCache;
      sCtx.fillRect(0, 0, w, h);

      const t = now * 0.002;
      for (const st of stars) {
        const a = 0.25 + 0.75 * Math.abs(Math.sin(t + st.p));
        sCtx.fillStyle = st.gold ? `rgba(255, 224, 102, ${a.toFixed(2)})` : `rgba(255, 245, 220, ${a.toFixed(2)})`;
        sCtx.fillRect(Math.round(st.x * w), Math.round(st.y * h), st.s, st.s);
      }

      // Мягкая тёплая вспышка света в центре подарка
      if (burstGlow > 0.01) {
        burstGlow = Math.max(0, burstGlow - dt * 1.15);
        const rad = 120 + (1 - burstGlow) * 320;
        const g = sCtx.createRadialGradient(w * 0.5, h * 0.48, 8, w * 0.5, h * 0.48, rad);
        g.addColorStop(0, `rgba(255, 250, 225, ${(burstGlow * 0.85).toFixed(2)})`);
        g.addColorStop(0.35, `rgba(255, 212, 92, ${(burstGlow * 0.45).toFixed(2)})`);
        g.addColorStop(0.7, `rgba(255, 130, 165, ${(burstGlow * 0.16).toFixed(2)})`);
        g.addColorStop(1, "rgba(255, 212, 92, 0)");
        sCtx.fillStyle = g;
        sCtx.beginPath();
        sCtx.arc(w * 0.5, h * 0.48, rad, 0, Math.PI * 2);
        sCtx.fill();
      }

      // Плавные световые кольца
      for (const ring of rings) {
        if (ring.delay > 0) { ring.delay -= dt; continue; }
        if (ring.r >= ring.maxR) continue;
        ring.r += ring.speed * dt;
        const prog = Math.min(1, ring.r / ring.maxR);
        const a = Math.pow(1 - prog, 1.5) * ring.alpha;
        sCtx.save();
        sCtx.strokeStyle = `rgba(255, 232, 145, ${(a * 0.45).toFixed(2)})`;
        sCtx.lineWidth = ring.width * 3.5;
        sCtx.beginPath();
        sCtx.arc(ring.x, ring.y, ring.r, 0, Math.PI * 2);
        sCtx.stroke();

        sCtx.strokeStyle = `rgba(255, 250, 225, ${a.toFixed(2)})`;
        sCtx.lineWidth = ring.width;
        sCtx.beginPath();
        sCtx.arc(ring.x, ring.y, ring.r, 0, Math.PI * 2);
        sCtx.stroke();
        sCtx.restore();
      }

      // Элегантные звёздные искры, сердечки и пыльца света
      for (let i = shards.length - 1; i >= 0; i--) {
        const p = shards[i];
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        // Плавное сопротивление воздуха — эффект замедленного сияния!
        const drag = Math.pow(0.16, dt);
        p.vx *= drag;
        p.vy *= drag;
        p.vy -= 26 * dt; // лёгкое парение вверх
        p.life -= dt;
        if (p.life <= 0) { shards.splice(i, 1); continue; }

        const norm = Math.max(0, p.life / p.maxLife);
        sCtx.save();
        if (p.kind === "sparkle") {
          const tw = 0.65 + 0.35 * Math.sin(t * 7 + p.phase);
          sCtx.globalAlpha = Math.min(1, norm * 1.25) * tw;
          const haloSp = getSparkleGlow(p.color);
          const hr = p.size * 2.2;
          sCtx.drawImage(haloSp, p.x - hr, p.y - hr, hr * 2, hr * 2);
          drawFourPointStar(sCtx, p.x, p.y, p.size * (0.65 + norm * 0.45), "#fffef6");
        } else if (p.kind === "heart") {
          sCtx.globalAlpha = Math.min(1, norm * 1.2);
          const hs = window.PixelSprites.getHeartSprite(p.color, p.scale);
          const sx = Math.sin(t * 3.5 + p.sway) * 8;
          sCtx.imageSmoothingEnabled = false;
          sCtx.drawImage(hs, Math.round(p.x + sx - hs.width / 2), Math.round(p.y - hs.height / 2));
        } else {
          const tw = 0.5 + 0.5 * Math.sin(t * 9 + p.phase);
          sCtx.globalAlpha = norm * tw;
          sCtx.fillStyle = p.color;
          sCtx.fillRect(Math.round(p.x), Math.round(p.y), p.size, p.size);
        }
        sCtx.restore();
      }

      requestAnimationFrame(renderGift);
    }
    requestAnimationFrame(renderGift);

    const btn = document.getElementById("gift-box-btn");
    const cube = document.getElementById("gift-3d-cube");
    const tag = document.getElementById("gift-tag");
    const hint = document.getElementById("gift-hint");
    const flash = document.getElementById("gift-flash");

    btn.addEventListener("click", () => {
      if (opening) return;
      opening = true;
      window.SoundEngine.startBgm();
      window.SoundEngine.sfxGift();

      // Фаза 1: мягкое предвкушение (сжатие + поворот)
      cube.classList.add("charge");
      tag.classList.add("fade-out");
      hint.classList.add("fade-out");

      // Фаза 2: магическое раскрытие золотым светом и звёздочками
      setTimeout(() => {
        cube.classList.remove("charge");
        cube.classList.add("exploded");
        btn.classList.add("exploded");
        document.getElementById("gift-sunburst").classList.add("burst");
        spawnExplosion();
      }, 250);

      // Фаза 3: плавное тёплое растворение в зимний мир
      setTimeout(() => {
        flash.classList.add("active");
      }, 940);

      setTimeout(() => {
        active = false;
        document.getElementById("gift-screen").classList.remove("active");
        document.getElementById("game-screen").classList.add("active");
      }, 1360);
    });
  }

  /* ------------------------------------------------------------------------
     2. HUD, ИНТЕРАКТИВЧИКИ И КНОПКИ КАРТЫ
     ------------------------------------------------------------------------ */
  function fillStaticTexts() {
    document.title = `${cfg.herName} ♥ ${cfg.himName} — Пиксельный год ${cfg.year}`;
    document.getElementById("title-name-her").textContent = cfg.herName.toUpperCase();
    document.getElementById("title-name-him").textContent = cfg.himName.toUpperCase();
    document.getElementById("title-subtitle").textContent = cfg.subtitle || `игра о нашем ${cfg.year}`;
    document.getElementById("hud-couple-label").textContent = `${cfg.herName} ♥ ${cfg.himName}`;

    const totalMem = cfg.months.reduce((sum, m) => sum + (m.memories ? m.memories.length : 0), 0);
    const memWord = window.pluralRu(totalMem, "воспоминание", "воспоминания", "воспоминаний");
    document.getElementById("title-stats").textContent =
      `загружено ${totalMem} ${memWord} · ${cfg.months.length} глав · 4 мини-игры`;
  }

  function updateHud() {
    const openedCnt = getOpenedMonthsCount();
    document.getElementById("hud-progress-count").textContent = `${openedCnt} / ${cfg.months.length}`;

    const sec = window.WorldEngine.getSecretsCount();
    const secEl = document.getElementById("hud-secrets-count");
    if (secEl) secEl.textContent = `${sec.found} / ${sec.total}`;

    const listEl = document.getElementById("chapters-list");
    listEl.innerHTML = "";
    cfg.months.forEach((m, idx) => {
      const st = getMonthStatus(idx);
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "chapter-pill";
      if (st.completed) btn.classList.add("done");
      else if (st.opened) btn.classList.add("partial");

      const mark = st.completed ? "✓" : (st.opened ? "◐" : "□");
      btn.innerHTML = `<span>${mark}</span><span>${m.short}</span>`;
      btn.addEventListener("click", () => {
        window.SoundEngine.sfxClick();
        navFocusMonth = idx;
        updateBottomAction();
        window.WorldEngine.walkToMonth(idx, false);
        if (window.innerWidth < 768) {
          document.getElementById("chapters-drawer").classList.add("collapsed");
          document.getElementById("chapters-chevron").textContent = "▸";
        }
      });
      listEl.appendChild(btn);
    });

    const finBtn = document.createElement("button");
    finBtn.type = "button";
    finBtn.className = "chapter-pill chapter-pill-finale";
    finBtn.innerHTML = `<span>🎁</span><span>ФИНАЛ</span>`;
    finBtn.addEventListener("click", () => {
      window.SoundEngine.sfxClick();
      window.WorldEngine.walkToFinale(false);
      if (window.innerWidth < 768) {
        document.getElementById("chapters-drawer").classList.add("collapsed");
        document.getElementById("chapters-chevron").textContent = "▸";
      }
    });
    listEl.appendChild(finBtn);

    updateBottomAction();
  }

  function updateBottomAction() {
    const btn = document.getElementById("hud-main-action-btn");
    if (nearTarget) {
      if (nearTarget.type === "finale") {
        btn.textContent = "🎁 ОТКРЫТЬ ПОСЛЕДНИЙ ПОДАРОК";
        btn.classList.add("pulse-ready");
        return;
      }
      if (nearTarget.type === "chest") {
        const st = getMonthStatus(nearTarget.monthIndex);
        btn.textContent = `${st.opened ? "★ СМОТРЕТЬ" : "★ ОТКРЫТЬ"} ${nearTarget.month.name}`;
        btn.classList.add("pulse-ready");
        return;
      }
      if (nearTarget.type === "interactive") {
        btn.textContent = nearTarget.interactive.actionText;
        btn.classList.add("pulse-ready");
        return;
      }
    }

    btn.classList.remove("pulse-ready");
    if (navFocusMonth >= cfg.months.length) {
      btn.textContent = "▶ К ФИНАЛУ";
    } else {
      const m = cfg.months[navFocusMonth];
      btn.textContent = `▶ В ПУТЬ: ${m.name}`;
    }
  }

  function handleOpenChest(monthIndex) {
    openedMonths.add(monthIndex);
    saveProgress();
    updateHud();
    window.ModalsUI.openMonth(monthIndex);
  }

  function handleInteract(it) {
    if (!it) return;
    if (it.id === "mailbox") {
      window.SoundEngine.sfxPolaroid();
      const notes = cfg.loveNotes || ["Ты — самая лучшая! ♥"];
      const text = notes[noteIdx % notes.length];
      noteIdx++;
      window.ModalsUI.showInfoModal({
        title: `💌 ЗАПИСКА ДЛЯ ${(cfg.herNameGenitive || cfg.herName).toUpperCase()}`,
        text,
        handwritten: true,
        buttons: [
          {
            label: "💌 ЕЩЁ ЗАПИСКУ",
            cls: "pixel-btn-pink",
            onClick: () => handleInteract(it)
          },
          {
            label: "ЗАКРЫТЬ",
            cls: "pixel-btn-yellow",
            onClick: () => window.ModalsUI.closeInfoModal()
          }
        ]
      });
      return;
    }

    if (it.id === "well") {
      window.WorldEngine.triggerInteractiveEffect("well");
      const wishes = cfg.wishes || ["Все мечты сбудутся! ✨"];
      const text = wishes[wishIdx % wishes.length];
      wishIdx++;
      window.ModalsUI.showInfoModal({
        title: "✨ КОЛОДЕЦ ЖЕЛАНИЙ",
        text,
        handwritten: true,
        buttons: [
          {
            label: "🪙 БРОСИТЬ ЕЩЁ",
            cls: "pixel-btn-purple",
            onClick: () => handleInteract(it)
          },
          {
            label: "КЛАСС!",
            cls: "pixel-btn-yellow",
            onClick: () => window.ModalsUI.closeInfoModal()
          }
        ]
      });
      return;
    }

    if (it.id === "telescope") {
      window.SoundEngine.sfxSparkle();
      window.MiniGames.openGame("telescope");
      return;
    }

    if (it.id === "game_cocoa") {
      window.SoundEngine.sfxClick();
      window.MiniGames.openGame("cocoa");
      return;
    }
    if (it.id === "game_memory") {
      window.SoundEngine.sfxClick();
      window.MiniGames.openGame("memory");
      return;
    }
    if (it.id === "game_flight") {
      window.SoundEngine.sfxClick();
      window.MiniGames.openGame("flight");
      return;
    }
    if (it.id === "game_kart") {
      window.SoundEngine.sfxClick();
      window.MiniGames.openGame("kart");
      return;
    }

    if (it.id === "cat") {
      window.WorldEngine.triggerInteractiveEffect("cat");
      const catCfg = cfg.catVideo || { src: "assets/videos/cat.mp4", caption: "Котик передает привет! Мррр-мяу ♥", dateLabel: "котик" };
      window.ModalsUI.openStandaloneMedia({
        type: "video",
        src: catCfg.src,
        caption: catCfg.caption,
        dateLabel: catCfg.dateLabel
      });
      return;
    }

    if (it.id === "hamster") {
      window.WorldEngine.triggerInteractiveEffect("hamster");
      const hamCfg = cfg.hamsterPhoto || { src: "assets/photos/2026-10-20.jpg", caption: "Джунгарик меня веселит ♥", dateLabel: "20 октября" };
      window.ModalsUI.openStandaloneMedia({
        type: "photo",
        src: hamCfg.src,
        caption: hamCfg.caption,
        dateLabel: hamCfg.dateLabel
      });
      return;
    }

    // Остальные интерактивчики на карте (снеговик, уточки, костёр, зайчик, чебурашка, ёлка)
    window.WorldEngine.triggerInteractiveEffect(it.id);
  }

  function handleOpenFinale() {
    if (cfg.finaleUnlockDate) {
      const unlockTs = new Date(cfg.finaleUnlockDate).getTime();
      if (Date.now() < unlockTs) {
        window.SoundEngine.sfxLocked();
        window.ModalsUI.showInfoModal({
          title: "ЕЩЁ НЕ ВРЕМЯ...",
          text: cfg.finaleLockMessage,
          unlockDate: cfg.finaleUnlockDate
        });
        return;
      }
    }

    const openedCnt = getOpenedMonthsCount();
    if (cfg.requireAllMonthsForFinale && openedCnt < cfg.months.length) {
      window.SoundEngine.sfxLocked();
      window.ModalsUI.showInfoModal({
        title: "ПОЧТИ ГОТОВО!",
        text: `Открыто ${openedCnt} из ${cfg.months.length} сундуков. Загляни во все 12 месяцев нашего года, чтобы открыть последний подарок!`
      });
      return;
    }

    window.FinaleEngine.start();
  }

  /* ------------------------------------------------------------------------
     3. МОБИЛЬНЫЙ ВИРТУАЛЬНЫЙ ДЖОЙСТИК
     ------------------------------------------------------------------------ */
  function initMobileJoystick() {
    const area = document.getElementById("mobile-joystick");
    const knob = document.getElementById("joystick-knob");
    if (!area || !knob) return;

    let activeTouchId = null;
    const maxR = 34;

    function updateKnob(clientX, clientY) {
      const rect = area.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      let dx = clientX - cx;
      let dy = clientY - cy;
      const d = Math.hypot(dx, dy);
      if (d > maxR) {
        dx = (dx / d) * maxR;
        dy = (dy / d) * maxR;
      }
      knob.style.transform = `translate(${dx}px, ${dy}px)`;
      window.WorldEngine.setJoystick(dx / maxR, dy / maxR);
    }

    function resetKnob() {
      activeTouchId = null;
      knob.style.transform = "translate(0px, 0px)";
      window.WorldEngine.setJoystick(0, 0);
    }

    area.addEventListener("touchstart", (e) => {
      e.preventDefault();
      const t = e.changedTouches[0];
      activeTouchId = t.identifier;
      updateKnob(t.clientX, t.clientY);
    }, { passive: false });

    area.addEventListener("touchmove", (e) => {
      e.preventDefault();
      for (const t of e.changedTouches) {
        if (t.identifier === activeTouchId) {
          updateKnob(t.clientX, t.clientY);
          break;
        }
      }
    }, { passive: false });

    area.addEventListener("touchend", (e) => {
      for (const t of e.changedTouches) {
        if (t.identifier === activeTouchId) {
          resetKnob();
          break;
        }
      }
    });
    area.addEventListener("touchcancel", resetKnob);
  }

  /* ------------------------------------------------------------------------
     4. ИНИЦИАЛИЗАЦИЯ И ГЛАВНЫЙ ЦИКЛ
     ------------------------------------------------------------------------ */
  function boot() {
    loadProgress();
    fillStaticTexts();
    initGiftScreen();

    // После загрузки кастомных русских шрифтов сбрасываем кэш текстовых спрайтов
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => {
        window.PixelSprites.clearFontCache();
        window.WorldEngine.refreshChestThumbs();
      });
    }

    if (window.innerWidth < 768) {
      document.getElementById("chapters-drawer").classList.add("collapsed");
      document.getElementById("chapters-chevron").textContent = "▸";
      document.getElementById("hud-controls-hint").textContent =
        "Тапай по карте или используй джойстик · ищи звёздочки и лавки игр!";
    }

    window.WorldEngine.init({
      getMonthStatus,
      initialCollectedSecrets: collectedSecrets,
      getGuideTargetX: () => {
        const nextUn = getNextUnopenedMonth();
        if (nextUn === -1) return window.WorldEngine.FINALE_PLAZA.x;
        return window.WorldEngine.CHEST_XS[nextUn];
      },
      onOpenChest: handleOpenChest,
      onOpenFinale: handleOpenFinale,
      onInteract: handleInteract,
      onSecretCollected: (_cnt, _total, secretId) => {
        if (typeof secretId === "number") collectedSecrets.add(secretId);
        saveProgress();
        updateHud();
      },
      onKiss: () => {},
      onProximityChange: (target) => {
        nearTarget = target;
        updateBottomAction();
      }
    });

    window.ModalsUI.init({
      getViewedSet: () => viewedMemories,
      markMemoryViewed: (key) => {
        viewedMemories.add(key);
        saveProgress();
      },
      onStateUpdate: () => {
        const nextUn = getNextUnopenedMonth();
        navFocusMonth = nextUn === -1 ? cfg.months.length : nextUn;
        updateHud();
      }
    });

    window.MiniGames.init();

    window.FinaleEngine.init({
      onExitToMap: () => updateHud()
    });

    document.getElementById("start-game-btn").addEventListener("click", () => {
      window.SoundEngine.startBgm();
      window.SoundEngine.sfxClick();
      gameStarted = true;
      document.getElementById("title-overlay").classList.add("hidden");
      document.getElementById("game-hud").classList.remove("hidden");
      window.WorldEngine.setInteractive(true);
      const nextUn = getNextUnopenedMonth();
      navFocusMonth = nextUn === -1 ? cfg.months.length : nextUn;
      updateHud();
    });

    // Кнопка «💋 ЧМОКНУТЬ»
    const kissBtn = document.getElementById("kiss-btn");
    kissBtn.addEventListener("click", () => {
      if (!gameStarted) return;
      kissBtn.classList.remove("kiss-pop");
      void kissBtn.offsetWidth;
      kissBtn.classList.add("kiss-pop");
      window.WorldEngine.triggerKiss();
    });

    // Кнопка «🎮 ИГРЫ»
    document.getElementById("minigames-btn").addEventListener("click", () => {
      window.SoundEngine.sfxClick();
      window.MiniGames.openMenu();
    });

    document.getElementById("chapters-toggle-btn").addEventListener("click", () => {
      window.SoundEngine.sfxClick();
      const drawer = document.getElementById("chapters-drawer");
      const collapsed = drawer.classList.toggle("collapsed");
      document.getElementById("chapters-chevron").textContent = collapsed ? "▸" : "▾";
    });

    const dayNightBtn = document.getElementById("daynight-toggle-btn");
    dayNightBtn.addEventListener("click", () => {
      window.SoundEngine.sfxClick();
      const isNight = window.WorldEngine.toggleNightMode();
      dayNightBtn.textContent = isNight ? "🌙" : "☀️";
      dayNightBtn.classList.toggle("night-active", isNight);
    });

    const musicBtn = document.getElementById("music-toggle-btn");
    musicBtn.addEventListener("click", () => {
      const m = window.SoundEngine.toggleMute();
      musicBtn.textContent = m ? "🔇" : "🔊";
    });

    document.getElementById("map-help-btn").addEventListener("click", () => {
      window.SoundEngine.sfxClick();
      window.ModalsUI.showInfoModal({
        title: "КАК ИГРАТЬ",
        text:
          "• Гуляй по карте свободно в любом порядке: WASD / стрелки, клик по карте или джойстик на телефоне.\n" +
          "• Нажимай «💋 ЧМОКНУТЬ» (или клавишу K), чтобы Денис и Оля поцеловались в облаке сердечек!\n" +
          "• На карте спрятаны интерактивчики: почтовый ящик, снеговик, хомячок Джунгарик (нажми — откроется его фото!), рыжий котик (нажми — включится видео!), колодец желаний, зайчик, уточки на озере, костёр, телескоп, Чебурашка с апельсинами, 6 секретных звёздочек и 4 лавки с мини-играми (включая Марио Карт!).\n" +
          "• Открывай 12 сундуков с фото, видео и аудиозаписями, а на зимней площади в конце ждёт финальный подарок!"
      });
    });

    document.getElementById("nav-prev-btn").addEventListener("click", () => {
      window.SoundEngine.sfxClick();
      navFocusMonth = (navFocusMonth - 1 + (cfg.months.length + 1)) % (cfg.months.length + 1);
      updateBottomAction();
    });

    document.getElementById("nav-next-btn").addEventListener("click", () => {
      window.SoundEngine.sfxClick();
      navFocusMonth = (navFocusMonth + 1) % (cfg.months.length + 1);
      updateBottomAction();
    });

    document.getElementById("hud-main-action-btn").addEventListener("click", () => {
      window.SoundEngine.sfxClick();
      if (nearTarget) {
        if (nearTarget.type === "finale") handleOpenFinale();
        else if (nearTarget.type === "chest") handleOpenChest(nearTarget.monthIndex);
        else if (nearTarget.type === "interactive") handleInteract(nearTarget.interactive);
        return;
      }
      if (navFocusMonth >= cfg.months.length) {
        window.WorldEngine.walkToFinale(false);
      } else {
        window.WorldEngine.walkToMonth(navFocusMonth, false);
      }
    });

    window.addEventListener("keydown", (e) => {
      if (!gameStarted) return;
      const anyModal =
        !document.getElementById("calendar-modal").classList.contains("hidden") ||
        !document.getElementById("memory-modal").classList.contains("hidden") ||
        !document.getElementById("minigame-modal").classList.contains("hidden") ||
        !document.getElementById("info-modal").classList.contains("hidden");
      if (anyModal) return;

      if (e.code === "KeyK") {
        e.preventDefault();
        window.WorldEngine.triggerKiss();
      } else if (e.code === "Space" || e.code === "Enter" || e.code === "KeyE") {
        if (nearTarget) {
          e.preventDefault();
          if (nearTarget.type === "finale") handleOpenFinale();
          else if (nearTarget.type === "chest") handleOpenChest(nearTarget.monthIndex);
          else if (nearTarget.type === "interactive") handleInteract(nearTarget.interactive);
        }
      }
    });

    const worldCanvas = document.getElementById("world-canvas");
    worldCanvas.addEventListener("pointerdown", (e) => {
      if (!gameStarted) return;
      window.WorldEngine.handleWorldPointer(e.clientX, e.clientY, worldCanvas);
    });
    worldCanvas.addEventListener("pointermove", (e) => {
      if (!gameStarted || e.pointerType !== "mouse") return;
      window.WorldEngine.handleWorldHover(e.clientX, e.clientY, worldCanvas);
    });

    initMobileJoystick();

    const ctx = worldCanvas.getContext("2d");
    const gameScreenEl = document.getElementById("game-screen");
    const memModalEl = document.getElementById("memory-modal");
    const mgModalEl = document.getElementById("minigame-modal");
    const storiesModalEl = document.getElementById("stories-modal");
    const calModalEl = document.getElementById("calendar-modal");
    let paintedOnce = false;
    let lastTime = performance.now();

    function loop(now) {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      const gameVisible = gameScreenEl.classList.contains("active");
      const heavyModalOpen =
        !memModalEl.classList.contains("hidden") ||
        !mgModalEl.classList.contains("hidden") ||
        !storiesModalEl.classList.contains("hidden") ||
        !calModalEl.classList.contains("hidden");

      if ((gameVisible && !heavyModalOpen) || !paintedOnce) {
        const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
        const vw = window.innerWidth;
        const vh = window.innerHeight;
        const tw = Math.round(vw * dpr);
        const th = Math.round(vh * dpr);
        if (worldCanvas.width !== tw || worldCanvas.height !== th) {
          worldCanvas.width = tw;
          worldCanvas.height = th;
        }

        window.WorldEngine.update(dt, vw, vh);

        ctx.save();
        ctx.scale(dpr, dpr);
        window.WorldEngine.drawWorld(ctx, vw, vh, now * 0.001);
        ctx.restore();
        paintedOnce = true;
      }

      requestAnimationFrame(loop);
    }

    requestAnimationFrame(loop);
  }

  window.addEventListener("DOMContentLoaded", boot);
})();
